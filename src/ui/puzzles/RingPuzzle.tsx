import { useEffect, useRef, useState } from 'react';
import {
  generateRingPuzzle,
  isRingPointerInTarget,
  stepRingPuzzle,
} from '../../core/puzzles/ring';
import type { I18nDict } from '../../i18n';
import type { HudSnapshot } from '../../render/HudSnapshot';
import { PuzzleFrame } from './PuzzleFrame';

interface RingPuzzleProps {
  seed: number;
  stageIndex: number;
  totalStages: number;
  difficulty: number;
  ringArcMultiplier: number;
  extendedTimeout: boolean;
  hud: HudSnapshot;
  dict: I18nDict;
  onSuccess: (stageIndex: number) => void;
  onError: () => void;
  onClose: () => void;
}

export function RingPuzzleModal({
  seed,
  stageIndex,
  totalStages,
  difficulty,
  ringArcMultiplier,
  extendedTimeout,
  hud,
  dict,
  onSuccess,
  onError,
  onClose,
}: RingPuzzleProps) {
  const [puzzle] = useState(() =>
    generateRingPuzzle(seed, stageIndex, difficulty, ringArcMultiplier, extendedTimeout),
  );
  const puzzleRef = useRef(puzzle);
  const [pointerDeg, setPointerDeg] = useState(puzzle.pointerDeg);
  const [missedFlash, setMissedFlash] = useState(false);

  useEffect(() => {
    let last = performance.now();
    let raf = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      stepRingPuzzle(puzzleRef.current, dt);
      setPointerDeg(puzzleRef.current.pointerDeg);
      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const triggerLock = () => {
    if (isRingPointerInTarget(puzzleRef.current)) {
      onSuccess(stageIndex);
    } else {
      setMissedFlash(true);
      onError();
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (isRingPointerInTarget(puzzleRef.current)) {
          onSuccess(stageIndex);
        } else {
          setMissedFlash(true);
          onError();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onError, onSuccess, stageIndex]);

  // Arc math for SVG circle (radius 58)
  const radius = 58;
  const cx = 80;
  const cy = 80;
  const startAngle = ((puzzle.targetCenterDeg - puzzle.arcSpanDeg / 2 - 90) * Math.PI) / 180;
  const endAngle = ((puzzle.targetCenterDeg + puzzle.arcSpanDeg / 2 - 90) * Math.PI) / 180;
  const x1 = cx + radius * Math.cos(startAngle);
  const y1 = cy + radius * Math.sin(startAngle);
  const x2 = cx + radius * Math.cos(endAngle);
  const y2 = cy + radius * Math.sin(endAngle);
  const largeArc = puzzle.arcSpanDeg > 180 ? 1 : 0;

  const ptrAngle = ((pointerDeg - 90) * Math.PI) / 180;
  const px = cx + (radius + 6) * Math.cos(ptrAngle);
  const py = cy + (radius + 6) * Math.sin(ptrAngle);

  return (
    <PuzzleFrame
      title={`${dict.puzzles.ringTitle} (${stageIndex + 1}/${totalStages})`}
      subtitle={dict.puzzles.ringHint}
      dangerMeter={hud.maxDetectionMeter}
      alarmLevel={hud.alarmLevel}
      dict={dict}
      onClose={onClose}
    >
      <div className="flex flex-col items-center gap-3 py-1">
        <svg viewBox="0 0 160 160" className="w-40 h-40">
          <circle cx={cx} cy={cy} r={radius} fill="none" stroke="#253654" strokeWidth={12} />
          <path
            d={`M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`}
            fill="none"
            stroke="#35E0C2"
            strokeWidth={14}
            strokeLinecap="round"
          />
          <line
            x1={cx}
            y1={cy}
            x2={px}
            y2={py}
            stroke={missedFlash ? '#FF4D5E' : '#F2C94C'}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <circle cx={cx} cy={cy} r={7} fill="#E8EEF7" />
        </svg>

        <button
          type="button"
          onClick={triggerLock}
          className="w-full min-h-12 rounded-lg bg-[#35E0C2] text-[#0B1220] font-bold text-base hover:opacity-90"
        >
          {dict.puzzles.ringTrigger}
        </button>
      </div>
    </PuzzleFrame>
  );
}
