import React, { useEffect } from 'react';
import { CheckCircle2, Coins, Diamond, Flame, KeyRound, ScrollText, Sparkles, X } from 'lucide-react';
import {
  DAILY_QUESTS,
  DailyQuestConfig,
  getQuestProgress,
  isQuestClaimable,
  isQuestClaimed,
  normalizeTodayDailyQuests,
} from '../data/dailyQuestsData';
import { PersistentState } from '../types/game';
import { audioEngine } from '../utils/audio';

interface DailyQuestsModalProps {
  state: PersistentState;
  onUpdateState: (updater: (prev: PersistentState) => PersistentState) => void;
  onClose: () => void;
}

export const DailyQuestsModal: React.FC<DailyQuestsModalProps> = ({ state, onUpdateState, onClose }) => {
  const dq = normalizeTodayDailyQuests(state.dailyQuests);
  const completedCount = DAILY_QUESTS.filter((q) => getQuestProgress(dq, q) >= q.target).length;
  const claimableList = DAILY_QUESTS.filter((q) => isQuestClaimable(dq, q));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleClaim = (quest: DailyQuestConfig) => {
    if (!isQuestClaimable(dq, quest)) {
      audioEngine.uiError();
      return;
    }
    audioEngine.gachaWin(true);
    onUpdateState((prev) => {
      const curDq = normalizeTodayDailyQuests(prev.dailyQuests);
      if (!isQuestClaimable(curDq, quest)) return prev;
      return {
        ...prev,
        coins: prev.coins + quest.rewardCoins,
        diamonds: (prev.diamonds || 0) + quest.rewardDiamonds,
        gachaKeys: (prev.gachaKeys || 0) + quest.rewardGachaKeys,
        dailyQuests: {
          ...curDq,
          claimed: { ...curDq.claimed, [quest.id]: true },
        },
      };
    });
  };

  const handleClaimAll = () => {
    if (claimableList.length === 0) {
      audioEngine.uiError();
      return;
    }
    audioEngine.gachaWin(true);
    onUpdateState((prev) => {
      const curDq = normalizeTodayDailyQuests(prev.dailyQuests);
      let addCoins = 0;
      let addDiamonds = 0;
      let addKeys = 0;
      const nextClaimed = { ...curDq.claimed };
      let any = false;
      for (const q of DAILY_QUESTS) {
        if (isQuestClaimable(curDq, q)) {
          any = true;
          nextClaimed[q.id] = true;
          addCoins += q.rewardCoins;
          addDiamonds += q.rewardDiamonds;
          addKeys += q.rewardGachaKeys;
        }
      }
      if (!any) return prev;
      return {
        ...prev,
        coins: prev.coins + addCoins,
        diamonds: (prev.diamonds || 0) + addDiamonds,
        gachaKeys: (prev.gachaKeys || 0) + addKeys,
        dailyQuests: {
          ...curDq,
          claimed: nextClaimed,
        },
      };
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/82 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-4xl max-h-[90vh] combat-armor-panel border-[#ff922b]/55 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-gradient-to-r from-[#1d120c]/95 via-[#17191d]/95 to-[#241016]/95 border-b border-[#ff922b]/30 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 combat-chamfer-sm bg-gradient-to-br from-[#ff922b]/25 to-[#ff2a4b]/25 border border-[#ff922b]/60 flex items-center justify-center">
              <ScrollText className="w-5 h-5 text-[#ffd43b]" />
            </div>
            <div>
              <h2 className="font-arcade text-base sm:text-xl font-bold text-[#ffd43b] tracking-wider flex items-center gap-2">
                <span>NHIỆM VỤ HÀNG NGÀY</span>
                <span className="text-xs font-mono-num text-[#ffa94d]">
                  ({completedCount}/{DAILY_QUESTS.length})
                </span>
              </h2>
              <p className="text-xs text-[#cbbeb3] mt-0.5">
                Hoàn thành chiến dịch mỗi ngày để nhận Vàng, Kim Cương và Chìa Khóa Gacha miễn phí · Reset lúc 00:00 ({dq.date})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {claimableList.length > 0 && (
              <button
                onClick={handleClaimAll}
                className="combat-btn min-h-[38px] px-3.5 py-1.5 bg-gradient-to-r from-[#ffd43b] via-[#ff922b] to-[#ff4d4f] text-[#111412] font-arcade text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>NHẬN TẤT CẢ ({claimableList.length})</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="combat-btn min-h-[38px] min-w-[38px] p-2 bg-[#b91c1c] text-white flex items-center justify-center"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Quest List */}
        <div className="flex-1 overflow-y-auto custom-scroll p-4 sm:p-5 space-y-3">
          {DAILY_QUESTS.map((quest) => {
            const prog = getQuestProgress(dq, quest);
            const pct = Math.min(100, Math.round((prog / quest.target) * 100));
            const claimed = isQuestClaimed(dq, quest.id);
            const claimable = isQuestClaimable(dq, quest);

            return (
              <div
                key={quest.id}
                className={`combat-card p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 transition-all ${
                  claimable
                    ? 'border-[#ffd43b]/80 bg-gradient-to-r from-[#271b0d]/95 to-[#161a1d]/95 shadow-[0_0_22px_rgba(255,212,59,0.2)]'
                    : claimed
                    ? 'border-emerald-500/35 bg-[#0e1914]/85 opacity-80'
                    : 'border-white/12 bg-[#12171b]/90'
                }`}
              >
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Flame className="w-4 h-4 shrink-0" style={{ color: quest.accentColor }} />
                        <h3 className="font-arcade text-sm sm:text-base font-bold text-white truncate">
                          {quest.title}
                        </h3>
                      </div>
                      <p className="text-xs text-[#b8c4be] mt-0.5">{quest.desc}</p>
                    </div>
                    <span className="font-mono-num tabular-nums text-xs font-bold text-[#ffd43b] shrink-0">
                      {prog}/{quest.target}
                    </span>
                  </div>

                  {/* Segmented Tactical Progress Bar */}
                  <div className="w-full h-2.5 bg-[#070a0c] border border-white/15 overflow-hidden p-[1px]">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        background: claimed
                          ? '#40c057'
                          : claimable
                          ? 'linear-gradient(90deg, #ffd43b, #ff922b)'
                          : quest.accentColor,
                      }}
                    />
                  </div>

                  {/* Rewards inline telemetry */}
                  <div className="flex flex-wrap items-center gap-3 text-xs font-mono-num tabular-nums pt-0.5">
                    <span className="text-[#9cb09e] font-sans text-[11px] font-semibold">Thưởng:</span>
                    {quest.rewardCoins > 0 && (
                      <span className="flex items-center gap-1 font-bold text-[#ffd43b]">
                        <Coins className="w-3.5 h-3.5" />
                        +{quest.rewardCoins.toLocaleString()} Xu
                      </span>
                    )}
                    {quest.rewardDiamonds > 0 && (
                      <span className="flex items-center gap-1 font-bold text-[#66d9e8]">
                        <Diamond className="w-3.5 h-3.5" />
                        +{quest.rewardDiamonds} Kim Cương
                      </span>
                    )}
                    {quest.rewardGachaKeys > 0 && (
                      <span className="flex items-center gap-1 font-bold text-[#ffe066]">
                        <KeyRound className="w-3.5 h-3.5" />
                        +{quest.rewardGachaKeys} Chìa Gacha
                      </span>
                    )}
                  </div>
                </div>

                <div className="sm:w-40 shrink-0 flex items-center justify-end">
                  {claimed ? (
                    <div className="w-full min-h-[40px] px-3 py-2 combat-chamfer-sm bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 font-arcade text-xs font-bold flex items-center justify-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>ĐÃ NHẬN</span>
                    </div>
                  ) : claimable ? (
                    <button
                      onClick={() => handleClaim(quest)}
                      className="combat-btn w-full min-h-[40px] px-4 py-2 bg-gradient-to-r from-[#ffd43b] to-[#ff922b] text-[#111412] font-arcade text-xs font-bold tracking-wide"
                    >
                      NHẬN THƯỞNG
                    </button>
                  ) : (
                    <div className="w-full min-h-[40px] px-3 py-2 combat-chamfer-sm bg-[#0b1014] border border-white/10 text-[#7d8c85] font-arcade text-xs font-bold flex items-center justify-center">
                      CHƯA ĐẠT ({pct}%)
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
