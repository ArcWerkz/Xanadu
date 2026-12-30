# Xanadu Creature Generator

An offline authoring tool for turning creature dossiers into validated skeletons, procedural anatomy, textured 3D previews, and runtime-ready GLB assets.

## Run locally

Python 3.11+:

```bash
python -m venv .venv
# activate it
pip install -r requirements.txt
cp .env.example .env
# set GEMINI_API_KEY in .env (optional; required for AI bone generation)
uvicorn app.main:app --reload --host 127.0.0.1 --port 8001
```

Open http://127.0.0.1:8001/. The authoring page includes a dossier-to-skeleton stage, a procedural 3D turntable room, GLB export, and texture-map transfer.

## Generation stages

1. Submit a Markdown/text dossier and optional structural constraints.
2. Generate and validate a connected skeleton (+Y up, +Z forward, +X creature-left).
3. Build procedural anatomy constrained by the skeleton in the browser.
4. Generate procedural material maps and inspect the model in the turntable room.
5. Export an approved GLB for the game runtime.

The 3D viewer and anatomy construction run locally in the browser. No LLM request occurs during runtime enemy spawning. If no LLM key is configured, the service returns a deterministic fallback skeleton so the authoring and geometry workflow remains testable.

## Texture map transfer

Load a detailed source GLB and a lower-resolution proxy GLB. The tool projects source material color onto the proxy's UV layout by casting from proxy surface samples onto the source surface. It creates a new proxy albedo map at a selectable resolution. Source and proxy must share the same orientation and approximate scale; the projection is geometric, not semantic. UV seams, occluded surfaces, mismatched topology, and large shape differences may need manual cleanup.

## Outputs

Generated session data is saved under `generated/<generation_id>/`:
- `skeleton.json`
- `generation.json`

The browser exports textured `.glb` assets directly using Three.js GLTFExporter. Review the exported asset before adding it to the approved runtime catalogue.

## API

- `GET /health`
- `GET /`
- `POST /api/generation/bones` JSON dossier request
- `POST /api/generation/bones/upload` multipart Markdown/text dossier
- `GET /api/generation/bones/{generation_id}`
- `GET /api/generation/bones/{generation_id}/skeleton.json`

Set `GEMINI_API_KEY` (or `LLM_API_KEY`), `LLM_MODEL`, and optionally `LLM_BASE_URL` to configure an OpenAI-compatible model endpoint. Keep keys in the local environment; never commit credentials.
