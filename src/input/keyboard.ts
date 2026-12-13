import type { InputGait, InputIntent, ToolSlot } from './InputIntent';

export class KeyboardInputAdapter {
  private readonly heldCodes = new Set<string>();
  private sneakToggled = false;
  private interactQueued = false;
  private pauseQueued = false;
  private mapToggleQueued = false;
  private equippedSlot: ToolSlot = 1;
  private toolQueued: ToolSlot | null = null;
  private attached = false;

  public attach(): void {
    if (this.attached) return;
    this.attached = true;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  public detach(): void {
    if (!this.attached) return;
    this.attached = false;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.heldCodes.clear();
  }

  public resetAll(): void {
    this.heldCodes.clear();
    this.interactQueued = false;
    this.pauseQueued = false;
    this.mapToggleQueued = false;
    this.toolQueued = null;
  }

  public setEquippedSlot(slot: ToolSlot): void {
    this.equippedSlot = slot;
  }

  public getEquippedSlot(): ToolSlot {
    return this.equippedSlot;
  }

  public sampleIntent(): InputIntent {
    let mx = 0;
    let my = 0;
    if (this.heldCodes.has('KeyA') || this.heldCodes.has('ArrowLeft')) mx -= 1;
    if (this.heldCodes.has('KeyD') || this.heldCodes.has('ArrowRight')) mx += 1;
    if (this.heldCodes.has('KeyW') || this.heldCodes.has('ArrowUp')) my -= 1;
    if (this.heldCodes.has('KeyS') || this.heldCodes.has('ArrowDown')) my += 1;

    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }

    const running = this.heldCodes.has('ShiftLeft') || this.heldCodes.has('ShiftRight');
    const gait: InputGait = running ? 'run' : this.sneakToggled ? 'sneak' : 'walk';

    const intent: InputIntent = {
      moveX: mx,
      moveY: my,
      gait,
      sneakTogglePressed: false,
      interactPressed: this.interactQueued,
      selectedTool: this.toolQueued,
      equippedSlot: this.equippedSlot,
      toolAimTile: null,
      pausePressed: this.pauseQueued,
      mapTogglePressed: this.mapToggleQueued,
    };

    this.interactQueued = false;
    this.pauseQueued = false;
    this.mapToggleQueued = false;
    this.toolQueued = null;
    return intent;
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'Space' ||
      e.code === 'Tab'
    ) {
      e.preventDefault();
    }

    if (!e.repeat) {
      if (e.code === 'KeyC') {
        this.sneakToggled = !this.sneakToggled;
      } else if (e.code === 'KeyE' || e.code === 'Space') {
        this.interactQueued = true;
      } else if (e.code === 'Escape') {
        this.pauseQueued = true;
      } else if (e.code === 'KeyM' || e.code === 'Tab') {
        this.mapToggleQueued = true;
      } else if (e.code === 'KeyQ') {
        this.toolQueued = this.equippedSlot;
      } else if (e.code === 'Digit1') {
        this.equippedSlot = 1;
      } else if (e.code === 'Digit2') {
        this.equippedSlot = 2;
      } else if (e.code === 'Digit3') {
        this.equippedSlot = 3;
      } else if (e.code === 'Digit4') {
        this.equippedSlot = 4;
      } else if (e.code === 'Digit5') {
        this.equippedSlot = 5;
      } else if (e.code === 'Digit6') {
        this.equippedSlot = 6;
      }
    }

    this.heldCodes.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.heldCodes.delete(e.code);
  };

  private onBlur = (): void => {
    this.heldCodes.clear();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.heldCodes.clear();
    }
  };
}
