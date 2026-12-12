# VAULT 09 — AI & Engineering Rules

Source of truth: `docs/VAULT_09_MASTER_PLAN.md` (and attached `VAULT_09_MASTER_PLAN_d7c5d621.md`).

## Stack
- **TypeScript** (`strict: true`, no `any`, no magic numbers outside `src/core/config.ts`)
- **React** (UI & screens only; never runs simulation loops)
- **Phaser 4.2.1** (pinned exact version; rendering, camera, input, and audio only)
- **Vite**, **Vitest**, **ESLint**, **Playwright**

## Architecture & Module Boundaries
1. **`src/core/` is pure deterministic TypeScript**:
   - MUST NOT import `phaser`, `react`, `react-dom`, `src/render`, `src/ui`, `src/app`, or `src/audio`.
   - MUST NOT access DOM globals (`window`, `document`), `Date.now()`, `Math.random()`, `setTimeout`, or `setInterval`.
   - Fixed timestep simulation at `60 Hz` (`1 / 60` s, max `5` substeps per frame).
   - All randomness MUST flow through `SeededRng`.
2. **System isolation (`src/core/systems/`)**:
   - Systems MUST NOT import each other.
   - Systems communicate strictly by reading `World` and emitting/subscribing via the typed `EventBus`.
   - Each system writes only to the `World` slice it owns.
   - Shared perception math lives in `src/core/math/` / `PerceptionSystem` without duplication.
3. **UI boundary (`src/ui/`, `src/app/`)**:
   - UI dispatches commands to core and reads state snapshots/events; it never mutates `World` directly.
4. **Configuration**:
   - All gameplay tuning constants (tile size `48px`, speeds, ranges, rates, timings) live in `src/core/config.ts`.

## Strict Rules
- Use **Phaser 4.2.1** APIs only. Never guess an API without verifying against `node_modules/phaser/types/phaser.d.ts`.
- No physics engine (no Arcade/Matter). Custom grid collision only.
- No backend, no Firebase, no Gemini API calls inside the game.
- Modify only the files listed for the current phase.
- Never delete or weaken tests to make them pass. Never edit level maps to hide a system bug.
- No new dependency without stating reason, size, and license.
- No emoji as visual assets.
