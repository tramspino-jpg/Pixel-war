import React, { useEffect, useMemo, useState } from 'react';
import { Coins, Dices, Flame, Hammer, Shield, Skull, Sparkles, X } from 'lucide-react';
import {
  BOSS_ARMORS,
  GUNS,
  RISK_FORGE_COST,
  SHIELDS,
  SKULLS_PER_DARK_STEEL,
  VEHICLE_ATTACHMENTS,
  VEHICLES,
  getForgeBonusStats,
  getForgeCost,
  getGunById,
  getGunOwnedCount,
  getHeroById,
  getRiskItemKey,
  getRiskStatDelta,
  getShieldById,
  getVehicleById,
  hasRiskBonusSkill,
  isHalfPowerItem,
} from '../data/gameData';
import { BossArmorId, GunId, PersistentState, RiskForgeItemKind, ShieldId, VehicleAttachmentId, VehicleId } from '../types/game';
import { audioEngine } from '../utils/audio';
import {
  GunPreviewCanvas,
  HeroPreviewCanvas,
  ShieldPreviewCanvas,
  VehiclePreviewCanvas,
} from './SpritePreview';

interface ForgeModalProps {
  open: boolean;
  state: PersistentState;
  onUpdateState: (updater: (prev: PersistentState) => PersistentState) => void;
  onClose: () => void;
}

interface RiskItemEntry {
  kind: RiskForgeItemKind;
  id: string;
  name: string;
  subtitle: string;
  color: string;
  count?: number;
}

interface RiskForgeOutcome {
  kind: 'skill_buff' | 'destroyed' | 'stat_down' | 'stat_up';
  title: string;
  detail: string;
  itemName: string;
}

export const ForgeModal: React.FC<ForgeModalProps> = ({ open, state, onUpdateState, onClose }) => {
  const [tab, setTab] = useState<'forge' | 'armors' | 'risk'>('forge');
  const [riskFilter, setRiskFilter] = useState<'all' | RiskForgeItemKind>('all');
  const [forgingRisk, setForgingRisk] = useState(false);
  const [riskResult, setRiskResult] = useState<RiskForgeOutcome | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !forgingRisk) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, forgingRisk, onClose]);

  const curHero = getHeroById(state.selectedHeroId);
  const heroSkinId = state.equippedSkins?.[curHero.id] || 'default';
  const heroStars = state.heroStars?.[curHero.id] || 0;
  const curVeh = getVehicleById(state.equippedVehicleId);
  const vehStars = state.vehicleStars?.[curVeh.id] || 0;
  const hasMainGun = state.equippedGunId !== 'none' && !!state.unlockedGuns?.[state.equippedGunId];
  const curGun1 = hasMainGun ? getGunById(state.equippedGunId as GunId) : null;
  const gun1Stars = curGun1 ? state.gunStars?.[curGun1.id] || 0 : 0;
  const curGun2 =
    state.secondaryGunId &&
    state.secondaryGunId !== 'none' &&
    state.unlockedGuns?.[state.secondaryGunId] &&
    state.secondaryGunId !== state.equippedGunId
      ? getGunById(state.secondaryGunId)
      : null;
  const gun2Stars = curGun2 ? state.gunStars?.[curGun2.id] || 0 : 0;
  const curShield = getShieldById(state.equippedShieldId);

  const ownedRiskItems = useMemo<RiskItemEntry[]>(() => {
    const items: RiskItemEntry[] = [];
    for (const g of GUNS) {
      const cnt = getGunOwnedCount(state, g.id);
      if (cnt > 0) {
        items.push({
          kind: 'gun',
          id: g.id,
          name: g.name,
          subtitle: `Súng (Đang có x${cnt})`,
          color: g.badgeColor,
          count: cnt,
        });
      }
    }
    for (const sh of SHIELDS) {
      if (state.unlockedShields?.[sh.id]) {
        items.push({ kind: 'shield', id: sh.id, name: sh.name, subtitle: 'Khiên phòng thủ', color: sh.badgeColor });
      }
    }
    for (const veh of VEHICLES) {
      if (state.unlockedVehicles?.[veh.id]) {
        items.push({ kind: 'vehicle', id: veh.id, name: veh.name, subtitle: 'Xe chiến đấu', color: veh.badgeColor });
      }
    }
    for (const att of VEHICLE_ATTACHMENTS) {
      if (state.unlockedAttachments?.[att.id]) {
        items.push({ kind: 'attachment', id: att.id, name: att.name, subtitle: 'Cưa / Gai / Dây thép gai', color: att.badgeColor });
      }
    }
    return items;
  }, [state]);

  if (!open) return null;

  const darkSteel = state.darkSteel || 0;
  const armorFragments = state.armorFragments || 0;
  const canCraftCount = Math.floor(state.skulls / SKULLS_PER_DARK_STEEL);

  const heroForgeLv = state.forgedHeroes?.[curHero.id] || 0;
  const vehForgeLv = state.forgedVehicles?.[curVeh.id] || 0;
  const gun1ForgeLv = curGun1 ? state.forgedGuns?.[curGun1.id] || 0 : 0;
  const gun2ForgeLv = curGun2 ? state.forgedGuns?.[curGun2.id] || 0 : 0;
  const shieldForgeLv = curShield ? state.forgedShields?.[curShield.id] || 0 : 0;

  const unlockedArmorCount = BOSS_ARMORS.filter((a) => !!state.unlockedArmors?.[a.id]).length;
  const unlockedVehicleCount = VEHICLES.filter((v) => !!state.unlockedVehicles?.[v.id]).length;

  const handleRiskForge = (item: RiskItemEntry) => {
    if (forgingRisk || state.coins < RISK_FORGE_COST) {
      audioEngine.uiError();
      return;
    }
    if (item.kind === 'vehicle' && unlockedVehicleCount <= 1) {
      setRiskResult({
        kind: 'stat_down',
        title: 'KHÔNG THỂ CHO XE CUỐI CÙNG',
        detail: 'Bạn cần sở hữu ít nhất 2 chiếc xe để phòng trường hợp 25% mất xe!',
        itemName: item.name,
      });
      audioEngine.uiError();
      return;
    }

    audioEngine.uiClick();
    setForgingRisk(true);
    setRiskResult(null);

    window.setTimeout(() => {
      const roll = Math.random();
      const outcomeKind: RiskForgeOutcome['kind'] =
        roll < 0.25 ? 'skill_buff' : roll < 0.5 ? 'destroyed' : roll < 0.75 ? 'stat_down' : 'stat_up';
      const key = getRiskItemKey(item.kind, item.id);

      onUpdateState((prev) => {
        if (prev.coins < RISK_FORGE_COST) return prev;
        let next: PersistentState = {
          ...prev,
          coins: prev.coins - RISK_FORGE_COST,
        };

        if (outcomeKind === 'skill_buff') {
          next = {
            ...next,
            riskBonusSkills: { ...(prev.riskBonusSkills || {}), [key]: true },
            riskStatDeltas: { ...(prev.riskStatDeltas || {}), [key]: (prev.riskStatDeltas?.[key] || 0) + 1 },
          };
        } else if (outcomeKind === 'stat_up') {
          next = {
            ...next,
            riskStatDeltas: { ...(prev.riskStatDeltas || {}), [key]: (prev.riskStatDeltas?.[key] || 0) + 1 },
          };
        } else if (outcomeKind === 'stat_down') {
          next = {
            ...next,
            riskStatDeltas: {
              ...(prev.riskStatDeltas || {}),
              [key]: Math.max(-10, (prev.riskStatDeltas?.[key] || 0) - 1),
            },
          };
        } else {
          // 25% destroyed!
          if (item.kind === 'gun') {
            const gId = item.id as GunId;
            const prevCount = getGunOwnedCount(prev, gId);
            const newCount = Math.max(0, prevCount - 1);
            const nextUnlockedGuns = { ...prev.unlockedGuns };
            const nextGunCounts = { ...(prev.gunCounts || {}), [gId]: newCount };

            let nextEq = prev.equippedGunId;
            let nextSec = prev.secondaryGunId;
            let nextMounted = prev.mountedGunId;
            const nextVehSlots = { ...(prev.vehicleGunSlots || {}) };

            if (newCount === 0) {
              nextUnlockedGuns[gId] = false;
              if (nextEq === gId) {
                const fallback = GUNS.find((g) => g.id !== gId && nextUnlockedGuns[g.id] && (nextGunCounts[g.id] ?? 1) > 0)?.id || 'none';
                nextEq = fallback;
                nextMounted = fallback;
              }
              if (nextSec === gId) nextSec = 'none';
              if (nextVehSlots.__hero_melee?.[0] === gId) {
                nextVehSlots.__hero_melee = [];
              }
              for (const vKey of Object.keys(nextVehSlots)) {
                if (vKey === '__hero_melee') continue;
                nextVehSlots[vKey] = (nextVehSlots[vKey] || []).map((slotG) => (slotG === gId ? 'none' : slotG));
              }
              const nextDeltas = { ...(prev.riskStatDeltas || {}) };
              const nextSkills = { ...(prev.riskBonusSkills || {}) };
              const nextHalf = { ...(prev.halfPowerItems || {}) };
              delete nextDeltas[key];
              delete nextSkills[key];
              delete nextHalf[key];
              next = {
                ...next,
                unlockedGuns: nextUnlockedGuns,
                gunCounts: nextGunCounts,
                equippedGunId: nextEq,
                secondaryGunId: nextSec,
                mountedGunId: nextMounted,
                vehicleGunSlots: nextVehSlots,
                riskStatDeltas: nextDeltas,
                riskBonusSkills: nextSkills,
                halfPowerItems: nextHalf,
              };
            } else {
              // Trim excess equipped copies above newCount
              let used = 0;
              if (nextEq === gId) used += 1;
              if (nextSec === gId) {
                if (used < newCount) used += 1;
                else nextSec = 'none';
              }
              if (nextVehSlots.__hero_melee?.[0] === gId) {
                if (used < newCount) used += 1;
                else nextVehSlots.__hero_melee = [];
              }
              const activeVehSlots = [...(nextVehSlots[prev.equippedVehicleId] || [])];
              for (let i = 0; i < activeVehSlots.length; i++) {
                if (activeVehSlots[i] === gId) {
                  if (used < newCount) used += 1;
                  else activeVehSlots[i] = 'none';
                }
              }
              nextVehSlots[prev.equippedVehicleId] = activeVehSlots;
              next = {
                ...next,
                gunCounts: nextGunCounts,
                secondaryGunId: nextSec,
                vehicleGunSlots: nextVehSlots,
              };
            }
          } else if (item.kind === 'shield') {
            const shId = item.id as ShieldId;
            const nextUnlocked = { ...prev.unlockedShields, [shId]: false };
            const fallback = SHIELDS.find((s) => s.id !== shId && nextUnlocked[s.id])?.id || 'none';
            const nextDeltas = { ...(prev.riskStatDeltas || {}) };
            const nextSkills = { ...(prev.riskBonusSkills || {}) };
            const nextHalf = { ...(prev.halfPowerItems || {}) };
            delete nextDeltas[key];
            delete nextSkills[key];
            delete nextHalf[key];
            next = {
              ...next,
              unlockedShields: nextUnlocked,
              equippedShieldId: prev.equippedShieldId === shId ? fallback : prev.equippedShieldId,
              riskStatDeltas: nextDeltas,
              riskBonusSkills: nextSkills,
              halfPowerItems: nextHalf,
            };
          } else if (item.kind === 'vehicle') {
            const vId = item.id as VehicleId;
            const nextUnlocked = { ...prev.unlockedVehicles, [vId]: false };
            const fallback = VEHICLES.find((v) => v.id !== vId && nextUnlocked[v.id])?.id || 'buggy_scout';
            const nextDeltas = { ...(prev.riskStatDeltas || {}) };
            const nextSkills = { ...(prev.riskBonusSkills || {}) };
            const nextHalf = { ...(prev.halfPowerItems || {}) };
            delete nextDeltas[key];
            delete nextSkills[key];
            delete nextHalf[key];
            next = {
              ...next,
              unlockedVehicles: nextUnlocked,
              equippedVehicleId: prev.equippedVehicleId === vId ? fallback : prev.equippedVehicleId,
              riskStatDeltas: nextDeltas,
              riskBonusSkills: nextSkills,
              halfPowerItems: nextHalf,
            };
          } else if (item.kind === 'attachment') {
            const aId = item.id as VehicleAttachmentId;
            const nextDeltas = { ...(prev.riskStatDeltas || {}) };
            const nextSkills = { ...(prev.riskBonusSkills || {}) };
            const nextHalf = { ...(prev.halfPowerItems || {}) };
            delete nextDeltas[key];
            delete nextSkills[key];
            delete nextHalf[key];
            next = {
              ...next,
              unlockedAttachments: { ...(prev.unlockedAttachments || {}), [aId]: false },
              equippedAttachments: { ...(prev.equippedAttachments || {}), [aId]: false },
              riskStatDeltas: nextDeltas,
              riskBonusSkills: nextSkills,
              halfPowerItems: nextHalf,
            };
          }
        }
        return next;
      });

      if (outcomeKind === 'skill_buff') {
        audioEngine.levelUp();
        setRiskResult({
          kind: 'skill_buff',
          itemName: item.name,
          title: '25% ĐẠI CÁT · +1 CHIÊU MỚI & +1 CHỈ SỐ!',
          detail: `${item.name} đã thức tỉnh Chiêu Rèn May Rủi mới cực mạnh trong trận đấu và tăng +1 chỉ số!`,
        });
      } else if (outcomeKind === 'destroyed') {
        audioEngine.playerExplode();
        setRiskResult({
          kind: 'destroyed',
          itemName: item.name,
          title: '25% ĐEN ĐỦI · VẬT PHẨM ĐÃ BỊ PHÁ HỦY MẤT LUÔN!',
          detail: `${item.name} đã nổ tung trong lò rèn và biến mất vĩnh viễn khỏi kho đồ.`,
        });
      } else if (outcomeKind === 'stat_down') {
        audioEngine.forgeCrash();
        setRiskResult({
          kind: 'stat_down',
          itemName: item.name,
          title: '25% XUI XẺO · BỊ TRỪ 1 CHỈ SỐ!',
          detail: `${item.name} bị nứt vỡ cấu trúc, giảm -1 chỉ số sức mạnh.`,
        });
      } else {
        audioEngine.upgrade();
        setRiskResult({
          kind: 'stat_up',
          itemName: item.name,
          title: '25% THÀNH CÔNG · KHÔNG ĐỔI & BUFF +1 CHỈ SỐ!',
          detail: `${item.name} giữ nguyên chiêu thức và được cường hóa thêm +1 chỉ số sức mạnh!`,
        });
      }
      setForgingRisk(false);
    }, 520);
  };

  const handleForgeTarget = (
    category: 'forgedHeroes' | 'forgedVehicles' | 'forgedGuns' | 'forgedShields',
    targetId: string,
    currentLv: number
  ) => {
    if (currentLv >= 10) return;
    const cost = getForgeCost(currentLv);
    if (darkSteel < cost.darkSteel || armorFragments < cost.armorFragments) return;
    audioEngine.upgrade();
    onUpdateState((prev) => ({
      ...prev,
      darkSteel: Math.max(0, (prev.darkSteel || 0) - cost.darkSteel),
      armorFragments: Math.max(0, (prev.armorFragments || 0) - cost.armorFragments),
      [category]: {
        ...prev[category],
        [targetId]: currentLv + 1,
      },
    }));
  };

  const handleEquipArmor = (armorId: BossArmorId) => {
    audioEngine.equip();
    onUpdateState((prev) => ({
      ...prev,
      equippedArmorId: armorId,
    }));
  };

  return (
    <div className="fixed inset-0 bg-black/82 backdrop-blur-md z-40 flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-5xl max-h-[90vh] vip-glass-card p-4 sm:p-5 flex flex-col gap-4 overflow-hidden border border-[#b15cff]/45">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
          <div>
            <h2 className="font-arcade text-lg sm:text-2xl font-bold text-[#e599f7] flex items-center gap-2">
              <Hammer className="w-5 h-5 text-[#ff4d6d]" />
              <span>LÒ RÈN THÉP BÓNG TỐI &amp; KHO GIÁP BOSS</span>
            </h2>
            <p className="text-xs text-[#cbb8d4] mt-0.5">
              Đổi 9 Đầu Lâu lấy Mảnh Thép Bóng Tối; kết hợp Mảnh Rèn Giáp từ Boss để ép sức mạnh &amp; hào quang lên trang bị.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono-num tabular-nums">
            <div className="hud-glass border border-[#ffd43b]/40 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 text-xs">
              <Coins className="w-3.5 h-3.5 text-[#ffd43b]" />
              <span className="text-[#ffd43b] font-bold">{state.coins.toLocaleString()} Xu</span>
            </div>
            <div className="hud-glass border border-[#ff4d6d]/40 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 text-xs">
              <Skull className="w-3.5 h-3.5 text-[#ff8787]" />
              <span className="text-[#ffa8a8] font-bold">{state.skulls} Đầu lâu</span>
            </div>
            <div className="hud-glass border border-[#b15cff]/45 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 text-xs">
              <Flame className="w-3.5 h-3.5 text-[#cc5de8]" />
              <span className="text-[#e599f7] font-bold">{darkSteel} Thép Bóng Tối</span>
            </div>
            <div className="hud-glass border border-[#ffa94d]/45 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 text-xs">
              <Shield className="w-3.5 h-3.5 text-[#ffd43b]" />
              <span className="text-[#ffe066] font-bold">{armorFragments} Mảnh Giáp</span>
            </div>
            <button
              onClick={onClose}
              className="pixel-btn min-h-[38px] min-w-[38px] p-2 bg-[#c92a2a] text-white flex items-center justify-center"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sub Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 shrink-0">
          <button
            onClick={() => {
              audioEngine.uiClick();
              setTab('forge');
            }}
            className={`pixel-btn min-h-[38px] px-4 py-1.5 text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              tab === 'forge' ? 'bg-[#9c36b5] text-white' : 'bg-[#1a1822] text-[#cbb8d4]'
            }`}
          >
            <Hammer className="w-4 h-4" />
            <span>ÉP THÉP BÓNG TỐI</span>
          </button>
          <button
            onClick={() => {
              audioEngine.uiClick();
              setTab('risk');
            }}
            className={`pixel-btn min-h-[38px] px-4 py-1.5 text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              tab === 'risk' ? 'bg-gradient-to-r from-[#ff6b00] to-[#e03131] text-white' : 'bg-[#1a1822] text-[#cbb8d4]'
            }`}
          >
            <Dices className="w-4 h-4" />
            <span>MÁY RÈN MAY RỦI ({RISK_FORGE_COST} XU)</span>
          </button>
          <button
            onClick={() => {
              audioEngine.uiClick();
              setTab('armors');
            }}
            className={`pixel-btn min-h-[38px] px-4 py-1.5 text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              tab === 'armors' ? 'bg-[#e67700] text-white' : 'bg-[#1a1822] text-[#cbb8d4]'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>KHO GIÁP BOSS ({unlockedArmorCount}/{BOSS_ARMORS.length})</span>
          </button>
        </div>

        {tab === 'risk' ? (
          <div className="overflow-y-auto custom-scroll pr-1 space-y-4">
            <div className="pixel-panel-soft bg-gradient-to-r from-[#281418] via-[#211729] to-[#192116] border border-[#ffa94d]/45 p-3.5 space-y-2">
              <div className="font-arcade text-sm font-bold text-[#ffd43b] flex items-center gap-2">
                <Dices className="w-4 h-4 text-[#ff922b]" />
                <span>MÁY RÈN MAY RỦI ĐỘC BẢN · CHỈ {RISK_FORGE_COST} XU / LẦN</span>
              </div>
              <p className="text-xs text-[#ece2f2]">
                Cho Súng, Khiên, Xe hoặc Cưa / Dây Thép Gai / Gai vào máy rèn với tỷ lệ may rủi tuyệt đối:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-bold">
                <div className="bg-emerald-950/60 border border-emerald-400/35 rounded-lg px-2.5 py-1.5 text-emerald-300">
                  25%: +1 Chiêu Mới + Buff +1 Chỉ Số
                </div>
                <div className="bg-cyan-950/60 border border-cyan-400/35 rounded-lg px-2.5 py-1.5 text-cyan-300">
                  25%: Không Đổi + Buff +1 Chỉ Số
                </div>
                <div className="bg-amber-950/60 border border-amber-400/35 rounded-lg px-2.5 py-1.5 text-amber-300">
                  25%: Bị Trừ -1 Chỉ Số
                </div>
                <div className="bg-rose-950/60 border border-rose-500/45 rounded-lg px-2.5 py-1.5 text-rose-300">
                  25%: Nổ Tan Mất Luôn Vật Phẩm!
                </div>
              </div>
            </div>

            {riskResult && (
              <div
                className={`rounded-lg border-2 p-3 text-xs sm:text-sm font-bold ${
                  riskResult.kind === 'skill_buff'
                    ? 'bg-emerald-500/15 border-emerald-400 text-emerald-200'
                    : riskResult.kind === 'stat_up'
                    ? 'bg-cyan-500/15 border-cyan-400 text-cyan-200'
                    : riskResult.kind === 'stat_down'
                    ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                    : 'bg-rose-500/20 border-rose-500 text-rose-200'
                }`}
              >
                <div className="font-arcade text-sm">{riskResult.title}</div>
                <div className="text-xs opacity-90 mt-0.5 font-normal">{riskResult.detail}</div>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: `Tất Cả (${ownedRiskItems.length})` },
                  { id: 'gun', label: 'Súng' },
                  { id: 'shield', label: 'Khiên' },
                  { id: 'vehicle', label: 'Xe' },
                  { id: 'attachment', label: 'Cưa · Dây Gai · Gai' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  onClick={() => setRiskFilter(f.id)}
                  className={`px-3 py-1 rounded text-xs font-bold border cursor-pointer ${
                    riskFilter === f.id
                      ? 'bg-[#ffd43b] text-[#111412] border-[#ffd43b]'
                      : 'bg-[#221b2b] text-[#cbb8d4] border-white/10'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {ownedRiskItems
                .filter((it) => riskFilter === 'all' || it.kind === riskFilter)
                .map((item) => {
                  const delta = getRiskStatDelta(state, item.kind, item.id);
                  const hasSkill = hasRiskBonusSkill(state, item.kind, item.id);
                  const isHalf = isHalfPowerItem(state, item.kind, item.id);
                  const lastVehLocked = item.kind === 'vehicle' && unlockedVehicleCount <= 1;
                  return (
                    <div
                      key={`${item.kind}:${item.id}`}
                      className="pixel-panel-soft p-3 border border-white/10 hover:border-white/25 flex flex-col justify-between gap-2.5 transition-colors"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span style={{ color: item.color }}>{item.subtitle}</span>
                          <div className="flex items-center gap-1">
                            {isHalf && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-900/70 text-rose-200 text-[10px]">
                                -50% SM
                              </span>
                            )}
                            {hasSkill && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-900/70 text-emerald-200 text-[10px]">
                                +CHIÊU MỚI
                              </span>
                            )}
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-mono-num ${
                                delta > 0
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : delta < 0
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : 'bg-white/10 text-gray-300'
                              }`}
                            >
                              Chỉ số {delta >= 0 ? `+${delta}` : delta}
                            </span>
                          </div>
                        </div>

                        <div className="w-full h-20 bg-[#120e18] border border-white/10 rounded flex items-center justify-center">
                          {item.kind === 'gun' && (
                            <GunPreviewCanvas
                              gunId={item.id as GunId}
                              skinId={state.equippedGunSkins?.[item.id] || 'default'}
                              width={128}
                              height={64}
                              scale={2.6}
                            />
                          )}
                          {item.kind === 'shield' && (
                            <ShieldPreviewCanvas
                              shieldId={item.id as ShieldId}
                              skinId={state.equippedShieldSkins?.[item.id] || 'default'}
                              width={76}
                              height={68}
                              scale={2.5}
                            />
                          )}
                          {item.kind === 'vehicle' && (
                            <VehiclePreviewCanvas
                              vehicleId={item.id as VehicleId}
                              skinId={state.equippedVehicleSkins?.[item.id] || 'default'}
                              width={138}
                              height={72}
                              scale={2.4}
                            />
                          )}
                          {item.kind === 'attachment' && (
                            <VehiclePreviewCanvas
                              vehicleId="buggy_scout"
                              equippedAttachments={{ [item.id]: true }}
                              width={138}
                              height={72}
                              scale={2.2}
                            />
                          )}
                        </div>

                        <div className="font-arcade text-sm font-bold text-white truncate">{item.name}</div>
                      </div>

                      <button
                        onClick={() => handleRiskForge(item)}
                        disabled={forgingRisk || state.coins < RISK_FORGE_COST || lastVehLocked}
                        className="pixel-btn w-full py-2 px-3 bg-gradient-to-r from-[#ff922b] to-[#e03131] text-white text-xs font-bold"
                      >
                        {forgingRisk
                          ? 'ĐANG RÈN MAY RỦI...'
                          : lastVehLocked
                          ? 'CẦN >= 2 XE ĐỂ RÈN'
                          : state.coins < RISK_FORGE_COST
                          ? `KHÔNG ĐỦ ${RISK_FORGE_COST} XU`
                          : `CHO VÀO LÒ RÈN (${RISK_FORGE_COST} XU)`}
                      </button>
                    </div>
                  );
                })}
            </div>
          </div>
        ) : tab === 'forge' ? (
          <div className="overflow-y-auto custom-scroll pr-1 space-y-4">
            {/* 9 Skulls -> 1 Dark Steel Converter */}
            <div className="pixel-panel-soft bg-[#1d1424] border border-[#b15cff]/40 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-arcade text-sm font-bold text-[#ffd43b]">
                  LÒ LUYỆN ĐẦU LÂU → MẢNH THÉP BÓNG TỐI
                </div>
                <div className="text-xs text-[#e0d0eb] mt-0.5">
                  Tỷ lệ: <strong className="text-[#ff8787]">{SKULLS_PER_DARK_STEEL} Đầu Lâu</strong> ={' '}
                  <strong className="text-[#e599f7]">1 Mảnh Thép Bóng Tối</strong>. Có thể rèn{' '}
                  <strong className="text-[#ffd43b]">{canCraftCount}</strong> mảnh ngay.
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (state.skulls < SKULLS_PER_DARK_STEEL) return;
                    audioEngine.upgrade();
                    onUpdateState((prev) => ({
                      ...prev,
                      skulls: prev.skulls - SKULLS_PER_DARK_STEEL,
                      darkSteel: (prev.darkSteel || 0) + 1,
                    }));
                  }}
                  disabled={state.skulls < SKULLS_PER_DARK_STEEL}
                  className="pixel-btn px-3 py-2 bg-[#7048e8] text-white text-xs font-bold font-mono-num inline-flex items-center gap-1"
                >
                  <span>ĐÚC +1 ({SKULLS_PER_DARK_STEEL}</span>
                  <Skull className="w-3.5 h-3.5 text-[#ffa8a8]" />
                  <span>)</span>
                </button>
                <button
                  onClick={() => {
                    if (canCraftCount <= 0) return;
                    audioEngine.upgrade();
                    onUpdateState((prev) => {
                      const count = Math.floor(prev.skulls / SKULLS_PER_DARK_STEEL);
                      if (count <= 0) return prev;
                      return {
                        ...prev,
                        skulls: prev.skulls - count * SKULLS_PER_DARK_STEEL,
                        darkSteel: (prev.darkSteel || 0) + count,
                      };
                    });
                  }}
                  disabled={canCraftCount <= 0}
                  className="pixel-btn px-3 py-2 bg-[#ff2a4b] text-white text-xs font-bold font-mono-num"
                >
                  ĐÚC TẤT CẢ (+{canCraftCount})
                </button>
              </div>
            </div>

            {/* Forging Targets */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {/* Hero Armor Forge */}
              {(() => {
                const cost = getForgeCost(heroForgeLv);
                const curBonus = getForgeBonusStats(heroForgeLv);
                const canForge =
                  heroForgeLv < 10 &&
                  darkSteel >= cost.darkSteel &&
                  armorFragments >= cost.armorFragments;
                return (
                  <div className="pixel-panel-soft p-3.5 border border-[#ff4d6d]/35 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-[#ff8787]">GIÁP NHÂN VẬT</span>
                        <span className="font-mono-num text-[#ffd43b]">RÈN +{heroForgeLv}/10</span>
                      </div>
                      <div className="w-full h-24 bg-[#14101a] border border-white/10 rounded flex items-center justify-center">
                        <HeroPreviewCanvas
                          heroId={curHero.id}
                          skinId={heroSkinId}
                          stars={heroStars}
                          armorId={state.equippedArmorId}
                          forgeLv={heroForgeLv}
                          scale={2.4}
                          width={108}
                          height={92}
                        />
                      </div>
                      <div className="font-arcade text-sm font-bold text-white">{curHero.name}</div>
                      <div className="text-[11px] font-mono-num text-[#8ce99a]">
                        Hiện tại: +{Math.round(curBonus.dmgMultAdd * 100)}% ST · +{curBonus.hpAdd} HP · +
                        {Math.round(curBonus.armorAdd * 100)}% Giáp
                      </div>
                    </div>
                    <button
                      onClick={() => handleForgeTarget('forgedHeroes', curHero.id, heroForgeLv)}
                      disabled={!canForge}
                      className="pixel-btn w-full py-2 px-3 bg-gradient-to-r from-[#ae3ec9] to-[#ff2a4b] text-white text-xs font-bold font-mono-num"
                    >
                      {heroForgeLv >= 10
                        ? 'ĐÃ ĐẠT RÈN +10 TỐI ĐA'
                        : `ÉP +1 (${cost.darkSteel} Thép · ${cost.armorFragments} Mảnh)`}
                    </button>
                  </div>
                );
              })()}

              {/* Vehicle Forge */}
              {(() => {
                const cost = getForgeCost(vehForgeLv);
                const curBonus = getForgeBonusStats(vehForgeLv);
                const canForge =
                  vehForgeLv < 10 &&
                  darkSteel >= cost.darkSteel &&
                  armorFragments >= cost.armorFragments;
                return (
                  <div className="pixel-panel-soft p-3.5 border border-[#74c0fc]/35 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-[#74c0fc]">XE CHIẾN ĐẤU</span>
                        <span className="font-mono-num text-[#ffd43b]">RÈN +{vehForgeLv}/10</span>
                      </div>
                      <div className="w-full h-24 bg-[#11161f] border border-white/10 rounded flex items-center justify-center">
                        <VehiclePreviewCanvas
                          vehicleId={curVeh.id}
                          skinId={state.equippedVehicleSkins?.[curVeh.id] || 'default'}
                          stars={vehStars}
                          forgeLv={vehForgeLv}
                        />
                      </div>
                      <div className="font-arcade text-sm font-bold text-white">{curVeh.name}</div>
                      <div className="text-[11px] font-mono-num text-[#8ce99a]">
                        Hiện tại: +{curBonus.hpAdd} HP · +{curBonus.speedAdd} Tốc · +{Math.round(curBonus.armorAdd * 100)}% Giáp
                      </div>
                    </div>
                    <button
                      onClick={() => handleForgeTarget('forgedVehicles', curVeh.id, vehForgeLv)}
                      disabled={!canForge}
                      className="pixel-btn w-full py-2 px-3 bg-gradient-to-r from-[#1971c2] to-[#9c36b5] text-white text-xs font-bold font-mono-num"
                    >
                      {vehForgeLv >= 10
                        ? 'ĐÃ ĐẠT RÈN +10 TỐI ĐA'
                        : `ÉP +1 (${cost.darkSteel} Thép · ${cost.armorFragments} Mảnh)`}
                    </button>
                  </div>
                );
              })()}

              {/* Primary Gun Forge */}
              {curGun1 && (() => {
                const cost = getForgeCost(gun1ForgeLv);
                const curBonus = getForgeBonusStats(gun1ForgeLv);
                const canForge =
                  gun1ForgeLv < 10 &&
                  darkSteel >= cost.darkSteel &&
                  armorFragments >= cost.armorFragments;
                return (
                  <div className="pixel-panel-soft p-3.5 border border-[#ffa94d]/35 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-[#ffa94d]">SÚNG CHÍNH (SLOT 1)</span>
                        <span className="font-mono-num text-[#ffd43b]">RÈN +{gun1ForgeLv}/10</span>
                      </div>
                      <div className="w-full h-24 bg-[#17120e] border border-white/10 rounded flex items-center justify-center">
                        <GunPreviewCanvas
                          gunId={curGun1.id}
                          skinId={state.equippedGunSkins?.[curGun1.id] || 'default'}
                          stars={gun1Stars}
                          forgeLv={gun1ForgeLv}
                        />
                      </div>
                      <div className="font-arcade text-sm font-bold text-white">{curGun1.name}</div>
                      <div className="text-[11px] font-mono-num text-[#8ce99a]">
                        Hiện tại: +{Math.round(curBonus.dmgMultAdd * 100)}% ST · +{gun1ForgeLv * 5}% Tốc bắn
                      </div>
                    </div>
                    <button
                      onClick={() => handleForgeTarget('forgedGuns', curGun1.id, gun1ForgeLv)}
                      disabled={!canForge}
                      className="pixel-btn w-full py-2 px-3 bg-gradient-to-r from-[#e67700] to-[#ff2a4b] text-white text-xs font-bold font-mono-num"
                    >
                      {gun1ForgeLv >= 10
                        ? 'ĐÃ ĐẠT RÈN +10 TỐI ĐA'
                        : `ÉP +1 (${cost.darkSteel} Thép · ${cost.armorFragments} Mảnh)`}
                    </button>
                  </div>
                );
              })()}

              {/* Secondary Gun Forge (if equipped & distinct) */}
              {curGun2 && (() => {
                const cost = getForgeCost(gun2ForgeLv);
                const curBonus = getForgeBonusStats(gun2ForgeLv);
                const canForge =
                  gun2ForgeLv < 10 &&
                  darkSteel >= cost.darkSteel &&
                  armorFragments >= cost.armorFragments;
                return (
                  <div className="pixel-panel-soft p-3.5 border border-[#74c0fc]/35 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-[#a5d8ff]">SÚNG PHỤ (SLOT 2)</span>
                        <span className="font-mono-num text-[#ffd43b]">RÈN +{gun2ForgeLv}/10</span>
                      </div>
                      <div className="w-full h-24 bg-[#141621] border border-white/10 rounded flex items-center justify-center">
                        <GunPreviewCanvas
                          gunId={curGun2.id}
                          skinId={state.equippedGunSkins?.[curGun2.id] || 'default'}
                          stars={gun2Stars}
                          forgeLv={gun2ForgeLv}
                        />
                      </div>
                      <div className="font-arcade text-sm font-bold text-white">{curGun2.name}</div>
                      <div className="text-[11px] font-mono-num text-[#8ce99a]">
                        Hiện tại: +{Math.round(curBonus.dmgMultAdd * 100)}% ST · +{gun2ForgeLv * 5}% Tốc bắn
                      </div>
                    </div>
                    <button
                      onClick={() => handleForgeTarget('forgedGuns', curGun2.id, gun2ForgeLv)}
                      disabled={!canForge}
                      className="pixel-btn w-full py-2 px-3 bg-gradient-to-r from-[#3b5bdb] to-[#ae3ec9] text-white text-xs font-bold font-mono-num"
                    >
                      {gun2ForgeLv >= 10
                        ? 'ĐÃ ĐẠT RÈN +10 TỐI ĐA'
                        : `ÉP +1 (${cost.darkSteel} Thép · ${cost.armorFragments} Mảnh)`}
                    </button>
                  </div>
                );
              })()}

              {/* Equipped Shield Forge */}
              {curShield && (() => {
                const cost = getForgeCost(shieldForgeLv);
                const curBonus = getForgeBonusStats(shieldForgeLv);
                const canForge =
                  shieldForgeLv < 10 &&
                  darkSteel >= cost.darkSteel &&
                  armorFragments >= cost.armorFragments;
                return (
                  <div className="pixel-panel-soft p-3.5 border border-[#38d9a9]/35 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-[#38d9a9]">KHIÊN ĐANG ĐEO</span>
                        <span className="font-mono-num text-[#ffd43b]">RÈN +{shieldForgeLv}/10</span>
                      </div>
                      <div className="w-full h-24 bg-[#111a17] border border-white/10 rounded flex items-center justify-center">
                        <ShieldPreviewCanvas
                          shieldId={curShield.id}
                          skinId={state.equippedShieldSkins?.[curShield.id] || 'default'}
                          forgeLv={shieldForgeLv}
                        />
                      </div>
                      <div className="font-arcade text-sm font-bold text-white">{curShield.name}</div>
                      <div className="text-[11px] font-mono-num text-[#8ce99a]">
                        Hiện tại: +{Math.round(curBonus.armorAdd * 100)}% Giáp · +{curBonus.hpAdd} HP · Phản +
                        {curBonus.reflectAdd.toFixed(1)}x
                      </div>
                    </div>
                    <button
                      onClick={() => handleForgeTarget('forgedShields', curShield.id, shieldForgeLv)}
                      disabled={!canForge}
                      className="pixel-btn w-full py-2 px-3 bg-gradient-to-r from-[#0ca678] to-[#9c36b5] text-white text-xs font-bold font-mono-num"
                    >
                      {shieldForgeLv >= 10
                        ? 'ĐÃ ĐẠT RÈN +10 TỐI ĐA'
                        : `ÉP +1 (${cost.darkSteel} Thép · ${cost.armorFragments} Mảnh)`}
                    </button>
                  </div>
                );
              })()}
            </div>
          </div>
        ) : (
          <div className="overflow-y-auto custom-scroll pr-1 space-y-4">
            {/* Live Hero + Boss Armor Preview Banner */}
            <div className="pixel-panel-soft bg-[#1b1522] border border-[#ffd43b]/35 p-3.5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-24 h-22 bg-[#14101a] border border-white/15 rounded flex items-center justify-center shrink-0">
                  <HeroPreviewCanvas
                    heroId={curHero.id}
                    skinId={heroSkinId}
                    stars={heroStars}
                    armorId={state.equippedArmorId}
                    forgeLv={heroForgeLv}
                    scale={2.4}
                    width={96}
                    height={88}
                  />
                </div>
                <div>
                  <div className="font-arcade text-sm font-bold text-[#ffd43b] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    <span>GIÁP TỰ ĐỔI KIỂU DÁNG &amp; MÀU THEO {curHero.name}</span>
                  </div>
                  <p className="text-xs text-[#dfd3e8] mt-1">
                    Hạ gục Boss trong trận để nhặt Giáp Boss rơi ra. Khi mặc lên người, mỗi bộ giáp đổi màu đồng bộ với tướng bạn đang chọn!
                  </p>
                </div>
              </div>
              {state.equippedArmorId !== 'none' && (
                <button
                  onClick={() => handleEquipArmor('none')}
                  className="pixel-btn px-3 py-2 bg-[#495057] text-white text-xs font-bold whitespace-nowrap"
                >
                  GỠ GIÁP BOSS
                </button>
              )}
            </div>

            {/* 6 Boss Armors */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {BOSS_ARMORS.map((armor) => {
                const unlocked = !!state.unlockedArmors?.[armor.id];
                const equipped = state.equippedArmorId === armor.id;
                return (
                  <div
                    key={armor.id}
                    className={`pixel-panel-soft p-3.5 flex flex-col justify-between gap-3 transition-all ${
                      equipped
                        ? 'border-[#ffd43b] bg-[#2a2016] shadow-[0_0_20px_rgba(255,212,59,0.16)]'
                        : unlocked
                        ? 'border-white/15 hover:border-white/30'
                        : 'border-white/5 opacity-80'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs font-bold">
                        <span style={{ color: armor.badgeColor }}>GIÁP BOSS</span>
                        <span className="font-mono-num text-[#ffd43b]">
                          {equipped ? 'ĐANG MẶC' : unlocked ? 'ĐÃ LOOT' : 'CHƯA LOOT'}
                        </span>
                      </div>

                      <div className="w-full h-24 bg-[#14101a] border border-white/10 rounded flex items-center justify-center">
                        <HeroPreviewCanvas
                          heroId={curHero.id}
                          skinId={heroSkinId}
                          stars={heroStars}
                          armorId={armor.id}
                          forgeLv={heroForgeLv}
                          scale={2.45}
                          width={108}
                          height={92}
                        />
                      </div>

                      <div>
                        <h3 className="font-arcade text-sm sm:text-base font-bold text-white">{armor.name}</h3>
                        <p className="text-[11px] text-[#d6c9de] mt-0.5 leading-snug">{armor.desc}</p>
                        <div className="text-[11px] text-[#ffe066] mt-1 font-semibold">{armor.styleDesc}</div>
                        <div className="grid grid-cols-2 gap-1 font-mono-num text-[11px] text-[#8ce99a] mt-1.5 font-semibold">
                          <span>+{Math.round(armor.armorBonus * 100)}% Giáp</span>
                          <span>+{armor.hpBonus} HP</span>
                          <span>+{armor.speedBonus} Tốc</span>
                          <span>+{Math.round(armor.dmgMultBonus * 100)}% ST</span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleEquipArmor(armor.id)}
                      disabled={!unlocked || equipped}
                      className={`pixel-btn w-full py-2 px-3 text-xs font-bold ${
                        equipped
                          ? 'bg-[#51cf66] text-[#111412]'
                          : unlocked
                          ? 'bg-[#fab005] text-[#111412]'
                          : 'bg-[#343a40] text-[#adb5bd]'
                      }`}
                    >
                      {equipped ? '✓ ĐANG MẶC' : unlocked ? 'MẶC GIÁP LÊN NGƯỜI' : 'HẠ BOSS ĐỂ LOOT'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
