from __future__ import annotations

import os
from typing import Annotated

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field, ValidationError, model_validator

load_dotenv()

SERVICE_NAME = "Xanadu Creature Generator"
LLM_BASE_URL = os.getenv("LLM_BASE_URL", "https://api.openai.com/v1").rstrip("/")
LLM_API_KEY = os.getenv("LLM_API_KEY", "")
LLM_MODEL = os.getenv("LLM_MODEL", "")
LLM_TIMEOUT_SECONDS = float(os.getenv("LLM_TIMEOUT_SECONDS", "120"))
MAX_DOSSIER_CHARS = int(os.getenv("MAX_DOSSIER_CHARS", "50000"))

DEFAULT_CORS_ORIGINS = "http://localhost:8000,http://127.0.0.1:8000,http://localhost:5173,http://127.0.0.1:5173"
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("GENERATOR_CORS_ORIGINS", DEFAULT_CORS_ORIGINS).split(",")
    if origin.strip()
]

app = FastAPI(
    title=SERVICE_NAME,
    version="0.1.0",
    description="Authoring API for converting Xanadu creature dossiers into validated skeletal definitions.",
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


SYSTEM_PROMPT = """You are the anatomical and skeletal interpreter for the Xanadu creature authoring pipeline.
Convert the supplied creature dossier and structural notes into a practical skeletal definition for a simple game creature model.

Treat the dossier as the source of truth. Preserve described anatomy, silhouette-defining structures, limb counts, body segments, and locomotion. Do not add decorative anatomy or extra appendages that contradict the dossier. Where a detail is genuinely unspecified, choose the simplest structurally plausible solution and identify that assumption in the relevant bone notes.

Important:
- A bone is a structural rig element; it does not imply the creature has biological bones.
- Represent all articulated structures needed to build and pose the described creature.
- Use one connected hierarchy with exactly one root.
- Every non-root bone must reference an existing parent bone ID.
- Give bones stable snake_case IDs.
- Bone head and tail are endpoints in creature-local rest-pose coordinates.
- Coordinate convention: +Y is up, +Z is forward, +X is the creature's left.
- Coordinates are unitless. Normalize the creature's longest overall dimension to approximately 1.0 and place the bounding-box center at the origin.
- Parent-child relationships define hierarchy. Place connected joints at matching or nearly matching endpoints.
- Use sensible joint_type labels such as fixed, hinge, ball, or flexible; do not imply animation sophistication that the anatomy does not support.
- Include a root/pelvis/central-body bone appropriate to the body plan. Non-humanoid creatures must not be forced into a humanoid skeleton.
- Return only valid JSON matching the requested fields. Do not include markdown fences or commentary.

Return this object:
{
  "schema_version": "1.0",
  "creature_name": "string",
  "anatomy_summary": "short summary grounded in the dossier",
  "body_plan": "concise structural classification",
  "coordinate_system": "the coordinate convention used",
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


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "service": SERVICE_NAME, "version": app.version}


@app.post("/api/generation/bones", response_model=BoneGenerationResult)
async def generate_bones(
    request: BoneGenerationRequest,
) -> BoneGenerationResult:
    if not LLM_API_KEY or not LLM_MODEL:
        raise HTTPException(
            status_code=503,
            detail="LLM is not configured. Set LLM_API_KEY and LLM_MODEL in the service environment.",
        )

    user_prompt = (
        f"Creature name: {request.creature_name or 'Derive from dossier'}\n"
        f"Maximum bones: {request.max_bones}\n\n"
        f"DOSSIER:\n{request.dossier_text}\n\n"
        f"STRUCTURAL NOTES:\n{request.structural_notes or 'None supplied.'}\n\n"
        "Generate the skeletal definition. Keep the bone count within the requested maximum."
    )

    payload = {
        "model": LLM_MODEL,
        "temperature": 0.2,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_prompt},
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
        raise HTTPException(
            status_code=502,
            detail=f"LLM provider returned HTTP {exc.response.status_code}.",
        ) from exc
    except (httpx.HTTPError, KeyError, IndexError, ValueError, ValidationError) as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Bone generation failed validation or provider communication: {exc}",
        ) from exc

    if len(result.bones) > request.max_bones:
        raise HTTPException(
            status_code=502,
            detail=f"The LLM returned {len(result.bones)} bones; the requested maximum is {request.max_bones}.",
        )

    if request.creature_name:
        result.creature_name = request.creature_name

    return result
