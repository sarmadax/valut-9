import { describe, expect, it, vi } from 'vitest';
import { EventBus, type CoreEventMap } from '../../src/core/events';

describe('EventBus', () => {
  it('subscribes, emits typed payloads, and unsubscribes cleanly', () => {
    const bus = new EventBus<CoreEventMap>();
    const received: number[] = [];

    const unsubscribe = bus.on('vault.opened', (payload) => {
      received.push(payload.value);
    });

    expect(bus.listenerCount('vault.opened')).toBe(1);
    bus.emit('vault.opened', { value: 500 });
    expect(received).toEqual([500]);

    unsubscribe();
    expect(bus.listenerCount('vault.opened')).toBe(0);
    bus.emit('vault.opened', { value: 900 });
    expect(received).toEqual([500]);
  });

  it('supports off() and safe unsubscribe during emit without skipping siblings', () => {
    const bus = new EventBus<CoreEventMap>();
    const sibling = vi.fn();
    let unsubFirst: (() => void) | null = null;

    const first = () => {
      unsubFirst?.();
    };

    unsubFirst = bus.on('loop.tick', first);
    bus.on('loop.tick', sibling);

    bus.emit('loop.tick', { step: 1, dt: 1 / 60 });
    expect(sibling).toHaveBeenCalledTimes(1);
    expect(bus.listenerCount('loop.tick')).toBe(1);

    bus.off('loop.tick', sibling);
    bus.emit('loop.tick', { step: 2, dt: 1 / 60 });
    expect(sibling).toHaveBeenCalledTimes(1);
  });

  it('clears all registered listeners', () => {
    const bus = new EventBus<CoreEventMap>();
    bus.on('alarm.raised', () => {});
    bus.on('door.opened', () => {});

    bus.clear();
    expect(bus.listenerCount('alarm.raised')).toBe(0);
    expect(bus.listenerCount('door.opened')).toBe(0);
  });
});
