import React, { useMemo } from 'react';

interface HudSparklesProps {
  /** Number of glowing micro-particles to render (default 5). */
  count?: number;
  /** Primary glow color (hex/rgb). */
  color: string;
  /** Optional alternating secondary glow color. */
  secondaryColor?: string;
  /** Animation tempo preset. */
  speed?: 'calm' | 'normal' | 'urgent';
  /** Particle pixel size preset. */
  size?: 'xs' | 'sm' | 'md';
  /** Extra classes for positioning wrapper. */
  className?: string;
  /** Deterministic seed offset so adjacent stat tiles vary naturally. */
  seed?: number;
}

const SIZE_PX: Record<NonNullable<HudSparklesProps['size']>, number> = {
  xs: 2.5,
  sm: 3.5,
  md: 4.5,
};

const SPEED_BASE_SEC: Record<NonNullable<HudSparklesProps['speed']>, number> = {
  calm: 3.1,
  normal: 2.2,
  urgent: 1.05,
};

const RISE_PX: Record<NonNullable<HudSparklesProps['speed']>, number> = {
  calm: -18,
  normal: -22,
  urgent: -26,
};

/**
 * Pure-CSS, zero-timer glowing micro-particle layer for critical HUD stats.
 * Uses GPU-composited transform/opacity keyframes and respects prefers-reduced-motion.
 */
export const HudSparkles: React.FC<HudSparklesProps> = ({
  count = 5,
  color,
  secondaryColor,
  speed = 'calm',
  size = 'sm',
  className = '',
  seed = 1,
}) => {
  const particles = useMemo(() => {
    const basePx = SIZE_PX[size];
    const baseDur = SPEED_BASE_SEC[speed];
    const baseRise = RISE_PX[speed];
    const items: Array<{
      id: number;
      left: string;
      bottom: string;
      px: number;
      delay: string;
      dur: string;
      drift: string;
      rise: string;
      fill: string;
    }> = [];

    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random distribution to keep renders flicker-free.
      const h1 = Math.abs(Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453) % 1;
      const h2 = Math.abs(Math.sin((i + 1) * 39.3468 + seed * 11.135) * 24634.6345) % 1;
      const h3 = Math.abs(Math.sin((i + 1) * 73.156 + seed * 5.713) * 17942.4673) % 1;

      const leftPct = 6 + ((i + 0.35 + h1 * 0.5) / Math.max(1, count)) * 88;
      const bottomPct = 8 + h2 * 48;
      const px = basePx * (0.75 + h3 * 0.55);
      const durSec = baseDur * (0.78 + h2 * 0.52);
      const delaySec = -(h1 * durSec);
      const driftPx = (h3 - 0.5) * 16;
      const risePx = baseRise * (0.72 + h1 * 0.48);

      items.push({
        id: i,
        left: `${leftPct.toFixed(1)}%`,
        bottom: `${bottomPct.toFixed(1)}%`,
        px: Number(px.toFixed(1)),
        delay: `${delaySec.toFixed(2)}s`,
        dur: `${durSec.toFixed(2)}s`,
        drift: `${driftPx.toFixed(1)}px`,
        rise: `${risePx.toFixed(1)}px`,
        fill: secondaryColor && i % 2 === 1 ? secondaryColor : color,
      });
    }
    return items;
  }, [count, color, secondaryColor, speed, size, seed]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {particles.map((p) => (
        <span
          key={p.id}
          className="hud-spark-dot"
          style={
            {
              left: p.left,
              bottom: p.bottom,
              width: `${p.px}px`,
              height: `${p.px}px`,
              backgroundColor: p.fill,
              boxShadow: `0 0 ${Math.round(p.px * 2.2)}px ${p.fill}, 0 0 ${Math.round(p.px * 4)}px ${p.fill}`,
              animationDelay: p.delay,
              '--spark-dur': p.dur,
              '--spark-drift': p.drift,
              '--spark-rise': p.rise,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};
