import { useState } from 'react';
import { Delete, KeyRound } from 'lucide-react';
import { SECURITY_CONFIG } from '../../core/config';
import type { I18nDict } from '../../i18n';
import type { HudSnapshot } from '../../render/HudSnapshot';
import { PuzzleFrame } from './PuzzleFrame';

interface KeypadProps {
  targetId: string;
  hud: HudSnapshot;
  dict: I18nDict;
  onSubmitCode: (doorId: string, code: string) => { unlocked: boolean; alarmTriggered: boolean };
  onClose: () => void;
}

export function KeypadModal({ targetId, hud, dict, onSubmitCode, onClose }: KeypadProps) {
  const [digits, setDigits] = useState('');
  const [errorFlash, setErrorFlash] = useState(false);

  const pressDigit = (d: string) => {
    if (digits.length >= 4) return;
    const next = digits + d;
    setDigits(next);
    if (next.length === 4) {
      const res = onSubmitCode(targetId, next);
      if (!res.unlocked) {
        setErrorFlash(true);
        setDigits('');
      }
    }
  };

  return (
    <PuzzleFrame
      title={dict.puzzles.keypadTitle}
      subtitle={
        hud.noteRead
          ? `${dict.puzzles.keypadHintKnown}: ${hud.keypadCode}`
          : dict.puzzles.keypadHintUnknown
      }
      dangerMeter={hud.maxDetectionMeter}
      alarmLevel={hud.alarmLevel}
      dict={dict}
      onClose={onClose}
    >
      <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#0B1220] border border-[#3B5278]">
        <span className="font-num text-2xl tracking-[0.4em] text-[#35E0C2]">
          {digits.padEnd(4, '•')}
        </span>
        <span className={`font-num text-xs ${errorFlash ? 'text-[#FF4D5E]' : 'text-[#9DB0CE]'}`}>
          {dict.puzzles.keypadAttempts}: {hud.keypadAttempts}/{SECURITY_CONFIG.keypadMaxAttempts}
        </span>
      </div>

      <div dir="ltr" className="grid grid-cols-3 gap-2">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => {
              setErrorFlash(false);
              pressDigit(d);
            }}
            className="min-h-12 rounded-lg bg-[#0B1220] border border-[#3B5278] hover:border-[#35E0C2] font-num text-lg font-bold text-[#E8EEF7]"
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setDigits((s) => s.slice(0, -1))}
          className="min-h-12 rounded-lg bg-[#0B1220] border border-[#3B5278] flex items-center justify-center text-[#FFB020]"
          aria-label="Backspace"
        >
          <Delete className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setErrorFlash(false);
            pressDigit('0');
          }}
          className="min-h-12 rounded-lg bg-[#0B1220] border border-[#3B5278] hover:border-[#35E0C2] font-num text-lg font-bold text-[#E8EEF7]"
        >
          0
        </button>
        <div className="min-h-12 rounded-lg bg-[#0B1220]/50 border border-[#3B5278]/40 flex items-center justify-center text-[#35E0C2]">
          <KeyRound className="w-5 h-5" />
        </div>
      </div>
    </PuzzleFrame>
  );
}
