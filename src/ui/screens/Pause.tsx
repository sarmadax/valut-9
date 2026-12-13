import { LogOut, Play, RotateCcw, Settings } from 'lucide-react';
import type { I18nDict } from '../../i18n';

interface PauseProps {
  dict: I18nDict;
  onResume: () => void;
  onRestart: () => void;
  onSettings: () => void;
  onQuit: () => void;
}

export function PauseScreen({ dict, onResume, onRestart, onSettings, onQuit }: PauseProps) {
  return (
    <div className="fixed inset-0 z-40 bg-[#0B1220]/85 flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl bg-[#151F32] border border-[#3B5278] p-6 flex flex-col gap-3 text-[#E8EEF7]">
        <div className="text-center mb-2">
          <h2 className="text-2xl font-bold text-[#35E0C2]">{dict.pause.title}</h2>
          <p className="text-xs text-[#9DB0CE] mt-1">{dict.pause.subtitle}</p>
        </div>

        <button
          type="button"
          data-testid="pause-resume-btn"
          onClick={onResume}
          className="min-h-12 rounded-lg bg-[#35E0C2] text-[#0B1220] font-bold flex items-center justify-center gap-2"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{dict.pause.resume}</span>
        </button>

        <button
          type="button"
          onClick={onRestart}
          className="min-h-12 rounded-lg bg-[#0B1220] border border-[#3B5278] hover:border-[#35E0C2] font-semibold flex items-center justify-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          <span>{dict.pause.restart}</span>
        </button>

        <button
          type="button"
          onClick={onSettings}
          className="min-h-12 rounded-lg bg-[#0B1220] border border-[#3B5278] hover:border-[#35E0C2] font-semibold flex items-center justify-center gap-2"
        >
          <Settings className="w-4 h-4" />
          <span>{dict.pause.settings}</span>
        </button>

        <button
          type="button"
          data-testid="pause-quit-btn"
          onClick={onQuit}
          className="min-h-12 rounded-lg bg-[#0B1220] border border-[#FF4D5E]/60 text-[#FF4D5E] hover:border-[#FF4D5E] font-semibold flex items-center justify-center gap-2"
        >
          <LogOut className="w-4 h-4" />
          <span>{dict.pause.quit}</span>
        </button>

        <div className="mt-2 pt-3 border-t border-[#293B5A]">
          <div className="text-[11px] font-bold text-[#35E0C2] mb-2">{dict.controls.title}</div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-[#9DB0CE] font-num">
            <span>{dict.controls.move}</span>
            <span>{dict.controls.run}</span>
            <span>{dict.controls.sneak}</span>
            <span>{dict.controls.interact}</span>
            <span>{dict.controls.toolSelect}</span>
            <span>{dict.controls.toolUse}</span>
            <span>{dict.controls.map}</span>
            <span>{dict.controls.pause}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
