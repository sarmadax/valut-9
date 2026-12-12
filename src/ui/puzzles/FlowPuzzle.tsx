import { useEffect, useState } from 'react';
import {
  evaluateFlowConnections,
  generateFlowPuzzle,
  getCellMask,
  rotateFlowCell,
} from '../../core/puzzles/flow';
import type { I18nDict } from '../../i18n';
import type { HudSnapshot } from '../../render/HudSnapshot';
import { PuzzleFrame } from './PuzzleFrame';

interface FlowPuzzleProps {
  targetId: string;
  seed: number;
  extendedTimeout: boolean;
  hud: HudSnapshot;
  dict: I18nDict;
  onSuccess: (terminalId: string) => void;
  onFail: (terminalId: string) => void;
  onClose: () => void;
}

export function FlowPuzzleModal({
  targetId,
  seed,
  extendedTimeout,
  hud,
  dict,
  onSuccess,
  onFail,
  onClose,
}: FlowPuzzleProps) {
  const gridSize: 3 | 4 = hud.levelId >= 8 ? 4 : 3;
  const [puzzle] = useState(() => generateFlowPuzzle(seed, gridSize, extendedTimeout));
  const [timeLeft, setTimeLeft] = useState(() => puzzle.timeoutSeconds);
  const [, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 0.25) {
          window.clearInterval(id);
          onFail(targetId);
          return 0;
        }
        return prev - 0.25;
      });
    }, 250);
    return () => window.clearInterval(id);
  }, [onFail, targetId]);

  const evalRes = evaluateFlowConnections(puzzle);

  const handleCellClick = (x: number, y: number) => {
    rotateFlowCell(puzzle, x, y);
    setTick((t) => t + 1);
    const check = evaluateFlowConnections(puzzle);
    if (check.solved) {
      onSuccess(targetId);
    }
  };

  return (
    <PuzzleFrame
      title={dict.puzzles.flowTitle}
      subtitle={dict.puzzles.flowHint}
      dangerMeter={hud.maxDetectionMeter}
      alarmLevel={hud.alarmLevel}
      dict={dict}
      onClose={onClose}
    >
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#35E0C2] font-semibold">IN &rarr; OUT</span>
        <span className="font-num text-sm font-bold text-[#FFB020]">
          {Math.ceil(timeLeft)}{dict.common.secondsShort}
        </span>
      </div>

      <div
        dir="ltr"
        className="grid gap-1.5 bg-[#0B1220] p-2.5 rounded-lg border border-[#3B5278] self-center"
        style={{ gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))` }}
      >
        {puzzle.cells.flatMap((row, y) =>
          row.map((cell, x) => {
            const mask = getCellMask(cell);
            const powered = evalRes.connected[y][x];
            const stroke = powered ? '#35E0C2' : '#64799B';
            return (
              <button
                key={`${x}_${y}`}
                type="button"
                onClick={() => handleCellClick(x, y)}
                className={`w-16 h-16 rounded border flex items-center justify-center transition-colors ${
                  powered
                    ? 'bg-[#132C3C] border-[#35E0C2]'
                    : 'bg-[#151F32] border-[#3B5278] hover:border-[#E8EEF7]'
                }`}
              >
                <svg viewBox="0 0 40 40" className="w-12 h-12">
                  <circle cx={20} cy={20} r={4} fill={stroke} />
                  {(mask & 1) !== 0 && <line x1={20} y1={20} x2={20} y2={0} stroke={stroke} strokeWidth={5} />}
                  {(mask & 2) !== 0 && <line x1={20} y1={20} x2={40} y2={20} stroke={stroke} strokeWidth={5} />}
                  {(mask & 4) !== 0 && <line x1={20} y1={20} x2={20} y2={40} stroke={stroke} strokeWidth={5} />}
                  {(mask & 8) !== 0 && <line x1={20} y1={20} x2={0} y2={20} stroke={stroke} strokeWidth={5} />}
                </svg>
              </button>
            );
          }),
        )}
      </div>
    </PuzzleFrame>
  );
}
