import Phaser from 'phaser';
import type { AudioManager } from '../audio/AudioManager';
import { PALETTE } from '../core/config';
import type { GameSimulation } from '../core/simulation';
import type { KeyboardInputAdapter } from '../input/keyboard';
import type { TouchInputAdapter } from '../input/touch';
import { PlayScene, type PlaySceneCallbacks } from './scenes/PlayScene';

export interface PhaserGameHandle {
  game: Phaser.Game;
  scene: PlayScene;
  destroy: () => void;
}

export function createPhaserGame(
  parent: HTMLElement,
  sim: GameSimulation,
  keyboard: KeyboardInputAdapter,
  touch: TouchInputAdapter,
  audio: AudioManager,
  callbacks: PlaySceneCallbacks,
  reducedMotion: boolean,
): PhaserGameHandle {
  // Ensure no stale canvas remains before creating a new Phaser.Game instance
  while (parent.firstChild) {
    parent.removeChild(parent.firstChild);
  }

  const playScene = new PlayScene(sim, keyboard, touch, audio, callbacks, reducedMotion);

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent,
    backgroundColor: PALETTE.backgroundHex,
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: parent.clientWidth || 960,
      height: parent.clientHeight || 540,
    },
    render: {
      antialias: true,
      pixelArt: false,
      roundPixels: true,
    },
    scene: [playScene],
  };

  const game = new Phaser.Game(config);

  return {
    game,
    scene: playScene,
    destroy: () => {
      game.destroy(true);
      while (parent.firstChild) {
        parent.removeChild(parent.firstChild);
      }
    },
  };
}
