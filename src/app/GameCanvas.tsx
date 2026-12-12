import { useEffect, useRef } from 'react';
import type { AudioManager } from '../audio/AudioManager';
import type { GameSimulation } from '../core/simulation';
import type { KeyboardInputAdapter } from '../input/keyboard';
import type { TouchInputAdapter } from '../input/touch';
import { createPhaserGame, type PhaserGameHandle } from '../render/PhaserGame';
import type { HudSnapshot } from '../render/HudSnapshot';
import type { PlayScene } from '../render/scenes/PlayScene';

interface GameCanvasProps {
  sim: GameSimulation;
  keyboard: KeyboardInputAdapter;
  touch: TouchInputAdapter;
  audio: AudioManager;
  reducedMotion: boolean;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onPauseToggle: () => void;
  onMapToggle: () => void;
  onSceneReady?: (scene: PlayScene | null) => void;
}

export function GameCanvas({
  sim,
  keyboard,
  touch,
  audio,
  reducedMotion,
  onHudUpdate,
  onPauseToggle,
  onMapToggle,
  onSceneReady,
}: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const handleRef = useRef<PhaserGameHandle | null>(null);

  const callbacksRef = useRef({ onHudUpdate, onPauseToggle, onMapToggle, onSceneReady });
  const reducedMotionRef = useRef(reducedMotion);
  useEffect(() => {
    callbacksRef.current = { onHudUpdate, onPauseToggle, onMapToggle, onSceneReady };
  }, [onHudUpdate, onPauseToggle, onMapToggle, onSceneReady]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    keyboard.attach();
    const handle = createPhaserGame(
      container,
      sim,
      keyboard,
      touch,
      audio,
      {
        onHudUpdate: (snap) => callbacksRef.current.onHudUpdate(snap),
        onPauseToggle: () => callbacksRef.current.onPauseToggle(),
        onMapToggle: () => callbacksRef.current.onMapToggle(),
      },
      reducedMotionRef.current,
    );
    handleRef.current = handle;
    callbacksRef.current.onSceneReady?.(handle.scene);

    return () => {
      callbacksRef.current.onSceneReady?.(null);
      handleRef.current = null;
      keyboard.detach();
      handle.destroy();
    };
  }, [sim, keyboard, touch, audio]);

  useEffect(() => {
    handleRef.current?.scene.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  return (
    <div
      ref={containerRef}
      data-testid="game-canvas-container"
      dir="ltr"
      className="fixed inset-0 w-full h-full overflow-hidden bg-[#0B1220]"
    />
  );
}
