# VAULT 09

A top-down 2D **Blueprint Noir** stealth and heist game featuring deterministic 60 Hz simulation, line-of-sight guard AI, electronic security grids, tactical minigames, and full Arabic (RTL) & English (LTR) localization.

## Features
- **10-Mission Campaign**: Two escalating chapters covering pawnshops, warehouses, museums, labs, and the Central Bank Vault.
- **Plan Before You Move**: Pre-mission Recon Blueprint with guard patrol speed preview (`1x`/`2x`/`4x`), adjustable map zoom, and post-fail inspection marker.
- **5 Puzzle Systems**: Keypad codes, Pipe Flow terminals, Rotating Ring locks, Sequence memory arrays, and Logic Wiring panels.
- **Tools & Upgrades**: Sound Decoys, EMP Pulses, and Radar Scanners paired with 6 permanent field upgrades and achievement cosmetics.
- **Daily Challenge**: Deterministically seeded daily heist contract with special modifiers.
- **Offline PWA Support**: Playable desktop & mobile landscape experience with auto-recovering local saves.

## Controls
- **Move**: `WASD` or Arrow keys (mobile: left virtual joystick)
- **Sneak**: Hold/Toggle `Shift` (silent movement, reduced detection)
- **Run**: Hold `Space` (faster movement, emits footstep noise)
- **Interact / Hide / Hack**: `E`
- **Tactical Tools**: `1` Decoy, `2` EMP, `3` Scanner (with pointer/click targeting for Decoy)
- **Minimap / Pause**: `M` / `Esc`

## Commands
```bash
npm install
npm run dev       # Start local dev server on port 3000
npm run lint      # Strict TypeScript check + ESLint architectural validation
npm test          # Run 35 Vitest unit, solver, puzzle, save, and progression tests
npm run build     # Build production bundle in dist/
npx tsx src/tools/validateLevels.ts  # Validate all L01..L10 levels
npx tsx src/tools/solveLevels.ts     # Verify BFS ghost stealth route on L01..L10
```
