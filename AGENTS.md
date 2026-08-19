# AGENTS.md

Top-down RPG prototype: Phaser 3.90 + TypeScript + Vite, with Spine skeletal animation
(`@esotericsoftware/spine-canvas` 4.3) rendered into a Phaser texture. Runs in Termux on
Android (hence `host: '0.0.0.0'` and `base: './'` in `vite.config.ts`).

## Commands

- `npm run dev` — dev server on port 3000, all interfaces (open on phone via LAN IP).
- `npm run build` — `tsc && vite build`; **tsc is the only typecheck/lint gate**.
- `npx tsc --noEmit` — fast check while iterating.
- No tests, no linter, no formatter, no CI. Strict TS (`strict: true`), ESM-only (`"type": "module"`).
- Debug pages (dev server only, files in `public/`): `/spine-test.html` (spine-canvas smoke test
  with on-screen log), `/show-sprite.html`.

## Non-obvious architecture

- **Renderer is `Phaser.CANVAS` on purpose** (`src/main.ts`). Spine is rendered by
  `spine-canvas` onto an offscreen 2D canvas (`SpineCharacter`), then blitted into a Phaser
  `CanvasTexture` every frame (`GameScene.loadSpineAsync`/`update`). Do not switch to
  `Phaser.WEBGL`/`AUTO` without reworking this bridge.
- **Two player render paths coexist in `GameScene`**: the spritesheet `Player` (arcade
  physics body + fallback visual) and a Spine overlay image that follows it. On Spine load
  success the spritesheet is hidden; on failure/runtime error it falls back. Movement/physics
  always run on `Player` regardless.
- **`SpinePlayer.ts` and `EquipmentSystem.ts` are NOT wired into the game.** `GameScene`
  uses `Player` + `SpineCharacter` directly; equipment/swapping exists only as unused
  scaffolding. Don't assume equipment visibly works.
- Tile textures (`tile_*`, `slash`) are generated procedurally at runtime in
  `BootScene.generateTileTextures()` — there are no tile image files.
- `public/spritesheet.png` is sliced **at runtime** by `BootScene.cropPlayerFrames()` into
  `pf_0..pf_23` (8 cols × 3 rows; near-white background is made transparent in code).
  `PLAYER_FRAME_MAP` in `BootScene.ts` maps direction → [idle, walk1, walk2] frames.

## Asset pipeline

- `gen_atlas.py` (stdlib-only Python 3, no PIL) regenerates `public/spine/char.png` — a 256×256
  atlas of character parts drawn with rect/circle calls. **Its region offsets must stay in
  sync with the hand-maintained `public/spine/char.atlas`** (each part's `xy:` in the .atlas
  matches the commented section offsets in the script). Change one → change the other.
- Spine skeleton `public/spine/char.json`: slots are exactly `legs, body, head, weapon`;
  animations are `idle`, `walk`, `attack_slash`. Attachment names in
  `EquipmentSystem.EQUIPMENT_DB` must match names inside the skeleton or `setAttachment`
  silently no-ops.
- Spine assets are loaded via runtime `fetch` from `public/`, not through Phaser's loader.

## Gotchas

- `opencode.json` contains a plaintext API key and is **not** in `.gitignore` — never commit it.
- `BootScene.ts` has uncommitted changes in the working tree; check `git diff` before assuming
  committed state matches.
