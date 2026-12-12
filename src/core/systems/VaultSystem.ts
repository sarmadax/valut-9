import { INTERACTION_CONFIG } from '../config';
import type { CoreEventMap, EventBus } from '../events';
import type { World } from '../world/World';

export class VaultSystem {
  private subscribed = false;
  private readonly pendingStages: number[] = [];
  private readonly pendingErrors: Array<{ kind: string; x: number; y: number }> = [];

  public bind(bus: EventBus<CoreEventMap>): () => void {
    if (this.subscribed) return () => {};
    this.subscribed = true;

    const u1 = bus.on('vault.stage_completed', (ev) => {
      this.pendingStages.push(ev.stageIndex);
    });
    const u2 = bus.on('puzzle.error', (ev) => {
      if (ev.kind === 'ring' || ev.kind === 'wiring') {
        this.pendingErrors.push(ev);
      }
    });

    return () => {
      this.subscribed = false;
      this.pendingStages.length = 0;
      this.pendingErrors.length = 0;
      u1();
      u2();
    };
  }

  public update(world: World, bus: EventBus<CoreEventMap>): void {
    if (world.mission.outcome !== 'active') return;

    while (this.pendingErrors.length > 0) {
      const err = this.pendingErrors.shift()!;
      bus.emit('noise.emitted', {
        x: err.x,
        y: err.y,
        radius: INTERACTION_CONFIG.vaultErrorNoiseRadius,
        source: `vault_${err.kind}_error`,
      });
    }

    while (this.pendingStages.length > 0) {
      const stageIdx = this.pendingStages.shift()!;
      const v = world.vault;
      if (v.opened) continue;

      if (stageIdx === v.completedStages) {
        v.completedStages += 1;
        if (v.completedStages >= v.stages.length) {
          v.opened = true;
          world.mission.activePuzzle = null;
          bus.emit('vault.opened', { value: v.value });
        } else {
          const nextStage = v.stages[v.completedStages];
          world.mission.activePuzzle = `vault:${v.completedStages}`;
          bus.emit('puzzle.open', {
            kind: nextStage,
            targetId: 'vault',
            stageIndex: v.completedStages,
            totalStages: v.stages.length,
          });
        }
      }
    }
  }
}
