import type { ReactNode } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { I18nDict } from '../../i18n';

interface PuzzleFrameProps {
  title: string;
  subtitle?: string;
  dangerMeter: number;
  alarmLevel: number;
  dict: I18nDict;
  onClose: () => void;
  children: ReactNode;
}

export function PuzzleFrame({
  title,
  subtitle,
  dangerMeter,
  alarmLevel,
  dict,
  onClose,
  children,
}: PuzzleFrameProps) {
  const highDanger = dangerMeter >= 35 || alarmLevel >= 2;
  const edgeBorder =
    dangerMeter >= 75 || alarmLevel >= 3
      ? 'ring-4 ring-[#FF4D5E] border-[#FF4D5E]'
      : highDanger
        ? 'ring-2 ring-[#FFB020] border-[#FFB020]'
        : 'border-[#35E0C2]/70';

  return (
    <div
      className={`fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0B1220]/75 ${
        highDanger ? 'border-4 border-[#FF4D5E]/80' : ''
      }`}
    >
      <div
        className={`w-full max-w-md rounded-xl bg-[#151F32] border-2 ${edgeBorder} p-4 shadow-2xl text-[#E8EEF7] flex flex-col gap-3`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#35E0C2]">{title}</h2>
            {subtitle && <p className="text-xs text-[#9DB0CE] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-12 min-h-12 px-3 rounded-lg bg-[#0B1220] border border-[#3B5278] text-[#E8EEF7] hover:border-[#FF4D5E] flex items-center gap-1.5 text-xs font-semibold"
          >
            <X className="w-4 h-4" />
            <span>{dict.puzzles.exitPuzzle}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded bg-[#0B1220] border border-[#3B5278] text-xs text-[#FFB020]">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>{dict.puzzles.warningThreat}</span>
        </div>

        {children}
      </div>
    </div>
  );
}
