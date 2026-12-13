import type { InputGait, InputIntent, ToolSlot } from './InputIntent';

export class TouchInputAdapter {
  private moveX = 0;
  private moveY = 0;
  private magnitude = 0;
  private interactQueued = false;
  private toolQueued: ToolSlot | null = null;
  private sneakForced = false;

  public setStickVector(nx: number, ny: number): void {
    const mag = Math.min(1, Math.hypot(nx, ny));
    if (mag < 0.15) {
      this.moveX = 0;
      this.moveY = 0;
      this.magnitude = 0;
      return;
    }
    this.moveX = nx / Math.max(1, Math.hypot(nx, ny));
    this.moveY = ny / Math.max(1, Math.hypot(nx, ny));
    this.magnitude = mag;
  }

  public triggerInteract(): void {
    this.interactQueued = true;
  }

  public toggleSneak(): void {
    this.sneakForced = !this.sneakForced;
  }

  public triggerTool(tool: ToolSlot): void {
    this.toolQueued = tool;
  }

  public sampleIntent(): InputIntent {
    let gait: InputGait = 'walk';
    if (this.sneakForced || (this.magnitude >= 0.15 && this.magnitude < 0.5)) {
      gait = 'sneak';
    } else if (this.magnitude > 0.9) {
      gait = 'run';
    }

    const intent: InputIntent = {
      moveX: this.moveX,
      moveY: this.moveY,
      gait,
      sneakTogglePressed: false,
      interactPressed: this.interactQueued,
      selectedTool: this.toolQueued,
      toolAimTile: null,
      pausePressed: false,
      mapTogglePressed: false,
    };

    this.interactQueued = false;
    this.toolQueued = null;
    return intent;
  }
}

export function mergeInputIntents(kb: InputIntent, touch: InputIntent): InputIntent {
  const hasTouchMove = Math.hypot(touch.moveX, touch.moveY) > 0.01;
  const moveX = hasTouchMove ? touch.moveX : kb.moveX;
  const moveY = hasTouchMove ? touch.moveY : kb.moveY;
  const len = Math.hypot(moveX, moveY);

  return {
    moveX: len > 1 ? moveX / len : moveX,
    moveY: len > 1 ? moveY / len : moveY,
    gait: hasTouchMove ? touch.gait : kb.gait,
    sneakTogglePressed: kb.sneakTogglePressed || touch.sneakTogglePressed,
    interactPressed: kb.interactPressed || touch.interactPressed,
    selectedTool: touch.selectedTool ?? kb.selectedTool,
    equippedSlot: touch.selectedTool ?? kb.equippedSlot ?? 1,
    toolAimTile: touch.toolAimTile ?? kb.toolAimTile,
    pausePressed: kb.pausePressed || touch.pausePressed,
    mapTogglePressed: kb.mapTogglePressed || touch.mapTogglePressed,
  };
}
