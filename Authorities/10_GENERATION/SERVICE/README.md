# Xanadu Creature Generator Service

A small authoring backend located inside the Xanadu repository. The first implemented stage converts creature dossier text into a validated skeletal definition. Later stages will consume that definition to build anatomy and generate the final surface and textures.

## Runtime

- Python 3.11+
- FastAPI
- An OpenAI-compatible chat-completions endpoint for the LLM

The LLM provider is configurable. No model vendor or model name is hard-coded into the generator.

## Setup

From this directory:

```bash
python -m venv .venv
```

Activate the virtual environment, then install dependencies:

```bash
pip install -r requirements.txt
```

Copy `.env.example` to `.env` and set `LLM_API_KEY` and `LLM_MODEL`. Set `LLM_BASE_URL` to the provider's OpenAI-compatible API root. The service loads these values at startup. Do not commit `.env`.

Start the service:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8001
```

Health check: `GET http://127.0.0.1:8001/health`

Interactive API documentation: `http://127.0.0.1:8001/docs`

## First builder: bone generation

`POST http://127.0.0.1:8001/api/generation/bones`

Example request:

```json
{
  "creature_name": "Tsuchigumo",
  "dossier_text": "Paste the creature's prose and structural description here.",
  "structural_notes": "Optional constraints or clarifications.",
  "max_bones": 64
}
```

The response is a normalized JSON skeleton containing:
- A creature anatomy summary and body-plan classification.
- One root bone and a connected parent-child hierarchy.
- Bone head/tail endpoints in creature-local rest-pose coordinates.
- Joint type, anatomical role, and construction notes.

Coordinate convention: +Y up, +Z forward, +X creature-left. Coordinates are unitless, with the longest overall creature dimension normalized to approximately 1.0 and the bounding-box center at the origin.

The API validates unique IDs, parent references, a single root, non-zero bone lengths, and cycles before returning a result.

## Calling it

The browser and any game-side/backend process use the same HTTP endpoint and JSON contract. Example browser request:

```js
const response = await fetch("http://127.0.0.1:8001/api/generation/bones", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    creature_name: "Tsuchigumo",
    dossier_text: dossierText
  })
});
const skeleton = await response.json();
```

For a browser hosted on a different origin, add that origin to `GENERATOR_CORS_ORIGINS`.

## Current boundary

Implemented: service bootstrap, health route, configurable LLM adapter, bone-generation route, response schema, and hierarchy validation.

Not implemented yet: dossier-file ingestion, anatomical volume/mesh generation, marching-cubes extraction, diffusion texture generation, asset preview/approval, GLB export, authentication, and deployment configuration. Keep this authoring service private/local until authentication and deployment hardening are added.
