import { TOOLS_CONFIG } from '../config';
import type { CoreEventMap, EventBus } from '../events';
import { castRayDDA } from '../math/los';
import type { InputIntent } from '../../input/InputIntent';
import type { World } from '../world/World';

export class ToolSystem {
  public update(world: World, intent: InputIntent, dt: number, bus: EventBus<CoreEventMap>): void {
    if (world.mission.outcome !== 'active') return;

    if (world.inventory.scannerTimer > 0) {
      world.inventory.scannerTimer = Math.max(0, world.inventory.scannerTimer - dt);
    }

    if (world.modifiers.disableTools) return;
    if (world.mission.activePuzzle !== null) return;
    if (world.player.hidingClosetId !== null) return;
    if (intent.selectedTool === null) return;

    const p = world.player;

    if (intent.selectedTool === 1) {
      if (world.inventory.tools.decoy <= 0) return;

      const aim = intent.toolAimTile ?? {
        x: Math.floor(p.x + Math.cos(p.facingRad) * 3),
        y: Math.floor(p.y + Math.sin(p.facingRad) * 3),
      };

      let targetX = aim.x + 0.5;
      let targetY = aim.y + 0.5;
      const dx = targetX - p.x;
      const dy = targetY - p.y;
      const dist = Math.hypot(dx, dy);

      if (dist > TOOLS_CONFIG.decoyRangeTiles && dist > 1e-4) {
        const scale = TOOLS_CONFIG.decoyRangeTiles / dist;
        targetX = p.x + dx * scale;
        targetY = p.y + dy * scale;
      }

      // Stop decoy before hitting a wall or closed door
      const ray = castRayDDA(p.x, p.y, targetX, targetY, (tx, ty) => world.grid.isSolid(tx, ty));
      if (!ray.clear) {
        const safeT = Math.max(0, ray.t - 0.15);
        targetX = p.x + (targetX - p.x) * safeT;
        targetY = p.y + (targetY - p.y) * safeT;
      }

      world.inventory.tools.decoy -= 1;
      bus.emit('noise.emitted', {
        x: targetX,
        y: targetY,
        radius: TOOLS_CONFIG.decoyNoiseRadius,
        source: 'tool_decoy',
      });
      bus.emit('tool.used', { tool: 'decoy', x: targetX, y: targetY });
    } else if (intent.selectedTool === 2) {
      if (world.inventory.tools.emp <= 0) return;
      world.inventory.tools.emp -= 1;
      const empDuration = TOOLS_CONFIG.empBaseSeconds + world.modifiers.extraEmpSeconds;

      for (let i = 0; i < world.cameras.length; i++) {
        const cam = world.cameras[i];
        if (Math.hypot(cam.x - p.x, cam.y - p.y) <= TOOLS_CONFIG.empRadiusTiles) {
          bus.emit('device.disable', {
            deviceId: cam.id,
            kind: 'camera',
            seconds: empDuration,
            x: cam.x,
            y: cam.y,
          });
        }
      }

      for (let i = 0; i < world.lasers.length; i++) {
        const laser = world.lasers[i];
        const nearCell = laser.cells.some(
          (c) => Math.hypot(c.x + 0.5 - p.x, c.y + 0.5 - p.y) <= TOOLS_CONFIG.empRadiusTiles,
        );
        if (nearCell) {
          bus.emit('device.disable', {
            deviceId: laser.id,
            kind: 'laser',
            seconds: empDuration,
            x: p.x,
            y: p.y,
          });
        }
      }

      bus.emit('tool.used', { tool: 'emp', x: p.x, y: p.y });
    } else if (intent.selectedTool === 3) {
      if (world.inventory.tools.scanner <= 0) return;
      world.inventory.tools.scanner -= 1;
      world.inventory.scannerTimer = TOOLS_CONFIG.scannerBaseSeconds + world.modifiers.extraScannerSeconds;
      bus.emit('tool.used', { tool: 'scanner', x: p.x, y: p.y });
    } else if (intent.selectedTool === 4) {
      if ((world.inventory.tools.neutralizer ?? 0) <= 0) return;
      world.inventory.tools.neutralizer = Math.max(0, (world.inventory.tools.neutralizer ?? 1) - 1);

      // Find nearest active guard in line of sight within 8 tiles
      let closestGuard = null;
      let closestDist = 8.5;
      for (let i = 0; i < world.guards.length; i++) {
        const g = world.guards[i];
        if (g.neutralized || g.state === 'Neutralized') continue;
        const d = Math.hypot(g.x - p.x, g.y - p.y);
        if (d <= closestDist) {
          const ray = castRayDDA(p.x, p.y, g.x, g.y, (tx, ty) => world.grid.isOpaque(tx, ty));
          if (ray.clear) {
            closestDist = d;
            closestGuard = g;
          }
        }
      }

      if (closestGuard) {
        closestGuard.neutralized = true;
        closestGuard.state = 'Neutralized';
        closestGuard.detectionMeter = 0;
        closestGuard.patrolPath = [];
        closestGuard.currentPath = [];
        bus.emit('guard.neutralized', {
          guardId: closestGuard.id,
          x: closestGuard.x,
          y: closestGuard.y,
          byWeapon: true,
        });
        bus.emit('feedback.notice', { key: 'akkar_eliminated' });
        bus.emit('tool.used', { tool: 'neutralizer', x: closestGuard.x, y: closestGuard.y });
      } else {
        const aimX = p.x + Math.cos(p.facingRad) * 4;
        const aimY = p.y + Math.sin(p.facingRad) * 4;
        bus.emit('tool.used', { tool: 'neutralizer', x: aimX, y: aimY });
      }
    } else if (intent.selectedTool === 5) {
      if ((world.inventory.tools.demolition ?? 0) <= 0 || world.akkarDemolitionArmed) return;
      world.inventory.tools.demolition = 0;
      world.akkarDemolitionArmed = true;
      world.akkarDemolitionCountdown = 30.0;

      for (let i = 0; i < world.doors.length; i++) {
        const door = world.doors[i];
        door.open = true;
        door.closeTimer = 0;
      }
      bus.emit('facility.demolition_armed', { countdown: 30, x: p.x, y: p.y });
      bus.emit('feedback.notice', { key: 'demolition_armed_notice' });
      bus.emit('tool.used', { tool: 'demolition', x: p.x, y: p.y });
    }
  }
}
