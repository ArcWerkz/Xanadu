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
