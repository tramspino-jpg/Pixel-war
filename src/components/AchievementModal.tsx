import React, { useState } from 'react';
import { Award, Check, Clock, Crown, Flame, Lock, Skull, Sparkles, Trophy, X, Zap } from 'lucide-react';
import {
  ACHIEVEMENTS_CATALOG,
  AchievementCategory,
  AchievementDef,
  countClaimableAchievements,
  countClaimableTowerMilestones,
  getAchievementProgress,
  getTitleById,
  TITLE_CATALOG,
  TOWER_MILESTONES,
  TowerMilestone,
} from '../data/progressionData';
import { PersistentState } from '../types/game';
import { audioEngine } from '../utils/audio';

interface AchievementModalProps {
  state: PersistentState;
  onUpdateState: (updater: (prev: PersistentState) => PersistentState) => void;
  onClose: () => void;
}

type ModalTab = 'achievements' | 'tower' | 'titles';
type CategoryFilter = 'all' | AchievementCategory;

function formatUnitValue(val: number, unitLabel?: string): string {
  if (unitLabel === 'giây') {
    const s = Math.max(0, Math.floor(val));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  }
  return val.toLocaleString();
}

function getCategoryIcon(cat: AchievementCategory) {
  switch (cat) {
    case 'survival':
      return <Clock className="w-5 h-5" />;
    case 'tower':
      return <Crown className="w-5 h-5" />;
    case 'dodge':
      return <Zap className="w-5 h-5" />;
    case 'kills':
      return <Skull className="w-5 h-5" />;
    case 'bosses':
      return <Flame className="w-5 h-5" />;
    case 'gacha':
      return <Sparkles className="w-5 h-5" />;
  }
}

export const AchievementModal: React.FC<AchievementModalProps> = ({ state, onUpdateState, onClose }) => {
  const [tab, setTab] = useState<ModalTab>('achievements');
  const [catFilter, setCatFilter] = useState<CategoryFilter>('all');

  const claimedMap = state.claimedAchievements || {};
  const claimedTowerMap = state.claimedTowerMilestones || {};
  const unlockedTitles = state.unlockedTitles || {};
  const equippedTitleId = state.equippedTitleId || '';
  const bestTowerFloor = state.bestTowerFloor || 0;

  const claimableAchCount = countClaimableAchievements(state);
  const claimableTowerCount = countClaimableTowerMilestones(state);
  const unlockedTitlesCount = Object.values(unlockedTitles).filter(Boolean).length;

  const filteredAchievements =
    catFilter === 'all'
      ? ACHIEVEMENTS_CATALOG
      : ACHIEVEMENTS_CATALOG.filter((a) => a.category === catFilter);

  const handleClaimAchievement = (ach: AchievementDef) => {
    const curVal = getAchievementProgress(state, ach.category);
    if (curVal < ach.target || claimedMap[ach.id]) return;

    audioEngine.upgrade();
    onUpdateState((prev) => {
      const nextTitles = { ...(prev.unlockedTitles || {}) };
      let nextEquipped = prev.equippedTitleId || '';
      if (ach.rewardTitleId) {
        nextTitles[ach.rewardTitleId] = true;
        if (!nextEquipped) nextEquipped = ach.rewardTitleId;
      }
      return {
        ...prev,
        coins: prev.coins + ach.rewardCoins,
        diamonds: (prev.diamonds || 0) + ach.rewardDiamonds,
        gachaKeys: (prev.gachaKeys || 0) + ach.rewardGachaKeys,
        darkSteel: (prev.darkSteel || 0) + (ach.rewardDarkSteel || 0),
        claimedAchievements: {
          ...(prev.claimedAchievements || {}),
          [ach.id]: true,
        },
        unlockedTitles: nextTitles,
        equippedTitleId: nextEquipped,
      };
    });
  };

  const handleClaimTowerMilestone = (m: TowerMilestone) => {
    if (bestTowerFloor < m.floor || claimedTowerMap[m.id]) return;

    audioEngine.upgrade();
    onUpdateState((prev) => {
      const nextTitles = { ...(prev.unlockedTitles || {}) };
      let nextEquipped = prev.equippedTitleId || '';
      if (m.rewardTitleId) {
        nextTitles[m.rewardTitleId] = true;
        if (!nextEquipped) nextEquipped = m.rewardTitleId;
      }
      const nextSkins = { ...(prev.unlockedSkins || {}) };
      if (m.rewardSkinId) {
        nextSkins[m.rewardSkinId] = true;
      }
      return {
        ...prev,
        coins: prev.coins + m.rewardCoins,
        darkSteel: (prev.darkSteel || 0) + m.rewardDarkSteel,
        diamonds: (prev.diamonds || 0) + m.rewardDiamonds,
        unlockedSkins: nextSkins,
        unlockedTitles: nextTitles,
        equippedTitleId: nextEquipped,
        claimedTowerMilestones: {
          ...(prev.claimedTowerMilestones || {}),
          [m.id]: true,
        },
      };
    });
  };

  const handleEquipTitle = (titleId: string) => {
    if (titleId && !unlockedTitles[titleId]) return;
    audioEngine.uiClick();
    onUpdateState((prev) => ({
      ...prev,
      equippedTitleId: prev.equippedTitleId === titleId ? '' : titleId,
    }));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] vip-glass-card border-2 border-[#ffd43b]/50 shadow-[0_0_50px_rgba(255,212,59,0.22)] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-[#1a150b] via-[#261f0e] to-[#1d1226] border-b border-[#ffd43b]/30 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 combat-chamfer-sm bg-gradient-to-br from-[#ffd43b] to-[#ff922b] p-[2px] shadow-[0_0_15px_rgba(255,212,59,0.5)]">
              <div className="w-full h-full combat-chamfer-sm bg-[#0c1015] flex items-center justify-center">
                <Trophy className="w-5 h-5 text-[#ffd43b]" />
              </div>
            </div>
            <div>
              <h2 className="font-arcade text-base sm:text-xl font-bold text-[#ffd43b] tracking-wider">
                PHÒNG VINH QUANG &amp; THÀNH TỰU
              </h2>
              <p className="text-[11px] sm:text-xs text-[#a3b8ad]">
                Săn Kim Cương, Đá Hắc Thiết, trang phục độc quyền và Danh Hiệu hiển thị trên Bảng Xếp Hạng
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

        {/* Main 3 Tabs */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#0e1319] border-b border-white/10 flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => {
              audioEngine.uiClick();
              setTab('achievements');
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              tab === 'achievements'
                ? 'bg-[#ffd43b] text-[#111412] shadow'
                : 'bg-white/[0.06] text-[#c2d4ca] hover:bg-white/[0.12]'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Thành Tựu{claimableAchCount > 0 ? ` (${claimableAchCount})` : ''}</span>
          </button>
          <button
            onClick={() => {
              audioEngine.uiClick();
              setTab('tower');
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              tab === 'tower'
                ? 'bg-[#d946ef] text-white shadow'
                : 'bg-white/[0.06] text-[#e9d5ff] hover:bg-white/[0.12]'
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            <span>Mốc Tháp Vô Tận{claimableTowerCount > 0 ? ` (${claimableTowerCount})` : ''}</span>
          </button>
          <button
            onClick={() => {
              audioEngine.uiClick();
              setTab('titles');
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              tab === 'titles'
                ? 'bg-[#22d3ee] text-[#082f49] shadow'
                : 'bg-white/[0.06] text-[#bae6fd] hover:bg-white/[0.12]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Danh Hiệu ({unlockedTitlesCount}/{TITLE_CATALOG.length})</span>
          </button>
        </div>

        {/* Category Filters (Achievements Tab) */}
        {tab === 'achievements' && (
          <div className="px-4 sm:px-6 py-2 bg-[#0a0f14] border-b border-white/[0.06] flex flex-wrap items-center gap-1.5 shrink-0">
            {([
              { id: 'all', label: 'Tất cả' },
              { id: 'survival', label: 'Sinh Tồn' },
              { id: 'tower', label: 'Tháp Vô Tận' },
              { id: 'kills', label: 'Diệt Quái' },
              { id: 'bosses', label: 'Diệt Boss' },
              { id: 'dodge', label: 'Né Đòn' },
              { id: 'gacha', label: 'Gacha' },
            ] as const).map((cat) => (
              <button
                key={cat.id}
                onClick={() => setCatFilter(cat.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                  catFilter === cat.id
                    ? 'bg-[#ffd43b]/25 text-[#ffe066] border border-[#ffd43b]/55'
                    : 'bg-white/[0.04] text-[#9eb2a7] border border-transparent hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto custom-scroll p-4 sm:p-5 space-y-3">
          {tab === 'achievements' &&
            filteredAchievements.map((ach) => {
              const currentVal = getAchievementProgress(state, ach.category);
              const isCompleted = currentVal >= ach.target;
              const isClaimed = !!claimedMap[ach.id];
              const percent = Math.min(100, Math.round((currentVal / ach.target) * 100));
              const rewardTitle = getTitleById(ach.rewardTitleId);

              return (
                <div
                  key={ach.id}
                  className={`combat-chamfer-sm p-3.5 sm:p-4 border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 ${
                    isClaimed
                      ? 'bg-[#101412]/60 border-white/10 opacity-75'
                      : isCompleted
                      ? 'bg-gradient-to-r from-[#211d10] to-[#151c18] border-[#ffd43b] shadow-[0_0_20px_rgba(255,212,59,0.18)]'
                      : 'bg-[#12171d] border-white/12'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 combat-chamfer-sm shrink-0 flex items-center justify-center border ${
                        isClaimed
                          ? 'bg-[#1c221f] border-white/10 text-white/40'
                          : isCompleted
                          ? 'bg-[#ffd43b] border-[#fff3bf] text-[#111412] shadow-[0_0_12px_rgba(255,212,59,0.5)]'
                          : 'bg-[#1c242e] border-white/20 text-[#74c0fc]'
                      }`}
                    >
                      {getCategoryIcon(ach.category)}
                    </div>

                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center flex-wrap gap-2">
                        <h3 className="font-bold text-sm sm:text-base text-white">{ach.title}</h3>
                        {isClaimed && (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-[10px] font-bold">
                            ĐÃ NHẬN
                          </span>
                        )}
                        {rewardTitle && (
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${rewardTitle.bgClass} ${rewardTitle.borderClass}`}
                            style={{ color: rewardTitle.color }}
                          >
                            ✦ {rewardTitle.label}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#b8c9bf]">{ach.description}</p>
                      <div className="flex items-center gap-2 pt-0.5">
                        <div className="w-36 h-2 bg-black/60 rounded-full overflow-hidden border border-white/10">
                          <div
                            className={`h-full transition-all duration-500 ${
                              isCompleted ? 'bg-gradient-to-r from-[#ffd43b] to-[#51cf66]' : 'bg-[#339af0]'
                            }`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-mono-num text-[#8ea398]">
                          {formatUnitValue(currentVal, ach.unitLabel)} / {formatUnitValue(ach.target, ach.unitLabel)} ({percent}%)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Rewards & claim */}
                  <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/10">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono-num">
                      {ach.rewardCoins > 0 && (
                        <span className="px-2 py-1 rounded bg-[#ffd43b]/10 border border-[#ffd43b]/30 text-[#ffd43b]">
                          +{ach.rewardCoins.toLocaleString()} Xu
                        </span>
                      )}
                      {ach.rewardDiamonds > 0 && (
                        <span className="px-2 py-1 rounded bg-[#22b8cf]/10 border border-[#22b8cf]/30 text-[#66d9e8]">
                          💎 +{ach.rewardDiamonds}
                        </span>
                      )}
                      {ach.rewardDarkSteel && ach.rewardDarkSteel > 0 && (
                        <span className="px-2 py-1 rounded bg-fuchsia-500/15 border border-fuchsia-400/40 text-fuchsia-200">
                          🪨 +{ach.rewardDarkSteel}
                        </span>
                      )}
                      {ach.rewardGachaKeys > 0 && (
                        <span className="px-2 py-1 rounded bg-[#ffd43b]/15 border border-[#ffd43b]/40 text-[#ffe066]">
                          🔑 +{ach.rewardGachaKeys}
                        </span>
                      )}
                    </div>

                    <button
                      disabled={!isCompleted || isClaimed}
                      onClick={() => handleClaimAchievement(ach)}
                      className={`pixel-btn min-h-[36px] px-3.5 py-1.5 text-xs font-bold flex items-center gap-1.5 transition-all ${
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
                          <span>Nhận</span>
                        </>
                      ) : (
                        <span>Chưa Đạt</span>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}

          {tab === 'tower' && (
            <>
              <div className="rounded-xl p-3.5 bg-gradient-to-r from-fuchsia-950/70 via-[#1a1326] to-amber-950/50 border border-fuchsia-400/40 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-fuchsia-200 uppercase tracking-wide">
                    Kỷ lục leo Tháp Vô Tận hiện tại
                  </div>
                  <div className="text-lg font-black text-white">
                    Tầng {bestTowerFloor}
                    <span className="text-xs font-normal text-slate-300 ml-2">
                      · Mỗi tầng Boss xuất hiện ở tầng chia hết cho 3
                    </span>
                  </div>
                </div>
                <div className="text-xs text-amber-200 font-bold bg-black/35 px-3 py-1.5 rounded-lg border border-amber-400/35">
                  Đá Hắc Thiết: {(state.darkSteel || 0).toLocaleString()}
                </div>
              </div>

              {TOWER_MILESTONES.map((m) => {
                const reached = bestTowerFloor >= m.floor;
                const claimed = !!claimedTowerMap[m.id];
                const titleCfg = getTitleById(m.rewardTitleId);
                return (
                  <div
                    key={m.id}
                    className={`combat-chamfer-sm p-3.5 sm:p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      claimed
                        ? 'bg-[#101412]/60 border-white/10 opacity-75'
                        : reached
                        ? 'bg-gradient-to-r from-fuchsia-950/60 to-[#1a1523] border-fuchsia-400 shadow-[0_0_20px_rgba(217,70,239,0.22)]'
                        : 'bg-[#12171d] border-white/12'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-12 h-12 rounded-xl border shrink-0 flex flex-col items-center justify-center font-black ${
                          reached
                            ? 'bg-fuchsia-600/35 border-fuchsia-300 text-fuchsia-100'
                            : 'bg-slate-900 border-slate-700 text-slate-400'
                        }`}
                      >
                        <span className="text-[9px] leading-none">TẦNG</span>
                        <span className="text-lg leading-tight">{m.floor}</span>
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center flex-wrap gap-2">
                          <h3 className="font-bold text-sm sm:text-base text-white">{m.name}</h3>
                          {claimed && (
                            <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-[10px] font-bold">
                              ĐÃ NHẬN
                            </span>
                          )}
                        </div>
                        {m.rewardSkinLabel && (
                          <div className="text-xs font-bold text-amber-300">
                            👑 Độc quyền: {m.rewardSkinLabel}
                          </div>
                        )}
                        {titleCfg && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] text-slate-400">Danh hiệu:</span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold border ${titleCfg.bgClass} ${titleCfg.borderClass}`}
                              style={{ color: titleCfg.color }}
                            >
                              ✦ {titleCfg.label}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 shrink-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono-num">
                        <span className="px-2 py-1 rounded bg-[#ffd43b]/10 border border-[#ffd43b]/30 text-[#ffd43b]">
                          +{m.rewardCoins.toLocaleString()} Xu
                        </span>
                        <span className="px-2 py-1 rounded bg-fuchsia-500/15 border border-fuchsia-400/40 text-fuchsia-200">
                          🪨 +{m.rewardDarkSteel}
                        </span>
                        <span className="px-2 py-1 rounded bg-[#22b8cf]/10 border border-[#22b8cf]/30 text-[#66d9e8]">
                          💎 +{m.rewardDiamonds}
                        </span>
                      </div>

                      <button
                        disabled={!reached || claimed}
                        onClick={() => handleClaimTowerMilestone(m)}
                        className={`pixel-btn min-h-[36px] px-3.5 py-1.5 text-xs font-bold flex items-center gap-1.5 ${
                          claimed
                            ? 'bg-[#21262d] text-white/40 border-white/10 cursor-not-allowed'
                            : reached
                            ? 'bg-gradient-to-r from-[#d946ef] to-[#f59e0b] text-white border-white/60 cursor-pointer hover:brightness-110'
                            : 'bg-[#1b222c] text-white/50 border-white/15 cursor-not-allowed'
                        }`}
                      >
                        {claimed ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Đã Nhận</span>
                          </>
                        ) : reached ? (
                          <span>Nhận Mốc</span>
                        ) : (
                          <span>Cần T{m.floor}</span>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </>
          )}

          {tab === 'titles' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {TITLE_CATALOG.map((t) => {
                const isUnlocked = !!unlockedTitles[t.id];
                const isEquipped = equippedTitleId === t.id;
                return (
                  <div
                    key={t.id}
                    className={`rounded-xl p-3.5 border flex items-center justify-between gap-3 ${
                      isEquipped
                        ? 'bg-amber-950/35 border-[#ffd43b] shadow-[0_0_15px_rgba(255,212,59,0.2)]'
                        : isUnlocked
                        ? 'bg-[#121820] border-white/20'
                        : 'bg-[#0e1217]/80 border-white/10 opacity-70'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-black border ${t.bgClass} ${t.borderClass}`}
                          style={{ color: t.color }}
                        >
                          ✦ {t.label}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">{t.desc}</p>
                    </div>

                    <button
                      disabled={!isUnlocked}
                      onClick={() => handleEquipTitle(t.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 flex items-center gap-1 transition ${
                        !isUnlocked
                          ? 'bg-slate-900 text-slate-500 border border-slate-800 cursor-not-allowed'
                          : isEquipped
                          ? 'bg-[#ffd43b] text-[#111412] cursor-pointer hover:brightness-110'
                          : 'bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer'
                      }`}
                    >
                      {!isUnlocked ? (
                        <>
                          <Lock className="w-3 h-3" />
                          <span>Khóa</span>
                        </>
                      ) : isEquipped ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Đang Đeo</span>
                        </>
                      ) : (
                        <span>Trang Bị</span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
