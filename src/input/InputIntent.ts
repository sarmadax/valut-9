export type InputGait = 'sneak' | 'walk' | 'run';

export interface InputIntent {
  moveX: number;
  moveY: number;
  gait: InputGait;
  sneakTogglePressed: boolean;
  interactPressed: boolean;
  selectedTool: 1 | 2 | 3 | null;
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
    toolAimTile: null,
    pausePressed: false,
    mapTogglePressed: false,
  };
}
