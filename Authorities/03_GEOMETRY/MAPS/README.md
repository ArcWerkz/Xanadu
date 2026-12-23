# Dungeon Map Catalogue

Place authored, uncompressed 24-bit BMP maps in this directory.

- Filename without extension is the runtime map ID.
- Example file: `crypt_001.bmp`
- Runtime request: `GEOMETRY_AUTHORITY.buildMap("crypt_001")`
- Add each available map ID to `catalogue.json`. The main menu chooses one entry at random for its background.

## BMP requirements

- Windows BMP, 24-bit BI_RGB, uncompressed.
- Odd pixel width and height, each at least 9.
- Dimensions are `(2W+1) × (2H+1)` for a logical map of W × H cells.
- Exact palette colors and terrain/edge pixel positions are defined by the Dungeon Map Designer and Dungeon Builder.
- Do not resave through software that changes the image's colors or dimensions.
## Room markers and door edges

The companion `.objects.json` sidecar stores room placements independently of BMP terrain and edge pixels.

- **Player Position** is stored in `startPosition` with a cardinal `direction`: 0 north, 1 east, 2 south, 3 west. It must be on beige start-room terrain.
- **Boss Marker** and **Stalker Spawn Marker** are tile-centered placements on brown room or beige start-room terrain. They register a map-positioned Boss or Stalker Yōma encounter.
- **Rusty Key**, **Silver Key**, and **Boss Key** are tile-centered room or start-room placements. Each marker assigns one corresponding key to one Yōma that spawns in that room; the defeated carrier drops the key.
- Red locked-door edge runs are interpreted as doors. One consecutive edge is a single door (Rusty Key), two are a double door (Silver Key), and three or more are a grand door (Boss Key). Green edges remain open passages; yellow edges remain Nurikabe walls.
- Keys are retained after opening a matching door. A door opens on the first successful passage attempt by a Player carrying its matching key.
