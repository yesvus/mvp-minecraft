# Minecraft MVP (Persistent Editable Voxel Canvas)

Minimal browser-only Minecraft-style MVP built with TypeScript, Vite, and three.js.

## Features

- First-person camera with mouse look and `WASD` movement (`Space` up, `Shift` down).
- Editable voxel world (`64 x 32 x 64`) with block place/remove.
- Multiple placeable block types (`DIRT`, `STONE`, `WOOD`) with scroll-wheel selection.
- Block interaction via camera raycast (3D DDA voxel traversal).
- Efficient mesh generation with:
  - face culling (only visible faces are emitted)
  - chunked geometry (`16 x 16 x 16` chunks)
  - per-chunk rebuild on local block edits
- Persistence:
  - auto-save to `localStorage` on block edits
  - JSON export/download
  - JSON import/upload
- Minimal HUD with mode, target coords, player coords, status messages, and sensitivity slider.
- WebGL fallback message if rendering is unavailable.

## Run

```bash
npm install
npm run dev
```

Open the printed local URL (usually [http://localhost:5173](http://localhost:5173)).

Equivalent start command:

```bash
npm start
```

## Controls

- Click canvas: pointer lock
- Mouse: look
- `W A S D`: move horizontally
- `Space`: move up
- `Shift`: move down
- Left click: remove targeted block (`AIR`)
- Right click: place currently selected block adjacent to targeted face
- Mouse wheel: cycle selected block type
- Right-click browser menu is disabled on canvas

## Save Data Format

Save schema (compact sparse packed block representation):

```json
{
  "version": 2,
  "dims": [64, 32, 64],
  "blocks": [1, 18, 35]
}
```

- `version`: schema version.
- `dims`: `[x, y, z]` world dimensions.
- `blocks`: packed integers storing both `index` and `blockType` for non-air blocks.
- packing: `packed = (index << 4) | blockType`.

Block type ids:

- `1` = `DIRT`
- `2` = `STONE`
- `3` = `WOOD`

Backward compatibility: v1 saves with `solids` are still accepted.

Flat index mapping is:

```ts
index = x + sizeX * (z + sizeZ * y)
```

LocalStorage key: `minecraft-mvp-world`

## Sanity Check Script

Validate an exported JSON file:

```bash
npm run check:save -- ./minecraft-mvp-world.json
```

Checks:
- valid `dims`
- valid block array for v1/v2 format
- non-zero non-air block count
- indices and block types in range

## Project Structure

```txt
.
├── index.html
├── src
│   ├── main.ts
│   ├── styles.css
│   └── engine
│       ├── chunkMesher.ts      # chunk meshes + face-culling geometry
│       ├── persistence.ts      # serialize/deserialize + localStorage
│       ├── playerController.ts # pointer lock + movement/look
│       ├── raycast.ts          # 3D DDA voxel raycast
│       ├── types.ts            # shared types
│       └── world.ts            # voxel world data model
└── scripts
    └── verify-save.mjs         # minimal save-file sanity checker
```

## Architecture Notes

- `VoxelWorld` stores blocks in a `Uint8Array` with typed helpers for bounds/indexing.
- Rendering uses one `BufferGeometry` mesh per chunk.
- On edit, only the touched chunk and boundary-neighbor chunks are rebuilt.
- Raycast uses grid traversal instead of mesh triangle raycast to target exact voxels and faces.

## Demo Reproduction Steps

1. Run `npm install` and `npm run dev`.
2. Open the app, click to lock pointer, move to a block.
3. Remove blocks with left-click and place with right-click.
4. Reload page and confirm edits persist.
5. Click `Export JSON`, then re-import the same file with `Import JSON` to restore state.

## Extension Ideas (Out of MVP Scope)

- World chunk streaming for larger maps.
- Collision/gravity and grounded movement.
