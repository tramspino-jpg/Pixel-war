import React, { useMemo, useState } from 'react';
import { BookOpen, Check, Crown, Lock, Plus, Sparkles, Trash2, Wrench, Zap } from 'lucide-react';
import {
  buildBlueprintFusion,
  buildVehicleWeaponFusionPreview,
  getFusionCodexBonus,
  getGunById,
  getVehicleById,
  getVehicleWeaponFusionCost,
  GUNS,
  MAX_VEHICLE_WEAPON_FUSIONS,
  SUPER_VEHICLE_BLUEPRINTS,
  SuperVehicleBlueprint,
  VEHICLES,
} from '../data/gameData';
import { GunId, PersistentState, VehicleId, VehicleWeaponFusion } from '../types/game';
import { audioEngine } from '../utils/audio';
import { HudSparkles } from './HudSparkles';
import { GunPreviewCanvas, VehiclePreviewCanvas } from './SpritePreview';

interface VehicleWeaponFusionLabProps {
  state: PersistentState;
  onUpdateState: (updater: (prev: PersistentState) => PersistentState) => void;
  variant?: 'full' | 'compact';
  onOpenCodex?: () => void;
}

const TIER_STYLES: Record<'A' | 'S' | 'SS' | 'SSS', string> = {
  A: 'bg-slate-700/80 text-slate-100 border-slate-400/50',
  S: 'bg-sky-600/85 text-white border-sky-300/70',
  SS: 'bg-purple-600/90 text-white border-purple-300/80',
  SSS: 'bg-gradient-to-r from-[#ff1e3c] via-[#f59f00] to-[#cc5de8] text-white border-[#fff3bf]',
};

export const VehicleWeaponFusionLab: React.FC<VehicleWeaponFusionLabProps> = ({
  state,
  onUpdateState,
  variant = 'full',
  onOpenCodex,
}) => {
  const unlockedVehicles = useMemo(
    () => VEHICLES.filter((v) => state.unlockedVehicles?.[v.id]),
    [state.unlockedVehicles]
  );
  const unlockedGuns = useMemo(
    () => GUNS.filter((g) => state.unlockedGuns?.[g.id]),
    [state.unlockedGuns]
  );

  const [tab, setTab] = useState<'blueprints' | 'custom'>('blueprints');
  const [selectedVehId, setSelectedVehId] = useState<VehicleId>(
    () => state.equippedVehicleId || unlockedVehicles[0]?.id || VEHICLES[0].id
  );
  const [selectedGunId, setSelectedGunId] = useState<GunId>(
    () => (state.equippedGunId !== 'none' ? state.equippedGunId : unlockedGuns[0]?.id || GUNS[0].id)
  );
  const [customName, setCustomName] = useState('');
  const [expanded, setExpanded] = useState(variant === 'full');
  const [justForgedId, setJustForgedId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ text: string; tone: 'ok' | 'warn' } | null>(null);

  const safeVehId = state.unlockedVehicles?.[selectedVehId]
    ? selectedVehId
    : unlockedVehicles[0]?.id || VEHICLES[0].id;
  const safeGunId = state.unlockedGuns?.[selectedGunId]
    ? selectedGunId
    : unlockedGuns[0]?.id || GUNS[0].id;

  const fusions = state.vehicleWeaponFusions || [];
  const activeId = state.activeVehicleWeaponFusionId || null;
  const codexBonus = useMemo(() => getFusionCodexBonus(state), [state]);
  const fusionCost = getVehicleWeaponFusionCost(state, safeVehId, safeGunId);
  const preview = useMemo(
    () => buildVehicleWeaponFusionPreview(state, safeVehId, safeGunId, customName),
    [state, safeVehId, safeGunId, customName]
  );

  const canAffordCustom = state.coins >= fusionCost;
  const isFull = fusions.length >= MAX_VEHICLE_WEAPON_FUSIONS;
  const duplicatePair = fusions.some((f) => f.vehicleId === safeVehId && f.gunId === safeGunId);

  const showStatus = (text: string, tone: 'ok' | 'warn' = 'ok') => {
    setStatusMsg({ text, tone });
    window.setTimeout(() => {
      setStatusMsg((cur) => (cur?.text === text ? null : cur));
    }, 3000);
  };

  const handleForgeCustom = () => {
    if (isFull) {
      showStatus(`Kho hợp thể đã đầy (${MAX_VEHICLE_WEAPON_FUSIONS}/${MAX_VEHICLE_WEAPON_FUSIONS}). Hãy xóa bớt 1 mẫu.`, 'warn');
      return;
    }
    if (!canAffordCustom) {
      showStatus(`Cần ${fusionCost.toLocaleString()} Xu để hợp thể!`, 'warn');
      return;
    }
    const created: VehicleWeaponFusion = {
      ...preview,
      tier: 'A',
      combinedSkillName: `Bùng Nổ ${preview.passiveName}`,
      combinedSkillDesc: '[SPACE] Phát sóng năng lượng kép & phóng đạn hợp thể quanh xe',
      id: `hyb_${safeVehId}_${safeGunId}_${Date.now()}`,
      createdAt: Date.now(),
    };
    audioEngine.fusionForge();
    setJustForgedId(created.id);
    setCustomName('');
    window.setTimeout(() => setJustForgedId((cur) => (cur === created.id ? null : cur)), 1400);

    onUpdateState((prev) => ({
      ...prev,
      coins: Math.max(0, prev.coins - fusionCost),
      equippedVehicleId: created.vehicleId,
      equippedGunId: created.gunId,
      vehicleWeaponFusions: [created, ...(prev.vehicleWeaponFusions || [])].slice(0, MAX_VEHICLE_WEAPON_FUSIONS),
      activeVehicleWeaponFusionId: created.id,
    }));
    showStatus(`Đã chế tạo & kích hoạt: ${created.name}!`, 'ok');
  };

  const handleCraftBlueprint = (bp: SuperVehicleBlueprint) => {
    if (isFull) {
      showStatus(`Kho hợp thể đã đầy (${MAX_VEHICLE_WEAPON_FUSIONS}/${MAX_VEHICLE_WEAPON_FUSIONS}). Hãy xóa bớt 1 mẫu.`, 'warn');
      return;
    }
    const hasVeh = !!state.unlockedVehicles?.[bp.vehicleId];
    const hasGun = !!state.unlockedGuns?.[bp.gunId];
    if (!hasVeh || !hasGun) {
      showStatus(`Cần sở hữu cả ${getVehicleById(bp.vehicleId).name} & ${getGunById(bp.gunId).name}!`, 'warn');
      return;
    }
    const curSteel = state.darkSteel || 0;
    const curFrag = state.armorFragments || 0;
    if (state.coins < bp.coinCost || curSteel < bp.darkSteelCost || curFrag < bp.armorFragCost) {
      showStatus('Chưa đủ nguyên liệu chế tạo bản vẽ này!', 'warn');
      return;
    }
    const created = buildBlueprintFusion(bp);
    audioEngine.fusionForge();
    setJustForgedId(created.id);
    window.setTimeout(() => setJustForgedId((cur) => (cur === created.id ? null : cur)), 1600);

    onUpdateState((prev) => ({
      ...prev,
      coins: Math.max(0, prev.coins - bp.coinCost),
      darkSteel: Math.max(0, (prev.darkSteel || 0) - bp.darkSteelCost),
      armorFragments: Math.max(0, (prev.armorFragments || 0) - bp.armorFragCost),
      equippedVehicleId: created.vehicleId,
      equippedGunId: created.gunId,
      vehicleWeaponFusions: [created, ...(prev.vehicleWeaponFusions || [])].slice(0, MAX_VEHICLE_WEAPON_FUSIONS),
      activeVehicleWeaponFusionId: created.id,
      unlockedFusionBlueprints: {
        ...(prev.unlockedFusionBlueprints || {}),
        [bp.id]: true,
      },
    }));
    showStatus(`Chế tạo thành công Siêu Phương Tiện [${bp.tier}] ${created.name}!`, 'ok');
  };

  const handleEquip = (fusion: VehicleWeaponFusion) => {
    const isSame = activeId === fusion.id;
    if (isSame) {
      audioEngine.uiClick();
      onUpdateState((prev) => ({ ...prev, activeVehicleWeaponFusionId: null }));
      showStatus(`Đã tháo chế độ hợp thể ${fusion.name}.`, 'ok');
      return;
    }
    audioEngine.hybridActivate();
    onUpdateState((prev) => ({
      ...prev,
      equippedVehicleId: fusion.vehicleId,
      equippedGunId: fusion.gunId,
      activeVehicleWeaponFusionId: fusion.id,
    }));
    showStatus(`Kích hoạt siêu phương tiện: ${fusion.name}!`, 'ok');
  };

  const handleDelete = (id: string) => {
    audioEngine.uiClick();
    onUpdateState((prev) => ({
      ...prev,
      vehicleWeaponFusions: (prev.vehicleWeaponFusions || []).filter((f) => f.id !== id),
      activeVehicleWeaponFusionId: prev.activeVehicleWeaponFusionId === id ? null : prev.activeVehicleWeaponFusionId,
    }));
    showStatus('Đã xóa mẫu hợp thể khỏi kho.', 'ok');
  };

  if (variant === 'compact' && !expanded) {
    return (
      <button
        type="button"
        onClick={() => {
          audioEngine.uiClick();
          setExpanded(true);
        }}
        className="w-full rounded-xl p-2.5 bg-gradient-to-r from-[#1c1028] via-[#0e1f2c] to-[#261a0b] border border-[#ffd43b]/45 flex items-center justify-between gap-2 text-left cursor-pointer hover:brightness-110 transition-all"
      >
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#ffd43b]" />
          <div>
            <div className="text-xs font-arcade font-bold text-[#ffe066]">
              WEAPON &amp; VEHICLE FUSION CRAFTING ({fusions.length}/{MAX_VEHICLE_WEAPON_FUSIONS})
            </div>
            <div className="text-[10px] text-[#bfd0c6]">
              Chế tạo Siêu Phương Tiện S/SS/SSS với kỹ năng kết hợp [SPACE]!
            </div>
          </div>
        </div>
        <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#ffd43b] text-[#111412] shrink-0">
          Mở Lò
        </span>
      </button>
    );
  }

  return (
    <div
      id={variant === 'full' ? 'vehicle-fusion-lab' : undefined}
      className={`relative overflow-hidden rounded-xl border border-[#ffd43b]/45 bg-gradient-to-br from-[#0e131b]/95 via-[#131024]/95 to-[#0b1920]/95 ${
        variant === 'compact' ? 'p-3 space-y-3' : 'p-3.5 sm:p-4 space-y-3.5'
      }`}
    >
      <HudSparkles count={8} color={preview.primaryColor} secondaryColor={preview.secondaryColor} size="xs" speed="calm" seed={91} />

      {/* Header + Mode Switcher */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#ffd43b] via-[#ff922b] to-[#cc5de8] p-[1.5px] shrink-0 shadow-[0_0_16px_rgba(255,146,43,0.35)]">
            <div className="w-full h-full rounded-[6px] bg-[#0c1015] flex items-center justify-center">
              <Wrench className="w-4 h-4 text-[#ffd43b]" />
            </div>
          </div>
          <div>
            <h3 className="font-arcade text-sm sm:text-base font-bold text-[#ffe066] tracking-wide flex flex-wrap items-center gap-1.5">
              <span>WEAPON &amp; VEHICLE FUSION CRAFTING</span>
              <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-black/50 border border-white/15 text-[#74c0fc]">
                {fusions.length}/{MAX_VEHICLE_WEAPON_FUSIONS}
              </span>
            </h3>
            <p className="text-[11px] text-[#bfd0c6]">
              Kết hợp xe chiến đấu &amp; vũ khí cấp cao thành siêu phương tiện lai với nội tại &amp; tuyệt kỹ kết hợp <span className="text-[#ffd43b] font-bold">[SPACE]</span>!
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-black/50 p-0.5 rounded-lg border border-white/15">
            <button
              type="button"
              onClick={() => {
                audioEngine.uiClick();
                setTab('blueprints');
              }}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                tab === 'blueprints'
                  ? 'bg-gradient-to-r from-[#ffd43b] to-[#ff922b] text-[#111412]'
                  : 'text-[#cbd5e1] hover:text-white'
              }`}
            >
              <Crown className="w-3 h-3" />
              <span>Bản Vẽ Siêu Xe ({SUPER_VEHICLE_BLUEPRINTS.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.uiClick();
                setTab('custom');
              }}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                tab === 'custom'
                  ? 'bg-gradient-to-r from-[#38bdf8] to-[#cc5de8] text-white'
                  : 'text-[#cbd5e1] hover:text-white'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>Hợp Thể Tự Do</span>
            </button>
          </div>

          {onOpenCodex && (
            <button
              type="button"
              onClick={() => {
                audioEngine.uiClick();
                onOpenCodex();
              }}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-[#172836] hover:bg-[#1f394d] border border-[#22d3ee]/60 text-[#67e8f9] flex items-center gap-1 cursor-pointer transition-all"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#ffd43b]" />
              <span>Fusion Codex ({codexBonus.unlockedCount}/{codexBonus.totalCount})</span>
            </button>
          )}

          {variant === 'compact' && (
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="text-[11px] font-bold px-2 py-1 rounded-lg border border-white/15 text-[#cbd5e1] hover:bg-white/10 cursor-pointer"
            >
              Thu gọn
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div
          className={`relative z-10 text-xs font-bold px-3 py-1.5 rounded-lg border ${
            statusMsg.tone === 'ok'
              ? 'bg-[#122b1b] border-[#51cf66]/60 text-[#8ce99a]'
              : 'bg-[#2b1014] border-[#ff6b6b]/60 text-[#ffa8a8]'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* TAB 1: Curated High-Tier Super-Vehicle Blueprints */}
      {tab === 'blueprints' && (
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2.5">
          {SUPER_VEHICLE_BLUEPRINTS.map((bp) => {
            const veh = getVehicleById(bp.vehicleId);
            const gun = getGunById(bp.gunId);
            const hasVeh = !!state.unlockedVehicles?.[bp.vehicleId];
            const hasGun = !!state.unlockedGuns?.[bp.gunId];
            const hasCoins = state.coins >= bp.coinCost;
            const hasSteel = (state.darkSteel || 0) >= bp.darkSteelCost;
            const hasFrag = (state.armorFragments || 0) >= bp.armorFragCost;
            const alreadyCrafted = fusions.find((f) => f.blueprintId === bp.id);
            const isActive = !!(alreadyCrafted && activeId === alreadyCrafted.id);
            const canCraft = hasVeh && hasGun && hasCoins && hasSteel && hasFrag && !isFull;

            return (
              <div
                key={bp.id}
                className={`relative overflow-hidden rounded-xl border p-2.5 flex flex-col justify-between gap-2 transition-all ${
                  isActive
                    ? 'border-[#ffd43b] shadow-[0_0_18px_rgba(255,212,59,0.4)]'
                    : alreadyCrafted
                    ? 'border-[#51cf66]/55'
                    : 'border-white/15 hover:border-white/35'
                }`}
                style={{
                  background: `radial-gradient(circle at 20% 20%, ${bp.primaryColor}20, transparent 58%), radial-gradient(circle at 80% 80%, ${bp.secondaryColor}1e, transparent 60%), rgba(8,12,17,0.92)`,
                }}
              >
                {bp.tier === 'SSS' && (
                  <HudSparkles count={4} color={bp.primaryColor} secondaryColor={bp.secondaryColor} size="xs" speed="normal" seed={bp.coinCost % 99} />
                )}

                <div className="relative z-10 space-y-1.5">
                  <div className="flex items-start justify-between gap-1.5">
                    <span className={`text-[9.5px] font-black px-1.5 py-0.5 rounded border ${TIER_STYLES[bp.tier]}`}>
                      {bp.tier}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full border border-white/50" style={{ backgroundColor: bp.primaryColor }} />
                      <span className="w-2.5 h-2.5 rounded-full border border-white/50" style={{ backgroundColor: bp.secondaryColor }} />
                    </div>
                  </div>

                  <div className="font-arcade text-xs font-black leading-snug" style={{ color: bp.secondaryColor }}>
                    {bp.name}
                  </div>

                  {/* Mini Mounted Vehicle Preview */}
                  <div className="flex items-center justify-center rounded-lg bg-black/45 border border-white/10 py-1">
                    <VehiclePreviewCanvas
                      vehicleId={bp.vehicleId}
                      mountedGunId={bp.gunId}
                      stars={3}
                      scale={1.85}
                      width={126}
                      height={66}
                    />
                  </div>

                  {/* Required Materials */}
                  <div className="space-y-0.5 text-[10px] font-semibold">
                    <div className={`flex items-center gap-1 ${hasVeh ? 'text-[#8ce99a]' : 'text-[#ffa8a8]'}`}>
                      {hasVeh ? <Check className="w-3 h-3 shrink-0" /> : <Lock className="w-3 h-3 shrink-0" />}
                      <span className="truncate">{veh.name}</span>
                    </div>
                    <div className={`flex items-center gap-1 ${hasGun ? 'text-[#8ce99a]' : 'text-[#ffa8a8]'}`}>
                      {hasGun ? <Check className="w-3 h-3 shrink-0" /> : <Lock className="w-3 h-3 shrink-0" />}
                      <span className="truncate">{gun.name}</span>
                    </div>
                  </div>

                  {/* Combined Active Skill Callout */}
                  <div className="rounded-md bg-black/50 border border-white/10 p-1.5 text-[9.5px] leading-tight">
                    <div className="font-bold text-[#ffe066] flex items-center gap-1">
                      <Zap className="w-3 h-3 shrink-0" />
                      <span className="truncate">{bp.combinedSkillName}</span>
                    </div>
                    <div className="text-[#cbd5e1] mt-0.5">{bp.combinedSkillDesc}</div>
                  </div>

                  {/* Stat Badges */}
                  <div className="grid grid-cols-3 gap-1 font-mono-num text-[9px] font-bold text-center">
                    <span className="rounded bg-black/50 py-0.5 text-[#ffd43b]">+{Math.round(bp.dmgPct * 100)}% DMG</span>
                    <span className="rounded bg-black/50 py-0.5 text-[#74c0fc]">+{Math.round(bp.fireRatePct * 100)}% FR</span>
                    <span className="rounded bg-black/50 py-0.5 text-[#8ce99a]">+{Math.round(bp.armorPct * 100)}% Giáp</span>
                  </div>
                </div>

                {/* Costs & CTA */}
                <div className="relative z-10 space-y-1.5 pt-1 border-t border-white/10">
                  {!alreadyCrafted && (
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[9.5px] font-mono-num font-bold">
                      <span className={hasCoins ? 'text-[#ffd43b]' : 'text-[#ff8787]'}>{bp.coinCost.toLocaleString()} Xu</span>
                      <span className={hasSteel ? 'text-[#d0bfff]' : 'text-[#ff8787]'}>{bp.darkSteelCost} Thép</span>
                      <span className={hasFrag ? 'text-[#99e9f2]' : 'text-[#ff8787]'}>{bp.armorFragCost} Giáp</span>
                    </div>
                  )}

                  {alreadyCrafted ? (
                    <button
                      type="button"
                      onClick={() => handleEquip(alreadyCrafted)}
                      className={`w-full rounded-lg py-1.5 text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-all ${
                        isActive
                          ? 'bg-[#ffd43b] text-[#111412]'
                          : 'bg-[#1a3322] hover:bg-[#23472e] text-[#8ce99a] border border-[#51cf66]/50'
                      }`}
                    >
                      {isActive && <Check className="w-3 h-3" />}
                      <span>{isActive ? 'ĐANG LÁI (Tháo)' : 'KÍCH HOẠT SIÊU XE'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleCraftBlueprint(bp)}
                      disabled={!canCraft}
                      className={`w-full rounded-lg py-1.5 text-[10.5px] font-arcade font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                        canCraft
                          ? 'bg-gradient-to-r from-[#ffd43b] via-[#ff922b] to-[#cc5de8] text-[#111412] hover:brightness-110'
                          : 'bg-white/10 text-slate-400 cursor-not-allowed border border-white/10'
                      }`}
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>{canCraft ? 'CHẾ TẠO NGAY' : !hasVeh || !hasGun ? 'THIẾU XE / SÚNG' : 'THIẾU NGUYÊN LIỆU'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: Free-Form Custom Vehicle + Weapon Forge */}
      {tab === 'custom' && (
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
            <div className="rounded-lg p-2.5 bg-black/40 border border-white/10 space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#ffd43b] block">
                1. Chọn Khung Xe
              </label>
              <select
                value={safeVehId}
                onChange={(e) => {
                  audioEngine.uiClick();
                  setSelectedVehId(e.target.value as VehicleId);
                }}
                className="w-full rounded-lg bg-[#0d141a] border border-white/20 px-2.5 py-1.5 text-xs font-bold text-white outline-none focus:border-[#ffd43b]"
              >
                {unlockedVehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} (Lv.{state.vehicleLevels?.[v.id] || 1} · {state.vehicleStars?.[v.id] || 0}★)
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-lg p-2.5 bg-black/40 border border-white/10 space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#66d9e8] block">
                2. Chọn Vũ Khí Gắn Lõi
              </label>
              <select
                value={safeGunId}
                onChange={(e) => {
                  audioEngine.uiClick();
                  setSelectedGunId(e.target.value as GunId);
                }}
                className="w-full rounded-lg bg-[#0d141a] border border-white/20 px-2.5 py-1.5 text-xs font-bold text-white outline-none focus:border-[#38bdf8]"
              >
                {unlockedGuns.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} (Lv.{state.gunLevels?.[g.id] || 1} · {state.gunStars?.[g.id] || 0}★)
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-lg p-2.5 bg-black/40 border border-white/10 space-y-1.5 sm:col-span-2 lg:col-span-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#e599f7] block">
                3. Đặt Tên Siêu Phương Tiện (Tùy chọn)
              </label>
              <input
                type="text"
                value={customName}
                maxLength={34}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={preview.name}
                className="w-full rounded-lg bg-[#0d141a] border border-white/20 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#cc5de8]"
              />
            </div>
          </div>

          <div
            className="lg:col-span-7 relative overflow-hidden rounded-xl border-2 p-3 flex flex-col justify-between gap-2.5"
            style={{
              borderColor: `${preview.primaryColor}aa`,
              background: `radial-gradient(circle at 30% 40%, ${preview.primaryColor}22, transparent 58%), radial-gradient(circle at 75% 60%, ${preview.secondaryColor}22, transparent 58%), rgba(7,10,14,0.88)`,
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#cbd5e1]">
                  BẢN VẼ TỰ DO
                </div>
                <div className="font-arcade text-base sm:text-lg font-black tracking-wide" style={{ color: preview.secondaryColor }}>
                  {preview.name}
                </div>
                <div className="text-[10px] text-[#e599f7] font-semibold flex items-center gap-1">
                  <Zap className="w-3 h-3 text-[#ffd43b]" />
                  <span>{preview.passiveName} — {preview.passiveDesc}</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 bg-black/50 border border-white/10 rounded-lg px-2 py-1 shrink-0">
                <span className="w-3 h-3 rounded-full border border-white/40" style={{ backgroundColor: preview.primaryColor }} />
                <Plus className="w-3 h-3 text-white/60" />
                <span className="w-3 h-3 rounded-full border border-white/40" style={{ backgroundColor: preview.secondaryColor }} />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 rounded-lg bg-black/45 border border-white/10 py-2 px-3">
              <VehiclePreviewCanvas
                vehicleId={safeVehId}
                skinId={state.equippedVehicleSkins?.[safeVehId] || 'default'}
                stars={state.vehicleStars?.[safeVehId] || 0}
                forgeLv={state.forgedVehicles?.[safeVehId] || 0}
                mountedGunId={safeGunId}
                mountedGunSkinId={state.equippedGunSkins?.[safeGunId] || 'default'}
                mountedGunStars={state.gunStars?.[safeGunId] || 0}
                scale={2.45}
                width={168}
                height={92}
              />
              <div className="flex flex-col items-center">
                <GunPreviewCanvas
                  gunId={safeGunId}
                  skinId={state.equippedGunSkins?.[safeGunId] || 'default'}
                  stars={state.gunStars?.[safeGunId] || 0}
                  forgeLv={state.forgedGuns?.[safeGunId] || 0}
                  scale={2.5}
                  width={120}
                  height={56}
                />
                <span className="text-[9.5px] font-bold text-[#a5d8ff] -mt-1">
                  Lõi: {getGunById(safeGunId).name}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 font-mono-num text-[10px] font-bold text-center">
              <div className="rounded bg-black/50 border border-[#ffd43b]/30 py-1 px-1 text-[#ffd43b]">+{Math.round(preview.dmgPct * 100)}% DMG</div>
              <div className="rounded bg-black/50 border border-[#38bdf8]/30 py-1 px-1 text-[#74c0fc]">+{Math.round(preview.fireRatePct * 100)}% FR</div>
              <div className="rounded bg-black/50 border border-[#ff8787]/30 py-1 px-1 text-[#ffa8a8]">+{preview.hpBonus} HP</div>
              <div className="rounded bg-black/50 border border-[#69db7c]/30 py-1 px-1 text-[#8ce99a]">+{Math.round(preview.armorPct * 100)}% Giáp</div>
              <div className="rounded bg-black/50 border border-[#a5d8ff]/30 py-1 px-1 text-[#a5d8ff]">+{preview.speedBonus} Tốc</div>
              <div className="rounded bg-black/50 border border-[#e599f7]/30 py-1 px-1 text-[#e599f7]">+{Math.round(preview.aoePct * 100)}% AOE</div>
            </div>

            <button
              type="button"
              onClick={handleForgeCustom}
              disabled={!canAffordCustom || isFull}
              className={`w-full rounded-lg py-2 px-4 font-arcade text-sm font-black tracking-wide flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98] ${
                canAffordCustom && !isFull
                  ? 'bg-gradient-to-r from-[#ffd43b] via-[#ff922b] to-[#cc5de8] text-[#111412] shadow-[0_0_20px_rgba(255,146,43,0.4)] hover:brightness-110'
                  : 'bg-white/10 text-slate-400 cursor-not-allowed border border-white/10'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {isFull
                  ? `KHO ĐÃ ĐẦY (${MAX_VEHICLE_WEAPON_FUSIONS})`
                  : `${duplicatePair ? 'RÈN THÊM BẢN MỚI' : 'HỢP THỂ NGAY'} · ${fusionCost.toLocaleString()} XU`}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Saved Hybrid Super-Vehicle Garage */}
      {fusions.length > 0 && (
        <div className="relative z-10 space-y-2 pt-2 border-t border-white/10">
          <div className="text-[11px] font-bold text-[#ffe066] uppercase tracking-wider">
            Kho Siêu Phương Tiện Đã Chế Tạo ({fusions.length}/{MAX_VEHICLE_WEAPON_FUSIONS})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
            {fusions.map((f) => {
              const active = activeId === f.id;
              const isJustForged = justForgedId === f.id;
              const veh = getVehicleById(f.vehicleId);
              const gun = getGunById(f.gunId);
              const tier = f.tier || 'A';
              return (
                <div
                  key={f.id}
                  className={`relative overflow-hidden rounded-lg p-2.5 border transition-all ${
                    active
                      ? 'bg-[#17122a]/95 border-[#ffd43b] shadow-[0_0_16px_rgba(255,212,59,0.35)]'
                      : 'bg-black/45 border-white/15 hover:border-white/35'
                  } ${isJustForged ? 'scale-[1.03]' : ''}`}
                >
                  {active && (
                    <HudSparkles count={4} color={f.primaryColor} secondaryColor={f.secondaryColor} size="xs" speed="normal" seed={f.createdAt % 97} />
                  )}
                  <div className="relative z-10 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[8.5px] font-black px-1 py-0.5 rounded border ${TIER_STYLES[tier]}`}>
                          {tier}
                        </span>
                        <span className="font-arcade text-xs font-bold truncate" style={{ color: active ? '#ffe066' : f.secondaryColor }}>
                          {f.name}
                        </span>
                      </div>
                      <div className="text-[10px] text-[#bfd0c6] truncate mt-0.5">
                        {veh.name} + {gun.name}
                      </div>
                      <div className="text-[9.5px] text-[#e599f7] mt-0.5 truncate">
                        ⚡ {f.combinedSkillName || f.passiveName}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(f.id)}
                      title="Xóa mẫu hợp thể"
                      className="p-1 rounded hover:bg-red-500/20 text-slate-400 hover:text-[#ff8787] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="relative z-10 flex flex-wrap gap-1 mt-1.5 font-mono-num text-[9px] font-bold">
                    <span className="px-1 py-0.5 rounded bg-black/50 text-[#ffd43b]">+{Math.round(f.dmgPct * 100)}% DMG</span>
                    <span className="px-1 py-0.5 rounded bg-black/50 text-[#74c0fc]">+{Math.round(f.fireRatePct * 100)}% FR</span>
                    <span className="px-1 py-0.5 rounded bg-black/50 text-[#8ce99a]">+{Math.round(f.armorPct * 100)}% Giáp</span>
                    <span className="px-1 py-0.5 rounded bg-black/50 text-[#ffa8a8]">+{f.hpBonus} HP</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleEquip(f)}
                    className={`relative z-10 mt-2 w-full rounded py-1 text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-all ${
                      active
                        ? 'bg-[#ffd43b] text-[#111412]'
                        : 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                    <span>{active ? 'ĐANG LÁI (Tháo)' : 'KÍCH HOẠT NGAY'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
