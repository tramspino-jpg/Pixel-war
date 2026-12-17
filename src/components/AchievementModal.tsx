import React from 'react';
import { Award, Trophy, Skull, Sparkles, X, Check, Flame } from 'lucide-react';
import { PersistentState } from '../types/game';
import { audioEngine } from '../utils/audio';

interface AchievementModalProps {
  state: PersistentState;
  onUpdateState: (updater: (prev: PersistentState) => PersistentState) => void;
  onClose: () => void;
}

interface AchievementTier {
  id: string;
  category: 'kills' | 'bosses' | 'gacha';
  title: string;
  description: string;
  target: number;
  rewardCoins: number;
  rewardDiamonds: number;
  rewardGachaKeys: number;
}

const ACHIEVEMENTS: AchievementTier[] = [
  // Kills Tiers
  { id: 'kill_1', category: 'kills', title: 'Tân Binh Diệt Quái', description: 'Tiêu diệt tổng cộng 50 quái vật', target: 50, rewardCoins: 1500, rewardDiamonds: 25, rewardGachaKeys: 1 },
  { id: 'kill_2', category: 'kills', title: 'Chiến Binh Săn Mồi', description: 'Tiêu diệt tổng cộng 250 quái vật', target: 250, rewardCoins: 8000, rewardDiamonds: 80, rewardGachaKeys: 2 },
  { id: 'kill_3', category: 'kills', title: 'Đồ Tể Vùng Đất Chết', description: 'Tiêu diệt tổng cộng 1,000 quái vật', target: 1000, rewardCoins: 35000, rewardDiamonds: 250, rewardGachaKeys: 5 },
  { id: 'kill_4', category: 'kills', title: 'Hủy Diệt Quân Đoàn', description: 'Tiêu diệt tổng cộng 5,000 quái vật', target: 5000, rewardCoins: 150000, rewardDiamonds: 800, rewardGachaKeys: 15 },

  // Boss Tiers
  { id: 'boss_1', category: 'bosses', title: 'Kẻ Sách Trùm', description: 'Tiêu diệt thành công 1 Boss', target: 1, rewardCoins: 3000, rewardDiamonds: 50, rewardGachaKeys: 2 },
  { id: 'boss_2', category: 'bosses', title: 'Vua Diệt Trùm', description: 'Tiêu diệt thành công 5 Boss', target: 5, rewardCoins: 20000, rewardDiamonds: 200, rewardGachaKeys: 6 },
  { id: 'boss_3', category: 'bosses', title: 'Sơn Trấn Ma Vương', description: 'Tiêu diệt thành công 20 Boss', target: 20, rewardCoins: 100000, rewardDiamonds: 600, rewardGachaKeys: 20 },
  { id: 'boss_4', category: 'bosses', title: 'Bất Tử Chiến Thần', description: 'Tiêu diệt thành công 50 Boss', target: 50, rewardCoins: 400000, rewardDiamonds: 2000, rewardGachaKeys: 50 },

  // Gacha Tiers
  { id: 'gacha_1', category: 'gacha', title: 'Vận May Ban Đầu', description: 'Quay Gacha tổng cộng 3 lần', target: 3, rewardCoins: 2000, rewardDiamonds: 40, rewardGachaKeys: 1 },
  { id: 'gacha_2', category: 'gacha', title: 'Con Cưng Thần Linh', description: 'Quay Gacha tổng cộng 15 lần', target: 15, rewardCoins: 15000, rewardDiamonds: 150, rewardGachaKeys: 5 },
  { id: 'gacha_3', category: 'gacha', title: 'Đại Gia Vận May', description: 'Quay Gacha tổng cộng 50 lần', target: 50, rewardCoins: 80000, rewardDiamonds: 500, rewardGachaKeys: 15 },
];

export const AchievementModal: React.FC<AchievementModalProps> = ({ state, onUpdateState, onClose }) => {
  const totalKills = state.totalKills || state.bestKills || 0;
  const totalBosses = Object.values(state.defeatedBosses || {}).reduce((a, b) => a + b, 0);
  const totalGacha = state.totalGachaPulls || 0;
  const claimedMap = state.claimedAchievements || {};

  const getProgress = (cat: 'kills' | 'bosses' | 'gacha') => {
    if (cat === 'kills') return totalKills;
    if (cat === 'bosses') return totalBosses;
    return totalGacha;
  };

  const handleClaim = (ach: AchievementTier) => {
    const curVal = getProgress(ach.category);
    if (curVal < ach.target || claimedMap[ach.id]) return;

    audioEngine.upgrade();
    onUpdateState((prev) => ({
      ...prev,
      coins: prev.coins + ach.rewardCoins,
      diamonds: (prev.diamonds || 0) + ach.rewardDiamonds,
      gachaKeys: (prev.gachaKeys || 0) + ach.rewardGachaKeys,
      claimedAchievements: {
        ...(prev.claimedAchievements || {}),
        [ach.id]: true,
      },
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="w-full max-w-4xl max-h-[90vh] vip-glass-card border-2 border-[#ffd43b]/50 shadow-[0_0_50px_rgba(255,212,59,0.22)] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#1a150b] via-[#261f0e] to-[#12161b] border-b border-[#ffd43b]/30 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 combat-chamfer-sm bg-gradient-to-br from-[#ffd43b] to-[#ff922b] p-[2px] shadow-[0_0_15px_rgba(255,212,59,0.5)]">
              <div className="w-full h-full combat-chamfer-sm bg-[#0c1015] flex items-center justify-center">
                <Trophy className="w-5 h-5 text-[#ffd43b]" />
              </div>
            </div>
            <div>
              <h2 className="font-arcade text-lg sm:text-xl font-bold text-[#ffd43b] tracking-wider">
                PHÒNG VINH QUANG & THÀNH TỰU
              </h2>
              <p className="text-xs text-[#a3b8ad]">
                Hoàn thành cột mốc chiến đấu để nhận phần thưởng Vàng, Kim Cương và Chìa Khóa Gacha!
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              audioEngine.uiClick();
              onClose();
            }}
            className="combat-btn min-h-[36px] px-3 bg-[#2a1c1d] hover:bg-[#3d2628] border-[#ff8787]/50 text-[#ff8787] font-bold text-xs flex items-center gap-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Đóng</span>
          </button>
        </div>

        {/* Content list */}
        <div className="flex-1 overflow-y-auto custom-scroll p-4 sm:p-6 space-y-3.5">
          {ACHIEVEMENTS.map((ach) => {
            const currentVal = getProgress(ach.category);
            const isCompleted = currentVal >= ach.target;
            const isClaimed = !!claimedMap[ach.id];
            const percent = Math.min(100, Math.round((currentVal / ach.target) * 100));

            return (
              <div
                key={ach.id}
                className={`combat-chamfer-sm p-4 border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isClaimed
                    ? 'bg-[#101412]/60 border-white/10 opacity-75'
                    : isCompleted
                    ? 'bg-gradient-to-r from-[#211d10] to-[#151c18] border-[#ffd43b] shadow-[0_0_20px_rgba(255,212,59,0.18)]'
                    : 'bg-[#12171d] border-white/12'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`w-11 h-11 combat-chamfer-sm shrink-0 flex items-center justify-center border ${
                      isClaimed
                        ? 'bg-[#1c221f] border-white/10 text-white/40'
                        : isCompleted
                        ? 'bg-[#ffd43b] border-[#fff3bf] text-[#111412] shadow-[0_0_12px_rgba(255,212,59,0.5)]'
                        : 'bg-[#1c242e] border-white/20 text-[#74c0fc]'
                    }`}
                  >
                    {ach.category === 'kills' ? (
                      <Skull className="w-5 h-5" />
                    ) : ach.category === 'bosses' ? (
                      <Flame className="w-5 h-5" />
                    ) : (
                      <Sparkles className="w-5 h-5" />
                    )}
                  </div>

                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm sm:text-base text-white truncate">{ach.title}</h3>
                      {isClaimed && (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-[10px] font-bold">
                          ĐÃ NHẬN
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#b8c9bf]">{ach.description}</p>
                    <div className="flex items-center gap-2 pt-1">
                      <div className="w-36 h-2 bg-black/60 rounded-full overflow-hidden border border-white/10">
                        <div
                          className={`h-full transition-all duration-500 ${
                            isCompleted ? 'bg-gradient-to-r from-[#ffd43b] to-[#51cf66]' : 'bg-[#339af0]'
                          }`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-mono-num text-[#8ea398]">
                        {currentVal.toLocaleString()} / {ach.target.toLocaleString()} ({percent}%)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Rewards & action button */}
                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/10">
                  <div className="flex items-center gap-2 text-xs font-mono-num">
                    {ach.rewardCoins > 0 && (
                      <span className="flex items-center gap-1 text-[#ffd43b] px-2 py-1 rounded bg-[#ffd43b]/10 border border-[#ffd43b]/30">
                        <span className="w-2 h-2 rotate-45 bg-[#ffd43b]" />
                        <span>+{ach.rewardCoins.toLocaleString()}</span>
                      </span>
                    )}
                    {ach.rewardDiamonds > 0 && (
                      <span className="flex items-center gap-1 text-[#66d9e8] px-2 py-1 rounded bg-[#22b8cf]/10 border border-[#22b8cf]/30">
                        <span>💎 +{ach.rewardDiamonds}</span>
                      </span>
                    )}
                    {ach.rewardGachaKeys > 0 && (
                      <span className="flex items-center gap-1 text-[#ffe066] px-2 py-1 rounded bg-[#ffd43b]/15 border border-[#ffd43b]/40">
                        <span>🔑 +{ach.rewardGachaKeys}</span>
                      </span>
                    )}
                  </div>

                  <button
                    disabled={!isCompleted || isClaimed}
                    onClick={() => handleClaim(ach)}
                    className={`pixel-btn min-h-[38px] px-4 py-2 text-xs font-bold flex items-center gap-1.5 transition-all ${
                      isClaimed
                        ? 'bg-[#21262d] text-white/40 border-white/10 cursor-not-allowed'
                        : isCompleted
                        ? 'bg-gradient-to-r from-[#ffd43b] to-[#ff922b] text-[#111412] border-[#fff3bf] shadow-[0_0_15px_rgba(255,212,59,0.5)] cursor-pointer hover:brightness-110'
                        : 'bg-[#1b222c] text-white/50 border-white/15 cursor-not-allowed'
                    }`}
                  >
                    {isClaimed ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Đã Nhận</span>
                      </>
                    ) : isCompleted ? (
                      <>
                        <Award className="w-3.5 h-3.5" />
                        <span>Nhận Thưởng</span>
                      </>
                    ) : (
                      <span>Chưa Đạt</span>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
