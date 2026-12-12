import { SeededRng } from '../rng';

export type SequenceShape = 'circle' | 'triangle' | 'square' | 'diamond' | 'hex' | 'star';

export interface SequenceSymbol {
  index: number;
  shape: SequenceShape;
  colorHex: string;
}

export interface SequencePuzzle {
  palette: SequenceSymbol[];
  sequence: number[]; // Indices into palette
  stepTimeoutSeconds: number;
}

const SYMBOLS: Array<{ shape: SequenceShape; colorHex: string }> = [
  { shape: 'circle', colorHex: '#35E0C2' },
  { shape: 'triangle', colorHex: '#FFB020' },
  { shape: 'square', colorHex: '#4DA6FF' },
  { shape: 'diamond', colorHex: '#FF4D5E' },
  { shape: 'hex', colorHex: '#F2C94C' },
  { shape: 'star', colorHex: '#A78BFA' },
];

export function generateSequencePuzzle(
  seed: number,
  difficulty: number,
  extendedTimeout = false,
): SequencePuzzle {
  const rng = new SeededRng(seed ^ 0x3c91a);
  const length = Math.min(7, Math.max(4, 3 + Math.ceil(difficulty * 0.65)));
  const paletteSize = Math.min(6, Math.max(4, 3 + Math.floor(difficulty / 2)));

  const palette: SequenceSymbol[] = SYMBOLS.slice(0, paletteSize).map((s, index) => ({
    index,
    shape: s.shape,
    colorHex: s.colorHex,
  }));

  const sequence: number[] = [];
  for (let i = 0; i < length; i++) {
    let next = rng.nextInt(0, paletteSize - 1);
    if (i > 0 && next === sequence[i - 1] && paletteSize > 1) {
      next = (next + 1) % paletteSize;
    }
    sequence.push(next);
  }

  return {
    palette,
    sequence,
    stepTimeoutSeconds: extendedTimeout ? 1.4 : 0.85,
  };
}
