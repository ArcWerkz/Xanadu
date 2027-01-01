# Map-Map Object Asset Library

Each category has its own directory. Each imported model gets a stable asset-ID folder containing one model, an `asset.json` manifest, and five texture variants:

`<Category>/<asset-id>/model.glb`
`<Category>/<asset-id>/asset.json`
`<Category>/<asset-id>/Textures/Floor-1/` through `Floor-5/`

The same model can therefore participate in all five visual floor themes without duplicating geometry. Each theme supplies its own texture set. The asset manifest declares model path, pivot, default transform, supported floor types, material profile, and texture channel paths.

Categories are Floor, Wall, Torch, Prop, Pillar, and Skybox. Skybox assets are environment resources; their per-type environment files live directly in the selected skybox asset folder rather than under a mesh texture folder.

No production model assets are being added by this scaffolding commit. The folders are intentionally empty until assets are imported through the future Map-Map asset workflow.
