export type EventHandler<TPayload> = (payload: TPayload) => void;

export type AlarmLevel = 0 | 1 | 2 | 3 | 4;

export interface CoreEventMap {
  'loop.tick': { step: number; dt: number };
  'noise.emitted': { x: number; y: number; radius: number; source: string };
  'detection.changed': { observerId: string; meter: number; maxMeter: number };
  'alarm.raised': { level: AlarmLevel; prevLevel: AlarmLevel; source: string; x: number; y: number };
  'alarm.changed': { level: AlarmLevel; lockdownRemaining: number };
  'device.disable': { deviceId: string; kind: 'camera' | 'laser'; seconds: number; x: number; y: number };
  'door.opened': { doorId: string; x: number; y: number; by: string };
  'door.closed': { doorId: string; x: number; y: number };
  'gates.opened': { by: string };
  'keypad.unlocked': { targetId: string };
  'terminal.hacked': { targetId: string };
  'terminal.failed': { targetId: string };
  'vault.stage_completed': { stageIndex: number };
  'feedback.notice': { key: string };
  'item.collected': { itemType: 'key_red' | 'key_blue' | 'loot' | 'note'; x: number; y: number; value?: number };
  'vault.opened': { value: number };
  'checkpoint.reached': { x: number; y: number };
  'interact.requested': { targetId: string; kind: 'closet' | 'door' | 'keypad' | 'terminal' | 'vault' | 'note' };
  'puzzle.open': {
    kind: 'keypad' | 'flow' | 'ring' | 'sequence' | 'wiring';
    targetId: string;
    stageIndex?: number;
    totalStages?: number;
  };
  'puzzle.error': { kind: string; x: number; y: number };
  'tool.used': { tool: 'decoy' | 'emp' | 'scanner' | 'neutralizer' | 'demolition'; x: number; y: number };
  'guard.state': { guardId: string; state: string; x: number; y: number };
  'guard.radio': { guardId: string; x: number; y: number };
  'guard.adapted': { guardId: string; kind: 'hotspot' | 'reverse' | 'door' | 'flank' | 'skeptic'; x: number; y: number };
  'guard.neutralized': { guardId: string; x: number; y: number; byWeapon: boolean };
  'facility.demolition_armed': { countdown: number; x: number; y: number };
  'facility.explosion': { x: number; y: number; radius: number };
  'laser.warning': { laserId: string; x: number; y: number };
  'player.closet': { hiding: boolean; x: number; y: number };
  'mission.ended': {
    outcome: 'victory' | 'caught' | 'lockdown';
    reason: string;
    atX: number;
    atY: number;
  };
}

export class EventBus<TEventMap extends object = CoreEventMap> {
  private readonly listeners = new Map<keyof TEventMap, Set<EventHandler<never>>>();

  public on<K extends keyof TEventMap>(
    event: K,
    handler: EventHandler<TEventMap[K]>,
  ): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(handler as EventHandler<never>);

    return () => {
      this.off(event, handler);
    };
  }

  public off<K extends keyof TEventMap>(
    event: K,
    handler: EventHandler<TEventMap[K]>,
  ): void {
    const set = this.listeners.get(event);
    if (!set) return;
    set.delete(handler as EventHandler<never>);
    if (set.size === 0) {
      this.listeners.delete(event);
    }
  }

  public emit<K extends keyof TEventMap>(event: K, payload: TEventMap[K]): void {
    const set = this.listeners.get(event);
    if (!set || set.size === 0) return;

    const snapshot = Array.from(set) as Array<EventHandler<TEventMap[K]>>;
    for (let i = 0; i < snapshot.length; i++) {
      snapshot[i](payload);
    }
  }

  public listenerCount<K extends keyof TEventMap>(event: K): number {
    return this.listeners.get(event)?.size ?? 0;
  }

  public clear(): void {
    this.listeners.clear();
  }
}
