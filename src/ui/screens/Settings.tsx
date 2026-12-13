import { useRef, useState } from 'react';
import { ArrowLeft, Download, RotateCcw, Upload } from 'lucide-react';
import type { I18nDict } from '../../i18n';
import type { DifficultyMode, LanguageCode, SettingsState } from '../../save/schema';

interface SettingsProps {
  settings: SettingsState;
  dict: I18nDict;
  recoveredNotice: boolean;
  storageBlocked: boolean;
  onUpdateSettings: (next: SettingsState) => void;
  onExportSave: () => string;
  onImportSave: (jsonText: string) => boolean;
  onResetSave: () => void;
  onBack: () => void;
}

export function SettingsScreen({
  settings,
  dict,
  recoveredNotice,
  storageBlocked,
  onUpdateSettings,
  onExportSave,
  onImportSave,
  onResetSave,
  onBack,
}: SettingsProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importStatus, setImportStatus] = useState<'none' | 'ok' | 'err'>('none');
  const [confirmReset, setConfirmReset] = useState(false);

  const toggle = (key: keyof Pick<SettingsState, 'swapHands' | 'reducedMotion' | 'highContrast' | 'extendedPuzzleTimeout'>) => {
    onUpdateSettings({ ...settings, [key]: !settings[key] });
  };

  const handleExport = () => {
    const json = onExportSave();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vault09-save.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = onImportSave(text);
    setImportStatus(ok ? 'ok' : 'err');
    e.target.value = '';
  };

  return (
    <div className="min-h-screen w-full bg-[#0B1220] text-[#E8EEF7] p-4 sm:p-6 flex flex-col gap-5 overflow-y-auto">
      <header className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-w-12 min-h-12 px-3 rounded-lg bg-[#151F32] border border-[#3B5278] hover:border-[#35E0C2] flex items-center gap-1.5 text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{dict.common.back}</span>
        </button>
        <h1 className="text-xl sm:text-2xl font-bold">{dict.settings.title}</h1>
      </header>

      {(recoveredNotice || storageBlocked) && (
        <div className="p-3 rounded-lg bg-[#151F32] border border-[#FFB020] text-xs text-[#FFB020]">
          {recoveredNotice ? dict.settings.recoveredBackup : dict.settings.storageBlocked}
        </div>
      )}

      <div className="max-w-2xl space-y-4">
        {/* Language */}
        <div className="p-4 rounded-xl bg-[#151F32] border border-[#3B5278] flex items-center justify-between gap-4">
          <span className="font-semibold text-sm">{dict.settings.language}</span>
          <div className="flex gap-2">
            {(['ar', 'en'] as LanguageCode[]).map((lang) => (
              <button
                key={lang}
                type="button"
                data-testid={`lang-${lang}-btn`}
                onClick={() => onUpdateSettings({ ...settings, language: lang })}
                className={`min-w-16 min-h-12 px-4 rounded-lg border font-bold text-sm whitespace-nowrap ${
                  settings.language === lang
                    ? 'bg-[#35E0C2] text-[#0B1220] border-[#35E0C2]'
                    : 'bg-[#0B1220] text-[#E8EEF7] border-[#3B5278]'
                }`}
              >
                {lang === 'ar' ? 'العربية' : 'EN'}
              </button>
            ))}
          </div>
        </div>

        {/* Difficulty */}
        <div className="p-4 rounded-xl bg-[#151F32] border border-[#3B5278] flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-semibold text-sm">{dict.difficulty.title}</span>
            <div className="flex gap-2">
              {(['easy', 'normal', 'hard'] as DifficultyMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  data-testid={`settings-diff-${mode}-btn`}
                  onClick={() => onUpdateSettings({ ...settings, difficulty: mode })}
                  className={`min-w-20 min-h-12 px-3 rounded-lg border font-bold text-sm whitespace-nowrap ${
                    settings.difficulty === mode
                      ? 'bg-[#35E0C2] text-[#0B1220] border-[#35E0C2]'
                      : 'bg-[#0B1220] text-[#E8EEF7] border-[#3B5278] hover:border-[#35E0C2]'
                  }`}
                >
                  {dict.difficulty[mode]}
                </button>
              ))}
            </div>
          </div>
          <p className="text-xs text-[#9DB0CE]">
            {dict.difficulty[`${settings.difficulty}Desc`]}
          </p>
        </div>

        {/* Sliders */}
        <div className="p-4 rounded-xl bg-[#151F32] border border-[#3B5278] space-y-4">
          <label className="flex items-center justify-between gap-4 text-sm">
            <span>{dict.settings.musicVolume}</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.musicVolume}
              onChange={(e) => onUpdateSettings({ ...settings, musicVolume: Number(e.target.value) })}
              className="w-40 accent-[#35E0C2]"
            />
          </label>
          <label className="flex items-center justify-between gap-4 text-sm">
            <span>{dict.settings.sfxVolume}</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.sfxVolume}
              onChange={(e) => onUpdateSettings({ ...settings, sfxVolume: Number(e.target.value) })}
              className="w-40 accent-[#35E0C2]"
            />
          </label>
          <label className="flex items-center justify-between gap-4 text-sm">
            <span>{dict.settings.touchSize}</span>
            <input
              type="range"
              min={0.85}
              max={1.3}
              step={0.05}
              value={settings.touchButtonScale}
              onChange={(e) =>
                onUpdateSettings({ ...settings, touchButtonScale: Number(e.target.value) })
              }
              className="w-40 accent-[#35E0C2]"
            />
          </label>
        </div>

        {/* Accessibility & Controls Toggles */}
        <div className="p-4 rounded-xl bg-[#151F32] border border-[#3B5278] space-y-3">
          {(
            [
              ['swapHands', dict.settings.swapHands],
              ['reducedMotion', dict.settings.reducedMotion],
              ['highContrast', dict.settings.highContrast],
              ['extendedPuzzleTimeout', dict.settings.extendedTimeout],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => toggle(key)}
              className="w-full min-h-12 px-3 rounded-lg bg-[#0B1220] border border-[#3B5278] flex items-center justify-between text-sm"
            >
              <span>{label}</span>
              <span
                className={`px-2.5 py-1 rounded text-xs font-bold ${
                  settings[key] ? 'bg-[#35E0C2] text-[#0B1220]' : 'bg-[#253654] text-[#9DB0CE]'
                }`}
              >
                {settings[key] ? 'ON' : 'OFF'}
              </span>
            </button>
          ))}
        </div>

        {/* Save Data Management */}
        <div className="p-4 rounded-xl bg-[#151F32] border border-[#3B5278] space-y-3">
          <h2 className="text-sm font-bold text-[#35E0C2]">{dict.settings.saveSection}</h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="min-h-12 px-4 rounded-lg bg-[#0B1220] border border-[#3B5278] hover:border-[#35E0C2] text-sm flex items-center gap-2"
            >
              <Download className="w-4 h-4 text-[#35E0C2]" />
              <span>{dict.settings.exportSave}</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-12 px-4 rounded-lg bg-[#0B1220] border border-[#3B5278] hover:border-[#35E0C2] text-sm flex items-center gap-2"
            >
              <Upload className="w-4 h-4 text-[#4DA6FF]" />
              <span>{dict.settings.importSave}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleImportFile}
            />

            <button
              type="button"
              onClick={() => {
                if (!confirmReset) {
                  setConfirmReset(true);
                } else {
                  setConfirmReset(false);
                  onResetSave();
                }
              }}
              className="min-h-12 px-4 rounded-lg bg-[#0B1220] border border-[#FF4D5E]/60 text-[#FF4D5E] text-sm flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{confirmReset ? dict.settings.resetConfirm : dict.settings.resetSave}</span>
            </button>
          </div>
          {importStatus !== 'none' && (
            <p className={`text-xs ${importStatus === 'ok' ? 'text-[#35E0C2]' : 'text-[#FF4D5E]'}`}>
              {importStatus === 'ok' ? dict.settings.importSuccess : dict.settings.importError}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
