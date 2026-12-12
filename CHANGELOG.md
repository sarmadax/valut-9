# Changelog

## [1.0.0] — Release Build

### Added
- **Deterministic 60 Hz Core Simulation (`src/core/`)**: Fixed-step loop (`1/60s`, max 5 substeps/frame), seedable FNV/Mulberry RNG, typed EventBus, and strict architecture enforcing zero DOM/Phaser/browser dependencies in core systems.
- **Stealth, Perception & Security Mechanics**:
  - Walk, Sneak, and Run gaits with normalized diagonal movement, custom circle-vs-grid collision, shadow zones (`0.5x` sight range), and hiding closets.
  - Guard Finite State Machine (`Patrol`, `Suspicious`, `Investigate`, `Chase`, `Search`, `Return`), A* pathfinding, DDA raycast line-of-sight, and noise BFS propagation around walls.
  - Sinusoidal surveillance cameras, static & warning-blink laser beams, hackable terminals, keycards, keypads (`3`-strike alarm), and L09–L10 Level-4 security lockdown with security gate closure and reinforcements.
  - Tactical tools unlocked by chapter progression: Sound Decoy (L07+), EMP Pulse (L08+), and Radar Scanner (L09+).
- **5 Interactive Minigames**: 4-digit Keypad, Flow Circuit (guaranteed-solvable 3x3 & 4x4 BFS pipes), Ring Lock Timing, Colorblind-Safe Sequence Memory, and Uniquely Solvable Wiring Logic.
- **10 Handcrafted Campaign Levels + Daily Challenge**: Static reachability validator, headless BFS stealth solver proving every level L01–L10 has a ghost route, and deterministic daily challenge modifier rotation (`mirror`, `no_tools`, `no_recon`, `mandatory_loot`).
- **Blueprint Noir Renderer & Adaptive Audio**: Phaser 4.2.1 scene renderer with dynamic LOS vision polygons across 5 facility environment themes, crisp procedural Canvas textures, and 3-layer Web Audio stealth/alert/chase synthesizer.
- **Bilingual RTL/LTR UI, Progression & Resilient Save**: Full Arabic (RTL) and English (LTR) dictionaries with spatially locked canvas/minimap/recon views, 6 multi-tier upgrades, 6 achievements + suit cosmetics, and FNV-1a checksummed LocalStorage persistence with backup auto-recovery and JSON export/import.
- **PWA & Verification Suite**: Service worker + Web App Manifest (`/public/sw.js`, `/public/manifest.webmanifest`), CI workflow, level validator/solver CLI, and 35 automated Vitest tests.
