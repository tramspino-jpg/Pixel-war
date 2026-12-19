import React, { useEffect, useRef } from 'react';
import {
  BiomeId,
  BossArmorId,
  BossVariant,
  EnemyArchetype,
  EnemyEntity,
  FacingDir,
  GunId,
  HeroArmorPieceSlot,
  HeroId,
  LevelSkillConfig,
  ShieldId,
  VehicleArmorPlateSlot,
  VehicleAuxGunId,
  VehicleId,
  WeaponStance,
} from '../types/game';
import {
  drawEnemySprite,
  drawEquippedWingSprite,
  drawGunSprite,
  drawHeldSwordSprite,
  drawHeroSprite,
  drawShieldSprite,
  drawVehicleArmorPlatesOverlay,
  drawVehicleAttachmentsOverlay,
  drawVehicleAuxTurret,
  drawVehicleSprite,
  drawWorldBackground,
} from '../utils/sprites';

interface HeroPreviewProps {
  heroId: HeroId;
  stars?: number;
  dir?: FacingDir;
  scale?: number;
  width?: number;
  height?: number;
  className?: string;
  darkWings?: boolean;
  darkAura?: boolean;
  armorId?: BossArmorId;
  forgeLv?: number;
  skinId?: string;
  wingId?: string;
  equippedHeroArmorPieces?: Partial<Record<HeroArmorPieceSlot, boolean>>;
}

export const HeroPreviewCanvas: React.FC<HeroPreviewProps> = ({
  heroId,
  stars = 0,
  dir = 'right',
  scale = 2.7,
  width = 116,
  height = 104,
  className = '',
  darkWings = false,
  darkAura = false,
  armorId = 'none',
  forgeLv = 0,
  skinId = 'default',
  wingId,
  equippedHeroArmorPieces,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const armorPiecesKey = equippedHeroArmorPieces
    ? Object.keys(equippedHeroArmorPieces).filter((k) => equippedHeroArmorPieces[k as HeroArmorPieceSlot]).sort().join(',')
    : '';
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);

    let t = 0;
    let raf = 0;
    const facingX = dir === 'left' ? -1 : 1;

    const render = () => {
      t += 0.04;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = false;

      const grad = ctx.createRadialGradient(width / 2, height / 2, 6, width / 2, height / 2, 48);
      grad.addColorStop(
        0,
        forgeLv > 0
          ? 'rgba(255, 42, 75, 0.28)'
          : stars >= 4
          ? 'rgba(255, 212, 59, 0.25)'
          : 'rgba(255, 255, 255, 0.16)'
      );
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      const bob = Math.sin(t * 2.2) * 1.1;
      if (wingId && wingId !== 'none') {
        drawEquippedWingSprite(ctx, wingId, width / 2 + 2, height / 2 - 4 + bob, scale * 0.36, t, facingX < 0 ? -1 : 1);
      }
      drawHeroSprite(
        ctx,
        heroId,
        width / 2 + 2,
        height / 2 + 5,
        scale,
        bob,
        facingX,
        false,
        t,
        stars,
        dir,
        darkWings,
        darkAura,
        armorId,
        forgeLv,
        skinId,
        equippedHeroArmorPieces
      );
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [heroId, stars, dir, scale, darkWings, darkAura, armorId, forgeLv, skinId, armorPiecesKey, width, height]);

  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      className={`pixel-canvas ${className}`}
      style={{ width, height }}
    />
  );
};

interface EnemyPreviewProps {
  archetype: EnemyArchetype;
  bossVariant?: BossVariant;
  width?: number;
  height?: number;
}

export const EnemyPreviewCanvas: React.FC<EnemyPreviewProps> = ({
  archetype,
  bossVariant,
  width = 104,
  height = 92,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
    let t = 0;
    let raf = 0;
    const isBoss = archetype === 'boss';

    const render = () => {
      t += 0.045;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = false;

      const dummy: EnemyEntity = {
        id: 1,
        x: width / 2,
        y: height / 2 + (isBoss ? 4 : 2),
        facingX: 1,
        radius: isBoss ? 22 : 14,
        hp: 100,
        maxHp: 100,
        speed: 0,
        dmg: 10,
        isBoss,
        bossVariant,
        telegraphTimer: 0,
        telegraphMax: 0.5,
        isBrute: archetype === 'brute' || archetype === 'golem_stone' || archetype === 'bomber_mob',
        archetype,
        skillCd: 1.5,
        expVal: 10,
        hitFlash: 0,
        animPhase: t * 2.5,
        poisonTimer: 0,
        poisonDps: 0,
        stunTimer: 0,
        slowTimer: 0,
      };

      ctx.save();
      if (isBoss) {
        ctx.translate(width / 2, height / 2);
        ctx.scale(0.84, 0.84);
        ctx.translate(-width / 2, -height / 2);
      }
      drawEnemySprite(ctx, dummy, t);
      ctx.restore();

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [archetype, bossVariant, width, height]);

  return <canvas ref={ref} width={width} height={height} className="pixel-canvas" style={{ width, height }} />;
};

interface GunPreviewProps {
  gunId: GunId;
  skinId?: string;
  stars?: number;
  forgeLv?: number;
  scale?: number;
  width?: number;
  height?: number;
}

export const GunPreviewCanvas: React.FC<GunPreviewProps> = ({
  gunId,
  skinId = 'default',
  stars = 0,
  forgeLv = 0,
  scale = 3.2,
  width = 148,
  height = 72,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
    let t = 0;
    let raf = 0;

    const render = () => {
      t += 0.05;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = false;
      if (stars >= 1 || forgeLv > 0 || skinId !== 'default') {
        const grad = ctx.createRadialGradient(width / 2, height / 2, 4, width / 2, height / 2, 52);
        grad.addColorStop(
          0,
          forgeLv > 0
            ? 'rgba(255, 42, 75, 0.3)'
            : stars >= 3 || skinId.endsWith('_t3')
            ? 'rgba(255, 212, 59, 0.25)'
            : stars >= 2 || skinId.endsWith('_t2')
            ? 'rgba(0, 240, 255, 0.22)'
            : 'rgba(255, 107, 107, 0.2)'
        );
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }
      drawGunSprite(ctx, gunId, width / 2 - (stars >= 1 ? 3 : 0), height / 2 + 2, scale, 0, t, stars, forgeLv, skinId);
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [gunId, skinId, stars, forgeLv, scale, width, height]);

  return <canvas ref={ref} width={width} height={height} className="pixel-canvas" style={{ width, height }} />;
};

interface VehiclePreviewProps {
  vehicleId: VehicleId;
  skinId?: string;
  stars?: number;
  forgeLv?: number;
  dir?: FacingDir;
  mountedGunId?: GunId;
  mountedGunSkinId?: string;
  mountedGunStars?: number;
  slotGuns?: (GunId | 'none')[];
  slotGunStars?: Record<string, number>;
  slotGunSkins?: Record<string, string>;
  equippedAttachments?: Record<string, boolean>;
  equippedArmorPlates?: Partial<Record<VehicleArmorPlateSlot, boolean>>;
  auxGunId?: VehicleAuxGunId;
  scale?: number;
  width?: number;
  height?: number;
}

export const VehiclePreviewCanvas: React.FC<VehiclePreviewProps> = ({
  vehicleId,
  skinId = 'default',
  stars = 0,
  forgeLv = 0,
  dir = 'right',
  mountedGunId,
  mountedGunSkinId = 'default',
  mountedGunStars = 0,
  slotGuns,
  slotGunStars,
  slotGunSkins,
  equippedAttachments,
  equippedArmorPlates,
  auxGunId = 'none',
  scale = 3.2,
  width = 164,
  height = 88,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const slotKey = slotGuns ? slotGuns.join(',') : '';
  const slotSkinKey = slotGuns && slotGunSkins ? slotGuns.map((g) => (g !== 'none' ? slotGunSkins[g] || 'default' : 'none')).join(',') : '';
  const attKey = equippedAttachments
    ? Object.keys(equippedAttachments)
        .filter((k) => equippedAttachments[k])
        .sort()
        .join(',')
    : '';
  const plateKey = equippedArmorPlates
    ? Object.keys(equippedArmorPlates)
        .filter((k) => equippedArmorPlates[k as VehicleArmorPlateSlot])
        .sort()
        .join(',')
    : '';

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
    let t = 0;
    let raf = 0;
    const facingX = dir === 'left' ? -1 : 1;

    const render = () => {
      t += 0.05;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = false;
      const cx = width / 2;
      const cy = height / 2 + 10;

      if (attKey && equippedAttachments) {
        const attScale = Math.max(0.85, scale / 2.8);
        ctx.save();
        ctx.translate(cx, cy - 2);
        ctx.scale(attScale, attScale);
        drawVehicleAttachmentsOverlay(ctx, 0, 0, dir === 'left' ? Math.PI : 0, equippedAttachments, t * 2.4, t);
        ctx.restore();
      }

      drawVehicleSprite(ctx, vehicleId, cx, cy, scale, facingX, t * 2, dir, stars, false, forgeLv, skinId);
      if (plateKey && equippedArmorPlates) {
        drawVehicleArmorPlatesOverlay(ctx, vehicleId, cx, cy, scale, facingX, dir, equippedArmorPlates, t, skinId);
      }

      if (auxGunId && auxGunId !== 'none') {
        const ax = dir === 'down' || dir === 'up' ? cx : cx - facingX * (scale * 3.1);
        const ay = dir === 'up' ? cy - scale * 4.5 : cy - scale * 3.8;
        const turretAngle = dir === 'left' ? Math.PI : dir === 'up' ? -Math.PI / 2 : dir === 'down' ? Math.PI / 2 : 0;
        drawVehicleAuxTurret(ctx, auxGunId, ax, ay, Math.max(1.75, scale * 0.56), turretAngle, t);
      }

      if (slotGuns && slotGuns.length > 0) {
        const sGun = Math.max(1.25, scale * (slotGuns.length > 8 ? 0.36 : 0.44));
        const activeIndices = slotGuns.map((g, i) => (g !== 'none' ? i : -1)).filter((i) => i >= 0);
        const totalActive = activeIndices.length;
        activeIndices.forEach((origIdx, orderIdx) => {
          const gId = slotGuns[origIdx];
          if (gId === 'none') return;
          const angleSpread = totalActive <= 1 ? 0 : (orderIdx / Math.max(1, totalActive - 1)) * Math.PI * 2 - Math.PI / 2;
          const rx = Math.max(24, scale * (totalActive > 6 ? 12.5 : 8.5));
          const ry = Math.max(14, scale * (totalActive > 6 ? 6.8 : 4.8));
          const gx = dir === 'up' || dir === 'down'
            ? cx + (orderIdx - (totalActive - 1) / 2) * Math.min(20, (width - 28) / Math.max(1, totalActive))
            : cx + Math.cos(angleSpread) * rx;
          const gy = dir === 'up' || dir === 'down'
            ? cy - scale * 4.5 + (orderIdx % 2) * scale * 2.2
            : cy - scale * 1.5 + Math.sin(angleSpread) * ry;
          ctx.save();
          ctx.translate(gx, gy);
          if (facingX < 0 && dir !== 'up' && dir !== 'down') ctx.scale(-1, 1);
          drawGunSprite(ctx, gId as GunId, 0, 0, sGun, 0, t, slotGunStars?.[gId as GunId] || 0, 0, slotGunSkins?.[gId] || 'default');
          ctx.restore();
        });
      } else if (mountedGunId) {
        const gx = dir === 'left' ? cx - 22 : dir === 'down' || dir === 'up' ? cx + 12 : cx + 22;
        const gy = dir === 'down' ? height / 2 - 2 : dir === 'up' ? height / 2 - 12 : height / 2 - 8;
        ctx.save();
        ctx.translate(gx, gy);
        if (facingX < 0) ctx.scale(-1, 1);
        drawGunSprite(ctx, mountedGunId, 0, 0, 1.7, 0, t, mountedGunStars, 0, mountedGunSkinId);
        ctx.restore();
      }
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [vehicleId, skinId, stars, forgeLv, dir, mountedGunId, mountedGunSkinId, mountedGunStars, slotKey, slotSkinKey, attKey, plateKey, auxGunId, scale, width, height]);

  return <canvas ref={ref} width={width} height={height} className="pixel-canvas" style={{ width, height }} />;
};

interface ShieldPreviewProps {
  shieldId: ShieldId;
  skinId?: string;
  forgeLv?: number;
  scale?: number;
  width?: number;
  height?: number;
}

export const ShieldPreviewCanvas: React.FC<ShieldPreviewProps> = ({
  shieldId,
  skinId = 'default',
  forgeLv = 0,
  scale = 3.8,
  width = 96,
  height = 76,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
    let t = 0;
    let raf = 0;

    const render = () => {
      t += 0.05;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = false;
      if (shieldId === 'ass_dark' || forgeLv > 0 || skinId !== 'default') {
        const grad = ctx.createRadialGradient(width / 2, height / 2, 4, width / 2, height / 2, 36);
        grad.addColorStop(
          0,
          shieldId === 'ass_dark'
            ? 'rgba(255, 30, 60, 0.35)'
            : skinId.endsWith('_t3')
            ? 'rgba(255, 212, 59, 0.32)'
            : skinId.endsWith('_t2')
            ? 'rgba(0, 240, 255, 0.28)'
            : 'rgba(177, 92, 255, 0.28)'
        );
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }
      drawShieldSprite(ctx, shieldId, width / 2, height / 2, scale, t, forgeLv, skinId);
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [shieldId, skinId, forgeLv, scale, width, height]);

  return <canvas ref={ref} width={width} height={height} className="pixel-canvas" style={{ width, height }} />;
};

interface LoadoutComboPreviewProps {
  heroId: HeroId;
  stars?: number;
  skinId?: string;
  vehicleId: VehicleId;
  vehicleSkinId?: string;
  vehicleStars?: number;
  gunId: GunId | 'none';
  gunSkinId?: string;
  gunStars?: number;
  secondaryGunId?: GunId | 'none';
  secondaryGunSkinId?: string;
  secondaryGunStars?: number;
  auxGunId?: VehicleAuxGunId;
  shieldId?: ShieldId | 'none';
  shieldSkinId?: string;
  armorId?: BossArmorId;
  heroForgeLv?: number;
  gunForgeLv?: number;
  vehForgeLv?: number;
  shieldForgeLv?: number;
  dir?: FacingDir;
  darkWings?: boolean;
  darkAura?: boolean;
  equippedHeroArmorPieces?: Partial<Record<HeroArmorPieceSlot, boolean>>;
  equippedVehicleArmorPlates?: Partial<Record<VehicleArmorPlateSlot, boolean>>;
}

export const LoadoutComboPreview: React.FC<LoadoutComboPreviewProps> = ({
  heroId,
  stars = 0,
  skinId = 'default',
  vehicleId,
  vehicleSkinId = 'default',
  vehicleStars = 0,
  gunId,
  gunSkinId = 'default',
  gunStars = 0,
  secondaryGunId = 'none',
  secondaryGunSkinId = 'default',
  secondaryGunStars = 0,
  auxGunId = 'none',
  shieldId = 'none',
  shieldSkinId = 'default',
  armorId = 'none',
  heroForgeLv = 0,
  gunForgeLv = 0,
  vehForgeLv = 0,
  shieldForgeLv = 0,
  dir = 'right',
  darkWings = false,
  darkAura = false,
  equippedHeroArmorPieces,
  equippedVehicleArmorPlates,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const heroArmKey = equippedHeroArmorPieces
    ? Object.keys(equippedHeroArmorPieces).filter((k) => equippedHeroArmorPieces[k as HeroArmorPieceSlot]).sort().join(',')
    : '';
  const vehArmKey = equippedVehicleArmorPlates
    ? Object.keys(equippedVehicleArmorPlates).filter((k) => equippedVehicleArmorPlates[k as VehicleArmorPlateSlot]).sort().join(',')
    : '';

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const lw = 220;
    const lh = 124;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(lw * dpr);
    c.height = Math.round(lh * dpr);
    let frame = 0;
    let raf = 0;
    const facingX = dir === 'left' ? -1 : 1;

    const draw = () => {
      frame += 0.08;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, lw, lh);
      ctx.imageSmoothingEnabled = false;
      const bob = Math.sin(frame * 1.8) * 1.2;

      if (dir === 'down') {
        drawHeroSprite(
          ctx,
          heroId,
          lw / 2,
          lh / 2 - 10,
          2.5,
          bob,
          1,
          true,
          frame,
          stars,
          'down',
          darkWings,
          darkAura,
          armorId,
          heroForgeLv,
          skinId,
          equippedHeroArmorPieces
        );
        drawVehicleSprite(ctx, vehicleId, lw / 2, lh / 2 + 18, 2.85, 1, frame, 'down', vehicleStars, false, vehForgeLv, vehicleSkinId);
        if (vehArmKey && equippedVehicleArmorPlates) {
          drawVehicleArmorPlatesOverlay(ctx, vehicleId, lw / 2, lh / 2 + 18, 2.85, 1, 'down', equippedVehicleArmorPlates, frame, vehicleSkinId);
        }
        if (gunId && gunId !== 'none') {
          ctx.save();
          ctx.translate(lw / 2 + 10, lh / 2 + 12 + bob * 0.4);
          ctx.rotate(Math.PI * 0.2);
          drawGunSprite(ctx, gunId, 0, 0, 1.65, 0, frame, gunStars, gunForgeLv, gunSkinId);
          ctx.restore();
        }
        if (secondaryGunId && secondaryGunId !== 'none') {
          ctx.save();
          ctx.translate(lw / 2 - 12, lh / 2 + 10 + bob * 0.4);
          ctx.scale(-1, 1);
          ctx.rotate(Math.PI * 0.2);
          drawGunSprite(ctx, secondaryGunId, 0, 0, 1.55, 0, frame, secondaryGunStars, gunForgeLv, secondaryGunSkinId);
          ctx.restore();
        }
        if (shieldId && shieldId !== 'none') {
          drawShieldSprite(ctx, shieldId, lw / 2 - 22, lh / 2 + 2 + bob * 0.4, 1.65, frame, shieldForgeLv, shieldSkinId);
        }
      } else if (dir === 'up') {
        if (gunId && gunId !== 'none') {
          ctx.save();
          ctx.translate(lw / 2 + 10, lh / 2 - 4 + bob * 0.4);
          ctx.rotate(-Math.PI * 0.35);
          drawGunSprite(ctx, gunId, 0, 0, 1.6, 0, frame, gunStars, gunForgeLv, gunSkinId);
          ctx.restore();
        }
        if (secondaryGunId && secondaryGunId !== 'none') {
          ctx.save();
          ctx.translate(lw / 2 - 12, lh / 2 - 6 + bob * 0.4);
          ctx.scale(-1, 1);
          ctx.rotate(-Math.PI * 0.35);
          drawGunSprite(ctx, secondaryGunId, 0, 0, 1.5, 0, frame, secondaryGunStars, gunForgeLv, secondaryGunSkinId);
          ctx.restore();
        }
        drawHeroSprite(
          ctx,
          heroId,
          lw / 2,
          lh / 2 - 8,
          2.5,
          bob,
          1,
          true,
          frame,
          stars,
          'up',
          darkWings,
          darkAura,
          armorId,
          heroForgeLv,
          skinId,
          equippedHeroArmorPieces
        );
        drawVehicleSprite(ctx, vehicleId, lw / 2, lh / 2 + 18, 2.85, 1, frame, 'up', vehicleStars, false, vehForgeLv, vehicleSkinId);
        if (vehArmKey && equippedVehicleArmorPlates) {
          drawVehicleArmorPlatesOverlay(ctx, vehicleId, lw / 2, lh / 2 + 18, 2.85, 1, 'up', equippedVehicleArmorPlates, frame, vehicleSkinId);
        }
      } else {
        drawHeroSprite(
          ctx,
          heroId,
          lw / 2 - facingX * 3,
          lh / 2 - 6,
          2.55,
          bob,
          facingX,
          true,
          frame,
          stars,
          dir,
          darkWings,
          darkAura,
          armorId,
          heroForgeLv,
          skinId,
          equippedHeroArmorPieces
        );
        drawVehicleSprite(ctx, vehicleId, lw / 2, lh / 2 + 20, 2.85, facingX, frame, dir, vehicleStars, false, vehForgeLv, vehicleSkinId);
        if (vehArmKey && equippedVehicleArmorPlates) {
          drawVehicleArmorPlatesOverlay(ctx, vehicleId, lw / 2, lh / 2 + 20, 2.85, facingX, dir, equippedVehicleArmorPlates, frame, vehicleSkinId);
        }
        if (auxGunId && auxGunId !== 'none') {
          drawVehicleAuxTurret(
            ctx,
            auxGunId,
            lw / 2 - facingX * 10,
            lh / 2 + 10,
            1.7,
            facingX < 0 ? Math.PI : 0,
            frame
          );
        }
        if (secondaryGunId && secondaryGunId !== 'none') {
          ctx.save();
          ctx.translate(lw / 2 + facingX * 16, lh / 2 - 10 + bob * 0.5);
          if (facingX < 0) ctx.scale(-1, 1);
          drawGunSprite(ctx, secondaryGunId, 0, 0, 1.55, 0, frame, secondaryGunStars, gunForgeLv, secondaryGunSkinId);
          ctx.restore();
        }
        if (gunId && gunId !== 'none') {
          ctx.save();
          ctx.translate(lw / 2 + facingX * 24, lh / 2 + 4 + bob * 0.5);
          if (facingX < 0) ctx.scale(-1, 1);
          drawGunSprite(ctx, gunId, 0, 0, 1.75, 0, frame, gunStars, gunForgeLv, gunSkinId);
          ctx.restore();
        }
        if (shieldId && shieldId !== 'none') {
          drawShieldSprite(
            ctx,
            shieldId,
            lw / 2 - facingX * 24,
            lh / 2 - 4 + bob * 0.5,
            1.75,
            frame,
            shieldForgeLv,
            shieldSkinId
          );
        }
      }
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [
    heroId,
    stars,
    skinId,
    vehicleId,
    vehicleSkinId,
    vehicleStars,
    gunId,
    gunSkinId,
    gunStars,
    secondaryGunId,
    secondaryGunSkinId,
    secondaryGunStars,
    auxGunId,
    shieldId,
    shieldSkinId,
    armorId,
    heroForgeLv,
    gunForgeLv,
    vehForgeLv,
    shieldForgeLv,
    dir,
    darkWings,
    darkAura,
    heroArmKey,
    vehArmKey,
  ]);

  return <canvas ref={ref} width={220} height={124} className="pixel-canvas mx-auto" style={{ width: 220, height: 124 }} />;
};

export const BiomePreviewCanvas: React.FC<{ biomeId: BiomeId; width?: number; height?: number }> = ({
  biomeId,
  width = 240,
  height = 88,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    let t = 0;
    let raf = 0;

    const render = () => {
      t += 0.032;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.imageSmoothingEnabled = false;

      drawWorldBackground(ctx, t * 26, Math.sin(t * 0.6) * 20, c.width, c.height, t, 2, biomeId);

      const knight: EnemyEntity = {
        id: 1,
        x: c.width * 0.34,
        y: c.height * 0.56,
        facingX: 1,
        radius: 14,
        hp: 100,
        maxHp: 100,
        speed: 0,
        dmg: 10,
        isBoss: false,
        telegraphTimer: 0,
        telegraphMax: 0.5,
        isBrute: false,
        archetype: 'skeleton_knight',
        skillCd: 1.5,
        expVal: 10,
        hitFlash: 0,
        animPhase: t * 2.5,
        poisonTimer: 0,
        poisonDps: 0,
        stunTimer: 0,
        slowTimer: 0,
      };
      const warlock: EnemyEntity = {
        ...knight,
        id: 2,
        x: c.width * 0.68,
        y: c.height * 0.54,
        facingX: -1,
        archetype: 'necromancer_mob',
        animPhase: t * 2.5 + 1.4,
      };

      drawEnemySprite(ctx, knight, t, biomeId);
      drawEnemySprite(ctx, warlock, t, biomeId);

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [biomeId]);

  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      className="pixel-canvas w-full h-full object-cover rounded border border-black/50"
    />
  );
};

interface SimDmgNum {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export const SkillSimulatorCanvas: React.FC<{
  heroId: HeroId;
  skill: LevelSkillConfig;
  heroStars?: number;
  width?: number;
  height?: number;
}> = ({ heroId, skill, heroStars = 2, width = 540, height = 152 }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    let t = 0;
    let last = performance.now();
    let raf = 0;
    let mobHps = [100, 100, 100];
    let bossHp = 100;
    let hitFlashes = [0, 0, 0, 0];
    let lastPulse = -1;
    const dmgNums: SimDmgNum[] = [];

    const id = skill.id;
    const isPortal = id.includes('portal') || id.includes('black_hole') || id.includes('abyss_corruption');
    const isLaser = id.includes('laser') || id.includes('beam') || id.includes('omega') || id.includes('optic');
    const isBolt = id.includes('bolt') || id.includes('thunder') || id.includes('lightning') || id.includes('tesla');
    const isSlash =
      id.includes('blade') ||
      id.includes('slash') ||
      id.includes('sword') ||
      id.includes('scythe') ||
      id.includes('whirlwind') ||
      id.includes('mace') ||
      id.includes('hammer');
    const isShield =
      id.includes('shield') ||
      id.includes('aura') ||
      id.includes('resilience') ||
      id.includes('armor') ||
      id.includes('heal') ||
      id.includes('sanctuary') ||
      id.includes('mana');

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.008, (now - last) / 1000));
      last = now;
      t += dt;

      const phaseCycle = t % 7.6;
      const vsBoss = phaseCycle >= 3.8;
      const heroX = 96;
      const heroY = Math.round(height * 0.58);
      const col = skill.color || '#ffd43b';

      // Periodic simulated hit & damage popup
      const pulseIdx = Math.floor(t * 2.2);
      if (pulseIdx !== lastPulse) {
        lastPulse = pulseIdx;
        if (vsBoss) {
          bossHp = bossHp <= 18 ? 100 : bossHp - 18;
          hitFlashes[3] = 0.22;
          dmgNums.push({
            x: width - 118 + (Math.random() - 0.5) * 26,
            y: heroY - 38,
            text: `-${Math.round(380 + Math.random() * 440)}`,
            color: col,
            life: 0.75,
          });
        } else {
          for (let m = 0; m < 3; m++) {
            mobHps[m] = mobHps[m] <= 24 ? 100 : mobHps[m] - 26;
            hitFlashes[m] = 0.22;
          }
          const targetIdx = pulseIdx % 3;
          dmgNums.push({
            x: width - 165 + targetIdx * 52,
            y: heroY - 26,
            text: `-${Math.round(160 + Math.random() * 210)}`,
            color: col,
            life: 0.7,
          });
        }
      }

      for (let i = 0; i < hitFlashes.length; i++) {
        hitFlashes[i] = Math.max(0, hitFlashes[i] - dt);
      }
      for (let i = dmgNums.length - 1; i >= 0; i--) {
        dmgNums[i].y -= 24 * dt;
        dmgNums[i].life -= dt;
        if (dmgNums[i].life <= 0) dmgNums.splice(i, 1);
      }

      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = false;

      // Arena floor background
      ctx.fillStyle = '#121814';
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      for (let gx = (-(t * 26) % 28 + 28) % 28; gx < width; gx += 28) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      ctx.fillRect(0, heroY + 22, width, height - heroY - 22);

      // Draw Hero on left
      const bob = Math.sin(t * 7) * 1.5;
      drawHeroSprite(ctx, heroId, heroX, heroY - 4, 2.15, bob, 1, true, t, heroStars);

      // Draw Targets on right (alternating 3 Mobs vs 1 Boss)
      if (!vsBoss) {
        const archetypes: EnemyArchetype[] = ['zombie', 'skeleton_knight', 'necromancer_mob'];
        for (let m = 0; m < 3; m++) {
          const mx = width - 178 + m * 56;
          const my = heroY + (m === 1 ? -14 : 6) + Math.sin(t * 4 + m * 1.4) * 4;
          const mob: EnemyEntity = {
            id: m + 1,
            x: mx,
            y: my,
            facingX: -1,
            radius: 14,
            hp: mobHps[m],
            maxHp: 100,
            speed: 0,
            dmg: 5,
            isBoss: false,
            telegraphTimer: 0,
            telegraphMax: 0.5,
            isBrute: false,
            archetype: archetypes[m],
            skillCd: 2,
            expVal: 5,
            hitFlash: hitFlashes[m],
            animPhase: t * 5 + m,
            poisonTimer: 0,
            poisonDps: 0,
            stunTimer: 0,
            slowTimer: 0,
          };
          drawEnemySprite(ctx, mob, t);
          ctx.fillStyle = '#090c0a';
          ctx.fillRect(mx - 15, my - 26, 30, 4);
          ctx.fillStyle = '#ff6b6b';
          ctx.fillRect(mx - 14, my - 25, Math.max(0, (mobHps[m] / 100) * 28), 2);
        }
      } else {
        const bx = width - 118;
        const by = heroY - 4 + Math.sin(t * 3.2) * 3;
        const boss: EnemyEntity = {
          id: 99,
          x: bx,
          y: by,
          facingX: -1,
          radius: 26,
          hp: bossHp,
          maxHp: 100,
          speed: 0,
          dmg: 20,
          isBoss: true,
          bossVariant: 'void_emperor',
          bossName: 'BOSS',
          telegraphTimer: 0,
          telegraphMax: 1,
          isBrute: true,
          archetype: 'boss',
          skillCd: 3,
          expVal: 100,
          hitFlash: hitFlashes[3],
          animPhase: t * 4,
          poisonTimer: 0,
          poisonDps: 0,
          stunTimer: 0,
          slowTimer: 0,
        };
        drawEnemySprite(ctx, boss, t);
        ctx.fillStyle = '#090c0a';
        ctx.fillRect(bx - 36, by - 46, 72, 6);
        ctx.fillStyle = '#ff2a4b';
        ctx.fillRect(bx - 35, by - 45, Math.max(0, (bossHp / 100) * 70), 4);
      }

      // Draw Skill VFX between Hero and Targets
      const targetX = vsBoss ? width - 118 : width - 122;
      const targetY = heroY;
      ctx.save();
      if (isLaser) {
        const beamPulse = 0.65 + Math.sin(t * 18) * 0.35;
        ctx.globalAlpha = beamPulse;
        ctx.strokeStyle = col;
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(heroX + 18, heroY - 4);
        ctx.lineTo(targetX, targetY - 4);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(heroX + 18, heroY - 4);
        ctx.lineTo(targetX, targetY - 4);
        ctx.stroke();
      } else if (isBolt) {
        for (let b = 0; b < 3; b++) {
          ctx.strokeStyle = b === 0 ? '#ffffff' : col;
          ctx.lineWidth = b === 0 ? 2 : 3.5;
          ctx.beginPath();
          ctx.moveTo(heroX + 14, heroY - 6);
          const mid1x = heroX + 100 + Math.sin(t * 25 + b) * 14;
          const mid1y = heroY - 22 + Math.cos(t * 31 + b) * 20;
          const mid2x = heroX + 210 + Math.cos(t * 27 + b) * 18;
          const mid2y = heroY + 14 + Math.sin(t * 29 + b) * 18;
          ctx.lineTo(mid1x, mid1y);
          ctx.lineTo(mid2x, mid2y);
          ctx.lineTo(targetX + (b - 1) * 28, targetY - 4);
          ctx.stroke();
        }
      } else if (isPortal) {
        const px = heroX + 115;
        const py = heroY - 8;
        ctx.strokeStyle = col;
        ctx.lineWidth = 4;
        ctx.fillStyle = 'rgba(18, 6, 28, 0.72)';
        ctx.beginPath();
        ctx.ellipse(px, py, 20, 32, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        for (let k = 0; k < 4; k++) {
          const prog = ((t * 1.4 + k * 0.25) % 1);
          const ox = px + prog * (targetX - px);
          const oy = py + Math.sin(prog * 8 + k) * 16;
          ctx.fillStyle = k % 2 === 0 ? col : '#ffffff';
          ctx.beginPath();
          ctx.arc(ox, oy, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (isSlash) {
        const slashProg = (t * 2.5) % 1;
        for (let i = 0; i < 4; i++) {
          const oa = t * 5 + (i * Math.PI) / 2;
          const ox = heroX + Math.cos(oa) * 34;
          const oy = heroY + Math.sin(oa) * 24;
          ctx.fillStyle = col;
          ctx.fillRect(ox - 5, oy - 2, 10, 4);
        }
        const sx = heroX + 26 + slashProg * (targetX - heroX - 30);
        ctx.strokeStyle = col;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(sx, targetY - 4, 26, -1.1, 1.1);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, targetY - 4, 23, -0.9, 0.9);
        ctx.stroke();
      } else if (isShield) {
        if (id === 'u10_immortal_shadow_shield') {
          const ringR = 36 + Math.sin(t * 5) * 2.5;
          ctx.fillStyle = 'rgba(15, 6, 26, 0.72)';
          ctx.beginPath();
          ctx.arc(heroX, heroY - 2, ringR, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 3.5;
          ctx.stroke();
          ctx.strokeStyle = '#ff1e3c';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(heroX, heroY - 2, ringR - 5, t * 2.4, t * 2.4 + Math.PI * 1.45);
          ctx.stroke();
          const spikes = 12;
          for (let si = 0; si < spikes; si++) {
            const sa = t * 3.2 + (si * Math.PI * 2) / spikes;
            const sx = heroX + Math.cos(sa) * ringR;
            const sy = heroY - 2 + Math.sin(sa) * ringR;
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(sa + Math.PI / 2);
            ctx.fillStyle = si % 2 === 0 ? '#11071a' : '#ff1e3c';
            ctx.strokeStyle = '#e9d5ff';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(0, -13);
            ctx.lineTo(4.5, 2);
            ctx.lineTo(-4.5, 2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
          const waveProg = (t * 1.8) % 1;
          ctx.globalAlpha = 1 - waveProg;
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(heroX, heroY - 2, 34 + waveProg * (targetX - heroX), -0.65, 0.65);
          ctx.stroke();
        } else {
          const ringR = 34 + Math.sin(t * 6) * 4;
          ctx.strokeStyle = col;
          ctx.lineWidth = 3;
          ctx.fillStyle = `${col}22`;
          ctx.beginPath();
          ctx.arc(heroX, heroY - 2, ringR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          const waveProg = (t * 1.8) % 1;
          ctx.globalAlpha = 1 - waveProg;
          ctx.strokeStyle = col;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(heroX, heroY - 2, 30 + waveProg * (targetX - heroX), -0.65, 0.65);
          ctx.stroke();
        }
      } else {
        // Projectiles + meteor explosion burst
        for (let pIdx = 0; pIdx < 4; pIdx++) {
          const prog = ((t * 1.9 + pIdx * 0.25) % 1);
          const px = heroX + 20 + prog * (targetX - heroX - 24);
          const py = heroY - 6 + Math.sin(prog * Math.PI + pIdx) * 14 - (pIdx - 1.5) * 6;
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(px, py, 6.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(px, py, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        const impProg = (t * 2.2) % 1;
        ctx.globalAlpha = 1 - impProg;
        ctx.strokeStyle = col;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(targetX, targetY - 4, 12 + impProg * 42, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Damage numbers
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      for (const dn of dmgNums) {
        ctx.fillStyle = '#090b0a';
        ctx.fillText(dn.text, dn.x + 1, dn.y + 1);
        ctx.fillStyle = dn.color;
        ctx.fillText(dn.text, dn.x, dn.y);
      }

      // Target Mode caption inside canvas
      ctx.textAlign = 'left';
      ctx.font = 'bold 11px monospace';
      ctx.fillStyle = vsBoss ? '#ff8787' : '#8ce99a';
      ctx.fillText(vsBoss ? 'Mục tiêu thử: Boss' : 'Mục tiêu thử: Đàn Quái', 10, 18);

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [heroId, skill.id, skill.color, heroStars, width, height]);

  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      className="pixel-canvas w-full rounded border border-white/15 bg-[#121814]"
      style={{ height }}
    />
  );
};

interface HeroCloseUpProps {
  heroId: HeroId;
  stars?: number;
  skinId?: string;
  dir?: FacingDir;
  stance?: WeaponStance;
  gunId: GunId | 'none';
  gunSkinId?: string;
  gunStars?: number;
  secondaryGunId?: GunId | 'none';
  secondaryGunSkinId?: string;
  secondaryGunStars?: number;
  meleeId?: 'hero_blade' | GunId;
  meleeSkinId?: string;
  meleeStars?: number;
  shieldId?: ShieldId | 'none';
  shieldSkinId?: string;
  armorId?: BossArmorId;
  forgeLv?: number;
  gunForgeLv?: number;
  shieldForgeLv?: number;
  darkWings?: boolean;
  darkAura?: boolean;
  wingId?: string;
  equippedHeroArmorPieces?: Partial<Record<HeroArmorPieceSlot, boolean>>;
  width?: number;
  height?: number;
}

export const HeroCloseUpPreviewCanvas: React.FC<HeroCloseUpProps> = ({
  heroId,
  stars = 0,
  skinId = 'default',
  dir = 'down',
  stance = 'gun',
  gunId,
  gunSkinId = 'default',
  gunStars = 0,
  secondaryGunId = 'none',
  secondaryGunSkinId = 'default',
  secondaryGunStars = 0,
  meleeId = 'hero_blade',
  meleeSkinId = 'default',
  meleeStars = 0,
  shieldId = 'none',
  shieldSkinId = 'default',
  armorId = 'none',
  forgeLv = 0,
  gunForgeLv = 0,
  shieldForgeLv = 0,
  darkWings = false,
  darkAura = false,
  wingId,
  equippedHeroArmorPieces,
  width = 250,
  height = 225,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const armorKey = equippedHeroArmorPieces
    ? Object.keys(equippedHeroArmorPieces).filter((k) => equippedHeroArmorPieces[k as HeroArmorPieceSlot]).sort().join(',')
    : '';
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);

    let t = 0;
    let raf = 0;
    const facingX = dir === 'left' ? -1 : 1;

    const render = () => {
      t += 0.05;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = false;

      const cx = width / 2;
      const cy = height / 2 + 16;
      const bob = Math.sin(t * 2.4) * 2.5;

      // Pedestal spotlight floor
      ctx.save();
      ctx.fillStyle = heroId === 'abyss_sovereign' ? 'rgba(255, 30, 60, 0.16)' : 'rgba(255, 212, 59, 0.14)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 52, 74, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = heroId === 'abyss_sovereign' ? 'rgba(255, 42, 75, 0.5)' : 'rgba(255, 212, 59, 0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      const drawGearForeground = () => {
        if (stance === 'sword') {
          const swing = Math.sin(t * 2.2) * 0.25 - 0.35;
          ctx.save();
          ctx.translate(cx + facingX * 34, cy - 2 + bob * 0.5);
          if (facingX < 0) ctx.scale(-1, 1);
          ctx.rotate(swing);
          if (meleeId === 'hero_blade') {
            drawHeldSwordSprite(ctx, heroId, 0, 0, 3.2, 0, t, forgeLv);
          } else {
            drawGunSprite(ctx, meleeId, 4, 0, 2.75, 0, t, meleeStars, 0, meleeSkinId);
          }
          ctx.restore();

          if (shieldId && shieldId !== 'none') {
            drawShieldSprite(ctx, shieldId, cx - facingX * 38, cy + 4 + bob * 0.4, 2.7, t, shieldForgeLv, shieldSkinId);
          }
          return;
        }

        if (stance === 'shield' && shieldId && shieldId !== 'none') {
          drawShieldSprite(ctx, shieldId, cx + facingX * 34, cy + 2 + bob * 0.5, 3.3, t, shieldForgeLv, shieldSkinId);
          if (gunId && gunId !== 'none') {
            ctx.save();
            ctx.translate(cx - facingX * 26, cy + 6 + bob * 0.4);
            if (facingX < 0) ctx.scale(-1, 1);
            drawGunSprite(ctx, gunId, 0, 0, 2.15, -0.25, t, gunStars, gunForgeLv, gunSkinId);
            ctx.restore();
          }
          return;
        }

        // Gun stance (Primary + Secondary in two hands!)
        if (secondaryGunId && secondaryGunId !== 'none') {
          ctx.save();
          ctx.translate(cx - facingX * 34, cy - 2 + bob * 0.5);
          if (facingX > 0) ctx.scale(-1, 1);
          drawGunSprite(ctx, secondaryGunId, 6, 0, 2.45, 0, t, secondaryGunStars, 0, secondaryGunSkinId);
          ctx.restore();
        }
        if (gunId && gunId !== 'none') {
          ctx.save();
          ctx.translate(cx + facingX * 36, cy + 4 + bob * 0.5);
          if (facingX < 0) ctx.scale(-1, 1);
          drawGunSprite(ctx, gunId, 6, 0, 2.7, 0, t, gunStars, gunForgeLv, gunSkinId);
          ctx.restore();
        }

        if (shieldId && shieldId !== 'none') {
          drawShieldSprite(ctx, shieldId, cx - facingX * 42, cy + 16 + bob * 0.3, 2.2, t, shieldForgeLv, shieldSkinId);
        }
      };

      if (wingId && wingId !== 'none') {
        drawEquippedWingSprite(ctx, wingId, cx, cy - 10 + bob, 1.8, t, facingX < 0 ? -1 : 1);
      }

      if (dir === 'up') {
        drawGearForeground();
        drawHeroSprite(ctx, heroId, cx, cy, 4.7, bob, 1, true, t, stars, 'up', darkWings, darkAura, armorId, forgeLv, skinId, equippedHeroArmorPieces);
      } else {
        drawHeroSprite(
          ctx,
          heroId,
          cx,
          cy,
          4.7,
          bob,
          facingX,
          true,
          t,
          stars,
          dir,
          darkWings,
          darkAura,
          armorId,
          forgeLv,
          skinId,
          equippedHeroArmorPieces
        );
        drawGearForeground();
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [
    heroId,
    stars,
    skinId,
    dir,
    stance,
    gunId,
    gunSkinId,
    gunStars,
    secondaryGunId,
    secondaryGunSkinId,
    secondaryGunStars,
    meleeId,
    meleeSkinId,
    meleeStars,
    shieldId,
    shieldSkinId,
    armorId,
    forgeLv,
    gunForgeLv,
    shieldForgeLv,
    darkWings,
    darkAura,
    armorKey,
  ]);

  return <canvas ref={ref} width={width} height={height} className="pixel-canvas mx-auto" style={{ width, height }} />;
};

