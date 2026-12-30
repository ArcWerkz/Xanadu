# Xanadu Creature Generator

A small Python authoring service inside the Xanadu repository. Submit a creature dossier, generate a validated bone hierarchy, and inspect a two-view image preview drawn from the generated bone coordinates.

## Recommended model: Gemini Helium

The default provider is Google Gemini through its OpenAI-compatible API:
- Model: `gemini-helium`
- API base: `https://generativelanguage.googleapis.com/v1beta/openai`
- Key setup: [Google AI Studio API keys](https://aistudio.google.com/apikey)

Google currently lists Gemini Helium Standard input and output tokens as free of charge on the Free tier. The free tier has usage limits and is not guaranteed to be available to every account/project. Check the quota and eligibility shown in your AI Studio account.

**Data-use warning:** Google states that content submitted on the Free tier may be used to improve its products. Do not submit confidential or sensitive material through a Free-tier key unless you are comfortable with those terms. Google's Paid tier says submitted content is not used to improve its products.

Gemini's OpenAI-compatible interface lets this service use the existing provider adapter. The model can be changed through `LLM_MODEL`; another compatible provider can be configured through `LLM_BASE_URL` and `GEMINI_API_KEY` (or `LLM_API_KEY`).

## Setup

Requirements: Python 3.11+.

From this directory:

```bash
python -m venv .venv
```

Activate the virtual environment, then:

```bash
pip install -r requirements.txt
```

Copy `.env.example` to `.env`, then paste your Google AI Studio key into `GEMINI_API_KEY`.

Start the service:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8001
```

Open the Creature Workshop at:

`http://127.0.0.1:8001/`

The original bone-only form remains available at `http://127.0.0.1:8001/bones`.

Health check: `http://127.0.0.1:8001/health`

Interactive API documentation: `http://127.0.0.1:8001/docs`

## Browser-only procedural creature preview

The GitHub Pages workshop can load the existing runtime Yōma geometry directly, without starting the Python API or configuring an AI key. The browser imports:

- `../CREATURE_LIBRARY/runtime/yoma/YOMA_ROSTER.js` for canonical creature definitions.
- `../CREATURE_LIBRARY/runtime/yoma/YOMA_GENERATOR.js` for the same procedural model builders used by the game.

Choose an implemented Yōma from **Existing procedural creature** and select **Load runtime creature**. The Workshop displays a cloned instance of the cached procedural template in its Three.js turntable and can export that model as a binary GLB. The generator's cached template is not modified; geometry and materials are cloned for the authoring view.

This path currently covers the 13 registered Yōma builders, including the two Talkers. It previews existing procedural creatures; it does not yet invent a new creature from a reference image or expose all procedural parameters as editable controls. The AI-assisted reference-to-skeleton workflow below remains separate and still requires the Python API.

## Creature Workshop (alpha)

The root page is now a Substance Painter-inspired authoring workspace with a reference-image input, design brief, interactive Three.js rig turntable, generated bone list, a first-pass rig-derived surface proxy blockout, and rig JSON export.

**GitHub Pages note:** Pages serves the static workshop UI only; it does not run the FastAPI generation endpoints. When opening this UI from a `github.io` URL, set **Generation service URL** to the origin of a separately running instance of this Python service. Configure that service with `GENERATOR_CORS_ORIGINS` including the exact GitHub Pages origin (for example, `https://arcwerkz.github.io`) before using image or dossier generation. The browser then posts generation requests to that API origin. No backend URL is assumed or hard-coded. Upload a PNG, JPEG, or WebP reference (maximum 8 MB) to `POST /api/generation/bones/image`; the service sends the image and design notes to the configured vision-capable model and validates the returned skeleton using the same hierarchy rules as text generation. Text-only briefs are submitted through the existing dossier upload endpoint.

Generation first produces a skeletal blockout. The **Build surface proxy** control converts the rig segments into overlapping capsule and joint surfaces for silhouette review; this is a segmented proxy, not a watertight sculpt or retopologized production mesh. Texture-map slots currently accept local file selections and show filenames only; they do not yet upload, preview pixels, bake, paint, or transfer UV-space maps. The proxy exporter writes the current segmented blockout as a binary GLB. Its primitive parts have UV coordinates, and the workshop reports mesh-part and UV coverage counts. This is not a packed UV atlas: surface fusion, retopology, atlas packing, map transfer/baking, and editable material layers remain later stages. The generated rig is a provisional structural interpretation of the visible reference, and hidden anatomy must be reviewed.

## Submit a dossier

The browser page accepts Markdown (`.md`) or text (`.txt`) dossiers. It sends the file to:

`POST /api/generation/bones/upload`

Optional form fields: `creature_name`, `structural_notes`, and `max_bones`.

The JSON API remains available for backend callers:

`POST /api/generation/bones`

Example JSON body:

```json
{
  "creature_name": "Tsuchigumo",
  "dossier_text": "Paste at least 40 characters of dossier prose here.",
  "structural_notes": "Optional structural constraints.",
  "max_bones": 64
}
```

## Generated outputs

Each successful generation is saved under `generated/<generation_id>/`:
- `skeleton.json` — validated bone hierarchy and anatomy summary.
- `preview.png` — front and side orthographic projections rendered from the actual bone endpoints.

The API response includes:
- `generation_id`
- `skeleton` — full structured result
- `preview_url` — image endpoint
- `skeleton_url` — downloadable JSON endpoint

Retrieve a generation with `GET /api/generation/bones/{generation_id}`. Retrieve its image or JSON directly using the returned URLs.

The preview is a technical projection of the generated skeleton, not a diffusion-generated concept illustration. It cannot invent anatomy independently of the bone data.

## Coordinate convention

+Y is up, +Z is forward, +X is creature-left. Coordinates are unitless in creature-local rest-pose space. The longest dimension is normalized to approximately 1.0 and the bounding-box center is at the origin.

## Current boundary

Implemented in this stage: browser creature workshop, image and dossier input, Gemini-compatible vision/text interpretation, skeletal validation, interactive 3D rig turntable, PNG front/side preview, rig JSON export, segmented surface proxy generation, proxy UV inspection, and binary GLB export.

Not implemented yet: physical anatomy construction, marching-cubes surface extraction, diffusion texture generation, texture painting and UV map transfer/baking, unified/watertight proxy geometry, production UV-atlas packing, asset approval/catalogue integration, authentication, or production deployment. Keep the service local/private until authentication and deployment hardening are added.


## Browser IDE companion

The repository editor is available at `/ide` on the same hosted service. It is a browser-based companion for browsing and editing text files in the Xanadu repository.

### Connect GitHub

1. Create a **fine-grained personal access token** in GitHub Settings → Developer settings → Personal access tokens.
2. Restrict the token to the `ArcWerkz/Xanadu` repository.
3. Grant **Contents: Read and write** permission. No other repository permissions are required.
4. Open `/ide`, paste the token into the connection field, and connect.

The token is held only in the active page's memory. It is not sent to the generator backend, written to local storage, or committed to the repository. The browser sends GitHub API requests directly to `api.github.com`. Disconnecting or reloading the page clears the in-memory token; connect again when needed.

### Editing

- Browse repository directories and open text files.
- Edit the selected file in the browser.
- Save creates a GitHub commit directly on `main`.
- The editor uses the file's current Git blob SHA when saving; if another change has replaced that file, GitHub rejects the stale update rather than silently overwriting it.
- Create new text files in a selected repository directory.

This first version is a lightweight repository editor, not a full local IDE or terminal. It does not execute code, install packages, or deploy the service. Deployment remains a separate operation.


### Editor guidance

The IDE keeps secondary instructions contextual: hover a control or move keyboard focus to it to reveal its tooltip. The tooltip closes when the pointer leaves the control or focus moves elsewhere. Repository entries identify their full path on hover/focus; connection, file creation, and save controls explain their action without leaving permanent instructional copy in the workspace.
