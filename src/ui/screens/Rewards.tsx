import { Award, Coins, ArrowRight, Wrench } from 'lucide-react';
import type { RewardBreakdown } from '../../core/scoring';
import type { I18nDict } from '../../i18n';
import type { AchievementSpec } from '../../progression/achievements';

interface RewardsProps {
  reward: RewardBreakdown;
  achievements: AchievementSpec[];
  isDaily: boolean;
  challengeBonus?: number;
  hasNextLevel: boolean;
  dict: I18nDict;
  onNextMission: () => void;
  onOpenUpgrades: () => void;
  onBackToLevels: () => void;
}

export function RewardsScreen({
  reward,
  achievements,
  isDaily,
  challengeBonus = 0,
  hasNextLevel,
  dict,
  onNextMission,
  onOpenUpgrades,
  onBackToLevels,
}: RewardsProps) {
  const lines: Array<{ label: string; amount: number }> = [];
  if (isDaily) {
    lines.push({ label: dict.rewards.dailyBonus, amount: reward.totalCash });
  } else {
    if (reward.vaultBase > 0) lines.push({ label: dict.rewards.vaultBase, amount: reward.vaultBase });
    if (reward.replayBonus > 0) lines.push({ label: dict.rewards.replayBonus, amount: reward.replayBonus });
    if (reward.lootBonus > 0) lines.push({ label: dict.rewards.lootBonus, amount: reward.lootBonus });
    if (reward.ghostBonus > 0) lines.push({ label: dict.rewards.ghostBonus, amount: reward.ghostBonus });
    if (reward.speedBonus > 0) lines.push({ label: dict.rewards.speedBonus, amount: reward.speedBonus });
    if (challengeBonus > 0) lines.push({ label: dict.rewards.challengeBonus, amount: challengeBonus });
  }
  const totalEarned = reward.totalCash + challengeBonus;

  return (
    <div className="min-h-screen w-full bg-[#0B1220] text-[#E8EEF7] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-xl bg-[#151F32] border border-[#3B5278] p-6 flex flex-col gap-4">
        <h1 className="text-2xl font-bold text-[#F2C94C] flex items-center gap-2">
          <Coins className="w-6 h-6" />
          <span>{dict.rewards.title}</span>
        </h1>

        <div className="space-y-2 text-sm">
          {lines.map((line, i) => (
            <div
              key={i}
              className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#0B1220] border border-[#3B5278]"
            >
              <span>{line.label}</span>
              <span className="font-num font-bold text-[#F2C94C]">+{line.amount.toLocaleString()}</span>
            </div>
          ))}

          <div className="flex items-center justify-between px-3 py-3 rounded-lg bg-[#112236] border border-[#35E0C2]">
            <span className="font-bold">{dict.rewards.totalEarned}</span>
            <span className="font-num text-xl font-bold text-[#35E0C2]">
              +{totalEarned.toLocaleString()}
            </span>
          </div>
        </div>

        {achievements.length > 0 && (
          <div className="p-3 rounded-lg bg-[#0B1220] border border-[#F2C94C] space-y-2">
            <h2 className="text-xs font-bold text-[#F2C94C] flex items-center gap-1.5">
              <Award className="w-4 h-4" />
              <span>{dict.rewards.newAchievements}</span>
            </h2>
            {achievements.map((a) => (
              <p key={a.id} className="text-xs text-[#E8EEF7]">
                {(dict.achievements as Record<string, string>)[a.id] ?? a.id}
                {a.cashReward > 0 ? ` (+${a.cashReward})` : ''}
              </p>
            ))}
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onOpenUpgrades}
            className="min-h-12 px-4 rounded-lg bg-[#0B1220] border border-[#3B5278] hover:border-[#35E0C2] font-semibold text-sm flex items-center gap-2"
          >
            <Wrench className="w-4 h-4 text-[#35E0C2]" />
            <span>{dict.rewards.toUpgrades}</span>
          </button>

          <button
            type="button"
            onClick={hasNextLevel ? onNextMission : onBackToLevels}
            className="flex-1 min-h-12 px-4 rounded-lg bg-[#35E0C2] text-[#0B1220] font-bold text-sm flex items-center justify-center gap-2"
          >
            <span>{hasNextLevel ? dict.rewards.nextMission : dict.common.back}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
