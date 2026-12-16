import { useState } from 'react';
import { Award, CheckCircle2, Crown, Download, Printer, ShieldCheck } from 'lucide-react';
import type { I18nDict } from '../../i18n';
import { countGhostStars, countTotalStars } from '../../progression/unlocks';
import type { SaveDataV1 } from '../../save/schema';
import { buildAkkarPrintSheetDataUrl } from '../utils/exportAkkarPrintSheet';
import { AKKAR_PORTRAIT_SRC } from './LegendProfileCard';

interface AkkarCertificateAndIdProps {
  save: SaveDataV1;
  totalLevels: number;
  dict: I18nDict;
}

const BARCODE_WIDTHS = [3, 1, 2, 4, 1, 2, 3, 1, 1, 4, 2, 1, 3, 2, 1, 4, 1, 2, 3, 1, 2, 1, 4, 2];

export function AkkarCertificateAndId({
  save,
  totalLevels,
  dict,
}: AkkarCertificateAndIdProps) {
  const [downloading, setDownloading] = useState(false);

  const isRtl = save.settings.language === 'ar';
  const totalStars = countTotalStars(save);
  const maxStars = totalLevels * 3;
  const completedMissions = Object.values(save.levels).filter((l) => l.completed).length;
  const ghostStars = countGhostStars(save);
  const endClearedCount = Array.from({ length: totalLevels }, (_, idx) => idx + 1).filter((id) =>
    Boolean(save.achievements[`the_end_L${id}`]),
  ).length;
  const issuedDateText = new Date().toLocaleDateString(isRtl ? 'ar-EG' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const certBodyText = dict.akkar.certBody
    .replaceAll('{{missions}}', String(completedMissions))
    .replaceAll('{{total}}', String(totalLevels))
    .replaceAll('{{stars}}', String(totalStars))
    .replaceAll('{{ghost}}', String(ghostStars))
    .replaceAll('{{endCleared}}', String(endClearedCount));

  const handlePrint = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  const handleDownloadPng = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      const dataUrl = await buildAkkarPrintSheetDataUrl(
        dict,
        {
          completedMissions,
          totalLevels,
          totalStars,
          maxStars,
          ghostStars,
          endClearedCount,
          issuedDateText,
        },
        isRtl,
      );
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = 'vault09-akkar-certificate-id.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section
      data-testid="akkar-certificate-id-section"
      className="flex flex-col gap-5 print:gap-4"
    >
      {/* Print & Download Controls (Hidden on Print) */}
      <div className="print:hidden rounded-xl bg-[#151F32] border border-[#3B5278] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#F2C94C] flex items-center gap-2">
            <Award className="w-5 h-5" />
            <span>{dict.akkar.printSectionTitle}</span>
          </h2>
          <p className="text-xs text-[#9DB0CE] mt-0.5">{dict.akkar.printSectionSub}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            data-testid="akkar-print-btn"
            onClick={handlePrint}
            className="min-h-11 px-4 rounded-xl bg-[#F2C94C] hover:bg-[#F7D774] text-[#0B1220] font-bold text-xs sm:text-sm flex items-center gap-2 whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>{dict.akkar.printBtn}</span>
          </button>

          <button
            type="button"
            data-testid="akkar-download-png-btn"
            disabled={downloading}
            onClick={() => void handleDownloadPng()}
            className="min-h-11 px-4 rounded-xl bg-[#0B1220] border border-[#35E0C2] hover:bg-[#112236] text-[#35E0C2] font-bold text-xs sm:text-sm flex items-center gap-2 whitespace-nowrap disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            <span>{downloading ? dict.akkar.downloadingPng : dict.akkar.downloadPngBtn}</span>
          </button>
        </div>
      </div>

      {/* Printable Sheet: 1. Special Certificate */}
      <div
        data-testid="akkar-certificate-card"
        className="relative overflow-hidden rounded-2xl bg-[#0D1526] print:bg-white border-4 border-[#F2C94C] print:border-[#9E7B1C] p-6 sm:p-8 text-center shadow-[0_16px_42px_rgba(0,0,0,0.6)] print:shadow-none print:break-inside-avoid"
      >
        {/* Inner Ornamental Frame */}
        <div className="border border-[#F2C94C]/45 print:border-[#9E7B1C]/60 rounded-xl p-5 sm:p-7 flex flex-col items-center gap-4">
          {/* Portrait Medallion */}
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-2 border-[#F2C94C] print:border-[#9E7B1C] bg-[#090F1C] shadow-[0_0_24px_rgba(242,201,76,0.28)] print:shadow-none">
            <img
              src={AKKAR_PORTRAIT_SRC}
              alt={dict.akkar.certRecipientName}
              className="w-full h-full object-cover object-top"
            />
          </div>

          <div className="space-y-1">
            <div className="text-[11px] sm:text-xs font-bold tracking-widest uppercase text-[#35E0C2] print:text-[#0F6E5D]">
              {dict.akkar.certArchiveTag}
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-[#F2C94C] print:text-[#7A5908]">
              {dict.akkar.certTitle}
            </h3>
            <p className="text-xs sm:text-sm text-[#A9BCD9] print:text-[#334155]">
              {dict.akkar.certSubtitle}
            </p>
          </div>

          <div className="w-40 h-px bg-[#F2C94C]/40 print:bg-[#9E7B1C]/50" />

          <div className="space-y-1">
            <div className="text-xs text-[#9DB0CE] print:text-[#475569]">
              {dict.akkar.certPresentedTo}
            </div>
            <div className="text-2xl sm:text-4xl font-black text-white print:text-[#0B1220]">
              {dict.akkar.certRecipientName}
            </div>
            <div className="text-xs sm:text-sm font-bold text-[#F2C94C] print:text-[#8A650B] flex items-center justify-center gap-1.5">
              <Crown className="w-4 h-4 shrink-0" />
              <span>{dict.akkar.certRecipientRank}</span>
            </div>
          </div>

          <p className="max-w-2xl text-sm sm:text-base text-[#E8EEF7] print:text-[#1E293B] leading-relaxed">
            {certBodyText}
          </p>

          {/* Signature, Official Stamp, Serial & Date */}
          <div className="w-full pt-5 mt-2 border-t border-[#263858] print:border-[#CBD5E1] grid grid-cols-1 sm:grid-cols-3 gap-5 items-center">
            {/* Boss Signature */}
            <div className="flex flex-col items-center gap-1">
              <svg viewBox="0 0 180 42" className="w-36 h-9 text-[#F2C94C] print:text-[#7A5908]" aria-hidden="true">
                <path
                  d="M12 30 C28 8, 42 36, 58 18 C70 5, 76 32, 94 20 C112 9, 128 32, 166 15"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
              <div className="w-44 h-px bg-[#3B5278] print:bg-[#94A3B8]" />
              <div className="text-[11px] font-bold text-[#E8EEF7] print:text-[#0B1220]">
                {dict.akkar.certSignBossName}
              </div>
              <div className="text-[10px] text-[#9DB0CE] print:text-[#64748B]">
                {dict.akkar.certSignBossLabel}
              </div>
            </div>

            {/* Official Syndicate Stamp */}
            <div className="flex justify-center">
              <div className="w-24 h-24 rounded-full border-2 border-dashed border-[#F2C94C] print:border-[#9E7B1C] flex flex-col items-center justify-center gap-0.5 p-2 bg-[#0B1220]/70 print:bg-[#FFFDF5]">
                <ShieldCheck className="w-5 h-5 text-[#F2C94C] print:text-[#8A650B]" />
                <span className="font-num text-[10px] font-extrabold text-[#F2C94C] print:text-[#8A650B] tracking-wider">
                  VAULT 09
                </span>
                <span className="text-[10px] font-bold text-[#35E0C2] print:text-[#0F6E5D]">
                  {dict.akkar.certStampText}
                </span>
              </div>
            </div>

            {/* Serial & Date */}
            <div className="flex flex-col items-center gap-1">
              <div className="font-num text-xs font-bold text-[#35E0C2] print:text-[#0F6E5D]">
                {dict.akkar.certSerialValue}
              </div>
              <div className="w-44 h-px bg-[#3B5278] print:bg-[#94A3B8]" />
              <div className="text-[11px] font-semibold text-[#E8EEF7] print:text-[#0B1220]">
                {dict.akkar.certSerialLabel}
              </div>
              <div className="text-[10px] text-[#9DB0CE] print:text-[#64748B]">
                {dict.akkar.certDateLabel}: {issuedDateText}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Cutout Divider (Visible on Print & Screen) */}
      <div className="flex items-center gap-3 text-xs text-[#9DB0CE] print:text-[#475569]">
        <div className="flex-1 border-t border-dashed border-[#3B5278] print:border-[#94A3B8]" />
        <span>{dict.akkar.idCutHint}</span>
        <div className="flex-1 border-t border-dashed border-[#3B5278] print:border-[#94A3B8]" />
      </div>

      {/* Printable Sheet: 2. Official Operative ID Card (CR80 Cut-out Style) */}
      <div className="flex justify-center print:break-inside-avoid">
        <div
          data-testid="akkar-printable-id-card"
          className="w-full max-w-[540px] rounded-2xl overflow-hidden bg-[#0D1526] print:bg-white border-2 border-[#F2C94C] print:border-[#0B1220] shadow-[0_14px_34px_rgba(0,0,0,0.55)] print:shadow-none"
        >
          {/* ID Top Strip */}
          <div className="px-4 py-2.5 bg-[#15223B] print:bg-[#0B1220] border-b-2 border-[#F2C94C] flex items-center justify-between gap-2">
            <span className="font-num text-xs font-extrabold text-[#35E0C2] tracking-wider">
              {dict.akkar.idHeaderLeft}
            </span>
            <span className="font-num text-[11px] font-bold text-[#F2C94C]">
              {dict.akkar.idHeaderRight}
            </span>
          </div>

          {/* ID Card Main Body */}
          <div className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4 items-center sm:items-stretch">
            {/* ID Photo */}
            <div className="w-32 h-40 shrink-0 rounded-xl overflow-hidden border-2 border-[#F2C94C] print:border-[#0B1220] bg-[#090F1C]">
              <img
                src={AKKAR_PORTRAIT_SRC}
                alt={dict.akkar.idFieldNameVal}
                className="w-full h-full object-cover object-top"
              />
            </div>

            {/* ID Fields */}
            <div className="flex-1 min-w-0 grid grid-cols-1 gap-2 text-start">
              <div>
                <div className="text-[10px] text-[#9DB0CE] print:text-[#475569]">
                  {dict.akkar.idFieldName}
                </div>
                <div className="text-lg font-extrabold text-white print:text-[#0B1220] leading-tight">
                  {dict.akkar.idFieldNameVal}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="text-[10px] text-[#9DB0CE] print:text-[#475569]">
                    {dict.akkar.idFieldRank}
                  </div>
                  <div className="text-xs font-bold text-[#F2C94C] print:text-[#7A5908]">
                    {dict.akkar.rankLegend}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#9DB0CE] print:text-[#475569]">
                    {dict.akkar.idFieldSerial}
                  </div>
                  <div className="font-num text-xs font-bold text-[#35E0C2] print:text-[#0F6E5D]">
                    {dict.akkar.legendCardIdValue}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-[10px] text-[#9DB0CE] print:text-[#475569]">
                  {dict.akkar.idFieldClearance}
                </div>
                <div className="text-xs font-semibold text-[#E8EEF7] print:text-[#1E293B] flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#35E0C2] print:text-[#0F6E5D] shrink-0" />
                  <span>{dict.akkar.idFieldClearanceVal}</span>
                </div>
              </div>

              <div>
                <div className="text-[10px] text-[#9DB0CE] print:text-[#475569]">
                  {dict.akkar.idFieldRecord}
                </div>
                <div className="font-num text-xs font-bold text-[#F2C94C] print:text-[#0B1220]">
                  {totalStars}/{maxStars} ★ · {endClearedCount}/{totalLevels} THE END
                </div>
              </div>
            </div>
          </div>

          {/* ID Bottom Security Barcode Strip */}
          <div className="px-4 py-2.5 bg-[#0A101D] print:bg-[#F8FAFC] border-t border-[#263858] print:border-[#CBD5E1] flex flex-wrap items-center justify-between gap-2">
            <div
              className="px-2 py-1 rounded bg-white border border-[#CBD5E1] flex items-center gap-[2px] h-7"
              aria-hidden="true"
            >
              {BARCODE_WIDTHS.map((w, idx) => (
                <span
                  key={idx}
                  className="bg-[#0B1220] h-full block"
                  style={{ width: `${w}px` }}
                />
              ))}
            </div>
            <div className="font-num text-[10px] font-bold text-[#9DB0CE] print:text-[#334155]">
              V09-AKKAR-9901 · {issuedDateText}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
