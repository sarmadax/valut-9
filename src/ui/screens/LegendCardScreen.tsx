import { ArrowLeft, Crown, Home } from 'lucide-react';
import type { I18nDict } from '../../i18n';
import type { SaveDataV1 } from '../../save/schema';
import { AkkarCertificateAndId } from '../components/AkkarCertificateAndId';
import { LegendProfileCard } from '../components/LegendProfileCard';

interface LegendCardScreenProps {
  save: SaveDataV1;
  totalLevels: number;
  dict: I18nDict;
  onSaveYoutubeUrl: (url: string) => void;
  onBackToAkkar: () => void;
  onBackToMenu: () => void;
}

export function LegendCardScreen({
  save,
  totalLevels,
  dict,
  onSaveYoutubeUrl,
  onBackToAkkar,
  onBackToMenu,
}: LegendCardScreenProps) {
  return (
    <div className="h-screen w-full bg-[#0B1220] print:bg-white print:h-auto text-[#E8EEF7] print:text-[#0B1220] p-4 sm:p-6 print:p-2 flex flex-col items-center gap-6 overflow-y-auto touch-pan-y print:overflow-visible">
      <div className="w-full max-w-4xl flex flex-col gap-5 print:gap-3">
        {/* Post-THE-END Celebration Banner */}
        <header className="print:hidden rounded-xl bg-[#151F32] border border-[#F2C94C]/60 p-4 sm:p-5 flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-lg bg-[#0B1220] border border-[#F2C94C]/70 flex items-center justify-center shrink-0">
            <Crown className="w-6 h-6 text-[#F2C94C]" />
          </div>
          <div>
            <h1 className="text-lg sm:text-2xl font-extrabold text-[#F2C94C]">
              {dict.akkar.afterEndBannerTitle}
            </h1>
            <p className="text-xs sm:text-sm text-[#A9BCD9] mt-1 leading-relaxed">
              {dict.akkar.afterEndBannerDesc}
            </p>
          </div>
        </header>

        {/* Legend Akkar Official Card */}
        <div className="print:hidden">
          <LegendProfileCard
            save={save}
            totalLevels={totalLevels}
            dict={dict}
            onSaveYoutubeUrl={onSaveYoutubeUrl}
          />
        </div>

        {/* Printable Special Certificate & Official Operative ID Card */}
        <AkkarCertificateAndId save={save} totalLevels={totalLevels} dict={dict} />

        {/* Navigation Actions */}
        <div className="print:hidden flex flex-wrap items-center justify-between gap-3 pb-4">
          <button
            type="button"
            onClick={onBackToAkkar}
            className="min-h-12 px-5 rounded-xl bg-[#151F32] border border-[#3B5278] hover:border-[#35E0C2] text-sm font-semibold flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{dict.akkar.backToAkkarFile}</span>
          </button>

          <button
            type="button"
            onClick={onBackToMenu}
            className="min-h-12 px-5 rounded-xl bg-[#35E0C2] hover:bg-[#4EEAD0] text-[#0B1220] text-sm font-bold flex items-center gap-2"
          >
            <Home className="w-4 h-4" />
            <span>{dict.pause.quit}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
