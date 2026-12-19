import React, { useEffect, useRef } from 'react';
import { ComicSceneConfig } from '../data/introComicData';
import { EnemyEntity } from '../types/game';
import {
  drawEnemySprite,
  drawGunSprite,
  drawHeroSprite,
  drawShieldSprite,
  drawVehicleAttachmentsOverlay,
  drawVehicleSprite,
  drawWorldBackground,
} from '../utils/sprites';

interface ComicPanelCanvasProps {
  scene: ComicSceneConfig;
  width?: number;
  height?: number;
  zoomBoosting?: boolean;
}

export const ComicPanelCanvas: React.FC<ComicPanelCanvasProps> = ({
  scene,
  width = 640,
  height = 384,
  zoomBoosting = false,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(3, window.devicePixelRatio || 1);
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);

    let t = 0;
    let raf = 0;

    const drawBackdrop = (time: number) => {
      const w = width;
      const h = height;

      if (scene.biomeId) {
        drawWorldBackground(ctx, time * 14, Math.sin(time * 0.4) * 10, w, h, time, 2, scene.biomeId);
        const sky = ctx.createLinearGradient(0, 0, 0, h * 0.68);
        sky.addColorStop(0, 'rgba(5, 7, 12, 0.78)');
        sky.addColorStop(1, 'rgba(5, 7, 12, 0.14)');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);
      } else {
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        if (scene.backdrop === 'celestial_sun' || scene.backdrop === 'portal_finale') {
          bg.addColorStop(0, '#071524');
          bg.addColorStop(0.55, '#12324c');
          bg.addColorStop(1, '#29200c');
        } else if (
          scene.backdrop === 'abyss_throne' ||
          scene.backdrop === 'demon_rebirth' ||
          scene.backdrop === 'boss_gate'
        ) {
          bg.addColorStop(0, '#120309');
          bg.addColorStop(0.55, '#260613');
          bg.addColorStop(1, '#080206');
        } else if (scene.backdrop === 'emerald_forest') {
          bg.addColorStop(0, '#05170e');
          bg.addColorStop(0.6, '#0f3622');
          bg.addColorStop(1, '#06100b');
        } else if (scene.backdrop === 'holy_cathedral') {
          bg.addColorStop(0, '#0a162d');
          bg.addColorStop(0.55, '#152b54');
          bg.addColorStop(1, '#1d180a');
        } else if (scene.backdrop === 'ancient_forge') {
          bg.addColorStop(0, '#190905');
          bg.addColorStop(0.6, '#36150a');
          bg.addColorStop(1, '#0f0503');
        } else if (scene.backdrop === 'mystery_twins') {
          bg.addColorStop(0, '#081b28');
          bg.addColorStop(0.5, '#151226');
          bg.addColorStop(1, '#1c0814');
        } else {
          bg.addColorStop(0, '#090e17');
          bg.addColorStop(0.55, '#151b2b');
          bg.addColorStop(1, '#0a0b10');
        }
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Twinkling cosmic starfield / atmospheric dust motes on sky scenes
        if (
          scene.backdrop === 'peaceful_kingdom' ||
          scene.backdrop === 'sky_rift' ||
          scene.backdrop === 'arcana_tower' ||
          scene.backdrop === 'celestial_sun' ||
          scene.backdrop === 'abyss_throne' ||
          scene.backdrop === 'mystery_core' ||
          scene.backdrop === 'mystery_twins' ||
          scene.backdrop === 'portal_finale'
        ) {
          ctx.save();
          for (let sIdx = 0; sIdx < 72; sIdx++) {
            const sx = ((sIdx * 97 + 23) % (w - 12)) + 6;
            const sy = ((sIdx * 53 + 11) % Math.round(h * 0.68)) + 4;
            const tw = 0.28 + 0.68 * (0.5 + 0.5 * Math.sin(time * 2.2 + sIdx * 1.7));
            ctx.fillStyle = sIdx % 5 === 0 ? scene.accentColor : sIdx % 8 === 0 ? '#dbeafe' : '#ffffff';
            ctx.globalAlpha = tw;
            const sz = sIdx % 11 === 0 ? 2 : 1;
            ctx.fillRect(Math.round(sx), Math.round(sy), sz, sz);
          }
          ctx.restore();
        }

        // Flickering forge / citadel / demon hearth glow
        if (
          scene.backdrop === 'ancient_forge' ||
          scene.backdrop === 'demon_rebirth' ||
          scene.backdrop === 'boss_gate' ||
          scene.backdrop === 'citadel'
        ) {
          ctx.save();
          const pulseGlow = 0.22 + Math.sin(time * 5.2) * 0.06;
          const fg = ctx.createRadialGradient(w * 0.5, h * 0.85, 8, w * 0.5, h * 0.85, w * 0.65);
          fg.addColorStop(0, `rgba(255, 118, 28, ${pulseGlow})`);
          fg.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = fg;
          ctx.fillRect(0, 0, w, h);
          ctx.restore();
        }
      }

      // Ground horizon platform with perspective grid lines
      if (!scene.biomeId) {
        const horizonY = Math.round(h * 0.72);
        const floor = ctx.createLinearGradient(0, horizonY, 0, h);
        floor.addColorStop(0, 'rgba(255, 255, 255, 0.09)');
        floor.addColorStop(1, 'rgba(0, 0, 0, 0.72)');
        ctx.fillStyle = floor;
        ctx.fillRect(0, horizonY, w, h - horizonY);

        ctx.strokeStyle = scene.accentColor;
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        ctx.lineTo(w, horizonY);
        ctx.stroke();

        // Subtle vanishing-point floor lines
        ctx.globalAlpha = 0.12;
        for (let g = -4; g <= 4; g++) {
          ctx.beginPath();
          ctx.moveTo(w / 2 + g * 34, horizonY);
          ctx.lineTo(w / 2 + g * 95, h);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // Thematic special backdrops
      if (scene.backdrop === 'sky_rift') {
        ctx.save();
        ctx.strokeStyle = '#ff2a4b';
        ctx.lineWidth = 8;
        ctx.shadowColor = '#cc5de8';
        ctx.shadowBlur = 22;
        ctx.beginPath();
        ctx.moveTo(w * 0.1, h * 0.14);
        ctx.lineTo(w * 0.34, h * 0.25);
        ctx.lineTo(w * 0.5, h * 0.16);
        ctx.lineTo(w * 0.68, h * 0.34);
        ctx.lineTo(w * 0.92, h * 0.14);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      } else if (scene.backdrop === 'peaceful_kingdom') {
        for (let i = 0; i < 5; i++) {
          const sx = w * (0.2 + i * 0.15);
          const sy = h * (0.22 + (i % 2) * 0.06) + Math.sin(time * 2 + i) * 3;
          ctx.save();
          ctx.strokeStyle = '#ffd43b';
          ctx.fillStyle = 'rgba(255, 212, 59, 0.28)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(sx, sy, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      } else if (scene.backdrop === 'mystery_core') {
        ctx.save();
        ctx.translate(w * 0.5, h * 0.45);
        ctx.rotate(time * 0.35);
        ctx.strokeStyle = '#f06595';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 58, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#ffd43b';
        ctx.lineWidth = 2;
        for (let k = 0; k < 5; k++) {
          const a = (k * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
          ctx.lineTo(Math.cos(a) * 68, Math.sin(a) * 68);
          ctx.stroke();
        }
        ctx.restore();
      } else if (scene.backdrop === 'mystery_chest') {
        const cx = w * 0.5;
        const cy = h * 0.6 + Math.sin(time * 2.2) * 2;
        ctx.save();
        const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, 78);
        aura.addColorStop(0, 'rgba(105, 219, 124, 0.48)');
        aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aura;
        ctx.fillRect(cx - 86, cy - 86, 172, 172);
        ctx.fillStyle = '#3b2414';
        ctx.fillRect(cx - 34, cy - 18, 68, 40);
        ctx.strokeStyle = '#ffd43b';
        ctx.lineWidth = 3;
        ctx.strokeRect(cx - 34, cy - 18, 68, 40);
        ctx.fillStyle = '#40c057';
        ctx.fillRect(cx - 32, cy - 22, 24, 8);
        ctx.fillRect(cx + 8, cy - 20, 20, 7);
        ctx.fillStyle = '#69db7c';
        ctx.fillRect(cx - 26, cy - 22, 12, 4);
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(cx - 6, cy - 4, 12, 14);
        ctx.restore();
      } else if (scene.backdrop === 'mystery_shop') {
        const cx = w * 0.5;
        const cy = h * 0.58;
        ctx.save();
        const aura = ctx.createRadialGradient(cx, cy, 8, cx, cy, 90);
        aura.addColorStop(0, 'rgba(204, 93, 232, 0.38)');
        aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#14081d';
        ctx.strokeStyle = '#cc5de8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 46);
        ctx.lineTo(cx + 38, cy + 38);
        ctx.lineTo(cx - 38, cy + 38);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ff1e3c';
        ctx.fillRect(cx - 10, cy - 26, 6, 4);
        ctx.fillRect(cx + 4, cy - 26, 6, 4);
        for (let i = 0; i < 3; i++) {
          const a = time * 1.6 + (i * Math.PI * 2) / 3;
          const sx = cx + Math.cos(a) * 64;
          const sy = cy - 6 + Math.sin(a) * 20;
          ctx.fillStyle = '#ffe3e3';
          ctx.fillRect(sx - 6, sy - 6, 12, 10);
          ctx.fillStyle = '#120816';
          ctx.fillRect(sx - 4, sy - 2, 3, 3);
          ctx.fillRect(sx + 1, sy - 2, 3, 3);
        }
        ctx.restore();
      } else if (scene.backdrop === 'mystery_twins') {
        ctx.save();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.fillRect(0, 0, w / 2 - 4, h);
        ctx.fillStyle = 'rgba(255, 30, 60, 0.14)';
        ctx.fillRect(w / 2 + 4, 0, w / 2 - 4, h);
        // Dividing rift line separating two unrelated realms
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(w / 2, 0);
        ctx.lineTo(w / 2, h);
        ctx.stroke();
        ctx.setLineDash([]);
        // Two separate distinct emblems (Sun crest on left, Abyss diamond on right)
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(w / 2 - 28, h * 0.28, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff1e3c';
        ctx.beginPath();
        ctx.moveTo(w / 2 + 28, h * 0.28 - 14);
        ctx.lineTo(w / 2 + 42, h * 0.28);
        ctx.lineTo(w / 2 + 28, h * 0.28 + 14);
        ctx.lineTo(w / 2 + 14, h * 0.28);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (scene.backdrop === 'mystery_gacha') {
        const slots = [-74, 0, 74];
        for (let i = 0; i < 3; i++) {
          const sx = w * 0.5 + slots[i];
          const sy = h * 0.45 + Math.sin(time * 2.5 + i) * 3;
          ctx.fillStyle = '#131824';
          ctx.fillRect(sx - 24, sy - 30, 48, 60);
          ctx.strokeStyle = '#ffd43b';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(sx - 24, sy - 30, 48, 60);
          ctx.fillStyle = i === 1 ? '#3bc9db' : '#ffd43b';
          ctx.font = 'bold 20px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(i === 1 ? '★' : '7', sx, sy + 7);
        }
      } else if (scene.backdrop === 'portal_finale' || scene.isPortalFinale) {
        const cx = w * 0.5;
        const cy = h * 0.48;
        const pulse = zoomBoosting ? 1.72 : 1 + Math.sin(time * 4) * 0.08;
        ctx.save();
        for (let r = 0; r < 18; r++) {
          const ang = time * (zoomBoosting ? 1.4 : 0.55) + (r * Math.PI * 2) / 18;
          ctx.fillStyle = r % 2 === 0 ? 'rgba(255, 243, 191, 0.26)' : 'rgba(56, 189, 248, 0.18)';
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(ang - 0.075) * 380, cy + Math.sin(ang - 0.075) * 380);
          ctx.lineTo(cx + Math.cos(ang + 0.075) * 380, cy + Math.sin(ang + 0.075) * 380);
          ctx.closePath();
          ctx.fill();
        }
        // Swirling golden-cyan vortex particles pulled into the portal gate
        for (let pIdx = 0; pIdx < 24; pIdx++) {
          const prog = ((time * (zoomBoosting ? 1.15 : 0.45) + pIdx * 0.19) % 1);
          const dist = (1 - prog) * 145 * pulse;
          const ang = pIdx * 0.85 + prog * 4.5;
          const px = cx + Math.cos(ang) * dist;
          const py = cy + Math.sin(ang) * dist * 0.72;
          ctx.fillStyle = pIdx % 3 === 0 ? '#ffffff' : pIdx % 2 === 0 ? '#ffd43b' : '#38bdf8';
          ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.9;
          const psz = zoomBoosting ? 3.2 : 2.2;
          ctx.fillRect(Math.round(px), Math.round(py), psz, psz);
        }
        ctx.globalAlpha = 1;
        const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 96 * pulse);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.32, '#fef08a');
        grad.addColorStop(0.65, 'rgba(56, 189, 248, 0.58)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, 102 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = zoomBoosting ? 4.5 : 3;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 35 * pulse, 58 * pulse, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Rotating arcane magic runes
      if (scene.magicRunes) {
        ctx.save();
        ctx.translate(w * 0.5, h * 0.5);
        ctx.rotate(time * 0.22);
        ctx.strokeStyle = scene.accentColor;
        ctx.globalAlpha = 0.24;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 82, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI * 2) / 8;
          ctx.fillStyle = scene.accentColor;
          ctx.fillRect(Math.cos(a) * 82 - 2, Math.sin(a) * 82 - 2, 4, 4);
        }
        ctx.restore();
      }

      // Comic energy beam between heroes & targets
      if (scene.energyBeam) {
        ctx.save();
        const beamY = h * 0.54;
        ctx.strokeStyle = scene.accentColor;
        ctx.globalAlpha = 0.45 + Math.sin(time * 10) * 0.2;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(w * 0.22, beamY);
        ctx.lineTo(w * 0.78, beamY - 8);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      }

      // Comic speedlines around borders
      if (scene.speedLines) {
        ctx.save();
        ctx.strokeStyle = scene.accentColor;
        ctx.globalAlpha = 0.24;
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 24; i++) {
          const ang = (i * Math.PI * 2) / 24 + Math.sin(time * 3 + i) * 0.02;
          const rIn = Math.min(w, h) * 0.42;
          const rOut = Math.max(w, h) * 0.85;
          ctx.beginPath();
          ctx.moveTo(w / 2 + Math.cos(ang) * rIn, h / 2 + Math.sin(ang) * rIn);
          ctx.lineTo(w / 2 + Math.cos(ang) * rOut, h / 2 + Math.sin(ang) * rOut);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Comic slash arcs across combat scenes
      if (scene.slashArcs) {
        ctx.save();
        ctx.strokeStyle = '#ffffff';
        ctx.shadowColor = scene.accentColor;
        ctx.shadowBlur = 12;
        ctx.lineWidth = 3;
        const p = (time * 1.4) % 1;
        ctx.globalAlpha = 0.8 - p * 0.4;
        ctx.beginPath();
        ctx.arc(w * 0.56, h * 0.56, 44 + p * 18, -0.95, 0.85);
        ctx.stroke();
        ctx.restore();
      }

      // Dramatic forked comic lightning with atmospheric flash
      if (scene.lightning) {
        ctx.save();
        const flashPhase = Math.sin(time * 7.5);
        if (flashPhase > 0.72) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
          ctx.fillRect(0, 0, w, h);
        }
        ctx.strokeStyle = '#ffffff';
        ctx.shadowColor = scene.accentColor;
        ctx.shadowBlur = 14;
        ctx.lineWidth = 2.5;
        const lx = w * (0.18 + (Math.floor(time * 2.2) % 3) * 0.3);
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx - 15, h * 0.2);
        ctx.lineTo(lx + 11, h * 0.35);
        ctx.lineTo(lx - 9, h * 0.56);
        ctx.stroke();
        // Secondary fork branch
        ctx.lineWidth = 1.4;
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.moveTo(lx - 15, h * 0.2);
        ctx.lineTo(lx - 34, h * 0.32);
        ctx.lineTo(lx - 26, h * 0.44);
        ctx.stroke();
        ctx.restore();
      }

      // Floating embers or ash snow
      if (scene.embers || scene.ashSnow) {
        ctx.save();
        const isAsh = Boolean(scene.ashSnow);
        for (let i = 0; i < 18; i++) {
          const seed = i * 73.1;
          const x = ((seed + time * (isAsh ? 14 : -10)) % w + w) % w;
          const y = isAsh
            ? ((seed * 2.1 + time * 26) % h + h) % h
            : h - (((seed * 2.3 + time * 32) % h + h) % h);
          ctx.fillStyle = isAsh ? 'rgba(226, 232, 240, 0.55)' : i % 2 === 0 ? '#ffd43b' : '#ff6b6b';
          ctx.fillRect(Math.round(x), Math.round(y), isAsh ? 2 : 3, isAsh ? 2 : 3);
        }
        ctx.restore();
      }

      // Dramatic slanted rain streaks for emotional / tragic panels
      if (scene.rain) {
        ctx.save();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.36)';
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 28; i++) {
          const rx = ((i * 43 + time * 72) % (w + 40)) - 20;
          const ry = ((i * 67 + time * 220) % (h + 40)) - 20;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 7, ry + 16);
          ctx.stroke();
        }
        ctx.restore();
      }
    };

    const render = () => {
      t += 0.035;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = false;

      drawBackdrop(t);

      // Spotlight halos behind sprites for graphic-novel contrast
      const drawHalo = (x: number, y: number, col: string) => {
        const rad = 66;
        const g = ctx.createRadialGradient(x, y, 4, x, y, rad);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = g;
        ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
        ctx.restore();
      };

      if (scene.vehicles) {
        for (const v of scene.vehicles) {
          const dir = v.dir || 'right';
          const vx = v.xPct * width;
          const vy = v.yPct * height;
          drawHalo(vx, vy, scene.accentColor);
          drawVehicleSprite(
            ctx,
            v.id,
            vx,
            vy,
            v.scale || 2.3,
            dir === 'left' ? -1 : 1,
            t * 2,
            dir,
            v.stars ?? 3
          );
          if (scene.attachments) {
            ctx.save();
            ctx.translate(vx, vy);
            ctx.scale(0.86, 0.86);
            drawVehicleAttachmentsOverlay(
              ctx,
              0,
              0,
              dir === 'left' ? Math.PI : 0,
              scene.attachments,
              t * 2.2,
              t
            );
            ctx.restore();
          }
        }
      }

      if (scene.heroes) {
        for (const hCfg of scene.heroes) {
          const dir = hCfg.dir || 'right';
          const facingX = dir === 'left' ? -1 : 1;
          const bob = Math.sin(t * 2.4 + hCfg.xPct * 5) * 1.4;
          drawHalo(hCfg.xPct * width, hCfg.yPct * height, scene.accentColor);
          drawHeroSprite(
            ctx,
            hCfg.id,
            hCfg.xPct * width,
            hCfg.yPct * height,
            hCfg.scale || 3.0,
            bob,
            facingX,
            true,
            t,
            hCfg.stars ?? 3,
            dir,
            Boolean(hCfg.darkWings),
            Boolean(hCfg.darkAura)
          );
        }
      }

      if (scene.enemies) {
        for (let idx = 0; idx < scene.enemies.length; idx++) {
          const eCfg = scene.enemies[idx];
          const isBoss = eCfg.archetype === 'boss';
          const dummy: EnemyEntity = {
            id: idx + 1,
            x: eCfg.xPct * width,
            y: eCfg.yPct * height,
            facingX: eCfg.facingX ?? -1,
            radius: isBoss ? 24 : 14,
            hp: 100,
            maxHp: 100,
            speed: 0,
            dmg: 10,
            isBoss,
            bossVariant: eCfg.bossVariant,
            telegraphTimer: 0,
            telegraphMax: 0.5,
            isBrute: eCfg.archetype === 'brute' || eCfg.archetype === 'golem_stone' || eCfg.archetype === 'bomber_mob',
            archetype: eCfg.archetype,
            skillCd: 1.5,
            expVal: 10,
            hitFlash: 0,
            animPhase: t * 2.5 + idx,
            poisonTimer: 0,
            poisonDps: 0,
            stunTimer: 0,
            slowTimer: 0,
          };
          if (eCfg.scale && eCfg.scale !== 1) {
            ctx.save();
            ctx.translate(dummy.x, dummy.y);
            ctx.scale(eCfg.scale, eCfg.scale);
            ctx.translate(-dummy.x, -dummy.y);
            drawEnemySprite(ctx, dummy, t, scene.biomeId);
            ctx.restore();
          } else {
            drawEnemySprite(ctx, dummy, t, scene.biomeId);
          }
        }
      }

      if (scene.guns) {
        for (const g of scene.guns) {
          drawHalo(g.xPct * width, g.yPct * height, scene.accentColor);
          drawGunSprite(ctx, g.id, g.xPct * width, g.yPct * height, g.scale || 2.3, g.rot || 0, t, 3);
        }
      }

      if (scene.shields) {
        for (const sh of scene.shields) {
          drawHalo(sh.xPct * width, sh.yPct * height, scene.accentColor);
          drawShieldSprite(ctx, sh.id, sh.xPct * width, sh.yPct * height, sh.scale || 2.5, t, 3);
        }
      }

      if (scene.mysteryNumber) {
        const mx = width - 42;
        const my = 40;
        ctx.save();
        ctx.fillStyle = 'rgba(10, 12, 18, 0.88)';
        ctx.strokeStyle = scene.accentColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(mx, my, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = scene.accentColor;
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`#${scene.mysteryNumber}`, mx, my + 5);
        ctx.restore();
      }

      // Graphic-novel dark ink corner vignette & Ben-Day halftone pattern
      ctx.save();
      const vig = ctx.createRadialGradient(width / 2, height / 2, width * 0.25, width / 2, height / 2, width * 0.72);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(4,5,9,0.52)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      for (let gx = 2; gx < width; gx += 6) {
        ctx.fillRect(gx, 2, 1.5, 1.5);
        ctx.fillRect(gx + 3, 5, 1, 1);
        ctx.fillRect(gx + 2, height - 4, 1.5, 1.5);
        ctx.fillRect(gx, height - 7, 1, 1);
      }
      ctx.restore();

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [scene, width, height, zoomBoosting]);

  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      className="pixel-canvas w-full h-full object-contain sm:object-cover block"
    />
  );
};
