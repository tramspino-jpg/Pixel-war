import React, { useEffect, useRef } from 'react';
import { audioEngine } from '../utils/audio';

type BurstShape = 'chrysanthemum' | 'ring' | 'star' | 'willow' | 'diamond';

interface FireworkRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  secondaryColor: string;
  shape: BurstShape;
  grand: boolean;
  trail: Array<{ x: number; y: number }>;
}

interface FireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  gravity: number;
  drag: number;
  twinkle: boolean;
  trail?: Array<{ x: number; y: number }>;
}

interface ShockFlash {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface PixelFireworksOverlayProps {
  /** 'boss_rush' launches a denser golden/crimson/rainbow barrage with stronger shake */
  variant?: 'boss_rush' | 'victory';
  /** Target element ref whose transform will receive damped screen shake */
  shakeTargetRef?: React.RefObject<HTMLElement | null>;
  /** Respect user screen-shake setting */
  shakeEnabled?: boolean;
  /** Respect user sound setting */
  soundEnabled?: boolean;
  /** Allow tapping/clicking on empty celebration area to launch an extra firework */
  interactive?: boolean;
  className?: string;
}

const BOSS_RUSH_PALETTES: Array<[string, string]> = [
  ['#ffd43b', '#ffffff'],
  ['#ff4d6d', '#ffe066'],
  ['#c084fc', '#ffd43b'],
  ['#38bdf8', '#fef08a'],
  ['#51cf66', '#ffe066'],
  ['#ff922b', '#fff3bf'],
];

const VICTORY_PALETTES: Array<[string, string]> = [
  ['#ffd43b', '#fff3bf'],
  ['#69db7c', '#ffffff'],
  ['#74c0fc', '#ffe066'],
  ['#e599f7', '#ffffff'],
  ['#ff922b', '#ffe066'],
];

const SHAPES: BurstShape[] = ['chrysanthemum', 'ring', 'star', 'willow', 'diamond'];
const MAX_SPARKS = 680;
const PIXEL_GRID_SCALE = 3; // Each logical pixel draws as 3x3 CSS pixels for crisp retro look

export const PixelFireworksOverlay: React.FC<PixelFireworksOverlayProps> = ({
  variant = 'victory',
  shakeTargetRef,
  shakeEnabled = true,
  soundEnabled = true,
  interactive = true,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shakeRef = useRef(0);
  const spawnAtRef = useRef<((clientX: number, clientY: number) => void) | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    if (prefersReducedMotion) return;

    const isBossRush = variant === 'boss_rush';
    const palettes = isBossRush ? BOSS_RUSH_PALETTES : VICTORY_PALETTES;

    let viewW = 1;
    let viewH = 1;
    const resize = () => {
      const parent = canvas.parentElement;
      const w = Math.max(160, parent ? parent.clientWidth : window.innerWidth);
      const h = Math.max(160, parent ? parent.clientHeight : window.innerHeight);
      viewW = Math.max(120, Math.floor(w / PIXEL_GRID_SCALE));
      viewH = Math.max(90, Math.floor(h / PIXEL_GRID_SCALE));
      canvas.width = viewW;
      canvas.height = viewH;
      ctx.imageSmoothingEnabled = false;
    };
    resize();
    window.addEventListener('resize', resize);

    const rockets: FireworkRocket[] = [];
    const sparks: FireworkSpark[] = [];
    const flashes: ShockFlash[] = [];
    let skyFlashAlpha = 0;
    let skyFlashColor = '#ffd43b';
    let lastSoundMs = 0;

    const addShake = (amount: number) => {
      if (!shakeEnabled) return;
      shakeRef.current = Math.min(isBossRush ? 14 : 9, Math.max(shakeRef.current, amount));
    };

    const spawnBurst = (
      x: number,
      y: number,
      color: string,
      secondary: string,
      shape: BurstShape,
      grand: boolean
    ) => {
      const room = Math.max(0, MAX_SPARKS - sparks.length);
      if (room < 10) return;

      const countBase = grand ? 58 : 34;
      const count = Math.min(room, countBase);

      flashes.push({
        x,
        y,
        r: 2,
        maxR: grand ? 28 : 18,
        life: 0.28,
        maxLife: 0.28,
        color: secondary,
      });

      skyFlashAlpha = Math.max(skyFlashAlpha, grand ? 0.16 : 0.08);
      skyFlashColor = color;
      addShake(grand ? (isBossRush ? 10 : 6.5) : isBossRush ? 5 : 3);

      if (soundEnabled) {
        const nowMs = performance.now();
        if (nowMs - lastSoundMs > (isBossRush ? 240 : 420)) {
          lastSoundMs = nowMs;
          const pan = Math.max(-0.8, Math.min(0.8, (x / Math.max(1, viewW)) * 2 - 1));
          audioEngine.explosion(grand ? 0.72 : 0.42, pan);
        }
      }

      if (shape === 'ring') {
        const ringCount = Math.min(count, 28);
        for (let i = 0; i < ringCount; i++) {
          const a = (i / ringCount) * Math.PI * 2;
          const spd = grand ? 56 : 42;
          sparks.push({
            x,
            y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            life: 0.95 + Math.random() * 0.25,
            maxLife: 1.2,
            color,
            size: grand ? 2 : 1,
            gravity: 22,
            drag: 0.96,
            twinkle: true,
          });
        }
        const inner = Math.min(Math.max(0, MAX_SPARKS - sparks.length), 14);
        for (let i = 0; i < inner; i++) {
          const a = (i / inner) * Math.PI * 2 + 0.15;
          const spd = grand ? 29 : 21;
          sparks.push({
            x,
            y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            life: 0.8 + Math.random() * 0.2,
            maxLife: 1.0,
            color: secondary,
            size: 1,
            gravity: 18,
            drag: 0.955,
            twinkle: true,
          });
        }
      } else if (shape === 'star') {
        const pts = 5;
        const rot = Math.random() * Math.PI * 2;
        for (let i = 0; i < count; i++) {
          const t = (i / count) * Math.PI * 2;
          const sector = ((t * pts) / (Math.PI * 2)) % 1;
          const edge = Math.abs(sector - 0.5) * 2; // 0..1 spike
          const spd = (grand ? 30 : 22) + (1 - edge) * (grand ? 46 : 34);
          const a = t + rot;
          sparks.push({
            x,
            y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            life: 0.9 + Math.random() * 0.4,
            maxLife: 1.3,
            color: edge < 0.35 ? secondary : color,
            size: edge < 0.25 && grand ? 2 : 1,
            gravity: 28,
            drag: 0.955,
            twinkle: true,
            trail: grand && i % 3 === 0 ? [] : undefined,
          });
        }
      } else if (shape === 'willow') {
        for (let i = 0; i < count; i++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 18 + Math.random() * (grand ? 46 : 34);
          sparks.push({
            x,
            y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - 8,
            life: 1.35 + Math.random() * 0.45,
            maxLife: 1.8,
            color: i % 4 === 0 ? secondary : color,
            size: 1,
            gravity: 44,
            drag: 0.945,
            twinkle: true,
            trail: [],
          });
        }
      } else if (shape === 'diamond') {
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2;
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          const manhattan = Math.abs(ca) + Math.abs(sa);
          const spd = ((grand ? 58 : 42) / Math.max(0.5, manhattan)) * (0.85 + Math.random() * 0.25);
          sparks.push({
            x,
            y,
            vx: ca * spd,
            vy: sa * spd,
            life: 0.85 + Math.random() * 0.35,
            maxLife: 1.2,
            color: i % 3 === 0 ? secondary : color,
            size: grand && i % 4 === 0 ? 2 : 1,
            gravity: 25,
            drag: 0.96,
            twinkle: true,
          });
        }
      } else {
        // Chrysanthemum radial sphere with hot center sparks
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
          const ringTier = i % 3 === 0 ? 0.55 : i % 3 === 1 ? 0.82 : 1.05;
          const spd = (grand ? 58 : 42) * ringTier * (0.88 + Math.random() * 0.24);
          sparks.push({
            x,
            y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            life: 0.95 + Math.random() * 0.35,
            maxLife: 1.3,
            color: i % 4 === 0 ? secondary : color,
            size: grand && ringTier > 0.9 ? 2 : 1,
            gravity: 30,
            drag: 0.955,
            twinkle: ringTier > 0.9,
            trail: grand && i % 4 === 0 ? [] : undefined,
          });
        }
      }
    };

    const launchRocket = (targetX?: number, targetY?: number, forceGrand?: boolean) => {
      if (rockets.length >= (isBossRush ? 10 : 6)) return;
      const [color, secondary] = palettes[Math.floor(Math.random() * palettes.length)];
      const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
      const startX = targetX !== undefined ? targetX : viewW * (0.12 + Math.random() * 0.76);
      const tx =
        targetX !== undefined
          ? targetX
          : Math.max(viewW * 0.1, Math.min(viewW * 0.9, startX + (Math.random() - 0.5) * viewW * 0.22));
      const ty =
        targetY !== undefined
          ? Math.max(viewH * 0.1, Math.min(viewH * 0.65, targetY))
          : viewH * (0.14 + Math.random() * 0.36);

      const flightTime = 0.42 + Math.random() * 0.24;
      const gravity = 85;
      const vx = (tx - startX) / flightTime;
      const vy = (ty - viewH - 0.5 * gravity * flightTime * flightTime) / flightTime;

      rockets.push({
        x: startX,
        y: viewH + 2,
        vx,
        vy,
        targetY: ty,
        color,
        secondaryColor: secondary,
        shape,
        grand: forceGrand ?? (isBossRush ? Math.random() < 0.58 : Math.random() < 0.32),
        trail: [],
      });
    };

    // Instant opening grand burst + salvo on mount
    if (isBossRush) {
      addShake(12);
      spawnBurst(viewW * 0.26, viewH * 0.28, '#ffd43b', '#ffffff', 'star', true);
      spawnBurst(viewW * 0.74, viewH * 0.26, '#ff4d6d', '#ffe066', 'chrysanthemum', true);
      spawnBurst(viewW * 0.5, viewH * 0.2, '#c084fc', '#ffd43b', 'diamond', true);
    } else {
      addShake(6);
      spawnBurst(viewW * 0.24, viewH * 0.26, '#ffd43b', '#fff3bf', 'star', true);
      spawnBurst(viewW * 0.76, viewH * 0.28, '#69db7c', '#ffe066', 'ring', false);
    }

    spawnAtRef.current = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const lx = ((clientX - rect.left) / Math.max(1, rect.width)) * viewW;
      const ly = ((clientY - rect.top) / Math.max(1, rect.height)) * viewH;
      const [color, secondary] = palettes[Math.floor(Math.random() * palettes.length)];
      const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
      spawnBurst(lx, ly, color, secondary, shape, true);
    };

    let launchTimer = isBossRush ? 0.22 : 0.45;
    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // Schedule periodic salvos
      launchTimer -= dt;
      if (launchTimer <= 0) {
        const salvoCount = isBossRush ? (Math.random() < 0.45 ? 3 : 2) : Math.random() < 0.35 ? 2 : 1;
        for (let i = 0; i < salvoCount; i++) {
          launchRocket();
        }
        launchTimer = isBossRush ? 0.36 + Math.random() * 0.38 : 0.65 + Math.random() * 0.7;
      }

      // Clear canvas cleanly (keeping overlay background transparent so underlying art shines)
      ctx.clearRect(0, 0, viewW, viewH);

      // Subtle momentary flash tint on big explosions
      if (skyFlashAlpha > 0.005) {
        ctx.fillStyle = skyFlashColor;
        ctx.globalAlpha = skyFlashAlpha;
        ctx.fillRect(0, 0, viewW, viewH);
        ctx.globalAlpha = 1;
        skyFlashAlpha = Math.max(0, skyFlashAlpha - dt * 0.75);
      }

      // Update & draw pixel rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 7) r.trail.shift();

        r.vy += 85 * dt;
        r.x += r.vx * dt;
        r.y += r.vy * dt;

        // Draw rocket trail pixels
        for (let t = 0; t < r.trail.length; t++) {
          const p = r.trail[t];
          ctx.globalAlpha = ((t + 1) / r.trail.length) * 0.65;
          ctx.fillStyle = t > r.trail.length - 3 ? r.secondaryColor : r.color;
          ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(r.x), Math.round(r.y), 2, 2);

        if (r.y <= r.targetY || r.vy >= 10) {
          spawnBurst(r.x, r.y, r.color, r.secondaryColor, r.shape, r.grand);
          rockets.splice(i, 1);
        }
      }

      // Update & draw pixel shockwave bloom rings
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.life -= dt;
        if (f.life <= 0) {
          flashes.splice(i, 1);
          continue;
        }
        const prog = 1 - f.life / f.maxLife;
        f.r = 2 + prog * f.maxR;
        const alpha = (1 - prog) * 0.85;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = f.color;
        const steps = 12;
        for (let s = 0; s < steps; s++) {
          const a = (s / steps) * Math.PI * 2;
          ctx.fillRect(
            Math.round(f.x + Math.cos(a) * f.r),
            Math.round(f.y + Math.sin(a) * f.r),
            1,
            1
          );
        }
        if (prog < 0.35) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(Math.round(f.x - 2), Math.round(f.y - 2), 4, 4);
        }
      }
      ctx.globalAlpha = 1;

      // Update & draw crisp pixel firework sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life -= dt;
        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        if (s.trail) {
          s.trail.push({ x: s.x, y: s.y });
          if (s.trail.length > 5) s.trail.shift();
        }
        const dragStep = Math.pow(s.drag, dt * 60);
        s.vx *= dragStep;
        s.vy = s.vy * dragStep + s.gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        const lifePct = Math.max(0, s.life / s.maxLife);
        if (s.twinkle && lifePct < 0.38 && Math.random() < 0.35) continue;

        if (s.trail) {
          for (let t = 0; t < s.trail.length; t++) {
            const p = s.trail[t];
            ctx.globalAlpha = lifePct * ((t + 1) / s.trail.length) * 0.48;
            ctx.fillStyle = s.color;
            ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
          }
        }

        ctx.globalAlpha = Math.min(1, lifePct * 1.25);
        ctx.fillStyle = lifePct > 0.78 ? '#ffffff' : s.color;
        const sz = s.size;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), sz, sz);
      }
      ctx.globalAlpha = 1;

      // Apply damped pixel-crisp screen shake directly to target container (zero React re-renders)
      const target = shakeTargetRef?.current;
      if (target) {
        if (shakeEnabled && shakeRef.current > 0.25) {
          const mag = shakeRef.current;
          const sx = Math.round((Math.random() - 0.5) * 2 * mag);
          const sy = Math.round((Math.random() - 0.5) * 2 * mag);
          target.style.transform = `translate3d(${sx}px, ${sy}px, 0)`;
          shakeRef.current *= Math.pow(0.84, dt * 60);
        } else if (target.style.transform) {
          shakeRef.current = 0;
          target.style.transform = '';
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      spawnAtRef.current = null;
      const target = shakeTargetRef?.current;
      if (target) target.style.transform = '';
    };
  }, [variant, shakeTargetRef, shakeEnabled, soundEnabled]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!interactive) return;
    spawnAtRef.current?.(e.clientX, e.clientY);
  };

  return (
    <canvas
      ref={canvasRef}
      onClick={handleClick}
      aria-hidden="true"
      className={`absolute inset-0 w-full h-full pixel-canvas ${
        interactive ? 'pointer-events-auto cursor-crosshair' : 'pointer-events-none'
      } ${className}`}
    />
  );
};
