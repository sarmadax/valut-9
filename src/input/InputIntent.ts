export type InputGait = 'sneak' | 'walk' | 'run';
export type ToolSlot = 1 | 2 | 3 | 4 | 5 | 6;

export interface InputIntent {
  moveX: number;
  moveY: number;
  gait: InputGait;
  sneakTogglePressed: boolean;
  interactPressed: boolean;
  selectedTool: ToolSlot | null;
  equippedSlot?: ToolSlot;
  toolAimTile: { x: number; y: number } | null;
  pausePressed: boolean;
  mapTogglePressed: boolean;
}

export function createEmptyIntent(): InputIntent {
  return {
    moveX: 0,
    moveY: 0,
    gait: 'walk',
    sneakTogglePressed: false,
    interactPressed: false,
    selectedTool: null,
    equippedSlot: 1,
    toolAimTile: null,
    pausePressed: false,
    mapTogglePressed: false,
  };
}
