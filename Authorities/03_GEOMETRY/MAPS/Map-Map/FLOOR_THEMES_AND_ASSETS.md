# Map-Map — Floor Themes and Asset Folders

## Purpose

Map-Map owns five independently configurable visual floor types: **1, 2, 3, 4, and 5**.

This selector is separate from the existing combat terrain/battle-room classification. Do not rename or overload `battleFloorType`, whose values describe gameplay terrain such as `battleRoom`, `bossRoom`, and `stalkerRoom`.

## Theme slots

Each visual floor type has its own configuration:

| Slot | Configuration |
|---|---|
| Floor | Model/profile selection and texture set |
| Wall | Model/profile selection and texture set |
| Torch | Model selection, orientation/pivot data, and texture set |
| Prop | Model selection and texture set |
| Pillar | Model selection, orientation/pivot data, and texture set |
| Skybox | Enable/disable toggle, then asset selection when enabled |

Each slot is independently configurable for all five types. Changing Floor Type 2 must not mutate the other four configurations.

The skybox toggle is explicit. When disabled, no theme skybox is loaded. When enabled, a skybox asset must be selected and validated.

## Asset folder convention

Canonical root: `Authorities/03_GEOMETRY/MAPS/Map-Map/`

~~~text
Map-Map/
  README.md
  MAP_MAP_DOSSIER.md
  FLOOR_THEMES_AND_ASSETS.md
  ROOM_OWNERSHIP_INTEGRATION.md
  Objects/
    Floor/<asset-id>/
      model.glb
      asset.json
      Textures/Floor-1/
      Textures/Floor-2/
      Textures/Floor-3/
      Textures/Floor-4/
      Textures/Floor-5/
    Wall/<asset-id>/
      model.glb
      asset.json
      Textures/Floor-1/ ... Textures/Floor-5/
    Torch/<asset-id>/
      model.glb
      asset.json
      Textures/Floor-1/ ... Textures/Floor-5/
    Prop/<asset-id>/
      model.glb
      asset.json
      Textures/Floor-1/ ... Textures/Floor-5/
    Pillar/<asset-id>/
      model.glb
      asset.json
      Textures/Floor-1/ ... Textures/Floor-5/
    Skybox/<asset-id>/
      asset.json
      Floor-1/ ... Floor-5/
~~~

The model is stored once in its asset folder. Texture variants live beneath that same folder, separated by visual floor type. This avoids duplicating identical geometry for five themes while allowing each theme to supply different surface treatments.

Texture folders may contain the channels supported by the selected material profile, such as base color/diffuse, normal, roughness, ambient occlusion, metallic, and emissive. The asset manifest declares which files exist; do not assume every channel is mandatory.

Skybox assets are environment resources rather than ordinary placed meshes, so their per-type environment files are stored directly under the selected skybox asset.

## Asset manifest

Each model folder has an `asset.json` manifest containing at minimum:

- Stable `assetId` and category matching its parent folder.
- Model file path and format.
- Default scale and orientation.
- Pivot/pin definition.
- Supported visual floor types.
- Per-floor-type texture file map.
- Material profile/reference and asset schema version.

Paths must be relative to the Map-Map asset root, validated against traversal, and resolved consistently by both editor and runtime. The manifest is authoritative; folder names alone are not sufficient metadata.

## XMAP theme payload

Store theme selection and configuration in the existing per-floor Map-Map envelope, with a separately versioned theme section. Suggested shape:

~~~json
{
  "version": 1,
  "data": {
    "visualFloorType": 1,
    "floorThemes": {
      "1": {
        "floor": { "assetId": "stone_floor_a" },
        "wall": { "assetId": "masonry_wall_a" },
        "torch": { "assetId": "iron_torch_a" },
        "prop": { "assetId": "wooden_prop_set_a" },
        "pillar": { "assetId": "granite_pillar_a" },
        "skybox": { "enabled": false, "assetId": null }
      },
      "2": {},
      "3": {},
      "4": {},
      "5": {}
    }
  }
}
~~~

This is a proposed schema, not an existing runtime contract. Implement it only with validation, backward-compatible defaults, and tests. The selected type and all five configurations belong to the authored floor; changing the selected type is a selection operation, not a destructive theme rewrite.

## Runtime behavior

- Resolve the selected visual floor type for the active map floor.
- Load only the asset references selected by that type.
- Resolve each category's material/texture variant from its matching `Textures/Floor-N` directory.
- Apply the skybox only when its toggle is enabled and its asset reference is valid.
- Keep model geometry reusable; avoid duplicating geometry per floor type.
- Cache loaded assets by stable asset ID and texture variant, and dispose unused GPU resources according to the owning cache lifecycle.
- If a required asset is missing or invalid, surface a clear authoring/validation error. Do not silently substitute a different theme.

## Map-Map UI placement

The Floor Type selector and all six theme slots belong in Map-Map. The Map Designer remains the 2D layout/placement tool and should not duplicate these controls.

The UI flow is: select Floor Type 1–5; configure Floor, Wall, Torch, Prop, and Pillar; configure each slot's texture inputs; toggle Skybox; select its asset if enabled; preview staged changes in the Viewfinder; confirm RECOMPILE.

## Implementation gaps

- The repository has a general material/texture library and per-target material overrides, but no five-type theme registry.
- There is no dedicated Map-Map model asset folder in the audited branches.
- The current Material tab inspects existing runtime material profiles; it is not the requested per-floor-type texture input workflow.
- The existing XMAP `mapMap` envelope can carry additive theme data, but the new theme section needs explicit validation and runtime consumption.
