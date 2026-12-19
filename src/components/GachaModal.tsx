import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Coins, Diamond, FlaskConical, KeyRound, Sparkles, X, Info, Check } from 'lucide-react';
import {
  ATTACK_POTION_COST,
  GACHA_DAILY_LIMIT,
  GACHA_DIAMOND_COST,
  GUNS,
  HEROES,
  HERO_SKINS,
  SHIELDS,
  VEHICLE_ATTACHMENTS,
  VEHICLES,
  getGachaGoldCostInfo,
  getHeroById,
  getHeroLuckBonus,
  getRiskItemKey,
  getTodayDateKey,
} from '../data/gameData';
import {
  GachaRewardKind,
  GunId,
  HeroSkinConfig,
  PersistentState,
  RiskForgeItemKind,
  ShieldId,
  VehicleAttachmentId,
  VehicleId,
} from '../types/game';
import { audioEngine } from '../utils/audio';
import { GunPreviewCanvas, HeroPreviewCanvas, ShieldPreviewCanvas, VehiclePreviewCanvas } from './SpritePreview';

interface GachaModalProps {
  state: PersistentState;
  onUpdateState: (updater: (prev: PersistentState) => PersistentState) => void;
  onClose: () => void;
}

interface SlotSymbol {
  kind: GachaRewardKind;
  id: string;
  label: string;
  subLabel: string;
  color: string;
  coinAmount?: number;
  diamondAmount?: number;
  skinCfg?: HeroSkinConfig;
}

interface SpinResult {
  matchCount: 0 | 2 | 3;
  reels: [SlotSymbol, SlotSymbol, SlotSymbol];
  winner: SlotSymbol | null;
  summaryText: string;
  detailText: string;
  isHalfPower: boolean;
  unlockedSkinId?: string;
}

function pickWeighted<T>(items: Array<{ item: T; weight: number }>): T {
  const total = items.reduce((sum, x) => sum + Math.max(0.0001, x.weight), 0);
  let r = Math.random() * total;
  for (const x of items) {
    r -= Math.max(0.0001, x.weight);
    if (r <= 0) return x.item;
  }
  return items[items.length - 1].item;
}

const COIN_PACKS = [
  { id: 'coins_small', label: 'Túi Vàng', amount: 18000, weight: 55, color: '#ffd43b' },
  { id: 'coins_mid', label: 'Rương Xu Lớn', amount: 45000, weight: 32, color: '#fcc419' },
  { id: 'coins_huge', label: 'Kho Báu Hoàng Kim', amount: 110000, weight: 13, color: '#ff922b' },
];

const DIAMOND_PACKS = [
  { id: 'dia_small', label: 'Kim Cương Lam', amount: 40, weight: 60, color: '#22b8cf' },
  { id: 'dia_mid', label: 'Cụm Kim Cương', amount: 90, weight: 30, color: '#00f0ff' },
  { id: 'dia_huge', label: 'Khoáng Mạch Kim Cương', amount: 180, weight: 10, color: '#a5f3fc' },
];

function buildAllPreviewSymbols(): SlotSymbol[] {
  const out: SlotSymbol[] = [
    { kind: 'coins', id: 'coins_mid', label: '45,000 Xu', subLabel: 'Vàng', color: '#ffd43b', coinAmount: 45000 },
    { kind: 'diamonds', id: 'dia_mid', label: '90 Kim Cương', subLabel: 'Kim Cương', color: '#00f0ff', diamondAmount: 90 },
  ];
  for (const g of GUNS.slice(0, 6)) {
    out.push({ kind: 'gun', id: g.id, label: g.name, subLabel: 'Súng', color: g.badgeColor });
  }
  for (const s of SHIELDS.slice(0, 4)) {
    out.push({ kind: 'shield', id: s.id, label: s.name, subLabel: 'Khiên', color: s.badgeColor });
  }
  for (const v of VEHICLES.slice(0, 4)) {
    out.push({ kind: 'vehicle', id: v.id, label: v.name, subLabel: 'Xe', color: v.badgeColor });
  }
  for (const a of VEHICLE_ATTACHMENTS) {
    out.push({ kind: 'attachment', id: a.id, label: a.name, subLabel: 'Phụ Kiện', color: a.badgeColor });
  }
  for (const sk of HERO_SKINS.slice(0, 6)) {
    out.push({ kind: 'skin', id: sk.id, label: sk.name, subLabel: `Skin ${getHeroById(sk.heroId).name}`, color: sk.badgeColor, skinCfg: sk });
  }
  return out;
}

const PREVIEW_POOL = buildAllPreviewSymbols();

function createRandomSymbolForCategory(cat: GachaRewardKind): SlotSymbol {
  if (cat === 'coins') {
    const pack = pickWeighted(COIN_PACKS.map((p) => ({ item: p, weight: p.weight })));
    return {
      kind: 'coins',
      id: pack.id,
      label: `${pack.amount.toLocaleString()} XU`,
      subLabel: pack.label,
      color: pack.color,
      coinAmount: pack.amount,
    };
  }
  if (cat === 'diamonds') {
    const pack = pickWeighted(DIAMOND_PACKS.map((p) => ({ item: p, weight: p.weight })));
    return {
      kind: 'diamonds',
      id: pack.id,
      label: `${pack.amount} KIM CƯƠNG`,
      subLabel: pack.label,
      color: pack.color,
      diamondAmount: pack.amount,
    };
  }
  if (cat === 'gun') {
    const gun = pickWeighted(
      GUNS.map((g, idx) => ({
        item: g,
        weight: Math.max(2, 22 - idx * 1.15),
      }))
    );
    return {
      kind: 'gun',
      id: gun.id,
      label: gun.name,
      subLabel: 'SÚNG CHIẾN ĐẤU',
      color: gun.badgeColor,
    };
  }
  if (cat === 'shield') {
    const sh = pickWeighted(
      SHIELDS.map((s, idx) => ({
        item: s,
        weight: Math.max(2, 18 - idx * 1.5),
      }))
    );
    return {
      kind: 'shield',
      id: sh.id,
      label: sh.name,
      subLabel: 'KHIÊN PHÒNG THỦ',
      color: sh.badgeColor,
    };
  }
  if (cat === 'vehicle') {
    const veh = pickWeighted(
      VEHICLES.map((v, idx) => ({
        item: v,
        weight: Math.max(2, 18 - idx * 1.5),
      }))
    );
    return {
      kind: 'vehicle',
      id: veh.id,
      label: veh.name,
      subLabel: 'CHIẾN XA',
      color: veh.badgeColor,
    };
  }
  if (cat === 'attachment') {
    const att = pickWeighted(
      VEHICLE_ATTACHMENTS.map((a, idx) => ({
        item: a,
        weight: Math.max(4, 16 - idx * 2.2),
      }))
    );
    return {
      kind: 'attachment',
      id: att.id,
      label: att.name,
      subLabel: 'PHỤ KIỆN XE',
      color: att.badgeColor,
    };
  }
  // Skin: strictly weighted by VIP-scaled dropWeight!
  const skin = pickWeighted(HERO_SKINS.map((sk) => ({ item: sk, weight: sk.dropWeight })));
  return {
    kind: 'skin',
    id: skin.id,
    label: skin.name,
    subLabel: `SKIN ${getHeroById(skin.heroId).name}`,
    color: skin.badgeColor,
    skinCfg: skin,
  };
}

function getDistinctSymbol(excludeIds: string[]): SlotSymbol {
  for (let i = 0; i < 20; i++) {
    const c = PREVIEW_POOL[Math.floor(Math.random() * PREVIEW_POOL.length)];
    if (!excludeIds.includes(c.id)) return c;
  }
  return { kind: 'coins', id: 'coins_decoy', label: '15,000 XU', subLabel: 'Vàng', color: '#ffd43b', coinAmount: 15000 };
}

const SymbolVisual: React.FC<{ sym: SlotSymbol; compact?: boolean }> = ({ sym, compact = false }) => {
  if (sym.kind === 'coins') {
    return (
      <div className="flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-full bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center shadow-[0_0_16px_rgba(255,212,59,0.45)]">
          <Coins className="w-7 h-7 text-amber-300" />
        </div>
      </div>
    );
  }
  if (sym.kind === 'diamonds') {
    return (
      <div className="flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-full bg-cyan-500/20 border-2 border-cyan-300 flex items-center justify-center shadow-[0_0_16px_rgba(0,240,255,0.45)]">
          <Diamond className="w-7 h-7 text-cyan-300" />
        </div>
      </div>
    );
  }
  if (sym.kind === 'gun') {
    return <GunPreviewCanvas gunId={sym.id as GunId} width={compact ? 102 : 126} height={compact ? 54 : 66} scale={compact ? 2.2 : 2.7} />;
  }
  if (sym.kind === 'shield') {
    return <ShieldPreviewCanvas shieldId={sym.id as ShieldId} width={compact ? 72 : 84} height={compact ? 64 : 74} scale={compact ? 2.4 : 2.8} />;
  }
  if (sym.kind === 'vehicle') {
    return <VehiclePreviewCanvas vehicleId={sym.id as VehicleId} width={compact ? 116 : 138} height={compact ? 64 : 76} scale={compact ? 2.1 : 2.5} />;
  }
  if (sym.kind === 'attachment') {
    const mapObj = { [sym.id]: true };
    return (
      <VehiclePreviewCanvas
        vehicleId="buggy_scout"
        equippedAttachments={mapObj}
        width={compact ? 116 : 134}
        height={compact ? 64 : 76}
        scale={compact ? 2.0 : 2.35}
      />
    );
  }
  if (sym.kind === 'skin' && sym.skinCfg) {
    return (
      <HeroPreviewCanvas
        heroId={sym.skinCfg.heroId}
        skinId={sym.skinCfg.id}
        dir="down"
        width={compact ? 94 : 112}
        height={compact ? 80 : 94}
        scale={compact ? 2.05 : 2.4}
      />
    );
  }
  return null;
};

export const GachaModal: React.FC<GachaModalProps> = ({ state, onUpdateState, onClose }) => {
  const today = getTodayDateKey();
  const usedToday = state.gachaDailyDate === today ? state.gachaDailyCount || 0 : 0;
  const remainingToday = Math.max(0, GACHA_DAILY_LIMIT - usedToday);

  const [spinning, setSpinning] = useState(false);
  const [reelSpinning, setReelSpinning] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [reels, setReels] = useState<[SlotSymbol, SlotSymbol, SlotSymbol]>([
    PREVIEW_POOL[0],
    PREVIEW_POOL[2],
    PREVIEW_POOL[12],
  ]);
  const [lastResult, setLastResult] = useState<SpinResult | null>(null);
  const [showRates, setShowRates] = useState(false);
  const [inspectHeroId, setInspectHeroId] = useState(state.selectedHeroId);

  const timersRef = useRef<number[]>([]);
  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !spinning) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [spinning, onClose]);

  const skinRatesSummary = useMemo(() => {
    const totalWeight = HERO_SKINS.reduce((s, sk) => s + sk.dropWeight, 0);
    // Skin category chance on a 3-of-a-kind roll (match3Prob = 0.32, skinWeightIn3 = 0.055) -> ~1.76% total skin chance per spin!
    const totalSkinChancePerSpin = 0.32 * 0.055;
    return HEROES.map((hero) => {
      const skins = HERO_SKINS.filter((s) => s.heroId === hero.id);
      const heroTotalRate = skins.reduce((acc, sk) => acc + totalSkinChancePerSpin * (sk.dropWeight / totalWeight), 0);
      return { hero, skins, heroTotalRate, totalSkinChancePerSpin, totalWeight };
    });
  }, []);

  const heroStars = state.heroStars?.[state.selectedHeroId] || 0;
  const heroCfg = HEROES.find((h) => h.id === state.selectedHeroId);
  const heroLuck = getHeroLuckBonus(state.selectedHeroId, heroStars, heroCfg?.unlockCost);

  const goldCostInfo = getGachaGoldCostInfo(state.coins || 0);
  const canPayKey = (state.gachaKeys || 0) >= 1;
  const canPayDiamond = (state.diamonds || 0) >= GACHA_DIAMOND_COST;
  const canPayGold = (state.coins || 0) >= goldCostInfo.cost;

  const handleSpin = (payMethod: 'key' | 'diamond' | 'gold') => {
    const canWithMethod =
      !spinning &&
      remainingToday > 0 &&
      ((payMethod === 'key' && canPayKey) ||
        (payMethod === 'diamond' && canPayDiamond) ||
        (payMethod === 'gold' && canPayGold));
    if (!canWithMethod) {
      audioEngine.uiError();
      return;
    }

    audioEngine.uiClick();
    setLastResult(null);
    setSpinning(true);
    setReelSpinning([true, true, true]);

    // Roll match count & outcome (significantly boosted for high-tier heroes!)
    const roll = Math.random();
    const match3Threshold = Math.min(0.52, 0.32 + heroLuck.gachaLuckBonus);
    const match2Threshold = Math.min(0.88, 0.75 + heroLuck.gachaLuckBonus * 0.65);
    const matchCount: 0 | 2 | 3 = roll < match3Threshold ? 3 : roll < match2Threshold ? 2 : 0;

    let winner: SlotSymbol | null = null;
    let finalReels: [SlotSymbol, SlotSymbol, SlotSymbol];

    if (matchCount === 3) {
      // Very low skin rate base, but high-tier heroes get generous rare item & skin rate scaling!
      const cat = pickWeighted<GachaRewardKind>([
        { item: 'coins', weight: Math.max(16, 28 - (heroLuck.dropLuckMult - 1) * 6) },
        { item: 'diamonds', weight: 18 * Math.min(1.8, 0.85 + heroLuck.dropLuckMult * 0.15) },
        { item: 'gun', weight: 18 * Math.min(1.8, 0.85 + heroLuck.dropLuckMult * 0.15) },
        { item: 'shield', weight: 13 * Math.min(1.7, 0.85 + heroLuck.dropLuckMult * 0.15) },
        { item: 'vehicle', weight: 9.5 * Math.min(2.0, 0.8 + heroLuck.dropLuckMult * 0.2) },
        { item: 'attachment', weight: 8 * Math.min(2.0, 0.8 + heroLuck.dropLuckMult * 0.2) },
        { item: 'skin', weight: 5.5 * Math.min(2.5, 0.7 + heroLuck.buffRarityMult * 0.35) },
      ]);
      winner = createRandomSymbolForCategory(cat);
      finalReels = [winner, winner, winner];
    } else if (matchCount === 2) {
      // 2 matching slots => grants item at -50% power (no skin half-unlock, skins require full 3/3 match!)
      const cat = pickWeighted<GachaRewardKind>([
        { item: 'coins', weight: Math.max(18, 30 - (heroLuck.dropLuckMult - 1) * 5) },
        { item: 'diamonds', weight: 18 * Math.min(1.7, 0.85 + heroLuck.dropLuckMult * 0.15) },
        { item: 'gun', weight: 20 * Math.min(1.6, 0.85 + heroLuck.dropLuckMult * 0.15) },
        { item: 'shield', weight: 13 * Math.min(1.6, 0.85 + heroLuck.dropLuckMult * 0.15) },
        { item: 'vehicle', weight: 10 * Math.min(1.8, 0.8 + heroLuck.dropLuckMult * 0.2) },
        { item: 'attachment', weight: 9 * Math.min(1.8, 0.8 + heroLuck.dropLuckMult * 0.2) },
      ]);
      winner = createRandomSymbolForCategory(cat);
      const decoy = getDistinctSymbol([winner.id]);
      const arranged: [SlotSymbol, SlotSymbol, SlotSymbol] = [winner, winner, decoy];
      // Shuffle positions
      for (let i = 2; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = arranged[i];
        arranged[i] = arranged[j];
        arranged[j] = tmp;
      }
      finalReels = arranged;
    } else {
      const s1 = getDistinctSymbol([]);
      const s2 = getDistinctSymbol([s1.id]);
      const s3 = getDistinctSymbol([s1.id, s2.id]);
      finalReels = [s1, s2, s3];
    }

    const tickInterval = window.setInterval(() => {
      setReels(() => [
        PREVIEW_POOL[Math.floor(Math.random() * PREVIEW_POOL.length)],
        PREVIEW_POOL[Math.floor(Math.random() * PREVIEW_POOL.length)],
        PREVIEW_POOL[Math.floor(Math.random() * PREVIEW_POOL.length)],
      ]);
      audioEngine.gachaTick();
    }, 90);

    const t1 = window.setTimeout(() => {
      setReelSpinning([false, true, true]);
      setReels((prev) => [finalReels[0], prev[1], prev[2]]);
      audioEngine.uiClick();
    }, 650);

    const t2 = window.setTimeout(() => {
      setReelSpinning([false, false, true]);
      setReels((prev) => [finalReels[0], finalReels[1], prev[2]]);
      audioEngine.uiClick();
    }, 1150);

    const t3 = window.setTimeout(() => {
      window.clearInterval(tickInterval);
      setReelSpinning([false, false, false]);
      setReels(finalReels);
      setSpinning(false);

      // Apply payout & daily counter atomically
      const isHalf = matchCount === 2;
      let summaryText = 'CHÚC MAY MẮN LẦN SAU';
      let detailText = '3 ô không trùng nhau · Nhận quà an ủi +25 Xu!';
      let unlockedSkinId: string | undefined;

      onUpdateState((prev) => {
        const curDate = getTodayDateKey();
        const prevCount = prev.gachaDailyDate === curDate ? prev.gachaDailyCount || 0 : 0;
        if (prevCount >= GACHA_DAILY_LIMIT) return prev;

        const { cost: dynamicGoldCost } = getGachaGoldCostInfo(prev.coins || 0);
        if (payMethod === 'key' && (prev.gachaKeys || 0) < 1) return prev;
        if (payMethod === 'diamond' && (prev.diamonds || 0) < GACHA_DIAMOND_COST) return prev;
        if (payMethod === 'gold' && (prev.coins || 0) < dynamicGoldCost) return prev;

        let next: PersistentState = {
          ...prev,
          gachaKeys: payMethod === 'key' ? Math.max(0, (prev.gachaKeys || 0) - 1) : prev.gachaKeys || 0,
          diamonds: payMethod === 'diamond' ? Math.max(0, (prev.diamonds || 0) - GACHA_DIAMOND_COST) : prev.diamonds || 0,
          coins: payMethod === 'gold' ? Math.max(0, (prev.coins || 0) - dynamicGoldCost) : prev.coins || 0,
          gachaDailyDate: curDate,
          gachaDailyCount: prevCount + 1,
        };

        if (!winner || matchCount === 0) {
          next.coins = (next.coins || 0) + 25;
          return next;
        }

        const luckMult = Math.min(2.2, 0.85 + heroLuck.dropLuckMult * 0.2);
        if (winner.kind === 'coins') {
          const amt = Math.round((winner.coinAmount || 20000) * (isHalf ? 0.5 : 1) * luckMult);
          next.coins = (next.coins || 0) + amt;
          summaryText = isHalf ? `2 Ô TRÙNG · NHẬN 50% (${amt.toLocaleString()} XU)` : `TRÚNG LỚN 3 Ô · +${amt.toLocaleString()} XU!`;
          detailText = isHalf ? '2 ô giống nhau nên chỉ nhận 50% số vàng.' : '3 ô trùng khớp hoàn toàn — nhận trọn vẹn kho báu!';
        } else if (winner.kind === 'diamonds') {
          const amt = Math.round((winner.diamondAmount || 50) * (isHalf ? 0.5 : 1) * luckMult);
          next.diamonds = (next.diamonds || 0) + amt;
          summaryText = isHalf ? `2 Ô TRÙNG · NHẬN 50% (${amt} KIM CƯƠNG)` : `TRÚNG LỚN 3 Ô · +${amt} KIM CƯƠNG!`;
          detailText = isHalf ? '2 ô giống nhau nên chỉ nhận 50% lượng kim cương.' : '3 ô trùng khớp — nhận toàn bộ kim cương lấp lánh!';
        } else if (winner.kind === 'gun') {
          const gId = winner.id as GunId;
          const rKey = getRiskItemKey('gun', gId);
          const alreadyOwned = !!next.unlockedGuns?.[gId] && (next.gunCounts?.[gId] || 0) > 0;
          const wasHalf = !!next.halfPowerItems?.[rKey];
          const nextHalf = { ...(next.halfPowerItems || {}) };
          if (!isHalf) {
            delete nextHalf[rKey];
          } else if (!alreadyOwned || wasHalf) {
            nextHalf[rKey] = true;
          }
          next = {
            ...next,
            unlockedGuns: { ...next.unlockedGuns, [gId]: true },
            gunCounts: { ...(next.gunCounts || {}), [gId]: Math.max(0, next.gunCounts?.[gId] || 0) + 1 },
            halfPowerItems: nextHalf,
          };
          summaryText = isHalf ? `2 Ô TRÙNG · ${winner.label} (-50% SỨC MẠNH)` : `3 Ô TRÚNG LỚN · ${winner.label}!`;
          detailText = isHalf
            ? 'Nhận được +1 bản sao súng với trạng thái giảm 50% sức mạnh (vì vào 2 ô).'
            : 'Nhận ngay +1 bản sao súng đầy đủ 100% uy lực!';
        } else if (winner.kind === 'shield') {
          const shId = winner.id as ShieldId;
          const rKey = getRiskItemKey('shield', shId);
          const alreadyOwned = !!next.unlockedShields?.[shId];
          const wasHalf = !!next.halfPowerItems?.[rKey];
          const nextHalf = { ...(next.halfPowerItems || {}) };
          if (!isHalf) {
            delete nextHalf[rKey];
          } else if (!alreadyOwned) {
            nextHalf[rKey] = true;
          }
          if (alreadyOwned && !isHalf && !wasHalf) {
            next.coins = (next.coins || 0) + 12000;
            summaryText = `3 Ô TRÙNG · ${winner.label} (ĐÃ CÓ → +12,000 XU)`;
            detailText = 'Bạn đã sở hữu khiên này nguyên bản, quy đổi thành 12,000 Xu!';
          } else {
            next = {
              ...next,
              unlockedShields: { ...next.unlockedShields, [shId]: true },
              halfPowerItems: nextHalf,
            };
            summaryText = isHalf ? `2 Ô TRÙNG · ${winner.label} (-50% SỨC MẠNH)` : `3 Ô TRÚNG LỚN · ${winner.label}!`;
            detailText = isHalf
              ? 'Mở khóa khiên ở mức -50% sức mạnh (có thể quay lại 3 ô để phục hồi 100%).'
              : 'Mở khóa trọn vẹn khiên với 100% sức mạnh!';
          }
        } else if (winner.kind === 'vehicle') {
          const vId = winner.id as VehicleId;
          const rKey = getRiskItemKey('vehicle', vId);
          const alreadyOwned = !!next.unlockedVehicles?.[vId];
          const wasHalf = !!next.halfPowerItems?.[rKey];
          const nextHalf = { ...(next.halfPowerItems || {}) };
          if (!isHalf) {
            delete nextHalf[rKey];
          } else if (!alreadyOwned) {
            nextHalf[rKey] = true;
          }
          if (alreadyOwned && !isHalf && !wasHalf) {
            next.coins = (next.coins || 0) + 18000;
            summaryText = `3 Ô TRÙNG · ${winner.label} (ĐÃ CÓ → +18,000 XU)`;
            detailText = 'Bạn đã sở hữu chiến xa này nguyên bản, quy đổi thành 18,000 Xu!';
          } else {
            next = {
              ...next,
              unlockedVehicles: { ...next.unlockedVehicles, [vId]: true },
              halfPowerItems: nextHalf,
            };
            summaryText = isHalf ? `2 Ô TRÙNG · ${winner.label} (-50% SỨC MẠNH)` : `3 Ô TRÚNG LỚN · ${winner.label}!`;
            detailText = isHalf
              ? 'Mở khóa xe ở mức -50% sức mạnh (do quay vào 2 ô).'
              : 'Mở khóa chiến xa hoàn chỉnh 100% sức mạnh!';
          }
        } else if (winner.kind === 'attachment') {
          const aId = winner.id as VehicleAttachmentId;
          const rKey = getRiskItemKey('attachment', aId);
          const alreadyOwned = !!next.unlockedAttachments?.[aId];
          const wasHalf = !!next.halfPowerItems?.[rKey];
          const nextHalf = { ...(next.halfPowerItems || {}) };
          if (!isHalf) {
            delete nextHalf[rKey];
          } else if (!alreadyOwned) {
            nextHalf[rKey] = true;
          }
          if (alreadyOwned && !isHalf && !wasHalf) {
            next.coins = (next.coins || 0) + 10000;
            summaryText = `3 Ô TRÙNG · ${winner.label} (ĐÃ CÓ → +10,000 XU)`;
            detailText = 'Bạn đã sở hữu phụ kiện này nguyên bản, quy đổi thành 10,000 Xu!';
          } else {
            next = {
              ...next,
              unlockedAttachments: { ...next.unlockedAttachments, [aId]: true },
              halfPowerItems: nextHalf,
            };
            summaryText = isHalf ? `2 Ô TRÙNG · ${winner.label} (-50% SỨC MẠNH)` : `3 Ô TRÚNG LỚN · ${winner.label}!`;
            detailText = isHalf
              ? 'Mở khóa phụ kiện xe ở mức -50% sát thương!'
              : 'Mở khóa phụ kiện xe đầy đủ 100% uy lực!';
          }
        } else if (winner.kind === 'skin' && winner.skinCfg) {
          const sk = winner.skinCfg;
          if (next.unlockedSkins?.[sk.id]) {
            next.diamonds = (next.diamonds || 0) + 120;
            summaryText = `SKIN TRÙNG (${sk.name}) → +120 KIM CƯƠNG!`;
            detailText = 'Bạn đã có skin siêu hiếm này trước đó nên được hoàn 120 Kim Cương!';
          } else {
            unlockedSkinId = sk.id;
            next = {
              ...next,
              unlockedSkins: { ...(next.unlockedSkins || {}), [sk.id]: true },
              equippedSkins: { ...(next.equippedSkins || {}), [sk.heroId]: sk.id },
            };
            summaryText = `SIÊU PHẨM JACKPOT · SKIN ${sk.name.toUpperCase()}!`;
            detailText = `Mở khóa Skin ${sk.rarityLabel} cho ${getHeroById(sk.heroId).name} và đã tự động trang bị!`;
          }
        }
        return next;
      });

      if (matchCount === 3) {
        audioEngine.gachaWin(true);
      } else if (matchCount === 2) {
        audioEngine.gachaWin(false);
      } else {
        audioEngine.uiError();
      }

      setLastResult({
        matchCount,
        reels: finalReels,
        winner,
        summaryText,
        detailText,
        isHalfPower: isHalf,
        unlockedSkinId,
      });
    }, 1680);

    timersRef.current.push(t1, t2, t3);
  };

  const getItemHalfBadge = (kind: RiskForgeItemKind, id: string) => !!state.halfPowerItems?.[getRiskItemKey(kind, id)];
  void getItemHalfBadge;

  return (
    <div className="fixed inset-0 z-50 bg-black/82 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-4xl max-h-[92vh] vip-glass-card border border-cyan-400/35 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#10171d]/90 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-amber-500/20 to-cyan-500/20 border border-amber-400/45">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="font-arcade text-base sm:text-lg font-bold text-white tracking-wide">
                MÁY GACHA 3 Ô MAY MẮN
              </h2>
              <p className="text-[11px] text-cyan-200/80 mt-0.5">
                3 ô trùng = Nhận 100% vật phẩm/Skin · 2 ô trùng = Nhận vật phẩm (-50% sức mạnh)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono-num tabular-nums">
            <div className="hud-glass px-2.5 py-1.5 combat-chamfer-sm border border-yellow-400/40 flex items-center gap-1.5 text-xs font-bold text-yellow-300">
              <Coins className="w-3.5 h-3.5" />
              <span>{(state.coins || 0).toLocaleString()}</span>
            </div>
            <div className="hud-glass px-2.5 py-1.5 combat-chamfer-sm border border-amber-400/40 flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <KeyRound className="w-3.5 h-3.5" />
              <span>{state.gachaKeys || 0} Chìa</span>
            </div>
            <div className="hud-glass px-2.5 py-1.5 combat-chamfer-sm border border-cyan-400/40 flex items-center gap-1.5 text-xs font-bold text-cyan-300">
              <Diamond className="w-3.5 h-3.5" />
              <span>{(state.diamonds || 0).toLocaleString()}</span>
            </div>
            <div className="hud-glass px-2.5 py-1.5 combat-chamfer-sm border border-white/15 text-xs font-bold text-white">
              Lượt: <span className={remainingToday > 0 ? 'text-emerald-300' : 'text-red-400'}>{usedToday}/{GACHA_DAILY_LIMIT}</span>
            </div>
            <button
              onClick={onClose}
              className="combat-btn min-h-[38px] min-w-[38px] p-2 bg-[#c92a2a] text-white flex items-center justify-center"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto custom-scroll p-4 sm:p-5 space-y-4">
          {/* Hero Luck Status Strip */}
          {heroLuck.luckPercent > 0 && (
            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#14231b] border border-[#51cf66]/40 text-xs">
              <span className="font-bold flex items-center gap-1.5" style={{ color: heroLuck.color }}>
                <span>✨</span>
                <span>VẬN MAY TƯỚNG ({heroLuck.tierName.toUpperCase()}): +{heroLuck.luckPercent}% Rơi Đồ &amp; Tỷ Lệ Trúng VIP</span>
              </span>
              <span className="font-mono-num text-[11px] text-[#8ce99a] font-bold">
                +{Math.round(heroLuck.gachaLuckBonus * 100)}% Tỷ lệ 3 ô
              </span>
            </div>
          )}

          {/* 3-Reel Slot Machine Frame */}
          <div className="pixel-panel-soft border border-amber-400/35 p-4 bg-gradient-to-b from-[#17202b] to-[#0e1319]">
            <div className="grid grid-cols-3 gap-3">
              {[0, 1, 2].map((idx) => {
                const sym = reels[idx];
                const isMatchedHighlight =
                  !spinning &&
                  lastResult &&
                  lastResult.winner &&
                  sym.id === lastResult.winner.id;

                return (
                  <div
                    key={idx}
                    className={`rounded-xl border p-3 flex flex-col items-center justify-between min-h-[156px] transition-all ${
                      reelSpinning[idx]
                        ? 'border-cyan-400/75 bg-[#0b1017] animate-pulse'
                        : isMatchedHighlight
                        ? lastResult?.matchCount === 3
                          ? 'border-amber-400 bg-amber-500/15 shadow-[0_0_24px_rgba(255,212,59,0.3)]'
                          : 'border-cyan-400 bg-cyan-500/15 shadow-[0_0_18px_rgba(0,240,255,0.24)]'
                        : 'border-white/10 bg-[#0b1016]/90'
                    }`}
                  >
                    <span className="text-[10px] font-mono-num font-bold uppercase tracking-wider text-gray-400">
                      Ô SỐ {idx + 1}
                    </span>

                    <div className="my-2 flex items-center justify-center min-h-[76px]">
                      <SymbolVisual sym={sym} compact />
                    </div>

                    <div className="text-center w-full">
                      <div className="text-xs font-extrabold truncate" style={{ color: sym.color }}>
                        {sym.label}
                      </div>
                      <div className="text-[10px] text-gray-400 truncate">{sym.subLabel}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Spin Controls */}
            <div className="mt-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-white/10">
              <div className="text-xs text-gray-300 space-y-0.5">
                <div>
                  • Giết <b className="text-amber-300">1 Boss</b> rơi <b className="text-amber-300">1 Chìa Khóa Gacha</b> + Kim Cương.
                </div>
                <div>
                  • Có thể quay bằng <b className="text-amber-300">1 Chìa</b>, <b className="text-cyan-300">{GACHA_DIAMOND_COST} Kim Cương</b> hoặc{' '}
                  <b className="text-yellow-300">
                    {goldCostInfo.percent}% Xu đang có ({goldCostInfo.cost.toLocaleString()} Xu)
                  </b>{' '}
                  mỗi lượt.
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  onClick={() => handleSpin('gold')}
                  disabled={spinning || remainingToday <= 0 || !canPayGold}
                  className={`combat-btn min-h-[44px] px-4 py-2 font-arcade text-xs sm:text-sm font-bold tracking-wide flex items-center gap-1.5 whitespace-nowrap ${
                    !spinning && remainingToday > 0 && canPayGold
                      ? 'bg-gradient-to-r from-[#ffd43b] via-[#fab005] to-[#f08c00] text-[#111412] shadow-[0_0_20px_rgba(255,212,59,0.35)] hover:brightness-110'
                      : 'bg-[#2a312c] text-[#869689]'
                  }`}
                  title={`Tiêu hao ${goldCostInfo.percent}% lượng Xu hiện tại (tối thiểu 50 Xu)`}
                >
                  <Coins className="w-4 h-4 shrink-0" />
                  <span>
                    {spinning
                      ? 'ĐANG QUAY...'
                      : `QUAY ${goldCostInfo.percent}% (${goldCostInfo.cost.toLocaleString()} XU)`}
                  </span>
                </button>

                <button
                  onClick={() => handleSpin('diamond')}
                  disabled={spinning || remainingToday <= 0 || !canPayDiamond}
                  className={`combat-btn min-h-[44px] px-4 py-2 font-arcade text-xs sm:text-sm font-bold tracking-wide flex items-center gap-1.5 whitespace-nowrap ${
                    !spinning && remainingToday > 0 && canPayDiamond
                      ? 'bg-gradient-to-r from-[#22d3ee] to-[#0284c7] text-[#04141c] shadow-[0_0_20px_rgba(34,211,238,0.32)] hover:brightness-110'
                      : 'bg-[#2a312c] text-[#869689]'
                  }`}
                >
                  <Diamond className="w-4 h-4 shrink-0" />
                  <span>{spinning ? 'ĐANG QUAY...' : `QUAY ${GACHA_DIAMOND_COST} KC`}</span>
                </button>

                <button
                  onClick={() => handleSpin('key')}
                  disabled={spinning || remainingToday <= 0 || !canPayKey}
                  className={`combat-btn min-h-[44px] px-4 py-2 font-arcade text-xs sm:text-sm font-bold tracking-wide flex items-center gap-1.5 whitespace-nowrap ${
                    !spinning && remainingToday > 0 && canPayKey
                      ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white shadow-[0_0_22px_rgba(255,146,43,0.4)] hover:brightness-110'
                      : 'bg-[#2a312c] text-[#869689]'
                  }`}
                >
                  <KeyRound className="w-4 h-4 shrink-0" />
                  <span>
                    {spinning
                      ? 'ĐANG QUAY...'
                      : remainingToday <= 0
                      ? `HẾT LƯỢT (${GACHA_DAILY_LIMIT}/${GACHA_DAILY_LIMIT})`
                      : 'QUAY 1 CHÌA'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Result Banner */}
          {lastResult && (
            <div
              className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
                lastResult.matchCount === 3
                  ? 'bg-amber-500/15 border-amber-400 text-amber-100'
                  : lastResult.matchCount === 2
                  ? 'bg-cyan-500/15 border-cyan-400 text-cyan-100'
                  : 'bg-white/5 border-white/15 text-gray-300'
              }`}
            >
              <div>
                <div className="font-arcade font-bold text-sm tracking-wide">{lastResult.summaryText}</div>
                <div className="text-xs opacity-90 mt-0.5">{lastResult.detailText}</div>
              </div>
              {lastResult.matchCount > 0 && (
                <div className="px-3 py-1 rounded-lg bg-black/40 border border-white/15 text-xs font-mono-num font-bold shrink-0">
                  {lastResult.matchCount === 3 ? '100% SỨC MẠNH' : '-50% SỨC MẠNH'}
                </div>
              )}
            </div>
          )}

          {/* Exclusive Gacha Attack Wave Potion Shop */}
          <div className="pixel-panel-soft border border-emerald-400/45 bg-gradient-to-r from-[#0e2218] via-[#12261e] to-[#261116] p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(81,207,102,0.35)]">
                <FlaskConical className="w-6 h-6 text-emerald-300" />
              </div>
              <div>
                <div className="font-arcade text-xs sm:text-sm font-bold text-emerald-300 flex flex-wrap items-center gap-2">
                  <span>THUỐC ĐỢT TẤN CÔNG · CHỈ BÁN TẠI GACHA</span>
                  <span className="px-2 py-0.5 rounded bg-black/50 border border-emerald-400/40 text-amber-300 font-mono-num text-[11px]">
                    Đang có: {state.attackPotions || 0} lọ
                  </span>
                </div>
                <p className="text-[11px] text-emerald-100/85 mt-0.5">
                  Trong trận nhấn <b className="text-amber-300">[J]</b> để uống: phóng sóng xung kích tấn công mạnh &amp; triệu hồi{' '}
                  <b className="text-rose-300">20 quái hỗ trợ</b> bâu kín quanh quái thường và Boss suốt 38 giây!
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 font-mono-num">
              {[1, 5, 10].map((qty) => {
                const cost = qty * ATTACK_POTION_COST;
                const canBuy = (state.coins || 0) >= cost;
                return (
                  <button
                    key={qty}
                    onClick={() => {
                      if ((state.coins || 0) < cost) {
                        audioEngine.uiError();
                        return;
                      }
                      audioEngine.gachaWin(true);
                      onUpdateState((prev) => ({
                        ...prev,
                        coins: Math.max(0, prev.coins - cost),
                        attackPotions: (prev.attackPotions || 0) + qty,
                      }));
                    }}
                    disabled={!canBuy}
                    className={`combat-btn min-h-[40px] px-3 py-1.5 text-xs font-bold whitespace-nowrap ${
                      canBuy
                        ? 'bg-gradient-to-r from-[#2b8a3e] to-[#51cf66] text-[#07190e] hover:brightness-110'
                        : 'bg-[#2a312c] text-[#869689]'
                    }`}
                  >
                    +{qty} Lọ ({cost.toLocaleString()} Xu)
                  </button>
                );
              })}
            </div>
          </div>

          {/* Toggle Drop Rates & 35 Ornate Hero Skins Gallery */}
          <div className="pixel-panel-soft p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Info className="w-4 h-4 text-cyan-300 shrink-0" />
                <span>BỘ SƯU TẬP 35 SKIN VIP GACHA (5 SKIN / TƯỚNG · TƯỚNG CÀNG VIP TỶ LỆ CÀNG THẤP)</span>
              </div>
              <button
                onClick={() => setShowRates((v) => !v)}
                className="px-3 py-1.5 min-h-[34px] rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-cyan-200 cursor-pointer whitespace-nowrap"
              >
                {showRates ? 'Ẩn Bảng Tỷ Lệ' : 'Xem Bảng Tỷ Lệ'}
              </button>
            </div>

            {showRates && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                {skinRatesSummary.map(({ hero, heroTotalRate }) => (
                  <div key={hero.id} className="rounded-lg bg-black/30 border border-white/10 px-2.5 py-2">
                    <div className="font-bold text-amber-200 truncate">{hero.name}</div>
                    <div className="text-gray-300 font-mono-num tabular-nums">
                      Tỷ lệ Skin: <b className="text-cyan-300">{(heroTotalRate * 100).toFixed(3)}%</b>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Hero Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {HEROES.map((h) => {
                const heroSkins = HERO_SKINS.filter((s) => s.heroId === h.id);
                const ownedCnt = heroSkins.filter((s) => state.unlockedSkins?.[s.id]).length;
                return (
                  <button
                    key={h.id}
                    onClick={() => setInspectHeroId(h.id)}
                    className={`px-3 py-1.5 min-h-[34px] rounded-lg text-[11px] font-bold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                      inspectHeroId === h.id
                        ? 'bg-cyan-500/25 border-cyan-400 text-white'
                        : 'bg-white/5 border-white/10 text-gray-400 hover:text-white hover:border-white/25'
                    }`}
                  >
                    {h.name} ({ownedCnt}/{heroSkins.length})
                  </button>
                );
              })}
            </div>

            {/* Skins for Selected Hero */}
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {HERO_SKINS.filter((sk) => sk.heroId === inspectHeroId).map((sk) => {
                const unlocked = !!state.unlockedSkins?.[sk.id];
                const equipped = (state.equippedSkins?.[sk.heroId] || 'default') === sk.id;
                const totalW = HERO_SKINS.reduce((acc, s) => acc + s.dropWeight, 0);
                const exactPct = (0.32 * 0.055 * (sk.dropWeight / totalW) * 100).toFixed(3);
                return (
                  <div
                    key={sk.id}
                    className={`rounded-xl border p-2.5 flex flex-col items-center text-center transition ${
                      equipped
                        ? 'border-amber-400 bg-amber-500/12 shadow-[0_0_16px_rgba(255,212,59,0.18)]'
                        : unlocked
                        ? 'border-emerald-400/45 bg-emerald-500/10'
                        : 'border-white/10 bg-[#0d1217]/85'
                    }`}
                  >
                    <div className="text-[9.5px] font-mono-num font-bold px-1.5 py-0.5 rounded bg-black/50 mb-1.5 tabular-nums" style={{ color: sk.badgeColor }}>
                      {sk.rarityLabel} · {exactPct}%
                    </div>
                    <HeroPreviewCanvas heroId={sk.heroId} skinId={sk.id} dir="down" width={92} height={82} scale={2.05} />
                    <div className="text-[11px] font-bold text-white mt-1.5 leading-tight">{sk.name}</div>
                    <div className="text-[9.5px] font-mono-num text-emerald-300 font-bold mt-0.5 tabular-nums">
                      +{sk.hpBonus} HP · +{Math.round(sk.dmgPctBonus * 100)}% ST · +{sk.speedBonus} Tốc
                    </div>
                    <div className="text-[9.5px] font-bold text-[#ffd43b] mt-1 leading-tight">
                      ⚡ [G] {sk.skinSkill.name}
                    </div>
                    <div className="text-[9.5px] text-gray-300 mt-0.5 line-clamp-3 flex-1">{sk.skinSkill.activeSummary}</div>

                    {unlocked ? (
                      <button
                        onClick={() => {
                          audioEngine.uiClick();
                          onUpdateState((prev) => ({
                            ...prev,
                            equippedSkins: { ...(prev.equippedSkins || {}), [sk.heroId]: sk.id },
                          }));
                        }}
                        className={`mt-2 w-full py-1.5 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                          equipped ? 'bg-amber-400 text-black' : 'bg-emerald-500 text-black hover:bg-emerald-400'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                        {equipped ? 'ĐANG MẶC' : 'TRANG BỊ'}
                      </button>
                    ) : (
                      <div className="mt-2 w-full py-1.5 rounded-lg text-[10px] font-bold bg-white/5 text-gray-400 border border-white/10">
                        CHƯA MỞ (GACHA)
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
