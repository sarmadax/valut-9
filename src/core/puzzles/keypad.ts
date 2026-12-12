export interface KeypadPuzzleState {
  targetId: string;
  expectedCode: string;
  entered: string;
  noteRead: boolean;
  attemptsUsed: number;
  maxAttempts: number;
}

export function createKeypadPuzzle(
  targetId: string,
  expectedCode: string,
  noteRead: boolean,
  attemptsUsed: number,
  maxAttempts: number,
): KeypadPuzzleState {
  return {
    targetId,
    expectedCode,
    entered: '',
    noteRead,
    attemptsUsed,
    maxAttempts,
  };
}
