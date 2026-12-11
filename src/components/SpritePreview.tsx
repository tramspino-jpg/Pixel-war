import React, { useEffect, useRef } from 'react';
import { BossVariant, EnemyArchetype, EnemyEntity, FacingDir, GunId, HeroId, VehicleId } from '../types/game';
import { drawEnemySprite, drawGunSprite, drawHeroSprite, drawVehicleSprite } from '../utils/sprites';

interface HeroPreviewProps {
  heroId: HeroId;
  stars?: number;
  dir?: FacingDir;
  scale?: number;
  width?: number;
  height?: number;
  className?: string;
}

export const HeroPreviewCanvas: React.FC<HeroPreviewProps> = ({
  heroId,
  stars = 0,
  dir = 'right',
  scale = 2.7,
  width = 116,
  height = 104,
  className = '',
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    let t = 0;
    let raf = 0;
    const facingX = dir === 'left' ? -1 : 1;

    const render = () => {
      t += 0.04;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.imageSmoothingEnabled = false;

      const grad = ctx.createRadialGradient(c.width / 2, c.height / 2, 6, c.width / 2, c.height / 2, 48);
      grad.addColorStop(0, stars >= 4 ? 'rgba(255, 212, 59, 0.25)' : 'rgba(255, 255, 255, 0.16)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, c.width, c.height);

      const bob = Math.sin(t * 2.2) * 1.1;
      drawHeroSprite(ctx, heroId, c.width / 2 + 2, c.height / 2 + 5, scale, bob, facingX, false, t, stars, dir);
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [heroId, stars, dir, scale]);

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

    let t = 0;
    let raf = 0;
    const isBoss = archetype === 'boss';

    const render = () => {
      t += 0.045;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.imageSmoothingEnabled = false;

      const dummy: EnemyEntity = {
        id: 1,
        x: c.width / 2,
        y: c.height / 2 + (isBoss ? 4 : 2),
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
        ctx.translate(c.width / 2, c.height / 2);
        ctx.scale(0.84, 0.84);
        ctx.translate(-c.width / 2, -c.height / 2);
      }
      drawEnemySprite(ctx, dummy, t);
      ctx.restore();

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [archetype, bossVariant]);

  return <canvas ref={ref} width={width} height={height} className="pixel-canvas" style={{ width, height }} />;
};

interface GunPreviewProps {
  gunId: GunId;
  stars?: number;
  scale?: number;
  width?: number;
  height?: number;
}

export const GunPreviewCanvas: React.FC<GunPreviewProps> = ({
  gunId,
  stars = 0,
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
    let t = 0;
    let raf = 0;

    const render = () => {
      t += 0.05;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.imageSmoothingEnabled = false;
      if (stars >= 1) {
        const grad = ctx.createRadialGradient(c.width / 2, c.height / 2, 4, c.width / 2, c.height / 2, 52);
        grad.addColorStop(
          0,
          stars >= 3
            ? 'rgba(255, 212, 59, 0.25)'
            : stars >= 2
            ? 'rgba(177, 151, 252, 0.22)'
            : 'rgba(116, 192, 252, 0.18)'
        );
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, c.width, c.height);
      }
      drawGunSprite(ctx, gunId, c.width / 2 - (stars >= 1 ? 3 : 0), c.height / 2 + 2, scale, 0, t, stars);
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [gunId, stars, scale]);

  return <canvas ref={ref} width={width} height={height} className="pixel-canvas" style={{ width, height }} />;
};

interface VehiclePreviewProps {
  vehicleId: VehicleId;
  stars?: number;
  dir?: FacingDir;
  mountedGunId?: GunId;
  mountedGunStars?: number;
  scale?: number;
  width?: number;
  height?: number;
}

export const VehiclePreviewCanvas: React.FC<VehiclePreviewProps> = ({
  vehicleId,
  stars = 0,
  dir = 'right',
  mountedGunId,
  mountedGunStars = 0,
  scale = 3.2,
  width = 164,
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
    const facingX = dir === 'left' ? -1 : 1;

    const render = () => {
      t += 0.05;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.imageSmoothingEnabled = false;
      drawVehicleSprite(ctx, vehicleId, c.width / 2, c.height / 2 + 10, scale, facingX, t * 2, dir, stars);
      if (mountedGunId) {
        const gx = dir === 'left' ? c.width / 2 - 22 : dir === 'down' || dir === 'up' ? c.width / 2 + 12 : c.width / 2 + 22;
        const gy = dir === 'down' ? c.height / 2 - 2 : dir === 'up' ? c.height / 2 - 12 : c.height / 2 - 8;
        ctx.save();
        ctx.translate(gx, gy);
        if (facingX < 0) ctx.scale(-1, 1);
        drawGunSprite(ctx, mountedGunId, 0, 0, 1.7, 0, t, mountedGunStars);
        ctx.restore();
      }
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [vehicleId, stars, dir, mountedGunId, mountedGunStars, scale]);

  return <canvas ref={ref} width={width} height={height} className="pixel-canvas" style={{ width, height }} />;
};

interface LoadoutComboPreviewProps {
  heroId: HeroId;
  stars?: number;
  vehicleId: VehicleId;
  vehicleStars?: number;
  gunId: GunId;
  gunStars?: number;
  dir?: FacingDir;
}

export const LoadoutComboPreview: React.FC<LoadoutComboPreviewProps> = ({
  heroId,
  stars = 0,
  vehicleId,
  vehicleStars = 0,
  gunId,
  gunStars = 0,
  dir = 'right',
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    let frame = 0;
    let raf = 0;
    const facingX = dir === 'left' ? -1 : 1;

    const draw = () => {
      frame += 0.08;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.imageSmoothingEnabled = false;
      const bob = Math.sin(frame * 1.8) * 1.2;

      if (dir === 'down') {
        drawHeroSprite(ctx, heroId, c.width / 2, c.height / 2 - 10, 2.5, bob, 1, true, frame, stars, 'down');
        drawVehicleSprite(ctx, vehicleId, c.width / 2, c.height / 2 + 18, 2.85, 1, frame, 'down', vehicleStars);
        ctx.save();
        ctx.translate(c.width / 2 + 8, c.height / 2 + 12 + bob * 0.4);
        ctx.rotate(Math.PI * 0.2);
        drawGunSprite(ctx, gunId, 0, 0, 1.7, 0, frame, gunStars);
        ctx.restore();
      } else if (dir === 'up') {
        ctx.save();
        ctx.translate(c.width / 2 + 8, c.height / 2 - 4 + bob * 0.4);
        ctx.rotate(-Math.PI * 0.35);
        drawGunSprite(ctx, gunId, 0, 0, 1.65, 0, frame, gunStars);
        ctx.restore();
        drawHeroSprite(ctx, heroId, c.width / 2, c.height / 2 - 8, 2.5, bob, 1, true, frame, stars, 'up');
        drawVehicleSprite(ctx, vehicleId, c.width / 2, c.height / 2 + 18, 2.85, 1, frame, 'up', vehicleStars);
      } else {
        drawHeroSprite(ctx, heroId, c.width / 2 - facingX * 3, c.height / 2 - 6, 2.55, bob, facingX, true, frame, stars, dir);
        drawVehicleSprite(ctx, vehicleId, c.width / 2, c.height / 2 + 20, 2.85, facingX, frame, dir, vehicleStars);
        ctx.save();
        ctx.translate(c.width / 2 + facingX * 24, c.height / 2 + 4 + bob * 0.5);
        if (facingX < 0) ctx.scale(-1, 1);
        drawGunSprite(ctx, gunId, 0, 0, 1.75, 0, frame, gunStars);
        ctx.restore();
      }
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [heroId, stars, vehicleId, vehicleStars, gunId, gunStars, dir]);

  return <canvas ref={ref} width={204} height={124} className="pixel-canvas mx-auto" style={{ width: 204, height: 124 }} />;
};
