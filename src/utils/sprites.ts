import { getVehicleById } from '../data/gameData';
import { BossVariant, EnemyEntity, FacingDir, GunId, HeroId, SpikeWallEntity, VehicleId } from '../types/game';

function hash2D(x: number, y: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/**
 * Vẽ nền bản đồ pixel-art trong không gian thế giới (world-space) theo ô nguyên
 */
export function drawWorldBackground(
  ctx: CanvasRenderingContext2D,
  camPlayerX: number,
  camPlayerY: number,
  viewW: number,
  viewH: number,
  elapsed: number,
  wave: number
) {
  const TILE = 64;

  ctx.fillStyle = '#4c7f47';
  ctx.fillRect(0, 0, viewW, viewH);

  const camOffsetX = Math.round(viewW / 2 - camPlayerX);
  const camOffsetY = Math.round(viewH / 2 - camPlayerY);

  const startCol = Math.floor((camPlayerX - viewW / 2) / TILE) - 1;
  const endCol = Math.ceil((camPlayerX + viewW / 2) / TILE) + 1;
  const startRow = Math.floor((camPlayerY - viewH / 2) / TILE) - 1;
  const endRow = Math.ceil((camPlayerY + viewH / 2) / TILE) + 1;

  ctx.save();
  ctx.translate(camOffsetX, camOffsetY);

  const blightFactor = Math.min(0.28, Math.max(0, (wave - 3) * 0.04));

  for (let col = startCol; col <= endCol; col++) {
    for (let row = startRow; row <= endRow; row++) {
      const tx = col * TILE;
      const ty = row * TILE;
      const r1 = hash2D(col, row);
      const r2 = hash2D(col + 17, row - 31);

      const waveOffsetX = Math.round(Math.sin(row * 0.28) * 1.4);
      const waveOffsetY = Math.round(Math.cos(col * 0.25) * 1.4);
      const isRoadH = Math.abs((((row + waveOffsetY) % 11) + 11) % 11 - 5) === 0;
      const isRoadV = Math.abs((((col + waveOffsetX) % 13) + 13) % 13 - 6) === 0;
      const isRoad = isRoadH || isRoadV;

      if (isRoad) {
        ctx.fillStyle = r1 > 0.5 ? '#6d6253' : '#655a4c';
        ctx.fillRect(tx, ty, TILE, TILE);
        ctx.fillStyle = '#53493d';
        ctx.fillRect(tx, ty, TILE, 3);
        ctx.fillRect(tx, ty + TILE - 3, TILE, 3);

        if (r2 > 0.28) {
          ctx.fillStyle = '#7e7363';
          ctx.fillRect(tx + 8, ty + 10, 22, 16);
          ctx.fillRect(tx + 34, ty + 34, 20, 18);
          ctx.fillStyle = '#8e8270';
          ctx.fillRect(tx + 10, ty + 12, 18, 3);
          ctx.fillRect(tx + 36, ty + 36, 16, 3);
        } else {
          ctx.fillStyle = '#4a4237';
          ctx.fillRect(tx + 20, ty + 24, 14, 3);
          ctx.fillRect(tx + 30, ty + 27, 4, 8);
        }
        continue;
      }

      if (r1 < 0.34) {
        ctx.fillStyle = '#477942';
      } else if (r1 < 0.72) {
        ctx.fillStyle = '#4e8349';
      } else {
        ctx.fillStyle = '#558d4f';
      }
      ctx.fillRect(tx, ty, TILE, TILE);

      if (r2 < 0.22) {
        ctx.fillStyle = '#3f6e3a';
        ctx.fillRect(tx + 10, ty + 14, 18, 12);
        ctx.fillRect(tx + 14, ty + 10, 10, 20);
      } else if (r2 > 0.86) {
        ctx.fillStyle = '#5e9657';
        ctx.fillRect(tx + 32, ty + 26, 20, 14);
      }

      const sway = Math.round(Math.sin(elapsed * 2.2 + col * 0.8 + row * 0.5) * 1.5);
      ctx.fillStyle = '#6fb064';
      const gx = tx + 12 + Math.floor(r2 * 24);
      const gy = ty + 16 + Math.floor(r1 * 22);
      ctx.fillRect(gx + sway, gy, 3, 7);
      ctx.fillRect(gx + 6 + sway, gy + 2, 3, 5);
      ctx.fillRect(gx + 3, gy + 5, 6, 3);

      if (r1 > 0.89 && r2 > 0.45) {
        ctx.fillStyle = r2 > 0.72 ? '#ffe066' : '#a5f3fc';
        ctx.fillRect(tx + 44, ty + 16, 4, 4);
        ctx.fillRect(tx + 50, ty + 20, 4, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(tx + 46, ty + 18, 2, 2);
      } else if (r1 < 0.09 && r2 < 0.5) {
        ctx.fillStyle = '#38423b';
        ctx.fillRect(tx + 22, ty + 42, 14, 9);
        ctx.fillStyle = '#6c7a70';
        ctx.fillRect(tx + 24, ty + 43, 10, 5);
        ctx.fillStyle = '#5c9455';
        ctx.fillRect(tx + 24, ty + 42, 6, 3);
      } else if (blightFactor > 0.08 && r1 > 0.94) {
        ctx.fillStyle = '#9775fa';
        ctx.fillRect(tx + 18, ty + 38, 8, 5);
        ctx.fillStyle = '#d0bfff';
        ctx.fillRect(tx + 20, ty + 38, 3, 2);
      }
    }
  }

  ctx.restore();

  if (blightFactor > 0.01) {
    ctx.fillStyle = `rgba(34, 18, 52, ${blightFactor.toFixed(3)})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }
}

/**
 * Vẽ 9 loại xe chiến đấu pixel-art 4 hướng (trái/phải/trước/sau) + bọc giáp nâng sao (0★ -> 3★)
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
  stars = 0
) {
  const s = Math.max(1.8, scale);
  const outline = '#080a09';
  const veh = getVehicleById(vehId);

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
  };

  const extra = paletteExtras[vehId] || paletteExtras.buggy_scout;

  const colorMap: Record<string, string> = {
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
  const pxSize = Math.ceil(s);
  const hoverOffset = vehId === 'phantom_hover' ? Math.sin(wheelPhase * 0.7) * 2.5 : 0;

  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy + hoverOffset));
  if (!isVertical && facingX < 0) ctx.scale(-1, 1);

  // Ground shadow & 3★ Radiant Underglow
  if (stars >= 3) {
    ctx.strokeStyle = extra.E;
    ctx.globalAlpha = 0.55 + Math.sin(wheelPhase * 0.8) * 0.25;
    ctx.lineWidth = Math.max(2, s * 0.85);
    ctx.beginPath();
    ctx.ellipse(0, Math.round((h / 2) * s * 0.65), Math.round(w * s * 0.52), Math.max(5, Math.round(s * 2.2)), 0, 0, Math.PI * 2);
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

  for (let r = 0; r < h; r++) {
    const line = rows[r];
    for (let c = 0; c < w; c++) {
      const ch = line[c];
      if (ch === '.') continue;
      ctx.fillStyle = colorMap[ch] || outline;
      ctx.fillRect(Math.round(startX + c * s), Math.round(startY + r * s), pxSize, pxSize);
    }
  }

  // ===== BỌC GIÁP & CHI TIẾT NÂNG SAO XE (1★ -> 3★) =====
  if (stars >= 1) {
    if (isVertical) {
      // Bọc giáp thép hai bên sườn xe
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX - s * 1.1), Math.round(startY + 4 * s), Math.ceil(s * 1.4), Math.ceil(6 * s));
      ctx.fillRect(Math.round(startX + (w - 0.3) * s), Math.round(startY + 4 * s), Math.ceil(s * 1.4), Math.ceil(6 * s));
      ctx.fillStyle = stars >= 2 ? '#ffd43b' : '#ced4da';
      ctx.fillRect(Math.round(startX - s * 0.8), Math.round(startY + 4.5 * s), pxSize, Math.ceil(5 * s));
      ctx.fillRect(Math.round(startX + w * s), Math.round(startY + 4.5 * s), pxSize, Math.ceil(5 * s));
    } else {
      // Thanh giáp hông + cản thép đầu xe
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX + 4 * s), Math.round(startY + 6.5 * s), Math.ceil(13 * s), Math.ceil(2.1 * s));
      ctx.fillStyle = stars >= 2 ? '#ffd43b' : '#ced4da';
      ctx.fillRect(Math.round(startX + 4.6 * s), Math.round(startY + 7 * s), Math.ceil(11.8 * s), Math.ceil(1.2 * s));
    }
  }

  if (stars >= 2) {
    if (dir === 'down') {
      // Mũi húc gai thép vàng hướng xuống
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX + 4 * s), Math.round(startY + (h - 2) * s), Math.ceil(10 * s), Math.ceil(1.8 * s));
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(Math.round(startX + 5 * s), Math.round(startY + (h - 1.6) * s), Math.ceil(2 * s), Math.ceil(1.5 * s));
      ctx.fillRect(Math.round(startX + 8 * s), Math.round(startY + (h - 1.3) * s), Math.ceil(2 * s), Math.ceil(1.8 * s));
      ctx.fillRect(Math.round(startX + 11 * s), Math.round(startY + (h - 1.6) * s), Math.ceil(2 * s), Math.ceil(1.5 * s));
    } else if (dir === 'up') {
      // Cánh gió thể thao vàng phía sau
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(startX + 2 * s), Math.round(startY + (h - 3) * s), Math.ceil(14 * s), Math.ceil(1.8 * s));
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(Math.round(startX + 2.6 * s), Math.round(startY + (h - 2.6) * s), Math.ceil(12.8 * s), Math.ceil(1.1 * s));
    } else {
      // Mũi húc gai phía trước + vây giáp vàng trên mui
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
      ctx.fillRect(Math.round(startX - s * 1.2), Math.round(startY + 6 * s), pxSize, Math.ceil(2 * s));
      ctx.fillRect(Math.round(startX + (w + 0.2) * s), Math.round(startY + 6 * s), pxSize, Math.ceil(2 * s));
    } else {
      ctx.fillStyle = corePulse;
      ctx.fillRect(Math.round(startX + 9 * s), Math.round(startY + 5 * s), Math.ceil(2.5 * s), Math.ceil(1.5 * s));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(startX + 2 * s), Math.round(startY + 3.5 * s), Math.ceil(2 * s), Math.ceil(1.2 * s));
    }
  }

  // Headlights / Exhaust Jet Glow
  const pulse = Math.sin(wheelPhase || 0);
  if (dir === 'up') {
    // Exhaust jet flames shooting downward when facing away
    ctx.fillStyle = pulse > 0 ? '#ffffff' : extra.E;
    ctx.fillRect(Math.round(startX + 4 * s), Math.round(startY + (h - 1.5) * s), Math.ceil(s * 2.2), Math.ceil(s * 1.8));
    ctx.fillRect(Math.round(startX + (w - 6.2) * s), Math.round(startY + (h - 1.5) * s), Math.ceil(s * 2.2), Math.ceil(s * 1.8));
  } else if (dir === 'down') {
    // Twin glowing front headlights
    ctx.fillStyle = '#fff3bf';
    ctx.fillRect(Math.round(startX + 4.5 * s), Math.round(startY + (h - 3.6) * s), Math.ceil(s * 1.8), Math.ceil(s * 1.2));
    ctx.fillRect(Math.round(startX + (w - 6.3) * s), Math.round(startY + (h - 3.6) * s), Math.ceil(s * 1.8), Math.ceil(s * 1.2));
  } else {
    ctx.fillStyle = extra.E;
    ctx.fillRect(Math.round(startX + (w - 3) * s), Math.round(startY + 5 * s), Math.ceil(s * 1.8), Math.ceil(s * 1.4));
    if (vehId === 'phantom_hover' || vehId === 'cyber_racer' || vehId === 'dragon_chariot') {
      ctx.fillStyle = pulse > 0 ? '#ffffff' : extra.E;
      ctx.fillRect(Math.round(startX - 2 * s), Math.round(startY + 5 * s), Math.ceil(s * 2), Math.ceil(s * 1.5));
    } else if (vehId === 'mecha_thunder' && pulse > 0.3) {
      ctx.fillStyle = '#99e9f2';
      ctx.fillRect(Math.round(startX + 2 * s), Math.round(startY - s), Math.ceil(s * 1.5), Math.ceil(s * 1.5));
    } else if (vehId === 'inferno_drill') {
      ctx.fillStyle = pulse > 0 ? '#fff3bf' : '#ffd43b';
      ctx.fillRect(Math.round(startX + (w - 2) * s), Math.round(startY + 5 * s), pxSize, Math.ceil(s * 2));
    }

    if (vehId !== 'phantom_hover') {
      const treadShift = Math.round(Math.sin(wheelPhase || 0) * s * 0.45);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(startX + 4 * s), Math.round(startY + (h - 3) * s + treadShift), pxSize, pxSize);
      ctx.fillRect(Math.round(startX + (w - 6) * s), Math.round(startY + (h - 3) * s - treadShift), pxSize, pxSize);
    }
  }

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
  stars = 0
) {
  const s = Math.max(1.5, scale);
  const outline = '#080a09';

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
  };

  // Màu sắc nâng cấp rõ rệt theo Sao (1★ Titan, 2★ Hoàng Kim, 3★ Thần Khí Quang Năng)
  const colorMap: Record<string, string> = {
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
  const pxSize = Math.ceil(s);

  ctx.save();
  ctx.translate(Math.round(cx), Math.round(cy));
  if (angle) ctx.rotate(angle);

  const startX = -Math.floor((w * s) / 2);
  const startY = -Math.floor((h * s) / 2);

  for (let r = 0; r < h; r++) {
    const line = rows[r];
    for (let c = 0; c < w; c++) {
      const ch = line[c];
      if (ch === '.') continue;
      ctx.fillStyle = colorMap[ch] || outline;
      ctx.fillRect(Math.round(startX + c * s), Math.round(startY + r * s), pxSize, pxSize);
    }
  }

  // ===== CHI TIẾT MỚI NÂNG SAO SÚNG (1★ -> 3★) =====
  // 1★+: Nòng kéo dài & thanh ray thép dưới nòng
  if (stars >= 1) {
    ctx.fillStyle = outline;
    ctx.fillRect(Math.round(startX + (w - 1) * s), Math.round(startY + 2.5 * s), Math.ceil(s * 2.5), Math.ceil(s * 3.5));
    ctx.fillStyle = stars >= 2 ? '#ffd43b' : '#e2e8f0';
    ctx.fillRect(Math.round(startX + (w - 0.5) * s), Math.round(startY + 3.2 * s), Math.ceil(s * 2), Math.ceil(s * 2.1));
    ctx.fillStyle = '#475569';
    ctx.fillRect(Math.round(startX + 13 * s), Math.round(startY + 6 * s), Math.ceil(6 * s), Math.ceil(s * 1.1));
  }

  // 2★+: Ống ngắm Laser Holographic trên thân súng
  if (stars >= 2) {
    ctx.fillStyle = outline;
    ctx.fillRect(Math.round(startX + 7 * s), Math.round(startY - 1.5 * s), Math.ceil(7 * s), Math.ceil(2.3 * s));
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(Math.round(startX + 7.6 * s), Math.round(startY - 1 * s), Math.ceil(5.8 * s), Math.ceil(1.3 * s));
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

  // Sharp metallic highlight & muzzle/core energy glint
  const pulse = 0.55 + Math.sin(animTime * 6) * 0.25;
  ctx.fillStyle = `rgba(255, 255, 255, ${pulse.toFixed(2)})`;
  ctx.fillRect(Math.round(startX + (w - 3) * s), Math.round(startY + 3 * s), pxSize, pxSize);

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
  }

  ctx.restore();
}

/**
 * Vẽ 5 nhân vật anh hùng 4 hướng (trái/phải/trước/sau) tỷ lệ 18x22, đổ bóng 3 tầng & TIẾN HÓA SAO (1★ -> 5★)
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
  dir: FacingDir = facingX < 0 ? 'left' : 'right'
) {
  const s = Math.max(1.45, scale);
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
      '...BMBBBBBBBBMB...',
      '..BMMBESSSSEBMMB..',
      '..BMMBSSSSSSBMMB..',
      '...BBBBBBBBBBBB...',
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
      '..WW...BBBBBB.....',
      '..WYB.BGGGGGGGB...',
      '...BBBGLLLLLLGGB..',
      '....BGGGGGGGGGGGB.',
      '...BGGSSSSSSSSGGB.',
      '...BGBEESSSSEEBGB.',
      '...BGBWSSSSSSWBGB.',
      '...BGGSSSSSSSSGGB.',
      '....BBBSSSSSSBBB..',
      '.BBBBGGGGGGGGBBBB.',
      'gBGLLBGNYYYYNGBLGg',
      'gBGGGBGYYYYYYGBGGg',
      'gBmmGBNDDDDDDNBmGg',
      '.BSSBggggggggBSSB.',
      '..ggBggggggggBgg..',
      '....BNNBBBNNNB....',
      '....BnnBBBnnNB....',
      '....BKKKBBKKKB....',
      '...BKKKKBBKKKKB...',
      '...BNNNNBBNNNNB...',
      '...BnnnnBBnnnnB...',
      '....BBBBBBBBBB....',
    ],
    thief: [
      '.....BBBBBBBB.....',
      '....BPPPPPPPPB....',
      '...BPPvvvvvvPPB...',
      '...BPPPPPPPPPPB...',
      '..BPPSSSSSSSSPPB..',
      '..BPBEESSSSEEBPP..',
      '..BPBWSSSSSSWBPP..',
      '...BPPSSSSSSPPB...',
      '..RRBRRRRRRRRBRR..',
      '.RRRBBBBBBBBBBBB..',
      'dBKKBDCCYYYYCCDBKd',
      'dBmmBDDDmmmmDDDBmd',
      'dBSSBNNYYYYYYNNBSd',
      '.BBBBddddddddBBBB.',
      '....BdddBBdddB....',
      '....BdddBBdddB....',
      '....BKKKBBKKKB....',
      '...BKKKKBBKKKKB...',
      '...BmmmmBBmmmmB...',
      '...BddddBBddddB...',
      '....BBBBBBBBBB....',
      '..................',
    ],
    wizard: [
      '......BBBBBB......',
      '.....BPPvvPPB.....',
      '....BPPCCWWPPB....',
      '....BPPPPPPPPB....',
      '..BBBBYYYYYYBBBB..',
      '.BPPPPBBBBBBPPPPB.',
      '..BBBBSSSSSSBBBB..',
      '...BBSSESSESSBB...',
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
      '.....BRRRRRRB.....',
      '.WW..BYYYYYYB..WW.',
      '.WBBBBYYWWYYBBBBW.',
      '..BYYYYYYYYYYYYB..',
      '..BYYYBBBBBBYYYB..',
      '..BYYBESSSSEBYYB..',
      '..BYYYSSSSSSYYYB..',
      '...BBBBBBBBBBBB...',
      '.BBBBYYYYYYYYBBBB.',
      'rBYYWBYWRRRWYBWYYr',
      'rBYYYBYWRRRWYBYYYr',
      'rBWWWBYWWWWWBYWWWr',
      '.BSSBYYYYYYYYBSSB.',
      '..BBBYYYmmYYYBBB..',
      '....BYYYBBYYYB....',
      '....ByyyBByyyB....',
      '....BKKKBBKKKB....',
      '...BKKKKBBKKKKB...',
      '...BYYYYBBYYYYB...',
      '...BWWWWBBWWWWB...',
      '....BBBBBBBBBB....',
    ],
    celestial_god: [
      '......BBBBBB......',
      '.....BYYYYYYB.....',
      '.WW..BYYYYYYB..WW.',
      '.WBBBBYYWWYYBBBBW.',
      '..BYYYYYYYYYYYYB..',
      '..BYYYBBBBBBYYYB..',
      '..BYYBESSSSEBYYB..',
      '..BYYYSSSSSSYYYB..',
      '...BBBBBBBBBBBB...',
      '.BBBBYYYYYYYYBBBB.',
      'rBYYWBYWYYYYWYBWYYr',
      'rBYYYBYWYYYYWYBYYYr',
      'rBWWWBYWWWWWBYWWWr',
      '.BSSBYYYYYYYYBSSB.',
      '..BBBYYYmmYYYBBB..',
      '....BYYYBBYYYB....',
      '....ByyyBByyyB....',
      '....BKKKBBKKKB....',
      '...BKKKKBBKKKKB...',
      '...BYYYYBBYYYYB...',
      '...BWWWWBBWWWWB...',
      '....BBBBBBBBBB....',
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
      '...BMBBBBBBBBMB...',
      '..BMMBSSSSSSBMMB..',
      '..BMMBESSSSEBMMB..',
      '...BBBWSSSSWBBB...',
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
      '...BGGLLLLLLGGB...',
      '...BGGGGGGGGGGB...',
      '..BGGSSSSSSSSGGB..',
      '..BGBSSSSSSSSBGB..',
      '..BGBESSSSSSEBGB..',
      '..BGBWSSSSSSWBGB..',
      '...BBBSSSSSSBBB...',
      '.BBBBGGGGGGGGBBBB.',
      'gBGLLBGNYYYYNGBLGg',
      'gBGGGBGYYYYYYGBGGg',
      'gBmmGBNDDDDDDNBmGg',
      '.BSSBggggggggBSSB.',
      '..ggBggggggggBgg..',
      '....BNNBBBNNNB....',
      '....BnnBBBnnNB....',
      '....BKKKBBKKKB....',
      '...BKKKKBBKKKKB...',
      '...BNNNNBBNNNNB...',
      '...BnnnnBBnnnnB...',
      '....BBBBBBBBBB....',
    ],
    thief: [
      '.....BBBBBBBB.....',
      '....BPPPPPPPPB....',
      '...BPPvvvvvvPPB...',
      '...BPPPPPPPPPPB...',
      '..BPPSSSSSSSSPPB..',
      '..BPPSSSSSSSSPPB..',
      '..BPBESSSSSSEBPP..',
      '..BPBWSSSSSSWBPP..',
      '..RRBRRRRRRRRBRR..',
      '.RRRBBBBBBBBBBBB..',
      'dBKKBDCCYYYYCCDBKd',
      'dBmmBDDDmmmmDDDBmd',
      'dBSSBNNYYYYYYNNBSd',
      '.BBBBddddddddBBBB.',
      '....BdddBBdddB....',
      '....BdddBBdddB....',
      '....BKKKBBKKKB....',
      '...BKKKKBBKKKKB...',
      '...BmmmmBBmmmmB...',
      '...BddddBBddddB...',
      '....BBBBBBBBBB....',
      '..................',
    ],
    wizard: [
      '......BBBBBB......',
      '.....BPPvvPPB.....',
      '....BPPCCWWPPB....',
      '....BPPPPPPPPB....',
      '..BBBBYYYYYYBBBB..',
      '.BPPPPBBBBBBPPPPB.',
      '..BBBBSSSSSSBBBB..',
      '...BBSESSSSESBB...',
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
      '.....BRRRRRRB.....',
      '.WW..BYYYYYYB..WW.',
      '.WBBBBYYWWYYBBBBW.',
      '..BYYYYYYYYYYYYB..',
      '..BYYYBBBBBBYYYB..',
      '..BYYYSSSSSSYYYB..',
      '..BYYBESSSSEBYYB..',
      '...BBBWSSSSWBBB...',
      '.BBBBYYYYYYYYBBBB.',
      'rBYYWBYWRRRWYBWYYr',
      'rBYYYBYWRRRWYBYYYr',
      'rBWWWBYWWWWWBYWWWr',
      '.BSSBYYYYYYYYBSSB.',
      '..BBBYYYmmYYYBBB..',
      '....BYYYBBYYYB....',
      '....ByyyBByyyB....',
      '....BKKKBBKKKB....',
      '...BKKKKBBKKKKB...',
      '...BYYYYBBYYYYB...',
      '...BWWWWBBWWWWB...',
      '....BBBBBBBBBB....',
    ],
    celestial_god: [
      '......BBBBBB......',
      '.....BYYYYYYB.....',
      '.WW..BYYYYYYB..WW.',
      '.WBBBBYYWWYYBBBBW.',
      '..BYYYYYYYYYYYYB..',
      '..BYYYWWWWWWYYYB..',
      '..BYYYYYYYYYYYYB..',
      '..BYYBESSSSEBYYB..',
      '...BBBWSSSSWBBB...',
      '.BBBBYYYYYYYYBBBB.',
      'rBYYYBYYYYYYYYBYYr',
      'rBYYYBYYYYYYYYBYYr',
      'rBWWWBYWWWWWBYWWWr',
      '.BSSBYYYYYYYYBSSB.',
      '..BBBYYYBBYYYBBB..',
      '....BYYYBBYYYB....',
      '....ByyyBByyyB....',
      '....BKKKBBKKKB....',
      '...BKKKKBBKKKKB...',
      '...BYYYYBBYYYYB...',
      '...BWWWWBBWWWWB...',
      '....BBBBBBBBBB....',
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
      '...BGGLLLLLLGGB...',
      '...BGGGGGGGGGGB...',
      '...BGGGGGGGGGGB...',
      '...BGggggggggGB...',
      '...BGGGGGGGGGGB...',
      '....BBGGGGGGGBB...',
      '....BNNWWNNNNB....',
      '.BBBBGNWNNNNGBBBB.',
      'gBGGGBNNWWWWNGGGGg',
      'gBmmGBNNNNNNNGmmmG',
      'gBmmGBgggggggGmmmG',
      '.BSSBggggggggBSSB.',
      '..ggBggggggggBgg..',
      '....BNNBBBNNNB....',
      '....BnnBBBnnNB....',
      '....BKKKBBKKKB....',
      '...BKKKKBBKKKKB...',
      '...BNNNNBBNNNNB...',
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
      '...BPPPPPPPPPPB...',
      '..RRBRRRRRRRRBRR..',
      '.RRRBBBBBBBBBBBB..',
      'dBKKBddddddddBBKd.',
      'dBmmBddCCCCddBBmd.',
      'dBSSBddddddddBBSd.',
      '.BBBBddddddddBBBB.',
      '....BdddBBdddB....',
      '....BdddBBdddB....',
      '....BKKKBBKKKB....',
      '...BKKKKBBKKKKB...',
      '...BmmmmBBmmmmB...',
      '...BddddBBddddB...',
      '....BBBBBBBBBB....',
      '..................',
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
      '.....BRRRRRRB.....',
      '.WW..BYYYYYYB..WW.',
      '.WBBBBYYYYYYBBBBW.',
      '..BYYYYYYYYYYYYB..',
      '..BYYyyyyyyyyYYB..',
      '..BYYYYYYYYYYYYB..',
      '...BBYYYYYYYYBB...',
      '...BBBBBBBBBBBB...',
      '.BBBBYYYYYYYYBBBB.',
      'rBYYYBrrrrrrrrBYYr',
      'rBYYYBRRRRRRRRBYYr',
      'rBWWWBYYWWWWYYBWWWr'.slice(0, 18),
      '.BSSBrrrrrrrrBSSB.',
      '..BBBrrrBBrrrBBB..',
      '....BYYYBBYYYB....',
      '....ByyyBByyyB....',
      '....BKKKBBKKKB....',
      '...BKKKKBBKKKKB...',
      '...BYYYYBBYYYYB...',
      '...BWWWWBBWWWWB...',
      '....BBBBBBBBBB....',
    ],
    celestial_god: [
      '......BBBBBB......',
      '.....BYYYYYYB.....',
      '.WW..BYYYYYYB..WW.',
      '.WBBBBYYYYYYBBBBW.',
      '..BYYYYYYYYYYYYB..',
      '..BYYYWWWWWWYYYB..',
      '..BYYYYYYYYYYYYB..',
      '...BBYYYYYYYYBB...',
      '...BBBBBBBBBBBB...',
      '.BBBBYYYYYYYYBBBB.',
      'rBYYYBYYYYYYYYBYYr',
      'rBYYYBYYYYYYYYBYYr',
      'rBWWWBYWWWWWBYWWWr'.slice(0, 18),
      '.BSSBYYYYYYYYBSSB.',
      '..BBBYYYBBYYYBBB..',
      '....BYYYBBYYYB....',
      '....ByyyBByyyB....',
      '....BKKKBBKKKB....',
      '...BKKKKBBKKKKB...',
      '...BYYYYBBYYYYB...',
      '...BWWWWBBWWWWB...',
      '....BBBBBBBBBB....',
    ],
  };

  const paletteMap: Record<string, string> = {
    B: outline,
    S: '#ffe3cc',
    s: '#f7c7a3',
    E: '#1c2430',
    F: '#ff922b',
    W: '#f8f9fa',
    Y: '#ffd43b',
    y: '#e69f00',
    R: '#e03131',
    H: '#ff6b6b',
    r: '#9c1c1c',
    G: '#37b24d',
    g: '#2b8a3e',
    L: '#8ce99a',
    P: '#7950f2',
    p: '#5f3dc4',
    v: '#b197fc',
    C: '#66d9e8',
    M: '#dee2e6',
    m: '#868e96',
    D: '#495057',
    d: '#2b3035',
    N: '#8d5524',
    n: '#5c3614',
    K: '#1c2124',
    b: '#14171a',
  };

  const heroThemeColors: Record<HeroId, { cape: string; capeDark: string; aura: string; wing: string }> = {
    warrior: { cape: '#e03131', capeDark: '#8a1414', aura: '#ff8787', wing: '#ffd43b' },
    ranger: { cape: '#2f9e44', capeDark: '#1b5e20', aura: '#69db7c', wing: '#a9e34b' },
    thief: { cape: '#5f3dc4', capeDark: '#2b1b59', aura: '#da77f2', wing: '#b197fc' },
    wizard: { cape: '#7950f2', capeDark: '#3c1e91', aura: '#66d9e8', wing: '#e599f7' },
    paladin: { cape: '#fcc419', capeDark: '#b36b00', aura: '#fff3bf', wing: '#ffffff' },
    celestial_god: { cape: '#ffffff', capeDark: '#adb5bd', aura: '#ffd43b', wing: '#ffffff' },
  };
  const theme = heroThemeColors[heroId] || heroThemeColors.wizard;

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
    if (stars < 4) return;
    const flap = Math.sin(animTime * 4.5) * s * 0.95;
    const wingY = Math.round(startY + 8.5 * s + flap * 0.45);
    for (const side of [-1, 1]) {
      const baseX = side * 8.5 * s;
      const d = side;
      ctx.fillStyle = outline;
      ctx.fillRect(
        Math.round(baseX - (d < 0 ? 6.2 * s : 0)),
        wingY - s * 1.4,
        Math.ceil(6.2 * s),
        Math.ceil(4.6 * s)
      );
      ctx.fillStyle = theme.wing;
      ctx.fillRect(
        Math.round(baseX - (d < 0 ? 5.4 * s : -s * 0.3)),
        wingY - s * 0.9,
        Math.ceil(5.1 * s),
        Math.ceil(2.6 * s)
      );
      ctx.fillStyle = theme.aura;
      ctx.fillRect(
        Math.round(baseX - (d < 0 ? 4.2 * s : -s * 0.6)),
        wingY + s * 1.1,
        Math.ceil(3.6 * s),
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
    if (stars < 2) return;
    const sway = Math.round(Math.sin(animTime * 4) * s * 0.65);
    const capeBottom = inVehicle ? Math.round(startY + 14.5 * s) : Math.round(startY + 19.5 * s);
    const capeTop = Math.round(startY + 9 * s);
    if (dir === 'up') {
      // Wide flowing cape visible across back!
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(-5.5 * s + sway * 0.4), capeTop, Math.ceil(11 * s), capeBottom - capeTop);
      ctx.fillStyle = theme.capeDark;
      ctx.fillRect(Math.round(-4.8 * s + sway * 0.4), capeTop + pxSize * 0.4, Math.ceil(9.6 * s), capeBottom - capeTop - pxSize);
      ctx.fillStyle = theme.cape;
      ctx.fillRect(Math.round(-3.5 * s + sway * 0.4), capeTop + pxSize * 0.4, Math.ceil(7 * s), Math.max(pxSize, capeBottom - capeTop - pxSize * 1.6));
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(Math.round(-4.8 * s + sway * 0.4), capeBottom - pxSize * 1.1, Math.ceil(9.6 * s), Math.ceil(s * 0.7));
    } else if (dir === 'down') {
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(-6.5 * s), capeTop + s, Math.ceil(13 * s), capeBottom - capeTop - s);
      ctx.fillStyle = theme.capeDark;
      ctx.fillRect(Math.round(-5.8 * s), capeTop + s * 1.3, Math.ceil(11.6 * s), capeBottom - capeTop - s * 1.6);
    } else {
      ctx.fillStyle = outline;
      ctx.fillRect(Math.round(-8 * s + sway), capeTop, Math.ceil(4.4 * s), capeBottom - capeTop);
      ctx.fillStyle = theme.capeDark;
      ctx.fillRect(Math.round(-7.4 * s + sway), capeTop + pxSize * 0.4, Math.ceil(3.4 * s), capeBottom - capeTop - pxSize);
      ctx.fillStyle = theme.cape;
      ctx.fillRect(Math.round(-6.8 * s + sway), capeTop + pxSize * 0.4, Math.ceil(2.2 * s), Math.max(pxSize, capeBottom - capeTop - pxSize * 1.5));
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(Math.round(-7.4 * s + sway), capeBottom - pxSize * 1.1, Math.ceil(3.4 * s), Math.ceil(s * 0.65));
    }
  };

  ctx.save();
  ctx.translate(ox, oy);
  if (!isVertical && facingX < 0) ctx.scale(-1, 1);

  if (!inVehicle) {
    if (stars >= 3) {
      ctx.save();
      ctx.strokeStyle = stars >= 5 ? '#ffd43b' : theme.aura;
      ctx.globalAlpha = stars >= 5 ? 0.82 : 0.5;
      ctx.lineWidth = stars >= 5 ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.ellipse(0, Math.round((h / 2) * s - s * 0.2), Math.round(w * s * 0.48), Math.max(4, Math.round(s * 1.2)), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(11, 13, 12, 0.38)';
    ctx.beginPath();
    ctx.ellipse(0, Math.round((h / 2) * s - s * 0.2), Math.round(w * s * 0.34), Math.max(3, Math.round(s * 0.85)), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // When NOT facing away ('up'), draw wings & cape behind hero
  if (dir !== 'up') {
    drawWings();
    drawCape();
  }

  // Base 18x22 Pixel Grid
  for (let r = 0; r < h; r++) {
    const line = rows[r];
    for (let c = 0; c < w; c++) {
      const ch = line[c];
      if (ch === '.') continue;
      ctx.fillStyle = paletteMap[ch] || outline;
      ctx.fillRect(Math.round(startX + c * s), Math.round(startY + r * s), pxSize, pxSize);
    }
  }

  // When facing away ('up'), draw cape & wings cleanly over back of hero
  if (dir === 'up') {
    drawCape();
    drawWings();
  }

  // Signature Animated Class Weapon
  const wepBob = Math.round(Math.sin(animTime * 3.4) * s * 0.45);
  if (heroId === 'warrior') {
    const wx = Math.round(startX - 1.6 * s);
    const wy = Math.round(startY + 5 * s + wepBob);
    ctx.fillStyle = outline;
    ctx.fillRect(wx - pxSize * 0.5, wy - pxSize, Math.ceil(2.4 * s), Math.ceil(9.5 * s));
    ctx.fillStyle = '#e9ecef';
    ctx.fillRect(wx, wy, Math.ceil(1.4 * s), Math.ceil(6.5 * s));
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(wx - pxSize, wy + Math.ceil(6.2 * s), Math.ceil(3.2 * s), Math.ceil(1.2 * s));
    ctx.fillStyle = '#e03131';
    ctx.fillRect(wx + Math.ceil(0.4 * s), wy + pxSize, Math.ceil(0.6 * s), Math.ceil(4 * s));
  } else if (heroId === 'ranger') {
    const bx = Math.round(startX - 2.2 * s);
    const by = Math.round(startY + 9 * s + wepBob);
    ctx.strokeStyle = '#8d5524';
    ctx.lineWidth = Math.max(2, s * 0.9);
    ctx.beginPath();
    ctx.arc(bx + 2 * s, by, 4.6 * s, Math.PI * 0.62, Math.PI * 1.38);
    ctx.stroke();
    ctx.strokeStyle = '#e9ecef';
    ctx.lineWidth = Math.max(1, s * 0.35);
    ctx.beginPath();
    ctx.moveTo(bx + 0.5 * s, by - 4.1 * s);
    ctx.lineTo(bx + 0.5 * s, by + 4.1 * s);
    ctx.stroke();
  } else if (heroId === 'thief') {
    const dx = Math.round(startX - 1.8 * s);
    const dy = Math.round(startY + 11 * s + wepBob);
    ctx.fillStyle = '#63e6be';
    ctx.fillRect(dx - pxSize * 1.2, dy, Math.ceil(2.6 * s), Math.ceil(1.1 * s));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(dx - pxSize * 1.2, dy, Math.ceil(1.2 * s), Math.ceil(0.6 * s));
    ctx.fillStyle = '#63e6be';
    ctx.fillRect(Math.round(startX + (w - 0.3) * s), dy, Math.ceil(2.5 * s), Math.ceil(1.1 * s));
  } else if (heroId === 'wizard') {
    const sx = Math.round(startX - 2.1 * s);
    const sy = Math.round(startY + 3.5 * s + wepBob);
    ctx.fillStyle = outline;
    ctx.fillRect(sx - 1, sy, Math.ceil(1.8 * s), Math.ceil(13 * s));
    ctx.fillStyle = '#8d5524';
    ctx.fillRect(sx, sy + pxSize, Math.ceil(1.1 * s), Math.ceil(11.5 * s));
    ctx.fillStyle = '#22b8cf';
    ctx.beginPath();
    ctx.arc(sx + s * 0.55, sy, Math.max(3, s * 1.6), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx, sy - s * 0.6, pxSize * 0.7, pxSize * 0.7);
  } else if (heroId === 'paladin') {
    const px = Math.round(startX - 2.2 * s);
    const py = Math.round(startY + 6 * s + wepBob);
    ctx.fillStyle = '#8d5524';
    ctx.fillRect(px, py + 2 * s, Math.ceil(1.1 * s), Math.ceil(7.5 * s));
    ctx.fillStyle = outline;
    ctx.fillRect(px - s * 1.2, py - s * 0.4, Math.ceil(3.6 * s), Math.ceil(2.8 * s));
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(px - s * 0.9, py, Math.ceil(3 * s), Math.ceil(2 * s));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px - s * 0.4, py + s * 0.3, Math.ceil(1.8 * s), Math.ceil(0.7 * s));
  } else if (heroId === 'celestial_god') {
    const cx = Math.round(startX - 2.4 * s);
    const cy = Math.round(startY + 5 * s + wepBob);
    ctx.fillStyle = outline;
    ctx.fillRect(cx - s * 0.5, cy - s, Math.ceil(3.2 * s), Math.ceil(11 * s));
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(cx, cy, Math.ceil(2.2 * s), Math.ceil(8 * s));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx + s * 0.4, cy + s, Math.ceil(s * 1.2), Math.ceil(s * 5));
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(cx - s * 1.4, cy + s * 2, Math.ceil(5 * s), Math.ceil(1.6 * s));
  }

  // 1★+ Golden Shoulder Pauldron Highlights & Belt Crest
  if (stars >= 1) {
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(Math.round(startX + 1.5 * s), Math.round(startY + 9.5 * s), Math.ceil(2.2 * s), Math.ceil(1.6 * s));
    ctx.fillRect(Math.round(startX + 14.3 * s), Math.round(startY + 9.5 * s), Math.ceil(2.2 * s), Math.ceil(1.6 * s));
    ctx.fillStyle = '#fff9db';
    ctx.fillRect(Math.round(startX + 8 * s), Math.round(startY + 12.5 * s), Math.ceil(2 * s), pxSize);
  }

  // 3★+ Radiant Battle Crown / Crest
  if (stars >= 3) {
    ctx.fillStyle = outline;
    ctx.fillRect(Math.round(startX + 6 * s), Math.round(startY - 1.6 * s), Math.ceil(6 * s), Math.ceil(2.1 * s));
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(Math.round(startX + 6.5 * s), Math.round(startY - 1 * s), pxSize, Math.ceil(1.4 * s));
    ctx.fillRect(Math.round(startX + 8.5 * s), Math.round(startY - 1.7 * s), pxSize, Math.ceil(2.1 * s));
    ctx.fillRect(Math.round(startX + 10.5 * s), Math.round(startY - 1 * s), pxSize, Math.ceil(1.4 * s));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(startX + 8.5 * s), Math.round(startY - 1.3 * s), pxSize, Math.ceil(0.8 * s));
  }

  // 5★ Ascended Celestial Halo & 4 Orbiting Star Crystals
  if (stars >= 5) {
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

  // Internal armor/eye glint animation
  if (dir !== 'up' && animTime > 0 && Math.floor(animTime * 3) % 2 === 0) {
    if (heroId === 'wizard') {
      ctx.fillStyle = '#e7f5ff';
      ctx.fillRect(Math.round(startX + 8 * s), Math.round(startY + 2 * s), pxSize, pxSize);
    } else if (heroId === 'paladin') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(startX + 8 * s), Math.round(startY + 3 * s), pxSize, pxSize);
    } else if (heroId === 'warrior') {
      ctx.fillStyle = '#fff3bf';
      ctx.fillRect(Math.round(startX + 7 * s), Math.round(startY + 4 * s), pxSize, pxSize);
    }
  }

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
  ctx.ellipse(0, 4, sp.radius * 1.05, sp.radius * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a382c';
  ctx.fillRect(-14, -1, 6, 4);
  ctx.fillRect(8, 0, 6, 4);

  const drawSingleSpike = (ox: number, baseW: number, spikeH: number, bodyCol: string, edgeCol: string) => {
    if (spikeH <= 2) return;
    ctx.fillStyle = '#0b0d0c';
    ctx.beginPath();
    ctx.moveTo(ox - baseW / 2 - 2, 3);
    ctx.lineTo(ox, -spikeH - 3);
    ctx.lineTo(ox + baseW / 2 + 2, 3);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.moveTo(ox - baseW / 2, 2);
    ctx.lineTo(ox, -spikeH);
    ctx.lineTo(ox + baseW / 2, 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = edgeCol;
    ctx.beginPath();
    ctx.moveTo(ox, -spikeH);
    ctx.lineTo(ox + baseW / 2 - 1, 2);
    ctx.lineTo(ox + 1, 2);
    ctx.closePath();
    ctx.fill();
  };

  drawSingleSpike(-11, 10, h * 0.66, sp.color, sp.tipColor);
  drawSingleSpike(11, 10, h * 0.62, sp.color, sp.tipColor);
  drawSingleSpike(0, 14, h, sp.color, '#fff9db');

  if (sp.starTier >= 3 && h > 10) {
    ctx.fillStyle = sp.tipColor;
    ctx.fillRect(-2, -h - 2, 4, 4);
  }

  ctx.restore();
}

function drawPixelGrid(
  ctx: CanvasRenderingContext2D,
  rows: string[],
  colorMap: Record<string, string>,
  s: number,
  isFlashing: boolean,
  frostTint = false
) {
  const h = rows.length;
  const w = rows[0].length;
  const startX = -Math.floor((w * s) / 2);
  const startY = -Math.floor((h * s) / 2);
  const pxSize = Math.ceil(s);

  for (let r = 0; r < h; r++) {
    const line = rows[r];
    for (let c = 0; c < w; c++) {
      const ch = line[c];
      if (ch === '.') continue;
      ctx.fillStyle = isFlashing ? '#ffffff' : colorMap[ch] || '#0b0d0c';
      ctx.fillRect(Math.round(startX + c * s), Math.round(startY + r * s), pxSize, pxSize);
      if (!isFlashing && frostTint && (r + c) % 3 === 0) {
        ctx.fillStyle = 'rgba(116, 192, 252, 0.42)';
        ctx.fillRect(Math.round(startX + c * s), Math.round(startY + r * s), pxSize, pxSize);
      }
    }
  }
}

/**
 * Vẽ 12 loại quái vật đa dạng, sắc nét 3 tầng màu, trang bị & hoạt ảnh sinh động
 */
export function drawEnemySprite(ctx: CanvasRenderingContext2D, e: EnemyEntity, elapsed: number) {
  if (e.isBoss) {
    drawBossSprite(ctx, e, elapsed);
    return;
  }

  const isHover = e.archetype === 'blood_bat' || e.archetype === 'necromancer_mob' || e.archetype === 'frost_wraith';
  const bob = isHover ? Math.sin(e.animPhase * 1.35) * 4 : Math.sin(e.animPhase) * 2;
  const stride = Math.round(Math.sin(e.animPhase * 1.15) * 2.4);
  const frameB = Math.floor(e.animPhase / 2.8) % 2 === 1;
  const flash = e.hitFlash > 0;
  const frosted = e.slowTimer > 0;
  const s = e.archetype === 'golem_stone' ? 2.5 : e.isBrute ? 2.35 : 2.1;

  ctx.fillStyle = isHover ? 'rgba(10, 12, 11, 0.28)' : 'rgba(10, 12, 11, 0.42)';
  ctx.beginPath();
  ctx.ellipse(e.x, e.y + e.radius + 2, e.radius * 0.9, e.radius * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(Math.round(e.x), Math.round(e.y + bob));
  if (e.facingX < 0) ctx.scale(-1, 1);

  if (e.archetype === 'zombie') {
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
    drawPixelGrid(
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
    drawPixelGrid(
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
    drawPixelGrid(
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
    drawPixelGrid(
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
    drawPixelGrid(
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
    drawPixelGrid(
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
    drawPixelGrid(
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
    drawPixelGrid(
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
    drawPixelGrid(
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
    drawPixelGrid(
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
    drawPixelGrid(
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
    drawPixelGrid(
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
  }

  ctx.restore();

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
    const bw = e.radius * 2;
    ctx.fillStyle = '#0b0d0c';
    ctx.fillRect(e.x - bw / 2 - 1, e.y - e.radius - 12, bw + 2, 6);
    ctx.fillStyle = frosted ? '#66d9e8' : e.poisonTimer > 0 ? '#69db7c' : '#ff6b6b';
    ctx.fillRect(e.x - bw / 2, e.y - e.radius - 11, bw * Math.max(0, e.hp / e.maxHp), 4);
  }
}

/**
 * Vẽ 6 Boss khổng lồ chi tiết cực cao với hào quang & hiệu ứng phase 2
 */
function drawBossSprite(ctx: CanvasRenderingContext2D, e: EnemyEntity, elapsed: number) {
  const variant: BossVariant = e.bossVariant || 'overlord';
  const flash = e.hitFlash > 0;
  const frosted = e.slowTimer > 0;
  const bob = Math.sin(e.animPhase * 0.7) * 3.5;
  const isPhase2 = e.hp < e.maxHp * 0.5;

  const auraColors: Record<BossVariant, string> = {
    overlord: 'rgba(224, 49, 49, 0.48)',
    shadow_blade: 'rgba(132, 94, 247, 0.48)',
    inferno_titan: 'rgba(255, 146, 43, 0.5)',
    void_emperor: 'rgba(174, 62, 201, 0.48)',
    lich_king: 'rgba(102, 217, 232, 0.52)',
    venom_hydra: 'rgba(64, 192, 87, 0.52)',
    boss_fire_dragon: 'rgba(255, 77, 79, 0.55)',
    boss_grand_knight: 'rgba(255, 212, 59, 0.55)',
  };

  ctx.save();
  ctx.translate(e.x, e.y + e.radius * 0.78);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.54)';
  ctx.beginPath();
  ctx.ellipse(0, 0, e.radius * 1.25, e.radius * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isPhase2 ? '#ffd43b' : auraColors[variant];
  ctx.lineWidth = isPhase2 ? 3.2 : 2.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, e.radius * 1.48, e.radius * 0.58, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = isPhase2 ? 'rgba(255, 107, 107, 0.75)' : 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, e.radius * 1.08, e.radius * 0.4, 0, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 8; i++) {
    const a = elapsed * (isPhase2 ? 3.1 : 1.55) + (i * Math.PI * 2) / 8;
    ctx.fillStyle = isPhase2 ? '#ff922b' : '#ffe066';
    ctx.fillRect(Math.cos(a) * e.radius * 1.44 - 2.5, Math.sin(a) * e.radius * 0.54 - 2.5, 5, 5);
  }
  ctx.restore();

  if (e.telegraphTimer > 0) {
    const pct = 1 - e.telegraphTimer / Math.max(0.01, e.telegraphMax);
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 107, 107, 0.9)';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 4]);
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius + 16 + pct * 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(Math.round(e.x), Math.round(e.y + bob));
  if (e.facingX < 0) ctx.scale(-1, 1);

  const s = 3.05;

  if (variant === 'overlord') {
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
    drawPixelGrid(
      ctx,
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
      s,
      flash,
      frosted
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
    drawPixelGrid(
      ctx,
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
      s,
      flash,
      frosted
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
    drawPixelGrid(
      ctx,
      rows,
      {
        B: '#0b0d0c',
        F: '#ff6b00',
        K: '#2b2422',
        Y: '#ffd43b',
        W: '#fff9db',
      },
      s,
      flash,
      frosted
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
    drawPixelGrid(
      ctx,
      rows,
      {
        B: '#0b0d0c',
        C: '#3bc9db',
        Y: '#ffd43b',
        W: '#f8f9fa',
        M: '#1864ab',
        K: '#0c2340',
      },
      s,
      flash,
      frosted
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
    drawPixelGrid(
      ctx,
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
      s,
      flash,
      frosted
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
    drawPixelGrid(
      ctx,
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
      s,
      flash,
      frosted
    );

    // Rising Lava Embers
    for (let eIdx = 0; eIdx < 5; eIdx++) {
      const emberPhase = (elapsed * 3 + eIdx * 1.2) % 3;
      const ex = Math.sin(elapsed * 2 + eIdx * 1.5) * 32;
      const ey = 10 - emberPhase * 18;
      ctx.fillStyle = eIdx % 2 === 0 ? '#ff922b' : '#ffd43b';
      ctx.fillRect(ex - 2, ey - 2, 4, 4);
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
    drawPixelGrid(
      ctx,
      rows,
      {
        B: '#0b0d0c',
        Y: '#ffd43b',
        W: '#f8f9fa',
        R: '#e03131',
        K: '#212529',
      },
      s,
      flash,
      frosted
    );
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
    drawPixelGrid(
      ctx,
      rows,
      {
        B: '#0b0d0c',
        Y: '#ffd43b',
        P: '#5f3dc4',
        v: '#b197fc',
        C: '#99e9f2',
        W: '#ffffff',
      },
      s,
      flash,
      frosted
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

  ctx.restore();

  const bw = e.radius * 2.5;
  ctx.fillStyle = '#0b0d0c';
  ctx.fillRect(e.x - bw / 2 - 2, e.y - e.radius - 20, bw + 4, 9);
  ctx.fillStyle = isPhase2 ? '#ff922b' : '#e03131';
  ctx.fillRect(e.x - bw / 2, e.y - e.radius - 18, bw * Math.max(0, e.hp / e.maxHp), 5);
}
