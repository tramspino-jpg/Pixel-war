import React, { useEffect, useRef, useState } from 'react';
import { Coins, Sparkles, X } from 'lucide-react';
import { HEROES, VEHICLE_ATTACHMENTS, getHeroLuckBonus } from '../data/gameData';
import { PersistentState, VehicleAttachmentId } from '../types/game';
import { audioEngine } from '../utils/audio';

export interface MossyInGameReward {
  coins: number;
  skulls: number;
  fragments: number;
  healPct: number;
  shieldSec: number;
  dmgBoostSec: number;
  msg: string;
}

interface MossyChestModalProps {
  persist: PersistentState;
  inGame?: boolean;
  onUpdatePersist: (updater: (prev: PersistentState) => PersistentState) => void;
  onInGameReward?: (reward: MossyInGameReward) => void;
  onClose: () => void;
}

interface GachaDrop {
  id: string;
  rarity: 'Cơ Bản' | 'Hiếm' | 'Cực Hiếm VIP';
  rarityColor: string;
  title: string;
  summary: string;
  coins: number;
  skulls: number;
  fragments: number;
  darkSteel: number;
  healPct: number;
  shieldSec: number;
  dmgBoostSec: number;
  unlockAttachmentId?: VehicleAttachmentId;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface ClickFloat {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

function rollWeightedReward(persist: PersistentState): GachaDrop {
  const heroStars = persist.heroStars?.[persist.selectedHeroId] || 0;
  const heroCfg = HEROES.find((h) => h.id === persist.selectedHeroId);
  const heroLuck = getHeroLuckBonus(persist.selectedHeroId, heroStars, heroCfg?.unlockCost);
  const luxScore = heroStars + (persist.equippedVehicleId !== 'buggy_scout' ? 2 : 0) + (persist.equippedGunId !== 'pistol_silver' ? 2 : 0);
  const vipBoost = Math.min(14, luxScore * 0.8 + (heroLuck.dropLuckMult - 1) * 4.5);
  const rewardMult = Math.min(2.4, 0.85 + heroLuck.dropLuckMult * 0.2);

  const lockedAtts = VEHICLE_ATTACHMENTS.filter((a) => !persist.unlockedAttachments?.[a.id]);

  // Weighted pool: common drops lower when using high-tier heroes, rare VIP drops boosted!
  const entries: Array<{ weight: number; make: () => GachaDrop }> = [
    {
      weight: Math.max(12, 34 - (heroLuck.dropLuckMult - 1) * 8),
      make: () => ({
        id: 'coins_common',
        rarity: 'Cơ Bản',
        rarityColor: '#ffd43b',
        title: 'Túi Xu Cổ Phủ Rêu',
        summary: `Nhận ngay ${Math.round(650 * rewardMult)} Xu vàng ròng để nâng cấp vũ khí và xe chiến đấu.`,
        coins: Math.round(650 * rewardMult),
        skulls: 0,
        fragments: 0,
        darkSteel: 0,
        healPct: 0.25,
        shieldSec: 0,
        dmgBoostSec: 0,
      }),
    },
    {
      weight: Math.max(10, 26 - (heroLuck.dropLuckMult - 1) * 6),
      make: () => ({
        id: 'heal_shield',
        rarity: 'Cơ Bản',
        rarityColor: '#69db7c',
        title: 'Bình Sinh Lực & Khiên Ngọc',
        summary: `Hồi 50% Máu, bật Khiên hộ thể 6 giây và nhận thêm ${Math.round(350 * rewardMult)} Xu.`,
        coins: Math.round(350 * rewardMult),
        skulls: 0,
        fragments: 0,
        darkSteel: 0,
        healPct: 0.5,
        shieldSec: 6,
        dmgBoostSec: 0,
      }),
    },
    {
      weight: 18 + heroLuck.dropLuckMult * 2.5,
      make: () => ({
        id: 'armor_frags',
        rarity: 'Cơ Bản',
        rarityColor: '#74c0fc',
        title: 'Hộp Mảnh Rèn Giáp Cổ',
        summary: `Nhận ${Math.round(4 * rewardMult)} Mảnh Rèn Giáp cùng ${Math.round(300 * rewardMult)} Xu cho Lò Rèn.`,
        coins: Math.round(300 * rewardMult),
        skulls: 0,
        fragments: Math.round(4 * rewardMult),
        darkSteel: 0,
        healPct: 0.2,
        shieldSec: 4,
        dmgBoostSec: 0,
      }),
    },
    {
      weight: 12 + vipBoost * 0.9,
      make: () => ({
        id: 'rage_skulls',
        rarity: 'Hiếm',
        rarityColor: '#ff8787',
        title: 'Ấn Ký Cuồng Nộ & Đầu Lâu',
        summary: `Tăng +50% Sát thương trong 15s, tặng ${Math.round(15 * rewardMult)} Đầu Lâu và ${Math.round(1200 * rewardMult)} Xu.`,
        coins: Math.round(1200 * rewardMult),
        skulls: Math.round(15 * rewardMult),
        fragments: Math.round(2 * rewardMult),
        darkSteel: 0,
        healPct: 0.4,
        shieldSec: 5,
        dmgBoostSec: 15,
      }),
    },
    {
      weight: 7 + vipBoost * 1.5,
      make: () => ({
        id: 'dark_steel_vip',
        rarity: 'Cực Hiếm VIP',
        rarityColor: '#cc5de8',
        title: 'Kho Báu Thép Bóng Tối VIP',
        summary: `Trúng độc đắc: +${Math.max(3, Math.round(3 * rewardMult))} Thép Bóng Tối, +${Math.round(6 * rewardMult)} Mảnh Rèn Giáp, ${Math.round(2500 * rewardMult)} Xu và Khiên 10s!`,
        coins: Math.round(2500 * rewardMult),
        skulls: Math.round(20 * rewardMult),
        fragments: Math.round(6 * rewardMult),
        darkSteel: Math.max(3, Math.round(3 * rewardMult)),
        healPct: 1,
        shieldSec: 10,
        dmgBoostSec: 18,
      }),
    },
    {
      weight: 3 + vipBoost * 1.2,
      make: () => {
        if (lockedAtts.length > 0) {
          const picked = lockedAtts[Math.floor(Math.random() * lockedAtts.length)];
          return {
            id: 'att_jackpot',
            rarity: 'Cực Hiếm VIP',
            rarityColor: '#00f0ff',
            title: `Cổ Vật Xe: ${picked.name}`,
            summary: `Mở khóa & trang bị miễn phí ${picked.name} lên xe, kèm ${Math.round(1800 * rewardMult)} Xu!`,
            coins: Math.round(1800 * rewardMult),
            skulls: Math.round(10 * rewardMult),
            fragments: Math.round(4 * rewardMult),
            darkSteel: 1,
            healPct: 1,
            shieldSec: 10,
            dmgBoostSec: 20,
            unlockAttachmentId: picked.id,
          };
        }
        return {
          id: 'mega_jackpot',
          rarity: 'Cực Hiếm VIP',
          rarityColor: '#ffe066',
          title: 'Rương Hoàng Kim Thần Thoại',
          summary: `Mưa kho báu cực hiếm: +${Math.round(4500 * rewardMult)} Xu, +${Math.max(4, Math.round(4 * rewardMult))} Thép Bóng Tối, +${Math.round(8 * rewardMult)} Mảnh Giáp!`,
          coins: Math.round(4500 * rewardMult),
          skulls: Math.round(35 * rewardMult),
          fragments: Math.round(8 * rewardMult),
          darkSteel: Math.max(4, Math.round(4 * rewardMult)),
          healPct: 1,
          shieldSec: 12,
          dmgBoostSec: 20,
        };
      },
    },
  ];

  const total = entries.reduce((sum, e) => sum + e.weight, 0);
  let roll = Math.random() * total;
  for (const e of entries) {
    roll -= e.weight;
    if (roll <= 0) return e.make();
  }
  return entries[0].make();
}

export const MossyChestModal: React.FC<MossyChestModalProps> = ({
  persist,
  inGame = false,
  onUpdatePersist,
  onInGameReward,
  onClose,
}) => {
  const MAX_CLICKS = 22;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [clicks, setClicks] = useState(0);
  const [clickCoins, setClickCoins] = useState(0);
  const [phase, setPhase] = useState<'clicking' | 'shattering' | 'revealed'>('clicking');
  const [reward, setReward] = useState<GachaDrop | null>(null);

  const stateRef = useRef({
    clicks: 0,
    phase: 'clicking' as 'clicking' | 'shattering' | 'revealed',
    shake: 0,
    shatterTimer: 0,
    t: 0,
    particles: [] as Particle[],
    floats: [] as ClickFloat[],
  });

  stateRef.current.clicks = clicks;
  stateRef.current.phase = phase;

  useEffect(() => {
    if (phase !== 'revealed') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, onClose]);

  const grantRewardToPlayer = (drop: GachaDrop) => {
    onUpdatePersist((prev) => {
      const nextUnlockedAtts = { ...(prev.unlockedAttachments || {}) };
      const nextEquippedAtts = { ...(prev.equippedAttachments || {}) };
      if (drop.unlockAttachmentId) {
        nextUnlockedAtts[drop.unlockAttachmentId] = true;
        nextEquippedAtts[drop.unlockAttachmentId] = true;
      }
      return {
        ...prev,
        coins: prev.coins + drop.coins,
        skulls: prev.skulls + drop.skulls,
        armorFragments: (prev.armorFragments || 0) + drop.fragments,
        darkSteel: (prev.darkSteel || 0) + drop.darkSteel,
        mossyChestsOpened: (prev.mossyChestsOpened || 0) + 1,
        unlockedAttachments: nextUnlockedAtts,
        equippedAttachments: nextEquippedAtts,
      };
    });
    if (inGame && onInGameReward) {
      onInGameReward({
        coins: drop.coins,
        skulls: drop.skulls,
        fragments: drop.fragments,
        healPct: drop.healPct,
        shieldSec: drop.shieldSec,
        dmgBoostSec: drop.dmgBoostSec,
        msg: `${drop.title}!`,
      });
    }
  };

  const handleChestClick = () => {
    if (phase !== 'clicking') return;
    const nextClicks = clicks + 1;
    const gain = 25 + Math.floor(Math.random() * 85);

    onUpdatePersist((prev) => ({ ...prev, coins: prev.coins + gain }));
    setClickCoins((c) => c + gain);
    setClicks(nextClicks);

    const st = stateRef.current;
    st.shake = Math.min(18, 5 + nextClicks * 0.6);

    const mossLeft = nextClicks < 9;
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 140;
      st.particles.push({
        x: 210 + (Math.random() - 0.5) * 60,
        y: 135 + (Math.random() - 0.5) * 38,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        size: 3 + Math.random() * 4,
        color: mossLeft && i % 2 === 0 ? '#51cf66' : i % 3 === 0 ? '#fff3bf' : '#ffd43b',
        life: 0.55,
        maxLife: 0.55,
      });
    }
    st.floats.push({
      x: 210 + (Math.random() - 0.5) * 80,
      y: 95 + (Math.random() - 0.5) * 20,
      text: `+${gain} Xu`,
      color: '#ffd43b',
      life: 0.75,
    });

    if (nextClicks >= MAX_CLICKS) {
      audioEngine.bossShieldSound();
      st.phase = 'shattering';
      st.shatterTimer = 2.35; // Prolonged dramatic crack-open eruption
      setPhase('shattering');
      const rolled = rollWeightedReward(persist);
      setReward(rolled);
      window.setTimeout(() => {
        audioEngine.gachaWin(rolled.rarity === 'Cực Hiếm VIP');
        grantRewardToPlayer(rolled);
        setPhase('revealed');
        for (let k = 0; k < 42; k++) {
          const a = (k * Math.PI * 2) / 42;
          const spd = 90 + Math.random() * 210;
          stateRef.current.particles.push({
            x: 210,
            y: 132,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            size: 4 + Math.random() * 5,
            color: k % 3 === 0 ? '#ffffff' : k % 2 === 0 ? rolled.rarityColor : '#ffd43b',
            life: 1.1,
            maxLife: 1.1,
          });
        }
      }, 2350);
    } else if (nextClicks >= 10) {
      audioEngine.spikeWall();
    } else {
      audioEngine.pickupExp();
    }
  };

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.008, (now - last) / 1000));
      last = now;
      const st = stateRef.current;
      st.t += dt;
      if (st.shake > 0) st.shake = Math.max(0, st.shake - dt * 26);
      if (st.phase === 'shattering') {
        st.shatterTimer = Math.max(0, st.shatterTimer - dt);
        st.shake = 6 + (1 - st.shatterTimer / 2.35) * 14;
      }

      for (let i = st.particles.length - 1; i >= 0; i--) {
        const p = st.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 210 * dt;
        p.life -= dt;
        if (p.life <= 0) st.particles.splice(i, 1);
      }
      for (let i = st.floats.length - 1; i >= 0; i--) {
        st.floats[i].y -= 32 * dt;
        st.floats[i].life -= dt;
        if (st.floats[i].life <= 0) st.floats.splice(i, 1);
      }

      ctx.clearRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#0e1511';
      ctx.fillRect(0, 0, c.width, c.height);

      const crackRatio = Math.min(1, st.clicks / MAX_CLICKS);
      const mossRatio = Math.max(0, 1 - st.clicks / 9);
      const shatterProg = st.phase === 'shattering' ? 1 - st.shatterTimer / 2.35 : st.phase === 'revealed' ? 1 : 0;

      // Ambient glow behind chest
      const glowAlpha = st.phase === 'revealed' ? 0.55 : 0.16 + crackRatio * 0.4 + shatterProg * 0.35;
      const grad = ctx.createRadialGradient(210, 134, 14, 210, 134, 155);
      grad.addColorStop(0, `rgba(255, 224, 102, ${glowAlpha.toFixed(2)})`);
      grad.addColorStop(0.55, `rgba(81, 207, 102, ${(glowAlpha * 0.55).toFixed(2)})`);
      grad.addColorStop(1, 'rgba(14, 21, 17, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, c.width, c.height);

      const ox = st.shake > 0 ? (Math.random() - 0.5) * st.shake : 0;
      const oy = st.shake > 0 ? (Math.random() - 0.5) * st.shake : 0;

      // Light rays shooting out of cracks!
      if (crackRatio >= 0.25 || st.phase !== 'clicking') {
        const rayCount = st.phase === 'shattering' ? 14 : Math.floor(3 + crackRatio * 8);
        const rayLen = 85 + crackRatio * 95 + shatterProg * 95;
        ctx.save();
        ctx.translate(210 + ox, 134 + oy);
        for (let r = 0; r < rayCount; r++) {
          const ang = (r * Math.PI * 2) / rayCount + st.t * (st.phase === 'shattering' ? 2.4 : 0.45);
          ctx.save();
          ctx.rotate(ang);
          ctx.fillStyle =
            r % 2 === 0
              ? `rgba(255, 243, 191, ${(0.22 + crackRatio * 0.36 + shatterProg * 0.35).toFixed(2)})`
              : `rgba(105, 219, 124, ${(0.18 + crackRatio * 0.26).toFixed(2)})`;
          ctx.beginPath();
          ctx.moveTo(0, -2);
          ctx.lineTo(rayLen, -10 - shatterProg * 12);
          ctx.lineTo(rayLen, 10 + shatterProg * 12);
          ctx.lineTo(0, 2);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      if (st.phase !== 'revealed') {
        ctx.save();
        ctx.translate(210 + ox, 134 + oy);

        // Chest Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.beginPath();
        ctx.ellipse(0, 48, 72, 16, 0, 0, Math.PI * 2);
        ctx.fill();

        // Ancient Chest Body
        ctx.fillStyle = '#4e3524';
        ctx.fillRect(-62, -28, 124, 72);
        ctx.strokeStyle = '#090d0a';
        ctx.lineWidth = 4;
        ctx.strokeRect(-62, -28, 124, 72);

        // Lid separating during shatter
        const lidLift = shatterProg * 18;
        ctx.fillStyle = '#6b472f';
        ctx.fillRect(-66, -44 - lidLift, 132, 24);
        ctx.strokeRect(-66, -44 - lidLift, 132, 24);

        // Gold Iron Trim
        ctx.fillStyle = '#d9a441';
        ctx.fillRect(-62, -26 - lidLift * 0.4, 124, 8);
        ctx.fillRect(-52, -44 - lidLift, 12, 86);
        ctx.fillRect(40, -44 - lidLift, 12, 86);

        // Lock Crystal
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(-10, -28 - lidLift * 0.5, 20, 20);
        ctx.strokeStyle = '#ffd43b';
        ctx.lineWidth = 2;
        ctx.strokeRect(-10, -28 - lidLift * 0.5, 20, 20);

        // Moss patches wearing off as player clicks!
        if (mossRatio > 0.05) {
          ctx.save();
          ctx.globalAlpha = mossRatio;
          ctx.fillStyle = '#2b8a3e';
          ctx.fillRect(-64, -46, 42, 16);
          ctx.fillRect(14, -42, 46, 18);
          ctx.fillRect(-56, 12, 38, 28);
          ctx.fillRect(12, 6, 44, 34);
          ctx.fillStyle = '#69db7c';
          ctx.fillRect(-56, -42, 24, 6);
          ctx.fillRect(22, -38, 22, 6);
          ctx.fillRect(20, 14, 18, 10);
          ctx.restore();
        }

        // Progressive Glowing Cracks across chest
        if (crackRatio > 0.1) {
          ctx.strokeStyle = crackRatio > 0.65 || st.phase === 'shattering' ? '#fff9db' : '#96f2d7';
          ctx.lineWidth = 2 + crackRatio * 3.5;
          ctx.beginPath();
          ctx.moveTo(-24, -18);
          ctx.lineTo(-8, 2);
          ctx.lineTo(-22, 24);
          if (crackRatio > 0.35) {
            ctx.moveTo(18, -20);
            ctx.lineTo(4, 6);
            ctx.lineTo(26, 30);
          }
          if (crackRatio > 0.6) {
            ctx.moveTo(-46, 4);
            ctx.lineTo(-10, 6);
            ctx.lineTo(14, -6);
            ctx.lineTo(48, 8);
          }
          ctx.stroke();
        }

        // Shatter flash shockwave
        if (st.phase === 'shattering') {
          ctx.strokeStyle = `rgba(255, 243, 191, ${Math.max(0, 1 - shatterProg * 0.7).toFixed(2)})`;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, 42 + shatterProg * 90, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.restore();
      }

      // Particles
      for (const p of st.particles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // Floating coin popups
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      for (const fl of st.floats) {
        ctx.fillStyle = '#090d0a';
        ctx.fillText(fl.text, fl.x + 1, fl.y + 1);
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, fl.x, fl.y);
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, []);

  const progressPct = Math.min(100, Math.round((clicks / MAX_CLICKS) * 100));

  return (
    <div className="fixed inset-0 bg-black/82 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-xl vip-glass-card p-5 sm:p-6 border border-[#51cf66]/45 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
          <div>
            <div className="text-[11px] font-mono-num uppercase tracking-widest text-[#69db7c]">
              KHO BÁU RỪNG SÂU
            </div>
            <h2 className="font-arcade text-xl sm:text-2xl font-bold text-[#96f2d7] mt-0.5">
              Rương Cổ Bám Rong Rêu
            </h2>
            <p className="text-xs sm:text-sm text-[#c4d9c9] mt-1">
              {phase === 'clicking'
                ? 'Ấn liên tục vào rương để cạo sạch rong rêu, nứt vỏ nhận Xu và mở Gacha ngẫu nhiên!'
                : phase === 'shattering'
                ? 'Ánh sáng cổ đại đang bùng nổ từ các vết nứt...'
                : 'Rương cổ đã vỡ tung! Nhận phần thưởng và thoát ra.'}
            </p>
          </div>
          {phase === 'revealed' && (
            <button
              onClick={onClose}
              className="pixel-btn min-h-[38px] min-w-[38px] p-2 bg-[#c92a2a] text-white flex items-center justify-center shrink-0"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div
          onClick={handleChestClick}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              handleChestClick();
            }
          }}
          className={`relative rounded-xl border border-white/10 bg-[#0b120e] overflow-hidden select-none shadow-inner ${
            phase === 'clicking' ? 'cursor-pointer active:scale-[0.99] transition-transform' : ''
          }`}
        >
          <canvas ref={canvasRef} width={420} height={250} className="pixel-canvas w-full h-56 sm:h-64 block" />

          {phase === 'revealed' && reward && (
            <div className="absolute inset-0 bg-[#0c130f]/94 backdrop-blur-xs p-5 flex flex-col items-center justify-center text-center gap-3">
              <div className="text-xs font-mono-num font-bold tracking-wide px-2.5 py-1 rounded-md bg-white/5 border border-white/10" style={{ color: reward.rarityColor }}>
                {reward.rarity} · Tổng +{clickCoins + reward.coins} Xu
              </div>
              <h3 className="font-arcade text-xl sm:text-2xl font-bold text-white">{reward.title}</h3>
              <p className="text-sm text-[#d9e8dc] max-w-md leading-relaxed">{reward.summary}</p>
            </div>
          )}
        </div>

        {/* Progress & Stats Row */}
        <div className="pixel-panel-soft p-3 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono-num tabular-nums">
            <span className="text-[#96f2d7] font-bold">
              Độ nứt rương: {progressPct}% ({clicks}/{MAX_CLICKS})
            </span>
            <span className="text-[#ffd43b] font-bold flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5" />
              Đã nhặt +{clickCoins} Xu
            </span>
          </div>
          <div className="w-full h-3 bg-[#0a0f0c] border border-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#2f9e44] via-[#69db7c] to-[#ffd43b] transition-all duration-100"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {phase === 'clicking' && (
            <button
              onClick={handleChestClick}
              className="pixel-btn min-h-[44px] flex-1 py-2.5 px-5 bg-gradient-to-r from-[#40c057] to-[#69db7c] text-[#09120c] font-arcade font-bold text-base flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>Đập Vỡ Rương (+Xu Mỗi Lần Ấn)</span>
            </button>
          )}
          {phase === 'shattering' && (
            <div className="w-full py-2.5 text-center font-arcade font-bold text-[#ffe066] text-base">
              Đang Khai Mở Rương Cổ...
            </div>
          )}
          {phase === 'revealed' && (
            <>
              {!inGame && (
                <button
                  onClick={() => {
                    audioEngine.uiClick();
                    setClicks(0);
                    setClickCoins(0);
                    setReward(null);
                    setPhase('clicking');
                    stateRef.current.particles = [];
                    stateRef.current.floats = [];
                  }}
                  className="pixel-btn min-h-[44px] flex-1 py-2.5 px-4 bg-[#2b8a3e] text-white font-bold text-sm whitespace-nowrap"
                >
                  Đập Rương Tiếp
                </button>
              )}
              <button
                onClick={() => {
                  audioEngine.uiClick();
                  onClose();
                }}
                className="pixel-btn min-h-[44px] flex-1 py-2.5 px-5 bg-gradient-to-r from-[#ffd43b] to-[#fab005] text-[#111412] font-arcade font-bold text-base whitespace-nowrap"
              >
                Nhận Quà &amp; Thoát Ra
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
