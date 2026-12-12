import { useEffect, useState } from 'react';
import { generateSequencePuzzle, type SequenceShape } from '../../core/puzzles/sequence';
import type { I18nDict } from '../../i18n';
import type { HudSnapshot } from '../../render/HudSnapshot';
import { PuzzleFrame } from './PuzzleFrame';

interface SequencePuzzleProps {
  seed: number;
  stageIndex: number;
  totalStages: number;
  difficulty: number;
  extendedTimeout: boolean;
  hud: HudSnapshot;
  dict: I18nDict;
  onSuccess: (stageIndex: number) => void;
  onClose: () => void;
}

function SymbolGlyph({ shape, color }: { shape: SequenceShape; color: string }) {
  return (
    <svg viewBox="0 0 36 36" className="w-8 h-8">
      {shape === 'circle' && <circle cx={18} cy={18} r={11} fill={color} />}
      {shape === 'square' && <rect x={7} y={7} width={22} height={22} rx={3} fill={color} />}
      {shape === 'triangle' && <polygon points="18,6 30,29 6,29" fill={color} />}
      {shape === 'diamond' && <polygon points="18,5 31,18 18,31 5,18" fill={color} />}
      {shape === 'hex' && <polygon points="18,5 29,11 29,25 18,31 7,25 7,11" fill={color} />}
      {shape === 'star' && (
        <polygon points="18,4 22,13 32,14 24,21 26,31 18,26 10,31 12,21 4,14 14,13" fill={color} />
      )}
    </svg>
  );
}

export function SequencePuzzleModal({
  seed,
  stageIndex,
  totalStages,
  difficulty,
  extendedTimeout,
  hud,
  dict,
  onSuccess,
  onClose,
}: SequencePuzzleProps) {
  const [puzzle] = useState(() =>
    generateSequencePuzzle(seed ^ (stageIndex * 997), difficulty, extendedTimeout),
  );
  const [phase, setPhase] = useState<'showing' | 'input'>('showing');
  const [highlightStep, setHighlightStep] = useState<number>(0);
  const [entered, setEntered] = useState<number[]>([]);

  useEffect(() => {
    if (phase !== 'showing') return;
    let step = 0;
    const id = window.setInterval(() => {
      step += 1;
      if (step >= puzzle.sequence.length) {
        window.clearInterval(id);
        setPhase('input');
        setHighlightStep(-1);
      } else {
        setHighlightStep(step);
      }
    }, Math.round(puzzle.stepTimeoutSeconds * 1000));
    return () => window.clearInterval(id);
  }, [phase, puzzle.sequence.length, puzzle.stepTimeoutSeconds]);

  const activePaletteIndex =
    phase === 'showing' && highlightStep >= 0 ? puzzle.sequence[highlightStep] : -1;

  const handlePress = (symIndex: number) => {
    if (phase !== 'input') return;
    const expected = puzzle.sequence[entered.length];
    if (symIndex === expected) {
      const next = [...entered, symIndex];
      setEntered(next);
      if (next.length >= puzzle.sequence.length) {
        onSuccess(stageIndex);
      }
    } else {
      // Mistake resets replay of the same sequence without alarm penalty (per Section 3.7)
      setEntered([]);
      setHighlightStep(0);
      setPhase('showing');
    }
  };

  return (
    <PuzzleFrame
      title={`${dict.puzzles.sequenceTitle} (${stageIndex + 1}/${totalStages})`}
      subtitle={phase === 'showing' ? dict.puzzles.sequenceWatch : dict.puzzles.sequenceRepeat}
      dangerMeter={hud.maxDetectionMeter}
      alarmLevel={hud.alarmLevel}
      dict={dict}
      onClose={onClose}
    >
      <div className="flex justify-center gap-1.5 py-1">
        {puzzle.sequence.map((_, i) => (
          <span
            key={i}
            className={`w-3 h-3 rounded-full ${
              i < entered.length
                ? 'bg-[#35E0C2]'
                : phase === 'showing' && i === highlightStep
                  ? 'bg-[#F2C94C]'
                  : 'bg-[#253654]'
            }`}
          />
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2">
        {puzzle.palette.map((sym) => {
          const lit = activePaletteIndex === sym.index;
          return (
            <button
              key={sym.index}
              type="button"
              disabled={phase === 'showing'}
              onClick={() => handlePress(sym.index)}
              className={`min-h-16 rounded-lg border-2 flex items-center justify-center transition-colors ${
                lit
                  ? 'bg-[#1D3550] border-[#F2C94C]'
                  : 'bg-[#0B1220] border-[#3B5278] hover:border-[#35E0C2] disabled:opacity-75'
              }`}
            >
              <SymbolGlyph shape={sym.shape} color={sym.colorHex} />
            </button>
          );
        })}
      </div>
    </PuzzleFrame>
  );
}
