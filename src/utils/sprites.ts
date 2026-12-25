import {
  getBossArmorById,
  getGearSkinById,
  getHeroSkinById,
  getPetById,
  getShieldById,
  getVehicleById,
  getWingById,
  HERO_PHASE2_COSTS,
} from '../data/gameData';
import {
  BiomeId,
  BiomeTerrainFeature,
  BossArmorId,
  BossVariant,
  EarthWallEntity,
  EnemyEntity,
  FacingDir,
  GunId,
  HeroArmorPieceSlot,
  HeroId,
  HeroSkinConfig,
  PetId,
  ShieldId,
  SpikeWallEntity,
  TentacleStrikeEntity,
  VehicleArmorPlateRuntime,
  VehicleArmorPlateSlot,
  VehicleAuxGunId,
  VehicleId,
  WingConfig,
} from '../types/game';

function hash2D(x: number, y: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

const biome1KPatternCache: Partial<Record<BiomeId, CanvasPattern | null>> = {};

interface BgGradientCacheEntry {
  ctx: CanvasRenderingContext2D;
  viewW: number;
  viewH: number;
  biomeId: BiomeId;
  waveBucket: number;
  hellSky?: CanvasGradient;
  sunGrad?: CanvasGradient;
  auroraGrad?: CanvasGradient;
  vig?: CanvasGradient;
}
let bgGradCache: BgGradientCacheEntry | null = null;

function getCachedBgGradients(
  ctx: CanvasRenderingContext2D,
  biomeId: BiomeId,
  viewW: number,
  viewH: number,
  wave: number,
  vigColor: string
) {
  const waveBucket = Math.min(9, Math.max(0, wave - 1));
  if (
    bgGradCache &&
    bgGradCache.ctx === ctx &&
    bgGradCache.biomeId === biomeId &&
    bgGradCache.viewW === viewW &&
    bgGradCache.viewH === viewH &&
    bgGradCache.waveBucket === waveBucket
  ) {
    return bgGradCache;
  }

  const entry: BgGradientCacheEntry = { ctx, viewW, viewH, biomeId, waveBucket };

  if (biomeId === 'inferno') {
    const hellSky = ctx.createLinearGradient(0, 0, 0, viewH * 0.45);
    hellSky.addColorStop(0, 'rgba(255, 35, 0, 0.34)');
    hellSky.addColorStop(0.5, 'rgba(180, 20, 20, 0.14)');
    hellSky.addColorStop(1, 'rgba(255, 45, 0, 0)');
    entry.hellSky = hellSky;
  } else if (biomeId === 'ice') {
    const auroraGrad = ctx.createLinearGradient(0, 0, viewW, viewH * 0.34);
    auroraGrad.addColorStop(0, 'rgba(56, 217, 169, 0.22)');
    auroraGrad.addColorStop(0.5, 'rgba(116, 192, 252, 0.28)');
    auroraGrad.addColorStop(1, 'rgba(177, 151, 252, 0.24)');
    entry.auroraGrad = auroraGrad;
  } else if (biomeId === 'desert') {
    const sunGrad = ctx.createRadialGradient(
      viewW * 0.88,
      viewH * 0.08,
      12,
      viewW * 0.88,
      viewH * 0.08,
      Math.max(viewW, viewH) * 0.7
    );
    sunGrad.addColorStop(0, 'rgba(255, 243, 191, 0.48)');
    sunGrad.addColorStop(0.28, 'rgba(255, 212, 59, 0.18)');
    sunGrad.addColorStop(1, 'rgba(255, 192, 0, 0)');
    entry.sunGrad = sunGrad;
  } else if (biomeId === 'abyss_sanctum') {
    const abyssSky = ctx.createLinearGradient(0, 0, 0, viewH * 0.45);
    abyssSky.addColorStop(0, 'rgba(177, 92, 255, 0.34)');
    abyssSky.addColorStop(0.5, 'rgba(255, 30, 60, 0.16)');
    abyssSky.addColorStop(1, 'rgba(12, 4, 24, 0)');
    entry.hellSky = abyssSky;
  }

  const waveHeat = Math.min(0.14, waveBucket * 0.015);
  const vig = ctx.createRadialGradient(
    viewW / 2,
    viewH / 2,
    Math.min(viewW, viewH) * 0.28,
    viewW / 2,
    viewH / 2,
    Math.max(viewW, viewH) * 0.72
  );
  vig.addColorStop(0, `rgba(0, 0, 0, ${waveHeat * 0.2})`);
  vig.addColorStop(1, vigColor);
  entry.vig = vig;

  bgGradCache = entry;
  return entry;
}

function getBiome1KPattern(ctx: CanvasRenderingContext2D, biomeId: BiomeId): CanvasPattern | null {
  if (biome1KPatternCache[biomeId] !== undefined) {
    return biome1KPatternCache[biomeId] || null;
  }
  if (typeof document === 'undefined') return null;

  const size = 1024; // 1K resolution crisp terrain tile
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return null;

  const baseColors: Record<BiomeId, [string, string, string]> = {
    inferno: ['#16090d', '#1f0c11', '#281016'],
    ice: ['#0d2033', '#122940', '#16334d'],
    ocean: ['#061926', '#092233', '#0b2b40'],
    desert: ['#4a3114', '#563917', '#63421c'],
    abyss_sanctum: ['#100718', '#170b24', '#1f0f30'],
    forest: ['#0d2415', '#13331e', '#1a4227'],
  };
  const pal = baseColors[biomeId] || baseColors.inferno;
  octx.fillStyle = pal[0];
  octx.fillRect(0, 0, size, size);

  // Crisp 1K high-definition stone/ice/coral/sand tiles, micro-bevel highlights & depth shadows
  const cell = 16;
  for (let gx = 0; gx < size; gx += cell) {
    for (let gy = 0; gy < size; gy += cell) {
      const r = hash2D(gx * 3 + 11, gy * 5 + 23);
      octx.fillStyle = r < 0.34 ? pal[0] : r < 0.72 ? pal[1] : pal[2];
      octx.fillRect(gx, gy, cell, cell);
      // 4x4 micro-pixel facet variation for ultra-dense natural ground
      const subR = hash2D(gx * 7 + 31, gy * 11 + 47);
      if (subR > 0.56) {
        octx.fillStyle = 'rgba(255, 255, 255, 0.042)';
        octx.fillRect(gx + (subR > 0.78 ? 8 : 0), gy + (subR > 0.7 ? 8 : 0), 8, 8);
      }
      const microR = hash2D(gx * 13 + 5, gy * 17 + 19);
      if (microR > 0.48) {
        octx.fillStyle = microR > 0.74 ? 'rgba(255, 255, 255, 0.055)' : 'rgba(0, 0, 0, 0.14)';
        octx.fillRect(gx + ((Math.floor(microR * 16) % 4) * 4), gy + ((Math.floor(microR * 64) % 4) * 4), 4, 4);
      }
      // Crisp micro-bevel top highlight & bottom shade for tactile terrain depth
      if (r > 0.54) {
        octx.fillStyle =
          biomeId === 'inferno'
            ? 'rgba(255, 110, 48, 0.11)'
            : biomeId === 'ice'
            ? 'rgba(220, 245, 255, 0.15)'
            : biomeId === 'ocean'
            ? 'rgba(72, 230, 185, 0.12)'
            : biomeId === 'abyss_sanctum'
            ? 'rgba(186, 104, 255, 0.14)'
            : 'rgba(255, 228, 120, 0.12)';
        octx.fillRect(gx + 1, gy + 1, cell - 3, 2);
        octx.fillStyle = 'rgba(0, 0, 0, 0.16)';
        octx.fillRect(gx + 1, gy + cell - 2, cell - 2, 2);
      }
      if (r > 0.82) {
        octx.fillStyle =
          biomeId === 'inferno'
            ? 'rgba(255, 140, 52, 0.14)'
            : biomeId === 'ice'
            ? 'rgba(235, 250, 255, 0.18)'
            : biomeId === 'ocean'
            ? 'rgba(102, 232, 210, 0.14)'
            : biomeId === 'abyss_sanctum'
            ? 'rgba(255, 42, 75, 0.14)'
            : 'rgba(255, 232, 130, 0.14)';
        octx.fillRect(gx + 3, gy + 4, 6, 4);
      }
    }
  }

  // Crisp 1K geological fractures / glacial shards / ocean caustics / sandstone dunes
  octx.lineWidth = 1;
  for (let i = 0; i < 420; i++) {
    const sx = hash2D(i * 19, 3) * size;
    const sy = hash2D(i * 37, 9) * size;
    octx.strokeStyle =
      biomeId === 'inferno'
        ? i % 4 === 0
          ? 'rgba(255, 96, 30, 0.32)'
          : 'rgba(0, 0, 0, 0.36)'
        : biomeId === 'ice'
        ? i % 3 === 0
          ? 'rgba(235, 250, 255, 0.38)'
          : 'rgba(65, 145, 220, 0.28)'
        : biomeId === 'ocean'
        ? i % 3 === 0
          ? 'rgba(150, 242, 215, 0.24)'
          : 'rgba(6, 22, 34, 0.28)'
        : biomeId === 'abyss_sanctum'
        ? i % 3 === 0
          ? 'rgba(255, 42, 75, 0.32)'
          : 'rgba(168, 85, 247, 0.28)'
        : i % 3 === 0
        ? 'rgba(255, 220, 90, 0.22)'
        : 'rgba(42, 24, 8, 0.24)';
    octx.beginPath();
    octx.moveTo(sx, sy);
    let cx = sx;
    let cy = sy;
    for (let s = 0; s < 4; s++) {
      cx += (hash2D(i + s, 41) - 0.35) * 44;
      cy += (hash2D(i + s, 77) - 0.5) * 28;
      octx.lineTo(cx, cy);
    }
    octx.stroke();
  }

  // Ultra-dense mineral speckles, glowing magma embers / ice sparkles / coral grains
  for (let i = 0; i < 4800; i++) {
    const px = Math.floor(hash2D(i * 7, 13) * size);
    const py = Math.floor(hash2D(i * 11, 29) * size);
    octx.fillStyle =
      i % 5 === 0
        ? biomeId === 'inferno'
          ? 'rgba(255, 190, 75, 0.34)'
          : biomeId === 'ice'
          ? 'rgba(255, 255, 255, 0.48)'
          : biomeId === 'ocean'
          ? 'rgba(150, 242, 215, 0.36)'
          : biomeId === 'abyss_sanctum'
          ? 'rgba(216, 180, 254, 0.38)'
          : 'rgba(255, 236, 153, 0.34)'
        : 'rgba(0, 0, 0, 0.26)';
    octx.fillRect(px, py, i % 9 === 0 ? 2 : 1, i % 9 === 0 ? 2 : 1);
  }

  const pat = ctx.createPattern(off, 'repeat');
  biome1KPatternCache[biomeId] = pat;
  return pat;
}

/**
 * Vẽ nền bản đồ pixel-art 1K trong không gian thế giới (world-space) theo ô nguyên
 */
export function drawWorldBackground(
  ctx: CanvasRenderingContext2D,
  camPlayerX: number,
  camPlayerY: number,
  viewW: number,
  viewH: number,
  elapsed: number,
  wave: number,
  biomeId: BiomeId = 'inferno'
) {
  const TILE = 64;

  // 4 Nền Địa Hình Riêng Biệt: Địa Ngục · Băng Giá · Biển Khơi · Sa Mạc
  const paletteByBiome: Record<
    BiomeId,
    {
      baseFill: string;
      tiles: [string, string, string];
      patchA: string;
      patchB: string;
      roadA: string;
      roadB: string;
      roadBorder: string;
      roadTrim: string;
      runeGlow: string;
      floraColor: string;
      sparkA: string;
      sparkB: string;
      vigColor: string;
    }
  > = {
    inferno: {
      baseFill: '#14080c',
      tiles: ['#190b10', '#210e14', '#291118'],
      patchA: '#3b1216',
      patchB: '#4f1814',
      roadA: '#2e2226',
      roadB: '#261b1f',
      roadBorder: '#0d0608',
      roadTrim: '#ff6b00',
      runeGlow: '#ff922b',
      floraColor: '#ff4d4f',
      sparkA: '#ff922b',
      sparkB: '#ffd43b',
      vigColor: 'rgba(28, 4, 6, 0.56)',
    },
    ice: {
      baseFill: '#0b1826',
      tiles: ['#0e2133', '#122a40', '#17344f'],
      patchA: '#1d4466',
      patchB: '#265780',
      roadA: '#2b4057',
      roadB: '#23364a',
      roadBorder: '#0a1521',
      roadTrim: '#74c0fc',
      runeGlow: '#a5f3fc',
      floraColor: '#99e9f2',
      sparkA: '#e7f5ff',
      sparkB: '#74c0fc',
      vigColor: 'rgba(5, 16, 30, 0.48)',
    },
    ocean: {
      baseFill: '#061521',
      tiles: ['#081d2e', '#0a253b', '#0d2e47'],
      patchA: '#0f3c4c',
      patchB: '#124e5c',
      roadA: '#163f4d',
      roadB: '#123542',
      roadBorder: '#04121a',
      roadTrim: '#20c997',
      runeGlow: '#38d9a9',
      floraColor: '#12b886',
      sparkA: '#96f2d7',
      sparkB: '#66d9e8',
      vigColor: 'rgba(3, 12, 24, 0.52)',
    },
    desert: {
      baseFill: '#3b250e',
      tiles: ['#4c3214', '#593b18', '#69461e'],
      patchA: '#7c5324',
      patchB: '#8f622c',
      roadA: '#6b5335',
      roadB: '#5c462c',
      roadBorder: '#291a0a',
      roadTrim: '#ffd43b',
      runeGlow: '#ffe066',
      floraColor: '#2f9e44',
      sparkA: '#ffe066',
      sparkB: '#ffa94d',
      vigColor: 'rgba(28, 15, 4, 0.44)',
    },
    abyss_sanctum: {
      baseFill: '#0c0512',
      tiles: ['#12081c', '#1a0b28', '#220f34'],
      patchA: '#2d1145',
      patchB: '#3b1557',
      roadA: '#261436',
      roadB: '#1d0e2b',
      roadBorder: '#07030b',
      roadTrim: '#ff1e3c',
      runeGlow: '#b15cff',
      floraColor: '#ff2a4b',
      sparkA: '#ff1e3c',
      sparkB: '#d0bfff',
      vigColor: 'rgba(12, 3, 20, 0.58)',
    },
    forest: {
      baseFill: '#0a1d11',
      tiles: ['#0e2616', '#13331d', '#194025'],
      patchA: '#1d4c2b',
      patchB: '#255c34',
      roadA: '#3d2f20',
      roadB: '#332619',
      roadBorder: '#0a140d',
      roadTrim: '#40c057',
      runeGlow: '#8ce99a',
      floraColor: '#51cf66',
      sparkA: '#b2f2bb',
      sparkB: '#ffe066',
      vigColor: 'rgba(6, 22, 10, 0.48)',
    },
  };

  const pal = paletteByBiome[biomeId] || paletteByBiome.inferno;

  ctx.fillStyle = pal.baseFill;
  ctx.fillRect(0, 0, viewW, viewH);

  const camOffsetX = Math.round(viewW / 2 - camPlayerX);
  const camOffsetY = Math.round(viewH / 2 - camPlayerY);

  const startCol = Math.floor((camPlayerX - viewW / 2) / TILE) - 1;
  const endCol = Math.ceil((camPlayerX + viewW / 2) / TILE) + 1;
  const startRow = Math.floor((camPlayerY - viewH / 2) / TILE) - 1;
  const endRow = Math.ceil((camPlayerY + viewH / 2) / TILE) + 1;

  ctx.save();
  ctx.translate(camOffsetX, camOffsetY);

  const pat1K = getBiome1KPattern(ctx, biomeId);
  if (pat1K) {
    ctx.fillStyle = pat1K;
    ctx.fillRect(startCol * TILE, startRow * TILE, (endCol - startCol + 1) * TILE, (endRow - startRow + 1) * TILE);
  }

  for (let col = startCol; col <= endCol; col++) {
    for (let row = startRow; row <= endRow; row++) {
      const tx = col * TILE;
      const ty = row * TILE;
      const r1 = hash2D(col, row);
      const r2 = hash2D(col + 17, row - 31);
      const r3 = hash2D(col * 3 + 7, row * 5 - 11);

      const waveOffsetX = Math.round(Math.sin(row * 0.28) * 1.4);
      const waveOffsetY = Math.round(Math.cos(col * 0.25) * 1.4);
      const isRoadH = Math.abs((((row + waveOffsetY) % 11) + 11) % 11 - 5) === 0;
      const isRoadV = Math.abs((((col + waveOffsetX) % 13) + 13) % 13 - 6) === 0;
      const isRoad = isRoadH || isRoadV;

      if (isRoad) {
        ctx.fillStyle = r1 > 0.5 ? pal.roadA : pal.roadB;
        ctx.fillRect(tx, ty, TILE, TILE);

        ctx.fillStyle = pal.roadBorder;
        if (isRoadH) {
          ctx.fillRect(tx, ty, TILE, 3);
          ctx.fillRect(tx, ty + TILE - 3, TILE, 3);
          ctx.fillStyle = pal.roadTrim;
          ctx.globalAlpha = 0.42;
          ctx.fillRect(tx, ty + 3, TILE, 2);
          ctx.fillRect(tx, ty + TILE - 5, TILE, 2);
          ctx.globalAlpha = 1;
        }
        if (isRoadV) {
          ctx.fillRect(tx, ty, 3, TILE);
          ctx.fillRect(tx + TILE - 3, ty, 3, TILE);
          ctx.fillStyle = pal.roadTrim;
          ctx.globalAlpha = 0.42;
          ctx.fillRect(tx + 3, ty, 2, TILE);
          ctx.fillRect(tx + TILE - 5, ty, 2, TILE);
          ctx.globalAlpha = 1;
        }

        if (r2 > 0.24) {
          ctx.fillStyle = 'rgba(255,255,255,0.08)';
          ctx.fillRect(tx + 9, ty + 11, 20, 15);
          ctx.fillRect(tx + 34, ty + 35, 19, 17);
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.fillRect(tx + 9, ty + 25, 20, 2);
          ctx.fillRect(tx + 34, ty + 51, 19, 2);
        }

        if (isRoadH && isRoadV) {
          const pulse = 0.5 + 0.32 * Math.sin(elapsed * 3.2 + col + row);
          ctx.strokeStyle = pal.runeGlow;
          ctx.globalAlpha = pulse;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(tx + 32, ty + 32, 18, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(tx + 32, ty + 32, 9, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        continue;
      }

      // Base Biome Tile overlay (1K texture is already active; skip per-tile micro-rects on plain ground for 60 FPS performance)
      if (!pat1K) {
        ctx.fillStyle = r1 < 0.34 ? pal.tiles[0] : r1 < 0.72 ? pal.tiles[1] : pal.tiles[2];
        ctx.fillRect(tx, ty, TILE, TILE);
      } else if (r1 <= 0.88 && r3 <= 0.94) {
        continue;
      }

      if (biomeId === 'inferno') {
        // Nền Magma đỏ rực + Dòng dung nham chảy + Đất bốc khói + Cột Đá Cổ Ngữ
        if (r2 < 0.34) {
          ctx.fillStyle = '#4a0f12';
          ctx.fillRect(tx + 8, ty + 12, 26, 16);
        } else if (r2 > 0.78) {
          ctx.fillStyle = '#661812';
          ctx.fillRect(tx + 24, ty + 20, 26, 18);
        }
        // Dòng dung nham chảy xuyên ô
        const isLavaRiver = Math.abs((((row * 2 + Math.round(Math.sin(col * 0.45) * 2)) % 9) + 9) % 9 - 4) === 0;
        if (isLavaRiver) {
          const flow = Math.sin(elapsed * 4 + col * 0.8) * 3;
          ctx.fillStyle = '#a61e1e';
          ctx.fillRect(tx, ty + 16, TILE, 30);
          ctx.fillStyle = '#e8590c';
          ctx.fillRect(tx, ty + 20, TILE, 22);
          ctx.fillStyle = '#ff922b';
          ctx.fillRect(tx, ty + 24, TILE, 14);
          ctx.fillStyle = '#ffe066';
          ctx.fillRect(tx + 10 + flow, ty + 27, 22, 6);
          ctx.fillRect(tx + 40 - flow, ty + 29, 14, 5);
        } else if (r3 > 0.55) {
          const lavaGlow = 0.52 + 0.42 * Math.sin(elapsed * 3.8 + col * 1.3 + row * 0.9);
          ctx.globalAlpha = lavaGlow;
          ctx.fillStyle = '#ff4400';
          ctx.fillRect(tx + 12, ty + 24, 24, 4);
          ctx.fillRect(tx + 30, ty + 28, 16, 4);
          ctx.globalAlpha = lavaGlow * 0.92;
          ctx.fillStyle = '#ffe066';
          ctx.fillRect(tx + 16, ty + 25, 12, 2);
          ctx.globalAlpha = 1;
        }
        // Đất bốc khói (Volcanic Smoke Vent)
        if (r1 > 0.86) {
          const smokeLift = (elapsed * 22 + r2 * 40) % 30;
          const smokeAlpha = Math.max(0, 0.58 - smokeLift / 52);
          ctx.fillStyle = '#14080a';
          ctx.fillRect(tx + 22, ty + 38, 14, 7);
          ctx.globalAlpha = smokeAlpha;
          ctx.fillStyle = '#6e4b50';
          ctx.beginPath();
          ctx.arc(tx + 29 + Math.sin(elapsed * 2 + col) * 4, ty + 35 - smokeLift, 7 + smokeLift * 0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        // Trụ Đá Obsidian Khắc Ấn Ký Rực Lửa
        if (r3 > 0.94 && !isLavaRiver) {
          const runePulse = 0.65 + 0.35 * Math.sin(elapsed * 4.5 + col);
          ctx.fillStyle = '#190b0f';
          ctx.fillRect(tx + 22, ty + 14, 16, 30);
          ctx.fillStyle = '#2d1218';
          ctx.fillRect(tx + 24, ty + 16, 12, 26);
          ctx.globalAlpha = runePulse;
          ctx.fillStyle = '#ff4d4f';
          ctx.fillRect(tx + 28, ty + 20, 4, 8);
          ctx.fillRect(tx + 26, ty + 31, 8, 3);
          ctx.fillStyle = '#ffd43b';
          ctx.fillRect(tx + 29, ty + 22, 2, 4);
          ctx.globalAlpha = 1;
        } else if (r1 < 0.14) {
          ctx.fillStyle = '#ff4d4f';
          ctx.fillRect(tx + 42, ty + 14, 5, 12);
          ctx.fillRect(tx + 47, ty + 18, 4, 8);
          ctx.fillStyle = '#ffd43b';
          ctx.fillRect(tx + 43, ty + 15, 2, 4);
        }
      } else if (biomeId === 'ice') {
        // Mặt đất tuyết trắng xóa + Cây thông phủ tuyết + Cây tuyết + Hộp quà + Băng Pha Lê
        if (r2 < 0.36) {
          ctx.fillStyle = '#c8e7ff';
          ctx.fillRect(tx + 6, ty + 10, 28, 18);
          ctx.fillStyle = '#f1f9ff';
          ctx.fillRect(tx + 10, ty + 13, 18, 10);
        } else if (r2 > 0.78) {
          ctx.fillStyle = '#2b618c';
          ctx.fillRect(tx + 24, ty + 26, 26, 18);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.fillRect(tx + 27, ty + 29, 14, 3);
        }
        if (r3 > 0.6) {
          ctx.strokeStyle = 'rgba(231, 245, 255, 0.38)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(tx + 10, ty + 16);
          ctx.lineTo(tx + 30, ty + 28);
          ctx.lineTo(tx + 46, ty + 22);
          ctx.stroke();
        }
        if (r1 > 0.87) {
          // Cây thông phủ tuyết trắng xóa
          ctx.fillStyle = '#4a3020';
          ctx.fillRect(tx + 29, ty + 42, 6, 10);
          ctx.fillStyle = '#1c5e42';
          ctx.beginPath();
          ctx.moveTo(tx + 32, ty + 12);
          ctx.lineTo(tx + 46, ty + 32);
          ctx.lineTo(tx + 18, ty + 32);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(tx + 32, ty + 22);
          ctx.lineTo(tx + 49, ty + 43);
          ctx.lineTo(tx + 15, ty + 43);
          ctx.closePath();
          ctx.fill();
          // Mũ tuyết trắng xóa phủ trên tán thông + sao vàng ngọn thông
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(tx + 32, ty + 12);
          ctx.lineTo(tx + 41, ty + 24);
          ctx.lineTo(tx + 23, ty + 24);
          ctx.closePath();
          ctx.fill();
          ctx.fillRect(tx + 20, ty + 30, 24, 3);
          ctx.fillStyle = '#ffe066';
          ctx.fillRect(tx + 30, ty + 9, 4, 4);
        } else if (r1 < 0.08) {
          // Cây tuyết trắng xóa pha lê
          ctx.fillStyle = '#d0ebff';
          ctx.fillRect(tx + 29, ty + 36, 5, 13);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(tx + 31, ty + 28, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#a5d8ff';
          ctx.beginPath();
          ctx.arc(tx + 27, ty + 25, 6, 0, Math.PI * 2);
          ctx.fill();
        } else if (r3 > 0.94) {
          // Hộp quà Giáng Sinh trên tuyết
          const boxCol = r2 > 0.5 ? '#e03131' : '#1971c2';
          ctx.fillStyle = '#0b0d0c';
          ctx.fillRect(tx + 22, ty + 24, 16, 14);
          ctx.fillStyle = boxCol;
          ctx.fillRect(tx + 23, ty + 25, 14, 12);
          ctx.fillStyle = '#ffd43b';
          ctx.fillRect(tx + 29, ty + 25, 2, 12);
          ctx.fillRect(tx + 23, ty + 30, 14, 2);
        } else if (r2 > 0.44 && r2 < 0.49) {
          // Tinh thể băng phát sáng
          ctx.fillStyle = '#74c0fc';
          ctx.fillRect(tx + 36, ty + 36, 5, 10);
          ctx.fillStyle = '#e7f5ff';
          ctx.fillRect(tx + 37, ty + 37, 2, 6);
        }
      } else if (biomeId === 'ocean') {
        // Đáy biển đầy nước + Rong biển + San hô đủ màu + Đàn cá bơi + Sao biển phát sáng
        const caustic = 0.12 + 0.1 * Math.sin(elapsed * 2.2 + col * 0.9 - row * 0.7);
        ctx.globalAlpha = caustic;
        ctx.fillStyle = '#66d9e8';
        ctx.fillRect(tx + 6, ty + 10, 48, 6);
        ctx.fillRect(tx + 12, ty + 36, 40, 5);
        ctx.globalAlpha = 1;

        if (r2 < 0.28) {
          ctx.fillStyle = pal.patchA;
          ctx.fillRect(tx + 12, ty + 18, 22, 16);
        }
        // Rong biển xanh ngọc uốn lượn
        if (r2 > 0.44) {
          const swayA = Math.round(Math.sin(elapsed * 2.8 + col * 0.9 + row * 0.5) * 3);
          const swayB = Math.round(Math.cos(elapsed * 2.6 + col * 0.7) * 2.5);
          ctx.fillStyle = '#0ca678';
          ctx.fillRect(tx + 14 + swayA, ty + 14, 3, 17);
          ctx.fillRect(tx + 20 + swayB, ty + 18, 3, 14);
          ctx.fillStyle = '#63e6be';
          ctx.fillRect(tx + 15 + swayA, ty + 14, 2, 8);
        }
        // San hô đủ màu sắc (Hồng, Cam, Tím, Vàng, Ngọc)
        if (r1 > 0.82) {
          const coralColors = ['#ff6b9d', '#ff922b', '#cc5de8', '#ffd43b', '#38d9a9'];
          const cCol = coralColors[Math.floor(r3 * coralColors.length) % coralColors.length];
          ctx.fillStyle = cCol;
          ctx.fillRect(tx + 38, ty + 16, 4, 12);
          ctx.fillRect(tx + 43, ty + 20, 4, 8);
          ctx.fillRect(tx + 34, ty + 21, 3, 7);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(tx + 39, ty + 16, 2, 2);
          ctx.fillRect(tx + 44, ty + 20, 2, 2);
        } else if (r1 < 0.08) {
          // Sao biển phát sáng dưới đáy đại dương
          ctx.fillStyle = '#ff922b';
          ctx.fillRect(tx + 26, ty + 42, 8, 3);
          ctx.fillRect(tx + 29, ty + 39, 3, 9);
          ctx.fillStyle = '#ffe066';
          ctx.fillRect(tx + 29, ty + 42, 2, 2);
        }
        // Cá đủ màu bơi lội dưới nước
        if (r3 > 0.88) {
          const swimX = Math.sin(elapsed * 1.8 + col + row) * 14;
          const swimY = Math.cos(elapsed * 2.4 + row) * 6;
          const fishCol = r2 > 0.5 ? '#ff922b' : r1 > 0.5 ? '#ffd43b' : '#ff6b9d';
          const fx = tx + 32 + swimX;
          const fy = ty + 42 + swimY;
          const dir = Math.cos(elapsed * 1.8 + col + row) >= 0 ? 1 : -1;
          ctx.fillStyle = fishCol;
          ctx.fillRect(fx - 4, fy - 2, 8, 5);
          ctx.fillRect(fx - dir * 7, fy - 3, 3, 7);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(fx + dir * 2, fy - 1, 2, 2);
        }
      } else {
        // Sa Mạc: Cồn cát vàng + Xương rồng + Kim tự tháp / Obelisk vàng + Bụi cỏ khô lăn
        if (r2 < 0.36) {
          ctx.fillStyle = pal.patchA;
          ctx.fillRect(tx + 6, ty + 18, 38, 7);
          ctx.fillRect(tx + 18, ty + 42, 34, 6);
        } else if (r2 > 0.8) {
          ctx.fillStyle = pal.patchB;
          ctx.fillRect(tx + 12, ty + 28, 34, 6);
        }
        ctx.fillStyle = 'rgba(255, 224, 102, 0.14)';
        ctx.fillRect(tx + 10, ty + 16, 32, 2);

        if (r3 > 0.955) {
          // Tháp Obelisk Vàng Sa Mạc Cổ Đại
          ctx.fillStyle = '#9c6f2e';
          ctx.beginPath();
          ctx.moveTo(tx + 32, ty + 8);
          ctx.lineTo(tx + 43, ty + 44);
          ctx.lineTo(tx + 21, ty + 44);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffd43b';
          ctx.beginPath();
          ctx.moveTo(tx + 32, ty + 8);
          ctx.lineTo(tx + 37, ty + 18);
          ctx.lineTo(tx + 27, ty + 18);
          ctx.closePath();
          ctx.fill();
        } else if (r1 > 0.88) {
          // Desert Cactus
          ctx.fillStyle = '#184e26';
          ctx.fillRect(tx + 28, ty + 14, 7, 18);
          ctx.fillRect(tx + 22, ty + 20, 6, 4);
          ctx.fillRect(tx + 22, ty + 16, 4, 6);
          ctx.fillRect(tx + 35, ty + 22, 6, 4);
          ctx.fillStyle = '#40c057';
          ctx.fillRect(tx + 30, ty + 15, 3, 15);
        } else if (r3 > 0.91) {
          // Sandstone Ruin Stone
          ctx.fillStyle = '#8d6e3f';
          ctx.fillRect(tx + 20, ty + 36, 16, 12);
          ctx.fillStyle = '#ffd43b';
          ctx.fillRect(tx + 26, ty + 39, 4, 4);
        }
      }
      if (biomeId === 'abyss_sanctum') {
        if (r2 < 0.34) {
          ctx.fillStyle = '#240f36';
          ctx.fillRect(tx + 8, ty + 14, 28, 16);
          ctx.fillStyle = '#ff1e3c';
          ctx.globalAlpha = 0.25;
          ctx.fillRect(tx + 12, ty + 18, 18, 3);
          ctx.globalAlpha = 1;
        }
        if (r3 > 0.92) {
          // Pulsing Obsidian Monolith & Abyssal Blood Rune
          const runePulse = 0.58 + 0.38 * Math.sin(elapsed * 4.5 + col + row);
          ctx.fillStyle = '#09040e';
          ctx.fillRect(tx + 22, ty + 12, 18, 32);
          ctx.fillStyle = '#2b133d';
          ctx.fillRect(tx + 24, ty + 14, 14, 28);
          ctx.globalAlpha = runePulse;
          ctx.fillStyle = '#ff1e3c';
          ctx.fillRect(tx + 29, ty + 18, 4, 12);
          ctx.fillRect(tx + 26, ty + 23, 10, 3);
          ctx.fillStyle = '#d0bfff';
          ctx.fillRect(tx + 30, ty + 20, 2, 4);
          ctx.globalAlpha = 1;
        } else if (r1 > 0.86) {
          // Abyssal Tentacle Root Tendril in ground
          ctx.fillStyle = '#3b0c2e';
          ctx.fillRect(tx + 14, ty + 36, 12, 5);
          ctx.fillStyle = '#ff2a4b';
          ctx.fillRect(tx + 18, ty + 37, 4, 3);
        }
      }
      if (biomeId === 'forest') {
        if (r2 < 0.36) {
          // Lush moss carpet & fallen leaves
          ctx.fillStyle = '#1b4332';
          ctx.fillRect(tx + 6, ty + 10, 32, 22);
          ctx.fillStyle = '#2d6a4f';
          ctx.fillRect(tx + 10, ty + 14, 22, 12);
          ctx.fillStyle = '#74c69d';
          ctx.fillRect(tx + 14, ty + 16, 6, 4);
        }
        if (r3 > 0.84) {
          // Ancient pixel tree canopy + trunk shadow
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.fillRect(tx + 18, ty + 42, 28, 10);
          ctx.fillStyle = '#4a2c16';
          ctx.fillRect(tx + 26, ty + 28, 12, 18);
          ctx.fillStyle = '#1b4332';
          ctx.fillRect(tx + 12, ty + 8, 40, 26);
          ctx.fillStyle = '#2d6a4f';
          ctx.fillRect(tx + 16, ty + 4, 32, 22);
          ctx.fillStyle = '#52b788';
          ctx.fillRect(tx + 20, ty + 6, 14, 10);
        } else if (r1 > 0.88) {
          // Wild glowing mushroom cluster
          ctx.fillStyle = '#e9ecef';
          ctx.fillRect(tx + 20, ty + 38, 4, 6);
          ctx.fillStyle = '#ff6b6b';
          ctx.fillRect(tx + 17, ty + 34, 10, 5);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(tx + 19, ty + 35, 2, 2);
          ctx.fillRect(tx + 23, ty + 36, 2, 2);
        }
      }
    }
  }

  ctx.restore();

  // === WEATHER & SPECIAL AMBIENT CREATURES/OBJECTS (SCREEN-SPACE PARALLAX) ===
  const cachedGrads = getCachedBgGradients(ctx, biomeId, viewW, viewH, wave, pal.vigColor);
  ctx.save();
  if (biomeId === 'inferno') {
    // Bầu trời địa ngục rực đỏ cam + khói & tàn lửa bay lên
    if (cachedGrads.hellSky) {
      ctx.fillStyle = cachedGrads.hellSky;
      ctx.fillRect(0, 0, viewW, viewH * 0.45);
    }

    for (let i = 0; i < 36; i++) {
      const seedX = hash2D(i * 13, 97);
      const seedY = hash2D(i * 29, 53);
      const px = ((seedX * viewW * 1.4 - camPlayerX * 0.25 + elapsed * (22 + (i % 5) * 6)) % viewW + viewW) % viewW;
      const py = ((seedY * viewH * 1.4 - camPlayerY * 0.25 - elapsed * (28 + (i % 4) * 7)) % viewH + viewH) % viewH;
      ctx.globalAlpha = 0.45 + 0.42 * Math.sin(elapsed * 4.5 + i);
      ctx.fillStyle = i % 3 === 0 ? '#ffe066' : i % 2 === 0 ? '#ff6b00' : '#ff2a4b';
      const sz = i % 4 === 0 ? 5 : 3.5;
      ctx.fillRect(px - sz * 0.5, py - sz * 0.5, sz, sz);
    }
  } else if (biomeId === 'ice') {
    // Cực Quang Bắc Cực (Aurora Borealis) + Tuyết rơi dày đặc
    if (cachedGrads.auroraGrad) {
      ctx.globalAlpha = 0.76 + 0.24 * Math.sin(elapsed * 0.7);
      ctx.fillStyle = cachedGrads.auroraGrad;
      ctx.fillRect(0, 0, viewW, viewH * 0.36);
      ctx.globalAlpha = 1;
    }

    for (let i = 0; i < 48; i++) {
      const seedX = hash2D(i * 17, 31);
      const seedY = hash2D(i * 41, 79);
      const px = ((seedX * viewW * 1.4 - camPlayerX * 0.25 + elapsed * (28 + (i % 4) * 8) + Math.sin(elapsed * 2 + i) * 14) % viewW + viewW) % viewW;
      const py = ((seedY * viewH * 1.4 - camPlayerY * 0.25 + elapsed * (56 + (i % 6) * 10)) % viewH + viewH) % viewH;
      ctx.globalAlpha = i % 3 === 0 ? 0.88 : 0.62;
      ctx.fillStyle = i % 4 === 0 ? '#a5f3fc' : '#ffffff';
      const sz = i % 5 === 0 ? 5.5 : i % 2 === 0 ? 4 : 3;
      ctx.fillRect(px - sz * 0.5, py - sz * 0.5, sz, sz);
    }
  } else if (biomeId === 'ocean') {
    // Dưới biển đầy nước xanh ngọc + tia nắng xuyên nước + Sứa phát quang + bọt khí
    ctx.fillStyle = 'rgba(12, 133, 153, 0.16)';
    ctx.fillRect(0, 0, viewW, viewH);

    // Tia sáng mặt trời xuyên xuống đáy biển
    for (let r = 0; r < 5; r++) {
      const rayX = viewW * (0.1 + r * 0.22) + Math.sin(elapsed * 0.6 + r) * 28;
      ctx.fillStyle = 'rgba(150, 242, 215, 0.09)';
      ctx.beginPath();
      ctx.moveTo(rayX, 0);
      ctx.lineTo(rayX + 75, 0);
      ctx.lineTo(rayX + 190, viewH);
      ctx.lineTo(rayX + 45, viewH);
      ctx.closePath();
      ctx.fill();
    }

    // Sứa Biển Phát Quang (Bioluminescent Jellyfish)
    for (let j = 0; j < 4; j++) {
      const jx = ((hash2D(j * 31, 17) * viewW - camPlayerX * 0.2 + Math.sin(elapsed * 0.9 + j) * 24) % viewW + viewW) % viewW;
      const jy = ((hash2D(j * 53, 41) * viewH - camPlayerY * 0.2 - elapsed * (14 + j * 3)) % viewH + viewH) % viewH;
      const pulse = 1 + Math.sin(elapsed * 3.5 + j) * 0.15;
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = j % 2 === 0 ? '#f783ac' : '#66d9e8';
      ctx.beginPath();
      ctx.arc(jx, jy, 9 * pulse, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = j % 2 === 0 ? '#fcc2d7' : '#99e9f2';
      ctx.lineWidth = 1.5;
      for (let t = -2; t <= 2; t += 2) {
        ctx.beginPath();
        ctx.moveTo(jx + t * 2.5, jy);
        ctx.lineTo(jx + t * 2.5 + Math.sin(elapsed * 5 + t) * 3, jy + 12);
        ctx.stroke();
      }
    }

    for (let i = 0; i < 32; i++) {
      const seedX = hash2D(i * 19, 61);
      const seedY = hash2D(i * 37, 83);
      const px = ((seedX * viewW * 1.4 - camPlayerX * 0.25 + Math.sin(elapsed * 2 + i) * 18) % viewW + viewW) % viewW;
      const py = ((seedY * viewH * 1.4 - camPlayerY * 0.25 - elapsed * (24 + (i % 5) * 6)) % viewH + viewH) % viewH;
      ctx.globalAlpha = 0.58;
      ctx.strokeStyle = i % 2 === 0 ? '#96f2d7' : '#66d9e8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, i % 3 === 0 ? 4.4 : 2.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    // Sa mạc: Thời tiết mùa hè trời nắng chói + Bụi cỏ khô lăn + Cát bay + Ảo ảnh nhiệt
    if (cachedGrads.sunGrad) {
      ctx.fillStyle = cachedGrads.sunGrad;
      ctx.fillRect(0, 0, viewW, viewH);
    }

    // Tia nắng mùa hè chói chang
    for (let s = 0; s < 4; s++) {
      ctx.fillStyle = 'rgba(255, 236, 153, 0.08)';
      ctx.beginPath();
      ctx.moveTo(viewW * 0.9, 0);
      ctx.lineTo(viewW, 0);
      ctx.lineTo(viewW * (0.18 + s * 0.21), viewH);
      ctx.lineTo(viewW * (0.06 + s * 0.21), viewH);
      ctx.closePath();
      ctx.fill();
    }

    // Bụi cỏ khô lăn tròn trên sa mạc (Rolling Tumbleweeds!)
    for (let t = 0; t < 6; t++) {
      const seedY = hash2D(t * 43, 19);
      const tx = ((seedY * viewW + elapsed * (95 + t * 24) - camPlayerX * 0.35) % (viewW + 120) + (viewW + 120)) % (viewW + 120) - 60;
      const bounce = Math.abs(Math.sin(elapsed * 5 + t * 1.7)) * 12;
      const ty = ((hash2D(t * 11, 73) * viewH - camPlayerY * 0.35) % viewH + viewH) % viewH - bounce;
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(elapsed * (4.5 + t));
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = '#6b4214';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#a86b24';
      ctx.beginPath();
      ctx.moveTo(-9, -3);
      ctx.lineTo(9, 4);
      ctx.moveTo(-4, 9);
      ctx.lineTo(5, -9);
      ctx.moveTo(-7, -7);
      ctx.lineTo(7, 7);
      ctx.stroke();
      ctx.restore();
    }

    // Hạt cát vàng bay theo gió
    for (let i = 0; i < 32; i++) {
      const seedX = hash2D(i * 13, 97);
      const seedY = hash2D(i * 29, 53);
      const px = ((seedX * viewW * 1.4 - camPlayerX * 0.25 + elapsed * (85 + (i % 6) * 16)) % viewW + viewW) % viewW;
      const py = ((seedY * viewH * 1.4 - camPlayerY * 0.25 + elapsed * (10 + (i % 3) * 3)) % viewH + viewH) % viewH;
      ctx.globalAlpha = 0.48;
      ctx.fillStyle = i % 2 === 0 ? '#ffe066' : '#ffa94d';
      ctx.fillRect(px, py, 3.5, 2);
    }
  }
  if (biomeId === 'abyss_sanctum') {
    if (cachedGrads.hellSky) {
      ctx.fillStyle = cachedGrads.hellSky;
      ctx.fillRect(0, 0, viewW, viewH * 0.42);
    }
    for (let i = 0; i < 38; i++) {
      const seedX = hash2D(i * 19, 83);
      const seedY = hash2D(i * 31, 47);
      const px = ((seedX * viewW * 1.4 - camPlayerX * 0.25 + Math.sin(elapsed * 1.4 + i) * 18) % viewW + viewW) % viewW;
      const py = ((seedY * viewH * 1.4 - camPlayerY * 0.25 - elapsed * (24 + (i % 4) * 6)) % viewH + viewH) % viewH;
      ctx.globalAlpha = 0.5 + 0.4 * Math.sin(elapsed * 4 + i);
      ctx.fillStyle = i % 3 === 0 ? '#d0bfff' : i % 2 === 0 ? '#ff1e3c' : '#9c36b5';
      const sz = i % 4 === 0 ? 5 : 3.5;
      ctx.fillRect(px - sz * 0.5, py - sz * 0.5, sz, sz);
    }
  }
  if (biomeId === 'forest') {
    for (let i = 0; i < 36; i++) {
      const seedX = hash2D(i * 17, 61);
      const seedY = hash2D(i * 29, 43);
      const px = ((seedX * viewW * 1.3 - camPlayerX * 0.22 + Math.sin(elapsed * 1.8 + i) * 26) % viewW + viewW) % viewW;
      const py = ((seedY * viewH * 1.3 - camPlayerY * 0.22 + Math.cos(elapsed * 1.2 + i) * 14) % viewH + viewH) % viewH;
      ctx.globalAlpha = 0.45 + 0.45 * Math.sin(elapsed * 3.5 + i);
      ctx.fillStyle = i % 3 === 0 ? '#ffe066' : i % 2 === 0 ? '#8ce99a' : '#40c057';
      ctx.fillRect(px - 2, py - 2, 4, 4);
    }
  }
  ctx.restore();

  // Wave Escalation Tint + Cached Atmospheric Vignette
  if (cachedGrads.vig) {
    ctx.fillStyle = cachedGrads.vig;
    ctx.fillRect(0, 0, viewW, viewH);
  }
}

// ===== 5X / 4X HI-RES PIXEL ART ENGINE WITH ZERO-LAG BITMAP CACHING =====
interface HiResSpan {
  r: number;
  c0: number;
  c1: number;
  ch: string;
}

interface CompiledHiResSprite {
  w: number;
  h: number;
  spans: HiResSpan[];
  usedChars: string[];
}

const shadeColorCache = new Map<string, string>();

function shadeHexColor(hex: string, factor: number): string {
  const key = `${hex}_${factor}`;
  const hit = shadeColorCache.get(key);
  if (hit) return hit;

  let r = 128;
  let g = 128;
  let b = 128;
  if (hex.startsWith('#')) {
    const clean = hex.length === 4
      ? `${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`
      : hex.slice(1, 7);
    const num = parseInt(clean, 16);
    if (!Number.isNaN(num)) {
      r = (num >> 16) & 255;
      g = (num >> 8) & 255;
      b = num & 255;
    }
  }
  if (factor >= 0) {
    r = Math.round(r + (255 - r) * factor);
    g = Math.round(g + (255 - g) * factor);
    b = Math.round(b + (255 - b) * factor);
  } else {
    const f = 1 + factor;
    r = Math.round(r * f);
    g = Math.round(g * f);
    b = Math.round(b * f);
  }
  r = Math.max(0, Math.min(255, r));
  g = Math.max(0, Math.min(255, g));
  b = Math.max(0, Math.min(255, b));
  const out = `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
  shadeColorCache.set(key, out);
  return out;
}

const hiResGearCache = new Map<string, CompiledHiResSprite>();
const hiResHeroCache = new Map<string, CompiledHiResSprite>();
const hiResEnemyCache = new Map<string, CompiledHiResSprite>();

function extractUsedChars(spans: HiResSpan[]): string[] {
  const seen = new Set<string>();
  for (let i = 0; i < spans.length; i++) {
    seen.add(spans[i].ch);
  }
  return Array.from(seen).sort();
}

const GEAR_RES_SCALE = 21; // 21x Ultra-Crisp Pixel Density (3.06x more pixels than 12x!) for Vehicles, Guns, Shields & Bosses

function compileHiResGearGrid(
  cacheKey: string,
  baseRows: string[],
  kind: 'veh_side' | 'veh_front' | 'veh_back' | 'gun' | 'shield' | 'boss',
  id: string
): CompiledHiResSprite {
  const cached = hiResGearCache.get(cacheKey);
  if (cached) return cached;

  const bh = baseRows.length;
  const bw = baseRows[0].length;
  const scale = GEAR_RES_SCALE;
  const hw = bw * scale;
  const hh = bh * scale;
  const grid: string[][] = Array.from({ length: hh }, () => Array<string>(hw).fill('.'));

  const at = (r: number, c: number) => (r >= 0 && r < bh && c >= 0 && c < bw ? baseRows[r][c] : '.');
  const isSolid = (ch: string) => ch !== '.';

  // Step 1: 21x Subpixel Upscale + Smooth 4-Step Curved Chamfered Contours
  const chDepth = 4;
  for (let r = 0; r < bh; r++) {
    for (let c = 0; c < bw; c++) {
      const ch = at(r, c);
      if (ch === '.') continue;
      const n = at(r - 1, c);
      const s = at(r + 1, c);
      const w = at(r, c - 1);
      const e = at(r, c + 1);

      const rr = r * scale;
      const cc = c * scale;
      for (let dr = 0; dr < scale; dr++) {
        for (let dc = 0; dc < scale; dc++) {
          grid[rr + dr][cc + dc] = ch;
        }
      }

      if (ch === 'B') {
        if (!isSolid(n) && !isSolid(w) && isSolid(e) && isSolid(s)) {
          for (let dr = 0; dr < chDepth; dr++) {
            for (let dc = 0; dc < chDepth - dr; dc++) grid[rr + dr][cc + dc] = '.';
          }
        }
        if (!isSolid(n) && !isSolid(e) && isSolid(w) && isSolid(s)) {
          for (let dr = 0; dr < chDepth; dr++) {
            for (let dc = 0; dc < chDepth - dr; dc++) grid[rr + dr][cc + scale - 1 - dc] = '.';
          }
        }
        if (!isSolid(s) && !isSolid(w) && isSolid(e) && isSolid(n)) {
          for (let dr = 0; dr < chDepth; dr++) {
            for (let dc = 0; dc < chDepth - dr; dc++) grid[rr + scale - 1 - dr][cc + dc] = '.';
          }
        }
        if (!isSolid(s) && !isSolid(e) && isSolid(w) && isSolid(n)) {
          for (let dr = 0; dr < chDepth; dr++) {
            for (let dc = 0; dc < chDepth - dr; dc++) grid[rr + scale - 1 - dr][cc + scale - 1 - dc] = '.';
          }
        }
        // Taper tip ends smoothly
        if (!isSolid(n) && !isSolid(w) && !isSolid(e) && isSolid(s)) {
          grid[rr][cc] = '.';
          grid[rr][cc + 1] = '.';
          grid[rr + 1][cc] = '.';
          grid[rr][cc + scale - 1] = '.';
          grid[rr][cc + scale - 2] = '.';
          grid[rr + 1][cc + scale - 1] = '.';
        }
      } else {
        if (n === 'B' && w === 'B' && isSolid(s) && isSolid(e)) {
          grid[rr][cc] = 'B';
          grid[rr][cc + 1] = 'B';
          grid[rr + 1][cc] = 'B';
        }
        if (n === 'B' && e === 'B' && isSolid(s) && isSolid(w)) {
          grid[rr][cc + scale - 1] = 'B';
          grid[rr][cc + scale - 2] = 'B';
          grid[rr + 1][cc + scale - 1] = 'B';
        }
        if (s === 'B' && w === 'B' && isSolid(n) && isSolid(e)) {
          grid[rr + scale - 1][cc] = 'B';
          grid[rr + scale - 1][cc + 1] = 'B';
          grid[rr + scale - 2][cc] = 'B';
        }
        if (s === 'B' && e === 'B' && isSolid(n) && isSolid(w)) {
          grid[rr + scale - 1][cc + scale - 1] = 'B';
          grid[rr + scale - 1][cc + scale - 2] = 'B';
          grid[rr + scale - 2][cc + scale - 1] = 'B';
        }
      }
    }
  }

  // Re-establish continuous multi-pass chamfered outer outline along curved slopes
  for (let pass = 0; pass < 3; pass++) {
    const snap = grid.map((row) => [...row]);
    for (let r = 1; r < hh - 1; r++) {
      for (let c = 1; c < hw - 1; c++) {
        if (snap[r][c] !== '.') continue;
        const innerBR = snap[r + 1][c + 1];
        const innerBL = snap[r + 1][c - 1];
        const innerTR = snap[r - 1][c + 1];
        const innerTL = snap[r - 1][c - 1];
        if (snap[r + 1][c] === 'B' && snap[r][c + 1] === 'B' && innerBR !== '.' && innerBR !== 'B') {
          grid[r][c] = 'B';
        } else if (snap[r + 1][c] === 'B' && snap[r][c - 1] === 'B' && innerBL !== '.' && innerBL !== 'B') {
          grid[r][c] = 'B';
        } else if (snap[r - 1][c] === 'B' && snap[r][c + 1] === 'B' && innerTR !== '.' && innerTR !== 'B') {
          grid[r][c] = 'B';
        } else if (snap[r - 1][c] === 'B' && snap[r][c - 1] === 'B' && innerTL !== '.' && innerTL !== 'B') {
          grid[r][c] = 'B';
        }
      }
    }
  }

  const setPx = (r: number, c: number, ch: string) => {
    if (r >= 0 && r < hh && c >= 0 && c < hw) grid[r][c] = ch;
  };
  const getPx = (r: number, c: number) => (r >= 0 && r < hh && c >= 0 && c < hw ? grid[r][c] : '.');
  const sx = (c: number) => Math.round((c * scale) / 4);
  const sy = (r: number) => Math.round((r * scale) / 4);

  // Step 2: 21x Multi-Stage 3D Metallic Beveling, Glass Glare & Tire Treads
  const orig = grid.map((row) => [...row]);
  for (let r = 2; r < hh - 2; r++) {
    for (let c = 2; c < hw - 2; c++) {
      const ch = orig[r][c];
      if (ch === '.' || ch === 'B') continue;
      const up = orig[r - 1][c];
      const up2 = orig[r - 2][c];
      const up3 = orig[r - 3]?.[c];
      const dn = orig[r + 1][c];
      const dn2 = orig[r + 2][c];
      const lf = orig[r][c - 1];
      const lf2 = orig[r][c - 2];
      const rt = orig[r][c + 1];

      // 3-Stage Specular Top-Left Rim Bevel (crest '1'/'W' -> bright 'H' -> soft 'h')
      const isPaintOrMetal = ch === 'M' || ch === 'T' || ch === 'S' || ch === 'P' || ch === 'D' || ch === 'G' || ch === 'C' || ch === 'R';
      if ((up === 'B' || up === '.') && isPaintOrMetal) {
        grid[r][c] = ch === 'T' || ch === 'S' ? '2' : 'H';
      } else if ((up2 === 'B' || up2 === '.') && isPaintOrMetal) {
        grid[r][c] = ch === 'T' || ch === 'S' ? 'H' : 'h';
      } else if (up3 === 'B' && (ch === 'M' || ch === 'T' || ch === 'S')) {
        grid[r][c] = ch === 'M' ? 'h' : 'H';
      } else if ((lf === 'B' || lf === '.' || lf2 === 'B') && (ch === 'M' || ch === 'S' || ch === 'T')) {
        grid[r][c] = lf === 'B' ? 'H' : 'h';
      } else if ((ch === 'M' || ch === 'S' || ch === 'T') && r % 7 === 2 && (r + c * 2) % 11 === 0) {
        // Fine brushed-steel CNC micro-sheen
        grid[r][c] = ch === 'M' ? 'h' : 'H';
      } else if (ch === 'M' && (r * 3 + c) % 19 === 0) {
        grid[r][c] = 'z';
      }

      // 3-Stage Lower/Trailing Ambient Occlusion Shadow Bevel
      if ((dn === 'B' || dn === '.') && (ch === 'M' || ch === 'T' || ch === 'P' || ch === 'S' || ch === 's' || ch === 'N' || ch === 'R' || ch === 'G')) {
        grid[r][c] = ch === 'N' ? 'n' : ch === 'T' || ch === 'S' ? 'z' : 'a';
      } else if ((dn2 === 'B' || rt === 'B') && (ch === 'M' || ch === 'P' || ch === 'G' || ch === 'T' || ch === 'S')) {
        grid[r][c] = ch === 'T' || ch === 'S' ? 'z' : 'd';
      } else if (orig[r + 3]?.[c] === 'B' && (ch === 'M' || ch === 'P')) {
        grid[r][c] = 'd';
      }

      // Sleek Multi-Band Diagonal Sky Reflection on Windshields & Visors
      if (ch === 'W' && (kind === 'veh_side' || kind === 'veh_front' || kind === 'veh_back')) {
        const mod = (r + c) % 14;
        if (mod <= 2) grid[r][c] = '2';
        else if (mod === 3 || mod === 4) grid[r][c] = 'W';
        else if (mod >= 6 && mod <= 8) grid[r][c] = 'f';
        else if (mod >= 10 && mod <= 11) grid[r][c] = 'g';
      }

      // Sculpted Tire Outer Rubber Lug Treads
      if (ch === 'K' && r >= hh - 10 * (scale / 2)) {
        if ((up === 'B' || dn === 'B' || lf === 'B' || rt === 'B') && (r + c) % 4 === 0) {
          grid[r][c] = 'q';
        }
      }
    }
  }

  // Step 3: 21x Ultra-Detailed Micro-Sculpting
  if (kind === 'veh_side') {
    for (let c = sx(16); c < hw - sx(12); c++) {
      const pBelt = getPx(sy(23), c);
      if (pBelt !== '.' && pBelt !== 'B' && pBelt !== 'W' && pBelt !== 'g' && pBelt !== 'f' && pBelt !== '2') {
        setPx(sy(23), c, c % 11 === 0 ? '2' : 'd');
        setPx(sy(23) + 1, c, 'h');
      }
      const pSkirt = getPx(sy(31), c);
      if (pSkirt !== '.' && pSkirt !== 'B') {
        setPx(sy(31), c, c % 9 === 0 ? 'H' : 'q');
        setPx(sy(32), c, 'a');
      }
    }
    if (!id.startsWith('tank_') && id !== 'titan_tank' && id !== 'phantom_hover') {
      // Crisp door shut-lines & aerodynamic fender seams
      for (let r = sy(14); r <= sy(30); r++) {
        const p = getPx(r, sx(44));
        if (p !== '.' && p !== 'B' && p !== 'W' && p !== 'g' && p !== 'f') {
          setPx(r, sx(44), 'q');
          setPx(r, sx(44) + 1, 'h');
        }
      }
      for (let r = sy(16); r <= sy(28); r++) {
        const p = getPx(r, sx(64));
        if (p !== '.' && p !== 'B' && p !== 'W' && p !== 'g' && p !== 'f') {
          setPx(r, sx(64), 'd');
          setPx(r, sx(64) + 1, 'h');
        }
      }
      // Sculpted metallic door handle & wing mirror housing
      if (getPx(sy(20), sx(39)) !== '.' && getPx(sy(20), sx(39)) !== 'B') {
        setPx(sy(19), sx(38), 'H');
        setPx(sy(19), sx(39), '2');
        setPx(sy(19), sx(40), '2');
        setPx(sy(19), sx(41), 'H');
        setPx(sy(20), sx(39), 'q');
        setPx(sy(20), sx(40), 'q');
      }
      if (getPx(sy(17), sx(57)) !== '.' && getPx(sy(17), sx(57)) !== 'B') {
        setPx(sy(16), sx(56), 'B');
        setPx(sy(16), sx(57), '2');
        setPx(sy(16), sx(58), 'W');
        setPx(sy(16), sx(59), 'B');
        setPx(sy(17), sx(57), 'T');
        setPx(sy(17), sx(58), 'd');
      }
      // Front hood cooling louvers
      for (const vc of [sx(67), sx(71), sx(75), sx(79)]) {
        if (getPx(sy(20), vc) !== '.' && getPx(sy(20), vc) !== 'B') {
          setPx(sy(20), vc, 'q');
          setPx(sy(20), vc + 1, 'q');
          setPx(sy(20), vc + 2, 'q');
          setPx(sy(21), vc, 'H');
          setPx(sy(21), vc + 1, 'H');
        }
      }
      // Flared fender wheel-arch trim
      for (const wc of [sx(18), hw - sx(22)]) {
        for (let dc = -sx(6); dc <= sx(6); dc++) {
          const arcR = sy(34) + Math.floor(Math.abs(dc) * 0.68);
          if (getPx(arcR, wc + dc) !== '.' && getPx(arcR, wc + dc) !== 'B') {
            setPx(arcR, wc + dc, Math.abs(dc) % 4 === 0 ? '2' : 'q');
            setPx(arcR + 1, wc + dc, 'H');
          }
        }
      }
    } else if (id.startsWith('tank_') || id === 'titan_tank' || id === 'inferno_drill') {
      for (let c = sx(12); c < hw - sx(12); c += sx(7)) {
        for (let r = sy(27); r <= sy(34); r++) {
          if (getPx(r, c) !== '.' && getPx(r, c) !== 'B') setPx(r, c, 'q');
        }
        if (getPx(sy(28), c + sx(3)) !== '.' && getPx(sy(28), c + sx(3)) !== 'B') {
          setPx(sy(28), c + sx(3), '2');
          setPx(sy(29), c + sx(3), 'H');
        }
        if (getPx(sy(38), c + sx(2)) !== '.' && getPx(sy(38), c + sx(2)) !== 'B') {
          setPx(sy(38), c + sx(2), 'H');
          setPx(sy(39), c + sx(2), 'z');
        }
      }
      for (let c = sx(14); c <= sx(26); c += 5) {
        if (getPx(sy(16), c) !== '.' && getPx(sy(16), c) !== 'B') setPx(sy(16), c, 'q');
      }
      // Double-row riveted ERA hull seams & armored steel bolt caps
      for (let c = sx(14); c < hw - sx(14); c += sx(5)) {
        for (const rr of [sy(24), sy(32)]) {
          if (getPx(rr, c) !== '.' && getPx(rr, c) !== 'B') {
            setPx(rr, c, '2');
            setPx(rr, c + 1, 'H');
            setPx(rr + 1, c, 'q');
            setPx(rr + 1, c + 1, 'z');
          }
        }
      }
    }
    // Realistic brushed armor panel seams & micro-rivets along vehicle body
    for (let c = sx(16); c < hw - sx(16); c += sx(6)) {
      if (getPx(sy(21), c) !== '.' && getPx(sy(21), c) !== 'B' && getPx(sy(21), c) !== 'W') {
        setPx(sy(21), c, '2');
        setPx(sy(22), c, 'q');
      }
    }
    // Multi-element crystalline headlight & sculpted taillight
    if (getPx(sy(22), hw - sx(8)) !== '.' && getPx(sy(22), hw - sx(8)) !== 'B') {
      setPx(sy(21), hw - sx(8), '2');
      setPx(sy(21), hw - sx(7), '2');
      setPx(sy(21), hw - sx(6), 'W');
      setPx(sy(22), hw - sx(7), 'E');
      setPx(sy(22), hw - sx(6), 'E');
      setPx(sy(23), hw - sx(7), 'H');
    }
    if (getPx(sy(23), sx(6)) !== '.' && getPx(sy(23), sx(6)) !== 'B') {
      setPx(sy(22), sx(5), 'R');
      setPx(sy(23), sx(5), 'R');
      setPx(sy(24), sx(5), 'E');
      setPx(sy(25), sx(4), 'H');
      setPx(sy(26), sx(4), 'q');
      setPx(sy(27), sx(4), '2');
      if (getPx(sy(22), sx(28)) !== '.' && getPx(sy(22), sx(28)) !== 'B') {
        setPx(sy(21), sx(27), 'q');
        setPx(sy(21), sx(28), 'H');
        setPx(sy(22), sx(27), 'q');
        setPx(sy(22), sx(28), 'z');
      }
    }
  } else if (kind === 'veh_front' || kind === 'veh_back') {
    const mid = Math.floor(hw / 2);
    // Crisp radiator mesh grille & vertical chrome ribs
    for (let r = sy(36); r <= sy(42); r++) {
      for (let c = mid - sx(12); c <= mid + sx(12); c++) {
        if (getPx(r, c) !== '.' && getPx(r, c) !== 'B') {
          setPx(r, c, (r + c) % 3 === 0 ? 'q' : r === sy(36) ? '2' : c % 6 === 0 ? 'H' : 'z');
        }
      }
    }
    for (let r = sy(24); r <= sy(34); r++) {
      if (getPx(r, mid - sx(8)) !== '.' && getPx(r, mid - sx(8)) !== 'B') setPx(r, mid - sx(8), '2');
      if (getPx(r, mid + sx(8)) !== '.' && getPx(r, mid + sx(8)) !== 'B') setPx(r, mid + sx(8), '2');
    }
    for (const rc of [mid - sx(9), mid + sx(8)]) {
      if (getPx(sy(6), rc) !== '.' && getPx(sy(6), rc) !== 'B') {
        setPx(sy(6), rc, 'H');
        setPx(sy(6), rc + 1, '2');
      }
    }
    for (const rc of [mid - sx(14), mid + sx(13)]) {
      if (getPx(sy(28), rc) !== '.' && getPx(sy(28), rc) !== 'B') {
        setPx(sy(28), rc, '2');
        setPx(sy(29), rc, 'q');
      }
    }
    for (let r = sy(18); r <= sy(46); r += 5) {
      if (getPx(r, sx(6)) === 'K') setPx(r, sx(6), 'q');
      if (getPx(r, sx(7)) === 'K') setPx(r, sx(7), 'q');
      if (getPx(r, hw - sx(7)) === 'K') setPx(r, hw - sx(7), 'q');
      if (getPx(r, hw - sx(8)) === 'K') setPx(r, hw - sx(8), 'q');
    }
  } else if (kind === 'gun') {
    const isMelee = id === 'shock_baton' || id === 'void_katana';
    if (!isMelee) {
      // High-detail Picatinny rail teeth on upper receiver
      for (let c = sx(26); c <= sx(72); c += 6) {
        if (getPx(sy(9), c) === 'B' && getPx(sy(11), c) !== '.' && getPx(sy(11), c) !== 'B') {
          setPx(sy(8), c, 'S');
          setPx(sy(8), c + 1, '2');
          setPx(sy(8), c + 2, 'H');
          setPx(sy(7), c, 'B');
          setPx(sy(7), c + 1, 'B');
          setPx(sy(7), c + 2, 'B');
        }
      }
      // Sculpted trigger guard + curved chrome trigger
      if (getPx(sy(23), sx(28)) === 'B' && getPx(sy(26), sx(28)) === '.') {
        for (let r = sy(24); r <= sy(29); r++) setPx(r, sx(27), 'B');
        for (let c = sx(27); c <= sx(39); c++) setPx(sy(29), c, 'B');
        for (let r = sy(24); r <= sy(29); r++) setPx(r, sx(39), 'B');
        setPx(sy(24), sx(34), '2');
        setPx(sy(25), sx(34), 'S');
        setPx(sy(26), sx(33), 'S');
        setPx(sy(27), sx(33), 'z');
        setPx(sy(23), sx(25), 'H');
      }
      // Diamond-knurled pistol grip texture
      for (let r = sy(28); r <= sy(42); r++) {
        for (let c = sx(16); c <= sx(32); c++) {
          const cur = getPx(r, c);
          if ((cur === 'N' || cur === 'K' || cur === 'D' || cur === 'Y') && (r + c) % 3 === 0) {
            setPx(r, c, cur === 'N' ? 'n' : cur === 'Y' ? 'y' : 'q');
          }
        }
      }
      // Metallic ejection port & bolt carrier gleam
      if (getPx(sy(14), sx(40)) !== '.' && getPx(sy(14), sx(40)) !== 'B') {
        for (let ec = sx(38); ec <= sx(44); ec++) {
          setPx(sy(13), ec, '2');
          setPx(sy(14), ec, 'S');
          setPx(sy(15), ec, 'q');
        }
      }
      // Cooling barrel shroud vents
      for (let vc = sx(54); vc <= sx(78); vc += sx(4)) {
        if (getPx(sy(15), vc) !== '.' && getPx(sy(15), vc) !== 'B') {
          setPx(sy(14), vc, 'q');
          setPx(sy(15), vc, 'q');
          setPx(sy(14), vc + 1, '2');
        }
      }
      // Machined barrel fluting + upper slide gleam & receiver pin rivets
      for (let fc = sx(44); fc <= sx(84); fc += 3) {
        if (getPx(sy(12), fc) !== '.' && getPx(sy(12), fc) !== 'B') {
          setPx(sy(12), fc, fc % 9 === 0 ? '2' : 'H');
        }
        if (getPx(sy(17), fc) !== '.' && getPx(sy(17), fc) !== 'B') {
          setPx(sy(17), fc, 'q');
        }
      }
      for (const rc of [sx(26), sx(34), sx(46), sx(58)]) {
        if (getPx(sy(20), rc) !== '.' && getPx(sy(20), rc) !== 'B') {
          setPx(sy(20), rc, '2');
          setPx(sy(21), rc, 'q');
        }
      }
    }

    if (id === 'pistol_silver') {
      for (const sc of [sx(20), sx(23), sx(26), sx(29), sx(32)]) {
        for (let sr = sy(11); sr <= sy(16); sr++) {
          setPx(sr, sc, sr % 2 === 0 ? 'q' : 'z');
        }
      }
      setPx(sy(6), sx(82), 'B');
      setPx(sy(7), sx(82), 'L');
      setPx(sy(8), sx(82), '2');
      for (let c = sx(16); c <= sx(26); c++) setPx(sy(44), c, c % 3 === 0 ? 'H' : 'z');
    } else if (id === 'shotgun_storm') {
      for (let rc = sx(46); rc <= sx(62); rc += sx(3)) {
        setPx(sy(20), rc, 'n');
        setPx(sy(21), rc, 'Y');
        setPx(sy(22), rc, 'n');
      }
      for (const sc of [sx(29), sx(33), sx(37), sx(41)]) {
        setPx(sy(15), sc, 'R');
        setPx(sy(16), sc, 'R');
        setPx(sy(17), sc, 'Y');
      }
      setPx(sy(14), sx(90), 'q');
      setPx(sy(18), sx(90), 'q');
    } else if (id === 'smg_viper') {
      for (let vc = sx(68); vc <= sx(84); vc += sx(3)) {
        setPx(sy(14), vc, 'q');
        setPx(sy(18), vc, 'q');
      }
      setPx(sy(4), sx(36), 'L');
      setPx(sy(4), sx(37), '2');
      setPx(sy(5), sx(36), 'L');
      for (let wr = sy(31); wr <= sy(37); wr += 3) {
        setPx(wr, sx(48), 'Y');
        setPx(wr, sx(49), 'Y');
      }
    } else if (id === 'flame_blaster' || id === 'flamethrower_continuous') {
      for (let r = sy(29); r <= sy(33); r++) {
        for (let c = sx(61); c <= sx(65); c++) {
          setPx(r, c, r === sy(29) || r === sy(33) || c === sx(61) || c === sx(65) ? 'B' : '2');
        }
      }
      setPx(sy(31), sx(63), 'R');
      setPx(sy(30), sx(64), 'R');
      for (let vc = sx(54); vc <= sx(76); vc += sx(3)) {
        setPx(sy(15), vc, 'B');
        setPx(sy(16), vc, 'B');
      }
      setPx(sy(20), sx(88), 'O');
      setPx(sy(21), sx(89), 'Y');
      setPx(sy(22), sx(88), '2');
    } else if (id === 'plasma_cannon' || id === 'laser_cannon_super' || id === 'cryo_laser_beam') {
      for (const cc of [sx(44), sx(56), sx(68)]) {
        for (let cr = sy(10); cr <= sy(21); cr++) {
          setPx(cr, cc, 'B');
          setPx(cr, cc + 1, cr % 4 === 0 ? '2' : 'c');
          setPx(cr, cc + 2, 'f');
          setPx(cr, cc + 3, 'B');
        }
      }
      setPx(sy(16), sx(86), '2');
      setPx(sy(17), sx(87), '2');
    } else if (id === 'railgun_hyper') {
      for (let c = sx(40); c <= sx(90); c++) {
        setPx(sy(16), c, c % 5 === 0 ? '2' : 'c');
        setPx(sy(17), c, c % 3 === 0 ? '2' : 'C');
        setPx(sy(18), c, c % 5 === 2 ? 'f' : 'c');
      }
      for (const rc of [sx(48), sx(60), sx(72), sx(84)]) {
        setPx(sy(10), rc, 'S');
        setPx(sy(11), rc, '2');
        setPx(sy(22), rc, '2');
        setPx(sy(23), rc, 'S');
      }
    } else if (id === 'gatling_vulcan') {
      for (let c = sx(36); c <= sx(86); c++) {
        setPx(sy(12), c, '2');
        setPx(sy(13), c, 'S');
        setPx(sy(14), c, 'B');
        setPx(sy(15), c, 'S');
        setPx(sy(16), c, '2');
        setPx(sy(17), c, 'B');
        setPx(sy(18), c, 'S');
        setPx(sy(19), c, 'B');
        setPx(sy(20), c, 'S');
        setPx(sy(21), c, 'z');
      }
      for (const bc of [sx(52), sx(72)]) {
        for (let br = sy(10); br <= sy(24); br++) {
          setPx(br, bc, br % 3 === 0 ? 'Y' : 'H');
          setPx(br, bc + 1, 'z');
        }
      }
      for (let r = sy(30); r <= sy(39); r += sy(3)) {
        setPx(r, sx(22), '2');
        setPx(r, sx(26), '2');
      }
    } else if (id === 'cryo_launcher') {
      for (let r = sy(13); r <= sy(17); r++) setPx(r, sx(50) + (r - sy(13)), '2');
      setPx(sy(30), sx(60), '2');
      setPx(sy(31), sx(60), 'c');
      setPx(sy(32), sx(60), '2');
      setPx(sy(33), sx(60), 'f');
    } else if (id === 'homing_missile') {
      for (let r = sy(12); r <= sy(22); r++) {
        setPx(r, sx(82), '2');
        setPx(r, sx(85), 'R');
        setPx(r, sx(88), 'Y');
      }
      setPx(sy(10), sx(74), 'H');
      setPx(sy(24), sx(74), 'H');
    } else if (id === 'tesla_coil') {
      for (const wc of [sx(24), sx(32), sx(40), sx(48), sx(56)]) {
        for (let wr = sy(12); wr <= sy(20); wr++) {
          setPx(wr, wc, wr % 3 === 0 ? 'Y' : 'y');
          setPx(wr, wc + 1, 'B');
        }
      }
      setPx(sy(14), sx(72), '2');
      setPx(sy(15), sx(74), 'v');
    } else if (id === 'abyss_reaper_cannon') {
      setPx(sy(14), sx(42), 'B');
      setPx(sy(14), sx(44), 'R');
      setPx(sy(14), sx(46), '2');
      setPx(sy(15), sx(44), 'R');
      for (const vc of [sx(58), sx(66), sx(74)]) {
        setPx(sy(12), vc, 'P');
        setPx(sy(20), vc, 'R');
      }
    } else if (id === 'void_katana') {
      // Sculpted razor hamon wave & diamond tsuka grip wrap
      for (let c = sx(32); c <= sx(84); c++) {
        const rEdge = Math.max(5, Math.round(sy(20) - (c - sx(32)) * 0.28));
        setPx(rEdge, c, '2');
        setPx(rEdge + 1, c, 'W');
        setPx(rEdge + 2, c, (c % 5 === 0) ? '2' : 'P');
        setPx(rEdge + 3, c, 'q');
      }
      for (let c = sx(8); c <= sx(26); c += sx(3)) {
        setPx(sy(16), c, '2');
        setPx(sy(17), c + 1, 'y');
        setPx(sy(18), c + 2, '2');
      }
    } else if (id === 'shock_baton') {
      for (let c = sx(10); c <= sx(28); c += sx(3)) {
        setPx(sy(16), c, 'q');
        setPx(sy(17), c, 'S');
        setPx(sy(18), c, 'q');
      }
      setPx(sy(10), sx(86), '2');
      setPx(sy(12), sx(88), 'c');
      setPx(sy(20), sx(88), 'c');
      setPx(sy(22), sx(86), '2');
    }
  } else if (kind === 'shield') {
    const midC = Math.floor(hw / 2);
    const midR = Math.floor(hh / 2);
    // Double-bevel upper crest arc & inner embossed filigree frame
    for (let c = sx(6); c < hw - sx(6); c++) {
      if (getPx(sy(4), c) !== '.' && getPx(sy(4), c) !== 'B') setPx(sy(4), c, '2');
      if (getPx(sy(5), c) !== '.' && getPx(sy(5), c) !== 'B') setPx(sy(5), c, c % 8 === 0 ? '2' : 'H');
      if (getPx(sy(8), c) !== '.' && getPx(sy(8), c) !== 'B') setPx(sy(8), c, c % 4 === 0 ? 'H' : 'z');
    }
    // Sweeping dual diagonal forged steel specular sheen bands
    for (let i = 0; i < Math.min(34, Math.floor(hw * 0.36)); i++) {
      const gr = sy(9) + i;
      const gc = Math.floor(hw * 0.23) + i;
      if (getPx(gr, gc) !== '.' && getPx(gr, gc) !== 'B') setPx(gr, gc, i % 3 === 0 ? '2' : 'H');
      if (getPx(gr + 1, gc) !== '.' && getPx(gr + 1, gc) !== 'B') setPx(gr + 1, gc, 'h');
      if (i % 2 === 0 && getPx(gr + 4, gc + 4) !== '.' && getPx(gr + 4, gc + 4) !== 'B') setPx(gr + 4, gc + 4, 'H');
    }
    // Heraldic sculpted chevron rib lines pointing to lower boss
    for (let step = 0; step < Math.floor(hw * 0.24); step++) {
      const cr = Math.floor(hh * 0.68) + Math.floor(step * 0.65);
      const cl = midC - step;
      const cright = midC + step;
      if (getPx(cr, cl) !== '.' && getPx(cr, cl) !== 'B') setPx(cr, cl, step % 3 === 0 ? '2' : 'H');
      if (getPx(cr, cright) !== '.' && getPx(cr, cright) !== 'B') setPx(cr, cright, step % 3 === 0 ? '2' : 'H');
    }
    // Sculpted perimeter steel studs
    for (const [rr, cc] of [
      [sy(8), sx(8)], [sy(8), hw - sx(9)],
      [Math.floor(hh * 0.24), sx(7)], [Math.floor(hh * 0.24), hw - sx(8)],
      [Math.floor(hh * 0.42), sx(7)], [Math.floor(hh * 0.42), hw - sx(8)],
      [Math.floor(hh * 0.62), sx(9)], [Math.floor(hh * 0.62), hw - sx(10)],
      [hh - sy(10), midC],
    ]) {
      if (getPx(rr, cc) !== '.' && getPx(rr, cc) !== 'B') {
        setPx(rr, cc, '2');
        setPx(rr, cc + 1, 'H');
        setPx(rr + 1, cc, 'q');
      }
    }
    // Multi-faceted centerpiece jewel boss
    if (getPx(midR, midC) !== '.' && getPx(midR, midC) !== 'B') {
      setPx(midR - 3, midC - 3, '2');
      setPx(midR - 2, midC - 2, '2');
      setPx(midR - 1, midC - 1, '2');
      setPx(midR - 2, midC, '1');
      setPx(midR - 1, midC, '1');
      setPx(midR + 2, midC + 2, 'z');
      setPx(midR + 3, midC + 3, 'q');
    }
    // Dense perimeter rivets & crisp battle edge glints
    for (let r = sy(7); r < hh - sy(7); r += sx(4)) {
      for (const probe of [sx(5), hw - sx(6)]) {
        if (getPx(r, probe) !== '.' && getPx(r, probe) !== 'B') {
          setPx(r, probe, '2');
          setPx(r + 1, probe, 'q');
        }
      }
    }
    for (let sc = 0; sc < 12; sc++) {
      const sr = Math.floor(hh * 0.34) + sc;
      const scol = Math.floor(hw * 0.56) + Math.floor(sc * 0.72);
      if (getPx(sr, scol) !== '.' && getPx(sr, scol) !== 'B') {
        setPx(sr, scol, sc % 2 === 0 ? '2' : 'h');
        setPx(sr + 1, scol, 'q');
      }
    }
  } else if (kind === 'boss') {
    const mid = Math.floor(hw / 2);
    for (const hc of [mid - sx(12), mid - sx(6), mid + sx(6), mid + sx(12)]) {
      for (let r = sy(3); r <= sy(7); r++) {
        if (getPx(r, hc) !== '.' && getPx(r, hc) !== 'B') setPx(r, hc, r % 2 === 0 ? 'H' : '2');
      }
    }
    for (let r = Math.floor(hh * 0.14); r <= Math.floor(hh * 0.36); r++) {
      for (let c = mid - sx(18); c <= mid + sx(18); c++) {
        const cur = getPx(r, c);
        if ((cur === 'W' || cur === 'R' || cur === 'Y' || cur === 'C') && getPx(r - 1, c) !== cur && getPx(r - 1, c) !== 'B') {
          if (getPx(r, c - 1) === cur && getPx(r, c + 1) === cur) setPx(r, c, '1');
        }
      }
    }
    for (let c = sx(4); c <= sx(16); c += 5) {
      for (const rProbe of [Math.floor(hh * 0.28), Math.floor(hh * 0.34)]) {
        if (getPx(rProbe, c) !== '.' && getPx(rProbe, c) !== 'B') setPx(rProbe, c, 'H');
        if (getPx(rProbe, hw - 1 - c) !== '.' && getPx(rProbe, hw - 1 - c) !== 'B') setPx(rProbe, hw - 1 - c, 'H');
      }
    }
    for (let r = Math.floor(hh * 0.44); r <= Math.floor(hh * 0.68); r += 7) {
      for (let c = mid - sx(10); c <= mid + sx(10); c++) {
        const cur = getPx(r, c);
        if (cur !== '.' && cur !== 'B' && cur !== 'W') setPx(r, c, c % 6 === 0 ? 'H' : 'q');
      }
    }
  }

  // Step 4: Run-length merge horizontal spans per row for zero-GC cached bitmap generation
  const spans: HiResSpan[] = [];
  for (let r = 0; r < hh; r++) {
    let c = 0;
    while (c < hw) {
      const ch = grid[r][c];
      if (ch === '.') {
        c++;
        continue;
      }
      let c1 = c + 1;
      while (c1 < hw && grid[r][c1] === ch) c1++;
      spans.push({ r, c0: c, c1, ch });
      c = c1;
    }
  }

  const compiled: CompiledHiResSprite = { w: hw, h: hh, spans, usedChars: extractUsedChars(spans) };
  hiResGearCache.set(cacheKey, compiled);
  return compiled;
}

const HERO_RES_SCALE = 14; // 18x22 -> 252x308 14x Pixel Density (3.06x more pixels than 8x!)

function compileHiResHeroGrid(
  cacheKey: string,
  baseRows: string[],
  heroId: HeroId,
  dir: FacingDir
): CompiledHiResSprite {
  const cached = hiResHeroCache.get(cacheKey);
  if (cached) return cached;

  const bh = baseRows.length;
  const bw = baseRows[0].length;
  const scale = HERO_RES_SCALE;
  const hw = bw * scale;
  const hh = bh * scale;
  const grid: string[][] = Array.from({ length: hh }, () => Array<string>(hw).fill('.'));

  const at = (r: number, c: number) => (r >= 0 && r < bh && c >= 0 && c < bw ? baseRows[r][c] : '.');
  const isSolid = (ch: string) => ch !== '.';

  // Step 1: 14x Upscale + Smooth 3-Step Curved Chamfered Silhouette
  const chDepth = 3;
  for (let r = 0; r < bh; r++) {
    for (let c = 0; c < bw; c++) {
      const ch = at(r, c);
      if (ch === '.') continue;
      const n = at(r - 1, c);
      const s = at(r + 1, c);
      const w = at(r, c - 1);
      const e = at(r, c + 1);

      const rr = r * scale;
      const cc = c * scale;
      for (let dr = 0; dr < scale; dr++) {
        for (let dc = 0; dc < scale; dc++) {
          grid[rr + dr][cc + dc] = ch;
        }
      }

      if (ch === 'B') {
        if (!isSolid(n) && !isSolid(w) && isSolid(e) && isSolid(s)) {
          for (let dr = 0; dr < chDepth; dr++) {
            for (let dc = 0; dc < chDepth - dr; dc++) grid[rr + dr][cc + dc] = '.';
          }
        }
        if (!isSolid(n) && !isSolid(e) && isSolid(w) && isSolid(s)) {
          for (let dr = 0; dr < chDepth; dr++) {
            for (let dc = 0; dc < chDepth - dr; dc++) grid[rr + dr][cc + scale - 1 - dc] = '.';
          }
        }
        if (!isSolid(s) && !isSolid(w) && isSolid(e) && isSolid(n)) {
          for (let dr = 0; dr < chDepth; dr++) {
            for (let dc = 0; dc < chDepth - dr; dc++) grid[rr + scale - 1 - dr][cc + dc] = '.';
          }
        }
        if (!isSolid(s) && !isSolid(e) && isSolid(w) && isSolid(n)) {
          for (let dr = 0; dr < chDepth; dr++) {
            for (let dc = 0; dc < chDepth - dr; dc++) grid[rr + scale - 1 - dr][cc + scale - 1 - dc] = '.';
          }
        }
        if (!isSolid(n) && !isSolid(w) && !isSolid(e) && isSolid(s)) {
          grid[rr][cc] = '.';
          grid[rr][cc + 1] = '.';
          grid[rr][cc + scale - 1] = '.';
          grid[rr][cc + scale - 2] = '.';
        }
      } else {
        if (n === 'B' && w === 'B' && isSolid(s) && isSolid(e)) {
          grid[rr][cc] = 'B';
          grid[rr][cc + 1] = 'B';
          grid[rr + 1][cc] = 'B';
        }
        if (n === 'B' && e === 'B' && isSolid(s) && isSolid(w)) {
          grid[rr][cc + scale - 1] = 'B';
          grid[rr][cc + scale - 2] = 'B';
          grid[rr + 1][cc + scale - 1] = 'B';
        }
        if (s === 'B' && w === 'B' && isSolid(n) && isSolid(e)) {
          grid[rr + scale - 1][cc] = 'B';
          grid[rr + scale - 1][cc + 1] = 'B';
          grid[rr + scale - 2][cc] = 'B';
        }
        if (s === 'B' && e === 'B' && isSolid(n) && isSolid(w)) {
          grid[rr + scale - 1][cc + scale - 1] = 'B';
          grid[rr + scale - 1][cc + scale - 2] = 'B';
          grid[rr + scale - 2][cc + scale - 1] = 'B';
        }
      }
    }
  }

  // Multi-pass diagonal outline bridging for crisp unbroken hero silhouette
  for (let pass = 0; pass < 2; pass++) {
    const snap = grid.map((row) => [...row]);
    for (let r = 1; r < hh - 1; r++) {
      for (let c = 1; c < hw - 1; c++) {
        if (snap[r][c] !== '.') continue;
        if (snap[r + 1][c] === 'B' && snap[r][c + 1] === 'B' && snap[r + 1][c + 1] !== '.' && snap[r + 1][c + 1] !== 'B') {
          grid[r][c] = 'B';
        } else if (snap[r + 1][c] === 'B' && snap[r][c - 1] === 'B' && snap[r + 1][c - 1] !== '.' && snap[r + 1][c - 1] !== 'B') {
          grid[r][c] = 'B';
        } else if (snap[r - 1][c] === 'B' && snap[r][c + 1] === 'B' && snap[r - 1][c + 1] !== '.' && snap[r - 1][c + 1] !== 'B') {
          grid[r][c] = 'B';
        } else if (snap[r - 1][c] === 'B' && snap[r][c - 1] === 'B' && snap[r - 1][c - 1] !== '.' && snap[r - 1][c - 1] !== 'B') {
          grid[r][c] = 'B';
        }
      }
    }
  }

  const setPx = (r: number, c: number, ch: string) => {
    if (r >= 0 && r < hh && c >= 0 && c < hw) grid[r][c] = ch;
  };
  const getPx = (r: number, c: number) => (r >= 0 && r < hh && c >= 0 && c < hw ? grid[r][c] : '.');
  const sx = (c: number) => Math.round((c * scale) / 4);
  const sy = (r: number) => Math.round((r * scale) / 4);

  // Step 2: 14x Multi-Stage Armor Beveling, Sculpted Hair/Helm Sheen & Clean Facial Contours
  const orig = grid.map((row) => [...row]);
  for (let r = 2; r < hh - 2; r++) {
    for (let c = 2; c < hw - 2; c++) {
      const ch = orig[r][c];
      if (ch === '.' || ch === 'B') continue;
      const up = orig[r - 1][c];
      const up2 = orig[r - 2][c];
      const dn = orig[r + 1][c];
      const dn2 = orig[r + 2][c];
      const lf = orig[r][c - 1];
      const rt = orig[r][c + 1];

      if ((up === 'B' || up === '.') && (ch === 'M' || ch === 'Y' || ch === 'R' || ch === 'P' || ch === 'G' || ch === 'K' || ch === 'C')) {
        grid[r][c] = ch === 'Y' ? '1' : ch === 'R' ? 'H' : ch === 'P' || ch === 'C' ? 'v' : ch === 'G' ? 'L' : ch === 'K' ? 'D' : 'W';
      } else if ((up2 === 'B' || up2 === '.') && (ch === 'M' || ch === 'Y' || ch === 'C' || ch === 'R' || ch === 'G')) {
        grid[r][c] = ch === 'Y' ? '1' : ch === 'C' ? 'v' : ch === 'R' ? 'H' : ch === 'G' ? 'L' : 'W';
      } else if ((lf === 'B' || lf === '.') && (ch === 'M' || ch === 'Y' || ch === 'P')) {
        grid[r][c] = ch === 'Y' ? '1' : ch === 'P' ? 'v' : 'W';
      } else if (ch === 'N' && (up === 'B' || up === 'G' || up2 === 'B') && (r + c) % 4 === 0) {
        grid[r][c] = 'y';
      }

      if ((dn === 'B' || dn === '.') && (ch === 'M' || ch === 'Y' || ch === 'R' || ch === 'G' || ch === 'S' || ch === 'C')) {
        grid[r][c] = ch === 'S' ? 's' : ch === 'Y' ? 'y' : ch === 'R' ? 'r' : ch === 'G' ? 'g' : ch === 'C' ? 'P' : 'm';
      } else if ((dn2 === 'B' || rt === 'B') && (ch === 'M' || ch === 'G' || ch === 'R' || ch === 'Y')) {
        grid[r][c] = ch === 'R' ? 'r' : ch === 'G' ? 'g' : ch === 'Y' ? 'y' : 'm';
      }

      // Clean outer chin edge contour without shading around eyes
      if (dir !== 'up' && ch === 'S' && dn === 'B') {
        setPx(r, c, 's');
      }
    }
  }

  // Step 3: Class-Signature Micro-Sculpting at 252x308 (14x Resolution)
  if (heroId === 'warrior') {
    // Crimson horsehair crest plume strands + sculpted steel helm brow crest
    for (let r = sy(4); r <= sy(13); r++) {
      if (getPx(r, sx(35)) === 'R') setPx(r, sx(35), 'H');
      if (getPx(r, sx(36)) === 'R') setPx(r, sx(36), 'W');
      if (getPx(r, sx(33)) === 'R' && r % 3 === 0) setPx(r, sx(33), 'H');
    }
    // Royal lion chest emblem + center pectoral plate ridge
    if (getPx(sy(43), sx(35)) !== '.' && getPx(sy(43), sx(35)) !== 'B') {
      setPx(sy(42), sx(35), '1');
      setPx(sy(43), sx(35), 'W');
      setPx(sy(44), sx(35), '1');
      setPx(sy(43), sx(34), 'Y');
      setPx(sy(43), sx(36), 'Y');
      setPx(sy(42), sx(34), 'Y');
      setPx(sy(44), sx(36), 'Y');
    }
    // Pauldron trim rivets + sculpted knee plate crests
    setPx(sy(40), sx(13), 'W');
    setPx(sy(40), sx(14), '1');
    setPx(sy(40), sx(57), 'W');
    setPx(sy(40), sx(58), '1');
    setPx(sy(64), sx(22), 'W');
    setPx(sy(64), sx(23), '1');
    setPx(sy(64), sx(48), 'W');
    setPx(sy(64), sx(49), '1');
  } else if (heroId === 'ranger') {
    // Diagonal leather quiver strap with gleaming silver buckles
    for (let i = 0; i < 24; i++) {
      const br = sy(38) + i;
      const bc = sx(26) + i;
      if (getPx(br, bc) !== '.' && getPx(br, bc) !== 'B') {
        setPx(br, bc, i % 4 === 0 ? '1' : 'N');
        setPx(br + 1, bc, 'n');
      }
    }
    // Emerald hood silver clasp + warm auburn fringe glint
    setPx(sy(15), sx(35), '1');
    setPx(sy(15), sx(36), 'L');
    setPx(sy(16), sx(35), 'Y');
    setPx(sy(22), sx(28), 'y');
    setPx(sy(22), sx(43), 'y');
    setPx(sy(52), sx(16), '1');
    setPx(sy(52), sx(55), '1');
  } else if (heroId === 'thief') {
    // Woven crimson scarf folds & gilded shinobi brow band
    for (let c = sx(20); c <= sx(52); c += sx(4)) {
      if (getPx(sy(29), c) === 'R') setPx(sy(29), c, 'H');
      if (getPx(sy(30), c) === 'R') setPx(sy(30), c, 'r');
    }
    setPx(sy(13), sx(35), 'W');
    setPx(sy(13), sx(36), '1');
    setPx(sy(14), sx(35), '1');
    setPx(sy(39), sx(25), 'W');
    setPx(sy(40), sx(26), '1');
    setPx(sy(39), sx(46), 'W');
    setPx(sy(40), sx(45), '1');
  } else if (heroId === 'wizard') {
    // Celestial astral runes along collar & embroidered robe hem
    for (let c = sx(20); c <= sx(51); c += 5) {
      if (getPx(sy(17), c) === 'Y') setPx(sy(17), c, '1');
      if (getPx(sy(18), c) === 'Y') setPx(sy(18), c, '1');
    }
    for (let c = sx(22); c <= sx(49); c += 6) {
      setPx(sy(86), c, '1');
      setPx(sy(86), c + 1, 'v');
    }
    // Faceted arcane mana crystal pendant
    setPx(sy(43), sx(35), 'W');
    setPx(sy(43), sx(36), 'C');
    setPx(sy(44), sx(35), 'C');
    setPx(sy(44), sx(36), 'W');
    setPx(sy(45), sx(35), 'v');
    setPx(sy(45), sx(36), 'v');
  } else if (heroId === 'paladin') {
    // Crusader helmet crest & radiant temple gleams
    for (let r = sy(4); r <= sy(14); r++) {
      if (getPx(r, sx(35)) === 'R' || getPx(r, sx(35)) === 'M') setPx(r, sx(35), 'H');
      if (getPx(r, sx(36)) === 'R' || getPx(r, sx(36)) === 'M') setPx(r, sx(36), '1');
    }
    // Grand Embossed Golden Crusader Cross on Breastplate
    for (let r = sy(37); r <= sy(53); r++) {
      if (getPx(r, sx(35)) !== '.' && getPx(r, sx(35)) !== 'B') setPx(r, sx(35), 'W');
      if (getPx(r, sx(36)) !== '.' && getPx(r, sx(36)) !== 'B') setPx(r, sx(36), 'Y');
    }
    for (let c = sx(22); c <= sx(49); c++) {
      if (getPx(sy(43), c) !== '.' && getPx(sy(43), c) !== 'B') setPx(sy(43), c, 'W');
      if (getPx(sy(44), c) !== '.' && getPx(sy(44), c) !== 'B') setPx(sy(44), c, 'Y');
    }
    setPx(sy(43), sx(35), 'W');
    setPx(sy(43), sx(36), 'W');
    for (let wy = sy(30); wy <= sy(55); wy += 3) {
      setPx(wy, sx(8), 'Y');
      setPx(wy, sx(9), 'W');
      setPx(wy + 1, sx(6), 'Y');
      setPx(wy + 1, sx(7), 'W');
      setPx(wy, sx(63), 'W');
      setPx(wy, sx(64), 'Y');
      setPx(wy + 1, sx(65), 'W');
      setPx(wy + 1, sx(66), 'Y');
    }
    setPx(sy(39), sx(12), 'W');
    setPx(sy(39), sx(13), 'Y');
    setPx(sy(40), sx(12), 'Y');
    setPx(sy(39), sx(58), 'Y');
    setPx(sy(39), sx(59), 'W');
    setPx(sy(40), sx(59), 'Y');
    setPx(sy(65), sx(22), 'Y');
    setPx(sy(65), sx(49), 'Y');
  } else if (heroId === 'celestial_god') {
    for (let c = sx(24); c <= sx(47); c += 4) {
      if (getPx(sy(5), c) === '1' || getPx(sy(5), c) === 'Y') setPx(sy(5), c, 'W');
    }
    setPx(sy(12), sx(35), 'W');
    setPx(sy(12), sx(36), '1');
    setPx(sy(43), sx(35), '1');
    setPx(sy(43), sx(36), 'W');
    setPx(sy(44), sx(34), 'C');
    setPx(sy(44), sx(35), 'W');
    setPx(sy(44), sx(36), 'W');
    setPx(sy(44), sx(37), 'C');
    setPx(sy(45), sx(35), 'C');
    setPx(sy(45), sx(36), '1');
    setPx(sy(70), sx(22), 'W');
    setPx(sy(70), sx(49), 'W');
  } else if (heroId === 'abyss_sovereign') {
    // Pure Shadow-Black & Blood-Red Demonic Horns + Crimson Sovereign Eye Core
    setPx(sy(1), sx(6), 'W');
    setPx(sy(1), sx(7), 'H');
    setPx(sy(1), sx(64), 'H');
    setPx(sy(1), sx(65), 'W');
    setPx(sy(4), sx(10), 'H');
    setPx(sy(4), sx(61), 'H');
    setPx(sy(5), sx(35), 'W');
    setPx(sy(5), sx(36), 'H');
    setPx(sy(41), sx(35), 'W');
    setPx(sy(41), sx(36), 'W');
    setPx(sy(42), sx(33), 'H');
    setPx(sy(42), sx(34), 'R');
    setPx(sy(42), sx(35), 'W');
    setPx(sy(42), sx(36), 'W');
    setPx(sy(42), sx(37), 'R');
    setPx(sy(42), sx(38), 'H');
    setPx(sy(43), sx(35), 'H');
    setPx(sy(43), sx(36), 'H');
    setPx(sy(37), sx(10), 'M');
    setPx(sy(37), sx(11), 'W');
    setPx(sy(37), sx(60), 'W');
    setPx(sy(37), sx(61), 'M');
    setPx(sy(67), sx(22), 'M');
    setPx(sy(67), sx(49), 'M');
  } else if (heroId === 'eclipse_valkyrie') {
    setPx(sy(4), sx(35), 'W');
    setPx(sy(4), sx(36), 'W');
    setPx(sy(11), sx(35), 'C');
    setPx(sy(11), sx(36), 'C');
    setPx(sy(42), sx(34), 'Y');
    setPx(sy(42), sx(35), 'W');
    setPx(sy(42), sx(36), 'W');
    setPx(sy(42), sx(37), 'Y');
    setPx(sy(43), sx(35), 'C');
    setPx(sy(43), sx(36), 'C');
    setPx(sy(38), sx(12), 'W');
    setPx(sy(38), sx(59), 'W');
    setPx(sy(68), sx(22), 'Y');
    setPx(sy(68), sx(49), 'Y');
  }

  const spans: HiResSpan[] = [];
  for (let r = 0; r < hh; r++) {
    let c = 0;
    while (c < hw) {
      const ch = grid[r][c];
      if (ch === '.') {
        c++;
        continue;
      }
      let c1 = c + 1;
      while (c1 < hw && grid[r][c1] === ch) c1++;
      spans.push({ r, c0: c, c1, ch });
      c = c1;
    }
  }

  const compiled: CompiledHiResSprite = { w: hw, h: hh, spans, usedChars: extractUsedChars(spans) };
  hiResHeroCache.set(cacheKey, compiled);
  return compiled;
}

function buildHiResPalette(baseMap: Record<string, string>, outline: string): Record<string, string> {
  const M = baseMap.M || baseMap.S || '#868e96';
  const T = baseMap.T || baseMap.S || '#ced4da';
  return {
    ...baseMap,
    h: shadeHexColor(M, 0.34),
    d: shadeHexColor(M, -0.34),
    a: shadeHexColor(M, -0.52),
    H: shadeHexColor(T, 0.38),
    z: shadeHexColor(T, -0.36),
    '2': '#ffffff',
    '1': '#fff9db',
    f: '#c5f6fa',
    g: '#74c0fc',
    q: '#2b3038',
    B: outline,
  };
}

const hiResBitmapCache = new WeakMap<CompiledHiResSprite, Map<string, HTMLCanvasElement>>();
const hiResFlashBitmapCache = new WeakMap<CompiledHiResSprite, HTMLCanvasElement>();
const hiResFrostBitmapCache = new WeakMap<CompiledHiResSprite, HTMLCanvasElement>();

function drawHiResSpans(
  ctx: CanvasRenderingContext2D,
  compiled: CompiledHiResSprite,
  startX: number,
  startY: number,
  ps: number,
  palette: Record<string, string>,
  outline: string
) {
  if (typeof document !== 'undefined') {
    let palMap = hiResBitmapCache.get(compiled);
    if (!palMap) {
      palMap = new Map<string, HTMLCanvasElement>();
      hiResBitmapCache.set(compiled, palMap);
    }
    let palKey = '';
    const chars = compiled.usedChars;
    for (let i = 0; i < chars.length; i++) {
      palKey += (palette[chars[i]] || outline) + '|';
    }
    let bmp = palMap.get(palKey);
    if (!bmp) {
      const off = document.createElement('canvas');
      off.width = compiled.w;
      off.height = compiled.h;
      const octx = off.getContext('2d');
      if (octx) {
        let lastFill = '';
        const spans = compiled.spans;
        for (let i = 0; i < spans.length; i++) {
          const sp = spans[i];
          const fill = palette[sp.ch] || outline;
          if (fill !== lastFill) {
            octx.fillStyle = fill;
            lastFill = fill;
          }
          octx.fillRect(sp.c0, sp.r, sp.c1 - sp.c0, 1);
        }
        if (palMap.size >= 32) {
          const oldestKey = palMap.keys().next().value;
          if (oldestKey !== undefined) palMap.delete(oldestKey);
        }
        palMap.set(palKey, off);
        bmp = off;
      }
    }
    if (bmp) {
      const prevSmooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        bmp,
        Math.round(startX),
        Math.round(startY),
        Math.max(1, Math.round(compiled.w * ps)),
        Math.max(1, Math.round(compiled.h * ps))
      );
      ctx.imageSmoothingEnabled = prevSmooth;
      return;
    }
  }

  let lastFill = '';
  const spans = compiled.spans;
  for (let i = 0; i < spans.length; i++) {
    const sp = spans[i];
    const fill = palette[sp.ch] || outline;
    if (fill !== lastFill) {
      ctx.fillStyle = fill;
      lastFill = fill;
    }
    const x0 = Math.round(startX + sp.c0 * ps);
    const x1 = Math.round(startX + sp.c1 * ps);
    const y0 = Math.round(startY + sp.r * ps);
    const y1 = Math.round(startY + (sp.r + 1) * ps);
    ctx.fillRect(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0));
  }
}

function drawHiResWhiteFlash(
  ctx: CanvasRenderingContext2D,
  compiled: CompiledHiResSprite,
  startX: number,
  startY: number,
  ps: number
) {
  if (typeof document !== 'undefined') {
    let bmp = hiResFlashBitmapCache.get(compiled);
    if (!bmp) {
      const off = document.createElement('canvas');
      off.width = compiled.w;
      off.height = compiled.h;
      const octx = off.getContext('2d');
      if (octx) {
        octx.fillStyle = '#ffffff';
        const spans = compiled.spans;
        for (let i = 0; i < spans.length; i++) {
          const sp = spans[i];
          octx.fillRect(sp.c0, sp.r, sp.c1 - sp.c0, 1);
        }
        hiResFlashBitmapCache.set(compiled, off);
        bmp = off;
      }
    }
    if (bmp) {
      const prevSmooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        bmp,
        Math.round(startX),
        Math.round(startY),
        Math.max(1, Math.round(compiled.w * ps)),
        Math.max(1, Math.round(compiled.h * ps))
      );
      ctx.imageSmoothingEnabled = prevSmooth;
      return;
    }
  }
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < compiled.spans.length; i++) {
    const sp = compiled.spans[i];
    const x0 = Math.round(startX + sp.c0 * ps);
    const x1 = Math.round(startX + sp.c1 * ps);
    const y0 = Math.round(startY + sp.r * ps);
    const y1 = Math.round(startY + (sp.r + 1) * ps);
    ctx.fillRect(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0));
  }
}

function drawHiResFrostOverlay(
  ctx: CanvasRenderingContext2D,
  compiled: CompiledHiResSprite,
  startX: number,
  startY: number,
  ps: number
) {
  if (typeof document !== 'undefined') {
    let bmp = hiResFrostBitmapCache.get(compiled);
    if (!bmp) {
      const off = document.createElement('canvas');
      off.width = compiled.w;
      off.height = compiled.h;
      const octx = off.getContext('2d');
      if (octx) {
        octx.fillStyle = 'rgba(116, 192, 252, 0.44)';
        const spans = compiled.spans;
        for (let i = 0; i < spans.length; i++) {
          const sp = spans[i];
          if ((sp.r + sp.c0) % 3 === 0) {
            octx.fillRect(sp.c0, sp.r, sp.c1 - sp.c0, 1);
          }
        }
        hiResFrostBitmapCache.set(compiled, off);
        bmp = off;
      }
    }
    if (bmp) {
      const prevSmooth = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        bmp,
        Math.round(startX),
        Math.round(startY),
        Math.max(1, Math.round(compiled.w * ps)),
        Math.max(1, Math.round(compiled.h * ps))
      );
      ctx.imageSmoothingEnabled = prevSmooth;
      return;
    }
  }
  ctx.fillStyle = 'rgba(116, 192, 252, 0.42)';
  for (let i = 0; i < compiled.spans.length; i++) {
    const sp = compiled.spans[i];
    if ((sp.r + sp.c0) % 3 === 0) {
      const x0 = Math.round(startX + sp.c0 * ps);
      const x1 = Math.round(startX + sp.c1 * ps);
      const y0 = Math.round(startY + sp.r * ps);
      const y1 = Math.round(startY + (sp.r + 1) * ps);
      ctx.fillRect(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0));
    }
  }
}

/**
 * Vẽ 15 loại xe chiến đấu pixel-art 4 hướng siêu nét 48x26 / 36x28 + mâm lốp xoay + bọc giáp nâng sao
 */
export function drawVehicleSprite(
  ctx: CanvasRenderingContext2D,
  vehId: VehicleId,
  cx: number,
  cy: number,
  scale: number,
  facingX: number,
  wheelPhase: number,
  dir: FacingDir = facingX < 0 ? 'left' : 'right',
  stars = 0,
  snowCovered = false,
  forgeLv = 0,
  skinId = 'default',
  aimAngle = 0,
  tankHatchOpen = false
) {
  const s = Math.max(1.8, scale);
  const outline = '#080a09';
  const veh = getVehicleById(vehId);
  const vehSkin = getGearSkinById(skinId);

  // Side view (24 cols)
  const sideGrids: Record<VehicleId, string[]> = {
    buggy_scout: [
      '.......BBBBBBBB.........',
      '......BMWWWWWWMB........',
      '.....BMWWWWWWWWMB.......',
      '....BBSSSSSSSSSSBB......',
      '..BBBLLLLLLLLLLLLBBB....',
      '.BMMTTTTTTTTTTTTTTMMB...',
      '.BMMMMMMMMMMMMMMMMMMMB..',
      '.BDDDDDDDDDDDDDDDDDDDB..',
      '.BBBBBBBBBBBBBBBBBBBB...',
      '..BKKKB..........BKKKB..',
      '..BKRRK..........BKRRK..',
      '..BKKKB..........BKKKB..',
      '...BBB............BBB...',
    ],
    muscle_drift: [
      '..........BBBBBB........',
      '....BBBBBBSSSSSSBBBB....',
      '...BTTTTTTTTTTTTTTTTB...',
      '..BBMMMWWWWWWWWMMMMMB...',
      '.BBLLLLWWWWWWWWLLLLMMB..',
      'EBMMMMMMMMMMMMMMMMMMMB..',
      'EBTTTTTLLLLLLLLTTTTTMB..',
      '.BDDDDDDDDDDDDDDDDDDDB..',
      '.BBBBBBBBBBBBBBBBBBBB...',
      '..BKKKB..........BKKKB..',
      '..BKRKB..........BKRKB..',
      '..BKKKB..........BKKKB..',
      '...BBB............BBB...',
    ],
    cyber_racer: [
      '......BBBBBBBBBBBB......',
      '.....BWWWWWWWWWWWWB.....',
      '...BBBLLLLLLLLLLLLBBB...',
      '..BMMTTTTTTTTTTTTTTMMB..',
      'EBMWWWWWWWWWWWWWWWWWWMB.',
      'EBMMMMMMMMMMMMMMMMMMMMB.',
      '.BBTTTTTTTTTTTTTTTTTTBB.',
      '..BBBBBBBBBBBBBBBBBBBB..',
      '...BKKB..........BKKB...',
      '...BTTB..........BTTB...',
      '...BKKB..........BKKB...',
      '....BB............BB....',
    ],
    titan_tank: [
      '....BBBBBBBBBBBBBBB.....',
      '...BTTTTSSSSSSSSTTTB....',
      '..BBBBMMMMMMMMMMMMBBBB..',
      '.BLLLLMMMMMMMMMMMMLLLLB.',
      '.BMMMMTTTTTTTTTTTTMMMMB.',
      '.BDDDDDDDDDDDDDDDDDDDDB.',
      '.BTTTTTTTTTTTTTTTTTTTTB.',
      '.BBBBBBBBBBBBBBBBBBBBBB.',
      '.BKKWKKWKKWKKWKKWKKWKKB.',
      '.BKKKKKKKKKKKKKKKKKKKKB.',
      '.BKKRKKRKKRKKRKKRKKRKKB.',
      '..BBBBBBBBBBBBBBBBBBBB..',
    ],
    phantom_hover: [
      '......BBBBBBBBBBBB......',
      '....BBWWWWWWWWWWWWBB....',
      '...BPPTTTTTTTTTTTTPPB...',
      '..BPPWWWWWWWWWWWWWWPPB..',
      'EEBPPPPPPPPPPPPPPPPPPPB.',
      'EEBTTTTTTTTTTTTTTTTTTTB.',
      '..BBDDDDDDDDDDDDDDDDDB..',
      '...BBBBBBBBBBBBBBBBBB...',
      '....BTTB........BTTB....',
      '....BWWB........BWWB....',
      '.....BB..........BB.....',
    ],
    inferno_drill: [
      '....BBBBBBBBBBBB........',
      '...BTTTTTTTTTTTTB.......',
      '..BBDDDDDDDDDDDDBBBB....',
      '.BDDDDLLLLLLLLLLDDTTBB..',
      '.BDDDTTTTTTTTTTTDDTTTMB.',
      'EBDDDDDDDDDDDDDDDDTTTWWB',
      '.BDDDDTTTTTTTTTTDDTTTMB.',
      '.BBBBBBBBBBBBBBBBBBBB...',
      '.BKKWKKWKKWKKWKKWKKB....',
      '.BKKKKKKKKKKKKKKKKKB....',
      '..BBBBBBBBBBBBBBBBB.....',
    ],
    frost_walker: [
      '.....BWWB....BWWB.......',
      '....BWWWWB..BWWWWB......',
      '...BBBBBBBBBBBBBBBB.....',
      '..BLLLLWWWWWWWWLLLLB....',
      '.BMMMMMWWWWWWWWMMMMMB...',
      '.BTTTTTWWWWWWWWTTTTTB...',
      '.BDDDDDDDDDDDDDDDDDDB...',
      '.BBBBBBBBBBBBBBBBBBBB...',
      '..BWWWB..........BWWWB..',
      '..BTTTB..........BTTTB..',
      '..BWWWB..........BWWWB..',
      '...BBB............BBB...',
    ],
    mecha_thunder: [
      '..BTB..BBBBBBBBBBBB.....',
      '..BWB.BSSSSSSSSSSSSB....',
      '..BTB.BTTTTTTTTTTTTB....',
      '.BBBBBDDDDDDDDDDDDDDB...',
      'EBDDDTTTTTTTTTTTTTTDDB..',
      '.BDDDDLLLLLLLLLLLLDDDB..',
      '.BDDDDDDDDDDDDDDDDDDDB..',
      '.BBBBBBBBBBBBBBBBBBBB...',
      '..BKKTB..........BKKTB..',
      '..BKTKB..........BKTKB..',
      '..BKKTB..........BKKTB..',
      '...BBB............BBB...',
    ],
    dragon_chariot: [
      '.................BBBB...',
      '..BTTB.BBBBBBBBBBTTTTB..',
      '.BWWWWBTTTTTTTTTTTTWWWB.',
      '.BTTTTBMMMMMMMMMMMMMMMB.',
      'EBMMMMMMTTTTTTTTTTWWWWMB',
      'EBMMMMMMLLLLLLLLLLMMMMB.',
      '.BDDDDDDDDDDDDDDDDDDDB..',
      '..BBBBBBBBBBBBBBBBBBB...',
      '..BKKTB..........BKKTB..',
      '..BKTTB..........BKTTB..',
      '..BKKTB..........BKKTB..',
      '...BBB............BBB...',
    ],
    obsidian_dreadnought: [
      '..BBBB..........BBBB....',
      '.BKKKTB.BBBBBBBBKTTTKB..',
      '.BKLLKBBKKKKKKKKKWWWLKB.',
      'BKKKKKBTTEEEEEETTKKKKKB.',
      'EKKKKKKKLLLLLLLLKKKKKKMB',
      'EBDDDDKKEEEEEEEEKKDDDDB.',
      '.BDDDDDDDDDDDDDDDDDDDDB.',
      '..BBBBLLLLLLLLLLLLBBBB..',
      '..BKKTB..........BKKTB..',
      '..BKETB..........BKETB..',
      '..BKKTB..........BKKTB..',
      '...BBB............BBB...',
    ],
    tank_iron_bastion: [
      '....BBBBBBBBBBBBBB......',
      '...BTTTTTTTTTTTTTTB.....',
      '..BBMMMMMMMMMMMMMMBB....',
      '.BMMTTTTTTTTTTTTTTMMB...',
      'BDDDDDDDDDDDDDDDDDDDDB..',
      '.BMMLLLLLLLLLLLLLLMMB...',
      '.BDDDDTTTTTTTTTTTTDDDB..',
      '.BBBBBBBBBBBBBBBBBBBBBB.',
      '.BKKWKKWKKWKKWKKWKKWKKB.',
      '.BKKTKKTKKTKKTKKTKKTKKB.',
      '.BKKWKKWKKWKKWKKWKKWKKB.',
      '..BBBBBBBBBBBBBBBBBBBB..',
    ],
    tank_inferno_siege: [
      '....BBBBBBBBBBBBBB......',
      '...BTTTLLLLLLLLTTTB.....',
      '..BBMMMMMMMMMMMMMMBB....',
      '.BMMTTEEEEEEEEEEETTMB...',
      'BDDDDDDDDDDDDDDDDDDDDB..',
      '.BMMEELLLLLLLLLLEEMMB...',
      '.BDDDDTTTTTTTTTTTTDDDB..',
      '.BBBBBBBBBBBBBBBBBBBBBB.',
      '.BKKRKKRKKRKKRKKRKKRKKB.',
      '.BKKTKKTKKTKKTKKTKKTKKB.',
      '.BKKRKKRKKRKKRKKRKKRKKB.',
      '..BBBBBBBBBBBBBBBBBBBB..',
    ],
    tank_cryo_glacier: [
      '....BBBBBBBBBBBBBB......',
      '...BWWWLLLLLLLLWWWB.....',
      '..BBMMMMMMMMMMMMMMBB....',
      '.BMMTTWWWWWWWWWWTTMMB...',
      'BDDDDDDDDDDDDDDDDDDDDB..',
      '.BMMWWLLLLLLLLLLWWMMB...',
      '.BDDDDTTTTTTTTTTTTDDDB..',
      '.BBBBBBBBBBBBBBBBBBBBBB.',
      '.BKKWKKWKKWKKWKKWKKWKKB.',
      '.BKKLKKLKKLKKLKKLKKLKKB.',
      '.BKKWKKWKKWKKWKKWKKWKKB.',
      '..BBBBBBBBBBBBBBBBBBBB..',
    ],
    tank_plasma_aegis: [
      '....BBBBBBBBBBBBBB......',
      '...BTTTEEEEEEEEETTTB....',
      '..BBLLLLLLLLLLLLLLBB....',
      '.BMMTTWWWWWWWWWWTTMMB...',
      'BDDDDDDDDDDDDDDDDDDDDB..',
      '.BMMEELLLLLLLLLLEEMMB...',
      '.BDDDDTTTTTTTTTTTTDDDB..',
      '.BBBBEEEEEEEEEEEEBBBBBB.',
      '.BKKLKKLKKLKKLKKLKKLKKB.',
      '.BKKTKKTKKTKKTKKTKKTKKB.',
      '.BKKLKKLKKLKKLKKLKKLKKB.',
      '..BBBBBBBBBBBBBBBBBBBB..',
    ],
    tank_apocalypse_king: [
      '....BBBBBBBBBBBBBB......',
      '...BTTTWWWWWWWWTTTB.....',
      '..BBKKKKKKKKKKKKKKBB....',
      '.BKKTTEEEEEEEEEEETTKKB..',
      'BKKKKTTTTTTTTTTTTKKKKB..',
      '.BKKTTLLLLLLLLLLTTKKB...',
      '.BDDDDTTTTTTTTTTTTDDDB..',
      '.BBBBEEEEEEEEEEEEBBBBBB.',
      '.BKKTKKTKKTKKTKKTKKTKKB.',
      '.BKKEKKEKKEKKEKKEKKEKKB.',
      '.BKKTKKTKKTKKTKKTKKTKKB.',
      '..BBBBBBBBBBBBBBBBBBBB..',
    ],
    tank_titanium_fortress: [
      '...BBBBBBBBBBBBBBBB.....',
      '..BTTMMMMMMMMMMMMTTB....',
      '.BBMMLLLLLLLLLLLLMMBB...',
      'BMMMTTTTTTTTTTTTTTMMMB..',
      'BMMWWDDDDDDDDDDDDWWMMB..',
      'BMMMMTTTTTTTTTTTTMMMMB..',
      '.BDDDDDDDDDDDDDDDDDDDB..',
      '.BBBBTTTTTTTTTTTTBBBBBB.',
      '.BKKMKKMKKMKKMKKMKKMKKB.',
      '.BKKTKKTKKTKKTKKTKKTKKB.',
      '.BKKMKKMKKMKKMKKMKKMKKB.',
      '..BBBBBBBBBBBBBBBBBBBB..',
    ],
    tank_dread_behemoth: [
      '..BBBBBBBBBBBBBBBBB.....',
      '.BTTTWWWWWWWWWWWWTTTB...',
      'BBKKKMMMMMMMMMMMMKKKBB..',
      'BKKKTEEEEEEEEEEEETKKKB..',
      'BKKKKLLLLLLLLLLLLKKKKB..',
      'BKKDDTTTTTTTTTTTTDDKKB..',
      '.BDDDDMMMMMMMMMMMMDDDB..',
      '.BBBBEEEEEEEEEEEEBBBBBB.',
      '.BKKEKKEKKEKKEKKEKKEKKB.',
      '.BKKTKKTKKTKKTKKTKKTKKB.',
      '.BKKEKKEKKEKKEKKEKKEKKB.',
      '..BBBBBBBBBBBBBBBBBBBB..',
    ],
    tank_omega_citadel: [
      '..BBBBBBBBBBBBBBBBBB....',
      '.BEEEWWWWWWWWWWWWEEEB...',
      'BBMMMLTTTTTTTTTTLMMMBB..',
      'BMMMEWWWWWWWWWWWWEMMMB..',
      'BMMMMLLLLLLLLLLLLMMMMB..',
      'BMMTTEEEEEEEEEEEETTMMB..',
      '.BDDDDTTTTTTTTTTTTDDDB..',
      '.BBBBLLLLLLLLLLLLBBBBBB.',
      '.BKKLKKLKKLKKLKKLKKLKKB.',
      '.BKKEKKEKKEKKEKKEKKEKKB.',
      '.BKKLKKLKKLKKLKKLKKLKKB.',
      '..BBBBBBBBBBBBBBBBBBBB..',
    ],
  };

  // Front view (facing toward player = 'down', 18 cols x 14 rows)
  const frontGrids: Record<VehicleId, string[]> = {
    buggy_scout: [
      '....BBBBBBBBBB....',
      '...BMMMMMMMMMMB...',
      '..BMMWWWWWWWWMMB..',
      '..BBSSSSSSSSSSBB..',
      '.BKKBTTTTTTTTBKKB.',
      '.BKRBMMMMMMMMBKRB.',
      '.BKKBMMLLLLMMBKKB.',
      '.BBBBMMMMMMMMBBBB.',
      '..BMMTTTTTTTTMMB..',
      '.BKKBDDDDDDDDBKKB.',
      '.BKRBEEBBBBEEBKRB.',
      '.BKKBBBBBBBBBBKKB.',
      '..BBBSSSSSSSSBBB..',
      '.....BBBBBBBB.....',
    ],
    muscle_drift: [
      '.....BBBBBBBB.....',
      '...BBTTTTTTTTBB...',
      '..BMMWWWWWWWWMMB..',
      '..BBSSSSSSSSSSBB..',
      '.BKKBMWWLLWWMBKKB.',
      '.BKRBMMSSSSMMBKRB.',
      '.BKKBMMMMMMMMBKKB.',
      '.BBBBTTTTTTTTBBBB.',
      '..BMMEEWWWWEEBMB..',
      '.BKKBDDDDDDDDBKKB.',
      '.BKRBSSSSSSSSBKRB.',
      '.BKKBBBBBBBBBBKKB.',
      '..BBB........BBB..',
      '..................',
    ],
    cyber_racer: [
      '.....BBBBBBBB.....',
      '...BBLLLLLLLLBB...',
      '..BMMWWWWWWWWMMB..',
      '..BTTWWWWWWWWTTB..',
      '.BKKBMMMMMMMMBKKB.',
      '.BTTBMLLLLLLMBTTB.',
      '.BKKBTTTTTTTTBKKB.',
      '..BBBEEEEEEEEBBB..',
      '.BKKBDDDDDDDDBKKB.',
      '.BTTBEEBBBBEEBTTB.',
      '.BKKBMMMMMMMMBKKB.',
      '..BBBBBBBBBBBBBB..',
      '....BB......BB....',
      '..................',
    ],
    titan_tank: [
      '....BBBBBBBBBB....',
      '...BTTTTTTTTTTB...',
      '..BBMMMMMMMMMMBB..',
      '.BKKBSSSSSSSSBKKB.',
      '.BKRBMMMMMMMMBKRB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BWWBDDDDDDDDBWWB.',
      '.BKKBMMMMMMMMBKKB.',
      '.BKRBEEBBBBEEBKRB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BBBBSSSSSSSSBBBB.',
      '..BTTBTTTTTTBTTB..',
      '..BBBBBBBBBBBBBB..',
      '..................',
    ],
    phantom_hover: [
      '.....BBBBBBBB.....',
      '...BBWWWWWWWWBB...',
      '..BPPTTTTTTTTPPB..',
      '.BPPWWWWWWWWWWPPB.',
      'BPPPPPPEEEEPPPPPPB',
      '.BPPTTTTTTTTTTPPB.',
      '..BBDDDDDDDDDDBB..',
      '...BPPPEEEEPPPB...',
      '....BPPWWWWPPB....',
      '.....BPPTTPPB.....',
      '......BEEEEB......',
      '.......BBBB.......',
      '..................',
      '..................',
    ],
    inferno_drill: [
      '....BBBBBBBBBB....',
      '...BTTTTTTTTTTB...',
      '..BBDDDDDDDDDDBB..',
      '.BKKBLLLLLLLLBKKB.',
      '.BWWBDDDDDDDDBWWB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BBBBMMMMMMMMBBBB.',
      '..BBBTTTTTTTTBBB..',
      '...BBTTTTTTTTBB...',
      '....BTTWWWWTTB....',
      '.....BTWWWWTTB....',
      '......BTTWWTTB....',
      '.......BWWWWB.....',
      '........BBBB......',
    ],
    frost_walker: [
      '..BWWB......BWWB..',
      '..BWWBBBBBBBBWWB..',
      '...BLLLWWWWLLLB...',
      '..BMMMMWWWWMMMMB..',
      '.BWWBTTTTTTTTBWWB.',
      '.BTTBMMMMMMMMBTTB.',
      '.BWWBMWWWWWWMBWWB.',
      '.BBBBDDDDDDDDBBBB.',
      '..BWWBEEBBEEBWWB..',
      '..BTTBTTTTTTBTTB..',
      '..BWWBBBBBBBBWWB..',
      '...BBBB....BBBB...',
      '..................',
      '..................',
    ],
    mecha_thunder: [
      '..BTB.BBBBBB.BTB..',
      '..BWB.BSSSSB.BWB..',
      '..BBBBTTTTTTBBBB..',
      '.BKKBDDDDDDDDBKKB.',
      '.BKTBTTTTTTTTBTKB.',
      '.BKKBDDDDDDDDBKKB.',
      '.BBBBEEEEEEEEBBBB.',
      '..BKKBDDDDDDBKKB..',
      '..BKTBSSSSSSBTKB..',
      '..BKKBBBBBBBBKKB..',
      '...BBB......BBB...',
      '..................',
      '..................',
      '..................',
    ],
    dragon_chariot: [
      '...BTTB....BTTB...',
      '..BWWWWBBBBWWWWB..',
      '..BTTTTMMMMTTTTB..',
      '.BKKBMMMMMMMMBKKB.',
      '.BKTBMMLLLLMMBTKB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BBBBRRWWWWWRRBBB.',
      '..BTTBMMMMMMBTTB..',
      '..BMMBTTTTTTBMMB..',
      '...BWWBBBBBBWWB...',
      '....BTTWWWWTTB....',
      '.....BBBBBBBB.....',
      '..................',
      '..................',
    ],
    obsidian_dreadnought: [
      '...BKKB....BKKB...',
      '..BKTTBBBBBBTTKB..',
      '..BKKKKLLLLKKKKB..',
      '.BKKBKKKKKKKKBKKB.',
      '.BKTBKKEEEEKKBTKB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BBBBEEWWWWEEBBBB.',
      '..BTTBKKKKKKBTTB..',
      '..BKKBTTTTTTBKKB..',
      '...BEEBBBBBBEEB...',
      '....BTTKKKKTTB....',
      '.....BBBBBBBB.....',
      '..................',
      '..................',
    ],
    tank_iron_bastion: [
      '....BBBBBBBBBB....',
      '...BTTTTTTTTTTB...',
      '..BBMMMMMMMMMMBB..',
      '.BKKBSSSSSSSSBKKB.',
      '.BKKBMMMMMMMMBKKB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BWWBDDDDDDDDBWWB.',
      '.BKKBMMMMMMMMBKKB.',
      '.BKKBEEBBBBEEBKKB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BBBBSSSSSSSSBBBB.',
      '..BTTBTTTTTTBTTB..',
      '..BBBBBBBBBBBBBB..',
      '..................',
    ],
    tank_inferno_siege: [
      '....BBBBBBBBBB....',
      '...BTTTLLLLTTTB...',
      '..BBMMMMMMMMMMBB..',
      '.BKKBTTTTTTTTBKKB.',
      '.BKRBMMMMMMMMBKRB.',
      '.BKKBEEEEEEEEBKKB.',
      '.BWWBDDDDDDDDBWWB.',
      '.BKKBMMMMMMMMBKKB.',
      '.BKRBEEBBBBEEBKRB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BBBBLTTTTTTLBBBB.',
      '..BTTBEEEEEEBTTB..',
      '..BBBBBBBBBBBBBB..',
      '..................',
    ],
    tank_cryo_glacier: [
      '....BBBBBBBBBB....',
      '...BWWWLLLLWWWB...',
      '..BBMMMMMMMMMMBB..',
      '.BKKBWWWWWWWWBKKB.',
      '.BKWBMMMMMMMMBWKB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BWWBDDDDDDDDBWWB.',
      '.BKKBMMMMMMMMBKKB.',
      '.BKWBEEBBBBEEBWKB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BBBBWWWWWWWWBBBB.',
      '..BTTBLLLLLLBTTB..',
      '..BBBBBBBBBBBBBB..',
      '..................',
    ],
    tank_plasma_aegis: [
      '....BBBBBBBBBB....',
      '...BTTTEEEETTTB...',
      '..BBLLLLLLLLLLBB..',
      '.BKKBWWWWWWWWBKKB.',
      '.BKLBMMMMMMMMBLKB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BWWBDDDDDDDDBWWB.',
      '.BKKBMMMMMMMMBKKB.',
      '.BKLBEEBBBBEEBLKB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BBBBEEEEEEEEBBBB.',
      '..BTTBLLLLLLBTTB..',
      '..BBBBBBBBBBBBBB..',
      '..................',
    ],
    tank_apocalypse_king: [
      '....BBBBBBBBBB....',
      '...BTTTWWWWTTTB...',
      '..BBKKKKKKKKKKBB..',
      '.BKKBTTTTTTTTBKKB.',
      '.BKTBKKKKKKKKBTKB.',
      '.BKKBEEEEEEEEBKKB.',
      '.BWWBTTTTTTTTBWWB.',
      '.BKKBKKKKKKKKBKKB.',
      '.BKTBEETTTTEEBKKB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BBBBEEEEEEEEBBBB.',
      '..BTTBTTTTTTBTTB..',
      '..BBBBBBBBBBBBBB..',
      '..................',
    ],
    tank_titanium_fortress: [
      '...BBBBBBBBBBBB...',
      '..BTTMMMMMMMMTTB..',
      '.BBMMLLLLLLLLMMBB.',
      '.BMMBTTTTTTTTBMMB.',
      '.BMTBMMMMMMMMBTMB.',
      '.BMMBWWWWWWWWBMMB.',
      '.BWWBTTTTTTTTBWWB.',
      '.BMMBMMMMMMMMBMMB.',
      '.BMTBLLTTTTLLBMMB.',
      '.BMMBTTTTTTTTBMMB.',
      '.BBBBTTTTTTTTBBBB.',
      '..BTTBTTTTTTBTTB..',
      '..BBBBBBBBBBBBBB..',
      '..................',
    ],
    tank_dread_behemoth: [
      '...BBBBBBBBBBBB...',
      '..BTTWWWWWWWWTTB..',
      '.BBKKMMMMMMMMKKBB.',
      '.BKKBEEEEEEEEBKKB.',
      '.BKTBKKKKKKKKBTKB.',
      '.BKKBLLLLLLLLBKKB.',
      '.BWWBEEEEEEEEBWWB.',
      '.BKKBKKKKKKKKBKKB.',
      '.BKTBEEMMMMEEBKKB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BBBBEEEEEEEEBBBB.',
      '..BTTBTTTTTTBTTB..',
      '..BBBBBBBBBBBBBB..',
      '..................',
    ],
    tank_omega_citadel: [
      '...BBBBBBBBBBBB...',
      '..BEEWWWWWWWWEEB..',
      '.BBMMLLLLLLLLMMBB.',
      '.BMMBEEEEEEEEBMMB.',
      '.BMTBMMMMMMMMBTMB.',
      '.BMMBWWWWWWWWBMMB.',
      '.BWWBLLLLLLLLBWWB.',
      '.BMMBMMMMMMMMBMMB.',
      '.BMTBEETTTTEEBMMB.',
      '.BMMBEEEEEEEEBMMB.',
      '.BBBBLLLLLLLLBBBB.',
      '..BEEBTTTTTTBEEB..',
      '..BBBBBBBBBBBBBB..',
      '..................',
    ],
  };

  // Back view (facing away from player = 'up', 18 cols x 14 rows)
  const backGrids: Record<VehicleId, string[]> = {
    buggy_scout: [
      '.....BBBBBBBB.....',
      '...BBMMMMMMMMBB...',
      '..BMMTTTTTTTTMMB..',
      '.BKKBSSSSSSSSBKKB.',
      '.BKRBMMMMMMMMBKRB.',
      '.BKKBWWWWWWWWBKKB.',
      '.BBBBWWWWWWWWBBBB.',
      '..BMMLLLLLLLLMMB..',
      '.BKKBDDDDDDDDBKKB.',
      '.BKRBTTTTTTTTBKRB.',
      '.BKKBEEBBBBEEBKKB.',
      '..BBBBBBBBBBBBBB..',
      '....BEE....EEB....',
      '..................',
    ],
    muscle_drift: [
      '.....BBBBBBBB.....',
      '...BBMMMMMMMMBB...',
      '..BMMTTTTTTTTMMB..',
      '.BKKBWWWWWWWWBKKB.',
      '.BKRBWWWWWWWWBKRB.',
      '.BKKBMMMMMMMMBKKB.',
      '..BBBBBBBBBBBBBB..',
      '.BTTTTTTTTTTTTTTB.',
      '.BKKBDDDDDDDDBKKB.',
      '.BKRBRRBBBBBRBKRB.',
      '.BKKBSSSSSSSSBKKB.',
      '..BBBBBBBBBBBBBB..',
      '....BEE....EEB....',
      '..................',
    ],
    cyber_racer: [
      '......BBBBBB......',
      '....BBMMMMMMBB....',
      '...BMMLLLLLLMMB...',
      '..BTTWWWWWWWWTTB..',
      '.BKKBMMMMMMMMBKKB.',
      '.BTTBTTTTTTTTBTTB.',
      'BBBBBBBBBBBBBBBBBB',
      'BTTTTTTTTTTTTTTTTB',
      '.BKKBDDDDDDDDBKKB.',
      '.BTTBEEBBBBEEBTTB.',
      '.BKKBSSSSSSSSBKKB.',
      '..BBBBBBBBBBBBBB..',
      '....BEE....EEB....',
      '..................',
    ],
    titan_tank: [
      '....BBBBBBBBBB....',
      '...BTTTTTTTTTTB...',
      '..BBMMMMMMMMMMBB..',
      '.BKKBTTTTTTTTBKKB.',
      '.BKRBMMMMMMMMBKRB.',
      '.BKKBSSSSSSSSBKKB.',
      '.BWWBDDDDDDDDBWWB.',
      '.BKKBMMMMMMMMBKKB.',
      '.BKRBTTTTTTTTBKRB.',
      '.BKKBDDDDDDDDBKKB.',
      '.BBBBSSSSSSSSBBBB.',
      '..BKKBEEBBEEBKKB..',
      '...BB........BB...',
      '..................',
    ],
    phantom_hover: [
      '......BBBBBB......',
      '....BBPPPPPPBB....',
      '...BPPTTTTTTPPB...',
      '..BPPWWWWWWWWPPB..',
      '.BPPTTTTTTTTTTPPB.',
      'BPPPPPPPPPPPPPPPPB',
      '.BPPDDDDDDDDDDPPB.',
      '..BBTTTTTTTTTTBB..',
      '...BPPBEEEEBPPB...',
      '....BWWEEEEWWB....',
      '.....BBEEEEBB.....',
      '..................',
      '..................',
      '..................',
    ],
    inferno_drill: [
      '.....BBBBBBBB.....',
      '....BTTTTTTTTB....',
      '...BBMMMMMMMMBB...',
      '..BDDDDLLLLDDDDB..',
      '.BKKBTTTTTTTTBKKB.',
      '.BWWBDDDDDDDDBWWB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BBBBDDDDDDDDBBBB.',
      '..BKKBSSSSSSBKKB..',
      '..BWWBEEBBEEBWWB..',
      '...BBBBBBBBBBBB...',
      '....BEE....EEB....',
      '..................',
      '..................',
    ],
    frost_walker: [
      '....BBBBBBBBBB....',
      '...BMMMMWWMMMMB...',
      '..BLLLLWWWWLLLLB..',
      '.BWWBTTTTTTTTBWWB.',
      '.BTTBMMMMMMMMBTTB.',
      '.BWWBWWWWWWWWBWWB.',
      '.BBBBDDDDDDDDBBBB.',
      '..BWWBTTTTTTBWWB..',
      '..BTTBEEBBEEBTTB..',
      '..BWWBBBBBBBBWWB..',
      '...BBBB....BBBB...',
      '....BEE....EEB....',
      '..................',
      '..................',
    ],
    mecha_thunder: [
      '...BBBBBBBBBBBB...',
      '..BSSSSSSSSSSSSB..',
      '..BTBTTTTTTTTBTB..',
      '.BKKBDDDDDDDDBKKB.',
      '.BKTBLLLLLLLLBTKB.',
      '.BKKBDDDDDDDDBKKB.',
      '.BBBBTTTTTTTTBBBB.',
      '..BKKBDDDDDDBKKB..',
      '..BKTBEESSSSEBTKB.',
      '..BKKBBBBBBBBKKB..',
      '...BB.EE..EE.BB...',
      '..................',
      '..................',
      '..................',
    ],
    dragon_chariot: [
      '....BBBBBBBBBB....',
      '...BMMMMMMMMMMB...',
      '..BMMTTTTTTTTMMB..',
      '.BTTBMMMMMMMMBTTB.',
      'BWWWWBTTTTTTBWWWWB',
      '.BKKBLLLLLLLLBKKB.',
      '.BKTBMTTTTTTMBTKB.',
      '.BKKBDDDDDDDDBKKB.',
      '..BBBBRRBBBBRRBBB.',
      '...BTTBEEBBEEBTTB.',
      '....BBBBBBBBBBBB..',
      '.....BEE..EEB.....',
      '..................',
      '..................',
    ],
    obsidian_dreadnought: [
      '....BBBBBBBBBB....',
      '...BKKKKKKKKKKB...',
      '..BKKTTTTTTTTKKB..',
      '.BTTBKKKKKKKKBTTB.',
      'BKKKKBTTTTTTBKKKKB',
      '.BKKBLLLLLLLLBKKB.',
      '.BKTBKTTTTTTKBTKB.',
      '.BKKBDDDDDDDDBKKB.',
      '..BBBBEEBBBBEBBBB.',
      '...BTTBEEBBEEBTTB.',
      '....BBBBBBBBBBBB..',
      '.....BEE..EEB.....',
      '..................',
      '..................',
    ],
    tank_iron_bastion: [
      '....BBBBBBBBBB....',
      '...BTTTTTTTTTTB...',
      '..BBMMMMMMMMMMBB..',
      '.BKKBSSSSSSSSBKKB.',
      '.BKKBMMMMMMMMBKKB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BWWBDDDDDDDDBWWB.',
      '.BKKBMMMMMMMMBKKB.',
      '.BKKBEEBBBBEEBKKB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BBBBSSSSSSSSBBBB.',
      '..BTTBTTTTTTBTTB..',
      '..BBBBBBBBBBBBBB..',
      '..................',
    ],
    tank_inferno_siege: [
      '....BBBBBBBBBB....',
      '...BTTTLLLLTTTB...',
      '..BBMMMMMMMMMMBB..',
      '.BKKBTTTTTTTTBKKB.',
      '.BKRBMMMMMMMMBKRB.',
      '.BKKBEEEEEEEEBKKB.',
      '.BWWBDDDDDDDDBWWB.',
      '.BKKBMMMMMMMMBKKB.',
      '.BKRBEEBBBBEEBKRB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BBBBLTTTTTTLBBBB.',
      '..BTTBEEEEEEBTTB..',
      '..BBBBBBBBBBBBBB..',
      '..................',
    ],
    tank_cryo_glacier: [
      '....BBBBBBBBBB....',
      '...BWWWLLLLWWWB...',
      '..BBMMMMMMMMMMBB..',
      '.BKKBWWWWWWWWBKKB.',
      '.BKWBMMMMMMMMBWKB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BWWBDDDDDDDDBWWB.',
      '.BKKBMMMMMMMMBKKB.',
      '.BKWBEEBBBBEEBWKB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BBBBWWWWWWWWBBBB.',
      '..BTTBLLLLLLBTTB..',
      '..BBBBBBBBBBBBBB..',
      '..................',
    ],
    tank_plasma_aegis: [
      '....BBBBBBBBBB....',
      '...BTTTEEEETTTB...',
      '..BBLLLLLLLLLLBB..',
      '.BKKBWWWWWWWWBKKB.',
      '.BKLBMMMMMMMMBLKB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BWWBDDDDDDDDBWWB.',
      '.BKKBMMMMMMMMBKKB.',
      '.BKLBEEBBBBEEBLKB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BBBBEEEEEEEEBBBB.',
      '..BTTBLLLLLLBTTB..',
      '..BBBBBBBBBBBBBB..',
      '..................',
    ],
    tank_apocalypse_king: [
      '....BBBBBBBBBB....',
      '...BTTTWWWWTTTB...',
      '..BBKKKKKKKKKKBB..',
      '.BKKBTTTTTTTTBKKB.',
      '.BKTBKKKKKKKKBTKB.',
      '.BKKBEEEEEEEEBKKB.',
      '.BWWBTTTTTTTTBWWB.',
      '.BKKBKKKKKKKKBKKB.',
      '.BKTBEETTTTEEBKKB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BBBBEEEEEEEEBBBB.',
      '..BTTBTTTTTTBTTB..',
      '..BBBBBBBBBBBBBB..',
      '..................',
    ],
    tank_titanium_fortress: [
      '...BBBBBBBBBBBB...',
      '..BTTMMMMMMMMTTB..',
      '.BBMMLLLLLLLLMMBB.',
      '.BMMBTTTTTTTTBMMB.',
      '.BMTBMMMMMMMMBTMB.',
      '.BMMBWWWWWWWWBMMB.',
      '.BWWBTTTTTTTTBWWB.',
      '.BMMBMMMMMMMMBMMB.',
      '.BMTBLLTTTTLLBMMB.',
      '.BMMBTTTTTTTTBMMB.',
      '.BBBBTTTTTTTTBBBB.',
      '..BTTBTTTTTTBTTB..',
      '..BBBBBBBBBBBBBB..',
      '..................',
    ],
    tank_dread_behemoth: [
      '...BBBBBBBBBBBB...',
      '..BTTWWWWWWWWTTB..',
      '.BBKKMMMMMMMMKKBB.',
      '.BKKBEEEEEEEEBKKB.',
      '.BKTBKKKKKKKKBTKB.',
      '.BKKBLLLLLLLLBKKB.',
      '.BWWBEEEEEEEEBWWB.',
      '.BKKBKKKKKKKKBKKB.',
      '.BKTBEEMMMMEEBKKB.',
      '.BKKBTTTTTTTTBKKB.',
      '.BBBBEEEEEEEEBBBB.',
      '..BTTBTTTTTTBTTB..',
      '..BBBBBBBBBBBBBB..',
      '..................',
    ],
    tank_omega_citadel: [
      '...BBBBBBBBBBBB...',
      '..BEEWWWWWWWWEEB..',
      '.BBMMLLLLLLLLMMBB.',
      '.BMMBEEEEEEEEBMMB.',
      '.BMTBMMMMMMMMBTMB.',
      '.BMMBWWWWWWWWBMMB.',
      '.BWWBLLLLLLLLBWWB.',
      '.BMMBMMMMMMMMBMMB.',
      '.BMTBEETTTTEEBMMB.',
      '.BMMBEEEEEEEEBMMB.',
      '.BBBBLLLLLLLLBBBB.',
      '..BEEBTTTTTTBEEB..',
      '..BBBBBBBBBBBBBB..',
      '..................',
    ],
  };

  const paletteExtras: Record<VehicleId, { L: string; D: string; E: string }> = {
    buggy_scout: { L: '#69db7c', D: '#237032', E: '#ffd43b' },
    muscle_drift: { L: '#ff922b', D: '#a63a05', E: '#ffd43b' },
    cyber_racer: { L: '#66d9e8', D: '#1864ab', E: '#99e9f2' },
    titan_tank: { L: '#868e96', D: '#343a40', E: '#ffd43b' },
    phantom_hover: { L: '#9775fa', D: '#3b1d82', E: '#e599f7' },
    inferno_drill: { L: '#fa5252', D: '#2b2020', E: '#ff922b' },
    frost_walker: { L: '#74c0fc', D: '#1864ab', E: '#a5f3fc' },
    mecha_thunder: { L: '#495057', D: '#1c2024', E: '#ffe066' },
    dragon_chariot: { L: '#e03131', D: '#7c1414', E: '#ffd43b' },
    obsidian_dreadnought: { L: '#ff2a4b', D: '#09080c', E: '#ff1e3c' },
    tank_iron_bastion: { L: '#94d82d', D: '#1e3522', E: '#ffd43b' },
    tank_inferno_siege: { L: '#ff6b6b', D: '#4a0d0d', E: '#ff922b' },
    tank_cryo_glacier: { L: '#74c0fc', D: '#0b2d48', E: '#00f0ff' },
    tank_plasma_aegis: { L: '#cc5de8', D: '#1c0c36', E: '#00f0ff' },
    tank_apocalypse_king: { L: '#ffd43b', D: '#0d0912', E: '#ff2a4b' },
    tank_titanium_fortress: { L: '#e9ecef', D: '#212529', E: '#74c0fc' },
    tank_dread_behemoth: { L: '#ff6b6b', D: '#1a0608', E: '#ffd43b' },
    tank_omega_citadel: { L: '#38bdf8', D: '#061521', E: '#00f0ff' },
  };

  const extra = paletteExtras[vehId] || paletteExtras.buggy_scout;
  const glowCol = vehSkin ? vehSkin.glowColor : extra.E;

  const colorMap: Record<string, string> = vehSkin
    ? {
        B: outline,
        M: vehSkin.primaryColor,
        T: vehSkin.trimColor,
        L: vehSkin.glowColor,
        D: vehSkin.secondaryColor,
        E: vehSkin.glowColor,
        P: vehSkin.primaryColor,
        S: vehSkin.tier >= 3 ? '#fff3bf' : vehSkin.trimColor,
        R: vehSkin.glowColor,
        W: '#e7f5ff',
        K: '#121318',
      }
    : {
        B: outline,
        M: veh.bodyColor,
        T: stars >= 2 ? '#ffd43b' : veh.trimColor,
        L: stars >= 3 ? '#fff3bf' : extra.L,
        D: stars >= 1 ? '#495057' : extra.D,
        E: extra.E,
        P: veh.bodyColor,
        S: stars >= 1 ? '#dee2e6' : '#adb5bd',
        R: '#dee2e6',
        W: '#e7f5ff',
        K: '#16181a',
      };

  const isVertical = dir === 'down' || dir === 'up';
  const rows =
    dir === 'down'
      ? frontGrids[vehId] || frontGrids.buggy_scout
      : dir === 'up'
      ? backGrids[vehId] || backGrids.buggy_scout
      : sideGrids[vehId] || sideGrids.buggy_scout;

  const h = rows.length;
  const w = rows[0].length;
  const ps = s / GEAR_RES_SCALE;
  const pxSize = Math.max(1, Math.ceil(s * 0.45));
  const hoverOffset = vehId === 'phantom_hover' ? Math.sin(wheelPhase * 0.7) * 2.5 : 0;
  const viewKind: 'veh_side' | 'veh_front' | 'veh_back' =
    dir === 'down' ? 'veh_front' : dir === 'up' ? 'veh_back' : 'veh_side';
  const compiledVeh = compileHiResGearGrid(`${viewKind}_${vehId}`, rows, viewKind, vehId);
  const hiPal = buildHiResPalette(colorMap, outline);

  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy + hoverOffset));
  if (!isVertical && facingX < 0) ctx.scale(-1, 1);

  // Ground shadow & 3★ / Vehicle VIP Skin Radiant Underglow
  if (stars >= 3 || vehSkin) {
    ctx.strokeStyle = glowCol;
    ctx.globalAlpha = (vehSkin ? 0.58 + vehSkin.tier * 0.1 : 0.55) + Math.sin(wheelPhase * 0.8) * 0.22;
    ctx.lineWidth = Math.max(2, s * (vehSkin && vehSkin.tier >= 3 ? 1.15 : 0.85));
    ctx.beginPath();
    ctx.ellipse(0, Math.round((h / 2) * s * 0.65), Math.round(w * s * (vehSkin ? 0.56 : 0.52)), Math.max(5, Math.round(s * 2.4)), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.fillStyle = vehId === 'phantom_hover' ? 'rgba(151, 117, 250, 0.28)' : 'rgba(8, 10, 9, 0.36)';
  ctx.fillRect(
    Math.round(-w * s * 0.43),
    Math.round((h / 2) * s - hoverOffset * 0.6 - (isVertical ? s * 1.4 : 0)),
    Math.round(w * s * 0.86),
    Math.max(3, Math.round(s * 0.85))
  );

  const startX = -Math.floor((w * s) / 2);
  const startY = -Math.floor((h * s) / 2);

  drawHiResSpans(ctx, compiledVeh, startX, startY, ps, hiPal, outline);

  // 4x High-Res Rotating Alloy Rims, Calipers, 6 Split-Spokes & Track Rollers (Side View)
  if (!isVertical && vehId !== 'phantom_hover') {
    const isTracked = veh.isTank || vehId === 'inferno_drill';
    const rot = (wheelPhase || 0) * 1.6;
    if (isTracked) {
      const linkOffset = (((wheelPhase || 0) * 1.8) % 2 + 2) % 2;
      const trackStartC = 2;
      const trackEndC = vehId === 'inferno_drill' ? 18 : 21;
      const treadW = Math.max(1, Math.round(s * 0.55));
      const treadH = Math.max(1, Math.round(s * 0.48));
      for (let c = trackStartC; c < trackEndC; c += 2) {
        const lx = Math.round(startX + (c + linkOffset * 0.5) * s);
        ctx.fillStyle = hiPal.H;
        ctx.fillRect(lx, Math.round(startY + (h - 3.6) * s), treadW, treadH);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(lx, Math.round(startY + (h - 3.6) * s), Math.max(1, Math.round(treadW * 0.55)), Math.max(1, Math.round(treadH * 0.45)));
        ctx.fillStyle = hiPal.S;
        ctx.fillRect(lx, Math.round(startY + (h - 2.3) * s), Math.max(1, Math.round(s * 0.6)), Math.max(1, Math.round(s * 0.55)));
      }
    } else {
      const wheelCenters = [4.5, w - 5.5];
      const wheelY = startY + (h - 2.5) * s;
      const rimR = s * 1.38;
      for (let wi = 0; wi < wheelCenters.length; wi++) {
        const wx = startX + wheelCenters[wi] * s;
        // Deep sculpted tire sidewall & outer rubber lip
        ctx.fillStyle = hiPal.q;
        ctx.beginPath();
        ctx.arc(wx, wheelY, rimR * 1.30, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = hiPal.d;
        ctx.lineWidth = Math.max(1, s * 0.22);
        ctx.beginPath();
        ctx.arc(wx, wheelY, rimR * 1.15, 0, Math.PI * 2);
        ctx.stroke();
        // Slotted metallic brake rotor + performance brake caliper behind spokes
        ctx.fillStyle = hiPal.z;
        ctx.beginPath();
        ctx.arc(wx, wheelY, rimR * 0.75, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = stars >= 2 ? hiPal.E : '#e03131';
        ctx.fillRect(Math.round(wx - rimR * 0.70), Math.round(wheelY - rimR * 0.36), Math.max(1, Math.round(s * 0.48)), Math.max(2, Math.round(s * 0.74)));
        // Machined dual-tone outer alloy lip
        ctx.strokeStyle = hiPal.S;
        ctx.lineWidth = Math.max(1.2, s * 0.44);
        ctx.beginPath();
        ctx.arc(wx, wheelY, rimR * 0.98, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, s * 0.2);
        ctx.beginPath();
        ctx.arc(wx, wheelY, rimR * 0.98, -Math.PI * 0.85, -Math.PI * 0.15);
        ctx.stroke();
        // 6 Rotating crisp split-spokes
        ctx.strokeStyle = hiPal.W;
        ctx.lineWidth = Math.max(1, s * 0.34);
        ctx.beginPath();
        for (let spk = 0; spk < 3; spk++) {
          const sa = rot + (spk * Math.PI) / 3;
          ctx.moveTo(wx + Math.cos(sa) * rimR * 0.88, wheelY + Math.sin(sa) * rimR * 0.88);
          ctx.lineTo(wx - Math.cos(sa) * rimR * 0.88, wheelY - Math.sin(sa) * rimR * 0.88);
        }
        ctx.stroke();
        // Center-lock hub nut + gleam
        ctx.fillStyle = outline;
        ctx.beginPath();
        ctx.arc(wx, wheelY, Math.max(1.3, s * 0.40), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = hiPal.E;
        ctx.fillRect(Math.round(wx - s * 0.24), Math.round(wheelY - s * 0.24), Math.max(1, Math.round(s * 0.48)), Math.max(1, Math.round(s * 0.48)));
      }
    }
  }

  // ===== BỌC GIÁP & CHI TIẾT NÂNG SAO XE (1★ -> 3★) =====
  if (stars >= 1) {
    if (isVertical) {
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX - s * 1.1), Math.round(startY + 4 * s), Math.ceil(s * 1.4), Math.ceil(6 * s));
      ctx.fillRect(Math.round(startX + (w - 0.3) * s), Math.round(startY + 4 * s), Math.ceil(s * 1.4), Math.ceil(6 * s));
      ctx.fillStyle = stars >= 2 ? '#ffd43b' : '#ced4da';
      ctx.fillRect(Math.round(startX - s * 0.8), Math.round(startY + 4.5 * s), Math.ceil(s), Math.ceil(5 * s));
      ctx.fillRect(Math.round(startX + w * s), Math.round(startY + 4.5 * s), Math.ceil(s), Math.ceil(5 * s));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(startX - s * 0.8), Math.round(startY + 4.5 * s), pxSize, pxSize);
      ctx.fillRect(Math.round(startX + w * s), Math.round(startY + 4.5 * s), pxSize, pxSize);
    } else {
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX + 4 * s), Math.round(startY + 6.5 * s), Math.ceil(13 * s), Math.ceil(2.1 * s));
      ctx.fillStyle = stars >= 2 ? '#ffd43b' : '#ced4da';
      ctx.fillRect(Math.round(startX + 4.6 * s), Math.round(startY + 7 * s), Math.ceil(11.8 * s), Math.ceil(1.2 * s));
      ctx.fillStyle = '#ffffff';
      for (const rx of [5.5, 9.5, 13.5]) {
        ctx.fillRect(Math.round(startX + rx * s), Math.round(startY + 7.2 * s), pxSize, pxSize);
      }
    }
  }

  if (stars >= 2) {
    if (dir === 'down') {
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX + 4 * s), Math.round(startY + (h - 2) * s), Math.ceil(10 * s), Math.ceil(1.8 * s));
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(Math.round(startX + 5 * s), Math.round(startY + (h - 1.6) * s), Math.ceil(2 * s), Math.ceil(1.5 * s));
      ctx.fillRect(Math.round(startX + 8 * s), Math.round(startY + (h - 1.3) * s), Math.ceil(2 * s), Math.ceil(1.8 * s));
      ctx.fillRect(Math.round(startX + 11 * s), Math.round(startY + (h - 1.6) * s), Math.ceil(2 * s), Math.ceil(1.5 * s));
    } else if (dir === 'up') {
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX + 2 * s), Math.round(startY + (h - 3) * s), Math.ceil(14 * s), Math.ceil(1.8 * s));
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(Math.round(startX + 2.6 * s), Math.round(startY + (h - 2.6) * s), Math.ceil(12.8 * s), Math.ceil(1.1 * s));
    } else {
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX + (w - 2) * s), Math.round(startY + 4 * s), Math.ceil(2.5 * s), Math.ceil(4 * s));
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(Math.round(startX + (w - 1.5) * s), Math.round(startY + 4.5 * s), Math.ceil(2.2 * s), Math.ceil(1.2 * s));
      ctx.fillRect(Math.round(startX + (w - 1.5) * s), Math.round(startY + 6.5 * s), Math.ceil(2.2 * s), Math.ceil(1.2 * s));
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(Math.round(startX + 5 * s), Math.round(startY + 2 * s), Math.ceil(6 * s), Math.ceil(1.1 * s));
    }
  }

  if (stars >= 3) {
    const corePulse = Math.sin(wheelPhase * 1.4) > 0 ? '#ffffff' : extra.E;
    if (isVertical) {
      ctx.fillStyle = corePulse;
      ctx.fillRect(Math.round(startX + (w / 2 - 1) * s), Math.round(startY + 5 * s), Math.ceil(2 * s), Math.ceil(2 * s));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(startX - s * 1.2), Math.round(startY + 6 * s), Math.ceil(s), Math.ceil(2 * s));
      ctx.fillRect(Math.round(startX + (w + 0.2) * s), Math.round(startY + 6 * s), Math.ceil(s), Math.ceil(2 * s));
    } else {
      ctx.fillStyle = corePulse;
      ctx.fillRect(Math.round(startX + 9 * s), Math.round(startY + 5 * s), Math.ceil(2.5 * s), Math.ceil(1.5 * s));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(startX + 2 * s), Math.round(startY + 3.5 * s), Math.ceil(2 * s), Math.ceil(1.2 * s));
    }
  }

  // Headlights + Halogen Beam Cones / Exhaust Jet Glow (Multi-layered crisp pixel glow)
  const pulse = Math.sin(wheelPhase || 0);
  if (dir === 'up') {
    ctx.fillStyle = extra.E;
    ctx.fillRect(Math.round(startX + 3.8 * s), Math.round(startY + (h - 1.5) * s), Math.ceil(s * 2.4), Math.ceil(s * 2.0));
    ctx.fillRect(Math.round(startX + (w - 6.2) * s), Math.round(startY + (h - 1.5) * s), Math.ceil(s * 2.4), Math.ceil(s * 2.0));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(startX + 4.4 * s), Math.round(startY + (h - 1.3) * s), Math.ceil(s * 1.1), Math.ceil(s * (pulse > 0 ? 1.4 : 0.9)));
    ctx.fillRect(Math.round(startX + (w - 5.6) * s), Math.round(startY + (h - 1.3) * s), Math.ceil(s * 1.1), Math.ceil(s * (pulse > 0 ? 1.4 : 0.9)));
    // Soft taillight crimson reflection glow
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#ff4d4f';
    ctx.fillRect(Math.round(startX + 3.2 * s), Math.round(startY + (h - 3.6) * s), Math.ceil(s * 3.0), Math.ceil(s * 1.3));
    ctx.fillRect(Math.round(startX + (w - 6.2) * s), Math.round(startY + (h - 3.6) * s), Math.ceil(s * 3.0), Math.ceil(s * 1.3));
    ctx.restore();
  } else if (dir === 'down') {
    // Projected subtle halogen light cones downward
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = '#fff9db';
    for (const hx of [5.3, w - 5.3]) {
      ctx.beginPath();
      ctx.moveTo(startX + hx * s, startY + (h - 2.6) * s);
      ctx.lineTo(startX + (hx - 2.8) * s, startY + (h + 4.8) * s);
      ctx.lineTo(startX + (hx + 2.8) * s, startY + (h + 4.8) * s);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#fff3bf';
    ctx.fillRect(Math.round(startX + 4.4 * s), Math.round(startY + (h - 3.6) * s), Math.ceil(s * 1.9), Math.ceil(s * 1.2));
    ctx.fillRect(Math.round(startX + (w - 6.3) * s), Math.round(startY + (h - 3.6) * s), Math.ceil(s * 1.9), Math.ceil(s * 1.2));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(startX + 4.9 * s), Math.round(startY + (h - 3.4) * s), pxSize, pxSize);
    ctx.fillRect(Math.round(startX + (w - 5.8) * s), Math.round(startY + (h - 3.4) * s), pxSize, pxSize);
  } else {
    // Projected forward headlight beam cone (side view)
    ctx.save();
    ctx.globalAlpha = 0.13;
    ctx.fillStyle = '#fff9db';
    ctx.beginPath();
    ctx.moveTo(startX + (w - 1.2) * s, startY + 5.6 * s);
    ctx.lineTo(startX + (w + 6.5) * s, startY + 2.8 * s);
    ctx.lineTo(startX + (w + 6.5) * s, startY + 8.8 * s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = extra.E;
    ctx.fillRect(Math.round(startX + (w - 3) * s), Math.round(startY + 5 * s), Math.ceil(s * 1.8), Math.ceil(s * 1.4));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(startX + (w - 2.3) * s), Math.round(startY + 5.2 * s), pxSize, pxSize);
    // Subtle rear exhaust ember spark puff
    const puffLen = (1.1 + (pulse + 1) * 0.6) * s;
    ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
    ctx.fillRect(Math.round(startX - puffLen), Math.round(startY + (h - 4.4) * s), Math.ceil(puffLen), Math.max(1, Math.round(s * 0.85)));
    if (vehId === 'phantom_hover' || vehId === 'cyber_racer' || vehId === 'dragon_chariot') {
      ctx.fillStyle = pulse > 0 ? '#ffffff' : extra.E;
      ctx.fillRect(Math.round(startX - 2 * s), Math.round(startY + 5 * s), Math.ceil(s * 2), Math.ceil(s * 1.5));
    } else if (vehId === 'mecha_thunder' && pulse > 0.3) {
      ctx.fillStyle = '#99e9f2';
      ctx.fillRect(Math.round(startX + 2 * s), Math.round(startY - s), Math.ceil(s * 1.5), Math.ceil(s * 1.5));
    } else if (vehId === 'inferno_drill') {
      ctx.fillStyle = pulse > 0 ? '#fff3bf' : '#ffd43b';
      ctx.fillRect(Math.round(startX + (w - 2) * s), Math.round(startY + 5 * s), Math.ceil(s), Math.ceil(s * 2));
    }
  }

  // Xe đầy tuyết phủ khi chiến đấu ở nền Băng Giá!
  if (snowCovered) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.fillRect(Math.round(startX + 4 * s), Math.round(startY + 1.2 * s), Math.ceil((w - 8) * s), Math.ceil(2.1 * s));
    ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
    ctx.fillRect(Math.round(startX + 2 * s), Math.round(startY + 4 * s), Math.ceil(4 * s), Math.ceil(1.6 * s));
    ctx.fillRect(Math.round(startX + (w - 6) * s), Math.round(startY + 4 * s), Math.ceil(4 * s), Math.ceil(1.6 * s));
    // Tuyết đọng hai bên sườn & băng rũ
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(startX + 5 * s), Math.round(startY + 3 * s), Math.ceil(2 * s), Math.ceil(1.5 * s));
    ctx.fillRect(Math.round(startX + (w - 7) * s), Math.round(startY + 3 * s), Math.ceil(2 * s), Math.ceil(1.5 * s));
  }

  // Thép Bóng Tối rèn giáp xe (Dark Steel Forge Trim & Aura)
  if (forgeLv > 0) {
    const pulseDS = 0.58 + 0.35 * Math.sin((wheelPhase || 0) * 1.8);
    ctx.save();
    ctx.strokeStyle = forgeLv >= 3 ? '#ff2a4b' : '#b15cff';
    ctx.globalAlpha = pulseDS;
    ctx.lineWidth = Math.max(1.8, s * 0.72);
    ctx.beginPath();
    ctx.ellipse(0, Math.round((h / 2) * s * 0.55), Math.round(w * s * 0.56), Math.max(6, Math.round(s * 2.5)), 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#09070d';
    ctx.fillRect(Math.round(startX + 3 * s), Math.round(startY + 2 * s), Math.ceil((w - 6) * s), Math.ceil(1.3 * s));
    ctx.fillStyle = forgeLv >= 3 ? '#ff2a4b' : '#d0bfff';
    ctx.fillRect(Math.round(startX + 4 * s), Math.round(startY + 2.2 * s), Math.ceil((w - 8) * s), Math.ceil(0.8 * s));
    ctx.restore();
  }

  // ===== VIP VEHICLE & TANK BODYKIT SKINS (TIER 1 -> 3: STRUCTURAL UPGRADES) =====
  if (vehSkin) {
    ctx.save();
    const skPulse = 0.72 + 0.28 * Math.sin((wheelPhase || 0) * 1.4);
    const tier = vehSkin.tier;

    if (isVertical) {
      // 1. Central neon racing stripe & armored hood louver
      ctx.fillStyle = vehSkin.glowColor;
      ctx.globalAlpha = skPulse;
      ctx.fillRect(Math.round(-s * 1.3), Math.round(startY + 2.2 * s), Math.ceil(2.6 * s), Math.ceil((h - 5.2) * s));
      ctx.globalAlpha = 1;

      // 2. Tier 1+: Bolted Wide Steel Side-Skirt Armor Fenders + Rear Twin Exhaust Pipes
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX - 1.8 * s), Math.round(startY + 3.6 * s), Math.ceil(2.2 * s), Math.ceil((h - 7) * s));
      ctx.fillRect(Math.round(startX + (w - 0.4) * s), Math.round(startY + 3.6 * s), Math.ceil(2.2 * s), Math.ceil((h - 7) * s));
      ctx.fillStyle = vehSkin.secondaryColor;
      ctx.fillRect(Math.round(startX - 1.4 * s), Math.round(startY + 4.1 * s), Math.ceil(1.4 * s), Math.ceil((h - 8) * s));
      ctx.fillRect(Math.round(startX + w * s), Math.round(startY + 4.1 * s), Math.ceil(1.4 * s), Math.ceil((h - 8) * s));
      ctx.fillStyle = vehSkin.trimColor;
      ctx.fillRect(Math.round(startX - 1.2 * s), Math.round(startY + 5 * s), Math.ceil(0.9 * s), Math.ceil(1.1 * s));
      ctx.fillRect(Math.round(startX - 1.2 * s), Math.round(startY + (h - 5.8) * s), Math.ceil(0.9 * s), Math.ceil(1.1 * s));
      ctx.fillRect(Math.round(startX + (w + 0.3) * s), Math.round(startY + 5 * s), Math.ceil(0.9 * s), Math.ceil(1.1 * s));
      ctx.fillRect(Math.round(startX + (w + 0.3) * s), Math.round(startY + (h - 5.8) * s), Math.ceil(0.9 * s), Math.ceil(1.1 * s));

      if (dir === 'down') {
        // Front 3-Prong Ramming Steel Bullbar & Fangs
        ctx.fillStyle = outline;
        ctx.fillRect(Math.round(startX + 2.4 * s), Math.round(startY + (h - 1.8) * s), Math.ceil((w - 4.8) * s), Math.ceil(1.8 * s));
        ctx.fillStyle = vehSkin.trimColor;
        ctx.fillRect(Math.round(startX + 3.2 * s), Math.round(startY + (h - 1.4) * s), Math.ceil((w - 6.4) * s), Math.ceil(1.1 * s));
        for (const px of [3.5, w / 2 - 0.7, w - 4.9]) {
          ctx.fillStyle = outline;
          ctx.beginPath();
          ctx.moveTo(startX + px * s, startY + (h - 0.5) * s);
          ctx.lineTo(startX + (px + 0.75) * s, startY + (h + (tier >= 3 ? 3.1 : 1.9)) * s);
          ctx.lineTo(startX + (px + 1.5) * s, startY + (h - 0.5) * s);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = tier >= 3 ? '#ffd43b' : vehSkin.glowColor;
          ctx.beginPath();
          ctx.moveTo(startX + (px + 0.25) * s, startY + (h - 0.5) * s);
          ctx.lineTo(startX + (px + 0.75) * s, startY + (h + (tier >= 3 ? 2.5 : 1.5)) * s);
          ctx.lineTo(startX + (px + 1.25) * s, startY + (h - 0.5) * s);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        // Twin Roof Exhaust Stacks & Blazing Afterburners when facing 'up'
        const flameH = (2.4 + tier * 0.9 + Math.sin((wheelPhase || 0) * 3) * 0.6) * s;
        for (const ex of [3.4, w - 5.2]) {
          ctx.fillStyle = outline;
          ctx.fillRect(Math.round(startX + ex * s), Math.round(startY + (h - 2.6) * s), Math.ceil(1.9 * s), Math.ceil(2.6 * s));
          ctx.fillStyle = vehSkin.trimColor;
          ctx.fillRect(Math.round(startX + (ex + 0.35) * s), Math.round(startY + (h - 2.2) * s), Math.ceil(1.2 * s), Math.ceil(1.8 * s));
          ctx.fillStyle = vehSkin.glowColor;
          ctx.fillRect(Math.round(startX + (ex + 0.2) * s), Math.round(startY + h * s), Math.ceil(1.5 * s), Math.ceil(flameH));
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(Math.round(startX + (ex + 0.5) * s), Math.round(startY + h * s), Math.ceil(0.8 * s), Math.ceil(flameH * 0.55));
        }
      }

      // Tier 2+: Twin-Deck GT Spoiler Wings + Dual Shoulder Missile Pods + Front Quantum Shield Arc
      if (tier >= 2) {
        for (const side of [-1, 1]) {
          // Swept aero wing fins
          ctx.fillStyle = outline;
          ctx.beginPath();
          ctx.moveTo(side * (w * 0.48) * s, Math.round(startY + 4.5 * s));
          ctx.lineTo(side * (w * 0.76) * s, Math.round(startY + 1.4 * s));
          ctx.lineTo(side * (w * 0.62) * s, Math.round(startY + 9.4 * s));
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = vehSkin.trimColor;
          ctx.beginPath();
          ctx.moveTo(side * (w * 0.50) * s, Math.round(startY + 4.9 * s));
          ctx.lineTo(side * (w * 0.70) * s, Math.round(startY + 2.3 * s));
          ctx.lineTo(side * (w * 0.59) * s, Math.round(startY + 8.6 * s));
          ctx.closePath();
          ctx.fill();

          // Dorsal Shoulder Missile/Rail Pod
          const podX = side < 0 ? Math.round(startX + 1.5 * s) : Math.round(startX + (w - 4.3) * s);
          ctx.fillStyle = outline;
          ctx.fillRect(podX, Math.round(startY + 3.2 * s), Math.ceil(2.8 * s), Math.ceil(3.4 * s));
          ctx.fillStyle = vehSkin.primaryColor;
          ctx.fillRect(podX + Math.ceil(0.4 * s), Math.round(startY + 3.6 * s), Math.ceil(2.0 * s), Math.ceil(2.6 * s));
          ctx.fillStyle = vehSkin.glowColor;
          ctx.fillRect(podX + Math.ceil(0.6 * s), Math.round(startY + 4.1 * s), Math.ceil(0.7 * s), Math.ceil(0.9 * s));
          ctx.fillRect(podX + Math.ceil(1.5 * s), Math.round(startY + 4.1 * s), Math.ceil(0.7 * s), Math.ceil(0.9 * s));
        }

        if (dir === 'up') {
          // Wide Dual-Deck GT Spoiler across rear
          ctx.fillStyle = outline;
          ctx.fillRect(Math.round(startX - 0.8 * s), Math.round(startY + (h - 4.2) * s), Math.ceil((w + 1.6) * s), Math.ceil(2.0 * s));
          ctx.fillStyle = vehSkin.glowColor;
          ctx.fillRect(Math.round(startX - 0.3 * s), Math.round(startY + (h - 3.8) * s), Math.ceil((w + 0.6) * s), Math.ceil(1.2 * s));
        } else {
          // Curved Quantum Energy Ramming Shield Arc in front
          ctx.strokeStyle = vehSkin.glowColor;
          ctx.lineWidth = Math.max(1.8, s * 0.72);
          ctx.globalAlpha = 0.72;
          ctx.beginPath();
          ctx.arc(0, Math.round(startY + (h - 1.2) * s), Math.round(w * 0.45 * s), 0.15 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }

      // Tier 3: Sovereign Crown Crest + Armored Siege Plow Wings + Orbiting Royal Crystals
      if (tier >= 3) {
        // Sovereign Roof Crown Crest
        ctx.fillStyle = outline;
        ctx.fillRect(Math.round(-3.2 * s), Math.round(startY + 0.2 * s), Math.ceil(6.4 * s), Math.ceil(2.3 * s));
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(Math.round(-2.6 * s), Math.round(startY + 0.6 * s), Math.ceil(1.2 * s), Math.ceil(1.6 * s));
        ctx.fillRect(Math.round(-0.7 * s), Math.round(startY - 0.3 * s), Math.ceil(1.4 * s), Math.ceil(2.5 * s));
        ctx.fillRect(Math.round(1.4 * s), Math.round(startY + 0.6 * s), Math.ceil(1.2 * s), Math.ceil(1.6 * s));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(-0.4 * s), Math.round(startY + 0.2 * s), Math.ceil(0.8 * s), Math.ceil(1.1 * s));
      }
    } else {
      // ===== SIDE VIEW (LEFT / RIGHT) CUSTOM BODYKITS =====
      // 1. Bolted Armored Side-Skirt Plate + Racing Energy Strip
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX + 2.2 * s), Math.round(startY + 7.2 * s), Math.ceil((w - 4.4) * s), Math.ceil(2.2 * s));
      ctx.fillStyle = vehSkin.secondaryColor;
      ctx.fillRect(Math.round(startX + 2.6 * s), Math.round(startY + 7.5 * s), Math.ceil((w - 5.2) * s), Math.ceil(1.6 * s));
      ctx.fillStyle = vehSkin.glowColor;
      ctx.globalAlpha = skPulse;
      ctx.fillRect(Math.round(startX + 3 * s), Math.round(startY + 5.5 * s), Math.ceil((w - 5.8) * s), Math.ceil(1.2 * s));
      ctx.globalAlpha = 1;
      for (const rx of [4, 9, 14, 19]) {
        if (rx < w - 2) {
          ctx.fillStyle = vehSkin.trimColor;
          ctx.fillRect(Math.round(startX + rx * s), Math.round(startY + 7.9 * s), Math.ceil(0.8 * s), Math.ceil(0.8 * s));
        }
      }

      // 2. Front Steel Ramming Saw-Spikes / Bullbar projecting ahead of nose
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX + (w - 1.5) * s), Math.round(startY + 4.2 * s), Math.ceil(2.2 * s), Math.ceil(5.4 * s));
      ctx.fillStyle = vehSkin.trimColor;
      ctx.fillRect(Math.round(startX + (w - 1.0) * s), Math.round(startY + 4.7 * s), Math.ceil(1.4 * s), Math.ceil(4.4 * s));
      const spikeReach = tier >= 3 ? 3.8 : tier === 2 ? 2.8 : 2.1;
      for (const sy of [4.6, 6.4, 8.2]) {
        ctx.fillStyle = outline;
        ctx.beginPath();
        ctx.moveTo(startX + (w + 0.3) * s, startY + (sy - 0.55) * s);
        ctx.lineTo(startX + (w + spikeReach) * s, startY + sy * s);
        ctx.lineTo(startX + (w + 0.3) * s, startY + (sy + 0.55) * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = tier >= 3 ? '#ffd43b' : vehSkin.glowColor;
        ctx.beginPath();
        ctx.moveTo(startX + (w + 0.3) * s, startY + (sy - 0.25) * s);
        ctx.lineTo(startX + (w + spikeReach - 0.45) * s, startY + sy * s);
        ctx.lineTo(startX + (w + 0.3) * s, startY + (sy + 0.25) * s);
        ctx.closePath();
        ctx.fill();
      }

      // 3. Tier 1+: Vertical Chrome Exhaust Stacks & Blazing Twin Thruster Jet Plumes
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX + 0.4 * s), Math.round(startY + 2.0 * s), Math.ceil(2.2 * s), Math.ceil(3.8 * s));
      ctx.fillStyle = vehSkin.trimColor;
      ctx.fillRect(Math.round(startX + 0.9 * s), Math.round(startY + 2.3 * s), Math.ceil(1.2 * s), Math.ceil(3.1 * s));

      const flameLen = (2.8 + tier * 1.15 + Math.sin((wheelPhase || 0) * 3) * 0.85) * s;
      ctx.fillStyle = vehSkin.glowColor;
      ctx.fillRect(Math.round(startX - flameLen), Math.round(startY + 5.0 * s), Math.ceil(flameLen), Math.ceil(2.5 * s));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(startX - flameLen * 0.55), Math.round(startY + 5.6 * s), Math.ceil(flameLen * 0.55), Math.ceil(1.3 * s));

      // Tier 1 Roof Dragon Horn Fin
      if (tier === 1) {
        ctx.fillStyle = outline;
        ctx.beginPath();
        ctx.moveTo(startX + 8.5 * s, startY + 2.5 * s);
        ctx.lineTo(startX + 4.8 * s, startY - 1.2 * s);
        ctx.lineTo(startX + 11.2 * s, startY + 2.5 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = vehSkin.glowColor;
        ctx.beginPath();
        ctx.moveTo(startX + 8.7 * s, startY + 2.2 * s);
        ctx.lineTo(startX + 5.8 * s, startY - 0.5 * s);
        ctx.lineTo(startX + 10.6 * s, startY + 2.2 * s);
        ctx.closePath();
        ctx.fill();
      }

      // 4. Tier 2+: Twin-Deck GT Aero Spoiler + Roof Missile Pod + Turbine Rim Cores + Front Energy Shield
      if (tier >= 2) {
        // High-rise Twin-Deck GT Spoiler Wing
        ctx.fillStyle = outline;
        ctx.fillRect(Math.round(startX - 0.4 * s), Math.round(startY + 1.8 * s), Math.ceil(1.6 * s), Math.ceil(3.0 * s));
        ctx.fillRect(Math.round(startX - 2.6 * s), Math.round(startY + 0.4 * s), Math.ceil(5.4 * s), Math.ceil(2.1 * s));
        ctx.fillStyle = vehSkin.glowColor;
        ctx.fillRect(Math.round(startX - 2.2 * s), Math.round(startY + 0.8 * s), Math.ceil(4.6 * s), Math.ceil(1.3 * s));

        // Roof Twin-Tube Missile Launcher Pod
        ctx.fillStyle = outline;
        ctx.fillRect(Math.round(startX + 8.2 * s), Math.round(startY - 0.8 * s), Math.ceil(5.4 * s), Math.ceil(2.4 * s));
        ctx.fillStyle = vehSkin.primaryColor;
        ctx.fillRect(Math.round(startX + 8.7 * s), Math.round(startY - 0.4 * s), Math.ceil(4.4 * s), Math.ceil(1.6 * s));
        ctx.fillStyle = vehSkin.glowColor;
        ctx.fillRect(Math.round(startX + 12.6 * s), Math.round(startY - 0.2 * s), Math.ceil(1.2 * s), Math.ceil(1.2 * s));

        // Holographic Quantum Energy Ramming Shield Arc ahead of bumper
        ctx.strokeStyle = vehSkin.glowColor;
        ctx.lineWidth = Math.max(1.8, s * 0.7);
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc(Math.round(startX + (w - 0.5) * s), Math.round(startY + 6.8 * s), Math.round(4.4 * s), -0.38 * Math.PI, 0.38 * Math.PI);
        ctx.stroke();
        ctx.globalAlpha = 1;

        if (vehId !== 'phantom_hover') {
          ctx.fillStyle = vehSkin.glowColor;
          ctx.fillRect(Math.round(startX + 3.6 * s), Math.round(startY + (h - 2.9) * s), Math.ceil(2.0 * s), Math.ceil(2.0 * s));
          ctx.fillRect(Math.round(startX + (w - 5.8) * s), Math.round(startY + (h - 2.9) * s), Math.ceil(2.0 * s), Math.ceil(2.0 * s));
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(Math.round(startX + 4.2 * s), Math.round(startY + (h - 2.3) * s), Math.ceil(0.8 * s), Math.ceil(0.8 * s));
          ctx.fillRect(Math.round(startX + (w - 5.2) * s), Math.round(startY + (h - 2.3) * s), Math.ceil(0.8 * s), Math.ceil(0.8 * s));
        }
      }

      // 5. Tier 3: Sovereign Crown Crest + Sweeping Imperial Wing Fins + Triple Afterburner
      if (tier >= 3) {
        // Crown Crest on Roof
        ctx.fillStyle = outline;
        ctx.fillRect(Math.round(startX + 9 * s), Math.round(startY - 2.6 * s), Math.ceil(4.6 * s), Math.ceil(2.1 * s));
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(Math.round(startX + 9.4 * s), Math.round(startY - 2.1 * s), Math.ceil(1.0 * s), Math.ceil(1.4 * s));
        ctx.fillRect(Math.round(startX + 10.8 * s), Math.round(startY - 2.9 * s), Math.ceil(1.1 * s), Math.ceil(2.2 * s));
        ctx.fillRect(Math.round(startX + 12.3 * s), Math.round(startY - 2.1 * s), Math.ceil(1.0 * s), Math.ceil(1.4 * s));

        // Sweeping Imperial Dragon-Wing Side Aero Fin
        ctx.fillStyle = outline;
        ctx.beginPath();
        ctx.moveTo(startX + 4.5 * s, startY + 5.2 * s);
        ctx.lineTo(startX + 0.5 * s, startY + 1.5 * s);
        ctx.lineTo(startX + 8.8 * s, startY + 4.8 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffd43b';
        ctx.beginPath();
        ctx.moveTo(startX + 4.7 * s, startY + 5.0 * s);
        ctx.lineTo(startX + 1.6 * s, startY + 2.2 * s);
        ctx.lineTo(startX + 8.0 * s, startY + 4.7 * s);
        ctx.closePath();
        ctx.fill();

        // Secondary Upper & Lower Plasma Exhaust Thrusters
        ctx.fillStyle = vehSkin.trimColor;
        ctx.fillRect(Math.round(startX - flameLen * 0.75), Math.round(startY + 3.6 * s), Math.ceil(flameLen * 0.75), Math.ceil(1.1 * s));
        ctx.fillRect(Math.round(startX - flameLen * 0.75), Math.round(startY + 7.8 * s), Math.ceil(flameLen * 0.75), Math.ceil(1.1 * s));
      }
    }

    // Tier 3 Orbiting Sovereign Diamond Crystals (all 4 directions)
    if (tier >= 3) {
      for (let k = 0; k < 4; k++) {
        const a = (wheelPhase || 0) * 0.9 + (k * Math.PI) / 2;
        const ox = Math.round(Math.cos(a) * (w * 0.58) * s);
        const oy = Math.round(Math.sin(a) * 3.8 * s);
        ctx.fillStyle = outline;
        ctx.fillRect(ox - Math.ceil(s * 0.8), oy - Math.ceil(s * 0.8), Math.ceil(s * 1.6), Math.ceil(s * 1.6));
        ctx.fillStyle = k % 2 === 0 ? '#ffd43b' : vehSkin.glowColor;
        ctx.fillRect(ox - Math.ceil(s * 0.5), oy - Math.ceil(s * 0.5), Math.ceil(s * 1.0), Math.ceil(s * 1.0));
      }
    }
    ctx.restore();
  }

  // ===== EVERY VEHICLE IS NOW AN ENCLOSED ARMORED STEEL TANK WITH TURRET, CANNON BARRELS & ERA PLATING =====
  if (true) {
    ctx.save();
    // Unflip horizontally so the rotating turret points strictly toward aimAngle
    if (!isVertical && facingX < 0) ctx.scale(-1, 1);

    const turretY = -s * 2.2;
    const tankTrim = vehSkin ? vehSkin.trimColor : veh.trimColor;
    const tankCore = vehSkin ? vehSkin.glowColor : extra.E;
    const tankBody = vehSkin ? vehSkin.primaryColor : veh.bodyColor;
    const tankDark = vehSkin ? vehSkin.secondaryColor : extra.D;

    // 1. Reactive ERA Armor Skirt Plates & Heavy Track Rollers
    ctx.fillStyle = tankTrim;
    for (let i = -2; i <= 2; i++) {
      ctx.fillRect(Math.round(i * s * 3.8 - s * 1.1), Math.round(s * 1.2), Math.ceil(s * 2.2), Math.ceil(s * 1.1));
    }

    // 2. Rotating Armored Turret & Multi-Barrels pointing at aimAngle
    ctx.save();
    ctx.translate(0, turretY);
    ctx.rotate(aimAngle);

    // Dual/Triple Heavy Cannon Barrels (Laser / Ice / Fire / Heavy Shell) with specular ridges & cooling vents
    const barrelLen = vehId === 'tank_apocalypse_king' ? s * 12.5 : s * 10.5;
    const isTriple = vehId === 'tank_plasma_aegis' || vehId === 'tank_apocalypse_king' || (vehSkin && vehSkin.tier >= 3);
    const barrelOffsets = isTriple ? [-s * 1.75, 0, s * 1.75] : [-s * 1.15, s * 1.15];
    for (let b = 0; b < barrelOffsets.length; b++) {
      const by = barrelOffsets[b];
      ctx.fillStyle = '#090b0a';
      ctx.fillRect(Math.round(s * 2.5), Math.round(by - s * 0.9), Math.round(barrelLen), Math.ceil(s * 1.8));
      ctx.fillStyle = vehSkin ? (b === 1 ? '#ffffff' : vehSkin.glowColor) : b === 0 ? '#00f0ff' : b === 1 ? '#ffd43b' : '#ff4d4f';
      ctx.fillRect(Math.round(s * 3.2), Math.round(by - s * 0.45), Math.round(barrelLen - s * 1.2), Math.ceil(s * 0.9));
      // Crisp 1-subpixel top metallic specular ridge & cooling jacket slots
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(s * 3.5), Math.round(by - s * 0.42), Math.round(barrelLen * 0.65), Math.max(1, Math.round(s * 0.28)));
      ctx.fillStyle = '#090b0a';
      ctx.fillRect(Math.round(s * 5.0), Math.round(by - s * 0.75), Math.max(1, Math.round(s * 0.45)), Math.ceil(s * 1.5));
      ctx.fillRect(Math.round(s * 7.2), Math.round(by - s * 0.75), Math.max(1, Math.round(s * 0.45)), Math.ceil(s * 1.5));
      // Slotted Muzzle Brake
      ctx.fillStyle = tankTrim;
      ctx.fillRect(Math.round(s * 2.2 + barrelLen - s * 1.5), Math.round(by - s * 1.15), Math.ceil(s * 1.7), Math.ceil(s * 2.3));
      ctx.fillStyle = '#090b0a';
      ctx.fillRect(Math.round(s * 2.5 + barrelLen - s * 1.0), Math.round(by - s * 0.55), Math.max(1, Math.round(s * 0.5)), Math.ceil(s * 1.1));
      // Tier 2+: Quantum Rail Accelerator Ring around barrel
      if (vehSkin && vehSkin.tier >= 2) {
        ctx.fillStyle = vehSkin.glowColor;
        ctx.fillRect(Math.round(s * 5.8), Math.round(by - s * 1.3), Math.ceil(s * 1.1), Math.ceil(s * 2.6));
        if (vehSkin.tier >= 3) {
          ctx.fillStyle = '#ffd43b';
          ctx.fillRect(Math.round(s * 8.6), Math.round(by - s * 1.35), Math.ceil(s * 1.2), Math.ceil(s * 2.7));
        }
      }
    }

    // Armored Turret Dome with multi-layer bevel & rivets
    ctx.fillStyle = outline;
    ctx.fillRect(Math.round(-s * 5.2), Math.round(-s * 4.2), Math.ceil(s * 9.8), Math.ceil(s * 8.4));
    ctx.fillStyle = tankDark;
    ctx.fillRect(Math.round(-s * 4.4), Math.round(-s * 3.4), Math.ceil(s * 8.2), Math.ceil(s * 6.8));
    ctx.fillStyle = tankBody;
    ctx.fillRect(Math.round(-s * 3.6), Math.round(-s * 2.7), Math.ceil(s * 6.8), Math.ceil(s * 5.4));
    ctx.fillStyle = tankTrim;
    ctx.fillRect(Math.round(-s * 4.4), Math.round(-s * 3.4), Math.ceil(s * 8.2), Math.ceil(s * 0.8));
    ctx.fillRect(Math.round(-s * 4.4), Math.round(s * 2.6), Math.ceil(s * 8.2), Math.ceil(s * 0.8));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(-s * 3.4), Math.round(-s * 2.6), Math.ceil(s * 5.2), Math.max(1, Math.round(s * 0.42)));
    for (const rvY of [-s * 2.8, s * 2.8]) {
      ctx.fillRect(Math.round(-s * 3.8), Math.round(rvY), Math.max(1, Math.round(s * 0.45)), Math.max(1, Math.round(s * 0.45)));
      ctx.fillRect(Math.round(s * 2.6), Math.round(rvY), Math.max(1, Math.round(s * 0.45)), Math.max(1, Math.round(s * 0.45)));
    }

    // Skin-Specific Heavy Tank Turret Structural Mods!
    if (vehSkin) {
      // Tier 1+: Spiked Front Turret Mantlet + Swept Turret Fins
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(s * 2.6), Math.round(-s * 3.6), Math.ceil(s * 2.2), Math.ceil(s * 7.2));
      ctx.fillStyle = tankTrim;
      ctx.fillRect(Math.round(s * 3.0), Math.round(-s * 3.1), Math.ceil(s * 1.4), Math.ceil(s * 6.2));
      for (const side of [-1, 1]) {
        ctx.fillStyle = outline;
        ctx.fillRect(Math.round(-s * 4.2), Math.round(side * s * 4.2 - s * 0.8), Math.ceil(s * 4.6), Math.ceil(s * 1.6));
        ctx.fillStyle = vehSkin.tier >= 2 ? vehSkin.glowColor : tankTrim;
        ctx.fillRect(Math.round(-s * 3.6), Math.round(side * s * 4.2 - s * 0.45), Math.ceil(s * 3.6), Math.ceil(s * 0.9));
      }
      // Tier 3: Golden Sovereign Chevron Reactive Turret Armor
      if (vehSkin.tier >= 3) {
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(Math.round(-s * 5.7), Math.round(-s * 2.5), Math.ceil(s * 1.3), Math.ceil(s * 5.0));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(-s * 5.4), Math.round(-s * 1.2), Math.ceil(s * 0.8), Math.ceil(s * 2.4));
      }
    }
    ctx.restore();

    // 3. Top Commander Hatch (Closed Sealed Armor vs Open Hatch Ring)
    if (tankHatchOpen) {
      // Open Hatch Ring + Swung-Open Steel Lid on side
      ctx.fillStyle = '#090b0a';
      ctx.beginPath();
      ctx.arc(0, turretY, s * 2.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = tankTrim;
      ctx.lineWidth = Math.max(1.5, s * 0.65);
      ctx.stroke();
      // Swung-open hatch lid
      ctx.fillStyle = tankTrim;
      ctx.fillRect(Math.round(-s * 4.6), Math.round(turretY - s * 1.8), Math.ceil(s * 2.0), Math.ceil(s * 3.4));
    } else {
      // Sealed Heavy Armored Hatch + Glowing Tactical Periscope Visor
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.arc(0, turretY, s * 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = tankTrim;
      ctx.beginPath();
      ctx.arc(0, turretY, s * 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111412';
      ctx.beginPath();
      ctx.arc(0, turretY, s * 1.5, 0, Math.PI * 2);
      ctx.fill();
      // Glowing Periscope Pulse
      ctx.fillStyle = tankCore;
      ctx.fillRect(Math.round(-s * 1.1), Math.round(turretY - s * 0.45), Math.ceil(s * 2.2), Math.ceil(s * 0.9));
    }

    ctx.restore();
  }

  ctx.restore();
}

/**
 * Vẽ súng phụ hỗ trợ gắn trực tiếp trên nóc/đuôi xe (Súng Máy, Súng Lửa, Súng Điện, Súng Laser, Pháo Hư Không)
 */
export function drawVehicleAuxTurret(
  ctx: CanvasRenderingContext2D,
  auxGunId: VehicleAuxGunId | undefined,
  cx: number,
  cy: number,
  scale: number,
  angle: number,
  animTime = 0
) {
  if (!auxGunId || auxGunId === 'none') return;
  const s = Math.max(1.2, scale);
  const pulse = 0.65 + 0.35 * Math.sin(animTime * 9);

  const palette: Record<
    Exclude<VehicleAuxGunId, 'none'>,
    { mount: string; body: string; trim: string; barrel: string; core: string; glow: string }
  > = {
    aux_gatling: {
      mount: '#2f3e46',
      body: '#495057',
      trim: '#ffd43b',
      barrel: '#adb5bd',
      core: '#fcc419',
      glow: 'rgba(255, 212, 59, 0.35)',
    },
    aux_flame: {
      mount: '#3a1a16',
      body: '#c92a2a',
      trim: '#ffa94d',
      barrel: '#5c2b29',
      core: '#ff6b00',
      glow: 'rgba(255, 107, 0, 0.42)',
    },
    aux_electric: {
      mount: '#1c2541',
      body: '#1864ab',
      trim: '#74c0fc',
      barrel: '#4dabf7',
      core: '#e5dbff',
      glow: 'rgba(116, 192, 252, 0.45)',
    },
    aux_laser: {
      mount: '#0b2f3a',
      body: '#0c8599',
      trim: '#3bc9db',
      barrel: '#22b8cf',
      core: '#e3fafc',
      glow: 'rgba(0, 240, 255, 0.48)',
    },
    aux_abyss_beam: {
      mount: '#1c0918',
      body: '#4a0d29',
      trim: '#ff1e3c',
      barrel: '#2b0920',
      core: '#cc5de8',
      glow: 'rgba(255, 30, 60, 0.52)',
    },
  };

  const pal = palette[auxGunId];

  ctx.save();
  ctx.translate(cx, cy);

  // Pedestal mount bolted onto vehicle roof/rear with 4 corner rivets
  ctx.fillStyle = '#090c0b';
  ctx.fillRect(Math.round(-4.6 * s), Math.round(-3.6 * s), Math.round(9.2 * s), Math.round(7.2 * s));
  ctx.fillStyle = pal.mount;
  ctx.fillRect(Math.round(-3.7 * s), Math.round(-2.7 * s), Math.round(7.4 * s), Math.round(5.4 * s));
  ctx.fillStyle = pal.trim;
  ctx.fillRect(Math.round(-2.7 * s), Math.round(-1.7 * s), Math.round(5.4 * s), Math.round(1.0 * s));
  ctx.fillStyle = '#ffffff';
  for (const bx of [-3.3, 2.5]) {
    for (const by of [-2.3, 1.5]) {
      ctx.fillRect(Math.round(bx * s), Math.round(by * s), Math.max(1, Math.round(s * 0.65)), Math.max(1, Math.round(s * 0.65)));
    }
  }

  // Rotating turret assembly
  ctx.rotate(angle);
  if (Math.cos(angle) < 0) {
    ctx.scale(1, -1);
  }

  // Aura glow behind core
  ctx.fillStyle = pal.glow;
  ctx.beginPath();
  ctx.arc(Math.round(1 * s), 0, Math.round(5.6 * s), 0, Math.PI * 2);
  ctx.fill();

  // Turret armored housing with upper bevel & rear vent louvers
  ctx.fillStyle = '#080a09';
  ctx.fillRect(Math.round(-4.2 * s), Math.round(-3.3 * s), Math.round(8.8 * s), Math.round(6.6 * s));
  ctx.fillStyle = pal.body;
  ctx.fillRect(Math.round(-3.4 * s), Math.round(-2.5 * s), Math.round(7.2 * s), Math.round(5.0 * s));
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(Math.round(-3.0 * s), Math.round(-2.3 * s), Math.round(5.6 * s), Math.max(1, Math.round(0.45 * s)));
  ctx.fillStyle = '#080a09';
  ctx.fillRect(Math.round(-3.0 * s), Math.round(-1.0 * s), Math.max(1, Math.round(0.55 * s)), Math.round(2.0 * s));
  ctx.fillRect(Math.round(-2.0 * s), Math.round(-1.0 * s), Math.max(1, Math.round(0.55 * s)), Math.round(2.0 * s));

  // Weapon-specific crisp hi-res barrels
  if (auxGunId === 'aux_gatling') {
    ctx.fillStyle = '#080a09';
    ctx.fillRect(Math.round(3.5 * s), Math.round(-2.6 * s), Math.round(9.2 * s), Math.round(5.2 * s));
    for (let bi = 0; bi < 4; bi++) {
      const by = (-1.9 + bi * 1.15) * s;
      ctx.fillStyle = bi === 0 ? '#ffffff' : pal.barrel;
      ctx.fillRect(Math.round(4 * s), Math.round(by), Math.round(8.2 * s), Math.max(1, Math.round(0.75 * s)));
    }
    ctx.fillStyle = pal.trim;
    ctx.fillRect(Math.round(6.2 * s), Math.round(-2.3 * s), Math.max(1, Math.round(1.0 * s)), Math.round(4.6 * s));
    ctx.fillRect(Math.round(9.8 * s), Math.round(-2.3 * s), Math.max(1, Math.round(1.1 * s)), Math.round(4.6 * s));
  } else if (auxGunId === 'aux_flame') {
    ctx.fillStyle = '#080a09';
    ctx.fillRect(Math.round(-4.8 * s), Math.round(-3.7 * s), Math.round(3.5 * s), Math.round(2.7 * s));
    ctx.fillStyle = pal.trim;
    ctx.fillRect(Math.round(-4.3 * s), Math.round(-3.2 * s), Math.round(2.5 * s), Math.round(1.8 * s));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(-3.5 * s), Math.round(-2.8 * s), Math.max(1, Math.round(0.9 * s)), Math.max(1, Math.round(0.9 * s)));
    ctx.fillStyle = '#080a09';
    ctx.fillRect(Math.round(3.5 * s), Math.round(-2.3 * s), Math.round(7.4 * s), Math.round(4.6 * s));
    ctx.fillStyle = pal.barrel;
    ctx.fillRect(Math.round(4 * s), Math.round(-1.5 * s), Math.round(6.4 * s), Math.round(3 * s));
    ctx.fillStyle = pal.core;
    ctx.fillRect(Math.round(10.0 * s), Math.round(-2.3 * s), Math.round(1.9 * s), Math.round(4.6 * s));
    ctx.fillStyle = '#fff3bf';
    ctx.fillRect(Math.round(11.0 * s), Math.round(-1.1 * s), Math.max(1, Math.round(0.9 * s)), Math.round(2.2 * s));
  } else if (auxGunId === 'aux_electric') {
    ctx.fillStyle = '#080a09';
    ctx.fillRect(Math.round(3.5 * s), Math.round(-2.9 * s), Math.round(7.6 * s), Math.round(5.8 * s));
    ctx.fillStyle = pal.barrel;
    ctx.fillRect(Math.round(4 * s), Math.round(-2.1 * s), Math.round(6.4 * s), Math.round(1.3 * s));
    ctx.fillRect(Math.round(4 * s), Math.round(0.8 * s), Math.round(6.4 * s), Math.round(1.3 * s));
    ctx.fillStyle = '#ffffff';
    for (const rx of [5.5, 7.8]) {
      ctx.fillRect(Math.round(rx * s), Math.round(-2.5 * s), Math.max(1, Math.round(0.7 * s)), Math.round(5.0 * s));
    }
    ctx.fillStyle = pal.core;
    ctx.globalAlpha = pulse;
    ctx.fillRect(Math.round(6 * s), Math.round(-0.7 * s), Math.round(4.8 * s), Math.round(1.4 * s));
    ctx.beginPath();
    ctx.arc(Math.round(10.6 * s), 0, Math.round(1.7 * s), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (auxGunId === 'aux_laser') {
    ctx.fillStyle = '#080a09';
    ctx.fillRect(Math.round(3.5 * s), Math.round(-2.1 * s), Math.round(10.0 * s), Math.round(4.2 * s));
    ctx.fillStyle = pal.barrel;
    ctx.fillRect(Math.round(4 * s), Math.round(-1.4 * s), Math.round(9.0 * s), Math.round(2.8 * s));
    ctx.fillStyle = pal.core;
    ctx.fillRect(Math.round(4.5 * s), Math.round(-0.45 * s), Math.round(9.0 * s), Math.max(1, Math.round(0.9 * s)));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(12.2 * s), Math.round(-1.2 * s), Math.max(1, Math.round(1.1 * s)), Math.round(2.4 * s));
    ctx.fillStyle = pal.trim;
    for (const fx of [5.5, 7.8, 10.1]) {
      ctx.fillRect(Math.round(fx * s), Math.round(-2.4 * s), Math.max(1, Math.round(0.7 * s)), Math.round(1.0 * s));
    }
  } else {
    ctx.fillStyle = '#080a09';
    ctx.fillRect(Math.round(3.5 * s), Math.round(-2.9 * s), Math.round(10.0 * s), Math.round(5.8 * s));
    ctx.fillStyle = pal.barrel;
    ctx.fillRect(Math.round(4 * s), Math.round(-2.2 * s), Math.round(9.0 * s), Math.round(1.4 * s));
    ctx.fillRect(Math.round(4 * s), Math.round(0.8 * s), Math.round(9.0 * s), Math.round(1.4 * s));
    ctx.fillStyle = pal.trim;
    ctx.fillRect(Math.round(4 * s), Math.round(-0.55 * s), Math.round(9.4 * s), Math.round(1.1 * s));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(6.5 * s), Math.round(-0.35 * s), Math.round(5.8 * s), Math.max(1, Math.round(0.55 * s)));
    ctx.fillStyle = pal.core;
    ctx.beginPath();
    ctx.arc(Math.round(1.2 * s), 0, Math.round(1.8 * s * pulse), 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing reactor core & crisp rim on turret top
  ctx.fillStyle = pal.core;
  ctx.fillRect(Math.round(-1.4 * s), Math.round(-1.1 * s), Math.round(2.8 * s), Math.round(2.2 * s));
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(Math.round(-0.6 * s), Math.round(-0.5 * s), Math.max(1, Math.round(1.1 * s)), Math.max(1, Math.round(0.9 * s)));

  ctx.restore();
}

/**
 * Vẽ 10 loại súng pixel-art thiết kế 24x12 + nâng cấp màu sắc & chi tiết mới theo Sao (0★ -> 3★)
 */
export function drawGunSprite(
  ctx: CanvasRenderingContext2D,
  gunId: GunId,
  cx: number,
  cy: number,
  scale: number,
  angle: number,
  animTime = 0,
  stars = 0,
  forgeLv = 0,
  skinId = 'default'
) {
  const s = Math.max(1.5, scale);
  const outline = '#080a09';
  const gunSkin = getGearSkinById(skinId);

  // Tất cả grid đều dài đúng 24 cột x 12 hàng
  const grids: Record<GunId, string[]> = {
    pistol_silver: [
      '......BBBBBBBBBBBB......',
      '.....BWWWWWWWWWSSSB.....',
      '..BBBBSSSSSSSSSSSSBBBB..',
      '.BssSSYYYYYYSSSSSSWWWWB.',
      '.BssSSsssssyySSSSSWWWWB.',
      '.BDDDDDDDDDDDDDDDDDDDDB.',
      '..BBBBBBNNNBBBBBBBBBBB..',
      '.....BNNnNB.B.B.........',
      '....BNNnNNB.BBB.........',
      '....BNNnNB..............',
      '...BYYnNNB..............',
      '...BBBBBBB..............',
    ],
    shotgun_storm: [
      '.......BBBBBBBBBBBB.....',
      '......BWWWWSSSSDDDDB....',
      '..BBBBBBBBBBBBBBBBBBBB..',
      '.BDDDDsssssSSSWWWWSSSSB.',
      '.BDDDDYYYYyDDDDWWDDDDDB.',
      '.BDDDDDDDDDDDDDDDDDDDDB.',
      '..BBNNNBBBBNNnNNNBBBBBB.',
      '.BNNnNNB..BNNNNNNB......',
      'BNNnNNB....BBBBBBB......',
      'BNNNNB..................',
      '.BBBB...................',
      '........................',
    ],
    smg_viper: [
      '......BBBBBBBB..........',
      '.....BGGLLLLGGB.........',
      '...BBBBBBBBBBBBBBBBBB...',
      '..BggGGGGGGSSGGGGLLWWB..',
      '.BgggGGGGYYGGGGLLGGGGGB.',
      '.BDDDDDDDDDDDDDDDDDDDDB.',
      '..BBBBKKKBBBLLLBBBBBBB..',
      '....BKKKB..BLLGB........',
      '....BKKKB...BLLGB.......',
      '....BKKB....BLLGB.......',
      '....BBBB.....BBBB.......',
      '........................',
    ],
    flame_blaster: [
      '......BBBBBBBBBB........',
      '.....BOOOOOYYYYOB.......',
      '..BBBBBBBBBBBBBBBBBBBB..',
      '.BrrrrRRRRROOOOYYYYWWWB.',
      '.BrrRRRRRRRYYYYOOOOYYWB.',
      '.BDDDDDDDDDDDDDDDDDDDDB.',
      '..BBBBKKKBBBBYYYYYYBBB..',
      '....BNNKB...BYYYYOOB....',
      '....BNNKB...BYYYYOOB....',
      '....BBBB....BYYYYYYB....',
      '.............BBBBBB.....',
      '........................',
    ],
    plasma_cannon: [
      '.....BBBBBBBBBBBBBB.....',
      '....BCCCcccWWWWcccCB....',
      '..BBBBBBBBBBBBBBBBBBBB..',
      '.BDDDCCCcccWWWWcccWWCCB.',
      '.BDDDCCCCCcWWWWcccWWCCB.',
      '.BDDDDDDDCCCCCCCCCCCCCB.',
      '..BBBBKKKBBBBCCCCBBBB...',
      '....BDDDDKB..BCCcB......',
      '....BDDDDKB..BCCcB......',
      '....BBBBBBB..BBBBB......',
      '........................',
      '........................',
    ],
    railgun_hyper: [
      '......BBBBBBBB..........',
      '.....BssCCCCCCB.........',
      '..BBBBBBBBBBBBBBBBBBBBBB',
      '.BDDDSSSSSSSSSSCCCCCCWWB',
      '.BDDDCCcccWWWWWWWWWWWWWB',
      '.BDDDSSSSSSSSSSCCCCCCWWB',
      '..BBBBBBBBBBBBBBBBBBBBBB',
      '....BKKKBB..BCCCCB......',
      '....BKKKB...BCCCCB......',
      '....BKKKB...BBBBBB......',
      '....BBBBB...............',
      '........................',
    ],
    gatling_vulcan: [
      '......BBBBBBBBBB........',
      '.....BSSSSSSSSSSB.......',
      '..BBBBBBBBBBBBBBBBBBBB..',
      '.BDDDSSSSSSSSSSSSSSWWB..',
      '.BDDDyyyyYYYYYYYYYYWWB..',
      '.BDDDSSSSSSSSSSSSSSWWB..',
      '..BBBBBBBBBBBBBBBBBBBB..',
      '...BYYYYyYB..BKKKB......',
      '...BYYYYyYB..BKKKB......',
      '...ByyyyyyB..BKKKB......',
      '....BBBBBB....BBB.......',
      '........................',
    ],
    cryo_launcher: [
      '.....BBBBBBBBBBBB.......',
      '....BWWWWcccCCCCCWB.....',
      '..BBBBBBBBBBBBBBBBBBBB..',
      '.BMMMccccWWWWCCCCcccWWB.',
      '.BMMMMCCCWWWWWWWWcccWWB.',
      '.BDDDDMMMMMMMMMMMMMMMDB.',
      '..BBBBKKKBBBBWWWWBBBB...',
      '....BMMMB....BcccWB.....',
      '....BMMMB....BCCCWB.....',
      '....BBBBB....BBBBBB.....',
      '........................',
      '........................',
    ],
    homing_missile: [
      '.....BBBBBBBB...........',
      '....BssCCCCSSB..........',
      '..BBBBBBBBBBBBBBBBBBBB..',
      '.BggGGGGGGGGGGGGRRYYWWWB',
      '.BggGGGGGGGGGGGGrrYYWWWB',
      '.BDDDDDDDDDDDDDDRRYYYYWB',
      '..BBBBBBBBBBBBBBBBBBBB..',
      '...BKKKB.....BNNnNB.....',
      '...BKKKB.....BNNnNB.....',
      '...BBBB.......BBBB......',
      '........................',
      '........................',
    ],
    tesla_coil: [
      '......BBBBBBBBBBBB......',
      '.....BYyBYYBYYBvvWB.....',
      '..BBBBBBBBBBBBBBBBBBBB..',
      '.BPPPYYYYyYYYYPPvvWWWWB.',
      '.BPPPYYYYyYYYYPPvvWWWWB.',
      '.BDDDYYYYPPPPPvvvDDDDDB.',
      '..BBBBKKKBBBBPPPPBBBB...',
      '....BKKKB....BPPvB......',
      '....BKKKB....BPPvB......',
      '....BBBBB....BBBBB......',
      '........................',
      '........................',
    ],
    flamethrower_continuous: [
      '......BBBBBBBBBB........',
      '.....BOOOOYYYYOOB.......',
      '..BBBBBBBBBBBBBBBBBBBB..',
      '.BrrrrRRRRROOOOYYYYWWWB.',
      '.BrrRRRRRRRYYYYOOOOYYWB.',
      '.BDDDDDDDDDDDDDDDDDDDDB.',
      '..BBBBKKKBBBBYYYYYYBBB..',
      '....BNNKB...BYYYYOOB....',
      '....BNNKB...BYYYYOOB....',
      '....BBBB....BYYYYYYB....',
      '.............BBBBBB.....',
      '........................',
    ],
    laser_cannon_super: [
      '.....BBBBBBBBBBBBBB.....',
      '....BCCCcccWWWWcccCB....',
      '..BBBBBBBBBBBBBBBBBBBB..',
      '.BDDDCCCcccWWWWcccWWCCB.',
      '.BDDDCCCCCcWWWWcccWWCCB.',
      '.BDDDDDDDCCCCCCCCCCCCCB.',
      '..BBBBKKKBBBBCCCCBBBB...',
      '....BDDDDKB..BCCcB......',
      '....BDDDDKB..BCCcB......',
      '....BBBBBBB..BBBBB......',
      '........................',
      '........................',
    ],
    abyss_reaper_cannon: [
      '...BBBBBBBBBBBBBBBB.....',
      '..BKKKRRRPPWWWWPPPRKB...',
      '.BKKKKKKKKKKKKKKKKKKKB..',
      'BKKDDRRRPWWKKKKWWRRRKKB.',
      'BKKDDKKKKKKKKKKKKRRRKKKB',
      '.BKKDDRRRRRPPPPPPKKKKB..',
      '..BBBBKKKBBBBBBBBBBB....',
      '....BKKKKKB..BRRRKB.....',
      '....BKKKKKB..BRRRKB.....',
      '....BBBBBBB..BBBBBB.....',
      '........................',
      '........................',
    ],
    shock_baton: [
      '..................BBBB..',
      '.................BCCCWB.',
      '....BBBBBBBBBBBBBCCWWCB.',
      '..BDDDDSSSSSCCCCWWWWWWB.',
      '.BNNNNDDDDDDCCCCWWWWWWB.',
      '..BDDDDSSSSSCCCCWWWWCB..',
      '....BBBBBBBBBBBBBCCCB...',
      '.................BBBB...',
      '........................',
      '........................',
      '........................',
      '........................',
    ],
    cryo_laser_beam: [
      '.....BBBBBBBBBBBBBB.....',
      '....BMMMMcccWWWWcccB....',
      '..BBBBBBBBBBBBBBBBBBBB..',
      '.BDDDMMMcccWWWWcccWWCCB.',
      '.BDDDMMMMMcWWWWcccWWCCB.',
      '.BDDDDDDDMMMMMMCCCCCCCCB',
      '..BBBBKKKBBBBMMMMBBBB...',
      '....BDDDDKB..BcccB......',
      '....BDDDDKB..BcccB......',
      '....BBBBBBB..BBBBB......',
      '........................',
      '........................',
    ],
    void_katana: [
      '.................BBBB...',
      '............BBBBBVvWWB..',
      '.......BBBBBPppWWWWWB...',
      '..BBBBBYyWWPPPPWWWWB....',
      '.BNNNNYYYYPPPPWWWB......',
      '..BBBBBYyWWBBBBBB.......',
      '.......BBBB.............',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
    ],
  };

  // Màu sắc nâng cấp rõ rệt theo Sao (1★ Titan, 2★ Hoàng Kim, 3★ Thần Khí Quang Năng)
  const colorMap: Record<string, string> = gunSkin
    ? {
        B: outline,
        W: '#ffffff',
        S: gunSkin.trimColor,
        s: gunSkin.primaryColor,
        D: gunSkin.secondaryColor,
        K: '#121018',
        N: gunSkin.secondaryColor,
        n: '#1c1824',
        Y: gunSkin.glowColor,
        y: gunSkin.primaryColor,
        O: gunSkin.glowColor,
        R: gunSkin.primaryColor,
        r: gunSkin.secondaryColor,
        G: gunSkin.primaryColor,
        g: gunSkin.secondaryColor,
        L: gunSkin.glowColor,
        C: gunSkin.glowColor,
        c: gunSkin.trimColor,
        M: gunSkin.primaryColor,
        P: gunSkin.primaryColor,
        v: gunSkin.glowColor,
      }
    : {
        B: outline,
        W: stars >= 3 ? '#ffffff' : '#f8f9fa',
        S: stars >= 3 ? '#fff3bf' : stars === 2 ? '#ffe066' : stars === 1 ? '#e2e8f0' : '#ced4da',
        s: stars >= 3 ? '#fcc419' : stars === 2 ? '#e67700' : stars === 1 ? '#94a3b8' : '#868e96',
        D: stars >= 3 ? '#2c184c' : stars === 2 ? '#2b2d42' : stars === 1 ? '#475569' : '#343a40',
        K: '#16181a',
        N: stars >= 2 ? '#c97a2b' : '#8d5524',
        n: stars >= 2 ? '#8d5524' : '#522f14',
        Y: stars >= 3 ? '#fff9db' : '#ffd43b',
        y: stars >= 3 ? '#ffd43b' : '#e67700',
        O: stars >= 3 ? '#ffd43b' : '#ff922b',
        R: stars >= 3 ? '#ff6b6b' : '#f03e3e',
        r: stars >= 2 ? '#e03131' : '#9c1414',
        G: stars >= 3 ? '#20c997' : stars === 2 ? '#38d9a9' : '#40c057',
        g: stars >= 2 ? '#0ca678' : '#2b8a3e',
        L: stars >= 3 ? '#d8f5a2' : '#8ce99a',
        C: stars >= 3 ? '#ae3ec9' : stars === 2 ? '#3bc9db' : '#22b8cf',
        c: stars >= 3 ? '#66d9e8' : '#99e9f2',
        M: stars >= 3 ? '#339af0' : '#1c7ed6',
        P: stars >= 3 ? '#be4bdb' : '#7950f2',
        v: stars >= 3 ? '#f3d9fa' : '#d0bfff',
      };

  const rows = grids[gunId] || grids.pistol_silver;
  const h = rows.length;
  const w = rows[0].length;
  const ps = s / GEAR_RES_SCALE;
  const pxSize = Math.max(1, Math.ceil(s * 0.45));
  const compiledGun = compileHiResGearGrid(`gun_${gunId}`, rows, 'gun', gunId);
  const gunPalette = buildHiResPalette(
    {
      ...colorMap,
      M: colorMap.S || colorMap.G || colorMap.C || colorMap.R || '#adb5bd',
      T: colorMap.s || colorMap.D || '#495057',
    },
    outline
  );

  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  if (angle) ctx.rotate(angle);

  const startX = -Math.floor((w * s) / 2);
  const startY = -Math.floor((h * s) / 2);

  drawHiResSpans(ctx, compiledGun, startX, startY, ps, gunPalette, outline);

  // ===== CHI TIẾT MỚI NÂNG SAO SÚNG (1★ -> 3★) =====
  // 1★+: Nòng kéo dài có khe thoát khí & thanh ray thép dưới nòng
  if (stars >= 1) {
    ctx.fillStyle = outline;
    ctx.fillRect(Math.round(startX + (w - 1) * s), Math.round(startY + 2.5 * s), Math.ceil(s * 2.5), Math.ceil(s * 3.5));
    ctx.fillStyle = stars >= 2 ? '#ffd43b' : '#e2e8f0';
    ctx.fillRect(Math.round(startX + (w - 0.5) * s), Math.round(startY + 3.2 * s), Math.ceil(s * 2), Math.ceil(s * 2.1));
    ctx.fillStyle = '#090b0a';
    ctx.fillRect(Math.round(startX + (w + 0.2) * s), Math.round(startY + 3.7 * s), Math.max(1, Math.round(s * 0.55)), Math.max(1, Math.round(s * 1.0)));
    ctx.fillStyle = '#475569';
    ctx.fillRect(Math.round(startX + 13 * s), Math.round(startY + 6 * s), Math.ceil(6 * s), Math.ceil(s * 1.1));
    ctx.fillStyle = '#cbd5e1';
    for (const rx of [14, 16, 18]) {
      ctx.fillRect(Math.round(startX + rx * s), Math.round(startY + 6.2 * s), pxSize, pxSize);
    }
  }

  // 2★+: Ống ngắm Laser Holographic đa thấu kính trên thân súng
  if (stars >= 2) {
    ctx.fillStyle = outline;
    ctx.fillRect(Math.round(startX + 7 * s), Math.round(startY - 1.5 * s), Math.ceil(7 * s), Math.ceil(2.3 * s));
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(Math.round(startX + 7.6 * s), Math.round(startY - 1 * s), Math.ceil(5.8 * s), Math.ceil(1.3 * s));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(startX + 8.0 * s), Math.round(startY - 0.9 * s), Math.ceil(3.6 * s), Math.max(1, Math.round(ps * 0.7)));
    ctx.fillStyle = stars >= 3 ? '#66d9e8' : '#ff4d4d';
    ctx.fillRect(Math.round(startX + 12.2 * s), Math.round(startY - 1 * s), Math.ceil(1.4 * s), Math.ceil(1.3 * s));
  }

  // 3★: Khe tản nhiệt quang năng rực sáng & vòng hào quang đầu nòng
  if (stars >= 3) {
    const glow = Math.sin(animTime * 10) > 0 ? '#ffffff' : '#66d9e8';
    ctx.fillStyle = glow;
    ctx.fillRect(Math.round(startX + 9 * s), Math.round(startY + 3.5 * s), Math.ceil(1.4 * s), Math.ceil(2 * s));
    ctx.fillRect(Math.round(startX + 12 * s), Math.round(startY + 3.5 * s), Math.ceil(1.4 * s), Math.ceil(2 * s));
    ctx.fillRect(Math.round(startX + 15 * s), Math.round(startY + 3.5 * s), Math.ceil(1.4 * s), Math.ceil(2 * s));

    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(Math.round(startX + (w + 1.1) * s), Math.round(startY + 2.2 * s), Math.ceil(s * 1.1), Math.ceil(s * 4));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(startX + (w + 1.3) * s), Math.round(startY + 3.2 * s), Math.ceil(s * 0.9), Math.ceil(s * 2));
  }

  // Crisp machined upper barrel highlight, traveling metallic sheen & muzzle/core energy glint
  const prevAlpha = ctx.globalAlpha;
  ctx.globalAlpha = 0.26;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(Math.round(startX + 4 * s), Math.round(startY + 2.35 * s), Math.ceil((w - 8) * s), Math.max(1, Math.round(ps * 1.4)));
  const sheenPhase = (animTime * 0.85) % 1.4;
  if (sheenPhase < 1) {
    const sheenX = startX + (4 + sheenPhase * (w - 7)) * s;
    ctx.globalAlpha = 0.46;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(sheenX), Math.round(startY + 2.6 * s), Math.max(2, Math.ceil(s * 1.4)), Math.max(1, Math.ceil(s * 1.1)));
  }
  ctx.globalAlpha = 0.62 + Math.sin(animTime * 6) * 0.25;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(Math.round(startX + (w - 3) * s), Math.round(startY + 3 * s), pxSize, pxSize);
  ctx.globalAlpha = prevAlpha;

  if (gunId === 'flame_blaster') {
    ctx.fillStyle = Math.sin(animTime * 16) > 0 ? '#ffd43b' : '#ff922b';
    ctx.fillRect(Math.round(startX + (w - 1 + (stars >= 1 ? 2 : 0)) * s), Math.round(startY + 3 * s), Math.ceil(s * 1.4), Math.ceil(s * 1.8));
  } else if (gunId === 'plasma_cannon' || gunId === 'railgun_hyper') {
    ctx.fillStyle = Math.sin(animTime * 14) > 0 ? '#ffffff' : '#99e9f2';
    ctx.fillRect(Math.round(startX + (w - 2 + (stars >= 1 ? 2 : 0)) * s), Math.round(startY + 4 * s), Math.ceil(s * 1.2), Math.ceil(s * 1.2));
  } else if (gunId === 'tesla_coil') {
    ctx.fillStyle = Math.sin(animTime * 18) > 0 ? '#fff3bf' : '#d0bfff';
    ctx.fillRect(Math.round(startX + (w - 1 + (stars >= 1 ? 2 : 0)) * s), Math.round(startY + 2.5 * s), Math.ceil(s * 1.3), Math.ceil(s * 1.3));
  } else if (gunId === 'cryo_launcher') {
    ctx.fillStyle = Math.sin(animTime * 9) > 0 ? '#ffffff' : '#a5f3fc';
    ctx.fillRect(Math.round(startX + (w - 2 + (stars >= 1 ? 2 : 0)) * s), Math.round(startY + 3 * s), pxSize, pxSize);
  } else if (gunId === 'abyss_reaper_cannon') {
    ctx.fillStyle = Math.sin(animTime * 16) > 0 ? '#ff2a4b' : '#b15cff';
    ctx.fillRect(Math.round(startX + (w - 1 + (stars >= 1 ? 2 : 0)) * s), Math.round(startY + 3.2 * s), Math.ceil(s * 1.5), Math.ceil(s * 2.1));
  } else if (gunId === 'shock_baton') {
    const spark = Math.sin(animTime * 22) > 0 ? '#ffffff' : '#00f0ff';
    ctx.fillStyle = spark;
    ctx.fillRect(Math.round(startX + (w - 3) * s), Math.round(startY + 1.5 * s), Math.ceil(s * 3), Math.ceil(s * 5));
  } else if (gunId === 'cryo_laser_beam') {
    ctx.fillStyle = Math.sin(animTime * 14) > 0 ? '#ffffff' : '#74c0fc';
    ctx.fillRect(Math.round(startX + (w - 1 + (stars >= 1 ? 2 : 0)) * s), Math.round(startY + 3.5 * s), Math.ceil(s * 1.6), Math.ceil(s * 2));
  } else if (gunId === 'void_katana') {
    ctx.fillStyle = Math.sin(animTime * 18) > 0 ? '#f3d9fa' : '#cc5de8';
    ctx.fillRect(Math.round(startX + (w - 2) * s), Math.round(startY + 0.5 * s), Math.ceil(s * 2), Math.ceil(s * 2.5));
  }

  // Thép Bóng Tối ép lên Súng
  if (forgeLv > 0) {
    const dsPulse = Math.sin(animTime * 11) > 0 ? '#ff2a4b' : '#b15cff';
    ctx.fillStyle = '#09070d';
    ctx.fillRect(Math.round(startX + 5 * s), Math.round(startY + 2 * s), Math.ceil(14 * s), Math.ceil(1.3 * s));
    ctx.fillStyle = dsPulse;
    ctx.fillRect(Math.round(startX + 6 * s), Math.round(startY + 2.2 * s), Math.ceil(12 * s), Math.ceil(0.8 * s));
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(Math.round(startX + (w - 1) * s), Math.round(startY + 3.5 * s), Math.ceil(1.4 * s), Math.ceil(1.4 * s));
  }

  // ===== VIP GUN SKIN VISUALS (TIER 1 -> 3: STRUCTURAL MODIFICATIONS) =====
  if (gunSkin) {
    const gPulse = 0.68 + 0.32 * Math.sin(animTime * 10);
    ctx.save();
    // Glowing barrel energy core strip + reinforced receiver collar
    ctx.fillStyle = gunSkin.glowColor;
    ctx.globalAlpha = gPulse;
    ctx.fillRect(Math.round(startX + 7 * s), Math.round(startY + 3.4 * s), Math.ceil(11 * s), Math.ceil(1.2 * s));
    ctx.globalAlpha = 1;

    // Tier 1+: Jagged Crimson/Steel Bayonet Blade under barrel + Heavy Spiked Muzzle Compensator
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.moveTo(startX + 13 * s, startY + 6.0 * s);
    ctx.lineTo(startX + (w + 1.8) * s, startY + 6.4 * s);
    ctx.lineTo(startX + 18.5 * s, startY + 8.3 * s);
    ctx.lineTo(startX + 13 * s, startY + 7.4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = gunSkin.trimColor;
    ctx.beginPath();
    ctx.moveTo(startX + 13.5 * s, startY + 6.3 * s);
    ctx.lineTo(startX + (w + 1.1) * s, startY + 6.5 * s);
    ctx.lineTo(startX + 18.2 * s, startY + 7.8 * s);
    ctx.lineTo(startX + 13.5 * s, startY + 7.1 * s);
    ctx.closePath();
    ctx.fill();

    // Extended Spiked Muzzle Brake
    ctx.fillStyle = outline;
    ctx.fillRect(Math.round(startX + (w - 0.6) * s), Math.round(startY + 2.4 * s), Math.ceil(2.4 * s), Math.ceil(3.6 * s));
    ctx.fillStyle = gunSkin.glowColor;
    ctx.fillRect(Math.round(startX + (w - 0.2) * s), Math.round(startY + 2.9 * s), Math.ceil(1.6 * s), Math.ceil(2.6 * s));

    // Tier 2+: Twin Floating Holo Rail-Fins + Dual-Lens Holographic Scope
    if (gunSkin.tier >= 2) {
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX + 7.5 * s), Math.round(startY - 1.4 * s), Math.ceil(7.2 * s), Math.ceil(2.2 * s));
      ctx.fillStyle = gunSkin.glowColor;
      ctx.fillRect(Math.round(startX + 8.1 * s), Math.round(startY - 0.9 * s), Math.ceil(6.0 * s), Math.ceil(1.2 * s));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(startX + 12.6 * s), Math.round(startY - 0.9 * s), Math.ceil(1.3 * s), Math.ceil(1.2 * s));

      // Sleek upper quantum stabilizer fin
      ctx.fillStyle = gunSkin.trimColor;
      ctx.fillRect(Math.round(startX + 15.5 * s), Math.round(startY + 0.8 * s), Math.ceil(5.2 * s), Math.ceil(1.0 * s));
      ctx.fillStyle = gunSkin.glowColor;
      ctx.fillRect(Math.round(startX + 16 * s), Math.round(startY + 6.2 * s), Math.ceil(4.5 * s), Math.ceil(1.0 * s));
    }

    // Tier 3: Sovereign Crown Crest on Receiver + Split Magnetic Accelerator Prongs + Orbiting Star Runes
    if (gunSkin.tier >= 3) {
      // Receiver Royal Crown Fin
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX + 3.2 * s), Math.round(startY - 1.2 * s), Math.ceil(3.8 * s), Math.ceil(2.2 * s));
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(Math.round(startX + 3.6 * s), Math.round(startY - 0.8 * s), Math.ceil(0.8 * s), Math.ceil(1.5 * s));
      ctx.fillRect(Math.round(startX + 4.7 * s), Math.round(startY - 1.5 * s), Math.ceil(0.9 * s), Math.ceil(2.2 * s));
      ctx.fillRect(Math.round(startX + 5.9 * s), Math.round(startY - 0.8 * s), Math.ceil(0.8 * s), Math.ceil(1.5 * s));

      // Split Twin Accelerator Prongs at Muzzle
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(Math.round(startX + (w + 1.4) * s), Math.round(startY + 2.0 * s), Math.ceil(2.6 * s), Math.ceil(0.9 * s));
      ctx.fillRect(Math.round(startX + (w + 1.4) * s), Math.round(startY + 5.2 * s), Math.ceil(2.6 * s), Math.ceil(0.9 * s));

      ctx.strokeStyle = gunSkin.glowColor;
      ctx.lineWidth = Math.max(1.5, s * 0.65);
      ctx.beginPath();
      ctx.ellipse(Math.round(startX + (w + 0.6) * s), Math.round(startY + 4 * s), Math.ceil(s * 1.3), Math.ceil(s * 2.8), 0, 0, Math.PI * 2);
      ctx.stroke();

      for (let k = 0; k < 4; k++) {
        const ra = animTime * 4.5 + (k * Math.PI * 2) / 4;
        const rx = Math.round(startX + 12 * s + Math.cos(ra) * 5.6 * s);
        const ry = Math.round(startY + 3.5 * s + Math.sin(ra) * 4.2 * s);
        ctx.fillStyle = k % 2 === 0 ? '#ffd43b' : '#ffffff';
        ctx.fillRect(rx - Math.ceil(s * 0.45), ry - Math.ceil(s * 0.45), Math.ceil(s * 0.9), Math.ceil(s * 0.9));
      }
    }
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Signature Animated Class Aura & Elemental Visual Effects for each of the 7 Heroes
 * Rendered on the ground underneath the hero (floor runes, sigils, vortexes, light pillars)
 * and in the air around the hero (orbiting relics, rising embers, leaves, lightning arcs, soul skulls).
 */
export function drawHeroClassAuraEffects(
  ctx: CanvasRenderingContext2D,
  heroId: HeroId,
  cx: number,
  cy: number,
  s: number,
  animTime: number,
  inVehicle = false,
  layer: 'ground' | 'ambient' = 'ground',
  stars = 0,
  skinCfg?: HeroSkinConfig | null,
  valkyrieForm: 'solar' | 'eclipse' = 'solar'
) {
  ctx.save();
  ctx.translate(cx, cy);

  const starBoost = 1 + Math.min(0.35, stars * 0.07);
  const auraColor =
    heroId === 'eclipse_valkyrie'
      ? valkyrieForm === 'eclipse'
        ? '#c084fc'
        : '#ffd43b'
      : skinCfg
      ? skinCfg.auraColor
      : heroId === 'warrior'
      ? '#ff6b6b'
      : heroId === 'ranger'
      ? '#51cf66'
      : heroId === 'thief'
      ? '#7950f2'
      : heroId === 'wizard'
      ? '#74c0fc'
      : heroId === 'paladin'
      ? '#ffd43b'
      : heroId === 'celestial_god'
      ? '#ffe066'
      : '#ff1e3c';
  const trimColor =
    heroId === 'eclipse_valkyrie'
      ? valkyrieForm === 'eclipse'
        ? '#ff2a4b'
        : '#38bdf8'
      : skinCfg
      ? skinCfg.trimColor
      : heroId === 'warrior'
      ? '#ffd43b'
      : heroId === 'ranger'
      ? '#a9e34b'
      : heroId === 'thief'
      ? '#20c997'
      : heroId === 'wizard'
      ? '#b197fc'
      : heroId === 'paladin'
      ? '#fff9db'
      : heroId === 'celestial_god'
      ? '#74c0fc'
      : '#ff8787';

  if (layer === 'ground') {
    if (heroId === 'warrior') {
      // 1. Warrior: Molten Rage Magma Floor Rune + Burning Spikes + Magma Cracks
      const baseR = 14 * s * starBoost;
      const ry = 4.2 * s * starBoost;
      // Outer Burning Ring
      ctx.strokeStyle = auraColor;
      ctx.lineWidth = Math.max(1.8, s * 0.7);
      ctx.beginPath();
      ctx.ellipse(0, 0, baseR, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 8 Rotating Serrated Flame Teeth
      for (let k = 0; k < 8; k++) {
        const ang = animTime * 1.4 + (k * Math.PI) / 4;
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);
        const rIn = baseR * 0.88;
        const rOut = baseR * (1.18 + Math.sin(animTime * 4 + k) * 0.08);
        const p1x = (cosA - sinA * 0.12) * rIn;
        const p1y = (sinA + cosA * 0.12) * ry * 0.88;
        const p2x = (cosA + sinA * 0.12) * rIn;
        const p2y = (sinA - cosA * 0.12) * ry * 0.88;
        const tipX = cosA * rOut;
        const tipY = sinA * ry * 1.18;

        ctx.fillStyle = k % 2 === 0 ? trimColor : auraColor;
        ctx.beginPath();
        ctx.moveTo(p1x, p1y);
        ctx.lineTo(tipX, tipY);
        ctx.lineTo(p2x, p2y);
        ctx.closePath();
        ctx.fill();
      }

      // Inner Rotating Lava Wheel Sigil
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = Math.max(1.2, s * 0.45);
      ctx.setLineDash([3 * s, 3 * s]);
      ctx.beginPath();
      ctx.ellipse(0, 0, baseR * 0.62, ry * 0.62, animTime * -0.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Molten Cracks
      ctx.strokeStyle = '#ffa94d';
      ctx.lineWidth = Math.max(1, s * 0.4);
      for (const ca of [0.4, 1.8, 3.6, 5.0]) {
        const a = animTime * 0.3 + ca;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * baseR * 0.2, Math.sin(a) * ry * 0.2);
        ctx.lineTo(Math.cos(a + 0.2) * baseR * 0.65, Math.sin(a + 0.2) * ry * 0.65);
        ctx.lineTo(Math.cos(a - 0.1) * baseR * 0.95, Math.sin(a - 0.1) * ry * 0.95);
        ctx.stroke();
      }

      // War-cry Shockwave Pulse
      const pulseT = (animTime * 1.1) % 1;
      const pulseR = baseR * (0.6 + pulseT * 0.85);
      ctx.strokeStyle = auraColor;
      ctx.globalAlpha = Math.max(0, (1 - pulseT) * 0.65);
      ctx.lineWidth = Math.max(1.5, s * 0.6);
      ctx.beginPath();
      ctx.ellipse(0, 0, pulseR, pulseR * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (heroId === 'ranger') {
      // 2. Ranger: Dual Concentric Swirling Emerald Gale Vortex + Wind Currents
      const baseR = 15 * s * starBoost;
      const ry = 4.5 * s * starBoost;

      // Outer Wind Ring
      ctx.strokeStyle = auraColor;
      ctx.lineWidth = Math.max(1.6, s * 0.65);
      ctx.beginPath();
      ctx.ellipse(0, 0, baseR, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Dual Swirling Spiral Wind Currents
      for (let arm = 0; arm < 2; arm++) {
        const startAng = animTime * 3.2 + arm * Math.PI;
        ctx.strokeStyle = arm === 0 ? trimColor : '#20c997';
        ctx.lineWidth = Math.max(1.5, s * 0.55);
        ctx.beginPath();
        for (let step = 0; step <= 10; step++) {
          const t = step / 10;
          const a = startAng + t * Math.PI * 0.85;
          const r = baseR * (0.28 + t * 0.72);
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * ry * (0.28 + t * 0.72);
          if (step === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // Rotating Wind Stream Dashes
      ctx.strokeStyle = '#a9e34b';
      ctx.lineWidth = Math.max(1.2, s * 0.45);
      ctx.setLineDash([4 * s, 4 * s]);
      ctx.beginPath();
      ctx.ellipse(0, 0, baseR * 0.75, ry * 0.75, animTime * 2.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (heroId === 'thief') {
      // 3. Thief: Billowing Shadow Smoke Phantoms & Pooling Nether Venom Mist
      const baseR = 14 * s * starBoost;
      const ry = 4.2 * s * starBoost;

      // Dark Pooling Nether Mist
      ctx.fillStyle = 'rgba(24, 28, 36, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 0, baseR * 0.9, ry * 0.9, 0, 0, Math.PI * 2);
      ctx.fill();

      // 5 Billowing Shadow Smoke Phantom Clouds swirling on floor
      for (let k = 0; k < 5; k++) {
        const a = animTime * 2.1 + (k * Math.PI * 2) / 5;
        const px = Math.cos(a) * baseR * 0.85;
        const py = Math.sin(a) * ry * 0.85;
        const puffR = (3.2 + Math.sin(animTime * 3.5 + k) * 1.1) * s;
        ctx.fillStyle = k % 2 === 0 ? 'rgba(95, 61, 196, 0.38)' : 'rgba(28, 25, 23, 0.42)';
        ctx.beginPath();
        ctx.arc(px, py, puffR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Toxic Venom Perimeter Line
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = Math.max(1.4, s * 0.55);
      ctx.setLineDash([2 * s, 4 * s]);
      ctx.beginPath();
      ctx.ellipse(0, 0, baseR * 1.05, ry * 1.05, animTime * -1.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (heroId === 'wizard') {
      // 4. Wizard: 12-Point Arcane Zodiac Magic Circle & Celestial Seal
      const baseR = 16 * s * starBoost;
      const ry = 4.8 * s * starBoost;

      // Dual Concentric Arcane Rings
      ctx.strokeStyle = auraColor;
      ctx.lineWidth = Math.max(1.8, s * 0.7);
      ctx.beginPath();
      ctx.ellipse(0, 0, baseR, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = trimColor;
      ctx.lineWidth = Math.max(1.2, s * 0.45);
      ctx.beginPath();
      ctx.ellipse(0, 0, baseR * 0.72, ry * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 12 Rotating Arcane Rune Nodes
      for (let k = 0; k < 12; k++) {
        const a = animTime * 0.8 + (k * Math.PI * 2) / 12;
        const nx = Math.cos(a) * baseR * 0.86;
        const ny = Math.sin(a) * ry * 0.86;
        ctx.fillStyle = k % 3 === 0 ? '#ffffff' : k % 3 === 1 ? auraColor : trimColor;
        ctx.fillRect(Math.round(nx - s * 0.4), Math.round(ny - s * 0.4), Math.ceil(s * 0.8), Math.ceil(s * 0.8));
      }

      // Inner Inscribed Rotating Hexagram Seal
      ctx.strokeStyle = '#66d9e8';
      ctx.lineWidth = Math.max(1.2, s * 0.45);
      for (const triRot of [0, Math.PI]) {
        ctx.beginPath();
        for (let pt = 0; pt < 3; pt++) {
          const a = -animTime * 1.2 + triRot + (pt * Math.PI * 2) / 3;
          const tx = Math.cos(a) * baseR * 0.65;
          const ty = Math.sin(a) * ry * 0.65;
          if (pt === 0) ctx.moveTo(tx, ty);
          else ctx.lineTo(tx, ty);
        }
        ctx.closePath();
        ctx.stroke();
      }
    } else if (heroId === 'paladin') {
      // 5. Paladin: Descending Heavenly Light Shafts & Sacred Golden Cross Mandala
      const baseR = 15 * s * starBoost;
      const ry = 4.5 * s * starBoost;

      // 3 Vertical Descending Pillars of Sacred Sunlight from the Heavens
      ctx.save();
      for (const [bx, bw, alpha] of [
        [-7 * s, 4 * s, 0.22],
        [0, 6 * s, 0.32],
        [7 * s, 4 * s, 0.22],
      ]) {
        const beamGrad = ctx.createLinearGradient(0, -32 * s, 0, 0);
        beamGrad.addColorStop(0, 'rgba(255, 249, 219, 0)');
        beamGrad.addColorStop(0.4, `rgba(255, 212, 59, ${alpha * 0.6})`);
        beamGrad.addColorStop(1, `rgba(255, 255, 255, ${alpha})`);
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(bx - bw * 0.5, -32 * s);
        ctx.lineTo(bx + bw * 0.5, -32 * s);
        ctx.lineTo(bx + bw * 0.9, 0);
        ctx.lineTo(bx - bw * 0.9, 0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Outer Golden Holy Ring with 8 Crosslet Nodes
      ctx.strokeStyle = auraColor;
      ctx.lineWidth = Math.max(2.0, s * 0.75);
      ctx.beginPath();
      ctx.ellipse(0, 0, baseR, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      for (let k = 0; k < 8; k++) {
        const a = animTime * 0.9 + (k * Math.PI) / 4;
        const nx = Math.cos(a) * baseR;
        const ny = Math.sin(a) * ry;
        ctx.fillStyle = '#fff9db';
        ctx.fillRect(Math.round(nx - s * 0.5), Math.round(ny - s * 0.5), Math.ceil(s * 1.0), Math.ceil(s * 1.0));
      }

      // Sacred Crusader Cross on the Floor
      ctx.fillStyle = '#ffd43b';
      const cArmW = Math.max(2, s * 0.85);
      const cArmH = baseR * 0.68;
      ctx.fillRect(-cArmW / 2, -cArmH * (ry / baseR), cArmW, cArmH * 2 * (ry / baseR));
      ctx.fillRect(-cArmH * 0.8, -cArmW * 0.4, cArmH * 1.6, cArmW * 0.8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-cArmW * 0.35, -cArmW * 0.35, cArmW * 0.7, cArmW * 0.7);
    } else if (heroId === 'celestial_god') {
      // 6. Celestial God: Prismatic Solar Galaxy Mandala + 12 Radiant Sunburst Rays
      const baseR = 17 * s * starBoost;
      const ry = 5.2 * s * starBoost;

      // Dual Concentric Golden Corona Rings
      ctx.strokeStyle = auraColor;
      ctx.lineWidth = Math.max(2.0, s * 0.8);
      ctx.beginPath();
      ctx.ellipse(0, 0, baseR, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.2, s * 0.45);
      ctx.beginPath();
      ctx.ellipse(0, 0, baseR * 0.78, ry * 0.78, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 12 Radiant Sunburst Rays
      for (let k = 0; k < 12; k++) {
        const a = animTime * 1.1 + (k * Math.PI * 2) / 12;
        const cosA = Math.cos(a);
        const sinA = Math.sin(a);
        const rIn = baseR * 0.85;
        const rOut = baseR * (1.15 + (k % 2 === 0 ? 0.12 : 0));
        ctx.strokeStyle = k % 2 === 0 ? '#ffd43b' : '#74c0fc';
        ctx.lineWidth = Math.max(1.4, s * 0.55);
        ctx.beginPath();
        ctx.moveTo(cosA * rIn, sinA * ry * 0.85);
        ctx.lineTo(cosA * rOut, sinA * ry * (1.15 + (k % 2 === 0 ? 0.12 : 0)));
        ctx.stroke();
      }

      // Brilliant Platinum Solar Core
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.beginPath();
      ctx.ellipse(0, 0, baseR * 0.42, ry * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (heroId === 'abyss_sovereign') {
      // 7. Abyss Sovereign: Crimson Abyss Singularity Black Hole + Writhing Void Tendrils
      const baseR = 17 * s * starBoost;
      const ry = 5.2 * s * starBoost;

      // Event Horizon Core Black Hole
      ctx.fillStyle = '#0a050f';
      ctx.beginPath();
      ctx.ellipse(0, 0, baseR * 0.65, ry * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();

      // 4 Spiral Accretion Inward Arms of Shadow Black & Blood Red Fire
      for (let arm = 0; arm < 4; arm++) {
        const startAng = animTime * -2.8 + (arm * Math.PI) / 2;
        ctx.strokeStyle = arm % 2 === 0 ? '#ff1833' : '#5e0613';
        ctx.lineWidth = Math.max(1.8, s * 0.7);
        ctx.beginPath();
        for (let step = 0; step <= 8; step++) {
          const t = step / 8;
          const a = startAng + t * Math.PI * 0.75;
          const r = baseR * (0.3 + t * 0.7);
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * ry * (0.3 + t * 0.7);
          if (step === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // Outer Jagged Crimson Runic Ring
      ctx.strokeStyle = auraColor;
      ctx.lineWidth = Math.max(1.8, s * 0.7);
      ctx.setLineDash([4 * s, 3 * s]);
      ctx.beginPath();
      ctx.ellipse(0, 0, baseR, ry, animTime * 1.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // 5 Writhing Shadow Tendrils around the rim
      for (let k = 0; k < 5; k++) {
        const a = animTime * 1.5 + (k * Math.PI * 2) / 5;
        const tx = Math.cos(a) * baseR;
        const ty = Math.sin(a) * ry;
        const wig = Math.sin(animTime * 6 + k) * 3 * s;
        ctx.strokeStyle = '#ff1e3c';
        ctx.lineWidth = Math.max(1.2, s * 0.45);
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo(tx + wig, ty - 4 * s, tx + wig * 1.5, ty - 7 * s);
        ctx.stroke();
      }
    } else if (heroId === 'eclipse_valkyrie') {
      const baseR = 15.5 * s * starBoost;
      const ry = 4.6 * s * starBoost;
      ctx.strokeStyle = auraColor;
      ctx.lineWidth = Math.max(1.8, s * 0.72);
      ctx.beginPath();
      ctx.ellipse(0, 0, baseR, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = Math.max(1.2, s * 0.48);
      ctx.setLineDash([4 * s, 2.5 * s]);
      ctx.beginPath();
      ctx.ellipse(0, 0, baseR * 0.72, ry * 0.72, animTime * (valkyrieForm === 'eclipse' ? -2.2 : 1.5), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let k = 0; k < 6; k++) {
        const a = animTime * (valkyrieForm === 'eclipse' ? 2.8 : 1.8) + (k * Math.PI * 2) / 6;
        const px = Math.cos(a) * baseR;
        const py = Math.sin(a) * ry;
        ctx.fillStyle = k % 2 === 0 ? auraColor : trimColor;
        ctx.fillRect(Math.round(px - s * 0.55), Math.round(py - s * 0.55), Math.ceil(s * 1.1), Math.ceil(s * 1.1));
      }
    }
  } else {
    // layer === 'ambient'
    if (heroId === 'warrior') {
      // 1. Warrior: Rising Magma Fire Embers & Rage Cleave Weapon Flare
      for (let i = 0; i < 7; i++) {
        const prog = (animTime * 1.5 + i * 0.35) % 1;
        const ex = Math.sin(animTime * 3 + i * 1.8) * (8 + (i % 3) * 3) * s;
        const ey = (inVehicle ? 4 * s : 8 * s) - prog * 26 * s;
        const eAlpha = Math.sin(prog * Math.PI);
        const eCol = i % 3 === 0 ? '#ffd43b' : i % 3 === 1 ? '#ff922b' : '#ff6b6b';
        ctx.fillStyle = eCol;
        ctx.globalAlpha = Math.max(0, eAlpha * 0.85);
        ctx.fillRect(Math.round(ex - s * 0.45), Math.round(ey - s * 0.45), Math.ceil(s * 0.9), Math.ceil(s * 0.9));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(ex - s * 0.2), Math.round(ey - s * 0.2), Math.ceil(s * 0.4), Math.ceil(s * 0.4));
      }

      // Rage Cleave Flame Flare
      const flareBob = Math.sin(animTime * 4.5) * 1.5 * s;
      ctx.save();
      ctx.translate(-7 * s, -2 * s + flareBob);
      ctx.fillStyle = '#ff922b';
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(2, 2.5 * s), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1, 1.4 * s), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (heroId === 'ranger') {
      // 2. Ranger: 6 Orbiting & Tumbling Jade Leaves + Speed Wind Slices
      for (let i = 0; i < 6; i++) {
        const a = animTime * 2.4 + (i * Math.PI * 2) / 6;
        const orbR = (11 + Math.sin(animTime * 1.8 + i) * 2.2) * s;
        const lx = Math.cos(a) * orbR;
        const ly = -2 * s + Math.sin(a) * 4.2 * s + Math.sin(animTime * 3 + i) * 2 * s;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(a + Math.PI / 4 + Math.sin(animTime * 4 + i));
        ctx.fillStyle = i % 2 === 0 ? '#51cf66' : '#a9e34b';
        ctx.beginPath();
        ctx.ellipse(0, 0, Math.max(2, s * 1.4), Math.max(1, s * 0.65), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-s * 0.2, -s * 0.2, Math.ceil(s * 0.4), Math.ceil(s * 0.4));
        ctx.restore();
      }

      // Hawk-Eye Aim Crosshair Glint
      const glintProg = (animTime * 2.2) % 1;
      if (glintProg < 0.4) {
        ctx.save();
        ctx.translate(-5 * s, -6 * s);
        ctx.strokeStyle = '#a9e34b';
        ctx.lineWidth = Math.max(1, s * 0.4);
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(3, s * 2), 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-s * 0.35, -s * 0.35, Math.ceil(s * 0.7), Math.ceil(s * 0.7));
        ctx.restore();
      }
    } else if (heroId === 'thief') {
      // 3. Thief: 3 Orbiting Shadow Daggers with Venom Tips & Phantom Blink
      for (let i = 0; i < 3; i++) {
        const a = animTime * 4.2 + (i * Math.PI * 2) / 3;
        const dx = Math.cos(a) * 12 * s;
        const dy = -1 * s + Math.sin(a) * 4.5 * s;
        ctx.save();
        ctx.translate(dx, dy);
        ctx.rotate(a + Math.PI / 2);
        // Shadow Dagger Body
        ctx.fillStyle = '#1c1917';
        ctx.beginPath();
        ctx.moveTo(0, -2.4 * s);
        ctx.lineTo(1.1 * s, 1.8 * s);
        ctx.lineTo(-1.1 * s, 1.8 * s);
        ctx.closePath();
        ctx.fill();
        // Glowing Venom Tip
        ctx.fillStyle = '#20c997';
        ctx.fillRect(-s * 0.35, -2.2 * s, Math.ceil(s * 0.7), Math.ceil(1.2 * s));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-s * 0.2, -1.8 * s, Math.ceil(s * 0.4), Math.ceil(0.6 * s));
        ctx.restore();
      }

      // Phantom Shadow Blink Flicker
      if (Math.sin(animTime * 5.2) > 0.88) {
        ctx.save();
        ctx.translate(Math.sin(animTime * 10) > 0 ? 4 * s : -4 * s, 0);
        ctx.fillStyle = 'rgba(121, 80, 242, 0.32)';
        ctx.beginPath();
        ctx.ellipse(0, -2 * s, 6 * s, 10 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (heroId === 'wizard') {
      // 4. Wizard: 4 Orbiting Elemental Spheres + Crackling Arcane Lightning
      const staffX = -7 * s;
      const staffY = -7 * s;
      const eleColors = ['#3bc9db', '#b197fc', '#ffe066', '#ff922b'];
      for (let i = 0; i < 4; i++) {
        const a = animTime * 3.4 + (i * Math.PI * 2) / 4;
        const ox = staffX + Math.cos(a) * 6.5 * s;
        const oy = staffY + Math.sin(a) * 4.2 * s;

        // Micro-lightning arc snapping to staff head
        ctx.strokeStyle = eleColors[i];
        ctx.lineWidth = Math.max(1, s * 0.35);
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        const midX = (ox + staffX) / 2 + Math.sin(animTime * 12 + i) * 1.5 * s;
        const midY = (oy + staffY) / 2 + Math.cos(animTime * 12 + i) * 1.5 * s;
        ctx.lineTo(midX, midY);
        ctx.lineTo(staffX, staffY);
        ctx.stroke();

        // Elemental Sphere
        ctx.fillStyle = eleColors[i];
        ctx.beginPath();
        ctx.arc(ox, oy, Math.max(2, s * 1.1), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(ox - s * 0.3), Math.round(oy - s * 0.3), Math.ceil(s * 0.6), Math.ceil(s * 0.6));
      }
    } else if (heroId === 'paladin') {
      // 5. Paladin: 3 Floating Sacred Golden Warhammers & Shields + Blessing Crosslets
      for (let i = 0; i < 3; i++) {
        const a = animTime * 2.2 + (i * Math.PI * 2) / 3;
        const rx = Math.cos(a) * 12 * s;
        const ry = -2 * s + Math.sin(a) * 4.5 * s;
        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(animTime * 3);
        if (i % 2 === 0) {
          // Sacred Golden Warhammer
          ctx.fillStyle = '#8d5524';
          ctx.fillRect(-s * 0.35, -s * 0.5, Math.ceil(s * 0.7), Math.ceil(3.2 * s));
          ctx.fillStyle = '#ffd43b';
          ctx.fillRect(-s * 1.4, -s * 1.6, Math.ceil(2.8 * s), Math.ceil(1.6 * s));
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-s * 0.8, -s * 1.2, Math.ceil(1.6 * s), Math.ceil(0.8 * s));
        } else {
          // Sacred Golden Kite Shield
          ctx.fillStyle = '#ffd43b';
          ctx.beginPath();
          ctx.moveTo(-s * 1.2, -s * 1.4);
          ctx.lineTo(s * 1.2, -s * 1.4);
          ctx.lineTo(s * 0.9, s * 0.8);
          ctx.lineTo(0, s * 1.8);
          ctx.lineTo(-s * 0.9, s * 0.8);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#1971c2';
          ctx.fillRect(-s * 0.5, -s * 0.8, Math.ceil(s * 1.0), Math.ceil(1.6 * s));
        }
        ctx.restore();
      }

      // Ascending Holy Blessing Crosslet Sparks
      for (let i = 0; i < 4; i++) {
        const prog = (animTime * 1.2 + i * 0.28) % 1;
        const px = Math.sin(animTime * 2 + i * 1.5) * (7 + i * 2) * s;
        const py = 6 * s - prog * 24 * s;
        const pAlpha = Math.sin(prog * Math.PI);
        ctx.fillStyle = '#ffd43b';
        ctx.globalAlpha = Math.max(0, pAlpha * 0.75);
        ctx.fillRect(Math.round(px - s * 0.35), Math.round(py - s * 0.35), Math.ceil(s * 0.7), Math.ceil(s * 0.7));
      }
    } else if (heroId === 'celestial_god') {
      // 6. Celestial God: 6 Orbiting Stellar Diamonds on Dual Planes + Drifting Seraph Feathers
      for (let plane = 0; plane < 2; plane++) {
        const tilt = plane === 0 ? 0.35 : -0.35;
        const speed = plane === 0 ? 2.8 : -2.5;
        for (let i = 0; i < 3; i++) {
          const a = animTime * speed + (i * Math.PI * 2) / 3;
          const cosA = Math.cos(a);
          const sinA = Math.sin(a);
          const rawX = cosA * 12.5 * s;
          const rawY = sinA * 5.2 * s;
          // Apply plane tilt rotation
          const gx = rawX * Math.cos(tilt) - rawY * Math.sin(tilt);
          const gy = -2 * s + rawX * Math.sin(tilt) + rawY * Math.cos(tilt);

          ctx.save();
          ctx.translate(gx, gy);
          // Faceted Diamond Gem
          ctx.fillStyle = '#74c0fc';
          ctx.beginPath();
          ctx.moveTo(0, -1.8 * s);
          ctx.lineTo(1.4 * s, 0);
          ctx.lineTo(0, 1.8 * s);
          ctx.lineTo(-1.4 * s, 0);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-s * 0.45, -s * 0.45, Math.ceil(s * 0.9), Math.ceil(s * 0.9));
          ctx.restore();
        }
      }

      // Drifting Luminous Archangel Feathers
      for (let i = 0; i < 3; i++) {
        const prog = (animTime * 0.7 + i * 0.33) % 1;
        const fx = Math.sin(animTime * 2.8 + i * 2) * (8 + i * 2.5) * s;
        const fy = -18 * s + prog * 28 * s;
        const fAlpha = Math.sin(prog * Math.PI);
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(Math.sin(animTime * 3 + i) * 0.5);
        ctx.fillStyle = '#ffd43b';
        ctx.globalAlpha = Math.max(0, fAlpha * 0.8);
        ctx.beginPath();
        ctx.ellipse(0, 0, Math.max(2, s * 1.6), Math.max(1, s * 0.6), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-s * 0.2, -s * 0.2, Math.ceil(s * 0.4), Math.ceil(s * 0.4));
        ctx.restore();
      }
    } else if (heroId === 'abyss_sovereign') {
      // 7. Abyss Sovereign: 4 Orbiting Shadow-Black & Blood-Red Crests + Crimson Lightning
      const skullPrimary = '#ff1833';
      const skullAccent = '#8f0a1c';
      for (let i = 0; i < 4; i++) {
        const a = animTime * 3.1 + (i * Math.PI * 2) / 4;
        const sx = Math.cos(a) * 13 * s;
        const sy = -2 * s + Math.sin(a) * 5 * s;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.fillStyle = '#070102';
        ctx.beginPath();
        ctx.arc(0, -0.4 * s, Math.max(2.6, s * 1.85), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = skullPrimary;
        ctx.beginPath();
        ctx.arc(0, -0.4 * s, Math.max(2, s * 1.4), 0, Math.PI * 2);
        ctx.fill();
        // Dark hollow eye slits
        ctx.fillStyle = '#090204';
        ctx.fillRect(-s * 0.75, -s * 0.75, Math.ceil(s * 0.55), Math.ceil(s * 0.45));
        ctx.fillRect(s * 0.2, -s * 0.75, Math.ceil(s * 0.55), Math.ceil(s * 0.45));
        // Blood Flame Tail
        ctx.fillStyle = skullAccent;
        ctx.fillRect(-s * 0.35, s * 0.55, Math.ceil(s * 0.7), Math.ceil(s * 1.1));
        ctx.restore();

        if (i % 2 === 0) {
          ctx.strokeStyle = skullPrimary;
          ctx.lineWidth = Math.max(1.2, s * 0.42);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx * 0.5 + Math.sin(animTime * 15 + i) * 2 * s, sy * 0.5);
          ctx.lineTo(0, -4 * s);
          ctx.stroke();
        }
      }
    } else if (heroId === 'eclipse_valkyrie') {
      const isEc = valkyrieForm === 'eclipse';
      for (let i = 0; i < 4; i++) {
        const a = animTime * (isEc ? 4.0 : 2.6) + (i * Math.PI * 2) / 4;
        const sx = Math.cos(a) * 12.2 * s;
        const sy = -2 * s + Math.sin(a) * 4.5 * s;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillStyle = isEc ? (i % 2 === 0 ? '#c084fc' : '#ff2a4b') : i % 2 === 0 ? '#ffd43b' : '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(0, -2.2 * s);
        ctx.lineTo(1.2 * s, 0);
        ctx.lineTo(0, 2.2 * s);
        ctx.lineTo(-1.2 * s, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-0.35 * s, -0.35 * s, Math.ceil(0.7 * s), Math.ceil(0.7 * s));
        ctx.restore();
      }
    }
  }

  ctx.restore();
}

export function drawEquippedWingSprite(
  ctx: CanvasRenderingContext2D,
  wingOrId: WingConfig | string | undefined,
  cx: number,
  cy: number,
  scale = 1,
  animTime = 0,
  flipX = 1
) {
  const wing = typeof wingOrId === 'string' ? getWingById(wingOrId) : wingOrId || null;
  if (!wing) return;
  const flap = Math.sin(animTime * 6.5) * 0.24;
  const span = wing.span * scale;
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  if (flipX < 0) ctx.scale(-1, 1);

  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.rotate(-0.18 + flap);
    // Glow aura behind wing
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = wing.glowColor;
    ctx.beginPath();
    ctx.moveTo(0, -6 * scale);
    ctx.lineTo(span * 1.12, -span * 0.52);
    ctx.lineTo(span * 0.92, span * 0.25);
    ctx.lineTo(0, 10 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // Main pixel-styled wing silhouette by wing.style
    ctx.fillStyle = '#090b0a';
    ctx.beginPath();
    ctx.moveTo(0, -5 * scale);
    ctx.lineTo(span * 1.04, -span * 0.48);
    ctx.lineTo(span * 0.82, -span * 0.14);
    ctx.lineTo(span * 0.96, span * 0.05);
    ctx.lineTo(span * 0.62, span * 0.22);
    ctx.lineTo(0, 8 * scale);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = wing.primaryColor;
    ctx.beginPath();
    ctx.moveTo(1 * scale, -3 * scale);
    ctx.lineTo(span * 0.95, -span * 0.42);
    ctx.lineTo(span * 0.72, -span * 0.12);
    ctx.lineTo(span * 0.86, span * 0.04);
    ctx.lineTo(span * 0.54, span * 0.18);
    ctx.lineTo(1 * scale, 6 * scale);
    ctx.closePath();
    ctx.fill();

    // Inner accent tips / feather bars / crystal ridges
    ctx.fillStyle = wing.secondaryColor;
    if (wing.style === 'crystal' || wing.style === 'cyber') {
      ctx.fillRect(Math.round(span * 0.22), Math.round(-span * 0.16), Math.round(span * 0.58), Math.max(2, Math.round(3.5 * scale)));
      ctx.fillRect(Math.round(span * 0.18), Math.round(-span * 0.02), Math.round(span * 0.48), Math.max(2, Math.round(3 * scale)));
    } else if (wing.style === 'divine' || wing.style === 'void') {
      ctx.beginPath();
      ctx.moveTo(2 * scale, -2 * scale);
      ctx.lineTo(span * 0.8, -span * 0.3);
      ctx.lineTo(span * 0.48, span * 0.08);
      ctx.closePath();
      ctx.fill();
    } else {
      for (let f = 0; f < 3; f++) {
        ctx.fillRect(
          Math.round(span * (0.28 + f * 0.2)),
          Math.round(-span * (0.22 - f * 0.08)),
          Math.round(span * 0.26),
          Math.max(2, Math.round(3 * scale))
        );
      }
    }
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Vẽ các anh hùng nam giáp chiến toàn thân 4 hướng & Chúa Tể Hắc Ám 2 mắt đỏ
 */
export function drawHeroSprite(
  ctx: CanvasRenderingContext2D,
  heroId: HeroId,
  cx: number,
  cy: number,
  scale: number,
  bobOffset: number,
  facingX: number,
  inVehicle = false,
  animTime = 0,
  stars = 0,
  dir: FacingDir = facingX < 0 ? 'left' : 'right',
  darkWings = false,
  darkAura = false,
  armorId: BossArmorId = 'none',
  heroForgeLv = 0,
  skinId = 'default',
  equippedHeroArmorPieces?: Partial<Record<HeroArmorPieceSlot, boolean>>,
  phase2Active = false,
  valkyrieForm: 'solar' | 'eclipse' = 'solar'
) {
  const skinCfg = getHeroSkinById(skinId);
  const s = Math.max(1.45, heroId === 'abyss_sovereign' ? scale * 1.08 : scale);
  const ox = Math.round(cx);
  const oy = Math.round(cy + bobOffset);
  const outline = '#090b0a';

  // Side view (18x22)
  const sideGrid: Record<HeroId, string[]> = {
    warrior: [
      '......BBBBBB......',
      '.....BRRHHHRB.....',
      '....BRRRRRRRRB....',
      '....BMMMMMMMMB....',
      '...BMMWWWWWWMMB...',
      '...BMMSSSSSSMMB...',
      '..BMMBSSSSSSBMMB..',
      '..BMMBSSSSSSBMMB..',
      '...BBBsSSSSsBBB...',
      '.BBBBMMMMMMMMBBBB.',
      'rBMWWBMMYYMMBWWBMr',
      'rBMMMbmMMMMmbMMBMr',
      'rBmmMBNYYYYNBmmBMr',
      '.BSSBDDDDDDDDBSSB.',
      '..BBBMMmmmmMMBBB..',
      '....BMMMBBMMMB....',
      '....BmmmBBmmmB....',
      '....BKKKBBKKKB....',
      '...BKKKKBBKKKKB...',
      '...BWWWWBBWWWWB...',
      '...BmmmmBBmmmmB...',
      '....BBBBBBBBBB....',
    ],
    ranger: [
      '..MM...BBBBBB.....',
      '..MYB.BGGGGGGGB...',
      '...BBBGMMYYMMGGB..',
      '..BGGGGNNNNNNGGGB.',
      '..BGGMBBNNNNBBMGGB',
      '..BGBNSSSSSSSNBGB.',
      '..BGBBSSSSSSSSBGB.',
      '...BGBsSSSSSSsBGB.',
      '.BBBBGGGGGGGGGBBBB',
      'gBGMMBGNYYYYNGBmGg',
      'gBGGGBGYYYYYYGBGGg',
      'gBmmGBDDDDDDDDBmGg',
      '.BSSBggggggggBSSB.',
      '..BBBMMmmmmMMBBB..',
      '....BMMMBBMMMB....',
      '....BmmmBBmmmB....',
      '....BKKKBBKKKB....',
      '...BKKKKBBKKKKB...',
      '...BMMMMBBMMMMB...',
      '...BNNNNBBNNNNB...',
      '...BnnnnBBnnnnB...',
      '....BBBBBBBBBB....',
    ],
    thief: [
      '.....BBBBBBBB.....',
      '....BPPPPPPPPB....',
      '...BPPvvvvvvPPB...',
      '...BPPPPPPPPPPB...',
      '..BPPBddddddBPPB..',
      '..BPPBSSSSSSBPPB..',
      '..BPPBSSSSSSBPPB..',
      '..BRRBsSSSSsBRRB..',
      '.BBBBDDDDDDDDBBBB.',
      'dBMMBDCCYYYYCCDBMd',
      'dBmmBDDDMMMMDDDBmd',
      'dBSSBNNYYYYYYNNBSd',
      '.BBBBddddddddBBBB.',
      '..BBBKKmmmmKKBBB..',
      '....BdddBBdddB....',
      '....BKKKBBKKKB....',
      '....BdddBBdddB....',
      '...BKKKKBBKKKKB...',
      '...BMMMMBBMMMMB...',
      '...BmmmmBBmmmmB...',
      '...BddddBBddddB...',
      '....BBBBBBBBBB....',
    ],
    wizard: [
      '......BBBBBB......',
      '.....BPPvvPPB.....',
      '....BPPCCWWPPB....',
      '....BPPPPPPPPB....',
      '..BBBBYYYYYYBBBB..',
      '.BPPPPSSSSSSPPPPB.',
      '..BBBBSSSSSSBBBB..',
      '...BBsSSSSSSsBB...',
      '...BBSSWWWWWWBB...',
      '..BBBPPCCCCCCPBBB.',
      '.BPPBPPYYYYYYPPBPP',
      '.BWWBPPYYWWYYPPBWW',
      '..BBBPPPPPPPPPPBBB',
      '.BSSBPPPPYYYYPPPBB',
      '...BPPPPPPPPPPPPB.',
      '...BppppYYYYppppB.',
      '...BppppppppppppB.',
      '....BpppBBBBpppB..',
      '...BKKKKB..BKKKKB.',
      '...BYYYYB..BYYYYB.',
      '....BBBB....BBBB..',
      '..................',
    ],
    paladin: [
      '......BBBBBB......',
      '.....BYYWWYYB.....',
      '....BYYMMMMYYB....',
      '...BMMWWWWWWMMB...',
      '..BMMBYYYYYYBMMB..',
      '..BMWBSSSSSSBMMB..',
      '..BMWBSSSSSSBMMB..',
      '..BMMBsSSSSsBMMB..',
      '...BBBBBBBBBBBB...',
      '.BBBBMMMMMMMMBBBB.',
      'pBYYBMMWWWWMMBYYBp',
      'pBMMBMWYYYYWMBMMBp',
      'pBMMBMMYYYYMMBMMBp',
      '.BSSBMMYYYYMMBSSB.',
      '..BBBPPYYYYPPBBB..',
      '....BMMMBBMMMB....',
      '....BYYMBBMYYB....',
      '....BKKKBBKKKB....',
      '...BMMMMBBMMMMB...',
      '...BYYYYBBYYYYB...',
      '...BmmmmBBmmmmB...',
      '....BBBBBBBBBB....',
    ],
    celestial_god: [
      '.....B111111B.....',
      '.....BYYYYYYB.....',
      '.WW..BYYCCYYB..WW.',
      '.WBBBBYYWWYYBBBBW.',
      '..BYYYYWWWWYYYYB..',
      '..BYYYSSSSSSYYYB..',
      '..BYYBSSSSSSBYYB..',
      '..BYYWsSSSSsWYYB..',
      '...BBBBBBBBBBBB...',
      '.BBBBWWWWWWWWBBBB.',
      'cBYYWBYWCCCCWYBWYc',
      'cBWWYBYWCCCCWYBYWc',
      'cBWWWBYWWWWWBYWWWc',
      '.BSSBWYYYYYYWWSSB.',
      '..BBBWWYCCYWWBBB..',
      '....BWWWBBWWWB....',
      '....BYYYBBYYYB....',
      '....BKKKBBKKKB....',
      '...BKKKKBBKKKKB...',
      '...BWWWWBBWWWWB...',
      '...BYYYYBBYYYYB...',
      '....BBBBBBBBBB....',
    ],
    abyss_sovereign: [
      '.BH............HB.',
      '..BRB.BMMMMB.BRB..',
      '..BDRBBDHHDBBRDB..',
      '...BMBDMKKMDBMB...',
      '..BMDMDDDDDDMDMB..',
      '..BDMBDKddKDBMDB..',
      '..BMBDKddddKDMDB..',
      '...BBDMDDDDMDBB...',
      '.BBMMDDDDDDDDMMBB.',
      'rBHRMBmKRRKmBMRHBr',
      'rBMMMBdRWWWRdBMMBr',
      'rBMDmBKRRRRKBmDMBr',
      '.BMMBDRYYYYRDBMMB.',
      '..BBBMMdDDdMMBBB..',
      '...BMDMKBBKMDMB...',
      '...BmDdmBBmdDmB...',
      '...BMDMKBBKMDMB...',
      '...BDRDKBBKDRDB...',
      '...BMDMKBBKMDMB...',
      '...BHRRMBBMRRHB...',
      '...BKKKKBBKKKKB...',
      '....BBBBBBBBBB....',
    ],
    eclipse_valkyrie: [
      '..BY...BBBB...YB..',
      '...BY.BYYYYB.YB...',
      '...BWBYYCCYYBWB...',
      '....BYYWWWWYYB....',
      '..BYYBSSSSSSBYYB..',
      '..BYWBSSSSSSBWYB..',
      '..BYYBSSSSSSBYYB..',
      '...BBBsSSSSsBBB...',
      '.BBBBCCCCCCCCBBBB.',
      'yBYYWBPPWWPPBWYYBy',
      'yBWWYBPYYYYPBYYWBy',
      'yBMMMBPYCCYPBMMMBY',
      '.BSSBDDDDDDDDBSSB.',
      '..BBBPPYYYYPPBBB..',
      '....BMMMBBMMMB....',
      '....BYYMBBMYYB....',
      '....BKKKBBKKKB....',
      '...BPPPPBBPPPPB...',
      '...BYYYYBBYYYYB...',
      '...BmmmmBBmmmmB...',
      '....BBBBBBBBBB....',
      '..................',
    ],
  };

  // Front view (facing toward player = 'down', 18x22)
  const frontGrid: Record<HeroId, string[]> = {
    warrior: [
      '......BBBBBB......',
      '.....BRRHHHRB.....',
      '....BRRRRRRRRB....',
      '....BMMMMMMMMB....',
      '...BMMWWWWWWMMB...',
      '...BMMSSSSSSMMB...',
      '..BMMBSSSSSSBMMB..',
      '..BMMBSSSSSSBMMB..',
      '...BBBsSSSSsBBB...',
      '.BBBBMMMMMMMMBBBB.',
      'rBMWWBMMYYMMBWWBMr',
      'rBMMMbmMMMMmbMMBMr',
      'rBmmMBNYYYYNBmmBMr',
      '.BSSBDDDDDDDDBSSB.',
      '..BBBMMmmmmMMBBB..',
      '....BMMMBBMMMB....',
      '....BmmmBBmmmB....',
      '....BKKKBBKKKB....',
      '...BKKKKBBKKKKB...',
      '...BWWWWBBWWWWB...',
      '...BmmmmBBmmmmB...',
      '....BBBBBBBBBB....',
    ],
    ranger: [
      '.....BBBBBBBB.....',
      '....BGGGGGGGGB....',
      '...BGGMMYYMMGGB...',
      '..BGGGGNNNNNNGGGB.',
      '..BGGMBBNNNNBBMGGB',
      '..BGBNSSSSSSSNBGB.',
      '..BGBBSSSSSSSSBGB.',
      '...BGBsSSSSSSsBGB.',
      '....BBBNNNNNNBBB..',
      '.BBBBGGGGGGGGBBBB.',
      'gBGMMBGNYYYYNGBmGg',
      'gBGGGBGYYYYYYGBGGg',
      'gBmmGBDDDDDDDDBmGg',
      '.BSSBggggggggBSSB.',
      '..BBBMMmmmmMMBBB..',
      '....BMMMBBMMMB....',
      '....BmmmBBmmmB....',
      '....BKKKBBKKKB....',
      '...BKKKKBBKKKKB...',
      '...BMMMMBBMMMMB...',
      '...BnnnnBBnnnnB...',
      '....BBBBBBBBBB....',
    ],
    thief: [
      '.....BBBBBBBB.....',
      '....BPPPPPPPPB....',
      '...BPPvvvvvvPPB...',
      '...BPPPPPPPPPPB...',
      '..BPPBddddddBPPB..',
      '..BPPBSSSSSSBPPB..',
      '..BPPBSSSSSSBPPB..',
      '..BRRBsSSSSsBRRB..',
      '.BBBBDDDDDDDDBBBB.',
      'dBMMBDCCYYYYCCDBMd',
      'dBmmBDDDMMMMDDDBmd',
      'dBSSBNNYYYYYYNNBSd',
      '.BBBBddddddddBBBB.',
      '..BBBKKmmmmKKBBB..',
      '....BdddBBdddB....',
      '....BKKKBBKKKB....',
      '....BdddBBdddB....',
      '...BKKKKBBKKKKB...',
      '...BMMMMBBMMMMB...',
      '...BmmmmBBmmmmB...',
      '...BddddBBddddB...',
      '....BBBBBBBBBB....',
    ],
    wizard: [
      '......BBBBBB......',
      '.....BPPvvPPB.....',
      '....BPPCCWWPPB....',
      '....BPPPPPPPPB....',
      '..BBBBYYYYYYBBBB..',
      '.BPPPPSSSSSSPPPPB.',
      '..BBBBSSSSSSBBBB..',
      '...BBsSSSSSSsBB...',
      '...BBSWWWWWWWSB...',
      '..BBBPPCCCCCCPBBB.',
      '.BPPBPPYYYYYYPPBPP',
      '.BWWBPPYYWWYYPPBWW',
      '..BBBPPPPPPPPPPBBB',
      '.BSSBPPPPYYYYPPPBB',
      '...BPPPPPPPPPPPPB.',
      '...BppppYYYYppppB.',
      '...BppppppppppppB.',
      '....BpppBBBBpppB..',
      '...BKKKKB..BKKKKB.',
      '...BYYYYB..BYYYYB.',
      '....BBBB....BBBB..',
      '..................',
    ],
    paladin: [
      '......BBBBBB......',
      '.....BYYWWYYB.....',
      '....BYYMMMMYYB....',
      '...BMMWWWWWWMMB...',
      '..BMMBYYYYYYBMMB..',
      '..BMMBSSSSSSBMMB..',
      '..BMMBSSSSSSBMMB..',
      '..BMMBsSSSSsBMMB..',
      '...BBBWSSSSWBBB...',
      '.BBBBMMMMMMMMBBBB.',
      'pBYYBMMWWWWMMBYYBp',
      'pBMMBMWYYYYWMBMMBp',
      'pBMMBMMYYYYMMBMMBp',
      '.BSSBMMYYYYMMBSSB.',
      '..BBBPPYYYYPPBBB..',
      '....BMMMBBMMMB....',
      '....BYYMBBMYYB....',
      '....BKKKBBKKKB....',
      '...BMMMMBBMMMMB...',
      '...BYYYYBBYYYYB...',
      '...BmmmmBBmmmmB...',
      '....BBBBBBBBBB....',
    ],
    celestial_god: [
      '.....B111111B.....',
      '.....BYYYYYYB.....',
      '.WW..BYYCCYYB..WW.',
      '.WBBBBYYWWYYBBBBW.',
      '..BYYYYWWWWYYYYB..',
      '..BYYYSSSSSSYYYB..',
      '..BYYWSSSSSSWYYB..',
      '..BYYWsSSSSsWYYB..',
      '...BBBWSSSSWBBB...',
      '.BBBBWWWWWWWWBBBB.',
      'cBYYYBYWCCCCWYBYYc',
      'cBWWYBYWCCCCWYBYWc',
      'cBWWWBYWWWWWBYWWWc',
      '.BSSBWYYYYYYWWSSB.',
      '..BBBWWYCCYWWBBB..',
      '....BWWWBBWWWB....',
      '....BYYYBBYYYB....',
      '....BKKKBBKKKB....',
      '...BKKKKBBKKKKB...',
      '...BWWWWBBWWWWB...',
      '...BYYYYBBYYYYB...',
      '....BBBBBBBBBB....',
    ],
    abyss_sovereign: [
      '.BH............HB.',
      '..BRB.BMHHMB.BRB..',
      '..BDRBBDYYDBBRDB..',
      '...BMBDMKKMDBMB...',
      '..BMDMDDDDDDMDMB..',
      '..BDMBDKddKDBMDB..',
      '..BMBDKddddKDMDB..',
      '...BBDMDDDDMDBB...',
      '.BBMMDDDDDDDDMMBB.',
      'rBHRMBmKRRKmBMRHBr',
      'rBMMMBdRWWWRdBMMBr',
      'rBMDmBKRRRRKBmDMBr',
      '.BMMBDRYYYYRDBMMB.',
      '..BBBMMdRRdMMBBB..',
      '...BMDMKBBKMDMB...',
      '...BmDdmBBmdDmB...',
      '...BMDMKBBKMDMB...',
      '...BDRDKBBKDRDB...',
      '...BMDMKBBKMDMB...',
      '...BHRRMBBMRRHB...',
      '...BKKKKBBKKKKB...',
      '....BBBBBBBBBB....',
    ],
    eclipse_valkyrie: [
      '..BY...BBBB...YB..',
      '...BY.BYYYYB.YB...',
      '...BWBYYCCYYBWB...',
      '....BYYWWWWYYB....',
      '..BYYBSSSSSSBYYB..',
      '..BYWBSSSSSSBWYB..',
      '..BYYBSSSSSSBYYB..',
      '...BBBsSSSSsBBB...',
      '.BBBBCCCCCCCCBBBB.',
      'yBYYWBPPWWPPBWYYBy',
      'yBWWYBPYYYYPBYYWBy',
      'yBMMMBPYCCYPBMMMBY',
      '.BSSBDDDDDDDDBSSB.',
      '..BBBPPYYYYPPBBB..',
      '....BMMMBBMMMB....',
      '....BYYMBBMYYB....',
      '....BKKKBBKKKB....',
      '...BPPPPBBPPPPB...',
      '...BYYYYBBYYYYB...',
      '...BmmmmBBmmmmB...',
      '....BBBBBBBBBB....',
      '..................',
    ],
  };

  // Back view (facing away from player = 'up', 18x22 - no eyes, back hood/plume/quiver/cape)
  const backGrid: Record<HeroId, string[]> = {
    warrior: [
      '......BBBBBB......',
      '.....BRRHHHRB.....',
      '....BRRRRRRRRB....',
      '....BMMMMMMMMB....',
      '...BMMMMMMMMMMB...',
      '...BMmmmmmmmmMB...',
      '...BMMMMMMMMMMB...',
      '...BmmMMMMMMmmB...',
      '....BBBBBBBBBB....',
      '.BBBBMMMMMMMMBBBB.',
      'rBMMMBrrRRRRrrBMMr',
      'rBmmMBRRRRRRRRbmMr',
      'rBmmMBRRYYYYRRbmMr',
      '.BSSBrrrrrrrrBSSB.',
      '..BBBrrrBBrrrBBB..',
      '....BMMMBBMMMB....',
      '....BmmmBBmmmB....',
      '....BKKKBBKKKB....',
      '...BKKKKBBKKKKB...',
      '...BWWWWBBWWWWB...',
      '...BmmmmBBmmmmB...',
      '....BBBBBBBBBB....',
    ],
    ranger: [
      '.....BBBBBBBB.....',
      '....BGGGGGGGGB....',
      '...BGGMMYYMMGGB...',
      '...BGGGGGGGGGGB...',
      '...BGGGGGGGGGGB...',
      '...BGggggggggGB...',
      '...BGGGGGGGGGGB...',
      '....BBGGGGGGGBB...',
      '....BNNWWNNNNB....',
      '.BBBBGNWNNNNGBBBB.',
      'gBMMGBNNWWWWNGMMGg',
      'gBmmGBNNNNNNNGmmmG',
      'gBmmGBDDDDDDDDBmmG',
      '.BSSBggggggggBSSB.',
      '..BBBMMmmmmMMBBB..',
      '....BMMMBBMMMB....',
      '....BmmmBBmmmB....',
      '....BKKKBBKKKB....',
      '...BKKKKBBKKKKB...',
      '...BMMMMBBMMMMB...',
      '...BnnnnBBnnnnB...',
      '....BBBBBBBBBB....',
    ],
    thief: [
      '.....BBBBBBBB.....',
      '....BPPPPPPPPB....',
      '...BPPvvvvvvPPB...',
      '...BPPPPPPPPPPB...',
      '...BPPppppppPPB...',
      '...BPPPPPPPPPPB...',
      '...BPPppppppPPB...',
      '..RRBRRRRRRRRBRR..',
      '.BBBBDDDDDDDDBBBB.',
      'dBMMBddddddddBMMBd',
      'dBmmBddCCCCddBmmBd',
      'dBSSBddddddddBSSBd',
      '.BBBBddddddddBBBB.',
      '..BBBKKmmmmKKBBB..',
      '....BdddBBdddB....',
      '....BKKKBBKKKB....',
      '....BdddBBdddB....',
      '...BKKKKBBKKKKB...',
      '...BMMMMBBMMMMB...',
      '...BmmmmBBmmmmB...',
      '...BddddBBddddB...',
      '....BBBBBBBBBB....',
    ],
    wizard: [
      '......BBBBBB......',
      '.....BPPvvPPB.....',
      '....BPPPPPPPPB....',
      '....BPPppppPPB....',
      '..BBBBYYYYYYBBBB..',
      '.BPPPPBBBBBBPPPPB.',
      '..BBBBppppppBBBB..',
      '...BPPPPPPPPPPB...',
      '...BPPppppppPPB...',
      '..BBBPPPPPPPPBBBB.',
      '.BPPBPPppppppPPBPP',
      '.BWWBPPYYYYYYPPBWW',
      '..BBBPPPPPPPPPPBBB',
      '.BSSBPPPPppppPPBBB',
      '...BPPPPPPPPPPPPB.',
      '...BppppppppppppB.',
      '...BppppppppppppB.',
      '....BpppBBBBpppB..',
      '...BKKKKB..BKKKKB.',
      '...BYYYYB..BYYYYB.',
      '....BBBB....BBBB..',
      '..................',
    ],
    paladin: [
      '......BBBBBB......',
      '.....BYYWWYYB.....',
      '....BYYMMMMYYB....',
      '...BMMWWWWWWMMB...',
      '..BMMMMMMMMMMMMB..',
      '..BMmmmmmmmmmmMB..',
      '..BMMMMMMMMMMMMB..',
      '...BBBBBBBBBBBB...',
      '....BPPPPPPPPB....',
      '.BBBBPPPPPPPPBBBB.',
      'pBYYBPWWWWWWPBYYBp',
      'pBMMBPPYYYYPPBMMBp',
      'pBMMBPPYYYYPPBMMBp',
      '.BSSBPPPPPPPPBSSB.',
      '..BBBMMMPPMMMBBB..',
      '....BMMMBBMMMB....',
      '....BYYMBBMYYB....',
      '....BKKKBBKKKB....',
      '...BMMMMBBMMMMB...',
      '...BYYYYBBYYYYB...',
      '...BmmmmBBmmmmB...',
      '....BBBBBBBBBB....',
    ],
    celestial_god: [
      '.....B111111B.....',
      '.....BYYYYYYB.....',
      '.WW..BYYYYYYB..WW.',
      '.WBBBBYYYYYYBBBBW.',
      '..BYYYYWWWWYYYYB..',
      '..BYYYWWWWWWYYYB..',
      '..BYYYYYYYYYYYYB..',
      '...BBYYYYYYYYBB...',
      '...BBBBBBBBBBBB...',
      '.BBBBWWWWWWWWBBBB.',
      'cBWWWBCCCCCCCCBWWc',
      'cBWWWBCCCCCCCCBWWc',
      'cBWWWBYWWWWWBYWWWc',
      '.BSSBWYYYYYYWWSSB.',
      '..BBBWWYCCYWWBBB..',
      '....BWWWBBWWWB....',
      '....BYYYBBYYYB....',
      '....BKKKBBKKKB....',
      '...BKKKKBBKKKKB...',
      '...BWWWWBBWWWWB...',
      '...BYYYYBBYYYYB...',
      '....BBBBBBBBBB....',
    ],
    abyss_sovereign: [
      '.BH............HB.',
      '..BRB.BMHHMB.BRB..',
      '..BDRBBDYYDBBRDB..',
      '...BMBDDDDDDBMB...',
      '..BMDMDDDDDDMDMB..',
      '..BDMBDmKKmDBMDB..',
      '..BMBDKDMMDKDMDB..',
      '...BBDMDDDDMDBB...',
      '.BBMMDDDDDDDDMMBB.',
      'rBHRMBmRRRRmBMRHBr',
      'rBMMMBdRWWWRdBMMBr',
      'rBMDmBDRYYRDBmDMBr',
      '.BMMBDrRRRRrDBMMB.',
      '..BBBrrBBBBrrBBB..',
      '...BMDMKBBKMDMB...',
      '...BmDdmBBmdDmB...',
      '...BMDMKBBKMDMB...',
      '...BDRDKBBKDRDB...',
      '...BMDMKBBKMDMB...',
      '...BHRRMBBMRRHB...',
      '...BKKKKBBKKKKB...',
      '....BBBBBBBBBB....',
    ],
    eclipse_valkyrie: [
      '..BY...BBBB...YB..',
      '...BY.BYYYYB.YB...',
      '...BWBYYYYYYBWB...',
      '....BYYYYYYYYB....',
      '..BYYBYYYYYYBYYB..',
      '..BYWBYYYYYYBWYB..',
      '..BYYBYYYYYYBYYB..',
      '...BBBBYYYYBBBB...',
      '.BBBBCCCCCCCCBBBB.',
      'yBYYWBPPPPPPBWYYBy',
      'yBWWYBPCCCCPBYYWBy',
      'yBMMMBPYWWYPBMMMBY',
      '.BSSBDDDDDDDDBSSB.',
      '..BBBPPYYYYPPBBB..',
      '....BMMMBBMMMB....',
      '....BYYMBBMYYB....',
      '....BKKKBBKKKB....',
      '...BPPPPBBPPPPB...',
      '...BYYYYBBYYYYB...',
      '...BmmmmBBmmmmB...',
      '....BBBBBBBBBB....',
      '..................',
    ],
  };

  const isEclipseActive = heroId === 'eclipse_valkyrie' && valkyrieForm === 'eclipse';
  const paletteMap: Record<string, string> = {
    B: outline,
    S: '#ffe6d1',
    s: '#f2bfa0',
    E: '#192231',
    F: '#ff922b',
    W: heroId === 'abyss_sovereign' ? '#ff2943' : isEclipseActive ? '#f0abfc' : '#f8f9fa',
    Y: heroId === 'abyss_sovereign' ? '#a80d22' : isEclipseActive ? '#c084fc' : '#ffd43b',
    y: heroId === 'abyss_sovereign' ? '#5c0512' : isEclipseActive ? '#7e22ce' : '#e69f00',
    R: heroId === 'abyss_sovereign' ? '#ff1833' : isEclipseActive ? '#ff2a4b' : '#e03131',
    H: heroId === 'abyss_sovereign' ? '#ff475e' : isEclipseActive ? '#ff6b6b' : '#ff6b6b',
    r: heroId === 'abyss_sovereign' ? '#590511' : isEclipseActive ? '#6b0718' : '#9c1c1c',
    G: '#37b24d',
    g: '#2b8a3e',
    L: '#8ce99a',
    P: heroId === 'thief' ? '#2d333f' : heroId === 'paladin' ? '#1864ab' : heroId === 'abyss_sovereign' ? '#1a0408' : isEclipseActive ? '#220b38' : heroId === 'eclipse_valkyrie' ? '#1e1b4b' : '#7950f2',
    p: heroId === 'thief' ? '#181c24' : heroId === 'paladin' ? '#0c3b6e' : heroId === 'abyss_sovereign' ? '#0c0204' : isEclipseActive ? '#0f041c' : '#5f3dc4',
    v: heroId === 'thief' ? '#ffd43b' : heroId === 'paladin' ? '#74c0fc' : heroId === 'abyss_sovereign' ? '#9e0b1f' : isEclipseActive ? '#ff2a4b' : '#b197fc',
    C: heroId === 'abyss_sovereign' ? '#ff1833' : isEclipseActive ? '#ff2a4b' : skinCfg ? skinCfg.auraColor : heroId === 'paladin' ? '#228be6' : heroId === 'celestial_god' ? '#3bc9db' : heroId === 'eclipse_valkyrie' ? '#38bdf8' : '#66d9e8',
    c: heroId === 'abyss_sovereign' ? '#8f0a1c' : isEclipseActive ? '#a855f7' : heroId === 'celestial_god' ? '#74c0fc' : '#22b8cf',
    M: heroId === 'abyss_sovereign' ? '#cc142b' : isEclipseActive ? '#581c87' : '#dee2e6',
    m: heroId === 'abyss_sovereign' ? '#700816' : isEclipseActive ? '#2e1065' : '#868e96',
    D: heroId === 'abyss_sovereign' ? '#36070f' : isEclipseActive ? '#180526' : '#495057',
    d: heroId === 'abyss_sovereign' ? '#1c0408' : '#2b3035',
    N: '#8d5524',
    n: '#5c3614',
    K: heroId === 'abyss_sovereign' ? '#0d0305' : '#1c2124',
    b: '#14171a',
    h: heroId === 'abyss_sovereign' ? '#ff1833' : isEclipseActive ? '#ff2a4b' : '#ffd43b',
    l: heroId === 'abyss_sovereign' ? '#ff475e' : isEclipseActive ? '#f0abfc' : '#fff9db',
    ...(isEclipseActive ? {} : skinCfg?.paletteOverrides || {}),
  };

  const heroThemeColors: Record<HeroId, { cape: string; capeDark: string; aura: string; wing: string }> = {
    warrior: { cape: '#e03131', capeDark: '#8a1414', aura: '#ff8787', wing: '#ffd43b' },
    ranger: { cape: '#2f9e44', capeDark: '#1b5e20', aura: '#69db7c', wing: '#a9e34b' },
    thief: { cape: '#9c1c1c', capeDark: '#181c24', aura: '#ffd43b', wing: '#adb5bd' },
    wizard: { cape: '#7950f2', capeDark: '#3c1e91', aura: '#66d9e8', wing: '#e599f7' },
    paladin: { cape: '#1971c2', capeDark: '#0b396b', aura: '#74c0fc', wing: '#ffd43b' },
    celestial_god: { cape: '#ffffff', capeDark: '#3bc9db', aura: '#ffd43b', wing: '#ffffff' },
    abyss_sovereign: { cape: '#7a0616', capeDark: '#0a0203', aura: '#ff1833', wing: '#36070f' },
    eclipse_valkyrie: isEclipseActive
      ? { cape: '#7e22ce', capeDark: '#1b0529', aura: '#ff2a4b', wing: '#c084fc' }
      : { cape: '#f59f00', capeDark: '#1e1b4b', aura: '#38bdf8', wing: '#ffd43b' },
  };
  const baseTheme = heroThemeColors[heroId] || heroThemeColors.warrior;
  const theme = skinCfg
    ? {
        cape: skinCfg.capeColor,
        capeDark: skinCfg.capeDarkColor,
        aura: skinCfg.auraColor,
        wing: skinCfg.wingColor,
      }
    : baseTheme;

  const isVertical = dir === 'down' || dir === 'up';
  const activeGrid =
    dir === 'down'
      ? frontGrid[heroId] || frontGrid.wizard
      : dir === 'up'
      ? backGrid[heroId] || backGrid.wizard
      : sideGrid[heroId] || sideGrid.wizard;
  const rows = inVehicle ? activeGrid.slice(0, 15) : activeGrid;
  const h = rows.length;
  const w = rows[0].length;
  const startX = -Math.floor((w * s) / 2);
  const startY = -Math.floor((h * s) / 2);
  const pxSize = Math.ceil(s);

  const drawWings = () => {
    if (heroId === 'abyss_sovereign') {
      if (!darkWings && !skinCfg) return;
    } else if (stars < 4 && !darkWings && !skinCfg) {
      return;
    }
    const flap = Math.sin(animTime * 4.8) * s * 1.1;
    const wingY = Math.round(startY + 8.5 * s + flap * 0.45);
    if (skinCfg || heroId === 'abyss_sovereign') {
      ctx.save();
      const rawMotif = skinCfg?.motif || 'void';
      const motif = heroId === 'abyss_sovereign' && rawMotif === 'divine' ? 'void' : rawMotif;
      for (const side of [-1, 1]) {
        const d = side;
        ctx.save();
        ctx.translate(Math.round(side * 6.5 * s), Math.round(wingY - 0.4 * s));
        ctx.rotate(side * (0.14 + Math.sin(animTime * 4.6) * 0.08));

        if (motif === 'blaze') {
          // Serrated Demon-Dragon Bat Wings with Bone Ribs & Clawed Tips
          ctx.fillStyle = outline;
          ctx.beginPath();
          ctx.moveTo(0, -1 * s);
          ctx.lineTo(d * 13.2 * s, -6.2 * s);
          ctx.lineTo(d * 10.6 * s, -0.5 * s);
          ctx.lineTo(d * 12.2 * s, 2.2 * s);
          ctx.lineTo(d * 7.6 * s, 1.8 * s);
          ctx.lineTo(d * 8.8 * s, 5.2 * s);
          ctx.lineTo(d * 3.2 * s, 3.6 * s);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = theme.cape;
          ctx.beginPath();
          ctx.moveTo(d * 0.6 * s, -0.4 * s);
          ctx.lineTo(d * 11.8 * s, -5.0 * s);
          ctx.lineTo(d * 9.6 * s, -0.5 * s);
          ctx.lineTo(d * 10.9 * s, 1.8 * s);
          ctx.lineTo(d * 6.8 * s, 1.5 * s);
          ctx.lineTo(d * 7.8 * s, 4.4 * s);
          ctx.lineTo(d * 3.1 * s, 3.1 * s);
          ctx.closePath();
          ctx.fill();

          // Bone spine & burning claw tips
          ctx.strokeStyle = skinCfg?.trimColor || '#ff922b';
          ctx.lineWidth = Math.max(1.4, s * 0.65);
          ctx.beginPath();
          ctx.moveTo(0, -0.5 * s);
          ctx.lineTo(d * 12.6 * s, -5.6 * s);
          ctx.moveTo(d * 5.2 * s, -2.5 * s);
          ctx.lineTo(d * 10.2 * s, 1.6 * s);
          ctx.stroke();

          ctx.fillStyle = '#fff9db';
          ctx.fillRect(Math.round(d * 12.2 * s - (d < 0 ? s : 0)), Math.round(-6.2 * s), Math.ceil(1.2 * s), Math.ceil(1.2 * s));
        } else if (motif === 'frost') {
          // 4 Detached Hexagonal Glacier Crystal Prism Shards fanning outward
          for (let f = 0; f < 4; f++) {
            const dist = (5.4 + f * 1.9) * s;
            const ang = (-0.52 + f * 0.34) * d;
            const fx = Math.sin(ang) * 1.5 * s + d * dist * 0.72;
            const fy = (-3.8 + f * 2.5) * s;
            ctx.fillStyle = outline;
            ctx.beginPath();
            ctx.moveTo(fx - d * 2.2 * s, fy);
            ctx.lineTo(fx, fy - 2.3 * s);
            ctx.lineTo(fx + d * 4.4 * s, fy - 0.6 * s);
            ctx.lineTo(fx + d * 1.6 * s, fy + 2.0 * s);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = f % 2 === 0 ? theme.wing : theme.aura;
            ctx.beginPath();
            ctx.moveTo(fx - d * 1.6 * s, fy);
            ctx.lineTo(fx, fy - 1.7 * s);
            ctx.lineTo(fx + d * 3.6 * s, fy - 0.4 * s);
            ctx.lineTo(fx + d * 1.3 * s, fy + 1.4 * s);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.fillRect(Math.round(fx), Math.round(fy - 0.6 * s), Math.ceil(1.4 * s), Math.ceil(0.8 * s));
          }
        } else if (motif === 'void') {
          // Sweeping Hooked Demon-Scythe Shadow Wings + Void Eye Joint
          for (let f = 0; f < 3; f++) {
            const fy = (f - 1) * 2.7 * s;
            const span = (12.8 - f * 2.0) * s;
            ctx.fillStyle = outline;
            ctx.beginPath();
            ctx.moveTo(0, fy);
            ctx.quadraticCurveTo(d * span * 0.65, fy - 5.2 * s, d * span, fy + 2.4 * s);
            ctx.quadraticCurveTo(d * span * 0.52, fy - 1.2 * s, 0, fy + 1.9 * s);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = f === 0 ? (skinCfg?.trimColor || '#ff1e3c') : f === 1 ? (skinCfg?.auraColor || '#9c36b5') : '#0d0b12';
            ctx.beginPath();
            ctx.moveTo(d * 0.6 * s, fy + 0.3 * s);
            ctx.quadraticCurveTo(d * span * 0.62, fy - 4.1 * s, d * (span - 0.8 * s), fy + 1.8 * s);
            ctx.quadraticCurveTo(d * span * 0.5, fy - 1.2 * s, d * 0.6 * s, fy + 1.4 * s);
            ctx.closePath();
            ctx.fill();
          }
          // Glowing Void Eye Sigil at Wing Root
          ctx.fillStyle = '#ff1e3c';
          ctx.beginPath();
          ctx.arc(d * 2.2 * s, -0.2 * s, Math.max(1.8, s * 0.85), 0, Math.PI * 2);
          ctx.fill();
        } else if (motif === 'cyber') {
          // Mechanical Twin VTOL Thruster Jetpack + Angular Stealth Rail-Wings + Jet Plumes
          ctx.fillStyle = outline;
          ctx.fillRect(Math.round(d < 0 ? -4.2 * s : 0.4 * s), Math.round(-3.2 * s), Math.ceil(3.8 * s), Math.ceil(6.2 * s));
          ctx.fillStyle = skinCfg?.capeDarkColor || '#181420';
          ctx.fillRect(Math.round(d < 0 ? -3.7 * s : 0.9 * s), Math.round(-2.7 * s), Math.ceil(2.8 * s), Math.ceil(5.2 * s));
          // Folded Stealth Metal Wing Panel
          ctx.fillStyle = outline;
          ctx.beginPath();
          ctx.moveTo(d * 2.4 * s, -2.5 * s);
          ctx.lineTo(d * 12.6 * s, -4.6 * s);
          ctx.lineTo(d * 11.2 * s, 0.2 * s);
          ctx.lineTo(d * 2.4 * s, 1.5 * s);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = theme.wing;
          ctx.beginPath();
          ctx.moveTo(d * 2.8 * s, -2.0 * s);
          ctx.lineTo(d * 11.4 * s, -3.8 * s);
          ctx.lineTo(d * 10.2 * s, -0.2 * s);
          ctx.lineTo(d * 2.8 * s, 0.9 * s);
          ctx.closePath();
          ctx.fill();
          // Glowing Circuit Slats & Downward Plasma Jet Flame
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(Math.round(d < 0 ? -9.5 * s : 5.2 * s), Math.round(-2.2 * s), Math.ceil(4.2 * s), Math.ceil(0.8 * s));
          const jetH = (2.6 + Math.sin(animTime * 16) * 0.9) * s;
          ctx.fillStyle = skinCfg?.auraColor || '#00f0ff';
          ctx.fillRect(Math.round(d < 0 ? -3.4 * s : 1.2 * s), Math.round(3.0 * s), Math.ceil(2.2 * s), Math.ceil(jetH));
        } else {
          // 'divine': 6-Winged Seraph Archangel Pinion Array (Upper, Middle & Lower Sculpted Feathers)
          for (let f = 0; f < 5; f++) {
            const fw = (13.4 - f * 1.45) * s;
            const fy = (f - 1.5) * 2.2 * s;
            ctx.fillStyle = outline;
            ctx.beginPath();
            ctx.moveTo(0, fy);
            ctx.lineTo(d * fw, fy - 4.4 * s + f * 1.15 * s);
            ctx.lineTo(d * (fw * 0.78), fy + 2.4 * s);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = f === 0 ? '#ffffff' : f === 1 ? theme.wing : f === 2 ? theme.aura : theme.cape;
            ctx.beginPath();
            ctx.moveTo(d * 0.5 * s, fy);
            ctx.lineTo(d * (fw - 0.8 * s), fy - 3.6 * s + f * 1.05 * s);
            ctx.lineTo(d * (fw * 0.72), fy + 1.8 * s);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = skinCfg?.trimColor || '#ffd43b';
            ctx.fillRect(Math.round(d < 0 ? -(fw * 0.55) : fw * 0.25), Math.round(fy - 1.0 * s), Math.ceil(fw * 0.28), Math.ceil(0.75 * s));
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(Math.round(d < 0 ? -(fw * 0.85) : fw * 0.15), Math.round(fy - 0.35 * s), Math.ceil(fw * 0.55), Math.max(1, Math.ceil(0.35 * s)));
          }
        }

        ctx.restore();
      }
      ctx.restore();
      return;
    }

    const wingLen = darkWings ? 8.2 : 6.2;
    for (const side of [-1, 1]) {
      const baseX = side * 8.5 * s;
      const d = side;
      ctx.fillStyle = outline;
      ctx.fillRect(
        Math.round(baseX - (d < 0 ? wingLen * s : 0)),
        wingY - s * 1.6,
        Math.ceil(wingLen * s),
        Math.ceil(5.2 * s)
      );
      ctx.fillStyle = darkWings ? '#160b18' : theme.wing;
      ctx.fillRect(
        Math.round(baseX - (d < 0 ? (wingLen - 0.8) * s : -s * 0.3)),
        wingY - s * 1.0,
        Math.ceil((wingLen - 1.1) * s),
        Math.ceil(2.8 * s)
      );
      ctx.fillStyle = darkWings ? '#ff1e3c' : theme.aura;
      ctx.fillRect(
        Math.round(baseX - (d < 0 ? (wingLen - 1.8) * s : -s * 0.6)),
        wingY + s * 1.1,
        Math.ceil((wingLen - 2.4) * s),
        Math.ceil(1.6 * s)
      );
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(
        Math.round(baseX - (d < 0 ? 3.2 * s : -s * 1.2)),
        wingY - s * 0.5,
        Math.ceil(2.4 * s),
        Math.ceil(1.1 * s)
      );
    }
  };

  const drawCape = () => {
    if (stars < 2 && !skinCfg) return;
    const sway = Math.round(Math.sin(animTime * 4) * s * 0.65);
    const capeBottom = inVehicle ? Math.round(startY + 14.5 * s) : Math.round(startY + 19.5 * s);
    const capeTop = Math.round(startY + 9 * s);
    const capeH = Math.max(pxSize, capeBottom - capeTop);
    if (dir === 'up') {
      // Wide flowing cape with sculpted cloth fold ribs!
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(-5.5 * s + sway * 0.4), capeTop, Math.ceil(11 * s), capeH);
      ctx.fillStyle = theme.capeDark;
      ctx.fillRect(Math.round(-4.8 * s + sway * 0.4), capeTop + pxSize * 0.4, Math.ceil(9.6 * s), Math.max(pxSize, capeH - pxSize));
      ctx.fillStyle = theme.cape;
      ctx.fillRect(Math.round(-3.5 * s + sway * 0.4), capeTop + pxSize * 0.4, Math.ceil(7 * s), Math.max(pxSize, capeH - pxSize * 1.6));
      // Vertical cloth fold ribs (highlight & shadow pleats)
      ctx.fillStyle = skinCfg ? skinCfg.auraColor : shadeHexColor(theme.cape, 0.28);
      ctx.fillRect(Math.round(-2.6 * s + sway * 0.4), capeTop + pxSize * 0.8, Math.max(1, Math.ceil(s * 0.65)), Math.max(pxSize, capeH - pxSize * 2.1));
      ctx.fillRect(Math.round(1.9 * s + sway * 0.4), capeTop + pxSize * 0.8, Math.max(1, Math.ceil(s * 0.65)), Math.max(pxSize, capeH - pxSize * 2.1));
      ctx.fillStyle = theme.capeDark;
      ctx.fillRect(Math.round(-0.4 * s + sway * 0.4), capeTop + pxSize * 0.8, Math.max(1, Math.ceil(s * 0.7)), Math.max(pxSize, capeH - pxSize * 1.9));
      ctx.fillStyle = skinCfg ? skinCfg.trimColor : '#ffd43b';
      ctx.fillRect(Math.round(-4.8 * s + sway * 0.4), capeBottom - pxSize * 1.1, Math.ceil(9.6 * s), Math.ceil(s * 0.7));
      if (skinCfg) {
        ctx.fillStyle = skinCfg.auraColor;
        ctx.fillRect(Math.round(-1.2 * s + sway * 0.4), capeTop + pxSize * 0.8, Math.ceil(2.4 * s), Math.max(pxSize, capeH - pxSize * 2.2));
        // Motif Cape Emblem / Tattered Spikes
        if (skinCfg.motif === 'blaze' || skinCfg.motif === 'void') {
          ctx.fillStyle = theme.capeDark;
          for (const tx of [-4.2, -1.6, 1.0, 3.4]) {
            ctx.beginPath();
            ctx.moveTo(tx * s + sway * 0.4, capeBottom);
            ctx.lineTo((tx + 0.8) * s + sway * 0.4, capeBottom + 2.2 * s);
            ctx.lineTo((tx + 1.6) * s + sway * 0.4, capeBottom);
            ctx.closePath();
            ctx.fill();
          }
        } else if (skinCfg.motif === 'divine') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(Math.round(-2.6 * s + sway * 0.4), capeTop + Math.round(2.4 * s), Math.ceil(5.2 * s), Math.ceil(1.1 * s));
        }
      }
    } else if (dir === 'down') {
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(-6.5 * s), capeTop + s, Math.ceil(13 * s), Math.max(pxSize, capeH - s));
      ctx.fillStyle = theme.capeDark;
      ctx.fillRect(Math.round(-5.8 * s), capeTop + s * 1.3, Math.ceil(11.6 * s), Math.max(pxSize, capeH - s * 1.6));
      ctx.fillStyle = theme.cape;
      ctx.fillRect(Math.round(-5.3 * s), capeTop + s * 1.5, Math.ceil(1.6 * s), Math.max(pxSize, capeH - s * 2.1));
      ctx.fillRect(Math.round(3.7 * s), capeTop + s * 1.5, Math.ceil(1.6 * s), Math.max(pxSize, capeH - s * 2.1));
      if (skinCfg) {
        ctx.fillStyle = skinCfg.trimColor;
        ctx.fillRect(Math.round(-5.8 * s), capeBottom - Math.ceil(s * 0.8), Math.ceil(11.6 * s), Math.ceil(s * 0.65));
      }
    } else {
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(-8 * s + sway), capeTop, Math.ceil(4.4 * s), capeH);
      ctx.fillStyle = theme.capeDark;
      ctx.fillRect(Math.round(-7.4 * s + sway), capeTop + pxSize * 0.4, Math.ceil(3.4 * s), Math.max(pxSize, capeH - pxSize));
      ctx.fillStyle = theme.cape;
      ctx.fillRect(Math.round(-6.8 * s + sway), capeTop + pxSize * 0.4, Math.ceil(2.2 * s), Math.max(pxSize, capeH - pxSize * 1.5));
      ctx.fillStyle = shadeHexColor(theme.cape, 0.3);
      ctx.fillRect(Math.round(-6.5 * s + sway), capeTop + pxSize * 0.7, Math.max(1, Math.ceil(s * 0.6)), Math.max(pxSize, capeH - pxSize * 2));
      ctx.fillStyle = skinCfg ? skinCfg.trimColor : '#ffd43b';
      ctx.fillRect(Math.round(-7.4 * s + sway), capeBottom - pxSize * 1.1, Math.ceil(3.4 * s), Math.ceil(s * 0.65));
    }
  };

  ctx.save();
  ctx.translate(ox, oy);
  // Fluid living breathing & dynamic heroic combat posture sway
  const breathScaleY = 1 + Math.sin(animTime * 3.1 + (heroId.length * 0.7)) * 0.022;
  const breathScaleX = 1 - Math.sin(animTime * 3.1 + (heroId.length * 0.7)) * 0.012;
  const heroicLean = inVehicle ? 0 : Math.sin(animTime * 2.15) * 0.028;
  ctx.rotate(heroicLean);
  // Balanced athletic silhouette (sleek & heroic, neither wide nor skinny)
  ctx.scale(breathScaleX * 0.87, breathScaleY * 1.05);
  if (!isVertical && facingX < 0) ctx.scale(-1, 1);

  if (!inVehicle) {
    if (stars >= 3 || skinCfg) {
      ctx.save();
      ctx.strokeStyle = skinCfg ? skinCfg.auraColor : stars >= 5 ? '#ffd43b' : theme.aura;
      ctx.globalAlpha = skinCfg ? 0.82 : stars >= 5 ? 0.82 : 0.5;
      ctx.lineWidth = skinCfg || stars >= 5 ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.ellipse(0, Math.round((h / 2) * s - s * 0.2), Math.round(w * s * (skinCfg ? 0.54 : 0.48)), Math.max(4, Math.round(s * (skinCfg ? 1.5 : 1.2))), 0, 0, Math.PI * 2);
      ctx.stroke();
      if (skinCfg) {
        ctx.strokeStyle = skinCfg.trimColor;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.ellipse(0, Math.round((h / 2) * s - s * 0.2), Math.round(w * s * 0.64), Math.max(5, Math.round(s * 1.85)), 0, animTime * 2, animTime * 2 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(11, 13, 12, 0.38)';
    ctx.beginPath();
    ctx.ellipse(0, Math.round((h / 2) * s - s * 0.2), Math.round(w * s * 0.34), Math.max(3, Math.round(s * 0.85)), 0, 0, Math.PI * 2);
    ctx.fill();

    // 1. Signature ground class aura effects (floor mandala, elemental runes, vortex, pillars)
    drawHeroClassAuraEffects(
      ctx,
      heroId,
      0,
      Math.round((h / 2) * s - s * 0.2),
      s,
      animTime,
      inVehicle,
      'ground',
      stars,
      skinCfg,
      valkyrieForm
    );
  }

  // When NOT facing away ('up'), draw wings & cape behind hero
  if (dir !== 'up') {
    drawWings();
    drawCape();
  }

  // 14x High-Res Supersampled Handsome Hero Pixel Grid (252x308 — 3.06x pixel count!)
  const compiledHero = compileHiResHeroGrid(
    `${dir}_${inVehicle ? 'veh' : 'foot'}_${heroId}`,
    rows,
    heroId,
    dir
  );
  const heroHiPal: Record<string, string> = {
    ...paletteMap,
    '1': '#fff9db',
    '2': '#ffffff',
    J: heroId === 'abyss_sovereign' ? paletteMap.S : '#fff2e4',
    ...(skinCfg
      ? {
          H: skinCfg.paletteOverrides?.H ?? shadeHexColor(paletteMap.R, 0.32),
          r: skinCfg.paletteOverrides?.r ?? shadeHexColor(paletteMap.R, -0.32),
          m: skinCfg.paletteOverrides?.m ?? shadeHexColor(paletteMap.M, -0.3),
          y: skinCfg.paletteOverrides?.y ?? shadeHexColor(paletteMap.Y, -0.28),
          L: skinCfg.paletteOverrides?.L ?? shadeHexColor(paletteMap.G, 0.35),
          g: skinCfg.paletteOverrides?.g ?? shadeHexColor(paletteMap.G, -0.28),
          v: skinCfg.paletteOverrides?.v ?? shadeHexColor(paletteMap.P, 0.35),
        }
      : {}),
  };
  drawHiResSpans(ctx, compiledHero, startX, startY, s / HERO_RES_SCALE, heroHiPal, outline);

  // When facing away ('up'), draw cape & wings cleanly over back of hero
  if (dir === 'up') {
    drawCape();
    drawWings();
  }

  // Signature Animated Class Weapon (High-Detail Metallic Specular Edge & Fuller Grooves)
  const wepBob = Math.round(Math.sin(animTime * 3.4) * s * 0.45);
  const wepPrimary = skinCfg ? skinCfg.trimColor : '#ffd43b';
  const wepGlow = skinCfg ? skinCfg.auraColor : '#e9ecef';
  const wepAccent = skinCfg ? skinCfg.capeColor : '#e03131';
  if (heroId === 'warrior') {
    const wx = Math.round(startX - 1.6 * s);
    const wy = Math.round(startY + 5 * s + wepBob);
    ctx.fillStyle = outline;
    ctx.fillRect(wx - pxSize * 0.5, wy - pxSize, Math.ceil(2.4 * s), Math.ceil(9.5 * s));
    ctx.fillStyle = skinCfg ? wepGlow : '#dee2e6';
    ctx.fillRect(wx, wy, Math.ceil(1.4 * s), Math.ceil(6.5 * s));
    // Crisp razor blade edge glint & fuller groove
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(wx, wy, Math.max(1, Math.ceil(0.45 * s)), Math.ceil(6.2 * s));
    ctx.fillStyle = wepPrimary;
    ctx.fillRect(wx - pxSize, wy + Math.ceil(6.2 * s), Math.ceil(3.2 * s), Math.ceil(1.2 * s));
    ctx.fillStyle = wepAccent;
    ctx.fillRect(wx + Math.ceil(0.55 * s), wy + pxSize, Math.max(1, Math.ceil(0.5 * s)), Math.ceil(4 * s));
  } else if (heroId === 'ranger') {
    const bx = Math.round(startX - 2.2 * s);
    const by = Math.round(startY + 9 * s + wepBob);
    ctx.strokeStyle = skinCfg ? wepPrimary : '#8d5524';
    ctx.lineWidth = Math.max(2, s * 0.9);
    ctx.beginPath();
    ctx.arc(bx + 2 * s, by, 4.6 * s, Math.PI * 0.62, Math.PI * 1.38);
    ctx.stroke();
    ctx.strokeStyle = skinCfg ? wepGlow : '#e9ecef';
    ctx.lineWidth = Math.max(1, s * 0.35);
    ctx.beginPath();
    ctx.moveTo(bx + 0.5 * s, by - 4.1 * s);
    ctx.lineTo(bx + 0.5 * s, by + 4.1 * s);
    ctx.stroke();
    // Nocked gleaming arrow + broadhead tip
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(Math.round(bx - 1.4 * s), Math.round(by - 0.3 * s), Math.ceil(3.2 * s), Math.max(1, Math.ceil(0.55 * s)));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(bx - 1.9 * s), Math.round(by - 0.55 * s), Math.max(1, Math.ceil(0.8 * s)), Math.ceil(1.0 * s));
  } else if (heroId === 'thief') {
    const dx = Math.round(startX - 1.8 * s);
    const dy = Math.round(startY + 11 * s + wepBob);
    ctx.fillStyle = skinCfg ? wepGlow : '#63e6be';
    ctx.fillRect(dx - pxSize * 1.2, dy, Math.ceil(2.6 * s), Math.ceil(1.1 * s));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(dx - pxSize * 1.2, dy, Math.ceil(1.4 * s), Math.ceil(0.55 * s));
    ctx.fillStyle = skinCfg ? wepGlow : '#63e6be';
    ctx.fillRect(Math.round(startX + (w - 0.3) * s), dy, Math.ceil(2.5 * s), Math.ceil(1.1 * s));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(startX + (w + 0.7) * s), dy, Math.ceil(1.1 * s), Math.ceil(0.5 * s));
  } else if (heroId === 'wizard') {
    const sx = Math.round(startX - 2.1 * s);
    const sy = Math.round(startY + 3.5 * s + wepBob);
    ctx.fillStyle = outline;
    ctx.fillRect(sx - 1, sy, Math.ceil(1.8 * s), Math.ceil(13 * s));
    ctx.fillStyle = skinCfg ? skinCfg.capeDarkColor : '#8d5524';
    ctx.fillRect(sx, sy + pxSize, Math.ceil(1.1 * s), Math.ceil(11.5 * s));
    ctx.fillStyle = skinCfg ? wepPrimary : '#ffd43b';
    ctx.fillRect(sx - Math.ceil(0.3 * s), sy + Math.ceil(1.2 * s), Math.ceil(1.7 * s), Math.max(1, Math.ceil(0.7 * s)));
    ctx.fillStyle = skinCfg ? wepGlow : '#22b8cf';
    ctx.beginPath();
    ctx.arc(sx + s * 0.55, sy, Math.max(3, s * 1.6), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx, sy - s * 0.6, pxSize * 0.7, pxSize * 0.7);
  } else if (heroId === 'paladin') {
    const px = Math.round(startX - 2.2 * s);
    const py = Math.round(startY + 6 * s + wepBob);
    ctx.fillStyle = skinCfg ? skinCfg.capeDarkColor : '#8d5524';
    ctx.fillRect(px, py + 2 * s, Math.ceil(1.1 * s), Math.ceil(7.5 * s));
    ctx.fillStyle = outline;
    ctx.fillRect(px - s * 1.2, py - s * 0.4, Math.ceil(3.6 * s), Math.ceil(2.8 * s));
    ctx.fillStyle = wepPrimary;
    ctx.fillRect(px - s * 0.9, py, Math.ceil(3 * s), Math.ceil(2 * s));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px - s * 0.4, py + s * 0.3, Math.ceil(1.8 * s), Math.ceil(0.7 * s));
    ctx.fillStyle = wepGlow;
    ctx.fillRect(px + Math.round(0.2 * s), py + s * 0.2, Math.max(1, Math.ceil(0.6 * s)), Math.ceil(1.5 * s));
  } else if (heroId === 'celestial_god') {
    const cx = Math.round(startX - 2.4 * s);
    const cy = Math.round(startY + 5 * s + wepBob);
    ctx.fillStyle = outline;
    ctx.fillRect(cx - s * 0.5, cy - s, Math.ceil(3.2 * s), Math.ceil(11 * s));
    ctx.fillStyle = wepPrimary;
    ctx.fillRect(cx, cy, Math.ceil(2.2 * s), Math.ceil(8 * s));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx + s * 0.4, cy + s, Math.ceil(s * 1.2), Math.ceil(s * 5));
    ctx.fillStyle = wepGlow;
    ctx.fillRect(cx - s * 1.4, cy + s * 2, Math.ceil(5 * s), Math.ceil(1.6 * s));
  } else if (heroId === 'abyss_sovereign') {
    // Sculpted Curved Crescent Sovereign War-Scythe
    const ax = Math.round(startX - 2.3 * s);
    const ay = Math.round(startY + 2.8 * s + wepBob);
    const bladeColor = skinCfg ? skinCfg.auraColor : '#ff1833';
    const bladeTrim = skinCfg ? skinCfg.trimColor : '#a80d22';
    const shaftColor = skinCfg ? skinCfg.capeDarkColor : '#120306';
    // Angled dark-forged shaft
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(2.6, s * 1.45);
    ctx.beginPath();
    ctx.moveTo(ax + 1.4 * s, ay + 13.6 * s);
    ctx.lineTo(ax - 0.1 * s, ay + 0.6 * s);
    ctx.stroke();
    ctx.strokeStyle = shaftColor;
    ctx.lineWidth = Math.max(1.4, s * 0.72);
    ctx.beginPath();
    ctx.moveTo(ax + 1.4 * s, ay + 13.6 * s);
    ctx.lineTo(ax - 0.1 * s, ay + 0.6 * s);
    ctx.stroke();
    // Glowing blood-red grip rings
    ctx.fillStyle = bladeTrim;
    ctx.fillRect(Math.round(ax + 0.2 * s), Math.round(ay + 5.6 * s), Math.ceil(1.3 * s), Math.ceil(0.8 * s));
    ctx.fillRect(Math.round(ax + 0.7 * s), Math.round(ay + 10.6 * s), Math.ceil(1.3 * s), Math.ceil(0.8 * s));
    // Sweeping crescent blade silhouette (shadow black outline)
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.moveTo(ax + 1.6 * s, ay + 0.4 * s);
    ctx.quadraticCurveTo(ax - 1.2 * s, ay - 2.6 * s, ax - 5.8 * s, ay + 0.6 * s);
    ctx.quadraticCurveTo(ax - 3.6 * s, ay + 1.4 * s, ax - 1.4 * s, ay + 1.0 * s);
    ctx.quadraticCurveTo(ax - 0.4 * s, ay + 0.8 * s, ax + 1.8 * s, ay + 1.8 * s);
    ctx.closePath();
    ctx.fill();
    // Glowing inner crescent blade (blood red)
    ctx.fillStyle = bladeColor;
    ctx.beginPath();
    ctx.moveTo(ax + 0.8 * s, ay + 0.5 * s);
    ctx.quadraticCurveTo(ax - 1.4 * s, ay - 1.8 * s, ax - 5.1 * s, ay + 0.55 * s);
    ctx.quadraticCurveTo(ax - 3.1 * s, ay + 0.8 * s, ax - 0.4 * s, ay + 0.7 * s);
    ctx.closePath();
    ctx.fill();
    // Gleaming crimson razor highlight edge
    ctx.strokeStyle = '#ff5268';
    ctx.lineWidth = Math.max(1, s * 0.45);
    ctx.beginPath();
    ctx.moveTo(ax - 0.3 * s, ay + 0.4 * s);
    ctx.quadraticCurveTo(ax - 2.3 * s, ay - 0.7 * s, ax - 4.9 * s, ay + 0.55 * s);
    ctx.stroke();
    // Ornate collar core & back spear spike
    ctx.fillStyle = wepPrimary;
    ctx.fillRect(Math.round(ax - 0.7 * s), Math.round(ay + 0.5 * s), Math.ceil(2.0 * s), Math.ceil(1.6 * s));
    ctx.fillStyle = bladeTrim;
    ctx.beginPath();
    ctx.moveTo(ax + 1.0 * s, ay + 0.5 * s);
    ctx.lineTo(ax + 2.8 * s, ay - 0.8 * s);
    ctx.lineTo(ax + 1.4 * s, ay + 1.6 * s);
    ctx.closePath();
    ctx.fill();
  } else if (heroId === 'eclipse_valkyrie') {
    const vx = Math.round(startX - 2.3 * s);
    const vy = Math.round(startY + 2.4 * s + wepBob);
    const spearCol = isEclipseActive ? '#c084fc' : '#ffd43b';
    const edgeGlow = isEclipseActive ? '#ff2a4b' : '#38bdf8';
    ctx.fillStyle = outline;
    ctx.fillRect(vx + s * 0.2, vy + s * 1.4, Math.ceil(1.6 * s), Math.ceil(13.2 * s));
    ctx.fillStyle = spearCol;
    ctx.fillRect(vx + s * 0.5, vy + s * 1.6, Math.ceil(1.0 * s), Math.ceil(12.6 * s));
    ctx.fillStyle = edgeGlow;
    ctx.beginPath();
    ctx.moveTo(vx + 1.0 * s, vy - 2.8 * s);
    ctx.lineTo(vx + 3.0 * s, vy + 2.0 * s);
    ctx.lineTo(vx - 1.0 * s, vy + 2.0 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = spearCol;
    ctx.lineWidth = Math.max(1.4, s * 0.6);
    ctx.beginPath();
    ctx.arc(vx + 1.0 * s, vy + 2.2 * s, 2.4 * s, isEclipseActive ? 0.2 : Math.PI * 0.8, isEclipseActive ? Math.PI * 1.5 : Math.PI * 2.2);
    ctx.stroke();
  }

  // Distinct Motif Weapon Tip Transformation when skinCfg is active!
  if (skinCfg) {
    const wtx = Math.round(startX - 2.2 * s);
    const wty = Math.round(startY + 3.2 * s + wepBob);
    if (skinCfg.motif === 'blaze') {
      // Blazing Dragon-Fang Flame Blade Tip
      ctx.fillStyle = '#ff922b';
      ctx.beginPath();
      ctx.moveTo(wtx - 0.6 * s, wty + 1.5 * s);
      ctx.lineTo(wtx + 0.6 * s, wty - 2.6 * s);
      ctx.lineTo(wtx + 2.2 * s, wty + 1.2 * s);
      ctx.closePath();
      ctx.fill();
    } else if (skinCfg.motif === 'frost') {
      // Crystal Glacier Lance Diamond Tip
      ctx.fillStyle = '#a5f3fc';
      ctx.beginPath();
      ctx.moveTo(wtx + 0.5 * s, wty - 2.8 * s);
      ctx.lineTo(wtx + 2.3 * s, wty + 0.2 * s);
      ctx.lineTo(wtx + 0.5 * s, wty + 2.4 * s);
      ctx.lineTo(wtx - 1.3 * s, wty + 0.2 * s);
      ctx.closePath();
      ctx.fill();
    } else if (skinCfg.motif === 'void') {
      // Hooked Crescent Abyss Blade Extension
      ctx.strokeStyle = skinCfg.auraColor;
      ctx.lineWidth = Math.max(1.8, s * 0.85);
      ctx.beginPath();
      ctx.arc(wtx + 0.2 * s, wty + 0.6 * s, 2.8 * s, Math.PI * 0.7, Math.PI * 1.9);
      ctx.stroke();
    } else if (skinCfg.motif === 'cyber') {
      // Dual Plasma Rail Fins + Laser Emitter Head
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(wtx - Math.ceil(1.2 * s), wty - Math.ceil(0.8 * s), Math.ceil(3.6 * s), Math.ceil(1.1 * s));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(wtx - Math.ceil(0.3 * s), wty - Math.ceil(2.2 * s), Math.ceil(1.4 * s), Math.ceil(2.2 * s));
    } else if (skinCfg.motif === 'cosmic') {
      // Cosmic Dual-Star Prismatic Blade Crest
      ctx.fillStyle = skinCfg.wingColor;
      ctx.beginPath();
      ctx.moveTo(wtx + 0.6 * s, wty - 3.2 * s);
      ctx.lineTo(wtx + 2.8 * s, wty + 0.1 * s);
      ctx.lineTo(wtx + 0.6 * s, wty + 2.8 * s);
      ctx.lineTo(wtx - 1.6 * s, wty + 0.1 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = skinCfg.auraColor;
      ctx.lineWidth = Math.max(1.4, s * 0.6);
      ctx.beginPath();
      ctx.arc(wtx + 0.6 * s, wty - 0.1 * s, 2.6 * s, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Divine Sun-Cross Halberd Halo Tip
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = Math.max(1.4, s * 0.6);
      ctx.beginPath();
      ctx.arc(wtx + 0.6 * s, wty - 0.3 * s, 2.1 * s, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Dark Aura swirling under Abyss Sovereign (strictly shadow black & blood red)
  if (heroId === 'abyss_sovereign' && darkAura) {
    ctx.save();
    ctx.strokeStyle = Math.sin(animTime * 8) > 0 ? '#ff1833' : '#700816';
    ctx.lineWidth = Math.max(2, s * 0.7);
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, Math.round(startY + 11 * s), Math.round(9.5 * s), Math.round(3.6 * s), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 1★+ Shoulder Pauldron Highlights & Belt Crest
  if (stars >= 1) {
    ctx.fillStyle = heroId === 'abyss_sovereign' ? '#ff1833' : skinCfg ? skinCfg.trimColor : '#ffd43b';
    ctx.fillRect(Math.round(startX + 1.5 * s), Math.round(startY + 9.5 * s), Math.ceil(2.2 * s), Math.ceil(1.6 * s));
    ctx.fillRect(Math.round(startX + 14.3 * s), Math.round(startY + 9.5 * s), Math.ceil(2.2 * s), Math.ceil(1.6 * s));
    ctx.fillStyle = heroId === 'abyss_sovereign' ? '#ff475e' : '#fff9db';
    ctx.fillRect(Math.round(startX + 8 * s), Math.round(startY + 12.5 * s), Math.ceil(2 * s), pxSize);
  }

  // 3★+ Battle Crown (or Swept Shadow-Black Horns + Blood-Red Diadem for Abyss Sovereign)
  if (stars >= 3) {
    if (heroId === 'abyss_sovereign') {
      const hornGlow = '#ff1833';
      const crownMetal = '#9e0b1f';
      // Left & right swept obsidian horns
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#080102';
        ctx.beginPath();
        ctx.moveTo(side * 3.2 * s, startY + 1.1 * s);
        ctx.quadraticCurveTo(side * 6.8 * s, startY - 0.6 * s, side * 7.6 * s, startY - 4.2 * s);
        ctx.quadraticCurveTo(side * 5.0 * s, startY - 2.0 * s, side * 2.1 * s, startY - 0.2 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = hornGlow;
        ctx.beginPath();
        ctx.moveTo(side * 5.2 * s, startY - 1.4 * s);
        ctx.lineTo(side * 7.4 * s, startY - 4.0 * s);
        ctx.lineTo(side * 5.7 * s, startY - 2.2 * s);
        ctx.closePath();
        ctx.fill();
      }
      // Sharp spiked sovereign crown diadem
      ctx.fillStyle = crownMetal;
      ctx.beginPath();
      ctx.moveTo(-3.2 * s, startY + 0.8 * s);
      ctx.lineTo(-2.4 * s, startY - 2.0 * s);
      ctx.lineTo(-1.0 * s, startY - 0.4 * s);
      ctx.lineTo(0, startY - 3.0 * s);
      ctx.lineTo(1.0 * s, startY - 0.4 * s);
      ctx.lineTo(2.4 * s, startY - 2.0 * s);
      ctx.lineTo(3.2 * s, startY + 0.8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = hornGlow;
      ctx.fillRect(Math.round(-0.7 * s), Math.round(startY - 1.3 * s), Math.ceil(1.4 * s), Math.ceil(1.5 * s));
    } else {
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX + 6 * s), Math.round(startY - 1.6 * s), Math.ceil(6 * s), Math.ceil(2.1 * s));
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(Math.round(startX + 6.5 * s), Math.round(startY - 1 * s), pxSize, Math.ceil(1.4 * s));
      ctx.fillRect(Math.round(startX + 8.5 * s), Math.round(startY - 1.7 * s), pxSize, Math.ceil(2.1 * s));
      ctx.fillRect(Math.round(startX + 10.5 * s), Math.round(startY - 1 * s), pxSize, Math.ceil(1.4 * s));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(startX + 8.5 * s), Math.round(startY - 1.3 * s), pxSize, Math.ceil(0.8 * s));
    }
  }

  // 5★ Ascended Halo & Star Crystals (strictly shadow black & blood red for Abyss Sovereign)
  if (stars >= 5) {
    if (heroId === 'abyss_sovereign') {
      const vortexY = Math.round(startY - 4.0 * s + Math.sin(animTime * 3.5) * s * 0.4);
      const vMain = '#ff1833';
      const vSub = '#7a0616';
      ctx.strokeStyle = vMain;
      ctx.lineWidth = Math.max(1.8, s * 0.72);
      ctx.beginPath();
      ctx.ellipse(0, vortexY, Math.round(5.4 * s), Math.max(2, Math.round(1.6 * s)), Math.sin(animTime * 2) * 0.12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = vSub;
      ctx.lineWidth = Math.max(1.0, s * 0.35);
      ctx.beginPath();
      ctx.ellipse(0, vortexY, Math.round(3.8 * s), Math.max(1.5, Math.round(1.05 * s)), -Math.sin(animTime * 2) * 0.18, 0, Math.PI * 2);
      ctx.stroke();
      for (let m = 0; m < 4; m++) {
        const a = animTime * 3.8 + (m * Math.PI * 2) / 4;
        const mx = Math.round(Math.cos(a) * 11.4 * s);
        const my = Math.round(startY + 6.5 * s + Math.sin(a) * 4.2 * s);
        const cr = Math.max(2, s * 1.15);
        ctx.fillStyle = outline;
        ctx.beginPath();
        ctx.moveTo(mx, my - cr);
        ctx.lineTo(mx + cr * 0.75, my);
        ctx.lineTo(mx, my + cr);
        ctx.lineTo(mx - cr * 0.75, my);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = m % 2 === 0 ? vMain : vSub;
        ctx.beginPath();
        ctx.moveTo(mx, my - cr * 0.72);
        ctx.lineTo(mx + cr * 0.52, my);
        ctx.lineTo(mx, my + cr * 0.72);
        ctx.lineTo(mx - cr * 0.52, my);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      const haloY = Math.round(startY - 3.8 * s + Math.sin(animTime * 3.2) * s * 0.35);
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = Math.max(1.5, s * 0.72);
      ctx.beginPath();
      ctx.ellipse(0, haloY, Math.round(4.6 * s), Math.max(2, Math.round(1.4 * s)), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#fff9db';
      ctx.lineWidth = Math.max(1, s * 0.3);
      ctx.stroke();

      for (let m = 0; m < 4; m++) {
        const a = animTime * 3.4 + (m * Math.PI * 2) / 4;
        const mx = Math.round(Math.cos(a) * 10.2 * s);
        const my = Math.round(startY + 7 * s + Math.sin(a) * 3.8 * s);
        ctx.fillStyle = outline;
        ctx.fillRect(mx - Math.ceil(s * 0.65), my - Math.ceil(s * 0.65), Math.ceil(s * 1.3), Math.ceil(s * 1.3));
        ctx.fillStyle = m % 2 === 0 ? '#ffffff' : '#ffd43b';
        ctx.fillRect(mx - Math.ceil(s * 0.4), my - Math.ceil(s * 0.4), Math.ceil(s * 0.8), Math.ceil(s * 0.8));
      }
    }
  }

  // Classic Retro Pixel-Game Eyes (pure chunky pixel blocks + crisp white dot — zero realism)
  if (dir !== 'up') {
    const eyeY = Math.round(startY + 5.65 * s);
    const leftEyeX = Math.round(startX + 6.0 * s);
    const rightEyeX = Math.round(startX + 10.1 * s);
    const eyeW = Math.max(2, Math.round(1.9 * s));
    const eyeH = Math.max(2, Math.round(1.95 * s));
    const glintPx = Math.max(1, Math.round(0.8 * s));
    const blinkPhase = (animTime * 0.42 + heroId.length * 0.37) % 1;
    const isBlinking = heroId !== 'abyss_sovereign' && heroId !== 'celestial_god' && blinkPhase > 0.96;

    if (heroId === 'abyss_sovereign') {
      // Iconic blood-red pixel eyes on pure shadow black
      ctx.fillStyle = Math.sin(animTime * 9) > 0 ? '#ff1833' : '#d90d28';
      ctx.fillRect(leftEyeX, eyeY, eyeW, Math.max(2, Math.round(1.4 * s)));
      ctx.fillRect(rightEyeX, eyeY, eyeW, Math.max(2, Math.round(1.4 * s)));
      ctx.fillStyle = '#ff6b7f';
      ctx.fillRect(leftEyeX, eyeY, glintPx, glintPx);
      ctx.fillRect(rightEyeX, eyeY, glintPx, glintPx);
    } else if (heroId === 'eclipse_valkyrie') {
      ctx.fillStyle = isEclipseActive ? '#ff2a4b' : '#38bdf8';
      ctx.fillRect(leftEyeX, eyeY, eyeW, eyeH);
      ctx.fillRect(rightEyeX, eyeY, eyeW, eyeH);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(leftEyeX, eyeY, glintPx, glintPx);
      ctx.fillRect(rightEyeX, eyeY, glintPx, glintPx);
    } else if (heroId === 'celestial_god') {
      ctx.fillStyle = skinCfg ? skinCfg.eyeColor : '#22b8cf';
      ctx.fillRect(leftEyeX, eyeY, eyeW, eyeH);
      ctx.fillRect(rightEyeX, eyeY, eyeW, eyeH);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(leftEyeX, eyeY, glintPx, glintPx);
      ctx.fillRect(rightEyeX, eyeY, glintPx, glintPx);
    } else if (isBlinking) {
      ctx.fillStyle = '#0b0e14';
      ctx.fillRect(leftEyeX, eyeY + Math.floor(eyeH * 0.5), eyeW, Math.max(1, Math.round(0.65 * s)));
      ctx.fillRect(rightEyeX, eyeY + Math.floor(eyeH * 0.5), eyeW, Math.max(1, Math.round(0.65 * s)));
    } else {
      // Pure retro pixel square eyes + crisp 1-block white shine dot
      ctx.fillStyle = '#0b0e14';
      ctx.fillRect(leftEyeX, eyeY, eyeW, eyeH);
      ctx.fillRect(rightEyeX, eyeY, eyeW, eyeH);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(leftEyeX, eyeY, glintPx, glintPx);
      ctx.fillRect(rightEyeX, eyeY, glintPx, glintPx);
    }

    // Floating per-hero signature sparkle/ember motes right near silhouette
    const moteColor =
      heroId === 'abyss_sovereign'
        ? '#ff1833'
        : skinCfg?.auraColor ||
          (heroId === 'celestial_god'
            ? '#ffd43b'
            : heroId === 'paladin'
            ? '#74c0fc'
            : heroId === 'wizard'
            ? '#b197fc'
            : heroId === 'ranger'
            ? '#69db7c'
            : heroId === 'thief'
            ? '#ffd43b'
            : '#ff922b');
    for (let k = 0; k < 3; k++) {
      const ang = animTime * (2.2 + k * 0.45) + k * 2.1;
      const mx = Math.round(Math.cos(ang) * (9.2 + k * 0.9) * s);
      const my = Math.round(startY + (5.5 + k * 4.2 + Math.sin(animTime * 3.8 + k) * 1.4) * s);
      const alpha = 0.45 + 0.45 * Math.sin(animTime * 5 + k * 1.9);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = heroId === 'abyss_sovereign' ? (k === 0 ? '#0d0204' : moteColor) : k === 0 ? '#ffffff' : moteColor;
      ctx.fillRect(mx, my, Math.max(1.5, Math.ceil(0.65 * s)), Math.max(1.5, Math.ceil(0.65 * s)));
      ctx.restore();
    }
  }

  // Giáp Boss loot được (thay đổi kiểu dáng & phối màu theo nhân vật đang chọn!)
  if (armorId && armorId !== 'none') {
    const armorCfg = getBossArmorById(armorId);
    const primaryArm = theme.cape;
    const darkArm = theme.capeDark;
    const accentArm = theme.aura;
    const gemArm = heroForgeLv > 0 ? '#ff2a4b' : armorCfg?.badgeColor || theme.wing;

    // 1. Giáp thân trước & thắt lưng chiến đấu (đinh tán 4 góc + viền thép nổi 3D + đường gân giữa)
    ctx.fillStyle = outline;
    ctx.fillRect(Math.round(startX + 4.4 * s), Math.round(startY + 9.2 * s), Math.ceil(9.2 * s), Math.ceil(5.4 * s));
    ctx.fillStyle = darkArm;
    ctx.fillRect(Math.round(startX + 5 * s), Math.round(startY + 9.7 * s), Math.ceil(8 * s), Math.ceil(4.4 * s));
    ctx.fillStyle = primaryArm;
    ctx.fillRect(Math.round(startX + 5.7 * s), Math.round(startY + 10.1 * s), Math.ceil(6.6 * s), Math.ceil(2.8 * s));
    // Metallic top bevel highlight + bottom shadow crease
    ctx.fillStyle = '#e9ecef';
    ctx.fillRect(Math.round(startX + 5.7 * s), Math.round(startY + 9.9 * s), Math.ceil(6.6 * s), Math.max(1, Math.ceil(0.45 * s)));
    ctx.fillStyle = outline;
    ctx.fillRect(Math.round(startX + 5.7 * s), Math.round(startY + 12.9 * s), Math.ceil(6.6 * s), Math.max(1, Math.ceil(0.4 * s)));
    // Corner forged rivets
    ctx.fillStyle = '#fff9db';
    for (const [rx, ry] of [[5.3, 10.0], [12.1, 10.0], [5.3, 13.3], [12.1, 13.3]]) {
      ctx.fillRect(Math.round(startX + rx * s), Math.round(startY + ry * s), Math.max(1, Math.ceil(0.55 * s)), Math.max(1, Math.ceil(0.55 * s)));
    }
    ctx.fillStyle = outline;
    ctx.fillRect(Math.round(startX + 7.9 * s), Math.round(startY + 10.4 * s), Math.ceil(2.2 * s), Math.ceil(2.2 * s));
    ctx.fillStyle = gemArm;
    ctx.fillRect(Math.round(startX + 8.15 * s), Math.round(startY + 10.65 * s), Math.ceil(1.7 * s), Math.ceil(1.7 * s));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(startX + 8.25 * s), Math.round(startY + 10.75 * s), Math.max(1, Math.ceil(0.5 * s)), Math.max(1, Math.ceil(0.5 * s)));

    // 2. Cầu vai riêng biệt theo từng bộ Giáp Boss
    if (armorId === 'demon_plate') {
      // Sừng quỷ nhọn 2 vai + gai lưng
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX + 0.2 * s), Math.round(startY + 7.2 * s), Math.ceil(4 * s), Math.ceil(3.6 * s));
      ctx.fillRect(Math.round(startX + 13.8 * s), Math.round(startY + 7.2 * s), Math.ceil(4 * s), Math.ceil(3.6 * s));
      ctx.fillStyle = primaryArm;
      ctx.fillRect(Math.round(startX + 0.7 * s), Math.round(startY + 7.7 * s), Math.ceil(3 * s), Math.ceil(2.6 * s));
      ctx.fillRect(Math.round(startX + 14.3 * s), Math.round(startY + 7.7 * s), Math.ceil(3 * s), Math.ceil(2.6 * s));
      ctx.fillStyle = accentArm;
      ctx.fillRect(Math.round(startX - 0.5 * s), Math.round(startY + 6.1 * s), Math.ceil(1.6 * s), Math.ceil(2.2 * s));
      ctx.fillRect(Math.round(startX + 16.9 * s), Math.round(startY + 6.1 * s), Math.ceil(1.6 * s), Math.ceil(2.2 * s));
    } else if (armorId === 'shadow_cloak') {
      // Áo choàng sát thủ cổ cao + dao găm bóng tối hai vai
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX + 1 * s), Math.round(startY + 8 * s), Math.ceil(3.4 * s), Math.ceil(6 * s));
      ctx.fillRect(Math.round(startX + 13.6 * s), Math.round(startY + 8 * s), Math.ceil(3.4 * s), Math.ceil(6 * s));
      ctx.fillStyle = darkArm;
      ctx.fillRect(Math.round(startX + 1.4 * s), Math.round(startY + 8.4 * s), Math.ceil(2.6 * s), Math.ceil(5.2 * s));
      ctx.fillRect(Math.round(startX + 14 * s), Math.round(startY + 8.4 * s), Math.ceil(2.6 * s), Math.ceil(5.2 * s));
      ctx.fillStyle = accentArm;
      ctx.fillRect(Math.round(startX + 1.8 * s), Math.round(startY + 8.8 * s), Math.ceil(1.2 * s), Math.ceil(3.5 * s));
      ctx.fillRect(Math.round(startX + 15 * s), Math.round(startY + 8.8 * s), Math.ceil(1.2 * s), Math.ceil(3.5 * s));
    } else if (armorId === 'magma_carapace') {
      // Giáp dung nham bản rộng rực lửa
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX - 0.2 * s), Math.round(startY + 8.2 * s), Math.ceil(4.8 * s), Math.ceil(4 * s));
      ctx.fillRect(Math.round(startX + 13.4 * s), Math.round(startY + 8.2 * s), Math.ceil(4.8 * s), Math.ceil(4 * s));
      ctx.fillStyle = primaryArm;
      ctx.fillRect(Math.round(startX + 0.4 * s), Math.round(startY + 8.7 * s), Math.ceil(3.8 * s), Math.ceil(3 * s));
      ctx.fillRect(Math.round(startX + 13.8 * s), Math.round(startY + 8.7 * s), Math.ceil(3.8 * s), Math.ceil(3 * s));
      ctx.fillStyle = '#ff922b';
      ctx.fillRect(Math.round(startX + 1.2 * s), Math.round(startY + 9.4 * s), Math.ceil(2.2 * s), Math.ceil(1.3 * s));
      ctx.fillRect(Math.round(startX + 14.6 * s), Math.round(startY + 9.4 * s), Math.ceil(2.2 * s), Math.ceil(1.3 * s));
    } else if (armorId === 'frost_aegis') {
      // Giáp pha lê băng sắc cạnh
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX + 0.6 * s), Math.round(startY + 7.2 * s), Math.ceil(3.4 * s), Math.ceil(4.4 * s));
      ctx.fillRect(Math.round(startX + 14 * s), Math.round(startY + 7.2 * s), Math.ceil(3.4 * s), Math.ceil(4.4 * s));
      ctx.fillStyle = accentArm;
      ctx.fillRect(Math.round(startX + 1 * s), Math.round(startY + 7.6 * s), Math.ceil(2.6 * s), Math.ceil(3.6 * s));
      ctx.fillRect(Math.round(startX + 14.4 * s), Math.round(startY + 7.6 * s), Math.ceil(2.6 * s), Math.ceil(3.6 * s));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(startX + 1.5 * s), Math.round(startY + 7.9 * s), Math.ceil(1 * s), Math.ceil(2 * s));
      ctx.fillRect(Math.round(startX + 15.5 * s), Math.round(startY + 7.9 * s), Math.ceil(1 * s), Math.ceil(2 * s));
    } else if (armorId === 'dragon_mail') {
      // Vảy rồng + Cánh thép rồng sau lưng
      const wingBob = Math.sin(animTime * 5) * s * 0.7;
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX - 2.2 * s), Math.round(startY + 6.5 * s + wingBob), Math.ceil(3.8 * s), Math.ceil(5.4 * s));
      ctx.fillRect(Math.round(startX + 16.4 * s), Math.round(startY + 6.5 * s + wingBob), Math.ceil(3.8 * s), Math.ceil(5.4 * s));
      ctx.fillStyle = primaryArm;
      ctx.fillRect(Math.round(startX - 1.6 * s), Math.round(startY + 7 * s + wingBob), Math.ceil(2.8 * s), Math.ceil(4.2 * s));
      ctx.fillRect(Math.round(startX + 16.8 * s), Math.round(startY + 7 * s + wingBob), Math.ceil(2.8 * s), Math.ceil(4.2 * s));
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(Math.round(startX - 1.2 * s), Math.round(startY + 7.4 * s + wingBob), Math.ceil(1.6 * s), Math.ceil(1.2 * s));
      ctx.fillRect(Math.round(startX + 17.6 * s), Math.round(startY + 7.4 * s + wingBob), Math.ceil(1.6 * s), Math.ceil(1.2 * s));
    } else {
      // void_overlord: Giáp Hư Không Đế Vương + mảnh hộ tâm bay quanh
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX + 0.2 * s), Math.round(startY + 7 * s), Math.ceil(4 * s), Math.ceil(4.2 * s));
      ctx.fillRect(Math.round(startX + 13.8 * s), Math.round(startY + 7 * s), Math.ceil(4 * s), Math.ceil(4.2 * s));
      ctx.fillStyle = '#0f0a16';
      ctx.fillRect(Math.round(startX + 0.7 * s), Math.round(startY + 7.5 * s), Math.ceil(3 * s), Math.ceil(3.2 * s));
      ctx.fillRect(Math.round(startX + 14.3 * s), Math.round(startY + 7.5 * s), Math.ceil(3 * s), Math.ceil(3.2 * s));
      ctx.fillStyle = primaryArm;
      ctx.fillRect(Math.round(startX + 1.2 * s), Math.round(startY + 8 * s), Math.ceil(2 * s), Math.ceil(2.2 * s));
      ctx.fillRect(Math.round(startX + 14.8 * s), Math.round(startY + 8 * s), Math.ceil(2 * s), Math.ceil(2.2 * s));
      const floatOrb = Math.sin(animTime * 5) * s * 1.1;
      ctx.fillStyle = gemArm;
      ctx.fillRect(Math.round(startX - 1.8 * s), Math.round(startY + 4.5 * s + floatOrb), Math.ceil(1.6 * s), Math.ceil(1.6 * s));
      ctx.fillRect(Math.round(startX + 18.2 * s), Math.round(startY + 4.5 * s - floatOrb), Math.ceil(1.6 * s), Math.ceil(1.6 * s));
    }
  }

  // Mảnh Thép ép vào Giáp Nhân Vật — Chi tiết mới mạnh dần theo cấp Rèn (+1 / +3 / +6 / +9)
  if (heroForgeLv > 0) {
    ctx.save();
    const steelDark = '#1a1e24';
    const steelMid = heroForgeLv >= 6 ? '#adb5bd' : '#6c757d';
    const steelRim = heroForgeLv >= 9 ? '#ffd43b' : heroForgeLv >= 6 ? '#ff4d6d' : heroForgeLv >= 3 ? '#ff922b' : '#dee2e6';
    const steelGlow = heroId === 'abyss_sovereign' ? '#ff1833' : heroForgeLv >= 6 ? '#ff2a4b' : '#74c0fc';

    // Base forged energy ring beneath feet
    ctx.strokeStyle = Math.sin(animTime * 8) > 0 ? steelGlow : steelRim;
    ctx.lineWidth = Math.max(1.6, s * (0.55 + Math.min(0.4, heroForgeLv * 0.04)));
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, Math.round(startY + 11.5 * s), Math.round((10.2 + Math.min(2.5, heroForgeLv * 0.25)) * s), Math.round(3.8 * s), 0, 0, Math.PI * 2);
    ctx.stroke();

    // +1+: Double-Layered Riveted Forged Steel Shoulder Guards & Brushed Chest Steel Plate
    ctx.globalAlpha = 1;
    for (const side of [-1, 1]) {
      const px = side < 0 ? Math.round(startX + 0.5 * s) : Math.round(startX + 13.9 * s);
      const py = Math.round(startY + 8.2 * s);
      ctx.fillStyle = outline;
      ctx.fillRect(px - 1, py - 1, Math.ceil(3.7 * s) + 2, Math.ceil(2.8 * s) + 2);
      ctx.fillStyle = steelDark;
      ctx.fillRect(px, py, Math.ceil(3.5 * s), Math.ceil(2.6 * s));
      ctx.fillStyle = steelMid;
      ctx.fillRect(px, py, Math.ceil(3.5 * s), Math.ceil(1.1 * s));
      ctx.fillStyle = '#e9ecef';
      ctx.fillRect(px, py, Math.ceil(3.5 * s), Math.max(1, Math.ceil(0.4 * s)));
      ctx.fillStyle = outline;
      ctx.fillRect(px, py + Math.round(1.3 * s), Math.ceil(3.5 * s), Math.max(1, Math.ceil(0.35 * s)));
      // Twin forged steel rivets
      ctx.fillStyle = steelGlow;
      ctx.fillRect(px + Math.round(0.6 * s), py + Math.round(1.7 * s), Math.max(1, Math.ceil(0.6 * s)), Math.max(1, Math.ceil(0.6 * s)));
      ctx.fillRect(px + Math.round(2.3 * s), py + Math.round(1.7 * s), Math.max(1, Math.ceil(0.6 * s)), Math.max(1, Math.ceil(0.6 * s)));
    }
    ctx.fillStyle = outline;
    ctx.fillRect(Math.round(startX + 6.1 * s), Math.round(startY + 11.6 * s), Math.ceil(5.8 * s), Math.max(2, Math.ceil(1.1 * s)));
    ctx.fillStyle = steelRim;
    ctx.fillRect(Math.round(startX + 6.4 * s), Math.round(startY + 11.8 * s), Math.ceil(5.2 * s), Math.max(1, Math.ceil(0.65 * s)));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(startX + 6.8 * s), Math.round(startY + 11.8 * s), Math.ceil(2.2 * s), Math.max(1, Math.ceil(0.3 * s)));

    // +3+: Twin Forged Steel Crest Spikes & Glowing Chest Core Diamond
    if (heroForgeLv >= 3) {
      for (const side of [-1, 1]) {
        ctx.fillStyle = steelDark;
        ctx.beginPath();
        ctx.moveTo(side * 7.8 * s, startY + 8.2 * s);
        ctx.lineTo(side * 10.8 * s, startY + 4.8 * s - (heroForgeLv >= 6 ? 1.4 * s : 0));
        ctx.lineTo(side * 8.6 * s, startY + 10.4 * s);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = steelRim;
        ctx.lineWidth = Math.max(1, s * 0.35);
        ctx.stroke();
      }
      const cy = Math.round(startY + 10.4 * s);
      ctx.fillStyle = steelGlow;
      ctx.beginPath();
      ctx.moveTo(0, cy - 1.3 * s);
      ctx.lineTo(1.2 * s, cy);
      ctx.lineTo(0, cy + 1.3 * s);
      ctx.lineTo(-1.2 * s, cy);
      ctx.closePath();
      ctx.fill();
    }

    // +6+: Orbiting Beveled Steel Shield Plates & Double Halo
    const plateCount = Math.min(5, Math.max(2, Math.floor(heroForgeLv / 2) + 1));
    for (let k = 0; k < plateCount; k++) {
      const a = animTime * (heroForgeLv >= 6 ? 4.6 : 3.6) + (k * Math.PI * 2) / plateCount;
      const fx = Math.round(Math.cos(a) * (11.5 + (heroForgeLv >= 6 ? 1.2 : 0)) * s);
      const fy = Math.round(startY + 8 * s + Math.sin(a) * 4 * s);
      const pr = s * (heroForgeLv >= 6 ? 0.95 : 0.7);
      ctx.fillStyle = outline;
      ctx.fillRect(fx - Math.ceil(pr), fy - Math.ceil(pr * 1.15), Math.ceil(pr * 2), Math.ceil(pr * 2.3));
      ctx.fillStyle = k % 2 === 0 ? steelGlow : steelRim;
      ctx.fillRect(fx - Math.ceil(pr * 0.65), fy - Math.ceil(pr * 0.75), Math.ceil(pr * 1.3), Math.ceil(pr * 1.5));
    }

    // +9/+10: Supreme Forged Steel Emperor Crown Crest
    if (heroForgeLv >= 9) {
      ctx.strokeStyle = steelRim;
      ctx.lineWidth = Math.max(1.4, s * 0.55);
      ctx.beginPath();
      ctx.ellipse(0, Math.round(startY - 3.2 * s + Math.sin(animTime * 4) * s * 0.3), Math.round(6.8 * s), Math.max(2, Math.round(1.9 * s)), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Ornate VIP Male War God Details — Distinct Physical Silhouettes & Armor per Skin Motif!
  if (skinCfg) {
    ctx.save();
    const motif = skinCfg.motif;
    const hy = Math.round(startY - 2.8 * s + Math.sin(animTime * 3.5) * s * 0.35);

    // 1. Motif-Specific Shoulder Pauldrons & Chest Armor Plate
    if (motif === 'blaze') {
      // Swept Dragon-Jaw Pauldrons + Shoulder Exhaust Flame Vents + Magma Furnace Chest Core
      for (const side of [-1, 1]) {
        const px = Math.round(side * 8.4 * s);
        const py = Math.round(startY + 8.6 * s);
        ctx.fillStyle = outline;
        ctx.beginPath();
        ctx.moveTo(px - side * 2.0 * s, py + 2.0 * s);
        ctx.lineTo(px + side * 4.8 * s, py - 3.6 * s);
        ctx.lineTo(px + side * 3.4 * s, py + 0.6 * s);
        ctx.lineTo(px + side * 5.0 * s, py + 1.8 * s);
        ctx.lineTo(px - side * 1.6 * s, py + 2.6 * s);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = skinCfg.capeColor;
        ctx.beginPath();
        ctx.moveTo(px - side * 1.4 * s, py + 1.6 * s);
        ctx.lineTo(px + side * 3.9 * s, py - 2.7 * s);
        ctx.lineTo(px + side * 2.6 * s, py + 0.5 * s);
        ctx.lineTo(px + side * 3.9 * s, py + 1.4 * s);
        ctx.closePath();
        ctx.fill();

        // Blazing Shoulder Flame Exhaust
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(Math.round(px + side * 2.2 * s - (side < 0 ? s * 1.2 : 0)), Math.round(py - 4.4 * s), Math.ceil(1.4 * s), Math.ceil(1.8 * s));
      }

      // Magma Furnace Diamond Core
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.moveTo(0, startY + 9.2 * s);
      ctx.lineTo(2.4 * s, startY + 11.4 * s);
      ctx.lineTo(0, startY + 13.8 * s);
      ctx.lineTo(-2.4 * s, startY + 11.4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ff922b';
      ctx.beginPath();
      ctx.moveTo(0, startY + 9.8 * s);
      ctx.lineTo(1.7 * s, startY + 11.4 * s);
      ctx.lineTo(0, startY + 13.1 * s);
      ctx.lineTo(-1.7 * s, startY + 11.4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff9db';
      ctx.fillRect(Math.round(-0.7 * s), Math.round(startY + 10.9 * s), Math.ceil(1.4 * s), Math.ceil(1.1 * s));

      // Dragon-Horned Helmet Crest & Twin Flaming Horns
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(-1.2 * s), Math.round(startY - 3.0 * s), Math.ceil(2.4 * s), Math.ceil(3.6 * s));
      ctx.fillStyle = skinCfg.trimColor;
      ctx.fillRect(Math.round(-0.7 * s), Math.round(startY - 2.6 * s), Math.ceil(1.4 * s), Math.ceil(2.8 * s));
      for (const side of [-1, 1]) {
        ctx.fillStyle = outline;
        ctx.beginPath();
        ctx.moveTo(side * 3.8 * s, startY + 1.2 * s);
        ctx.quadraticCurveTo(side * 7.8 * s, startY - 0.5 * s, side * 9.4 * s, startY - 4.6 * s);
        ctx.lineTo(side * 4.8 * s, startY - 1.4 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = skinCfg.auraColor;
        ctx.beginPath();
        ctx.moveTo(side * 4.1 * s, startY + 0.8 * s);
        ctx.quadraticCurveTo(side * 7.2 * s, startY - 0.5 * s, side * 8.6 * s, startY - 3.9 * s);
        ctx.lineTo(side * 5.0 * s, startY - 1.2 * s);
        ctx.closePath();
        ctx.fill();
      }
    } else if (motif === 'frost') {
      // Towering Angular Ice-Spire Shoulder Plates + Crystal Chest Diamond
      for (const side of [-1, 1]) {
        const px = Math.round(side * 8.4 * s);
        const py = Math.round(startY + 8.6 * s);
        ctx.fillStyle = outline;
        ctx.beginPath();
        ctx.moveTo(px - side * 1.8 * s, py + 2.2 * s);
        ctx.lineTo(px + side * 1.2 * s, py - 4.2 * s);
        ctx.lineTo(px + side * 4.4 * s, py - 1.4 * s);
        ctx.lineTo(px + side * 2.2 * s, py + 2.4 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = skinCfg.wingColor;
        ctx.beginPath();
        ctx.moveTo(px - side * 1.2 * s, py + 1.7 * s);
        ctx.lineTo(px + side * 1.2 * s, py - 3.2 * s);
        ctx.lineTo(px + side * 3.6 * s, py - 1.1 * s);
        ctx.lineTo(px + side * 1.8 * s, py + 1.8 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(px + side * 0.4 * s), Math.round(py - 2.0 * s), Math.ceil(1.0 * s), Math.ceil(2.6 * s));
      }

      // 5-Spire Glacier Ice Crown
      for (const [cxOff, ch] of [[-4.8, 3.2], [-2.4, 4.4], [0, 5.6], [2.4, 4.4], [4.8, 3.2]]) {
        ctx.fillStyle = outline;
        ctx.beginPath();
        ctx.moveTo((cxOff - 1.1) * s, startY + 0.8 * s);
        ctx.lineTo(cxOff * s, startY - ch * s);
        ctx.lineTo((cxOff + 1.1) * s, startY + 0.8 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = cxOff === 0 ? '#ffffff' : skinCfg.auraColor;
        ctx.beginPath();
        ctx.moveTo((cxOff - 0.65) * s, startY + 0.5 * s);
        ctx.lineTo(cxOff * s, startY - (ch - 0.7) * s);
        ctx.lineTo((cxOff + 0.65) * s, startY + 0.5 * s);
        ctx.closePath();
        ctx.fill();
      }

      // Armored Ice Half-Mask on Chin (when facing forward/side)
      if (dir !== 'up') {
        ctx.fillStyle = outline;
        ctx.fillRect(Math.round(startX + 5.8 * s), Math.round(startY + 6.9 * s), Math.ceil(6.4 * s), Math.ceil(1.9 * s));
        ctx.fillStyle = skinCfg.trimColor;
        ctx.fillRect(Math.round(startX + 6.3 * s), Math.round(startY + 7.2 * s), Math.ceil(5.4 * s), Math.ceil(1.2 * s));
      }

      // Hex Crystal Core on Chest
      ctx.fillStyle = skinCfg.auraColor;
      ctx.fillRect(Math.round(-1.5 * s), Math.round(startY + 10.3 * s), Math.ceil(3.0 * s), Math.ceil(3.0 * s));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(-0.7 * s), Math.round(startY + 11.1 * s), Math.ceil(1.4 * s), Math.ceil(1.4 * s));
    } else if (motif === 'void') {
      // Layered Dark Samurai Oni Pauldrons + 4 Curved Demon Horns + Forehead Void Eye
      for (const side of [-1, 1]) {
        const px = Math.round(side * 8.4 * s);
        const py = Math.round(startY + 8.6 * s);
        for (let layer = 0; layer < 2; layer++) {
          ctx.fillStyle = outline;
          ctx.fillRect(px - Math.ceil(2.3 * s), py + Math.round(layer * 1.9 * s) - Math.ceil(1.2 * s), Math.ceil(4.8 * s), Math.ceil(2.1 * s));
          ctx.fillStyle = layer === 0 ? skinCfg.capeColor : skinCfg.capeDarkColor;
          ctx.fillRect(px - Math.ceil(1.8 * s), py + Math.round(layer * 1.9 * s) - Math.ceil(0.8 * s), Math.ceil(3.8 * s), Math.ceil(1.3 * s));
        }
        // Upward Samurai Shoulder Spike
        ctx.fillStyle = skinCfg.trimColor;
        ctx.beginPath();
        ctx.moveTo(px + side * 1.5 * s, py - 1.0 * s);
        ctx.lineTo(px + side * 4.4 * s, py - 3.8 * s);
        ctx.lineTo(px + side * 2.5 * s, py + 0.6 * s);
        ctx.closePath();
        ctx.fill();

        // 2 Pairs of Curved Oni Abyss Horns (Large Outer + Sharp Inner)
        ctx.fillStyle = outline;
        ctx.beginPath();
        ctx.moveTo(side * 4.2 * s, startY + 0.8 * s);
        ctx.lineTo(side * 9.5 * s, startY - 4.4 * s);
        ctx.lineTo(side * 3.4 * s, startY - 1.8 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = skinCfg.trimColor;
        ctx.beginPath();
        ctx.moveTo(side * 4.2 * s, startY + 0.4 * s);
        ctx.lineTo(side * 8.6 * s, startY - 3.8 * s);
        ctx.lineTo(side * 3.8 * s, startY - 1.3 * s);
        ctx.closePath();
        ctx.fill();

        // Inner Horn Pair
        ctx.fillStyle = skinCfg.auraColor;
        ctx.beginPath();
        ctx.moveTo(side * 1.8 * s, startY - 0.2 * s);
        ctx.lineTo(side * 4.2 * s, startY - 3.6 * s);
        ctx.lineTo(side * 2.8 * s, startY - 0.2 * s);
        ctx.closePath();
        ctx.fill();
      }

      // Third Void Eye on Brow (when not facing 'up') + Chest Void Vortex
      if (dir !== 'up') {
        ctx.fillStyle = outline;
        ctx.fillRect(Math.round(-1.1 * s), Math.round(startY + 2.3 * s), Math.ceil(2.2 * s), Math.ceil(1.4 * s));
        ctx.fillStyle = skinCfg.auraColor;
        ctx.fillRect(Math.round(-0.6 * s), Math.round(startY + 2.6 * s), Math.ceil(1.2 * s), Math.ceil(0.8 * s));
      }
      ctx.strokeStyle = skinCfg.trimColor;
      ctx.lineWidth = Math.max(1.5, s * 0.6);
      ctx.beginPath();
      ctx.arc(0, Math.round(startY + 11.4 * s), Math.round(1.9 * s), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#09070d';
      ctx.beginPath();
      ctx.arc(0, Math.round(startY + 11.4 * s), Math.round(1.1 * s), 0, Math.PI * 2);
      ctx.fill();
    } else if (motif === 'cyber') {
      // Angular Mecha Shoulder Missile/Thruster Pods with Cooling Vents + Full-Width Cyber Visor + Comm Antennas
      for (const side of [-1, 1]) {
        const px = Math.round(side * 8.6 * s);
        const py = Math.round(startY + 8.6 * s);
        ctx.fillStyle = outline;
        ctx.fillRect(px - Math.ceil(2.5 * s), py - Math.ceil(2.2 * s), Math.ceil(5.0 * s), Math.ceil(4.4 * s));
        ctx.fillStyle = skinCfg.capeDarkColor;
        ctx.fillRect(px - Math.ceil(2.0 * s), py - Math.ceil(1.7 * s), Math.ceil(4.0 * s), Math.ceil(3.4 * s));
        ctx.fillStyle = skinCfg.trimColor;
        ctx.fillRect(px - Math.ceil(1.5 * s), py - Math.ceil(1.2 * s), Math.ceil(3.0 * s), Math.ceil(0.8 * s));
        ctx.fillStyle = skinCfg.auraColor;
        ctx.fillRect(px - Math.ceil(1.5 * s), py + Math.ceil(0.2 * s), Math.ceil(3.0 * s), Math.ceil(0.8 * s));

        // Twin Metallic Helmet Radio Antennas with Blinking LED Tips
        ctx.fillStyle = outline;
        ctx.fillRect(Math.round(side * 5.6 * s - (side < 0 ? 1.2 * s : 0)), Math.round(startY - 4.4 * s), Math.ceil(1.4 * s), Math.ceil(5.2 * s));
        ctx.fillStyle = '#dee2e6';
        ctx.fillRect(Math.round(side * 5.8 * s - (side < 0 ? 0.9 * s : 0)), Math.round(startY - 4.0 * s), Math.ceil(0.9 * s), Math.ceil(4.4 * s));
        ctx.fillStyle = Math.sin(animTime * 10) > 0 ? '#00f0ff' : '#ff66c4';
        ctx.fillRect(Math.round(side * 5.6 * s - (side < 0 ? 1.1 * s : 0)), Math.round(startY - 4.9 * s), Math.ceil(1.3 * s), Math.ceil(1.1 * s));
      }

      // Hexagonal Chest Reactor Core & Circuit Bars
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(-2.1 * s), Math.round(startY + 10.0 * s), Math.ceil(4.2 * s), Math.ceil(3.4 * s));
      ctx.fillStyle = skinCfg.trimColor;
      ctx.fillRect(Math.round(-1.5 * s), Math.round(startY + 10.5 * s), Math.ceil(3.0 * s), Math.ceil(2.4 * s));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(-0.8 * s), Math.round(startY + 11.1 * s), Math.ceil(1.6 * s), Math.ceil(1.2 * s));

      // Rotating Segmented Holographic Targeting Reticle Halo
      ctx.strokeStyle = skinCfg.auraColor;
      ctx.lineWidth = Math.max(1.5, s * 0.6);
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.ellipse(0, hy, Math.round(6.6 * s), Math.max(2, Math.round(2.0 * s)), 0, animTime * 3, animTime * 3 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (motif === 'cosmic') {
      // 'cosmic': Sovereign Nebula Twin Wings + 5-Point Cosmic Star Crown + Orbiting Star Halo + Dual-Star Reactor Chest
      ctx.save();
      ctx.translate(0, hy);
      ctx.strokeStyle = skinCfg.auraColor;
      ctx.lineWidth = Math.max(1.6, s * 0.65);
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.round(7.4 * s), Math.round(3.1 * s), 0.15, 0, Math.PI * 2);
      ctx.stroke();
      for (let st = 0; st < 4; st++) {
        const ang = animTime * 2.4 + (st * Math.PI) / 2;
        const ox = Math.cos(ang) * 7.4 * s;
        const oy = Math.sin(ang) * 3.1 * s;
        ctx.fillStyle = st % 2 === 0 ? skinCfg.trimColor : skinCfg.wingColor;
        ctx.fillRect(Math.round(ox - 1.1 * s), Math.round(oy - 1.1 * s), Math.ceil(2.2 * s), Math.ceil(2.2 * s));
      }
      ctx.restore();

      // Cosmic Nebula Crown
      for (const [cxOff, ch] of [[-4.4, 2.8], [-2.2, 4.0], [0, 5.4], [2.2, 4.0], [4.4, 2.8]]) {
        ctx.fillStyle = outline;
        ctx.beginPath();
        ctx.moveTo((cxOff - 1.0) * s, startY + 0.6 * s);
        ctx.lineTo(cxOff * s, startY - ch * s);
        ctx.lineTo((cxOff + 1.0) * s, startY + 0.6 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = cxOff === 0 ? skinCfg.auraColor : skinCfg.wingColor;
        ctx.beginPath();
        ctx.moveTo((cxOff - 0.55) * s, startY + 0.4 * s);
        ctx.lineTo(cxOff * s, startY - (ch - 0.65) * s);
        ctx.lineTo((cxOff + 0.55) * s, startY + 0.4 * s);
        ctx.closePath();
        ctx.fill();
      }

      // Cosmic Swept Energy Wing Pauldrons
      for (const side of [-1, 1]) {
        const px = Math.round(side * 8.4 * s);
        const py = Math.round(startY + 8.6 * s);
        ctx.fillStyle = outline;
        ctx.beginPath();
        ctx.moveTo(px - side * 1.8 * s, py + 2.2 * s);
        ctx.lineTo(px + side * 5.6 * s, py - 4.4 * s);
        ctx.lineTo(px + side * 3.6 * s, py + 0.4 * s);
        ctx.lineTo(px + side * 5.2 * s, py + 1.8 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = skinCfg.capeColor;
        ctx.beginPath();
        ctx.moveTo(px - side * 1.3 * s, py + 1.6 * s);
        ctx.lineTo(px + side * 4.8 * s, py - 3.6 * s);
        ctx.lineTo(px + side * 2.8 * s, py + 0.4 * s);
        ctx.lineTo(px + side * 4.2 * s, py + 1.4 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = skinCfg.auraColor;
        ctx.fillRect(Math.round(px + side * 2.2 * s - (side < 0 ? s : 0)), Math.round(py - 2.6 * s), Math.ceil(1.5 * s), Math.ceil(1.5 * s));
      }

      // Cosmic Dual-Star Reactor Chest Core
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.arc(0, Math.round(startY + 11.4 * s), Math.round(2.4 * s), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = skinCfg.auraColor;
      ctx.beginPath();
      ctx.arc(0, Math.round(startY + 11.4 * s), Math.round(1.6 * s), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(-0.7 * s), Math.round(startY + 10.7 * s), Math.ceil(1.4 * s), Math.ceil(1.4 * s));
    } else {
      // 'divine': 5-Spire Imperial Sun Crown + 8-Ray Sunburst Halo + Winged Lion Pauldrons + Sacred Cross Chestplate
      // 8-Ray Sunburst Solar Halo Behind Head
      ctx.save();
      ctx.translate(0, hy);
      ctx.strokeStyle = skinCfg.trimColor;
      ctx.lineWidth = Math.max(1.6, s * 0.65);
      ctx.beginPath();
      ctx.arc(0, 0, Math.round(5.6 * s), 0, Math.PI * 2);
      ctx.stroke();
      for (let ray = 0; ray < 8; ray++) {
        const ra = animTime * 0.7 + (ray * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ra) * 5.6 * s, Math.sin(ra) * 5.6 * s);
        ctx.lineTo(Math.cos(ra) * 8.0 * s, Math.sin(ra) * 8.0 * s);
        ctx.stroke();
      }
      ctx.restore();

      // 5-Spire Imperial Crown
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(-4.2 * s), Math.round(startY - 1.5 * s), Math.ceil(8.4 * s), Math.ceil(2.2 * s));
      for (const [cxOff, ch] of [[-3.4, 2.2], [-1.7, 2.8], [0, 3.6], [1.7, 2.8], [3.4, 2.2]]) {
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(Math.round((cxOff - 0.5) * s), Math.round(startY - ch * s), Math.ceil(1.0 * s), Math.ceil((ch + 0.6) * s));
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(-0.4 * s), Math.round(startY - 2.6 * s), Math.ceil(0.8 * s), Math.ceil(1.2 * s));

      // Heavy Winged-Lion Golden Pauldrons
      for (const side of [-1, 1]) {
        const px = Math.round(side * 8.4 * s);
        const py = Math.round(startY + 8.6 * s);
        ctx.fillStyle = outline;
        ctx.fillRect(px - Math.ceil(2.4 * s), py - Math.ceil(1.6 * s), Math.ceil(4.8 * s), Math.ceil(3.8 * s));
        ctx.fillStyle = skinCfg.trimColor;
        ctx.fillRect(px - Math.ceil(1.9 * s), py - Math.ceil(1.1 * s), Math.ceil(3.8 * s), Math.ceil(2.8 * s));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - Math.ceil(0.9 * s), py - Math.ceil(0.4 * s), Math.ceil(1.8 * s), Math.ceil(1.4 * s));
        // Golden Lion Wing Spur
        ctx.fillStyle = '#ffd43b';
        ctx.beginPath();
        ctx.moveTo(px + side * 2.0 * s, py - 1.2 * s);
        ctx.lineTo(px + side * 5.2 * s, py - 3.0 * s);
        ctx.lineTo(px + side * 2.2 * s, py + 1.0 * s);
        ctx.closePath();
        ctx.fill();
      }

      // Sacred Cross Chest Core
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(-2.2 * s), Math.round(startY + 10.6 * s), Math.ceil(4.4 * s), Math.ceil(2.2 * s));
      ctx.fillRect(Math.round(-1.1 * s), Math.round(startY + 9.4 * s), Math.ceil(2.2 * s), Math.ceil(4.6 * s));
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(Math.round(-1.7 * s), Math.round(startY + 11.0 * s), Math.ceil(3.4 * s), Math.ceil(1.4 * s));
      ctx.fillRect(Math.round(-0.7 * s), Math.round(startY + 9.8 * s), Math.ceil(1.4 * s), Math.ceil(3.8 * s));
    }

    // 2. Clean Open Pixel-Game Skin Eyes (when not facing 'up')
    if (dir !== 'up') {
      const sEyeY = Math.round(startY + 5.65 * s);
      const sLeftX = Math.round(startX + 6.0 * s);
      const sRightX = Math.round(startX + 10.1 * s);
      const sEyeW = Math.max(2, Math.round(1.9 * s));
      const sEyeH = Math.max(2, Math.round(1.95 * s));
      const sGlint = Math.max(1, Math.round(0.8 * s));
      ctx.fillStyle = skinCfg.eyeColor;
      ctx.fillRect(sLeftX, sEyeY, sEyeW, sEyeH);
      ctx.fillRect(sRightX, sEyeY, sEyeW, sEyeH);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sLeftX, sEyeY, sGlint, sGlint);
      ctx.fillRect(sRightX, sEyeY, sGlint, sGlint);
    }

    // 3. Motif-Specific Orbiting Relics (Daggers / Snowflakes / Mini-Drones / Sacred Swords / Flame Embers)
    const relicCount = motif === 'void' || motif === 'cyber' ? 4 : 6;
    for (let m = 0; m < relicCount; m++) {
      const a = animTime * 2.9 + (m * Math.PI * 2) / relicCount;
      const rx = Math.round(Math.cos(a) * 12.6 * s);
      const ry = Math.round(startY + 7.5 * s + Math.sin(a) * 5.0 * s);
      if (motif === 'void') {
        // Orbiting Shadow Daggers
        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillStyle = outline;
        ctx.beginPath();
        ctx.moveTo(0, -1.8 * s);
        ctx.lineTo(0.9 * s, 1.4 * s);
        ctx.lineTo(-0.9 * s, 1.4 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = m % 2 === 0 ? skinCfg.trimColor : skinCfg.auraColor;
        ctx.beginPath();
        ctx.moveTo(0, -1.3 * s);
        ctx.lineTo(0.55 * s, 1.0 * s);
        ctx.lineTo(-0.55 * s, 1.0 * s);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (motif === 'divine') {
        // Orbiting Floating Sacred Miniature Energy Swords
        ctx.fillStyle = outline;
        ctx.fillRect(rx - Math.ceil(0.6 * s), ry - Math.ceil(2.0 * s), Math.ceil(1.2 * s), Math.ceil(4.0 * s));
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(rx - Math.ceil(1.1 * s), ry + Math.ceil(0.5 * s), Math.ceil(2.2 * s), Math.ceil(0.7 * s));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(rx - Math.ceil(0.35 * s), ry - Math.ceil(1.6 * s), Math.ceil(0.7 * s), Math.ceil(2.4 * s));
      } else if (motif === 'frost') {
        // Orbiting 8-Point Snowflakes
        ctx.fillStyle = skinCfg.auraColor;
        ctx.fillRect(rx - Math.ceil(1.1 * s), ry - Math.ceil(0.35 * s), Math.ceil(2.2 * s), Math.ceil(0.7 * s));
        ctx.fillRect(rx - Math.ceil(0.35 * s), ry - Math.ceil(1.1 * s), Math.ceil(0.7 * s), Math.ceil(2.2 * s));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(rx - Math.ceil(0.35 * s), ry - Math.ceil(0.35 * s), Math.ceil(0.7 * s), Math.ceil(0.7 * s));
      } else if (motif === 'cyber') {
        // Hovering Tactical Mini-Drones
        ctx.fillStyle = outline;
        ctx.fillRect(rx - Math.ceil(1.2 * s), ry - Math.ceil(0.8 * s), Math.ceil(2.4 * s), Math.ceil(1.6 * s));
        ctx.fillStyle = skinCfg.trimColor;
        ctx.fillRect(rx - Math.ceil(0.8 * s), ry - Math.ceil(0.5 * s), Math.ceil(1.6 * s), Math.ceil(1.0 * s));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(rx - Math.ceil(0.3 * s), ry - Math.ceil(0.3 * s), Math.ceil(0.6 * s), Math.ceil(0.6 * s));
      } else {
        // Blaze Flame Embers
        ctx.fillStyle = outline;
        ctx.fillRect(rx - Math.ceil(s * 0.75), ry - Math.ceil(s * 0.75), Math.ceil(s * 1.5), Math.ceil(s * 1.5));
        ctx.fillStyle = m % 2 === 0 ? skinCfg.auraColor : skinCfg.trimColor;
        ctx.fillRect(rx - Math.ceil(s * 0.48), ry - Math.ceil(s * 0.48), Math.ceil(s * 0.96), Math.ceil(s * 0.96));
      }
    }
    ctx.restore();
  }

  // 2. Signature ambient floating class aura effects (orbiting relics, embers, leaves, lightning, void skulls)
  drawHeroClassAuraEffects(
    ctx,
    heroId,
    0,
    0,
    s,
    animTime,
    inVehicle,
    'ambient',
    stars,
    skinCfg,
    valkyrieForm
  );

  // 3. Modular Hero Body Armor Pieces (Prestigious ultra-detailed high-pixel engraved battle armor with set-bonus glow!)
  if (equippedHeroArmorPieces) {
    const armMain = theme.cape;
    const armDark = theme.capeDark;
    const armTrim = skinCfg ? skinCfg.trimColor : heroId === 'abyss_sovereign' ? '#ff1e3c' : heroId === 'paladin' ? '#ffd43b' : theme.wing;
    const armGlow = theme.aura;
    const pieceCount =
      (equippedHeroArmorPieces.helm ? 1 : 0) +
      (equippedHeroArmorPieces.pauldrons ? 1 : 0) +
      (equippedHeroArmorPieces.chest ? 1 : 0) +
      (equippedHeroArmorPieces.gauntlets ? 1 : 0) +
      (equippedHeroArmorPieces.greaves ? 1 : 0);

    // Subtle royal set aura when wearing 3+ or full 5-piece prestigious armor
    if (pieceCount >= 3) {
      const shimmer = 0.22 + 0.16 * Math.sin(animTime * 4.5);
      ctx.save();
      ctx.strokeStyle = armTrim;
      ctx.globalAlpha = shimmer * (pieceCount === 5 ? 1.45 : 1.0);
      ctx.lineWidth = Math.max(1.2, s * 0.45);
      ctx.beginPath();
      ctx.ellipse(0, Math.round(startY + 11 * s), Math.round(9.8 * s), Math.round(10.6 * s), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (equippedHeroArmorPieces.helm) {
      // Sculpted Royal Crowned War Helm with gold brow band, cheek fins, engraved visor & soaring crest plume
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX + 3.2 * s), Math.round(startY - 2.0 * s), Math.ceil(11.6 * s), Math.ceil(5.2 * s));
      ctx.fillStyle = armDark;
      ctx.fillRect(Math.round(startX + 3.8 * s), Math.round(startY - 1.4 * s), Math.ceil(10.4 * s), Math.ceil(4.1 * s));
      ctx.fillStyle = armMain;
      ctx.fillRect(Math.round(startX + 4.3 * s), Math.round(startY - 1.2 * s), Math.ceil(9.4 * s), Math.ceil(2.8 * s));
      // Twin temple crest wings / horns & gold brow rivets
      ctx.fillStyle = armTrim;
      ctx.fillRect(Math.round(startX + 2.7 * s), Math.round(startY - 2.6 * s), Math.ceil(1.8 * s), Math.ceil(3.2 * s));
      ctx.fillRect(Math.round(startX + 13.5 * s), Math.round(startY - 2.6 * s), Math.ceil(1.8 * s), Math.ceil(3.2 * s));
      ctx.fillRect(Math.round(startX + 3.8 * s), Math.round(startY + 1.5 * s), Math.ceil(10.4 * s), Math.max(1, Math.ceil(0.8 * s)));
      // Top specular steel brow & jewel rivet
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(startX + 4.9 * s), Math.round(startY - 1.1 * s), Math.ceil(4.8 * s), Math.max(1, Math.ceil(0.5 * s)));
      // Tall Royal Crest Plume
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX + 7.4 * s), Math.round(startY - 3.9 * s), Math.ceil(3.2 * s), Math.ceil(5.8 * s));
      ctx.fillStyle = armTrim;
      ctx.fillRect(Math.round(startX + 7.8 * s), Math.round(startY - 3.4 * s), Math.ceil(2.4 * s), Math.ceil(4.9 * s));
      ctx.fillStyle = '#fff9db';
      ctx.fillRect(Math.round(startX + 8.3 * s), Math.round(startY - 3.0 * s), Math.ceil(0.85 * s), Math.ceil(2.8 * s));
      // Luminous crown jewel on brow center
      ctx.fillStyle = armGlow;
      ctx.fillRect(Math.round(startX + 8.2 * s), Math.round(startY + 0.5 * s), Math.ceil(1.6 * s), Math.ceil(1.6 * s));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(startX + 8.4 * s), Math.round(startY + 0.7 * s), Math.max(1, Math.ceil(0.55 * s)), Math.max(1, Math.ceil(0.55 * s)));
    }
    if (equippedHeroArmorPieces.pauldrons) {
      for (const side of [-1, 1]) {
        const px = side < 0 ? startX - 0.8 * s : startX + 13.3 * s;
        const py = startY + 6.9 * s;
        // Multi-tier Royal Lion Pauldrons with gold border, rivets & glowing shoulder blades
        ctx.fillStyle = outline;
        ctx.fillRect(Math.round(px), Math.round(py), Math.ceil(5.5 * s), Math.ceil(4.9 * s));
        ctx.fillStyle = armDark;
        ctx.fillRect(Math.round(px + 0.45 * s), Math.round(py + 0.45 * s), Math.ceil(4.6 * s), Math.ceil(4.0 * s));
        ctx.fillStyle = armMain;
        ctx.fillRect(Math.round(px + 0.6 * s), Math.round(py + 0.6 * s), Math.ceil(4.3 * s), Math.ceil(2.3 * s));
        ctx.fillStyle = armTrim;
        ctx.fillRect(Math.round(px + 0.6 * s), Math.round(py + 0.5 * s), Math.ceil(4.3 * s), Math.ceil(1.0 * s));
        ctx.fillRect(Math.round(px + 0.6 * s), Math.round(py + 3.2 * s), Math.ceil(4.3 * s), Math.max(1, Math.ceil(0.7 * s)));
        // Triple gold rivets & crisp metallic specular streak
        ctx.fillStyle = '#fff9db';
        ctx.fillRect(Math.round(px + 1.1 * s), Math.round(py + 0.75 * s), Math.max(1, Math.ceil(0.6 * s)), Math.max(1, Math.ceil(0.55 * s)));
        ctx.fillRect(Math.round(px + 2.4 * s), Math.round(py + 0.75 * s), Math.max(1, Math.ceil(0.6 * s)), Math.max(1, Math.ceil(0.55 * s)));
        ctx.fillRect(Math.round(px + 3.7 * s), Math.round(py + 0.75 * s), Math.max(1, Math.ceil(0.6 * s)), Math.max(1, Math.ceil(0.55 * s)));
        // Twin angled shoulder crest blades
        ctx.fillStyle = outline;
        ctx.fillRect(Math.round(px + (side < 0 ? -1.1 * s : 4.6 * s)), Math.round(py - 2.0 * s), Math.ceil(2.0 * s), Math.ceil(3.0 * s));
        ctx.fillStyle = armGlow;
        ctx.fillRect(Math.round(px + (side < 0 ? -0.65 * s : 4.95 * s)), Math.round(py - 1.5 * s), Math.ceil(1.2 * s), Math.ceil(2.1 * s));
      }
    }
    if (equippedHeroArmorPieces.chest) {
      // Prestigious Sculpted Cuirass with Engraved Royal Emblem, Pectoral Plates & Pulsing Star Core
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX + 3.9 * s), Math.round(startY + 8.6 * s), Math.ceil(10.2 * s), Math.ceil(6.5 * s));
      ctx.fillStyle = armDark;
      ctx.fillRect(Math.round(startX + 4.5 * s), Math.round(startY + 9.1 * s), Math.ceil(9.0 * s), Math.ceil(5.5 * s));
      ctx.fillStyle = armMain;
      ctx.fillRect(Math.round(startX + 5.1 * s), Math.round(startY + 9.5 * s), Math.ceil(7.8 * s), Math.ceil(3.5 * s));
      // Engraved royal chevron trim & specular pectoral highlights
      ctx.fillStyle = armTrim;
      ctx.fillRect(Math.round(startX + 4.6 * s), Math.round(startY + 9.1 * s), Math.ceil(8.8 * s), Math.max(1, Math.ceil(0.65 * s)));
      ctx.fillRect(Math.round(startX + 4.6 * s), Math.round(startY + 13.0 * s), Math.ceil(8.8 * s), Math.ceil(1.25 * s));
      // Diagonal pixel emblem bars ("V" royal sigil across chest!)
      ctx.fillStyle = armTrim;
      ctx.fillRect(Math.round(startX + 5.5 * s), Math.round(startY + 10.6 * s), Math.ceil(1.6 * s), Math.max(1, Math.ceil(0.6 * s)));
      ctx.fillRect(Math.round(startX + 10.9 * s), Math.round(startY + 10.6 * s), Math.ceil(1.6 * s), Math.max(1, Math.ceil(0.6 * s)));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(startX + 5.4 * s), Math.round(startY + 9.7 * s), Math.ceil(2.5 * s), Math.max(1, Math.ceil(0.48 * s)));
      ctx.fillRect(Math.round(startX + 10.1 * s), Math.round(startY + 9.7 * s), Math.ceil(2.5 * s), Math.max(1, Math.ceil(0.48 * s)));
      // Central Sovereign Diamond Reactor Core (pulses with light!)
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX + 7.4 * s), Math.round(startY + 9.9 * s), Math.ceil(3.2 * s), Math.ceil(3.0 * s));
      ctx.fillStyle = armTrim;
      ctx.fillRect(Math.round(startX + 7.75 * s), Math.round(startY + 10.25 * s), Math.ceil(2.5 * s), Math.ceil(2.3 * s));
      ctx.fillStyle = armGlow;
      ctx.fillRect(Math.round(startX + 8.1 * s), Math.round(startY + 10.6 * s), Math.ceil(1.8 * s), Math.ceil(1.6 * s));
      ctx.fillStyle = Math.sin(animTime * 6) > 0 ? '#ffffff' : '#fff3bf';
      ctx.fillRect(Math.round(startX + 8.45 * s), Math.round(startY + 10.85 * s), Math.max(1, Math.ceil(0.75 * s)), Math.max(1, Math.ceil(0.75 * s)));
    }
    if (equippedHeroArmorPieces.gauntlets) {
      for (const side of [-1, 1]) {
        const gx = side < 0 ? startX + 0.0 * s : startX + 14.3 * s;
        const gy = startY + 11.0 * s;
        ctx.fillStyle = outline;
        ctx.fillRect(Math.round(gx), Math.round(gy), Math.ceil(3.7 * s), Math.ceil(4.0 * s));
        ctx.fillStyle = armDark;
        ctx.fillRect(Math.round(gx + 0.4 * s), Math.round(gy + 0.4 * s), Math.ceil(2.9 * s), Math.ceil(3.2 * s));
        ctx.fillStyle = armMain;
        ctx.fillRect(Math.round(gx + 0.55 * s), Math.round(gy + 0.55 * s), Math.ceil(2.6 * s), Math.ceil(1.9 * s));
        ctx.fillStyle = armTrim;
        ctx.fillRect(Math.round(gx + 0.4 * s), Math.round(gy + 0.4 * s), Math.ceil(2.9 * s), Math.ceil(0.8 * s));
        // Knuckle spikes & glowing rune stud
        ctx.fillStyle = armGlow;
        ctx.fillRect(Math.round(gx + 1.35 * s), Math.round(gy + 1.3 * s), Math.max(1, Math.ceil(0.95 * s)), Math.max(1, Math.ceil(0.95 * s)));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(gx + 0.75 * s), Math.round(gy + 2.55 * s), Math.max(1, Math.ceil(0.65 * s)), Math.max(1, Math.ceil(0.55 * s)));
        ctx.fillRect(Math.round(gx + 2.05 * s), Math.round(gy + 2.55 * s), Math.max(1, Math.ceil(0.65 * s)), Math.max(1, Math.ceil(0.55 * s)));
      }
    }
    if (equippedHeroArmorPieces.greaves && !inVehicle) {
      for (const lx of [startX + 3.1 * s, startX + 10.0 * s]) {
        ctx.fillStyle = outline;
        ctx.fillRect(Math.round(lx), Math.round(startY + 16.6 * s), Math.ceil(4.9 * s), Math.ceil(5.1 * s));
        ctx.fillStyle = armDark;
        ctx.fillRect(Math.round(lx + 0.45 * s), Math.round(startY + 17.0 * s), Math.ceil(4.0 * s), Math.ceil(4.3 * s));
        // Sculpted lion knee-cop plate & gold-trimmed shin guard
        ctx.fillStyle = armMain;
        ctx.fillRect(Math.round(lx + 0.65 * s), Math.round(startY + 17.3 * s), Math.ceil(3.6 * s), Math.ceil(2.0 * s));
        ctx.fillStyle = armTrim;
        ctx.fillRect(Math.round(lx + 0.55 * s), Math.round(startY + 18.4 * s), Math.ceil(3.8 * s), Math.ceil(0.95 * s));
        ctx.fillRect(Math.round(lx + 0.55 * s), Math.round(startY + 20.4 * s), Math.ceil(3.8 * s), Math.max(1, Math.ceil(0.65 * s)));
        // Knee crystal & bright specular steel streak
        ctx.fillStyle = armGlow;
        ctx.fillRect(Math.round(lx + 1.9 * s), Math.round(startY + 17.2 * s), Math.ceil(1.1 * s), Math.ceil(1.0 * s));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(lx + 1.2 * s), Math.round(startY + 17.45 * s), Math.ceil(1.6 * s), Math.max(1, Math.ceil(0.55 * s)));
      }
    }
  }

  // 4. Phase 2 Thức Tỉnh (Awakened Super Form Aura, Crown Sigil, Rising Pillars & Glowing Eyes)
  if (phase2Active) {
    const p2Meta = HERO_PHASE2_COSTS[heroId];
    const p2Col = heroId === 'abyss_sovereign' ? '#ff1833' : p2Meta?.color || theme.aura;
    const p2Sub = heroId === 'abyss_sovereign' ? '#080102' : '#ffffff';
    ctx.save();

    // Multi-layered pulsing radiant energy halo behind/around hero
    const pulse = 1 + Math.sin(animTime * 9) * 0.1;
    ctx.globalAlpha = 0.78;
    ctx.strokeStyle = p2Col;
    ctx.lineWidth = Math.max(2, s * 0.85);
    ctx.beginPath();
    ctx.ellipse(0, Math.round(startY + 10.5 * s), Math.round(12.2 * s * pulse), Math.round(13.0 * s * pulse), 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = p2Sub;
    ctx.lineWidth = Math.max(1.2, s * 0.45);
    ctx.setLineDash([Math.max(3, s * 1.4), Math.max(2, s * 1.0)]);
    ctx.beginPath();
    ctx.ellipse(0, Math.round(startY + 10.5 * s), Math.round(14.2 * s), Math.round(14.8 * s), 0, animTime * 3.5, animTime * 3.5 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rising Phase 2 Flame / Light Energy Pillars flanking hero
    for (let k = 0; k < 6; k++) {
      const sideX = (k % 2 === 0 ? -1 : 1) * (8.5 + (k % 3) * 2.1) * s;
      const cycle = ((animTime * 2.4 + k * 0.27) % 1);
      const py = startY + (18 - cycle * 22) * s;
      const ph = (2.4 + Math.sin(animTime * 11 + k) * 0.7) * s;
      ctx.globalAlpha = (1 - cycle) * 0.88;
      ctx.fillStyle = k % 2 === 0 ? p2Col : p2Sub;
      ctx.fillRect(Math.round(sideX - 0.6 * s), Math.round(py), Math.max(2, Math.ceil(1.2 * s)), Math.ceil(ph));
    }

    // Floating Awakened Phase 2 Crown / Twin Halo Crest above head
    const crestY = Math.round(startY - 4.4 * s + Math.sin(animTime * 5) * 0.5 * s);
    ctx.globalAlpha = 0.96;
    if (heroId === 'abyss_sovereign') {
      // Pure Shadow-Black & Blood-Red Crown Diadem (No angel wings)
      ctx.fillStyle = '#080102';
      ctx.fillRect(Math.round(-4.6 * s), Math.round(crestY - 0.8 * s), Math.ceil(9.2 * s), Math.ceil(2.0 * s));
      ctx.fillStyle = '#ff1833';
      ctx.fillRect(Math.round(-3.8 * s), Math.round(crestY - 2.0 * s), Math.ceil(1.2 * s), Math.ceil(2.2 * s));
      ctx.fillRect(Math.round(-0.7 * s), Math.round(crestY - 3.0 * s), Math.ceil(1.4 * s), Math.ceil(3.2 * s));
      ctx.fillRect(Math.round(2.6 * s), Math.round(crestY - 2.0 * s), Math.ceil(1.2 * s), Math.ceil(2.2 * s));
    } else {
      ctx.strokeStyle = p2Col;
      ctx.lineWidth = Math.max(1.8, s * 0.75);
      ctx.beginPath();
      ctx.ellipse(0, crestY, Math.round(5.8 * s), Math.max(2, Math.round(1.7 * s)), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(-1.2 * s), Math.round(crestY - 2.4 * s), Math.ceil(0.8 * s), Math.ceil(2.4 * s));
      ctx.fillRect(Math.round(0.4 * s), Math.round(crestY - 2.4 * s), Math.ceil(0.8 * s), Math.ceil(2.4 * s));
    }

    // Intensified Phase 2 Glowing Eyes highlight when visible
    if (dir !== 'up') {
      const eyeY = Math.round(startY + 5.7 * s);
      const leftEyeX = Math.round(startX + 6.0 * s);
      const rightEyeX = Math.round(startX + 10.1 * s);
      const eyeW = Math.max(2, Math.round(1.9 * s));
      const eyeH = Math.max(2, Math.round(1.6 * s));
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = heroId === 'abyss_sovereign' ? '#ff2a4b' : p2Col;
      ctx.fillRect(leftEyeX, eyeY, eyeW, eyeH);
      ctx.fillRect(rightEyeX, eyeY, eyeW, eyeH);
      ctx.fillStyle = heroId === 'abyss_sovereign' ? '#ff758c' : '#ffffff';
      ctx.fillRect(leftEyeX, eyeY, Math.max(1, Math.round(0.85 * s)), Math.max(1, Math.round(0.85 * s)));
      ctx.fillRect(rightEyeX, eyeY, Math.max(1, Math.round(0.85 * s)), Math.max(1, Math.round(0.85 * s)));
    }
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Vẽ 10 loại Khiên chiến đấu (từ Khiên Gỗ Tân Thủ đến Khiên Ass Dark) + hiệu ứng Thép Bóng Tối
 */
export function drawShieldSprite(
  ctx: CanvasRenderingContext2D,
  shieldId: ShieldId,
  cx: number,
  cy: number,
  scale: number,
  animTime = 0,
  forgeLv = 0,
  skinId = 'default'
) {
  const s = Math.max(1.3, scale);
  const cfg = getShieldById(shieldId);
  const shSkin = getGearSkinById(skinId);
  const outline = '#080a09';
  const isAssDark = shieldId === 'ass_dark';

  const shieldGrids: Record<ShieldId, string[]> = {
    wood_buckler: [
      '.....BBBBBB.....',
      '..BBBTSSSSSTBBB.',
      '.BTSSSSSSSSSSSTB',
      '.BSSMMMMMMMMSSSB',
      'BTSSMMWMMWMMSSST',
      'BSSMMMWWWMMMSSSB',
      'BSSMMWWYYWWMMSSB',
      'BSSMMWWYYWWMMSSB',
      'BSSMMMWWWMMMSSSB',
      'BTSSMMWMMWMMSSST',
      'BTSSMMMMMMMMSSST',
      '.BSSMMMMMMMMSSSB',
      '.BSSMMMMMMMMSSSB',
      '.BTSSSSSSSSSSSTB',
      '..BBBTSSSSSTBBB.',
      '.....BBBBBB.....',
    ],
    iron_kite: [
      '..BBBBBBBBBBBB..',
      '.BTTTTTTTTTTTTB.',
      'BTTSSSSSSSSSSSTB',
      'BSSMMMWWWMMMMSSB',
      'BSSMMMWWWMMMMSSB',
      'BSSMMMWWWMMMMSSB',
      'BSSWWWWYYYYWWWSB',
      'BSSWWWWYYYYWWWSB',
      'BSSMMMWWWMMMMSSB',
      'BSSMMMWWWMMMMSSB',
      '.BSSMMWWMMMMSSB.',
      '.BSSMMWWMMMMSSB.',
      '..BSSMWWMMMSSB..',
      '..BSSMWWMMMSSB..',
      '...BSSWWMMSSB...',
      '....BSSSSSSB....',
      '.....BBSSBB.....',
      '......BBBB......',
    ],
    steel_tower: [
      'BBBBBBBBBBBBBBBB',
      'BTTTTTTTTTTTTTTB',
      'BSSMMMMMMMMMMSSB',
      'BSSMMWWWWWWMMSSB',
      'BSSMMKKKKKKMMSSB',
      'BSSMMMMMMMMMMSSB',
      'BSSMMMMYYMMMMSSB',
      'BSSMMMYYYYMMMSSB',
      'BSSMMYYYYYYMMSSB',
      'BSSMMMYYYYMMMSSB',
      'BSSMMMMYYMMMMSSB',
      'BSSMMMMMMMMMMSSB',
      'BSSMMMMMMMMMMSSB',
      'BSSMMMMMMMMMMSSB',
      'BSSMMMMMMMMMMSSB',
      'BTTTTTTTTTTTTTTB',
      'BBBBBBBBBBBBBBBB',
    ],
    crimson_aegis: [
      '..BB........BB..',
      '.BRRB......BRRB.',
      '.BRRRBBBBBBBBRR.',
      'BTTTTRRRRRRRTTTB',
      'BSSMMRRRRRRMMSSB',
      'BSSMMRYYYYRMMSSB',
      'BSSMRYYYYYYRMSSB',
      'BSSMRYYWWYYRMSSB',
      'BSSMRYYYYYYRMSSB',
      'BSSMMRYYYYRMMSSB',
      '.BSSMMRRRRMMSSB.',
      '.BSSMMRRRRMMSSB.',
      '..BSSMMRRMMSSB..',
      '..BSSMMRRMMSSB..',
      '...BSSRRRRSSB...',
      '....BSSRRSSB....',
      '.....BBSSBB.....',
      '......BBBB......',
    ],
    frost_barrier: [
      '....BBBBBBBB....',
      '..BBCCWWWWCCBB..',
      '.BCCWWWWWWWWCCB.',
      'BCCWWMMWWMMWWCCB',
      'BCCWMMMMMMMMWCCB',
      'BCWWMMWWWWMMWWCB',
      'BCWWMMWWWWMMWWCB',
      'BCWWWWYYYYWWWWCB',
      'BCWWWWYYYYWWWWCB',
      'BCWWMMWWWWMMWWCB',
      'BCWWMMWWWWMMWWCB',
      'BCCWMMMMMMMMWCCB',
      'BCCWWMMWWMMWWCCB',
      '.BCCWWWWWWWWCCB.',
      '..BBCCWWWWCCBB..',
      '....BBBBBBBB....',
    ],
    thunder_ward: [
      '.......BB.......',
      '......BYYB......',
      '.....BYYYYB.....',
      '....BYYWWYYB....',
      '...BTTYYYYTTB...',
      '..BSSMMYYMMSSB..',
      '.BSSMMWYYWMMSSB.',
      'BSSMMWWYYYYMMSSB',
      'BSSMMWWYYYYMMSSB',
      '.BSSMMWYYWMMSSB.',
      '..BSSMMYYMMSSB..',
      '...BSSMYYMMSSB..',
      '....BSSYYSSB....',
      '.....BSSSSB.....',
      '......BSSB......',
      '.......BB.......',
    ],
    dragon_scale: [
      '..BBBBBBBBBBBB..',
      '.BYYYYYYYYYYYYB.',
      'BYYOOOOOOOOOOYYB',
      'BYOORRRRRRRROOYB',
      'BOORRRWWWRRRROOB',
      'BOORRWWYYWWRROOB',
      'BOORRWWYYWWRROOB',
      'BOOORRWWWWROOOOB',
      '.BOOORRRRROOOOB.',
      '.BOOORRRRROOOOB.',
      '..BOOORRRROOOB..',
      '..BOOORRRROOOB..',
      '...BOOORROOOB...',
      '....BOORROOB....',
      '.....BORROB.....',
      '......BBBB......',
    ],
    celestial_bulwark: [
      '..BBBB....BBBB..',
      '.BWWYYBBBBYYWWB.',
      'BWWYYYYYYYYYYWWB',
      'BSSYYYYWWYYYYSSB',
      'BSSMMMYWWYMMMSSB',
      'BSSMMMYWWYMMMSSB',
      'BSSWWWWCCWWWWSSB',
      'BSSWWWWCCWWWWSSB',
      'BSSMMMYWWYMMMSSB',
      'BSSMMMYWWYMMMSSB',
      '.BSSMMYWWYMMSSB.',
      '.BSSMMYWWYMMSSB.',
      '..BSSMYWWYMSSB..',
      '..BSSMYWWYMSSB..',
      '...BSSYWWYSB...',
      '....BSSYYSSB....',
      '.....BBSSBB.....',
      '......BBBB......',
    ],
    void_prism: [
      '.....BBBBBB.....',
      '..BBBKKKKKKBBB..',
      '.BKKKKKKKKKKKKB.',
      'BKKPPDDPPDDPPKKB',
      'BKKPDDDDDDDDPKKB',
      'BKPDDCCWWCCDDDPKB',
      'BKPDDCWWWWCDDDPKB',
      'BKPDDCWWWWCDDDPKB',
      'BKPDDCCWWCCDDDPKB',
      'BKKPDDDDDDDDPKKB',
      '.BKKPPDDPPDDPKB.',
      '.BKKPDDDDDDPKB..',
      '..BKKPDDDDPKB...',
      '...BKKPDDPKB....',
      '....BKKPPKB.....',
      '.....BKKKB......',
      '......BBB.......',
    ],
    ass_dark: [
      '..BB........BB..',
      '.BKKBB....BBKKB.',
      '.BKKKRBBBBKKRKB.',
      'BKKKKKKKKKKKKKKB',
      'BKKKDDDDDDDDKKKB',
      'BKDDRRKKRRKKRDDKB',
      'BKDDRWKKRWKKRDDKB',
      'BKDDWWKKWWKKWDDKB',
      'BKKDDKKKKKKKKDDKB',
      'BKKDDRRRRRRRRDDKB',
      '.BKDDKKKKKKKKDDK.',
      '.BKKDDKKKKKKDDKB.',
      '..BKKDDKKKKDDKB..',
      '..BKKDDKKKKDDKB..',
      '...BKKDDDDDKKB...',
      '....BKKDDDDKB...',
      '.....BKKKKKB....',
      '......BBBBB.....',
    ],
  };

  const rows = shieldGrids[shieldId] || shieldGrids.iron_kite;
  const compiledShield = compileHiResGearGrid(`shield_${shieldId}`, rows, 'shield', shieldId);

  const basePalette: Record<string, string> = shSkin
    ? {
        B: outline,
        W: '#ffffff',
        S: shSkin.trimColor,
        T: shSkin.secondaryColor,
        M: shSkin.primaryColor,
        D: shSkin.secondaryColor,
        K: '#121018',
        Y: shSkin.glowColor,
        O: shSkin.primaryColor,
        R: shSkin.glowColor,
        P: shSkin.primaryColor,
        C: shSkin.glowColor,
      }
    : {
        B: outline,
        W: '#ffffff',
        S: forgeLv > 0 ? '#ff2a4b' : cfg?.trimColor || '#ced4da',
        T: cfg?.trimColor ? shadeHexColor(cfg.trimColor, -0.22) : '#868e96',
        M: cfg?.primaryColor || '#8d5524',
        D: cfg?.primaryColor ? shadeHexColor(cfg.primaryColor, -0.32) : '#495057',
        K: '#15171c',
        Y: cfg?.coreColor || '#ffd43b',
        O: '#ff922b',
        R: '#ff4d4f',
        P: '#be4bdb',
        C: '#22b8cf',
      };

  const shieldPal = buildHiResPalette(basePalette, outline);
  const bw = rows[0].length;
  const bh = rows.length;
  const ps = (s * 1.16) / GEAR_RES_SCALE;
  const startX = -Math.floor((bw * GEAR_RES_SCALE * ps) / 2);
  const startY = -Math.floor((bh * GEAR_RES_SCALE * ps) / 2);

  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));

  // Thép Bóng Tối / Ass Dark / Shield Skin VIP Aura Barrier
  if (isAssDark || forgeLv > 0 || shSkin) {
    const pulse = 0.52 + 0.34 * Math.sin(animTime * 6);
    ctx.strokeStyle = shSkin ? shSkin.glowColor : isAssDark ? '#ff1e3c' : '#b15cff';
    ctx.globalAlpha = pulse;
    ctx.lineWidth = Math.max(2, s * (shSkin && shSkin.tier >= 3 ? 0.95 : 0.7));
    ctx.beginPath();
    ctx.arc(0, 0, s * (shSkin ? 7.6 + shSkin.tier * 0.5 : 7.8), 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  drawHiResSpans(ctx, compiledShield, startX, startY, ps, shieldPal, outline);

  // Subtle animated forged-metal specular glint sweep & center gem gleam across shield face
  const gemGlint = 0.45 + 0.42 * Math.sin(animTime * 4.2);
  ctx.save();
  ctx.globalAlpha = gemGlint;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(Math.round(-s * 0.75), Math.round(-s * 1.1), Math.max(1, Math.ceil(s * 0.7)), Math.max(1, Math.ceil(s * 0.7)));
  ctx.restore();

  const sheenT = (animTime * 0.7) % 1.8;
  if (sheenT < 1) {
    ctx.save();
    ctx.globalAlpha = 0.30;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.2, s * 0.58);
    const offset = (sheenT - 0.5) * s * 10;
    ctx.beginPath();
    ctx.moveTo(offset - s * 2.5, -s * 4.5);
    ctx.lineTo(offset + s * 2.5, s * 4.5);
    ctx.stroke();
    ctx.restore();
  }

  // VIP Shield Tier Enhancements
  if (shSkin) {
    const w = s * 10.5;
    const h = s * 12.2;
    // Tier 2+: Twin Winged Energy Shield Blades & Top Crystal Crest
    if (shSkin.tier >= 2) {
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#080a09';
        ctx.beginPath();
        ctx.moveTo(side * w * 0.52, -h * 0.24);
        ctx.lineTo(side * w * 0.92, -h * 0.44);
        ctx.lineTo(side * w * 0.64, h * 0.14);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = shSkin.glowColor;
        ctx.beginPath();
        ctx.moveTo(side * w * 0.54, -h * 0.20);
        ctx.lineTo(side * w * 0.84, -h * 0.38);
        ctx.lineTo(side * w * 0.60, h * 0.08);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = shSkin.glowColor;
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.78);
      ctx.lineTo(w * 0.16, -h * 0.50);
      ctx.lineTo(-w * 0.16, -h * 0.50);
      ctx.closePath();
      ctx.fill();
    }

    // Tier 3: Towering 3-Spire Royal Crown + 4 Orbiting Imperial Gems
    if (shSkin.tier >= 3) {
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(Math.round(-w * 0.26), Math.round(-h * 0.64), Math.ceil(w * 0.12), Math.ceil(h * 0.16));
      ctx.fillRect(Math.round(-w * 0.07), Math.round(-h * 0.80), Math.ceil(w * 0.14), Math.ceil(h * 0.28));
      ctx.fillRect(Math.round(w * 0.14), Math.round(-h * 0.64), Math.ceil(w * 0.12), Math.ceil(h * 0.16));

      for (let k = 0; k < 4; k++) {
        const a = animTime * 3.2 + (k * Math.PI) / 2;
        const ox = Math.cos(a) * s * 8.6;
        const oy = Math.sin(a) * s * 8.6;
        ctx.fillStyle = '#080a09';
        ctx.fillRect(Math.round(ox - s * 0.8), Math.round(oy - s * 0.8), Math.ceil(s * 1.6), Math.ceil(s * 1.6));
        ctx.fillStyle = k % 2 === 0 ? '#ffd43b' : shSkin.glowColor;
        ctx.fillRect(Math.round(ox - s * 0.55), Math.round(oy - s * 0.55), Math.ceil(s * 1.1), Math.ceil(s * 1.1));
      }
    }
  }

  ctx.restore();
}

/**
 * Vẽ thanh Kiếm cận chiến cầm tay & vệt chém quét ngang
 */
export function drawHeldSwordSprite(
  ctx: CanvasRenderingContext2D,
  heroId: HeroId,
  cx: number,
  cy: number,
  scale: number,
  angle: number,
  animTime = 0,
  forgeLv = 0
) {
  const s = Math.max(1.4, scale);
  const edgeColors: Record<HeroId, string> = {
    warrior: '#ff6b6b',
    ranger: '#69db7c',
    thief: '#b197fc',
    wizard: '#66d9e8',
    paladin: '#ffd43b',
    celestial_god: '#fff3bf',
    abyss_sovereign: '#ff1e3c',
    eclipse_valkyrie: '#c084fc',
  };
  const edgeCol = forgeLv > 0 ? '#ff2a4b' : edgeColors[heroId] || '#ffd43b';

  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  ctx.rotate(angle);

  // Hilt & Crossguard
  ctx.fillStyle = '#080a09';
  ctx.fillRect(-2 * s, -1.6 * s, 3.6 * s, 3.2 * s);
  ctx.fillRect(1.2 * s, -3.8 * s, 2.2 * s, 7.6 * s);
  ctx.fillStyle = '#ffd43b';
  ctx.fillRect(1.5 * s, -3.2 * s, 1.5 * s, 6.4 * s);

  // Gleaming Sword Blade
  ctx.fillStyle = '#080a09';
  ctx.fillRect(3.2 * s, -2.2 * s, 14.5 * s, 4.4 * s);
  ctx.fillStyle = forgeLv > 0 ? '#1b1024' : '#f8f9fa';
  ctx.fillRect(3.5 * s, -1.5 * s, 13.4 * s, 3 * s);
  ctx.fillStyle = edgeCol;
  ctx.fillRect(4 * s, -0.5 * s, 12.2 * s, 1.1 * s);

  if (forgeLv > 0 || Math.sin(animTime * 8) > 0.3) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(14 * s, -1 * s, 2.4 * s, 2 * s);
  }
  ctx.restore();
}

export function drawSwordSlashEffect(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  angle: number,
  radius: number,
  progress: number,
  heroId: HeroId,
  forgeLv = 0
) {
  const colors: Record<HeroId, string> = {
    warrior: '#ff6b6b',
    ranger: '#69db7c',
    thief: '#d0bfff',
    wizard: '#66d9e8',
    paladin: '#ffd43b',
    celestial_god: '#fff3bf',
    abyss_sovereign: '#ff1e3c',
    eclipse_valkyrie: '#c084fc',
  };
  const col = forgeLv > 0 ? '#ff2a4b' : colors[heroId] || '#ffd43b';
  const alpha = Math.max(0, Math.min(1, progress));

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha * 0.82;

  ctx.strokeStyle = col;
  ctx.lineWidth = 18 * alpha;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.78, -1.25, 1.25);
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6 * alpha;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.85, -1.1, 1.1);
  ctx.stroke();

  ctx.restore();
}

/**
 * Vẽ Mảnh Rèn Giáp rơi ra từ Boss
 */
export function drawArmorFragmentPickup(ctx: CanvasRenderingContext2D, x: number, y: number, bobPhase: number) {
  const by = Math.sin(bobPhase * 3.8) * 3.5;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + by));

  ctx.fillStyle = 'rgba(255, 146, 43, 0.28)';
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#090b0a';
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(9, -2);
  ctx.lineTo(6, 9);
  ctx.lineTo(-6, 9);
  ctx.lineTo(-9, -2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ff922b';
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(6, -1);
  ctx.lineTo(4, 6);
  ctx.lineTo(-4, 6);
  ctx.lineTo(-6, -1);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fff3bf';
  ctx.fillRect(-2, -3, 4, 5);
  ctx.restore();
}

/**
 * Vẽ Rương / Giáp Boss rơi ra từ Boss
 */
export function drawBossArmorPickup(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bobPhase: number,
  armorId: BossArmorId = 'demon_plate'
) {
  const cfg = getBossArmorById(armorId);
  const col = cfg?.badgeColor || '#ffd43b';
  const by = Math.sin(bobPhase * 3.5) * 4;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + by));

  ctx.fillStyle = 'rgba(255, 212, 59, 0.25)';
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.stroke();

  // Mini Chestplate Silhouette
  ctx.fillStyle = '#080a09';
  ctx.fillRect(-10, -9, 20, 18);
  ctx.fillStyle = col;
  ctx.fillRect(-8, -7, 16, 13);
  ctx.fillStyle = '#16181a';
  ctx.fillRect(-4, -7, 8, 4);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-2, -1, 4, 4);

  ctx.restore();
}

/**
 * Vẽ Vòng Tròn Kỳ Bí 10★ xoay vòng quanh người chơi
 */
export function drawMysticCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  angle: number,
  elapsed: number
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Outer rotating glowing arcane ring
  ctx.save();
  ctx.rotate(angle);
  ctx.strokeStyle = 'rgba(255, 224, 102, 0.72)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Inner hexagram / mystic star geometry
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
  ctx.lineWidth = 1.8;
  for (let t = 0; t < 2; t++) {
    ctx.beginPath();
    for (let k = 0; k <= 3; k++) {
      const a = t * (Math.PI / 3) + (k * Math.PI * 2) / 3;
      const px = Math.cos(a) * radius * 0.88;
      const py = Math.sin(a) * radius * 0.88;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // 8 Rotating Rune Crystals on ring rim
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    const rx = Math.cos(a) * radius;
    const ry = Math.sin(a) * radius;
    ctx.fillStyle = i % 2 === 0 ? '#ffe066' : '#00f0ff';
    ctx.fillRect(rx - 4, ry - 4, 8, 8);
    ctx.strokeStyle = '#090b0a';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(rx - 4, ry - 4, 8, 8);
  }
  ctx.restore();

  // Counter-rotating inner mystic ring
  ctx.save();
  ctx.rotate(-angle * 1.45);
  ctx.strokeStyle = `rgba(230, 73, 128, ${(0.45 + Math.sin(elapsed * 5) * 0.15).toFixed(2)})`;
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.64, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

/**
 * Vẽ vật phẩm Đầu Lâu & Xương (chỉ Chúa Tể Hắc Ám mới nhặt được)
 */
export function drawSkullPickup(ctx: CanvasRenderingContext2D, x: number, y: number, bobPhase: number) {
  const by = Math.sin(bobPhase * 3.5) * 3.5;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + by));

  // Eerie crimson-purple aura
  ctx.fillStyle = 'rgba(255, 30, 60, 0.25)';
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();

  // Crossed bones behind skull
  ctx.strokeStyle = '#0b0d0c';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(-10, -7);
  ctx.lineTo(10, 9);
  ctx.moveTo(10, -7);
  ctx.lineTo(-10, 9);
  ctx.stroke();

  ctx.strokeStyle = '#e9ecef';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-10, -7);
  ctx.lineTo(10, 9);
  ctx.moveTo(10, -7);
  ctx.lineTo(-10, 9);
  ctx.stroke();

  // Crisp pixel skull
  ctx.fillStyle = '#0b0d0c';
  ctx.fillRect(-7, -8, 14, 12);
  ctx.fillRect(-5, 3, 10, 5);
  ctx.fillStyle = '#f8f9fa';
  ctx.fillRect(-5, -6, 10, 9);
  ctx.fillRect(-3, 2, 6, 4);
  // Crimson glowing eye sockets
  ctx.fillStyle = '#ff1e3c';
  ctx.fillRect(-4, -3, 3, 3);
  ctx.fillRect(1, -3, 3, 3);
  // Teeth gaps
  ctx.fillStyle = '#0b0d0c';
  ctx.fillRect(-2, 4, 1, 2);
  ctx.fillRect(1, 4, 1, 2);

  ctx.restore();
}

/**
 * Vẽ Bức Tường Gai trồi lên từ mặt đất với vết nứt đất, bóng đổ, bụi đá & 3 tầng gai sắc nhọn
 */
export function drawSpikeWall(ctx: CanvasRenderingContext2D, sp: SpikeWallEntity, elapsed: number) {
  ctx.save();
  ctx.translate(Math.round(sp.x), Math.round(sp.y));

  // Telegraph ground crack before eruption
  if (!sp.erupted) {
    const pulse = 0.55 + Math.sin(elapsed * 28) * 0.35;
    ctx.fillStyle = 'rgba(20, 14, 12, 0.7)';
    ctx.beginPath();
    ctx.ellipse(0, 2, sp.radius * 0.95, sp.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = sp.tipColor;
    ctx.globalAlpha = pulse;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-sp.radius * 0.75, 0);
    ctx.lineTo(-4, -4);
    ctx.lineTo(5, 4);
    ctx.lineTo(sp.radius * 0.75, -1);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const activeTime = sp.maxLife - sp.life;
  const riseProgress = Math.min(1, activeTime / 0.14);
  const fadeOut = sp.life < 0.25 ? sp.life / 0.25 : 1;
  const h = sp.maxHeight * riseProgress * fadeOut;

  ctx.fillStyle = '#1d1612';
  ctx.beginPath();
  ctx.ellipse(0, 4, sp.radius * 1.08, sp.radius * 0.46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#33261d';
  ctx.beginPath();
  ctx.ellipse(0, 3, sp.radius * 0.85, sp.radius * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5c4637';
  ctx.fillRect(-15, -1, 7, 4);
  ctx.fillRect(8, 0, 7, 4);
  ctx.fillStyle = '#8d6e5a';
  ctx.fillRect(-13, -1, 4, 2);
  ctx.fillRect(10, 0, 3, 2);

  const drawSingleSpike = (ox: number, baseW: number, spikeH: number, bodyCol: string, edgeCol: string) => {
    if (spikeH <= 2) return;
    // Outer dark ink silhouette
    ctx.fillStyle = '#090b0a';
    ctx.beginPath();
    ctx.moveTo(ox - baseW / 2 - 2.2, 3);
    ctx.lineTo(ox, -spikeH - 3.5);
    ctx.lineTo(ox + baseW / 2 + 2.2, 3);
    ctx.closePath();
    ctx.fill();

    // Dark shadow half-plane
    ctx.fillStyle = shadeHexColor(bodyCol, -0.32);
    ctx.beginPath();
    ctx.moveTo(ox - baseW / 2, 2);
    ctx.lineTo(ox, -spikeH);
    ctx.lineTo(ox + baseW / 2, 2);
    ctx.closePath();
    ctx.fill();

    // Lit left bevel facet
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.moveTo(ox - baseW / 2, 2);
    ctx.lineTo(ox, -spikeH);
    ctx.lineTo(ox + 0.8, 2);
    ctx.closePath();
    ctx.fill();

    // Razor center spine & specular glint
    ctx.fillStyle = edgeCol;
    ctx.beginPath();
    ctx.moveTo(ox, -spikeH);
    ctx.lineTo(ox + baseW * 0.28, 2);
    ctx.lineTo(ox - 0.5, 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(ox - 1), Math.round(-spikeH + 2), 2, Math.max(3, Math.round(spikeH * 0.45)));
    // Collar rivets at base of spike
    ctx.fillStyle = '#ced4da';
    ctx.fillRect(Math.round(ox - baseW * 0.32), -1, 2, 2);
    ctx.fillRect(Math.round(ox + baseW * 0.2), -1, 2, 2);
  };

  drawSingleSpike(-12, 11, h * 0.68, sp.color, sp.tipColor);
  drawSingleSpike(12, 11, h * 0.64, sp.color, sp.tipColor);
  drawSingleSpike(0, 15, h, sp.color, '#fff9db');

  if (sp.starTier >= 3 && h > 10) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-3, -h - 3, 6, 3);
    ctx.fillStyle = sp.tipColor;
    ctx.fillRect(-2, -h - 6, 4, 6);
  }

  ctx.restore();
}

const BIOME_OUTFIT_PALETTES: Record<BiomeId, Record<string, string>> = {
  inferno: {
    D: '#4a1216',
    d: '#2c090d',
    S: '#6b1a20',
    T: '#541319',
    P: '#b91c1c',
    M: '#dc2626',
    G: '#c92a2a',
    R: '#e8590c',
    v: '#ff6b35',
    C: '#ffa94d',
    L: '#ff4d4f',
    O: '#ff7a00',
    Y: '#ffd43b',
    F: '#ff5722',
  },
  forest: {
    D: '#14311c',
    d: '#0b1e10',
    S: '#1d4628',
    T: '#23532f',
    P: '#2b8a3e',
    M: '#40c057',
    G: '#37b24d',
    R: '#69db7c',
    v: '#51cf66',
    C: '#b2f2bb',
    L: '#8ce99a',
    O: '#74b816',
    Y: '#ffe066',
    F: '#2f9e44',
  },
  ice: {
    D: '#143452',
    d: '#0b1f33',
    S: '#1e4b75',
    T: '#153e63',
    P: '#1c7ed6',
    M: '#4dabf7',
    G: '#228be6',
    R: '#339af0',
    v: '#a5f3fc',
    C: '#74c0fc',
    L: '#99e9f2',
    O: '#66d9e8',
    Y: '#e7f5ff',
    F: '#3bc9db',
  },
  ocean: {
    D: '#093b3b',
    d: '#042426',
    S: '#0d4f52',
    T: '#0a4744',
    P: '#0ca678',
    M: '#15aabf',
    G: '#12b886',
    R: '#e64980',
    v: '#63e6be',
    C: '#38d9a9',
    L: '#96f2d7',
    O: '#22b8cf',
    Y: '#ff8787',
    F: '#3bc9db',
  },
  desert: {
    D: '#5c3812',
    d: '#3b2209',
    S: '#784b18',
    T: '#694114',
    P: '#d97706',
    M: '#f59f00',
    G: '#b45309',
    R: '#e8590c',
    v: '#ffd43b',
    C: '#fcc419',
    L: '#ffe066',
    O: '#ff922b',
    Y: '#fff3bf',
    F: '#fab005',
  },
  abyss_sanctum: {
    D: '#2a123d',
    d: '#150821',
    S: '#3d1959',
    T: '#4a1b6d',
    P: '#7950f2',
    M: '#9c36b5',
    G: '#ae3ec9',
    R: '#ff1e3c',
    v: '#d0bfff',
    C: '#e599f7',
    L: '#ff8787',
    O: '#ff2a4b',
    Y: '#ffd43b',
    F: '#f06595',
  },
};

function compileHiResEnemyGrid(rows: string[]): CompiledHiResSprite {
  const key = rows.join('|');
  const cached = hiResEnemyCache.get(key);
  if (cached) return cached;

  const bh = rows.length;
  const bw = rows[0].length;
  const scale = 7; // 7x Hepta-Res Ultra-Detailed Monsters!
  const hw = bw * scale;
  const hh = bh * scale;
  const grid: string[][] = Array.from({ length: hh }, () => Array<string>(hw).fill('.'));

  const at = (r: number, c: number) => (r >= 0 && r < bh && c >= 0 && c < bw ? rows[r][c] : '.');
  const isSolid = (ch: string) => ch !== '.';

  for (let r = 0; r < bh; r++) {
    for (let c = 0; c < bw; c++) {
      const ch = at(r, c);
      if (ch === '.') continue;
      const n = at(r - 1, c);
      const s = at(r + 1, c);
      const w = at(r, c - 1);
      const e = at(r, c + 1);
      const rr = r * scale;
      const cc = c * scale;
      for (let dr = 0; dr < scale; dr++) {
        for (let dc = 0; dc < scale; dc++) {
          grid[rr + dr][cc + dc] = ch;
        }
      }
      if (ch === 'B') {
        if (!isSolid(n) && !isSolid(w) && isSolid(e) && isSolid(s)) {
          grid[rr][cc] = '.';
          grid[rr][cc + 1] = '.';
          grid[rr + 1][cc] = '.';
        }
        if (!isSolid(n) && !isSolid(e) && isSolid(w) && isSolid(s)) {
          grid[rr][cc + scale - 1] = '.';
          grid[rr][cc + scale - 2] = '.';
          grid[rr + 1][cc + scale - 1] = '.';
        }
        if (!isSolid(s) && !isSolid(w) && isSolid(e) && isSolid(n)) {
          grid[rr + scale - 1][cc] = '.';
          grid[rr + scale - 1][cc + 1] = '.';
          grid[rr + scale - 2][cc] = '.';
        }
        if (!isSolid(s) && !isSolid(e) && isSolid(w) && isSolid(n)) {
          grid[rr + scale - 1][cc + scale - 1] = '.';
          grid[rr + scale - 1][cc + scale - 2] = '.';
          grid[rr + scale - 2][cc + scale - 1] = '.';
        }
      } else {
        if (n === 'B' && w === 'B' && isSolid(s) && isSolid(e)) grid[rr][cc] = 'B';
        if (n === 'B' && e === 'B' && isSolid(s) && isSolid(w)) grid[rr][cc + scale - 1] = 'B';
        if (s === 'B' && w === 'B' && isSolid(n) && isSolid(e)) grid[rr + scale - 1][cc] = 'B';
        if (s === 'B' && e === 'B' && isSolid(n) && isSolid(w)) grid[rr + scale - 1][cc + scale - 1] = 'B';
      }
    }
  }

  for (let r = 1; r < hh - 1; r++) {
    for (let c = 1; c < hw - 1; c++) {
      if (grid[r][c] === '.' && grid[r + 1][c] === 'B' && grid[r][c + 1] === 'B' && grid[r + 1][c + 1] !== '.' && grid[r + 1][c + 1] !== 'B') {
        grid[r][c] = 'B';
      } else if (grid[r][c] === '.' && grid[r + 1][c] === 'B' && grid[r][c - 1] === 'B' && grid[r + 1][c - 1] !== '.' && grid[r + 1][c - 1] !== 'B') {
        grid[r][c] = 'B';
      }
    }
  }

  const orig = grid.map((row) => [...row]);
  for (let r = 1; r < hh - 1; r++) {
    for (let c = 1; c < hw - 1; c++) {
      const ch = orig[r][c];
      if (ch === '.' || ch === 'B') continue;
      const up = orig[r - 1][c];
      const dn = orig[r + 1][c];
      const lf = orig[r][c - 1];
      const rt = orig[r][c + 1];
      if ((up === 'B' || up === '.') && (ch === 'M' || ch === 'S' || ch === 'G' || ch === 'R' || ch === 'P' || ch === 'T' || ch === 'C')) {
        grid[r][c] = ch === 'T' || ch === 'S' ? 'H' : ch === 'G' ? 'u' : ch === 'R' ? 'j' : ch === 'P' ? 'U' : ch === 'C' ? 'J' : 'h';
      } else if (orig[r - 2]?.[c] === 'B' && (ch === 'M' || ch === 'S' || ch === 'G')) {
        grid[r][c] = ch === 'S' ? 'H' : ch === 'G' ? 'u' : 'h';
      } else if ((dn === 'B' || dn === '.') && (ch === 'M' || ch === 'S' || ch === 'G' || ch === 'R' || ch === 'P' || ch === 'T')) {
        grid[r][c] = ch === 'S' || ch === 'T' ? 'z' : ch === 'G' ? 'k' : ch === 'R' ? 'r' : ch === 'P' ? 'p' : 'd';
      }
      // Sharp glowing eye catchlight on monster head region
      if (r < hh * 0.48 && (ch === 'E' || ch === 'R' || ch === 'Y') && up !== ch && rt !== ch && lf === ch) {
        grid[r][c] = '1';
      }
    }
  }

  const spans: HiResSpan[] = [];
  for (let r = 0; r < hh; r++) {
    let c = 0;
    while (c < hw) {
      const ch = grid[r][c];
      if (ch === '.') {
        c++;
        continue;
      }
      let c1 = c + 1;
      while (c1 < hw && grid[r][c1] === ch) c1++;
      spans.push({ r, c0: c, c1, ch });
      c = c1;
    }
  }
  const compiled: CompiledHiResSprite = { w: hw, h: hh, spans, usedChars: extractUsedChars(spans) };
  hiResEnemyCache.set(key, compiled);
  return compiled;
}

function drawPixelGrid(
  ctx: CanvasRenderingContext2D,
  rows: string[],
  colorMap: Record<string, string>,
  s: number,
  isFlashing: boolean,
  frostTint = false,
  biomeId?: BiomeId
) {
  const h = rows.length;
  const w = rows[0].length;
  const compiled = compileHiResEnemyGrid(rows);
  const ps = s / 7;
  const startX = -Math.floor((w * 7 * ps) / 2);
  const startY = -Math.floor((h * 7 * ps) / 2);
  const biomeTheme = biomeId ? BIOME_OUTFIT_PALETTES[biomeId] : null;
  const mergedMap: Record<string, string> = biomeTheme ? { ...colorMap, ...biomeTheme } : colorMap;
  const outline = mergedMap.B || '#0b0d0c';

  if (isFlashing) {
    drawHiResWhiteFlash(ctx, compiled, startX, startY, ps);
    return;
  }

  const hiPal = buildHiResPalette(mergedMap, outline);
  if (mergedMap.G) {
    hiPal.u = hiPal.L || shadeHexColor(mergedMap.G, 0.34);
    hiPal.k = shadeHexColor(mergedMap.G, -0.34);
  }
  if (mergedMap.R) {
    hiPal.j = shadeHexColor(mergedMap.R, 0.34);
    hiPal.r = hiPal.r || shadeHexColor(mergedMap.R, -0.34);
  }
  if (mergedMap.P) {
    hiPal.U = hiPal.v || shadeHexColor(mergedMap.P, 0.34);
    hiPal.p = hiPal.p || shadeHexColor(mergedMap.P, -0.34);
  }
  if (mergedMap.C) {
    hiPal.J = shadeHexColor(mergedMap.C, 0.34);
  }
  drawHiResSpans(ctx, compiled, startX, startY, ps, hiPal, outline);

  if (frostTint) {
    drawHiResFrostOverlay(ctx, compiled, startX, startY, ps);
  }
}

/**
 * Vẽ 12 loại quái vật đa dạng, sắc nét 3 tầng màu, trang bị áo giáp riêng theo nền bản đồ
 */
export function drawEnemySprite(ctx: CanvasRenderingContext2D, e: EnemyEntity, elapsed: number, biomeId?: BiomeId) {
  if (e.isBoss) {
    drawBossSprite(ctx, e, elapsed, biomeId);
    return;
  }

  const pxGrid = (
    c: CanvasRenderingContext2D,
    rows: string[],
    map: Record<string, string>,
    sc: number,
    fl: boolean,
    fr = false
  ) => drawPixelGrid(c, rows, map, sc, fl, fr, biomeId);

  const isHover =
    e.archetype === 'blood_bat' ||
    e.archetype === 'necromancer_mob' ||
    e.archetype === 'frost_wraith' ||
    e.archetype === 'sniper_phantom';
  const bob = isHover ? Math.sin(e.animPhase * 1.35) * 4 : Math.sin(e.animPhase) * 2;
  const stride = Math.round(Math.sin(e.animPhase * 1.15) * 2.4);
  const frameB = Math.floor(e.animPhase / 2.8) % 2 === 1;
  const flash = e.hitFlash > 0;
  const frosted = e.slowTimer > 0;
  const s =
    e.archetype === 'golem_stone' || e.archetype === 'heavy_gunner'
      ? 2.82
      : e.isBrute
      ? 2.62
      : 2.35;

  ctx.fillStyle = isHover ? 'rgba(10, 12, 11, 0.28)' : 'rgba(10, 12, 11, 0.42)';
  ctx.beginPath();
  ctx.ellipse(e.x, e.y + e.radius + 2, e.radius * 0.9, e.radius * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(Math.round(e.x), Math.round(e.y + bob));
  if (e.facingX < 0) ctx.scale(-1, 1);

  if (e.archetype === 'forest_treant') {
    const rows = [
      '..BBGGLLLLGGBB..',
      '.BGGGGLLLLGGGGB.',
      '..BBWWBBBBWWBB..',
      '..BWWKWWKKWWWB..',
      '.BBWWWWWWWWWWBB.',
      'BGGWWWEWWWEWWGGB',
      '..BWWWWWWWWWWB..',
      '..BWWDDDDDDWWB..',
      frameB ? '.BWW.BWWWWB.WWB.' : '..B..BWWWWB..B..',
      '..B..BWWWWB..B..',
      frameB ? '.BWWB..BB..BWWB.' : '..BWWBBBBWWB....',
    ];
    pxGrid(ctx, rows, { B: '#0b0d0c', G: '#2b8a3e', L: '#69db7c', W: '#5c3a21', D: '#3d2412', E: '#ffe066', K: '#1b4332' }, s * 1.12, flash, frosted);
  } else if (e.archetype === 'moss_goblin') {
    const rows = [
      '...BBBB..BBBB...',
      '..BGGGGGGGGGB...',
      '.BGGEEGGGGEEGB..',
      '..BGGGGWWWWGB...',
      '...BDDDDDDDDB...',
      '..BGGDDDDDDGGB..',
      frameB ? '.BGG.BDDDDDB.GB.' : '..B..BDDDDDB..B.',
      '.....BKKBBKKB...',
      frameB ? '....BKKB..BKKB..' : '.....BBB..BBB...',
    ];
    pxGrid(ctx, rows, { B: '#0b0d0c', G: '#40c057', E: '#ff6b6b', W: '#f8f9fa', D: '#2b8a3e', K: '#4a2c16' }, s * 0.96, flash, frosted);
  } else if (e.archetype === 'thorn_spider') {
    const rows = [
      'B..BBBBBBBBBB..B',
      '.BBPPPPPPPPPPBB.',
      '..BPPPEEEEPPPB..',
      'BBBPGGGGGGGGPBBB',
      frameB ? 'B..BPPPPPPPPB..B' : '.B.BPPPPPPPPB.B.',
      'B...B..BB..B...B',
    ];
    pxGrid(ctx, rows, { B: '#0b0d0c', P: '#1b4332', G: '#74c69d', E: '#ff2a4b' }, s * 1.05, flash, frosted);
  } else if (e.archetype === 'bark_archer') {
    const rows = [
      '....BGGGGGGGB...',
      '...BGGWWWWWGGB..',
      '...BWEEWWEEWBB..',
      '...BWWWWWWWWB...',
      '..BBGGGGGGGGGBB.',
      '.BWGGDDGGDDGGWWB',
      '...BDDDDDDDDB...',
      frameB ? '..BKKB....BKKB..' : '...BKKBBBBKKB...',
    ];
    pxGrid(ctx, rows, { B: '#0b0d0c', G: '#2f9e44', W: '#6c4223', E: '#a9e34b', D: '#1b4332', K: '#3d2412' }, s * 1.02, flash, frosted);
  } else if (e.archetype === 'spore_mushroom') {
    const rows = [
      '..BBBBBBBBBBBB..',
      '.BRRWWWRRWWWRRB.',
      'BRRRRRRRRRRRRRRB',
      'BRRWRRRRRRRRWRRB',
      '.BBBBBBBBBBBBBB.',
      '...BYYYYYYYYB...',
      '...BYEEYYEEYB...',
      '...BYYYYYYYYB...',
      frameB ? '..BYYB....BYYB..' : '...BYYBBBBYYB...',
    ];
    pxGrid(ctx, rows, { B: '#0b0d0c', R: '#862e9c', W: '#e599f7', Y: '#d8f5a2', E: '#ff2a4b' }, s * 1.02, flash, frosted);
  } else if (e.archetype === 'zombie') {
    const rows = [
      '.....BBBBBB.....',
      '....BPPvvPPB....',
      '...BPPPGGPPPB...',
      '...BPGLLLLGPB...',
      '..BPGEEGGEEGPB..',
      '..BPGGGGWWWWPB..',
      '...BBBBBBBBBB...',
      '..BDDDDCCDDDDB..',
      '.BGGDDCCCCDDGGB.',
      frameB ? '.BG.BDDDDDDB.GG.' : '..B.BDDDDDDB..G.',
      '....BDDDDDDB....',
      '....BddBBddB....',
      frameB ? '...BKKB..BKKB...' : '....BKKBBKKB....',
      frameB ? '...BBB....BBB...' : '....BBB..BBB....',
    ];
    pxGrid(
      ctx,
      rows,
      {
        B: '#0b0d0c',
        P: '#4a306d',
        v: '#9775fa',
        G: e.poisonTimer > 0 ? '#69db7c' : '#5c940d',
        L: '#a9e34b',
        E: '#ff6b6b',
        W: '#e9ecef',
        C: '#38d9a9',
        D: '#2b3d32',
        d: '#1b2620',
        K: '#141a17',
      },
      s,
      flash,
      frosted
    );
  } else if (e.archetype === 'skeleton_knight') {
    const rows = [
      '..WW........WW..',
      '..WBB..BB..BBW..',
      '...BSSSSSSSSB...',
      '..BWWWWWWWWWWB..',
      '..BWWREWWERWWB..',
      '..BWWWBBBBWWWB..',
      '...BBWWWWWWBB...',
      '..BDDDDSSDDDDB..',
      '.BMMDWSSSSWDMMB.',
      '.BM.BDWWWWDB.MB.',
      '....BDDDDDDB....',
      '....BWWBBWWB....',
      frameB ? '...BMMB..BMMB...' : '....BMMBBMMB....',
      '....BBB..BBB....',
    ];
    pxGrid(
      ctx,
      rows,
      {
        B: '#0b0d0c',
        W: '#f8f9fa',
        S: '#ced4da',
        R: '#ff4d4d',
        E: '#ffd43b',
        D: '#343a40',
        M: '#868e96',
      },
      s,
      flash,
      frosted
    );
    // Shield & Bone Sword
    ctx.fillStyle = flash ? '#ffffff' : '#495057';
    ctx.fillRect(-17, -6, 7, 14);
    ctx.strokeStyle = '#0b0d0c';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-17, -6, 7, 14);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(-15, -1, 3, 4);
    ctx.fillStyle = flash ? '#ffffff' : '#e9ecef';
    ctx.fillRect(11, -11 + stride, 4, 15);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(9, 2 + stride, 8, 3);
  } else if (e.archetype === 'blood_bat') {
    const rows = frameB
      ? [
          '.BB............BB.',
          'BRRB..BBBBBB..BRRB',
          'BRRBBBRRRRRRBBBRRB',
          '.BDRRBRYYYYRBRRDB.',
          '..BDRRRRRRRRRRDB..',
          '...BBRRWWWWWRRBB..',
          '....BDDDDDDDDB....',
          '.....BDDDDDDB.....',
          '......BB..BB......',
        ]
      : [
          '......BBBBBB......',
          '.....BRRRRRRB.....',
          '....BRRYYYYRRB....',
          '...BBRRRRRRRRBB...',
          '..BRRRWWWWWWWRRB..',
          '.BDRRRDDDDDDRRRDB.',
          'BDRR.BDDDDDDB.RRDB',
          'BB....BB..BB....BB',
          '..................',
        ];
    pxGrid(
      ctx,
      rows,
      {
        B: '#0b0d0c',
        R: '#c92a2a',
        D: '#5c1414',
        Y: '#ffd43b',
        W: '#ffffff',
      },
      s,
      flash,
      frosted
    );
  } else if (e.archetype === 'slime_venom') {
    const squish = Math.sin(e.animPhase * 1.6) * 0.14;
    ctx.save();
    ctx.scale(1 + squish, 1 - squish);
    const rows = [
      '.....BBBBBB.....',
      '...BBLLLLLLBB...',
      '..BLLGGGGGGLLB..',
      '.BLGGGGWWGGGGLB.',
      '.BGGBBGGGGBBGGB.',
      'BGGGBKGWWGKBGGGB',
      'BGGGGGGGGGGGGGGB',
      'BGGGLLLLGGGGGGGB',
      'BDDDDDDDDDDDDDDB',
      '.BBBBBBBBBBBBBB.',
    ];
    pxGrid(
      ctx,
      rows,
      {
        B: '#0b0d0c',
        L: '#b2f2bb',
        G: '#40c057',
        D: '#1b6b2f',
        W: '#ffffff',
        K: '#121714',
      },
      s * 1.05,
      flash,
      frosted
    );
    ctx.restore();
  } else if (e.archetype === 'brute') {
    const rows = [
      '..WW..........WW..',
      '..WYYB......BYYW..',
      '...BBBBMMMMBBBB...',
      '..BMMSSSSSSSSMMB..',
      '..BSRRSSWWSSRRSSB.',
      '..BSSSSSSSSSSSSB..',
      '.BBMMMMMMMMMMMMBB.',
      'BMGGGGGGGGGGGGGGMB',
      'BMGGYYYYWWYYYYGGMB',
      'BBGGYYYYYYYYYYGGBB',
      '..BDDDDDDDDDDDDB..',
      '..BMMDDDDDDDDMMB..',
      frameB ? '..BKKKB....BKKKB..' : '...BKKKB..BKKKB...',
      '...BBBB....BBBB...',
    ];
    pxGrid(
      ctx,
      rows,
      {
        B: '#0b0d0c',
        W: '#f8f9fa',
        Y: '#ffd43b',
        S: '#495057',
        R: '#ff6b6b',
        M: '#adb5bd',
        G: '#2f6b47',
        D: '#252a2e',
        K: '#14171a',
      },
      s,
      flash,
      frosted
    );
    ctx.fillStyle = flash ? '#ffffff' : '#5c4028';
    ctx.fillRect(14, -7 + stride, 5, 18);
    ctx.fillStyle = flash ? '#ffffff' : '#ced4da';
    ctx.fillRect(11, -15 + stride, 11, 10);
    ctx.strokeStyle = '#0b0d0c';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(11, -15 + stride, 11, 10);
    ctx.fillStyle = flash ? '#ffffff' : '#ffd43b';
    ctx.fillRect(19, -13 + stride, 3, 2);
    ctx.fillRect(19, -8 + stride, 3, 2);
  } else if (e.archetype === 'thrower_hammer') {
    const rows = [
      '.YY..........YY.',
      '.YBBBBBBBBBBBBY.',
      '..BMMRRRRRRMMB..',
      '..BRRREEEERRRB..',
      '..BOOOOOOOOOOB..',
      '..BOOOYYYYOOOB..',
      '.BBDDDDDDDDDDBB.',
      'BRDDYYRRRRYYDDRB',
      '.BDDDDDDDDDDDDB.',
      '..BMMDDDDDDMMB..',
      frameB ? '..BKKB....BKKB..' : '...BKKB..BKKB...',
      '...BBB....BBB...',
    ];
    pxGrid(
      ctx,
      rows,
      {
        B: '#0b0d0c',
        Y: '#ffd43b',
        M: '#ced4da',
        R: '#c92a2a',
        E: '#fff3bf',
        O: '#e8590c',
        D: '#5c3c24',
        K: '#212529',
      },
      s,
      flash,
      frosted
    );
    ctx.save();
    ctx.translate(13, -7);
    ctx.rotate(e.skillCd < 0.45 ? -0.7 : 0.25);
    ctx.fillStyle = flash ? '#ffffff' : '#7c4d25';
    ctx.fillRect(-2, -4, 4, 16);
    ctx.fillStyle = flash ? '#ffffff' : e.skillCd < 0.45 ? '#ffd43b' : '#ff922b';
    ctx.fillRect(-8, -11, 16, 9);
    ctx.strokeStyle = '#0b0d0c';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-8, -11, 16, 9);
    ctx.fillStyle = '#fff9db';
    ctx.fillRect(-4, -8, 8, 2);
    ctx.restore();
  } else if (e.archetype === 'thrower_kunai') {
    const rows = [
      '.....BBBBBB.....',
      '....BTTTTTTB....',
      '...BTTTTTTTTB...',
      '...BTTBBBBTTB...',
      '...BBCCBBCCBB...',
      '....BBBBBBBB....',
      frameB ? 'RRRBRRRRRRRTTB..' : '.RRBRRRRRRRTTB..',
      frameB ? '.RR.BTTTTTTTTB..' : 'RR..BTTTTTTTTB..',
      '....BDDDDDDDDB..',
      '....BDDYYYYDDB..',
      '....BddddddddB..',
      frameB ? '...BKKB....BKKB.' : '....BKKB..BKKB..',
      '....BBB....BBB..',
    ];
    pxGrid(
      ctx,
      rows,
      {
        B: '#0b0d0c',
        T: '#0f4c45',
        C: '#63e6be',
        R: '#e03131',
        Y: '#ffd43b',
        D: '#1e293b',
        d: '#0f172a',
        K: '#090d16',
      },
      s,
      flash,
      frosted
    );
    ctx.fillStyle = flash ? '#ffffff' : '#63e6be';
    ctx.fillRect(10, -3 + stride, 10, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(17, -3 + stride, 3, 2);
  } else if (e.archetype === 'archer_mob') {
    const rows = [
      '.....BBBBBB.....',
      '....BGGGGGGB....',
      '...BGWWWWWWGB...',
      '...BGWEEWWEWB...',
      '...BGWWWWWWGB...',
      '....BBBBBBBB....',
      '.YYNBGGGGGGGGB..',
      '.NNNBGDDWWDDGB..',
      '....BDDDDDDDDB..',
      '....BGGDDDDGGB..',
      frameB ? '...BWWB....BWWB.' : '....BWWB..BWWB..',
      '....BBB....BBB..',
    ];
    pxGrid(
      ctx,
      rows,
      {
        B: '#0b0d0c',
        G: '#2f6b47',
        W: '#e9ecef',
        E: '#a9e34b',
        N: '#8d5524',
        Y: '#ffd43b',
        D: '#495057',
      },
      s,
      flash,
      frosted
    );
    ctx.strokeStyle = flash ? '#ffffff' : '#b45309';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(10, 0, 11, -1.15, 1.15);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(14, -9);
    ctx.lineTo(14, 9);
    ctx.stroke();
    ctx.fillStyle = flash ? '#ffffff' : '#a9e34b';
    ctx.fillRect(7, -1, 15, 2.5);
  } else if (e.archetype === 'bomber_mob') {
    const rows = [
      '.....KKKKKK.....',
      '....KKKKKKKK....',
      '...KKKWWWWKKK...',
      '...KKKRRRRKKK...',
      '....BBRRRRBB....',
      '..RBRRYYRYYRBR..',
      '...BRRRRRRRRB...',
      '....BBBBBBBB....',
      '..BBDDDDDDDDBB..',
      '..BDRRYYYYRRDB..',
      '...BDDDDDDDDB...',
      frameB ? '...BKKB..BKKB...' : '....BKKBBKKB....',
      '....BBB..BBB....',
    ];
    pxGrid(
      ctx,
      rows,
      {
        B: '#0b0d0c',
        K: '#212529',
        W: '#f8f9fa',
        R: '#d9480f',
        Y: '#ffe066',
        D: '#495057',
      },
      s,
      flash,
      frosted
    );
    const sparkOn = Math.floor(elapsed * 18) % 2 === 0;
    ctx.fillStyle = sparkOn ? '#ffd43b' : '#ff6b6b';
    ctx.fillRect(-3, -Math.round(rows.length * s * 0.5) - 6, 6, 6);
    if (sparkOn) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1, -Math.round(rows.length * s * 0.5) - 8, 3, 3);
    }
  } else if (e.archetype === 'necromancer_mob') {
    const rows = [
      '.....BBBBBB.....',
      '....BPPvvPPB....',
      '...BPPPPPPPPB...',
      '...BPBWWWWBPB...',
      '...BPWCCWWCWB...',
      '....BPPPPPPB....',
      '...BBDDDDDDBB...',
      '..BPPDDvvDDPPB..',
      '..BPPDDDDDDPPB..',
      '...BPPvvvvPPB...',
      '...BPPPPPPPPB...',
      '..BPPBPPPPBPPB..',
      frameB ? '..BPP..BB..PPB..' : '...BP..BB..PB...',
    ];
    pxGrid(
      ctx,
      rows,
      {
        B: '#0b0d0c',
        P: '#5f3dc4',
        v: '#d0bfff',
        W: '#e9ecef',
        C: '#66d9e8',
        D: '#1e1b2e',
      },
      s,
      flash,
      frosted
    );
    // Floating Skull Staff
    ctx.fillStyle = flash ? '#ffffff' : '#5c3c24';
    ctx.fillRect(13, -10, 3, 22);
    ctx.fillStyle = flash ? '#ffffff' : '#e599f7';
    ctx.beginPath();
    ctx.arc(14.5, -13, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(13, -15, 2, 2);
  } else if (e.archetype === 'golem_stone') {
    const rows = [
      '....BBBBBBBBBB....',
      '...BMMMMMMMMMMB...',
      '..BMMGGGGGGGGMMB..',
      '..BMSSYYYYYYSSMB..',
      '..BMMMMMMMMMMMMB..',
      '.BBDDDDDDDDDDDDBB.',
      'BMMMMDDDDDDDDMMMMB',
      'BMMGGDDYYYYDDGGMMB',
      'BMMMMDYWWWWYDMMMMB',
      'BDDDDDDYYYYDDDDDDB',
      '.BDDDDDDDDDDDDDDB.',
      '..BMMMMDDDDMMMMB..',
      '..BDDDD....DDDDB..',
      frameB ? '.BMMMMB....BMMMMB.' : '..BMMMB....BMMMB..',
      '..BBBB......BBBB..',
    ];
    pxGrid(
      ctx,
      rows,
      {
        B: '#0b0d0c',
        M: '#868e96',
        D: '#495057',
        S: '#343a40',
        G: '#40c057',
        Y: '#ff922b',
        W: '#fff3bf',
      },
      s,
      flash,
      frosted
    );
  } else if (e.archetype === 'frost_wraith') {
    const rows = [
      '....C..CC..C....',
      '...BCBBBBBBCB...',
      '..BCCCCCCCCCCB..',
      '..BCWWWWWWWWCB..',
      '..BCWBBWWBBWCB..',
      '...BCCCCCCCCB...',
      '..BBMMMMMMMMBB..',
      '.BCCCCWWWWCCCCB.',
      '..BCCCCCCCCCCB..',
      '...BMMMMMMMMB...',
      '...BCCBMMBCCB...',
      frameB ? '..BC..BMMB..CB..' : '...C..BMMB..C...',
      '......BBBB......',
    ];
    pxGrid(
      ctx,
      rows,
      {
        B: '#0b0d0c',
        C: '#74c0fc',
        M: '#1c7ed6',
        W: '#ffffff',
      },
      s,
      flash,
      frosted
    );
    // Orbiting Ice Shard
    const a = elapsed * 4.5 + e.id;
    ctx.fillStyle = '#e7f5ff';
    ctx.fillRect(Math.cos(a) * 16 - 2, Math.sin(a) * 8 - 2, 5, 5);
  } else if (e.archetype === 'witch_poison') {
    // Phù Thủy Thuốc Độc: Mũ chóp nhọn tím xanh + áo choàng + bình thuốc độc sủi bọt
    const rows = [
      '.......BB.......',
      '......BPPB......',
      '.....BPPvPB.....',
      '....BPPPPPPB....',
      '..BBBGGGGGGGBBB.',
      '...BGGWWWWWWGGB.',
      '....BGLLWWLLGB..',
      '....BGGGGGGGGB..',
      '...BBPPPPPPPPBB.',
      '..BPPGGGYYGGGPPB',
      '..BPPGGGGGGGGPPB',
      '...BPPPPPPPPPPB.',
      frameB ? '..BPPB..BB..BPPB' : '...BPB..BB..BPB.',
    ];
    pxGrid(
      ctx,
      rows,
      {
        B: '#0b0d0c',
        P: '#6741d9',
        v: '#d0bfff',
        G: '#40c057',
        L: '#a9e34b',
        W: '#f8f9fa',
        Y: '#ffd43b',
      },
      s,
      flash,
      frosted
    );
    // Floating Poison Flask & Bubbling Toxic Glow
    const fy = -2 + Math.sin(elapsed * 5 + e.id) * 3;
    ctx.fillStyle = '#0b0d0c';
    ctx.fillRect(11, fy - 4, 8, 9);
    ctx.fillStyle = '#51cf66';
    ctx.fillRect(12, fy - 2, 6, 6);
    ctx.fillStyle = '#e9fac8';
    ctx.fillRect(13, fy - 1, 2, 2);
  } else if (e.archetype === 'gunner_raider') {
    // Xạ Thủ Đột Kích cầm súng trường bắn đạn thật
    const rows = [
      '.....BBBBBB.....',
      '....BDDDDDDB....',
      '...BDDRRRRDBB...',
      '...BDRWWWWWRB...',
      '...BDDDDDDDDB...',
      '....BBBBBBBB....',
      '..BMMMMMMMMMMB..',
      '.BMDDDDYYDDDDMB.',
      '..BDDDDDDDDDDB..',
      '...BMMMMMMMMB...',
      frameB ? '..BKKB....BKKB..' : '...BKKB..BKKB...',
      '....BBB..BBB....',
    ];
    pxGrid(
      ctx,
      rows,
      {
        B: '#0b0d0c',
        D: '#343a40',
        R: '#ff4d4f',
        W: '#f8f9fa',
        M: '#868e96',
        Y: '#ffd43b',
        K: '#14171a',
      },
      s,
      flash,
      frosted
    );
    // Crisp Rifle Held in Hands
    ctx.fillStyle = '#0b0d0c';
    ctx.fillRect(5, -2, 22, 6);
    ctx.fillStyle = '#495057';
    ctx.fillRect(6, -1, 18, 4);
    ctx.fillStyle = '#ff922b';
    ctx.fillRect(24, 0, 4, 2);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(12, -3, 5, 2);
  } else if (e.archetype === 'heavy_gunner') {
    // Pháo Thủ Hạng Nặng cầm Súng 6 Nòng (Gatling)
    const rows = [
      '....BBBBBBBB....',
      '...BKKKKKKKKB...',
      '..BKRRRRRRRRKB..',
      '..BKRWWWWWWWRB..',
      '..BBKKKKKKKKBB..',
      '.BMMMMMMMMMMMMB.',
      'BMDDDDYYYYDDDDMB',
      'BMDDYYYYYYYYDDMB',
      '.BDDDDDDDDDDDDB.',
      '..BMMMMDDMMMMB..',
      frameB ? '..BKKKB..BKKKB..' : '...BKKKB.BKKKB..',
      '...BBBB..BBBB...',
    ];
    pxGrid(
      ctx,
      rows,
      {
        B: '#0b0d0c',
        K: '#212529',
        R: '#e03131',
        W: '#ffffff',
        M: '#adb5bd',
        D: '#495057',
        Y: '#ffd43b',
      },
      s,
      flash,
      frosted
    );
    // Heavy Twin-Barrel Minigun
    ctx.fillStyle = '#0b0d0c';
    ctx.fillRect(6, -4, 26, 10);
    ctx.fillStyle = '#868e96';
    ctx.fillRect(8, -3, 22, 3);
    ctx.fillRect(8, 2, 22, 3);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(10, 0, 8, 2);
  } else if (e.archetype === 'sniper_phantom') {
    // Bóng Ma Bắn Tỉa với Kính Ngắm Laser Đỏ
    const rows = [
      '.....BBBBBB.....',
      '....BPPPPPPB....',
      '...BPPCCCCPPB...',
      '...BPCWWWWCPB...',
      '....BPPPPPPB....',
      '...BBDDDDDDBB...',
      '..BPPDDDDDDPPB..',
      '...BPCCCCCCPB...',
      '....BDDDDDDB....',
      frameB ? '...BPPB..BPPB...' : '....BPB..BPB....',
    ];
    pxGrid(
      ctx,
      rows,
      {
        B: '#0b0d0c',
        P: '#3b1d82',
        C: '#00f0ff',
        W: '#ffffff',
        D: '#161124',
      },
      s,
      flash,
      frosted
    );
    // Long Rail Sniper Barrel + Red Laser Sight
    ctx.fillStyle = '#0b0d0c';
    ctx.fillRect(4, -2, 28, 5);
    ctx.fillStyle = '#00f0ff';
    ctx.fillRect(6, -1, 24, 2);
    ctx.fillStyle = '#ff2a4b';
    ctx.fillRect(14, -4, 6, 2);
  } else if (e.archetype === 'pyro_cultist') {
    // Cuồng Đồ Hỏa Ngục cầm Trượng Lửa
    const rows = [
      '......BBBB......',
      '.....BOOOOB.....',
      '....BORYYROB....',
      '...BORWWWWROB...',
      '....BRRRRRRB....',
      '...BBRRRRRRBB...',
      '..BRRYYYYYYRRB..',
      '..BRROOOOOORRB..',
      '...BRRRRRRRRB...',
      frameB ? '..BRRB....BRRB..' : '...BRB....BRB...',
    ];
    pxGrid(
      ctx,
      rows,
      {
        B: '#0b0d0c',
        O: '#ff6b00',
        R: '#c92a2a',
        Y: '#ffd43b',
        W: '#fff3bf',
      },
      s,
      flash,
      frosted
    );
    ctx.fillStyle = '#5c3c24';
    ctx.fillRect(12, -8, 3, 20);
    ctx.fillStyle = '#ff922b';
    ctx.beginPath();
    ctx.arc(13.5, -11, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.archetype === 'frost_stalker') {
    // Sói Băng Cổ Đại lao nhanh đóng băng
    const rows = [
      '..WW........WW..',
      '..WCB......BCW..',
      '...BCCCCCCCCB...',
      '..BCCWWCCWWCCB..',
      '..BCCCCCCCCCCB..',
      '.BBMMMMMMMMMMBB.',
      'BCCCWWWWWWWWCCCB',
      '.BMMMMMMMMMMMMB.',
      frameB ? '.BCCB......BCCB.' : '..BCCB....BCCB..',
    ];
    pxGrid(
      ctx,
      rows,
      {
        B: '#0b0d0c',
        W: '#ffffff',
        C: '#74c0fc',
        M: '#1c7ed6',
      },
      s,
      flash,
      frosted
    );
  }

  ctx.restore();

  // Elite Mob Bone Shield
  if (e.mobShieldTimer && e.mobShieldTimer > 0) {
    ctx.save();
    ctx.translate(e.x, e.y);
    const facing = e.facingX >= 0 ? 1 : -1;
    ctx.fillStyle = '#f1f3f5';
    ctx.strokeStyle = '#343a40';
    ctx.lineWidth = 2;
    ctx.fillRect(facing * (e.radius + 2) - 4, -14, 8, 28);
    ctx.strokeRect(facing * (e.radius + 2) - 4, -14, 8, 28);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(facing * (e.radius + 2) - 2, -6, 4, 12);
    ctx.restore();
  }

  // Elite Mob Charge Dash Trail
  if (e.mobDashTimer && e.mobDashTimer > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 107, 107, 0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(e.x - (e.mobDashVx || 0) * 0.05, e.y - (e.mobDashVy || 0) * 0.05, e.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (frosted) {
    ctx.strokeStyle = 'rgba(102, 217, 232, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius + 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (e.poisonTimer > 0) {
    ctx.fillStyle = '#69db7c';
    const px = e.x + Math.sin(elapsed * 8 + e.id) * 8;
    ctx.fillRect(px, e.y - e.radius - 2, 4, 4);
  }
  if (e.stunTimer > 0) {
    ctx.strokeStyle = '#66d9e8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(e.x, e.y - e.radius - 8, 10, 4, elapsed * 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (
    e.skillCd > 0 &&
    e.skillCd < 0.42 &&
    e.archetype !== 'zombie' &&
    e.archetype !== 'blood_bat' &&
    e.archetype !== 'skeleton_knight' &&
    e.archetype !== 'slime_venom'
  ) {
    ctx.strokeStyle = 'rgba(255, 212, 59, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius + 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (e.hp < e.maxHp) {
    const bw = Math.max(24, e.radius * 2.15);
    const bh = e.isBrute ? 6 : 5;
    const bx = e.x - bw / 2;
    const by = e.y - e.radius - 13;
    const pct = Math.max(0, Math.min(1, e.hp / e.maxHp));

    // Crisp metal casing without per-enemy CanvasGradient or save/restore overhead
    ctx.fillStyle = e.isBrute ? '#fcc419' : '#2b3038';
    ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
    ctx.fillStyle = '#0c0f12';
    ctx.fillRect(bx, by, bw, bh);

    const fillW = bw * pct;
    if (fillW > 0.5) {
      ctx.fillStyle = frosted
        ? '#3bc9db'
        : e.poisonTimer > 0
        ? '#37b24d'
        : e.isBrute
        ? '#ff922b'
        : '#fa5252';
      ctx.fillRect(bx, by, fillW, bh);

      // Top glossy highlight sheen
      ctx.fillStyle = frosted
        ? '#a5f3fc'
        : e.poisonTimer > 0
        ? '#8ce99a'
        : e.isBrute
        ? '#ffe066'
        : '#ffa8a8';
      ctx.fillRect(bx, by, fillW, 1.5);
    }

    if (e.isBrute) {
      ctx.fillStyle = '#0c0f12';
      ctx.fillRect(bx + bw * 0.5 - 0.5, by, 1, bh);
    }
  }
}

/**
 * Vẽ 6 Boss khổng lồ chi tiết cực cao với hào quang & hiệu ứng phase 2
 */
function drawBossSprite(ctx: CanvasRenderingContext2D, e: EnemyEntity, elapsed: number, biomeId?: BiomeId) {
  const variant: BossVariant = e.bossVariant || 'overlord';
  const flash = e.hitFlash > 0;
  const frosted = e.slowTimer > 0;
  const bob = Math.sin(e.animPhase * 0.7) * 3.5;
  const isLife2 = (e.bossLife || 1) === 2;
  const isPhase2 = e.hp < e.maxHp * 0.5 || isLife2;
  const flyLift = e.isFlyingBoss ? (e.bossFlightAlt || 42) + Math.sin(elapsed * 4.8 + e.id) * 8 : 0;

  const drawHiResBoss = (
    rows: string[],
    colorMap: Record<string, string>,
    bossScale: number,
    customKey?: string
  ) => {
    const key = customKey || `boss_${variant}_${isLife2 ? 'l2' : 'l1'}_${biomeId || 'norm'}`;
    const compiled = compileHiResGearGrid(key, rows, 'boss', variant);
    const outline = colorMap.B || '#0b0d0c';
    const pal = buildHiResPalette(colorMap, outline);
    const ps = bossScale / GEAR_RES_SCALE;
    const bw = rows[0].length;
    const bh = rows.length;
    const startX = -Math.floor((bw * GEAR_RES_SCALE * ps) / 2);
    const startY = -Math.floor((bh * GEAR_RES_SCALE * ps) / 2);

    if (flash) {
      drawHiResWhiteFlash(ctx, compiled, startX, startY, ps);
      return;
    }

    drawHiResSpans(ctx, compiled, startX, startY, ps, pal, outline);

    if (frosted) {
      drawHiResFrostOverlay(ctx, compiled, startX, startY, ps);
    }
  };

  const auraColors: Record<BossVariant, string> = {
    overlord: 'rgba(224, 49, 49, 0.48)',
    shadow_blade: 'rgba(132, 94, 247, 0.48)',
    inferno_titan: 'rgba(255, 146, 43, 0.5)',
    void_emperor: 'rgba(174, 62, 201, 0.48)',
    lich_king: 'rgba(102, 217, 232, 0.52)',
    venom_hydra: 'rgba(64, 192, 87, 0.52)',
    boss_fire_dragon: 'rgba(255, 77, 79, 0.55)',
    sky_fire_dragon: 'rgba(255, 107, 0, 0.65)',
    boss_grand_knight: 'rgba(255, 212, 59, 0.55)',
    demon_king: 'rgba(255, 20, 60, 0.72)',
    frost_emperor: 'rgba(116, 192, 252, 0.68)',
    flame_lord: 'rgba(255, 107, 0, 0.68)',
    storm_dragon: 'rgba(0, 240, 255, 0.68)',
    thunder_colossus: 'rgba(255, 212, 59, 0.65)',
    abyss_kraken: 'rgba(177, 92, 255, 0.68)',
    sand_pharaoh: 'rgba(255, 212, 59, 0.64)',
    blood_valkyrie: 'rgba(255, 42, 75, 0.68)',
    mech_annihilator: 'rgba(255, 146, 43, 0.64)',
    fallen_celestial: 'rgba(229, 153, 247, 0.68)',
    chronos_reaper: 'rgba(56, 217, 169, 0.68)',
    forest_ancient_king: 'rgba(64, 192, 87, 0.72)',
    iron_juggernaut: 'rgba(173, 181, 189, 0.72)',
    solar_seraph: 'rgba(255, 212, 59, 0.78)',
    plague_monarch: 'rgba(169, 227, 75, 0.72)',
    void_leviathan: 'rgba(168, 85, 247, 0.76)',
  };
  const biomeAuraOverride: Record<BiomeId, string> = {
    inferno: 'rgba(255, 77, 0, 0.65)',
    ice: 'rgba(116, 192, 252, 0.65)',
    ocean: 'rgba(56, 217, 169, 0.65)',
    desert: 'rgba(255, 212, 59, 0.65)',
    abyss_sanctum: 'rgba(177, 92, 255, 0.72)',
    forest: 'rgba(64, 192, 87, 0.68)',
  };

  ctx.save();
  ctx.translate(e.x, e.y + e.radius * 0.78);
  if (e.isFlyingBoss) {
    const shadowScale = Math.max(0.55, 1 - flyLift / 160);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 0, e.radius * 0.92 * shadowScale, e.radius * 0.32 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    const windPulse = (elapsed * 3.2) % 1;
    ctx.strokeStyle =
      variant === 'sky_fire_dragon' || variant === 'boss_fire_dragon'
        ? `rgba(255, 146, 43, ${0.55 * (1 - windPulse * 0.6)})`
        : `rgba(116, 192, 252, ${0.45 * (1 - windPulse * 0.6)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, e.radius * (0.95 + windPulse * 0.45), e.radius * (0.34 + windPulse * 0.16), 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = isLife2 ? 'rgba(4, 2, 8, 0.82)' : 'rgba(0, 0, 0, 0.54)';
    ctx.beginPath();
    ctx.ellipse(0, 0, e.radius * (isLife2 ? 1.52 : 1.25), e.radius * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = isLife2
    ? '#ff1e3c'
    : biomeId
    ? biomeAuraOverride[biomeId]
    : isPhase2
    ? '#ffd43b'
    : auraColors[variant];
  ctx.lineWidth = isLife2 ? 4 : isPhase2 ? 3.2 : 2.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, e.radius * (isLife2 ? 1.68 : 1.48), e.radius * (isLife2 ? 0.68 : 0.58), 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = isLife2 ? 'rgba(124, 58, 237, 0.88)' : isPhase2 ? 'rgba(255, 107, 107, 0.75)' : 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = isLife2 ? 2.4 : 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, e.radius * 1.18, e.radius * 0.44, 0, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < (isLife2 ? 12 : 8); i++) {
    const count = isLife2 ? 12 : 8;
    const a = elapsed * (isLife2 ? 5.2 : isPhase2 ? 3.1 : 1.55) + (i * Math.PI * 2) / count;
    ctx.fillStyle = isLife2 ? (i % 2 === 0 ? '#09090d' : '#ff1e3c') : isPhase2 ? '#ff922b' : '#ffe066';
    const rx = e.radius * (isLife2 ? 1.64 : 1.44);
    const ry = e.radius * (isLife2 ? 0.64 : 0.54);
    ctx.fillRect(Math.cos(a) * rx - 3, Math.sin(a) * ry - 3, isLife2 ? 6 : 5, isLife2 ? 6 : 5);
  }
  ctx.restore();

  // VÒNG TRÒN BUFF MÁU (Boss Healing Circle)
  if (e.bossHealTimer && e.bossHealTimer > 0) {
    ctx.save();
    ctx.translate(e.x, e.y - flyLift);
    const healPulse = Math.sin(elapsed * 8) * 0.15 + 0.85;
    const healR = e.radius * 2.1 * healPulse;
    ctx.strokeStyle = 'rgba(81, 207, 102, 0.85)';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([12, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, healR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(178, 242, 187, 0.65)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, healR * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const rot = elapsed * 2.2;
    for (let i = 0; i < 8; i++) {
      const a = rot + (i * Math.PI * 2) / 8;
      const gx = Math.cos(a) * (healR * 0.88);
      const gy = Math.sin(a) * (healR * 0.88);
      ctx.fillStyle = '#40c057';
      ctx.fillRect(gx - 3, gy - 3, 6, 6);
      ctx.fillStyle = '#b2f2bb';
      ctx.fillRect(gx - 1.5, gy - 1.5, 3, 3);
    }

    for (let c = 0; c < 6; c++) {
      const ca = (c * Math.PI * 2) / 6 + elapsed * 1.5;
      const cr = (c * 17) % Math.round(e.radius * 1.4);
      const cx = Math.cos(ca) * cr;
      const cy = Math.sin(ca) * cr * 0.5 - ((elapsed * 60 + c * 25) % 55);
      const crossAlpha = Math.max(0, 1 - Math.abs(cy) / 60);
      ctx.fillStyle = `rgba(105, 219, 124, ${crossAlpha * 0.9})`;
      ctx.fillRect(cx - 2, cy - 6, 4, 12);
      ctx.fillRect(cx - 6, cy - 2, 12, 4);
      ctx.fillStyle = `rgba(255, 255, 255, ${crossAlpha})`;
      ctx.fillRect(cx - 1, cy - 4, 2, 8);
      ctx.fillRect(cx - 4, cy - 1, 8, 2);
    }
    ctx.restore();
  }

  // VÒNG TRÒN CHIÊU 10 SAO (10-Star Apocalypse Decagram)
  if (e.boss10StarTimer && e.boss10StarTimer > 0) {
    ctx.save();
    ctx.translate(e.x, e.y - flyLift);
    const starR = e.radius * 2.8;
    const starAngle = (e.bossAuraAngle || elapsed * 2) * 0.6;
    ctx.strokeStyle = 'rgba(255, 42, 75, 0.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, starR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 212, 59, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i < 10; i++) {
      const a = starAngle + (i * Math.PI * 2) / 10;
      pts.push({ x: Math.cos(a) * starR, y: Math.sin(a) * starR });
    }
    for (let i = 0; i < 10; i++) {
      const nextIdx = (i + 3) % 10;
      ctx.moveTo(pts[i].x, pts[i].y);
      ctx.lineTo(pts[nextIdx].x, pts[nextIdx].y);
    }
    ctx.stroke();

    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.arc(pts[i].x, pts[i].y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff2a4b';
      ctx.beginPath();
      ctx.arc(pts[i].x, pts[i].y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // VÒNG TRÒN HÀO QUANG BAY QUANH NGƯỜI (Dual Rotating Orbiting Aura Rings)
  ctx.save();
  ctx.translate(e.x, e.y - flyLift);
  const auraRot = e.bossAuraAngle ?? (elapsed * 2.4);
  const rx = e.radius * 1.55;
  const ry = e.radius * 0.72;

  // Ring 1: tilted at -28 degrees
  ctx.save();
  ctx.rotate(-0.48);
  ctx.strokeStyle = isPhase2 ? 'rgba(255, 212, 59, 0.85)' : 'rgba(102, 217, 232, 0.75)';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 8]);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 6; i++) {
    const a = auraRot + (i * Math.PI * 2) / 6;
    const gx = Math.cos(a) * rx;
    const gy = Math.sin(a) * ry;
    ctx.fillStyle = isPhase2 ? '#ffd43b' : '#38d9a9';
    ctx.fillRect(gx - 3, gy - 3, 6, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(gx - 1.5, gy - 1.5, 3, 3);
  }
  ctx.restore();

  // Ring 2: tilted at +38 degrees
  ctx.save();
  ctx.rotate(0.66);
  ctx.strokeStyle = isPhase2 ? 'rgba(255, 77, 79, 0.88)' : 'rgba(218, 119, 242, 0.78)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 6]);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 1.12, ry * 0.92, 0, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 6; i++) {
    const a = -auraRot * 1.15 + (i * Math.PI * 2) / 6;
    const gx = Math.cos(a) * (rx * 1.12);
    const gy = Math.sin(a) * (ry * 0.92);
    ctx.fillStyle = isPhase2 ? '#ff6b6b' : '#da77f2';
    ctx.beginPath();
    ctx.arc(gx, gy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(gx, gy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();

  // Vết lướt tốc độ cao (Boss Dash Ghost Trails)
  if (e.bossDashTimer && e.bossDashTimer > 0) {
    const vx = e.bossDashVx || 0;
    const vy = e.bossDashVy || 0;
    for (let g = 1; g <= 3; g++) {
      ctx.save();
      ctx.globalAlpha = 0.35 / g;
      ctx.translate(e.x - (vx * 0.04 * g), e.y - flyLift - (vy * 0.04 * g));
      ctx.strokeStyle = '#ff4d4f';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  if (e.telegraphTimer > 0) {
    const pct = 1 - e.telegraphTimer / Math.max(0.01, e.telegraphMax);
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 107, 107, 0.9)';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 4]);
    ctx.beginPath();
    ctx.arc(e.x, e.y - flyLift, e.radius + 16 + pct * 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(Math.round(e.x), Math.round(e.y + bob - flyLift));
  if (e.facingX < 0) ctx.scale(-1, 1);

  // Cánh bay trên không cho mọi Boss có trạng thái bay (trừ các boss đã tự vẽ cánh riêng)
  if (
    e.isFlyingBoss &&
    !isLife2 &&
    variant !== 'demon_king' &&
    variant !== 'overlord' &&
    variant !== 'boss_fire_dragon' &&
    variant !== 'sky_fire_dragon'
  ) {
    const skyFlap = Math.sin(elapsed * 8.5 + e.id) * 9;
    for (const side of [-1, 1]) {
      ctx.fillStyle = flash ? '#ffffff' : 'rgba(51, 154, 240, 0.55)';
      ctx.strokeStyle = '#a5f3fc';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(side * 10, -8);
      ctx.lineTo(side * 54, -36 + skyFlap);
      ctx.lineTo(side * 44, -6 + skyFlap * 0.6);
      ctx.lineTo(side * 48, 12 + skyFlap * 0.35);
      ctx.lineTo(side * 20, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Mạng 2 (Lv 30+): Cánh quỷ hắc ám + Sừng địa ngục + Hào quang đen đỏ ngầu lòi!
  if (isLife2) {
    const wingFlap = Math.sin(elapsed * 9) * 8;
    // Blazing dark void aura behind body
    ctx.fillStyle = 'rgba(8, 5, 12, 0.62)';
    ctx.beginPath();
    ctx.arc(0, -4, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 30, 60, 0.8)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Giant jagged obsidian demon wings
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#07060a';
      ctx.strokeStyle = '#ff1e3c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(side * 10, -10);
      ctx.lineTo(side * 58, -40 + wingFlap);
      ctx.lineTo(side * 46, -12 + wingFlap * 0.6);
      ctx.lineTo(side * 54, 8 + wingFlap * 0.4);
      ctx.lineTo(side * 24, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Razor crimson wing ribs
      ctx.strokeStyle = '#9c36b5';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(side * 14, -8);
      ctx.lineTo(side * 52, -33 + wingFlap);
      ctx.stroke();
    }

    // Twin massive curved obsidian horns & dark crown halo
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#09090d';
      ctx.strokeStyle = '#ff2a4b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(side * 8, -22);
      ctx.quadraticCurveTo(side * 26, -34, side * 19, -52);
      ctx.quadraticCurveTo(side * 15, -36, side * 3, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Dark abyssal filter on boss armor for authentic black-armored nightmare form
    if (!flash) {
      ctx.filter = 'brightness(0.56) contrast(1.48) saturate(1.3)';
    }
  }

  const s = variant === 'demon_king' ? (isLife2 ? 3.85 : 3.55) : isLife2 ? 3.45 : 3.25;

  if (variant === 'demon_king') {
    const flap = Math.sin(elapsed * (isLife2 ? 9.5 : 6.5)) * (isLife2 ? 10 : 6);
    // Double-pair Abyssal Demon King Wings (4 wings in Life 2!)
    for (const side of [-1, 1]) {
      ctx.fillStyle = flash ? '#ffffff' : isLife2 ? '#07040a' : '#2a050b';
      ctx.strokeStyle = isLife2 ? '#ff1e3c' : '#e03131';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(side * 12, -12);
      ctx.lineTo(side * 66, -44 + flap);
      ctx.lineTo(side * 54, -10 + flap * 0.6);
      ctx.lineTo(side * 60, 12 + flap * 0.35);
      ctx.lineTo(side * 24, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner wing crimson veins
      ctx.strokeStyle = isLife2 ? '#a855f7' : '#ffd43b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(side * 16, -8);
      ctx.lineTo(side * 58, -36 + flap);
      ctx.moveTo(side * 18, -2);
      ctx.lineTo(side * 50, 6 + flap * 0.4);
      ctx.stroke();

      if (isLife2) {
        // Lower secondary demon wings
        ctx.fillStyle = flash ? '#ffffff' : '#13020c';
        ctx.strokeStyle = '#ff1e3c';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(side * 10, 0);
        ctx.lineTo(side * 48, 20 - flap * 0.5);
        ctx.lineTo(side * 34, 30 - flap * 0.3);
        ctx.lineTo(side * 16, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Floating Crown Halo Sigil above Demon King
    ctx.save();
    ctx.translate(0, -34);
    ctx.strokeStyle = isLife2 ? '#ff1e3c' : '#ffd43b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const rows = [
      'YY................YY',
      'YYB....YYYYYY....BYY',
      '.YYB..BKKKKKKB..BYY.',
      '..YYBBRRRRRRRRBBYY..',
      '...BKKWWWWWWWWKKB...',
      '...BKRRKKRRKKRRKB...',
      '...BKKKRRRRRRKKKB...',
      '.CCBBBBBBBBBBBBBBCC.',
      'CCCKKKKRRRRRRKKKKCCC',
      'CCBKRRWWYYYYWWRRKBCC',
      'CB.BKKRRRRRRRRKKB.BC',
      '...BKKKDDDDDDKKKB...',
      '...BKKRDDDDDDRKKB...',
      '...BKKKB....BKKKB...',
      '...BKKKB....BKKKB...',
      '...BBBB......BBBB...',
    ];
    drawHiResBoss(
      rows,
      {
        B: '#050508',
        Y: isLife2 ? '#ff1e3c' : '#ffd43b',
        W: isLife2 ? '#ff8787' : '#fff3bf',
        R: '#e03131',
        C: isLife2 ? '#701a75' : '#8a0e22',
        K: isLife2 ? '#0b0910' : '#1c1921',
        D: '#09090d',
      },
      s
    );

    // Orbiting Abyssal Demon Scythes
    const scytheCount = isLife2 ? 3 : 2;
    for (let sc = 0; sc < scytheCount; sc++) {
      const sa = elapsed * (isLife2 ? 5.8 : 3.8) + (sc * Math.PI * 2) / scytheCount;
      const sx = Math.cos(sa) * 46;
      const sy = Math.sin(sa) * 24 - 2;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(sa + Math.PI / 2);
      ctx.fillStyle = '#09090d';
      ctx.fillRect(-2, -18, 4, 34);
      ctx.fillStyle = isLife2 ? '#ff1e3c' : '#ffd43b';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.quadraticCurveTo(18, -14, 14, 2);
      ctx.quadraticCurveTo(8, -8, 0, -11);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (variant === 'overlord') {
    const flap = Math.sin(elapsed * 6) * 5;
    for (const side of [-1, 1]) {
      ctx.fillStyle = flash ? '#ffffff' : '#5c1414';
      ctx.strokeStyle = '#0b0d0c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(side * 12, -8);
      ctx.lineTo(side * 44, -28 + flap);
      ctx.lineTo(side * 39, 5 + flap * 0.5);
      ctx.lineTo(side * 24, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const rows = [
      '.YY..............YY.',
      '.YYB............BYY.',
      '..YYB..BBBBBB..BYY..',
      '...YYBBRRRRRRBBYY...',
      '....BRRRWWWWWRRRB...',
      '....BRRYYRRRYYRRB...',
      '....BRRRRRRRRRRRB...',
      '..CCBBBBBBBBBBBBCC..',
      '.CCCMMMMYYYYMMMMCCC.',
      'CCCBMWWYYYYYYWWMBCCC',
      'CCBBMRRDDDDDDRRMBBCC',
      '.CB.BDDDDDDDDDDB.BC.',
      '....BMMDDDDDDMMB....',
      '....BKKKB..BKKKB....',
      '....BKKKB..BKKKB....',
      '....BBBB....BBBB....',
    ];
    drawHiResBoss(
      rows,
      {
        B: '#0b0d0c',
        Y: '#ffd43b',
        W: '#fff3bf',
        R: '#c92a2a',
        C: '#7c1d1d',
        M: '#868e96',
        D: '#212529',
        K: '#14171a',
      },
      s
    );
  } else if (variant === 'shadow_blade') {
    const rows = [
      'YY.....YYYYYY.....YY',
      '.YY...BPPPPPPB...YY.',
      '..YYBBBBPPPPBBBBYY..',
      '...BPPPPDDDDPPPPB...',
      '...BDDDDDDDDDDDDB...',
      '...BDDCCDDDDCCDB....',
      '....BBBBBBBBBBBB....',
      '.PPPPPDDDDDDDDPPPPP.',
      'PPPBDDDDYYYYDDDDBPPP',
      '.PPBDDDYYWWYYDDDBPP.',
      '..PBDDDDDDDDDDDDBP..',
      '....BPPPPDDPPPPB....',
      '....BKKKB..BKKKB....',
      '....BKKKB..BKKKB....',
      '....BBBB....BBBB....',
    ];
    drawHiResBoss(
      rows,
      {
        B: '#0b0d0c',
        Y: '#ffd43b',
        W: '#ffffff',
        P: '#7048e8',
        D: '#1e1b2e',
        C: '#d0bfff',
        K: '#0f172a',
      },
      s
    );
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 34, -4 + Math.sin(elapsed * 5 + side) * 6);
      ctx.rotate(side * 0.38 + Math.sin(elapsed * 3) * 0.12);
      ctx.fillStyle = flash ? '#ffffff' : '#d0bfff';
      ctx.fillRect(-2.5, -20, 5, 30);
      ctx.fillStyle = '#7048e8';
      ctx.fillRect(-1, -18, 2, 24);
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(-6, 8, 12, 3.5);
      ctx.restore();
    }
  } else if (variant === 'inferno_titan') {
    const rows = [
      '..FF...FFFFFF...FF..',
      '..FFBBBBBBBBBBBBFF..',
      '..BKKKKKKKKKKKKKKB..',
      '.BKKFFKKKKKKKKFFKKB.',
      '.BKFYYKKKKKKKKYYFKB.',
      '.BKKKFFFFFFFFFFKKKB.',
      'BBKKKKKKKKKKKKKKKKBB',
      'BKKFFYYYYYYYYYYFFKKB',
      'BKKFYYWWWWWWWWYYFKKB',
      'BKFFKKKKKKKKKKKKFFKB',
      'BBKKKKKKKKKKKKKKKKBB',
      '..BKKFFKKKKKKFFKKB..',
      '..BKKKKKKKKKKKKKKB..',
      '...BKKKBB..BKKKB....',
      '...BKKKBB..BKKKB....',
      '...BBBBBB..BBBBBB...',
    ];
    drawHiResBoss(
      rows,
      {
        B: '#0b0d0c',
        F: '#ff6b00',
        K: '#2b2422',
        Y: '#ffd43b',
        W: '#fff9db',
      },
      s
    );
  } else if (variant === 'lich_king') {
    const rows = [
      '..CC..CCCCCCCC..CC..',
      '..CCBYYYYYYYYYYBCC..',
      '...BCCCCCCCCCCCCB...',
      '...BCWWWWWWWWWWCB...',
      '...BCWBBWWWWBBWCB...',
      '....BCCCCCCCCCCB....',
      '.BBBBMMMMYYMMMMBBBB.',
      'BCCCCMMMYYYYMMMCCCCB',
      'BCCBBMMWWCCWWMMBBCCB',
      '.BB.BMMMMMMMMMMB.BB.',
      '....BCCCCMMCCCCB....',
      '....BMMCCCCCCMMB....',
      '....BKKKB..BKKKB....',
      '....BBBB....BBBB....',
    ];
    drawHiResBoss(
      rows,
      {
        B: '#0b0d0c',
        C: '#3bc9db',
        Y: '#ffd43b',
        W: '#f8f9fa',
        M: '#1864ab',
        K: '#0c2340',
      },
      s
    );
    for (let o = 0; o < 3; o++) {
      const a = elapsed * 3.5 + (o * Math.PI * 2) / 3;
      const cx = Math.cos(a) * 36;
      const cy = Math.sin(a) * 18 - 4;
      ctx.fillStyle = '#0b0d0c';
      ctx.fillRect(cx - 5, cy - 7, 10, 14);
      ctx.fillStyle = '#99e9f2';
      ctx.fillRect(cx - 3, cy - 5, 6, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 1, cy - 3, 2, 6);
    }
  } else if (variant === 'venom_hydra') {
    // Animated flanking serpent heads
    for (const side of [-1, 1]) {
      const hy = -10 + Math.sin(elapsed * 4.5 + side) * 6;
      const hx = side * 34;
      ctx.fillStyle = '#0b0d0c';
      ctx.fillRect(hx - 8, hy - 8, 16, 15);
      ctx.fillStyle = flash ? '#ffffff' : '#2f9e44';
      ctx.fillRect(hx - 6, hy - 6, 12, 11);
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(hx - 3, hy - 3, 3, 3);
      ctx.fillStyle = '#e599f7';
      ctx.fillRect(hx + (side > 0 ? 4 : -6), hy + 2, 3, 4);
    }
    const rows = [
      '..LL....LLLL....LL..',
      '..LLB..BGGGGB..BLL..',
      '...BGGGGGGGGGGGGB...',
      '..BGGYYGGGGGGYYGGB..',
      '..BGWWGGGGGGGGWWGB..',
      '...BGGPPPPPPPPGGb...',
      '..BBGGGGGGGGGGGGBB..',
      '.BGGGGLLLLLLLLGGGGB.',
      'BGGGGLLPPPPPPllGGGGB',
      'BGGGBDDDDDDDDDDBGGGB',
      '.BB.BGGGGGGGGGGb.BB.',
      '....BDDDDDDDDDDB....',
      '....BGGGB..BGGGB....',
      '....BBBB....BBBB....',
    ];
    drawHiResBoss(
      rows,
      {
        B: '#0b0d0c',
        G: '#2f9e44',
        L: '#8ce99a',
        l: '#69db7c',
        Y: '#ffd43b',
        W: '#ffffff',
        P: '#9c36b5',
        D: '#1b4332',
        b: '#0b0d0c',
      },
      s
    );
  } else if (variant === 'boss_fire_dragon') {
    // Majestic Flapping Dragon Wings
    const flap = Math.sin(elapsed * 6.5) * 8.5;
    for (const side of [-1, 1]) {
      ctx.fillStyle = flash ? '#ffffff' : '#8a1414';
      ctx.strokeStyle = '#0b0d0c';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(side * 14, -6);
      ctx.lineTo(side * 52, -32 + flap);
      ctx.lineTo(side * 46, 12 + flap * 0.4);
      ctx.lineTo(side * 28, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Wing inner membrane & golden claw
      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath();
      ctx.moveTo(side * 18, -4);
      ctx.lineTo(side * 48, -26 + flap);
      ctx.lineTo(side * 40, 8 + flap * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(side * 50 - 2, -34 + flap, 4, 4);
    }

    // Fire Dragon Pixel Grid
    const rows = [
      '..YY............YY..',
      '..YYB..BEEEEB..BYY..',
      '...YYBBRRRRRRBBYY...',
      '....BRRROOORRRB.....',
      '...BRRWWWWWWWRRB....',
      '...BROYYROORYORB....',
      '..BBROOOOOOOOORBB...',
      '.BRROOOOOOOOOOORRB..',
      'BRROOYYOOOOOOYYOORRB',
      'BRROOOYYYYYYYYOOORRB',
      '.BBRRROOOOOOORRRBB..',
      '...BMMROOOOOORMMB...',
      '....BMMRDDDDRMMB....',
      '....BKKKB..BKKKB....',
      '....BBBB....BBBB....',
    ];
    drawHiResBoss(
      rows,
      {
        B: '#0b0d0c',
        Y: '#ffd43b',
        W: '#fff3bf',
        R: '#c92a2a',
        O: '#ff922b',
        E: '#fa5252',
        M: '#e03131',
        D: '#8a1414',
        K: '#14171a',
      },
      s
    );

    // Rising Lava Embers
    for (let eIdx = 0; eIdx < 5; eIdx++) {
      const emberPhase = (elapsed * 3 + eIdx * 1.2) % 3;
      const ex = Math.sin(elapsed * 2 + eIdx * 1.5) * 32;
      const ey = 10 - emberPhase * 18;
      ctx.fillStyle = eIdx % 2 === 0 ? '#ff922b' : '#ffd43b';
      ctx.fillRect(ex - 2, ey - 2, 4, 4);
    }
  } else if (variant === 'sky_fire_dragon') {
    // THIÊN HỎA CỰ LONG: Boss Rồng Bay Khổng Lồ Phun Lửa!
    const dragonFlap = Math.sin(elapsed * 7.8) * 12;
    const tailWave = Math.sin(elapsed * 6.2) * 8;

    // Swinging Fiery Dragon Tail behind body
    ctx.strokeStyle = flash ? '#ffffff' : '#9c1414';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, 16);
    ctx.quadraticCurveTo(-24, 28 + tailWave * 0.5, -44, 18 + tailWave);
    ctx.stroke();
    ctx.fillStyle = '#ff922b';
    ctx.beginPath();
    ctx.arc(-46, 18 + tailWave, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3bf';
    ctx.beginPath();
    ctx.arc(-46, 18 + tailWave, 3, 0, Math.PI * 2);
    ctx.fill();

    // Giant Dual-Layered Crimson & Gold Dragon Wings
    for (const side of [-1, 1]) {
      ctx.fillStyle = flash ? '#ffffff' : '#6b0f1a';
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(side * 12, -10);
      ctx.lineTo(side * 68, -46 + dragonFlap);
      ctx.lineTo(side * 58, -10 + dragonFlap * 0.65);
      ctx.lineTo(side * 64, 14 + dragonFlap * 0.35);
      ctx.lineTo(side * 24, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner blazing flame membrane
      ctx.fillStyle = '#ff4d4f';
      ctx.beginPath();
      ctx.moveTo(side * 18, -7);
      ctx.lineTo(side * 58, -36 + dragonFlap);
      ctx.lineTo(side * 48, 8 + dragonFlap * 0.45);
      ctx.closePath();
      ctx.fill();

      // Molten gold wing spines
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(side * 16, -8);
      ctx.lineTo(side * 64, -41 + dragonFlap);
      ctx.moveTo(side * 18, -2);
      ctx.lineTo(side * 56, 10 + dragonFlap * 0.35);
      ctx.stroke();
    }

    const dragonScale = isLife2 ? 3.55 : 3.35;
    const rows = [
      'YY................YY',
      '.YYB...BYYYYB...BYY.',
      '..YYBBRRRRRRRRBBYY..',
      '...BBRRROOOORRRBB...',
      '..BRRRWWWWWWWWRRRB..',
      '..BRRYYWRRRRWRYYRB..',
      '..BRROOOOOOOOOOORB..',
      '.BBRROOYYYYYYOORRRB.',
      'BRROOYYWWWWWWYYOORRB',
      'BRROOYWWYYYYWWYOORRB',
      '.BBRRROOOOOOOORRRBB.',
      '..BMMROOYYYYOORMMB..',
      '...BMMRRRRRRRRMMB...',
      '....BKKKB..BKKKB....',
      '....BBBB....BBBB....',
    ];
    drawHiResBoss(
      rows,
      {
        B: '#0b090c',
        Y: '#ffd43b',
        W: '#fff3bf',
        R: '#c92a2a',
        O: '#ff6b00',
        M: '#9c1414',
        K: '#1c1821',
      },
      dragonScale
    );

    // Orbiting Twin Solar Fire Spheres
    for (let fOrb = 0; fOrb < 3; fOrb++) {
      const oa = elapsed * 4.4 + (fOrb * Math.PI * 2) / 3;
      const ox = Math.cos(oa) * 44;
      const oy = Math.sin(oa) * 20;
      ctx.fillStyle = '#ff6b00';
      ctx.beginPath();
      ctx.arc(ox, oy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3bf';
      ctx.beginPath();
      ctx.arc(ox, oy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (variant === 'boss_grand_knight') {
    // Grand Knight: Floating Divine Holy Swords
    for (let sw = 0; sw < 2; sw++) {
      const swAngle = elapsed * 3.8 + sw * Math.PI;
      const sx = Math.cos(swAngle) * 42;
      const sy = Math.sin(swAngle) * 22;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(swAngle + Math.PI / 2);
      ctx.fillStyle = '#0b0d0c';
      ctx.fillRect(-3, -16, 6, 32);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -14, 4, 24);
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(-6, 10, 12, 4);
      ctx.fillRect(-2, 14, 4, 6);
      ctx.restore();
    }

    // Grand Golden Knight Pixel Grid
    const rows = [
      '....WW........WW....',
      '...WYYB......BYYW...',
      '..WYYYBBBBBBBBYYYW..',
      '...BYYYYYYYYYYYYB...',
      '..BYYYWWRRRRWWYYYB..',
      '..BYYYWRYYYYRWYYYB..',
      '..BYYYWWRRRRWWYYYB..',
      '..BBBBBBBBBBBBBBBB..',
      '.BYYYYWWWWWWWWYYYYB.',
      'BYYYYWWWRRRRWWWYYYYB',
      'BYYBBWWWRRRRWWWBBYYB',
      '.BB.BWWWWWWWWWB.BB..',
      '....BYYYW..WYYYB....',
      '....BKKKB..BKKKB....',
      '....BBBB....BBBB....',
    ];
    drawHiResBoss(
      rows,
      {
        B: '#0b0d0c',
        Y: '#ffd43b',
        W: '#f8f9fa',
        R: '#e03131',
        K: '#212529',
      },
      s
    );
  } else if (variant === 'frost_emperor') {
    const rows = [
      '..WW...WWWWWW...WW..',
      '..WCB..BCCCCB..BCW..',
      '...CCBBBBBBBBBBCC...',
      '..BCCCWWWWWWWWCCCB..',
      '..BCWBBCCCCCCBBWCB..',
      '...BCCCCCCCCCCCCB...',
      '.BBBBMMMMWWWWMMMMBB.',
      'BCCCCMMMCCCCCCMMMCCB',
      'BCCBBMMWWCCCCWWMMCCB',
      '.BB.BMMMMMMMMMMMMB..',
      '....BCCCCMMMMCCCCB..',
      '....BKKKB....BKKKB..',
      '....BBBB......BBBB..',
    ];
    drawHiResBoss(rows, { B: '#0b0d0c', W: '#ffffff', C: '#74c0fc', M: '#1864ab', K: '#0c2340' }, s);
    for (let i = 0; i < 4; i++) {
      const a = elapsed * 3.8 + (i * Math.PI) / 2;
      ctx.fillStyle = '#a5f3fc';
      ctx.fillRect(Math.cos(a) * 40 - 4, Math.sin(a) * 20 - 8, 8, 16);
    }
  } else if (variant === 'flame_lord') {
    const rows = [
      '.YY..YYYYYYYYYY..YY.',
      '.YYBBRRRRRRRRRRBBYY.',
      '..BRRROOOOOOOORRRB..',
      '..BROWWWRRRRWWWORB..',
      '...BROOOOOOOOOORB...',
      '.BBRRRYYYYYYYYRRRBB.',
      'BRROOYWWWWWWWWYOOORB',
      'BRROOOYYYYYYYYOOORRB',
      '.BBRRROOOOOOOORRRBB.',
      '...BKKROOOOOORKKB...',
      '....BKKKB..BKKKB....',
      '....BBBB....BBBB....',
    ];
    drawHiResBoss(rows, { B: '#0b0d0c', Y: '#ffd43b', W: '#fff9db', R: '#c92a2a', O: '#ff6b00', K: '#2b1313' }, s);
  } else if (variant === 'storm_dragon') {
    const flap = Math.sin(elapsed * 8.2) * 11;
    for (const side of [-1, 1]) {
      ctx.fillStyle = flash ? '#ffffff' : '#0b4f6c';
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(side * 12, -8);
      ctx.lineTo(side * 66, -42 + flap);
      ctx.lineTo(side * 54, 10 + flap * 0.4);
      ctx.lineTo(side * 22, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    const rows = [
      'CC................CC',
      '.CCB...BWWWWB...BCC.',
      '..CCBCCCCCCCCCCBCC..',
      '...BCCWWCCCCWWCCB...',
      '..BCCCYYYYYYYYCCCB..',
      '.BBCCMMMMMMMMMMCCBB.',
      'BCCCWWCCCCCCCCWWCCCB',
      '.BBCCMMMMMMMMMMCCBB.',
      '....BKKKB..BKKKB....',
      '....BBBB....BBBB....',
    ];
    drawHiResBoss(rows, { B: '#0b0d0c', C: '#00f0ff', W: '#ffffff', Y: '#ffd43b', M: '#1864ab', K: '#0a1f33' }, s);
  } else if (variant === 'thunder_colossus') {
    const rows = [
      'YY...YYYYYYYYYY...YY',
      'YYB.BMMMMMMMMMMB.BYY',
      '.BBBMDDDDDDDDDDMBBB.',
      '..BMDCCWWWWWWCCDMb..',
      '..BMDDDDDDDDDDDDMB..',
      '.BBMMYYYYYYYYYYMMBB.',
      'BMMMDYYWWWWWWYYDMMMB',
      'BMMMDDDDDDDDDDDDMMMB',
      '.BB.BDDDDDDDDDDB.BB.',
      '....BMMMB..BMMMB....',
      '....BBBB....BBBB....',
    ];
    drawHiResBoss(rows, { B: '#0b0d0c', Y: '#ffd43b', M: '#868e96', D: '#343a40', C: '#00f0ff', W: '#ffffff', b: '#0b0d0c' }, s);
  } else if (variant === 'abyss_kraken') {
    for (let t = 0; t < 6; t++) {
      const a = (t * Math.PI) / 5 + Math.PI * 0.1;
      const wave = Math.sin(elapsed * 6 + t) * 10;
      ctx.strokeStyle = '#9c36b5';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 16, 8);
      ctx.quadraticCurveTo(Math.cos(a) * 34 + wave, 22, Math.cos(a) * 48, 30 + wave * 0.5);
      ctx.stroke();
    }
    const rows = [
      '....BBBBBBBBBBBB....',
      '...BPPPPPPPPPPPPB...',
      '..BPPvvvvvvvvvvPPB..',
      '..BPRRWWPPPPWWRRPB..',
      '..BPPPPPPPPPPPPPPB..',
      '.BBPPCCCCCCCCCCPPBB.',
      'BPPPCCCCCCCCCCCCPPPB',
      '.BBPPPPPPPPPPPPPPBB.',
      '....BPPB.BB.BPPB....',
    ];
    drawHiResBoss(rows, { B: '#0b0d0c', P: '#5f3dc4', v: '#d0bfff', R: '#ff1e3c', W: '#ffffff', C: '#f06595' }, s);
  } else if (variant === 'sand_pharaoh') {
    const rows = [
      '....YYYYYYYYYYYY....',
      '...BYYCCWWWWCCYYB...',
      '..BYYBBBBBBBBBBYYB..',
      '..BYBSSSSSSSSSSBYB..',
      '..BYBSWWSSSSWWSBYB..',
      '...BBYYYYYYYYYYBB...',
      '.BYYYYCCCCCCCCYYYYB.',
      'BYYYCCYYYYYYYYCCYYYB',
      '.BB.BYYYYYYYYYYB.BB.',
      '....BKKKB..BKKKB....',
      '....BBBB....BBBB....',
    ];
    drawHiResBoss(rows, { B: '#0b0d0c', Y: '#ffd43b', C: '#22b8cf', W: '#ffffff', S: '#8d5524', K: '#212529' }, s);
  } else if (variant === 'blood_valkyrie') {
    const flap = Math.sin(elapsed * 8) * 10;
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#9c1c1c';
      ctx.strokeStyle = '#ff6b6b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(side * 10, -8);
      ctx.lineTo(side * 60, -34 + flap);
      ctx.lineTo(side * 46, 12 + flap * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    const rows = [
      '.RR....YYYYYY....RR.',
      '..RRB.BMMMMMMB.BRR..',
      '...BBBMRRRRRRMBBB...',
      '...BMRRWWWWWWWRMB...',
      '..BBMMMMMMMMMMMMBB..',
      '.BRRMMRRRRRRRRMMRRB.',
      '..BBMMRRRRRRRRMMBB..',
      '....BMMMB..BMMMB....',
      '....BBBB....BBBB....',
    ];
    drawHiResBoss(rows, { B: '#0b0d0c', R: '#ff1e3c', Y: '#ffd43b', M: '#dee2e6', W: '#ffffff' }, s);
  } else if (variant === 'mech_annihilator') {
    const rows = [
      'OO..BBBBBBBBBBBB..OO',
      'OOBBMMMMMMMMMMMMBBOO',
      '.BMMDDDDDDDDDDDDMMB.',
      '.BMDRRRWWWWWWWRRDMB.',
      '.BMDDDDDDDDDDDDDDMB.',
      'BBMMOOOOOOOOOOOOMMBB',
      'BMMOOYYYYYYYYYYOOMMB',
      'BMMMDDDDDDDDDDDDMMMB',
      '.BB.BMMMB..BMMMB.BB.',
      '....BBBB....BBBB....',
    ];
    drawHiResBoss(rows, { B: '#0b0d0c', O: '#ff922b', M: '#868e96', D: '#212529', R: '#ff2a4b', W: '#ffffff', Y: '#ffd43b' }, s);
  } else if (variant === 'fallen_celestial') {
    const flap = Math.sin(elapsed * 7) * 9;
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#1c112b';
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(side * 10, -12);
      ctx.lineTo(side * 62, -40 + flap);
      ctx.lineTo(side * 52, 8 + flap * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    const rows = [
      '....Y...YYYY...Y....',
      '...BYB.BWWWWB.BYB...',
      '...BWWBPPPPPPBWWB...',
      '..BBWWPRRWWWRPWWBB..',
      '.BWWWWPPPPPPPPWWWWB.',
      '..BBWWPYYYYYYPWWBB..',
      '....BPPPB..BPPPB....',
      '....BBBB....BBBB....',
    ];
    drawHiResBoss(rows, { B: '#0b0d0c', Y: '#ffd43b', W: '#f8f9fa', P: '#7048e8', R: '#ff1e3c' }, s);
  } else if (variant === 'chronos_reaper') {
    ctx.save();
    ctx.rotate(elapsed * 1.4);
    ctx.strokeStyle = '#38d9a9';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    const rows = [
      '.....BBBBBBBBBB.....',
      '....BTTTTTTTTTTB....',
      '...BTTWWWWWWWWTTB...',
      '...BTTWCCWWCCWTTB...',
      '....BTTTTTTTTTTB....',
      '.BBBBDDDDDDDDDDBBBB.',
      'BTTTDYYCCCCCCYYDTTTB',
      '.BB.BDDDDDDDDDDB.BB.',
      '....BTTTB..BTTTB....',
      '....BBBB....BBBB....',
    ];
    drawHiResBoss(rows, { B: '#0b0d0c', T: '#0ca678', W: '#ffffff', C: '#ffd43b', D: '#1b2024', Y: '#ffe066' }, s);
  } else {
    const rows = [
      '...Y...YYYYYY...Y...',
      '...YYBBBBBBBBBBYY...',
      '..BPPPPvvvvvvPPPPB..',
      '..BPPPCCPPPPCCPPPB..',
      '..BPPWWWWPPWWWWPPB..',
      '..BPPPPPPPPPPPPPPB..',
      '...BBBBBBBBBBBBBB...',
      '.BPPPPPPYYYYPPPPPPB.',
      'BPPPPPPYYCCYYPPPPPPB',
      'BPPBPPPPYYYYPPPPBPPB',
      '.BB.BPPPPPPPPPPB.BB.',
      '....BPPPvvvvPPPB....',
      '....BPPPPPPPPPPB....',
      '.....BPPPBBPPPB.....',
      '......BBBBBBBB......',
    ];
    drawHiResBoss(
      rows,
      {
        B: '#0b0d0c',
        Y: '#ffd43b',
        P: '#5f3dc4',
        v: '#b197fc',
        C: '#99e9f2',
        W: '#ffffff',
      },
      s
    );
    for (let o = 0; o < 4; o++) {
      const a = elapsed * 3.2 + (o * Math.PI * 2) / 4;
      const ox = Math.cos(a) * 38;
      const oy = Math.sin(a) * 20;
      ctx.fillStyle = '#0b0d0c';
      ctx.beginPath();
      ctx.arc(ox, oy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = o % 2 === 0 ? '#e599f7' : '#99e9f2';
      ctx.beginPath();
      ctx.arc(ox, oy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.filter = 'none';
  // Giáp Tiến Hóa Cấp 2 (Boss vào Cổng Không Gian buff giáp -> hiện giáp mới trực tiếp lên Boss!)
  if (e.bossLevel2Armor || isLife2) {
    ctx.save();
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#09090d';
      ctx.fillRect(side * 22 - 9, -16, 18, 16);
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(side * 22 - 7, -14, 14, 4);
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(side * 22 - 6, -9, 12, 7);
    }
    ctx.fillStyle = '#09090d';
    ctx.fillRect(-10, -2, 20, 14);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(-8, 0, 16, 10);
    ctx.fillStyle = '#ff1e3c';
    ctx.fillRect(-4, 2, 8, 6);
    ctx.restore();
  }

  // Mạng 2: Đôi mắt hắc ám đỏ rực + tia sét bóng tối bao quanh Boss!
  if (isLife2) {
    ctx.save();
    ctx.translate(Math.round(e.x), Math.round(e.y + bob - flyLift));
    ctx.fillStyle = '#ff1e3c';
    ctx.fillRect(-10, -14, 6, 4);
    ctx.fillRect(4, -14, 6, 4);
    ctx.fillStyle = '#fff5f5';
    ctx.fillRect(-8, -13, 2, 2);
    ctx.fillRect(6, -13, 2, 2);
    for (let arc = 0; arc < 4; arc++) {
      const a0 = elapsed * 8 + arc * (Math.PI / 2);
      const r0 = 26 + Math.sin(elapsed * 14 + arc) * 6;
      const r1 = 44 + Math.cos(elapsed * 11 + arc) * 8;
      ctx.strokeStyle = arc % 2 === 0 ? '#ff1e3c' : '#a855f7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a0) * r0, Math.sin(a0) * r0);
      ctx.lineTo(Math.cos(a0 + 0.25) * ((r0 + r1) * 0.5), Math.sin(a0 + 0.25) * ((r0 + r1) * 0.5));
      ctx.lineTo(Math.cos(a0 + 0.1) * r1, Math.sin(a0 + 0.1) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();

  // Cổng Không Gian Tiến Hóa Cấp 2 (Swirling Dimensional Rift Portal)
  if (e.bossPortalTimer && e.bossPortalTimer > 0) {
    ctx.save();
    ctx.translate(e.x, e.y - flyLift);
    const portalR = e.radius * 1.9 + Math.sin(elapsed * 14) * 5;
    ctx.fillStyle = 'rgba(18, 5, 32, 0.78)';
    ctx.beginPath();
    ctx.ellipse(0, 0, portalR, portalR * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d0bfff';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = '#ff1e3c';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 6]);
    ctx.rotate(elapsed * 5);
    ctx.beginPath();
    ctx.arc(0, 0, portalR * 0.78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // HƠI THỞ LỬA RỒNG PHUN LIÊN HOÀN (Active Sweeping Dragon Fire Breath Cone)
  if (e.bossBreathTimer && e.bossBreathTimer > 0) {
    const breathAng = e.bossBreathAngle ?? (e.facingX >= 0 ? 0 : Math.PI);
    const mouthX = e.x + Math.cos(breathAng) * 22;
    const mouthY = e.y - flyLift + Math.sin(breathAng) * 22;
    const coneLen = 290 + Math.sin(elapsed * 22) * 22;
    ctx.save();
    ctx.translate(mouthX, mouthY);
    ctx.rotate(breathAng);
    // Outer blazing orange flame cone
    const coneGrad = ctx.createLinearGradient(0, 0, coneLen, 0);
    coneGrad.addColorStop(0, 'rgba(255, 243, 191, 0.92)');
    coneGrad.addColorStop(0.28, 'rgba(255, 107, 0, 0.78)');
    coneGrad.addColorStop(0.7, 'rgba(255, 42, 75, 0.45)');
    coneGrad.addColorStop(1, 'rgba(255, 77, 79, 0)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(coneLen, -74);
    ctx.lineTo(coneLen + 14, 0);
    ctx.lineTo(coneLen, 74);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fill();
    // Inner white-gold flame tongue
    ctx.fillStyle = 'rgba(255, 232, 160, 0.75)';
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.lineTo(coneLen * 0.65, -28);
    ctx.lineTo(coneLen * 0.72, 0);
    ctx.lineTo(coneLen * 0.65, 28);
    ctx.lineTo(0, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Boss Orbiting Armor Shield Plates (tấm giáp bay xoay quanh Boss)
  const plateCount = e.bossPlates || 0;
  if (plateCount > 0) {
    const baseAngle = e.bossPlateAngle ?? elapsed * 2.2;
    const plateDist = e.radius + 22;
    for (let p = 0; p < plateCount; p++) {
      const pa = baseAngle + (p * Math.PI * 2) / plateCount;
      const px = e.x + Math.cos(pa) * plateDist;
      const py = e.y - flyLift + Math.sin(pa) * plateDist * 0.82;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(pa + Math.PI / 2);
      ctx.fillStyle = '#0b0d0c';
      ctx.fillRect(-9, -6, 18, 12);
      ctx.fillStyle = isPhase2 ? '#ffd43b' : '#868e96';
      ctx.fillRect(-7, -4, 14, 8);
      ctx.fillStyle = isPhase2 ? '#ff4d4f' : '#dee2e6';
      ctx.fillRect(-4, -2, 8, 4);
      ctx.restore();
    }
  }

  // KHIÊN THẦN BẢO VỆ BOSS (Boss Divine Hexagonal Barrier)
  if (e.bossShieldTimer && e.bossShieldTimer > 0) {
    ctx.save();
    ctx.translate(e.x, e.y - flyLift);
    const shieldR = e.radius + 18;
    const shieldPulse = Math.sin(elapsed * 10) * 2;
    ctx.fillStyle = 'rgba(34, 184, 207, 0.24)';
    ctx.beginPath();
    ctx.arc(0, 0, shieldR + shieldPulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(102, 217, 232, 0.95)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let h = 0; h < 6; h++) {
      const ha = elapsed * 1.8 + (h * Math.PI * 2) / 6;
      const hx = Math.cos(ha) * (shieldR + shieldPulse);
      const hy = Math.sin(ha) * (shieldR + shieldPulse);
      if (h === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 212, 59, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let h = 0; h < 6; h++) {
      const ha = -elapsed * 1.5 + (h * Math.PI * 2) / 6;
      const hx = Math.cos(ha) * (shieldR * 0.78);
      const hy = Math.sin(ha) * (shieldR * 0.78);
      if (h === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  // Active Boss Death Ray Sweeping Beam
  if (e.bossDeathRayTimer && e.bossDeathRayTimer > 0 && e.bossDeathRayAngle !== undefined) {
    const rayLen = 680;
    const x2 = e.x + Math.cos(e.bossDeathRayAngle) * rayLen;
    const y2 = e.y - flyLift + Math.sin(e.bossDeathRayAngle) * rayLen;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 30, 60, 0.35)';
    ctx.lineWidth = 26;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(e.x, e.y - flyLift);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = '#ff4d4f';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y - flyLift);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = '#fff3bf';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y - flyLift);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  // Thanh Máu Boss Kinh Dị Hầm Hố + Đầu Lâu Ngoạm Viền + Đổi Đen Khi Sang Mạng 2!
  const bw = e.radius * 3.15;
  const bx = e.x - bw / 2;
  const by = e.y - e.radius - 28 - flyLift;
  const bh = 11;
  const hpRatio = Math.max(0, Math.min(1, e.hp / e.maxHp));

  ctx.save();
  // Khung hắc thiết tối + viền gai sắt kinh dị
  ctx.fillStyle = isLife2 ? '#040307' : '#120709';
  ctx.fillRect(bx - 4, by - 4, bw + 8, bh + 8);
  ctx.strokeStyle = isLife2 ? '#ff1e3c' : isPhase2 ? '#ffd43b' : '#e03131';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx - 3, by - 3, bw + 6, bh + 6);

  // Gai xương & thép nhọn mọc dày đặc trên dưới thanh máu
  const spikeCount = 9;
  for (let i = 0; i < spikeCount; i++) {
    const sx = bx + ((i + 0.5) / spikeCount) * bw;
    ctx.fillStyle = isLife2 ? (i % 2 === 0 ? '#ff1e3c' : '#1c1824') : i % 2 === 0 ? '#dee2e6' : '#ff4d4f';
    ctx.beginPath();
    ctx.moveTo(sx - 4, by - 3);
    ctx.lineTo(sx, by - 12);
    ctx.lineTo(sx + 4, by - 3);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(sx - 3.5, by + bh + 3);
    ctx.lineTo(sx, by + bh + 10);
    ctx.lineTo(sx + 3.5, by + bh + 3);
    ctx.closePath();
    ctx.fill();
  }

  // Sừng quỷ khổng lồ bên phải thanh máu
  ctx.fillStyle = isLife2 ? '#0b090e' : '#2b0d11';
  ctx.strokeStyle = '#ff2a4b';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(bx + bw + 3, by - 4);
  ctx.lineTo(bx + bw + 17, by + bh / 2);
  ctx.lineTo(bx + bw + 3, by + bh + 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Ruột thanh máu (Hắc ám ĐEN TUYỀN khi Mạng 2, Máu đỏ cháy rực ở Mạng 1)
  if (hpRatio > 0) {
    if (isLife2) {
      const darkGrad = ctx.createLinearGradient(bx, by, bx + bw, by);
      darkGrad.addColorStop(0, '#020203');
      darkGrad.addColorStop(0.5, '#120714');
      darkGrad.addColorStop(1, '#040406');
      ctx.fillStyle = darkGrad;
      ctx.fillRect(bx, by, bw * hpRatio, bh);
      // Gân máu đỏ rực chạy dọc viền thanh đen
      ctx.fillStyle = '#ff1e3c';
      ctx.fillRect(bx, by, bw * hpRatio, 2);
      ctx.fillRect(bx, by + bh - 2, bw * hpRatio, 2);
    } else {
      const fillGrad = ctx.createLinearGradient(bx, by, bx + bw, by);
      fillGrad.addColorStop(0, '#7f0d22');
      fillGrad.addColorStop(0.55, '#ff1e3c');
      fillGrad.addColorStop(1, isPhase2 ? '#ffd43b' : '#ff6b00');
      ctx.fillStyle = fillGrad;
      ctx.fillRect(bx, by, bw * hpRatio, bh);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.fillRect(bx, by + 1, bw * hpRatio, 2.2);
    }
  }

  // ĐẦU LÂU QUỶ VƯƠNG CÓ SỪNG NGOẠM LẤY CẠNH TRÁI THANH MÁU!
  const skX = bx - 2;
  const skY = by + bh / 2;
  // Cặp sừng Quỷ Vương cong vút trên đầu lâu
  ctx.fillStyle = isLife2 ? '#ff1e3c' : '#ffd43b';
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 1.4;
  for (const hSide of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(skX + hSide * 3, skY - 8);
    ctx.quadraticCurveTo(skX + hSide * 14, skY - 16, skX + hSide * 11, skY - 25);
    ctx.lineTo(skX + hSide * 7, skY - 21);
    ctx.quadraticCurveTo(skX + hSide * 9, skY - 15, skX + hSide * 2, skY - 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // Sọ trên ngoạm từ trên xuống
  ctx.fillStyle = isLife2 ? '#16111c' : '#e9ecef';
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(skX, skY - 4, 9.5, Math.PI, 0);
  ctx.lineTo(skX + 8.5, skY + 1);
  ctx.lineTo(skX - 8.5, skY + 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Hàm dưới ngoạm từ dưới lên
  ctx.fillStyle = isLife2 ? '#231b2b' : '#ced4da';
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(skX - 7, skY + 3, 14, 7, 2) : ctx.rect(skX - 7, skY + 3, 14, 7);
  ctx.fill();
  ctx.stroke();
  // Răng nanh trắng nhọn cắm thẳng vào viền trên & dưới thanh máu!
  ctx.fillStyle = '#ffffff';
  for (const fx of [-4, 0, 4]) {
    ctx.beginPath();
    ctx.moveTo(skX + fx - 1.6, skY - 0.5);
    ctx.lineTo(skX + fx, skY + 4.5);
    ctx.lineTo(skX + fx + 1.6, skY - 0.5);
    ctx.closePath();
    ctx.fill();
  }
  // Hốc mắt đỏ rực
  ctx.fillStyle = '#ff1e3c';
  ctx.beginPath();
  ctx.arc(skX - 3.3, skY - 5, 2.2, 0, Math.PI * 2);
  ctx.arc(skX + 3.3, skY - 5, 2.2, 0, Math.PI * 2);
  ctx.fill();

  if (e.bossHasSecondLife || variant === 'demon_king') {
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = isLife2 ? '#ff4d6d' : '#ffe066';
    ctx.fillText(
      isLife2
        ? variant === 'demon_king'
          ? '☠️ QUỶ VƯƠNG · HẮC ÁM'
          : '☠️ MẠNG 2 · HẮC ÁM'
        : variant === 'demon_king'
        ? '👑 QUỶ VƯƠNG · 2 MẠNG'
        : '💀 2 MẠNG',
      e.x,
      by - 15
    );
  }
  ctx.restore();
}

/**
 * Vẽ các trang bị gắn quanh xe (Máy cưa, Dây thép gai, Mũi gai, Lưới Tesla, Tứ Lưỡi Liềm)
 */
export function drawVehicleAttachmentsOverlay(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  aimAngle: number,
  equippedAttachments: Record<string, boolean>,
  angle: number,
  elapsed: number
) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  // Dây thép gai quấn quanh xe (2 vòng xoắn kép + ngạnh thép 4 mũi sắc nhọn)
  if (equippedAttachments.barbed_wire) {
    ctx.save();
    ctx.strokeStyle = '#090b0a';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 40.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#dee2e6';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 39, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#868e96';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 14; i++) {
      const a = angle * 0.4 + (i * Math.PI * 2) / 14;
      const bx = Math.cos(a) * 40.5;
      const by = Math.sin(a) * 40.5;
      const tx = Math.cos(a) * 4.5;
      const ty = Math.sin(a) * 4.5;
      const nx = -Math.sin(a) * 5.2;
      const ny = Math.cos(a) * 5.2;
      ctx.strokeStyle = '#090b0a';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(bx - nx, by - ny);
      ctx.lineTo(bx + nx, by + ny);
      ctx.moveTo(bx - tx, by - ty);
      ctx.lineTo(bx + tx, by + ty);
      ctx.stroke();

      ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : '#ff8787';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(bx - nx, by - ny);
      ctx.lineTo(bx + nx, by + ny);
      ctx.moveTo(bx - tx, by - ty);
      ctx.lineTo(bx + tx, by + ty);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Lưới điện Tesla đa tầng có trụ tụ điện 6 góc
  if (equippedAttachments.tesla_grid) {
    ctx.save();
    ctx.globalAlpha = 0.6 + Math.sin(elapsed * 14) * 0.32;
    ctx.strokeStyle = '#b197fc';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = angle * 0.8 + (i * Math.PI * 2) / 6;
      const px = Math.cos(a) * 48;
      const py = Math.sin(a) * 48;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = angle * 0.8 + (i * Math.PI * 2) / 6;
      const px = Math.cos(a) * 48;
      const py = Math.sin(a) * 48;
      ctx.fillStyle = '#0b0d0c';
      ctx.fillRect(px - 3, py - 3, 6, 6);
      ctx.fillStyle = '#66d9e8';
      ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
    }
    ctx.restore();
  }

  // Mũi gai thép cản trước: bản thép tán đinh + 5 mũi gai vát cạnh kép
  if (equippedAttachments.ram_spikes) {
    ctx.save();
    ctx.rotate(aimAngle);
    ctx.fillStyle = '#090b0a';
    ctx.fillRect(23, -21, 7, 42);
    ctx.fillStyle = '#495057';
    ctx.fillRect(24, -19, 5, 38);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(25, -16, 2, 3);
    ctx.fillRect(25, 0, 2, 3);
    ctx.fillRect(25, 13, 2, 3);

    for (let s = -2; s <= 2; s++) {
      const sy = s * 8;
      const tipX = 50 - Math.abs(s) * 4;
      ctx.fillStyle = '#090a0c';
      ctx.beginPath();
      ctx.moveTo(27, sy - 4.4);
      ctx.lineTo(tipX + 1.5, sy);
      ctx.lineTo(27, sy + 4.4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#868e96';
      ctx.beginPath();
      ctx.moveTo(28, sy);
      ctx.lineTo(tipX - 2, sy);
      ctx.lineTo(28, sy + 2.8);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = s === 0 ? '#ffd43b' : '#dee2e6';
      ctx.beginPath();
      ctx.moveTo(28, sy - 2.8);
      ctx.lineTo(tipX - 2, sy);
      ctx.lineTo(28, sy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(29, sy - 1.5, Math.max(4, (tipX - 31) * 0.55), 1.4);
    }
    ctx.restore();
  }

  // Máy cưa 12 răng vát cạnh kép hai bên hông xe với khe tản nhiệt & đinh tán tâm
  if (equippedAttachments.chainsaw) {
    for (const side of [-1, 1]) {
      ctx.save();
      const perp = aimAngle + side * (Math.PI / 2);
      const sx = Math.cos(perp) * 35;
      const sy = Math.sin(perp) * 35;
      ctx.translate(sx, sy);
      ctx.rotate(angle * 4.8 * side);

      // 12-tooth serrated outer bevel
      for (let t = 0; t < 12; t++) {
        const ta = (t * Math.PI * 2) / 12;
        ctx.fillStyle = '#090b0a';
        ctx.beginPath();
        ctx.moveTo(Math.cos(ta) * 10, Math.sin(ta) * 10);
        ctx.lineTo(Math.cos(ta + 0.12) * 18.2, Math.sin(ta + 0.12) * 18.2);
        ctx.lineTo(Math.cos(ta + 0.28) * 10, Math.sin(ta + 0.28) * 10);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = t % 2 === 0 ? '#f8f9fa' : '#ff6b6b';
        ctx.beginPath();
        ctx.moveTo(Math.cos(ta + 0.03) * 10.6, Math.sin(ta + 0.03) * 10.6);
        ctx.lineTo(Math.cos(ta + 0.12) * 16.8, Math.sin(ta + 0.12) * 16.8);
        ctx.lineTo(Math.cos(ta + 0.24) * 10.6, Math.sin(ta + 0.24) * 10.6);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = '#090b0a';
      ctx.beginPath();
      ctx.arc(0, 0, 12.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#343a40';
      ctx.beginPath();
      ctx.arc(0, 0, 10.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ced4da';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 7.8, 0, Math.PI * 2);
      ctx.stroke();

      // Cooling vent slots & center hub rivets
      ctx.fillStyle = '#090b0a';
      for (let v = 0; v < 4; v++) {
        const va = (v * Math.PI) / 2;
        ctx.fillRect(Math.cos(va) * 5.8 - 1.2, Math.sin(va) * 5.8 - 1.2, 2.4, 2.4);
      }
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1.5, -1.5, 3, 3);
      ctx.restore();
    }
  }

  // Tứ lưỡi liềm xoay 360 độ với sống kim loại & lưỡi quang năng sắc nét
  if (equippedAttachments.spinning_scythes) {
    for (let i = 0; i < 4; i++) {
      const a = angle * 2.2 + (i * Math.PI) / 2;
      const sx = Math.cos(a) * 55;
      const sy = Math.sin(a) * 55;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = '#0b0d0c';
      ctx.beginPath();
      ctx.arc(0, 0, 15.2, -0.45, Math.PI * 0.8);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#00f0ff';
      ctx.beginPath();
      ctx.arc(0, 0, 12.6, -0.38, Math.PI * 0.74);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#495057';
      ctx.beginPath();
      ctx.arc(0, 0, 6.2, -0.3, Math.PI * 0.6);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 12.6, -0.34, Math.PI * 0.68);
      ctx.stroke();
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(-2, -2, 4, 4);
      ctx.restore();
    }
  }

  ctx.restore();
}

/**
 * Vẽ Rương Cổ Bám Đầy Rong Rêu trên chiến trường
 */
export function drawMossyChestSprite(ctx: CanvasRenderingContext2D, x: number, y: number, phase: number) {
  const bob = Math.sin(phase * 3.2) * 3;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bob));

  // Ancient emerald-gold aura
  const pulse = 0.25 + 0.15 * Math.sin(phase * 4);
  ctx.fillStyle = `rgba(32, 201, 151, ${pulse.toFixed(2)})`;
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.fill();

  // Chest body
  ctx.fillStyle = '#0b0d0c';
  ctx.fillRect(-18, -14, 36, 26);
  ctx.fillStyle = '#5c3d22';
  ctx.fillRect(-16, -12, 32, 22);
  ctx.fillStyle = '#7c532e';
  ctx.fillRect(-16, -12, 32, 8);

  // Gold straps & lock
  ctx.fillStyle = '#d99b26';
  ctx.fillRect(-11, -12, 4, 22);
  ctx.fillRect(7, -12, 4, 22);
  ctx.fillRect(-16, -5, 32, 3);
  ctx.fillStyle = '#ffe066';
  ctx.fillRect(-3, -6, 6, 8);

  // Lush pixel moss patches draped over the chest
  ctx.fillStyle = '#2b8a3e';
  ctx.fillRect(-17, -14, 12, 6);
  ctx.fillRect(-15, -8, 6, 7);
  ctx.fillRect(4, -14, 13, 5);
  ctx.fillRect(9, -9, 7, 8);
  ctx.fillRect(-16, 6, 14, 6);
  ctx.fillStyle = '#51cf66';
  ctx.fillRect(-15, -13, 8, 3);
  ctx.fillRect(6, -13, 8, 2);
  ctx.fillRect(-12, 7, 6, 3);

  ctx.restore();
}

export function drawDiamondPickup(ctx: CanvasRenderingContext2D, x: number, y: number, phase: number) {
  const bob = Math.sin(phase * 4.2) * 3;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bob));

  const pulse = 0.28 + 0.16 * Math.sin(phase * 5);
  ctx.fillStyle = `rgba(0, 240, 255, ${pulse.toFixed(2)})`;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#090b10';
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(12, -3);
  ctx.lineTo(0, 13);
  ctx.lineTo(-12, -3);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#22b8cf';
  ctx.beginPath();
  ctx.moveTo(0, -10.5);
  ctx.lineTo(9.5, -3);
  ctx.lineTo(0, 10.5);
  ctx.lineTo(-9.5, -3);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#99e9f2';
  ctx.beginPath();
  ctx.moveTo(0, -10.5);
  ctx.lineTo(5.5, -3);
  ctx.lineTo(0, 3);
  ctx.lineTo(-5.5, -3);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-2, -6, 3, 3);
  ctx.restore();
}

export function drawGachaKeyPickup(ctx: CanvasRenderingContext2D, x: number, y: number, phase: number) {
  const bob = Math.sin(phase * 4) * 3;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bob));

  ctx.fillStyle = 'rgba(255, 212, 59, 0.3)';
  ctx.beginPath();
  ctx.arc(0, 0, 19, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#090b0a';
  ctx.beginPath();
  ctx.arc(-5, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(0, -3, 14, 6);
  ctx.fillRect(7, 2, 3, 5);
  ctx.fillRect(11, 2, 3, 4);

  ctx.fillStyle = '#ffd43b';
  ctx.beginPath();
  ctx.arc(-5, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#090b0a';
  ctx.beginPath();
  ctx.arc(-5, 0, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd43b';
  ctx.fillRect(-1, -1.5, 13, 3);
  ctx.fillRect(8, 1.5, 2, 4);
  ctx.fillRect(11.5, 1.5, 2, 3);
  ctx.restore();
}

/**
 * Vẽ Bia Mộ Hình Chữ Nhật Đầu Bo Tròn Khắc Chữ RIP In Hoa To Rơi Xuống Chỗ Chết
 */
export function drawTombstone(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dropY: number,
  landed: boolean,
  crackSeed: number
) {
  ctx.save();

  // Shadow underneath shrinks/darkens as tombstone slams onto the ground
  const dropProgress = Math.max(0, Math.min(1, 1 + dropY / 260));
  ctx.fillStyle = `rgba(0, 0, 0, ${(0.22 + dropProgress * 0.48).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 22 + dropProgress * 16, 8 + dropProgress * 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shattered stone impact crater & cracks on the ground once landed
  if (landed) {
    ctx.strokeStyle = '#16181c';
    ctx.lineWidth = 2.6;
    for (let c = 0; c < 7; c++) {
      const ang = ((c * Math.PI * 2) / 7) + ((crackSeed % 17) * 0.12);
      const len = 24 + ((crackSeed + c * 11) % 22);
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(ang) * 14, y + 8 + Math.sin(ang) * 6);
      ctx.lineTo(x + Math.cos(ang + 0.14) * (len * 0.6), y + 8 + Math.sin(ang + 0.14) * (len * 0.32));
      ctx.lineTo(x + Math.cos(ang) * len, y + 8 + Math.sin(ang) * (len * 0.5));
      ctx.stroke();
    }
    // Broken stone chunks around base
    for (let s = 0; s < 8; s++) {
      const sa = (s * Math.PI * 2) / 8 + 0.3;
      const sx = x + Math.cos(sa) * (24 + (s % 3) * 7);
      const sy = y + 9 + Math.sin(sa) * 10;
      ctx.fillStyle = s % 2 === 0 ? '#6c757d' : '#495057';
      ctx.strokeStyle = '#111316';
      ctx.lineWidth = 1.2;
      ctx.fillRect(sx - 3.5, sy - 2.5, 7, 5);
      ctx.strokeRect(sx - 3.5, sy - 2.5, 7, 5);
    }
  }

  ctx.translate(Math.round(x), Math.round(y + dropY));

  const slabW = 54;
  const slabH = 74;
  const archR = 27; // Smoothly rounded semicircle top on rectangular tombstone

  // Stepped stone pedestal base
  ctx.fillStyle = '#343a40';
  ctx.strokeStyle = '#090a0c';
  ctx.lineWidth = 2.6;
  ctx.fillRect(-33, 2, 66, 12);
  ctx.strokeRect(-33, 2, 66, 12);
  ctx.fillStyle = '#495057';
  ctx.fillRect(-31, 3, 62, 4);

  // Main rounded-top rectangular tombstone body
  ctx.beginPath();
  ctx.moveTo(-slabW / 2, 2);
  ctx.lineTo(-slabW / 2, -slabH + archR);
  ctx.arc(0, -slabH + archR, archR, Math.PI, 0, false);
  ctx.lineTo(slabW / 2, 2);
  ctx.closePath();

  const stoneGrad = ctx.createLinearGradient(-slabW / 2, -slabH, slabW / 2, 2);
  stoneGrad.addColorStop(0, '#868e96');
  stoneGrad.addColorStop(0.45, '#5f6770');
  stoneGrad.addColorStop(1, '#3b4148');
  ctx.fillStyle = stoneGrad;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#0b0d10';
  ctx.stroke();

  // Inner carved stone border following the rounded-top rectangle
  ctx.beginPath();
  ctx.moveTo(-slabW / 2 + 6, -3);
  ctx.lineTo(-slabW / 2 + 6, -slabH + archR);
  ctx.arc(0, -slabH + archR, archR - 6, Math.PI, 0, false);
  ctx.lineTo(slabW / 2 - 6, -3);
  ctx.closePath();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Top surface highlight bevel & weathered stone cracks
  ctx.strokeStyle = '#212529';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-18, -56);
  ctx.lineTo(-9, -49);
  ctx.lineTo(-14, -44);
  ctx.moveTo(19, -21);
  ctx.lineTo(10, -16);
  ctx.lineTo(14, -10);
  ctx.stroke();

  // Bold uppercase carved "RIP" lettering
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 22px "Press Start 2P", "Arial Black", sans-serif';
  // Recessed stone engraving shadow
  ctx.fillStyle = '#0b0c0e';
  ctx.fillText('RIP', 1.5, -34 + 1.8);
  // Bright carved stone lettering
  ctx.fillStyle = '#f1f3f5';
  ctx.fillText('RIP', 0, -34);
  ctx.strokeStyle = '#181a1d';
  ctx.lineWidth = 1.2;
  ctx.strokeText('RIP', 0, -34);

  // Subtle decorative horizontal notch below RIP
  ctx.fillStyle = '#2b3036';
  ctx.fillRect(-15, -17, 30, 3);

  ctx.restore();
}

/**
 * Vẽ 5 Miếng Giáp Xe Chung (Đầu Xe, Đuôi Xe, Bánh Xe, Gầm Xe, Thân Xe)
 * Tự động đổi màu sắc & chi tiết theo loại xe đang lái, nứt vỡ khi máu giáp < 50% và biến mất khi vỡ nát!
 */
export function drawVehicleArmorPlatesOverlay(
  ctx: CanvasRenderingContext2D,
  vehId: VehicleId,
  cx: number,
  cy: number,
  scale: number,
  facingX: number,
  dir: FacingDir,
  platesState: Partial<Record<VehicleArmorPlateSlot, VehicleArmorPlateRuntime | boolean>>,
  elapsed = 0,
  skinId = 'default'
) {
  const veh = getVehicleById(vehId);
  const vehSkin = getGearSkinById(skinId);
  const s = Math.max(1.8, scale);
  const isVert = dir === 'up' || dir === 'down';
  const outline = '#080a09';

  const baseCol = vehSkin ? vehSkin.primaryColor : veh.bodyColor;
  const trimCol = vehSkin ? vehSkin.trimColor : veh.trimColor;
  const accentCol = vehSkin ? vehSkin.glowColor : veh.badgeColor;
  const darkCol = shadeHexColor(baseCol, -0.38);
  const brightCol = shadeHexColor(baseCol, 0.34);

  const getPlateState = (slot: VehicleArmorPlateSlot) => {
    const val = platesState[slot];
    if (!val) return null;
    if (typeof val === 'boolean') return { hp: 100, maxHp: 100, cracked: false };
    if (val.broken || val.hp <= 0) return null;
    return { hp: val.hp, maxHp: val.maxHp, cracked: val.hp < val.maxHp * 0.5 };
  };

  const frontP = getPlateState('front');
  const rearP = getPlateState('rear');
  const wheelP = getPlateState('wheels');
  const underP = getPlateState('undercarriage');
  const hullP = getPlateState('hull');
  if (!frontP && !rearP && !wheelP && !underP && !hullP) return;

  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  if (!isVert && facingX < 0) ctx.scale(-1, 1);

  const drawRivets = (x: number, y: number, w: number, h: number, count: number) => {
    const rSz = Math.max(2, Math.round(s * 0.44));
    for (let i = 0; i < count; i++) {
      const rx = Math.round(x + ((i + 0.5) / count) * w);
      const ry = Math.round(y + h * 0.5 - rSz * 0.5);
      ctx.fillStyle = outline;
      ctx.fillRect(rx - 1, ry - 1, rSz + 2, rSz + 2);
      ctx.fillStyle = '#adb5bd';
      ctx.fillRect(rx, ry, rSz, rSz);
      ctx.fillStyle = '#fff9db';
      ctx.fillRect(rx, ry, Math.max(1, Math.floor(rSz * 0.55)), Math.max(1, Math.floor(rSz * 0.55)));
    }
  };

  const drawCracks = (x: number, y: number, w: number, h: number) => {
    ctx.strokeStyle = '#ff2a4b';
    ctx.lineWidth = Math.max(1.2, s * 0.38);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.25, y + 1);
    ctx.lineTo(x + w * 0.52, y + h * 0.55);
    ctx.lineTo(x + w * 0.78, y + h - 1);
    ctx.stroke();
  };

  // 1. GIÁP GẦM XE (Undercarriage Skid Armor + Steel Crossbeams & Bolts)
  if (underP) {
    const ux = -9.5 * s;
    const uy = isVert ? 5.2 * s : 4.2 * s;
    const uw = 19 * s;
    const uh = 2.8 * s;
    ctx.fillStyle = outline;
    ctx.fillRect(Math.round(ux - 1), Math.round(uy - 1), Math.round(uw + 2), Math.round(uh + 2));
    ctx.fillStyle = darkCol;
    ctx.fillRect(Math.round(ux), Math.round(uy), Math.round(uw), Math.round(uh));
    ctx.fillStyle = brightCol;
    ctx.fillRect(Math.round(ux + 0.5 * s), Math.round(uy), Math.round(uw - s), Math.max(1, Math.round(0.45 * s)));
    ctx.fillStyle = trimCol;
    for (let stripe = 0; stripe < 5; stripe++) {
      ctx.fillRect(Math.round(ux + (stripe * 3.8 + 0.6) * s), Math.round(uy + 0.5 * s), Math.round(1.9 * s), Math.round(uh - 1.0 * s));
    }
    drawRivets(ux, uy, uw, uh, 6);
    if (underP.cracked) drawCracks(ux, uy, uw, uh);
  }

  // 2. GIÁP BÁNH XE / XÍCH XE (Wheel / Track Fenders + Shock Strut Ribs)
  if (wheelP) {
    if (veh.isTank || vehId === 'inferno_drill') {
      const fx = -10.8 * s;
      const fy = isVert ? 0.5 * s : 1.4 * s;
      const fw = 21.6 * s;
      const fh = 3.3 * s;
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(fx - 1), Math.round(fy - 1), Math.round(fw + 2), Math.round(fh + 2));
      ctx.fillStyle = darkCol;
      ctx.fillRect(Math.round(fx), Math.round(fy), Math.round(fw), Math.round(fh));
      ctx.fillStyle = brightCol;
      ctx.fillRect(Math.round(fx + s), Math.round(fy + 0.35 * s), Math.round(fw - 2 * s), Math.round(1.0 * s));
      // Segmented side skirt ERA seam ribs
      ctx.fillStyle = outline;
      for (let seg = 1; seg <= 4; seg++) {
        ctx.fillRect(Math.round(fx + (seg * fw) / 5), Math.round(fy + 0.4 * s), Math.max(1, Math.round(s * 0.38)), Math.round(fh - 0.8 * s));
      }
      drawRivets(fx, fy, fw, fh, 6);
      if (wheelP.cracked) drawCracks(fx, fy, fw, fh);
    } else if (isVert) {
      for (const side of [-1, 1]) {
        const wx = side < 0 ? -9.6 * s : 6.6 * s;
        const wy = -1.5 * s;
        const ww = 3.0 * s;
        const wh = 6.8 * s;
        ctx.fillStyle = outline;
        ctx.fillRect(Math.round(wx - 1), Math.round(wy - 1), Math.round(ww + 2), Math.round(wh + 2));
        ctx.fillStyle = baseCol;
        ctx.fillRect(Math.round(wx), Math.round(wy), Math.round(ww), Math.round(wh));
        ctx.fillStyle = trimCol;
        ctx.fillRect(Math.round(wx + 0.5 * s), Math.round(wy + 0.8 * s), Math.round(ww - s), Math.round(wh - 1.6 * s));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(wx + 0.5 * s), Math.round(wy + 0.8 * s), Math.max(1, Math.round(0.45 * s)), Math.round(wh - 1.6 * s));
        if (wheelP.cracked) drawCracks(wx, wy, ww, wh);
      }
    } else {
      for (const cxW of [-6.8 * s, 6.8 * s]) {
        const wy = 2.0 * s;
        ctx.fillStyle = outline;
        ctx.beginPath();
        ctx.arc(cxW, wy + 1.5 * s, 3.7 * s, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = baseCol;
        ctx.beginPath();
        ctx.arc(cxW, wy + 1.5 * s, 3.0 * s, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = trimCol;
        ctx.fillRect(Math.round(cxW - 2.3 * s), Math.round(wy + 0.35 * s), Math.round(4.6 * s), Math.max(2, Math.round(0.95 * s)));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(cxW - 1.5 * s), Math.round(wy - 0.8 * s), Math.round(3.0 * s), Math.max(1, Math.round(0.45 * s)));
        if (wheelP.cracked) drawCracks(cxW - 2.5 * s, wy - 1.5 * s, 5 * s, 3 * s);
      }
    }
  }

  // 3. GIÁP THÂN XE (Hull Composite ERA Armor Blocks + Hex Bolts + Specular Sweep)
  if (hullP) {
    const hx = isVert ? -6.5 * s : -7.6 * s;
    const hy = isVert ? -3.4 * s : -2.6 * s;
    const hw = isVert ? 13 * s : 15.2 * s;
    const hh = isVert ? 5.6 * s : 4.4 * s;
    ctx.fillStyle = outline;
    ctx.fillRect(Math.round(hx - 1), Math.round(hy - 1), Math.round(hw + 2), Math.round(hh + 2));
    ctx.fillStyle = darkCol;
    ctx.fillRect(Math.round(hx), Math.round(hy), Math.round(hw), Math.round(hh));
    const blocks = 3;
    const bw = (hw - 2 * s) / blocks;
    const sheenIdx = Math.floor(elapsed * 2.5) % 6;
    for (let b = 0; b < blocks; b++) {
      const bx = hx + s + b * bw;
      ctx.fillStyle = b === sheenIdx ? '#ffffff' : b === 1 ? brightCol : baseCol;
      ctx.fillRect(Math.round(bx + 1), Math.round(hy + 0.45 * s), Math.round(bw - 2), Math.round(hh - 0.9 * s));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(bx + 1), Math.round(hy + 0.45 * s), Math.round(bw - 2), Math.max(1, Math.round(0.38 * s)));
      ctx.fillStyle = accentCol;
      ctx.fillRect(Math.round(bx + bw * 0.28), Math.round(hy + 1.0 * s), Math.round(bw * 0.44), Math.max(2, Math.round(0.75 * s)));
    }
    drawRivets(hx, hy, hw, hh, 6);
    if (hullP.cracked) drawCracks(hx, hy, hw, hh);
  }

  // 4. GIÁP ĐẦU XE (Front Reinforced Dozer Plow + Ramming Spikes + Hazard Chevrons)
  if (frontP) {
    if (isVert) {
      const fx = -7.8 * s;
      const fy = dir === 'down' ? 4.4 * s : -6.6 * s;
      const fw = 15.6 * s;
      const fh = 3.2 * s;
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(fx - 1), Math.round(fy - 1), Math.round(fw + 2), Math.round(fh + 2));
      ctx.fillStyle = baseCol;
      ctx.fillRect(Math.round(fx), Math.round(fy), Math.round(fw), Math.round(fh));
      ctx.fillStyle = trimCol;
      ctx.fillRect(Math.round(fx + s), Math.round(fy + 0.6 * s), Math.round(fw - 2 * s), Math.round(1.5 * s));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(fx + s), Math.round(fy + 0.55 * s), Math.round(fw - 2 * s), Math.max(1, Math.round(0.42 * s)));
      drawRivets(fx, fy, fw, fh, 5);
      if (frontP.cracked) drawCracks(fx, fy, fw, fh);
    } else {
      const fx = 9.4 * s;
      const fy = -3.8 * s;
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + 4.1 * s, fy + 2.1 * s);
      ctx.lineTo(fx + 4.7 * s, fy + 8.1 * s);
      ctx.lineTo(fx, fy + 8.9 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = baseCol;
      ctx.beginPath();
      ctx.moveTo(fx + 0.5 * s, fy + 0.7 * s);
      ctx.lineTo(fx + 3.4 * s, fy + 2.3 * s);
      ctx.lineTo(fx + 3.8 * s, fy + 7.5 * s);
      ctx.lineTo(fx + 0.5 * s, fy + 8.2 * s);
      ctx.closePath();
      ctx.fill();
      // Specular bevel edge + hazard warning chevrons
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(fx + 0.7 * s), Math.round(fy + 1.1 * s), Math.max(1, Math.round(0.55 * s)), Math.round(6.2 * s));
      ctx.fillStyle = trimCol;
      ctx.fillRect(Math.round(fx + 1.1 * s), Math.round(fy + 2.4 * s), Math.max(2, Math.round(1.3 * s)), Math.round(4.4 * s));
      ctx.fillStyle = accentCol;
      ctx.fillRect(Math.round(fx + 2.7 * s), Math.round(fy + 3.8 * s), Math.max(2, Math.round(1.0 * s)), Math.round(1.8 * s));
      if (frontP.cracked) drawCracks(fx, fy, 4.2 * s, 8.2 * s);
    }
  }

  // 5. GIÁP ĐUÔI XE (Rear Thruster Shield & Heat-Sink Louvers)
  if (rearP) {
    if (isVert) {
      const rx = -6.8 * s;
      const ry = dir === 'up' ? 4.4 * s : -6.6 * s;
      const rw = 13.6 * s;
      const rh = 2.8 * s;
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(rx - 1), Math.round(ry - 1), Math.round(rw + 2), Math.round(rh + 2));
      ctx.fillStyle = darkCol;
      ctx.fillRect(Math.round(rx), Math.round(ry), Math.round(rw), Math.round(rh));
      ctx.fillStyle = accentCol;
      ctx.fillRect(Math.round(rx + 1.2 * s), Math.round(ry + 0.65 * s), Math.round(rw - 2.4 * s), Math.round(1.15 * s));
      drawRivets(rx, ry, rw, rh, 4);
      if (rearP.cracked) drawCracks(rx, ry, rw, rh);
    } else {
      const rx = -12.7 * s;
      const ry = -3.4 * s;
      const rw = 3.3 * s;
      const rh = 7.4 * s;
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(rx - 1), Math.round(ry - 1), Math.round(rw + 2), Math.round(rh + 2));
      ctx.fillStyle = darkCol;
      ctx.fillRect(Math.round(rx), Math.round(ry), Math.round(rw), Math.round(rh));
      ctx.fillStyle = trimCol;
      ctx.fillRect(Math.round(rx + 0.5 * s), Math.round(ry + 0.6 * s), Math.round(rw - s), Math.round(2.4 * s));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(rx + 0.5 * s), Math.round(ry + 0.6 * s), Math.round(rw - s), Math.max(1, Math.round(0.45 * s)));
      ctx.fillStyle = Math.sin(elapsed * 8) > 0 ? accentCol : '#ff6b6b';
      ctx.fillRect(Math.round(rx + 0.6 * s), Math.round(ry + 4.2 * s), Math.round(rw - 1.2 * s), Math.round(1.6 * s));
      if (rearP.cracked) drawCracks(rx, ry, rw, rh);
    }
  }

  ctx.restore();
}

/**
 * Vẽ các địa hình đặc biệt & bẫy môi trường (Hố nước băng, Tuyết dày, Ngọn lửa, Đền Buff Boss)
 */
export function drawBiomeTerrainFeature(
  ctx: CanvasRenderingContext2D,
  feat: BiomeTerrainFeature,
  elapsed: number
) {
  ctx.save();
  ctx.translate(Math.round(feat.x), Math.round(feat.y));

  if (feat.kind === 'ice_water_pit') {
    const r = feat.radius;
    // Outer jagged ice rim
    ctx.fillStyle = '#a5d8ff';
    ctx.beginPath();
    ctx.ellipse(0, 0, r + 8, (r + 8) * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e7f5ff';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Deep freezing water chasm
    ctx.fillStyle = '#072442';
    ctx.beginPath();
    ctx.ellipse(0, 2, r, r * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0b3d6e';
    ctx.beginPath();
    ctx.ellipse(0, 4, r * 0.82, r * 0.54, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rippling water rings & floating ice cubes
    const rip = (elapsed * 1.4 + feat.id) % 1;
    ctx.strokeStyle = `rgba(116, 192, 252, ${(1 - rip) * 0.65})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 2, r * (0.3 + rip * 0.55), r * 0.64 * (0.3 + rip * 0.55), 0, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 3; i++) {
      const a = elapsed * 0.8 + i * 2.1;
      const ix = Math.cos(a) * r * 0.45;
      const iy = Math.sin(a) * r * 0.25;
      ctx.fillStyle = '#e7f5ff';
      ctx.fillRect(ix - 5, iy - 4, 10, 7);
      ctx.fillStyle = '#74c0fc';
      ctx.fillRect(ix - 3, iy - 2, 6, 3);
    }
  } else if (feat.kind === 'deep_snow') {
    const r = feat.radius;
    ctx.fillStyle = 'rgba(186, 230, 253, 0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 0, r + 6, (r + 6) * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.ellipse(-8, -4, r * 0.76, r * 0.58, 0, 0, Math.PI * 2);
    ctx.ellipse(14, 6, r * 0.68, r * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-4, -8, r * 0.55, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Frost warning crystals
    for (let i = 0; i < 5; i++) {
      const ca = elapsed * 1.6 + (i * Math.PI * 2) / 5;
      const cx = Math.cos(ca) * r * 0.55;
      const cy = Math.sin(ca) * r * 0.35;
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(cx - 2, cy - 5, 4, 10);
      ctx.fillRect(cx - 5, cy - 2, 10, 4);
    }
  } else if (feat.kind === 'flame_zone') {
    const r = feat.radius;
    ctx.fillStyle = 'rgba(255, 68, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 146, 43, 0.75)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    for (let f = 0; f < 6; f++) {
      const fa = (f * Math.PI * 2) / 6 + feat.id;
      const fx = Math.cos(fa) * r * 0.52;
      const fy = Math.sin(fa) * r * 0.36;
      const fh = 14 + Math.sin(elapsed * 12 + f * 1.8) * 6;
      ctx.fillStyle = '#e03131';
      ctx.beginPath();
      ctx.moveTo(fx - 7, fy + 4);
      ctx.lineTo(fx, fy - fh);
      ctx.lineTo(fx + 7, fy + 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.moveTo(fx - 4, fy + 4);
      ctx.lineTo(fx, fy - fh * 0.65);
      ctx.lineTo(fx + 4, fy + 4);
      ctx.closePath();
      ctx.fill();
    }
  } else if (
    feat.kind === 'boss_buff_heal' ||
    feat.kind === 'boss_buff_speed' ||
    feat.kind === 'boss_buff_dmg'
  ) {
    const r = feat.radius;
    const isHeal = feat.kind === 'boss_buff_heal';
    const isSpeed = feat.kind === 'boss_buff_speed';
    const mainCol = isHeal ? '#40c057' : isSpeed ? '#22b8cf' : '#ff2a4b';
    const lightCol = isHeal ? '#b2f2bb' : isSpeed ? '#99e9f2' : '#ffd43b';

    // Sacred Boss Shrine Ring
    ctx.fillStyle = isHeal
      ? 'rgba(64, 192, 87, 0.16)'
      : isSpeed
      ? 'rgba(34, 184, 207, 0.16)'
      : 'rgba(255, 42, 75, 0.16)';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(elapsed * (isSpeed ? 3.5 : 1.4));
    ctx.strokeStyle = mainCol;
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Central Boss Shrine Obelisk
    const hover = Math.sin(elapsed * 4 + feat.id) * 4;
    ctx.fillStyle = '#090b0a';
    ctx.fillRect(-13, -32 + hover, 26, 38);
    ctx.fillStyle = '#212529';
    ctx.fillRect(-10, -29 + hover, 20, 32);
    ctx.fillStyle = mainCol;
    ctx.fillRect(-7, -25 + hover, 14, 16);
    ctx.fillStyle = lightCol;
    if (isHeal) {
      ctx.fillRect(-2, -23 + hover, 4, 12);
      ctx.fillRect(-6, -19 + hover, 12, 4);
    } else if (isSpeed) {
      ctx.fillRect(-5, -21 + hover, 10, 3);
      ctx.fillRect(-2, -16 + hover, 8, 3);
    } else {
      ctx.fillRect(-2, -24 + hover, 4, 14);
      ctx.fillRect(-5, -15 + hover, 10, 3);
    }
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = lightCol;
    ctx.fillText(
      isHeal ? '⛩️ HỒI MÁU BOSS' : isSpeed ? '⚡ TỐC ĐỘ BOSS' : '🔥 SÁT THƯƠNG BOSS',
      0,
      20
    );
  }

  ctx.restore();
}

/**
 * Vẽ Bức Tường Đất Đá Khổng Lồ Trồi Lên Từ Mặt Đất (Chỉ phá vỡ được khi bị bắn!)
 */
export function drawEarthWall(ctx: CanvasRenderingContext2D, wall: EarthWallEntity, elapsed: number) {
  ctx.save();
  ctx.translate(Math.round(wall.x), Math.round(wall.y));
  const rise = Math.min(1, (wall.maxLife - wall.life) / 0.22);
  const w = wall.width;
  const h = wall.height * rise;
  const hpRatio = Math.max(0, Math.min(1, wall.hp / wall.maxHp));

  // Ground dust & fracture shadow
  ctx.fillStyle = 'rgba(14, 10, 8, 0.58)';
  ctx.beginPath();
  ctx.ellipse(0, 6, w * 0.62, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Jagged massive rock slab body
  ctx.fillStyle = '#090807';
  ctx.beginPath();
  ctx.moveTo(-w * 0.54, 4);
  ctx.lineTo(-w * 0.44, -h * 0.86);
  ctx.lineTo(-w * 0.14, -h);
  ctx.lineTo(w * 0.22, -h * 0.94);
  ctx.lineTo(w * 0.52, -h * 0.72);
  ctx.lineTo(w * 0.56, 4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#5c4738';
  ctx.beginPath();
  ctx.moveTo(-w * 0.48, 2);
  ctx.lineTo(-w * 0.39, -h * 0.82);
  ctx.lineTo(-w * 0.12, -h * 0.95);
  ctx.lineTo(w * 0.2, -h * 0.89);
  ctx.lineTo(w * 0.46, -h * 0.68);
  ctx.lineTo(w * 0.5, 2);
  ctx.closePath();
  ctx.fill();

  // Lit basalt facet + glowing earth runes
  ctx.fillStyle = '#8d6e5a';
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, 0);
  ctx.lineTo(-w * 0.35, -h * 0.78);
  ctx.lineTo(-w * 0.1, -h * 0.9);
  ctx.lineTo(-w * 0.04, 0);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = wall.color || '#ffd43b';
  ctx.globalAlpha = 0.68 + Math.sin(elapsed * 5 + wall.id) * 0.25;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-w * 0.16, -h * 0.25);
  ctx.lineTo(0, -h * 0.62);
  ctx.lineTo(w * 0.18, -h * 0.32);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Damage cracks as wall takes enemy fire
  if (hpRatio < 0.75) {
    ctx.strokeStyle = '#181412';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-w * 0.25, -h * 0.7);
    ctx.lineTo(-w * 0.05, -h * 0.4);
    ctx.lineTo(-w * 0.2, -h * 0.15);
    if (hpRatio < 0.4) {
      ctx.moveTo(w * 0.24, -h * 0.65);
      ctx.lineTo(w * 0.08, -h * 0.3);
      ctx.lineTo(w * 0.26, -h * 0.05);
    }
    ctx.stroke();
  }

  // Wall HP Bar
  ctx.fillStyle = '#0b0d0c';
  ctx.fillRect(-w * 0.4, -h - 12, w * 0.8, 6);
  ctx.fillStyle = hpRatio > 0.45 ? '#ffd43b' : '#ff4d4f';
  ctx.fillRect(-w * 0.4 + 1, -h - 11, Math.max(0, (w * 0.8 - 2) * hpRatio), 4);

  ctx.restore();
}

/**
 * Vẽ Xúc Tu Hư Không / Địa Chất Phóng Ra Từ Cơ Thể Nhân Vật Đâm Thẳng Vào Kẻ Địch!
 */
export function drawTentacleStrike(ctx: CanvasRenderingContext2D, t: TentacleStrikeEntity, elapsed: number) {
  const progress = Math.min(1, Math.max(0, 1 - t.life / Math.max(0.01, t.maxLife)));
  const reach = progress < 0.35 ? progress / 0.35 : progress > 0.75 ? (1 - progress) / 0.25 : 1;
  const dx = t.targetX - t.x;
  const dy = t.targetY - t.y;
  const tx = t.x + dx * reach;
  const ty = t.y + dy * reach;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const wave = Math.sin(elapsed * 22 + t.id) * 18 * reach;

  ctx.save();
  // Outer dark outline
  ctx.strokeStyle = '#07040a';
  ctx.lineWidth = (t.width || 14) * (0.4 + 0.6 * reach);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(t.x, t.y);
  ctx.quadraticCurveTo(
    (t.x + tx) * 0.5 + nx * wave,
    (t.y + ty) * 0.5 + ny * wave,
    tx,
    ty
  );
  ctx.stroke();

  // Inner abyssal tentacle body
  ctx.strokeStyle = t.color || '#9c36b5';
  ctx.lineWidth = ((t.width || 14) * 0.65) * (0.4 + 0.6 * reach);
  ctx.stroke();

  // Glowing core vein + suction spikes
  ctx.strokeStyle = t.coreColor || '#ff1e3c';
  ctx.lineWidth = 3;
  ctx.stroke();

  for (let s = 1; s <= 4; s++) {
    const u = s / 5;
    const sx = (1 - u) * (1 - u) * t.x + 2 * (1 - u) * u * ((t.x + tx) * 0.5 + nx * wave) + u * u * tx;
    const sy = (1 - u) * (1 - u) * t.y + 2 * (1 - u) * u * ((t.y + ty) * 0.5 + ny * wave) + u * u * ty;
    ctx.fillStyle = '#ff8787';
    ctx.beginPath();
    ctx.arc(sx, sy, 3.2 * reach, 0, Math.PI * 2);
    ctx.fill();
  }

  // Razor spear tip
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath();
  ctx.arc(tx, ty, 5.5 * reach, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export interface DrawPetOptions {
  wingId?: string;
  shieldId?: ShieldId | 'none';
  gunId?: GunId | 'none';
  secondaryGunId?: GunId | 'none';
  armorId?: BossArmorId;
  aimAngle?: number;
  attAngle?: number;
  activeAttachments?: string[];
  hitFlash?: number;
  shieldFlash?: number;
  armorPiecesCount?: number;
}

/**
 * Crisp retro pixel-art renderer for Mini-Vehicle & Flying Pets with live equipped Wing, Armor, Shield, Gun, and spinning Attachments.
 */
export function drawPetSprite(
  ctx: CanvasRenderingContext2D,
  petId: PetId,
  cx: number,
  cy: number,
  scale: number,
  animTime: number,
  facingX = 1,
  opts: DrawPetOptions = {}
) {
  const pet = getPetById(petId);
  if (!pet) return;
  const s = Math.max(1.2, scale);
  const px = (v: number) => Math.round(v * s);
  const outline = '#080a0b';
  const isVehicle = pet.kind === 'vehicle';
  const isAbyss = pet.id === 'abyss_rover';
  const hoverOff = isVehicle ? Math.sin(animTime * 14) * s * 0.45 : Math.sin(animTime * 5.2) * s * 2.2;
  const yCenter = cy + hoverOff;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Ground Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + (isVehicle ? 8.5 * s : 13.5 * s), 10.5 * s, 4.0 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Boss Armor / Armor Pieces Aura Ring underneath Pet
  if ((opts.armorId && opts.armorId !== 'none') || (opts.armorPiecesCount || 0) > 0) {
    const auraCol = isAbyss ? '#ff1833' : opts.armorId && opts.armorId !== 'none' ? '#ffd43b' : pet.glowColor;
    ctx.save();
    ctx.strokeStyle = auraCol;
    ctx.globalAlpha = 0.55 + Math.sin(animTime * 6) * 0.2;
    ctx.lineWidth = Math.max(1.5, s * 0.8);
    ctx.beginPath();
    ctx.ellipse(cx, cy + (isVehicle ? 7 * s : 11 * s), 12.5 * s, 5.2 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Equipped Wing behind Pet (if not abyss pure black-red override)
  if (opts.wingId && opts.wingId !== 'none') {
    drawEquippedWingSprite(ctx, opts.wingId, cx, yCenter - 2 * s, s * 0.46, animTime, facingX);
  }

  // Active Spinning Attachments (chainsaw, barbed_wire, ram_spikes, tesla_grid, spinning_scythes)
  const atts = opts.activeAttachments || [];
  if (atts.length > 0) {
    const attAngle = opts.attAngle ?? animTime * 4.5;
    const orbitR = 13.5 * s;
    for (let i = 0; i < atts.length; i++) {
      const aId = atts[i];
      const ang = attAngle + (i * Math.PI * 2) / atts.length;
      const ax = Math.round(cx + Math.cos(ang) * orbitR);
      const ay = Math.round(yCenter + Math.sin(ang) * (orbitR * 0.72));
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(animTime * 11 + i);
      if (aId === 'chainsaw') {
        ctx.fillStyle = outline;
        ctx.fillRect(px(-2.2), px(-1.4), px(4.4), px(2.8));
        ctx.fillStyle = '#ff922b';
        ctx.fillRect(px(-1.7), px(-0.9), px(3.4), px(1.8));
        ctx.fillStyle = '#dee2e6';
        ctx.fillRect(px(1.2), px(-1.1), px(1.6), px(2.2));
      } else if (aId === 'spinning_scythes') {
        ctx.fillStyle = outline;
        ctx.fillRect(px(-2.6), px(-0.7), px(5.2), px(1.4));
        ctx.fillStyle = '#e599f7';
        ctx.fillRect(px(-2.2), px(-0.45), px(4.4), px(0.9));
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(px(-0.6), px(-0.6), px(1.2), px(1.2));
      } else if (aId === 'tesla_grid') {
        ctx.fillStyle = '#339af0';
        ctx.fillRect(px(-1.4), px(-1.4), px(2.8), px(2.8));
        ctx.fillStyle = '#e7f5ff';
        ctx.fillRect(px(-0.7), px(-0.7), px(1.4), px(1.4));
      } else {
        // ram_spikes / barbed_wire
        ctx.fillStyle = outline;
        ctx.fillRect(px(-1.8), px(-1.8), px(3.6), px(3.6));
        ctx.fillStyle = aId === 'barbed_wire' ? '#ff6b6b' : '#ced4da';
        ctx.fillRect(px(-1.2), px(-0.5), px(2.4), px(1.0));
        ctx.fillRect(px(-0.5), px(-1.2), px(1.0), px(2.4));
      }
      ctx.restore();
    }
  }

  // Pet Body (Flipped horizontally by facingX)
  ctx.save();
  ctx.translate(Math.round(cx), Math.round(yCenter));
  if (facingX < 0) ctx.scale(-1, 1);

  if (isVehicle) {
    // 1. Mini-Vehicle Treads / Wheels
    const wheelBob = Math.floor(animTime * 16) % 2;
    ctx.fillStyle = outline;
    if (pet.id === 'mini_tank' || isAbyss) {
      // Heavy tracked treads
      ctx.fillRect(px(-9), px(2.5), px(18), px(5.5));
      ctx.fillStyle = isAbyss ? '#1a060a' : '#2b3035';
      ctx.fillRect(px(-8), px(3.5), px(16), px(3.5));
      for (let w = -6; w <= 6; w += 4) {
        ctx.fillStyle = isAbyss ? '#ff1833' : '#adb5bd';
        ctx.fillRect(px(w - 0.8), px(4.2 + wheelBob * 0.4), px(1.8), px(1.8));
      }
    } else {
      // Chunky buggy tires
      for (const wx of [-6.5, 4.5]) {
        ctx.fillStyle = outline;
        ctx.fillRect(px(wx - 2.2), px(3.0), px(4.6), px(4.6));
        ctx.fillStyle = '#343a40';
        ctx.fillRect(px(wx - 1.5), px(3.6), px(3.2), px(3.2));
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(px(wx - 0.6), px(4.5 + wheelBob * 0.3), px(1.4), px(1.4));
      }
    }

    // 2. Chassis Hull with Crisp Pixel Bevel
    ctx.fillStyle = outline;
    ctx.fillRect(px(-9.2), px(-3.5), px(18.4), px(7.4));
    ctx.fillStyle = pet.primaryColor;
    ctx.fillRect(px(-8.2), px(-2.6), px(16.4), px(5.6));
    // Lower shadow band
    ctx.fillStyle = pet.secondaryColor;
    ctx.fillRect(px(-8.2), px(1.0), px(16.4), px(2.0));
    // Top trim highlight strip
    ctx.fillStyle = pet.trimColor;
    ctx.fillRect(px(-7.4), px(-2.6), px(14.8), px(1.3));

    // 3. Cute Armored Cabin / Dome
    ctx.fillStyle = outline;
    ctx.fillRect(px(-5.2), px(-7.8), px(10.6), px(5.2));
    ctx.fillStyle = pet.primaryColor;
    ctx.fillRect(px(-4.2), px(-6.9), px(8.6), px(3.8));
    ctx.fillStyle = pet.trimColor;
    ctx.fillRect(px(-3.6), px(-6.9), px(7.2), px(1.1));

    // Front Bumper Spike / Headlight
    if (isAbyss) {
      ctx.fillStyle = '#ff1833';
      ctx.fillRect(px(8.2), px(-1.4), px(2.6), px(1.4));
      ctx.fillRect(px(8.6), px(0.8), px(2.2), px(1.2));
      // Crimson Devil Horns on roof
      ctx.fillStyle = '#ff1833';
      ctx.fillRect(px(-3.2), px(-10.2), px(1.6), px(2.6));
      ctx.fillRect(px(2.0), px(-10.2), px(1.6), px(2.6));
    } else {
      ctx.fillStyle = '#fff3bf';
      ctx.fillRect(px(7.4), px(-1.2), px(2.2), px(2.0));
    }

    // Classic simple retro pixel eyes on front windshield
    ctx.fillStyle = isAbyss ? '#ff1833' : '#0b0e14';
    ctx.fillRect(px(-0.8), px(-5.5), px(2.0), px(2.0));
    ctx.fillRect(px(2.2), px(-5.5), px(2.0), px(2.0));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px(-0.8), px(-5.5), px(0.9), px(0.9));
    ctx.fillRect(px(2.2), px(-5.5), px(0.9), px(0.9));
  } else {
    // FLYING PET (Drone / Frost Wisp / Solar Phoenix)
    const wingFlap = Math.sin(animTime * 15) * 2.2;
    // Thruster / Wing Blades
    ctx.fillStyle = outline;
    ctx.fillRect(px(-10.5), px(-3.0 + wingFlap * 0.5), px(5.6), px(3.8));
    ctx.fillRect(px(5.0), px(-3.0 - wingFlap * 0.5), px(5.6), px(3.8));
    ctx.fillStyle = pet.trimColor;
    ctx.fillRect(px(-9.8), px(-2.2 + wingFlap * 0.5), px(4.4), px(2.2));
    ctx.fillRect(px(5.5), px(-2.2 - wingFlap * 0.5), px(4.4), px(2.2));

    // Bottom Hover Jet Flame
    const jetH = 2.6 + (Math.sin(animTime * 28) > 0 ? 1.5 : 0);
    ctx.fillStyle = pet.glowColor;
    ctx.fillRect(px(-2.2), px(5.4), px(4.4), px(jetH));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px(-1.1), px(5.4), px(2.2), px(jetH * 0.6));

    // Armored Core Sphere/Cube
    ctx.fillStyle = outline;
    ctx.fillRect(px(-6.4), px(-6.4), px(12.8), px(12.2));
    ctx.fillStyle = pet.primaryColor;
    ctx.fillRect(px(-5.4), px(-5.4), px(10.8), px(10.2));
    ctx.fillStyle = pet.secondaryColor;
    ctx.fillRect(px(-5.4), px(1.8), px(10.8), px(3.0));
    ctx.fillStyle = pet.trimColor;
    ctx.fillRect(px(-4.4), px(-5.4), px(8.8), px(1.6));

    // Phoenix Crest / Drone Antenna
    if (pet.id === 'solar_phoenix') {
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(px(-1.6), px(-9.5), px(3.2), px(3.2));
      ctx.fillStyle = '#ff6b00';
      ctx.fillRect(px(-3.6), px(-8.4), px(1.8), px(2.4));
      ctx.fillRect(px(1.8), px(-8.4), px(1.8), px(2.4));
    } else {
      ctx.fillStyle = pet.trimColor;
      ctx.fillRect(px(-0.8), px(-9.0), px(1.6), px(2.8));
      ctx.fillStyle = pet.glowColor;
      ctx.fillRect(px(-1.4), px(-10.2), px(2.8), px(1.6));
    }

    // Classic simple retro pixel eyes
    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(px(-3.0), px(-2.0), px(2.2), px(2.2));
    ctx.fillRect(px(1.0), px(-2.0), px(2.2), px(2.2));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px(-3.0), px(-2.0), px(1.0), px(1.0));
    ctx.fillRect(px(1.0), px(-2.0), px(1.0), px(1.0));
  }

  // Hit Flash Overlay
  if ((opts.hitFlash || 0) > 0) {
    ctx.globalAlpha = Math.min(0.8, (opts.hitFlash || 0) * 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px(-8.5), px(-7.5), px(17), px(14));
  }
  ctx.restore();

  // Equipped Gun Barrel on Pet Roof/Side (aims along aimAngle!)
  if (opts.gunId && opts.gunId !== 'none') {
    const gAngle = opts.aimAngle ?? (facingX < 0 ? Math.PI : 0);
    ctx.save();
    ctx.translate(cx, yCenter - (isVehicle ? 4.5 * s : 1.0 * s));
    ctx.rotate(gAngle);
    ctx.fillStyle = outline;
    ctx.fillRect(px(-1), px(-2.0), px(10.5), px(4.0));
    ctx.fillStyle = '#495057';
    ctx.fillRect(px(0), px(-1.2), px(8.8), px(2.4));
    ctx.fillStyle = pet.glowColor;
    ctx.fillRect(px(6.5), px(-1.4), px(2.6), px(2.8));
    ctx.restore();
  }

  // Equipped Shield Sprite floating in front of Pet
  if (opts.shieldId && opts.shieldId !== 'none') {
    const sh = getShieldById(opts.shieldId);
    const shX = cx + facingX * 10.5 * s;
    const shY = yCenter - 0.5 * s;
    if (sh) {
      drawShieldSprite(ctx, sh.id, shX, shY, s * 0.42, animTime, 0, 'default');
    }
    if ((opts.shieldFlash || 0) > 0) {
      ctx.save();
      ctx.strokeStyle = '#74c0fc';
      ctx.globalAlpha = Math.min(0.9, (opts.shieldFlash || 0) * 4);
      ctx.lineWidth = Math.max(2, s * 0.9);
      ctx.beginPath();
      ctx.arc(cx, yCenter, 13.5 * s, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();
}





