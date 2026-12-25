import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Crown,
  Flame,
  Lock,
  Search,
  Sparkles,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  FUSION_CODEX_MILESTONES,
  getBlueprintCodexReward,
  getFusionCodexBonus,
  getGunById,
  getVehicleById,
  isFusionBlueprintUnlocked,
  SUPER_VEHICLE_BLUEPRINTS,
  SuperVehicleBlueprint,
} from '../data/gameData';
import { PersistentState, VehicleWeaponFusion } from '../types/game';
import { audioEngine } from '../utils/audio';
import { HudSparkles } from './HudSparkles';
import { GunPreviewCanvas, VehiclePreviewCanvas } from './SpritePreview';

interface FusionCodexModalProps {
  state: PersistentState;
  onUpdateState: (updater: (prev: PersistentState) => PersistentState) => void;
  onClose: () => void;
  onJumpToFusionLab?: () => void;
}

type CodexTab = 'recipes' | 'milestones' | 'garage';
type UnlockFilter = 'all' | 'unlocked' | 'locked';
type TierFilter = 'all' | 'SSS' | 'SS' | 'S';

const TIER_STYLES: Record<'A' | 'S' | 'SS' | 'SSS', string> = {
  A: 'bg-slate-700/85 text-slate-100 border-slate-400/50',
  S: 'bg-sky-600/85 text-white border-sky-300/70',
  SS: 'bg-purple-600/90 text-white border-purple-300/80',
  SSS: 'bg-gradient-to-r from-[#ff1e3c] via-[#f59f00] to-[#cc5de8] text-white border-[#fff3bf]',
};

export const FusionCodexModal: React.FC<FusionCodexModalProps> = ({
  state,
  onUpdateState,
  onClose,
  onJumpToFusionLab,
}) => {
  const [tab, setTab] = useState<CodexTab>('recipes');
  const [unlockFilter, setUnlockFilter] = useState<UnlockFilter>('all');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [search, setSearch] = useState('');
  const [selectedBpId, setSelectedBpId] = useState<string>(SUPER_VEHICLE_BLUEPRINTS[0].id);

  const codexBonus = useMemo(() => getFusionCodexBonus(state), [state]);
  const fusions = state.vehicleWeaponFusions || [];
  const activeId = state.activeVehicleWeaponFusionId || null;

  const progressPct = Math.round(
    (codexBonus.unlockedCount / Math.max(1, codexBonus.totalCount)) * 100
  );

  const filteredBlueprints = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SUPER_VEHICLE_BLUEPRINTS.filter((bp) => {
      const unlocked = isFusionBlueprintUnlocked(state, bp);
      if (unlockFilter === 'unlocked' && !unlocked) return false;
      if (unlockFilter === 'locked' && unlocked) return false;
      if (tierFilter !== 'all' && bp.tier !== tierFilter) return false;
      if (q) {
        const vehName = getVehicleById(bp.vehicleId).name.toLowerCase();
        const gunName = getGunById(bp.gunId).name.toLowerCase();
        const match =
          bp.name.toLowerCase().includes(q) ||
          bp.passiveName.toLowerCase().includes(q) ||
          bp.combinedSkillName.toLowerCase().includes(q) ||
          vehName.includes(q) ||
          gunName.includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [state, unlockFilter, tierFilter, search]);

  const selectedBp: SuperVehicleBlueprint = useMemo(() => {
    return (
      SUPER_VEHICLE_BLUEPRINTS.find((bp) => bp.id === selectedBpId) ||
      filteredBlueprints[0] ||
      SUPER_VEHICLE_BLUEPRINTS[0]
    );
  }, [selectedBpId, filteredBlueprints]);

  const selectedUnlocked = isFusionBlueprintUnlocked(state, selectedBp);
  const selectedVeh = getVehicleById(selectedBp.vehicleId);
  const selectedGun = getGunById(selectedBp.gunId);
  const selectedReward = getBlueprintCodexReward(selectedBp.tier);
  const matchingGarageFusion = fusions.find(
    (f) => f.blueprintId === selectedBp.id || (f.vehicleId === selectedBp.vehicleId && f.gunId === selectedBp.gunId)
  );
  const hasVeh = !!state.unlockedVehicles?.[selectedBp.vehicleId];
  const hasGun = !!state.unlockedGuns?.[selectedBp.gunId];
  const curSteel = state.darkSteel || 0;
  const curFrag = state.armorFragments || 0;

  const handleEquipFusion = (fusion: VehicleWeaponFusion) => {
    const isSame = activeId === fusion.id;
    if (isSame) {
      audioEngine.uiClick();
      onUpdateState((prev) => ({ ...prev, activeVehicleWeaponFusionId: null }));
      return;
    }
    audioEngine.hybridActivate();
    onUpdateState((prev) => ({
      ...prev,
      equippedVehicleId: fusion.vehicleId,
      equippedGunId: fusion.gunId,
      activeVehicleWeaponFusionId: fusion.id,
    }));
  };

  const handleJump = () => {
    audioEngine.uiClick();
    onClose();
    if (onJumpToFusionLab) {
      onJumpToFusionLab();
    } else {
      window.setTimeout(() => {
        document.getElementById('vehicle-fusion-lab')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          audioEngine.uiClick();
          onClose();
        }
      }}
    >
      <div className="relative w-full max-w-5xl max-h-[92vh] overflow-hidden rounded-2xl border border-[#ffd43b]/45 bg-gradient-to-br from-[#0b1017] via-[#130e24] to-[#081720] shadow-[0_24px_80px_rgba(0,0,0,0.85)] flex flex-col">
        <HudSparkles count={10} color="#ffd43b" secondaryColor="#22d3ee" size="xs" speed="calm" seed={137} />

        {/* Header */}
        <div className="relative z-10 flex items-start justify-between gap-3 px-4 py-3.5 sm:px-5 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#ffd43b] via-[#ff922b] to-[#cc5de8] p-[1.5px] shrink-0 shadow-[0_0_20px_rgba(255,212,59,0.3)]">
              <div className="w-full h-full rounded-[10px] bg-[#0b1017] flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-[#ffd43b]" />
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-arcade text-base sm:text-xl font-black text-[#ffe066] tracking-wide">
                  FUSION CODEX
                </h2>
                <span className="text-[10.5px] font-mono-num font-bold px-2 py-0.5 rounded-md bg-black/55 border border-[#22d3ee]/45 text-[#67e8f9]">
                  {codexBonus.unlockedCount}/{codexBonus.totalCount} ĐÃ MỞ ({progressPct}%)
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-[#b9cbc1] mt-0.5">
                Bộ sưu tập công thức Siêu Phương Tiện lai &amp; phần thưởng chỉ số đặc biệt vĩnh viễn cho mọi anh hùng.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              audioEngine.uiClick();
              onClose();
            }}
            className="pixel-btn min-h-[38px] min-w-[38px] p-2 bg-[#c92a2a] hover:bg-[#e03131] text-white shrink-0 flex items-center justify-center cursor-pointer"
            aria-label="Đóng Fusion Codex"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active Permanent Stat Rewards Bar */}
        <div className="relative z-10 px-4 py-2.5 sm:px-5 bg-black/35 border-b border-white/10 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#ffd43b]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>THƯỞNG CHỈ SỐ VĨNH VIỄN ĐANG KÍCH HOẠT:</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 font-mono-num text-[10.5px] font-bold">
              <span className="px-2 py-0.5 rounded bg-[#2b1414]/90 border border-[#ff6b6b]/40 text-[#ffa8a8]">
                DMG +{Math.round(codexBonus.dmgPctBonus * 100)}%
              </span>
              <span className="px-2 py-0.5 rounded bg-[#12291c]/90 border border-[#51cf66]/40 text-[#8ce99a]">
                HP +{codexBonus.hpBonus}
              </span>
              <span className="px-2 py-0.5 rounded bg-[#102636]/90 border border-[#38bdf8]/40 text-[#7dd3fc]">
                TỐC +{codexBonus.speedBonus}
              </span>
              <span className="px-2 py-0.5 rounded bg-[#2b220d]/90 border border-[#ffd43b]/40 text-[#ffe066]">
                CRIT +{Math.round(codexBonus.critBonus * 100)}%
              </span>
              <span className="px-2 py-0.5 rounded bg-[#231936]/90 border border-[#a78bfa]/40 text-[#d0bfff]">
                GIÁP +{Math.round(codexBonus.armorBonus * 100)}%
              </span>
              <span className="px-2 py-0.5 rounded bg-[#2c190c]/90 border border-[#ff922b]/40 text-[#ffc078]">
                BẮN +{Math.round(codexBonus.fireRateBonus * 100)}%
              </span>
            </div>
          </div>

          {/* Progress Track */}
          <div className="relative w-full h-2.5 rounded-full bg-black/70 border border-white/15 overflow-hidden">
            <div
              className="relative h-full rounded-full bg-gradient-to-r from-[#22d3ee] via-[#a78bfa] to-[#ffd43b] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            >
              <div className="hud-bar-flow" style={{ '--hud-flow-dur': '2.4s' } as React.CSSProperties} />
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="relative z-10 px-4 pt-2.5 sm:px-5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                audioEngine.uiClick();
                setTab('recipes');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer border transition-all ${
                tab === 'recipes'
                  ? 'bg-gradient-to-r from-[#ffd43b] to-[#ff922b] text-[#111412] border-[#fff3bf]'
                  : 'bg-black/45 text-[#cbd5e1] border-white/15 hover:text-white'
              }`}
            >
              <Crown className="w-3.5 h-3.5" />
              <span>Công Thức Siêu Xe ({codexBonus.unlockedCount}/{codexBonus.totalCount})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.uiClick();
                setTab('milestones');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer border transition-all ${
                tab === 'milestones'
                  ? 'bg-gradient-to-r from-[#22d3ee] to-[#818cf8] text-[#09121a] border-[#cffafe]'
                  : 'bg-black/45 text-[#cbd5e1] border-white/15 hover:text-white'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>Mốc Thưởng Chỉ Số ({codexBonus.reachedMilestones}/{FUSION_CODEX_MILESTONES.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.uiClick();
                setTab('garage');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer border transition-all ${
                tab === 'garage'
                  ? 'bg-gradient-to-r from-[#a78bfa] to-[#ec4899] text-white border-[#f5d0fe]'
                  : 'bg-black/45 text-[#cbd5e1] border-white/15 hover:text-white'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Kho Hợp Thể ({fusions.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleJump}
            className="px-3 py-1.5 rounded-lg text-xs font-black bg-[#172836] hover:bg-[#1f3a4f] border border-[#22d3ee]/60 text-[#67e8f9] flex items-center gap-1.5 cursor-pointer"
          >
            <Flame className="w-3.5 h-3.5 text-[#ffd43b]" />
            <span>Tới Lò Hợp Thể</span>
          </button>
        </div>

        {/* Body */}
        <div className="relative z-10 flex-1 overflow-y-auto custom-scroll p-4 sm:p-5">
          {tab === 'recipes' && (
            <div className="space-y-3">
              {/* Filter Bar */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-3.5 h-3.5 text-white/45 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Tìm tên siêu xe, vũ khí, tuyệt kỹ..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-black/50 border border-white/15 text-xs text-white placeholder:text-white/35 outline-none focus:border-[#ffd43b]/70"
                  />
                </div>
                <div className="flex items-center gap-1 bg-black/45 p-0.5 rounded-lg border border-white/15">
                  {([
                    ['all', 'Tất cả'],
                    ['unlocked', 'Đã mở'],
                    ['locked', 'Chưa mở'],
                  ] as Array<[UnlockFilter, string]>).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        audioEngine.uiClick();
                        setUnlockFilter(val);
                      }}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                        unlockFilter === val ? 'bg-white/15 text-[#ffe066]' : 'text-[#9fb0a8] hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1 bg-black/45 p-0.5 rounded-lg border border-white/15">
                  {(['all', 'SSS', 'SS', 'S'] as TierFilter[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        audioEngine.uiClick();
                        setTierFilter(t);
                      }}
                      className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                        tierFilter === t ? 'bg-[#ffd43b] text-[#111412]' : 'text-[#9fb0a8] hover:text-white'
                      }`}
                    >
                      {t === 'all' ? 'Hạng' : t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
                {/* Left Grid: Recipe Cards */}
                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5 content-start">
                  {filteredBlueprints.length === 0 ? (
                    <div className="sm:col-span-2 rounded-xl border border-dashed border-white/20 bg-black/35 p-8 text-center text-xs text-[#9fb0a8]">
                      Không tìm thấy công thức phù hợp bộ lọc.
                    </div>
                  ) : (
                    filteredBlueprints.map((bp) => {
                      const unlocked = isFusionBlueprintUnlocked(state, bp);
                      const isSel = selectedBp.id === bp.id;
                      const r = getBlueprintCodexReward(bp.tier);
                      return (
                        <button
                          key={bp.id}
                          type="button"
                          onClick={() => {
                            audioEngine.uiClick();
                            setSelectedBpId(bp.id);
                          }}
                          className={`relative overflow-hidden text-left rounded-xl border p-2.5 transition-all cursor-pointer ${
                            isSel
                              ? 'border-[#ffd43b] shadow-[0_0_18px_rgba(255,212,59,0.3)]'
                              : unlocked
                              ? 'border-[#51cf66]/45 hover:border-[#8ce99a]'
                              : 'border-white/12 hover:border-white/30'
                          }`}
                          style={{
                            background: unlocked
                              ? `radial-gradient(circle at 18% 20%, ${bp.primaryColor}24, transparent 58%), rgba(9,13,18,0.92)`
                              : 'rgba(10,12,16,0.88)',
                          }}
                        >
                          <div className="flex items-start justify-between gap-2 mb-1.5">
                            <span className={`text-[9.5px] font-black px-1.5 py-0.5 rounded border ${TIER_STYLES[bp.tier]}`}>
                              {bp.tier}
                            </span>
                            {unlocked ? (
                              <span className="inline-flex items-center gap-0.5 text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-[#14301f] border border-[#51cf66]/55 text-[#8ce99a]">
                                <CheckCircle2 className="w-2.5 h-2.5" />
                                ĐÃ MỞ
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-0.5 text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-black/60 border border-white/15 text-white/55">
                                <Lock className="w-2.5 h-2.5" />
                                CHƯA MỞ
                              </span>
                            )}
                          </div>

                          <div
                            className={`font-arcade text-xs font-bold leading-snug ${
                              unlocked ? '' : 'text-[#9aa5b1]'
                            }`}
                            style={unlocked ? { color: bp.secondaryColor } : undefined}
                          >
                            {bp.name}
                          </div>

                          <div className="mt-1.5 flex items-center justify-between gap-2">
                            <div className={`rounded-lg bg-black/45 border border-white/10 px-1.5 py-1 ${unlocked ? '' : 'opacity-50 grayscale'}`}>
                              <VehiclePreviewCanvas
                                vehicleId={bp.vehicleId}
                                mountedGunId={bp.gunId}
                                stars={unlocked ? 3 : 0}
                                scale={1.3}
                                width={86}
                                height={44}
                              />
                            </div>
                            <div className="flex-1 min-w-0 space-y-0.5 text-[10px] font-mono-num">
                              <div className="text-[#ffe066] font-bold truncate">
                                +{Math.round(r.dmgPctBonus * 100)}% DMG · +{r.hpBonus} HP
                              </div>
                              <div className="text-[#7dd3fc] truncate">
                                {r.critBonus > 0 ? `+${Math.round(r.critBonus * 100)}% Crit ` : ''}
                                +{Math.round(r.armorBonus * 100)}% Giáp
                              </div>
                              <div className="text-white/50 truncate text-[9.5px]">
                                {bp.combinedSkillName}
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Right Panel: Selected Blueprint Detail */}
                <div
                  className="lg:col-span-5 rounded-xl border border-white/15 p-3.5 space-y-3 h-fit"
                  style={{
                    background: `radial-gradient(circle at 50% 0%, ${selectedBp.primaryColor}22, transparent 58%), radial-gradient(circle at 90% 100%, ${selectedBp.secondaryColor}18, transparent 55%), rgba(9,13,18,0.95)`,
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded border ${TIER_STYLES[selectedBp.tier]}`}>
                          HẠNG {selectedBp.tier}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                            selectedUnlocked
                              ? 'bg-[#14301f] border-[#51cf66]/60 text-[#8ce99a]'
                              : 'bg-black/50 border-white/20 text-white/60'
                          }`}
                        >
                          {selectedUnlocked ? 'ĐÃ MỞ KHÓA CODEX' : 'CHƯA CHẾ TẠO'}
                        </span>
                      </div>
                      <h3 className="font-arcade text-sm sm:text-base font-black" style={{ color: selectedBp.secondaryColor }}>
                        {selectedBp.name}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1 shrink-0 mt-1">
                      <span className="w-3 h-3 rounded-full border border-white/60" style={{ backgroundColor: selectedBp.primaryColor }} />
                      <span className="w-3 h-3 rounded-full border border-white/60" style={{ backgroundColor: selectedBp.secondaryColor }} />
                    </div>
                  </div>

                  {/* Dual Preview */}
                  <div className="rounded-xl bg-black/50 border border-white/10 p-2.5 flex items-center justify-around gap-2">
                    <div className="flex flex-col items-center">
                      <VehiclePreviewCanvas
                        vehicleId={selectedBp.vehicleId}
                        mountedGunId={selectedBp.gunId}
                        stars={selectedUnlocked ? 3 : 1}
                        scale={2.05}
                        width={142}
                        height={76}
                      />
                      <span className="text-[9.5px] text-white/60 mt-0.5">Hình thái hợp thể</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="rounded-lg bg-black/45 border border-white/10 px-2 py-1.5">
                        <GunPreviewCanvas gunId={selectedBp.gunId} scale={1.7} width={78} height={42} />
                      </div>
                      <span className="text-[9.5px] text-white/60 mt-1 max-w-[92px] truncate text-center">
                        {selectedGun.name}
                      </span>
                    </div>
                  </div>

                  {/* Recipe Ingredients */}
                  <div className="space-y-1.5">
                    <div className="text-[10.5px] font-bold text-[#ffd43b] tracking-wide">
                      CÔNG THỨC CHẾ TẠO
                    </div>
                    <div className="grid grid-cols-1 gap-1 text-[11px]">
                      <div className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border ${hasVeh ? 'bg-[#11261a] border-[#51cf66]/45 text-[#8ce99a]' : 'bg-black/45 border-white/12 text-[#ffa8a8]'}`}>
                        <span className="flex items-center gap-1.5 truncate">
                          {hasVeh ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Lock className="w-3.5 h-3.5 shrink-0" />}
                          <span className="truncate">Xe: {selectedVeh.name}</span>
                        </span>
                        <span className="text-[10px] font-bold shrink-0">{hasVeh ? 'Đã có' : 'Thiếu'}</span>
                      </div>
                      <div className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border ${hasGun ? 'bg-[#11261a] border-[#51cf66]/45 text-[#8ce99a]' : 'bg-black/45 border-white/12 text-[#ffa8a8]'}`}>
                        <span className="flex items-center gap-1.5 truncate">
                          {hasGun ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Lock className="w-3.5 h-3.5 shrink-0" />}
                          <span className="truncate">Vũ khí: {selectedGun.name}</span>
                        </span>
                        <span className="text-[10px] font-bold shrink-0">{hasGun ? 'Đã có' : 'Thiếu'}</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-[10.5px] font-mono-num font-bold">
                      <span className={`px-2 py-0.5 rounded border ${state.coins >= selectedBp.coinCost ? 'bg-black/45 border-[#ffd43b]/40 text-[#ffe066]' : 'bg-[#2b1014] border-[#ff6b6b]/45 text-[#ffa8a8]'}`}>
                        {selectedBp.coinCost.toLocaleString()} Xu
                      </span>
                      <span className={`px-2 py-0.5 rounded border ${curSteel >= selectedBp.darkSteelCost ? 'bg-black/45 border-[#a78bfa]/40 text-[#d0bfff]' : 'bg-[#2b1014] border-[#ff6b6b]/45 text-[#ffa8a8]'}`}>
                        {selectedBp.darkSteelCost} Thép Đen
                      </span>
                      <span className={`px-2 py-0.5 rounded border ${curFrag >= selectedBp.armorFragCost ? 'bg-black/45 border-[#38bdf8]/40 text-[#7dd3fc]' : 'bg-[#2b1014] border-[#ff6b6b]/45 text-[#ffa8a8]'}`}>
                        {selectedBp.armorFragCost} Mảnh Giáp
                      </span>
                    </div>
                  </div>

                  {/* Skills */}
                  <div className="rounded-lg bg-black/50 border border-white/12 p-2.5 space-y-1.5 text-[11px]">
                    <div className="flex items-center gap-1 font-bold text-[#ffd43b]">
                      <Zap className="w-3.5 h-3.5 shrink-0" />
                      <span>Nội tại: {selectedBp.passiveName}</span>
                    </div>
                    <p className="text-[10.5px] text-[#bfd0c6] leading-snug">{selectedBp.passiveDesc}</p>
                    <div className="pt-1 border-t border-white/10 font-bold" style={{ color: selectedBp.secondaryColor }}>
                      Tuyệt kỹ kết hợp: {selectedBp.combinedSkillName}
                    </div>
                    <p className="text-[10.5px] text-[#e2e8f0] leading-snug">{selectedBp.combinedSkillDesc}</p>
                  </div>

                  {/* Vehicle Stats + Permanent Codex Bonus */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-lg bg-black/45 border border-white/10 p-2 space-y-1 text-[10.5px] font-mono-num">
                      <div className="text-[9.5px] font-bold text-[#9fb0a8]">CHỈ SỐ KHI LÁI</div>
                      <div className="text-[#ffa8a8] font-bold">DMG +{Math.round(selectedBp.dmgPct * 100)}%</div>
                      <div className="text-[#8ce99a] font-bold">HP +{selectedBp.hpBonus}</div>
                      <div className="text-[#7dd3fc] font-bold">Tốc +{selectedBp.speedBonus} · Giáp +{Math.round(selectedBp.armorPct * 100)}%</div>
                      <div className="text-[#ffe066] font-bold">Bắn +{Math.round(selectedBp.fireRatePct * 100)}% · Crit +{Math.round(selectedBp.critBonus * 100)}%</div>
                    </div>
                    <div
                      className={`rounded-lg border p-2 space-y-1 text-[10.5px] font-mono-num ${
                        selectedUnlocked
                          ? 'bg-[#12261c]/80 border-[#51cf66]/55'
                          : 'bg-black/45 border-[#ffd43b]/30'
                      }`}
                    >
                      <div className={`text-[9.5px] font-bold ${selectedUnlocked ? 'text-[#8ce99a]' : 'text-[#ffd43b]'}`}>
                        {selectedUnlocked ? 'THƯỞNG CODEX (ĐÃ NHẬN)' : 'THƯỞNG CODEX (VĨNH VIỄN)'}
                      </div>
                      <div className="text-[#ffa8a8] font-bold">DMG +{Math.round(selectedReward.dmgPctBonus * 100)}%</div>
                      <div className="text-[#8ce99a] font-bold">HP +{selectedReward.hpBonus}</div>
                      <div className="text-[#7dd3fc] font-bold">
                        Giáp +{Math.round(selectedReward.armorBonus * 100)}%
                        {selectedReward.speedBonus > 0 ? ` · Tốc +${selectedReward.speedBonus}` : ''}
                      </div>
                      <div className="text-[#ffe066] font-bold">
                        {selectedReward.critBonus > 0 ? `Crit +${Math.round(selectedReward.critBonus * 100)}% ` : ''}
                        {selectedReward.fireRateBonus > 0 ? `Bắn +${Math.round(selectedReward.fireRateBonus * 100)}%` : ''}
                        {selectedReward.critBonus === 0 && selectedReward.fireRateBonus === 0 ? 'Bậc S Cơ Bản' : ''}
                      </div>
                    </div>
                  </div>

                  {/* Action */}
                  {matchingGarageFusion ? (
                    <button
                      type="button"
                      onClick={() => handleEquipFusion(matchingGarageFusion)}
                      className={`w-full min-h-[38px] rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                        activeId === matchingGarageFusion.id
                          ? 'bg-[#173623] border border-[#51cf66] text-[#8ce99a]'
                          : 'bg-gradient-to-r from-[#ffd43b] to-[#ff922b] text-[#111412] hover:brightness-110'
                      }`}
                    >
                      {activeId === matchingGarageFusion.id ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>ĐANG TRANG BỊ (Bấm để tháo)</span>
                        </>
                      ) : (
                        <>
                          <Zap className="w-4 h-4" />
                          <span>Trang Bị Ngay</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleJump}
                      className="w-full min-h-[38px] rounded-xl font-black text-xs bg-gradient-to-r from-[#22d3ee] via-[#818cf8] to-[#cc5de8] text-white hover:brightness-110 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Flame className="w-4 h-4 text-[#ffe066]" />
                      <span>{selectedUnlocked ? 'Chế Tạo Lại Ở Lò Hợp Thể' : 'Mở Khóa Ở Lò Hợp Thể'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'milestones' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {FUSION_CODEX_MILESTONES.map((m) => {
                  const reached = codexBonus.unlockedCount >= m.count;
                  const remain = Math.max(0, m.count - codexBonus.unlockedCount);
                  const pct = Math.min(100, Math.round((codexBonus.unlockedCount / m.count) * 100));
                  return (
                    <div
                      key={m.count}
                      className={`relative overflow-hidden rounded-xl border p-3.5 space-y-2.5 ${
                        reached
                          ? 'border-[#ffd43b]/75 shadow-[0_0_20px_rgba(255,212,59,0.2)]'
                          : 'border-white/15 bg-black/45'
                      }`}
                      style={
                        reached
                          ? {
                              background: `radial-gradient(circle at 15% 15%, ${m.color}28, transparent 60%), rgba(10,14,20,0.94)`,
                            }
                          : undefined
                      }
                    >
                      {reached && (
                        <HudSparkles count={4} color={m.color} secondaryColor="#ffffff" size="xs" speed="calm" seed={m.count * 19} />
                      )}
                      <div className="relative z-10 flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[10px] font-mono-num font-bold tracking-wider" style={{ color: m.color }}>
                            MỐC {m.count}/{codexBonus.totalCount} CÔNG THỨC
                          </div>
                          <h3 className="font-arcade text-sm sm:text-base font-black text-white mt-0.5">
                            {m.title}
                          </h3>
                        </div>
                        {reached ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-md bg-[#14301f] border border-[#51cf66]/60 text-[#8ce99a] shrink-0">
                            <CheckCircle2 className="w-3 h-3" />
                            ĐÃ KÍCH HOẠT
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-black/60 border border-white/15 text-white/60 shrink-0">
                            Còn {remain} mẫu
                          </span>
                        )}
                      </div>

                      <div className="relative z-10 text-xs font-mono-num font-bold px-2.5 py-2 rounded-lg bg-black/50 border border-white/10" style={{ color: reached ? '#ffe066' : '#cbd5e1' }}>
                        {m.desc}
                      </div>

                      <div className="relative z-10 space-y-1">
                        <div className="w-full h-2 rounded-full bg-black/70 border border-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: reached ? m.color : '#64748b',
                            }}
                          />
                        </div>
                        <div className="flex justify-between text-[10px] font-mono-num text-white/55">
                          <span>Tiến độ: {Math.min(codexBonus.unlockedCount, m.count)}/{m.count}</span>
                          <span>{pct}%</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px] text-[#9fb0a8] text-center">
                * Mọi phần thưởng mốc và công thức Fusion Codex được cộng dồn vĩnh viễn ngay cả khi bạn xóa bớt xe trong kho để chế tạo mẫu mới.
              </p>
            </div>
          )}

          {tab === 'garage' && (
            <div className="space-y-3">
              {fusions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/20 bg-black/35 p-8 text-center space-y-3">
                  <div className="text-sm font-arcade text-[#ffd43b]">Kho hợp thể đang trống</div>
                  <p className="text-xs text-[#9fb0a8]">
                    Hãy tới Lò Hợp Thể để chế tạo siêu phương tiện đầu tiên từ bản vẽ S/SS/SSS hoặc phối hợp tự do!
                  </p>
                  <button
                    type="button"
                    onClick={handleJump}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#ffd43b] to-[#ff922b] text-[#111412] text-xs font-black cursor-pointer"
                  >
                    Tới Lò Hợp Thể
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {fusions.map((f) => {
                    const isActive = activeId === f.id;
                    const tier = f.tier || 'A';
                    return (
                      <div
                        key={f.id}
                        className={`rounded-xl border p-3 flex flex-col justify-between gap-2 ${
                          isActive
                            ? 'border-[#ffd43b] shadow-[0_0_16px_rgba(255,212,59,0.35)]'
                            : 'border-white/15'
                        }`}
                        style={{
                          background: `radial-gradient(circle at 20% 20%, ${f.primaryColor}20, transparent 58%), rgba(9,13,18,0.92)`,
                        }}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className={`text-[9.5px] font-black px-1.5 py-0.5 rounded border ${TIER_STYLES[tier]}`}>
                              {tier}
                            </span>
                            <span className="text-[9.5px] text-white/55 font-semibold">
                              {f.blueprintId ? 'Bản Vẽ Siêu Xe' : 'Hợp Thể Tự Do'}
                            </span>
                          </div>
                          <div className="font-arcade text-xs font-bold leading-snug" style={{ color: f.secondaryColor }}>
                            {f.name}
                          </div>
                          <div className="flex items-center justify-center rounded-lg bg-black/45 border border-white/10 py-1">
                            <VehiclePreviewCanvas
                              vehicleId={f.vehicleId}
                              mountedGunId={f.gunId}
                              stars={3}
                              scale={1.7}
                              width={120}
                              height={60}
                            />
                          </div>
                          <div className="text-[10px] text-[#bfd0c6] leading-snug">
                            <span className="font-bold text-[#ffd43b]">[SPACE]</span>{' '}
                            {f.combinedSkillName || f.passiveName}
                          </div>
                          <div className="flex flex-wrap gap-1 text-[9.5px] font-mono-num font-bold">
                            <span className="text-[#ffa8a8]">+{Math.round(f.dmgPct * 100)}% DMG</span>
                            <span className="text-[#8ce99a]">+{f.hpBonus} HP</span>
                            <span className="text-[#7dd3fc]">+{f.speedBonus} Tốc</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleEquipFusion(f)}
                          className={`w-full min-h-[34px] rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                            isActive
                              ? 'bg-[#173623] border border-[#51cf66] text-[#8ce99a]'
                              : 'bg-[#ffd43b] text-[#111412] hover:brightness-110'
                          }`}
                        >
                          {isActive ? <Check className="w-3.5 h-3.5" /> : <Zap className="w-3.5 h-3.5" />}
                          <span>{isActive ? 'Đang Trang Bị' : 'Trang Bị'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
