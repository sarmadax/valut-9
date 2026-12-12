import { useState } from 'react';
import { ArrowLeft, Check, Coins } from 'lucide-react';
import { formatTemplate, type I18nDict } from '../../i18n';
import { getNextUpgradeCost, UPGRADES } from '../../progression/upgrades';
import type { SaveDataV1, UpgradeId } from '../../save/schema';

interface UpgradesProps {
  save: SaveDataV1;
  dict: I18nDict;
  onPurchase: (id: UpgradeId) => void;
  onBack: () => void;
}

export function UpgradesScreen({ save, dict, onPurchase, onBack }: UpgradesProps) {
  const [confirmingId, setConfirmingId] = useState<UpgradeId | null>(null);

  return (
    <div className="min-h-screen w-full bg-[#0B1220] text-[#E8EEF7] p-4 sm:p-6 flex flex-col gap-5">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-w-12 min-h-12 px-3 rounded-lg bg-[#151F32] border border-[#3B5278] hover:border-[#35E0C2] flex items-center gap-1.5 text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{dict.common.back}</span>
          </button>
          <h1 className="text-xl sm:text-2xl font-bold">{dict.upgrades.title}</h1>
        </div>

        <div className="px-3.5 py-2 rounded-lg bg-[#151F32] border border-[#3B5278] flex items-center gap-2 font-num text-sm text-[#F2C94C]">
          <Coins className="w-4 h-4" />
          <span>{save.cash.toLocaleString()}</span>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {UPGRADES.map((spec) => {
          const tier = save.upgrades[spec.id] ?? 0;
          const nextCost = getNextUpgradeCost(save, spec.id);
          const itemCopy = dict.upgrades.items[spec.id];
          const canAfford = nextCost !== null && save.cash >= nextCost;
          const shortage = nextCost !== null ? Math.max(0, nextCost - save.cash) : 0;
          const isConfirming = confirmingId === spec.id;

          return (
            <div
              key={spec.id}
              className="p-4 rounded-xl bg-[#151F32] border border-[#3B5278] flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-[#E8EEF7]">{itemCopy.name}</h2>
                  <span className="font-num text-xs text-[#35E0C2]">
                    {dict.upgrades.levelTag} {tier}/{spec.maxLevel}
                  </span>
                </div>
                <p className="text-xs text-[#A9BCD9] leading-relaxed">{itemCopy.desc}</p>
                {nextCost !== null ? (
                  <p className="text-xs text-[#35E0C2]">
                    {formatTemplate(dict.upgrades.beforeAfter, {
                      current: itemCopy.effects[tier],
                      next: itemCopy.effects[tier + 1],
                    })}
                  </p>
                ) : (
                  <p className="text-xs text-[#F2C94C]">{itemCopy.effects[tier]}</p>
                )}
              </div>

              {nextCost === null ? (
                <div className="min-h-12 rounded-lg bg-[#0B1220] border border-[#35E0C2]/40 text-[#35E0C2] font-bold text-xs flex items-center justify-center gap-1.5">
                  <Check className="w-4 h-4" />
                  <span>{dict.upgrades.maxed}</span>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => {
                      if (!canAfford) return;
                      if (!isConfirming) {
                        setConfirmingId(spec.id);
                      } else {
                        setConfirmingId(null);
                        onPurchase(spec.id);
                      }
                    }}
                    className={`w-full min-h-12 px-4 rounded-lg font-bold text-sm flex items-center justify-between ${
                      canAfford
                        ? isConfirming
                          ? 'bg-[#F2C94C] text-[#0B1220]'
                          : 'bg-[#35E0C2] text-[#0B1220]'
                        : 'bg-[#0B1220] border border-[#3B5278] text-[#7D91B0] cursor-not-allowed'
                    }`}
                  >
                    <span>{isConfirming ? dict.upgrades.confirmBuy : dict.upgrades.buy}</span>
                    <span className="font-num">{nextCost.toLocaleString()}</span>
                  </button>
                  {!canAfford && (
                    <p className="text-[11px] text-[#FF4D5E] font-num">
                      {formatTemplate(dict.upgrades.shortage, { amount: shortage.toLocaleString() })}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
