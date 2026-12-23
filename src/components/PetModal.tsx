import React, { useEffect, useRef, useState } from 'react';
import { Car, Check, Crosshair, Feather, Lock, Shield, Sparkles, Wrench, X, Zap } from 'lucide-react';
import {
  BOSS_ARMORS,
  DEFAULT_PET_LOADOUT,
  DEFAULT_PET_UPGRADES,
  getPetById,
  getPetComputedStats,
  getPetLevelUpgradeCost,
  getPetUpgradeCost,
  GUNS,
  HERO_ARMOR_PIECES,
  PET_FORMATIONS,
  PET_MAX_LEVEL,
  PETS,
  PetStatKey,
  SHIELDS,
  VEHICLE_ATTACHMENTS,
  VEHICLES,
  WINGS,
} from '../data/gameData';
import {
  BossArmorId,
  GunId,
  PersistentState,
  PetFormation,
  PetId,
  ShieldId,
  VehicleId,
} from '../types/game';
import { audioEngine } from '../utils/audio';
import { drawPetSprite } from '../utils/sprites';

interface PetPreviewCanvasProps {
  petId: PetId;
  state: PersistentState;
  width?: number;
  height?: number;
  scale?: number;
}

export const PetPreviewCanvas: React.FC<PetPreviewCanvasProps> = ({
  petId,
  state,
  width = 160,
  height = 112,
  scale = 2.9,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const stats = getPetComputedStats(state, petId);
  const stateRef = useRef(stats);
  stateRef.current = stats;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = (now - t0) / 1000;
      const cur = stateRef.current;
      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = false;
      drawPetSprite(ctx, petId, width / 2, height / 2 + 4, scale, t, 1, {
        wingId: cur.loadout.equippedWingId,
        shieldId: cur.loadout.equippedShieldId,
        gunId: cur.loadout.equippedGunId,
        secondaryGunId: cur.loadout.secondaryGunId,
        armorId: cur.loadout.equippedArmorId,
        aimAngle: Math.sin(t * 1.4) * 0.25,
        attAngle: t * 3.8,
        activeAttachments: cur.activeAttachments.map((a) => a.id),
        armorPiecesCount: cur.piecesCount,
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [petId, width, height, scale]);

  return <canvas ref={ref} width={width} height={height} className="w-full h-full object-contain" />;
};

interface PetModalProps {
  state: PersistentState;
  onUpdateState: (updater: (prev: PersistentState) => PersistentState) => void;
  onClose: () => void;
}

const STAT_META: Array<{ key: PetStatKey; label: string; color: string; maxLv: number; fmt: (v: number) => string }> = [
  { key: 'rangeLv', label: 'Tầm Bắn', color: '#38bdf8', maxLv: 25, fmt: (v) => `${v} px` },
  { key: 'speedLv', label: 'Tốc Độ', color: '#69db7c', maxLv: 25, fmt: (v) => `${v}` },
  { key: 'dmgLv', label: 'Sát Thương', color: '#ff6b6b', maxLv: 30, fmt: (v) => `${v}` },
  { key: 'hpLv', label: 'Máu (HP)', color: '#ffa94d', maxLv: 30, fmt: (v) => `${v}` },
  { key: 'armorLv', label: 'Giáp', color: '#ced4da', maxLv: 20, fmt: (v) => `${Math.round(v * 100)}%` },
  { key: 'reflectLv', label: 'Phản Đòn', color: '#da77f2', maxLv: 15, fmt: (v) => `${Math.round(v * 100)}%` },
];

type PetGearTab = 'stats' | 'guns' | 'shield' | 'armor' | 'vehicle' | 'wings' | 'attachments';

export const PetModal: React.FC<PetModalProps> = ({ state, onUpdateState, onClose }) => {
  const [selectedPetId, setSelectedPetId] = useState<PetId>(
    state.equippedPetId && state.equippedPetId !== 'none' ? state.equippedPetId : 'mini_buggy'
  );
  const [tab, setTab] = useState<PetGearTab>('stats');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const petCfg = getPetById(selectedPetId) || PETS[0];
  const isUnlocked = !!state.unlockedPets?.[petCfg.id];
  const isEquipped = state.equippedPetId === petCfg.id;
  const computed = getPetComputedStats(state, petCfg.id);
  const lo = computed.loadout;

  const handleBuyOrEquip = () => {
    if (!isUnlocked) {
      if (state.coins < petCfg.unlockCostCoins) {
        audioEngine.uiError();
        return;
      }
      audioEngine.upgrade();
      onUpdateState((prev) => ({
        ...prev,
        coins: prev.coins - petCfg.unlockCostCoins,
        unlockedPets: { ...(prev.unlockedPets || {}), [petCfg.id]: true },
        equippedPetId: petCfg.id,
      }));
      return;
    }
    audioEngine.uiClick();
    onUpdateState((prev) => ({
      ...prev,
      equippedPetId: isEquipped ? 'none' : petCfg.id,
    }));
  };

  const handleUpgradeStat = (key: PetStatKey) => {
    const curLv = computed.upgrades[key];
    const meta = STAT_META.find((m) => m.key === key);
    if (meta && curLv >= meta.maxLv) return;
    const cost = getPetUpgradeCost(petCfg, key, curLv);
    if (state.coins < cost) {
      audioEngine.uiError();
      return;
    }
    audioEngine.upgrade();
    onUpdateState((prev) => {
      const prevUp = { ...DEFAULT_PET_UPGRADES, ...(prev.petUpgrades?.[petCfg.id] || {}) };
      return {
        ...prev,
        coins: prev.coins - cost,
        petUpgrades: {
          ...(prev.petUpgrades || {}),
          [petCfg.id]: {
            ...prevUp,
            [key]: prevUp[key] + 1,
          },
        },
      };
    });
  };

  const handleUpgradePetLevel = () => {
    if (!isUnlocked) return;
    const curLv = computed.level || 1;
    if (curLv >= PET_MAX_LEVEL) return;
    const cost = getPetLevelUpgradeCost(petCfg, curLv);
    if (state.coins < cost.coins || (state.darkSteel || 0) < cost.darkSteel) {
      audioEngine.uiError();
      return;
    }
    audioEngine.upgrade();
    onUpdateState((prev) => {
      const prevUp = { ...DEFAULT_PET_UPGRADES, ...(prev.petUpgrades?.[petCfg.id] || {}) };
      const nextLv = Math.min(PET_MAX_LEVEL, Math.max(1, Math.floor(prevUp.level || 1)) + 1);
      return {
        ...prev,
        coins: prev.coins - cost.coins,
        darkSteel: Math.max(0, (prev.darkSteel || 0) - cost.darkSteel),
        petUpgrades: {
          ...(prev.petUpgrades || {}),
          [petCfg.id]: {
            ...prevUp,
            level: nextLv,
          },
        },
      };
    });
  };

  const updatePetLoadout = (patch: Partial<typeof lo>) => {
    audioEngine.uiClick();
    onUpdateState((prev) => {
      const curLo = {
        ...DEFAULT_PET_LOADOUT,
        ...(prev.petLoadout || {}),
        equippedAttachments: {
          ...DEFAULT_PET_LOADOUT.equippedAttachments,
          ...(prev.petLoadout?.equippedAttachments || {}),
        },
        equippedHeroArmorPieces: {
          ...DEFAULT_PET_LOADOUT.equippedHeroArmorPieces,
          ...(prev.petLoadout?.equippedHeroArmorPieces || {}),
        },
      };
      return {
        ...prev,
        petLoadout: {
          ...curLo,
          ...patch,
        },
      };
    });
  };

  const togglePetAttachment = (attId: string) => {
    if (!state.unlockedAttachments?.[attId]) return;
    audioEngine.uiClick();
    onUpdateState((prev) => {
      const curAtts = {
        ...DEFAULT_PET_LOADOUT.equippedAttachments,
        ...(prev.petLoadout?.equippedAttachments || {}),
      };
      return {
        ...prev,
        petLoadout: {
          ...DEFAULT_PET_LOADOUT,
          ...(prev.petLoadout || {}),
          equippedAttachments: {
            ...curAtts,
            [attId]: !curAtts[attId],
          },
        },
      };
    });
  };

  const togglePetArmorPiece = (slot: string) => {
    if (!state.unlockedHeroArmorPieces?.[slot]) return;
    audioEngine.uiClick();
    onUpdateState((prev) => {
      const curPieces = {
        ...DEFAULT_PET_LOADOUT.equippedHeroArmorPieces,
        ...(prev.petLoadout?.equippedHeroArmorPieces || {}),
      };
      return {
        ...prev,
        petLoadout: {
          ...DEFAULT_PET_LOADOUT,
          ...(prev.petLoadout || {}),
          equippedHeroArmorPieces: {
            ...curPieces,
            [slot]: !curPieces[slot],
          },
        },
      };
    });
  };

  const statValues: Record<PetStatKey, number> = {
    rangeLv: computed.range,
    speedLv: computed.speed,
    dmgLv: computed.dmg,
    hpLv: computed.maxHp,
    armorLv: computed.armorPct,
    reflectLv: computed.reflectMult,
  };

  const tabItems: Array<{ id: PetGearTab; label: string; icon: React.ReactNode }> = [
    { id: 'stats', label: 'Nâng Cấp', icon: <Zap className="w-3.5 h-3.5" /> },
    { id: 'guns', label: 'Súng Pet', icon: <Crosshair className="w-3.5 h-3.5" /> },
    { id: 'shield', label: 'Khiên', icon: <Shield className="w-3.5 h-3.5" /> },
    { id: 'attachments', label: 'Cưa / Gai', icon: <Wrench className="w-3.5 h-3.5" /> },
    { id: 'vehicle', label: 'Khung Xe', icon: <Car className="w-3.5 h-3.5" /> },
    { id: 'armor', label: 'Giáp', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'wings', label: 'Cánh', icon: <Feather className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="pixel-panel w-full max-w-[1180px] max-h-[92vh] bg-[#0e1417] border-[#38bdf8]/60 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#141e24] border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="px-2 py-1 rounded bg-[#38bdf8] text-[#091015] font-arcade font-bold text-xs">PET</div>
            <div>
              <h2 className="font-arcade text-sm sm:text-base font-bold text-white tracking-wider">
                TRẠI PET CHIẾN ĐẤU (XE MINI &amp; BAY)
              </h2>
              <p className="text-[11px] text-[#9eb2a7]">
                Nâng cấp Tầm bắn, Tốc độ, Dame, Máu · Lắp đầy đủ Súng, Khiên, Cưa/Gai, Xe, Giáp &amp; Cánh như nhân vật!
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="px-3 py-1 rounded bg-[#1b242a] border border-[#ffd43b]/40 text-xs font-mono-num font-bold text-[#ffd43b]">
              🪙 {state.coins.toLocaleString()} Xu
            </div>
            <button
              onClick={() => {
                audioEngine.uiClick();
                onClose();
              }}
              className="combat-btn p-2 bg-[#23151a] border-[#ff6b6b]/50 text-[#ffa8a8]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Pet Selector */}
          <div className="lg:col-span-4 space-y-2">
            <div className="text-[11px] font-arcade text-[#7dd3fc] tracking-wider uppercase mb-1">
              Chọn Pet ({PETS.filter((p) => state.unlockedPets?.[p.id]).length}/{PETS.length} đã mở)
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
              {PETS.map((p) => {
                const owned = !!state.unlockedPets?.[p.id];
                const eq = state.equippedPetId === p.id;
                const sel = selectedPetId === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      audioEngine.uiClick();
                      setSelectedPetId(p.id);
                    }}
                    className={`p-2 rounded-lg border flex items-center gap-2.5 text-left transition cursor-pointer ${
                      sel
                        ? 'bg-[#1a2b36] border-[#38bdf8] ring-1 ring-[#38bdf8]/70'
                        : 'bg-[#131b20] border-white/10 hover:bg-[#19242b]'
                    }`}
                  >
                    <div className="w-16 h-12 rounded bg-black/40 border border-white/10 shrink-0 overflow-hidden">
                      <PetPreviewCanvas petId={p.id} state={state} width={96} height={72} scale={1.85} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-xs text-white truncate">{p.name}</span>
                        {owned && (
                          <span className="px-1 py-0.2 text-[9px] font-black font-mono-num rounded bg-amber-500/25 text-amber-200 border border-amber-400/40 shrink-0">
                            Lv.{getPetComputedStats(state, p.id).level || 1}
                          </span>
                        )}
                        {eq && (
                          <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-[#51cf66] text-[#09120b]">
                            ĐANG MANG
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono-num" style={{ color: p.glowColor }}>
                        {p.tag}
                      </div>
                      <div className="text-[9px] text-[#ffe066] truncate mt-0.5">
                        ⚡ {p.activeSkillName} ({getPetComputedStats(state, p.id).activeSkillCooldown}s)
                      </div>
                      <div className="text-[10px] text-[#9eb2a7] mt-0.5">
                        {owned ? `✓ Đã sở hữu · ${getPetComputedStats(state, p.id).evolution.label}` : `🪙 ${p.unlockCostCoins.toLocaleString()} Xu`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            {/* Pet Formation Selector */}
            <div className="mt-3 p-2.5 rounded-lg bg-[#11191f] border border-[#63e6be]/30 space-y-2">
              <div className="text-[10px] font-arcade text-[#63e6be] uppercase tracking-wider">
                Đội Hình Theo Nhân Vật ([U] trong trận)
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {PET_FORMATIONS.map((fm) => {
                  const active = (state.petFormation || 'orbit') === fm.id;
                  return (
                    <button
                      key={fm.id}
                      type="button"
                      onClick={() => {
                        audioEngine.uiClick();
                        onUpdateState((prev) => ({ ...prev, petFormation: fm.id as PetFormation }));
                      }}
                      className={`p-1.5 rounded border text-left transition cursor-pointer ${
                        active
                          ? 'bg-[#133834] border-[#63e6be] text-white'
                          : 'bg-black/30 border-white/10 text-[#9eb2a7] hover:bg-white/5'
                      }`}
                    >
                      <div className="text-[11px] font-bold flex items-center gap-1">
                        <span>{fm.icon}</span>
                        <span>{fm.name}</span>
                      </div>
                      <div className="text-[9px] text-[#9eb2a7] leading-tight mt-0.5">{fm.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Live Preview + Tabs */}
          <div className="lg:col-span-8 flex flex-col gap-3">
            {/* Hero Pet Showcase */}
            <div className="p-3 rounded-lg bg-gradient-to-br from-[#131d24] to-[#0a0f13] border border-white/10 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <div className="sm:col-span-5 h-32 sm:h-36 rounded-lg bg-black/45 border border-white/10 flex items-center justify-center overflow-hidden relative">
                <PetPreviewCanvas petId={petCfg.id} state={state} width={220} height={150} scale={3.15} />
                <div className="absolute top-1.5 left-2 px-1.5 py-0.5 rounded bg-black/70 text-[9px] font-bold text-[#7dd3fc]">
                  {petCfg.kind === 'vehicle' ? 'XE CHIẾN ĐẤU MINI' : 'PET BAY TỰ ĐỘNG'}
                </div>
              </div>
              <div className="sm:col-span-7 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-arcade text-base font-bold text-white">{petCfg.name}</h3>
                    <p className="text-[11px] text-[#a5b7ad] mt-0.5">{petCfg.desc}</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono-num">
                  <div className="px-2 py-1 rounded bg-white/5 border border-white/10">
                    <span className="text-[#9eb2a7]">Máu:</span> <b className="text-[#ffa94d]">{computed.maxHp}</b>
                  </div>
                  <div className="px-2 py-1 rounded bg-white/5 border border-white/10">
                    <span className="text-[#9eb2a7]">Dame:</span> <b className="text-[#ff6b6b]">{computed.dmg}</b>
                  </div>
                  <div className="px-2 py-1 rounded bg-white/5 border border-white/10">
                    <span className="text-[#9eb2a7]">Tầm:</span> <b className="text-[#38bdf8]">{computed.range}</b>
                  </div>
                  <div className="px-2 py-1 rounded bg-white/5 border border-white/10">
                    <span className="text-[#9eb2a7]">Tốc:</span> <b className="text-[#69db7c]">{computed.speed}</b>
                  </div>
                  <div className="px-2 py-1 rounded bg-white/5 border border-white/10">
                    <span className="text-[#9eb2a7]">Giáp:</span> <b className="text-[#dee2e6]">{Math.round(computed.armorPct * 100)}%</b>
                  </div>
                  <div className="px-2 py-1 rounded bg-white/5 border border-white/10">
                    <span className="text-[#9eb2a7]">Phản:</span> <b className="text-[#da77f2]">{Math.round(computed.reflectMult * 100)}%</b>
                  </div>
                </div>
                <div className="px-2.5 py-1.5 rounded bg-[#0c2130] border border-[#38bdf8]/40 text-[10px]">
                  <span className="font-bold text-[#7dd3fc]">⚡ Kỹ năng chủ động [Y]: {petCfg.activeSkillName}</span>
                  <span className="text-[#ffe066] ml-1.5 font-mono-num">
                    ({computed.activeSkillCooldown}s hồi · ST ×{computed.activeSkillDmgMult.toFixed(2)})
                  </span>
                  <div className="text-[#cde4f0] mt-0.5">{petCfg.activeSkillDesc}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    onClick={handleBuyOrEquip}
                    disabled={!isUnlocked && state.coins < petCfg.unlockCostCoins}
                    className={`combat-btn px-4 py-2 text-xs font-bold ${
                      !isUnlocked
                        ? state.coins >= petCfg.unlockCostCoins
                          ? 'bg-[#ffd43b] text-[#111412]'
                          : 'bg-[#2a2f33] text-[#7c8790] cursor-not-allowed'
                        : isEquipped
                        ? 'bg-[#2b3035] text-[#dee2e6] border-white/25'
                        : 'bg-[#51cf66] text-[#09120b]'
                    }`}
                  >
                    {!isUnlocked
                      ? `MUA NGAY (${petCfg.unlockCostCoins.toLocaleString()} XU)`
                      : isEquipped
                      ? 'CẤT PET VÀO KHO'
                      : 'XUẤT TRẬN CÙNG PET'}
                  </button>
                  {state.rememberLoadout && (
                    <span className="text-[10px] text-[#69db7c] font-bold">
                      🔒 Đang bật Ghi nhớ vũ khí (đồ Pet lưu riêng từng nhân vật)
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Sub Tabs */}
            <div className="flex flex-wrap gap-1.5">
              {tabItems.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    audioEngine.uiClick();
                    setTab(t.id);
                  }}
                  className={`px-3 py-1.5 rounded text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition ${
                    tab === t.id
                      ? 'bg-[#38bdf8] text-[#071018] border-[#7dd3fc]'
                      : 'bg-[#151e24] text-[#cfe0e8] border-white/10 hover:bg-[#1c2830]'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="p-3 rounded-lg bg-[#11191f] border border-white/10 min-h-[220px] max-h-[320px] overflow-y-auto">
              {tab === 'stats' && (
                <div className="space-y-3">
                  {/* Unified Pet Level Upgrade Card */}
                  {(() => {
                    const curLv = computed.level || 1;
                    const isMaxLv = curLv >= PET_MAX_LEVEL;
                    const lvCost = getPetLevelUpgradeCost(petCfg, curLv);
                    const hasDarkSteel = (state.darkSteel || 0) >= lvCost.darkSteel;
                    const canLvUp = isUnlocked && !isMaxLv && state.coins >= lvCost.coins && hasDarkSteel;
                    return (
                      <div className="p-3 rounded-lg bg-gradient-to-r from-[#172838] via-[#1c2333] to-[#261731] border border-[#38bdf8]/55 flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-arcade font-bold text-[#7dd3fc]">
                              CẤP ĐỘ PET: Lv.{curLv}/{PET_MAX_LEVEL}
                            </span>
                            <span
                              className="px-2 py-0.5 rounded text-[10px] font-bold bg-black/45 border border-white/15"
                              style={{ color: computed.evolution.color }}
                            >
                              {computed.evolution.label}
                            </span>
                          </div>
                          <div className="w-48 sm:w-64 h-2 bg-black/60 rounded-full overflow-hidden border border-white/10">
                            <div
                              className="h-full transition-all duration-300"
                              style={{
                                width: `${Math.min(100, (curLv / PET_MAX_LEVEL) * 100)}%`,
                                background: `linear-gradient(90deg, #38bdf8, ${computed.evolution.color})`,
                              }}
                            />
                          </div>
                          <div className="text-[10px] text-[#cfe0e8]">
                            Mỗi cấp: <b className="text-[#ffa94d]">+12% HP</b> · <b className="text-[#ff6b6b]">+10% ST</b> ·{' '}
                            <b className="text-[#7dd3fc]">+8% ST Chiêu [Y]</b> · <b className="text-[#69db7c]">Giảm hồi chiêu</b>
                          </div>
                        </div>

                        <button
                          onClick={handleUpgradePetLevel}
                          disabled={!canLvUp}
                          className={`px-3.5 py-2 rounded-lg text-xs font-black font-mono-num border shrink-0 cursor-pointer ${
                            isMaxLv
                              ? 'bg-[#2b8a3e]/35 border-[#51cf66]/50 text-[#8ce99a] cursor-default'
                              : canLvUp
                              ? 'bg-gradient-to-r from-[#38bdf8] to-[#a855f7] text-white border-white/60 shadow-[0_0_14px_rgba(56,189,248,0.45)] hover:brightness-110'
                              : 'bg-white/5 text-[#7d8b95] border-white/10 cursor-not-allowed'
                          }`}
                        >
                          {isMaxLv
                            ? 'CẤP TỐI ĐA'
                            : `LÊN Lv.${curLv + 1} · ${lvCost.coins.toLocaleString()} Xu${
                                lvCost.darkSteel > 0 ? ` + ${lvCost.darkSteel} Đá HT` : ''
                              }`}
                        </button>
                      </div>
                    );
                  })()}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {STAT_META.map((m) => {
                      const lv = computed.upgrades[m.key];
                      const isMax = lv >= m.maxLv;
                      const cost = getPetUpgradeCost(petCfg, m.key, lv);
                      const canAfford = state.coins >= cost && isUnlocked && !isMax;
                      return (
                        <div
                          key={m.key}
                          className="p-2.5 rounded-lg bg-[#162028] border border-white/10 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="text-xs font-bold text-white flex items-center gap-1.5">
                              <span style={{ color: m.color }}>●</span>
                              <span>{m.label}</span>
                              <span className="text-[10px] font-mono-num text-[#9eb2a7]">
                                Lv.{lv}/{m.maxLv}
                              </span>
                            </div>
                            <div className="text-sm font-mono-num font-bold mt-0.5" style={{ color: m.color }}>
                              {m.fmt(statValues[m.key])}
                            </div>
                          </div>
                          <button
                            onClick={() => handleUpgradeStat(m.key)}
                            disabled={!canAfford}
                            className={`px-3 py-1.5 rounded text-[11px] font-bold font-mono-num border cursor-pointer ${
                              isMax
                                ? 'bg-[#2b8a3e]/30 border-[#51cf66]/40 text-[#8ce99a] cursor-default'
                                : canAfford
                                ? 'bg-[#ffd43b] text-[#111412] border-[#fff3bf]'
                                : 'bg-white/5 text-[#7d8b95] border-white/10 cursor-not-allowed'
                            }`}
                          >
                            {isMax ? 'MAX' : `${cost.toLocaleString()} Xu`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {tab === 'guns' && (
                <div className="space-y-3">
                  <div>
                    <div className="text-[11px] font-bold text-[#ffa94d] mb-1.5">
                      SÚNG CHÍNH CỦA PET (Bắn đạn thật từ kho súng của bạn)
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                      <button
                        onClick={() => updatePetLoadout({ equippedGunId: 'none' })}
                        className={`p-2 rounded border text-xs font-bold text-left cursor-pointer ${
                          lo.equippedGunId === 'none'
                            ? 'bg-[#38bdf8]/25 border-[#38bdf8] text-white'
                            : 'bg-white/5 border-white/10 text-[#b0bec5]'
                        }`}
                      >
                        Không lắp (Đạn gốc Pet)
                      </button>
                      {GUNS.map((g) => {
                        const owned = !!state.unlockedGuns?.[g.id];
                        const eq = lo.equippedGunId === g.id;
                        const curPetGun = lo.equippedGunId !== 'none' ? GUNS.find((x) => x.id === lo.equippedGunId) : null;
                        const dmgDiff = curPetGun && !eq ? g.dmgMult - curPetGun.dmgMult : 0;
                        return (
                          <button
                            key={g.id}
                            disabled={!owned}
                            onClick={() => updatePetLoadout({ equippedGunId: g.id as GunId })}
                            className={`p-2 rounded border text-left text-xs transition ${
                              eq
                                ? 'bg-[#ff922b]/30 border-[#ffa94d] text-white cursor-pointer'
                                : owned
                                ? 'bg-white/5 border-white/10 text-[#dcebe2] hover:bg-white/10 cursor-pointer'
                                : 'bg-black/30 border-white/5 text-[#5c6870] cursor-not-allowed'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold truncate">{g.name}</span>
                              {!owned ? <Lock className="w-3 h-3 shrink-0" /> : eq ? <Check className="w-3 h-3 text-[#ffd43b]" /> : null}
                            </div>
                            <div className="flex items-center justify-between text-[10px] font-mono-num text-[#9eb2a7]">
                              <span>Dame ×{g.dmgMult.toFixed(1)} · {g.pellets} tia</span>
                              {curPetGun && !eq && Math.abs(dmgDiff) >= 0.05 && (
                                <span className={dmgDiff > 0 ? 'text-[#69db7c] font-bold' : 'text-[#ff8787]'}>
                                  {dmgDiff > 0 ? `+${dmgDiff.toFixed(1)}` : dmgDiff.toFixed(1)}
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-[#74c0fc] mb-1.5">SÚNG PHỤ CỦA PET (Bắn song song)</div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                      <button
                        onClick={() => updatePetLoadout({ secondaryGunId: 'none' })}
                        className={`p-2 rounded border text-xs font-bold text-left cursor-pointer ${
                          lo.secondaryGunId === 'none'
                            ? 'bg-[#38bdf8]/25 border-[#38bdf8] text-white'
                            : 'bg-white/5 border-white/10 text-[#b0bec5]'
                        }`}
                      >
                        Không lắp súng phụ
                      </button>
                      {GUNS.filter((g) => !!state.unlockedGuns?.[g.id]).map((g) => {
                        const eq = lo.secondaryGunId === g.id;
                        return (
                          <button
                            key={g.id}
                            onClick={() => updatePetLoadout({ secondaryGunId: g.id as GunId })}
                            className={`p-2 rounded border text-left text-xs cursor-pointer ${
                              eq
                                ? 'bg-[#339af0]/30 border-[#74c0fc] text-white'
                                : 'bg-white/5 border-white/10 text-[#dcebe2] hover:bg-white/10'
                            }`}
                          >
                            <div className="font-bold truncate">{g.name}</div>
                            <div className="text-[10px] text-[#9eb2a7]">Dame ×{g.dmgMult.toFixed(1)}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'shield' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <button
                    onClick={() => updatePetLoadout({ equippedShieldId: 'none' })}
                    className={`p-2.5 rounded border text-xs font-bold text-left cursor-pointer ${
                      lo.equippedShieldId === 'none'
                        ? 'bg-[#38bdf8]/25 border-[#38bdf8] text-white'
                        : 'bg-white/5 border-white/10 text-[#b0bec5]'
                    }`}
                  >
                    Không lắp khiên
                  </button>
                  {SHIELDS.map((sh) => {
                    const owned = !!state.unlockedShields?.[sh.id];
                    const eq = lo.equippedShieldId === sh.id;
                    return (
                      <button
                        key={sh.id}
                        disabled={!owned}
                        onClick={() => updatePetLoadout({ equippedShieldId: sh.id as ShieldId })}
                        className={`p-2.5 rounded border text-left text-xs ${
                          eq
                            ? 'bg-[#20c997]/30 border-[#38d9a9] text-white cursor-pointer'
                            : owned
                            ? 'bg-white/5 border-white/10 text-[#dcebe2] hover:bg-white/10 cursor-pointer'
                            : 'bg-black/30 border-white/5 text-[#5c6870] cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold truncate">{sh.name}</span>
                          {!owned ? <Lock className="w-3 h-3" /> : eq ? <Check className="w-3 h-3 text-[#69db7c]" /> : null}
                        </div>
                        <div className="text-[10px] font-mono-num text-[#9eb2a7]">
                          +{sh.hpBonus} HP · +{Math.round(sh.armorBonus * 100)}% Giáp · Phản {Math.round(sh.reflectDmgMult * 70)}%
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {tab === 'attachments' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {VEHICLE_ATTACHMENTS.map((att) => {
                    const owned = !!state.unlockedAttachments?.[att.id];
                    const eq = !!lo.equippedAttachments?.[att.id];
                    return (
                      <button
                        key={att.id}
                        disabled={!owned}
                        onClick={() => togglePetAttachment(att.id)}
                        className={`p-2.5 rounded border text-left text-xs flex items-center justify-between gap-2 ${
                          eq
                            ? 'bg-[#ff922b]/30 border-[#ffa94d] text-white cursor-pointer'
                            : owned
                            ? 'bg-white/5 border-white/10 text-[#dcebe2] hover:bg-white/10 cursor-pointer'
                            : 'bg-black/30 border-white/5 text-[#5c6870] cursor-not-allowed'
                        }`}
                      >
                        <div>
                          <div className="font-bold">{att.name}</div>
                          <div className="text-[10px] text-[#9eb2a7]">{att.desc}</div>
                        </div>
                        <span className="px-2 py-1 rounded text-[10px] font-bold shrink-0 bg-black/40">
                          {!owned ? 'CHƯA MỞ' : eq ? 'ĐANG BẬT' : 'LẮP'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {tab === 'vehicle' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <button
                    onClick={() => updatePetLoadout({ equippedVehicleId: 'none' })}
                    className={`p-2.5 rounded border text-xs font-bold text-left cursor-pointer ${
                      lo.equippedVehicleId === 'none'
                        ? 'bg-[#38bdf8]/25 border-[#38bdf8] text-white'
                        : 'bg-white/5 border-white/10 text-[#b0bec5]'
                    }`}
                  >
                    Không lắp khung xe
                  </button>
                  {VEHICLES.map((v) => {
                    const owned = !!state.unlockedVehicles?.[v.id];
                    const eq = lo.equippedVehicleId === v.id;
                    return (
                      <button
                        key={v.id}
                        disabled={!owned}
                        onClick={() => updatePetLoadout({ equippedVehicleId: v.id as VehicleId })}
                        className={`p-2.5 rounded border text-left text-xs ${
                          eq
                            ? 'bg-[#339af0]/30 border-[#74c0fc] text-white cursor-pointer'
                            : owned
                            ? 'bg-white/5 border-white/10 text-[#dcebe2] hover:bg-white/10 cursor-pointer'
                            : 'bg-black/30 border-white/5 text-[#5c6870] cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold truncate">{v.name}</span>
                          {!owned ? <Lock className="w-3 h-3" /> : eq ? <Check className="w-3 h-3 text-[#74c0fc]" /> : null}
                        </div>
                        <div className="text-[10px] font-mono-num text-[#9eb2a7]">
                          +{Math.round(v.hpBonus * 0.55)} HP · +{Math.round(v.speedBonus * 0.45)} Tốc
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {tab === 'armor' && (
                <div className="space-y-3">
                  <div>
                    <div className="text-[11px] font-bold text-[#ffd43b] mb-1.5">GIÁP BOSS</div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                      <button
                        onClick={() => updatePetLoadout({ equippedArmorId: 'none' })}
                        className={`p-2 rounded border text-xs font-bold text-left cursor-pointer ${
                          lo.equippedArmorId === 'none'
                            ? 'bg-[#38bdf8]/25 border-[#38bdf8] text-white'
                            : 'bg-white/5 border-white/10 text-[#b0bec5]'
                        }`}
                      >
                        Không mặc giáp
                      </button>
                      {BOSS_ARMORS.map((a) => {
                        const owned = !!state.unlockedArmors?.[a.id];
                        const eq = lo.equippedArmorId === a.id;
                        return (
                          <button
                            key={a.id}
                            disabled={!owned}
                            onClick={() => updatePetLoadout({ equippedArmorId: a.id as BossArmorId })}
                            className={`p-2 rounded border text-left text-xs ${
                              eq
                                ? 'bg-[#ffd43b]/25 border-[#ffd43b] text-white cursor-pointer'
                                : owned
                                ? 'bg-white/5 border-white/10 text-[#dcebe2] hover:bg-white/10 cursor-pointer'
                                : 'bg-black/30 border-white/5 text-[#5c6870] cursor-not-allowed'
                            }`}
                          >
                            <div className="font-bold truncate">{a.name}</div>
                            <div className="text-[10px] text-[#9eb2a7]">+{Math.round(a.hpBonus * 0.75)} HP</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-[#b197fc] mb-1.5">5 MẢNH GIÁP NHÂN VẬT</div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                      {HERO_ARMOR_PIECES.map((piece) => {
                        const owned = !!state.unlockedHeroArmorPieces?.[piece.slot];
                        const eq = !!lo.equippedHeroArmorPieces?.[piece.slot];
                        return (
                          <button
                            key={piece.slot}
                            disabled={!owned}
                            onClick={() => togglePetArmorPiece(piece.slot)}
                            className={`p-2 rounded border text-left text-xs ${
                              eq
                                ? 'bg-[#9775fa]/30 border-[#b197fc] text-white cursor-pointer'
                                : owned
                                ? 'bg-white/5 border-white/10 text-[#dcebe2] hover:bg-white/10 cursor-pointer'
                                : 'bg-black/30 border-white/5 text-[#5c6870] cursor-not-allowed'
                            }`}
                          >
                            <div className="font-bold truncate">{piece.name}</div>
                            <div className="text-[10px] text-[#9eb2a7]">
                              {!owned ? 'Chưa sở hữu' : eq ? '✓ Đang mặc' : 'Bấm để mặc'}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'wings' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <button
                    onClick={() => updatePetLoadout({ equippedWingId: 'none' })}
                    className={`p-2.5 rounded border text-xs font-bold text-left cursor-pointer ${
                      lo.equippedWingId === 'none'
                        ? 'bg-[#38bdf8]/25 border-[#38bdf8] text-white'
                        : 'bg-white/5 border-white/10 text-[#b0bec5]'
                    }`}
                  >
                    Không đeo cánh
                  </button>
                  {WINGS.map((w) => {
                    const owned = !!state.unlockedWings?.[w.id];
                    const eq = lo.equippedWingId === w.id;
                    return (
                      <button
                        key={w.id}
                        disabled={!owned}
                        onClick={() => updatePetLoadout({ equippedWingId: w.id })}
                        className={`p-2.5 rounded border text-left text-xs ${
                          eq
                            ? 'bg-[#38bdf8]/30 border-[#7dd3fc] text-white cursor-pointer'
                            : owned
                            ? 'bg-white/5 border-white/10 text-[#dcebe2] hover:bg-white/10 cursor-pointer'
                            : 'bg-black/30 border-white/5 text-[#5c6870] cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold truncate">{w.name}</span>
                          {!owned ? <Lock className="w-3 h-3" /> : eq ? <Check className="w-3 h-3 text-[#7dd3fc]" /> : null}
                        </div>
                        <div className="text-[10px] text-[#9eb2a7]">
                          +{Math.round(w.hpBonus * 0.85)} HP · +{Math.round(w.speedBonus * 0.85)} Tốc
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
