import { PLAYER_CONFIG } from '../config';
import type { CoreEventMap, EventBus } from '../events';
import { castRayDDA } from '../math/los';
import type { InputIntent } from '../../input/InputIntent';
import type { World } from '../world/World';

export interface NearestInteractable {
  id: string;
  kind: 'closet' | 'door' | 'keypad' | 'terminal' | 'vault';
  x: number;
  y: number;
  distance: number;
}

export function findNearestInteractable(world: World): NearestInteractable | null {
  const p = world.player;
  if (p.hidingClosetId !== null) {
    return {
      id: p.hidingClosetId,
      kind: 'closet',
      x: p.x,
      y: p.y,
      distance: 0,
    };
  }

  const maxRange = PLAYER_CONFIG.interactRangeTiles;
  let best: NearestInteractable | null = null;

  const canReach = (tx: number, ty: number, x: number, y: number): boolean => {
    const los = castRayDDA(p.x, p.y, x, y, (cx, cy) => {
      if (cx === tx && cy === ty) return false;
      return world.grid.isOpaque(cx, cy);
    });
    return los.clear;
  };

  // Closets
  for (let i = 0; i < world.closets.length; i++) {
    const c = world.closets[i];
    const dist = Math.hypot(c.x - p.x, c.y - p.y);
    if (dist <= maxRange && canReach(c.tileX, c.tileY, c.x, c.y)) {
      if (!best || dist < best.distance) {
        best = { id: c.id, kind: 'closet', x: c.x, y: c.y, distance: dist };
      }
    }
  }

  // Closed doors (A, B, P)
  for (let i = 0; i < world.doors.length; i++) {
    const d = world.doors[i];
    if (d.open) continue;
    const dx = d.tileX + 0.5;
    const dy = d.tileY + 0.5;
    const dist = Math.hypot(dx - p.x, dy - p.y);
    if (dist <= maxRange && canReach(d.tileX, d.tileY, dx, dy)) {
      const kind = d.color === 'keypad' ? 'keypad' : 'door';
      if (!best || dist < best.distance) {
        best = { id: d.id, kind, x: dx, y: dy, distance: dist };
      }
    }
  }

  // Terminals
  for (let i = 0; i < world.terminals.length; i++) {
    const t = world.terminals[i];
    if (t.hacked) continue;
    const dist = Math.hypot(t.x - p.x, t.y - p.y);
    if (dist <= maxRange && canReach(t.tileX, t.tileY, t.x, t.y)) {
      if (!best || dist < best.distance) {
        best = { id: t.id, kind: 'terminal', x: t.x, y: t.y, distance: dist };
      }
    }
  }

  // Vault
  const v = world.vault;
  if (!v.opened) {
    const dist = Math.hypot(v.x - p.x, v.y - p.y);
    if (dist <= maxRange && canReach(v.tileX, v.tileY, v.x, v.y)) {
      if (!best || dist < best.distance) {
        best = { id: 'vault', kind: 'vault', x: v.x, y: v.y, distance: dist };
      }
    }
  }

  return best;
}

export class InteractionSystem {
  public update(world: World, intent: InputIntent, bus: EventBus<CoreEventMap>): void {
    if (world.mission.outcome !== 'active') return;
    if (!intent.interactPressed) return;
    if (world.mission.activePuzzle !== null) return;
    if (world.player.closetMode !== 'none') return;

    const target = findNearestInteractable(world);
    if (!target) return;

    if (target.kind === 'closet' || target.kind === 'door') {
      bus.emit('interact.requested', { targetId: target.id, kind: target.kind });
      return;
    }

    if (target.kind === 'keypad') {
      world.mission.activePuzzle = `keypad:${target.id}`;
      bus.emit('interact.requested', { targetId: target.id, kind: 'keypad' });
      bus.emit('puzzle.open', { kind: 'keypad', targetId: target.id });
      return;
    }

    if (target.kind === 'terminal') {
      const term = world.terminals.find((t) => t.id === target.id);
      if (!term) return;
      if (term.lockoutTimer > 0) {
        bus.emit('feedback.notice', { key: 'terminal_locked' });
        return;
      }
      world.mission.activePuzzle = `terminal:${term.id}`;
      bus.emit('interact.requested', { targetId: term.id, kind: 'terminal' });
      bus.emit('puzzle.open', { kind: 'flow', targetId: term.id });
      return;
    }

    if (target.kind === 'vault') {
      const v = world.vault;
      const stageType = v.stages[v.completedStages] ?? 'ring';
      world.mission.activePuzzle = `vault:${v.completedStages}`;
      bus.emit('interact.requested', { targetId: 'vault', kind: 'vault' });
      bus.emit('puzzle.open', {
        kind: stageType,
        targetId: 'vault',
        stageIndex: v.completedStages,
        totalStages: v.stages.length,
      });
    }
  }
}
