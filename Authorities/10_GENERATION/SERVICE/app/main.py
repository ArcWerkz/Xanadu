from __future__ import annotations

import base64
import io
import json
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Annotated

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, ConfigDict, Field, ValidationError, model_validator
from PIL import Image, ImageDraw, ImageFont, UnidentifiedImageError

load_dotenv()

SERVICE_NAME = "Xanadu Creature Generator"
DEFAULT_GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai"
LLM_BASE_URL = os.getenv("LLM_BASE_URL", DEFAULT_GEMINI_BASE_URL).rstrip("/")
LLM_API_KEY = os.getenv("GEMINI_API_KEY") or os.getenv("LLM_API_KEY", "")
LLM_MODEL = os.getenv("LLM_MODEL", "gemini-helium")
LLM_TIMEOUT_SECONDS = float(os.getenv("LLM_TIMEOUT_SECONDS", "180"))
MAX_DOSSIER_CHARS = int(os.getenv("MAX_DOSSIER_CHARS", "50000"))
MAX_REFERENCE_IMAGE_BYTES = int(os.getenv("MAX_REFERENCE_IMAGE_BYTES", str(8 * 1024 * 1024)))
OUTPUT_DIR = Path(os.getenv("GENERATOR_OUTPUT_DIR", "generated")).resolve()
WEB_DIR = Path(__file__).resolve().parent.parent / "web"

DEFAULT_CORS_ORIGINS = "http://localhost:8000,http://127.0.0.1:8000,http://localhost:5173,http://127.0.0.1:5173"
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("GENERATOR_CORS_ORIGINS", DEFAULT_CORS_ORIGINS).split(",")
    if origin.strip()
]

app = FastAPI(
    title=SERVICE_NAME,
    version="0.2.0",
    description="Authoring API for converting Xanadu creature dossiers into validated skeletal definitions and image previews.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
)


class BoneGenerationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    creature_name: str | None = Field(default=None, max_length=120)
    dossier_text: str = Field(min_length=40, max_length=MAX_DOSSIER_CHARS)
    structural_notes: str | None = Field(default=None, max_length=10000)
    max_bones: int = Field(default=64, ge=1, le=256)


class BoneDefinition(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str = Field(min_length=1, max_length=80)
    name: str = Field(min_length=1, max_length=120)
    parent_id: str | None = None
    head: tuple[float, float, float]
    tail: tuple[float, float, float]
    joint_type: str = Field(min_length=1, max_length=80)
    anatomical_role: str = Field(min_length=1, max_length=240)
    notes: str = Field(default="", max_length=1000)


class BoneGenerationResult(BaseModel):
    model_config = ConfigDict(extra="forbid")

    schema_version: str = "1.0"
    creature_name: str
    anatomy_summary: str
    body_plan: str
    coordinate_system: str
    bones: list[BoneDefinition]

    @model_validator(mode="after")
    def validate_hierarchy(self) -> "BoneGenerationResult":
        if not self.bones:
            raise ValueError("The skeleton must contain at least one bone.")

        ids = [bone.id for bone in self.bones]
        if len(ids) != len(set(ids)):
            raise ValueError("Bone IDs must be unique.")

        by_id = {bone.id: bone for bone in self.bones}
        roots = [bone for bone in self.bones if bone.parent_id is None]
        if len(roots) != 1:
            raise ValueError("The skeleton must have exactly one root bone.")

        for bone in self.bones:
            if bone.parent_id is not None and bone.parent_id not in by_id:
                raise ValueError(f"Bone '{bone.id}' references missing parent '{bone.parent_id}'.")
            if bone.parent_id == bone.id:
                raise ValueError(f"Bone '{bone.id}' cannot parent itself.")
            if bone.head == bone.tail:
                raise ValueError(f"Bone '{bone.id}' has zero length.")

            visited: set[str] = set()
            current: BoneDefinition | None = bone
            while current is not None:
                if current.id in visited:
                    raise ValueError(f"Cycle detected in hierarchy at bone '{current.id}'.")
                visited.add(current.id)
                current = by_id.get(current.parent_id) if current.parent_id else None

        return self


class BoneGenerationResponse(BaseModel):
    generation_id: str
    created_at: str
    model: str
    bone_count: int
    preview_url: str
    skeleton_url: str
    skeleton: BoneGenerationResult


SYSTEM_PROMPT = """You are the anatomical and skeletal interpreter for the Xanadu creature authoring pipeline.
Convert the supplied creature dossier and structural notes into a practical skeletal definition for a simple game creature model.

Treat the dossier as the source of truth. Preserve described anatomy, silhouette-defining structures, appendage count, body segments, proportions, and locomotion. Do not add decorative anatomy or extra appendages that contradict the dossier. Where a detail is genuinely unspecified, choose the simplest structurally plausible solution and identify that assumption in the relevant bone notes.

A bone is a structural rig element; it does not imply the creature has biological bones. Non-humanoid creatures must not be forced into a humanoid skeleton. Include every major structural segment needed to reproduce the described silhouette, but avoid unnecessary micro-bones.

Use one connected hierarchy with exactly one root. Every non-root bone must reference an existing parent. Give bones stable snake_case IDs. Bone head and tail are endpoints in creature-local rest-pose coordinates. Coordinate convention: +Y is up, +Z is forward, +X is the creature's left. Coordinates are unitless. Normalize the creature's longest overall dimension to approximately 1.0 and center its bounding box at the origin. Parent-child relationships define hierarchy; connected joints should meet at matching or nearly matching endpoints.

Use joint_type labels such as fixed, hinge, ball, or flexible. Return only valid JSON matching the requested schema. Do not include markdown fences or commentary.

Return:
{
  "schema_version": "1.0",
  "creature_name": "string",
  "anatomy_summary": "short summary grounded in the dossier",
  "body_plan": "concise structural classification",
  "coordinate_system": "+Y up, +Z forward, +X creature-left; unitless local rest pose",
  "bones": [
    {
      "id": "stable_snake_case_id",
      "name": "display name",
      "parent_id": null,
      "head": [0.0, 0.0, 0.0],
      "tail": [0.0, 0.1, 0.0],
      "joint_type": "fixed|hinge|ball|flexible",
      "anatomical_role": "what this structural element supports",
      "notes": "assumptions or useful construction notes"
    }
  ]
}"""


def _font(size: int) -> ImageFont.ImageFont:
    try:
        return ImageFont.truetype("DejaVuSans.ttf", size)
    except OSError:
        return ImageFont.load_default()


def render_skeleton_preview(result: BoneGenerationResult, destination: Path) -> None:
    """Render front and side orthographic bone projections from the actual bone endpoints."""
    width, height = 1440, 900
    image = Image.new("RGB", (width, height), (248, 249, 251))
    draw = ImageDraw.Draw(image)

    title_font = _font(30)
    heading_font = _font(22)
    label_font = _font(13)
    small_font = _font(15)

    draw.text((56, 34), result.creature_name, fill=(22, 28, 38), font=title_font)
    draw.text((58, 78), result.body_plan, fill=(91, 101, 116), font=small_font)
    draw.text((58, 110), f"{len(result.bones)} bones  |  {result.coordinate_system}", fill=(91, 101, 116), font=small_font)

    panels = [
        {"name": "FRONT PROJECTION  (X / Y)", "rect": (56, 170, 690, 820), "axes": (0, 1)},
        {"name": "SIDE PROJECTION  (Z / Y)", "rect": (750, 170, 1384, 820), "axes": (2, 1)},
    ]

    points = [coordinate for bone in result.bones for coordinate in (bone.head, bone.tail)]
    mins = [min(point[i] for point in points) for i in range(3)]
    maxs = [max(point[i] for point in points) for i in range(3)]

    for panel in panels:
        left, top, right, bottom = panel["rect"]
        draw.rounded_rectangle((left, top, right, bottom), radius=18, fill=(255, 255, 255), outline=(218, 223, 230), width=2)
        draw.text((left + 22, top + 18), panel["name"], fill=(58, 69, 84), font=heading_font)

        axis_a, axis_b = panel["axes"]
        pad_x, pad_y = 86, 90
        plot_left, plot_top = left + pad_x, top + 76
        plot_right, plot_bottom = right - pad_x, bottom - 64
        range_a = max(maxs[axis_a] - mins[axis_a], 0.05)
        range_b = max(maxs[axis_b] - mins[axis_b], 0.05)
        scale = min((plot_right - plot_left) / range_a, (plot_bottom - plot_top) / range_b)
        center_a = (mins[axis_a] + maxs[axis_a]) / 2
        center_b = (mins[axis_b] + maxs[axis_b]) / 2
        center_x = (plot_left + plot_right) / 2
        center_y = (plot_top + plot_bottom) / 2

        def project(point: tuple[float, float, float]) -> tuple[float, float]:
            px = center_x + (point[axis_a] - center_a) * scale
            py = center_y - (point[axis_b] - center_b) * scale
            return px, py

        # Ground grid and vertical centerline are reference guides, not generated anatomy.
        draw.line((center_x, plot_top, center_x, plot_bottom), fill=(232, 235, 240), width=1)
        draw.line((plot_left, center_y, plot_right, center_y), fill=(239, 241, 245), width=1)

        for bone in result.bones:
            start = project(bone.head)
            end = project(bone.tail)
            draw.line((start, end), fill=(48, 62, 82), width=7)
            draw.ellipse((start[0] - 5, start[1] - 5, start[0] + 5, start[1] + 5), fill=(30, 125, 150), outline=(255, 255, 255), width=1)
            draw.ellipse((end[0] - 5, end[1] - 5, end[0] + 5, end[1] + 5), fill=(30, 125, 150), outline=(255, 255, 255), width=1)

            if len(result.bones) <= 42:
                label = bone.name[:22]
                label_x = max(left + 8, min(right - 150, end[0] + 8))
                label_y = max(top + 58, min(bottom - 28, end[1] - 18))
                draw.text((label_x, label_y), label, fill=(75, 86, 101), font=label_font)

        draw.text((left + 22, bottom - 38), "Blue points = bone endpoints     Dark lines = bone segments", fill=(112, 121, 134), font=small_font)

    destination.parent.mkdir(parents=True, exist_ok=True)
    image.save(destination, format="PNG", optimize=True)


async def _call_llm(request: BoneGenerationRequest, image_data_url: str | None = None) -> BoneGenerationResult:
    if not LLM_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="Gemini is not configured. Add your Google AI Studio key to GEMINI_API_KEY in the service .env file.",
        )

    user_prompt = (
        f"Creature name: {request.creature_name or 'Derive from dossier'}\n"
        f"Maximum bones: {request.max_bones}\n\n"
        f"DOSSIER:\n{request.dossier_text}\n\n"
        f"STRUCTURAL NOTES:\n{request.structural_notes or 'None supplied.'}\n\n"
        "Generate the skeletal definition. Keep the bone count within the requested maximum."
    )
    user_content: str | list[dict[str, object]] = user_prompt
    if image_data_url:
        user_content = [
            {"type": "text", "text": user_prompt + "\n\nUse the supplied reference image as visual evidence. Infer only visible anatomy; state uncertain or occluded details as assumptions in bone notes."},
            {"type": "image_url", "image_url": {"url": image_data_url}},
        ]
    payload = {
        "model": LLM_MODEL,
        "temperature": 0.2,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_content},
        ],
    }

    try:
        async with httpx.AsyncClient(timeout=LLM_TIMEOUT_SECONDS) as client:
            response = await client.post(
                f"{LLM_BASE_URL}/chat/completions",
                headers={
                    "Authorization": f"Bearer {LLM_API_KEY}",
                    "Content-Type": "application/json",
                },
                json=payload,
            )
            response.raise_for_status()
            completion = response.json()
            content = completion["choices"][0]["message"]["content"]
            if not isinstance(content, str):
                raise ValueError("The LLM returned no JSON content.")
            result = BoneGenerationResult.model_validate_json(content)
    except httpx.TimeoutException as exc:
        raise HTTPException(status_code=504, detail="The LLM request timed out.") from exc
    except httpx.HTTPStatusError as exc:
        provider_status = exc.response.status_code
        if provider_status == 429:
            raise HTTPException(status_code=429, detail="Gemini rate limit reached. Check the AI Studio quota and try again later.") from exc
        if provider_status in (401, 403):
            raise HTTPException(status_code=502, detail="Gemini rejected the API key or this project's API access. Check the key and free-tier eligibility.") from exc
        raise HTTPException(status_code=502, detail=f"Gemini provider returned HTTP {provider_status}.") from exc
    except (httpx.HTTPError, KeyError, IndexError, ValueError, ValidationError) as exc:
        raise HTTPException(status_code=502, detail=f"Bone generation failed validation or provider communication: {exc}") from exc

    if len(result.bones) > request.max_bones:
        raise HTTPException(
            status_code=502,
            detail=f"The model returned {len(result.bones)} bones; the requested maximum is {request.max_bones}.",
        )
    if request.creature_name:
        result.creature_name = request.creature_name
    return result


def _save_generation(result: BoneGenerationResult) -> BoneGenerationResponse:
    generation_id = uuid.uuid4().hex
    created_at = datetime.now(timezone.utc).isoformat()
    output_path = OUTPUT_DIR / generation_id
    output_path.mkdir(parents=True, exist_ok=False)

    skeleton_path = output_path / "skeleton.json"
    preview_path = output_path / "preview.png"
    skeleton_path.write_text(result.model_dump_json(indent=2), encoding="utf-8")
    render_skeleton_preview(result, preview_path)

    return BoneGenerationResponse(
        generation_id=generation_id,
        created_at=created_at,
        model=LLM_MODEL,
        bone_count=len(result.bones),
        preview_url=f"/api/generation/bones/{generation_id}/preview.png",
        skeleton_url=f"/api/generation/bones/{generation_id}/skeleton.json",
        skeleton=result,
    )


async def _generate_and_save(request: BoneGenerationRequest) -> BoneGenerationResponse:
    result = await _call_llm(request)
    try:
        return _save_generation(result)
    except OSError as exc:
        raise HTTPException(status_code=500, detail=f"Could not save generated creature output: {exc}") from exc


@app.get("/", include_in_schema=False)
async def authoring_page() -> FileResponse:
    return FileResponse(WEB_DIR / "suite.html")


@app.get("/bones", include_in_schema=False)
async def bone_generator_page() -> FileResponse:
    return FileResponse(WEB_DIR / "index.html")


@app.get("/ide", include_in_schema=False)
async def ide_page() -> FileResponse:
    return FileResponse(WEB_DIR / "ide.html")


@app.get("/health")
async def health() -> dict[str, str]:
    return {
        "status": "ok",
        "service": SERVICE_NAME,
        "version": app.version,
        "model": LLM_MODEL,
        "configured": "true" if bool(LLM_API_KEY) else "false",
    }


@app.post("/api/generation/bones", response_model=BoneGenerationResponse)
async def generate_bones(request: BoneGenerationRequest) -> BoneGenerationResponse:
    return await _generate_and_save(request)


@app.post("/api/generation/bones/upload", response_model=BoneGenerationResponse)
async def upload_dossier(
    dossier: Annotated[UploadFile, File(description="Creature dossier in .md or .txt format")],
    creature_name: Annotated[str | None, Form()] = None,
    structural_notes: Annotated[str | None, Form()] = None,
    max_bones: Annotated[int, Form(ge=1, le=256)] = 64,
) -> BoneGenerationResponse:
    suffix = Path(dossier.filename or "").suffix.lower()
    if suffix not in {".md", ".txt"}:
        raise HTTPException(status_code=415, detail="Upload a Markdown (.md) or text (.txt) dossier.")
    raw = await dossier.read(MAX_DOSSIER_CHARS + 1)
    if len(raw) > MAX_DOSSIER_CHARS:
        raise HTTPException(status_code=413, detail=f"Dossier exceeds the {MAX_DOSSIER_CHARS}-character limit.")
    try:
        dossier_text = raw.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise HTTPException(status_code=415, detail="Dossier must be UTF-8 text.") from exc
    if len(dossier_text.strip()) < 40:
        raise HTTPException(status_code=422, detail="Dossier is too short; include its prose and structural description.")

    request = BoneGenerationRequest(
        creature_name=creature_name or None,
        dossier_text=dossier_text,
        structural_notes=structural_notes or None,
        max_bones=max_bones,
    )
    return await _generate_and_save(request)


@app.post("/api/generation/bones/image", response_model=BoneGenerationResponse)
async def generate_bones_from_image(
    reference_image: Annotated[UploadFile, File(description="Creature reference image: PNG, JPEG, or WebP")],
    creature_name: Annotated[str | None, Form()] = None,
    structural_notes: Annotated[str | None, Form()] = None,
    max_bones: Annotated[int, Form(ge=1, le=256)] = 64,
) -> BoneGenerationResponse:
    """Generate an editable skeletal starting point from a visual reference."""
    mime_type = (reference_image.content_type or "").lower()
    allowed_types = {"image/png", "image/jpeg", "image/webp"}
    if mime_type not in allowed_types:
        raise HTTPException(status_code=415, detail="Use a PNG, JPEG, or WebP reference image.")
    raw = await reference_image.read(MAX_REFERENCE_IMAGE_BYTES + 1)
    if len(raw) > MAX_REFERENCE_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Reference image exceeds the 8 MB limit.")
    try:
        with Image.open(io.BytesIO(raw)) as image:
            image.verify()
    except (UnidentifiedImageError, OSError) as exc:
        raise HTTPException(status_code=415, detail="The uploaded file is not a valid supported image.") from exc

    request = BoneGenerationRequest(
        creature_name=creature_name or None,
        dossier_text=(
            "Visual-reference-only creature brief. Build a practical skeletal structure "
            "that approximates the visible silhouette, body plan, appendages, and pose. "
            "Do not invent hidden anatomy as fact. Record uncertain inferences in bone notes."
        ),
        structural_notes=structural_notes or "Use the uploaded image as the primary visual reference.",
        max_bones=max_bones,
    )
    image_data_url = f"data:{mime_type};base64,{base64.b64encode(raw).decode('ascii')}"
    try:
        result = await _call_llm(request, image_data_url=image_data_url)
        return _save_generation(result)
    except OSError as exc:
        raise HTTPException(status_code=500, detail=f"Could not save generated creature output: {exc}") from exc


def _generation_file(generation_id: str, filename: str) -> Path:
    if len(generation_id) != 32 or any(char not in "0123456789abcdef" for char in generation_id):
        raise HTTPException(status_code=404, detail="Generation not found.")
    path = OUTPUT_DIR / generation_id / filename
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Generation output not found.")
    return path


@app.get("/api/generation/bones/{generation_id}/preview.png")
async def get_preview(generation_id: str) -> FileResponse:
    return FileResponse(
        _generation_file(generation_id, "preview.png"),
        media_type="image/png",
        filename=f"{generation_id}-bone-preview.png",
    )


@app.get("/api/generation/bones/{generation_id}/skeleton.json")
async def get_skeleton(generation_id: str) -> FileResponse:
    return FileResponse(
        _generation_file(generation_id, "skeleton.json"),
        media_type="application/json",
        filename=f"{generation_id}-skeleton.json",
    )


@app.get("/api/generation/bones/{generation_id}")
async def get_generation(generation_id: str) -> dict[str, object]:
    path = _generation_file(generation_id, "skeleton.json")
    skeleton = json.loads(path.read_text(encoding="utf-8"))
    return {
        "generation_id": generation_id,
        "bone_count": len(skeleton.get("bones", [])),
        "preview_url": f"/api/generation/bones/{generation_id}/preview.png",
        "skeleton_url": f"/api/generation/bones/{generation_id}/skeleton.json",
        "skeleton": skeleton,
    }
