import {
  AWAKENED_FUSIONS,
  BOSS_RUSH_ORDER,
  BOSS_SKILL_POOLS,
  DARK_SMOKE_COLORS,
  getActiveVehicleWeaponFusion,
  getAttachmentComputedStats,
  getAwakenedFusionById,
  getBiomeById,
  getBossArmorById,
  getBossArmorForBossVariant,
  getDifficultyById,
  getEquippedGunStats,
  getEquippedMeleeId,
  getEquippedShieldStats,
  getEquippedVehicleAuxGunStats,
  getEquippedVehicleStats,
  getForgeBonusStats,
  getGunById,
  getGunComputedStats,
  getGunThreeSkills,
  getHeroComputedStats,
  getHeroLuckBonus,
  getHeroSkinById,
  getPetById,
  getPetComputedStats,
  getSkillForHero,
  getVehicleAttachmentById,
  getVehicleAuxGunById,
  getVehicleGunSlots,
  getVehiclePlateStats,
  getVehicleThreeSkills,
  getWingById,
  getGunBiomeAffinity,
  BIOME_ENEMY_TRAIT_META,
  PET_FORMATIONS,
  getPetFormationMeta,
  hasRiskBonusSkill,
  HERO_DEFAULT_WEAPONS,
  HERO_PHASE2_COSTS,
  HEROES,
  rollSkillPerk,
  SKILL_POOL,
  SKILL_STAR_TIERS,
  switchHeroWithRemember,
  VEHICLE_ARMOR_PLATES,
} from '../data/gameData';
import {
  AllySkullMinion,
  AwakenedWeaponId,
  BiomeId,
  BiomeTerrainFeature,
  BossPatternType,
  BossVariant,
  CasingStyle,
  CorpseEntity,
  CustomAwakenedStyle,
  CustomAwakenedWeapon,
  DamageStatEntry,
  DifficultyId,
  EarthWallEntity,
  EnemyArchetype,
  EnemyEntity,
  FacingDir,
  FusionCoreCandidate,
  GameMode,
  GameSession,
  GameViewSettings,
  GraphicsQualityPreset,
  GroundCrater,
  GunId,
  HeroId,
  HudSnapshot,
  LevelSkillConfig,
  PersistentState,
  PetFormation,
  PetId,
  PetRuntime,
  DestructibleProp,
  BossTelegraphZone,
  ActiveShrineMod,
  RoadPickupEntity,
  RolledSkillPerk,
  ShrineChoiceOption,
  ShrineOfferState,
  SkillOffer,
  SkillStarTier,
  SkullCommandMode,
  SpawnEntranceState,
  TentacleStrikeEntity,
  VehicleArmorPlateRuntime,
  VehicleArmorPlateSlot,
  VehicleId,
  WeaponStance,
} from '../types/game';
import { audioEngine } from '../utils/audio';
import {
  drawArmorFragmentPickup,
  drawBiomeTerrainFeature,
  drawBossArmorPickup,
  drawDiamondPickup,
  drawEarthWall,
  drawEnemySprite,
  drawEquippedWingSprite,
  drawGachaKeyPickup,
  drawGunSprite,
  drawHeldSwordSprite,
  drawHeroClassAuraEffects,
  drawHeroSprite,
  drawMossyChestSprite,
  drawMysticCircle,
  drawPetSprite,
  drawShieldSprite,
  drawSkullPickup,
  drawSpikeWall,
  drawSwordSlashEffect,
  drawTentacleStrike,
  drawTombstone,
  drawVehicleArmorPlatesOverlay,
  drawVehicleAttachmentsOverlay,
  drawVehicleAuxTurret,
  drawVehicleSprite,
  drawWorldBackground,
} from '../utils/sprites';

export interface InputState {
  keys: Record<string, boolean>;
  moveVec: { x: number; y: number; active: boolean };
  aim: { active: boolean; worldX: number; worldY: number; screenX: number; screenY: number };
}

export interface EngineCallbacks {
  onToast: (msg: string) => void;
  onOpenLevelUp: (newLevel: number, choices: SkillOffer[], isGodChest?: boolean) => void;
  onGameOver: (
    finalRunCoins: number,
    finalRunSkulls?: number,
    finalRunDiamonds?: number,
    finalRunGachaKeys?: number
  ) => void;
  onOpenMossyChest?: () => void;
  onOpenShrine?: (offer: ShrineOfferState) => void;
}

const SHRINE_OFFER_POOL: ShrineChoiceOption[] = [
  {
    id: 'blood_pact',
    title: 'Huyết Ước Cuồng Chiến',
    tag: 'SÁT THƯƠNG',
    color: '#ef4444',
    kind: 'pact',
    boonText: '+55% Sát thương & +15% Chí mạng',
    curseText: '+28% Sát thương nhận vào',
    durationSec: 45,
    dmgPct: 55,
    critPct: 15,
    takenDmgPct: 28,
  },
  {
    id: 'chrono_gamble',
    title: 'Giao Ước Tốc Biến',
    tag: 'TỐC ĐỘ',
    color: '#38bdf8',
    kind: 'pact',
    boonText: '+42% Tốc bắn & +26% Tốc chạy',
    curseText: 'Rút 1.5% HP/giây (không tử vong)',
    durationSec: 40,
    fireRatePct: 42,
    speedPct: 26,
    hpDrainPerSec: 0.015,
  },
  {
    id: 'greed_seal',
    title: 'Ấn Ký Tham Lam',
    tag: 'TÀI PHÚ',
    color: '#facc15',
    kind: 'pact',
    boonText: '+100% Xu rơi & nhận ngay 180 Xu',
    curseText: '+32% Sát thương nhận vào',
    durationSec: 50,
    coinsPct: 100,
    instantCoins: 180,
    takenDmgPct: 32,
  },
  {
    id: 'glass_nova',
    title: 'Lõi Pha Lê Hủy Diệt',
    tag: 'CỰC HẠN',
    color: '#c084fc',
    kind: 'pact',
    boonText: '+80% Sát thương & +25% Chí mạng',
    curseText: '+45% Sát thương nhận & -1.2% HP/giây',
    durationSec: 32,
    dmgPct: 80,
    critPct: 25,
    takenDmgPct: 45,
    hpDrainPerSec: 0.012,
  },
  {
    id: 'hunter_oath',
    title: 'Lời Thề Thợ Săn',
    tag: 'BỨT PHÁ',
    color: '#fb923c',
    kind: 'pact',
    boonText: '+35% Sát thương, +25% Tốc bắn & +60% Xu',
    curseText: '+22% Sát thương nhận vào',
    durationSec: 42,
    dmgPct: 35,
    fireRatePct: 25,
    coinsPct: 60,
    takenDmgPct: 22,
  },
  {
    id: 'purify_blessing',
    title: 'Ân Điển Thanh Tẩy',
    tag: 'AN TOÀN',
    color: '#34d399',
    kind: 'blessing',
    boonText: 'Hồi 35% HP, xóa mọi Lời Nguyền & +EXP',
    curseText: 'Không có bất lợi',
    durationSec: 0,
    instantHealRatio: 0.35,
    instantExp: 140,
    clearCurses: true,
  },
];

function getShrineAggregates(session: GameSession) {
  let dmgPct = 0;
  let critPct = 0;
  let fireRatePct = 0;
  let speedPct = 0;
  let coinsPct = 0;
  let takenDmgPct = 0;
  let hpDrainPerSec = 0;
  const mods = session.activeShrineMods;
  if (mods && mods.length > 0) {
    for (const m of mods) {
      dmgPct += m.dmgPct;
      critPct += m.critPct;
      fireRatePct += m.fireRatePct;
      speedPct += m.speedPct;
      coinsPct += m.coinsPct;
      takenDmgPct += m.takenDmgPct;
      hpDrainPerSec += m.hpDrainPerSec;
    }
  }
  return {
    dmgMult: 1 + dmgPct / 100,
    critBonus: critPct / 100,
    fireRateMult: 1 + fireRatePct / 100,
    speedMult: 1 + speedPct / 100,
    coinsMult: 1 + coinsPct / 100,
    takenDmgMult: 1 + takenDmgPct / 100,
    hpDrainPerSec,
  };
}

export function applyShrineChoice(
  session: GameSession,
  persist: PersistentState,
  optionId: string | null,
  cb: EngineCallbacks
): void {
  const offer = session.shrineOffer;
  session.shrineOffer = null;
  session.paused = false;
  if (!offer || !optionId) {
    return;
  }
  const opt = offer.options.find((o) => o.id === optionId);
  if (!opt) return;
  if (!session.activeShrineMods) session.activeShrineMods = [];
  session.shrineClaimedCount = (session.shrineClaimedCount || 0) + 1;

  const p = session.player;
  if (opt.clearCurses) {
    session.activeShrineMods = session.activeShrineMods.filter((m) => m.kind !== 'curse');
  }
  if (opt.instantHealRatio && opt.instantHealRatio > 0) {
    const heal = Math.round(p.maxHp * opt.instantHealRatio);
    p.hp = Math.min(p.maxHp, p.hp + heal);
    pushFloatingTextSafe(session, {
      x: p.x,
      y: p.y - 42,
      text: `✨ +${heal} HP`,
      color: '#4ade80',
      life: 1.0,
      big: true,
    });
  }
  if (opt.instantCoins && opt.instantCoins > 0) {
    const coins = Math.round(opt.instantCoins * (1 + session.wave * 0.1));
    session.runCoins += coins;
    pushFloatingTextSafe(session, {
      x: p.x,
      y: p.y - 58,
      text: `💰 +${coins} XU`,
      color: '#facc15',
      life: 1.05,
      big: true,
    });
  }
  if (opt.instantExp && opt.instantExp > 0) {
    gainExp(session, persist, opt.instantExp + session.wave * 16, cb);
  }

  if (opt.durationSec > 0) {
    const hasBoon =
      (opt.dmgPct || 0) > 0 ||
      (opt.critPct || 0) > 0 ||
      (opt.fireRatePct || 0) > 0 ||
      (opt.speedPct || 0) > 0 ||
      (opt.coinsPct || 0) > 0;
    const hasCurse = (opt.takenDmgPct || 0) > 0 || (opt.hpDrainPerSec || 0) > 0;
    if (hasBoon) {
      const boonParts: string[] = [];
      if (opt.dmgPct) boonParts.push(`+${opt.dmgPct}% DMG`);
      if (opt.critPct) boonParts.push(`+${opt.critPct}% CRIT`);
      if (opt.fireRatePct) boonParts.push(`+${opt.fireRatePct}% TỐC BẮN`);
      if (opt.speedPct) boonParts.push(`+${opt.speedPct}% CHẠY`);
      if (opt.coinsPct) boonParts.push(`+${opt.coinsPct}% XU`);
      session.activeShrineMods = session.activeShrineMods.filter((m) => m.id !== `${opt.id}_boon`);
      session.activeShrineMods.push({
        id: `${opt.id}_boon`,
        label: boonParts.join(' · '),
        color: opt.color,
        kind: 'boon',
        remainingSec: opt.durationSec,
        maxSec: opt.durationSec,
        dmgPct: opt.dmgPct || 0,
        critPct: opt.critPct || 0,
        fireRatePct: opt.fireRatePct || 0,
        speedPct: opt.speedPct || 0,
        coinsPct: opt.coinsPct || 0,
        takenDmgPct: 0,
        hpDrainPerSec: 0,
      });
    }
    if (hasCurse) {
      const curseParts: string[] = [];
      if (opt.takenDmgPct) curseParts.push(`+${opt.takenDmgPct}% NHẬN DMG`);
      if (opt.hpDrainPerSec) curseParts.push(`-${(opt.hpDrainPerSec * 100).toFixed(1)}% HP/s`);
      session.activeShrineMods = session.activeShrineMods.filter((m) => m.id !== `${opt.id}_curse`);
      session.activeShrineMods.push({
        id: `${opt.id}_curse`,
        label: curseParts.join(' · '),
        color: '#f43f5e',
        kind: 'curse',
        remainingSec: opt.durationSec,
        maxSec: opt.durationSec,
        dmgPct: 0,
        critPct: 0,
        fireRatePct: 0,
        speedPct: 0,
        coinsPct: 0,
        takenDmgPct: opt.takenDmgPct || 0,
        hpDrainPerSec: opt.hpDrainPerSec || 0,
      });
    }
  }

  audioEngine.upgrade();
  session.shockwaves.push({
    x: p.x,
    y: p.y,
    radius: 14,
    maxRadius: 115,
    life: 0.42,
    maxLife: 0.42,
    color: opt.color,
    lineWidth: 5,
  });
  pushFloatingTextSafe(session, {
    x: p.x,
    y: p.y - 30,
    text: `⛩️ ${opt.title.toUpperCase()}`,
    color: opt.color,
    life: 1.25,
    big: true,
  });
  cb.onToast(`⛩️ Kích hoạt: ${opt.title}`);
}

const slotGunFireTimers = new WeakMap<GameSession, number[]>();
const gearSkillTimers = new WeakMap<
  GameSession,
  { g1: number; g2: number; g3: number; v1: number; v2: number; v3: number; celResCd: number; abCorrTick: number }
>();
const immortalShieldReapplyCd = new WeakMap<GameSession, number>();

const SKILL_BY_ID = new Map(SKILL_POOL.map((s) => [s.id, s]));

interface SkillEffectCache {
  levels: Record<string, number>;
  stars: Record<string, SkillStarTier>;
  u11Count: number;
  dirty: boolean;
}
const skillEffectCacheMap = new WeakMap<GameSession, SkillEffectCache>();

function getSkillEffectCache(session: GameSession): SkillEffectCache {
  let cache = skillEffectCacheMap.get(session);
  if (!cache || cache.dirty) {
    const p = session.player;
    const levels: Record<string, number> = {};
    const stars: Record<string, SkillStarTier> = {};
    let u11Count = 0;
    for (const skId of Object.keys(p.skills)) {
      const lv = p.skills[skId] || 0;
      if (lv <= 0) continue;
      if (skId.startsWith('u11_')) u11Count += lv;
      const sk = SKILL_BY_ID.get(skId);
      if (sk && sk.customEffectKind) {
        levels[sk.customEffectKind] = (levels[sk.customEffectKind] || 0) + lv;
        const st = p.skillStars[skId] || 1;
        stars[sk.customEffectKind] = Math.max(stars[sk.customEffectKind] || 1, st) as SkillStarTier;
      }
    }
    cache = { levels, stars, u11Count, dirty: false };
    skillEffectCacheMap.set(session, cache);
  }
  return cache;
}

function markSkillCacheDirty(session: GameSession) {
  const cache = skillEffectCacheMap.get(session);
  if (cache) cache.dirty = true;
}

interface FrameStatsCache {
  elapsed: number;
  hp: number;
  level: number;
  starDmgMult: number;
  dmgBoostActive: boolean;
  tankHatchOpen: boolean;
  valkyrieForm?: 'solar' | 'eclipse';
  shrineDmgMult: number;
  shrineCritBonus: number;
  rawBase: number;
  critChance: number;
  gunStats: ReturnType<typeof getEquippedGunStats>;
  vehStats: ReturnType<typeof getEquippedVehicleStats>;
  shStats: ReturnType<typeof getEquippedShieldStats>;
}
const frameStatsCacheMap = new WeakMap<GameSession, FrameStatsCache>();

function getFrameStatsCache(session: GameSession, persist: PersistentState): FrameStatsCache {
  const p = session.player;
  const dmgBoostActive = p.dmgBoostTimer > 0;
  const tankHatchOpen = !!p.tankHatchOpen;
  const valkForm = session.valkyrieForm;
  const shrineAgg = getShrineAggregates(session);
  const cached = frameStatsCacheMap.get(session);
  if (
    cached &&
    cached.elapsed === session.elapsed &&
    cached.hp === p.hp &&
    cached.level === p.level &&
    cached.starDmgMult === p.starDmgMult &&
    cached.dmgBoostActive === dmgBoostActive &&
    cached.tankHatchOpen === tankHatchOpen &&
    cached.valkyrieForm === valkForm &&
    cached.shrineDmgMult === shrineAgg.dmgMult &&
    cached.shrineCritBonus === shrineAgg.critBonus
  ) {
    return cached;
  }

  const gunStats = getEquippedGunStats(persist);
  const vehStats = getEquippedVehicleStats(persist);
  const shStats = getEquippedShieldStats(persist);
  const gunDmgMult = gunStats.isEmpty ? Math.max(1, vehStats.dmgMult) : gunStats.dmgMult;
  const levelMult = 1 + (p.level - 1) * p.perLevelDmgBonus;
  const twinBonus = 1 + (p.skills.twin_nova || 0) * 0.1;
  const bloodLv = p.skills.war_bloodthirst || 0;
  const bloodBonus = bloodLv > 0 && p.hp < p.maxHp * 0.7 ? 1 + bloodLv * 0.15 : 1;
  const manaLv = p.skills.wiz_mana_surge || 0;
  const manaBonus = 1 + manaLv * 0.16;
  const graceLv = p.skills.pal_divine_grace || 0;
  const graceBonus = graceLv > 0 && p.hp > p.maxHp * 0.5 ? 1 + graceLv * 0.14 : 1;
  const coronaResLv = p.skills.ev_corona_resonance || 0;
  const isEclipseForm = session.heroId === 'eclipse_valkyrie' && valkForm === 'eclipse';
  const valkyrieFormDmgMult =
    session.heroId === 'eclipse_valkyrie'
      ? isEclipseForm
        ? 1.45 + coronaResLv * 0.14
        : 1 + coronaResLv * 0.08
      : 1;
  const hyperPassiveBonus =
    1 +
    (p.skills.s5_hyper_reactor || 0) * 0.18 +
    (p.skills.s5_crit_overdrive || 0) * 0.24 +
    (p.skills.s5_berserker_core || 0) * 0.32 +
    (p.skills.ab_demon_armor || 0) * 0.2 +
    (p.skills.ab_sovereign_wrath || 0) * 0.35 +
    (p.hasMysticCircle ? 0.45 : 0);

  const biomeMastery = getEffectiveBiomeMastery(session, persist);
  const infernoHeatDmgBonus =
    session.biomeId === 'inferno' && biomeMastery > 0 ? 1 + Math.min(0.32, 0.05 + biomeMastery * 0.045) : 1;
  const iceCritBonus = session.biomeId === 'ice' && biomeMastery > 0 ? Math.min(0.14, biomeMastery * 0.025) : 0;
  const rageAltarMult = dmgBoostActive ? 1.5 : 1;
  const tankHatchHeroDmgMult = vehStats.veh.isTank && tankHatchOpen ? 1.25 : 1;
  const specialtyDmgMult = p.inSpecialtyBiome ? 1.65 : 1;

  const rawBase =
    p.baseDmg *
    levelMult *
    gunDmgMult *
    twinBonus *
    bloodBonus *
    manaBonus *
    graceBonus *
    valkyrieFormDmgMult *
    hyperPassiveBonus *
    infernoHeatDmgBonus *
    rageAltarMult *
    tankHatchHeroDmgMult *
    specialtyDmgMult *
    shrineAgg.dmgMult *
    p.starDmgMult;
  const critChance = Math.min(
    0.95,
    p.critChance + iceCritBonus + (p.inSpecialtyBiome ? 0.1 : 0) + (isEclipseForm ? 0.2 : 0) + shrineAgg.critBonus
  );

  const next: FrameStatsCache = {
    elapsed: session.elapsed,
    hp: p.hp,
    level: p.level,
    starDmgMult: p.starDmgMult,
    dmgBoostActive,
    tankHatchOpen,
    valkyrieForm: valkForm,
    shrineDmgMult: shrineAgg.dmgMult,
    shrineCritBonus: shrineAgg.critBonus,
    rawBase,
    critChance,
    gunStats,
    vehStats,
    shStats,
  };
  frameStatsCacheMap.set(session, next);
  return next;
}

const orbitHitTickMap = new WeakMap<
  GameSession,
  { warriorSword: number; celestialSword: number; infernoRing: number; reaperArray: number; orbitBlade: number }
>();

function getOrbitHitTicks(session: GameSession) {
  let t = orbitHitTickMap.get(session);
  if (!t) {
    t = { warriorSword: 0, celestialSword: 0, infernoRing: 0, reaperArray: 0, orbitBlade: 0 };
    orbitHitTickMap.set(session, t);
  }
  return t;
}

function swapPop<T>(arr: T[], idx: number) {
  const last = arr.length - 1;
  if (idx !== last) arr[idx] = arr[last];
  arr.pop();
}

function distSqWithin(x1: number, y1: number, x2: number, y2: number, r: number): boolean {
  const dx = x1 - x2;
  if (dx > r || dx < -r) return false;
  const dy = y1 - y2;
  if (dy > r || dy < -r) return false;
  return dx * dx + dy * dy <= r * r;
}

const ENEMY_GRID_CELL = 180;
const enemyGridMap = new Map<number, EnemyEntity[]>();
const enemyGridPool: EnemyEntity[][] = [];
const enemyGridActiveKeys: number[] = [];
let enemyGridMaxRadius = 76;

function packGridCell(gx: number, gy: number): number {
  return ((gx + 32768) & 0xffff) * 65536 + ((gy + 32768) & 0xffff);
}

function rebuildEnemyGrid(enemies: EnemyEntity[]) {
  for (let i = 0; i < enemyGridActiveKeys.length; i++) {
    const key = enemyGridActiveKeys[i];
    const bucket = enemyGridMap.get(key);
    if (bucket) {
      bucket.length = 0;
      enemyGridPool.push(bucket);
      enemyGridMap.delete(key);
    }
  }
  enemyGridActiveKeys.length = 0;
  let maxR = 24;
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (e.hp <= 0 || !Number.isFinite(e.x) || !Number.isFinite(e.y)) continue;
    if (e.radius > maxR) maxR = e.radius;
    const gx = Math.floor(e.x / ENEMY_GRID_CELL);
    const gy = Math.floor(e.y / ENEMY_GRID_CELL);
    const key = packGridCell(gx, gy);
    let bucket = enemyGridMap.get(key);
    if (!bucket) {
      bucket = enemyGridPool.pop() || [];
      enemyGridMap.set(key, bucket);
      enemyGridActiveKeys.push(key);
    }
    bucket.push(e);
  }
  enemyGridMaxRadius = maxR + 52;
}

const _projGridBuf: EnemyEntity[] = [];
const _aoeGridBuf: EnemyEntity[] = [];
const _targetGridBuf: EnemyEntity[] = [];
const _zoneGridBuf: EnemyEntity[] = [];

function queryEnemyGrid(x: number, y: number, radius: number, out: EnemyEntity[]): number {
  out.length = 0;
  const r = radius + enemyGridMaxRadius;
  const minGx = Math.floor((x - r) / ENEMY_GRID_CELL);
  const maxGx = Math.floor((x + r) / ENEMY_GRID_CELL);
  const minGy = Math.floor((y - r) / ENEMY_GRID_CELL);
  const maxGy = Math.floor((y + r) / ENEMY_GRID_CELL);
  for (let gx = minGx; gx <= maxGx; gx++) {
    for (let gy = minGy; gy <= maxGy; gy++) {
      const bucket = enemyGridMap.get(packGridCell(gx, gy));
      if (!bucket) continue;
      for (let i = 0; i < bucket.length; i++) {
        out.push(bucket[i]);
      }
    }
  }
  return out.length;
}

function findHighestHpEnemy(
  enemies: EnemyEntity[],
  maxDist = Infinity,
  px = 0,
  py = 0,
  preferBoss = false
): EnemyEntity | null {
  let best: EnemyEntity | null = null;
  const maxDistSq = maxDist < Infinity ? maxDist * maxDist : Infinity;
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (e.hp <= 0) continue;
    if (maxDistSq < Infinity) {
      const dx = e.x - px;
      const dy = e.y - py;
      if (dx * dx + dy * dy > maxDistSq) continue;
    }
    if (!best) {
      best = e;
      continue;
    }
    if (preferBoss) {
      if ((e.isBoss ? 1 : 0) > (best.isBoss ? 1 : 0)) {
        best = e;
        continue;
      }
      if ((e.isBoss ? 1 : 0) < (best.isBoss ? 1 : 0)) continue;
    }
    if (e.hp > best.hp) best = e;
  }
  return best;
}

let currentGraphicsQuality: GraphicsQualityPreset = 'balanced';
const MAX_FLOATING_TEXTS = 28;
const MAX_PARTICLES = 560;
const MAX_PROJECTILES_CAP = 210;
const MAX_ENEMY_PROJECTILES_CAP = 190;
const MAX_SHOCKWAVES = 26;
const MAX_LASER_BEAMS = 24;
const MAX_SMITE_PILLARS = 20;
const MAX_LIGHTNING_ARCS = 24;
const MAX_HAZARD_ZONES = 28;

function getQualityParticleCap(): number {
  return currentGraphicsQuality === 'smooth' ? 220 : currentGraphicsQuality === 'balanced' ? 390 : MAX_PARTICLES;
}

function getQualityFloatingTextCap(): number {
  return currentGraphicsQuality === 'smooth' ? 16 : currentGraphicsQuality === 'balanced' ? 22 : MAX_FLOATING_TEXTS;
}

function pushFloatingTextSafe(session: GameSession, ft: GameSession['floatingTexts'][number]) {
  const arr = session.floatingTexts;
  const cap = getQualityFloatingTextCap();
  if (arr.length >= cap) {
    if (!ft.big) return;
    // Replace oldest non-big text if possible, else slot 0
    for (let i = 0; i < arr.length; i++) {
      if (!arr[i].big) {
        arr[i] = ft;
        return;
      }
    }
    arr[0] = ft;
    return;
  }
  arr.push(ft);
}

function pushParticleSafe(session: GameSession, pt: GameSession['particles'][number]) {
  if (session.particles.length >= getQualityParticleCap()) return;
  session.particles.push(pt);
}

function getPickupPalette(type: RoadPickupEntity['type']): [string, string, string] {
  switch (type) {
    case 'coin_jackpot':
      return ['#ffe066', '#f59f00', '#ffffff'];
    case 'coin_drop':
      return ['#ffd43b', '#fab005', '#fff9db'];
    case 'skull_bone':
      return ['#ff2a4b', '#fff5f5', '#9b111e'];
    case 'armor_fragment':
      return ['#ff922b', '#ffd43b', '#74c0fc'];
    case 'boss_armor':
      return ['#ffd43b', '#cc5de8', '#ffffff'];
    case 'diamond_gem':
      return ['#22d3ee', '#a5f3fc', '#ffffff'];
    case 'gacha_key':
      return ['#ffd43b', '#66d9e8', '#ffffff'];
    default:
      return ['#8ce99a', '#51cf66', '#ffffff'];
  }
}

function spawnRoadPickupAnimated(
  session: GameSession,
  pk: RoadPickupEntity,
  isBossDrop = false
) {
  const ang = Math.random() * Math.PI * 2;
  const spd = isBossDrop ? 75 + Math.random() * 95 : 42 + Math.random() * 58;
  const launchVz =
    pk.type === 'coin_jackpot'
      ? 225
      : pk.type === 'armor_fragment' || pk.type === 'boss_armor'
      ? 215
      : pk.type === 'skull_bone'
      ? 185 + Math.random() * 45
      : pk.type === 'diamond_gem'
      ? 195
      : 155 + Math.random() * 35;

  const animated: RoadPickupEntity = {
    ...pk,
    spawnAge: 0,
    vx: pk.vx ?? Math.cos(ang) * spd,
    vy: pk.vy ?? Math.sin(ang) * spd,
    z: pk.z ?? 6,
    vz: pk.vz ?? launchVz,
  };
  session.roadPickups.push(animated);

  const [c1, c2, c3] = getPickupPalette(pk.type);
  const count =
    pk.type === 'coin_jackpot' || pk.type === 'boss_armor'
      ? 12
      : pk.type === 'armor_fragment' || pk.type === 'skull_bone'
      ? 9
      : pk.type === 'coin_drop' || pk.type === 'diamond_gem'
      ? 7
      : 5;

  for (let i = 0; i < count; i++) {
    const pa = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
    const pSpd = 38 + Math.random() * (isBossDrop ? 125 : 82);
    const kind =
      pk.type === 'armor_fragment' || pk.type === 'boss_armor'
        ? i % 2 === 0
          ? 'crit_shard'
          : 'spark'
        : pk.type === 'skull_bone'
        ? i % 3 === 0
          ? 'smoke'
          : 'ember'
        : i % 2 === 0
        ? 'spark'
        : 'pixel';
    pushParticleSafe(session, {
      x: pk.x,
      y: pk.y - 4,
      vx: Math.cos(pa) * pSpd,
      vy: Math.sin(pa) * pSpd - (35 + Math.random() * 45),
      size: 2.2 + Math.random() * 2.6,
      color: i % 3 === 0 ? c3 : i % 2 === 0 ? c1 : c2,
      life: 0.34 + Math.random() * 0.28,
      maxLife: 0.62,
      particleKind: kind,
    });
  }

  if (
    pk.type === 'coin_jackpot' ||
    pk.type === 'armor_fragment' ||
    pk.type === 'boss_armor' ||
    pk.type === 'skull_bone' ||
    pk.type === 'diamond_gem'
  ) {
    pushShockwaveSafe(session, {
      x: pk.x,
      y: pk.y,
      radius: 4,
      maxRadius: pk.type === 'coin_jackpot' || pk.type === 'boss_armor' ? 56 : 38,
      life: 0.32,
      maxLife: 0.32,
      color: c1,
      lineWidth: pk.type === 'coin_jackpot' || pk.type === 'boss_armor' ? 3.2 : 2.2,
    });
  }
}

function spawnPickupCollectBurst(
  session: GameSession,
  x: number,
  y: number,
  type: RoadPickupEntity['type']
) {
  const [c1, c2, c3] = getPickupPalette(type);
  const count =
    type === 'coin_jackpot' || type === 'boss_armor'
      ? 14
      : type === 'armor_fragment' || type === 'skull_bone' || type === 'diamond_gem'
      ? 10
      : 7;

  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
    const spd = 45 + Math.random() * 95;
    pushParticleSafe(session, {
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 40,
      size: 2 + Math.random() * 2.4,
      color: i % 3 === 0 ? c3 : i % 2 === 0 ? c1 : c2,
      life: 0.28 + Math.random() * 0.22,
      maxLife: 0.5,
      particleKind: type === 'armor_fragment' ? 'crit_shard' : 'spark',
    });
  }

  pushShockwaveSafe(session, {
    x,
    y,
    radius: 5,
    maxRadius: type === 'coin_jackpot' || type === 'boss_armor' ? 54 : 34,
    life: 0.24,
    maxLife: 0.24,
    color: c1,
    lineWidth: type === 'coin_jackpot' ? 3 : 2,
  });
}

function getEnemyPixelThemeColors(enemy: EnemyEntity): [string, string, string] {
  if (enemy.isBoss) return ['#ffd43b', '#ff6b6b', '#fff3bf'];
  switch (enemy.archetype) {
    case 'skeleton_knight': return ['#dee2e6', '#868e96', '#f8f9fa'];
    case 'blood_bat': return ['#ff4d6d', '#c92a2a', '#ffa8a8'];
    case 'slime_venom': return ['#51cf66', '#2b8a3e', '#b2f2bb'];
    case 'bomber_mob': return ['#ff922b', '#fa5252', '#495057'];
    case 'necromancer_mob': return ['#be4bdb', '#7048e8', '#eebefa'];
    case 'golem_stone': return ['#adb5bd', '#495057', '#ffe066'];
    case 'frost_wraith': return ['#4dabf7', '#22b8cf', '#d0ebff'];
    case 'archer_mob': return ['#94d82d', '#5c940d', '#d8f5a2'];
    case 'thrower_kunai': return ['#20c997', '#0ca678', '#c3fae8'];
    case 'thrower_hammer': return ['#f08c00', '#d9480f', '#ffec99'];
    case 'brute': return ['#ff6b6b', '#a61e4d', '#ffc9c9'];
    default: return ['#69db7c', '#2f9e44', '#b2f2bb'];
  }
}

function spawnPixelExplosion(
  session: GameSession,
  x: number,
  y: number,
  radiusScale: number,
  primaryColor: string,
  isHuge = false
) {
  const loadRatio = session.particles.length / MAX_PARTICLES;
  if (loadRatio > 0.95) return;
  const budgetScale = loadRatio > 0.78 ? 0.55 : loadRatio > 0.58 ? 0.8 : 1;
  const sparkCount = Math.max(5, Math.round((isHuge ? 24 : 12) * budgetScale));
  const blockCount = Math.max(4, Math.round((isHuge ? 18 : 9) * budgetScale));
  const emberCount = Math.max(3, Math.round((isHuge ? 14 : 6) * budgetScale));
  const smokeCount = Math.max(3, Math.round((isHuge ? 12 : 6) * budgetScale));

  // Core blinding flash burst
  pushParticleSafe(session, {
    x,
    y,
    vx: 0,
    vy: 0,
    size: Math.round((isHuge ? 34 : 20) * Math.max(0.75, radiusScale)),
    color: '#ffffff',
    life: isHuge ? 0.2 : 0.14,
    maxLife: isHuge ? 0.2 : 0.14,
    particleKind: 'flash',
    drag: 0,
  });
  pushParticleSafe(session, {
    x,
    y,
    vx: 0,
    vy: 0,
    size: Math.round((isHuge ? 46 : 26) * Math.max(0.75, radiusScale)),
    color: primaryColor,
    life: isHuge ? 0.28 : 0.2,
    maxLife: isHuge ? 0.28 : 0.2,
    particleKind: 'flash',
    drag: 0,
  });

  // Expanding shockwave blast rings
  pushShockwaveSafe(session, {
    x,
    y,
    radius: Math.max(6, Math.round(8 * radiusScale)),
    maxRadius: Math.round((isHuge ? 86 : 48) * Math.max(0.7, radiusScale)),
    life: isHuge ? 0.26 : 0.18,
    maxLife: isHuge ? 0.26 : 0.18,
    color: '#fff3bf',
    lineWidth: isHuge ? 5 : 3,
  });
  if (isHuge) {
    pushShockwaveSafe(session, {
      x,
      y,
      radius: 12,
      maxRadius: Math.round(128 * Math.max(0.8, radiusScale)),
      life: 0.36,
      maxLife: 0.36,
      color: primaryColor,
      lineWidth: 4,
    });
  }

  // High-velocity incandescent spark streaks
  for (let i = 0; i < sparkCount; i++) {
    const a = (i / sparkCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.42;
    const spd = (195 + Math.random() * 290) * radiusScale;
    const sparkLife = (isHuge ? 0.28 : 0.2) + Math.random() * 0.16;
    pushParticleSafe(session, {
      x: x + Math.cos(a) * 4,
      y: y + Math.sin(a) * 4,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      size: isHuge ? 9 : 6,
      color: i % 4 === 0 ? '#ffffff' : i % 4 === 1 ? '#fff3bf' : i % 4 === 2 ? '#ffd43b' : primaryColor,
      life: sparkLife,
      maxLife: sparkLife,
      particleKind: 'spark',
      drag: 4.8,
    });
  }

  // Tumbling fiery debris / pixel chunks
  for (let i = 0; i < blockCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = (80 + Math.random() * 175) * radiusScale;
    const blockLife = (isHuge ? 0.36 : 0.26) + Math.random() * 0.22;
    pushParticleSafe(session, {
      x: x + (Math.random() - 0.5) * 10,
      y: y + (Math.random() - 0.5) * 10,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 20,
      size: isHuge ? (i % 3 === 0 ? 10 : 7) : i % 3 === 0 ? 7 : 5,
      color:
        i % 4 === 0
          ? '#ffd43b'
          : i % 4 === 1
            ? '#ff922b'
            : i % 4 === 2
              ? '#fa5252'
              : isHuge
                ? '#2b2d30'
                : primaryColor,
      life: blockLife,
      maxLife: blockLife,
      particleKind: 'pixel',
      drag: 4.2,
    });
  }

  // Drifting glowing embers
  for (let i = 0; i < emberCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = (55 + Math.random() * 130) * radiusScale;
    const emberLife = (isHuge ? 0.55 : 0.38) + Math.random() * 0.32;
    pushParticleSafe(session, {
      x: x + (Math.random() - 0.5) * 14,
      y: y + (Math.random() - 0.5) * 14,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - (55 + Math.random() * 45),
      size: isHuge ? 4 : 3,
      color: i % 2 === 0 ? '#ffe066' : '#ff6b6b',
      life: emberLife,
      maxLife: emberLife,
      particleKind: 'ember',
      drag: 2.3,
    });
  }

  // Multi-layered billowing smoke clouds
  for (let i = 0; i < smokeCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = (24 + Math.random() * 72) * radiusScale;
    const smokeLife = (isHuge ? 0.56 : 0.4) + Math.random() * 0.28;
    pushParticleSafe(session, {
      x: x + (Math.random() - 0.5) * (isHuge ? 18 : 12),
      y: y + (Math.random() - 0.5) * (isHuge ? 18 : 12),
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - (28 + Math.random() * 24),
      size: isHuge ? (i % 2 === 0 ? 15 : 11) : i % 2 === 0 ? 10 : 7,
      color: i % 3 === 0 ? '#5c5f66' : i % 3 === 1 ? '#3d4047' : '#25262b',
      life: smokeLife,
      maxLife: smokeLife,
      particleKind: 'smoke',
      drag: 2.9,
    });
  }
}

function pushProjectileSafe(session: GameSession, pr: GameSession['projectiles'][number]) {
  const arr = session.projectiles;
  if (arr.length >= MAX_PROJECTILES_CAP) {
    // Drop non-nuke oldest projectile via O(1) overwrite to keep collision work bounded
    arr[Math.floor(Math.random() * 48)] = pr;
    return;
  }
  arr.push(pr);
}

function pushShockwaveSafe(session: GameSession, sw: GameSession['shockwaves'][number]) {
  if (session.shockwaves.length >= MAX_SHOCKWAVES) return;
  session.shockwaves.push(sw);
}

function pushLaserBeamSafe(session: GameSession, beam: GameSession['laserBeams'][number]) {
  if (session.laserBeams.length >= MAX_LASER_BEAMS) {
    session.laserBeams[0] = beam;
    return;
  }
  session.laserBeams.push(beam);
}

function pushSmitePillarSafe(session: GameSession, pil: GameSession['smitePillars'][number]) {
  if (session.smitePillars.length >= MAX_SMITE_PILLARS) return;
  session.smitePillars.push(pil);
}

function pushLightningArcSafe(session: GameSession, arc: GameSession['lightningArcs'][number]) {
  if (session.lightningArcs.length >= MAX_LIGHTNING_ARCS) return;
  session.lightningArcs.push(arc);
}

function pushHazardZoneSafe(session: GameSession, hz: GameSession['hazardZones'][number]) {
  if (session.hazardZones.length >= MAX_HAZARD_ZONES) {
    // Preserve boss warnings; overwrite oldest player zone if possible
    for (let i = 0; i < session.hazardZones.length; i++) {
      if (!session.hazardZones[i].kind.startsWith('boss_')) {
        session.hazardZones[i] = hz;
        return;
      }
    }
    return;
  }
  session.hazardZones.push(hz);
}

let lastDamageAudioMs = 0;

export function createGameSession(
  persist: PersistentState,
  heroId: HeroId,
  gameMode: GameMode = 'survival'
): GameSession {
  const computed = getHeroComputedStats(persist, heroId);
  const vehStats = getEquippedVehicleStats(persist);
  const gunStats = getEquippedGunStats(persist);
  const heroCfg = computed.base;
  const biomeId: BiomeId = persist.selectedBiomeId || 'inferno';
  const difficulty: DifficultyId = persist.difficulty || 'normal';
  const inSpecialtyBiome = heroCfg.specialtyBiomeId === biomeId;
  const equippedWing = getWingById(persist.equippedWingId);
  const wingHpBonus = equippedWing ? equippedWing.hpBonus : 0;
  const wingDmgMult = equippedWing ? 1 + equippedWing.dmgPctBonus : 1;
  const wingSpeedBonus = equippedWing ? equippedWing.speedBonus : 0;
  const wingArmorBonus = equippedWing ? equippedWing.armorBonus : 0;
  const startMaxHp = (inSpecialtyBiome ? Math.round(computed.maxHp * 1.5) : computed.maxHp) + wingHpBonus;
  const startVehicleMaxHp = Math.max(450, Math.round(vehStats.hpBonus * 2.2 + (vehStats.veh.isTank ? 560 : 280)));

  const plateSlots: VehicleArmorPlateSlot[] = ['front', 'rear', 'wheels', 'undercarriage', 'hull'];
  const vehiclePlatesHp = {} as Record<VehicleArmorPlateSlot, VehicleArmorPlateRuntime>;
  for (const sl of plateSlots) {
    const pStats = getVehiclePlateStats(persist, sl);
    const hasEquipped = !!(persist.unlockedVehicleArmorPlates?.[sl] && persist.equippedVehicleArmorPlates?.[sl]);
    vehiclePlatesHp[sl] = {
      slot: sl,
      hp: hasEquipped ? pStats.maxHp : 0,
      maxHp: pStats.maxHp,
      broken: !hasEquipped,
      hitFlash: 0,
      equipped: hasEquipped,
    };
  }

  const initialFeatures: BiomeTerrainFeature[] = [];
  let fId = 1;
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI * 2) / 7 + Math.random() * 0.4;
    const dist = 175 + Math.random() * 260;
    const isGood = i % 2 === 1;
    const kind: BiomeTerrainFeature['kind'] =
      biomeId === 'inferno'
        ? isGood
          ? 'fire_crystal'
          : i === 2
          ? 'flame_zone'
          : 'lava_pool'
        : biomeId === 'ice'
        ? isGood
          ? 'ice_crystal'
          : i === 0
          ? 'ice_water_pit'
          : i === 2
          ? 'deep_snow'
          : 'blizzard_zone'
        : biomeId === 'ocean'
        ? isGood
          ? 'pearl_bubble'
          : 'whirlpool'
        : biomeId === 'abyss_sanctum'
        ? isGood
          ? 'rage_altar'
          : i === 0
          ? 'boss_buff_dmg'
          : 'lava_pool'
        : biomeId === 'forest'
        ? isGood
          ? 'heal_pillar'
          : 'speed_pad'
        : isGood
        ? 'desert_oasis'
        : 'quicksand';
    initialFeatures.push({
      id: fId++,
      x: Math.cos(a) * dist,
      y: Math.sin(a) * dist,
      radius: isGood ? 30 : kind === 'deep_snow' || kind === 'flame_zone' ? 62 : 54,
      kind,
      life: 28,
      maxLife: 28,
      tickTimer: 0.25,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // Spawn initial tactical landmarks (Cột Hồi Máu, Ô Tăng Tốc, Rương Cổ Rong Rêu)
  const initialLandmarks: BiomeTerrainFeature['kind'][] =
    biomeId === 'ice'
      ? ['heal_pillar', 'speed_pad', 'gift_box', 'mossy_chest']
      : ['heal_pillar', 'speed_pad', 'rage_altar', 'mossy_chest'];
  initialLandmarks.forEach((lKind, idx) => {
    const ang = (idx * Math.PI * 2) / initialLandmarks.length + 0.5;
    const dist = 210 + idx * 60;
    initialFeatures.push({
      id: fId++,
      x: Math.cos(ang) * dist,
      y: Math.sin(ang) * dist,
      radius: lKind === 'heal_pillar' ? 48 : lKind === 'mossy_chest' ? 28 : lKind === 'gift_box' ? 24 : 38,
      kind: lKind,
      life: lKind === 'mossy_chest' ? 52 : 32,
      maxLife: lKind === 'mossy_chest' ? 52 : 32,
      tickTimer: 0.2,
      phase: idx * 1.4,
    });
  });

  return {
    heroId,
    heroStars: persist.heroStars?.[heroId] || 0,
    biomeId,
    difficulty,
    elapsed: 0,
    wave: 1,
    kills: 0,
    bossKills: 0,
    portalBossKills: 0,
    defeatedBosses: {},
    comboKills: 0,
    comboTimer: 0,
    bestCombo: 0,
    runCoins: 0,
    runDiamonds: 0,
    runGachaKeys: 0,
    runSkulls: 0,
    runArmorFragments: 0,
    lootedArmors: [],
    lootedVehiclePlates: [],
    paused: false,
    choosingSkill: false,
    gameOver: false,
    autoFirePaused: false,
    viewMode: 'topdown',
    dyingTimer: 0,
    deathBurstDone: false,
    spawnTimer: 0.12,
    bossTimer:
      gameMode === 'boss_rush'
        ? 3.2
        : 16.0 * getDifficultyById(difficulty).bossTimerMult,
    bossSpawnCount: 0,
    lastDemonKingWave: 0,
    destructibles: [],
    destructibleTimer: 1.5,
    destructibleNextId: 1,
    bossTelegraphs: [],
    bossTelegraphNextId: 1,
    bossPhase2Banner: null,
    bossTelegraphSfxCd: 0,
    weatherFlashAlpha: 0,
    damageStats: {},
    activeDamageSource: null,
    bossFogTimer: 0,
    bossFogMaxTimer: 0,
    gameMode,
    hitstopTimer: 0,
    impactFlashAlpha: 0,
    impactFlashColor: '#ffffff',
    perfectDodgeCd: 0,
    perfectDodgeCount: 0,
    comboFinisherCd: 0,
    comboFinisherReady: false,
    runDarkSteel: 0,
    towerFloor: gameMode === 'endless_tower' ? 1 : 0,
    towerKillsOnFloor: 0,
    towerKillsNeeded: 15,
    towerBossSpawned: false,
    towerFloorBanner: null,
    bossRushIndex: 0,
    bossRushTotal: BOSS_RUSH_ORDER.length,
    bossRushNextTimer: gameMode === 'boss_rush' ? 1.5 : 0,
    bossRushVictory: false,
    bossRushBanner: null,
    attackTimer: 0,
    lightningTimer: 2.0,
    orbitAngle: 0,
    defaultWeaponOrbitAngle: 0,
    arcaneOrbAngle: 0,
    guardianAngle: 0,
    dragonOrbAngle: 0,
    orbitalHammerAngle: 0,
    mysticCircleAngle: 0,
    maceOrbitAngle: 0,
    infernoRingAngle: 0,
    satelliteAngle: 0,
    attachmentAngle: 0,
    attachmentTick: 0,
    nextEnemyId: 1,
    screenShake: 0,
    biomeFeatures: initialFeatures,
    biomeFeatureTimer: 2.6,
    activeShrineMods: [],
    shrineOffer: null,
    shrineSpawnTimer: 22,
    shrineClaimedCount: 0,
    biomeCurrentAngle: Math.random() * Math.PI * 2,
    desertWindGustTimer: 2.4,
    desertWindPhase: 0,
    desertWindActive: false,
    vehicleAuxAngle: 0,
    spikeRingTick: 0,
    dashAfterimages: [],
    shockwaves: [],
    spikeWalls: [],
    earthWalls: [],
    tentacleStrikes: [],
    vehiclePlatesHp,
    cuteChicks: [],
    hawks: [],
    shadowClones: [],
    fireDragons: [],
    laserSalvoStreams: [],
    enemyProjectiles: [],
    hazardZones: [],
    laserBeams: [],
    smitePillars: [],
    darkTrailMarks: [],
    voidPortals: [],
    shadowBossSummons: [],
    allySkulls: [],
    skullCommandMode: 'cursor',
    skillTimers: {
      defaultWeapon: 0.35,
      hammer: 0.4,
      kunai: 0.35,
      bow: 0.5,
      bomb: 0.8,
      spikeWall: 0.4,
      laserStream: 0.5,
      orbitalHammer: 0.3,
      flameShieldTick: 0.1,
      fireDragon: 0.4,
      earthshaker: 1.0,
      titanCleave: 1.1,
      frostTrap: 1.2,
      tailwind: 1.4,
      poisonMist: 0.4,
      smokeBomb: 1.5,
      frostNova: 1.6,
      laserBeam: 1.3,
      consecration: 0.3,
      smitePillar: 1.3,
      arcaneOrbHit: 0.18,
      overdriveShot: 0.1,
      dragonTick: 0.2,
      mysticTick: 0.25,
      darkTrailTick: 0.08,
      smokeExhaustTick: 0.05,
      highTierBurst: 1.4,
      maceTick: 0.14,
      abyssSkillTick: 1.25,
      newSkillTick: 0.4,
      w10ArsenalTick: 0.3,
      ultra10Tick: 0.85,
      ultra11Tick: 0.8,
      phoenixCd: 0,
      godChestTimer: 65.0,
      abAutoNukeTimer: 1.25,
      abEyeLaserTimer: 0.45,
      abEyeLaserBurstCount: 0,
      abDarkCircleTick: 0.16,
      abTrailDmgTick: 0.28,
      abDarkVolleyTimer: 0.35,
      abShockwaveTimer: 0.85,
      abLaserDomeTimer: 1.15,
      vehicleAuxCd: 0.35,
      riskSkillTick: 2.2,
      skinSkillTick: 1.4,
      holyLance: 0.9,
      evCrescent: 0.85,
      evZenithNova: 1.6,
    },
    player: {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      facingX: 1,
      facingDir: 'right',
      aimAngle: 0,
      armorPct: Math.min(0.88, computed.armorPct + wingArmorBonus),
      radius: 21,
      hp: startMaxHp,
      maxHp: startMaxHp,
      level: 1,
      exp: 0,
      expToNext: 45,
      speed: computed.speed + wingSpeedBonus,
      baseDmg: Math.round(computed.baseDmg * wingDmgMult),
      critChance: computed.critChance,
      perLevelDmgBonus: computed.perLevelDmgBonus,
      expGainMult: computed.expMult,
      pickupRadius: 76,
      invulnTimer: 0,
      shieldTimer: 0,
      fireRateBoostTimer: 0,
      speedBoostTimer: 0,
      dmgBoostTimer: 0,
      gunOverdriveTimer: 0,
      dragonFireTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashMaxCooldown: 1.45,
      dashDirX: 1,
      dashDirY: 0,
      dashTrailTimer: 0,
      vehicleSkillCooldown: 0,
      vehicleSkillMaxCooldown: (vehStats.veh.specialSkill.cooldownSec || 8) * vehStats.cdrMult,
      heroSkillCooldown: 0,
      heroSkillMaxCooldown: heroCfg.specialSkill.cooldownSec || 9,
      heroSkill2Cooldown: 0,
      heroSkill2MaxCooldown: heroCfg.secondSpecialSkill?.cooldownSec || 16,
      skinSkillCooldown: 0,
      skinSkillMaxCooldown: computed.skinCfg?.skinSkill.cooldownSec || 9.5,
      gunSkillCooldown: 0,
      gunSkillMaxCooldown: (gunStats.gun.activeSkill.cooldownSec || 7.5) * gunStats.cdrMult,
      whirlwindTimer: 0,
      whirlwindTick: 0,
      gunShotCounter: 0,
      walkPhase: 0,
      regenAccum: 0,
      skills: { hero_default_weapon: 1 },
      skillStars: { hero_default_weapon: 1 },
      highestSkillStar: 1,
      hasMysticCircle: false,
      starDmgMult: 1,
      starCdrMult: 1,
      starAoeMult: 1,
      slowTimer: 0,
      weaponMode: 'gun',
      swordSlashTimer: 0,
      swordSlashAngle: 0,
      swordAutoCd: 0.15,
      shieldStanceBashCd: 0.4,
      shieldBlockFlash: 0,
      isFlyingAerial: false,
      aerialFlightTimer: 0,
      aerialStrikeTimer: 0,
      immortalSpikeShieldTimer: 0,
      immortalSpikeAngle: 0,
      stamina: heroId === 'abyss_sovereign' ? 300 : heroId === 'celestial_god' ? 240 : heroId === 'eclipse_valkyrie' ? 220 : heroId === 'paladin' ? 180 : 120,
      maxStamina: heroId === 'abyss_sovereign' ? 300 : heroId === 'celestial_god' ? 240 : heroId === 'eclipse_valkyrie' ? 220 : heroId === 'paladin' ? 180 : 120,
      staminaDrainRate: heroId === 'abyss_sovereign' ? 1 : heroId === 'celestial_god' || heroId === 'eclipse_valkyrie' ? 2 : heroId === 'paladin' ? 3 : 5,
      tankHatchOpen: false,
      tankSkillCooldowns: [0, 0, 0, 0, 0],
      tankCannonTimer: 0,
      tankCannonStep: 0,
      tankFortressTimer: 0,
      freezeGauge: 0,
      frozenTimer: 0,
      burnTimer: 0,
      poisonTimer: 0,
      poisonDps: 0,
      inSpecialtyBiome,
      specialtySkillCd: inSpecialtyBiome ? 1.5 : 0,
      specialtySkillMaxCd: inSpecialtyBiome ? 4.8 : 8.0,
    },
    enemies: [],
    projectiles: [],
    expOrbs: [],
    roadPickups: [],
    particles: [],
    floatingTexts: [],
    lightningArcs: [],
    vehicleHp: startVehicleMaxHp,
    vehicleMaxHp: startVehicleMaxHp,
    vehicleDestroyed: false,
    phase2Active: false,
    phase2TransformTimer: 0,
    phase2UsedHeroes: {},
    valkyrieForm: heroId === 'eclipse_valkyrie' ? 'solar' : undefined,
    valkyrieEnergy: 55,
    valkyrieTransformCd: 0,
    valkyrieTransformMaxCd: 4.0,
    valkyrieTransformTimer: 0,
    awakenedWeapons: [],
    customAwakenedWeapons: [],
    fusedCoreIds: [],
    awakenedTimers: {},
    awakenedBanner: null,
    corpses: [],
    carriedCorpse: null,
    skyLightningCd: 0,
    skyLightningMaxCd: 6.5,
    skyFireballCd: 0,
    skyFireballMaxCd: 8.5,
    skyBeamCd: 0,
    skyBeamMaxCd: 11.0,
    ultraSpecialCd: 0,
    ultraSpecialMaxCd: 15.0,
    attackPotionCd: 0,
    corpseBuffTimer: 0,
    corpseNextId: 1,
    spawnEntrance: createHeroSpawnEntrance(heroId, 0, 0),
    groundCraters: [],
    pet: createInitialPetRuntime(persist, 0, 0),
  };
}

function getHeroEntranceTheme(heroId: HeroId): {
  duration: number;
  flashAt: number;
  burstAt: number;
  dropStart: number;
  landAt: number;
  pillarCount: number;
  pillarColor: string;
  centerColor: string;
  haloColor: string;
  flashColor: string;
  craterColor: string;
  craterGlow: string;
  craterRadius: number;
  bulletCount: number;
  bulletColor: string;
} {
  switch (heroId) {
    case 'abyss_sovereign':
      return {
        duration: 2.05,
        flashAt: 1.25,
        burstAt: 1.28,
        dropStart: 1.38,
        landAt: 1.82,
        pillarCount: 5,
        pillarColor: '#ff1833',
        centerColor: '#ff4d6d',
        haloColor: '#ff1833',
        flashColor: '#ffe3e8',
        craterColor: '#090305',
        craterGlow: '#ff1833',
        craterRadius: 118,
        bulletCount: 28,
        bulletColor: '#ff1833',
      };
    case 'eclipse_valkyrie':
      return {
        duration: 1.9,
        flashAt: 1.1,
        burstAt: 1.14,
        dropStart: 1.22,
        landAt: 1.66,
        pillarCount: 6,
        pillarColor: '#ffd43b',
        centerColor: '#9c36b5',
        haloColor: '#f783ac',
        flashColor: '#fff9db',
        craterColor: '#1a0a24',
        craterGlow: '#ffd43b',
        craterRadius: 102,
        bulletCount: 24,
        bulletColor: '#ffd43b',
      };
    case 'celestial_god':
      return {
        duration: 1.85,
        flashAt: 1.05,
        burstAt: 1.1,
        dropStart: 1.18,
        landAt: 1.62,
        pillarCount: 6,
        pillarColor: '#38bdf8',
        centerColor: '#fef08a',
        haloColor: '#7dd3fc',
        flashColor: '#ffffff',
        craterColor: '#0c1f2e',
        craterGlow: '#38bdf8',
        craterRadius: 96,
        bulletCount: 22,
        bulletColor: '#7dd3fc',
      };
    case 'paladin':
      return {
        duration: 1.65,
        flashAt: 0.9,
        burstAt: 0.95,
        dropStart: 1.02,
        landAt: 1.44,
        pillarCount: 3,
        pillarColor: '#ffd43b',
        centerColor: '#fff3bf',
        haloColor: '#fcc419',
        flashColor: '#fff9db',
        craterColor: '#241a08',
        craterGlow: '#ffd43b',
        craterRadius: 88,
        bulletCount: 16,
        bulletColor: '#ffd43b',
      };
    case 'wizard':
      return {
        duration: 1.75,
        flashAt: 0.98,
        burstAt: 1.02,
        dropStart: 1.1,
        landAt: 1.54,
        pillarCount: 5,
        pillarColor: '#b197fc',
        centerColor: '#22d3ee',
        haloColor: '#d0bfff',
        flashColor: '#f3d9fa',
        craterColor: '#160b29',
        craterGlow: '#b197fc',
        craterRadius: 82,
        bulletCount: 18,
        bulletColor: '#cc5de8',
      };
    case 'thief':
      return {
        duration: 1.5,
        flashAt: 0.8,
        burstAt: 0.84,
        dropStart: 0.92,
        landAt: 1.28,
        pillarCount: 5,
        pillarColor: '#e599f7',
        centerColor: '#701a75',
        haloColor: '#f783ac',
        flashColor: '#2e0836',
        craterColor: '#120814',
        craterGlow: '#f06595',
        craterRadius: 72,
        bulletCount: 20,
        bulletColor: '#f783ac',
      };
    case 'ranger':
      return {
        duration: 1.45,
        flashAt: 0.78,
        burstAt: 0.82,
        dropStart: 0.88,
        landAt: 1.25,
        pillarCount: 4,
        pillarColor: '#51cf66',
        centerColor: '#b2f2bb',
        haloColor: '#69db7c',
        flashColor: '#ebfbee',
        craterColor: '#0e2412',
        craterGlow: '#69db7c',
        craterRadius: 68,
        bulletCount: 16,
        bulletColor: '#8ce99a',
      };
    default:
      // warrior
      return {
        duration: 1.4,
        flashAt: 0.74,
        burstAt: 0.78,
        dropStart: 0.84,
        landAt: 1.18,
        pillarCount: 3,
        pillarColor: '#ff922b',
        centerColor: '#dee2e6',
        haloColor: '#ced4da',
        flashColor: '#fff4e6',
        craterColor: '#1d1e22',
        craterGlow: '#ff922b',
        craterRadius: 84,
        bulletCount: 14,
        bulletColor: '#ffa94d',
      };
  }
}

function createHeroSpawnEntrance(heroId: HeroId, x: number, y: number): SpawnEntranceState {
  const th = getHeroEntranceTheme(heroId);
  return {
    heroId,
    elapsed: 0,
    duration: th.duration,
    startX: x,
    startY: y,
    flashFired: false,
    burstFired: false,
    landed: false,
    flashAlpha: 0,
    skyDropY: -540,
    flashColor: th.flashColor,
  };
}

function createInitialPetRuntime(persist: PersistentState, px: number, py: number): PetRuntime | null {
  const petId = persist.equippedPetId;
  if (!petId || petId === 'none' || !persist.unlockedPets?.[petId]) return null;
  const stats = getPetComputedStats(persist, petId);
  return {
    petId: stats.pet.id,
    x: px - 64,
    y: py + 12,
    vx: 0,
    vy: 0,
    facingX: 1,
    facingDir: 'right',
    aimAngle: 0,
    hp: stats.maxHp,
    maxHp: stats.maxHp,
    alive: true,
    respawnTimer: 0,
    walkPhase: 0,
    hoverPhase: 0,
    fireCd: 0.25,
    secFireCd: 0.45,
    attAngle: 0,
    attTick: 0,
    hitFlash: 0,
    shieldFlash: 0,
    activeSkillCd: 0,
    activeSkillMaxCd: stats.pet.activeSkillCooldown || 10,
    activeSkillTimer: 0,
    formation: persist.petFormation || 'orbit',
  };
}

function updateSpawnEntrance(session: GameSession, persist: PersistentState, dt: number) {
  const se = session.spawnEntrance;
  if (!se) return;
  const th = getHeroEntranceTheme(se.heroId);
  se.elapsed += dt;
  session.player.invulnTimer = Math.max(session.player.invulnTimer, 0.35);

  if (se.flashAlpha > 0) {
    se.flashAlpha = Math.max(0, se.flashAlpha - dt * 2.35);
  }

  // Trigger dramatic screen flash right as central pillar + halo reach peak!
  if (!se.flashFired && se.elapsed >= th.flashAt) {
    se.flashFired = true;
    se.flashAlpha = 1.0;
    session.screenShake = Math.max(session.screenShake, se.heroId === 'abyss_sovereign' ? 28 : 18);
    audioEngine.phase2TransformBoom();
    pushShockwaveSafe(session, {
      x: se.startX,
      y: se.startY,
      radius: 16,
      maxRadius: se.heroId === 'abyss_sovereign' ? 420 : 280,
      life: 0.42,
      maxLife: 0.42,
      color: th.centerColor,
      lineWidth: 9,
    });
  }

  // Trigger radial bullet volley firing outward right after flash!
  if (!se.burstFired && se.elapsed >= th.burstAt) {
    se.burstFired = true;
    const baseDmg = Math.max(40, Math.round(getCurrentDamage(session, persist).amount * (se.heroId === 'abyss_sovereign' ? 2.6 : 1.45)));
    for (let i = 0; i < th.bulletCount; i++) {
      const a = (i * Math.PI * 2) / th.bulletCount;
      const spd = se.heroId === 'abyss_sovereign' ? 540 : 450;
      session.projectiles.push({
        x: se.startX + Math.cos(a) * 18,
        y: se.startY + Math.sin(a) * 18,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        radius: se.heroId === 'abyss_sovereign' ? 9 : 7,
        dmg: baseDmg,
        isCrit: se.heroId === 'abyss_sovereign',
        isFireball: se.heroId === 'warrior' || se.heroId === 'abyss_sovereign',
        projKind:
          se.heroId === 'abyss_sovereign'
            ? 'abyss_orb'
            : se.heroId === 'celestial_god'
            ? 'holy_lance'
            : se.heroId === 'wizard'
            ? 'arcane_orb'
            : se.heroId === 'thief'
            ? 'kunai'
            : se.heroId === 'ranger'
            ? 'arrow'
            : 'bullet',
        angle: a,
        color: th.bulletColor,
        glowColor: th.centerColor,
        life: 0.9,
        maxLife: 0.9,
        pierce: 4,
        aoeRadius: 24,
        hitSet: new Set<EnemyEntity>(),
      });
    }
    audioEngine.heavyCannonBlast();
  }

  // Sky drop interpolation
  if (se.elapsed < th.dropStart) {
    se.skyDropY = -560;
    // Rising sparks in pillars while charging
    if (Math.random() < 0.72) {
      const pIdx = Math.floor(Math.random() * th.pillarCount);
      const ang = (pIdx * Math.PI * 2) / th.pillarCount + se.elapsed * 0.9;
      const rad = 115;
      pushParticleSafe(session, {
        x: se.startX + Math.cos(ang) * rad + (Math.random() - 0.5) * 18,
        y: se.startY + Math.sin(ang) * rad * 0.62 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 28,
        vy: -130 - Math.random() * 160,
        size: 4 + Math.random() * 3,
        color: Math.random() < 0.4 ? '#ffffff' : th.pillarColor,
        life: 0.35,
        maxLife: 0.35,
      });
    }
  } else if (!se.landed) {
    const dropFrac = Math.min(1, (se.elapsed - th.dropStart) / Math.max(0.08, th.landAt - th.dropStart));
    const eased = dropFrac * dropFrac * dropFrac; // heavy gravity acceleration!
    se.skyDropY = -560 * (1 - eased);
    // Falling speed streak particles
    if (Math.random() < 0.9) {
      pushParticleSafe(session, {
        x: session.player.x + (Math.random() - 0.5) * 28,
        y: session.player.y + se.skyDropY,
        vx: (Math.random() - 0.5) * 40,
        vy: -90 - Math.random() * 90,
        size: 4 + Math.random() * 4,
        color: Math.random() < 0.45 ? '#ffffff' : th.centerColor,
        life: 0.25,
        maxLife: 0.25,
      });
    }
    if (dropFrac >= 1) {
      se.landed = true;
      se.skyDropY = 0;
      const lx = session.player.x;
      const ly = session.player.y;
      session.screenShake = Math.max(session.screenShake, se.heroId === 'abyss_sovereign' ? 38 : 24);
      audioEngine.tombstoneSlam();
      audioEngine.heavyCannonBlast();
      if (!session.groundCraters) session.groundCraters = [];
      session.groundCraters.push({
        x: lx,
        y: ly + 8,
        radius: th.craterRadius,
        seed: Math.floor(Math.random() * 9999),
        heroId: se.heroId,
        color: th.craterColor,
        glowColor: th.craterGlow,
        life: 40,
        maxLife: 40,
      });
      if (session.groundCraters.length > 6) session.groundCraters.shift();

      // Massive crater debris + shockwaves + impact damage
      pushShockwaveSafe(session, {
        x: lx,
        y: ly + 8,
        radius: 18,
        maxRadius: th.craterRadius * 2.5,
        life: 0.48,
        maxLife: 0.48,
        color: th.craterGlow || th.haloColor,
        lineWidth: 10,
      });
      pushShockwaveSafe(session, {
        x: lx,
        y: ly + 8,
        radius: 12,
        maxRadius: th.craterRadius * 1.7,
        life: 0.36,
        maxLife: 0.36,
        color: '#ffffff',
        lineWidth: 6,
      });
      for (let k = 0; k < 56; k++) {
        const a = (k * Math.PI * 2) / 56 + (Math.random() - 0.5) * 0.25;
        const spd = 95 + Math.random() * (se.heroId === 'abyss_sovereign' ? 380 : 260);
        pushParticleSafe(session, {
          x: lx + (Math.random() - 0.5) * 24,
          y: ly + 8,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd * 0.62 - 60 - Math.random() * 90,
          size: k % 4 === 0 ? 9 : 4 + Math.random() * 4,
          color: k % 3 === 0 ? th.craterGlow : k % 2 === 0 ? '#343a40' : '#dee2e6',
          life: 0.55 + Math.random() * 0.35,
          maxLife: 0.9,
        });
      }
      const slamDmg = Math.max(60, Math.round(getCurrentDamage(session, persist).amount * (se.heroId === 'abyss_sovereign' ? 3.2 : 1.8)));
      for (let i = session.enemies.length - 1; i >= 0; i--) {
        const e = session.enemies[i];
        if (e.hp <= 0) continue;
        const d = Math.hypot(e.x - lx, e.y - ly);
        if (d <= th.craterRadius * 1.9) {
          damageEnemy(session, e, slamDmg, true, { onToast: () => {}, onOpenLevelUp: () => {}, onGameOver: () => {} });
        }
      }
    }
  }

  // Update crater fade life
  if (session.groundCraters) {
    for (let i = session.groundCraters.length - 1; i >= 0; i--) {
      session.groundCraters[i].life -= dt;
      if (session.groundCraters[i].life <= 0) session.groundCraters.splice(i, 1);
    }
  }

  if (se.elapsed >= se.duration && se.flashAlpha <= 0.01) {
    session.spawnEntrance = null;
  }
}

function updatePetRuntime(session: GameSession, persist: PersistentState, dt: number, cb: EngineCallbacks) {
  const activePetId = persist.equippedPetId;
  if (!activePetId || activePetId === 'none' || !persist.unlockedPets?.[activePetId]) {
    session.pet = null;
    return;
  }
  const stats = getPetComputedStats(persist, activePetId);
  if (!session.pet || session.pet.petId !== stats.pet.id) {
    session.pet = createInitialPetRuntime(persist, session.player.x, session.player.y);
    if (!session.pet) return;
  }
  const pet = session.pet;
  pet.maxHp = stats.maxHp;
  pet.formation = persist.petFormation || pet.formation || 'orbit';
  pet.activeSkillMaxCd = stats.activeSkillCooldown || stats.pet.activeSkillCooldown || 10;
  if (pet.activeSkillCd > 0) pet.activeSkillCd = Math.max(0, pet.activeSkillCd - dt);
  if (pet.activeSkillTimer > 0) pet.activeSkillTimer = Math.max(0, pet.activeSkillTimer - dt);
  if (pet.hp > pet.maxHp) pet.hp = pet.maxHp;
  if (pet.hitFlash > 0) pet.hitFlash = Math.max(0, pet.hitFlash - dt);
  if (pet.shieldFlash > 0) pet.shieldFlash = Math.max(0, pet.shieldFlash - dt);
  pet.hoverPhase += dt * 4.5;
  pet.attAngle += dt * (4.2 + stats.activeAttachments.length * 0.65);

  if (!pet.alive) {
    pet.respawnTimer -= dt;
    if (pet.respawnTimer <= 0) {
      pet.alive = true;
      pet.hp = pet.maxHp;
      pet.x = session.player.x - 52;
      pet.y = session.player.y + 8;
      pushShockwaveSafe(session, {
        x: pet.x,
        y: pet.y,
        radius: 8,
        maxRadius: 68,
        life: 0.28,
        maxLife: 0.28,
        color: stats.pet.glowColor,
        lineWidth: 4,
      });
      pushFloatingTextSafe(session, {
        x: pet.x,
        y: pet.y - 32,
        text: `🐾 ${stats.pet.name} HỒI SINH!`,
        color: stats.pet.glowColor,
        life: 1.0,
      });
    }
    return;
  }

  // Follow Player smoothly according to selected PetFormation
  const p = session.player;
  const form = pet.formation || 'orbit';
  let goalX = p.x;
  let goalY = p.y;
  if (form === 'vanguard') {
    const frontAng = p.aimAngle;
    goalX = p.x + Math.cos(frontAng) * 96 + Math.cos(session.elapsed * 2.1) * 14;
    goalY = p.y + Math.sin(frontAng) * 86 + Math.sin(session.elapsed * 2.1) * 10;
  } else if (form === 'flank') {
    const sideAng = p.aimAngle + (Math.sin(session.elapsed * 0.9) >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
    goalX = p.x + Math.cos(sideAng) * 82;
    goalY = p.y + Math.sin(sideAng) * 72;
  } else if (form === 'guard') {
    const backAng = p.aimAngle + Math.PI;
    goalX = p.x + Math.cos(backAng) * 58 + Math.sin(session.elapsed * 1.8) * 10;
    goalY = p.y + Math.sin(backAng) * 52;
  } else {
    const targetOffsetAng = session.elapsed * (stats.pet.kind === 'flying' ? 1.55 : 0.65) + 2.3;
    const desiredDist = stats.pet.kind === 'flying' ? 76 : 86;
    goalX = p.x + Math.cos(targetOffsetAng) * desiredDist;
    goalY = p.y + Math.sin(targetOffsetAng) * (desiredDist * 0.72);
  }
  const dx = goalX - pet.x;
  const dy = goalY - pet.y;
  const distToGoal = Math.hypot(dx, dy);
  if (distToGoal > 8) {
    const moveSpd = Math.min(distToGoal * 6.5, stats.speed * (form === 'vanguard' ? 1.12 : 1.0));
    pet.vx = (dx / distToGoal) * moveSpd;
    pet.vy = (dy / distToGoal) * moveSpd;
    pet.x += pet.vx * dt;
    pet.y += pet.vy * dt;
    pet.walkPhase += dt * (moveSpd * 0.045);
  }
  // Emergency teleport if somehow way too far away
  if (Math.hypot(p.x - pet.x, p.y - pet.y) > 520) {
    pet.x = p.x - 58;
    pet.y = p.y;
  }

  // Target nearest enemy inside upgraded Range
  let bestTarget: EnemyEntity | null = null;
  let bestDist = stats.range;
  for (let i = 0; i < session.enemies.length; i++) {
    const e = session.enemies[i];
    if (e.hp <= 0) continue;
    const d = Math.hypot(e.x - pet.x, e.y - pet.y);
    if (d < bestDist) {
      bestDist = d;
      bestTarget = e;
    }
  }

  if (bestTarget) {
    pet.aimAngle = Math.atan2(bestTarget.y - pet.y, bestTarget.x - pet.x);
    pet.facingX = bestTarget.x >= pet.x ? 1 : -1;
  } else if (Math.abs(pet.vx) > 8) {
    pet.facingX = pet.vx >= 0 ? 1 : -1;
    pet.aimAngle = Math.atan2(pet.vy, pet.vx);
  }
  pet.facingDir = pet.facingX < 0 ? 'left' : 'right';

  // Helper to fire a gun equipped on the Pet
  const firePetGun = (gunCfg: ReturnType<typeof getGunById> | null, isSecondary: boolean) => {
    const dmgBase = stats.dmg;
    const gunLv = gunCfg ? persist.gunLevels?.[gunCfg.id] || 1 : 1;
    const gunForge = gunCfg ? persist.forgedGuns?.[gunCfg.id] || 0 : 0;
    const mult = gunCfg ? (gunCfg.dmgMult * (1 + (gunLv - 1) * 0.14) * (1 + gunForge * 0.14)) : 1.0;
    const pellets = gunCfg ? Math.max(1, Math.min(6, gunCfg.pellets)) : 1;
    const spread = gunCfg ? gunCfg.spread : 0;
    const bColor = gunCfg ? gunCfg.bulletColor : stats.pet.glowColor;
    const bRad = gunCfg ? Math.max(4, gunCfg.bulletRadius) : 5.5;
    const projDmg = Math.max(12, Math.round(dmgBase * mult * (isSecondary ? 0.78 : 1.0)));

    for (let k = 0; k < pellets; k++) {
      const offset = pellets === 1 ? 0 : (k / (pellets - 1) - 0.5) * spread * 2;
      const ang = pet.aimAngle + offset;
      const spd = gunCfg?.isFireball ? 440 : 590;
      session.projectiles.push({
        x: pet.x + Math.cos(ang) * 18,
        y: pet.y + Math.sin(ang) * 18,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: bRad,
        dmg: projDmg,
        isCrit: false,
        isFireball: !!gunCfg?.isFireball,
        projKind: gunCfg?.isCryoBeam
          ? 'cryo_shard'
          : gunCfg?.isFireball
          ? 'dragon_fireball'
          : stats.pet.id === 'abyss_rover'
          ? 'abyss_orb'
          : 'bullet',
        angle: ang,
        color: bColor,
        glowColor: stats.pet.glowColor,
        life: Math.max(0.45, Math.min(1.6, stats.range / spd)),
        maxLife: Math.max(0.45, Math.min(1.6, stats.range / spd)),
        pierce: gunCfg?.pierceBonus ? Math.min(4, 1 + gunCfg.pierceBonus) : 1,
        aoeRadius: gunCfg?.aoeRadius ? Math.round(gunCfg.aoeRadius * 0.75) : 0,
        sourceLabel: `Pet: ${stats.pet.name}`,
        sourceCategory: 'pet',
        hitSet: new Set<EnemyEntity>(),
      });
    }
  };

  // Primary Gun Firing (always fires even if no gun equipped using Pet's built-in blaster!)
  pet.fireCd -= dt;
  if (bestTarget && !session.autoFirePaused && pet.fireCd <= 0) {
    const frMult = stats.primaryGun ? Math.max(0.4, stats.primaryGun.fireRateMult) : 1.0;
    pet.fireCd = Math.max(0.14, 0.56 / frMult);
    firePetGun(stats.primaryGun, false);
  }

  // Secondary Gun Firing (if equipped from weapon arsenal)
  if (stats.secondaryGun && bestTarget && !session.autoFirePaused) {
    pet.secFireCd -= dt;
    if (pet.secFireCd <= 0) {
      pet.secFireCd = Math.max(0.22, 0.72 / Math.max(0.4, stats.secondaryGun.fireRateMult));
      firePetGun(stats.secondaryGun, true);
    }
  }

  // Pet Equipped Attachments (chainsaw, barbed_wire, ram_spikes, tesla_grid, spinning_scythes)
  if (stats.activeAttachments.length > 0) {
    pet.attTick -= dt;
    if (pet.attTick <= 0) {
      pet.attTick = 0.22;
      const attR = 54 + stats.activeAttachments.length * 6;
      const attDmg = Math.max(
        18,
        Math.round(stats.dmg * (0.65 + stats.activeAttachments.length * 0.35))
      );
      for (let i = session.enemies.length - 1; i >= 0; i--) {
        const e = session.enemies[i];
        if (e.hp <= 0) continue;
        if (Math.hypot(e.x - pet.x, e.y - pet.y) <= attR + e.radius) {
          damageEnemy(session, e, attDmg, false, cb);
        }
      }
    }
  }

  // Pet Contact Damage + Shield Reflect
  for (let i = session.enemies.length - 1; i >= 0; i--) {
    const e = session.enemies[i];
    if (e.hp <= 0) continue;
    const d = Math.hypot(e.x - pet.x, e.y - pet.y);
    if (d < e.radius + 20 && pet.hitFlash <= 0) {
      const mitigated = Math.max(1, Math.round(e.dmg * (1 - stats.armorPct)));
      pet.hp -= mitigated;
      pet.hitFlash = 0.28;
      if (stats.shieldCfg) pet.shieldFlash = 0.3;
      if (stats.reflectMult > 0) {
        damageEnemy(session, e, Math.max(10, Math.round(e.dmg * stats.reflectMult)), false, cb);
      }
      if (pet.hp <= 0) {
        pet.hp = 0;
        pet.alive = false;
        pet.respawnTimer = 8.0;
        pushShockwaveSafe(session, {
          x: pet.x,
          y: pet.y,
          radius: 10,
          maxRadius: 85,
          life: 0.3,
          maxLife: 0.3,
          color: '#ff6b6b',
          lineWidth: 5,
        });
        pushFloatingTextSafe(session, {
          x: pet.x,
          y: pet.y - 28,
          text: `🐾 ${stats.pet.name} HỒI SINH (8s)`,
          color: '#ff8787',
          life: 1.2,
        });
        break;
      }
    }
  }
}

export function cyclePetFormation(session: GameSession, persist: PersistentState, cb?: EngineCallbacks): PetFormation {
  const order: PetFormation[] = ['orbit', 'vanguard', 'flank', 'guard'];
  const cur = persist.petFormation || session.pet?.formation || 'orbit';
  const next = order[(order.indexOf(cur) + 1) % order.length];
  persist.petFormation = next;
  if (session.pet) {
    session.pet.formation = next;
    const meta = getPetFormationMeta(next);
    pushFloatingTextSafe(session, {
      x: session.pet.x,
      y: session.pet.y - 34,
      text: `${meta.icon} ĐỘI HÌNH: ${meta.name.toUpperCase()}`,
      color: meta.color,
      life: 1.0,
      big: true,
    });
    cb?.onToast?.(`🐾 Đổi đội hình Pet: ${meta.name} (${meta.desc})`);
  }
  audioEngine.uiClick();
  return next;
}

export function triggerPetActiveSkill(session: GameSession, persist: PersistentState, cb: EngineCallbacks): boolean {
  const pet = session.pet;
  if (!pet || !pet.alive || session.paused || session.gameOver || session.dyingTimer > 0) return false;
  if (pet.activeSkillCd > 0) return false;
  const stats = getPetComputedStats(persist, pet.petId);
  const kind = stats.pet.activeSkillKind;
  const skillDmgMult = stats.activeSkillDmgMult || 1;
  pet.activeSkillCd = stats.activeSkillCooldown || stats.pet.activeSkillCooldown || 10;
  pet.activeSkillMaxCd = pet.activeSkillCd;
  pet.activeSkillTimer = 3.0;
  audioEngine.petSkillCast(kind);
  session.screenShake = Math.max(session.screenShake, 10);

  pushShockwaveSafe(session, {
    x: pet.x,
    y: pet.y,
    radius: 14,
    maxRadius: 155,
    life: 0.36,
    maxLife: 0.36,
    color: stats.pet.glowColor,
    lineWidth: 5,
  });
  pushFloatingTextSafe(session, {
    x: pet.x,
    y: pet.y - 38,
    text: `🐾 ${stats.pet.activeSkillName.toUpperCase()}!`,
    color: stats.pet.glowColor,
    life: 1.2,
    big: true,
  });
  const prevSrc = session.activeDamageSource;
  session.activeDamageSource = {
    key: `pet_skill_${stats.pet.id}`,
    label: `Pet: ${stats.pet.activeSkillName}`,
    category: 'pet',
    color: stats.pet.glowColor || '#74c0fc',
  };

  if (kind === 'rocket_volley') {
    for (let k = 0; k < 8; k++) {
      const ang = pet.aimAngle + (k - 3.5) * 0.24;
      session.projectiles.push({
        x: pet.x + Math.cos(ang) * 16,
        y: pet.y + Math.sin(ang) * 16,
        vx: Math.cos(ang) * 440,
        vy: Math.sin(ang) * 440,
        radius: 9,
        dmg: Math.max(40, Math.round(stats.dmg * 3.4 * skillDmgMult)),
        isCrit: true,
        isFireball: true,
        projKind: 'homing_rocket',
        angle: ang,
        color: '#ffa94d',
        glowColor: '#ff6b35',
        life: 1.8,
        maxLife: 1.8,
        pierce: 1,
        aoeRadius: 72,
        isHoming: true,
        sourceLabel: `Pet: ${stats.pet.activeSkillName}`,
        sourceCategory: 'pet',
        hitSet: new Set<EnemyEntity>(),
      });
    }
  } else if (kind === 'armor_bastion') {
    pet.hp = Math.min(pet.maxHp, pet.hp + Math.round(pet.maxHp * 0.25));
    pet.shieldFlash = 2.6;
    session.player.shieldTimer = Math.max(session.player.shieldTimer, 2.6);
    session.player.hp = Math.min(session.player.maxHp, session.player.hp + Math.round(session.player.maxHp * 0.12));
    for (let i = session.enemies.length - 1; i >= 0; i--) {
      const e = session.enemies[i];
      if (e.hp <= 0) continue;
      const d = Math.hypot(e.x - pet.x, e.y - pet.y);
      if (d <= 210) {
        const ka = Math.atan2(e.y - pet.y, e.x - pet.x);
        e.x += Math.cos(ka) * 85;
        e.y += Math.sin(ka) * 85;
        damageEnemy(session, e, Math.max(45, Math.round(stats.dmg * 2.6 * skillDmgMult)), true, cb);
      }
    }
    pushShockwaveSafe(session, {
      x: session.player.x,
      y: session.player.y,
      radius: 16,
      maxRadius: 120,
      life: 0.42,
      maxLife: 0.42,
      color: '#74c0fc',
      lineWidth: 5,
    });
  } else if (kind === 'abyss_vortex') {
    pushHazardZoneSafe(session, {
      x: pet.x + Math.cos(pet.aimAngle) * 110,
      y: pet.y + Math.sin(pet.aimAngle) * 110,
      radius: 145,
      life: 3.0,
      maxLife: 3.0,
      tickTimer: 0.15,
      dmg: Math.max(55, Math.round(stats.dmg * 2.4 * skillDmgMult)),
      kind: 'player_singularity',
      color: '#ff1e3c',
    });
    for (let i = session.enemies.length - 1; i >= 0; i--) {
      const e = session.enemies[i];
      if (e.hp <= 0) continue;
      const tx = pet.x + Math.cos(pet.aimAngle) * 110;
      const ty = pet.y + Math.sin(pet.aimAngle) * 110;
      if (Math.hypot(e.x - tx, e.y - ty) <= 240) {
        e.x += (tx - e.x) * 0.48;
        e.y += (ty - e.y) * 0.48;
        damageEnemy(session, e, Math.max(60, Math.round(stats.dmg * 3.1 * skillDmgMult)), true, cb);
      }
    }
  } else if (kind === 'emp_sweep') {
    session.enemyProjectiles = session.enemyProjectiles.filter((ep) => Math.hypot(ep.x - pet.x, ep.y - pet.y) > 220);
    pushShockwaveSafe(session, {
      x: pet.x,
      y: pet.y,
      radius: 18,
      maxRadius: 240,
      life: 0.4,
      maxLife: 0.4,
      color: '#38bdf8',
      lineWidth: 6,
    });
    for (let i = session.enemies.length - 1; i >= 0; i--) {
      const e = session.enemies[i];
      if (e.hp <= 0) continue;
      if (Math.hypot(e.x - pet.x, e.y - pet.y) <= 240) {
        e.stunTimer = Math.max(e.stunTimer, 1.5);
        damageEnemy(session, e, Math.max(40, Math.round(stats.dmg * 2.5 * skillDmgMult)), true, cb);
      }
    }
  } else if (kind === 'frost_nova') {
    pushShockwaveSafe(session, {
      x: pet.x,
      y: pet.y,
      radius: 16,
      maxRadius: 225,
      life: 0.42,
      maxLife: 0.42,
      color: '#a5f3fc',
      lineWidth: 6,
    });
    for (let k = 0; k < 10; k++) {
      const ang = (k * Math.PI * 2) / 10;
      session.projectiles.push({
        x: pet.x,
        y: pet.y,
        vx: Math.cos(ang) * 420,
        vy: Math.sin(ang) * 420,
        radius: 8,
        dmg: Math.max(38, Math.round(stats.dmg * 2.6 * skillDmgMult)),
        isCrit: false,
        isFireball: false,
        projKind: 'cryo_shard',
        angle: ang,
        color: '#a5f3fc',
        glowColor: '#74c0fc',
        life: 1.0,
        maxLife: 1.0,
        pierce: 3,
        aoeRadius: 36,
        appliesFrost: true,
        sourceLabel: `Pet: ${stats.pet.activeSkillName}`,
        sourceCategory: 'pet',
        hitSet: new Set<EnemyEntity>(),
      });
    }
    for (let i = session.enemies.length - 1; i >= 0; i--) {
      const e = session.enemies[i];
      if (e.hp <= 0) continue;
      if (Math.hypot(e.x - pet.x, e.y - pet.y) <= 225) {
        e.slowTimer = Math.max(e.slowTimer, 2.8);
        e.stunTimer = Math.max(e.stunTimer, 1.8);
        damageEnemy(session, e, Math.max(42, Math.round(stats.dmg * 2.2 * skillDmgMult)), true, cb);
      }
    }
  } else if (kind === 'solar_flare') {
    pushShockwaveSafe(session, {
      x: pet.x,
      y: pet.y,
      radius: 18,
      maxRadius: 230,
      life: 0.44,
      maxLife: 0.44,
      color: '#ffd43b',
      lineWidth: 6,
    });
    for (let k = 0; k < 16; k++) {
      const ang = (k * Math.PI * 2) / 16;
      session.projectiles.push({
        x: pet.x,
        y: pet.y,
        vx: Math.cos(ang) * 490,
        vy: Math.sin(ang) * 490,
        radius: 9,
        dmg: Math.max(60, Math.round(stats.dmg * 3.0 * skillDmgMult)),
        isCrit: true,
        isFireball: true,
        projKind: 'phoenix_flame',
        angle: ang,
        color: '#ffe066',
        glowColor: '#ff922b',
        life: 1.1,
        maxLife: 1.1,
        pierce: 4,
        aoeRadius: 48,
        sourceLabel: `Pet: ${stats.pet.activeSkillName}`,
        sourceCategory: 'pet',
        hitSet: new Set<EnemyEntity>(),
      });
    }
    session.player.fireRateBoostTimer = Math.max(session.player.fireRateBoostTimer, 3.0);
  }
  session.activeDamageSource = prevSrc;
  cb.onToast(`🐾 Pet tung chiêu: ${stats.pet.activeSkillName}!`);
  return true;
}

function spawnDestructibleProp(session: GameSession, forceChest = false) {
  if (!session.destructibles) session.destructibles = [];
  if (session.destructibles.length >= 12) return;
  const p = session.player;
  const ang = Math.random() * Math.PI * 2;
  const dist = 175 + Math.random() * 290;
  const roll = Math.random();
  const kind: DestructibleProp['kind'] = forceChest
    ? 'treasure_chest'
    : roll < 0.17
    ? 'treasure_chest'
    : roll < 0.42
    ? 'barrel'
    : roll < 0.7
    ? 'crystal'
    : 'crate';
  const baseHp = kind === 'treasure_chest' ? 95 : kind === 'crystal' ? 75 : kind === 'barrel' ? 50 : 60;
  const maxHp = Math.round(baseHp * (1 + Math.max(0, session.wave - 1) * 0.35));
  const rewardTier: 1 | 2 | 3 =
    kind === 'treasure_chest' ? (session.wave >= 5 ? 3 : 2) : session.wave >= 6 ? 2 : 1;
  session.destructibles.push({
    id: (session.destructibleNextId = (session.destructibleNextId || 1) + 1),
    kind,
    x: p.x + Math.cos(ang) * dist,
    y: p.y + Math.sin(ang) * dist,
    radius: kind === 'treasure_chest' ? 22 : kind === 'crystal' ? 18 : 19,
    hp: maxHp,
    maxHp,
    biomeId: session.biomeId,
    hitFlash: 0,
    rewardTier,
    phase: Math.random() * Math.PI * 2,
  });
}

function breakDestructibleProp(session: GameSession, prop: DestructibleProp, cb: EngineCallbacks) {
  const p = session.player;
  const lateMult = 1 + Math.max(0, session.wave - 1) * 0.38 + (session.wave >= 5 ? 0.65 : 0);
  if (prop.kind === 'treasure_chest') {
    audioEngine.treasureOpen();
    const coins = Math.round((85 + prop.rewardTier * 95) * lateMult);
    const diamonds = prop.rewardTier >= 3 ? 2 : Math.random() < 0.65 ? 1 : 0;
    const keys = session.wave >= 4 && Math.random() < 0.35 ? 1 : 0;
    session.runCoins += coins;
    session.runDiamonds += diamonds;
    session.runGachaKeys += keys;
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.16));
    pushShockwaveSafe(session, {
      x: prop.x,
      y: prop.y,
      radius: 10,
      maxRadius: 120,
      life: 0.42,
      maxLife: 0.42,
      color: '#ffd43b',
      lineWidth: 5,
    });
    pushFloatingTextSafe(session, {
      x: prop.x,
      y: prop.y - 26,
      text: `💰 +${coins} XU${diamonds > 0 ? ` +${diamonds}💎` : ''}${keys > 0 ? ` +${keys}🗝️` : ''}`,
      color: '#ffe066',
      life: 1.45,
      big: true,
    });
    cb.onToast(`🎁 Mở Rương Báu! +${coins} Xu${diamonds > 0 ? `, +${diamonds} Kim Cương` : ''}${keys > 0 ? `, +${keys} Chìa Gacha` : ''}!`);
  } else if (prop.kind === 'barrel') {
    audioEngine.crateBreak('barrel');
    session.screenShake = Math.max(session.screenShake, 9);
    const expDmg = Math.max(120, Math.round(p.baseDmg * (4.2 + session.wave * 0.6)));
    pushShockwaveSafe(session, {
      x: prop.x,
      y: prop.y,
      radius: 12,
      maxRadius: 138,
      life: 0.34,
      maxLife: 0.34,
      color: '#ff6b35',
      lineWidth: 6,
    });
    for (let i = session.enemies.length - 1; i >= 0; i--) {
      const e = session.enemies[i];
      if (e.hp <= 0) continue;
      if (Math.hypot(e.x - prop.x, e.y - prop.y) <= 138 + e.radius) {
        withDamageSource(session, 'env_barrel', 'Thùng thuốc nổ', 'other', '#ff6b35', () => {
          damageEnemy(session, e, expDmg, true, cb);
        });
      }
    }
    session.runCoins += Math.round(28 * lateMult);
  } else if (prop.kind === 'crystal') {
    audioEngine.crateBreak('crystal');
    p.speedBoostTimer = Math.max(p.speedBoostTimer, 3.0);
    p.fireRateBoostTimer = Math.max(p.fireRateBoostTimer, 3.0);
    const coins = Math.round(40 * lateMult);
    session.runCoins += coins;
    for (let k = 0; k < 3; k++) {
      session.expOrbs.push({
        x: prop.x + (Math.random() - 0.5) * 20,
        y: prop.y + (Math.random() - 0.5) * 20,
        val: 18 + session.wave * 6,
      });
    }
    pushFloatingTextSafe(session, {
      x: prop.x,
      y: prop.y - 22,
      text: `💎 +${coins} XU · BUFF TỐC!`,
      color: '#74c0fc',
      life: 1.0,
    });
  } else {
    audioEngine.crateBreak('crate');
    const coins = Math.round(35 * lateMult);
    session.runCoins += coins;
    if (Math.random() < 0.45) {
      p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.1));
    }
    for (let k = 0; k < 2; k++) {
      session.expOrbs.push({
        x: prop.x + (Math.random() - 0.5) * 18,
        y: prop.y + (Math.random() - 0.5) * 18,
        val: 14 + session.wave * 5,
      });
    }
    pushFloatingTextSafe(session, {
      x: prop.x,
      y: prop.y - 18,
      text: `📦 +${coins} XU`,
      color: '#ffd43b',
      life: 0.9,
    });
  }
  const color = prop.kind === 'treasure_chest' ? '#ffd43b' : prop.kind === 'barrel' ? '#ff6b35' : prop.kind === 'crystal' ? '#74c0fc' : '#d0a36f';
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI * 2) / 12 + Math.random() * 0.3;
    const sp = 85 + Math.random() * 140;
    pushParticleSafe(session, {
      x: prop.x,
      y: prop.y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      size: 4 + (k % 3) * 2,
      color,
      life: 0.36 + Math.random() * 0.2,
      maxLife: 0.56,
    });
  }
}

function drawGroundCrater(ctx: CanvasRenderingContext2D, cr: GroundCrater) {
  const fade = Math.min(1, cr.life / 5.0);
  const r = cr.radius;
  const ry = r * 0.62;
  ctx.save();
  ctx.translate(cr.x, cr.y);
  ctx.globalAlpha = fade;

  // Outer blast scorch halo
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.18, ry * 1.18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Raised jagged rocky rim
  ctx.fillStyle = '#2b2d30';
  ctx.strokeStyle = cr.glowColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI * 2) / 16;
    const jit = 0.92 + Math.sin(cr.seed + i * 3.7) * 0.12;
    const rx = Math.cos(a) * r * jit;
    const py = Math.sin(a) * ry * jit;
    if (i === 0) ctx.moveTo(rx, py);
    else ctx.lineTo(rx, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Deep stepped inner pit (3 layers for real 3D sunken depth!)
  ctx.fillStyle = '#181416';
  ctx.beginPath();
  ctx.ellipse(0, 2, r * 0.82, ry * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = cr.color;
  ctx.beginPath();
  ctx.ellipse(0, 5, r * 0.62, ry * 0.58, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#030203';
  ctx.beginPath();
  ctx.ellipse(0, 8, r * 0.36, ry * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glowing cracked fissures radiating out from center
  ctx.strokeStyle = cr.glowColor;
  ctx.lineWidth = 2.2;
  ctx.globalAlpha = fade * 0.85;
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI * 2) / 8 + ((cr.seed % 10) * 0.08);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.18, Math.sin(a) * ry * 0.18 + 6);
    ctx.lineTo(Math.cos(a + 0.14) * r * 0.58, Math.sin(a + 0.14) * ry * 0.58 + 2);
    ctx.lineTo(Math.cos(a - 0.06) * r * 1.12, Math.sin(a - 0.06) * ry * 1.12);
    ctx.stroke();
  }

  ctx.restore();
}

function drawSpawnEntranceEffects(
  ctx: CanvasRenderingContext2D,
  se: SpawnEntranceState,
  elapsed: number,
  isWorldLayer: boolean
) {
  const th = getHeroEntranceTheme(se.heroId);
  const sx = se.startX;
  const sy = se.startY;
  const chargeProg = Math.min(1, se.elapsed / Math.max(0.1, th.flashAt));
  const afterFlash = se.elapsed >= th.flashAt;
  const pillarFade = afterFlash ? Math.max(0, 1 - (se.elapsed - th.flashAt) / 0.55) : 1;

  if (!isWorldLayer) return;

  ctx.save();
  // Ground target circle & shadow under falling hero
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  const shadowScale = se.elapsed < th.dropStart ? 0.4 + chargeProg * 0.5 : Math.max(0.35, 1 + se.skyDropY / 600);
  ctx.ellipse(sx, sy + 10, th.craterRadius * 0.82 * shadowScale, th.craterRadius * 0.5 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  if (pillarFade > 0.02) {
    // 1. SPINNING HALO / RUNIC RINGS AROUND THE CENTER
    ctx.save();
    ctx.translate(sx, sy + 4);
    ctx.globalAlpha = pillarFade * (0.4 + chargeProg * 0.6);
    const haloR = 112 * (0.65 + chargeProg * 0.35);
    ctx.strokeStyle = th.haloColor;
    ctx.lineWidth = 4.5;
    ctx.setLineDash([18, 10]);
    ctx.beginPath();
    ctx.ellipse(0, 0, haloR, haloR * 0.58, 0, elapsed * 3.8, elapsed * 3.8 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = th.centerColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, haloR * 0.7, haloR * 0.4, 0, -elapsed * 5.2, -elapsed * 5.2 + Math.PI * 1.65);
    ctx.stroke();
    ctx.restore();

    // 2. CIRCLE OF LIGHT PILLARS (5 pillars for Abyss Sovereign & Wizard & Thief, etc.)
    const ringR = 115;
    for (let i = 0; i < th.pillarCount; i++) {
      const a = (i * Math.PI * 2) / th.pillarCount + elapsed * (se.heroId === 'abyss_sovereign' ? 0.85 : 1.15);
      const px = sx + Math.cos(a) * ringR;
      const py = sy + Math.sin(a) * ringR * 0.6;
      const w = (18 + chargeProg * 14) * pillarFade;
      ctx.save();
      ctx.globalAlpha = pillarFade * 0.88;
      // Outer crimson/themed sky column
      ctx.fillStyle = th.pillarColor;
      ctx.fillRect(px - w / 2, py - 680, w, 686);
      // Crisp bright inner core
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px - w * 0.22, py - 680, w * 0.44, 686);
      // Ground ring flare
      ctx.fillStyle = th.centerColor;
      ctx.beginPath();
      ctx.ellipse(px, py + 2, w * 0.85, w * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. GIANT CENTRAL PILLAR + FLOATING SPINNING HALO ABOVE
    const centerProg = Math.max(0, (se.elapsed - 0.15) / Math.max(0.1, th.flashAt - 0.15));
    if (centerProg > 0) {
      const cw = (34 + Math.min(1, centerProg) * 58) * pillarFade;
      ctx.save();
      ctx.globalAlpha = Math.min(1, centerProg) * pillarFade * 0.94;
      ctx.fillStyle = th.pillarColor;
      ctx.fillRect(sx - cw / 2, sy - 760, cw, 772);
      ctx.fillStyle = th.centerColor;
      ctx.fillRect(sx - cw * 0.32, sy - 760, cw * 0.64, 772);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - cw * 0.16, sy - 760, cw * 0.32, 772);

      // Rotating horizontal halo rings floating up and down around central pillar
      for (let h = 0; h < 2; h++) {
        const hy = sy - 95 - h * 110 + Math.sin(elapsed * 6 + h * 2) * 18;
        ctx.strokeStyle = h === 0 ? th.haloColor : '#ffffff';
        ctx.lineWidth = h === 0 ? 5.5 : 3;
        ctx.setLineDash(h === 0 ? [22, 12] : [12, 8]);
        ctx.beginPath();
        ctx.ellipse(sx, hy, cw * (1.25 + h * 0.35), 22 + h * 6, 0, elapsed * (h === 0 ? 5 : -6), elapsed * (h === 0 ? 5 : -6) + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

export function toggleCeaseFire(session: GameSession): boolean {
  session.autoFirePaused = !session.autoFirePaused;
  return session.autoFirePaused;
}

export function toggleCameraViewMode(session: GameSession): 'topdown' | 'character_pov' {
  session.viewMode = session.viewMode === 'topdown' ? 'character_pov' : 'topdown';
  return session.viewMode;
}

function getEffectiveBiomeMastery(session: GameSession, persist: PersistentState): number {
  const p = session.player;
  const lobbyLv = persist.biomeMasteryLevels?.[session.biomeId] || 0;
  if (session.biomeId === 'abyss_sanctum') {
    return Math.min(8, lobbyLv + (p.inSpecialtyBiome ? 3 : 0));
  }
  const runSkillId =
    session.biomeId === 'inferno'
      ? 'biome_inferno_boots'
      : session.biomeId === 'ice'
      ? 'biome_ice_grip'
      : session.biomeId === 'ocean'
      ? 'biome_ocean_fin'
      : 'biome_desert_stride';
  const runLv = p.skills[runSkillId] || 0;
  return Math.min(8, lobbyLv + runLv);
}

function getCurrentDamage(session: GameSession, persist: PersistentState) {
  const fc = getFrameStatsCache(session, persist);
  const gunId = persist.equippedGunId;
  const affinityMult =
    gunId && gunId !== 'none' && getGunBiomeAffinity(gunId) === session.biomeId ? 1.25 : 1.0;
  const isCrit = Math.random() < fc.critChance;
  const baseAmt = fc.rawBase * affinityMult;
  return {
    amount: Math.max(1, Math.round(isCrit ? baseAmt * 1.75 : baseAmt)),
    isCrit,
  };
}

function getSkillStarMultiplier(session: GameSession, skillId: string): number {
  const tier = session.player.skillStars[skillId] || 1;
  return SKILL_STAR_TIERS[tier]?.dmgBonusMult || 1;
}

export const DEFAULT_GAME_VIEW_SETTINGS: GameViewSettings = {
  cameraZoom: 1.12,
  heroScale: 1.28,
  showFps: true,
  dynamicFogEnabled: true,
  fogIntensity: 0.7,
  skyCycleEnabled: true,
  screenShakeEnabled: true,
  showDamageNumbers: true,
  showBossTelegraphs: true,
  graphicsQuality: 'balanced',
  compactMobileHud: false,
};

function recordDamageStat(
  session: GameSession,
  key: string,
  label: string,
  category: DamageStatEntry['category'],
  dmg: number,
  isCrit: boolean,
  color: string
) {
  if (dmg <= 0) return;
  if (!session.damageStats) session.damageStats = {};
  let entry = session.damageStats[key];
  if (!entry) {
    entry = { key, label, category, totalDmg: 0, hits: 0, crits: 0, maxHit: 0, color };
    session.damageStats[key] = entry;
  }
  entry.totalDmg += dmg;
  entry.hits += 1;
  if (isCrit) entry.crits += 1;
  if (dmg > entry.maxHit) entry.maxHit = dmg;
}

function withDamageSource(
  session: GameSession,
  key: string,
  label: string,
  category: DamageStatEntry['category'],
  color: string,
  fn: () => void
) {
  const prev = session.activeDamageSource;
  session.activeDamageSource = { key, label, category, color };
  try {
    fn();
  } finally {
    session.activeDamageSource = prev;
  }
}

function getProjectileDamageSourceInfo(
  pr: GameSession['projectiles'][number],
  persist: PersistentState
): { key: string; label: string; category: DamageStatEntry['category']; color: string } {
  if (pr.sourceLabel) {
    return {
      key: `src_${pr.sourceLabel}`,
      label: pr.sourceLabel,
      category: pr.sourceCategory || 'other',
      color: pr.color || '#ffd43b',
    };
  }
  switch (pr.projKind) {
    case 'hammer':
    case 'orbital_hammer':
      return { key: 'sk_hammer', label: 'Búa Xoay', category: 'skill', color: '#ffa94d' };
    case 'kunai':
    case 'phantom_shuriken':
      return { key: 'sk_kunai', label: 'Phi Tiêu / Kunai', category: 'skill', color: '#da77f2' };
    case 'arrow':
      return { key: 'sk_arrow', label: 'Mưa Tên', category: 'skill', color: '#69db7c' };
    case 'bomb':
    case 'nuke':
      return { key: 'sk_bomb', label: 'Bom / Hạt Nhân', category: 'skill', color: '#ff6b35' };
    case 'homing_rocket':
      return { key: 'sk_rocket', label: 'Tên Lửa Tầm Nhiệt', category: 'vehicle', color: '#ff922b' };
    case 'cryo_shard':
      return { key: 'sk_cryo', label: 'Mảnh Băng', category: 'skill', color: '#74c0fc' };
    case 'tesla_orb':
      return { key: 'sk_tesla', label: 'Cầu Sấm Tesla', category: 'skill', color: '#4dabf7' };
    case 'dragon_orb':
    case 'dragon_fireball':
    case 'fire_breath':
      return { key: 'sk_dragon', label: 'Hỏa Long', category: 'skill', color: '#ff6b00' };
    case 'phoenix_flame':
      return { key: 'sk_phoenix', label: 'Lửa Phượng Hoàng', category: 'skill', color: '#ff922b' };
    case 'holy_lance':
      return { key: 'sk_holy', label: 'Thánh Thương', category: 'skill', color: '#ffe066' };
    case 'crescent_slash':
    case 'crimson_slash':
    case 'boomerang_scythe':
      return { key: 'sk_slash', label: 'Kiếm Khí / Lưỡi Hái', category: 'weapon', color: '#ff4d6d' };
    case 'saw_disc':
      return { key: 'sk_saw', label: 'Đĩa Cưa', category: 'vehicle', color: '#adb5bd' };
    case 'abyss_orb':
    case 'plasma_singularity':
    case 'arcane_orb':
      return { key: 'sk_orb', label: 'Cầu Năng Lượng', category: 'skill', color: '#cc5de8' };
    case 'laser_bullet':
    case 'rail_beam':
      return { key: 'sk_laser', label: 'Tia Laser / Rail', category: 'weapon', color: '#00f0ff' };
    case 'sniper_piercer':
    case 'silver_piercer':
      return { key: 'sk_piercer', label: 'Đạn Xuyên Phá', category: 'weapon', color: '#e5dbff' };
    case 'wind_gust':
      return { key: 'sk_wind', label: 'Gió Lốc', category: 'skill', color: '#63e6be' };
    default: {
      const gunCfg = getEquippedGunStats(persist).gun;
      return {
        key: `gun_${gunCfg.id}`,
        label: gunCfg.name,
        category: 'weapon',
        color: pr.color || '#ffe066',
      };
    }
  }
}

const SKY_CYCLE_PHASES: Array<{ label: string; tint: [number, number, number, number]; fogTint: [number, number, number] }> = [
  { label: 'Bình Minh', tint: [255, 196, 130, 0.08], fogTint: [255, 210, 175] },
  { label: 'Ban Ngày', tint: [220, 240, 255, 0.03], fogTint: [220, 232, 245] },
  { label: 'Hoàng Hôn', tint: [255, 118, 56, 0.14], fogTint: [255, 148, 98] },
  { label: 'Chạng Vạng', tint: [110, 62, 168, 0.18], fogTint: [145, 108, 192] },
  { label: 'Đêm Huyền Bí', tint: [16, 26, 62, 0.24], fogTint: [78, 104, 152] },
  { label: 'Huyết Nguyệt', tint: [130, 12, 34, 0.22], fogTint: [168, 52, 74] },
];

function getSkyCycleState(elapsed: number) {
  const segDur = 45; // 45s per phase, full cycle every 4.5 minutes
  const total = SKY_CYCLE_PHASES.length;
  const f = (Math.max(0, elapsed) / segDur) % total;
  const i0 = Math.floor(f);
  const i1 = (i0 + 1) % total;
  const t = f - i0;
  const smooth = t * t * (3 - 2 * t);
  const a = SKY_CYCLE_PHASES[i0];
  const b = SKY_CYCLE_PHASES[i1];
  return {
    label: smooth < 0.5 ? a.label : b.label,
    r: Math.round(a.tint[0] + (b.tint[0] - a.tint[0]) * smooth),
    g: Math.round(a.tint[1] + (b.tint[1] - a.tint[1]) * smooth),
    b: Math.round(a.tint[2] + (b.tint[2] - a.tint[2]) * smooth),
    a: a.tint[3] + (b.tint[3] - a.tint[3]) * smooth,
    fr: Math.round(a.fogTint[0] + (b.fogTint[0] - a.fogTint[0]) * smooth),
    fg: Math.round(a.fogTint[1] + (b.fogTint[1] - a.fogTint[1]) * smooth),
    fb: Math.round(a.fogTint[2] + (b.fogTint[2] - a.fogTint[2]) * smooth),
  };
}

function damageEnemy(
  session: GameSession,
  enemy: EnemyEntity,
  dmg: number,
  isCrit: boolean,
  cb: EngineCallbacks
) {
  if (!enemy || enemy.hp <= 0) return;
  if (enemy.isBoss && (enemy.bossPortalTimer || 0) > 0) return;

  const p = session.player;
  let finalDmg = dmg;
  let finalCrit = isCrit;
  const execLv = p.skills.thf_execute_mark || 0;
  let executed = false;

  if (execLv > 0 && enemy.hp < enemy.maxHp * 0.38) {
    finalDmg = Math.round(dmg * (1.85 + execLv * 0.15));
    finalCrit = true;
    executed = true;
  }

  // Boss Divine Hexagonal Barrier Shield (triệu hồi khiên)
  if (enemy.isBoss && enemy.bossShieldTimer && enemy.bossShieldTimer > 0) {
    audioEngine.bossShieldSound();
    session.floatingTexts.push({
      x: enemy.x + (Math.random() - 0.5) * 16,
      y: enemy.y - enemy.radius - 12,
      text: '🛡️ BLOCKED!',
      color: '#66d9e8',
      life: 0.48,
      big: true,
    });
    session.shockwaves.push({
      x: enemy.x,
      y: enemy.y,
      radius: 12,
      maxRadius: enemy.radius + 22,
      life: 0.22,
      maxLife: 0.22,
      color: '#22b8cf',
      lineWidth: 4,
    });
    return;
  }

  // Elite Mob Bone Shield mitigation
  if (enemy.mobShieldTimer && enemy.mobShieldTimer > 0) {
    audioEngine.bossShieldSound();
    finalDmg = Math.max(1, Math.round(finalDmg * 0.28));
    session.floatingTexts.push({
      x: enemy.x + (Math.random() - 0.5) * 12,
      y: enemy.y - enemy.radius - 8,
      text: '🛡️ DEFLECT',
      color: '#ffe066',
      life: 0.42,
    });
  }

  // Boss primordial armor + Quỷ Vương obsidian armor reduces incoming damage and caps burst per hit
  if (enemy.isBoss) {
    const isDemonKing = enemy.bossVariant === 'demon_king';
    const isLife2 = (enemy.bossLife || 1) === 2;
    const baseBossMitigation = isDemonKing ? (isLife2 ? 0.22 : 0.26) : 0.30;
    const extraBossArmor = Math.min(0.68, enemy.bossArmorPct || 0);
    finalDmg = Math.max(1, Math.round(finalDmg * baseBossMitigation * (1 - extraBossArmor)));
    const singleHitCapPct = isDemonKing ? (isLife2 ? 0.0085 : 0.011) : 0.015;
    const maxSingleHit = Math.max(160, Math.round(enemy.maxHp * singleHitCapPct));
    if (finalDmg > maxSingleHit) finalDmg = maxSingleHit;
    if (Math.random() < 0.14) audioEngine.armorSteelClang(0.45);
  } else if (
    (enemy.archetype === 'golem_stone' || enemy.archetype === 'forest_treant') &&
    Math.random() < 0.12
  ) {
    audioEngine.armorSteelClang(0.38);
  }

  // Boss orbiting armor plates absorb & reduce burst damage!
  if (enemy.isBoss && (enemy.bossPlates || 0) > 0) {
    const plateReduction = Math.min(0.72, (enemy.bossPlates || 0) * 0.085);
    finalDmg = Math.max(1, Math.round(finalDmg * (1 - plateReduction)));
    if (Math.random() < 0.14 && enemy.bossPlates && enemy.bossPlates > 0 && finalDmg > enemy.maxHp * 0.02) {
      enemy.bossPlates -= 1;
      session.particles.push({
        x: enemy.x + (Math.random() - 0.5) * 26,
        y: enemy.y + (Math.random() - 0.5) * 26,
        vx: (Math.random() - 0.5) * 140,
        vy: -70 - Math.random() * 60,
        size: 6,
        color: '#ffd43b',
        life: 0.36,
        maxLife: 0.36,
      });
    }
  }

  enemy.hp -= finalDmg;
  enemy.hitFlash = 0.09;
  if (session.heroId === 'eclipse_valkyrie' && session.valkyrieForm === 'solar') {
    const resBonus = (p.skills.ev_corona_resonance || 0) * 0.25;
    session.valkyrieEnergy = Math.min(100, (session.valkyrieEnergy ?? 50) + 1.4 + resBonus);
  }
  const dmgSrc = session.activeDamageSource;
  if (dmgSrc) {
    recordDamageStat(session, dmgSrc.key, dmgSrc.label, dmgSrc.category, finalDmg, finalCrit, dmgSrc.color);
  } else {
    recordDamageStat(session, 'hero_other', 'Kỹ năng / Hiệu ứng khác', 'skill', finalDmg, finalCrit, '#ffd43b');
  }
  const ptLoad = session.particles.length;
  if ((finalCrit || executed) && ptLoad < MAX_PARTICLES * 0.88) {
    const shardCount = executed ? 6 : 4;
    for (let sIdx = 0; sIdx < shardCount; sIdx++) {
      const ang = (sIdx / shardCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.7;
      const spd = 120 + Math.random() * 140;
      pushParticleSafe(session, {
        x: enemy.x + (Math.random() - 0.5) * 8,
        y: enemy.y + (Math.random() - 0.5) * 8,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: executed ? 6 : 5,
        color: executed ? (sIdx % 2 === 0 ? '#ff2a4b' : '#ffffff') : sIdx % 2 === 0 ? '#ffd43b' : '#ff922b',
        life: 0.24 + Math.random() * 0.1,
        maxLife: 0.34,
        particleKind: 'crit_shard',
        drag: 7.2,
      });
    }
    if (finalCrit && session.shockwaves.length < 48 && Math.random() < 0.32) {
      session.shockwaves.push({
        x: enemy.x,
        y: enemy.y,
        radius: 6,
        maxRadius: 34,
        life: 0.16,
        maxLife: 0.16,
        color: '#ffe066',
        lineWidth: 2.5,
      });
    }
  } else if (ptLoad < MAX_PARTICLES * 0.65 && Math.random() < 0.35) {
    const ang = Math.random() * Math.PI * 2;
    pushParticleSafe(session, {
      x: enemy.x + (Math.random() - 0.5) * 6,
      y: enemy.y + (Math.random() - 0.5) * 6,
      vx: Math.cos(ang) * 95,
      vy: Math.sin(ang) * 95,
      size: 3,
      color: '#fff3bf',
      life: 0.16,
      maxLife: 0.16,
      particleKind: 'pixel',
      drag: 6,
    });
  }
  const nowMs = performance.now();
  if (nowMs - lastDamageAudioMs >= 45) {
    lastDamageAudioMs = nowMs;
    audioEngine.hitEnemy(finalCrit);
  }

  // Throttle floating damage numbers dynamically as entity/text load rises to eliminate canvas text lag
  const ftCount = session.floatingTexts.length;
  const showChance = ftCount >= 22 ? 0.04 : ftCount >= 14 ? 0.14 : 0.32;
  if (enemy.isBoss || executed || (finalCrit && ftCount < 22 && Math.random() < 0.45) || Math.random() < showChance) {
    pushFloatingTextSafe(session, {
      x: enemy.x + (Math.random() - 0.5) * 14,
      y: enemy.y - enemy.radius - 8,
      text: executed ? `☠️${finalDmg}!` : finalCrit ? `💥${finalDmg}!` : `${finalDmg}`,
      color: executed ? '#ff8787' : finalCrit ? '#ffd43b' : '#ffffff',
      life: 0.48,
      big: finalCrit || enemy.isBoss,
    });
  }

  if (enemy.hp <= 0) {
    // Mạng 2: Boss bước qua Cổng Không Gian, khoác Giáp Level 2 & tiến hóa cực mạnh!
    if (enemy.isBoss && enemy.bossHasSecondLife && (enemy.bossLife || 1) === 1) {
      const isDemonKing = enemy.bossVariant === 'demon_king';
      enemy.bossLife = 2;
      enemy.bossPortalTimer = 1.65;
      enemy.bossLevel2Armor = true;
      const initHp = enemy.bossInitialMaxHp || enemy.maxHp;
      enemy.maxHp = Math.round(initHp * (isDemonKing ? 2.65 : 2.1));
      enemy.hp = enemy.maxHp;
      enemy.speed = Math.round(enemy.speed * (isDemonKing ? 1.56 : 1.42));
      enemy.dmg = Math.round(enemy.dmg * (isDemonKing ? 2.1 : 1.52));
      enemy.bossArmorPct = Math.max(enemy.bossArmorPct || 0, isDemonKing ? 0.56 : 0.3);
      if (isDemonKing) {
        enemy.radius = Math.max(enemy.radius, 56);
        enemy.bossFrenzyDashCount = 3;
      }
      enemy.bossPlates = isDemonKing ? 16 : 12;
      enemy.bossShieldTimer = isDemonKing ? 2.1 : 1.65;
      enemy.stunTimer = 0;
      enemy.slowTimer = 0;
      enemy.skillCd = isDemonKing ? 0.08 : 0.14;
      enemy.telegraphTimer = 0;
      enemy.bossChaosFireTimer = isDemonKing ? 0.05 : 0.09;
      enemy.bossChaosDashCd = isDemonKing ? 0.32 : 0.55;
      enemy.bossReviveTimer = isDemonKing ? 2.2 : 1.8;
      enemy.bossName = isDemonKing
        ? '☠️ QUỶ VƯƠNG TỐI THƯỢNG [GIÁP LV.2]'
        : `🌀 ${enemy.bossName || 'BOSS'} [GIÁP LEVEL 2]`;
      session.voidPortals.push({
        id: session.nextEnemyId++,
        x: enemy.x,
        y: enemy.y,
        radius: Math.max(54, enemy.radius + 14),
        life: 1.8,
        maxLife: 1.8,
        kind: 'boss',
        spawnedBoss: true,
        color: '#a855f7',
        phase: 0,
        angle: 0,
      });
      audioEngine.bossPhase2Alarm();
      session.screenShake = Math.max(session.screenShake, isDemonKing ? 32 : 24);
      session.shockwaves.push(
        { x: enemy.x, y: enemy.y, radius: 22, maxRadius: isDemonKing ? 540 : 420, life: 0.7, maxLife: 0.7, color: '#0b090e', lineWidth: 13 },
        { x: enemy.x, y: enemy.y, radius: 16, maxRadius: isDemonKing ? 420 : 340, life: 0.56, maxLife: 0.56, color: '#ff1e3c', lineWidth: 9 },
        { x: enemy.x, y: enemy.y, radius: 10, maxRadius: isDemonKing ? 300 : 240, life: 0.44, maxLife: 0.44, color: '#a855f7', lineWidth: 6 }
      );
      const pCount = isDemonKing ? 68 : 48;
      for (let k = 0; k < pCount; k++) {
        const ka = (k * Math.PI * 2) / pCount;
        const spd = 150 + Math.random() * (isDemonKing ? 300 : 240);
        session.particles.push({
          x: enemy.x,
          y: enemy.y,
          vx: Math.cos(ka) * spd,
          vy: Math.sin(ka) * spd,
          size: k % 3 === 0 ? 10 : 5,
          color: k % 3 === 0 ? '#09090d' : k % 3 === 1 ? '#ff1e3c' : '#9c36b5',
          life: 0.6 + Math.random() * 0.28,
          maxLife: 0.88,
        });
      }
      session.floatingTexts.push({
        x: enemy.x,
        y: enemy.y - enemy.radius - 34,
        text: isDemonKing ? '🌀 QUỶ VƯƠNG QUA CỔNG · GIÁP LV.2!' : '🌀 MỞ CỔNG KHÔNG GIAN · GIÁP LV.2!',
        color: '#e599f7',
        life: 1.8,
        big: true,
      });
      session.bossPhase2Banner = {
        text: isDemonKing ? 'QUỶ VƯƠNG · GIAI ĐOẠN 2!' : `${enemy.bossName || 'BOSS'} · GIAI ĐOẠN 2!`,
        color: isDemonKing ? '#ff1e3c' : '#e599f7',
        timer: 2.8,
        maxTimer: 2.8,
      };
      session.weatherFlashAlpha = Math.max(session.weatherFlashAlpha || 0, 0.55);
      cb.onToast(
        isDemonKing
          ? '🌀☠️ QUỶ VƯƠNG BƯỚC QUA CỔNG KHÔNG GIAN, KHOÁC GIÁP HẮC ÁM LEVEL 2!'
          : '🌀 BOSS TRIỆU HỒI CỔNG KHÔNG GIAN, BUFF GIÁP CHUYỂN SANG LEVEL 2!'
      );
      return;
    }

    session.kills += 1;
    session.comboKills += 1;
    session.comboTimer = 3.6;
    if (session.comboKills > session.bestCombo) session.bestCombo = session.comboKills;
    if (enemy.isBoss) {
      session.bossKills += 1;
      const bossKey = enemy.bossVariant || 'overlord';
      if (!session.defeatedBosses) session.defeatedBosses = {};
      session.defeatedBosses[bossKey] = (session.defeatedBosses[bossKey] || 0) + 1;
      if (enemy.isSummonedBoss) {
        session.portalBossKills = (session.portalBossKills || 0) + 1;
      }
      const hit5BossMilestone =
        (session.bossKills > 0 && session.bossKills % 5 === 0) ||
        (enemy.isSummonedBoss && (session.portalBossKills || 0) > 0 && (session.portalBossKills || 0) % 5 === 0);
      if (hit5BossMilestone) {
        p.aerialFlightTimer = 20.0;
        p.isFlyingAerial = true;
        p.aerialStrikeTimer = 0.05;
        p.invulnTimer = Math.max(p.invulnTimer, 2.2);
        p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.25));
        audioEngine.heavyTierSkill(10);
        session.screenShake = Math.max(session.screenShake, 16);
        session.shockwaves.push(
          { x: p.x, y: p.y, radius: 18, maxRadius: 270, life: 0.5, maxLife: 0.5, color: '#ffe066', lineWidth: 7 },
          { x: p.x, y: p.y, radius: 12, maxRadius: 195, life: 0.4, maxLife: 0.4, color: '#ff1e3c', lineWidth: 5 },
          { x: p.x, y: p.y, radius: 8, maxRadius: 145, life: 0.34, maxLife: 0.34, color: '#3bc9db', lineWidth: 4 }
        );
        session.floatingTexts.push({
          x: p.x,
          y: p.y - 54,
          text: '⚔️✨ SONG KIẾM HỢP BÍCH · PHI THĂNG 20S!',
          color: '#ffe066',
          life: 1.7,
          big: true,
        });
        cb.onToast('🦅⚔️ HẠ 5 BOSS! SONG KIẾM HỢP BÍCH PHI THĂNG 20S — ĐÁNH TỪ TRÊN CAO!');
      }
    }
    const execBonusCoin = executed ? 4 : 0;
    const lateWaveMult =
      session.wave <= 2
        ? 1.25 + (session.wave - 1) * 0.35
        : 1 + Math.max(0, session.wave - 1) * 0.62 + Math.pow(Math.max(0, session.wave - 3), 1.32) * 0.42;
    const baseCoin = enemy.isBoss ? 260 + session.wave * 115 : enemy.isBrute ? 24 : 7;
    const greedLv = p.skills.thf_greed_mastery || 0;
    const rushBonusMult = enemy.isBoss && session.gameMode === 'boss_rush' ? 1.65 : 1;
    const coinDrop = Math.round(baseCoin * lateWaveMult * rushBonusMult * (1 + greedLv * 0.4)) + execBonusCoin;
    session.runCoins += coinDrop;
    if (enemy.isBoss && session.gameMode === 'boss_rush' && !session.bossRushVictory) {
      const total = BOSS_RUSH_ORDER.length;
      const defeatedCount = Math.min(total, (session.bossRushIndex || 0) + 1);
      session.bossRushIndex = defeatedCount;
      session.runDiamonds += 3;
      if (defeatedCount % 2 === 0) session.runGachaKeys += 1;
      if (defeatedCount % 3 === 0) session.runDarkSteel = (session.runDarkSteel || 0) + 1;
      p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.2));
      p.invulnTimer = Math.max(p.invulnTimer, 1.2);
      session.hitstopTimer = Math.max(session.hitstopTimer || 0, 0.06);
      session.impactFlashAlpha = Math.max(session.impactFlashAlpha || 0, 0.28);
      session.impactFlashColor = defeatedCount >= total ? '#ffd43b' : '#ff6b6b';
      session.screenShake = Math.max(session.screenShake, defeatedCount >= total ? 22 : 14);
      if (defeatedCount >= total) {
        session.bossRushVictory = true;
        session.gameOver = true;
        session.paused = true;
        session.runCoins += 500000;
        session.runDiamonds += 250;
        session.runDarkSteel = (session.runDarkSteel || 0) + 20;
        session.runGachaKeys += 15;
        session.runArmorFragments += 10;
        audioEngine.bossSignatureSpawn('sky_dragon');
        session.shockwaves.push(
          { x: p.x, y: p.y, radius: 18, maxRadius: 380, life: 0.65, maxLife: 0.65, color: '#ffd43b', lineWidth: 8 },
          { x: p.x, y: p.y, radius: 10, maxRadius: 270, life: 0.5, maxLife: 0.5, color: '#ff4d6d', lineWidth: 6 }
        );
        session.bossRushBanner = {
          text: `CHIẾN THẮNG BOSS RUSH (${total}/${total})! +500K XU · +250 KC · +20 ĐÁ HẮC THIẾT`,
          timer: 4.0,
          maxTimer: 4.0,
        };
        cb.onToast(`🏆 CHIẾN THẮNG BOSS RUSH! Hạ gục cả ${total} Boss!`);
        cb.onGameOver(session.runCoins, session.runSkulls, session.runDiamonds, session.runGachaKeys);
      } else {
        const nextVariant = BOSS_RUSH_ORDER[defeatedCount];
        const nextName = BOSS_SKILL_POOLS[nextVariant]?.name || nextVariant;
        session.bossRushNextTimer = 2.0;
        session.bossRushBanner = {
          text: `HẠ BOSS ${defeatedCount}/${total}! · TIẾP THEO: ${nextName}`,
          timer: 2.3,
          maxTimer: 2.3,
        };
        cb.onToast(`⚔️ Hạ gục Boss ${defeatedCount}/${total}! Sắp xuất hiện: ${nextName}`);
      }
    }
    if (session.gameMode === 'endless_tower') {
      const fl = Math.max(1, session.towerFloor || 1);
      session.towerKillsOnFloor = (session.towerKillsOnFloor || 0) + 1;
      const needed = session.towerKillsNeeded || 15;
      const isBossFloor = fl % 3 === 0;
      const liveBoss = session.enemies.some((em) => em !== enemy && em.isBoss && em.hp > 0);
      const readyToAdvance =
        session.towerKillsOnFloor >= needed && (!isBossFloor || (!!session.towerBossSpawned && !liveBoss));
      if (readyToAdvance) {
        const cleared = fl;
        const nextFl = fl + 1;
        const coinBonus = 1500 + cleared * 900;
        const darkSteelBonus = 1 + Math.floor(cleared / 3) + (cleared % 5 === 0 ? 2 : 0);
        session.runCoins += coinBonus;
        session.runDarkSteel = (session.runDarkSteel || 0) + darkSteelBonus;
        if (cleared % 5 === 0) session.runDiamonds += 15;
        session.towerFloor = nextFl;
        session.towerKillsOnFloor = 0;
        session.towerKillsNeeded = 12 + nextFl * 3;
        session.towerBossSpawned = false;
        p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.15));
        p.invulnTimer = Math.max(p.invulnTimer, 0.9);
        session.hitstopTimer = Math.max(session.hitstopTimer || 0, 0.06);
        session.impactFlashAlpha = Math.max(session.impactFlashAlpha || 0, 0.28);
        session.impactFlashColor = '#e879f9';
        session.screenShake = Math.max(session.screenShake, 16);
        audioEngine.bossSignatureSpawn('sky_dragon');
        session.shockwaves.push(
          { x: p.x, y: p.y, radius: 16, maxRadius: 290, life: 0.48, maxLife: 0.48, color: '#fbbf24', lineWidth: 6 },
          { x: p.x, y: p.y, radius: 10, maxRadius: 210, life: 0.38, maxLife: 0.38, color: '#e879f9', lineWidth: 4.5 }
        );
        session.towerFloorBanner = {
          text: `VƯỢT TẦNG ${cleared}! +${darkSteelBonus} ĐÁ HẮC THIẾT · +${coinBonus.toLocaleString()} XU`,
          timer: 3.4,
          maxTimer: 3.4,
        };
        cb.onToast(`🗼 Chinh phục Tầng ${cleared}! Tiến lên Tầng ${nextFl} (+${darkSteelBonus} Đá Hắc Thiết)!`);
      }
    }
    if (enemy.isBoss && session.wave >= 5) {
      session.runDiamonds += 1 + Math.floor((session.wave - 5) / 2);
      if (Math.random() < 0.55) session.runGachaKeys += 1;
    }
    if (greedLv > 0) {
      p.hp = Math.min(p.maxHp, p.hp + 5 * greedLv);
    }

    const venomBurstLv = p.skills.thf_venom_burst || 0;
    if (venomBurstLv > 0 && enemy.poisonTimer > 0) {
      const burstRad = 85 + venomBurstLv * 12;
      session.shockwaves.push({ x: enemy.x, y: enemy.y, radius: 10, maxRadius: burstRad, life: 0.28, maxLife: 0.28, color: '#51cf66', lineWidth: 3 });
      for (const other of session.enemies) {
        if (other !== enemy && other.hp > 0 && Math.hypot(other.x - enemy.x, other.y - enemy.y) <= burstRad + other.radius) {
          other.poisonTimer = Math.max(other.poisonTimer, 2.5);
          other.poisonDps = Math.max(other.poisonDps, Math.round(p.baseDmg * (0.4 + venomBurstLv * 0.15)));
        }
      }
    }

    if (
      session.comboKills === 10 ||
      session.comboKills === 15 ||
      session.comboKills === 25 ||
      session.comboKills === 50 ||
      (session.comboKills >= 75 && session.comboKills % 25 === 0)
    ) {
      const isFeverMilestone = session.comboKills >= 15;
      const comboBonus = Math.min(260, session.comboKills * (isFeverMilestone ? 3 : 2));
      session.runCoins += comboBonus;
      if (isFeverMilestone) {
        p.speedBoostTimer = Math.max(p.speedBoostTimer, 3.8);
        p.fireRateBoostTimer = Math.max(p.fireRateBoostTimer, 3.8);
        p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.08));
        session.shockwaves.push({
          x: p.x,
          y: p.y,
          radius: 14,
          maxRadius: 155,
          life: 0.36,
          maxLife: 0.36,
          color: '#ff6b6b',
          lineWidth: 4.5,
        });
      }
      session.floatingTexts.push({
        x: p.x,
        y: p.y - 44,
        text: isFeverMilestone
          ? `🔥 CUỒNG CHIẾN x${session.comboKills}! +${comboBonus} XU`
          : `🔥 COMBO x${session.comboKills}! +${comboBonus} XU`,
        color: isFeverMilestone ? '#ff8787' : '#ffe066',
        life: 1.15,
        big: true,
      });
    }
    if (session.comboKills > 0 && session.comboKills % 20 === 0 && (session.comboFinisherCd || 0) <= 0) {
      triggerComboFinisher(session, undefined, cb, true);
    }

    const bloodLv = p.skills.war_bloodthirst || 0;
    if (bloodLv > 0) {
      p.hp = Math.min(p.maxHp, p.hp + 3 * bloodLv);
    }
    const abyssHarvestLv = p.skills.ab_blood_harvest || 0;
    if (abyssHarvestLv > 0) {
      p.hp = Math.min(p.maxHp, p.hp + 6 * abyssHarvestLv);
    }

    const orbCount = enemy.isBoss ? 14 : enemy.isBrute ? 4 : 1;
    for (let i = 0; i < orbCount; i++) {
      session.expOrbs.push({
        x: enemy.x + (Math.random() - 0.5) * 26,
        y: enemy.y + (Math.random() - 0.5) * 26,
        val: Math.ceil(enemy.expVal / orbCount),
      });
    }

    // Drop interactive enemy corpse that hero can pick up, eat, or throw!
    if (!enemy.isBoss && Math.random() < (enemy.isBrute ? 0.82 : 0.45)) {
      if (!session.corpses) session.corpses = [];
      if (session.corpses.length >= 18) session.corpses.shift();
      const corpseColor =
        enemy.archetype === 'forest_treant' ? '#5c3d2e'
        : enemy.archetype === 'moss_goblin' ? '#40c057'
        : enemy.archetype === 'thorn_spider' ? '#495057'
        : enemy.archetype === 'bark_archer' ? '#8d6e63'
        : enemy.archetype === 'spore_mushroom' ? '#e599f7'
        : enemy.archetype === 'slime_venom' ? '#51cf66'
        : enemy.archetype === 'blood_bat' ? '#e03131'
        : enemy.archetype === 'frost_wraith' || enemy.archetype === 'frost_stalker' ? '#74c0fc'
        : enemy.isBrute ? '#f59f00'
        : '#69db7c';
      session.corpses.push({
        id: session.corpseNextId++,
        x: enemy.x,
        y: enemy.y,
        archetype: enemy.archetype,
        color: corpseColor,
        radius: enemy.isBrute ? 16 : 12,
        healPct: enemy.isBrute ? 0.22 : 0.13,
        dmgPower: Math.max(90, Math.round(p.baseDmg * (enemy.isBrute ? 4.8 : 3.2))),
        throwDmg: Math.max(90, Math.round(p.baseDmg * (enemy.isBrute ? 4.8 : 3.2))),
        life: 16,
        maxLife: 16,
        bobPhase: Math.random() * Math.PI * 2,
      });
    }

    // 5-kill & 10-kill guaranteed coin drop cadence + skull/chest drops
    if (enemy.isBoss) {
      session.roadPickups.push({
        x: enemy.x,
        y: enemy.y,
        type: 'god_chest',
        bobPhase: 0,
      });
      spawnRoadPickupAnimated(session, {
        x: enemy.x + 26,
        y: enemy.y - 12,
        type: 'coin_jackpot',
        bobPhase: 0.4,
        val: Math.round((250 + session.wave * 95) * lateWaveMult),
      }, true);
      const bossSkulls = 2 + Math.min(4, Math.floor(session.wave / 3));
      for (let sk = 0; sk < bossSkulls; sk++) {
        spawnRoadPickupAnimated(session, {
          x: enemy.x + (Math.random() - 0.5) * 48,
          y: enemy.y + (Math.random() - 0.5) * 48,
          type: 'skull_bone',
          bobPhase: Math.random() * Math.PI,
          val: 1,
        }, true);
      }
      spawnRoadPickupAnimated(session, {
        x: enemy.x - 28,
        y: enemy.y + 14,
        type: 'armor_fragment',
        bobPhase: 0.8,
        val: 1,
      }, true);
      const droppedArmorId = getBossArmorForBossVariant(enemy.bossVariant);
      spawnRoadPickupAnimated(session, {
        x: enemy.x + 28,
        y: enemy.y + 18,
        type: 'boss_armor',
        bobPhase: 1.2,
        armorId: droppedArmorId,
      }, true);
      // Roll a Universal Vehicle Armor Plate drop from Boss chest/kill (boosted by Hero Luck & Difficulty!)
      const heroStars = session.heroStars || 0;
      const heroCfg = HEROES.find((h) => h.id === session.heroId);
      const heroLuck = getHeroLuckBonus(session.heroId, heroStars, heroCfg?.unlockCost);
      const diffDropLuck = getDifficultyById(session.difficulty).dropLuckMult;
      const effectiveDropLuck = diffDropLuck * heroLuck.dropLuckMult;

      if (Math.random() < Math.min(0.98, 0.45 * effectiveDropLuck)) {
        const pickedPlate = VEHICLE_ARMOR_PLATES[Math.floor(Math.random() * VEHICLE_ARMOR_PLATES.length)];
        if (!session.lootedVehiclePlates) session.lootedVehiclePlates = [];
        if (!session.lootedVehiclePlates.includes(pickedPlate.slot)) {
          session.lootedVehiclePlates.push(pickedPlate.slot);
        }
        // Repair or boost active plate in this run as immediate combat reward
        const activePl = session.vehiclePlatesHp[pickedPlate.slot];
        if (activePl) {
          activePl.equipped = true;
          activePl.broken = false;
          activePl.hp = activePl.maxHp;
        }
        session.floatingTexts.push({
          x: enemy.x,
          y: enemy.y - 44,
          text: `🛡️ RƠI ${pickedPlate.name}!`,
          color: '#74c0fc',
          life: 1.65,
          big: true,
        });
        cb.onToast(`🛡️ NHẶT TỪ RƯƠNG BOSS: ${pickedPlate.name} — Đã gắn bảo vệ trực tiếp lên xe!`);
      }
      // Boss Diamonds & Gacha Keys scaled generously by Hero Luck & Difficulty!
      const baseDiamonds = 12 + Math.min(28, session.wave * 2);
      const bossDiamonds = Math.round(baseDiamonds * Math.min(2.8, Math.max(1, Math.sqrt(effectiveDropLuck))));
      const keysAwarded = 1 + (effectiveDropLuck >= 2.2 && Math.random() < 0.45 ? 1 : 0);
      session.runGachaKeys += keysAwarded;
      session.runDiamonds += bossDiamonds;
      session.floatingTexts.push({
        x: p.x,
        y: p.y - 38,
        text: `🔑 +${keysAwarded} CHÌA GACHA · 💎 +${bossDiamonds} KIM CƯƠNG!`,
        color: '#22d3ee',
        life: 1.5,
        big: true,
      });
      session.screenShake = Math.max(session.screenShake, 12);
      cb.onToast(`👑 HẠ BOSS! +${keysAwarded} Chìa Gacha, +${bossDiamonds} Kim Cương, Rương Thần & Giáp Boss (+${coinDrop} Xu)!`);
    } else {
      const heroStars = session.heroStars || 0;
      const heroCfg = HEROES.find((h) => h.id === session.heroId);
      const heroLuck = getHeroLuckBonus(session.heroId, heroStars, heroCfg?.unlockCost);
      const diffDropLuck = getDifficultyById(session.difficulty).dropLuckMult;
      const effectiveDropLuck = diffDropLuck * heroLuck.dropLuckMult;
      const luckCoinMult = Math.min(2.4, 0.8 + heroLuck.dropLuckMult * 0.2);

      if (session.kills % 10 === 0) {
        const jackpotVal = Math.round((140 + session.wave * 55) * lateWaveMult * luckCoinMult);
        spawnRoadPickupAnimated(session, {
          x: enemy.x,
          y: enemy.y,
          type: 'coin_jackpot',
          bobPhase: 0,
          val: jackpotVal,
        });
        session.floatingTexts.push({
          x: enemy.x,
          y: enemy.y - 24,
          text: `💰 RƠI NHIỀU TIỀN! (+${jackpotVal})`,
          color: '#ffd43b',
          life: 1.0,
          big: true,
        });
      } else if (session.kills % 5 === 0) {
        const coinVal = Math.round((40 + session.wave * 18) * lateWaveMult * luckCoinMult);
        spawnRoadPickupAnimated(session, {
          x: enemy.x,
          y: enemy.y,
          type: 'coin_drop',
          bobPhase: 0,
          val: coinVal,
        });
      }

      // Rare Diamond drop from normal mobs & brutes, scaled by hero drop luck
      const diaChance = (enemy.isBrute ? 0.075 : 0.028) * Math.min(3.4, effectiveDropLuck);
      if (Math.random() < diaChance) {
        spawnRoadPickupAnimated(session, {
          x: enemy.x + (Math.random() - 0.5) * 14,
          y: enemy.y + (Math.random() - 0.5) * 14,
          type: 'diamond_gem',
          bobPhase: Math.random() * Math.PI,
          val: enemy.isBrute ? 2 : 1,
        });
      }

      const skullChance = session.heroId === 'abyss_sovereign' ? (enemy.isBrute ? 0.55 : 0.34) : 0;
      if (session.wave >= 3 && Math.random() < skullChance) {
        spawnRoadPickupAnimated(session, {
          x: enemy.x + (Math.random() - 0.5) * 16,
          y: enemy.y + (Math.random() - 0.5) * 16,
          type: 'skull_bone',
          bobPhase: Math.random() * Math.PI,
          val: 1,
        });
      } else if (Math.random() < 0.045) {
        spawnRoadPickupAnimated(session, {
          x: enemy.x,
          y: enemy.y,
          type: Math.random() < 0.35 ? 'heal_kit' : 'skill_scroll',
          bobPhase: 0,
        });
      }
    }

    const [c1, c2, c3] = getEnemyPixelThemeColors(enemy);
    const ptHeadroom = session.particles.length < MAX_PARTICLES * 0.85;
    const burstCount = enemy.isBoss ? 38 : ptHeadroom ? 12 : 6;
    for (let k = 0; k < burstCount; k++) {
      const ang = (k / burstCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const spd = (enemy.isBoss ? 90 : 55) + Math.random() * (enemy.isBoss ? 220 : 145);
      const isCritFinish = finalCrit || executed || enemy.isBoss;
      const pKind =
        k % 4 === 0
          ? isCritFinish
            ? 'crit_shard'
            : 'spark'
          : k % 5 === 0
            ? 'smoke'
            : 'pixel';
      pushParticleSafe(session, {
        x: enemy.x + (Math.random() - 0.5) * (enemy.isBoss ? 18 : 6),
        y: enemy.y + (Math.random() - 0.5) * (enemy.isBoss ? 18 : 6),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (pKind === 'smoke' ? 20 : 0),
        size: enemy.isBoss ? (k % 2 === 0 ? 7 : 5) : k % 3 === 0 ? 5 : 4,
        color: pKind === 'smoke' ? '#343a40' : k % 3 === 0 ? c1 : k % 3 === 1 ? c2 : c3,
        life: pKind === 'smoke' ? 0.48 : 0.34 + Math.random() * 0.14,
        maxLife: 0.48,
        particleKind: pKind,
        drag: pKind === 'smoke' ? 3.5 : 5.4,
      });
    }
    if (finalCrit || executed || enemy.isBoss) {
      pushParticleSafe(session, {
        x: enemy.x,
        y: enemy.y,
        vx: 0,
        vy: -12,
        size: enemy.isBoss ? 11 : 7,
        color: executed ? '#ff4d6d' : '#fff3bf',
        life: 0.24,
        maxLife: 0.24,
        particleKind: 'spark',
        drag: 4,
      });
    }
  }
}

function updateAllySkulls(
  session: GameSession,
  persist: PersistentState,
  dt: number,
  cb: EngineCallbacks,
  input?: InputState
) {
  if (!session.allySkulls || session.allySkulls.length === 0) return;
  const p = session.player;
  const mode = session.skullCommandMode || 'cursor';
  const dmgBase = Math.max(25, Math.round(getCurrentDamage(session, persist).amount * 1.65));

  const cursorAnchorX = input?.aim.active ? input.aim.worldX : p.x + Math.cos(p.aimAngle) * 230;
  const cursorAnchorY = input?.aim.active ? input.aim.worldY : p.y + Math.sin(p.aimAngle) * 230;

  for (let i = session.allySkulls.length - 1; i >= 0; i--) {
    const sk = session.allySkulls[i];
    sk.life -= dt;
    if (sk.life <= 0) {
      session.allySkulls.splice(i, 1);
      continue;
    }
    sk.phase += dt * 7.5;
    if (sk.attackCd > 0) sk.attackCd -= dt;
    if (sk.biteTimer > 0) sk.biteTimer -= dt;
    sk.dmg = Math.max(sk.dmg, dmgBase);

    // Choose target enemy according to player's command mode
    let target: EnemyEntity | null = null;
    let bestScore = Infinity;

    if (mode === 'cursor') {
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        const dCursor = Math.hypot(e.x - cursorAnchorX, e.y - cursorAnchorY);
        if (dCursor <= 290 && dCursor < bestScore) {
          bestScore = dCursor;
          target = e;
        }
      }
    } else if (mode === 'guard') {
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        const dPlayer = Math.hypot(e.x - p.x, e.y - p.y);
        if (dPlayer <= 250 && dPlayer < bestScore) {
          bestScore = dPlayer;
          target = e;
        }
      }
      // Intercept enemy projectiles near this guard skull
      for (let ep = session.enemyProjectiles.length - 1; ep >= 0; ep--) {
        const proj = session.enemyProjectiles[ep];
        if (Math.hypot(proj.x - sk.x, proj.y - sk.y) <= 30 + proj.radius) {
          session.enemyProjectiles.splice(ep, 1);
          sk.biteTimer = 0.16;
        }
      }
    } else {
      // 'hunt': seek bosses or nearest enemy across entire arena and swarm them
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        const dSkull = Math.hypot(e.x - sk.x, e.y - sk.y);
        const priority = e.isBoss ? dSkull * 0.42 : dSkull;
        if (dSkull <= 1850 && priority < bestScore) {
          bestScore = priority;
          target = e;
        }
      }
    }

    const total = session.allySkulls.length;
    const slotAngle = session.elapsed * 2.2 + (i * Math.PI * 2) / Math.max(1, total);

    if (target) {
      const dx = target.x - sk.x;
      const dy = target.y - sk.y;
      const dist = Math.hypot(dx, dy) || 1;
      const desiredDist = target.radius + 26;
      const moveSpeed = mode === 'hunt' ? 355 : 320;
      if (dist > desiredDist) {
        sk.vx = (dx / dist) * moveSpeed;
        sk.vy = (dy / dist) * moveSpeed;
      } else {
        const orbitSp = 120;
        sk.vx = (-dy / dist) * orbitSp * (i % 2 === 0 ? 1 : -1);
        sk.vy = (dx / dist) * orbitSp * (i % 2 === 0 ? 1 : -1);
      }
      sk.x += sk.vx * dt;
      sk.y += sk.vy * dt;
      sk.facingX = dx >= 0 ? 1 : -1;

      if (sk.attackCd <= 0) {
        if (dist <= target.radius + 44) {
          sk.attackCd = 0.42;
          sk.biteTimer = 0.22;
          damageEnemy(session, target, Math.round(sk.dmg * 1.3), true, cb);
          target.slowTimer = Math.max(target.slowTimer, 0.7);
        } else if (dist <= 320) {
          sk.attackCd = 0.56;
          sk.biteTimer = 0.16;
          const a = Math.atan2(dy, dx);
          session.projectiles.push({
            x: sk.x,
            y: sk.y,
            vx: Math.cos(a) * 520,
            vy: Math.sin(a) * 520,
            radius: 7,
            dmg: sk.dmg,
            isCrit: sk.variant === 'crimson_skull',
            isFireball: false,
            projKind: 'abyss_orb',
            angle: a,
            color: mode === 'guard' ? '#63e6be' : mode === 'hunt' ? '#ff4d6d' : '#ffd43b',
            glowColor: '#ffffff',
            life: 0.65,
            maxLife: 0.65,
            pierce: 2,
            aoeRadius: 18,
            hitSet: new Set(),
          });
        }
      }
    } else {
      const anchorX =
        mode === 'cursor'
          ? cursorAnchorX + Math.cos(slotAngle) * (34 + (i % 3) * 14)
          : mode === 'guard'
          ? p.x + Math.cos(slotAngle) * (66 + (i % 2) * 16)
          : p.x + Math.cos(slotAngle) * (105 + (i % 3) * 22);
      const anchorY =
        mode === 'cursor'
          ? cursorAnchorY + Math.sin(slotAngle) * (34 + (i % 3) * 14)
          : mode === 'guard'
          ? p.y + Math.sin(slotAngle) * (66 + (i % 2) * 16)
          : p.y + Math.sin(slotAngle) * (105 + (i % 3) * 22);
      const dx = anchorX - sk.x;
      const dy = anchorY - sk.y;
      sk.facingX = Math.abs(dx) > 4 ? (dx >= 0 ? 1 : -1) : sk.facingX;
      sk.x += dx * Math.min(1, dt * 6.5);
      sk.y += dy * Math.min(1, dt * 6.5);
    }
  }
}

function angleToFacingDir(ang: number): { dir: FacingDir; facingX: 1 | -1 } {
  const cos = Math.cos(ang);
  const sin = Math.sin(ang);
  const facingX: 1 | -1 = cos >= 0 ? 1 : -1;
  if (Math.abs(sin) > Math.abs(cos) * 1.1) {
    return { dir: sin > 0 ? 'down' : 'up', facingX };
  }
  return { dir: facingX >= 0 ? 'right' : 'left', facingX };
}

function applyPlayerDamage(
  session: GameSession,
  persist: PersistentState,
  rawDmg: number,
  invulnDur: number,
  shakeAmt = 0,
  armorPierce = 0,
  bypassShield = false
): boolean {
  const p = session.player;
  if ((p.immortalGodAuraTimer || 0) > 0 || (p.immortalSpikeShieldTimer || 0) > 0) {
    if (Math.random() < 0.35) {
      session.shockwaves.push({
        x: p.x,
        y: p.y,
        radius: 44,
        maxRadius: 82,
        life: 0.18,
        maxLife: 0.18,
        color: '#a855f7',
        lineWidth: 3,
      });
    }
    return false;
  }
  if (p.shieldTimer > 0 && !bypassShield) return false;
  const biomeMastery = getEffectiveBiomeMastery(session, persist);
  const oceanArmorBonus = session.biomeId === 'ocean' && biomeMastery > 0 ? Math.min(0.22, biomeMastery * 0.04) : 0;
  const vehStats = getEquippedVehicleStats(persist);
  const tankClosedActive = !!vehStats.veh.isTank && !p.tankHatchOpen;
  const tankClosedArmorBonus = tankClosedActive ? 0.26 : 0;
  const shieldStanceActive = !tankClosedActive && p.weaponMode === 'shield' && persist.equippedShieldId !== 'none';
  const stanceArmorBonus = shieldStanceActive ? 0.35 : 0;
  const specialtyArmorBonus = p.inSpecialtyBiome ? 0.12 : 0;

  // Vehicle Armor Plates Deflection & Absorption (-X Damage to Armor Plates before Hero HP!)
  let workingRawDmg = rawDmg * getShrineAggregates(session).takenDmgMult;
  const plateSlots: VehicleArmorPlateSlot[] = ['front', 'hull', 'wheels', 'rear', 'undercarriage'];
  const intactSlots = plateSlots.filter((sl) => {
    const rt = session.vehiclePlatesHp?.[sl];
    return rt && !rt.broken && rt.hp > 0;
  });
  if (intactSlots.length > 0) {
    const chosenSlot = intactSlots[Math.floor(Math.random() * intactSlots.length)];
    const rt = session.vehiclePlatesHp[chosenSlot];
    const pStats = getVehiclePlateStats(persist, chosenSlot);
    if ((bypassShield || rawDmg >= p.maxHp * 0.08) && Math.random() < pStats.deflectChance) {
      rt.hitFlash = 0.26;
      audioEngine.bossShieldSound();
      for (let sp = 0; sp < 5; sp++) {
        const ra = Math.random() * Math.PI * 2;
        const spd = 120 + Math.random() * 140;
        pushParticleSafe(session, {
          x: p.x + Math.cos(ra) * 14,
          y: p.y + Math.sin(ra) * 10,
          vx: Math.cos(ra) * spd,
          vy: Math.sin(ra) * spd,
          size: 3.4,
          color: sp % 2 === 0 ? '#fff9db' : '#74c0fc',
          life: 0.26,
          maxLife: 0.26,
          particleKind: 'spark',
        });
      }
      pushFloatingTextSafe(session, {
        x: p.x,
        y: p.y - 34,
        text: `🛡️ CHỆCH ĐẠN! (${pStats.cfg.shortLabel})`,
        color: '#74c0fc',
        life: 0.72,
        big: true,
      });
      pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 14, maxRadius: 56, life: 0.2, maxLife: 0.2, color: '#74c0fc', lineWidth: 3 });
      return false;
    }
    const absorb = Math.max(1, Math.min(rt.hp, Math.round(workingRawDmg * pStats.cfg.absorbPct)));
    rt.hp -= absorb;
    rt.hitFlash = 0.28;
    workingRawDmg = Math.max(0, workingRawDmg - absorb);
    if (absorb >= 8) {
      for (let sp = 0; sp < 2; sp++) {
        const ra = Math.random() * Math.PI * 2;
        pushParticleSafe(session, {
          x: p.x + (Math.random() - 0.5) * 16,
          y: p.y + (Math.random() - 0.5) * 12,
          vx: Math.cos(ra) * 95,
          vy: Math.sin(ra) * 95,
          size: 2.6,
          color: '#66d9e8',
          life: 0.18,
          maxLife: 0.18,
          particleKind: 'spark',
        });
      }
    }
    pushFloatingTextSafe(session, {
      x: p.x + (Math.random() - 0.5) * 18,
      y: p.y - 28,
      text: `-${absorb} 🛡️${pStats.cfg.shortLabel}`,
      color: '#66d9e8',
      life: 0.55,
    });
    if (rt.hp <= 0) {
      rt.hp = 0;
      rt.broken = true;
      audioEngine.spikeCrack();
      for (let sh = 0; sh < 8; sh++) {
        const sa = (sh * Math.PI * 2) / 8 + Math.random() * 0.35;
        const spd = 110 + Math.random() * 140;
        pushParticleSafe(session, {
          x: p.x,
          y: p.y,
          vx: Math.cos(sa) * spd,
          vy: Math.sin(sa) * spd - 30,
          size: 4.4,
          color: sh % 2 === 0 ? '#ffd43b' : '#ff8787',
          life: 0.42,
          maxLife: 0.42,
          particleKind: 'crit_shard',
        });
      }
      pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 14, maxRadius: 74, life: 0.28, maxLife: 0.28, color: '#ff8787', lineWidth: 4 });
      pushFloatingTextSafe(session, {
        x: p.x,
        y: p.y - 44,
        text: `💥 VỠ ${pStats.cfg.name}!`,
        color: '#ff8787',
        life: 1.0,
        big: true,
      });
    }
    if (workingRawDmg <= 0) {
      p.invulnTimer = Math.min(0.25, invulnDur);
      return false;
    }
  }

  // Vehicle steel armor absorption & steel clang SFX when tank is still intact
  const onFoot = !!session.vehicleDestroyed;
  if (!onFoot && workingRawDmg > 0) {
    audioEngine.armorSteelClang(1.0);
    const vehAbsorb = Math.min(session.vehicleHp, Math.max(1, Math.round(workingRawDmg * 0.65)));
    session.vehicleHp = Math.max(0, session.vehicleHp - vehAbsorb);
    workingRawDmg = Math.max(0, workingRawDmg - vehAbsorb);
    if (Math.random() < 0.55) {
      pushParticleSafe(session, {
        x: p.x + (Math.random() - 0.5) * 18,
        y: p.y + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 180,
        vy: (Math.random() - 0.5) * 180,
        size: 3.4,
        color: '#ffe066',
        life: 0.22,
        maxLife: 0.22,
        particleKind: 'spark',
      });
    }
    if (session.vehicleHp <= 0) {
      session.vehicleDestroyed = true;
      audioEngine.explosion(1.45);
      session.screenShake = Math.max(session.screenShake, 22);
      pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 18, maxRadius: 210, life: 0.45, maxLife: 0.45, color: '#ff922b', lineWidth: 7 });
      pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 10, maxRadius: 140, life: 0.35, maxLife: 0.35, color: '#ff1e3c', lineWidth: 5 });
      for (let k = 0; k < 28; k++) {
        const ka = (k * Math.PI * 2) / 28 + Math.random() * 0.25;
        const spd = 90 + Math.random() * 210;
        pushParticleSafe(session, {
          x: p.x,
          y: p.y,
          vx: Math.cos(ka) * spd,
          vy: Math.sin(ka) * spd,
          size: 5 + Math.random() * 5,
          color: k % 3 === 0 ? '#ffd43b' : k % 3 === 1 ? '#ff6b00' : '#495057',
          life: 0.48,
          maxLife: 0.48,
        });
      }
      pushFloatingTextSafe(session, {
        x: p.x,
        y: p.y - 48,
        text: '💥 XE TĂNG ĐÃ HƯ! ĐANG ĐI BỘ!',
        color: '#ff6b6b',
        life: 1.5,
        big: true,
      });
    }
  }

  const maxCap = onFoot ? 0.55 : shieldStanceActive || tankClosedActive ? 0.94 : 0.86;
  const baseArmorSum = p.armorPct + oceanArmorBonus + stanceArmorBonus + (onFoot ? 0 : tankClosedArmorBonus) + specialtyArmorBonus;
  const totalArmor = Math.min(maxCap, onFoot ? baseArmorSum * 0.5 : baseArmorSum);
  const effectiveArmor = Math.max(0, totalArmor * (1 - Math.min(1, Math.max(0, armorPierce))));
  const shieldMult = (p.shieldTimer > 0 && bypassShield ? 0.5 : 1) * (shieldStanceActive ? 0.62 : 1) * (!onFoot && tankClosedActive ? 0.68 : 1);
  if (shieldStanceActive) {
    p.shieldBlockFlash = 0.25;
  }
  const manaShieldLv = p.skills.wiz_mana_shield || 0;
  const manaMitigation = manaShieldLv > 0 ? Math.max(0.55, 1 - (0.28 + manaShieldLv * 0.03)) : 1;
  const finalDmg = Math.max(1, Math.round(workingRawDmg * (1 - effectiveArmor) * shieldMult * manaMitigation));
  p.hp = Math.max(0, p.hp - finalDmg);
  p.invulnTimer = invulnDur;
  if (shakeAmt > 0) {
    session.screenShake = Math.max(session.screenShake, shakeAmt);
  }
  audioEngine.playerHurt();
  emitIronSpikes(session, persist);

  const auraCourageLv = p.skills.pal_aura_of_courage || 0;
  if (auraCourageLv > 0) {
    const reflectAmt = Math.round(rawDmg * (2.5 + auraCourageLv * 0.4));
    for (const e of session.enemies) {
      if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 135 + e.radius) {
        e.hp -= reflectAmt;
        e.hitFlash = 0.08;
      }
    }
  }

  const celResLv = p.skills.cel_godly_resilience || 0;
  if (celResLv > 0 && p.hp > 0 && p.hp < p.maxHp * 0.38) {
    let gs = gearSkillTimers.get(session);
    if (!gs) {
      gs = { g1: 1.5, g2: 2.2, g3: 4.5, v1: 2.0, v2: 2.5, v3: 5.5, celResCd: 0, abCorrTick: 0 };
      gearSkillTimers.set(session, gs);
    }
    if (gs.celResCd <= 0) {
      gs.celResCd = Math.max(12, 22 - celResLv * 2);
      const healAmt = Math.round(p.maxHp * 0.35);
      p.hp = Math.min(p.maxHp, p.hp + healAmt);
      p.invulnTimer = Math.max(p.invulnTimer, 2.5);
      p.shieldTimer = Math.max(p.shieldTimer, 2.5);
      session.shockwaves.push({ x: p.x, y: p.y, radius: 18, maxRadius: 210, life: 0.4, maxLife: 0.4, color: '#69db7c', lineWidth: 5 });
      session.floatingTexts.push({ x: p.x, y: p.y - 38, text: `✨ THẦN THỂ BẤT TỬ +${healAmt} HP!`, color: '#69db7c', life: 1.1, big: true });
    }
  }

  if (p.hp <= 0) {
    // Purchasable Phase 2 revival transformation!
    if (
      !session.phase2Active &&
      session.phase2TransformTimer <= 0 &&
      !session.phase2UsedHeroes?.[session.heroId] &&
      persist.unlockedHeroPhase2?.[session.heroId]
    ) {
      p.hp = 1;
      p.invulnTimer = 3.2;
      p.shieldTimer = 3.2;
      p.frozenTimer = 0;
      p.freezeGauge = 0;
      p.burnTimer = 0;
      p.poisonTimer = 0;
      p.slowTimer = 0;
      p.dashTimer = 0;
      session.phase2TransformTimer = 1.55;
      session.screenShake = Math.max(session.screenShake, 26);
      audioEngine.playerDeathCharge();
      audioEngine.phase2TransformBoom();
      const p2Meta = HERO_PHASE2_COSTS[session.heroId];
      pushShockwaveSafe(session, {
        x: p.x,
        y: p.y,
        radius: 16,
        maxRadius: 240,
        life: 0.48,
        maxLife: 0.48,
        color: p2Meta.color,
        lineWidth: 8,
      });
      session.floatingTexts.push({
        x: p.x,
        y: p.y - 54,
        text: `⚡ THỨC TỈNH PHASE 2: ${p2Meta.title.toUpperCase()}!`,
        color: '#ffffff',
        life: 2.1,
        big: true,
      });
      return false;
    }
    triggerPlayerDeath(session);
    return true;
  }
  return false;
}

export function setWeaponMode(
  session: GameSession,
  persist: PersistentState,
  mode: WeaponStance,
  cb?: EngineCallbacks
) {
  const p = session.player;
  if (mode === 'shield' && persist.equippedShieldId === 'none') {
    cb?.onToast('⚠️ Bạn chưa trang bị Khiên! Vào Cửa Hàng Khiên để mua.');
    return;
  }
  if (p.weaponMode === mode) return;
  p.weaponMode = mode;
  audioEngine.pickupSkill(1);
  const label =
    mode === 'gun'
      ? persist.secondaryGunId && persist.secondaryGunId !== 'none'
        ? '🔫 SÚNG ĐÔI'
        : '🔫 CHẾ ĐỘ SÚNG'
      : mode === 'sword'
      ? '⚔️ KIẾM CẬN CHIẾN'
      : '🛡️ GIƯƠNG KHIÊN';
  session.floatingTexts.push({ x: p.x, y: p.y - 34, text: label, color: '#ffe066', life: 0.75, big: true });
}

export function cycleWeaponMode(session: GameSession, persist: PersistentState, cb?: EngineCallbacks) {
  const order: WeaponStance[] =
    persist.equippedShieldId && persist.equippedShieldId !== 'none' ? ['gun', 'sword', 'shield'] : ['gun', 'sword'];
  const idx = order.indexOf(session.player.weaponMode);
  const next = order[(idx + 1) % order.length];
  setWeaponMode(session, persist, next, cb);
}

function getAimAngle(session: GameSession, input?: InputState, range = 540): number {
  const p = session.player;
  if (input?.aim.active) {
    return Math.atan2(input.aim.worldY - p.y, input.aim.worldX - p.x);
  }
  let nearest: EnemyEntity | null = null;
  let minD = range;
  for (const e of session.enemies) {
    if (e.hp <= 0) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < minD) {
      minD = d;
      nearest = e;
    }
  }
  if (nearest) return Math.atan2(nearest.y - p.y, nearest.x - p.x);
  return p.aimAngle;
}

/**
 * Triệu hồi Bức Tường Gai trồi lên từ mặt đất thành hàng nối tiếp nhau
 */
export function summonSpikeWallLine(
  session: GameSession,
  originX: number,
  originY: number,
  angle: number,
  count: number,
  dmg: number,
  starTier: SkillStarTier,
  color = '#d9480f',
  tipColor = '#ffd43b',
  isEnemySpike = false
) {
  audioEngine.spikeCrack();
  const spacing = isEnemySpike ? 38 : 36;
  const startDist = isEnemySpike ? 42 : 46;
  for (let i = 0; i < count; i++) {
    const dist = startDist + i * spacing;
    const jitter = (Math.random() - 0.5) * 10;
    const sx = originX + Math.cos(angle) * dist + Math.cos(angle + Math.PI / 2) * jitter;
    const sy = originY + Math.sin(angle) * dist + Math.sin(angle + Math.PI / 2) * jitter;
    session.spikeWalls.push({
      x: sx,
      y: sy,
      radius: isEnemySpike ? 22 : Math.round(24 * session.player.starAoeMult),
      maxHeight: isEnemySpike ? 36 : 34 + starTier * 4,
      eruptDelay: isEnemySpike ? 0.35 + i * 0.045 : i * 0.055,
      erupted: false,
      life: isEnemySpike ? 2.2 : 1.55 + starTier * 0.15,
      maxLife: isEnemySpike ? 2.2 : 1.55 + starTier * 0.15,
      tickTimer: 0.25,
      dmg,
      color,
      tipColor,
      starTier,
      isEnemySpike,
      hitSet: new Set(),
    });
  }
}

/**
 * Triệu hồi Vòng Tròn Gai 360 độ trồi lên quanh người chơi (10★ Vòng Tròn Gai Hộ Thân)
 */
export function summonSpikeRing(
  session: GameSession,
  originX: number,
  originY: number,
  count: number,
  radius: number,
  dmg: number,
  starTier: SkillStarTier,
  color = '#f59f00',
  tipColor = '#ffe066'
) {
  audioEngine.spikeCrack();
  for (let i = 0; i < count; i++) {
    const ang = (i * Math.PI * 2) / count + (session.elapsed || 0) * 0.5;
    const sx = originX + Math.cos(ang) * radius;
    const sy = originY + Math.sin(ang) * radius;
    session.spikeWalls.push({
      x: sx,
      y: sy,
      radius: Math.round(25 * session.player.starAoeMult),
      maxHeight: 40 + starTier * 3,
      eruptDelay: (i % 4) * 0.04,
      erupted: false,
      life: 2.35,
      maxLife: 2.35,
      tickTimer: 0.22,
      dmg,
      color,
      tipColor,
      starTier,
      isEnemySpike: false,
      hitSet: new Set(),
    });
  }
}

function emitIronSpikes(session: GameSession, persist: PersistentState) {
  const p = session.player;
  const lv = p.skills.war_iron_spikes || 0;
  if (lv <= 0) return;
  const mult = getSkillStarMultiplier(session, 'war_iron_spikes');
  const count = 8 + lv * 2;
  const dmg = Math.round(getCurrentDamage(session, persist).amount * (0.85 + lv * 0.2) * mult);
  for (let i = 0; i < count; i++) {
    const a = (i * Math.PI * 2) / count + session.elapsed;
    session.projectiles.push({
      x: p.x,
      y: p.y,
      vx: Math.cos(a) * 430,
      vy: Math.sin(a) * 430,
      radius: 6,
      dmg,
      isCrit: false,
      isFireball: false,
      projKind: 'kunai',
      angle: a,
      color: '#ced4da',
      life: 0.65,
      maxLife: 0.65,
      pierce: 2,
      aoeRadius: 0,
      hitSet: new Set(),
    });
  }
}

function triggerPlayerDeath(session: GameSession) {
  if (session.dyingTimer > 0 || session.gameOver) return;
  session.dyingTimer = 1.75;
  session.deathBurstDone = false;
  session.deathTombstone = undefined;
  session.screenShake = Math.max(session.screenShake, 18);
  session.player.dashTimer = 0;
  session.player.whirlwindTimer = 0;
  session.player.dragonFireTimer = 0;
  session.player.gunOverdriveTimer = 0;
  audioEngine.playerDeathCharge();
  session.floatingTexts.push({
    x: session.player.x,
    y: session.player.y - 36,
    text: '✨ THĂNG THIÊN ÁNH SÁNG!',
    color: '#fff3bf',
    life: 0.8,
    big: true,
  });
}

export function triggerComboFinisher(
  session: GameSession,
  _persist?: PersistentState,
  cb?: EngineCallbacks,
  isAutoMilestone = false
): boolean {
  if (session.paused || session.choosingSkill || session.gameOver || session.dyingTimer > 0) return false;
  if (!isAutoMilestone && (session.comboKills < 15 || (session.comboFinisherCd || 0) > 0)) return false;

  const p = session.player;
  const noopCb: EngineCallbacks = {
    onToast: () => {},
    onOpenLevelUp: () => {},
    onGameOver: () => {},
  };
  const safeCb = cb || noopCb;
  session.comboFinisherCd = 6.0;
  session.comboFinisherReady = false;
  session.hitstopTimer = Math.max(session.hitstopTimer || 0, 0.08);
  session.impactFlashAlpha = Math.max(session.impactFlashAlpha || 0, 0.34);
  session.impactFlashColor = '#ffe066';
  session.screenShake = Math.max(session.screenShake, 18);
  p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.08));
  p.invulnTimer = Math.max(p.invulnTimer, 0.7);
  audioEngine.comboFinisherBoom();

  const blastRadius = 320;
  session.shockwaves.push(
    { x: p.x, y: p.y, radius: 18, maxRadius: blastRadius, life: 0.44, maxLife: 0.44, color: '#ffe066', lineWidth: 7 },
    { x: p.x, y: p.y, radius: 12, maxRadius: blastRadius * 0.74, life: 0.36, maxLife: 0.36, color: '#ff4d4f', lineWidth: 5 }
  );

  const finisherDmg = Math.max(120, Math.round(p.baseDmg * 10.5));
  let hitCount = 0;
  withDamageSource(session, 'combo_finisher', 'Combo Kết Liễu', 'skill', '#ff6b6b', () => {
    for (let i = session.enemies.length - 1; i >= 0; i--) {
      const e = session.enemies[i];
      if (!e || e.hp <= 0) continue;
      if (Math.hypot(e.x - p.x, e.y - p.y) <= blastRadius + e.radius) {
        damageEnemy(session, e, Math.round(finisherDmg * (e.isBoss ? 1.15 : 1.35)), true, safeCb);
        hitCount++;
      }
    }
  });

  for (let k = 0; k < 22; k++) {
    const ang = (k * Math.PI * 2) / 22;
    const spd = 210 + Math.random() * 140;
    pushParticleSafe(session, {
      x: p.x,
      y: p.y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      size: 5 + Math.random() * 3,
      color: k % 2 === 0 ? '#ffe066' : '#ff6b6b',
      life: 0.42,
      maxLife: 0.42,
    });
  }
  pushFloatingTextSafe(session, {
    x: p.x,
    y: p.y - 54,
    text: isAutoMilestone ? `💥 KẾT LIỄU COMBO x${session.comboKills}!` : '💥 COMBO KẾT LIỄU!',
    color: '#ffe066',
    life: 1.45,
    big: true,
  });
  if (!isAutoMilestone && hitCount > 0) {
    safeCb.onToast(`💥 Combo Kết Liễu bùng nổ trúng ${hitCount} kẻ địch!`);
  }
  return true;
}

export function triggerDash(
  session: GameSession,
  persist: PersistentState,
  input: InputState,
  cb?: EngineCallbacks
) {
  if (session.paused || session.choosingSkill || session.gameOver || session.dyingTimer > 0) return;
  const p = session.player;
  if ((p.frozenTimer || 0) > 0) {
    pushFloatingTextSafe(session, { x: p.x, y: p.y - 28, text: '❄️ ĐANG ĐÓNG BĂNG!', color: '#a5f3fc', life: 0.65, big: true });
    return;
  }
  if (p.dashCooldown > 0 || p.dashTimer > 0) return;

  let dx = 0;
  let dy = 0;
  if (input.keys['w'] || input.keys['arrowup']) dy -= 1;
  if (input.keys['s'] || input.keys['arrowdown']) dy += 1;
  if (input.keys['a'] || input.keys['arrowleft']) dx -= 1;
  if (input.keys['d'] || input.keys['arrowright']) dx += 1;
  if (input.moveVec.active) {
    dx = input.moveVec.x;
    dy = input.moveVec.y;
  }

  const len = Math.hypot(dx, dy);
  if (len > 0.05) {
    p.dashDirX = dx / len;
    p.dashDirY = dy / len;
  } else {
    p.dashDirX = p.facingX >= 0 ? 1 : -1;
    p.dashDirY = 0;
  }

  if (Math.abs(p.dashDirX) > 0.08) {
    p.facingX = p.dashDirX >= 0 ? 1 : -1;
  }

  p.dashTimer = 0.18;
  p.dashCooldown = p.dashMaxCooldown * p.starCdrMult;
  p.invulnTimer = Math.max(p.invulnTimer, 0.3);
  p.dashTrailTimer = 0;
  if (!session.vehicleDestroyed) {
    audioEngine.engineRev(!!getActiveVehicleWeaponFusion(persist));
  }

  // Perfect Dodge Counter: trigger when dashing right past an enemy projectile or close enemy!
  const nearProj = session.enemyProjectiles.some((pr) => Math.hypot(pr.x - p.x, pr.y - p.y) <= 98);
  const nearEnemy = !nearProj && session.enemies.some((e) => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= e.radius + p.radius + 58);
  if ((nearProj || nearEnemy) && (session.perfectDodgeCd || 0) <= 0) {
    session.perfectDodgeCount = (session.perfectDodgeCount || 0) + 1;
    session.perfectDodgeCd = 2.0;
    session.hitstopTimer = Math.max(session.hitstopTimer || 0, 0.065);
    session.impactFlashAlpha = Math.max(session.impactFlashAlpha || 0, 0.28);
    session.impactFlashColor = '#00f0ff';
    session.screenShake = Math.max(session.screenShake, 11);
    p.dashCooldown *= 0.5;
    p.stamina = Math.min(p.maxStamina || 120, (p.stamina || 0) + 28);
    p.invulnTimer = Math.max(p.invulnTimer, 1.15);
    audioEngine.perfectDodgeCounter();

    const counterRadius = 190;
    const counterDmg = Math.max(60, Math.round(p.baseDmg * 4.5));
    const noopCb: EngineCallbacks = {
      onToast: () => {},
      onOpenLevelUp: () => {},
      onGameOver: () => {},
    };
    const safeCb = cb || noopCb;
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 12,
      maxRadius: counterRadius,
      life: 0.34,
      maxLife: 0.34,
      color: '#00f0ff',
      lineWidth: 5,
    });
    withDamageSource(session, 'perfect_dodge', 'Phản Đòn Né Hoàn Hảo', 'skill', '#00f0ff', () => {
      for (let i = session.enemies.length - 1; i >= 0; i--) {
        const e = session.enemies[i];
        if (!e || e.hp <= 0) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) <= counterRadius + e.radius) {
          damageEnemy(session, e, counterDmg, true, safeCb);
        }
      }
    });
    pushFloatingTextSafe(session, {
      x: p.x,
      y: p.y - 46,
      text: '⚡ NÉ HOÀN HẢO! PHẢN ĐÒN!',
      color: '#00f0ff',
      life: 1.25,
      big: true,
    });
  } else {
    audioEngine.dash();
  }

  session.shockwaves.push(
    {
      x: p.x,
      y: p.y,
      radius: 8,
      maxRadius: 48,
      life: 0.24,
      maxLife: 0.24,
      color: '#74c0fc',
    },
    {
      x: p.x,
      y: p.y,
      radius: 12,
      maxRadius: 118,
      life: 0.28,
      maxLife: 0.28,
      color: '#ffd43b',
      lineWidth: 2.5,
    }
  );

  // Super Magnet Dash: strongly pull nearby XP orbs & magnetic pickups toward the hero
  let pulledLoot = 0;
  const magnetRange = 460;
  for (const orb of session.expOrbs) {
    const dxO = p.x - orb.x;
    const dyO = p.y - orb.y;
    const dO = Math.hypot(dxO, dyO);
    if (dO > 24 && dO <= magnetRange) {
      const pullRatio = 0.62;
      orb.x += dxO * pullRatio;
      orb.y += dyO * pullRatio;
      pulledLoot++;
    }
  }
  for (const pk of session.roadPickups) {
    if (pk.type === 'skull_bone' && session.heroId !== 'abyss_sovereign') continue;
    const isLoot =
      pk.type === 'coin_drop' ||
      pk.type === 'coin_jackpot' ||
      pk.type === 'diamond_gem' ||
      pk.type === 'gacha_key' ||
      pk.type === 'armor_fragment' ||
      pk.type === 'boss_armor' ||
      pk.type === 'skull_bone';
    if (!isLoot) continue;
    const dxL = p.x - pk.x;
    const dyL = p.y - pk.y;
    const dL = Math.hypot(dxL, dyL);
    if (dL > 28 && dL <= magnetRange) {
      pk.x += dxL * 0.58;
      pk.y += dyL * 0.58;
      pulledLoot++;
    }
  }
  if (pulledLoot >= 3 && session.particles.length < MAX_PARTICLES * 0.85) {
    for (let m = 0; m < 6; m++) {
      const ang = (m / 6) * Math.PI * 2;
      pushParticleSafe(session, {
        x: p.x + Math.cos(ang) * 44,
        y: p.y + Math.sin(ang) * 44,
        vx: -Math.cos(ang) * 140,
        vy: -Math.sin(ang) * 140,
        size: 4,
        color: m % 2 === 0 ? '#ffd43b' : '#74c0fc',
        life: 0.24,
        maxLife: 0.24,
        drag: 4.5,
      });
    }
  }

  const dashNovaLv = p.skills.dash_nova || 0;
  if (dashNovaLv > 0) {
    const bolts = 4 + dashNovaLv * 2;
    const dmg = Math.round(
      getCurrentDamage(session, persist).amount * (0.7 + dashNovaLv * 0.2) * getSkillStarMultiplier(session, 'dash_nova')
    );
    for (let i = 0; i < bolts; i++) {
      const a = (i * Math.PI * 2) / bolts;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 420,
        vy: Math.sin(a) * 420,
        radius: 6,
        dmg,
        isCrit: false,
        isFireball: false,
        projKind: 'bullet',
        color: '#74c0fc',
        life: 0.65,
        maxLife: 0.65,
        pierce: 2,
        aoeRadius: 0,
        hitSet: new Set(),
      });
    }
  }

  emitIronSpikes(session, persist);

  if ((p.skills.thf_poison_mist || 0) > 0) {
    session.hazardZones.push({
      x: p.x,
      y: p.y,
      radius: 52 + p.skills.thf_poison_mist * 6,
      life: 2.8,
      maxLife: 2.8,
      tickTimer: 0.1,
      dmg: Math.max(6, Math.round(getCurrentDamage(session, persist).amount * 0.4)),
      kind: 'player_poison_mist',
      color: '#38d9a9',
    });
  }

  if ((p.skills.thf_phantom_dash_strike || 0) > 0) {
    const phLv = p.skills.thf_phantom_dash_strike;
    const baseA = Math.atan2(p.dashDirY, p.dashDirX);
    for (const side of [-0.35, 0.35]) {
      const sa = baseA + side;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(sa) * 520,
        vy: Math.sin(sa) * 520,
        radius: 22,
        dmg: Math.round(getCurrentDamage(session, persist).amount * (1.8 + phLv * 0.45)),
        isCrit: true,
        isFireball: false,
        projKind: 'crimson_slash',
        angle: sa,
        color: '#b197fc',
        glowColor: '#ffffff',
        life: 0.65,
        maxLife: 0.65,
        pierce: 99,
        aoeRadius: 24,
        hitSet: new Set(),
      });
    }
  }

  const dashColors = ['#ffffff', '#99e9f2', '#74c0fc', '#ffe066'];
  for (let i = 0; i < 14; i++) {
    const ang = Math.atan2(-p.dashDirY, -p.dashDirX) + (Math.random() - 0.5) * 1.25;
    const spd = 70 + Math.random() * 130;
    session.particles.push({
      x: p.x,
      y: p.y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      size: 4 + (i % 3) * 2,
      color: dashColors[i % dashColors.length],
      life: 0.3,
      maxLife: 0.3,
    });
  }
}

/**
 * Kỹ năng đặc biệt riêng cho TỪNG XE [SPACE] (9 loại xe)
 */
export function triggerVehicleSpecial(
  session: GameSession,
  persist: PersistentState,
  input: InputState,
  cb: EngineCallbacks
) {
  if (session.paused || session.choosingSkill || session.gameOver || session.dyingTimer > 0) return;
  const p = session.player;
  if (p.vehicleSkillCooldown > 0) return;

  const vehStats = getEquippedVehicleStats(persist);
  const vehId = vehStats.veh.id;
  const veh = vehStats.veh;
  const dmgBase = Math.round(getCurrentDamage(session, persist).amount * vehStats.skillMult);
  p.vehicleSkillCooldown = p.vehicleSkillMaxCooldown * p.starCdrMult;
  audioEngine.specialSkill();
  session.screenShake = Math.max(session.screenShake, 7);

  // Trigger combined hybrid super-vehicle special skill burst!
  const activeHybrid = getActiveVehicleWeaponFusion(persist);
  if (activeHybrid && !session.vehicleDestroyed) {
    triggerHybridCombinedSkillBurst(session, activeHybrid, dmgBase, cb);
  }

  if (vehId === 'buggy_scout') {
    let dx = p.facingX;
    let dy = 0;
    if (input.moveVec.active) {
      dx = input.moveVec.x;
      dy = input.moveVec.y;
    } else {
      let kx = 0;
      let ky = 0;
      if (input.keys['w'] || input.keys['arrowup']) ky -= 1;
      if (input.keys['s'] || input.keys['arrowdown']) ky += 1;
      if (input.keys['a'] || input.keys['arrowleft']) kx -= 1;
      if (input.keys['d'] || input.keys['arrowright']) kx += 1;
      if (Math.hypot(kx, ky) > 0) {
        dx = kx;
        dy = ky;
      }
    }
    const dLen = Math.max(1, Math.hypot(dx, dy));
    p.x += (dx / dLen) * 135;
    p.y += (dy / dLen) * 135;
    p.invulnTimer = Math.max(p.invulnTimer, 0.9);
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 16,
      maxRadius: 150,
      life: 0.35,
      maxLife: 0.35,
      color: '#69db7c',
      lineWidth: 5,
    });
    for (const e of session.enemies) {
      if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 150 + e.radius) {
        const ka = Math.atan2(e.y - p.y, e.x - p.x);
        e.x += Math.cos(ka) * 75;
        e.y += Math.sin(ka) * 75;
        damageEnemy(session, e, Math.round(dmgBase * 2.1), true, cb);
      }
    }
    cb.onToast(`🚙 ${veh.specialSkill.name}!`);
  } else if (vehId === 'muscle_drift') {
    p.fireRateBoostTimer = 3.5;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + session.elapsed;
      session.hazardZones.push({
        x: p.x + Math.cos(a) * 65,
        y: p.y + Math.sin(a) * 65,
        radius: 54,
        life: 4.5,
        maxLife: 4.5,
        tickTimer: 0.05,
        dmg: Math.max(12, Math.round(dmgBase * 0.65)),
        kind: 'player_fire',
        color: '#ff922b',
      });
    }
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 14,
      maxRadius: 110,
      life: 0.35,
      maxLife: 0.35,
      color: '#ff922b',
      lineWidth: 5,
    });
    cb.onToast(`🔥 ${veh.specialSkill.name}! (+45% Tốc Bắn)`);
  } else if (vehId === 'cyber_racer') {
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 20,
      maxRadius: 260,
      life: 0.42,
      maxLife: 0.42,
      color: '#66d9e8',
      lineWidth: 6,
    });
    for (const e of session.enemies) {
      if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 260 + e.radius) {
        e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 1.2 : 2.6);
        session.lightningArcs.push({ x1: p.x, y1: p.y, x2: e.x, y2: e.y, life: 0.25, color: '#66d9e8' });
        damageEnemy(session, e, Math.round(dmgBase * 1.8), false, cb);
      }
    }
    for (const orb of session.expOrbs) {
      orb.x = p.x + (Math.random() - 0.5) * 18;
      orb.y = p.y + (Math.random() - 0.5) * 18;
    }
    cb.onToast(`⚡ ${veh.specialSkill.name}! (Choáng & Hút EXP)`);
  } else if (vehId === 'titan_tank') {
    p.shieldTimer = 3.5;
    p.invulnTimer = Math.max(p.invulnTimer, 3.5);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 260,
        vy: Math.sin(a) * 260,
        radius: 10,
        dmg: Math.round(dmgBase * 2.2),
        isCrit: true,
        isFireball: true,
        projKind: 'bomb',
        color: '#ffd43b',
        life: 0.65,
        maxLife: 0.65,
        pierce: 99,
        aoeRadius: 78,
        hitSet: new Set(),
      });
    }
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 16,
      maxRadius: 120,
      life: 0.35,
      maxLife: 0.35,
      color: '#ffd43b',
      lineWidth: 5,
    });
    cb.onToast(`🛡️ ${veh.specialSkill.name}!`);
  } else if (vehId === 'phantom_hover') {
    // Dịch Chuyển Hư Không: warp + 2 Hố Đen Hư Không
    const ang = getAimAngle(session, input, 500);
    session.hazardZones.push({
      x: p.x,
      y: p.y,
      radius: 82,
      life: 2.2,
      maxLife: 2.2,
      tickTimer: 0.2,
      dmg: Math.round(dmgBase * 0.75),
      kind: 'player_singularity',
      color: '#cc5de8',
    });
    p.x += Math.cos(ang) * 155;
    p.y += Math.sin(ang) * 155;
    p.invulnTimer = Math.max(p.invulnTimer, 1.1);
    session.hazardZones.push({
      x: p.x,
      y: p.y,
      radius: 86,
      life: 2.2,
      maxLife: 2.2,
      tickTimer: 0.2,
      dmg: Math.round(dmgBase * 0.85),
      kind: 'player_singularity',
      color: '#e599f7',
    });
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 15,
      maxRadius: 140,
      life: 0.35,
      maxLife: 0.35,
      color: '#cc5de8',
      lineWidth: 5,
    });
    cb.onToast(`🛸 ${veh.specialSkill.name}!`);
  } else if (vehId === 'inferno_drill') {
    // Mũi Khoan Tường Gai: Bất tử 1.2s + 2 hàng Tường Gai Dung Nham trồi lên liên tiếp
    p.invulnTimer = Math.max(p.invulnTimer, 1.2);
    const aim = getAimAngle(session, input, 500);
    summonSpikeWallLine(session, p.x, p.y, aim, 7, Math.round(dmgBase * 1.9), 4, '#e03131', '#ffd43b');
    summonSpikeWallLine(session, p.x, p.y, aim + Math.PI, 5, Math.round(dmgBase * 1.6), 4, '#c92a2a', '#ffa94d');
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 14,
      maxRadius: 135,
      life: 0.35,
      maxLife: 0.35,
      color: '#ff6b6b',
      lineWidth: 5,
    });
    cb.onToast(`🌋 ${veh.specialSkill.name}!`);
  } else if (vehId === 'frost_walker') {
    // Bão Tuyết Vĩnh Cửu: Đóng băng toàn bộ quái quanh xe 3.0s + hồi 12% HP
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.12));
    p.shieldTimer = Math.max(p.shieldTimer, 1.6);
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 20,
      maxRadius: 270,
      life: 0.45,
      maxLife: 0.45,
      color: '#74c0fc',
      lineWidth: 6,
    });
    for (const e of session.enemies) {
      if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 270 + e.radius) {
        e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 1.2 : 3.0);
        e.slowTimer = Math.max(e.slowTimer, 4.5);
        damageEnemy(session, e, Math.round(dmgBase * 1.75), true, cb);
      }
    }
    cb.onToast(`❄️ ${veh.specialSkill.name}! (+12% HP)`);
  } else if (vehId === 'mecha_thunder') {
    // Thiên Lôi Giáng Thế: 10 cột sét cao áp + tăng 55% tốc bắn
    p.fireRateBoostTimer = Math.max(p.fireRateBoostTimer, 4.0);
    const targets = [...session.enemies]
      .filter((e) => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 460)
      .slice(0, 10);
    for (let i = 0; i < 10; i++) {
      const t = targets[i % Math.max(1, targets.length)];
      const tx = t ? t.x : p.x + Math.cos((i * Math.PI * 2) / 10) * 140;
      const ty = t ? t.y : p.y + Math.sin((i * Math.PI * 2) / 10) * 140;
      session.smitePillars.push({ x: tx, y: ty, radius: 34, color: '#ffe066', life: 0.3, maxLife: 0.3 });
      session.lightningArcs.push({ x1: p.x, y1: p.y, x2: tx, y2: ty, life: 0.25, color: '#ffe066' });
      if (t) {
        t.stunTimer = Math.max(t.stunTimer, t.isBoss ? 0.5 : 1.3);
        damageEnemy(session, t, Math.round(dmgBase * 1.65), true, cb);
      }
    }
    cb.onToast(`⚡ ${veh.specialSkill.name}! (+55% Tốc Bắn)`);
  } else if (vehId === 'dragon_chariot') {
    // Hỏa Long Cuồng Nộ: Long Thuẫn 3.0s + 16 cầu Hỏa Long xoay tròn 4.0s
    p.shieldTimer = Math.max(p.shieldTimer, 3.0);
    p.invulnTimer = Math.max(p.invulnTimer, 3.0);
    p.dragonFireTimer = 4.2;
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 380,
        vy: Math.sin(a) * 380,
        radius: 10,
        dmg: Math.round(dmgBase * 2.1),
        isCrit: true,
        isFireball: true,
        projKind: 'dragon_orb',
        color: '#ffd43b',
        life: 0.95,
        maxLife: 0.95,
        pierce: 6,
        aoeRadius: 48,
        leavesFirePool: i % 4 === 0,
        hitSet: new Set(),
      });
    }
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 20,
      maxRadius: 210,
      life: 0.45,
      maxLife: 0.45,
      color: '#fcc419',
      lineWidth: 6,
    });
    cb.onToast(`🐉 ${veh.specialSkill.name}!`);
  } else if (vehId === 'obsidian_dreadnought') {
    p.invulnTimer = Math.max(p.invulnTimer, 2.2);
    p.shieldTimer = Math.max(p.shieldTimer, 2.2);
    audioEngine.abyssCast();
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 24,
      maxRadius: 310,
      life: 0.55,
      maxLife: 0.55,
      color: '#ff2a4b',
      lineWidth: 8,
    });
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + session.elapsed;
      session.hazardZones.push({
        x: p.x + Math.cos(a) * 125,
        y: p.y + Math.sin(a) * 125,
        radius: 105,
        life: 3.4,
        maxLife: 3.4,
        tickTimer: 0.15,
        dmg: Math.round(dmgBase * 1.45),
        kind: 'player_singularity',
        color: '#ff2a4b',
      });
    }
    for (const e of session.enemies) {
      if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 310 + e.radius) {
        const ka = Math.atan2(e.y - p.y, e.x - p.x);
        e.x += Math.cos(ka) * (e.isBoss ? 14 : 68);
        e.y += Math.sin(ka) * (e.isBoss ? 14 : 68);
        damageEnemy(session, e, Math.round(dmgBase * 2.8), true, cb);
      }
    }
    cb.onToast(`🖤 ${veh.specialSkill.name}!`);
  } else if (veh.isTank) {
    const tankDmg = Math.round(dmgBase * (veh.tankAmmoBonus || 2.8));
    p.shieldTimer = Math.max(p.shieldTimer, vehId === 'tank_apocalypse_king' ? 4.5 : 3.5);
    p.invulnTimer = Math.max(p.invulnTimer, 2.5);
    if (vehId === 'tank_cryo_glacier' || vehId === 'tank_apocalypse_king') {
      p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.18));
    }
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 22,
      maxRadius: 290,
      life: 0.45,
      maxLife: 0.45,
      color: veh.trimColor,
      lineWidth: 7,
    });
    // Fire all 4 ammo types (Laser, Ice, Fire, Heavy Shell) in 360° salvo
    for (let i = 0; i < 4; i++) {
      const la = getAimAngle(session, input, 600) + (i * Math.PI) / 2;
      const dx = Math.cos(la);
      const dy = Math.sin(la);
      session.laserBeams.push({
        x1: p.x,
        y1: p.y,
        x2: p.x + dx * 680,
        y2: p.y + dy * 680,
        width: 18,
        color: vehId === 'tank_inferno_siege' ? '#ff4d4f' : '#00f0ff',
        life: 0.3,
        maxLife: 0.3,
      });
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        const ex = e.x - p.x;
        const ey = e.y - p.y;
        const proj = ex * dx + ey * dy;
        if (proj >= 0 && proj <= 680 && Math.abs(ex * dy - ey * dx) <= 26 + e.radius) {
          damageEnemy(session, e, Math.round(tankDmg * 2.1), true, cb);
        }
      }
    }
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16;
      const kind = i % 3; // 0: Ice, 1: Fire, 2: Heavy Shell
      session.projectiles.push({
        x: p.x + Math.cos(a) * 18,
        y: p.y + Math.sin(a) * 18,
        vx: Math.cos(a) * (kind === 2 ? 580 : 460),
        vy: Math.sin(a) * (kind === 2 ? 580 : 460),
        radius: kind === 2 ? 12 : 11,
        dmg: Math.round(tankDmg * 1.45),
        isCrit: true,
        isFireball: kind === 1,
        appliesFrost: kind === 0,
        leavesFirePool: kind === 1,
        projKind: kind === 0 ? 'cryo_shard' : kind === 1 ? 'dragon_orb' : 'rail_beam',
        angle: a,
        color: kind === 0 ? '#74c0fc' : kind === 1 ? '#ff6b6b' : '#ffd43b',
        glowColor: '#ffffff',
        life: 1.0,
        maxLife: 1.0,
        pierce: 8,
        aoeRadius: 54,
        hitSet: new Set(),
      });
    }
    cb.onToast(`🛡️ ${veh.specialSkill.name}!`);
  }
}

export function toggleTankHatch(
  session: GameSession,
  persist: PersistentState,
  cb?: EngineCallbacks
): boolean {
  const veh = getEquippedVehicleStats(persist).veh;
  if (!veh.isTank) return false;
  const p = session.player;
  p.tankHatchOpen = !p.tankHatchOpen;
  audioEngine.pickupSkill(2);
  session.shockwaves.push({
    x: p.x,
    y: p.y,
    radius: 10,
    maxRadius: 68,
    life: 0.25,
    maxLife: 0.25,
    color: p.tankHatchOpen ? '#ffd43b' : '#00f0ff',
    lineWidth: 4,
  });
  if (p.tankHatchOpen) {
    cb?.onToast('🤠 NGÓ LÊN: Dùng Sức Mạnh & Súng Cá Nhân chiến đấu!');
  } else {
    cb?.onToast('🛡️ CHUI ĐẦU VÔ TRONG: Dùng Xe Tăng chiến đấu (+Giáp & Pháo Tăng cực đại)!');
  }
  return p.tankHatchOpen;
}

export function triggerTankActiveSkill(
  session: GameSession,
  persist: PersistentState,
  input: InputState,
  slotIdx: number,
  cb: EngineCallbacks
) {
  if (session.paused || session.choosingSkill || session.gameOver || session.dyingTimer > 0) return;
  const vehStats = getEquippedVehicleStats(persist);
  const veh = vehStats.veh;
  if (!veh.isTank || !veh.tankSkills || slotIdx < 0 || slotIdx >= veh.tankSkills.length) return;
  const p = session.player;
  if (!p.tankSkillCooldowns) p.tankSkillCooldowns = [0, 0, 0, 0, 0];
  if (p.tankSkillCooldowns[slotIdx] > 0) return;

  const sk = veh.tankSkills[slotIdx];
  p.tankSkillCooldowns[slotIdx] = Math.max(1.5, sk.cooldownSec * vehStats.cdrMult * p.starCdrMult);
  const aim = getAimAngle(session, input, 640);
  const hatchClosedMult = !p.tankHatchOpen ? 1.35 : 1.0;
  const tankDmg = Math.round(
    getCurrentDamage(session, persist).amount *
      vehStats.skillMult *
      (veh.tankAmmoBonus || 2.8) *
      hatchClosedMult
  );
  audioEngine.specialSkill();
  session.screenShake = Math.max(session.screenShake, 8);

  const fireLaserFan = (count: number, spread: number, color: string, freeze = false, mult = 2.0) => {
    for (let i = 0; i < count; i++) {
      const off = count === 1 ? 0 : (i - (count - 1) / 2) * spread;
      const a = count >= 8 ? (i * Math.PI * 2) / count : aim + off;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      session.laserBeams.push({
        x1: p.x,
        y1: p.y - 4,
        x2: p.x + dx * 720,
        y2: p.y - 4 + dy * 720,
        width: count <= 3 ? 20 : 14,
        color,
        life: 0.28,
        maxLife: 0.28,
      });
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        const ex = e.x - p.x;
        const ey = e.y - p.y;
        const proj = ex * dx + ey * dy;
        if (proj >= 0 && proj <= 720 && Math.abs(ex * dy - ey * dx) <= 24 + e.radius) {
          if (freeze) {
            e.slowTimer = Math.max(e.slowTimer, 4.0);
            e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.9 : 2.5);
          }
          damageEnemy(session, e, Math.round(tankDmg * mult), true, cb);
        }
      }
    }
  };

  if (sk.iconKind === 'laser') {
    const beamCount = sk.id === 't4_orbital_laser' ? 12 : sk.id === 't5_emperor_beam' ? 7 : sk.id === 't2_crimson_laser' ? 5 : 3;
    const isCryoBeam = sk.id === 't3_cryo_beam';
    fireLaserFan(beamCount, 0.2, sk.color, isCryoBeam, 2.2);
  } else if (sk.iconKind === 'ice') {
    const count = sk.id === 't5_absolute_zero' ? 18 : sk.id === 't3_blizzard_barrage' ? 18 : 12;
    const frostRad = sk.id === 't5_absolute_zero' ? 360 : 250;
    session.shockwaves.push({ x: p.x, y: p.y, radius: 18, maxRadius: frostRad, life: 0.42, maxLife: 0.42, color: '#74c0fc', lineWidth: 6 });
    for (const e of session.enemies) {
      if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= frostRad + e.radius) {
        e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 1.4 : 3.6);
        e.slowTimer = Math.max(e.slowTimer, 5.0);
        damageEnemy(session, e, Math.round(tankDmg * 1.45), true, cb);
      }
    }
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 470,
        vy: Math.sin(a) * 470,
        radius: 11,
        dmg: Math.round(tankDmg * 1.35),
        isCrit: true,
        isFireball: false,
        appliesFrost: true,
        projKind: 'cryo_shard',
        angle: a,
        color: '#a5f3fc',
        glowColor: '#339af0',
        life: 1.05,
        maxLife: 1.05,
        pierce: 8,
        aoeRadius: 48,
        hitSet: new Set(),
      });
    }
    if (sk.id === 't4_cryo_tesla') {
      const targets = session.enemies.filter((e) => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 460).slice(0, 12);
      for (const t of targets) {
        session.lightningArcs.push({ x1: p.x, y1: p.y, x2: t.x, y2: t.y, life: 0.25, color: '#74c0fc' });
        damageEnemy(session, t, Math.round(tankDmg * 1.65), true, cb);
      }
    }
  } else if (sk.iconKind === 'fire') {
    const count = sk.id === 't5_inferno_apocalypse' ? 18 : sk.id === 't2_magma_cannon' ? 16 : 10;
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 430,
        vy: Math.sin(a) * 430,
        radius: 13,
        dmg: Math.round(tankDmg * 1.65),
        isCrit: true,
        isFireball: true,
        leavesFirePool: true,
        projKind: 'dragon_orb',
        angle: a,
        color: sk.color,
        glowColor: '#ffd43b',
        life: 1.0,
        maxLife: 1.0,
        pierce: 6,
        aoeRadius: 64,
        hitSet: new Set(),
      });
    }
    const poolCount = sk.id === 't5_inferno_apocalypse' ? 8 : 5;
    for (let j = 0; j < poolCount; j++) {
      const pa = (j * Math.PI * 2) / poolCount + session.elapsed;
      session.hazardZones.push({
        x: p.x + Math.cos(pa) * 115,
        y: p.y + Math.sin(pa) * 115,
        radius: 66,
        life: 4.5,
        maxLife: 4.5,
        tickTimer: 0.1,
        dmg: Math.max(24, Math.round(tankDmg * 0.55)),
        kind: 'player_fire',
        color: '#ff4d4f',
      });
    }
  } else if (sk.iconKind === 'shell') {
    if (sk.id === 't2_earthshaker') {
      summonSpikeWallLine(session, p.x, p.y, aim, 8, Math.round(tankDmg * 1.8), 4, '#e03131', '#ffd43b');
    }
    const count = sk.id === 't3_glacier_shells' ? 14 : 12;
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 650,
        vy: Math.sin(a) * 650,
        radius: 12,
        dmg: Math.round(tankDmg * 1.85),
        isCrit: true,
        isFireball: false,
        projKind: 'silver_piercer',
        angle: a,
        color: sk.color,
        glowColor: '#ffffff',
        life: 1.0,
        maxLife: 1.0,
        pierce: 99,
        aoeRadius: 42,
        hitSet: new Set(),
      });
    }
  } else if (sk.iconKind === 'barrage') {
    const count = sk.id === 't5_royal_barrage' ? 28 : 24;
    fireLaserFan(4, 0.3, '#00f0ff', false, 1.5);
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count;
      const mode = i % 3;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * (mode === 2 ? 620 : 480),
        vy: Math.sin(a) * (mode === 2 ? 620 : 480),
        radius: 11,
        dmg: Math.round(tankDmg * 1.55),
        isCrit: true,
        isFireball: mode === 1,
        appliesFrost: mode === 0,
        leavesFirePool: mode === 1,
        projKind: mode === 0 ? 'cryo_shard' : mode === 1 ? 'dragon_orb' : 'rail_beam',
        angle: a,
        color: mode === 0 ? '#74c0fc' : mode === 1 ? '#ff6b6b' : '#ffd43b',
        glowColor: '#ffffff',
        life: 1.05,
        maxLife: 1.05,
        pierce: 10,
        aoeRadius: 52,
        hitSet: new Set(),
      });
    }
  } else {
    // 'armor' | 'overdrive' | 'nuke'
    const invSec = sk.id === 't5_immortal_emperor' ? 6.0 : sk.id === 't4_aegis_protocol' ? 5.0 : sk.id === 't3_ice_citadel' ? 4.5 : 4.0;
    p.shieldTimer = Math.max(p.shieldTimer, invSec);
    p.invulnTimer = Math.max(p.invulnTimer, invSec);
    p.tankFortressTimer = Math.max(p.tankFortressTimer || 0, 6.0);
    p.fireRateBoostTimer = Math.max(p.fireRateBoostTimer, 5.5);
    if (sk.id === 't3_ice_citadel' || sk.id === 't5_immortal_emperor') {
      const healPct = sk.id === 't5_immortal_emperor' ? 0.35 : 0.25;
      p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * healPct));
    }
    session.shockwaves.push({ x: p.x, y: p.y, radius: 22, maxRadius: 280, life: 0.45, maxLife: 0.45, color: sk.color, lineWidth: 7 });
    for (const e of session.enemies) {
      if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 280 + e.radius) {
        const ka = Math.atan2(e.y - p.y, e.x - p.x);
        e.x += Math.cos(ka) * (e.isBoss ? 12 : 65);
        e.y += Math.sin(ka) * (e.isBoss ? 12 : 65);
        if (sk.id === 't3_ice_citadel') e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 1.2 : 3.2);
        damageEnemy(session, e, Math.round(tankDmg * 1.9), true, cb);
      }
    }
    session.enemyProjectiles = session.enemyProjectiles.filter((ep) => Math.hypot(ep.x - p.x, ep.y - p.y) > 290);
  }
  cb.onToast(`🚀 [${sk.keyLabel}] ${sk.name}!`);
}

function updateTankMainTurret(
  session: GameSession,
  persist: PersistentState,
  dt: number,
  cb: EngineCallbacks,
  input?: InputState
) {
  const vehStats = getEquippedVehicleStats(persist);
  const veh = vehStats.veh;
  if (!veh.isTank || session.autoFirePaused) return;
  const p = session.player;
  const insideTank = !p.tankHatchOpen;
  const overdriveMult = (p.tankFortressTimer || 0) > 0 ? 1.85 : 1;
  const rateMult =
    (insideTank ? 1.95 : 1.15) *
    (p.fireRateBoostTimer > 0 ? 1.35 : 1) *
    getShrineAggregates(session).fireRateMult *
    overdriveMult;
  p.tankCannonTimer = (p.tankCannonTimer || 0) - dt * rateMult;
  if (p.tankCannonTimer > 0) return;
  p.tankCannonTimer = 0.28;

  // Need at least an enemy in range or manual aim
  const aim = getAimAngle(session, input, 680);
  const dmgBase = getCurrentDamage(session, persist).amount;
  const tankMult = (veh.tankAmmoBonus || 2.8) * (insideTank ? 1.65 : 1.0) * (1 + (vehStats.lv - 1) * 0.08);
  const shotDmg = Math.max(20, Math.round(dmgBase * tankMult));

  const step = (p.tankCannonStep || 0) % 4;
  p.tankCannonStep = (p.tankCannonStep || 0) + 1;

  // Cycle through 4 devastating tank ammo types: 0 = Laser, 1 = Ice, 2 = Fire, 3 = Heavy Shell
  if (step === 0) {
    // 1. High-Power Piercing Tank Laser
    const dx = Math.cos(aim);
    const dy = Math.sin(aim);
    const len = 700;
    session.laserBeams.push({
      x1: p.x + dx * 18,
      y1: p.y - 4 + dy * 18,
      x2: p.x + dx * len,
      y2: p.y - 4 + dy * len,
      width: insideTank ? 18 : 13,
      color: veh.id === 'tank_inferno_siege' ? '#ff4d4f' : '#00f0ff',
      life: 0.2,
      maxLife: 0.2,
    });
    for (const e of session.enemies) {
      if (e.hp <= 0) continue;
      const ex = e.x - p.x;
      const ey = e.y - p.y;
      const proj = ex * dx + ey * dy;
      if (proj >= 0 && proj <= len && Math.abs(ex * dy - ey * dx) <= 24 + e.radius) {
        damageEnemy(session, e, Math.round(shotDmg * 1.45), true, cb);
      }
    }
  } else if (step === 1) {
    // 2. Heavy Cryo Ice Cannonball (freezes & splashes)
    for (const spread of insideTank ? [-0.14, 0, 0.14] : [0]) {
      const a = aim + spread;
      session.projectiles.push({
        x: p.x + Math.cos(a) * 20,
        y: p.y - 4 + Math.sin(a) * 20,
        vx: Math.cos(a) * 540,
        vy: Math.sin(a) * 540,
        radius: 11,
        dmg: Math.round(shotDmg * 1.15),
        isCrit: true,
        isFireball: false,
        appliesFrost: true,
        projKind: 'cryo_shard',
        angle: a,
        color: '#74c0fc',
        glowColor: '#a5f3fc',
        life: 1.05,
        maxLife: 1.05,
        pierce: 6,
        aoeRadius: 52,
        hitSet: new Set(),
      });
    }
  } else if (step === 2) {
    // 3. Incendiary Fire / Magma Cannonball
    for (const spread of insideTank ? [-0.12, 0.12] : [0]) {
      const a = aim + spread;
      session.projectiles.push({
        x: p.x + Math.cos(a) * 20,
        y: p.y - 4 + Math.sin(a) * 20,
        vx: Math.cos(a) * 490,
        vy: Math.sin(a) * 490,
        radius: 13,
        dmg: Math.round(shotDmg * 1.3),
        isCrit: true,
        isFireball: true,
        leavesFirePool: true,
        projKind: 'dragon_orb',
        angle: a,
        color: '#ff6b6b',
        glowColor: '#ffd43b',
        life: 1.0,
        maxLife: 1.0,
        pierce: 5,
        aoeRadius: 62,
        hitSet: new Set(),
      });
    }
  } else {
    // 4. Heavy Armor-Piercing Tank Shell (đạn thường hạng nặng)
    for (const spread of insideTank ? [-0.08, 0, 0.08] : [0]) {
      const a = aim + spread;
      session.projectiles.push({
        x: p.x + Math.cos(a) * 22,
        y: p.y - 4 + Math.sin(a) * 22,
        vx: Math.cos(a) * 690,
        vy: Math.sin(a) * 690,
        radius: 12,
        dmg: Math.round(shotDmg * 1.5),
        isCrit: true,
        isFireball: false,
        projKind: 'rail_beam',
        angle: a,
        color: '#ffd43b',
        glowColor: '#ffffff',
        life: 0.95,
        maxLife: 0.95,
        pierce: 12,
        aoeRadius: 44,
        hitSet: new Set(),
      });
    }
  }
}

/**
 * Kỹ năng chủ động riêng cho TỪNG KHẨU SÚNG [R]
 */
export function triggerGunActiveSkill(
  session: GameSession,
  persist: PersistentState,
  input: InputState,
  cb: EngineCallbacks
) {
  if (session.paused || session.choosingSkill || session.gameOver || session.dyingTimer > 0) return;
  const p = session.player;
  if (p.gunSkillCooldown > 0) return;

  const rawGunStats = getEquippedGunStats(persist);
  const secStats =
    persist.secondaryGunId && persist.secondaryGunId !== 'none' && persist.unlockedGuns?.[persist.secondaryGunId]
      ? getGunComputedStats(persist, persist.secondaryGunId)
      : null;
  const gunStats = !rawGunStats.isEmpty ? rawGunStats : secStats;
  if (!gunStats) {
    cb.onToast('⚠️ Bạn chưa gắn súng nào lên tay nhân vật!');
    return;
  }
  const gun = gunStats.gun;
  const dmgBase = Math.round(getCurrentDamage(session, persist).amount * gunStats.skillMult);
  p.gunSkillCooldown = p.gunSkillMaxCooldown * p.starCdrMult;
  audioEngine.gunActiveSkill();
  session.screenShake = Math.max(session.screenShake, 6);

  const aimAngle = getAimAngle(session, input, 560);
  const skillProfile = getGunCasingProfile(gun.id);
  const aimPanSkill = Math.cos(aimAngle) * 0.42;
  if (skillProfile.magSize > 0) {
    for (let ci = 0; ci < 3; ci++) {
      emitShellCasing(session, p.x + Math.cos(aimAngle) * 10, p.y - 4 + Math.sin(aimAngle) * 8, p.y + 14, aimAngle, skillProfile, false);
    }
    emitShellCasing(session, p.x + Math.cos(aimAngle) * 6, p.y - 2, p.y + 14, aimAngle, skillProfile, true);
    session.gunReloadDuration = Math.max(0.5, skillProfile.reloadDur * 1.15);
    session.gunReloadTimer = session.gunReloadDuration;
    session.gunReloadColor = skillProfile.secondaryColor;
    session.gunMagAmmo = skillProfile.magSize;
    session.gunMagMax = skillProfile.magSize;
    session.gunMagWeaponId = gun.id;
    session.gunRecoilTimer = 0.14;
    audioEngine.magReloadClick(aimPanSkill);
  }

  if (gun.id === 'pistol_silver') {
    for (let i = 0; i < 7; i++) {
      const a = aimAngle + (i - 3) * 0.11;
      session.projectiles.push({
        x: p.x + Math.cos(a) * 16,
        y: p.y + Math.sin(a) * 16,
        vx: Math.cos(a) * 650,
        vy: Math.sin(a) * 650,
        radius: 11,
        dmg: Math.round(dmgBase * 2.6),
        isCrit: true,
        isFireball: false,
        projKind: 'silver_piercer',
        angle: a,
        color: '#fff3bf',
        glowColor: gunStats.bulletGlowColor,
        starTier: gunStats.stars,
        life: 1.1,
        maxLife: 1.1,
        pierce: 8,
        aoeRadius: 0,
        hitSet: new Set(),
      });
    }
    cb.onToast(`🔫 ${gun.activeSkill.name}!`);
  } else if (gun.id === 'shotgun_storm') {
    for (let i = 0; i < 22; i++) {
      const a = (i * Math.PI * 2) / 22;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 470,
        vy: Math.sin(a) * 470,
        radius: 8,
        dmg: Math.round(dmgBase * 1.45),
        isCrit: true,
        isFireball: false,
        projKind: 'bullet',
        knockback: 70,
        color: '#ff922b',
        life: 0.6,
        maxLife: 0.6,
        pierce: 3,
        aoeRadius: 24,
        hitSet: new Set(),
      });
    }
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 14,
      maxRadius: 145,
      life: 0.3,
      maxLife: 0.3,
      color: '#ff922b',
      lineWidth: 5,
    });
    cb.onToast(`💥 ${gun.activeSkill.name}!`);
  } else if (gun.id === 'smg_viper') {
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI * 2) / 24 + session.elapsed;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 460,
        vy: Math.sin(a) * 460,
        radius: 6,
        dmg: Math.round(dmgBase * 1.35),
        isCrit: true,
        isFireball: false,
        projKind: 'bullet',
        appliesPoison: true,
        color: '#69db7c',
        life: 0.95,
        maxLife: 0.95,
        pierce: 4,
        aoeRadius: 0,
        hitSet: new Set(),
      });
    }
    session.hazardZones.push({
      x: p.x,
      y: p.y,
      radius: 115,
      life: 4.0,
      maxLife: 4.0,
      tickTimer: 0.1,
      dmg: Math.round(dmgBase * 0.55),
      kind: 'player_poison_mist',
      color: '#38d9a9',
    });
    cb.onToast(`🧪 ${gun.activeSkill.name}!`);
  } else if (gun.id === 'flame_blaster') {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 340,
        vy: Math.sin(a) * 340,
        radius: 12,
        dmg: Math.round(dmgBase * 1.95),
        isCrit: true,
        isFireball: true,
        projKind: 'bullet',
        color: '#ff6b6b',
        life: 0.85,
        maxLife: 0.85,
        pierce: 3,
        aoeRadius: 68,
        leavesFirePool: true,
        hitSet: new Set(),
      });
    }
    cb.onToast(`🔥 ${gun.activeSkill.name}!`);
  } else if (gun.id === 'plasma_cannon') {
    for (let i = 0; i < 3; i++) {
      const a = aimAngle + (i - 1) * 0.65;
      const hx = p.x + Math.cos(a) * 145;
      const hy = p.y + Math.sin(a) * 145;
      session.hazardZones.push({
        x: hx,
        y: hy,
        radius: 95,
        life: 2.6,
        maxLife: 2.6,
        tickTimer: 0.2,
        dmg: Math.round(dmgBase * 1.15),
        kind: 'player_singularity',
        color: '#66d9e8',
      });
    }
    cb.onToast(`🌀 ${gun.activeSkill.name}!`);
  } else if (gun.id === 'railgun_hyper') {
    const beamLen = 640;
    for (const off of [-0.22, 0, 0.22]) {
      const a = aimAngle + off;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      session.laserBeams.push({
        x1: p.x,
        y1: p.y,
        x2: p.x + dx * beamLen,
        y2: p.y + dy * beamLen,
        width: 24,
        color: '#3bc9db',
        life: 0.32,
        maxLife: 0.32,
      });
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        const ex = e.x - p.x;
        const ey = e.y - p.y;
        const proj = ex * dx + ey * dy;
        if (proj >= 0 && proj <= beamLen && Math.abs(ex * dy - ey * dx) <= 22 + e.radius) {
          e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.6 : 1.8);
          damageEnemy(session, e, Math.round(dmgBase * 3.4), true, cb);
        }
      }
    }
    cb.onToast(`⚡ ${gun.activeSkill.name}!`);
  } else if (gun.id === 'gatling_vulcan') {
    p.gunOverdriveTimer = 3.5;
    p.fireRateBoostTimer = Math.max(p.fireRateBoostTimer, 3.5);
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 12,
      maxRadius: 110,
      life: 0.3,
      maxLife: 0.3,
      color: '#fcc419',
      lineWidth: 4,
    });
    cb.onToast(`🔥 ${gun.activeSkill.name}! (Quá tải 3.5s)`);
  } else if (gun.id === 'cryo_launcher') {
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI * 2) / 10;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 350,
        vy: Math.sin(a) * 350,
        radius: 11,
        dmg: Math.round(dmgBase * 1.85),
        isCrit: true,
        isFireball: false,
        projKind: 'cryo_shard',
        angle: a,
        appliesFrost: true,
        color: '#a5f3fc',
        life: 0.85,
        maxLife: 0.85,
        pierce: 4,
        aoeRadius: 68,
        hitSet: new Set(),
      });
    }
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 16,
      maxRadius: 175,
      life: 0.36,
      maxLife: 0.36,
      color: '#74c0fc',
      lineWidth: 5,
    });
    cb.onToast(`❄️ ${gun.activeSkill.name}!`);
  } else if (gun.id === 'homing_missile') {
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI * 2) / 14;
      session.projectiles.push({
        x: p.x + Math.cos(a) * 14,
        y: p.y + Math.sin(a) * 14,
        vx: Math.cos(a) * 310,
        vy: Math.sin(a) * 310,
        radius: 9,
        dmg: Math.round(dmgBase * 2.15),
        isCrit: true,
        isFireball: true,
        projKind: 'homing_rocket',
        angle: a,
        isHoming: true,
        color: gunStats.bulletColor,
        glowColor: gunStats.bulletGlowColor,
        starTier: gunStats.stars,
        life: 2.0,
        maxLife: 2.0,
        pierce: 1,
        aoeRadius: 64,
        hitSet: new Set(),
      });
    }
    cb.onToast(`🚀 ${gun.activeSkill.name}!`);
  } else if (gun.id === 'tesla_coil') {
    const nearby = session.enemies
      .filter((e) => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 460)
      .slice(0, 18);
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 18,
      maxRadius: 260,
      life: 0.36,
      maxLife: 0.36,
      color: '#b197fc',
      lineWidth: 5,
    });
    for (const e of nearby) {
      session.lightningArcs.push({ x1: p.x, y1: p.y, x2: e.x, y2: e.y, life: 0.28, color: '#d0bfff' });
      e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.5 : 1.3);
      damageEnemy(session, e, Math.round(dmgBase * 2.4), true, cb);
    }
    cb.onToast(`⚡ ${gun.activeSkill.name}!`);
  } else if (gun.id === 'flamethrower_continuous') {
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 390,
        vy: Math.sin(a) * 390,
        radius: 13,
        dmg: Math.round(dmgBase * 2.15),
        isCrit: true,
        isFireball: true,
        projKind: 'fire_breath',
        angle: a,
        color: '#ff6b6b',
        glowColor: '#ffd43b',
        life: 0.95,
        maxLife: 0.95,
        pierce: 4,
        aoeRadius: 74,
        leavesFirePool: true,
        hitSet: new Set(),
      });
    }
    cb.onToast(`🔥 ${gun.activeSkill.name}!`);
  } else if (gun.id === 'laser_cannon_super') {
    const beamLen = 920;
    for (const off of [-0.26, 0, 0.26]) {
      const a = aimAngle + off;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      session.laserBeams.push({
        x1: p.x,
        y1: p.y,
        x2: p.x + dx * beamLen,
        y2: p.y + dy * beamLen,
        width: 30,
        color: '#00f0ff',
        life: 0.38,
        maxLife: 0.38,
      });
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        const ex = e.x - p.x;
        const ey = e.y - p.y;
        const proj = ex * dx + ey * dy;
        if (proj >= 0 && proj <= beamLen && Math.abs(ex * dy - ey * dx) <= 28 + e.radius) {
          damageEnemy(session, e, Math.round(dmgBase * 4.2), true, cb);
        }
      }
    }
    cb.onToast(`⚡ ${gun.activeSkill.name}!`);
  } else if (gun.id === 'abyss_reaper_cannon') {
    audioEngine.abyssCast();
    const beamLen = 840;
    for (let i = 0; i < 8; i++) {
      const a = aimAngle + (i * Math.PI * 2) / 8;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      session.laserBeams.push({
        x1: p.x,
        y1: p.y,
        x2: p.x + dx * beamLen,
        y2: p.y + dy * beamLen,
        width: 24,
        color: '#ff2a4b',
        life: 0.36,
        maxLife: 0.36,
      });
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        const ex = e.x - p.x;
        const ey = e.y - p.y;
        const proj = ex * dx + ey * dy;
        if (proj >= 0 && proj <= beamLen && Math.abs(ex * dy - ey * dx) <= 24 + e.radius) {
          damageEnemy(session, e, Math.round(dmgBase * 3.8), true, cb);
        }
      }
    }
    for (let k = 0; k < 4; k++) {
      const ang = (k * Math.PI) / 2;
      session.hazardZones.push({
        x: p.x + Math.cos(ang) * 130,
        y: p.y + Math.sin(ang) * 130,
        radius: 90,
        life: 2.8,
        maxLife: 2.8,
        tickTimer: 0.16,
        dmg: Math.round(dmgBase * 1.4),
        kind: 'player_abyss_pool',
        color: '#ff2a4b',
      });
    }
    cb.onToast(`☠️ ${gun.activeSkill.name}!`);
  } else if (gun.id === 'shock_baton') {
    const elecRad = 210 * p.starAoeMult;
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 18,
      maxRadius: elecRad,
      life: 0.34,
      maxLife: 0.34,
      color: '#00f0ff',
      lineWidth: 6,
    });
    for (const e of session.enemies) {
      if (e.hp <= 0) continue;
      if (Math.hypot(e.x - p.x, e.y - p.y) <= elecRad + e.radius) {
        session.lightningArcs.push({ x1: p.x, y1: p.y, x2: e.x, y2: e.y, life: 0.25, color: '#00f0ff' });
        e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 1.2 : 2.5);
        const dmg = e.isBoss ? Math.round(dmgBase * 4.5) : e.hp + 99999;
        damageEnemy(session, e, dmg, true, cb);
      }
    }
    cb.onToast(`⚡ ${gun.activeSkill.name}!`);
  } else if (gun.id === 'cryo_laser_beam') {
    audioEngine.soundFX('laser');
    const beamLen = 780;
    for (let i = -2; i <= 2; i++) {
      const a = aimAngle + i * 0.14;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      session.laserBeams.push({
        x1: p.x,
        y1: p.y,
        x2: p.x + dx * beamLen,
        y2: p.y + dy * beamLen,
        width: 24,
        color: '#74c0fc',
        life: 0.34,
        maxLife: 0.34,
      });
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        const ex = e.x - p.x;
        const ey = e.y - p.y;
        const proj = ex * dx + ey * dy;
        if (proj >= 0 && proj <= beamLen && Math.abs(ex * dy - ey * dx) <= 24 + e.radius) {
          e.slowTimer = Math.max(e.slowTimer, 4.5);
          e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.8 : 2.2);
          damageEnemy(session, e, Math.round(dmgBase * 3.6), true, cb);
        }
      }
    }
    cb.onToast(`❄️ ${gun.activeSkill.name}!`);
  } else if (gun.id === 'void_katana') {
    audioEngine.abyssCast();
    for (let s = 0; s < 6; s++) {
      const a = aimAngle + (s - 2.5) * 0.28;
      session.projectiles.push({
        x: p.x + Math.cos(a) * 20,
        y: p.y + Math.sin(a) * 20,
        vx: Math.cos(a) * 560,
        vy: Math.sin(a) * 560,
        radius: 28,
        dmg: Math.round(dmgBase * 3.2),
        isCrit: true,
        isFireball: false,
        projKind: 'crimson_slash',
        angle: a,
        color: '#be4bdb',
        glowColor: '#ffffff',
        life: 0.85,
        maxLife: 0.85,
        pierce: 99,
        aoeRadius: 36,
        hitSet: new Set(),
      });
    }
    for (let ep = session.enemyProjectiles.length - 1; ep >= 0; ep--) {
      if (Math.hypot(session.enemyProjectiles[ep].x - p.x, session.enemyProjectiles[ep].y - p.y) <= 240) {
        session.enemyProjectiles.splice(ep, 1);
      }
    }
    cb.onToast(`⚔️ ${gun.activeSkill.name}!`);
  }
}

export function triggerSkullArmySummon(
  session: GameSession,
  persist: PersistentState,
  cb: EngineCallbacks
) {
  if (session.paused || session.choosingSkill || session.gameOver || session.dyingTimer > 0) return;
  const p = session.player;
  audioEngine.hiHuHa();
  session.screenShake = Math.max(session.screenShake, 12);

  const hadExistingAllies = session.allySkulls.length > 0;
  if (hadExistingAllies) {
    const order: SkullCommandMode[] = ['cursor', 'guard', 'hunt'];
    const curIdx = order.indexOf(session.skullCommandMode || 'cursor');
    session.skullCommandMode = order[(curIdx + 1) % order.length];
  } else {
    session.skullCommandMode = 'cursor';
  }

  const MAX_SKULLS = 16;
  const baseDmg = Math.max(25, Math.round(getCurrentDamage(session, persist).amount * 1.65));
  let convertedCount = 0;

  // 1. Thu phục quái xương / đầu lâu gần người thành đệ đầu lâu lít nhít
  for (let i = session.enemies.length - 1; i >= 0; i--) {
    if (session.allySkulls.length >= MAX_SKULLS) break;
    const e = session.enemies[i];
    if (e.isBoss || e.hp <= 0) continue;
    const isSkullType =
      e.archetype === 'skeleton_knight' || e.archetype === 'blood_bat' || e.archetype === 'necromancer_mob';
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if ((isSkullType && d <= 780) || d <= 360) {
      const variant: AllySkullMinion['variant'] =
        e.archetype === 'blood_bat' ? 'void_bat' : e.archetype === 'skeleton_knight' ? 'bone_knight' : 'crimson_skull';
      session.allySkulls.push({
        id: session.nextEnemyId++,
        x: e.x,
        y: e.y,
        vx: 0,
        vy: 0,
        radius: 13,
        dmg: baseDmg,
        life: 32,
        maxLife: 32,
        attackCd: 0.1,
        biteTimer: 0,
        phase: Math.random() * Math.PI * 2,
        facingX: p.x >= e.x ? 1 : -1,
        variant,
      });
      for (let k = 0; k < 5; k++) {
        const a = (k * Math.PI * 2) / 5;
        session.particles.push({
          x: e.x,
          y: e.y,
          vx: Math.cos(a) * 90,
          vy: Math.sin(a) * 90,
          size: 4,
          color: k % 2 === 0 ? '#ff4d6d' : '#f8f9fa',
          life: 0.35,
          maxLife: 0.35,
        });
      }
      session.enemies.splice(i, 1);
      convertedCount++;
    }
  }

  // 2. Chuyển hóa đầu lâu rớt trên đường thành đệ tử luôn
  for (let i = session.roadPickups.length - 1; i >= 0; i--) {
    if (session.allySkulls.length >= MAX_SKULLS) break;
    const pk = session.roadPickups[i];
    if (pk.type === 'skull_bone' && Math.hypot(pk.x - p.x, pk.y - p.y) <= 780) {
      session.allySkulls.push({
        id: session.nextEnemyId++,
        x: pk.x,
        y: pk.y,
        vx: 0,
        vy: 0,
        radius: 13,
        dmg: baseDmg,
        life: 32,
        maxLife: 32,
        attackCd: 0.05,
        biteTimer: 0,
        phase: Math.random() * Math.PI * 2,
        facingX: 1,
        variant: 'crimson_skull',
      });
      session.roadPickups.splice(i, 1);
      convertedCount++;
    }
  }

  // 3. Nếu chưa đủ ít nhất 6 đệ, triệu hồi thêm bầy đầu lâu lít nhít quanh bản thân
  const targetMin = hadExistingAllies ? Math.min(MAX_SKULLS, session.allySkulls.length) : 8;
  let spawnedCount = 0;
  while (session.allySkulls.length < Math.min(MAX_SKULLS, Math.max(6, targetMin))) {
    const idx = session.allySkulls.length;
    const ang = (idx * Math.PI * 2) / 8 + session.elapsed * 0.5;
    const dist = 54 + (idx % 2) * 20;
    const variants: AllySkullMinion['variant'][] = ['crimson_skull', 'bone_knight', 'void_bat'];
    session.allySkulls.push({
      id: session.nextEnemyId++,
      x: p.x + Math.cos(ang) * dist,
      y: p.y + Math.sin(ang) * dist,
      vx: 0,
      vy: 0,
      radius: 13,
      dmg: baseDmg,
      life: 32,
      maxLife: 32,
      attackCd: 0.1 + (idx % 3) * 0.08,
      biteTimer: 0,
      phase: idx * 0.8,
      facingX: Math.cos(ang) >= 0 ? 1 : -1,
      variant: variants[idx % variants.length],
    });
    spawnedCount++;
  }

  // Gia hạn thời gian sống cho cả đội hình khi bấm [O]
  for (const sk of session.allySkulls) {
    sk.life = Math.max(sk.life, 28);
    sk.dmg = Math.max(sk.dmg, baseDmg);
  }

  session.shockwaves.push({
    x: p.x,
    y: p.y,
    radius: 16,
    maxRadius: 150,
    life: 0.35,
    maxLife: 0.35,
    color: session.skullCommandMode === 'guard' ? '#63e6be' : session.skullCommandMode === 'hunt' ? '#ff4d6d' : '#ffd43b',
    lineWidth: 4,
  });

  const modeLabel =
    session.skullCommandMode === 'cursor'
      ? '🎯 ĐÁNH THEO CON TRỎ'
      : session.skullCommandMode === 'guard'
      ? '🛡️ HỘ VỆ QUANH BẠN'
      : '🔥 TỰ DO SĂN QUÁI & BOSS';
  cb.onToast(
    `💀 ${session.allySkulls.length} Đệ Đầu Lâu (${convertedCount > 0 ? `+${convertedCount} thu phục` : `+${spawnedCount} triệu hồi`}) · ${modeLabel}`
  );
}

/**
 * Tuyệt Chiêu Riêng cho TỪNG NHÂN VẬT [Q]
 */
export function triggerHeroUltimate(
  session: GameSession,
  persist: PersistentState,
  cb: EngineCallbacks,
  input?: InputState
) {
  if (session.paused || session.choosingSkill || session.gameOver || session.dyingTimer > 0) return;
  const p = session.player;
  if (p.heroSkillCooldown > 0) return;

  const heroCfg = getHeroComputedStats(persist, session.heroId).base;
  const dmgBase = getCurrentDamage(session, persist).amount;
  p.heroSkillCooldown = p.heroSkillMaxCooldown * p.starCdrMult;
  audioEngine.specialSkill();
  session.screenShake = Math.max(session.screenShake, 8);

  if (session.heroId === 'warrior') {
    p.whirlwindTimer = 2.4;
    p.whirlwindTick = 0;
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.12));
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 15,
      maxRadius: 120,
      life: 0.35,
      maxLife: 0.35,
      color: '#ff6b6b',
      lineWidth: 5,
    });
    cb.onToast(`⚔️ ${heroCfg.specialSkill.name}!`);
  } else if (session.heroId === 'ranger') {
    const baseAngle = getAimAngle(session, input, 600);
    for (let i = 0; i < 18; i++) {
      const a = baseAngle + (i - 8.5) * 0.14;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 560,
        vy: Math.sin(a) * 560,
        radius: 7,
        dmg: Math.round(dmgBase * 1.45),
        isCrit: true,
        isFireball: false,
        projKind: 'arrow',
        angle: a,
        color: '#69db7c',
        life: 1.2,
        maxLife: 1.2,
        pierce: 6,
        aoeRadius: 0,
        hitSet: new Set(),
      });
    }
    cb.onToast(`🏹 ${heroCfg.specialSkill.name}!`);
  } else if (session.heroId === 'thief') {
    p.invulnTimer = Math.max(p.invulnTimer, 1.2);
    for (let i = 0; i < 3; i++) {
      session.dashAfterimages.push({
        heroId: session.heroId,
        x: p.x + (i - 1) * 26,
        y: p.y - (i % 2) * 14,
        facingX: p.facingX,
        alpha: 0.75,
        life: 0.45,
        maxLife: 0.45,
      });
    }
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 480,
        vy: Math.sin(a) * 480,
        radius: 7,
        dmg: Math.round(dmgBase * 1.8),
        isCrit: true,
        isFireball: false,
        projKind: 'phantom_shuriken',
        angle: a,
        color: '#da77f2',
        life: 1.0,
        maxLife: 1.0,
        pierce: 4,
        aoeRadius: 0,
        hitSet: new Set(),
      });
    }
    cb.onToast(`🗡️ ${heroCfg.specialSkill.name}!`);
  } else if (session.heroId === 'wizard') {
    const targets = [...session.enemies]
      .filter((e) => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 480)
      .sort((a, b) => b.maxHp - a.maxHp)
      .slice(0, 5);

    for (let i = 0; i < 5; i++) {
      const tx = targets[i] ? targets[i].x : p.x + Math.cos((i * Math.PI * 2) / 5) * 140;
      const ty = targets[i] ? targets[i].y : p.y + Math.sin((i * Math.PI * 2) / 5) * 140;

      session.shockwaves.push({
        x: tx,
        y: ty,
        radius: 12,
        maxRadius: 95,
        life: 0.42,
        maxLife: 0.42,
        color: '#9775fa',
        lineWidth: 5,
      });
      session.lightningArcs.push({ x1: tx - 20, y1: ty - 240, x2: tx, y2: ty, life: 0.25, color: '#d0bfff' });

      for (const e of session.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - tx, e.y - ty) <= 98 + e.radius) {
          damageEnemy(session, e, Math.round(dmgBase * 2.5), true, cb);
        }
      }
      for (let k = 0; k < 10; k++) {
        const a = Math.random() * Math.PI * 2;
        session.particles.push({
          x: tx,
          y: ty,
          vx: Math.cos(a) * 140,
          vy: Math.sin(a) * 140,
          size: 6,
          color: k % 2 === 0 ? '#9775fa' : '#ffd43b',
          life: 0.4,
          maxLife: 0.4,
        });
      }
    }
    cb.onToast(`🔮 ${heroCfg.specialSkill.name}!`);
  } else if (session.heroId === 'paladin') {
    session.enemyProjectiles = [];
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.28));
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 20,
      maxRadius: 270,
      life: 0.5,
      maxLife: 0.5,
      color: '#ffd43b',
      lineWidth: 7,
    });
    session.hazardZones.push({
      x: p.x,
      y: p.y,
      radius: 145,
      life: 3.0,
      maxLife: 3.0,
      tickTimer: 0.1,
      dmg: Math.round(dmgBase * 0.9),
      kind: 'player_holy',
      color: '#ffe066',
    });
    for (const e of session.enemies) {
      if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 270 + e.radius) {
        damageEnemy(session, e, Math.round(dmgBase * 2.2), true, cb);
      }
    }
    cb.onToast(`✨ ${heroCfg.specialSkill.name}! (+28% HP)`);
  } else if (session.heroId === 'celestial_god') {
    session.enemyProjectiles = [];
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.65));
    p.shieldTimer = Math.max(p.shieldTimer, 6.0);
    session.screenShake = Math.max(session.screenShake, 32);
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 30,
      maxRadius: 720,
      life: 0.85,
      maxLife: 0.85,
      color: '#ff6b6b',
      lineWidth: 12,
    });
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 15,
      maxRadius: 580,
      life: 0.65,
      maxLife: 0.65,
      color: '#ffd43b',
      lineWidth: 8,
    });
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI * 2) / 24;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 750,
        vy: Math.sin(a) * 750,
        radius: 12,
        dmg: Math.round(dmgBase * 6.0),
        isCrit: true,
        isFireball: true,
        projKind: 'bomb',
        angle: a,
        color: '#ff922b',
        glowColor: '#ff4d4f',
        starTier: 5,
        life: 1.6,
        maxLife: 1.6,
        pierce: 99,
        aoeRadius: 180,
        hitSet: new Set(),
      });
    }
    for (const e of session.enemies) {
      if (e.hp > 0) {
        damageEnemy(session, e, Math.round(dmgBase * 14.5), true, cb);
        session.smitePillars.push({
          x: e.x,
          y: e.y,
          radius: 80,
          color: '#ff6b6b',
          life: 0.7,
          maxLife: 0.7,
        });
      }
    }
    cb.onToast(`☢️ ATOMIC BOMB DETONATED! TOTAL MAP ANNIHILATION!`);
  } else if (session.heroId === 'abyss_sovereign') {
    // [Q] upgraded to 2x Nuclear Bomb Power (29.0x vs Celestial God's 14.5x!)
    const eclipseBoost = 1 + (p.skills.ab_eternal_eclipse || 0) * 0.4;
    audioEngine.abyssCast();
    audioEngine.nukeBlast();
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.55));
    p.shieldTimer = Math.max(p.shieldTimer, 4.5);
    session.enemyProjectiles = [];
    session.screenShake = Math.max(session.screenShake, 36);
    session.shockwaves.push(
      { x: p.x, y: p.y, radius: 30, maxRadius: 820, life: 0.9, maxLife: 0.9, color: '#ff1e3c', lineWidth: 14 },
      { x: p.x, y: p.y, radius: 18, maxRadius: 640, life: 0.72, maxLife: 0.72, color: '#ffd43b', lineWidth: 10 },
      { x: p.x, y: p.y, radius: 12, maxRadius: 480, life: 0.55, maxLife: 0.55, color: '#9c36b5', lineWidth: 8 }
    );
    for (let i = 0; i < 28; i++) {
      const a = (i * Math.PI * 2) / 28;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 820,
        vy: Math.sin(a) * 820,
        radius: 15,
        dmg: Math.round(dmgBase * 12.0 * eclipseBoost),
        isCrit: true,
        isFireball: true,
        projKind: 'nuke',
        angle: a,
        color: '#ff1e3c',
        glowColor: '#ffd43b',
        starTier: 10,
        life: 1.8,
        maxLife: 1.8,
        pierce: 99,
        aoeRadius: 220,
        hitSet: new Set(),
      });
    }
    const beamLen = 920;
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI * 2) / 24 + session.elapsed;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      session.laserBeams.push({
        x1: p.x,
        y1: p.y,
        x2: p.x + dx * beamLen,
        y2: p.y + dy * beamLen,
        width: 26,
        color: i % 2 === 0 ? '#ff1e3c' : '#9c36b5',
        life: 0.52,
        maxLife: 0.52,
      });
    }
    for (let h = 0; h < 4; h++) {
      const ang = (h * Math.PI * 2) / 4;
      session.hazardZones.push({
        x: p.x + Math.cos(ang) * 185,
        y: p.y + Math.sin(ang) * 185,
        radius: 145,
        life: 5.0,
        maxLife: 5.0,
        tickTimer: 0.14,
        dmg: Math.round(dmgBase * 3.2 * eclipseBoost),
        kind: 'player_singularity',
        color: '#ff1e3c',
      });
    }
    for (const e of session.enemies) {
      if (e.hp > 0) {
        damageEnemy(session, e, Math.round(dmgBase * 29.0 * eclipseBoost), true, cb);
        session.smitePillars.push({ x: e.x, y: e.y, radius: 95, color: '#ff1e3c', life: 0.78, maxLife: 0.78 });
      }
    }
    cb.onToast(`☢️ SIÊU BOM NGUYÊN TỬ HẮC ÁM x2! (+55% HP)`);
  } else if (session.heroId === 'eclipse_valkyrie') {
    const isEc = session.valkyrieForm === 'eclipse';
    audioEngine.specialSkill();
    audioEngine.nukeBlast();
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.34));
    p.shieldTimer = Math.max(p.shieldTimer, 3.6);
    session.valkyrieEnergy = Math.min(100, (session.valkyrieEnergy ?? 50) + (isEc ? 18 : 30));
    session.enemyProjectiles = [];
    session.screenShake = Math.max(session.screenShake, 26);
    const primCol = isEc ? '#cc5de8' : '#ffd43b';
    const secCol = isEc ? '#ff2a4b' : '#22d3ee';
    session.shockwaves.push(
      { x: p.x, y: p.y, radius: 20, maxRadius: 560, life: 0.72, maxLife: 0.72, color: primCol, lineWidth: 11 },
      { x: p.x, y: p.y, radius: 14, maxRadius: 390, life: 0.55, maxLife: 0.55, color: secCol, lineWidth: 7 }
    );
    for (let i = 0; i < 20; i++) {
      const a = (i * Math.PI * 2) / 20;
      pushProjectileSafe(session, {
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 620,
        vy: Math.sin(a) * 620,
        radius: isEc ? 18 : 11,
        dmg: Math.round(dmgBase * (isEc ? 7.2 : 5.4)),
        isCrit: true,
        isFireball: false,
        projKind: isEc ? 'crimson_slash' : 'holy_lance',
        angle: a,
        color: primCol,
        glowColor: secCol,
        starTier: 8,
        life: 1.35,
        maxLife: 1.35,
        pierce: 99,
        aoeRadius: isEc ? 85 : 55,
        hitSet: new Set(),
      });
    }
    for (const e of session.enemies) {
      if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, 580 + e.radius)) {
        damageEnemy(session, e, Math.round(dmgBase * (isEc ? 14.5 : 10.5)), true, cb);
        if (Math.random() < 0.45) {
          pushSmitePillarSafe(session, { x: e.x, y: e.y, radius: 75, color: primCol, life: 0.55, maxLife: 0.55 });
        }
      }
    }
    cb.onToast(isEc ? '🌑 PHÁN QUYẾT THIÊN THỰC! (+34% HP)' : '☀️ PHÁN QUYẾT THÁI DƯƠNG! (+30 Năng lượng)');
  }
}

/**
 * Biến Hình Song Dạng Nhật Thực [K] (Độc quyền Chiến Thần Nhật Thực)
 */
export function triggerHeroTransform(
  session: GameSession,
  _persist: PersistentState,
  cb: EngineCallbacks
) {
  if (session.paused || session.choosingSkill || session.gameOver || session.dyingTimer > 0) return;
  if (session.heroId !== 'eclipse_valkyrie') return;
  const p = session.player;
  if ((session.valkyrieTransformCd || 0) > 0) return;

  const curForm = session.valkyrieForm || 'solar';
  const nextForm: 'solar' | 'eclipse' = curForm === 'solar' ? 'eclipse' : 'solar';
  if (nextForm === 'eclipse' && (session.valkyrieEnergy ?? 0) < 20) {
    cb.onToast('☀️ Cần tối thiểu 20 Năng lượng Nhật Thực để hóa thân Bóng Tối!');
    return;
  }

  session.valkyrieForm = nextForm;
  session.valkyrieTransformMaxCd = Math.max(2.0, 4.0 * p.starCdrMult);
  session.valkyrieTransformCd = session.valkyrieTransformMaxCd;
  session.valkyrieTransformTimer = 0.65;
  p.invulnTimer = Math.max(p.invulnTimer, 1.3);
  p.shieldTimer = Math.max(p.shieldTimer, 2.2);
  const healPct = nextForm === 'solar' ? 0.18 : 0.14 + (p.skills.ev_dual_wings || 0) * 0.02;
  p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * healPct));
  if (nextForm === 'solar') {
    session.valkyrieEnergy = Math.min(100, (session.valkyrieEnergy ?? 0) + 25);
  }

  // Clear bullets around Valkyrie on transformation burst
  for (let ep = session.enemyProjectiles.length - 1; ep >= 0; ep--) {
    if (distSqWithin(session.enemyProjectiles[ep].x, session.enemyProjectiles[ep].y, p.x, p.y, 260)) {
      swapPop(session.enemyProjectiles, ep);
    }
  }

  const dmgBase = getCurrentDamage(session, _persist).amount;
  const burstCol = nextForm === 'eclipse' ? '#cc5de8' : '#ffd43b';
  const secCol = nextForm === 'eclipse' ? '#ff2a4b' : '#22d3ee';
  audioEngine.phase2TransformBoom();
  session.screenShake = Math.max(session.screenShake, 18);
  session.shockwaves.push(
    { x: p.x, y: p.y, radius: 14, maxRadius: 340, life: 0.5, maxLife: 0.5, color: burstCol, lineWidth: 9 },
    { x: p.x, y: p.y, radius: 8, maxRadius: 220, life: 0.36, maxLife: 0.36, color: secCol, lineWidth: 5 }
  );
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI * 2) / 14;
    pushProjectileSafe(session, {
      x: p.x,
      y: p.y,
      vx: Math.cos(a) * 560,
      vy: Math.sin(a) * 560,
      radius: nextForm === 'eclipse' ? 16 : 9,
      dmg: Math.round(dmgBase * 4.5),
      isCrit: true,
      isFireball: false,
      projKind: nextForm === 'eclipse' ? 'crimson_slash' : 'holy_lance',
      angle: a,
      color: burstCol,
      glowColor: secCol,
      life: 0.95,
      maxLife: 0.95,
      pierce: 99,
      aoeRadius: 42,
      hitSet: new Set(),
    });
  }
  for (let k = 0; k < 24; k++) {
    const a = (k * Math.PI * 2) / 24;
    const spd = 120 + Math.random() * 190;
    pushParticleSafe(session, {
      x: p.x,
      y: p.y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      size: 6,
      color: k % 2 === 0 ? burstCol : secCol,
      life: 0.45,
      maxLife: 0.45,
    });
  }
  pushFloatingTextSafe(session, {
    x: p.x,
    y: p.y - 44,
    text: nextForm === 'eclipse' ? '🌑 DẠNG NHẬT THỰC!' : '☀️ DẠNG THÁI DƯƠNG!',
    color: burstCol,
    life: 1.25,
    big: true,
  });
  cb.onToast(
    nextForm === 'eclipse'
      ? '🌑 BIẾN HÌNH NHẬT THỰC: +45% Sát thương, +20% Chí mạng & +18% Tốc!'
      : '☀️ TRỞ VỀ THÁI DƯƠNG: Hồi máu + Hồi Năng lượng Nhật Thực!'
  );
}

/**
 * Tuyệt Chiêu Thứ 2 [B] / [F] (Chúa Tể Hắc Ám & Chiến Thần Nhật Thực)
 */
export function triggerHeroSecondUltimate(
  session: GameSession,
  persist: PersistentState,
  cb: EngineCallbacks,
  input?: InputState
) {
  if (session.paused || session.choosingSkill || session.gameOver || session.dyingTimer > 0) return;
  const heroCfg = getHeroComputedStats(persist, session.heroId).base;
  if (!heroCfg.secondSpecialSkill) return;
  const p = session.player;
  if (p.heroSkill2Cooldown > 0) return;

  if (session.heroId === 'eclipse_valkyrie') {
    const dmgBase = getCurrentDamage(session, persist).amount;
    p.heroSkill2Cooldown = p.heroSkill2MaxCooldown * p.starCdrMult;
    session.valkyrieEnergy = Math.min(100, (session.valkyrieEnergy ?? 50) + 45);
    session.enemyProjectiles = [];
    p.invulnTimer = Math.max(p.invulnTimer, 3.5);
    p.shieldTimer = Math.max(p.shieldTimer, 4.0);
    audioEngine.nukeBlast();
    audioEngine.phase2TransformBoom();
    session.screenShake = Math.max(session.screenShake, 32);
    session.shockwaves.push(
      { x: p.x, y: p.y, radius: 22, maxRadius: 740, life: 0.85, maxLife: 0.85, color: '#cc5de8', lineWidth: 13 },
      { x: p.x, y: p.y, radius: 14, maxRadius: 560, life: 0.65, maxLife: 0.65, color: '#ffd43b', lineWidth: 9 }
    );
    for (let i = 0; i < 20; i++) {
      const a = (i * Math.PI * 2) / 20;
      pushProjectileSafe(session, {
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 640,
        vy: Math.sin(a) * 640,
        radius: 17,
        dmg: Math.round(dmgBase * 8.5),
        isCrit: true,
        isFireball: false,
        projKind: i % 2 === 0 ? 'boomerang_scythe' : 'holy_lance',
        boomerangReturn: i % 2 === 0,
        angle: a,
        color: i % 2 === 0 ? '#cc5de8' : '#ffd43b',
        glowColor: '#ff2a4b',
        starTier: 9,
        life: 1.5,
        maxLife: 1.5,
        pierce: 99,
        aoeRadius: 90,
        hitSet: new Set(),
      });
    }
    for (const e of session.enemies) {
      if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, 720 + e.radius)) {
        damageEnemy(session, e, Math.round(dmgBase * 18.0), true, cb);
        pushSmitePillarSafe(session, { x: e.x, y: e.y, radius: 86, color: '#cc5de8', life: 0.62, maxLife: 0.62 });
      }
    }
    cb.onToast('🌑☀️ HẮC NGUYỆT HỦY DIỆT! (+45 Năng Lượng & Bất tử 3.5s)');
    return;
  }

  const eclipseBoost = 1 + (p.skills.ab_eternal_eclipse || 0) * 0.4;
  const dmgBase = Math.round(getCurrentDamage(session, persist).amount * eclipseBoost);
  p.heroSkill2Cooldown = p.heroSkill2MaxCooldown * p.starCdrMult;
  session.enemyProjectiles = [];
  p.invulnTimer = Math.max(p.invulnTimer, 5.0);
  p.shieldTimer = Math.max(p.shieldTimer, 5.0);
  audioEngine.nukeBlast();
  audioEngine.abyssCast();
  session.screenShake = Math.max(session.screenShake, 38);

  session.shockwaves.push(
    { x: p.x, y: p.y, radius: 28, maxRadius: 860, life: 0.95, maxLife: 0.95, color: '#ff1e3c', lineWidth: 14 },
    { x: p.x, y: p.y, radius: 18, maxRadius: 680, life: 0.78, maxLife: 0.78, color: '#cc5de8', lineWidth: 10 },
    { x: p.x, y: p.y, radius: 12, maxRadius: 500, life: 0.6, maxLife: 0.6, color: '#ffd43b', lineWidth: 8 }
  );

  for (let i = 0; i < 28; i++) {
    const a = (i * Math.PI * 2) / 28;
    session.projectiles.push({
      x: p.x,
      y: p.y,
      vx: Math.cos(a) * 800,
      vy: Math.sin(a) * 800,
      radius: 15,
      dmg: Math.round(dmgBase * 12.5),
      isCrit: true,
      isFireball: true,
      projKind: 'nuke',
      angle: a,
      color: '#cc5de8',
      glowColor: '#ff1e3c',
      starTier: 10,
      life: 1.8,
      maxLife: 1.8,
      pierce: 99,
      aoeRadius: 220,
      hitSet: new Set(),
    });
  }

  const aim = getAimAngle(session, input, 540);
  for (let w = 0; w < 6; w++) {
    summonSpikeWallLine(
      session,
      p.x,
      p.y,
      aim + (w * Math.PI) / 3,
      8,
      Math.round(dmgBase * 4.5),
      10,
      '#210b19',
      '#ff2a4b'
    );
  }
  for (let h = 0; h < 4; h++) {
    const ang = (h * Math.PI * 2) / 4 + 0.4;
    session.hazardZones.push({
      x: p.x + Math.cos(ang) * 200,
      y: p.y + Math.sin(ang) * 200,
      radius: 140,
      life: 5.0,
      maxLife: 5.0,
      tickTimer: 0.14,
      dmg: Math.round(dmgBase * 3.4),
      kind: 'player_singularity',
      color: '#cc5de8',
    });
  }
  for (const e of session.enemies) {
    if (e.hp > 0) {
      damageEnemy(session, e, Math.round(dmgBase * 29.0), true, cb);
      session.smitePillars.push({ x: e.x, y: e.y, radius: 95, color: '#cc5de8', life: 0.78, maxLife: 0.78 });
    }
  }
  cb.onToast(`🌑☢️ TẬN THẾ NGUYÊN TỬ x2! (Bất tử 5.0s)`);
}

/**
 * Chiêu Sở Trường Vùng Đất [H]:
 * - Triệu hồi Bức Tường Đất Đá từ lòng đất (chỉ bị phá vỡ khi địch bắn/đánh hết máu!)
 * - Triệu hồi Xúc Tu từ cơ thể đâm xuyên kẻ địch + Gai Đất Nứt Vỡ!
 */
export function triggerSpecialtySkill(
  session: GameSession,
  persist: PersistentState,
  cb: EngineCallbacks,
  input?: InputState,
  autoTriggered = false
) {
  if (session.paused || session.choosingSkill || session.gameOver || session.dyingTimer > 0) return;
  const p = session.player;
  if ((p.specialtySkillCd || 0) > 0) return;

  const heroCfg = HEROES.find((h) => h.id === session.heroId) || HEROES[0];
  const inSpec = !!p.inSpecialtyBiome;
  const baseCd = inSpec ? 4.8 : 8.0;
  p.specialtySkillMaxCd = Math.max(2.6, baseCd * p.starCdrMult);
  p.specialtySkillCd = p.specialtySkillMaxCd;

  const dmgBase = getCurrentDamage(session, persist).amount;
  const aim = getAimAngle(session, input, 580);
  audioEngine.spikeCrack();
  audioEngine.abyssCast();
  session.screenShake = Math.max(session.screenShake, inSpec ? 14 : 9);

  // 1. Erupt 3 Protective Stone/Earth Walls (only broken when HP drops to 0!)
  const wallHp = Math.round(p.maxHp * (inSpec ? 5.5 : 3.2));
  const wallColor =
    session.biomeId === 'ice'
      ? '#74c0fc'
      : session.biomeId === 'inferno'
      ? '#d9480f'
      : session.biomeId === 'ocean'
      ? '#20c997'
      : session.biomeId === 'abyss_sanctum'
      ? '#9c36b5'
      : '#b07d4f';
  for (let w = -1; w <= 1; w++) {
    const wa = aim + w * 0.68;
    const dist = 86;
    const wall: EarthWallEntity = {
      id: session.nextEnemyId++,
      x: p.x + Math.cos(wa) * dist,
      y: p.y + Math.sin(wa) * dist,
      width: 68,
      height: 24,
      angle: wa + Math.PI / 2,
      hp: wallHp,
      maxHp: wallHp,
      life: inSpec ? 14.0 : 10.0,
      maxLife: inSpec ? 14.0 : 10.0,
      color: wallColor,
      hitFlash: 0,
    };
    session.earthWalls.push(wall);
  }
  if (session.earthWalls.length > 12) {
    session.earthWalls.splice(0, session.earthWalls.length - 12);
  }

  // 2. Erupting Ground Spike Line
  summonSpikeWallLine(
    session,
    p.x,
    p.y,
    aim,
    inSpec ? 8 : 5,
    Math.round(dmgBase * (inSpec ? 3.8 : 2.2)),
    inSpec ? 8 : 5,
    wallColor,
    heroCfg.specialSkill.badgeColor || '#ffd43b'
  );

  // 3. Body Tentacles erupting out of character to impale nearby enemies!
  const maxTentacles = inSpec ? 10 : 6;
  const targets: EnemyEntity[] = [];
  for (const e of session.enemies) {
    if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, 440)) {
      targets.push(e);
      if (targets.length >= maxTentacles) break;
    }
  }
  const tentacleDmg = Math.round(dmgBase * (inSpec ? 4.6 : 2.8));
  if (targets.length > 0) {
    for (const tgt of targets) {
      const tStrike: TentacleStrikeEntity = {
        id: session.nextEnemyId++,
        x: p.x,
        y: p.y,
        targetX: tgt.x,
        targetY: tgt.y,
        life: 0.42,
        maxLife: 0.42,
        color: heroCfg.palette.tunic || '#a855f7',
        coreColor: heroCfg.specialSkill.badgeColor || '#ff2a4b',
        width: inSpec ? 11 : 8,
      };
      session.tentacleStrikes.push(tStrike);
      tgt.stunTimer = Math.max(tgt.stunTimer, tgt.isBoss ? 0.35 : 1.1);
      damageEnemy(session, tgt, tentacleDmg, true, cb);
    }
  } else {
    for (let t = 0; t < 4; t++) {
      const ta = aim + (t - 1.5) * 0.42;
      session.tentacleStrikes.push({
        id: session.nextEnemyId++,
        x: p.x,
        y: p.y,
        targetX: p.x + Math.cos(ta) * 260,
        targetY: p.y + Math.sin(ta) * 260,
        life: 0.4,
        maxLife: 0.4,
        color: heroCfg.palette.tunic || '#a855f7',
        coreColor: heroCfg.specialSkill.badgeColor || '#ff2a4b',
        width: inSpec ? 11 : 8,
      });
    }
  }

  if (!autoTriggered) {
    pushFloatingTextSafe(session, {
      x: p.x,
      y: p.y - 42,
      text: `🪨🐙 ${heroCfg.specialtySkillName.toUpperCase()}!`,
      color: heroCfg.specialSkill.badgeColor || '#ffd43b',
      life: 1.25,
      big: true,
    });
    cb.onToast(`🪨🐙 ${heroCfg.specialtySkillName}! Tường Đất Đá & Xúc Tu trồi lên bảo vệ & đâm xuyên!`);
  }
}

/**
 * Chiêu Mới Của Skin VIP [G] — Kích hoạt tuyệt kỹ riêng biệt theo Skin đang mặc!
 */
export function triggerSkinSkill(
  session: GameSession,
  persist: PersistentState,
  cb: EngineCallbacks,
  input?: InputState
) {
  if (session.paused || session.choosingSkill || session.gameOver || session.dyingTimer > 0) return;
  const skinCfg = getHeroSkinById(persist.equippedSkins?.[session.heroId]);
  if (!skinCfg) return;
  const p = session.player;
  if (p.skinSkillCooldown > 0) return;

  const sk = skinCfg.skinSkill;
  p.skinSkillCooldown = Math.max(2.5, sk.cooldownSec * p.starCdrMult);
  const dmgBase = getCurrentDamage(session, persist).amount;
  const effDmg = Math.round(dmgBase * sk.dmgMult);
  const aim = getAimAngle(session, input, 560);

  audioEngine.specialSkill();
  session.screenShake = Math.max(session.screenShake, sk.effectKind === 'cosmic_dragon_apocalypse' ? 22 : 12);

  if (sk.effectKind === 'blaze_meteor_storm') {
    audioEngine.nukeBlast();
    pushShockwaveSafe(session, {
      x: p.x,
      y: p.y,
      radius: 18,
      maxRadius: 290 * p.starAoeMult,
      life: 0.48,
      maxLife: 0.48,
      color: skinCfg.auraColor,
      lineWidth: 8,
    });
    const count = 16;
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count + aim * 0.25;
      pushProjectileSafe(session, {
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 620,
        vy: Math.sin(a) * 620,
        radius: 11,
        dmg: effDmg,
        isCrit: true,
        isFireball: true,
        projKind: 'phoenix_flame',
        angle: a,
        color: skinCfg.capeColor,
        glowColor: skinCfg.auraColor,
        starTier: 6,
        life: 1.25,
        maxLife: 1.25,
        pierce: 8,
        aoeRadius: 85 * p.starAoeMult,
        hitSet: new Set(),
      });
    }
    pushHazardZoneSafe(session, {
      x: p.x,
      y: p.y,
      radius: 135 * p.starAoeMult,
      life: 3.4,
      maxLife: 3.4,
      tickTimer: 0.16,
      dmg: Math.round(effDmg * 0.4),
      kind: 'player_fire',
      color: skinCfg.auraColor,
    });
  } else if (sk.effectKind === 'frost_glacial_nova') {
    audioEngine.sonicWave();
    pushShockwaveSafe(session, {
      x: p.x,
      y: p.y,
      radius: 22,
      maxRadius: 340 * p.starAoeMult,
      life: 0.52,
      maxLife: 0.52,
      color: '#a5f3fc',
      lineWidth: 9,
    });
    const freezeR = 340 * p.starAoeMult;
    for (const e of session.enemies) {
      if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, freezeR + e.radius)) {
        e.slowTimer = Math.max(e.slowTimer, 3.6);
        e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.55 : 1.4);
        damageEnemy(session, e, Math.round(effDmg * 0.65), true, cb);
      }
    }
    const count = 18;
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count;
      pushProjectileSafe(session, {
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 650,
        vy: Math.sin(a) * 650,
        radius: 9,
        dmg: effDmg,
        isCrit: true,
        isFireball: false,
        projKind: 'cryo_shard',
        appliesFrost: true,
        angle: a,
        color: '#a5f3fc',
        glowColor: '#74c0fc',
        starTier: 6,
        life: 1.25,
        maxLife: 1.25,
        pierce: 10,
        aoeRadius: 36,
        hitSet: new Set(),
      });
    }
  } else if (sk.effectKind === 'divine_holy_judgment') {
    const healAmt = Math.round(p.maxHp * 0.18);
    p.hp = Math.min(p.maxHp, p.hp + healAmt);
    p.shieldTimer = Math.max(p.shieldTimer, 2.4);
    pushShockwaveSafe(session, {
      x: p.x,
      y: p.y,
      radius: 20,
      maxRadius: 300 * p.starAoeMult,
      life: 0.5,
      maxLife: 0.5,
      color: '#ffd43b',
      lineWidth: 8,
    });
    const targets: EnemyEntity[] = [];
    for (const e of session.enemies) {
      if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, 580)) {
        targets.push(e);
        if (targets.length >= 10) break;
      }
    }
    for (let i = 0; i < 8; i++) {
      const t = targets[i % Math.max(1, targets.length)];
      const tx = t ? t.x : p.x + Math.cos((i * Math.PI * 2) / 8) * 165;
      const ty = t ? t.y : p.y + Math.sin((i * Math.PI * 2) / 8) * 165;
      pushSmitePillarSafe(session, {
        x: tx,
        y: ty,
        radius: 78 * p.starAoeMult,
        color: skinCfg.trimColor,
        life: 0.58,
        maxLife: 0.58,
      });
      pushLightningArcSafe(session, { x1: tx, y1: ty - 260, x2: tx, y2: ty, life: 0.28, color: '#fff3bf' });
      for (const e of session.enemies) {
        if (e.hp > 0 && distSqWithin(e.x, e.y, tx, ty, 82 * p.starAoeMult + e.radius)) {
          damageEnemy(session, e, effDmg, true, cb);
        }
      }
    }
  } else if (sk.effectKind === 'cyber_rail_matrix') {
    audioEngine.deathRayBeam();
    p.fireRateBoostTimer = Math.max(p.fireRateBoostTimer, 3.0);
    p.speedBoostTimer = Math.max(p.speedBoostTimer, 2.6);
    const beams = 12;
    const beamLen = 680 * p.starAoeMult;
    for (let i = 0; i < beams; i++) {
      const a = aim + (i * Math.PI * 2) / beams;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      pushLaserBeamSafe(session, {
        x1: p.x,
        y1: p.y,
        x2: p.x + dx * beamLen,
        y2: p.y + dy * beamLen,
        width: 15,
        color: i % 2 === 0 ? '#00f0ff' : skinCfg.trimColor,
        life: 0.36,
        maxLife: 0.36,
      });
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        const proj = (e.x - p.x) * dx + (e.y - p.y) * dy;
        if (proj >= 0 && proj <= beamLen) {
          const perp = Math.abs((e.x - p.x) * -dy + (e.y - p.y) * dx);
          if (perp <= 26 + e.radius) {
            damageEnemy(session, e, effDmg, true, cb);
          }
        }
      }
    }
  } else if (sk.effectKind === 'void_abyss_vortex') {
    audioEngine.abyssCast();
    p.invulnTimer = Math.max(p.invulnTimer, 1.4);
    for (let h = 0; h < 3; h++) {
      const a = aim + (h - 1) * 0.9;
      pushHazardZoneSafe(session, {
        x: p.x + Math.cos(a) * 160,
        y: p.y + Math.sin(a) * 160,
        radius: 135 * p.starAoeMult,
        life: 4.0,
        maxLife: 4.0,
        tickTimer: 0.14,
        dmg: Math.round(effDmg * 0.45),
        kind: 'player_singularity',
        color: skinCfg.auraColor,
      });
    }
    const count = 18;
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count;
      pushProjectileSafe(session, {
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 600,
        vy: Math.sin(a) * 600,
        radius: 11,
        dmg: effDmg,
        isCrit: true,
        isFireball: false,
        projKind: 'boomerang_scythe',
        boomerangReturn: true,
        angle: a,
        color: skinCfg.capeColor,
        glowColor: skinCfg.auraColor,
        starTier: 8,
        life: 1.35,
        maxLife: 1.35,
        pierce: 99,
        aoeRadius: 42,
        hitSet: new Set(),
      });
    }
  } else {
    // 'cosmic_dragon_apocalypse': Brand-new 6th-tier Cosmic Supreme Skin Ultimate!
    audioEngine.nukeBlast();
    audioEngine.abyssCast();
    p.invulnTimer = Math.max(p.invulnTimer, 1.8);
    p.shieldTimer = Math.max(p.shieldTimer, 3.0);
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.2));
    if (skinCfg.heroId === 'celestial_god' || skinCfg.heroId === 'abyss_sovereign' || skinCfg.heroId === 'paladin') {
      session.enemyProjectiles = [];
    }
    pushShockwaveSafe(session, {
      x: p.x,
      y: p.y,
      radius: 26,
      maxRadius: 480 * p.starAoeMult,
      life: 0.68,
      maxLife: 0.68,
      color: skinCfg.auraColor,
      lineWidth: 11,
    });
    const starCount = 20;
    for (let i = 0; i < starCount; i++) {
      const a = (i * Math.PI * 2) / starCount;
      pushProjectileSafe(session, {
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 740,
        vy: Math.sin(a) * 740,
        radius: 13,
        dmg: effDmg,
        isCrit: true,
        isFireball: true,
        projKind: i % 2 === 0 ? 'dragon_orb' : 'nuke',
        isHoming: i % 3 === 0,
        angle: a,
        color: i % 2 === 0 ? skinCfg.wingColor : skinCfg.auraColor,
        glowColor: skinCfg.trimColor,
        starTier: 10,
        life: 1.45,
        maxLife: 1.45,
        pierce: 18,
        aoeRadius: 115 * p.starAoeMult,
        hitSet: new Set(),
      });
    }
    const beams = 12;
    const beamLen = 720 * p.starAoeMult;
    for (let i = 0; i < beams; i++) {
      const a = aim + (i * Math.PI * 2) / beams;
      pushLaserBeamSafe(session, {
        x1: p.x,
        y1: p.y,
        x2: p.x + Math.cos(a) * beamLen,
        y2: p.y + Math.sin(a) * beamLen,
        width: 18,
        color: i % 2 === 0 ? skinCfg.auraColor : skinCfg.wingColor,
        life: 0.44,
        maxLife: 0.44,
      });
    }
    for (const e of session.enemies) {
      if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, 460 * p.starAoeMult + e.radius)) {
        damageEnemy(session, e, Math.round(effDmg * 0.9), true, cb);
      }
    }
  }

  for (let k = 0; k < 10; k++) {
    const a = (k * Math.PI * 2) / 10;
    pushParticleSafe(session, {
      x: p.x,
      y: p.y,
      vx: Math.cos(a) * 190,
      vy: Math.sin(a) * 190,
      size: 6,
      color: k % 2 === 0 ? skinCfg.auraColor : skinCfg.trimColor,
      life: 0.42,
      maxLife: 0.42,
    });
  }
  cb.onToast(`✨ [G] ${sk.name}!`);
}

function updateSkinPassiveSkill(
  session: GameSession,
  persist: PersistentState,
  dt: number,
  cb: EngineCallbacks
) {
  const skinCfg = getHeroSkinById(persist.equippedSkins?.[session.heroId]);
  if (!skinCfg) return;
  const p = session.player;
  session.skillTimers.skinSkillTick -= dt;
  if (session.skillTimers.skinSkillTick > 0) return;

  const sk = skinCfg.skinSkill;
  const cdSec = sk.effectKind === 'cosmic_dragon_apocalypse' ? 2.8 : 3.4;
  session.skillTimers.skinSkillTick = Math.max(1.5, cdSec * p.starCdrMult);
  if (session.enemies.length === 0 || session.autoFirePaused) return;

  const dmg = Math.max(12, Math.round(getCurrentDamage(session, persist).amount * (sk.dmgMult * 0.42)));
  const target = findHighestHpEnemy(session.enemies, 560, p.x, p.y, true);

  if (sk.effectKind === 'divine_holy_judgment' && target) {
    pushSmitePillarSafe(session, {
      x: target.x,
      y: target.y,
      radius: 62 * p.starAoeMult,
      color: skinCfg.trimColor,
      life: 0.46,
      maxLife: 0.46,
    });
    for (const e of session.enemies) {
      if (e.hp > 0 && distSqWithin(e.x, e.y, target.x, target.y, 65 * p.starAoeMult + e.radius)) {
        damageEnemy(session, e, dmg, true, cb);
      }
    }
    if (skinCfg.heroId === 'paladin' || skinCfg.heroId === 'celestial_god') {
      p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.02));
    }
    return;
  }

  if (sk.effectKind === 'cyber_rail_matrix' && target) {
    const baseA = Math.atan2(target.y - p.y, target.x - p.x);
    for (let i = 0; i < 2; i++) {
      const a = baseA + (i - 0.5) * 0.24;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      const beamLen = 520;
      pushLaserBeamSafe(session, {
        x1: p.x,
        y1: p.y,
        x2: p.x + dx * beamLen,
        y2: p.y + dy * beamLen,
        width: 11,
        color: skinCfg.auraColor,
        life: 0.26,
        maxLife: 0.26,
      });
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        const proj = (e.x - p.x) * dx + (e.y - p.y) * dy;
        if (proj >= 0 && proj <= beamLen) {
          const perp = Math.abs((e.x - p.x) * -dy + (e.y - p.y) * dx);
          if (perp <= 22 + e.radius) {
            damageEnemy(session, e, dmg, true, cb);
          }
        }
      }
    }
    return;
  }

  const count = sk.effectKind === 'cosmic_dragon_apocalypse' ? 5 : 4;
  const baseA = target ? Math.atan2(target.y - p.y, target.x - p.x) : p.aimAngle;
  const projKind =
    sk.effectKind === 'blaze_meteor_storm'
      ? 'phoenix_flame'
      : sk.effectKind === 'frost_glacial_nova'
      ? 'cryo_shard'
      : sk.effectKind === 'void_abyss_vortex'
      ? 'boomerang_scythe'
      : 'dragon_orb';
  for (let i = 0; i < count; i++) {
    const a = baseA + (i - (count - 1) / 2) * 0.38 + session.elapsed * 0.2;
    pushProjectileSafe(session, {
      x: p.x,
      y: p.y,
      vx: Math.cos(a) * 560,
      vy: Math.sin(a) * 560,
      radius: 9,
      dmg,
      isCrit: true,
      isFireball: sk.effectKind === 'blaze_meteor_storm' || sk.effectKind === 'cosmic_dragon_apocalypse',
      projKind,
      appliesFrost: sk.effectKind === 'frost_glacial_nova',
      boomerangReturn: sk.effectKind === 'void_abyss_vortex',
      isHoming: i === 0 || sk.effectKind === 'cosmic_dragon_apocalypse',
      angle: a,
      color: skinCfg.auraColor,
      glowColor: skinCfg.trimColor,
      starTier: 5,
      life: 1.05,
      maxLife: 1.05,
      pierce: 5,
      aoeRadius: sk.effectKind === 'blaze_meteor_storm' || sk.effectKind === 'cosmic_dragon_apocalypse' ? 48 : 0,
      hitSet: new Set(),
    });
  }
}

export function applySkillUpgrade(
  session: GameSession,
  skillId: string,
  cb: EngineCallbacks,
  starTier: SkillStarTier = 1,
  perk?: RolledSkillPerk
) {
  const p = session.player;
  const tierMeta = SKILL_STAR_TIERS[starTier] || SKILL_STAR_TIERS[1];
  const cur = p.skills[skillId] || 0;
  const meta = SKILL_BY_ID.get(skillId);
  const maxLv = (meta?.maxStacks || 5) + 4;
  const gainedLevels = 1 + tierMeta.extraStacks;
  p.skills[skillId] = Math.min(maxLv, cur + gainedLevels);
  p.skillStars[skillId] = Math.max(p.skillStars[skillId] || 1, starTier) as SkillStarTier;
  p.highestSkillStar = Math.max(p.highestSkillStar, starTier) as SkillStarTier;
  markSkillCacheDirty(session);

  // Apply Star Tier global combat bonuses
  p.starDmgMult += 0.04 + (tierMeta.dmgBonusMult - 1) * 0.25;
  p.starCdrMult = Math.max(0.42, p.starCdrMult * (1 - tierMeta.cdrBonus * 0.45));
  p.starAoeMult = Math.min(2.6, p.starAoeMult + (tierMeta.aoeMult - 1) * 0.35);
  p.critChance = Math.min(0.95, p.critChance + tierMeta.critBonus * 0.6);

  // Apply unique rolled Perk (every card brings distinct stats/effects)
  if (perk) {
    if (perk.hpBonus) {
      p.maxHp += perk.hpBonus;
      p.hp = Math.min(p.maxHp, p.hp + perk.hpBonus);
    }
    if (perk.speedBonus) p.speed += perk.speedBonus;
    if (perk.dmgPct) p.starDmgMult += perk.dmgPct;
    if (perk.critPct) p.critChance = Math.min(0.95, p.critChance + perk.critPct);
    if (perk.cdrPct) p.starCdrMult = Math.max(0.4, p.starCdrMult * (1 - perk.cdrPct));
    if (perk.aoePct) p.starAoeMult = Math.min(2.6, p.starAoeMult + perk.aoePct);
    if (perk.armorPct) p.armorPct = Math.min(0.72, p.armorPct + perk.armorPct);
    if (perk.healPct) p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * perk.healPct));
    if (perk.pickupBonus) p.pickupRadius += perk.pickupBonus;
    if (perk.extraBullets) {
      p.skills.__perk_bullets = Math.min(14, (p.skills.__perk_bullets || 0) + perk.extraBullets);
    }
    if (perk.instantBurst === 'spikes') {
      summonSpikeWallLine(session, p.x, p.y, p.aimAngle, 4 + Math.min(4, starTier), Math.round(p.baseDmg * 2.6), starTier);
    } else if (perk.instantBurst === 'shield') {
      p.shieldTimer = Math.max(p.shieldTimer, 2.5);
      p.invulnTimer = Math.max(p.invulnTimer, 2.5);
    } else if (perk.instantBurst === 'nuke') {
      audioEngine.nukeBlast();
      session.shockwaves.push({ x: p.x, y: p.y, radius: 18, maxRadius: 290, life: 0.45, maxLife: 0.45, color: '#ff6b6b', lineWidth: 7 });
      for (const e of session.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 290 + e.radius) {
          damageEnemy(session, e, Math.round(p.baseDmg * (4 + starTier)), true, cb);
        }
      }
    }
  }

  audioEngine.pickupSkill(starTier);
  if (starTier >= 5) {
    audioEngine.heavyTierSkill(starTier);
  }

  // Instant Star Bonus Effects (3★-10★)
  if (starTier >= 3) {
    const targets = session.enemies.filter((e) => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 380).slice(0, 3 + starTier);
    for (const t of targets) {
      session.lightningArcs.push({ x1: p.x, y1: p.y, x2: t.x, y2: t.y, life: 0.25, color: tierMeta.accentColor });
      damageEnemy(session, t, Math.round(p.baseDmg * (1.8 + starTier * 0.55)), true, cb);
    }
  }
  if (starTier >= 4) {
    const maxR = 175 + starTier * 24;
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 16,
      maxRadius: maxR,
      life: 0.45,
      maxLife: 0.45,
      color: tierMeta.borderColor,
      lineWidth: starTier >= 7 ? 7 : 4,
    });
    for (const e of session.enemies) {
      if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= maxR + e.radius) {
        const ka = Math.atan2(e.y - p.y, e.x - p.x);
        e.x += Math.cos(ka) * (e.isBoss ? 10 : 60);
        e.y += Math.sin(ka) * (e.isBoss ? 10 : 60);
        damageEnemy(session, e, Math.round(p.baseDmg * (2.2 + starTier * 0.4)), true, cb);
      }
    }
  }
  if (starTier >= 5) {
    session.enemyProjectiles = [];
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * (starTier >= 10 ? 0.5 : starTier >= 7 ? 0.25 : 0.18)));
    p.invulnTimer = Math.max(p.invulnTimer, 1.2);
  }
  if (starTier >= 8) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8;
      session.laserBeams.push({
        x1: p.x,
        y1: p.y,
        x2: p.x + Math.cos(a) * 520,
        y2: p.y + Math.sin(a) * 520,
        width: 18,
        color: tierMeta.borderColor,
        life: 0.34,
        maxLife: 0.34,
      });
    }
  }
  if (starTier === 10) {
    p.hasMysticCircle = true;
    session.screenShake = Math.max(session.screenShake, 20);
    cb.onToast('🌀 KÍCH HOẠT VÒNG TRÒN KỲ BÍ 10★! SỨC MẠNH VÔ SONG!');
  }

  // Skill-specific stat & summon unlocks
  if (skillId === 'hero_default_weapon') {
    const defWep = HERO_DEFAULT_WEAPONS[session.heroId];
    cb.onToast(`⚔️ Nâng cấp ${defWep.name} Lv.${p.skills[skillId]} (${starTier}★)!`);
  } else if (skillId === 'cute_chick') {
    const idx = session.cuteChicks.length;
    const ang = idx * 1.1;
    session.cuteChicks.push({
      x: p.x + Math.cos(ang) * 32,
      y: p.y + Math.sin(ang) * 32,
      orbitAngle: ang,
      wingPhase: Math.random() * Math.PI * 2,
      fanTimer: 0.4,
      fanActiveTimer: 0,
      facingX: 1,
    });
    cb.onToast(`🐥 Gà Con Quạt Bay (${starTier}★)!`);
  } else if (skillId === 'earth_spike_wall') {
    const aim = getAimAngle(session, undefined, 500);
    summonSpikeWallLine(
      session,
      p.x,
      p.y,
      aim,
      5 + starTier,
      Math.round(p.baseDmg * 2.2 * tierMeta.dmgBonusMult),
      starTier
    );
    cb.onToast(`🌋 Triệu hồi Tường Gai Địa Ngục (${starTier}★)!`);
  } else if (skillId === 'summon_fire_dragon') {
    const ang = session.fireDragons.length * 2.3;
    session.fireDragons.push({
      x: p.x + Math.cos(ang) * 54,
      y: p.y + Math.sin(ang) * 54,
      orbitAngle: ang,
      wingPhase: Math.random() * Math.PI * 2,
      breatheTimer: 0.5,
      facingX: 1,
    });
    cb.onToast(`🐉 Triệu Hồi Hỏa Long Thần (${starTier}★)!`);
  } else if (skillId === 'vital_heal') {
    p.maxHp += 35 + starTier * 10;
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.45));
    cb.onToast(`💚 Giáp Hồn & Hồi Máu (${starTier}★)!`);
  } else if (skillId === 'dash_nova') {
    p.dashMaxCooldown = Math.max(0.5, p.dashMaxCooldown * 0.84);
    cb.onToast(`⚡ Lướt Sấm Sét (${starTier}★)!`);
  } else if (skillId === 'war_iron_spikes' || skillId === 'pal_divine_grace') {
    p.maxHp += 25 + starTier * 6;
    p.hp = Math.min(p.maxHp, p.hp + 25);
    cb.onToast(`✨ ${meta?.name || 'Kỹ năng mới'} (${starTier}★)!`);
  } else if (skillId === 'rng_tailwind') {
    p.speed = Math.round(p.speed * 1.12);
    p.critChance = Math.min(0.95, p.critChance + 0.08);
    cb.onToast(`🍃 Phong Hành Tốc Độ (${starTier}★)!`);
  } else if (skillId === 'wiz_mana_surge') {
    p.expGainMult += 0.18;
    p.heroSkillMaxCooldown = Math.max(3.5, p.heroSkillMaxCooldown * 0.9);
    p.heroSkillCooldown = Math.min(p.heroSkillCooldown, p.heroSkillMaxCooldown);
    cb.onToast(`🔮 Triều Cường Ma Lực (${starTier}★)!`);
  } else if (skillId === 'rng_hawk_companion') {
    const ang = session.hawks.length * 1.7;
    session.hawks.push({
      x: p.x + Math.cos(ang) * 44,
      y: p.y + Math.sin(ang) * 44,
      orbitAngle: ang,
      wingPhase: Math.random() * Math.PI * 2,
      attackCd: 0.4,
      facingX: 1,
    });
    cb.onToast(`🦅 Chim Ưng Săn Mồi (${starTier}★)!`);
  } else if (
    skillId === 'thf_shadow_clone' ||
    skillId === 's5_phantom_clones' ||
    skillId === 's5_twin_shadow_elite' ||
    skillId === 'ab_shadow_legion'
  ) {
    const ang = session.shadowClones.length * 2.1;
    session.shadowClones.push({
      x: p.x + Math.cos(ang) * 46,
      y: p.y + Math.sin(ang) * 46,
      orbitAngle: ang,
      throwCd: 0.35,
      facingX: 1,
    });
    cb.onToast(`👥 ${meta?.name || 'Phân Thân Bóng Ảnh'} (${starTier}★)!`);
  } else if (skillId === 's5_titan_hull_plating' || skillId === 'ab_demon_armor' || skillId === 'ab_eternal_eclipse') {
    p.maxHp += 120;
    p.hp = Math.min(p.maxHp, p.hp + 120);
    p.armorPct = Math.min(0.72, p.armorPct + 0.06);
    cb.onToast(`🛡️ ${meta?.name || 'Cường Hóa Thiết Giáp'} (${starTier}★)!`);
  } else if (skillId === 's5_quantum_accelerator' || skillId === 'ab_doom_chronos') {
    p.speed += 25;
    p.starCdrMult = Math.max(0.4, p.starCdrMult * 0.85);
    cb.onToast(`⚡ ${meta?.name || 'Gia Tốc Tối Thượng'} (${starTier}★)!`);
  } else if (skillId === 's5_crit_overdrive' || skillId === 's5_berserker_core' || skillId === 'ab_sovereign_wrath') {
    p.critChance = Math.min(0.95, p.critChance + 0.1);
    p.maxHp += 50;
    p.hp = Math.min(p.maxHp, p.hp + 50);
    cb.onToast(`💥 ${meta?.name || 'Cuồng Chiến'} (${starTier}★)!`);
  } else if (skillId === 's_chrono_field') {
    p.starCdrMult = Math.max(0.35, p.starCdrMult * 0.9);
    cb.onToast(`⏳ Trường Ngưng Đọng Thời Gian (${starTier}★)!`);
  } else if (skillId === 's_phoenix_rebirth') {
    p.maxHp += 45 + starTier * 8;
    p.hp = Math.min(p.maxHp, p.hp + 45);
    cb.onToast(`🔥 Phượng Hoàng Lửa Bất Diệt (${starTier}★)!`);
  } else if (skillId === 'w10_overdrive_ammo_core') {
    p.skills.__perk_bullets = Math.min(14, (p.skills.__perk_bullets || 0) + 3);
    p.starDmgMult += 0.35;
    cb.onToast(`🔫 Lắp Lõi Đạn Vô Tận 10★ (+3 Tia đạn)!`);
  } else if (skillId === 'w10_titan_firepower_core') {
    p.starDmgMult += 0.65;
    p.critChance = Math.min(0.95, p.critChance + 0.15);
    cb.onToast(`💥 Lắp Lõi Hỏa Lực Tối Thượng 10★ (+65% DMG)!`);
  } else if (skillId === 'w10_omega_arsenal_link') {
    p.maxHp += 120;
    p.hp = Math.min(p.maxHp, p.hp + 120);
    p.starDmgMult += 0.25;
    p.starCdrMult = Math.max(0.34, p.starCdrMult * 0.88);
    cb.onToast(`⚡ Kích Hoạt Liên Kết Kho Vũ Khí Omega 10★!`);
  } else if (skillId.startsWith('w10_')) {
    p.starDmgMult += 0.18;
    p.maxHp += 40;
    p.hp = Math.min(p.maxHp, p.hp + 40);
    cb.onToast(`🔫 TRANG BỊ 10★: ${meta?.name || 'Vũ Khí Mới'}!`);
  } else if (skillId === 'u10_spike_ring_fortress') {
    p.maxHp += 100;
    p.hp = Math.min(p.maxHp, p.hp + 100);
    const ringDmg = Math.round(p.baseDmg * (1 + (p.level - 1) * p.perLevelDmgBonus) * p.starDmgMult * 4.8);
    summonSpikeRing(session, p.x, p.y, 16, 118 * p.starAoeMult, ringDmg, 10, '#f59f00', '#ffe066');
    cb.onToast(`🦔 10★ VÒNG TRÒN GAI BẢO HỘ KHAI TRIỂN!`);
  } else if (skillId === 'u10_immortal_shadow_shield') {
    p.maxHp += 150;
    p.hp = Math.min(p.maxHp, p.hp + 150);
    p.immortalSpikeShieldTimer = 20.0;
    p.invulnTimer = Math.max(p.invulnTimer, 20.0);
    p.shieldTimer = Math.max(p.shieldTimer, 20.0);
    immortalShieldReapplyCd.set(session, Math.max(12, 24 - ((p.skills[skillId] || 1) - 1) * 2.5));
    session.shockwaves.push(
      { x: p.x, y: p.y, radius: 18, maxRadius: 245, life: 0.48, maxLife: 0.48, color: '#a855f7', lineWidth: 7 },
      { x: p.x, y: p.y, radius: 12, maxRadius: 175, life: 0.36, maxLife: 0.36, color: '#ff1e3c', lineWidth: 5 }
    );
    cb.onToast('🛡️🌑 KHIÊN BÓNG TỐI BẤT TỬ 20S! MIỄN NHIỄM MỌI SÁT THƯƠNG!');
  } else if (meta?.customEffectKind === 'biome_mastery') {
    p.speed += 12;
    p.armorPct = Math.min(0.75, p.armorPct + 0.03);
    cb.onToast(`🧭 CHỈ SỐ ĐỊA HÌNH: ${meta.name}!`);
  } else if (skillId === 'ab_portal_legion') {
    for (let i = 0; i < 5; i++) {
      const ang = (i * Math.PI * 2) / 5 - Math.PI / 2;
      session.voidPortals.push({
        id: session.nextEnemyId++,
        x: p.x + Math.cos(ang) * 130,
        y: p.y + Math.sin(ang) * 130,
        radius: 34,
        life: 4.5,
        maxLife: 4.5,
        spawnDelay: 0.35 + i * 0.25,
        bossSummonsLeft: 1,
        kind: 'ally',
        color: '#ff2a4b',
        phase: i * 1.1,
      });
    }
    cb.onToast('🕳️ CỔNG HƯ KHÔNG MỞ RA! 5 BOSS BÓNG TỐI TRỢ CHIẾN!');
  } else if (skillId === 'war_iron_hull' || skillId === 'pal_aura_of_courage') {
    p.maxHp += 120 + starTier * 15;
    p.hp = Math.min(p.maxHp, p.hp + 120);
    p.armorPct = Math.min(0.75, p.armorPct + 0.06);
    cb.onToast(`🛡️ ${meta?.name || 'Cường Hóa'} (${starTier}★)!`);
  } else if (skillId === 'cel_astral_wings') {
    p.speed += 28;
    cb.onToast(`👼 ${meta?.name || 'Đôi Cánh Tinh Tú'} (${starTier}★)!`);
  } else if (skillId === 'thf_greed_mastery') {
    p.critChance = Math.min(0.95, p.critChance + 0.12);
    cb.onToast(`💰 ${meta?.name || 'Bậc Thầy Đạo Tặc'} (${starTier}★)!`);
  } else if (skillId === 'ev_dual_wings') {
    p.speed += 22;
    p.armorPct = Math.min(0.85, p.armorPct + 0.04);
    cb.onToast(`🪽 ${meta?.name || 'Song Dực Nhật Thực'} (${starTier}★)!`);
  } else if (skillId === 'ev_corona_resonance') {
    p.maxHp += 45 + starTier * 10;
    p.hp = Math.min(p.maxHp, p.hp + 45);
    p.critChance = Math.min(0.95, p.critChance + 0.06);
    cb.onToast(`🌞 ${meta?.name || 'Cộng Hưởng Nhật Thực'} (${starTier}★)!`);
  } else if (starTier < 10) {
    cb.onToast(`★ ${meta?.name || 'Kỹ năng'} (${starTier}★ ${starTier >= 5 ? 'VIP PRO!' : ''})`);
  }

  // Check Awakened Weapon Fusions (Hợp Thể Vũ Khí Thức Tỉnh)
  if (!session.awakenedWeapons) session.awakenedWeapons = [];
  if (!session.awakenedTimers) session.awakenedTimers = {};
  for (const fusion of AWAKENED_FUSIONS) {
    if (session.awakenedWeapons.includes(fusion.id)) continue;
    if ((p.skills[fusion.requiredSkills[0]] || 0) >= 1 && (p.skills[fusion.requiredSkills[1]] || 0) >= 1) {
      session.awakenedWeapons.push(fusion.id);
      session.awakenedTimers[fusion.id] = 0.25;
      session.awakenedBanner = {
        id: fusion.id,
        name: fusion.name,
        color: fusion.color,
        desc: fusion.desc,
        timer: 3.4,
        maxTimer: 3.4,
      };
      p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.22));
      p.invulnTimer = Math.max(p.invulnTimer, 1.5);
      session.enemyProjectiles = [];
      audioEngine.heavyTierSkill(10);
      session.screenShake = Math.max(session.screenShake, 20);
      pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 16, maxRadius: 360, life: 0.58, maxLife: 0.58, color: fusion.color, lineWidth: 9 });
      pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 10, maxRadius: 230, life: 0.42, maxLife: 0.42, color: '#ffffff', lineWidth: 5 });
      for (let k = 0; k < 24; k++) {
        const a = (k * Math.PI * 2) / 24;
        pushParticleSafe(session, {
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * (160 + Math.random() * 160),
          vy: Math.sin(a) * (160 + Math.random() * 160),
          size: 6,
          color: k % 2 === 0 ? fusion.color : '#ffffff',
          life: 0.5,
          maxLife: 0.5,
        });
      }
      cb.onToast(`✨ THỨC TỈNH VŨ KHÍ: ${fusion.name.toUpperCase()}!`);
    }
  }
}

export function getFusionCoreCandidates(
  session: GameSession,
  persist: PersistentState
): FusionCoreCandidate[] {
  const p = session.player;
  const fused = new Set(session.fusedCoreIds || []);
  const out: FusionCoreCandidate[] = [];

  // 1. Equipped Primary Gun & Melee Sword qualify once Hero reaches Lv.5 (or weapon core mastered)
  const gunStats = getEquippedGunStats(persist);
  if (!gunStats.isEmpty && !fused.has('__weapon_gun__') && p.level >= 5) {
    out.push({
      id: '__weapon_gun__',
      name: gunStats.gun.name,
      kind: 'weapon',
      level: Math.min(5, p.level),
      maxLevel: 5,
      color: gunStats.gun.badgeColor || gunStats.gun.bulletColor || '#ffd43b',
      tag: 'SÚNG CHÍNH',
    });
  }
  const meleeId = getEquippedMeleeId(persist);
  if (meleeId && !fused.has('__weapon_sword__') && p.level >= 5) {
    const heroDefault = HERO_DEFAULT_WEAPONS[session.heroId];
    out.push({
      id: '__weapon_sword__',
      name: heroDefault?.name || 'Cận Chiến Thần Binh',
      kind: 'weapon',
      level: Math.min(5, p.level),
      maxLevel: 5,
      color: '#ff6b6b',
      tag: 'VŨ KHÍ',
    });
  }

  // 2. Any owned skill that reached its base max level (maxStacks)
  for (const [skillId, lv] of Object.entries(p.skills || {})) {
    if (skillId.startsWith('__') || fused.has(skillId) || lv <= 0) continue;
    const meta = SKILL_BY_ID.get(skillId);
    if (!meta) continue;
    const neededLv = Math.max(2, meta.maxStacks || 5);
    if (lv >= neededLv) {
      out.push({
        id: skillId,
        name: meta.name,
        kind: skillId === 'hero_default_weapon' ? 'weapon' : 'skill',
        level: lv,
        maxLevel: neededLv,
        color: meta.color || '#ffd43b',
        tag: meta.tag || 'KỸ NĂNG',
      });
    }
  }
  return out;
}

const CUSTOM_FUSION_PREFIXES = [
  'Thần Binh',
  'Chí Tôn',
  'Hủy Diệt',
  'Thiên Khải',
  'Tuyệt Thế',
  'Vô Cực',
];

const CUSTOM_FUSION_STYLES: Array<{ style: CustomAwakenedStyle; label: string; desc: string; cd: number }> = [
  {
    style: 'starburst_tempest',
    label: 'Bão Tinh Tú Song Sắc',
    desc: 'Bung vòng 14 lưỡi đao năng lượng song sắc xoay xé địch & phóng sét chuỗi 7 mục tiêu!',
    cd: 1.55,
  },
  {
    style: 'twin_orbital_beam',
    label: 'Song Quang Tia Hủy Diệt',
    desc: 'Bắn chùm 4 tia laser siêu cấp xuyên thấu 780px kèm sóng chấn động song cực!',
    cd: 1.65,
  },
  {
    style: 'void_meteor_storm',
    label: 'Thiên Thạch Song Nguyên',
    desc: 'Triệu hồi 5 thiên thạch truy đuổi nổ AOE cực đại & để lại vũng lửa/băng đốt quái!',
    cd: 1.85,
  },
  {
    style: 'hyper_nova_scythe',
    label: 'Lưỡi Hái Siêu Tân Tinh',
    desc: 'Phóng 6 lưỡi hái khổng lồ boomerang cắt xuyên 99 quái & xóa sạch đạn địch quanh thân!',
    cd: 1.7,
  },
];

function shortCoreName(name: string): string {
  const words = name.trim().split(/\s+/);
  return words.length <= 2 ? name.trim() : words.slice(0, 2).join(' ');
}

export function fuseAnyTwoToAwakenedWeapon(
  session: GameSession,
  persist: PersistentState,
  coreAId: string,
  coreBId: string,
  cb: EngineCallbacks
): CustomAwakenedWeapon | null {
  if (!coreAId || !coreBId || coreAId === coreBId) return null;
  const candidates = getFusionCoreCandidates(session, persist);
  const coreA = candidates.find((c) => c.id === coreAId);
  const coreB = candidates.find((c) => c.id === coreBId);
  if (!coreA || !coreB) {
    cb.onToast('Cần chọn đúng 2 kỹ năng/vũ khí đã đạt cấp tối đa!');
    return null;
  }

  if (!session.customAwakenedWeapons) session.customAwakenedWeapons = [];
  if (!session.fusedCoreIds) session.fusedCoreIds = [];
  if (!session.awakenedTimers) session.awakenedTimers = {};

  // Hash pair deterministically to pick attack archetype
  let hash = 0;
  const sig = `${coreA.id}|${coreB.id}`;
  for (let i = 0; i < sig.length; i++) hash = (hash * 31 + sig.charCodeAt(i)) >>> 0;
  const styleCfg = CUSTOM_FUSION_STYLES[hash % CUSTOM_FUSION_STYLES.length];
  const prefix = CUSTOM_FUSION_PREFIXES[(hash >>> 3) % CUSTOM_FUSION_PREFIXES.length];
  const fusionId = `custom_${session.customAwakenedWeapons.length + 1}_${hash.toString(36).slice(0, 4)}`;
  const fusionName = `${prefix}: ${shortCoreName(coreA.name)} × ${shortCoreName(coreB.name)}`;
  const weapon: CustomAwakenedWeapon = {
    id: fusionId,
    name: fusionName,
    tag: 'THỨC TỈNH TỰ CHỌN',
    desc: styleCfg.desc,
    coreAId: coreA.id,
    coreBId: coreB.id,
    coreAName: coreA.name,
    coreBName: coreB.name,
    color: coreA.color || '#ffd43b',
    colorB: coreB.color || '#c084fc',
    style: styleCfg.style,
    cooldownSec: styleCfg.cd,
  };

  session.customAwakenedWeapons.push(weapon);
  session.fusedCoreIds.push(coreA.id, coreB.id);
  session.awakenedTimers[fusionId] = 0.15;
  session.awakenedBanner = {
    id: fusionId,
    name: fusionName,
    color: weapon.color,
    colorB: weapon.colorB,
    desc: `${coreA.name} + ${coreB.name} → ${styleCfg.label}!`,
    timer: 3.8,
    maxTimer: 3.8,
  };

  // Dramatic full-field awakening explosion
  const p = session.player;
  p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.28));
  p.invulnTimer = Math.max(p.invulnTimer, 2.0);
  p.starDmgMult += 0.18;
  session.enemyProjectiles = [];
  audioEngine.heavyTierSkill(10);
  audioEngine.bossPhase2Alarm();
  session.hitstopTimer = Math.max(session.hitstopTimer || 0, 0.08);
  session.impactFlashAlpha = Math.max(session.impactFlashAlpha || 0, 0.36);
  session.impactFlashColor = weapon.color;
  session.screenShake = Math.max(session.screenShake, 26);

  pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 18, maxRadius: 430, life: 0.72, maxLife: 0.72, color: weapon.color, lineWidth: 10 });
  pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 12, maxRadius: 310, life: 0.56, maxLife: 0.56, color: weapon.colorB, lineWidth: 8 });
  pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 8, maxRadius: 195, life: 0.42, maxLife: 0.42, color: '#ffffff', lineWidth: 5 });

  for (let k = 0; k < 34; k++) {
    const a = (k * Math.PI * 2) / 34;
    const spd = 190 + (k % 3) * 110;
    pushParticleSafe(session, {
      x: p.x,
      y: p.y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      size: 6 + (k % 2) * 3,
      color: k % 3 === 0 ? weapon.color : k % 3 === 1 ? weapon.colorB : '#ffffff',
      life: 0.62,
      maxLife: 0.62,
    });
  }

  const blastDmg = Math.round(getCurrentDamage(session, persist).amount * 5.2);
  withDamageSource(session, `awakened_${fusionId}`, fusionName, 'weapon', weapon.color, () => {
    for (const e of session.enemies) {
      if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, 410 + e.radius)) {
        damageEnemy(session, e, blastDmg, true, cb);
      }
    }
  });
  cb.onToast(`✨ HỢP THỂ THÀNH CÔNG: ${fusionName.toUpperCase()}!`);
  return weapon;
}

let recentOfferedSkillIds: string[] = [];

function getFusionWeightBoost(session: GameSession, candidateId: string): number {
  const p = session.player;
  const awakened = session.awakenedWeapons || [];
  for (const fusion of AWAKENED_FUSIONS) {
    if (awakened.includes(fusion.id)) continue;
    const [a, b] = fusion.requiredSkills;
    if (candidateId === a) {
      return (p.skills[b] || 0) >= 1 ? 2.25 : 1.35;
    }
    if (candidateId === b) {
      return (p.skills[a] || 0) >= 1 ? 2.25 : 1.35;
    }
  }
  return 1;
}

function rollSkillStarTier(
  wave: number,
  level: number,
  heroStars: number,
  heroUnlockCost = 0,
  bossKills = 0,
  buffRarityMult = 1,
  heroId?: HeroId
): SkillStarTier {
  const heroLuck = heroId ? getHeroLuckBonus(heroId, heroStars, heroUnlockCost) : null;
  const heroMult = heroLuck ? heroLuck.buffRarityMult : heroUnlockCost >= 100000 ? 1.6 : 1.0;
  const effectiveBuffRarity = buffRarityMult * heroMult;
  const isExpensiveHero = heroUnlockCost >= 100000 || (heroLuck && heroLuck.buffRarityMult >= 1.6);
  const isSuperVipHero = heroUnlockCost >= 350000 || (heroLuck && heroLuck.buffRarityMult >= 2.1);

  // Before defeating the 1st Boss: high rarity difficulty buffs or high-tier heroes unlock 3★–5★ early!
  if (bossKills < 1) {
    if (isSuperVipHero && Math.random() < 0.45) return (effectiveBuffRarity >= 2.5 ? 5 : 4) as SkillStarTier;
    if ((effectiveBuffRarity >= 1.8 || isExpensiveHero) && Math.random() < 0.4) return 3;
    const twoStarThreshold = Math.max(0.12, (isExpensiveHero ? 0.3 : 0.68) / effectiveBuffRarity);
    return Math.random() > twoStarThreshold ? 2 : 1;
  }

  const expensiveBoost = isSuperVipHero ? 0.3 : isExpensiveHero ? 0.18 : heroUnlockCost >= 50000 ? 0.08 : 0;
  const luck = Math.min(
    0.65,
    Math.max(
      0,
      ((bossKills - 1) * 0.035 + (level - 2) * 0.012 + (wave - 1) * 0.018 + heroStars * 0.015 + expensiveBoost * 0.6) *
        effectiveBuffRarity
    )
  );
  const r = Math.min(
    1,
    Math.random() +
      (effectiveBuffRarity > 1 ? (effectiveBuffRarity - 1) * 0.12 : (effectiveBuffRarity - 1) * 0.14)
  );

  if (bossKills >= 3 && level >= 10 && r > 0.99 - luck * 0.08) return 12;
  if (bossKills >= 3 && level >= 8 && r > 0.97 - luck * 0.12) return 11;
  if (bossKills >= 2 && level >= 7 && r > 0.95 - luck * 0.16) return 10;
  if (bossKills >= 2 && level >= 6 && r > 0.91 - luck * 0.2) return 9;
  if (bossKills >= 2 && level >= 5 && r > 0.86 - luck * 0.24) return 8;
  if (level >= 4 && r > 0.8 - luck * 0.28) return 7;
  if (r > 0.7 - luck * 0.34) return 6;
  if (r > 0.45 - luck * 0.48) return 5;
  if (r > 0.28) return 4;
  if (r > 0.12) return 3;
  if (r > 0.04) return 2;
  return 1;
}

function triggerLevelUp(session: GameSession, persist: PersistentState, cb: EngineCallbacks) {
  const p = session.player;
  session.choosingSkill = true;
  audioEngine.levelUp();

  const heroStars = persist.heroStars[session.heroId] || 0;
  const heroCfg = HEROES.find((h) => h.id === session.heroId);
  const heroUnlockCost = heroCfg?.unlockCost || 0;
  const heroLuck = getHeroLuckBonus(session.heroId, heroStars, heroUnlockCost);
  const isCheapHero = heroUnlockCost <= 35000;
  const isExpensiveHero = heroUnlockCost >= 100000 || heroLuck.buffRarityMult >= 1.6;
  const isSuperVipHero = heroUnlockCost >= 350000 || heroLuck.buffRarityMult >= 2.1;
  const bossKills = session.bossKills || 0;
  const diffCfg = getDifficultyById(session.difficulty);
  const effectiveBuffRarity = diffCfg.buffRarityMult * heroLuck.buffRarityMult;

  // Before 1st Boss kill: high-tier heroes or high buff rarity unlock higher star tiers right away!
  const maxAllowedStar: SkillStarTier =
    bossKills < 1
      ? effectiveBuffRarity >= 2.5
        ? 5
        : effectiveBuffRarity >= 1.6
        ? 4
        : 2
      : bossKills === 1 && p.level < 5
      ? isSuperVipHero
        ? 8
        : isExpensiveHero
        ? 6
        : 5
      : bossKills < 2 && p.level < 7
      ? isSuperVipHero
        ? 10
        : 8
      : bossKills < 3 && p.level < 9
      ? 11
      : 12;

  const eligibleAll = SKILL_POOL.filter(
    (s) =>
      (!s.heroExclusive || s.heroExclusive === session.heroId) &&
      (!s.biomeExclusive || s.biomeExclusive === session.biomeId) &&
      (!s.minStar || maxAllowedStar >= s.minStar)
  );
  const candidates = eligibleAll.filter((s) => (p.skills[s.id] || 0) < s.maxStacks);
  const brandNew = candidates.filter((s) => (p.skills[s.id] || 0) === 0);
  const pool = candidates.length >= 3 ? candidates : eligibleAll;
  const biomeMastery = getEffectiveBiomeMastery(session, persist);

  const weighted = pool.map((sk) => {
    const stack = p.skills[sk.id] || 0;
    const isNewBoost = stack === 0 ? 7.5 : sk.id === 'hero_default_weapon' ? 1.85 : 0.55;
    const rareScale = effectiveBuffRarity;
    const rarePenalty =
      sk.minStar && sk.minStar >= 10
        ? (isExpensiveHero ? 0.75 : 0.18) * rareScale
        : sk.minStar && sk.minStar >= 5
        ? (isExpensiveHero ? 1.5 : isCheapHero && p.level < 7 ? 0.35 : 0.6) * rareScale
        : effectiveBuffRarity >= 2.2
        ? 0.8
        : 1.75;
    const exclusiveBoost =
      sk.biomeExclusive === session.biomeId && biomeMastery === 0
        ? 3.2
        : sk.heroExclusive === session.heroId
        ? 2.6 * Math.min(2.0, heroLuck.buffRarityMult)
        : sk.id.startsWith('s_')
        ? 1.8
        : sk.id === 'earth_spike_wall'
        ? 1.9
        : sk.id === 'hero_default_weapon'
        ? 1.85
        : 1.0;
    const recentPenalty = recentOfferedSkillIds.includes(sk.id) ? 0.35 : 1.35;
    const fusionBoost = getFusionWeightBoost(session, sk.id);
    return { skill: sk, weight: isNewBoost * rarePenalty * exclusiveBoost * recentPenalty * fusionBoost * (0.8 + Math.random() * 0.4) };
  });

  const chosen: LevelSkillConfig[] = [];
  const tempPool = [...weighted];

  const brandNewExclusive = brandNew.filter(
    (s) => s.heroExclusive === session.heroId || (bossKills >= 1 && s.minStar && s.minStar >= 5 && isExpensiveHero)
  );
  const pickExChance = isExpensiveHero ? Math.min(0.92, 0.65 * heroLuck.buffRarityMult) : 0.48;
  if (brandNewExclusive.length > 0 && Math.random() < pickExChance) {
    const pickEx = brandNewExclusive[Math.floor(Math.random() * brandNewExclusive.length)];
    chosen.push(pickEx);
    const idx = tempPool.findIndex((i) => i.skill.id === pickEx.id);
    if (idx !== -1) tempPool.splice(idx, 1);
  } else if (brandNew.length > 0) {
    const pickNew = brandNew[Math.floor(Math.random() * brandNew.length)];
    chosen.push(pickNew);
    const idx = tempPool.findIndex((i) => i.skill.id === pickNew.id);
    if (idx !== -1) tempPool.splice(idx, 1);
  }

  while (chosen.length < 3 && tempPool.length > 0) {
    const totalW = tempPool.reduce((sum, item) => sum + item.weight, 0);
    let roll = Math.random() * totalW;
    let idx = 0;
    for (let i = 0; i < tempPool.length; i++) {
      roll -= tempPool[i].weight;
      if (roll <= 0) {
        idx = i;
        break;
      }
    }
    chosen.push(tempPool[idx].skill);
    tempPool.splice(idx, 1);
  }

  recentOfferedSkillIds = chosen.map((s) => s.id);

  const offers: SkillOffer[] = chosen.map((skill) => {
    let starTier = rollSkillStarTier(
      session.wave,
      p.level,
      heroStars,
      heroUnlockCost,
      bossKills,
      diffCfg.buffRarityMult,
      session.heroId
    );
    if (skill.minStar && starTier < skill.minStar && maxAllowedStar >= skill.minStar) {
      starTier = Math.max(skill.minStar, starTier) as SkillStarTier;
    }
    starTier = Math.min(maxAllowedStar, starTier) as SkillStarTier;
    return {
      skill: getSkillForHero(skill, session.heroId),
      starTier,
      perk: rollSkillPerk(starTier),
    };
  });

  cb.onOpenLevelUp(p.level, offers, false);
}

function triggerGodChestUpgrade(session: GameSession, persist: PersistentState, cb: EngineCallbacks) {
  const p = session.player;
  session.choosingSkill = true;
  const bossKills = session.bossKills || 0;
  const diffCfg = getDifficultyById(session.difficulty);
  const heroStars = persist.heroStars?.[session.heroId] || 0;
  const heroCfg = HEROES.find((h) => h.id === session.heroId);
  const heroLuck = getHeroLuckBonus(session.heroId, heroStars, heroCfg?.unlockCost);
  const effectiveBuffRarity = diffCfg.buffRarityMult * heroLuck.buffRarityMult;
  audioEngine.heavyTierSkill(bossKills >= 1 ? 8 : 5);

  const maxChestStar: SkillStarTier = bossKills >= 1 ? 12 : heroLuck.buffRarityMult >= 2.0 ? 8 : 5;
  const eligibleAll = SKILL_POOL.filter(
    (s) =>
      (!s.heroExclusive || s.heroExclusive === session.heroId) &&
      (!s.biomeExclusive || s.biomeExclusive === session.biomeId) &&
      (!s.minStar || s.minStar <= maxChestStar)
  );
  const candidates = eligibleAll.filter((s) => (p.skills[s.id] || 0) < (s.maxStacks + 4));
  const pool = candidates.length >= 3 ? candidates : eligibleAll;

  const weighted = pool.map((sk) => {
    const stack = p.skills[sk.id] || 0;
    const rarityWeight =
      (sk.id === 'u10_immortal_shadow_shield'
        ? 0.55
        : sk.minStar === 10
        ? 0.35
        : sk.minStar && sk.minStar >= 5
        ? 0.95
        : 1.3) * (sk.minStar && sk.minStar >= 5 ? effectiveBuffRarity : 1);
    const newBoost = stack === 0 ? 3.5 : 1.0;
    const fusionBoost = getFusionWeightBoost(session, sk.id);
    return { skill: sk, weight: rarityWeight * newBoost * fusionBoost * (0.75 + Math.random() * 0.5) };
  });

  const chosen: LevelSkillConfig[] = [];
  const tempPool = [...weighted];
  while (chosen.length < 3 && tempPool.length > 0) {
    const totalW = tempPool.reduce((sum, item) => sum + item.weight, 0);
    let roll = Math.random() * totalW;
    let idx = 0;
    for (let i = 0; i < tempPool.length; i++) {
      roll -= tempPool[i].weight;
      if (roll <= 0) {
        idx = i;
        break;
      }
    }
    chosen.push(tempPool[idx].skill);
    tempPool.splice(idx, 1);
  }

  const offers: SkillOffer[] = chosen.map((skill) => {
    const roll = Math.min(1, Math.random() + (effectiveBuffRarity - 1) * 0.16);
    let starTier: SkillStarTier;
    if (bossKills < 1) {
      starTier = roll > 0.5 ? (heroLuck.buffRarityMult >= 2.0 ? 7 : 5) : 4;
    } else if (skill.minStar === 10) {
      starTier = 10;
    } else {
      starTier =
        roll > 0.9
          ? (heroLuck.buffRarityMult >= 2.5 ? 12 : 11)
          : roll > 0.82
          ? 10
          : roll > 0.72
          ? 9
          : roll > 0.6
          ? 8
          : roll > 0.45
          ? 7
          : roll > 0.3
          ? 6
          : 5;
    }
    return {
      skill: getSkillForHero(skill, session.heroId),
      starTier,
      perk: rollSkillPerk(starTier),
    };
  });

  cb.onOpenLevelUp(p.level, offers, true);
}

function gainExp(session: GameSession, persist: PersistentState, rawAmount: number, cb: EngineCallbacks) {
  const p = session.player;
  const magnetBonus = 1 + (p.skills.magnet_exp || 0) * 0.2;
  p.exp += rawAmount * p.expGainMult * magnetBonus;
  if (p.exp >= p.expToNext) {
    p.exp -= p.expToNext;
    p.level += 1;
    p.expToNext = Math.round(p.expToNext * 1.28 + 15);
    p.hp = Math.min(p.maxHp, p.hp + 18);
    triggerLevelUp(session, persist, cb);
  }
}

function spawnEnemy(session: GameSession, viewW: number, viewH: number) {
  const p = session.player;
  const diffCfg = getDifficultyById(session.difficulty);
  const angle = Math.random() * Math.PI * 2;
  const dist = Math.hypot(viewW / 2, viewH / 2) + 34;
  const x = p.x + Math.cos(angle) * dist;
  const y = p.y + Math.sin(angle) * dist;

  const lateWaves = Math.max(0, session.wave - 1);
  const timeTankMult = 1 + session.elapsed / 42;
  const hpScale =
    (2.9 + lateWaves * 1.65 + Math.pow(lateWaves, 1.55) * 1.45 + (p.level - 1) * 0.65) *
    timeTankMult *
    diffCfg.enemyHpMult;
  const dmgScale = (1.0 + lateWaves * 0.24 + (p.level - 1) * 0.06) * diffCfg.enemyDmgMult;
  const roll = Math.random();
  let archetype: EnemyArchetype = 'zombie';

  // Special gunner/witch mobs appear earlier & much more frequently on hard / super_hard!
  const specialMobChance = Math.min(0.68, (0.14 + session.wave * 0.04) * diffCfg.specialMobWeight);
  // Forest Biome spawns 5 unique forest enemies!
  if (session.biomeId === 'forest') {
    const forestMobs: EnemyArchetype[] = [
      'forest_treant',
      'moss_goblin',
      'thorn_spider',
      'bark_archer',
      'spore_mushroom',
    ];
    archetype = forestMobs[Math.floor(Math.random() * forestMobs.length)];
  } else if (Math.random() < specialMobChance) {
    const specials: EnemyArchetype[] = [
      'witch_poison',
      'gunner_raider',
      'heavy_gunner',
      'sniper_phantom',
      'pyro_cultist',
      'frost_stalker',
    ];
    archetype = specials[Math.floor(Math.random() * specials.length)];
  } else if (session.wave === 1) {
    if (roll < 0.22) archetype = 'skeleton_knight';
    else if (roll < 0.44) archetype = 'blood_bat';
    else if (roll < 0.56) archetype = 'gunner_raider';
    else archetype = 'zombie';
  } else if (session.wave === 2) {
    if (roll < 0.14) archetype = 'thrower_hammer';
    else if (roll < 0.26) archetype = 'thrower_kunai';
    else if (roll < 0.38) archetype = 'slime_venom';
    else if (roll < 0.50) archetype = 'witch_poison';
    else if (roll < 0.62) archetype = 'gunner_raider';
    else if (roll < 0.74) archetype = 'blood_bat';
    else if (roll < 0.86) archetype = 'skeleton_knight';
    else archetype = 'brute';
  } else {
    if (roll < 0.08) archetype = 'thrower_hammer';
    else if (roll < 0.16) archetype = 'thrower_kunai';
    else if (roll < 0.24) archetype = 'archer_mob';
    else if (roll < 0.32) archetype = 'bomber_mob';
    else if (roll < 0.40) archetype = 'necromancer_mob';
    else if (roll < 0.48 && session.wave >= 4) archetype = 'frost_wraith';
    else if (roll < 0.56) archetype = 'golem_stone';
    else if (roll < 0.64) archetype = 'witch_poison';
    else if (roll < 0.72) archetype = 'gunner_raider';
    else if (roll < 0.79) archetype = 'heavy_gunner';
    else if (roll < 0.85) archetype = 'sniper_phantom';
    else if (roll < 0.91) archetype = 'pyro_cultist';
    else if (roll < 0.96) archetype = 'frost_stalker';
    else archetype = 'brute';
  }

  const isBrute =
    archetype === 'brute' || archetype === 'bomber_mob' || archetype === 'golem_stone' || archetype === 'heavy_gunner' || archetype === 'forest_treant';
  let baseHp = 165;
  let speed = 88 + Math.min(58, session.wave * 4);
  let radius = 17;
  let baseDmg = 9;
  let expVal = 14 + session.wave * 3;

  if (archetype === 'skeleton_knight') {
    baseHp = 265;
    speed = 86 + Math.min(48, session.wave * 3);
    radius = 19;
    baseDmg = 11;
    expVal = 18 + session.wave * 3;
  } else if (archetype === 'blood_bat') {
    baseHp = 135;
    speed = 122 + Math.min(62, session.wave * 4.5);
    radius = 16;
    baseDmg = 8;
    expVal = 15 + session.wave * 2;
  } else if (archetype === 'slime_venom') {
    baseHp = 220;
    speed = 78 + Math.min(40, session.wave * 3);
    radius = 18;
    baseDmg = 10;
    expVal = 17 + session.wave * 3;
  } else if (archetype === 'brute') {
    baseHp = 480;
    speed = 64;
    radius = 24;
    baseDmg = 15;
    expVal = 28 + session.wave * 4;
  } else if (archetype === 'golem_stone') {
    baseHp = 690;
    speed = 54;
    radius = 27;
    baseDmg = 18;
    expVal = 36 + session.wave * 5;
  } else if (archetype === 'witch_poison') {
    baseHp = 235;
    speed = 76 + Math.min(34, session.wave * 2);
    radius = 19;
    baseDmg = 12;
    expVal = 26 + session.wave * 4;
  } else if (archetype === 'gunner_raider') {
    baseHp = 240;
    speed = 84 + Math.min(40, session.wave * 2.5);
    radius = 19;
    baseDmg = 12;
    expVal = 22 + session.wave * 3;
  } else if (archetype === 'heavy_gunner') {
    baseHp = 520;
    speed = 62;
    radius = 25;
    baseDmg = 15;
    expVal = 34 + session.wave * 4;
  } else if (archetype === 'sniper_phantom') {
    baseHp = 210;
    speed = 82;
    radius = 18;
    baseDmg = 16;
    expVal = 28 + session.wave * 4;
  } else if (archetype === 'pyro_cultist' || archetype === 'frost_stalker') {
    baseHp = 270;
    speed = 82 + Math.min(36, session.wave * 2);
    radius = 19;
    baseDmg = 13;
    expVal = 25 + session.wave * 4;
  } else if (archetype === 'thrower_kunai' || archetype === 'archer_mob') {
    baseHp = 185;
    speed = 76 + Math.min(36, session.wave * 2);
    radius = 18;
  } else if (archetype === 'necromancer_mob' || archetype === 'frost_wraith') {
    baseHp = 255;
    speed = 74 + Math.min(34, session.wave * 2);
    radius = 19;
    baseDmg = 13;
    expVal = 24 + session.wave * 4;
  } else if (archetype === 'forest_treant') {
    baseHp = 620;
    speed = 58;
    radius = 26;
    baseDmg = 17;
    expVal = 36 + session.wave * 5;
  } else if (archetype === 'moss_goblin') {
    baseHp = 195;
    speed = 112 + Math.min(50, session.wave * 3);
    radius = 17;
    baseDmg = 11;
    expVal = 20 + session.wave * 3;
  } else if (archetype === 'thorn_spider') {
    baseHp = 240;
    speed = 104 + Math.min(46, session.wave * 3);
    radius = 18;
    baseDmg = 13;
    expVal = 22 + session.wave * 3;
  } else if (archetype === 'bark_archer') {
    baseHp = 215;
    speed = 80;
    radius = 18;
    baseDmg = 15;
    expVal = 25 + session.wave * 4;
  } else if (archetype === 'spore_mushroom') {
    baseHp = 290;
    speed = 70;
    radius = 20;
    baseDmg = 14;
    expVal = 26 + session.wave * 4;
  }

  const powerAdapt = Math.max(1, (1 + (p.level - 1) * 0.28) * Math.min(18, Math.max(1, p.starDmgMult * 0.55)));
  const earlyLateCurve = session.wave === 1 ? 0.78 : session.wave === 2 ? 0.9 : session.wave >= 5 ? 1 + (session.wave - 4) * 0.14 : 1.0;
  const towerFl = session.gameMode === 'endless_tower' ? Math.max(1, session.towerFloor || 1) : 1;
  const towerHpMult =
    session.gameMode === 'endless_tower'
      ? 1 + (towerFl - 1) * 0.28 + Math.pow(towerFl - 1, 1.25) * 0.06
      : 1;
  const towerDmgMult =
    session.gameMode === 'endless_tower' ? 1 + (towerFl - 1) * 0.14 : 1;
  const hp = Math.round(baseHp * hpScale * powerAdapt * earlyLateCurve * towerHpMult);
  const earlyExpBoost = session.wave <= 3 ? Math.round(expVal * 1.38) : Math.round(expVal * 1.15);
  const mobMinDmg = Math.round(p.maxHp * (0.024 + Math.min(0.075, lateWaves * 0.007)) * diffCfg.enemyDmgMult * towerDmgMult) * 2;
  const maxMobHit = Math.round(p.maxHp * 0.34);
  const dmg = Math.min(maxMobHit, Math.max(Math.round(baseDmg * dmgScale * 2.5 * towerDmgMult), mobMinDmg));

  session.enemies.push({
    id: session.nextEnemyId++,
    x,
    y,
    facingX: p.x >= x ? 1 : -1,
    radius,
    hp,
    maxHp: hp,
    speed: Math.round(speed * (session.biomeId === 'desert' ? 1.24 : session.biomeId === 'ocean' ? 1.2 : 1.15)),
    dmg,
    isBoss: false,
    isBrute,
    archetype,
    skillCd: 1.2 + Math.random() * 1.1,
    telegraphTimer: 0,
    telegraphMax: 0.6,
    expVal: earlyExpBoost,
    hitFlash: 0,
    animPhase: Math.random() * Math.PI * 2,
    poisonTimer: 0,
    poisonDps: 0,
    stunTimer: 0,
    slowTimer: 0,
    mobShieldTimer: 0,
    mobDashTimer: 0,
    biomeFlavor: session.biomeId,
    biomeTraitTimer: 2.0 + Math.random() * 2.5,
  });
}

const ALL_BOSS_VARIANTS = Object.keys(BOSS_SKILL_POOLS) as BossVariant[];

function spawnBossEnemy(
  session: GameSession,
  viewW: number,
  viewH: number,
  persist: PersistentState,
  cb: EngineCallbacks,
  portalBossMult = 1,
  isSummoned = false,
  presetVariant?: BossVariant
) {
  const p = session.player;
  const diffCfg = getDifficultyById(session.difficulty);
  session.bossSpawnCount += 1;
  const idx = session.bossSpawnCount;

  const newFiveBosses: BossVariant[] = [
    'forest_ancient_king',
    'iron_juggernaut',
    'solar_seraph',
    'plague_monarch',
    'void_leviathan',
  ];
  const variant: BossVariant =
    presetVariant ||
    (session.biomeId === 'forest' && idx === 1
      ? 'forest_ancient_king'
      : idx % 2 === 0
      ? newFiveBosses[Math.floor(idx / 2 - 1) % newFiveBosses.length]
      : ALL_BOSS_VARIANTS[(idx - 1) % ALL_BOSS_VARIANTS.length]);
  const pool = BOSS_SKILL_POOLS[variant] || BOSS_SKILL_POOLS.overlord;
  const bossTitleName =
    variant === 'demon_king' ? `QUỶ VƯƠNG MÀN ${session.wave}` : pool.name;

  const isDemonKing = variant === 'demon_king';
  const isDragonBoss =
    variant === 'boss_fire_dragon' ||
    variant === 'sky_fire_dragon' ||
    variant === 'storm_dragon';
  const isSkyDragon = variant === 'sky_fire_dragon';
  const angle = Math.random() * Math.PI * 2;
  const dist = Math.hypot(viewW / 2, viewH / 2) * 0.92 + 50;
  const x = p.x + Math.cos(angle) * dist;
  const y = p.y + Math.sin(angle) * dist;

  const gunStats = getEquippedGunStats(persist);
  const vehStats = getEquippedVehicleStats(persist);
  const playerCombatMult =
    (1 + (p.level - 1) * 0.68) *
    Math.max(1, gunStats.isEmpty ? 1 : gunStats.dmgMult * 0.58) *
    Math.max(1, vehStats.dmgMult * 0.7) *
    p.starDmgMult *
    (p.hasMysticCircle ? 1.55 : 1);
  const waveFactor = Math.max(1, session.wave);
  const hpBase =
    (420000 + waveFactor * 560000 + Math.pow(waveFactor, 2.35) * 720000) *
    (1 + session.elapsed / 34) *
    3.0 *
    diffCfg.bossHpMult;
  const isBossRush = session.gameMode === 'boss_rush';
  const brOrderNum = Math.min(BOSS_RUSH_ORDER.length, (session.bossRushIndex || 0) + 1);
  const brScale = isBossRush ? 0.52 + ((brOrderNum - 1) / Math.max(1, BOSS_RUSH_ORDER.length - 1)) * 1.35 : 1;
  const normalMaxHp = Math.round(
    hpBase *
      playerCombatMult *
      (isBossRush ? brScale : 1 + (idx - 1) * 0.78) *
      portalBossMult *
      (isSkyDragon ? 1.25 : 1)
  );
  const maxHp = isDemonKing ? Math.round(normalMaxHp * (isBossRush ? 1.45 : 2.35)) : normalMaxHp;
  const baseSpeed = 104 + Math.min(76, session.wave * 4.5 + p.level * 1.7);
  const speed = isDemonKing
    ? Math.round(baseSpeed * 1.28)
    : isDragonBoss
    ? Math.round(baseSpeed * 1.22)
    : baseSpeed;

  // Difficulty-scaled Boss Damage (capped safely so even super_hard never 1-hit KOs!)
  const rawBossDmg = Math.round(
    (138 + session.wave * 56) *
      (1 + (p.level - 1) * 0.145) *
      Math.min(3.6, Math.max(1, Math.pow(playerCombatMult, 0.24))) *
      diffCfg.bossDmgMult
  );
  const minHpChunkDmg = Math.round(
    p.maxHp * Math.min(0.4, (0.17 + (session.wave - 1) * 0.022) * diffCfg.bossDmgMult)
  );
  const maxHpCapDmg = Math.round(p.maxHp * (isDemonKing ? 0.68 : isDragonBoss ? 0.56 : 0.48));
  const baseBossDmg = Math.min(maxHpCapDmg, Math.max(rawBossDmg, minHpChunkDmg));
  const dmg = isDemonKing
    ? Math.min(maxHpCapDmg, Math.round(baseBossDmg * 1.45))
    : isSkyDragon
    ? Math.min(maxHpCapDmg, Math.round(baseBossDmg * 1.2))
    : baseBossDmg;
  const hasSecondLife = isDemonKing || pool.canPortal || p.level >= 15;
  const isFlying = pool.isFlying || Math.random() < 0.35;

  session.enemies.push({
    id: session.nextEnemyId++,
    x,
    y,
    facingX: p.x >= x ? 1 : -1,
    radius: isDemonKing ? (portalBossMult > 1 ? 56 : 52) : isSkyDragon ? (portalBossMult > 1 ? 54 : 50) : portalBossMult > 1 ? 48 : 44,
    hp: maxHp,
    maxHp,
    speed,
    dmg,
    isBoss: true,
    isSummonedBoss: isSummoned,
    bossName:
      session.gameMode === 'endless_tower'
        ? `🗼 HỘ VỆ TẦNG ${Math.max(1, session.towerFloor || 1)} · ${bossTitleName}`
        : session.gameMode === 'boss_rush'
        ? `⚔️ BOSS ${Math.min(BOSS_RUSH_ORDER.length, (session.bossRushIndex || 0) + 1)}/${BOSS_RUSH_ORDER.length} · ${bossTitleName}`
        : isDemonKing
        ? `👑 QUỶ VƯƠNG ĐỊA NGỤC · MÀN ${session.wave}`
        : isSkyDragon
        ? `🐉 ${portalBossMult > 1 ? 'VÔ CỰC ' : ''}THIÊN HỎA CỰ LONG LV.${p.level}`
        : portalBossMult > 1
        ? `🔥 VÔ CỰC ${bossTitleName} LV.${p.level}`
        : `${bossTitleName} LV.${p.level}`,
    bossVariant: variant,
    bossPattern: pool.skills[0]?.pattern || 'default_salvo',
    bossCurrentSkillName: pool.skills[0]?.name || '',
    bossPatternTick: 0,
    bossPlates: isDemonKing ? 12 : Math.min(12, 4 + Math.floor(session.wave * 1.2)),
    bossPlateAngle: 0,
    bossAuraAngle: 0,
    bossShieldTimer: 0,
    bossReflectShieldTimer: 0,
    bossReflectCooldown: 9.0,
    bossFogCooldown: 11.5,
    bossLaserEnergy: 18,
    bossChargeLaserTimer: 0,
    bossChargeLaserMax: 2.2,
    bossFireLaserTimer: 0,
    bossFireLaserMax: 1.4,
    bossLaserAngle: 0,
    bossChargeOrbRadius: 0,
    bossLaserHitTick: 0,
    bossHealTimer: 0,
    bossDashTimer: 0,
    bossDashVx: 0,
    bossDashVy: 0,
    boss10StarTimer: 0,
    bossDeathRayTimer: 0,
    bossDeathRayAngle: 0,
    bossChainCastRemaining: 0,
    bossChainCastTimer: 0,
    bossLife: 1,
    bossHasSecondLife: hasSecondLife,
    bossInitialMaxHp: maxHp,
    bossChaosFireTimer: isDemonKing ? 0.14 : isDragonBoss ? 0.22 : 0.35,
    bossChaosDashCd: isDemonKing ? 0.82 : isDragonBoss ? 1.05 : 1.35,
    bossArmorPct: isDemonKing ? 0.36 : isSkyDragon ? 0.18 : 0,
    bossFrenzyDashCount: isDemonKing ? 2 : 0,
    isBrute: true,
    archetype: 'boss',
    skillCd: isDemonKing ? 0.42 : isDragonBoss ? 0.55 : 0.72,
    telegraphTimer: 0,
    telegraphMax: isDemonKing ? 0.28 : isDragonBoss ? 0.34 : 0.44,
    expVal: isDemonKing ? 550 + session.wave * 95 : isDragonBoss ? 260 + session.wave * 55 : 180 + session.wave * 42,
    hitFlash: 0,
    animPhase: 0,
    poisonTimer: 0,
    poisonDps: 0,
    stunTimer: 0,
    slowTimer: 0,
    isFlyingBoss: isFlying,
    bossFlightAlt: isSkyDragon ? 58 : variant === 'boss_fire_dragon' ? 52 : variant === 'demon_king' ? 44 : 38,
    bossFlightTimer: 0,
    bossDivePending: false,
    bossBreathTimer: 0,
    bossBreathAngle: 0,
    bossBreathDir: 1,
    bossPortalTimer: 0,
    bossLevel2Armor: false,
    bossSpeedBuffTimer: 0,
    bossDmgBuffTimer: 0,
  });

  audioEngine.bossSignatureSpawn(variant);
  session.hitstopTimer = Math.max(session.hitstopTimer || 0, 0.055);
  session.impactFlashAlpha = Math.max(session.impactFlashAlpha || 0, 0.22);
  session.impactFlashColor = isDemonKing ? '#ff1e3c' : '#ffd43b';
  session.screenShake = Math.max(session.screenShake, isDemonKing ? 22 : isDragonBoss ? 15 : 10);
  cb.onToast(
    isDemonKing
      ? `☠️ CẢNH BÁO MỐC MÀN ${session.wave}: QUỶ VƯƠNG 2 MẠNG XUẤT HIỆN! CỰC TRÂU · SÁT THƯƠNG KHỦNG!`
      : isSkyDragon
      ? `🐉 RỒNG THẦN THIÊN HỎA CỰ LONG BAY ĐẾN! CẨN THẬN HƠI THỞ LỬA THIÊU ĐỐT!`
      : `${hasSecondLife ? '🌀 BOSS CỔNG KHÔNG GIAN ' : '👑 '}${portalBossMult > 1 ? 'CỔNG VÔ CỰC ' : ''}${bossTitleName} LV.${p.level} XUẤT HIỆN!`
  );
}

interface GunCasingProfile {
  style: CasingStyle;
  color: string;
  secondaryColor: string;
  magSize: number;
  reloadDur: number;
  ejectChance: number;
  size: number;
  ejectSpeed: number;
}

function getGunCasingProfile(gunId: string): GunCasingProfile {
  switch (gunId) {
    case 'shotgun_storm':
      return { style: 'shotgun_red', color: '#e03131', secondaryColor: '#ffd43b', magSize: 5, reloadDur: 0.72, ejectChance: 1, size: 5.5, ejectSpeed: 105 };
    case 'smg_viper':
      return { style: 'brass', color: '#fcc419', secondaryColor: '#fff3bf', magSize: 18, reloadDur: 0.52, ejectChance: 0.85, size: 4.2, ejectSpeed: 118 };
    case 'gatling_vulcan':
      return { style: 'rifle_gold', color: '#f59f00', secondaryColor: '#ffe066', magSize: 28, reloadDur: 0.78, ejectChance: 0.68, size: 4.8, ejectSpeed: 132 };
    case 'plasma_cannon':
      return { style: 'plasma_cell', color: '#334155', secondaryColor: '#38bdf8', magSize: 8, reloadDur: 0.64, ejectChance: 1, size: 5.2, ejectSpeed: 96 };
    case 'railgun_hyper':
      return { style: 'rail_slug', color: '#94a3b8', secondaryColor: '#00f0ff', magSize: 4, reloadDur: 0.82, ejectChance: 1, size: 6.0, ejectSpeed: 116 };
    case 'cryo_launcher':
    case 'cryo_laser_beam':
      return { style: 'cryo_vial', color: '#bae6fd', secondaryColor: '#38bdf8', magSize: 6, reloadDur: 0.68, ejectChance: 1, size: 5.4, ejectSpeed: 95 };
    case 'homing_missile':
      return { style: 'missile_tube', color: '#5c6b57', secondaryColor: '#ff922b', magSize: 4, reloadDur: 0.84, ejectChance: 1, size: 6.2, ejectSpeed: 90 };
    case 'tesla_coil':
    case 'laser_cannon_super':
      return { style: 'laser_core', color: '#cbd5e1', secondaryColor: '#66d9e8', magSize: 10, reloadDur: 0.58, ejectChance: 0.9, size: 5.0, ejectSpeed: 102 };
    case 'abyss_reaper_cannon':
      return { style: 'abyss_shard', color: '#1a0a1f', secondaryColor: '#ff1e3c', magSize: 6, reloadDur: 0.76, ejectChance: 1, size: 5.8, ejectSpeed: 108 };
    case 'flame_blaster':
      return { style: 'brass', color: '#fd7e14', secondaryColor: '#ffe066', magSize: 12, reloadDur: 0.62, ejectChance: 0.65, size: 4.5, ejectSpeed: 92 };
    case 'flamethrower_continuous':
    case 'shock_baton':
    case 'void_katana':
      return { style: 'brass', color: '#ffd43b', secondaryColor: '#ff922b', magSize: 0, reloadDur: 0.4, ejectChance: 0, size: 4, ejectSpeed: 80 };
    case 'pistol_silver':
    default:
      return { style: 'brass', color: '#ffd43b', secondaryColor: '#ff922b', magSize: 8, reloadDur: 0.5, ejectChance: 1, size: 4.6, ejectSpeed: 110 };
  }
}

function emitShellCasing(
  session: GameSession,
  x: number,
  y: number,
  groundY: number,
  aimAngle: number,
  profile: GunCasingProfile,
  isMagDump: boolean
) {
  const sideSign = Math.cos(aimAngle) >= 0 ? -1 : 1;
  const ejectAng = aimAngle + sideSign * (Math.PI * 0.52 + (Math.random() - 0.5) * 0.42);
  const spd = isMagDump ? 54 + Math.random() * 24 : profile.ejectSpeed * (0.78 + Math.random() * 0.42);
  const life = isMagDump ? 1.15 : 0.78 + Math.random() * 0.25;
  pushParticleSafe(session, {
    x,
    y,
    vx: Math.cos(ejectAng) * spd,
    vy: Math.sin(ejectAng) * spd * 0.55 - (isMagDump ? 95 : 108 + Math.random() * 44),
    size: isMagDump ? 7.2 : profile.size,
    color: isMagDump ? '#2b303a' : profile.color,
    secondaryColor: profile.secondaryColor,
    life,
    maxLife: life,
    particleKind: 'casing',
    casingStyle: isMagDump ? 'mag_box' : profile.style,
    rot: Math.random() * Math.PI * 2,
    vrot: sideSign * (isMagDump ? 7 + Math.random() * 4 : 15 + Math.random() * 11),
    gravity: isMagDump ? 360 : 410,
    groundY: groundY + (Math.random() - 0.5) * 10,
    bounces: isMagDump ? 2 : 2,
  });
}

function drawPixelCasing(
  ctx: CanvasRenderingContext2D,
  pt: GameSession['particles'][number],
  px: number,
  py: number,
  fade: number
) {
  const style = pt.casingStyle || 'brass';
  const sz = pt.size || 4.6;
  const groundY = pt.groundY !== undefined ? pt.groundY : py + 6;
  const heightAboveGround = Math.max(0, Math.min(36, groundY - py));

  // Grounded pixel drop shadow while airborne
  if (heightAboveGround > 1) {
    ctx.save();
    ctx.globalAlpha = fade * Math.max(0.14, 0.36 - heightAboveGround * 0.008);
    ctx.fillStyle = '#050709';
    const shW = Math.max(3, Math.round(sz * 1.15 - heightAboveGround * 0.06));
    ctx.fillRect(px - Math.floor(shW / 2), Math.round(groundY) - 1, shW, 2);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(pt.rot || 0);
  ctx.globalAlpha = fade;

  const w = Math.max(4, Math.round(sz * 1.45));
  const h = Math.max(2, Math.round(sz * 0.68));
  const hw = Math.floor(w / 2);
  const hh = Math.floor(h / 2);

  // Crisp dark pixel outline for high readability against all biomes
  ctx.fillStyle = '#0b0d10';
  ctx.fillRect(-hw - 1, -hh - 1, w + 2, h + 2);

  if (style === 'mag_box') {
    const mh = Math.max(5, Math.round(sz * 1.05));
    const mw = Math.max(4, Math.round(sz * 0.72));
    ctx.fillStyle = '#0b0d10';
    ctx.fillRect(-Math.floor(mw / 2) - 1, -Math.floor(mh / 2) - 1, mw + 2, mh + 2);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-Math.floor(mw / 2), -Math.floor(mh / 2), mw, mh);
    ctx.fillStyle = pt.secondaryColor || '#ffd43b';
    ctx.fillRect(-Math.floor(mw / 2), -Math.floor(mh / 2), mw, 2);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-Math.floor(mw / 2), 0, 1, Math.max(2, Math.floor(mh / 2)));
  } else if (style === 'shotgun_red') {
    ctx.fillStyle = '#e03131';
    ctx.fillRect(-hw, -hh, w, h);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(-hw, -hh, Math.max(2, Math.round(w * 0.34)), h);
    ctx.fillStyle = '#ffa8a8';
    ctx.fillRect(-hw + Math.round(w * 0.4), -hh, Math.max(2, Math.round(w * 0.45)), 1);
  } else if (style === 'plasma_cell' || style === 'cryo_vial' || style === 'laser_core') {
    ctx.fillStyle = pt.color;
    ctx.fillRect(-hw, -hh, w, h);
    ctx.fillStyle = pt.secondaryColor || '#38bdf8';
    ctx.fillRect(-hw + 1, -hh, Math.max(2, w - 2), h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-hw + 2, -hh, Math.max(1, Math.round(w * 0.4)), 1);
    // Metallic end caps
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-hw, -hh, 1, h);
    ctx.fillRect(hw - 1, -hh, 1, h);
  } else if (style === 'rail_slug') {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-hw, -hh, w, h);
    ctx.fillStyle = '#00f0ff';
    ctx.fillRect(-hw + 1, 0, Math.max(2, w - 2), 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(hw - 2, -hh, 2, h);
  } else if (style === 'missile_tube') {
    ctx.fillStyle = '#495057';
    ctx.fillRect(-hw, -hh, w, h);
    ctx.fillStyle = '#ff922b';
    ctx.fillRect(-hw + 1, -hh, 2, h);
    ctx.fillStyle = '#ced4da';
    ctx.fillRect(hw - 2, -hh, 2, h);
  } else if (style === 'abyss_shard') {
    ctx.fillStyle = '#120518';
    ctx.fillRect(-hw, -hh, w, h);
    ctx.fillStyle = '#ff1e3c';
    ctx.fillRect(-hw + 1, -hh, Math.max(2, w - 2), 1);
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(-hw + 2, hh - 1, Math.max(1, w - 3), 1);
  } else {
    // Classic golden brass / rifle casing with copper primer & glint
    ctx.fillStyle = pt.color || '#ffd43b';
    ctx.fillRect(-hw, -hh, w, h);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-hw, -hh, 2, h);
    ctx.fillStyle = '#fff9db';
    ctx.fillRect(-hw + 2, -hh, Math.max(1, w - 3), 1);
  }

  ctx.restore();
}

function firePrimaryWeapon(
  session: GameSession,
  persist: PersistentState,
  input: InputState,
  cb: EngineCallbacks
) {
  const p = session.player;
  const rawGunStats = getEquippedGunStats(persist);
  const activeGuns: ReturnType<typeof getGunComputedStats>[] = [];
  if (!rawGunStats.isEmpty) activeGuns.push(rawGunStats);
  if (persist.secondaryGunId && persist.secondaryGunId !== 'none' && persist.unlockedGuns?.[persist.secondaryGunId]) {
    activeGuns.push(getGunComputedStats(persist, persist.secondaryGunId));
  }
  if (activeGuns.length === 0) return;

  const gunStats = activeGuns[0];
  const gunId = gunStats.gun.id;
  p.gunShotCounter += 1;

  const targetAngle = getAimAngle(session, input, 520);
  const aimPan = Math.cos(targetAngle) * 0.42;
  audioEngine.gunShot(gunId, aimPan);
  const isRapidFireGun =
    gunId === 'smg_viper' ||
    gunId === 'gatling_vulcan' ||
    gunId === 'flame_blaster' ||
    gunId === 'flamethrower_continuous' ||
    gunId === 'pistol_silver';
  if (!session.vehicleDestroyed && p.gunShotCounter % (isRapidFireGun ? 4 : 2) === 0) {
    audioEngine.heavyCannonBlast(isRapidFireGun ? 0.52 : 0.68, aimPan);
  }

  const dmgInfo = getCurrentDamage(session, persist);
  const triggerEvery = gunStats.gun.specialSkill.triggerEveryShots || 5;
  const isGunSpecial = p.gunShotCounter % triggerEvery === 0;

  if (
    session.heroId === 'abyss_sovereign' &&
    persist.darkCosmetics.gunShockwaveUnlocked &&
    persist.darkCosmetics.gunShockwaveEnabled &&
    p.gunShotCounter % 3 === 0
  ) {
    audioEngine.gunShockwave();
    session.shockwaves.push({
      x: p.x + Math.cos(targetAngle) * 18,
      y: p.y + Math.sin(targetAngle) * 18,
      radius: 10,
      maxRadius: 110,
      life: 0.24,
      maxLife: 0.24,
      color: '#ff2a4b',
      lineWidth: 4,
    });
    for (const e of session.enemies) {
      if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 115 + e.radius) {
        const ka = Math.atan2(e.y - p.y, e.x - p.x);
        e.x += Math.cos(ka) * (e.isBoss ? 4 : 20);
        e.y += Math.sin(ka) * (e.isBoss ? 4 : 20);
        damageEnemy(session, e, Math.round(dmgInfo.amount * 0.9), true, cb);
      }
    }
  }

  const baseDenom = rawGunStats.isEmpty
    ? Math.max(1, getEquippedVehicleStats(persist).dmgMult)
    : Math.max(0.1, rawGunStats.dmgMult);

  for (let gunIdx = 0; gunIdx < activeGuns.length; gunIdx++) {
    const gStats = activeGuns[gunIdx];
    const gId = gStats.gun.id;
    const isSuperLaser = gId === 'laser_cannon_super';
    const isCryoBeam = gStats.gun.isCryoBeam || gId === 'cryo_laser_beam';
    const isShockBaton = gId === 'shock_baton';
    const isVoidKatana = gId === 'void_katana';
    const isFlamethrower = gId === 'flamethrower_continuous';
    const isAbyssCannon = gId === 'abyss_reaper_cannon';
    const lateralOffset = activeGuns.length > 1 ? (gunIdx === 0 ? -12 : 12) : 0;
    const perpX = -Math.sin(targetAngle);
    const perpY = Math.cos(targetAngle);
    const muzzleX = p.x + perpX * lateralOffset;
    const muzzleY = p.y - 2 + perpY * lateralOffset;
    const gDmgScale = !rawGunStats.isEmpty && gunIdx === 0 ? 1 : gStats.dmgMult / baseDenom;
    const shotDmg = Math.max(1, Math.round(dmgInfo.amount * gDmgScale));

    if (isShockBaton) {
      // Melee Shock Baton: touching/hitting non-boss mobs kills them instantly!
      const meleeReach = 135 * p.starAoeMult;
      p.swordSlashAngle = targetAngle;
      p.swordSlashTimer = 0.18;
      session.shockwaves.push({
        x: muzzleX + Math.cos(targetAngle) * 32,
        y: muzzleY + Math.sin(targetAngle) * 32,
        radius: 14,
        maxRadius: meleeReach,
        life: 0.22,
        maxLife: 0.22,
        color: '#00f0ff',
        lineWidth: 4,
      });
      let arcCount = 0;
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) <= meleeReach + e.radius) {
          if (arcCount < 6) {
            session.lightningArcs.push({ x1: muzzleX, y1: muzzleY, x2: e.x, y2: e.y, life: 0.18, color: '#00f0ff' });
            arcCount++;
          }
          e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.85 : 2.0);
          damageEnemy(session, e, e.isBoss ? Math.round(shotDmg * 4.2) : e.hp + 99999, true, cb);
        }
      }
      continue;
    }

    if (isVoidKatana) {
      p.swordSlashAngle = targetAngle;
      p.swordSlashTimer = 0.2;
      for (let s = -1; s <= 1; s++) {
        const a = targetAngle + s * 0.26;
        session.projectiles.push({
          x: muzzleX + Math.cos(a) * 20,
          y: muzzleY + Math.sin(a) * 20,
          vx: Math.cos(a) * 520,
          vy: Math.sin(a) * 520,
          radius: 26,
          dmg: Math.round(shotDmg * 2.3),
          isCrit: true,
          isFireball: false,
          projKind: 'crimson_slash',
          angle: a,
          knockback: 38,
          color: '#be4bdb',
          glowColor: '#ffffff',
          starTier: gStats.stars,
          life: 0.65,
          maxLife: 0.65,
          pierce: 99,
          aoeRadius: 30,
          hitSet: new Set(),
        });
      }
      for (let ep = session.enemyProjectiles.length - 1; ep >= 0; ep--) {
        if (Math.hypot(session.enemyProjectiles[ep].x - p.x, session.enemyProjectiles[ep].y - p.y) <= 155) {
          session.enemyProjectiles.splice(ep, 1);
        }
      }
      continue;
    }

    if (isCryoBeam) {
      const dx = Math.cos(targetAngle);
      const dy = Math.sin(targetAngle);
      const len = 760;
      for (const offsetAng of [-0.08, 0.08]) {
        const ca = targetAngle + offsetAng;
        session.laserBeams.push({
          x1: muzzleX,
          y1: muzzleY,
          x2: muzzleX + Math.cos(ca) * len,
          y2: muzzleY + Math.sin(ca) * len,
          width: 15,
          color: '#74c0fc',
          life: 0.22,
          maxLife: 0.22,
        });
      }
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        const ex = e.x - muzzleX;
        const ey = e.y - muzzleY;
        const proj = ex * dx + ey * dy;
        if (proj >= 0 && proj <= len && Math.abs(ex * dy - ey * dx) <= 22 + e.radius) {
          e.slowTimer = Math.max(e.slowTimer, 3.2);
          if (Math.random() < 0.28) e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.35 : 1.0);
          damageEnemy(session, e, Math.round(shotDmg * 2.8), true, cb);
        }
      }
    }

    if (isSuperLaser) {
      session.laserBeams.push({
        x1: muzzleX,
        y1: muzzleY,
        x2: muzzleX + Math.cos(targetAngle) * 950,
        y2: muzzleY + Math.sin(targetAngle) * 950,
        width: 16,
        color: '#00f0ff',
        life: 0.25,
        maxLife: 0.25,
      });
      for (const e of session.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - muzzleX, e.y - muzzleY) < 950) {
          damageEnemy(session, e, Math.round(shotDmg * 4.2), true, cb);
        }
      }
    }

    const pellets = gStats.pellets + (p.skills.__perk_bullets || 0);
    for (let i = 0; i < pellets; i++) {
      const spreadSpan = Math.max(gStats.spread, pellets > 1 ? 0.16 : 0);
      const offset = pellets > 1 ? (i - (pellets - 1) / 2) * (spreadSpan / Math.max(1, pellets - 1)) : 0;
      const ang = targetAngle + offset;

      const isSilverCrit = gId === 'pistol_silver' && isGunSpecial;
      const isFlamePool = (gId === 'flame_blaster' || isFlamethrower) && (isGunSpecial || Math.random() < 0.4);
      const isPlasmaVoid = gId === 'plasma_cannon' && isGunSpecial;
      const isCryoBurst = gId === 'cryo_launcher';
      const isHoming = gId === 'homing_missile';
      const isRail = gId === 'railgun_hyper';
      const isTesla = gId === 'tesla_coil';

      const projSpeed =
        (isSilverCrit ? 620 : isRail ? 760 : isHoming ? 330 : isFlamethrower ? 520 : isAbyssCannon ? 560 : 490) *
        gStats.bulletSpeedMult;

      session.projectiles.push({
        x: muzzleX + Math.cos(ang) * 20,
        y: muzzleY + Math.sin(ang) * 20,
        vx: Math.cos(ang) * projSpeed,
        vy: Math.sin(ang) * projSpeed,
        radius: isSilverCrit ? 11 : isPlasmaVoid ? 13 : gStats.bulletRadius,
        dmg: isSilverCrit ? Math.round(shotDmg * 2.5) : isFlamethrower ? Math.round(shotDmg * 1.15) : shotDmg,
        isCrit: isSilverCrit || dmgInfo.isCrit,
        isFireball: gStats.isFireball || isFlamethrower || (p.skills.fireball || 0) > 0,
        projKind: isSilverCrit
          ? 'silver_piercer'
          : isPlasmaVoid
          ? 'plasma_singularity'
          : isRail
          ? 'rail_beam'
          : isCryoBurst
          ? 'cryo_shard'
          : isHoming
          ? 'homing_rocket'
          : isTesla
          ? 'tesla_orb'
          : isAbyssCannon
          ? 'abyss_orb'
          : 'bullet',
        angle: ang,
        color: isSilverCrit ? '#fff3bf' : isFlamethrower ? '#ff922b' : gStats.bulletColor,
        glowColor: isSilverCrit ? '#ffd43b' : isFlamethrower ? '#ff6b6b' : gStats.bulletGlowColor,
        starTier: gStats.stars,
        life: isHoming ? 1.85 : isFlamethrower ? 0.75 : 1.1,
        maxLife: isHoming ? 1.85 : isFlamethrower ? 0.75 : 1.1,
        pierce: isSilverCrit ? 6 : isFlamethrower ? 3 : gStats.pierce,
        aoeRadius: Math.round((gStats.aoeRadius + (isFlamethrower ? 35 : 0) + (p.skills.fireball || 0) * 18) * p.starAoeMult),
        leavesFirePool: isFlamePool,
        appliesPoison: gId === 'smg_viper',
        appliesFrost: isCryoBurst,
        appliesChain: isTesla && isGunSpecial,
        isHoming,
        isSingularity: isPlasmaVoid,
        splitCount: p.skills.rng_split_arrow || 0,
        hitSet: new Set(),
      });
    }

    // Crisp muzzle flash burst & tactile pixel-art cartridge ejection
    const mxFlash = muzzleX + Math.cos(targetAngle) * 24;
    const myFlash = muzzleY + Math.sin(targetAngle) * 24;
    pushParticleSafe(session, {
      x: mxFlash,
      y: myFlash,
      vx: Math.cos(targetAngle + (Math.random() - 0.5) * 0.6) * 95,
      vy: Math.sin(targetAngle + (Math.random() - 0.5) * 0.6) * 95,
      size: 3.4,
      color: gStats.bulletGlowColor || '#fff3bf',
      life: 0.14,
      maxLife: 0.14,
      particleKind: 'spark',
    });

    const casingProfile = getGunCasingProfile(gId);
    if (casingProfile.ejectChance > 0 && Math.random() < casingProfile.ejectChance) {
      emitShellCasing(
        session,
        muzzleX + Math.cos(targetAngle) * 8,
        muzzleY + Math.sin(targetAngle) * 8,
        p.y + 14,
        targetAngle,
        casingProfile,
        false
      );
    }

    // Track primary weapon recoil kick, magazine cycle & visual reload progression ring
    if (gunIdx === 0) {
      session.gunRecoilTimer = 0.088;
      if (casingProfile.magSize > 0) {
        if (session.gunMagWeaponId !== gId || !session.gunMagMax) {
          session.gunMagWeaponId = gId;
          session.gunMagMax = casingProfile.magSize;
          session.gunMagAmmo = casingProfile.magSize;
          session.gunReloadTimer = 0;
        }
        const curAmmo = (session.gunMagAmmo ?? casingProfile.magSize) - 1;
        if (curAmmo <= 0) {
          // Mag empty: eject tumbling spent magazine & run smooth reload progression ring!
          session.gunMagAmmo = casingProfile.magSize;
          session.gunReloadDuration = casingProfile.reloadDur;
          session.gunReloadTimer = casingProfile.reloadDur;
          session.gunReloadColor = casingProfile.secondaryColor;
          emitShellCasing(
            session,
            muzzleX + Math.cos(targetAngle) * 4,
            muzzleY + 2,
            p.y + 14,
            targetAngle,
            casingProfile,
            true
          );
          if (!isRapidFireGun || p.gunShotCounter % 2 === 0) {
            audioEngine.magReloadClick(aimPan);
          }
        } else {
          session.gunMagAmmo = curAmmo;
        }
      }
    }
  }

  const spreadLv = p.skills.spread_shot_barrage || 0;
  if (spreadLv > 0) {
    const extraDirs = 2 + spreadLv * 2;
    for (let s = 0; s < extraDirs; s++) {
      const sa = targetAngle + ((s + 1) * Math.PI * 2) / (extraDirs + 1);
      session.projectiles.push({
        x: p.x + Math.cos(sa) * 18,
        y: p.y + Math.sin(sa) * 18,
        vx: Math.cos(sa) * 540,
        vy: Math.sin(sa) * 540,
        radius: 7.5,
        dmg: Math.round(dmgInfo.amount * (0.8 + spreadLv * 0.1)),
        isCrit: false,
        isFireball: false,
        projKind: 'rail_beam',
        angle: sa,
        color: '#00f0ff',
        glowColor: '#66d9e8',
        starTier: gunStats.stars,
        life: 0.95,
        maxLife: 0.95,
        pierce: 5 + spreadLv,
        aoeRadius: 35,
        hitSet: new Set(),
      });
    }
  }

  // Gun signature triggers on special count
  if (isGunSpecial) {
    if (gunId === 'pistol_silver') {
      session.floatingTexts.push({ x: p.x, y: p.y - 26, text: '★ CHÍ TỬ!', color: '#ffe066', life: 0.45 });
    } else if (gunId === 'shotgun_storm') {
      for (let s = 0; s < 9; s++) {
        const a = targetAngle + (s - 4) * 0.13;
        session.projectiles.push({
          x: p.x + Math.cos(a) * 16,
          y: p.y + Math.sin(a) * 16,
          vx: Math.cos(a) * 430,
          vy: Math.sin(a) * 430,
          radius: 7,
          dmg: Math.round(dmgInfo.amount * 0.9),
          isCrit: true,
          isFireball: false,
          projKind: 'bullet',
          knockback: 45,
          color: '#ffd43b',
          life: 0.48,
          maxLife: 0.48,
          pierce: 2,
          aoeRadius: 0,
          hitSet: new Set(),
        });
      }
      session.shockwaves.push({ x: p.x, y: p.y, radius: 10, maxRadius: 72, life: 0.2, maxLife: 0.2, color: '#ff922b' });
    } else if (gunId === 'smg_viper') {
      for (let v = 0; v < 12; v++) {
        const a = (v * Math.PI * 2) / 12 + session.elapsed;
        session.projectiles.push({
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * 420,
          vy: Math.sin(a) * 420,
          radius: 6,
          dmg: Math.round(dmgInfo.amount * 1.15),
          isCrit: true,
          isFireball: false,
          projKind: 'bullet',
          appliesPoison: true,
          color: '#69db7c',
          life: 0.8,
          maxLife: 0.8,
          pierce: 2,
          aoeRadius: 0,
          hitSet: new Set(),
        });
      }
    } else if (gunId === 'flame_blaster') {
      session.floatingTexts.push({ x: p.x, y: p.y - 26, text: '🔥 BIỂN LỬA!', color: '#ff922b', life: 0.45 });
    } else if (gunId === 'plasma_cannon') {
      session.floatingTexts.push({ x: p.x, y: p.y - 26, text: '🌀 HỐ ĐEN!', color: '#66d9e8', life: 0.45 });
    } else if (gunId === 'railgun_hyper') {
      const dx = Math.cos(targetAngle);
      const dy = Math.sin(targetAngle);
      const len = 560;
      session.laserBeams.push({
        x1: p.x,
        y1: p.y,
        x2: p.x + dx * len,
        y2: p.y + dy * len,
        width: 15,
        color: '#3bc9db',
        life: 0.22,
        maxLife: 0.22,
      });
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        const ex = e.x - p.x;
        const ey = e.y - p.y;
        const proj = ex * dx + ey * dy;
        if (proj >= 0 && proj <= len && Math.abs(ex * dy - ey * dx) <= 16 + e.radius) {
          damageEnemy(session, e, Math.round(dmgInfo.amount * 2.4), true, cb);
        }
      }
    } else if (gunId === 'gatling_vulcan') {
      for (let g = 0; g < 5; g++) {
        const a = targetAngle + (g - 2) * 0.1;
        session.projectiles.push({
          x: p.x + Math.cos(a) * 16,
          y: p.y + Math.sin(a) * 16,
          vx: Math.cos(a) * 560,
          vy: Math.sin(a) * 560,
          radius: 7,
          dmg: Math.round(dmgInfo.amount * 1.4),
          isCrit: true,
          isFireball: true,
          projKind: 'bullet',
          color: '#ffd43b',
          life: 0.9,
          maxLife: 0.9,
          pierce: 4,
          aoeRadius: 24,
          hitSet: new Set(),
        });
      }
    } else if (gunId === 'cryo_launcher') {
      session.shockwaves.push({ x: p.x, y: p.y, radius: 14, maxRadius: 120, life: 0.26, maxLife: 0.26, color: '#a5f3fc' });
      for (const e of session.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 125 + e.radius) {
          e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.45 : 1.5);
          e.slowTimer = Math.max(e.slowTimer, 3.0);
        }
      }
    } else if (gunId === 'homing_missile') {
      for (let m = 0; m < 4; m++) {
        const a = targetAngle + (m - 1.5) * 0.4;
        session.projectiles.push({
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * 320,
          vy: Math.sin(a) * 320,
          radius: 8,
          dmg: Math.round(dmgInfo.amount * 1.55),
          isCrit: true,
          isFireball: true,
          projKind: 'homing_rocket',
          angle: a,
          isHoming: true,
          color: '#ff8787',
          life: 1.9,
          maxLife: 1.9,
          pierce: 1,
          aoeRadius: 56,
          hitSet: new Set(),
        });
      }
    } else if (gunId === 'tesla_coil') {
      const targets = session.enemies.filter((e) => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 320).slice(0, 4);
      let cx = p.x;
      let cy = p.y;
      for (const t of targets) {
        session.lightningArcs.push({ x1: cx, y1: cy, x2: t.x, y2: t.y, life: 0.18, color: '#d0bfff' });
        t.stunTimer = Math.max(t.stunTimer, t.isBoss ? 0.2 : 0.65);
        damageEnemy(session, t, Math.round(dmgInfo.amount * 1.45), true, cb);
        cx = t.x;
        cy = t.y;
      }
    } else if (gunId === 'flamethrower_continuous') {
      for (let f = 0; f < 10; f++) {
        const a = (f * Math.PI * 2) / 10 + session.elapsed;
        session.projectiles.push({
          x: p.x + Math.cos(a) * 18,
          y: p.y + Math.sin(a) * 18,
          vx: Math.cos(a) * 340,
          vy: Math.sin(a) * 340,
          radius: 12,
          dmg: Math.round(dmgInfo.amount * 1.35),
          isCrit: true,
          isFireball: true,
          projKind: 'fire_breath',
          color: '#ff6b6b',
          glowColor: '#ffd43b',
          life: 0.65,
          maxLife: 0.65,
          pierce: 4,
          aoeRadius: 48,
          leavesFirePool: true,
          hitSet: new Set(),
        });
      }
    } else if (gunId === 'laser_cannon_super') {
      audioEngine.soundFX('laser');
      for (let b = -1; b <= 1; b++) {
        const a = targetAngle + b * 0.14;
        const dx = Math.cos(a);
        const dy = Math.sin(a);
        const len = 660;
        session.laserBeams.push({
          x1: p.x,
          y1: p.y,
          x2: p.x + dx * len,
          y2: p.y + dy * len,
          width: 22,
          color: '#00f0ff',
          life: 0.26,
          maxLife: 0.26,
        });
        for (const e of session.enemies) {
          if (e.hp <= 0) continue;
          const ex = e.x - p.x;
          const ey = e.y - p.y;
          const proj = ex * dx + ey * dy;
          if (proj >= 0 && proj <= len && Math.abs(ex * dy - ey * dx) <= 24 + e.radius) {
            damageEnemy(session, e, Math.round(dmgInfo.amount * 2.2), true, cb);
          }
        }
      }
    } else if (gunId === 'abyss_reaper_cannon') {
      audioEngine.abyssCast();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI * 2) / 8 + session.elapsed;
        session.projectiles.push({
          x: p.x + Math.cos(a) * 18,
          y: p.y + Math.sin(a) * 18,
          vx: Math.cos(a) * 480,
          vy: Math.sin(a) * 480,
          radius: 18,
          dmg: Math.round(dmgInfo.amount * 1.9),
          isCrit: true,
          isFireball: false,
          projKind: 'crimson_slash',
          angle: a,
          color: '#ff1e3c',
          glowColor: '#9c36b5',
          life: 0.78,
          maxLife: 0.78,
          pierce: 99,
          aoeRadius: 42,
          hitSet: new Set(),
        });
      }
      session.hazardZones.push({
        x: p.x + Math.cos(targetAngle) * 140,
        y: p.y + Math.sin(targetAngle) * 140,
        radius: 92,
        life: 3.4,
        maxLife: 3.4,
        tickTimer: 0.2,
        dmg: Math.round(dmgInfo.amount * 0.9),
        kind: 'player_abyss_pool',
        color: '#ff2a4b',
      });
    }
  }

  // Rapid Volley / Twin Nova circle shots
  const novaCount = (p.skills.rapid_volley || 0) * 2 + (p.skills.twin_nova || 0) * 3;
  if (novaCount > 0) {
    const novaMult = Math.max(getSkillStarMultiplier(session, 'rapid_volley'), getSkillStarMultiplier(session, 'twin_nova'));
    for (let n = 0; n < novaCount; n++) {
      const ang = (n * Math.PI * 2) / novaCount + session.elapsed * 1.4;
      session.projectiles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(ang) * 365,
        vy: Math.sin(ang) * 365,
        radius: 5,
        dmg: Math.max(4, Math.round(dmgInfo.amount * 0.55 * novaMult)),
        isCrit: false,
        isFireball: false,
        projKind: 'bullet',
        color: '#69db7c',
        life: 0.75,
        maxLife: 0.75,
        pierce: 1,
        aoeRadius: 0,
        hitSet: new Set(),
      });
    }
  }
}

function triggerChainLightning(session: GameSession, persist: PersistentState, cb: EngineCallbacks) {
  const p = session.player;
  const boltLv = p.skills.chain_bolt || 0;
  if (boltLv <= 0 || session.enemies.length === 0) return;
  const maxTargets = 2 + boltLv;
  const mult = getSkillStarMultiplier(session, 'chain_bolt');
  const dmg = Math.round(getCurrentDamage(session, persist).amount * (0.85 + boltLv * 0.22) * mult);
  let curX = p.x;
  let curY = p.y;
  const hitEnemies = new Set<EnemyEntity>();

  for (let t = 0; t < maxTargets; t++) {
    let nextE: EnemyEntity | null = null;
    let bestD = 270;
    for (const e of session.enemies) {
      if (!e || e.hp <= 0 || hitEnemies.has(e)) continue;
      const d = Math.hypot(e.x - curX, e.y - curY);
      if (d < bestD) {
        bestD = d;
        nextE = e;
      }
    }
    if (!nextE) break;
    hitEnemies.add(nextE);
    session.lightningArcs.push({ x1: curX, y1: curY, x2: nextE.x, y2: nextE.y, life: 0.18, color: '#ffe066' });
    damageEnemy(session, nextE, dmg, false, cb);
    curX = nextE.x;
    curY = nextE.y;
  }
}

function triggerCustomSkills(session: GameSession, persist: PersistentState, dt: number, cb: EngineCallbacks, input?: InputState) {
  const p = session.player;
  const dmgInfo = getCurrentDamage(session, persist);
  const aimAngle = getAimAngle(session, input, 540);

  // TƯỜNG GAI ĐỊA NGỤC (Erupts continuously from underground!)
  const spikeLv = p.skills.earth_spike_wall || 0;
  if (spikeLv > 0) {
    session.skillTimers.spikeWall -= dt;
    if (session.skillTimers.spikeWall <= 0) {
      session.skillTimers.spikeWall = Math.max(1.15, (2.5 - spikeLv * 0.22) * p.starCdrMult);
      const starTier = p.skillStars.earth_spike_wall || 1;
      const mult = getSkillStarMultiplier(session, 'earth_spike_wall');
      const count = 5 + spikeLv + (starTier >= 4 ? 2 : 0);
      const spikeDmg = Math.round(dmgInfo.amount * (1.35 + spikeLv * 0.26) * mult);
      const col = starTier >= 5 ? '#f59f00' : starTier >= 4 ? '#ae3ec9' : starTier >= 3 ? '#1c7ed6' : '#d9480f';
      const tip = starTier >= 5 ? '#fff3bf' : starTier >= 4 ? '#e599f7' : starTier >= 3 ? '#74c0fc' : '#ffd43b';
      summonSpikeWallLine(session, p.x, p.y, aimAngle, count, spikeDmg, starTier, col, tip);
      if (starTier >= 4) {
        // 4★+ summons a second flanking spike wall!
        summonSpikeWallLine(session, p.x, p.y, aimAngle + 0.55, Math.max(4, count - 2), spikeDmg, starTier, col, tip);
      }
    }
  }

  const hammerLv = p.skills.hammer_throw || 0;
  if (hammerLv > 0) {
    session.skillTimers.hammer -= dt;
    if (session.skillTimers.hammer <= 0) {
      session.skillTimers.hammer = Math.max(0.48, (1.48 - hammerLv * 0.14) * p.starCdrMult);
      const count = 1 + Math.floor((hammerLv - 1) / 2);
      const mult = getSkillStarMultiplier(session, 'hammer_throw');
      for (let i = 0; i < count; i++) {
        const spread = count > 1 ? (i - (count - 1) / 2) * 0.25 : 0;
        const ang = aimAngle + spread;
        pushProjectileSafe(session, {
          x: p.x,
          y: p.y,
          vx: Math.cos(ang) * 295,
          vy: Math.sin(ang) * 295,
          radius: 11,
          dmg: Math.round(dmgInfo.amount * (1.28 + hammerLv * 0.22) * mult),
          isCrit: dmgInfo.isCrit,
          isFireball: false,
          projKind: 'hammer',
          spin: 0,
          knockback: 42,
          color: '#ffa94d',
          life: 1.15,
          maxLife: 1.15,
          pierce: 2 + hammerLv,
          aoeRadius: Math.round(34 * p.starAoeMult),
          hitSet: new Set(),
        });
      }
    }
  }

  const kunaiLv = p.skills.kunai_volley || 0;
  if (kunaiLv > 0) {
    session.skillTimers.kunai -= dt;
    if (session.skillTimers.kunai <= 0) {
      session.skillTimers.kunai = Math.max(0.32, (1.02 - kunaiLv * 0.11) * p.starCdrMult);
      const count = 2 + kunaiLv;
      const mult = getSkillStarMultiplier(session, 'kunai_volley');
      for (let i = 0; i < count; i++) {
        const spread = (i - (count - 1) / 2) * 0.14;
        const ang = aimAngle + spread;
        pushProjectileSafe(session, {
          x: p.x,
          y: p.y,
          vx: Math.cos(ang) * 455,
          vy: Math.sin(ang) * 455,
          radius: 6,
          dmg: Math.round(dmgInfo.amount * (0.74 + kunaiLv * 0.15) * mult),
          isCrit: dmgInfo.isCrit,
          isFireball: false,
          projKind: 'kunai',
          angle: ang,
          color: '#63e6be',
          life: 0.95,
          maxLife: 0.95,
          pierce: 2 + Math.floor(kunaiLv / 2),
          aoeRadius: 0,
          hitSet: new Set(),
        });
      }
    }
  }

  const bowLv = p.skills.bow_arrow || 0;
  if (bowLv > 0) {
    session.skillTimers.bow -= dt;
    if (session.skillTimers.bow <= 0) {
      session.skillTimers.bow = Math.max(0.38, (1.22 - bowLv * 0.13) * p.starCdrMult);
      const mult = getSkillStarMultiplier(session, 'bow_arrow');
      pushProjectileSafe(session, {
        x: p.x,
        y: p.y,
        vx: Math.cos(aimAngle) * 540,
        vy: Math.sin(aimAngle) * 540,
        radius: 7,
        dmg: Math.round(dmgInfo.amount * (1.25 + bowLv * 0.24) * mult),
        isCrit: true,
        isFireball: false,
        projKind: 'arrow',
        angle: aimAngle,
        color: '#a9e34b',
        life: 1.25,
        maxLife: 1.25,
        pierce: 4 + bowLv,
        aoeRadius: 0,
        hitSet: new Set(),
      });
    }
  }

  const bombLv = p.skills.bomb_toss || 0;
  if (bombLv > 0) {
    session.skillTimers.bomb -= dt;
    if (session.skillTimers.bomb <= 0) {
      session.skillTimers.bomb = Math.max(0.68, (1.8 - bombLv * 0.18) * p.starCdrMult);
      const mult = getSkillStarMultiplier(session, 'bomb_toss');
      const dist = 120 + Math.min(130, bombLv * 22);
      const tx = p.x + Math.cos(aimAngle) * dist;
      const ty = p.y + Math.sin(aimAngle) * dist;
      pushProjectileSafe(session, {
        x: p.x,
        y: p.y,
        vx: (tx - p.x) * 2.2,
        vy: (ty - p.y) * 2.2,
        radius: 9,
        dmg: Math.round(dmgInfo.amount * (1.55 + bombLv * 0.3) * mult),
        isCrit: dmgInfo.isCrit,
        isFireball: true,
        projKind: 'bomb',
        color: '#ff6b6b',
        life: 0.65,
        maxLife: 0.65,
        pierce: 99,
        aoeRadius: Math.round((74 + bombLv * 11) * p.starAoeMult),
        hitSet: new Set(),
      });
    }
  }

  // CHÙM LASER SIÊU QUANG (Up to 10 streams, each stream firing 10 laser bullet pulses!)
  const laserLv = p.skills.laser_stream_salvo || 0;
  if (laserLv > 0) {
    session.skillTimers.laserStream -= dt;
    if (session.skillTimers.laserStream <= 0) {
      session.skillTimers.laserStream = Math.max(0.95, (2.3 - laserLv * 0.11) * p.starCdrMult);
      const starTier = p.skillStars.laser_stream_salvo || 1;
      const mult = getSkillStarMultiplier(session, 'laser_stream_salvo');
      const numStreams = Math.min(10, Math.max(1, laserLv)); // Scaled up to 10 streams
      audioEngine.soundFX('laser');
      for (let sIdx = 0; sIdx < numStreams; sIdx++) {
        const streamSpread = numStreams > 1 ? (sIdx - (numStreams - 1) / 2) * 0.085 : 0;
        const ang = aimAngle + streamSpread;
        session.laserSalvoStreams.push({
          remainingPulses: 10, // Exactly 10 pulses per stream as requested!
          pulseTimer: 0.045,
          angle: ang,
          dmg: Math.round(dmgInfo.amount * (0.85 + laserLv * 0.16) * mult),
          pierce: 3 + Math.floor(laserLv / 3),
          color: starTier >= 4 ? '#ffffff' : '#00f0ff',
          glowColor: starTier >= 5 ? '#ffd43b' : starTier >= 3 ? '#339af0' : '#00f0ff',
          radius: 5 + (starTier >= 3 ? 1 : 0),
          starTier,
        });
      }
    }
  }

  // VÒNG CHÙY CHIẾN THẦN (Forged warhammers orbiting around vehicle, smashing mobs and destroying projectiles)
  const hammerShieldLv = p.skills.orbital_hammer_shield || 0;
  if (hammerShieldLv > 0) {
    session.orbitalHammerAngle += dt * (3.4 + hammerShieldLv * 0.22);
    const starTier = p.skillStars.orbital_hammer_shield || 1;
    const mult = getSkillStarMultiplier(session, 'orbital_hammer_shield');
    const hammerCount = Math.min(8, 2 + hammerShieldLv);
    const orbitR = 68 * p.starAoeMult;
    const hammerDmg = Math.round(dmgInfo.amount * (1.18 + hammerShieldLv * 0.22) * mult);

    session.skillTimers.orbitalHammer -= dt;
    if (session.skillTimers.orbitalHammer <= 0) {
      session.skillTimers.orbitalHammer = 0.11;
      for (let h = 0; h < hammerCount; h++) {
        const a = session.orbitalHammerAngle + (h * Math.PI * 2) / hammerCount;
        const hx = p.x + Math.cos(a) * orbitR;
        const hy = p.y + Math.sin(a) * orbitR;

        // Smash enemies
        for (const e of session.enemies) {
          if (e.hp > 0 && distSqWithin(e.x, e.y, hx, hy, 24 + e.radius)) {
            const ka = Math.atan2(e.y - p.y, e.x - p.x);
            e.x += Math.cos(ka) * (e.isBoss ? 4 : 16);
            e.y += Math.sin(ka) * (e.isBoss ? 4 : 16);
            damageEnemy(session, e, hammerDmg, dmgInfo.isCrit, cb);
            session.screenShake = Math.max(session.screenShake, 2);
          }
        }

        // Destroy enemy projectiles
        for (let ep = session.enemyProjectiles.length - 1; ep >= 0; ep--) {
          const proj = session.enemyProjectiles[ep];
          if (distSqWithin(proj.x, proj.y, hx, hy, 22 + proj.radius)) {
            const px = proj.x;
            const py = proj.y;
            swapPop(session.enemyProjectiles, ep);
            pushShockwaveSafe(session, {
              x: px,
              y: py,
              radius: 4,
              maxRadius: 18,
              life: 0.15,
              maxLife: 0.15,
              color: '#ffa94d',
              lineWidth: 2,
            });
          }
        }
      }
    }
  }

  // VÒNG KHIÊN LỬA THIÊU RỤI (Blazing magma fire ring incinerating mobs stepping inside)
  const flameShieldLv = p.skills.flame_shield_barrier || 0;
  if (flameShieldLv > 0) {
    session.skillTimers.flameShieldTick -= dt;
    if (session.skillTimers.flameShieldTick <= 0) {
      session.skillTimers.flameShieldTick = 0.15;
      const mult = getSkillStarMultiplier(session, 'flame_shield_barrier');
      const barrierR = 76 * p.starAoeMult;
      const barrierDmg = Math.round(dmgInfo.amount * (0.45 + flameShieldLv * 0.14) * mult);

      for (const e of session.enemies) {
        if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, barrierR + e.radius)) {
          e.poisonTimer = Math.max(e.poisonTimer, 1.5);
          e.poisonDps = Math.max(e.poisonDps, Math.round(barrierDmg * 0.65));
          damageEnemy(session, e, barrierDmg, false, cb);
          if (Math.random() < 0.35) {
            pushParticleSafe(session, {
              x: e.x + (Math.random() - 0.5) * 14,
              y: e.y + (Math.random() - 0.5) * 14,
              vx: (Math.random() - 0.5) * 35,
              vy: -35 - Math.random() * 35,
              size: 4,
              color: '#ff6b6b',
              life: 0.25,
              maxLife: 0.25,
            });
          }
        }
      }
    }
  }

  // === 50 KỸ NĂNG 5★+ & 20 KỸ NĂNG ABYSS SOVEREIGN ===
  const { levels: effectLevels, stars: effectStars } = getSkillEffectCache(session);

  // Orbiting War Maces / Crimson Scythes
  const orbitMaceLv = effectLevels.orbit_mace || 0;
  if (orbitMaceLv > 0) {
    session.maceOrbitAngle += dt * (4.1 + Math.min(3.0, orbitMaceLv * 0.18));
    session.skillTimers.maceTick -= dt;
    if (session.skillTimers.maceTick <= 0) {
      session.skillTimers.maceTick = 0.12;
      const maceCount = Math.min(12, 3 + Math.floor(orbitMaceLv / 2));
      const orbitR = 96 * p.starAoeMult;
      const st = effectStars.orbit_mace || 5;
      const maceDmg = Math.round(dmgInfo.amount * (1.25 + orbitMaceLv * 0.22) * (1 + (st - 1) * 0.25));
      for (let m = 0; m < maceCount; m++) {
        const a = session.maceOrbitAngle + (m * Math.PI * 2) / maceCount;
        const mx = p.x + Math.cos(a) * orbitR;
        const my = p.y + Math.sin(a) * orbitR;
        for (const e of session.enemies) {
          if (e.hp > 0 && distSqWithin(e.x, e.y, mx, my, 26 + e.radius)) {
            const ka = Math.atan2(e.y - p.y, e.x - p.x);
            e.x += Math.cos(ka) * (e.isBoss ? 3 : 16);
            e.y += Math.sin(ka) * (e.isBoss ? 3 : 16);
            damageEnemy(session, e, maceDmg, dmgInfo.isCrit, cb);
          }
        }
        for (let ep = session.enemyProjectiles.length - 1; ep >= 0; ep--) {
          if (distSqWithin(session.enemyProjectiles[ep].x, session.enemyProjectiles[ep].y, mx, my, 24)) {
            swapPop(session.enemyProjectiles, ep);
          }
        }
      }
    }
  }

  // Periodic High-Tier 5★+ Active Skill Salvo
  const hasHighTierSkill =
    (effectLevels.shockwave || 0) +
      (effectLevels.nuke || 0) +
      (effectLevels.multi_laser || 0) +
      (effectLevels.divine_shield || 0) +
      (effectLevels.sky_lightning || 0) +
      (effectLevels.meteor || 0) +
      (effectLevels.void_slash || 0) +
      (effectLevels.frost_spike || 0) +
      (effectLevels.flame_geyser || 0) >
    0;

  if (hasHighTierSkill) {
    session.skillTimers.highTierBurst -= dt;
    if (session.skillTimers.highTierBurst <= 0) {
      session.skillTimers.highTierBurst = Math.max(0.85, 2.05 * p.starCdrMult);
      const swLv = effectLevels.shockwave || 0;
      if (swLv > 0) {
        const rad = Math.round((150 + swLv * 12) * p.starAoeMult);
        const dmg = Math.round(dmgInfo.amount * (2.2 + swLv * 0.35));
        audioEngine.sonicWave();
        pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 14, maxRadius: rad, life: 0.35, maxLife: 0.35, color: '#ffe066', lineWidth: 6 });
        for (const e of session.enemies) {
          if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, rad + e.radius)) {
            const ka = Math.atan2(e.y - p.y, e.x - p.x);
            e.x += Math.cos(ka) * (e.isBoss ? 14 : 64);
            e.y += Math.sin(ka) * (e.isBoss ? 14 : 64);
            e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.25 : 0.9);
            damageEnemy(session, e, dmg, true, cb);
          }
        }
        for (let ep = session.enemyProjectiles.length - 1; ep >= 0; ep--) {
          if (distSqWithin(session.enemyProjectiles[ep].x, session.enemyProjectiles[ep].y, p.x, p.y, rad)) {
            swapPop(session.enemyProjectiles, ep);
          }
        }
      }

      const nukeLv = effectLevels.nuke || 0;
      if (nukeLv > 0 && Math.random() < 0.68) {
        const tx = p.x + Math.cos(aimAngle) * 185;
        const ty = p.y + Math.sin(aimAngle) * 185;
        audioEngine.heavyTierSkill(effectStars.nuke || 5);
        pushProjectileSafe(session, {
          x: p.x,
          y: p.y,
          vx: (tx - p.x) * 1.9,
          vy: (ty - p.y) * 1.9,
          radius: 15,
          dmg: Math.round(dmgInfo.amount * (4.8 + nukeLv * 0.85)),
          isCrit: true,
          isFireball: true,
          projKind: 'nuke',
          color: session.heroId === 'abyss_sovereign' ? '#ff1e3c' : '#ffd43b',
          glowColor: session.heroId === 'abyss_sovereign' ? '#9c36b5' : '#ff6b00',
          life: 0.6,
          maxLife: 0.6,
          pierce: 99,
          aoeRadius: Math.round((155 + nukeLv * 12) * p.starAoeMult),
          hitSet: new Set(),
        });
      }

      const mlLv = effectLevels.multi_laser || 0;
      if (mlLv > 0) {
        const beams = Math.min(14, 6 + Math.floor(mlLv / 2));
        audioEngine.soundFX('laser');
        for (let b = 0; b < beams; b++) {
          const ang = aimAngle + (b * Math.PI * 2) / beams;
          const dx = Math.cos(ang);
          const dy = Math.sin(ang);
          const len = 520;
          pushLaserBeamSafe(session, {
            x1: p.x,
            y1: p.y,
            x2: p.x + dx * len,
            y2: p.y + dy * len,
            width: 11,
            color: session.heroId === 'abyss_sovereign' ? '#ff2a4b' : '#00f0ff',
            life: 0.22,
            maxLife: 0.22,
          });
          for (const e of session.enemies) {
            if (e.hp <= 0) continue;
            const ex = e.x - p.x;
            const ey = e.y - p.y;
            const proj = ex * dx + ey * dy;
            if (proj >= 0 && proj <= len && Math.abs(ex * dy - ey * dx) <= 18 + e.radius) {
              damageEnemy(session, e, Math.round(dmgInfo.amount * (1.85 + mlLv * 0.25)), true, cb);
            }
          }
        }
      }

      const shieldLv = effectLevels.divine_shield || 0;
      if (shieldLv > 0 && p.shieldTimer <= 0 && Math.random() < 0.30) {
        p.shieldTimer = Math.min(1.6, 0.85 + shieldLv * 0.08);
        p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.05));
        pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 18, maxRadius: 72, life: 0.25, maxLife: 0.25, color: '#fff3bf', lineWidth: 4 });
      }

      const skyLv = effectLevels.sky_lightning || 0;
      if (skyLv > 0 && session.enemies.length > 0) {
        const strikes = Math.min(8, 3 + Math.floor(skyLv / 2));
        let struck = 0;
        const strikeDmg = Math.round(dmgInfo.amount * (2.4 + skyLv * 0.35));
        const col = session.heroId === 'abyss_sovereign' ? '#ff2a4b' : '#ffe066';
        for (const t of session.enemies) {
          if (t.hp <= 0) continue;
          pushSmitePillarSafe(session, {
            x: t.x,
            y: t.y,
            radius: 36,
            color: col,
            life: 0.26,
            maxLife: 0.26,
          });
          t.stunTimer = Math.max(t.stunTimer, t.isBoss ? 0.2 : 0.75);
          damageEnemy(session, t, strikeDmg, true, cb);
          if (++struck >= strikes) break;
        }
      }

      const metLv = effectLevels.meteor || 0;
      if (metLv > 0 && session.enemies.length > 0) {
        const count = Math.min(5, 2 + Math.floor(metLv / 3));
        const rad = Math.round(88 * p.starAoeMult);
        const metDmg = Math.round(dmgInfo.amount * (2.6 + metLv * 0.4));
        for (let m = 0; m < count; m++) {
          const target = session.enemies[Math.floor(Math.random() * session.enemies.length)];
          if (!target) continue;
          const rx = target.x + (Math.random() - 0.5) * 40;
          const ry = target.y + (Math.random() - 0.5) * 40;
          pushShockwaveSafe(session, { x: rx, y: ry, radius: 10, maxRadius: rad, life: 0.32, maxLife: 0.32, color: '#ff6b6b', lineWidth: 5 });
          for (const e of session.enemies) {
            if (e.hp > 0 && distSqWithin(e.x, e.y, rx, ry, rad + e.radius)) {
              damageEnemy(session, e, metDmg, true, cb);
            }
          }
        }
      }

      const vsLv = effectLevels.void_slash || 0;
      if (vsLv > 0) {
        const count = Math.min(10, 4 + Math.floor(vsLv / 2));
        for (let s = 0; s < count; s++) {
          const ang = aimAngle + (s * Math.PI * 2) / count;
          pushProjectileSafe(session, {
            x: p.x + Math.cos(ang) * 20,
            y: p.y + Math.sin(ang) * 20,
            vx: Math.cos(ang) * 480,
            vy: Math.sin(ang) * 480,
            radius: 22,
            dmg: Math.round(dmgInfo.amount * (2.1 + vsLv * 0.3)),
            isCrit: true,
            isFireball: false,
            projKind: session.heroId === 'abyss_sovereign' ? 'crimson_slash' : 'crescent_slash',
            angle: ang,
            color: session.heroId === 'abyss_sovereign' ? '#ff1e3c' : '#e599f7',
            glowColor: '#ffffff',
            life: 0.72,
            maxLife: 0.72,
            pierce: 99,
            aoeRadius: 24,
            hitSet: new Set(),
          });
        }
      }

      const fsLv = effectLevels.frost_spike || 0;
      if (fsLv > 0) {
        summonSpikeWallLine(
          session,
          p.x,
          p.y,
          aimAngle,
          Math.min(8, 4 + Math.floor(fsLv / 2)),
          Math.round(dmgInfo.amount * (2.0 + fsLv * 0.35)),
          effectStars.frost_spike || 5,
          session.heroId === 'abyss_sovereign' ? '#3a0611' : '#74c0fc',
          session.heroId === 'abyss_sovereign' ? '#ff2a4b' : '#ffffff'
        );
      }

      const fgLv = effectLevels.flame_geyser || 0;
      if (fgLv > 0 && session.enemies.length > 0) {
        const target = session.enemies[Math.floor(Math.random() * session.enemies.length)];
        if (target) {
          pushHazardZoneSafe(session, {
            x: target.x,
            y: target.y,
            radius: 78 * p.starAoeMult,
            life: 3.0,
            maxLife: 3.0,
            tickTimer: 0.15,
            dmg: Math.round(dmgInfo.amount * (0.95 + fgLv * 0.2)),
            kind: session.heroId === 'abyss_sovereign' ? 'player_abyss_pool' : 'player_fire',
            color: session.heroId === 'abyss_sovereign' ? '#ff2a4b' : '#ff6b6b',
          });
        }
      }
    }
  }

  // Abyss Sovereign Exclusive Beams & Dark Nova
  const abBeamLv = effectLevels.abyss_beam || 0;
  const darkNovaLv = effectLevels.dark_nova || 0;
  if (abBeamLv > 0 || darkNovaLv > 0) {
    session.skillTimers.abyssSkillTick -= dt;
    if (session.skillTimers.abyssSkillTick <= 0) {
      session.skillTimers.abyssSkillTick = Math.max(0.75, 1.55 * p.starCdrMult);
      if (abBeamLv > 0 && session.enemies.length > 0) {
        audioEngine.abyssCast();
        let top1: EnemyEntity | null = null;
        let top2: EnemyEntity | null = null;
        for (const e of session.enemies) {
          if (e.hp <= 0) continue;
          if (!top1 || e.hp > top1.hp) {
            top2 = top1;
            top1 = e;
          } else if (!top2 || e.hp > top2.hp) {
            top2 = e;
          }
        }
        const abDmgAmt = Math.round(dmgInfo.amount * (2.6 + abBeamLv * 0.5));
        if (top1) {
          pushLaserBeamSafe(session, { x1: p.x, y1: p.y, x2: top1.x, y2: top1.y, width: 14, color: '#ff1e3c', life: 0.24, maxLife: 0.24 });
          damageEnemy(session, top1, abDmgAmt, true, cb);
        }
        if (top2) {
          pushLaserBeamSafe(session, { x1: p.x, y1: p.y, x2: top2.x, y2: top2.y, width: 14, color: '#ff1e3c', life: 0.24, maxLife: 0.24 });
          damageEnemy(session, top2, abDmgAmt, true, cb);
        }
      }
      if (darkNovaLv > 0) {
        const novaRad = Math.round((130 + darkNovaLv * 12) * p.starAoeMult);
        pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 14, maxRadius: novaRad, life: 0.34, maxLife: 0.34, color: '#9c36b5', lineWidth: 5 });
        const novaDmg = Math.round(dmgInfo.amount * (2.1 + darkNovaLv * 0.42));
        for (const e of session.enemies) {
          if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, novaRad + e.radius)) {
            e.slowTimer = Math.max(e.slowTimer, 2.0);
            damageEnemy(session, e, novaDmg, true, cb);
          }
        }
      }
    }
  }

  // 10★ VÒNG TRÒN KỲ BÍ (Mystic Circle rotating aura destroying bullets + smiting nearby mobs)
  if (p.hasMysticCircle) {
    session.mysticCircleAngle += dt * 1.9;
    session.skillTimers.mysticTick -= dt;
    if (session.skillTimers.mysticTick <= 0) {
      session.skillTimers.mysticTick = 0.42;
      const mysticR = 112 * p.starAoeMult;
      const mysticDmg = Math.round(dmgInfo.amount * 2.25);
      for (let ep = session.enemyProjectiles.length - 1; ep >= 0; ep--) {
        if (distSqWithin(session.enemyProjectiles[ep].x, session.enemyProjectiles[ep].y, p.x, p.y, mysticR)) {
          swapPop(session.enemyProjectiles, ep);
        }
      }
      for (const e of session.enemies) {
        if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, mysticR + e.radius + 32)) {
          damageEnemy(session, e, mysticDmg, true, cb);
        }
      }
      // Shoot 4 mystic runes outward
      for (let r = 0; r < 4; r++) {
        const a = session.mysticCircleAngle + (r * Math.PI) / 2;
        pushProjectileSafe(session, {
          x: p.x + Math.cos(a) * 52,
          y: p.y + Math.sin(a) * 52,
          vx: Math.cos(a) * 520,
          vy: Math.sin(a) * 520,
          radius: 8,
          dmg: Math.round(dmgInfo.amount * 1.9),
          isCrit: true,
          isFireball: false,
          projKind: 'arcane_orb',
          color: '#ffe066',
          glowColor: '#cc5de8',
          life: 0.9,
          maxLife: 0.9,
          pierce: 6,
          aoeRadius: 34,
          hitSet: new Set(),
        });
      }
    }
  }
}

function updateLaserSalvoStreams(session: GameSession, dt: number) {
  for (let i = session.laserSalvoStreams.length - 1; i >= 0; i--) {
    const st = session.laserSalvoStreams[i];
    st.pulseTimer -= dt;
    if (st.pulseTimer <= 0) {
      st.pulseTimer = 0.045;
      st.remainingPulses -= 1;
      const p = session.player;
      pushProjectileSafe(session, {
        x: p.x,
        y: p.y,
        vx: Math.cos(st.angle) * 650,
        vy: Math.sin(st.angle) * 650,
        radius: st.radius,
        dmg: st.dmg,
        isCrit: false,
        isFireball: false,
        projKind: 'laser_bullet',
        angle: st.angle,
        color: st.color,
        glowColor: st.glowColor,
        starTier: st.starTier,
        life: 1.15,
        maxLife: 1.15,
        pierce: st.pierce,
        aoeRadius: 0,
        hitSet: new Set(),
      });
      if (st.remainingPulses <= 0) {
        swapPop(session.laserSalvoStreams, i);
      }
    }
  }
}

function updateFireDragons(session: GameSession, dt: number, cb: EngineCallbacks) {
  const p = session.player;
  const dragonLv = p.skills.summon_fire_dragon || 0;
  if (dragonLv <= 0 || session.fireDragons.length === 0) return;

  const starTier = p.skillStars.summon_fire_dragon || 1;
  const mult = getSkillStarMultiplier(session, 'summon_fire_dragon');
  const dmg = Math.round(p.baseDmg * (1.35 + dragonLv * 0.28) * mult);

  for (let i = 0; i < session.fireDragons.length; i++) {
    const dragon = session.fireDragons[i];
    dragon.orbitAngle += dt * 2.2;
    dragon.wingPhase += dt * 8.5;

    const targetX = p.x + Math.cos(dragon.orbitAngle) * (54 + i * 14);
    const targetY = p.y + Math.sin(dragon.orbitAngle) * (54 + i * 14);
    dragon.x += (targetX - dragon.x) * Math.min(1, dt * 6);
    dragon.y += (targetY - dragon.y) * Math.min(1, dt * 6);

    dragon.breatheTimer -= dt;
    if (dragon.breatheTimer <= 0) {
      dragon.breatheTimer = Math.max(0.65, 1.5 - dragonLv * 0.14);
      let nearestE: EnemyEntity | null = null;
      let minD2 = 440 * 440;
      for (const e of session.enemies) {
        if (!e || e.hp <= 0) continue;
        const d2 = (e.x - dragon.x) ** 2 + (e.y - dragon.y) ** 2;
        if (d2 < minD2) {
          minD2 = d2;
          nearestE = e;
        }
      }
      const aimAng = nearestE ? Math.atan2(nearestE.y - dragon.y, nearestE.x - dragon.x) : dragon.orbitAngle;
      dragon.facingX = Math.cos(aimAng) >= 0 ? 1 : -1;
      audioEngine.soundFX('dragon_roar');
      for (let f = -1; f <= 1; f++) {
        const fa = aimAng + f * 0.16;
        pushProjectileSafe(session, {
          x: dragon.x,
          y: dragon.y,
          vx: Math.cos(fa) * 360,
          vy: Math.sin(fa) * 360,
          radius: 9,
          dmg,
          isCrit: true,
          isFireball: true,
          leavesFirePool: true,
          projKind: 'fire_breath',
          angle: fa,
          color: '#ff4d4f',
          glowColor: '#ffa94d',
          starTier,
          life: 0.95,
          maxLife: 0.95,
          pierce: 3,
          aoeRadius: 36,
          hitSet: new Set(),
        });
      }
    }
  }
}

function updateCuteChicks(session: GameSession, dt: number, cb: EngineCallbacks) {
  const p = session.player;
  const chickLv = p.skills.cute_chick || 0;
  if (chickLv <= 0 || session.cuteChicks.length === 0) return;

  for (let i = 0; i < session.cuteChicks.length; i++) {
    const chick = session.cuteChicks[i];
    chick.orbitAngle += dt * 2.3;
    chick.wingPhase += dt * 20;

    let target: EnemyEntity | null = null;
    let minD2 = 260 * 260;
    for (const e of session.enemies) {
      if (!e || e.hp <= 0) continue;
      const d2 = (e.x - chick.x) ** 2 + (e.y - chick.y) ** 2;
      if (d2 < minD2) {
        minD2 = d2;
        target = e;
      }
    }

    let goalX = p.x + Math.cos(chick.orbitAngle) * (40 + i * 8);
    let goalY = p.y + Math.sin(chick.orbitAngle) * (40 + i * 8);
    if (target) {
      const angToE = Math.atan2(target.y - chick.y, target.x - chick.x);
      goalX = target.x - Math.cos(angToE) * 22;
      goalY = target.y - Math.sin(angToE) * 22;
    }

    chick.facingX = goalX >= chick.x ? 1 : -1;
    chick.x += (goalX - chick.x) * Math.min(1, dt * 8);
    chick.y += (goalY - chick.y) * Math.min(1, dt * 8);

    if (chick.fanActiveTimer > 0) chick.fanActiveTimer = Math.max(0, chick.fanActiveTimer - dt);
    chick.fanTimer -= dt;

    if (chick.fanTimer <= 0) {
      chick.fanTimer = Math.max(0.45, 1.15 - chickLv * 0.12);
      const fanRange = 70 + chickLv * 10;
      let fannedAny = false;

      for (const e of session.enemies) {
        if (!e || e.hp <= 0) continue;
        if (distSqWithin(e.x, e.y, chick.x, chick.y, fanRange + e.radius)) {
          fannedAny = true;
          const pushAng = Math.atan2(e.y - chick.y, e.x - chick.x);
          e.x += Math.cos(pushAng) * 58;
          e.y += Math.sin(pushAng) * 58 - 14;
          const killDmg = e.isBoss ? Math.round(e.maxHp * 0.14 + chickLv * 45) : e.hp + 999;
          damageEnemy(session, e, killDmg, true, cb);
          pushFloatingTextSafe(session, {
            x: e.x,
            y: e.y - e.radius - 14,
            text: '🐥 QUẠT BAY!',
            color: '#ffdeeb',
            life: 0.65,
          });
        }
      }

      if (fannedAny) {
        chick.fanActiveTimer = 0.3;
        audioEngine.pickupExp();
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI * 2) / 8;
          pushParticleSafe(session, {
            x: chick.x + Math.cos(a) * 18,
            y: chick.y + Math.sin(a) * 18,
            vx: Math.cos(a) * 130,
            vy: Math.sin(a) * 130 - 15,
            size: 4,
            color: k % 2 === 0 ? '#ffdeeb' : '#99e9f2',
            life: 0.32,
            maxLife: 0.32,
          });
        }
      }
    }
  }
}

function updateNewSkillsAndArsenal(
  session: GameSession,
  persist: PersistentState,
  dt: number,
  cb: EngineCallbacks,
  input?: InputState
) {
  const p = session.player;
  const dmgInfo = getCurrentDamage(session, persist);
  const aimAngle = getAimAngle(session, input, 540);

  const orbitTicks = getOrbitHitTicks(session);

  // === 10 CHIÊU MỚI KHI LÊN LEVEL ===
  // 1) Vòng Cầu Lửa Hộ Thân (Continuous Orbiting Fireballs)
  const infernoLv = p.skills.s_inferno_ring || 0;
  if (infernoLv > 0) {
    session.infernoRingAngle += dt * (3.6 + infernoLv * 0.25);
    orbitTicks.infernoRing -= dt;
    if (orbitTicks.infernoRing <= 0) {
      orbitTicks.infernoRing = 0.09;
      const orbCount = Math.min(8, 3 + Math.floor(infernoLv / 2));
      const ringR = 84 * p.starAoeMult;
      const infDmg = Math.round(dmgInfo.amount * (1.2 + infernoLv * 0.25));
      for (let i = 0; i < orbCount; i++) {
        const a = session.infernoRingAngle + (i * Math.PI * 2) / orbCount;
        const fx = p.x + Math.cos(a) * ringR;
        const fy = p.y + Math.sin(a) * ringR;
        for (const e of session.enemies) {
          if (e.hp > 0 && e.hitFlash <= 0 && distSqWithin(e.x, e.y, fx, fy, 22 + e.radius)) {
            damageEnemy(session, e, infDmg, dmgInfo.isCrit, cb);
            if (Math.random() < 0.22) {
              pushShockwaveSafe(session, { x: fx, y: fy, radius: 8, maxRadius: 48, life: 0.22, maxLife: 0.22, color: '#ff6b6b', lineWidth: 3 });
            }
          }
        }
      }
    }
  }

  // 2) Vệ Tinh Pháo Hạm (Orbiting Combat Satellite)
  const satLv = p.skills.s_orbital_satellite || 0;
  if (satLv > 0) {
    session.satelliteAngle += dt * 2.1;
  }

  // 10) Phượng Hoàng Lửa Bất Diệt - Emergency Rebirth when HP < 35%
  const phoenixLv = p.skills.s_phoenix_rebirth || 0;
  if (session.skillTimers.phoenixCd > 0) {
    session.skillTimers.phoenixCd = Math.max(0, session.skillTimers.phoenixCd - dt);
  }
  if (phoenixLv > 0 && p.hp > 0 && p.hp < p.maxHp * 0.35 && session.skillTimers.phoenixCd <= 0) {
    session.skillTimers.phoenixCd = 24;
    const healAmt = Math.round(p.maxHp * 0.35);
    p.hp = Math.min(p.maxHp, p.hp + healAmt);
    p.invulnTimer = Math.max(p.invulnTimer, 1.5);
    audioEngine.nukeBlast();
    pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 18, maxRadius: 240, life: 0.45, maxLife: 0.45, color: '#ff922b', lineWidth: 6 });
    pushFloatingTextSafe(session, { x: p.x, y: p.y - 34, text: `🔥 PHƯỢNG HOÀNG TÁI SINH (+${healAmt} HP)!`, color: '#ffd43b', life: 1.2, big: true });
    const phDmg = Math.round(dmgInfo.amount * (4.5 + phoenixLv * 0.7));
    for (const e of session.enemies) {
      if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, 240 + e.radius)) {
        damageEnemy(session, e, phDmg, true, cb);
      }
    }
  }

  // Periodic Triggers for the 10 New Skills
  const hasAnyNewSkill =
    (p.skills.s_phantom_boomerang || 0) +
      satLv +
      (p.skills.s_thunder_totem || 0) +
      (p.skills.s_gravity_well || 0) +
      (p.skills.s_ricochet_discs || 0) +
      (p.skills.s_chrono_field || 0) +
      (p.skills.s_acid_rain_storm || 0) +
      (p.skills.s_railgun_turret || 0) +
      phoenixLv >
    0;

  if (hasAnyNewSkill) {
    session.skillTimers.newSkillTick -= dt;
    if (session.skillTimers.newSkillTick <= 0) {
      session.skillTimers.newSkillTick = Math.max(0.65, 1.35 * p.starCdrMult);

      // Lưỡi Hái Hồi Mã (Boomerang Scythe)
      const boomLv = p.skills.s_phantom_boomerang || 0;
      if (boomLv > 0) {
        const count = Math.min(5, 1 + Math.floor(boomLv / 2));
        for (let b = 0; b < count; b++) {
          const a = aimAngle + (b - (count - 1) / 2) * 0.35;
          pushProjectileSafe(session, {
            x: p.x + Math.cos(a) * 20,
            y: p.y + Math.sin(a) * 20,
            vx: Math.cos(a) * 470,
            vy: Math.sin(a) * 470,
            radius: 16,
            dmg: Math.round(dmgInfo.amount * (2.1 + boomLv * 0.38) * getSkillStarMultiplier(session, 's_phantom_boomerang')),
            isCrit: true,
            isFireball: false,
            projKind: 'boomerang_scythe',
            angle: a,
            spin: 0,
            color: '#e599f7',
            glowColor: '#ae3ec9',
            starTier: p.skillStars.s_phantom_boomerang || 1,
            life: 1.5,
            maxLife: 1.5,
            pierce: 99,
            aoeRadius: 0,
            boomerangReturn: true,
            hitSet: new Set(),
          });
        }
      }

      // Vệ Tinh Pháo Hạm (Homing Plasma Salvo from Satellite)
      if (satLv > 0) {
        const sx = p.x + Math.cos(session.satelliteAngle) * 42;
        const sy = p.y + Math.sin(session.satelliteAngle) * 42 - 22;
        const bolts = Math.min(4, 1 + Math.floor(satLv / 2));
        for (let i = 0; i < bolts; i++) {
          const a = aimAngle + (i - (bolts - 1) / 2) * 0.25;
          pushProjectileSafe(session, {
            x: sx,
            y: sy,
            vx: Math.cos(a) * 440,
            vy: Math.sin(a) * 440,
            radius: 8,
            dmg: Math.round(dmgInfo.amount * (1.85 + satLv * 0.32) * getSkillStarMultiplier(session, 's_orbital_satellite')),
            isCrit: true,
            isFireball: false,
            projKind: 'arcane_orb',
            isHoming: true,
            color: '#3bc9db',
            glowColor: '#ffffff',
            life: 1.35,
            maxLife: 1.35,
            pierce: 2,
            aoeRadius: 30,
            hitSet: new Set(),
          });
        }
      }

      // Trụ Sét Thiên Lôi (7-Target Chain Arc + Stun)
      const thundLv = p.skills.s_thunder_totem || 0;
      if (thundLv > 0 && session.enemies.length > 0) {
        const maxChain = Math.min(10, 5 + Math.floor(thundLv / 2));
        let prevX = p.x;
        let prevY = p.y;
        const hitList = new Set<EnemyEntity>();
        const thundDmg = Math.round(dmgInfo.amount * (2.0 + thundLv * 0.36) * getSkillStarMultiplier(session, 's_thunder_totem'));
        for (let c = 0; c < maxChain; c++) {
          let nextE: EnemyEntity | null = null;
          let minD2 = 360 * 360;
          for (const e of session.enemies) {
            if (e.hp <= 0 || hitList.has(e)) continue;
            const dx = e.x - prevX;
            const dy = e.y - prevY;
            const d2 = dx * dx + dy * dy;
            if (d2 < minD2) {
              minD2 = d2;
              nextE = e;
            }
          }
          if (!nextE) break;
          hitList.add(nextE);
          pushLightningArcSafe(session, { x1: prevX, y1: prevY, x2: nextE.x, y2: nextE.y, life: 0.24, color: '#ffe066' });
          nextE.stunTimer = Math.max(nextE.stunTimer, nextE.isBoss ? 0.22 : 0.75);
          damageEnemy(session, nextE, thundDmg, true, cb);
          prevX = nextE.x;
          prevY = nextE.y;
        }
      }

      // Giếng Trọng Lực Hư Không (Gravity Well)
      const gravLv = p.skills.s_gravity_well || 0;
      if (gravLv > 0 && session.enemies.length > 0 && Math.random() < 0.65) {
        const target = session.enemies[Math.floor(Math.random() * session.enemies.length)];
        if (target) {
          pushHazardZoneSafe(session, {
            x: target.x,
            y: target.y,
            radius: Math.round((85 + gravLv * 8) * p.starAoeMult),
            life: 2.3,
            maxLife: 2.3,
            tickTimer: 0.25,
            dmg: Math.round(dmgInfo.amount * (1.25 + gravLv * 0.25) * getSkillStarMultiplier(session, 's_gravity_well')),
            kind: 'player_singularity',
            color: '#9775fa',
          });
        }
      }

      // Đĩa Cưa Nảy Liên Hoàn (Ricochet Saw Discs)
      const discLv = p.skills.s_ricochet_discs || 0;
      if (discLv > 0) {
        const discs = Math.min(4, 1 + Math.floor(discLv / 3));
        for (let d = 0; d < discs; d++) {
          const a = aimAngle + (d - (discs - 1) / 2) * 0.22;
          pushProjectileSafe(session, {
            x: p.x + Math.cos(a) * 18,
            y: p.y + Math.sin(a) * 18,
            vx: Math.cos(a) * 520,
            vy: Math.sin(a) * 520,
            radius: 12,
            dmg: Math.round(dmgInfo.amount * (1.95 + discLv * 0.3) * getSkillStarMultiplier(session, 's_ricochet_discs')),
            isCrit: true,
            isFireball: false,
            projKind: 'saw_disc',
            angle: a,
            spin: 0,
            color: '#ffa94d',
            glowColor: '#ffe066',
            life: 1.75,
            maxLife: 1.75,
            pierce: 8 + discLv,
            ricochetLeft: 5 + discLv,
            aoeRadius: 0,
            hitSet: new Set(),
          });
        }
      }

      // Trường Ngưng Đọng Thời Gian (Chrono Field)
      const chronoLv = p.skills.s_chrono_field || 0;
      if (chronoLv > 0 && Math.random() < 0.55) {
        pushHazardZoneSafe(session, {
          x: p.x,
          y: p.y,
          radius: Math.round((135 + chronoLv * 12) * p.starAoeMult),
          life: 3.2,
          maxLife: 3.2,
          tickTimer: 0.25,
          dmg: Math.round(dmgInfo.amount * (0.65 + chronoLv * 0.12)),
          kind: 'player_chrono_field',
          color: '#74c0fc',
        });
      }

      // Cơn Mưa Axit Ăn Mòn (Acid Rain Melting Boss Armor)
      const acidLv = p.skills.s_acid_rain_storm || 0;
      if (acidLv > 0 && session.enemies.length > 0) {
        const target = session.enemies.find((e) => e.isBoss && e.hp > 0) || session.enemies[Math.floor(Math.random() * session.enemies.length)];
        if (target) {
          pushHazardZoneSafe(session, {
            x: target.x + (Math.random() - 0.5) * 36,
            y: target.y + (Math.random() - 0.5) * 36,
            radius: Math.round((86 + acidLv * 8) * p.starAoeMult),
            life: 3.4,
            maxLife: 3.4,
            tickTimer: 0.2,
            dmg: Math.round(dmgInfo.amount * (1.2 + acidLv * 0.24) * getSkillStarMultiplier(session, 's_acid_rain_storm')),
            kind: 'player_acid_pool',
            color: '#69db7c',
          });
        }
      }

      // Pháo Tự Hành Railgun (Auto-targeting Heavy Railgun Turret)
      const railTurretLv = p.skills.s_railgun_turret || 0;
      if (railTurretLv > 0 && session.enemies.length > 0) {
        const target = findHighestHpEnemy(session.enemies);
        if (target) {
          const rAng = Math.atan2(target.y - p.y, target.x - p.x);
          const dx = Math.cos(rAng);
          const dy = Math.sin(rAng);
          const len = 680;
          audioEngine.soundFX('laser');
          pushLaserBeamSafe(session, {
            x1: p.x,
            y1: p.y - 10,
            x2: p.x + dx * len,
            y2: p.y - 10 + dy * len,
            width: 15,
            color: '#22b8cf',
            life: 0.22,
            maxLife: 0.22,
          });
          const railDmg = Math.round(dmgInfo.amount * (3.2 + railTurretLv * 0.5) * getSkillStarMultiplier(session, 's_railgun_turret'));
          for (const e of session.enemies) {
            if (e.hp <= 0) continue;
            const ex = e.x - p.x;
            const ey = e.y - p.y;
            const proj = ex * dx + ey * dy;
            if (proj >= 0 && proj <= len && Math.abs(ex * dy - ey * dx) <= 20 + e.radius) {
              damageEnemy(session, e, railDmg, true, cb);
            }
          }
        }
      }

      // Phượng Hoàng Lửa Bất Diệt (Fire Phoenix Barrage)
      if (phoenixLv > 0) {
        pushProjectileSafe(session, {
          x: p.x + Math.cos(aimAngle) * 20,
          y: p.y + Math.sin(aimAngle) * 20,
          vx: Math.cos(aimAngle) * 510,
          vy: Math.sin(aimAngle) * 510,
          radius: 18,
          dmg: Math.round(dmgInfo.amount * (2.6 + phoenixLv * 0.45) * getSkillStarMultiplier(session, 's_phoenix_rebirth')),
          isCrit: true,
          isFireball: true,
          leavesFirePool: true,
          projKind: 'phoenix_flame',
          angle: aimAngle,
          color: '#ff922b',
          glowColor: '#ffd43b',
          life: 1.25,
          maxLife: 1.25,
          pierce: 12,
          aoeRadius: 48,
          hitSet: new Set(),
        });
      }
    }
  }

  // === 20 NÂNG CẤP VŨ KHÍ & HỎA LỰC TRÊN NGƯỜI 10 SAO (w10_*) ===
  // Continuous Orbiting Thập Tự Liềm Tử Thần (w10_abyss_reaper_array)
  const w10ReaperLv = p.skills.w10_abyss_reaper_array || 0;
  if (w10ReaperLv > 0) {
    orbitTicks.reaperArray -= dt;
    if (orbitTicks.reaperArray <= 0) {
      orbitTicks.reaperArray = 0.09;
      const reaperR = 114 * p.starAoeMult;
      const reaperDmg = Math.round(dmgInfo.amount * (2.2 + w10ReaperLv * 0.45));
      for (let r = 0; r < 6; r++) {
        const a = session.elapsed * 5.2 + (r * Math.PI * 2) / 6;
        const rx = p.x + Math.cos(a) * reaperR;
        const ry = p.y + Math.sin(a) * reaperR;
        for (const e of session.enemies) {
          if (e.hp > 0 && e.hitFlash <= 0 && distSqWithin(e.x, e.y, rx, ry, 28 + e.radius)) {
            damageEnemy(session, e, reaperDmg, true, cb);
          }
        }
        for (let ep = session.enemyProjectiles.length - 1; ep >= 0; ep--) {
          if (distSqWithin(session.enemyProjectiles[ep].x, session.enemyProjectiles[ep].y, rx, ry, 26)) {
            swapPop(session.enemyProjectiles, ep);
          }
        }
      }
    }
  }

  // Periodic Salvo for Mounted 10★ Arsenal Weapons
  const w10Total =
    (p.skills.w10_twin_vulcan_turret || 0) +
    (p.skills.w10_shoulder_missile_pod || 0) +
    (p.skills.w10_dorsal_railgun || 0) +
    (p.skills.w10_wing_flamethrowers || 0) +
    (p.skills.w10_orbital_plasma_cannon || 0) +
    (p.skills.w10_quad_shotgun_wings || 0) +
    (p.skills.w10_prism_laser_crown || 0) +
    (p.skills.w10_tesla_coil_backpack || 0) +
    (p.skills.w10_cryo_blizzard_cannon || 0) +
    (p.skills.w10_blade_launcher_rack || 0) +
    (p.skills.w10_antimatter_mortar || 0) +
    (p.skills.w10_gatling_halo || 0) +
    (p.skills.w10_inferno_tailpipe || 0) +
    (p.skills.w10_hyper_sniper_rig || 0) +
    (p.skills.w10_cluster_bomb_bay || 0) +
    (p.skills.w10_dragon_breath_turret || 0);

  if (w10Total > 0) {
    session.skillTimers.w10ArsenalTick -= dt;
    if (session.skillTimers.w10ArsenalTick <= 0) {
      const omegaBoost = (p.skills.w10_omega_arsenal_link || 0) > 0 ? 0.5 : 1.0;
      session.skillTimers.w10ArsenalTick = Math.max(0.32, 0.78 * omegaBoost * p.starCdrMult);

      // 1. Súng Máy 6 Nòng Gắn Vai
      const vulcanLv = p.skills.w10_twin_vulcan_turret || 0;
      if (vulcanLv > 0) {
        for (const side of [-1, 1]) {
          const sx = p.x + Math.cos(aimAngle + Math.PI / 2) * (18 * side);
          const sy = p.y + Math.sin(aimAngle + Math.PI / 2) * (18 * side);
          for (let b = 0; b < 3; b++) {
            const ang = aimAngle + (b - 1) * 0.08;
            pushProjectileSafe(session, {
              x: sx,
              y: sy,
              vx: Math.cos(ang) * 640,
              vy: Math.sin(ang) * 640,
              radius: 6,
              dmg: Math.round(dmgInfo.amount * (1.25 + vulcanLv * 0.25)),
              isCrit: dmgInfo.isCrit,
              isFireball: false,
              projKind: 'bullet',
              angle: ang,
              color: '#ffd43b',
              glowColor: '#ff922b',
              starTier: 10,
              life: 0.9,
              maxLife: 0.9,
              pierce: 3,
              aoeRadius: 0,
              hitSet: new Set(),
            });
          }
        }
      }

      // 2. Giàn Tên Lửa Đeo Lưng (6 Homing Missiles)
      const misLv = p.skills.w10_shoulder_missile_pod || 0;
      if (misLv > 0) {
        for (let m = 0; m < 6; m++) {
          const ang = aimAngle + (m - 2.5) * 0.28;
          pushProjectileSafe(session, {
            x: p.x,
            y: p.y - 12,
            vx: Math.cos(ang) * 380,
            vy: Math.sin(ang) * 380,
            radius: 9,
            dmg: Math.round(dmgInfo.amount * (2.2 + misLv * 0.45)),
            isCrit: true,
            isFireball: true,
            projKind: 'homing_rocket',
            isHoming: true,
            angle: ang,
            color: '#ff6b6b',
            glowColor: '#ffd43b',
            starTier: 10,
            life: 1.7,
            maxLife: 1.7,
            pierce: 1,
            aoeRadius: 58,
            hitSet: new Set(),
          });
        }
      }

      // 3. Siêu Pháo Railgun Đeo Vai
      const dRailLv = p.skills.w10_dorsal_railgun || 0;
      if (dRailLv > 0) {
        const dx = Math.cos(aimAngle);
        const dy = Math.sin(aimAngle);
        const len = 760;
        pushLaserBeamSafe(session, {
          x1: p.x,
          y1: p.y - 14,
          x2: p.x + dx * len,
          y2: p.y - 14 + dy * len,
          width: 18,
          color: '#00f0ff',
          life: 0.24,
          maxLife: 0.24,
        });
        const dRailDmg = Math.round(dmgInfo.amount * (3.6 + dRailLv * 0.6));
        for (const e of session.enemies) {
          if (e.hp <= 0) continue;
          const ex = e.x - p.x;
          const ey = e.y - p.y;
          const proj = ex * dx + ey * dy;
          if (proj >= 0 && proj <= len && Math.abs(ex * dy - ey * dx) <= 24 + e.radius) {
            damageEnemy(session, e, dRailDmg, true, cb);
          }
        }
      }

      // 4. Đôi Cánh Phun Lửa Kép
      const wingFlameLv = p.skills.w10_wing_flamethrowers || 0;
      if (wingFlameLv > 0) {
        for (const side of [-1, 1]) {
          for (let f = -1; f <= 1; f++) {
            const ang = aimAngle + side * (Math.PI / 2) + f * 0.18;
            pushProjectileSafe(session, {
              x: p.x + Math.cos(ang) * 18,
              y: p.y + Math.sin(ang) * 18,
              vx: Math.cos(ang) * 380,
              vy: Math.sin(ang) * 380,
              radius: 10,
              dmg: Math.round(dmgInfo.amount * (1.7 + wingFlameLv * 0.35)),
              isCrit: true,
              isFireball: true,
              leavesFirePool: true,
              projKind: 'fire_breath',
              angle: ang,
              color: '#ff922b',
              glowColor: '#ffd43b',
              life: 0.65,
              maxLife: 0.65,
              pierce: 4,
              aoeRadius: 34,
              hitSet: new Set(),
            });
          }
        }
      }

      // 5. Pháo Plasma Hạt Nhân
      const orbPlasmaLv = p.skills.w10_orbital_plasma_cannon || 0;
      if (orbPlasmaLv > 0) {
        pushProjectileSafe(session, {
          x: p.x + Math.cos(aimAngle) * 20,
          y: p.y + Math.sin(aimAngle) * 20,
          vx: Math.cos(aimAngle) * 420,
          vy: Math.sin(aimAngle) * 420,
          radius: 14,
          dmg: Math.round(dmgInfo.amount * (3.4 + orbPlasmaLv * 0.55)),
          isCrit: true,
          isFireball: false,
          projKind: 'plasma_singularity',
          isSingularity: true,
          color: '#cc5de8',
          glowColor: '#ffffff',
          starTier: 10,
          life: 1.15,
          maxLife: 1.15,
          pierce: 4,
          aoeRadius: 72,
          hitSet: new Set(),
        });
      }

      // 6. Tứ Nòng Hoa Cải Gắn Thân
      const quadShotLv = p.skills.w10_quad_shotgun_wings || 0;
      if (quadShotLv > 0) {
        for (let s = 0; s < 10; s++) {
          const ang = aimAngle + (s - 4.5) * 0.11;
          pushProjectileSafe(session, {
            x: p.x + Math.cos(ang) * 18,
            y: p.y + Math.sin(ang) * 18,
            vx: Math.cos(ang) * 520,
            vy: Math.sin(ang) * 520,
            radius: 7,
            dmg: Math.round(dmgInfo.amount * (1.35 + quadShotLv * 0.28)),
            isCrit: true,
            isFireball: false,
            projKind: 'bullet',
            knockback: 45,
            color: '#ffa94d',
            glowColor: '#ffffff',
            starTier: 10,
            life: 0.55,
            maxLife: 0.55,
            pierce: 3,
            aoeRadius: 0,
            hitSet: new Set(),
          });
        }
      }

      // 7. Vương Miện Laser 16 Tia
      const prismLv = p.skills.w10_prism_laser_crown || 0;
      if (prismLv > 0) {
        for (let i = 0; i < 16; i++) {
          const ang = session.elapsed * 0.8 + (i * Math.PI * 2) / 16;
          pushProjectileSafe(session, {
            x: p.x,
            y: p.y - 12,
            vx: Math.cos(ang) * 620,
            vy: Math.sin(ang) * 620,
            radius: 7,
            dmg: Math.round(dmgInfo.amount * (1.65 + prismLv * 0.3)),
            isCrit: true,
            isFireball: false,
            projKind: 'laser_bullet',
            angle: ang,
            color: '#66d9e8',
            glowColor: '#ffffff',
            starTier: 10,
            life: 0.85,
            maxLife: 0.85,
            pierce: 6,
            aoeRadius: 0,
            hitSet: new Set(),
          });
        }
      }

      // 8. Lò Sét Cao Áp Đeo Lưng (10 Chain Bolts)
      const teslaLv = p.skills.w10_tesla_coil_backpack || 0;
      if (teslaLv > 0 && session.enemies.length > 0) {
        let hitCount = 0;
        const tDmg = Math.round(dmgInfo.amount * (1.95 + teslaLv * 0.35));
        for (const t of session.enemies) {
          if (t.hp <= 0 || !distSqWithin(t.x, t.y, p.x, p.y, 460)) continue;
          pushLightningArcSafe(session, { x1: p.x, y1: p.y - 10, x2: t.x, y2: t.y, life: 0.2, color: '#9775fa' });
          t.stunTimer = Math.max(t.stunTimer, t.isBoss ? 0.15 : 0.6);
          damageEnemy(session, t, tDmg, true, cb);
          if (++hitCount >= 10) break;
        }
      }

      // 9. Pháo Bão Tuyết Gắn Nóc
      const cryoLv = p.skills.w10_cryo_blizzard_cannon || 0;
      if (cryoLv > 0) {
        for (let c = 0; c < 7; c++) {
          const ang = aimAngle + (c - 3) * 0.16;
          pushProjectileSafe(session, {
            x: p.x,
            y: p.y - 12,
            vx: Math.cos(ang) * 510,
            vy: Math.sin(ang) * 510,
            radius: 9,
            dmg: Math.round(dmgInfo.amount * (1.85 + cryoLv * 0.32)),
            isCrit: true,
            isFireball: false,
            appliesFrost: true,
            projKind: 'cryo_shard',
            angle: ang,
            color: '#ffffff',
            glowColor: '#74c0fc',
            starTier: 10,
            life: 1.0,
            maxLife: 1.0,
            pierce: 5,
            aoeRadius: 32,
            hitSet: new Set(),
          });
        }
      }

      // 10. Giá Phóng Đại Đao Xuyên
      const bladeRackLv = p.skills.w10_blade_launcher_rack || 0;
      if (bladeRackLv > 0) {
        for (let s = -1; s <= 1; s++) {
          const ang = aimAngle + s * 0.24;
          pushProjectileSafe(session, {
            x: p.x + Math.cos(ang) * 20,
            y: p.y + Math.sin(ang) * 20,
            vx: Math.cos(ang) * 540,
            vy: Math.sin(ang) * 540,
            radius: 26,
            dmg: Math.round(dmgInfo.amount * (2.6 + bladeRackLv * 0.45)),
            isCrit: true,
            isFireball: false,
            projKind: 'crimson_slash',
            angle: ang,
            color: '#da77f2',
            glowColor: '#ffffff',
            starTier: 10,
            life: 0.9,
            maxLife: 0.9,
            pierce: 99,
            aoeRadius: 28,
            hitSet: new Set(),
          });
        }
      }

      // 11. Pháo Cối Phản Vật Chất
      const mortarLv = p.skills.w10_antimatter_mortar || 0;
      if (mortarLv > 0) {
        const a = aimAngle + (Math.random() - 0.5) * 0.25;
        pushProjectileSafe(session, {
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * 340,
          vy: Math.sin(a) * 340,
          radius: 15,
          dmg: Math.round(dmgInfo.amount * (4.2 + mortarLv * 0.7)),
          isCrit: true,
          isFireball: true,
          projKind: 'nuke',
          color: '#be4bdb',
          glowColor: '#ffd43b',
          starTier: 10,
          life: 0.62,
          maxLife: 0.62,
          pierce: 99,
          aoeRadius: 120,
          hitSet: new Set(),
        });
      }

      // 12. Vòng Tròn 8 Súng Bay (8 Floating Guns firing outward)
      const haloGunLv = p.skills.w10_gatling_halo || 0;
      if (haloGunLv > 0) {
        for (let g = 0; g < 8; g++) {
          const ga = session.elapsed * 2.5 + (g * Math.PI * 2) / 8;
          const gx = p.x + Math.cos(ga) * 44;
          const gy = p.y + Math.sin(ga) * 44;
          pushProjectileSafe(session, {
            x: gx,
            y: gy,
            vx: Math.cos(ga) * 580,
            vy: Math.sin(ga) * 580,
            radius: 6,
            dmg: Math.round(dmgInfo.amount * (1.6 + haloGunLv * 0.3)),
            isCrit: true,
            isFireball: false,
            projKind: 'bullet',
            angle: ga,
            color: '#ffd43b',
            glowColor: '#ffffff',
            starTier: 10,
            life: 0.85,
            maxLife: 0.85,
            pierce: 3,
            aoeRadius: 0,
            hitSet: new Set(),
          });
        }
      }

      // 13. Ống Xả Tên Lửa Hỏa Ngục
      const tailLv = p.skills.w10_inferno_tailpipe || 0;
      if (tailLv > 0) {
        pushHazardZoneSafe(session, {
          x: p.x,
          y: p.y + 8,
          radius: 56,
          life: 2.6,
          maxLife: 2.6,
          tickTimer: 0.15,
          dmg: Math.round(dmgInfo.amount * (1.2 + tailLv * 0.25)),
          kind: 'player_fire',
          color: '#fa5252',
        });
        const backAng = aimAngle + Math.PI;
        for (let r = -1; r <= 1; r += 2) {
          pushProjectileSafe(session, {
            x: p.x,
            y: p.y,
            vx: Math.cos(backAng + r * 0.4) * 360,
            vy: Math.sin(backAng + r * 0.4) * 360,
            radius: 8,
            dmg: Math.round(dmgInfo.amount * (2.1 + tailLv * 0.4)),
            isCrit: true,
            isFireball: true,
            projKind: 'homing_rocket',
            isHoming: true,
            angle: backAng + r * 0.4,
            color: '#fa5252',
            glowColor: '#ffd43b',
            life: 1.5,
            maxLife: 1.5,
            pierce: 1,
            aoeRadius: 48,
            hitSet: new Set(),
          });
        }
      }

      // 14. Giàn Bắn Tỉa Xuyên Tâm (100% Crit Boss Sniper)
      const sniperLv = p.skills.w10_hyper_sniper_rig || 0;
      if (sniperLv > 0 && session.enemies.length > 0) {
        const target = findHighestHpEnemy(session.enemies);
        if (target) {
          const sang = Math.atan2(target.y - p.y, target.x - p.x);
          pushProjectileSafe(session, {
            x: p.x + Math.cos(sang) * 20,
            y: p.y + Math.sin(sang) * 20,
            vx: Math.cos(sang) * 920,
            vy: Math.sin(sang) * 920,
            radius: 10,
            dmg: Math.round(dmgInfo.amount * (4.4 + sniperLv * 0.75)),
            isCrit: true,
            isFireball: false,
            projKind: 'sniper_piercer',
            angle: sang,
            color: '#ffffff',
            glowColor: '#ffd43b',
            starTier: 10,
            life: 1.0,
            maxLife: 1.0,
            pierce: 10,
            aoeRadius: 24,
            hitSet: new Set(),
          });
        }
      }

      // 15. Khoang Thả Bom Chùm
      const clusterLv = p.skills.w10_cluster_bomb_bay || 0;
      if (clusterLv > 0) {
        for (let c = 0; c < 4; c++) {
          const a = Math.random() * Math.PI * 2;
          pushProjectileSafe(session, {
            x: p.x,
            y: p.y,
            vx: Math.cos(a) * 220,
            vy: Math.sin(a) * 220,
            radius: 10,
            dmg: Math.round(dmgInfo.amount * (2.5 + clusterLv * 0.45)),
            isCrit: true,
            isFireball: true,
            projKind: 'bomb',
            color: '#ff4d4f',
            glowColor: '#ffd43b',
            life: 0.52,
            maxLife: 0.52,
            pierce: 1,
            aoeRadius: 85,
            hitSet: new Set(),
          });
        }
      }

      // 16. Đầu Rồng Phun Lửa Gắn Mũi
      const dBreathLv = p.skills.w10_dragon_breath_turret || 0;
      if (dBreathLv > 0) {
        for (let b = -2; b <= 2; b++) {
          const ang = aimAngle + b * 0.14;
          pushProjectileSafe(session, {
            x: p.x + Math.cos(aimAngle) * 24,
            y: p.y + Math.sin(aimAngle) * 24,
            vx: Math.cos(ang) * 440,
            vy: Math.sin(ang) * 440,
            radius: 13,
            dmg: Math.round(dmgInfo.amount * (2.2 + dBreathLv * 0.4)),
            isCrit: true,
            isFireball: true,
            leavesFirePool: true,
            projKind: 'dragon_fireball',
            angle: ang,
            color: '#ff6b6b',
            glowColor: '#ffd43b',
            starTier: 10,
            life: 0.9,
            maxLife: 0.9,
            pierce: 5,
            aoeRadius: 48,
            hitSet: new Set(),
          });
        }
      }
    }
  }

  // === 10 SIÊU CHIÊU 10 SAO MỚI (u10_*) GÂY SÁT THƯƠNG CỰC KỲ CAO ===
  const u10Total =
    (p.skills.u10_supernova_annihilation || 0) +
    (p.skills.u10_void_cataclysm || 0) +
    (p.skills.u10_celestial_sword_rain || 0) +
    (p.skills.u10_orbital_nuke_swarm || 0) +
    (p.skills.u10_prism_death_matrix || 0) +
    (p.skills.u10_abyss_god_judgement || 0) +
    (p.skills.u10_infinity_thunder_god || 0) +
    (p.skills.u10_crimson_star_collapse || 0) +
    (p.skills.u10_quantum_blade_storm || 0) +
    (p.skills.u10_hyper_omega_beam || 0) +
    (p.skills.u10_spike_ring_fortress || 0);

  if (u10Total > 0) {
    session.skillTimers.ultra10Tick -= dt;
    if (session.skillTimers.ultra10Tick <= 0) {
      session.skillTimers.ultra10Tick = Math.max(0.55, 1.15 * p.starCdrMult);

      // 1. Siêu Tân Tinh Hủy Diệt (x14 Full-Screen Annihilation)
      const superLv = p.skills.u10_supernova_annihilation || 0;
      if (superLv > 0) {
        audioEngine.nukeBlast();
        session.screenShake = Math.max(session.screenShake, 12);
        pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 20, maxRadius: 640, life: 0.55, maxLife: 0.55, color: '#ffe066', lineWidth: 9 });
        pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 12, maxRadius: 480, life: 0.42, maxLife: 0.42, color: '#ffffff', lineWidth: 6 });
        const sDmg = Math.round(dmgInfo.amount * (11.5 + superLv * 2.5));
        for (const e of session.enemies) {
          if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, 680)) {
            damageEnemy(session, e, sDmg, true, cb);
          }
        }
      }

      // 2. Đại Hồng Thủy Hư Không (4 Giant Pulling Black Holes)
      const voidLv = p.skills.u10_void_cataclysm || 0;
      if (voidLv > 0) {
        const bhDmg = Math.round(dmgInfo.amount * (5.2 + voidLv * 1.3));
        for (let h = 0; h < 4; h++) {
          const ang = session.elapsed * 0.9 + (h * Math.PI * 2) / 4;
          pushHazardZoneSafe(session, {
            x: p.x + Math.cos(ang) * 210,
            y: p.y + Math.sin(ang) * 210,
            radius: Math.round(130 * p.starAoeMult),
            life: 2.2,
            maxLife: 2.2,
            tickTimer: 0.14,
            dmg: bhDmg,
            kind: 'player_singularity',
            color: '#be4bdb',
          });
        }
      }

      // 3. Vạn Kiếm Thiên Giới (18 Golden Piercing Swords)
      const swordLv = p.skills.u10_celestial_sword_rain || 0;
      if (swordLv > 0) {
        const swDmg = Math.round(dmgInfo.amount * (7.5 + swordLv * 2.0));
        for (let i = 0; i < 18; i++) {
          const a = aimAngle + (i * Math.PI * 2) / 18;
          pushProjectileSafe(session, {
            x: p.x + Math.cos(a) * 18,
            y: p.y + Math.sin(a) * 18,
            vx: Math.cos(a) * 760,
            vy: Math.sin(a) * 760,
            radius: 10,
            dmg: swDmg,
            isCrit: true,
            isFireball: false,
            projKind: 'sniper_piercer',
            angle: a,
            color: '#fff3bf',
            glowColor: '#ffd43b',
            starTier: 10,
            life: 1.0,
            maxLife: 1.0,
            pierce: 16,
            aoeRadius: 24,
            hitSet: new Set(),
          });
        }
      }

      // 4. Bão Bom Nguyên Tử Quỹ Đạo (5 Homing Nukes + Bullet Clear)
      const nukeSwarmLv = p.skills.u10_orbital_nuke_swarm || 0;
      if (nukeSwarmLv > 0) {
        const nDmg = Math.round(dmgInfo.amount * (9.5 + nukeSwarmLv * 2.5));
        session.enemyProjectiles.length = 0;
        for (let i = 0; i < 5; i++) {
          const a = aimAngle + (i - 2) * 0.42;
          pushProjectileSafe(session, {
            x: p.x,
            y: p.y,
            vx: Math.cos(a) * 520,
            vy: Math.sin(a) * 520,
            radius: 15,
            dmg: nDmg,
            isCrit: true,
            isFireball: true,
            projKind: 'nuke',
            isHoming: true,
            angle: a,
            color: '#ff4d4f',
            glowColor: '#ffd43b',
            starTier: 10,
            life: 1.65,
            maxLife: 1.65,
            pierce: 1,
            aoeRadius: Math.round(195 * p.starAoeMult),
            hitSet: new Set(),
          });
        }
      }

      // 5. Ma Trận Laze Tử Thần 24 Tia (24 Prismatic Death Lasers)
      const prismLv = p.skills.u10_prism_death_matrix || 0;
      if (prismLv > 0) {
        audioEngine.soundFX('laser');
        const lDmg = Math.round(dmgInfo.amount * (8.5 + prismLv * 2.0));
        const colors = ['#00f0ff', '#ff2a4b', '#ffd43b', '#be4bdb'];
        const rayLen = 780;
        for (let i = 0; i < 24; i++) {
          const a = (i * Math.PI * 2) / 24 + session.elapsed * 0.7;
          const x2 = p.x + Math.cos(a) * rayLen;
          const y2 = p.y + Math.sin(a) * rayLen;
          pushLaserBeamSafe(session, {
            x1: p.x,
            y1: p.y,
            x2,
            y2,
            width: 11,
            color: colors[i % colors.length],
            life: 0.24,
            maxLife: 0.24,
          });
        }
        for (const e of session.enemies) {
          if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, rayLen)) {
            damageEnemy(session, e, lDmg, true, cb);
          }
        }
      }

      // 6. Thẩm Phán Hắc Thần Vương (8 Judgement Pillars on Boss/Strongest)
      const judgeLv = p.skills.u10_abyss_god_judgement || 0;
      if (judgeLv > 0 && session.enemies.length > 0) {
        const jDmg = Math.round(dmgInfo.amount * (10.5 + judgeLv * 2.5));
        const targets: EnemyEntity[] = [];
        for (const e of session.enemies) {
          if (e.hp <= 0 || !distSqWithin(e.x, e.y, p.x, p.y, 680)) continue;
          if (targets.length < 8) {
            targets.push(e);
          } else {
            let minIdx = 0;
            for (let k = 1; k < 8; k++) {
              const cur = targets[k];
              const m = targets[minIdx];
              if ((cur.isBoss ? 1 : 0) < (m.isBoss ? 1 : 0) || (cur.isBoss === m.isBoss && cur.hp < m.hp)) {
                minIdx = k;
              }
            }
            const m = targets[minIdx];
            if ((e.isBoss ? 1 : 0) > (m.isBoss ? 1 : 0) || (e.isBoss === m.isBoss && e.hp > m.hp)) {
              targets[minIdx] = e;
            }
          }
        }
        for (const t of targets) {
          pushSmitePillarSafe(session, { x: t.x, y: t.y, radius: 74, color: '#ff1e3c', life: 0.5, maxLife: 0.5 });
          pushShockwaveSafe(session, { x: t.x, y: t.y, radius: 10, maxRadius: 110, life: 0.3, maxLife: 0.3, color: '#ffd43b', lineWidth: 5 });
          for (const e of session.enemies) {
            if (e.hp > 0 && distSqWithin(e.x, e.y, t.x, t.y, 95 + e.radius)) {
              damageEnemy(session, e, jDmg, true, cb);
            }
          }
        }
      }

      // 7. Vô Cực Lôi Thần Liên Hoàn (16 Stun Lightning Chains)
      const thunderLv = p.skills.u10_infinity_thunder_god || 0;
      if (thunderLv > 0 && session.enemies.length > 0) {
        const thDmg = Math.round(dmgInfo.amount * (7.8 + thunderLv * 2.0));
        let prevX = p.x;
        let prevY = p.y;
        let hitCount = 0;
        for (const t of session.enemies) {
          if (t.hp <= 0 || !distSqWithin(t.x, t.y, p.x, p.y, 640)) continue;
          pushLightningArcSafe(session, {
            x1: prevX,
            y1: prevY,
            x2: t.x,
            y2: t.y,
            color: '#74c0fc',
            life: 0.28,
          });
          t.stunTimer = Math.max(t.stunTimer, t.isBoss ? 0.45 : 1.0);
          damageEnemy(session, t, thDmg, true, cb);
          prevX = t.x;
          prevY = t.y;
          if (++hitCount >= 16) break;
        }
      }

      // 8. Hồng Tinh Sụp Đổ (6 Giant Crimson Meteor Nukes)
      const starColLv = p.skills.u10_crimson_star_collapse || 0;
      if (starColLv > 0) {
        const mDmg = Math.round(dmgInfo.amount * (9.2 + starColLv * 2.3));
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI * 2) / 6 + session.elapsed;
          const dist = 140 + Math.random() * 190;
          const tx = p.x + Math.cos(a) * dist;
          const ty = p.y + Math.sin(a) * dist;
          pushShockwaveSafe(session, { x: tx, y: ty, radius: 14, maxRadius: 165, life: 0.36, maxLife: 0.36, color: '#ff6b6b', lineWidth: 6 });
          pushSmitePillarSafe(session, { x: tx, y: ty, radius: 52, color: '#ff6b6b', life: 0.34, maxLife: 0.34 });
          for (const e of session.enemies) {
            if (e.hp > 0 && distSqWithin(e.x, e.y, tx, ty, 165 + e.radius)) {
              damageEnemy(session, e, mDmg, true, cb);
            }
          }
        }
      }

      // 9. Cuồng Phong Đao Lượng Tử (14 High-Speed Spinning Saw Blades)
      const qBladeLv = p.skills.u10_quantum_blade_storm || 0;
      if (qBladeLv > 0) {
        const qbDmg = Math.round(dmgInfo.amount * (7.0 + qBladeLv * 1.8));
        for (let i = 0; i < 14; i++) {
          const a = aimAngle + (i * Math.PI * 2) / 14;
          pushProjectileSafe(session, {
            x: p.x,
            y: p.y,
            vx: Math.cos(a) * 560,
            vy: Math.sin(a) * 560,
            radius: 16,
            dmg: qbDmg,
            isCrit: true,
            isFireball: false,
            projKind: 'saw_disc',
            angle: a,
            spin: i,
            color: '#3bc9db',
            glowColor: '#ffffff',
            starTier: 10,
            life: 1.35,
            maxLife: 1.35,
            pierce: 99,
            aoeRadius: 0,
            hitSet: new Set(),
          });
        }
      }

      // 10. Đại Pháo Omega Tận Thế (Massive x16 Piercing Omega Laser)
      const omegaBeamLv = p.skills.u10_hyper_omega_beam || 0;
      if (omegaBeamLv > 0) {
        audioEngine.deathRayBeam();
        const beamTarget = findHighestHpEnemy(session.enemies);
        const bAng = beamTarget ? Math.atan2(beamTarget.y - p.y, beamTarget.x - p.x) : aimAngle;
        const bLen = 960;
        const dx = Math.cos(bAng);
        const dy = Math.sin(bAng);
        pushLaserBeamSafe(session, {
          x1: p.x,
          y1: p.y,
          x2: p.x + dx * bLen,
          y2: p.y + dy * bLen,
          width: 42,
          color: '#ff2a4b',
          life: 0.36,
          maxLife: 0.36,
        });
        pushLaserBeamSafe(session, {
          x1: p.x,
          y1: p.y,
          x2: p.x + dx * bLen,
          y2: p.y + dy * bLen,
          width: 16,
          color: '#ffffff',
          life: 0.36,
          maxLife: 0.36,
        });
        const oDmg = Math.round(dmgInfo.amount * (13.5 + omegaBeamLv * 3.0));
        for (const e of session.enemies) {
          if (e.hp <= 0) continue;
          const px = e.x - p.x;
          const py = e.y - p.y;
          const proj = px * dx + py * dy;
          if (proj >= -10 && proj <= bLen) {
            const perp = Math.abs(px * dy - py * dx);
            if (perp <= 44 + e.radius) {
              damageEnemy(session, e, oDmg, true, cb);
            }
          }
        }
      }

      // 11. 10★ Vòng Tròn Gai Hộ Thân (360° Spike Ring Eruption)
      const spikeRingLv = p.skills.u10_spike_ring_fortress || 0;
      if (spikeRingLv > 0) {
        const ringRad = (116 + spikeRingLv * 10) * p.starAoeMult;
        const ringDmg = Math.round(dmgInfo.amount * (5.2 + spikeRingLv * 1.4));
        summonSpikeRing(session, p.x, p.y, 14 + spikeRingLv * 2, ringRad, ringDmg, 10, '#f59f00', '#ffe066');
        pushShockwaveSafe(session, {
          x: p.x,
          y: p.y,
          radius: 20,
          maxRadius: ringRad + 24,
          life: 0.32,
          maxLife: 0.32,
          color: '#ffd43b',
          lineWidth: 4,
        });
      }
    }
  }

  // === 30 NÂNG CẤP 11 SAO SIÊU VIP (u11_*) & 12 SAO BẤT TỬ 50S (u12_*) ===
  const u12ImmortalLv = p.skills.u12_absolute_immortal_god_aura || 0;
  if (u12ImmortalLv > 0) {
    if ((p.immortalGodAuraTimer || 0) <= 0) {
      p.immortalGodAuraTimer = 50.0;
      audioEngine.nukeBlast();
      session.screenShake = Math.max(session.screenShake, 30);
      pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 25, maxRadius: 750, life: 0.6, maxLife: 0.6, color: '#ffd43b', lineWidth: 10 });
      pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 15, maxRadius: 550, life: 0.45, maxLife: 0.45, color: '#ff1e3c', lineWidth: 8 });
      pushFloatingTextSafe(session, { x: p.x, y: p.y - 48, text: '👑 HÀO QUANG THẦN THÁNH 12★ BẤT TỬ 50 GIÂY!', color: '#ffd43b', life: 2.2, big: true });
    }
    p.immortalGodAuraTimer = Math.max(0, (p.immortalGodAuraTimer || 0) - dt);
  }

  const u11Count = getSkillEffectCache(session).u11Count;
  if (u11Count > 0) {
    session.skillTimers.ultra11Tick -= dt;
    if (session.skillTimers.ultra11Tick <= 0) {
      session.skillTimers.ultra11Tick = Math.max(0.42, 0.95 * p.starCdrMult);
      const u11Dmg = Math.round(dmgInfo.amount * (14.0 + u11Count * 2.2));
      audioEngine.deathRayBeam();
      session.screenShake = Math.max(session.screenShake, 14);
      pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 15, maxRadius: 420, life: 0.4, maxLife: 0.4, color: '#ff1e3c', lineWidth: 6 });
      for (const e of session.enemies) {
        if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, 520)) {
          damageEnemy(session, e, u11Dmg, true, cb);
        }
      }
    }
  }
}

function updateVehicleAuxTurret(
  session: GameSession,
  persist: PersistentState,
  dt: number,
  cb: EngineCallbacks,
  input?: InputState
) {
  const aux = getEquippedVehicleAuxGunStats(persist);
  if (!aux) return;
  const p = session.player;
  const maxRange = 590;

  let nearest: EnemyEntity | null = null;
  let nearestDist = maxRange;
  for (const e of session.enemies) {
    if (e.hp <= 0) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = e;
    }
  }

  const targetAng = nearest
    ? Math.atan2(nearest.y - p.y, nearest.x - p.x)
    : input?.aim.active
    ? Math.atan2(input.aim.worldY - p.y, input.aim.worldX - p.x)
    : p.aimAngle;

  const rawDiff = targetAng - session.vehicleAuxAngle;
  const diff = Math.atan2(Math.sin(rawDiff), Math.cos(rawDiff));
  session.vehicleAuxAngle += diff * Math.min(1, dt * 14);

  session.skillTimers.vehicleAuxCd -= dt;
  if (session.skillTimers.vehicleAuxCd > 0) return;

  session.skillTimers.vehicleAuxCd = Math.max(0.055, aux.cfg.cooldownSec * 0.45 * p.starCdrMult);
  const dmgInfo = getCurrentDamage(session, persist);
  const auxDmg = Math.max(10, Math.round(dmgInfo.amount * aux.dmgMult));
  const ox = p.x - p.facingX * 6;
  const oy = p.y;
  const ang = targetAng;

  if (aux.cfg.id === 'aux_gatling') {
    audioEngine.gunShot('gatling_vulcan');
    for (let i = 0; i < 3; i++) {
      const a = ang + (i - 1) * 0.08;
      session.projectiles.push({
        x: ox + Math.cos(a) * 14,
        y: oy + Math.sin(a) * 14,
        vx: Math.cos(a) * 620,
        vy: Math.sin(a) * 620,
        radius: 5,
        dmg: auxDmg,
        isCrit: dmgInfo.isCrit,
        isFireball: false,
        projKind: 'bullet',
        angle: a,
        color: '#ffd43b',
        glowColor: '#fcc419',
        life: 0.9,
        maxLife: 0.9,
        pierce: 2,
        aoeRadius: 0,
        hitSet: new Set(),
      });
    }
  } else if (aux.cfg.id === 'aux_flame') {
    audioEngine.gunShot('flame_blaster');
    for (let i = 0; i < 3; i++) {
      const a = ang + (i - 1) * 0.16;
      session.projectiles.push({
        x: ox + Math.cos(a) * 14,
        y: oy + Math.sin(a) * 14,
        vx: Math.cos(a) * 390,
        vy: Math.sin(a) * 390,
        radius: 11,
        dmg: auxDmg,
        isCrit: dmgInfo.isCrit,
        isFireball: true,
        leavesFirePool: i === 1,
        projKind: 'fire_breath',
        angle: a,
        color: '#ff6b00',
        glowColor: '#ffa94d',
        life: 0.65,
        maxLife: 0.65,
        pierce: 4,
        aoeRadius: 28,
        hitSet: new Set(),
      });
    }
    session.hazardZones.push({
      x: nearest ? nearest.x : ox + Math.cos(ang) * 180,
      y: nearest ? nearest.y : oy + Math.sin(ang) * 180,
      radius: 44,
      kind: 'player_fire',
      dmg: Math.max(8, Math.round(auxDmg * 0.55)),
      life: 2.2,
      maxLife: 2.2,
      tickTimer: 0.25,
      color: '#ff6b00',
    });
  } else if (aux.cfg.id === 'aux_electric') {
    audioEngine.gunShot('tesla_coil');
    const maxJumps = Math.min(9, 4 + Math.floor(aux.lv / 2));
    let curX = ox;
    let curY = oy;
    const hitIds = new Set<number>();
    for (let j = 0; j < maxJumps; j++) {
      let best: EnemyEntity | null = null;
      let bestD = 260;
      for (const e of session.enemies) {
        if (e.hp <= 0 || hitIds.has(e.id)) continue;
        const d = Math.hypot(e.x - curX, e.y - curY);
        if (d < bestD) {
          bestD = d;
          best = e;
        }
      }
      if (!best) break;
      hitIds.add(best.id);
      session.lightningArcs.push({
        x1: curX,
        y1: curY,
        x2: best.x,
        y2: best.y,
        life: 0.2,
        color: '#74c0fc',
      });
      best.stunTimer = Math.max(best.stunTimer, 0.35);
      damageEnemy(session, best, auxDmg, dmgInfo.isCrit, cb);
      curX = best.x;
      curY = best.y;
    }
  } else if (aux.cfg.id === 'aux_laser') {
    audioEngine.soundFX('laser');
    const bLen = 650;
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    session.laserBeams.push({
      x1: ox,
      y1: oy,
      x2: ox + dx * bLen,
      y2: oy + dy * bLen,
      width: 16,
      color: '#22b8cf',
      life: 0.22,
      maxLife: 0.22,
    });
    for (const e of session.enemies) {
      if (e.hp <= 0) continue;
      const ex = e.x - ox;
      const ey = e.y - oy;
      const proj = ex * dx + ey * dy;
      if (proj >= -8 && proj <= bLen) {
        const perp = Math.abs(ex * dy - ey * dx);
        if (perp <= 20 + e.radius) {
          damageEnemy(session, e, auxDmg, true, cb);
        }
      }
    }
  } else {
    // aux_abyss_beam: Twin void-crimson rail laser + homing abyss orb
    audioEngine.deathRayBeam();
    const bLen = 720;
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    session.laserBeams.push({
      x1: ox,
      y1: oy,
      x2: ox + dx * bLen,
      y2: oy + dy * bLen,
      width: 22,
      color: '#ff1e3c',
      life: 0.24,
      maxLife: 0.24,
    });
    session.laserBeams.push({
      x1: ox,
      y1: oy,
      x2: ox + dx * bLen,
      y2: oy + dy * bLen,
      width: 9,
      color: '#cc5de8',
      life: 0.24,
      maxLife: 0.24,
    });
    for (const e of session.enemies) {
      if (e.hp <= 0) continue;
      const ex = e.x - ox;
      const ey = e.y - oy;
      const proj = ex * dx + ey * dy;
      if (proj >= -8 && proj <= bLen) {
        const perp = Math.abs(ex * dy - ey * dx);
        if (perp <= 26 + e.radius) {
          damageEnemy(session, e, auxDmg, true, cb);
        }
      }
    }
    session.projectiles.push({
      x: ox + dx * 16,
      y: oy + dy * 16,
      vx: dx * 520,
      vy: dy * 520,
      radius: 10,
      dmg: Math.round(auxDmg * 0.85),
      isCrit: true,
      isFireball: true,
      isHoming: true,
      projKind: 'abyss_orb',
      angle: ang,
      color: '#ff2a4b',
      glowColor: '#7950f2',
      life: 1.0,
      maxLife: 1.0,
      pierce: 4,
      aoeRadius: 34,
      hitSet: new Set(),
    });
  }
}

function fireVehicleMountedGuns(
  session: GameSession,
  persist: PersistentState,
  dt: number,
  cb: EngineCallbacks,
  input?: InputState
) {
  const slots = getVehicleGunSlots(persist);
  if (slots.length === 0) return;
  let timers = slotGunFireTimers.get(session);
  if (!timers || timers.length !== slots.length) {
    timers = slots.map((_, idx) => idx * 0.14);
    slotGunFireTimers.set(session, timers);
  }

  const p = session.player;
  const dmgInfo = getCurrentDamage(session, persist);
  const primaryStats = getEquippedGunStats(persist);
  const activeVeh = getEquippedVehicleStats(persist).veh;
  const tankSlotRateMult = activeVeh.isTank ? (!p.tankHatchOpen ? 1.35 : 1.15) : 1;
  const tankSlotDmgMult = activeVeh.isTank ? (!p.tankHatchOpen ? 1.35 : 1.12) : 1;

  let nearest: EnemyEntity | null = null;
  let bestD2 = 640 * 640;
  for (const e of session.enemies) {
    if (e.hp <= 0) continue;
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestD2) {
      bestD2 = d2;
      nearest = e;
    }
  }
  const aimAngle = nearest
    ? Math.atan2(nearest.y - p.y, nearest.x - p.x)
    : getAimAngle(session, input, 540);

  for (let s = 0; s < slots.length; s++) {
    timers[s] -= dt;
    if (timers[s] > 0) continue;
    const gId = slots[s];
    if (gId === 'none') continue;
    const gStats = getGunComputedStats(persist, gId as GunId);
    const cd = Math.max(0.04, 0.34 / (gStats.fireRateMult * tankSlotRateMult));
    timers[s] = cd;

    const mountAng = session.elapsed * 0.7 + (s * Math.PI * 2) / slots.length;
    const ox = p.x + Math.cos(mountAng) * (activeVeh.isTank ? 30 : 24);
    const oy = p.y + Math.sin(mountAng) * (activeVeh.isTank ? 18 : 14);
    const ang = nearest ? Math.atan2(nearest.y - oy, nearest.x - ox) : aimAngle + (s - (slots.length - 1) / 2) * 0.08;
    const denom = primaryStats.isEmpty ? Math.max(1, getEquippedVehicleStats(persist).dmgMult) : Math.max(0.1, primaryStats.dmgMult);
    const gScale = gStats.dmgMult / denom;
    const shotDmg = Math.max(4, Math.round(dmgInfo.amount * gScale * tankSlotDmgMult));

    if (gId === 'shock_baton') {
      if (nearest && distSqWithin(nearest.x, nearest.y, p.x, p.y, 135 + nearest.radius)) {
        pushLightningArcSafe(session, { x1: ox, y1: oy, x2: nearest.x, y2: nearest.y, life: 0.16, color: '#00f0ff' });
        nearest.stunTimer = Math.max(nearest.stunTimer, nearest.isBoss ? 0.5 : 1.5);
        damageEnemy(session, nearest, nearest.isBoss ? Math.round(shotDmg * 3.5) : nearest.hp + 99999, true, cb);
      }
      continue;
    }

    if (gId === 'void_katana') {
      pushProjectileSafe(session, {
        x: ox,
        y: oy,
        vx: Math.cos(ang) * 520,
        vy: Math.sin(ang) * 520,
        radius: 22,
        dmg: Math.round(shotDmg * 2.1),
        isCrit: true,
        isFireball: false,
        projKind: 'crimson_slash',
        angle: ang,
        color: '#be4bdb',
        glowColor: '#ffffff',
        starTier: gStats.stars,
        life: 0.65,
        maxLife: 0.65,
        pierce: 99,
        aoeRadius: 24,
        hitSet: new Set(),
      });
      continue;
    }

    if (gId === 'cryo_laser_beam' || gId === 'laser_cannon_super') {
      const isCryo = gId === 'cryo_laser_beam';
      const dx = Math.cos(ang);
      const dy = Math.sin(ang);
      const bLen = 680;
      pushLaserBeamSafe(session, {
        x1: ox,
        y1: oy,
        x2: ox + dx * bLen,
        y2: oy + dy * bLen,
        width: isCryo ? 14 : 16,
        color: isCryo ? '#74c0fc' : '#00f0ff',
        life: 0.2,
        maxLife: 0.2,
      });
      const lDmg = Math.round(shotDmg * 2.4);
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        const ex = e.x - ox;
        const ey = e.y - oy;
        const proj = ex * dx + ey * dy;
        if (proj >= 0 && proj <= bLen && Math.abs(ex * dy - ey * dx) <= 20 + e.radius) {
          if (isCryo) e.slowTimer = Math.max(e.slowTimer, 2.5);
          damageEnemy(session, e, lDmg, true, cb);
        }
      }
      continue;
    }

    const pellets = gStats.pellets;
    for (let i = 0; i < pellets; i++) {
      const spreadSpan = Math.max(gStats.spread, pellets > 1 ? 0.16 : 0);
      const off = pellets > 1 ? (i - (pellets - 1) / 2) * (spreadSpan / Math.max(1, pellets - 1)) : 0;
      const a = ang + off;
      const spd = (gId === 'railgun_hyper' ? 740 : gId === 'homing_missile' ? 350 : 510) * gStats.bulletSpeedMult;
      pushProjectileSafe(session, {
        x: ox + Math.cos(a) * 14,
        y: oy + Math.sin(a) * 14,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        radius: gStats.bulletRadius,
        dmg: shotDmg,
        isCrit: dmgInfo.isCrit,
        isFireball: gStats.isFireball || gId === 'flamethrower_continuous',
        projKind:
          gId === 'homing_missile'
            ? 'homing_rocket'
            : gId === 'railgun_hyper'
            ? 'rail_beam'
            : gId === 'cryo_launcher'
            ? 'cryo_shard'
            : gId === 'abyss_reaper_cannon'
            ? 'abyss_orb'
            : gId === 'flamethrower_continuous'
            ? 'fire_breath'
            : 'bullet',
        isHoming: gId === 'homing_missile',
        appliesFrost: gId === 'cryo_launcher',
        appliesPoison: gId === 'smg_viper',
        leavesFirePool: gId === 'flame_blaster' || gId === 'flamethrower_continuous',
        angle: a,
        color: gStats.bulletColor,
        glowColor: gStats.bulletGlowColor,
        starTier: gStats.stars,
        life: gId === 'homing_missile' ? 1.6 : 1.0,
        maxLife: gId === 'homing_missile' ? 1.6 : 1.0,
        pierce: gStats.pierce,
        aoeRadius: gStats.aoeRadius,
        hitSet: new Set(),
      });
    }
  }
}

function updateVehicleAttachments(session: GameSession, persist: PersistentState, dt: number, cb: EngineCallbacks) {
  const eq = persist.equippedAttachments || {};
  const anyEq = eq.chainsaw || eq.barbed_wire || eq.ram_spikes || eq.tesla_grid || eq.spinning_scythes;
  if (!anyEq) return;

  const p = session.player;
  session.attachmentAngle += dt * 4.8;
  session.attachmentTick -= dt;
  const dmgBase = getCurrentDamage(session, persist).amount;

  if (session.attachmentTick <= 0) {
    session.attachmentTick = 0.16;

    if (eq.chainsaw) {
      const aStats = getAttachmentComputedStats(persist, 'chainsaw');
      const dmg = Math.round(dmgBase * aStats.dmgMult);
      for (const e of session.enemies) {
        if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, aStats.radius + 12 + e.radius)) {
          damageEnemy(session, e, dmg, true, cb);
        }
      }
    }

    if (eq.barbed_wire) {
      const aStats = getAttachmentComputedStats(persist, 'barbed_wire');
      const dmg = Math.round(dmgBase * aStats.dmgMult);
      for (const e of session.enemies) {
        if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, aStats.radius + 14 + e.radius)) {
          e.slowTimer = Math.max(e.slowTimer, 1.5);
          damageEnemy(session, e, dmg, false, cb);
        }
      }
    }

    if (eq.ram_spikes) {
      const aStats = getAttachmentComputedStats(persist, 'ram_spikes');
      const dmg = Math.round(dmgBase * aStats.dmgMult);
      const rx = p.x + Math.cos(p.aimAngle) * 30;
      const ry = p.y + Math.sin(p.aimAngle) * 30;
      for (const e of session.enemies) {
        if (e.hp > 0 && distSqWithin(e.x, e.y, rx, ry, aStats.radius + e.radius)) {
          const ka = Math.atan2(e.y - p.y, e.x - p.x);
          e.x += Math.cos(ka) * (e.isBoss ? 8 : 34);
          e.y += Math.sin(ka) * (e.isBoss ? 8 : 34);
          damageEnemy(session, e, dmg, true, cb);
        }
      }
    }

    if (eq.spinning_scythes) {
      const aStats = getAttachmentComputedStats(persist, 'spinning_scythes');
      const dmg = Math.round(dmgBase * aStats.dmgMult);
      for (let i = 0; i < 4; i++) {
        const a = session.attachmentAngle * 2.2 + (i * Math.PI) / 2;
        const sx = p.x + Math.cos(a) * 54;
        const sy = p.y + Math.sin(a) * 54;
        for (const e of session.enemies) {
          if (e.hp > 0 && distSqWithin(e.x, e.y, sx, sy, 24 + e.radius)) {
            damageEnemy(session, e, dmg, true, cb);
          }
        }
        for (let ep = session.enemyProjectiles.length - 1; ep >= 0; ep--) {
          if (distSqWithin(session.enemyProjectiles[ep].x, session.enemyProjectiles[ep].y, sx, sy, 24)) {
            swapPop(session.enemyProjectiles, ep);
          }
        }
      }
    }
  }

  if (eq.tesla_grid) {
    // Periodic high-voltage grid zap
    if (Math.floor((session.elapsed - dt) * 1.55) !== Math.floor(session.elapsed * 1.55)) {
      const aStats = getAttachmentComputedStats(persist, 'tesla_grid');
      const dmg = Math.round(dmgBase * aStats.dmgMult);
      let hitCount = 0;
      const r = aStats.radius + 75;
      for (const t of session.enemies) {
        if (t.hp <= 0 || !distSqWithin(t.x, t.y, p.x, p.y, r)) continue;
        pushLightningArcSafe(session, { x1: p.x, y1: p.y, x2: t.x, y2: t.y, life: 0.2, color: '#b197fc' });
        t.stunTimer = Math.max(t.stunTimer, t.isBoss ? 0.25 : 0.8);
        damageEnemy(session, t, dmg, true, cb);
        if (++hitCount >= 6) break;
      }
    }
  }

  // Live passive combined skill loop for active forged Hybrid Vehicle-Weapons
  const activeHybrid = getActiveVehicleWeaponFusion(persist);
  if (activeHybrid && !session.vehicleDestroyed && !session.autoFirePaused) {
    updateHybridFusionPassive(session, activeHybrid, dmgBase, dt, cb);
  }
}

function triggerHybridCombinedSkillBurst(
  session: GameSession,
  hybrid: NonNullable<ReturnType<typeof getActiveVehicleWeaponFusion>>,
  dmgBase: number,
  cb: EngineCallbacks
) {
  const p = session.player;
  const skillTitle = hybrid.combinedSkillName || hybrid.passiveName;
  audioEngine.hybridActivate();
  session.screenShake = Math.max(session.screenShake, 10);
  session.shockwaves.push({
    x: p.x,
    y: p.y,
    radius: 18,
    maxRadius: 210,
    life: 0.42,
    maxLife: 0.42,
    color: hybrid.primaryColor,
    lineWidth: 6,
  });
  session.shockwaves.push({
    x: p.x,
    y: p.y,
    radius: 10,
    maxRadius: 155,
    life: 0.36,
    maxLife: 0.36,
    color: hybrid.secondaryColor,
    lineWidth: 4,
  });
  pushFloatingTextSafe(session, {
    x: p.x,
    y: p.y - 40,
    text: `⚡ ${skillTitle.toUpperCase()}!`,
    color: hybrid.secondaryColor,
    life: 1.0,
    big: true,
  });

  const projCount = hybrid.tier === 'SSS' ? 10 : hybrid.tier === 'SS' ? 8 : 6;
  const dmg = Math.round(dmgBase * (hybrid.tier === 'SSS' ? 1.85 : hybrid.tier === 'SS' ? 1.55 : 1.3));
  for (let i = 0; i < projCount; i++) {
    const a = p.aimAngle + (i * Math.PI * 2) / projCount;
    session.projectiles.push({
      x: p.x + Math.cos(a) * 20,
      y: p.y + Math.sin(a) * 20,
      vx: Math.cos(a) * 470,
      vy: Math.sin(a) * 470,
      radius: hybrid.tier === 'SSS' ? 10 : 8,
      dmg,
      isCrit: true,
      isFireball: hybrid.passiveKind === 'ember_trail',
      projKind:
        hybrid.passiveKind === 'cryo_aura'
          ? 'cryo_shard'
          : hybrid.passiveKind === 'void_siphon'
          ? 'abyss_orb'
          : hybrid.passiveKind === 'crit_overcharge'
          ? 'rail_beam'
          : 'tesla_orb',
      angle: a,
      color: i % 2 === 0 ? hybrid.primaryColor : hybrid.secondaryColor,
      glowColor: hybrid.secondaryColor,
      starTier: 3,
      life: 1.05,
      maxLife: 1.05,
      pierce: hybrid.tier === 'SSS' ? 6 : 4,
      aoeRadius: 48,
      isHoming: hybrid.passiveKind === 'plasma_bolt' || hybrid.passiveKind === 'ember_trail',
      hitSet: new Set(),
    });
  }

  // Bonus signature effect based on hybrid element
  if (hybrid.passiveKind === 'void_siphon') {
    const heal = Math.round(p.maxHp * 0.08);
    p.hp = Math.min(p.maxHp, p.hp + heal);
    pushFloatingTextSafe(session, { x: p.x, y: p.y - 56, text: `+${heal} HP`, color: '#69db7c', life: 0.75 });
  } else if (hybrid.passiveKind === 'cryo_aura') {
    for (const e of session.enemies) {
      if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, 240)) {
        e.slowTimer = Math.max(e.slowTimer || 0, e.isBoss ? 1.4 : 3.2);
        e.stunTimer = Math.max(e.stunTimer || 0, e.isBoss ? 0.35 : 1.15);
        damageEnemy(session, e, Math.round(dmg * 0.65), false, cb);
      }
    }
  } else if (hybrid.passiveKind === 'shock_ram') {
    for (const e of session.enemies) {
      if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, 220)) {
        const ka = Math.atan2(e.y - p.y, e.x - p.x);
        e.x += Math.cos(ka) * (e.isBoss ? 10 : 48);
        e.y += Math.sin(ka) * (e.isBoss ? 10 : 48);
        e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.3 : 1.1);
        damageEnemy(session, e, Math.round(dmg * 0.7), true, cb);
      }
    }
  }
}

function updateHybridFusionPassive(
  session: GameSession,
  hybrid: NonNullable<ReturnType<typeof getActiveVehicleWeaponFusion>>,
  dmgBase: number,
  dt: number,
  cb: EngineCallbacks
) {
  const p = session.player;
  const kind = hybrid.passiveKind;
  const prevT = session.elapsed - dt;
  const freq =
    kind === 'ember_trail'
      ? 0.9
      : kind === 'rapid_barrage'
      ? 0.8
      : kind === 'plasma_bolt'
      ? 0.62
      : kind === 'crit_overcharge'
      ? 0.48
      : 0.4;

  if (Math.floor(prevT * freq) === Math.floor(session.elapsed * freq)) return;

  const mult = hybrid.tier === 'SSS' ? 1.25 : hybrid.tier === 'SS' ? 1.0 : 0.78;
  const dmg = Math.max(8, Math.round(dmgBase * mult * (0.75 + hybrid.dmgPct)));

  if (kind === 'cryo_aura' || kind === 'shock_ram' || kind === 'void_siphon') {
    const r = kind === 'shock_ram' ? 148 : 168;
    session.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 16,
      maxRadius: r,
      life: 0.34,
      maxLife: 0.34,
      color: kind === 'cryo_aura' ? '#38bdf8' : kind === 'void_siphon' ? '#c084fc' : hybrid.primaryColor,
      lineWidth: 3.5,
    });
    let hitAny = false;
    for (const e of session.enemies) {
      if (e.hp <= 0 || !distSqWithin(e.x, e.y, p.x, p.y, r + e.radius)) continue;
      hitAny = true;
      if (kind === 'cryo_aura') {
        e.slowTimer = Math.max(e.slowTimer || 0, e.isBoss ? 0.9 : 2.1);
        e.stunTimer = Math.max(e.stunTimer || 0, e.isBoss ? 0.16 : 0.45);
      }
      if (kind === 'shock_ram') {
        const ka = Math.atan2(e.y - p.y, e.x - p.x);
        e.x += Math.cos(ka) * (e.isBoss ? 4 : 26);
        e.y += Math.sin(ka) * (e.isBoss ? 4 : 26);
      }
      damageEnemy(session, e, dmg, kind === 'void_siphon', cb);
    }
    if (kind === 'void_siphon' && hitAny && p.hp < p.maxHp) {
      p.hp = Math.min(p.maxHp, p.hp + Math.max(4, Math.round(p.maxHp * 0.025)));
    }
  } else if (kind === 'crit_overcharge' || kind === 'plasma_bolt') {
    let hitCount = 0;
    const maxTargets = kind === 'crit_overcharge' ? 3 : 4;
    for (const e of session.enemies) {
      if (e.hp <= 0 || !distSqWithin(e.x, e.y, p.x, p.y, 280)) continue;
      pushLightningArcSafe(session, {
        x1: p.x,
        y1: p.y - 6,
        x2: e.x,
        y2: e.y,
        life: 0.18,
        color: hitCount % 2 === 0 ? hybrid.primaryColor : hybrid.secondaryColor,
      });
      damageEnemy(session, e, dmg, kind === 'crit_overcharge', cb);
      if (++hitCount >= maxTargets) break;
    }
  } else {
    // ember_trail / rapid_barrage
    const count = kind === 'rapid_barrage' ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const a = kind === 'ember_trail' ? p.aimAngle + Math.PI + (Math.random() - 0.5) * 0.6 : p.aimAngle + (i === 0 ? -0.22 : 0.22);
      session.projectiles.push({
        x: p.x + Math.cos(a) * 18,
        y: p.y + Math.sin(a) * 18,
        vx: Math.cos(a) * (kind === 'ember_trail' ? 130 : 480),
        vy: Math.sin(a) * (kind === 'ember_trail' ? 130 : 480),
        radius: 6.5,
        dmg: Math.round(dmg * 0.85),
        isCrit: false,
        isFireball: kind === 'ember_trail',
        projKind: kind === 'ember_trail' ? 'dragon_fireball' : 'tesla_orb',
        angle: a,
        color: i % 2 === 0 ? hybrid.primaryColor : hybrid.secondaryColor,
        glowColor: hybrid.secondaryColor,
        starTier: 2,
        life: kind === 'ember_trail' ? 0.72 : 0.82,
        maxLife: kind === 'ember_trail' ? 0.72 : 0.82,
        pierce: 2,
        aoeRadius: kind === 'ember_trail' ? 42 : 18,
        isHoming: kind === 'rapid_barrage',
        hitSet: new Set(),
      });
    }
  }
}

function updateGearUnlockableSkills(
  session: GameSession,
  persist: PersistentState,
  dt: number,
  cb: EngineCallbacks,
  input?: InputState
) {
  let gs = gearSkillTimers.get(session);
  if (!gs) {
    gs = { g1: 1.5, g2: 2.2, g3: 4.5, v1: 2.0, v2: 2.5, v3: 5.5, celResCd: 0, abCorrTick: 0 };
    gearSkillTimers.set(session, gs);
  }
  if (gs.celResCd > 0) gs.celResCd = Math.max(0, gs.celResCd - dt);
  if (gs.abCorrTick > 0) gs.abCorrTick = Math.max(0, gs.abCorrTick - dt);

  const p = session.player;
  const gStats = getEquippedGunStats(persist);
  const vStats = getEquippedVehicleStats(persist);
  const shStats = getEquippedShieldStats(persist);
  const dmgBase = getCurrentDamage(session, persist).amount;
  const aimAngle = getAimAngle(session, input, 560);
  const gSkillLv = gStats.skillLv || 1;
  const vSkillLv = vStats.skillLv || 1;

  // Unlocked Gun 3 Skills (Tiers at lv >= 2, 3, 4)
  if (!gStats.isEmpty && gSkillLv >= 2 && !session.autoFirePaused) {
    gs.g1 -= dt;
    if (gs.g1 <= 0) {
      gs.g1 = Math.max(1.8, 3.6 * gStats.cdrMult);
      if (gStats.gun.isMelee) {
        pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 14, maxRadius: 155, life: 0.28, maxLife: 0.28, color: gStats.gun.badgeColor, lineWidth: 5 });
        const g1Dmg = Math.round(dmgBase * 2.2 * gStats.skillMult);
        for (const e of session.enemies) {
          if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, 155 + e.radius)) {
            damageEnemy(session, e, g1Dmg, true, cb);
          }
        }
      } else {
        for (let i = -1; i <= 1; i++) {
          const a = aimAngle + i * 0.28;
          pushProjectileSafe(session, {
            x: p.x + Math.cos(a) * 16,
            y: p.y + Math.sin(a) * 16,
            vx: Math.cos(a) * 560,
            vy: Math.sin(a) * 560,
            radius: 9,
            dmg: Math.round(dmgBase * 1.65 * gStats.skillMult),
            isCrit: true,
            isFireball: !!gStats.gun.isFireball,
            projKind: 'silver_piercer',
            angle: a,
            color: gStats.bulletColor,
            glowColor: gStats.bulletGlowColor,
            life: 1.0,
            maxLife: 1.0,
            pierce: 6,
            aoeRadius: 36,
            hitSet: new Set(),
          });
        }
      }
    }
  }
  if (!gStats.isEmpty && gSkillLv >= 3 && !session.autoFirePaused) {
    gs.g2 -= dt;
    if (gs.g2 <= 0) {
      gs.g2 = Math.max(2.0, 3.4 * gStats.cdrMult);
      const isElec = gStats.gun.id === 'tesla_coil' || gStats.gun.id === 'shock_baton' || gStats.gun.id === 'railgun_hyper';
      const isCryo = !!gStats.gun.isCryoBeam || gStats.gun.id === 'cryo_launcher';
      if (isElec) {
        let cx = p.x;
        let cy = p.y;
        let hitCount = 0;
        const elecDmg = Math.round(dmgBase * 2.1 * gStats.skillMult);
        for (const t of session.enemies) {
          if (t.hp <= 0 || !distSqWithin(t.x, t.y, p.x, p.y, 360)) continue;
          pushLightningArcSafe(session, { x1: cx, y1: cy, x2: t.x, y2: t.y, life: 0.2, color: '#00f0ff' });
          t.stunTimer = Math.max(t.stunTimer, 0.7);
          damageEnemy(session, t, elecDmg, true, cb);
          cx = t.x;
          cy = t.y;
          if (++hitCount >= 4) break;
        }
      } else if (isCryo) {
        pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 14, maxRadius: 165, life: 0.34, maxLife: 0.34, color: '#74c0fc', lineWidth: 5 });
        const cryoDmg = Math.round(dmgBase * 1.9 * gStats.skillMult);
        for (const e of session.enemies) {
          if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, 165 + e.radius)) {
            e.slowTimer = Math.max(e.slowTimer, 3.0);
            e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.35 : 1.1);
            damageEnemy(session, e, cryoDmg, true, cb);
          }
        }
      } else {
        const dx = Math.cos(aimAngle);
        const dy = Math.sin(aimAngle);
        pushLaserBeamSafe(session, { x1: p.x, y1: p.y, x2: p.x + dx * 680, y2: p.y + dy * 680, width: 16, color: '#ffd43b', life: 0.24, maxLife: 0.24 });
        const beamDmg = Math.round(dmgBase * 2.5 * gStats.skillMult);
        for (const e of session.enemies) {
          if (e.hp <= 0) continue;
          const ex = e.x - p.x;
          const ey = e.y - p.y;
          const proj = ex * dx + ey * dy;
          if (proj >= 0 && proj <= 680 && Math.abs(ex * dy - ey * dx) <= 22 + e.radius) {
            damageEnemy(session, e, beamDmg, true, cb);
          }
        }
      }
    }
  }
  if (!gStats.isEmpty && gSkillLv >= 4 && !session.autoFirePaused) {
    gs.g3 -= dt;
    if (gs.g3 <= 0) {
      gs.g3 = Math.max(3.4, 5.8 * gStats.cdrMult);
      for (let i = 0; i < 12; i++) {
        const a = aimAngle + (i * Math.PI * 2) / 12;
        pushProjectileSafe(session, {
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * 580,
          vy: Math.sin(a) * 580,
          radius: 9,
          dmg: Math.round(dmgBase * 1.8 * gStats.skillMult),
          isCrit: true,
          isFireball: true,
          projKind: 'laser_bullet',
          angle: a,
          color: '#ff4d4f',
          glowColor: '#ffd43b',
          life: 0.95,
          maxLife: 0.95,
          pierce: 6,
          aoeRadius: 38,
          hitSet: new Set(),
        });
      }
    }
  }

  // Unlocked Vehicle 3 Skills (Tiers at lv >= 2, 3, 4)
  if (vSkillLv >= 2) {
    gs.v1 -= dt;
    if (gs.v1 <= 0) {
      gs.v1 = Math.max(2.2, 4.0 * vStats.cdrMult);
      pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 14, maxRadius: 150, life: 0.3, maxLife: 0.3, color: vStats.veh.badgeColor, lineWidth: 5 });
      const v1Dmg = Math.round(dmgBase * 1.85 * vStats.skillMult);
      for (const e of session.enemies) {
        if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, 150 + e.radius)) {
          const ka = Math.atan2(e.y - p.y, e.x - p.x);
          e.x += Math.cos(ka) * (e.isBoss ? 8 : 42);
          e.y += Math.sin(ka) * (e.isBoss ? 8 : 42);
          damageEnemy(session, e, v1Dmg, true, cb);
        }
      }
    }
  }
  if (vSkillLv >= 3) {
    gs.v2 -= dt;
    if (gs.v2 <= 0 && session.enemies.length > 0) {
      gs.v2 = Math.max(1.8, 3.2 * vStats.cdrMult);
      let hitCount = 0;
      const v2Dmg = Math.round(dmgBase * 2.1 * vStats.skillMult);
      for (const t of session.enemies) {
        if (t.hp <= 0 || !distSqWithin(t.x, t.y, p.x, p.y, 520)) continue;
        pushLaserBeamSafe(session, { x1: p.x, y1: p.y - 8, x2: t.x, y2: t.y, width: 10, color: '#00f0ff', life: 0.2, maxLife: 0.2 });
        damageEnemy(session, t, v2Dmg, true, cb);
        if (++hitCount >= 4) break;
      }
    }
  }
  if (vSkillLv >= 4) {
    gs.v3 -= dt;
    if (gs.v3 <= 0) {
      gs.v3 = Math.max(4.0, 7.0 * vStats.cdrMult);
      p.shieldTimer = Math.max(p.shieldTimer, 2.0);
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI * 2) / 10;
        pushProjectileSafe(session, {
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * 460,
          vy: Math.sin(a) * 460,
          radius: 10,
          dmg: Math.round(dmgBase * 2.0 * vStats.skillMult),
          isCrit: true,
          isFireball: true,
          projKind: 'bomb',
          color: '#ffd43b',
          glowColor: '#ff922b',
          life: 0.65,
          maxLife: 0.65,
          pierce: 2,
          aoeRadius: 64,
          hitSet: new Set(),
        });
      }
    }
  }

  // Risk Forge Bonus Skills (25% Jackpot Buff from Máy Rèn May Rủi!)
  const riskTick = (session.skillTimers.riskSkillTick ?? 2.2) - dt;
  if (riskTick <= 0 && session.enemies.length > 0) {
    session.skillTimers.riskSkillTick = 2.8;
    const eqAtts = persist.equippedAttachments || {};
    const anyAttRisk =
      (eqAtts.chainsaw && hasRiskBonusSkill(persist, 'attachment', 'chainsaw')) ||
      (eqAtts.barbed_wire && hasRiskBonusSkill(persist, 'attachment', 'barbed_wire')) ||
      (eqAtts.ram_spikes && hasRiskBonusSkill(persist, 'attachment', 'ram_spikes')) ||
      (eqAtts.tesla_grid && hasRiskBonusSkill(persist, 'attachment', 'tesla_grid')) ||
      (eqAtts.spinning_scythes && hasRiskBonusSkill(persist, 'attachment', 'spinning_scythes'));

    if (!gStats.isEmpty && gStats.hasRiskSkill) {
      for (let i = 0; i < 3; i++) {
        const a = aimAngle + (i - 1) * 0.22;
        pushProjectileSafe(session, {
          x: p.x + Math.cos(a) * 18,
          y: p.y + Math.sin(a) * 18,
          vx: Math.cos(a) * 620,
          vy: Math.sin(a) * 620,
          radius: 10,
          dmg: Math.round(dmgBase * 2.4),
          isCrit: true,
          isFireball: false,
          projKind: 'silver_piercer',
          angle: a,
          color: '#ffec99',
          glowColor: '#fcc419',
          life: 1.05,
          maxLife: 1.05,
          pierce: 8,
          aoeRadius: 42,
          hitSet: new Set(),
        });
      }
    }

    if (vStats.hasRiskSkill) {
      pushShockwaveSafe(session, {
        x: p.x,
        y: p.y,
        radius: 18,
        maxRadius: 180,
        life: 0.34,
        maxLife: 0.34,
        color: '#fcc419',
        lineWidth: 5,
      });
      for (const e of session.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 180 + e.radius) {
          const ka = Math.atan2(e.y - p.y, e.x - p.x);
          e.x += Math.cos(ka) * (e.isBoss ? 10 : 44);
          e.y += Math.sin(ka) * (e.isBoss ? 10 : 44);
          damageEnemy(session, e, Math.round(dmgBase * 2.2), true, cb);
        }
      }
    }

    if (shStats && shStats.hasRiskSkill) {
      const targets = session.enemies.filter((e) => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 320).slice(0, 4);
      for (const t of targets) {
        session.lightningArcs.push({ x1: p.x, y1: p.y, x2: t.x, y2: t.y, life: 0.22, color: '#66d9e8' });
        damageEnemy(session, t, Math.round(dmgBase * 2.1), true, cb);
      }
      if (targets.length > 0) {
        p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.03));
      }
    }

    if (anyAttRisk) {
      for (let i = 0; i < 4; i++) {
        const a = session.elapsed * 2 + (i * Math.PI) / 2;
        session.projectiles.push({
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * 440,
          vy: Math.sin(a) * 440,
          radius: 12,
          dmg: Math.round(dmgBase * 2.0),
          isCrit: true,
          isFireball: false,
          projKind: 'phantom_shuriken',
          angle: a,
          color: '#f06595',
          glowColor: '#fcc419',
          life: 0.85,
          maxLife: 0.85,
          pierce: 9,
          aoeRadius: 34,
          hitSet: new Set(),
        });
      }
    }
  } else {
    session.skillTimers.riskSkillTick = riskTick;
  }
}

function updatePortalsAndShadowBosses(
  session: GameSession,
  persist: PersistentState,
  dt: number,
  viewW: number,
  viewH: number,
  cb: EngineCallbacks
) {
  const p = session.player;
  const dmgBase = getCurrentDamage(session, persist).amount;

  // 1. Update Dimensional Portals (both Enemy 5-Boss Portals & Player Ally Portals)
  for (let i = session.voidPortals.length - 1; i >= 0; i--) {
    const pt = session.voidPortals[i];
    pt.life -= dt;
    pt.phase = (pt.phase || 0) + dt * 4.2;
    pt.angle = (pt.angle || 0) + dt * 2.8;

    if (pt.spawnDelay !== undefined) {
      pt.spawnDelay -= dt;
      if (pt.spawnDelay <= 0 && !pt.spawnedBoss) {
        pt.spawnedBoss = true;
        if (pt.kind === 'ally') {
          const variants: BossVariant[] = ['sky_fire_dragon', 'void_emperor', 'shadow_blade', 'boss_fire_dragon', 'overlord', 'lich_king'];
          const v = pt.bossVariant || variants[i % variants.length];
          session.shadowBossSummons.push({
            id: session.nextEnemyId++,
            x: pt.x,
            y: pt.y,
            variant: v,
            name: 'BOSS BÓNG TỐI',
            color: pt.color || '#ff2a4b',
            life: 22.0,
            maxLife: 22.0,
            attackTimer: 0.25,
            facingX: 1,
          });
          session.shockwaves.push({ x: pt.x, y: pt.y, radius: 14, maxRadius: 110, life: 0.35, maxLife: 0.35, color: '#ff2a4b', lineWidth: 5 });
        } else {
          // Enemy Boss Portal: spawn an ultra-tanky Boss right out of the portal!
          const countBefore = session.enemies.length;
          spawnBossEnemy(session, viewW, viewH, persist, cb, pt.portalBossMult || 6.0, true, pt.bossVariant);
          if (session.enemies.length > countBefore) {
            const spawned = session.enemies[session.enemies.length - 1];
            spawned.x = pt.x;
            spawned.y = pt.y;
          }
          session.shockwaves.push({ x: pt.x, y: pt.y, radius: 18, maxRadius: 140, life: 0.4, maxLife: 0.4, color: '#cc5de8', lineWidth: 6 });
        }
      }
    }
    if (pt.life <= 0) {
      session.voidPortals.splice(i, 1);
    }
  }

  // 2. Update Player Ally Shadow Boss Summons
  for (let i = session.shadowBossSummons.length - 1; i >= 0; i--) {
    const sb = session.shadowBossSummons[i];
    sb.life -= dt;
    if (sb.life <= 0) {
      session.shadowBossSummons.splice(i, 1);
      continue;
    }

    let target: EnemyEntity | null = null;
    let bestD = 720;
    for (const e of session.enemies) {
      if (e.hp <= 0) continue;
      const d = Math.hypot(e.x - sb.x, e.y - sb.y);
      if (d < bestD) {
        bestD = d;
        target = e;
      }
    }

    if (target) {
      const dx = target.x - sb.x;
      const dy = target.y - sb.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      sb.facingX = dx >= 0 ? 1 : -1;
      if (dist > 90) {
        sb.x += (dx / dist) * 235 * dt;
        sb.y += (dy / dist) * 235 * dt;
      }
      sb.attackTimer -= dt;
      if (sb.attackTimer <= 0) {
        sb.attackTimer = 0.42;
        const a = Math.atan2(dy, dx);
        session.laserBeams.push({ x1: sb.x, y1: sb.y, x2: target.x, y2: target.y, width: 14, color: sb.color, life: 0.2, maxLife: 0.2 });
        damageEnemy(session, target, Math.round(dmgBase * 5.2), true, cb);
        for (let k = -1; k <= 1; k++) {
          const sa = a + k * 0.22;
          session.projectiles.push({
            x: sb.x,
            y: sb.y,
            vx: Math.cos(sa) * 540,
            vy: Math.sin(sa) * 540,
            radius: 14,
            dmg: Math.round(dmgBase * 3.4),
            isCrit: true,
            isFireball: false,
            projKind: 'crimson_slash',
            angle: sa,
            color: sb.color,
            glowColor: '#ffffff',
            life: 0.72,
            maxLife: 0.72,
            pierce: 99,
            aoeRadius: 36,
            hitSet: new Set(),
          });
        }
      }
    } else {
      const orbitA = session.elapsed * 1.4 + i * 1.25;
      const gx = p.x + Math.cos(orbitA) * 115;
      const gy = p.y + Math.sin(orbitA) * 115;
      sb.facingX = gx >= sb.x ? 1 : -1;
      sb.x += (gx - sb.x) * Math.min(1, dt * 4);
      sb.y += (gy - sb.y) * Math.min(1, dt * 4);
    }
  }
}

function updateHeroExclusiveSkills(
  session: GameSession,
  persist: PersistentState,
  dt: number,
  cb: EngineCallbacks,
  input?: InputState
) {
  const p = session.player;
  const dmgInfo = getCurrentDamage(session, persist);

  let nearest: EnemyEntity | null = null;
  let nearestDist = 520;
  let strongest: EnemyEntity | null = null;
  let maxHpFound = -1;

  for (const e of session.enemies) {
    if (e.hp <= 0) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = e;
    }
    if (d < 440 && e.hp > maxHpFound) {
      maxHpFound = e.hp;
      strongest = e;
    }
  }
  const aimAngle = getAimAngle(session, input, 520);

  const earthLv = p.skills.war_earthshaker || 0;
  if (earthLv > 0) {
    session.skillTimers.earthshaker -= dt;
    if (session.skillTimers.earthshaker <= 0) {
      session.skillTimers.earthshaker = Math.max(1.25, (2.8 - earthLv * 0.25) * p.starCdrMult);
      const rad = Math.round((115 + earthLv * 18) * p.starAoeMult);
      const mult = getSkillStarMultiplier(session, 'war_earthshaker');
      session.shockwaves.push({ x: p.x, y: p.y, radius: 14, maxRadius: rad, life: 0.34, maxLife: 0.34, color: '#ff6b6b', lineWidth: 5 });
      session.screenShake = Math.max(session.screenShake, 4);
      for (const e of session.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= rad + e.radius) {
          const ka = Math.atan2(e.y - p.y, e.x - p.x);
          e.x += Math.cos(ka) * (e.isBoss ? 10 : 48);
          e.y += Math.sin(ka) * (e.isBoss ? 10 : 48);
          damageEnemy(session, e, Math.round(dmgInfo.amount * (1.25 + earthLv * 0.28) * mult), dmgInfo.isCrit, cb);
        }
      }
    }
  }

  const cleaveLv = p.skills.war_titan_cleave || 0;
  if (cleaveLv > 0) {
    session.skillTimers.titanCleave -= dt;
    if (session.skillTimers.titanCleave <= 0) {
      session.skillTimers.titanCleave = Math.max(1.0, (2.3 - cleaveLv * 0.22) * p.starCdrMult);
      const mult = getSkillStarMultiplier(session, 'war_titan_cleave');
      session.projectiles.push({
        x: p.x + Math.cos(aimAngle) * 14,
        y: p.y + Math.sin(aimAngle) * 14,
        vx: Math.cos(aimAngle) * 410,
        vy: Math.sin(aimAngle) * 410,
        radius: 26 + cleaveLv * 3,
        dmg: Math.round(dmgInfo.amount * (1.45 + cleaveLv * 0.3) * mult),
        isCrit: true,
        isFireball: false,
        projKind: 'crescent_slash',
        angle: aimAngle,
        knockback: 28,
        color: '#ff922b',
        life: 0.9,
        maxLife: 0.9,
        pierce: 99,
        aoeRadius: 0,
        hitSet: new Set(),
      });
    }
  }

  const trapLv = p.skills.rng_frost_trap || 0;
  if (trapLv > 0) {
    session.skillTimers.frostTrap -= dt;
    if (session.skillTimers.frostTrap <= 0) {
      session.skillTimers.frostTrap = Math.max(1.4, (3.1 - trapLv * 0.28) * p.starCdrMult);
      const mult = getSkillStarMultiplier(session, 'rng_frost_trap');
      session.hazardZones.push({
        x: p.x + (Math.random() - 0.5) * 32,
        y: p.y + (Math.random() - 0.5) * 32,
        radius: Math.round((36 + trapLv * 4) * p.starAoeMult),
        life: 8.5,
        maxLife: 8.5,
        tickTimer: 0.08,
        dmg: Math.round(dmgInfo.amount * (1.35 + trapLv * 0.25) * mult),
        kind: 'player_frost_trap',
        color: '#74c0fc',
        triggered: false,
      });
    }
  }

  const hawkLv = p.skills.rng_hawk_companion || 0;
  if (hawkLv > 0 && session.hawks.length > 0) {
    const mult = getSkillStarMultiplier(session, 'rng_hawk_companion');
    for (let i = 0; i < session.hawks.length; i++) {
      const hk = session.hawks[i];
      hk.orbitAngle += dt * 3.1;
      hk.wingPhase += dt * 16;
      hk.attackCd -= dt;
      let prey: EnemyEntity | null = null;
      let minD = 340;
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < minD) {
          minD = d;
          prey = e;
        }
      }
      const goalX = prey ? prey.x : p.x + Math.cos(hk.orbitAngle) * (62 + i * 12);
      const goalY = prey ? prey.y - 12 : p.y + Math.sin(hk.orbitAngle) * (62 + i * 12);
      hk.facingX = goalX >= hk.x ? 1 : -1;
      hk.x += (goalX - hk.x) * Math.min(1, dt * 8.5);
      hk.y += (goalY - hk.y) * Math.min(1, dt * 8.5);

      if (prey && hk.attackCd <= 0 && Math.hypot(prey.x - hk.x, prey.y - hk.y) <= prey.radius + 26) {
        hk.attackCd = Math.max(0.38, 0.88 - hawkLv * 0.1);
        damageEnemy(session, prey, Math.round(dmgInfo.amount * (1.25 + hawkLv * 0.25) * mult), true, cb);
      }
    }
  }

  const windLv = p.skills.rng_tailwind || 0;
  if (windLv > 0) {
    session.skillTimers.tailwind -= dt;
    if (session.skillTimers.tailwind <= 0) {
      session.skillTimers.tailwind = Math.max(1.3, (2.7 - windLv * 0.24) * p.starCdrMult);
      const mult = getSkillStarMultiplier(session, 'rng_tailwind');
      session.projectiles.push({
        x: p.x + Math.cos(aimAngle) * 16,
        y: p.y + Math.sin(aimAngle) * 16,
        vx: Math.cos(aimAngle) * 460,
        vy: Math.sin(aimAngle) * 460,
        radius: 22 + windLv * 3,
        dmg: Math.round(dmgInfo.amount * (0.9 + windLv * 0.2) * mult),
        isCrit: false,
        isFireball: false,
        projKind: 'wind_gust',
        angle: aimAngle,
        knockback: 60,
        color: '#a9e34b',
        life: 0.72,
        maxLife: 0.72,
        pierce: 99,
        aoeRadius: 0,
        hitSet: new Set(),
      });
    }
  }

  const mistLv = p.skills.thf_poison_mist || 0;
  if (mistLv > 0) {
    session.skillTimers.poisonMist -= dt;
    if (session.skillTimers.poisonMist <= 0) {
      session.skillTimers.poisonMist = Math.max(0.55, 1.15 - mistLv * 0.1);
      const mult = getSkillStarMultiplier(session, 'thf_poison_mist');
      session.hazardZones.push({
        x: p.x,
        y: p.y,
        radius: Math.round((46 + mistLv * 7) * p.starAoeMult),
        life: 2.8,
        maxLife: 2.8,
        tickTimer: 0.15,
        dmg: Math.max(5, Math.round(dmgInfo.amount * (0.34 + mistLv * 0.08) * mult)),
        kind: 'player_poison_mist',
        color: '#38d9a9',
      });
    }
  }

  const cloneLv = p.skills.thf_shadow_clone || 0;
  if (cloneLv > 0 && session.shadowClones.length > 0) {
    const mult = getSkillStarMultiplier(session, 'thf_shadow_clone');
    for (let i = 0; i < session.shadowClones.length; i++) {
      const sc = session.shadowClones[i];
      sc.orbitAngle += dt * 2.4;
      const gx = p.x + Math.cos(sc.orbitAngle) * (54 + i * 10);
      const gy = p.y + Math.sin(sc.orbitAngle) * (54 + i * 10);
      sc.facingX = gx >= sc.x ? 1 : -1;
      sc.x += (gx - sc.x) * Math.min(1, dt * 10);
      sc.y += (gy - sc.y) * Math.min(1, dt * 10);
      sc.throwCd -= dt;
      if (sc.throwCd <= 0 && nearest) {
        sc.throwCd = Math.max(0.32, 0.78 - cloneLv * 0.09);
        const a = Math.atan2(nearest.y - sc.y, nearest.x - sc.x);
        session.projectiles.push({
          x: sc.x,
          y: sc.y,
          vx: Math.cos(a) * 480,
          vy: Math.sin(a) * 480,
          radius: 6,
          dmg: Math.round(dmgInfo.amount * (0.7 + cloneLv * 0.16) * mult),
          isCrit: true,
          isFireball: false,
          projKind: 'phantom_shuriken',
          angle: a,
          color: '#da77f2',
          life: 0.85,
          maxLife: 0.85,
          pierce: 2,
          aoeRadius: 0,
          hitSet: new Set(),
        });
      }
    }
  }

  const smokeLv = p.skills.thf_smoke_bomb || 0;
  if (smokeLv > 0) {
    session.skillTimers.smokeBomb -= dt;
    if (session.skillTimers.smokeBomb <= 0) {
      session.skillTimers.smokeBomb = Math.max(1.6, (3.2 - smokeLv * 0.25) * p.starCdrMult);
      const rad = Math.round((125 + smokeLv * 14) * p.starAoeMult);
      const mult = getSkillStarMultiplier(session, 'thf_smoke_bomb');
      p.dashCooldown = Math.max(0, p.dashCooldown - p.dashMaxCooldown * 0.1 * smokeLv);
      p.heroSkillCooldown = Math.max(0, p.heroSkillCooldown - p.heroSkillMaxCooldown * 0.08 * smokeLv);
      session.shockwaves.push({ x: p.x, y: p.y, radius: 14, maxRadius: rad, life: 0.36, maxLife: 0.36, color: '#b197fc', lineWidth: 4 });
      for (const e of session.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= rad + e.radius) {
          e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.65 : 1.5);
          damageEnemy(session, e, Math.round(dmgInfo.amount * (0.75 + smokeLv * 0.18) * mult), false, cb);
        }
      }
    }
  }

  const orbLv = p.skills.wiz_arcane_orb || 0;
  if (orbLv > 0) {
    session.arcaneOrbAngle += dt * (2.6 + orbLv * 0.35);
    session.skillTimers.arcaneOrbHit -= dt;
    if (session.skillTimers.arcaneOrbHit <= 0) {
      session.skillTimers.arcaneOrbHit = 0.2;
      const orbCount = Math.min(6, orbLv + 1);
      const orbR = 92;
      const mult = getSkillStarMultiplier(session, 'wiz_arcane_orb');
      const orbDmg = Math.round(dmgInfo.amount * (0.95 + orbLv * 0.22) * mult);
      for (let o = 0; o < orbCount; o++) {
        const a = session.arcaneOrbAngle + (o * Math.PI * 2) / orbCount;
        const ox = p.x + Math.cos(a) * orbR;
        const oy = p.y + Math.sin(a) * orbR;
        for (const e of session.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - ox, e.y - oy) <= e.radius + 16) {
            damageEnemy(session, e, orbDmg, dmgInfo.isCrit, cb);
          }
        }
      }
    }
  }

  const frostLv = p.skills.wiz_frost_nova || 0;
  if (frostLv > 0) {
    session.skillTimers.frostNova -= dt;
    if (session.skillTimers.frostNova <= 0) {
      session.skillTimers.frostNova = Math.max(1.9, (4.0 - frostLv * 0.32) * p.starCdrMult);
      const rad = Math.round((175 + frostLv * 22) * p.starAoeMult);
      const mult = getSkillStarMultiplier(session, 'wiz_frost_nova');
      session.shockwaves.push({ x: p.x, y: p.y, radius: 18, maxRadius: rad, life: 0.42, maxLife: 0.42, color: '#66d9e8', lineWidth: 5 });
      for (const e of session.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= rad + e.radius) {
          e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.7 : 1.6);
          e.slowTimer = Math.max(e.slowTimer, 3.6);
          damageEnemy(session, e, Math.round(dmgInfo.amount * (1.1 + frostLv * 0.24) * mult), false, cb);
        }
      }
    }
  }

  const laserLv = p.skills.wiz_laser_beam || 0;
  if (laserLv > 0) {
    session.skillTimers.laserBeam -= dt;
    if (session.skillTimers.laserBeam <= 0) {
      session.skillTimers.laserBeam = Math.max(1.25, (2.85 - laserLv * 0.24) * p.starCdrMult);
      const beamLen = 460;
      const dx = Math.cos(aimAngle);
      const dy = Math.sin(aimAngle);
      const halfW = 14 + laserLv * 3;
      const mult = getSkillStarMultiplier(session, 'wiz_laser_beam');
      session.laserBeams.push({
        x1: p.x,
        y1: p.y,
        x2: p.x + dx * beamLen,
        y2: p.y + dy * beamLen,
        width: halfW * 1.4,
        color: '#e599f7',
        life: 0.24,
        maxLife: 0.24,
      });
      const beamDmg = Math.round(dmgInfo.amount * (1.65 + laserLv * 0.34) * mult);
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        const ex = e.x - p.x;
        const ey = e.y - p.y;
        const proj = ex * dx + ey * dy;
        if (proj >= 0 && proj <= beamLen && Math.abs(ex * dy - ey * dx) <= halfW + e.radius) {
          damageEnemy(session, e, beamDmg, true, cb);
        }
      }
    }
  }

  const consLv = p.skills.pal_consecration || 0;
  if (consLv > 0) {
    session.skillTimers.consecration -= dt;
    if (session.skillTimers.consecration <= 0) {
      session.skillTimers.consecration = 0.36;
      const rad = Math.round((92 + consLv * 14) * p.starAoeMult);
      const mult = getSkillStarMultiplier(session, 'pal_consecration');
      const dmg = Math.max(5, Math.round(dmgInfo.amount * (0.42 + consLv * 0.14) * mult));
      for (const e of session.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= rad + e.radius) {
          const ka = Math.atan2(e.y - p.y, e.x - p.x);
          e.x += Math.cos(ka) * (e.isBoss ? 2 : 9);
          e.y += Math.sin(ka) * (e.isBoss ? 2 : 9);
          damageEnemy(session, e, dmg, false, cb);
        }
      }
    }
  }

  const guardLv = p.skills.pal_guardian_angel || 0;
  if (guardLv > 0) {
    session.guardianAngle -= dt * 3.1;
    const shieldCount = Math.min(5, guardLv + 1);
    const orbitR = 68;
    const mult = getSkillStarMultiplier(session, 'pal_guardian_angel');
    for (let sIdx = 0; sIdx < shieldCount; sIdx++) {
      const a = session.guardianAngle + (sIdx * Math.PI * 2) / shieldCount;
      const sx = p.x + Math.cos(a) * orbitR;
      const sy = p.y + Math.sin(a) * orbitR;
      for (let epIdx = session.enemyProjectiles.length - 1; epIdx >= 0; epIdx--) {
        const ep = session.enemyProjectiles[epIdx];
        if (Math.hypot(ep.x - sx, ep.y - sy) <= ep.radius + 16) {
          session.enemyProjectiles.splice(epIdx, 1);
          session.particles.push({ x: sx, y: sy, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, size: 5, color: '#fff3bf', life: 0.25, maxLife: 0.25 });
        }
      }
      for (const e of session.enemies) {
        if (e.hp > 0 && e.hitFlash <= 0 && Math.hypot(e.x - sx, e.y - sy) <= e.radius + 14) {
          const ka = Math.atan2(e.y - p.y, e.x - p.x);
          e.x += Math.cos(ka) * (e.isBoss ? 4 : 20);
          e.y += Math.sin(ka) * (e.isBoss ? 4 : 20);
          damageEnemy(session, e, Math.round(dmgInfo.amount * (0.8 + guardLv * 0.16) * mult), false, cb);
        }
      }
    }
  }

  const smiteLv = p.skills.pal_smite_pillar || 0;
  if (smiteLv > 0) {
    session.skillTimers.smitePillar -= dt;
    if (session.skillTimers.smitePillar <= 0 && strongest) {
      session.skillTimers.smitePillar = Math.max(1.25, (2.75 - smiteLv * 0.24) * p.starCdrMult);
      const rad = Math.round((70 + smiteLv * 10) * p.starAoeMult);
      const mult = getSkillStarMultiplier(session, 'pal_smite_pillar');
      session.smitePillars.push({ x: strongest.x, y: strongest.y, radius: rad * 0.65, color: '#ffd43b', life: 0.35, maxLife: 0.35 });
      session.shockwaves.push({ x: strongest.x, y: strongest.y, radius: 10, maxRadius: rad, life: 0.3, maxLife: 0.3, color: '#fcc419', lineWidth: 4 });
      for (const e of session.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - strongest.x, e.y - strongest.y) <= rad + e.radius) {
          damageEnemy(session, e, Math.round(dmgInfo.amount * (1.85 + smiteLv * 0.35) * mult), true, cb);
        }
      }
    }
  }

  const graceLv = p.skills.pal_divine_grace || 0;
  if (graceLv > 0 && p.hp < p.maxHp) {
    p.regenAccum += 2.5 * graceLv * dt;
    if (p.regenAccum >= 1) {
      const heal = Math.floor(p.regenAccum);
      p.regenAccum -= heal;
      p.hp = Math.min(p.maxHp, p.hp + heal);
    }
  }

  // Celestial God Astral Wings: leave explosive stardust trail while moving
  const wingsLv = p.skills.cel_astral_wings || 0;
  if (wingsLv > 0 && Math.hypot(p.vx, p.vy) > 45 && Math.random() < dt * 7) {
    session.hazardZones.push({
      x: p.x,
      y: p.y + 8,
      radius: 44,
      life: 1.6,
      maxLife: 1.6,
      tickTimer: 0.2,
      dmg: Math.round(dmgInfo.amount * (0.9 + wingsLv * 0.25)),
      kind: 'player_holy',
      color: '#ffe066',
    });
  }

  // Abyss Sovereign Lãnh Địa Ăn Mòn (ab_void_corruption): creeping black zone burning mobs
  const corrLv = p.skills.ab_void_corruption || 0;
  if (corrLv > 0) {
    let gs = gearSkillTimers.get(session);
    if (!gs) {
      gs = { g1: 1.5, g2: 2.2, g3: 4.5, v1: 2.0, v2: 2.5, v3: 5.5, celResCd: 0, abCorrTick: 0 };
      gearSkillTimers.set(session, gs);
    }
    if (gs.abCorrTick <= 0) {
      gs.abCorrTick = 0.65;
      session.hazardZones.push({
        x: p.x,
        y: p.y,
        radius: 135 + corrLv * 18,
        life: 3.5,
        maxLife: 3.5,
        tickTimer: 0.2,
        dmg: Math.round(dmgInfo.amount * (1.2 + corrLv * 0.3)),
        kind: 'player_abyss_pool',
        color: '#ff1e3c',
      });
    }
  }

  // Eclipse Valkyrie Exclusive Skills: Solar Lances, Eclipse Crescents & Zenith Nova
  const evLanceLv = p.skills.ev_solar_lances || 0;
  if (evLanceLv > 0) {
    session.skillTimers.holyLance = (session.skillTimers.holyLance ?? 0.6) - dt;
    if (session.skillTimers.holyLance <= 0) {
      const isSolar = (session.valkyrieForm || 'solar') === 'solar';
      session.skillTimers.holyLance = Math.max(0.45, (isSolar ? 1.15 : 1.5) * p.starCdrMult);
      const count = Math.min(7, (isSolar ? 3 : 2) + Math.floor(evLanceLv / 2));
      const lanceDmg = Math.round(dmgInfo.amount * (1.7 + evLanceLv * 0.35) * getSkillStarMultiplier(session, 'ev_solar_lances'));
      for (let i = 0; i < count; i++) {
        const a = aimAngle + (i - (count - 1) / 2) * 0.16;
        pushProjectileSafe(session, {
          x: p.x + Math.cos(a) * 18,
          y: p.y + Math.sin(a) * 18,
          vx: Math.cos(a) * 580,
          vy: Math.sin(a) * 580,
          radius: 10,
          dmg: lanceDmg,
          isCrit: isSolar || dmgInfo.isCrit,
          isFireball: false,
          projKind: 'holy_lance',
          angle: a,
          color: '#ffd43b',
          glowColor: '#22d3ee',
          starTier: p.skillStars.ev_solar_lances || 2,
          life: 1.05,
          maxLife: 1.05,
          pierce: 6 + evLanceLv,
          aoeRadius: 34,
          hitSet: new Set(),
        });
      }
    }
  }

  const evCrescLv = p.skills.ev_eclipse_crescents || 0;
  if (evCrescLv > 0) {
    session.skillTimers.evCrescent = (session.skillTimers.evCrescent ?? 0.7) - dt;
    if (session.skillTimers.evCrescent <= 0) {
      const isEc = session.valkyrieForm === 'eclipse';
      session.skillTimers.evCrescent = Math.max(0.48, (isEc ? 1.05 : 1.55) * p.starCdrMult);
      const count = Math.min(6, (isEc ? 3 : 2) + Math.floor(evCrescLv / 2));
      const crescDmg = Math.round(dmgInfo.amount * (1.9 + evCrescLv * 0.4) * getSkillStarMultiplier(session, 'ev_eclipse_crescents'));
      for (let i = 0; i < count; i++) {
        const a = aimAngle + (i - (count - 1) / 2) * 0.24;
        pushProjectileSafe(session, {
          x: p.x + Math.cos(a) * 20,
          y: p.y + Math.sin(a) * 20,
          vx: Math.cos(a) * 500,
          vy: Math.sin(a) * 500,
          radius: 20 + evCrescLv * 2,
          dmg: crescDmg,
          isCrit: true,
          isFireball: false,
          projKind: 'crimson_slash',
          angle: a,
          color: '#cc5de8',
          glowColor: '#ff2a4b',
          starTier: p.skillStars.ev_eclipse_crescents || 2,
          life: 0.9,
          maxLife: 0.9,
          pierce: 99,
          aoeRadius: 38,
          hitSet: new Set(),
        });
      }
    }
  }

  const evZenithLv = p.skills.ev_zenith_nova || 0;
  if (evZenithLv > 0) {
    session.skillTimers.evZenithNova = (session.skillTimers.evZenithNova ?? 1.4) - dt;
    if (session.skillTimers.evZenithNova <= 0 && session.enemies.length > 0) {
      session.skillTimers.evZenithNova = Math.max(1.4, (3.2 - evZenithLv * 0.22) * p.starCdrMult);
      const isEc = session.valkyrieForm === 'eclipse';
      const novaCol = isEc ? '#cc5de8' : '#ffd43b';
      const novaRad = Math.round((155 + evZenithLv * 18) * p.starAoeMult);
      const novaDmg = Math.round(dmgInfo.amount * (3.1 + evZenithLv * 0.6) * getSkillStarMultiplier(session, 'ev_zenith_nova'));
      pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 14, maxRadius: novaRad, life: 0.45, maxLife: 0.45, color: novaCol, lineWidth: 7 });
      if (strongest) {
        pushSmitePillarSafe(session, { x: strongest.x, y: strongest.y, radius: 72, color: novaCol, life: 0.42, maxLife: 0.42 });
      }
      const nCount = queryEnemyGrid(p.x, p.y, novaRad + 20, _zoneGridBuf);
      for (let zi = 0; zi < nCount; zi++) {
        const e = _zoneGridBuf[zi];
        if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, novaRad + e.radius)) {
          damageEnemy(session, e, novaDmg, true, cb);
        }
      }
    }
  }
}

/**
 * Vũ Khí Mặc Định của từng Nhân Vật: luôn tự động tấn công từ đầu trận & thăng cấp theo Level!
 */
function updateHeroDefaultWeapon(
  session: GameSession,
  persist: PersistentState,
  dt: number,
  cb: EngineCallbacks,
  input?: InputState
) {
  const p = session.player;
  const lv = p.skills.hero_default_weapon || 1;
  if (lv <= 0) return;

  const starTier = p.skillStars.hero_default_weapon || 1;
  const mult = getSkillStarMultiplier(session, 'hero_default_weapon');
  const dmgInfo = getCurrentDamage(session, persist);
  const aimAngle = getAimAngle(session, input, 540);

  const orbitTicks = getOrbitHitTicks(session);

  if (session.heroId === 'warrior') {
    // Kiếm Xoay Thép: Đại kiếm xoay liên tục quanh xe chém quái + định kỳ phóng kiếm khí
    session.defaultWeaponOrbitAngle += dt * (3.7 + lv * 0.35);
    orbitTicks.warriorSword -= dt;
    if (orbitTicks.warriorSword <= 0) {
      orbitTicks.warriorSword = 0.09;
      const swordCount = Math.min(6, 1 + Math.floor(lv / 2) + (starTier >= 4 ? 1 : 0));
      const orbitR = 64 + lv * 4;
      const swordDmg = Math.max(8, Math.round(dmgInfo.amount * (0.95 + lv * 0.24) * mult));

      for (let sIdx = 0; sIdx < swordCount; sIdx++) {
        const a = session.defaultWeaponOrbitAngle + (sIdx * Math.PI * 2) / swordCount;
        const sx = p.x + Math.cos(a) * orbitR;
        const sy = p.y + Math.sin(a) * orbitR;
        for (const e of session.enemies) {
          if (e.hp > 0 && e.hitFlash <= 0 && distSqWithin(e.x, e.y, sx, sy, e.radius + 18)) {
            const ka = Math.atan2(e.y - p.y, e.x - p.x);
            e.x += Math.cos(ka) * (e.isBoss ? 3 : 14);
            e.y += Math.sin(ka) * (e.isBoss ? 3 : 14);
            damageEnemy(session, e, swordDmg, dmgInfo.isCrit, cb);
          }
        }
      }
    }

    session.skillTimers.defaultWeapon -= dt;
    if (session.skillTimers.defaultWeapon <= 0) {
      session.skillTimers.defaultWeapon = Math.max(0.75, (1.65 - lv * 0.13) * p.starCdrMult);
      pushProjectileSafe(session, {
        x: p.x + Math.cos(aimAngle) * 18,
        y: p.y + Math.sin(aimAngle) * 18,
        vx: Math.cos(aimAngle) * 390,
        vy: Math.sin(aimAngle) * 390,
        radius: 22 + lv * 2,
        dmg: Math.round(dmgInfo.amount * (1.2 + lv * 0.25) * mult),
        isCrit: true,
        isFireball: false,
        projKind: 'crescent_slash',
        angle: aimAngle,
        knockback: 26,
        color: '#ff8787',
        glowColor: '#ffd43b',
        starTier,
        life: 0.68,
        maxLife: 0.68,
        pierce: 99,
        aoeRadius: 0,
        hitSet: new Set(),
      });
    }
    return;
  }

  session.skillTimers.defaultWeapon -= dt;
  if (session.skillTimers.defaultWeapon > 0) return;

  if (session.heroId === 'ranger') {
    // Cung Tiễn Xuyên Phá
    session.skillTimers.defaultWeapon = Math.max(0.32, (1.02 - lv * 0.1) * p.starCdrMult);
    const count = Math.min(7, 1 + Math.floor((lv + 1) / 2) + (starTier >= 4 ? 1 : 0));
    for (let i = 0; i < count; i++) {
      const spread = count > 1 ? (i - (count - 1) / 2) * 0.12 : 0;
      const a = aimAngle + spread;
      pushProjectileSafe(session, {
        x: p.x + Math.cos(a) * 16,
        y: p.y + Math.sin(a) * 16,
        vx: Math.cos(a) * (540 + lv * 18),
        vy: Math.sin(a) * (540 + lv * 18),
        radius: 7,
        dmg: Math.round(dmgInfo.amount * (1.1 + lv * 0.22) * mult),
        isCrit: true,
        isFireball: false,
        projKind: 'arrow',
        angle: a,
        color: '#69db7c',
        glowColor: '#a9e34b',
        starTier,
        life: 1.25,
        maxLife: 1.25,
        pierce: 3 + lv,
        aoeRadius: 0,
        splitCount: p.skills.rng_split_arrow || 0,
        hitSet: new Set(),
      });
    }
  } else if (session.heroId === 'thief') {
    // Phi Tiêu Bóng Đêm
    session.skillTimers.defaultWeapon = Math.max(0.28, (0.88 - lv * 0.085) * p.starCdrMult);
    const count = Math.min(8, 2 + Math.floor(lv * 0.8) + (starTier >= 4 ? 1 : 0));
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) / 2) * 0.15;
      const a = aimAngle + spread;
      pushProjectileSafe(session, {
        x: p.x + Math.cos(a) * 14,
        y: p.y + Math.sin(a) * 14,
        vx: Math.cos(a) * 490,
        vy: Math.sin(a) * 490,
        radius: 6.5,
        dmg: Math.round(dmgInfo.amount * (0.78 + lv * 0.16) * mult),
        isCrit: true,
        isFireball: false,
        projKind: 'phantom_shuriken',
        angle: a,
        color: '#da77f2',
        glowColor: '#63e6be',
        starTier,
        life: 0.95,
        maxLife: 0.95,
        pierce: 2 + Math.floor(lv / 2),
        aoeRadius: 0,
        hitSet: new Set(),
      });
    }
  } else if (session.heroId === 'wizard') {
    // Cầu Lửa Ma Thuật
    session.skillTimers.defaultWeapon = Math.max(0.48, (1.28 - lv * 0.11) * p.starCdrMult);
    const count = Math.min(5, 1 + Math.floor(lv / 2) + (starTier >= 5 ? 1 : 0));
    for (let i = 0; i < count; i++) {
      const spread = count > 1 ? (i - (count - 1) / 2) * 0.24 : 0;
      const a = aimAngle + spread;
      pushProjectileSafe(session, {
        x: p.x + Math.cos(a) * 18,
        y: p.y + Math.sin(a) * 18,
        vx: Math.cos(a) * 405,
        vy: Math.sin(a) * 405,
        radius: 9 + Math.min(4, Math.floor(lv / 2)),
        dmg: Math.round(dmgInfo.amount * (1.25 + lv * 0.26) * mult),
        isCrit: dmgInfo.isCrit,
        isFireball: true,
        projKind: 'bullet',
        angle: a,
        color: '#ff922b',
        glowColor: '#ffd43b',
        starTier,
        life: 1.05,
        maxLife: 1.05,
        pierce: 1 + Math.floor(lv / 3),
        aoeRadius: Math.round((46 + lv * 8) * p.starAoeMult),
        leavesFirePool: lv >= 3 || starTier >= 3,
        hitSet: new Set(),
      });
    }
  } else if (session.heroId === 'celestial_god') {
    // Thiên Giới Kiếm Trận
    session.defaultWeaponOrbitAngle += dt * (4.5 + lv * 0.4);
    const swordCount = Math.min(8, 2 + Math.floor(lv / 2) + (starTier >= 4 ? 2 : 0));
    const orbitR = 72 + lv * 5;
    const swordDmg = Math.max(12, Math.round(dmgInfo.amount * (1.2 + lv * 0.3) * mult));

    for (let sIdx = 0; sIdx < swordCount; sIdx++) {
      const a = session.defaultWeaponOrbitAngle + (sIdx * Math.PI * 2) / swordCount;
      const sx = p.x + Math.cos(a) * orbitR;
      const sy = p.y + Math.sin(a) * orbitR;
      for (const e of session.enemies) {
        if (e.hp > 0 && e.hitFlash <= 0 && distSqWithin(e.x, e.y, sx, sy, e.radius + 20)) {
          const ka = Math.atan2(e.y - p.y, e.x - p.x);
          e.x += Math.cos(ka) * (e.isBoss ? 4 : 18);
          e.y += Math.sin(ka) * (e.isBoss ? 4 : 18);
          damageEnemy(session, e, swordDmg, dmgInfo.isCrit, cb);
        }
      }
    }

    session.skillTimers.defaultWeapon -= dt;
    if (session.skillTimers.defaultWeapon <= 0) {
      session.skillTimers.defaultWeapon = Math.max(0.42, (1.15 - lv * 0.1) * p.starCdrMult);
      const count = Math.min(6, 2 + Math.floor(lv / 2));
      for (let i = 0; i < count; i++) {
        const spread = (i - (count - 1) / 2) * 0.2;
        const a = aimAngle + spread;
        pushProjectileSafe(session, {
          x: p.x + Math.cos(a) * 18,
          y: p.y + Math.sin(a) * 18,
          vx: Math.cos(a) * 580,
          vy: Math.sin(a) * 580,
          radius: 8.5,
          dmg: Math.round(dmgInfo.amount * (1.6 + lv * 0.32) * mult),
          isCrit: true,
          isFireball: false,
          projKind: 'holy_lance',
          angle: a,
          color: '#ffffff',
          glowColor: '#ffd43b',
          starTier,
          life: 1.2,
          maxLife: 1.2,
          pierce: 8 + lv,
          aoeRadius: 42,
          hitSet: new Set(),
        });
      }
    }
  } else if (session.heroId === 'paladin') {
    // Búa Thánh Quang
    session.skillTimers.defaultWeapon = Math.max(0.46, (1.25 - lv * 0.1) * p.starCdrMult);
    const count = Math.min(5, 1 + Math.floor(lv / 2) + (starTier >= 4 ? 1 : 0));
    for (let i = 0; i < count; i++) {
      const spread = count > 1 ? (i - (count - 1) / 2) * 0.26 : 0;
      const a = aimAngle + spread;
      session.projectiles.push({
        x: p.x + Math.cos(a) * 18,
        y: p.y + Math.sin(a) * 18,
        vx: Math.cos(a) * 365,
        vy: Math.sin(a) * 365,
        radius: 12,
        dmg: Math.round(dmgInfo.amount * (1.42 + lv * 0.28) * mult),
        isCrit: dmgInfo.isCrit,
        isFireball: false,
        projKind: 'hammer',
        spin: 0,
        knockback: 46,
        color: '#ffd43b',
        glowColor: '#fff3bf',
        starTier,
        life: 1.15,
        maxLife: 1.15,
        pierce: 4 + lv,
        aoeRadius: Math.round((44 + lv * 7) * p.starAoeMult),
        hitSet: new Set(),
      });
    }
  } else if (session.heroId === 'abyss_sovereign') {
    // Liềm Tử Thần Đỏ (Chém sóng Trảm Đỏ Đen & phóng cầu Hắc Ám)
    session.skillTimers.defaultWeapon = Math.max(0.32, (0.95 - lv * 0.08) * p.starCdrMult);
    const count = Math.min(7, 2 + Math.floor(lv / 2) + (starTier >= 5 ? 1 : 0));
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) / 2) * 0.21;
      const a = aimAngle + spread;
      session.projectiles.push({
        x: p.x + Math.cos(a) * 22,
        y: p.y + Math.sin(a) * 22,
        vx: Math.cos(a) * 510,
        vy: Math.sin(a) * 510,
        radius: 20 + lv * 1.5,
        dmg: Math.round(dmgInfo.amount * (1.75 + lv * 0.34) * mult),
        isCrit: true,
        isFireball: false,
        projKind: 'crimson_slash',
        angle: a,
        knockback: 36,
        color: '#ff1e3c',
        glowColor: '#9c36b5',
        starTier,
        life: 0.85,
        maxLife: 0.85,
        pierce: 99,
        aoeRadius: Math.round(38 * p.starAoeMult),
        hitSet: new Set(),
      });
    }
    session.projectiles.push({
      x: p.x + Math.cos(aimAngle) * 18,
      y: p.y + Math.sin(aimAngle) * 18,
      vx: Math.cos(aimAngle) * 440,
      vy: Math.sin(aimAngle) * 440,
      radius: 12,
      dmg: Math.round(dmgInfo.amount * (1.95 + lv * 0.35) * mult),
      isCrit: true,
      isFireball: true,
      projKind: 'abyss_orb',
      color: '#ff2a4b',
      glowColor: '#24051a',
      starTier,
      life: 1.15,
      maxLife: 1.15,
      pierce: 3,
      aoeRadius: Math.round(68 * p.starAoeMult),
      hitSet: new Set(),
    });
  } else if (session.heroId === 'eclipse_valkyrie') {
    const isEc = session.valkyrieForm === 'eclipse';
    session.skillTimers.defaultWeapon = Math.max(0.28, ((isEc ? 0.72 : 0.88) - lv * 0.06) * p.starCdrMult);
    const count = Math.min(6, (isEc ? 3 : 2) + Math.floor(lv / 2));
    for (let i = 0; i < count; i++) {
      const a = aimAngle + (i - (count - 1) / 2) * (isEc ? 0.2 : 0.14);
      pushProjectileSafe(session, {
        x: p.x + Math.cos(a) * 18,
        y: p.y + Math.sin(a) * 18,
        vx: Math.cos(a) * (isEc ? 530 : 590),
        vy: Math.sin(a) * (isEc ? 530 : 590),
        radius: isEc ? 19 + lv : 10 + lv * 0.6,
        dmg: Math.round(dmgInfo.amount * ((isEc ? 1.85 : 1.55) + lv * 0.3) * mult),
        isCrit: isEc || dmgInfo.isCrit,
        isFireball: false,
        projKind: isEc ? 'crimson_slash' : 'holy_lance',
        angle: a,
        knockback: isEc ? 30 : 22,
        color: isEc ? '#cc5de8' : '#ffd43b',
        glowColor: isEc ? '#ff2a4b' : '#22d3ee',
        starTier,
        life: 0.95,
        maxLife: 0.95,
        pierce: isEc ? 99 : 6 + lv,
        aoeRadius: Math.round((isEc ? 42 : 24) * p.starAoeMult),
        hitSet: new Set(),
      });
    }
  }
}

/**
 * Vũ Khí Thức Tỉnh (Awakened Weapon Fusions): tự động khai hỏa khi hợp thể thành công 2 kỹ năng tương hợp!
 */
function updateAwakenedWeapons(
  session: GameSession,
  persist: PersistentState,
  dt: number,
  cb: EngineCallbacks,
  input?: InputState
) {
  const awakened = session.awakenedWeapons;
  if (!awakened || awakened.length === 0) return;
  if (!session.awakenedTimers) session.awakenedTimers = {};
  const p = session.player;
  const dmgInfo = getCurrentDamage(session, persist);
  const aimAngle = getAimAngle(session, input, 580);

  for (const wId of awakened) {
    const fusion = getAwakenedFusionById(wId);
    if (!fusion) continue;
    session.awakenedTimers[wId] = (session.awakenedTimers[wId] ?? 0.3) - dt;
    if (session.awakenedTimers[wId] > 0) continue;
    session.awakenedTimers[wId] = Math.max(0.55, fusion.cooldownSec * p.starCdrMult);

    const wDmgBase = Math.round(dmgInfo.amount * 2.8);
    if (wId === 'solar_thunder_halberd') {
      // Throws 3 piercing thunder halberds + 6-chain lightning arcs
      for (let i = -1; i <= 1; i++) {
        const a = aimAngle + i * 0.17;
        pushProjectileSafe(session, {
          x: p.x + Math.cos(a) * 18,
          y: p.y + Math.sin(a) * 18,
          vx: Math.cos(a) * 620,
          vy: Math.sin(a) * 620,
          radius: 13,
          dmg: Math.round(wDmgBase * 1.15),
          isCrit: true,
          isFireball: false,
          projKind: 'holy_lance',
          angle: a,
          color: '#ffd43b',
          glowColor: '#74c0fc',
          starTier: 8,
          life: 1.15,
          maxLife: 1.15,
          pierce: 12,
          aoeRadius: 48,
          hitSet: new Set(),
          sourceLabel: fusion.name,
          sourceCategory: 'weapon',
        });
      }
      if (session.enemies.length > 0) {
        let prevX = p.x;
        let prevY = p.y;
        const hitSet = new Set<EnemyEntity>();
        withDamageSource(session, `awakened_${wId}`, fusion.name, 'weapon', fusion.color, () => {
          for (let c = 0; c < 6; c++) {
            let nextE: EnemyEntity | null = null;
            let bestD2 = 340 * 340;
            for (const e of session.enemies) {
              if (e.hp <= 0 || hitSet.has(e)) continue;
              const d2 = (e.x - prevX) ** 2 + (e.y - prevY) ** 2;
              if (d2 < bestD2) {
                bestD2 = d2;
                nextE = e;
              }
            }
            if (!nextE) break;
            hitSet.add(nextE);
            pushLightningArcSafe(session, { x1: prevX, y1: prevY, x2: nextE.x, y2: nextE.y, life: 0.24, color: '#ffd43b' });
            nextE.stunTimer = Math.max(nextE.stunTimer, nextE.isBoss ? 0.2 : 0.65);
            damageEnemy(session, nextE, Math.round(wDmgBase * 1.05), true, cb);
            prevX = nextE.x;
            prevY = nextE.y;
          }
        });
      }
    } else if (wId === 'inferno_saw_tempest') {
      // Launches 6 ricocheting solar saw discs leaving fire pools
      for (let i = 0; i < 6; i++) {
        const a = aimAngle + (i * Math.PI * 2) / 6;
        pushProjectileSafe(session, {
          x: p.x + Math.cos(a) * 20,
          y: p.y + Math.sin(a) * 20,
          vx: Math.cos(a) * 540,
          vy: Math.sin(a) * 540,
          radius: 15,
          dmg: Math.round(wDmgBase * 1.1),
          isCrit: true,
          isFireball: false,
          leavesFirePool: true,
          projKind: 'saw_disc',
          angle: a,
          spin: 0,
          color: '#ff922b',
          glowColor: '#ffe066',
          starTier: 8,
          life: 1.75,
          maxLife: 1.75,
          pierce: 14,
          ricochetLeft: 6,
          aoeRadius: 36,
          hitSet: new Set(),
          sourceLabel: fusion.name,
          sourceCategory: 'weapon',
        });
      }
    } else if (wId === 'void_chrono_scythe') {
      // Fires 4 returning void scythes + spawns a Chrono Singularity under strongest enemy
      for (let i = 0; i < 4; i++) {
        const a = aimAngle + (i - 1.5) * 0.34;
        pushProjectileSafe(session, {
          x: p.x + Math.cos(a) * 20,
          y: p.y + Math.sin(a) * 20,
          vx: Math.cos(a) * 510,
          vy: Math.sin(a) * 510,
          radius: 20,
          dmg: Math.round(wDmgBase * 1.45),
          isCrit: true,
          isFireball: false,
          boomerangReturn: true,
          projKind: 'boomerang_scythe',
          angle: a,
          spin: 0,
          color: '#cc5de8',
          glowColor: '#74c0fc',
          starTier: 9,
          life: 1.65,
          maxLife: 1.65,
          pierce: 99,
          aoeRadius: 42,
          hitSet: new Set(),
          sourceLabel: fusion.name,
          sourceCategory: 'weapon',
        });
      }
      const target = findHighestHpEnemy(session.enemies);
      if (target) {
        pushHazardZoneSafe(session, {
          x: target.x,
          y: target.y,
          radius: 110,
          life: 2.4,
          maxLife: 2.4,
          tickTimer: 0.2,
          dmg: Math.round(wDmgBase * 0.72),
          kind: 'player_chrono_field',
          color: '#cc5de8',
        });
      }
    } else if (wId === 'plasma_rail_matrix') {
      // Triple parallel hyper-rail beams piercing 720px along aim line
      const dx = Math.cos(aimAngle);
      const dy = Math.sin(aimAngle);
      const perpX = -dy;
      const perpY = dx;
      const beamLen = 720;
      audioEngine.soundFX('laser');
      for (const offset of [-18, 0, 18]) {
        const ox = p.x + perpX * offset;
        const oy = p.y - 6 + perpY * offset;
        pushLaserBeamSafe(session, {
          x1: ox,
          y1: oy,
          x2: ox + dx * beamLen,
          y2: oy + dy * beamLen,
          width: offset === 0 ? 22 : 12,
          color: offset === 0 ? '#00f0ff' : '#e599f7',
          life: 0.26,
          maxLife: 0.26,
        });
      }
      withDamageSource(session, `awakened_${wId}`, fusion.name, 'weapon', fusion.color, () => {
        for (const e of session.enemies) {
          if (e.hp <= 0) continue;
          const ex = e.x - p.x;
          const ey = e.y - p.y;
          const proj = ex * dx + ey * dy;
          if (proj >= -10 && proj <= beamLen && Math.abs(ex * dy - ey * dx) <= 36 + e.radius) {
            damageEnemy(session, e, Math.round(wDmgBase * 1.85), true, cb);
          }
        }
      });
    } else if (wId === 'frost_phoenix_crown') {
      // Twin homing frost-phoenix fireballs + chilling shockwave ring
      for (const spread of [-0.22, 0.22]) {
        const a = aimAngle + spread;
        pushProjectileSafe(session, {
          x: p.x + Math.cos(a) * 18,
          y: p.y + Math.sin(a) * 18,
          vx: Math.cos(a) * 520,
          vy: Math.sin(a) * 520,
          radius: 19,
          dmg: Math.round(wDmgBase * 1.5),
          isCrit: true,
          isFireball: true,
          isHoming: true,
          appliesFrost: true,
          leavesFirePool: true,
          projKind: 'phoenix_flame',
          angle: a,
          color: '#66d9e8',
          glowColor: '#ff922b',
          starTier: 9,
          life: 1.4,
          maxLife: 1.4,
          pierce: 14,
          aoeRadius: 68,
          hitSet: new Set(),
          sourceLabel: fusion.name,
          sourceCategory: 'weapon',
        });
      }
      pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 14, maxRadius: 175, life: 0.38, maxLife: 0.38, color: '#74c0fc', lineWidth: 5 });
    } else if (wId === 'eclipse_gravity_cannon') {
      // Colossal singularity nuke toward strongest enemy
      const target = findHighestHpEnemy(session.enemies);
      const a = target ? Math.atan2(target.y - p.y, target.x - p.x) : aimAngle;
      audioEngine.nukeBlast();
      pushProjectileSafe(session, {
        x: p.x + Math.cos(a) * 20,
        y: p.y + Math.sin(a) * 20,
        vx: Math.cos(a) * 480,
        vy: Math.sin(a) * 480,
        radius: 18,
        dmg: Math.round(wDmgBase * 2.45),
        isCrit: true,
        isFireball: true,
        isHoming: true,
        isSingularity: true,
        projKind: 'nuke',
        angle: a,
        color: '#f06595',
        glowColor: '#7950f2',
        starTier: 10,
        life: 1.6,
        maxLife: 1.6,
        pierce: 1,
        aoeRadius: 195,
        hitSet: new Set(),
        sourceLabel: fusion.name,
        sourceCategory: 'weapon',
      });
    }
  }

  // Custom Player-Forged Awakened Weapons (Ghép nối tự do 2 kỹ năng/vũ khí cấp tối đa!)
  const customs = session.customAwakenedWeapons;
  if (customs && customs.length > 0) {
    for (const cw of customs) {
      session.awakenedTimers[cw.id] = (session.awakenedTimers[cw.id] ?? 0.25) - dt;
      if (session.awakenedTimers[cw.id] > 0) continue;
      session.awakenedTimers[cw.id] = Math.max(0.65, cw.cooldownSec * p.starCdrMult);
      const baseDmg = Math.round(dmgInfo.amount * 3.25);

      if (cw.style === 'starburst_tempest') {
        audioEngine.sonicWave();
        for (let i = 0; i < 14; i++) {
          const a = aimAngle + session.elapsed * 1.1 + (i * Math.PI * 2) / 14;
          const isA = i % 2 === 0;
          pushProjectileSafe(session, {
            x: p.x + Math.cos(a) * 20,
            y: p.y + Math.sin(a) * 20,
            vx: Math.cos(a) * 580,
            vy: Math.sin(a) * 580,
            radius: 15,
            dmg: Math.round(baseDmg * 1.05),
            isCrit: true,
            isFireball: false,
            projKind: 'crimson_slash',
            angle: a,
            color: isA ? cw.color : cw.colorB,
            glowColor: isA ? cw.colorB : cw.color,
            starTier: 10,
            life: 1.05,
            maxLife: 1.05,
            pierce: 16,
            aoeRadius: 42,
            hitSet: new Set(),
            sourceLabel: cw.name,
            sourceCategory: 'weapon',
          });
        }
        if (session.enemies.length > 0) {
          let prevX = p.x;
          let prevY = p.y;
          const hitSet = new Set<EnemyEntity>();
          withDamageSource(session, `awakened_${cw.id}`, cw.name, 'weapon', cw.color, () => {
            for (let c = 0; c < 7; c++) {
              let nextE: EnemyEntity | null = null;
              let bestD2 = 390 * 390;
              for (const e of session.enemies) {
                if (e.hp <= 0 || hitSet.has(e)) continue;
                const d2 = (e.x - prevX) ** 2 + (e.y - prevY) ** 2;
                if (d2 < bestD2) {
                  bestD2 = d2;
                  nextE = e;
                }
              }
              if (!nextE) break;
              hitSet.add(nextE);
              pushLightningArcSafe(session, {
                x1: prevX,
                y1: prevY,
                x2: nextE.x,
                y2: nextE.y,
                life: 0.28,
                color: c % 2 === 0 ? cw.color : cw.colorB,
              });
              damageEnemy(session, nextE, Math.round(baseDmg * 1.15), true, cb);
              prevX = nextE.x;
              prevY = nextE.y;
            }
          });
        }
        pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 14, maxRadius: 215, life: 0.4, maxLife: 0.4, color: cw.color, lineWidth: 6 });
      } else if (cw.style === 'twin_orbital_beam') {
        audioEngine.deathRayBeam();
        const beamLen = 780;
        const angles = [aimAngle - 0.14, aimAngle, aimAngle + 0.14, aimAngle + Math.PI];
        for (let i = 0; i < angles.length; i++) {
          const ang = angles[i];
          const dx = Math.cos(ang);
          const dy = Math.sin(ang);
          const isA = i % 2 === 0;
          pushLaserBeamSafe(session, {
            x1: p.x,
            y1: p.y - 6,
            x2: p.x + dx * beamLen,
            y2: p.y - 6 + dy * beamLen,
            width: i === 1 ? 26 : 16,
            color: isA ? cw.color : cw.colorB,
            life: 0.34,
            maxLife: 0.34,
          });
          withDamageSource(session, `awakened_${cw.id}`, cw.name, 'weapon', cw.color, () => {
            for (const e of session.enemies) {
              if (e.hp <= 0) continue;
              const ex = e.x - p.x;
              const ey = e.y - p.y;
              const proj = ex * dx + ey * dy;
              if (proj >= -10 && proj <= beamLen && Math.abs(ex * dy - ey * dx) <= 40 + e.radius) {
                damageEnemy(session, e, Math.round(baseDmg * 1.35), true, cb);
              }
            }
          });
        }
        pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 16, maxRadius: 190, life: 0.36, maxLife: 0.36, color: cw.colorB, lineWidth: 6 });
      } else if (cw.style === 'void_meteor_storm') {
        audioEngine.skyMeteorRain();
        for (let i = 0; i < 5; i++) {
          const a = aimAngle + (i - 2) * 0.32;
          const isA = i % 2 === 0;
          pushProjectileSafe(session, {
            x: p.x + Math.cos(a) * 24,
            y: p.y + Math.sin(a) * 24,
            vx: Math.cos(a) * 510,
            vy: Math.sin(a) * 510,
            radius: 20,
            dmg: Math.round(baseDmg * 1.4),
            isCrit: true,
            isFireball: true,
            isHoming: true,
            leavesFirePool: true,
            appliesFrost: !isA,
            projKind: 'phoenix_flame',
            angle: a,
            color: isA ? cw.color : cw.colorB,
            glowColor: isA ? cw.colorB : cw.color,
            starTier: 10,
            life: 1.5,
            maxLife: 1.5,
            pierce: 10,
            aoeRadius: 88,
            hitSet: new Set(),
            sourceLabel: cw.name,
            sourceCategory: 'weapon',
          });
        }
        pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 14, maxRadius: 230, life: 0.42, maxLife: 0.42, color: cw.color, lineWidth: 7 });
      } else {
        // hyper_nova_scythe: 6 huge boomerang scythes + bullet clear pulse
        audioEngine.abyssCast();
        for (let ep = session.enemyProjectiles.length - 1; ep >= 0; ep--) {
          if (distSqWithin(session.enemyProjectiles[ep].x, session.enemyProjectiles[ep].y, p.x, p.y, 210)) {
            swapPop(session.enemyProjectiles, ep);
          }
        }
        for (let i = 0; i < 6; i++) {
          const a = aimAngle + (i * Math.PI * 2) / 6;
          const isA = i % 2 === 0;
          pushProjectileSafe(session, {
            x: p.x + Math.cos(a) * 22,
            y: p.y + Math.sin(a) * 22,
            vx: Math.cos(a) * 540,
            vy: Math.sin(a) * 540,
            radius: 24,
            dmg: Math.round(baseDmg * 1.55),
            isCrit: true,
            isFireball: false,
            boomerangReturn: true,
            projKind: 'boomerang_scythe',
            angle: a,
            spin: 0,
            color: isA ? cw.color : cw.colorB,
            glowColor: isA ? cw.colorB : cw.color,
            starTier: 10,
            life: 1.7,
            maxLife: 1.7,
            pierce: 99,
            aoeRadius: 56,
            hitSet: new Set(),
            sourceLabel: cw.name,
            sourceCategory: 'weapon',
          });
        }
        pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 16, maxRadius: 235, life: 0.44, maxLife: 0.44, color: cw.colorB, lineWidth: 7 });
      }
    }
  }
}

export function stepGame(
  session: GameSession,
  dt: number,
  viewW: number,
  viewH: number,
  persist: PersistentState,
  input: InputState,
  cb: EngineCallbacks
) {
  if (session.paused || session.choosingSkill || session.gameOver) return;
  dt = Math.min(0.045, Math.max(0.001, dt));

  if ((session.impactFlashAlpha || 0) > 0) {
    session.impactFlashAlpha = Math.max(0, (session.impactFlashAlpha || 0) - dt * 2.6);
  }
  if ((session.perfectDodgeCd || 0) > 0) {
    session.perfectDodgeCd = Math.max(0, (session.perfectDodgeCd || 0) - dt);
  }
  if ((session.comboFinisherCd || 0) > 0) {
    session.comboFinisherCd = Math.max(0, (session.comboFinisherCd || 0) - dt);
  }
  session.comboFinisherReady = session.comboKills >= 15 && (session.comboFinisherCd || 0) <= 0;

  if ((session.hitstopTimer || 0) > 0) {
    session.hitstopTimer = Math.max(0, (session.hitstopTimer || 0) - dt);
    if (session.screenShake > 0) session.screenShake = Math.max(0, session.screenShake - dt * 14);
    return;
  }

  if (session.dyingTimer > 0) {
    const p = session.player;
    session.elapsed += dt;
    session.dyingTimer = Math.max(0, session.dyingTimer - dt);
    if (session.screenShake > 0) session.screenShake = Math.max(0, session.screenShake - dt * 20);

    // Phase 1 (1.75 -> 1.05): Bay bổng lên không trung trong cột ánh sáng (Zoom out)
    // Phase 2 (<= 1.05): Nổ tung kinh thiên & Bia mộ đá RIP rơi đập nát đất ngay chỗ chết!
    if (!session.deathBurstDone) {
      const inBeamAscend = session.dyingTimer > 1.05;
      const ascendProg = Math.min(1, (1.75 - session.dyingTimer) / 0.7);
      const easeLift = 1 - Math.pow(1 - ascendProg, 2.2);
      const liftY = easeLift * 56;

      session.screenShake = Math.max(session.screenShake, inBeamAscend ? 3.2 : 11.5);

      if (inBeamAscend) {
        if (Math.random() < 0.78) {
          session.particles.push({
            x: p.x + (Math.random() - 0.5) * 38,
            y: p.y + 12,
            vx: (Math.random() - 0.5) * 28,
            vy: -(75 + Math.random() * 95),
            size: 3 + Math.random() * 3.5,
            color: Math.random() < 0.5 ? '#ffffff' : '#ffe066',
            life: 0.45,
            maxLife: 0.45,
          });
        }
      } else {
        if (Math.random() < 0.85) {
          const a = Math.random() * Math.PI * 2;
          const spd = 75 + Math.random() * 135;
          session.particles.push({
            x: p.x + (Math.random() - 0.5) * 22,
            y: p.y - liftY + (Math.random() - 0.5) * 22,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - 15,
            size: 4 + Math.random() * 4.5,
            color: Math.random() < 0.45 ? '#ffd43b' : Math.random() < 0.75 ? '#ff6b6b' : '#ffffff',
            life: 0.32,
            maxLife: 0.32,
          });
        }
      }

      if (session.dyingTimer <= 1.05) {
        session.deathBurstDone = true;
        session.screenShake = 26;
        audioEngine.playerExplode();
        session.deathTombstone = {
          x: p.x,
          y: p.y,
          dropY: -275,
          vy: 850,
          landed: false,
          impactTime: 0,
          crackSeed: Math.floor(Math.random() * 999),
        };
        const blastY = p.y - 56;
        session.shockwaves.push(
          { x: p.x, y: blastY, radius: 16, maxRadius: 235, life: 0.42, maxLife: 0.42, color: '#ffffff', lineWidth: 7 },
          { x: p.x, y: blastY, radius: 12, maxRadius: 180, life: 0.38, maxLife: 0.38, color: '#ffd43b', lineWidth: 6 },
          { x: p.x, y: blastY, radius: 8, maxRadius: 135, life: 0.34, maxLife: 0.34, color: '#ff6b00', lineWidth: 5 },
          { x: p.x, y: p.y, radius: 10, maxRadius: 145, life: 0.34, maxLife: 0.34, color: '#ff922b', lineWidth: 4 }
        );
        const blastColors = ['#ffffff', '#fff3bf', '#ffd43b', '#ff922b', '#ff6b6b', '#495057'];
        for (let k = 0; k < 72; k++) {
          const a = (k * Math.PI * 2) / 72 + (Math.random() - 0.5) * 0.25;
          const spd = 110 + Math.random() * 310;
          session.particles.push({
            x: p.x + (Math.random() - 0.5) * 12,
            y: blastY + (Math.random() - 0.5) * 12,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            size: k % 4 === 0 ? 11 : 5 + Math.random() * 5,
            color: blastColors[k % blastColors.length],
            life: 0.36 + Math.random() * 0.26,
            maxLife: 0.62,
          });
        }
        session.floatingTexts.push({
          x: p.x,
          y: blastY - 38,
          text: '💥 NỔ TUNG!',
          color: '#ffe066',
          life: 0.65,
          big: true,
        });
      }
    }

    // Bia mộ rơi tự do cực nặng xuống đúng vị trí chết & vỡ nát mặt đá!
    if (session.deathTombstone && !session.deathTombstone.landed) {
      const tb = session.deathTombstone;
      tb.vy += 2650 * dt;
      tb.dropY += tb.vy * dt;
      if (tb.dropY >= 0) {
        tb.dropY = 0;
        tb.vy = 0;
        tb.landed = true;
        tb.impactTime = session.elapsed;
        session.screenShake = 32;
        audioEngine.tombstoneSlam();
        session.shockwaves.push(
          { x: tb.x, y: tb.y + 8, radius: 12, maxRadius: 185, life: 0.42, maxLife: 0.42, color: '#ced4da', lineWidth: 7 },
          { x: tb.x, y: tb.y + 8, radius: 8, maxRadius: 125, life: 0.34, maxLife: 0.34, color: '#495057', lineWidth: 5 }
        );
        const stoneCols = ['#868e96', '#adb5bd', '#495057', '#343a40', '#dee2e6'];
        for (let k = 0; k < 38; k++) {
          const a = (k * Math.PI * 2) / 38 + (Math.random() - 0.5) * 0.28;
          const spd = 85 + Math.random() * 240;
          session.particles.push({
            x: tb.x + (Math.random() - 0.5) * 28,
            y: tb.y + 8,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd * 0.55 - 65 - Math.random() * 80,
            size: k % 3 === 0 ? 8 : 4 + Math.random() * 4,
            color: stoneCols[k % stoneCols.length],
            life: 0.48 + Math.random() * 0.32,
            maxLife: 0.8,
          });
        }
        session.floatingTexts.push({
          x: tb.x,
          y: tb.y - 82,
          text: '🪦 R.I.P',
          color: '#f1f3f5',
          life: 0.85,
          big: true,
        });
      }
    }

    for (let i = session.shockwaves.length - 1; i >= 0; i--) {
      const sw = session.shockwaves[i];
      sw.life -= dt;
      const progress = 1 - Math.max(0, sw.life / sw.maxLife);
      sw.radius = 8 + (sw.maxRadius - 8) * progress;
      if (sw.life <= 0) session.shockwaves.splice(i, 1);
    }
    for (let i = session.particles.length - 1; i >= 0; i--) {
      const pt = session.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.max(0, 1 - dt * 2.4);
      pt.vy *= Math.max(0, 1 - dt * 2.4);
      pt.life -= dt;
      if (pt.life <= 0) session.particles.splice(i, 1);
    }
    for (let i = session.floatingTexts.length - 1; i >= 0; i--) {
      const ft = session.floatingTexts[i];
      ft.y -= 32 * dt;
      ft.life -= dt;
      if (ft.life <= 0) session.floatingTexts.splice(i, 1);
    }
    for (let i = session.lightningArcs.length - 1; i >= 0; i--) {
      session.lightningArcs[i].life -= dt;
      if (session.lightningArcs[i].life <= 0) session.lightningArcs.splice(i, 1);
    }
    for (let i = session.laserBeams.length - 1; i >= 0; i--) {
      session.laserBeams[i].life -= dt;
      if (session.laserBeams[i].life <= 0) session.laserBeams.splice(i, 1);
    }
    for (let i = session.smitePillars.length - 1; i >= 0; i--) {
      session.smitePillars[i].life -= dt;
      if (session.smitePillars[i].life <= 0) session.smitePillars.splice(i, 1);
    }

    if (session.dyingTimer <= 0) {
      session.gameOver = true;
      cb.onGameOver(session.runCoins, session.runSkulls, session.runDiamonds, session.runGachaKeys);
    }
    return;
  }

  const p = session.player;
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) {
    p.x = 0;
    p.y = 0;
  }
  if (!Number.isFinite(p.vx) || !Number.isFinite(p.vy)) {
    p.vx = 0;
    p.vy = 0;
  }

  if (session.spawnEntrance) {
    updateSpawnEntrance(session, persist, dt);
  } else if (session.groundCraters && session.groundCraters.length > 0) {
    for (let i = session.groundCraters.length - 1; i >= 0; i--) {
      session.groundCraters[i].life -= dt;
      if (session.groundCraters[i].life <= 0) session.groundCraters.splice(i, 1);
    }
  }

  // Handle Phase 2 Ascension -> Bright Flash -> Massive Explosion!
  if (session.phase2TransformTimer > 0) {
    const prevT = session.phase2TransformTimer;
    session.elapsed += dt;
    session.phase2TransformTimer = Math.max(0, session.phase2TransformTimer - dt);
    p.hp = Math.max(1, p.hp);
    p.invulnTimer = Math.max(p.invulnTimer, 1.5);
    p.shieldTimer = Math.max(p.shieldTimer, 1.5);
    session.screenShake = Math.max(session.screenShake, session.phase2TransformTimer > 0.65 ? 10 : 28);

    // Rising light sparks during ascension
    if (session.phase2TransformTimer > 0.6 && Math.random() < 0.75) {
      const p2Col = HERO_PHASE2_COSTS[session.heroId]?.color || '#ffd43b';
      pushParticleSafe(session, {
        x: p.x + (Math.random() - 0.5) * 44,
        y: p.y - 10 - Math.random() * 55,
        vx: (Math.random() - 0.5) * 45,
        vy: -140 - Math.random() * 140,
        size: 5 + Math.random() * 4,
        color: Math.random() < 0.45 ? '#ffffff' : p2Col,
        life: 0.4,
        maxLife: 0.4,
      });
    }

    if (prevT > 0.6 && session.phase2TransformTimer <= 0.6) {
      session.phase2Active = true;
      session.phase2UsedHeroes = { ...(session.phase2UsedHeroes || {}), [session.heroId]: true };
      p.tankHatchOpen = true;
      const p2Meta = HERO_PHASE2_COSTS[session.heroId];
      const hpMult =
        session.heroId === 'abyss_sovereign' ? 2.8 : session.heroId === 'celestial_god' ? 2.5 : session.heroId === 'paladin' ? 2.4 : 2.2;
      const dmgMult =
        session.heroId === 'abyss_sovereign'
          ? 2.3
          : session.heroId === 'celestial_god'
          ? 2.1
          : session.heroId === 'thief'
          ? 1.95
          : session.heroId === 'wizard'
          ? 1.9
          : session.heroId === 'warrior'
          ? 1.8
          : 1.85;
      const armorBonus =
        session.heroId === 'abyss_sovereign'
          ? 0.42
          : session.heroId === 'paladin'
          ? 0.4
          : session.heroId === 'celestial_god'
          ? 0.38
          : session.heroId === 'warrior'
          ? 0.35
          : 0.3;
      const speedMult = session.heroId === 'thief' ? 1.4 : session.heroId === 'ranger' ? 1.35 : 1.25;

      p.maxHp = Math.round(p.maxHp * hpMult);
      p.hp = p.maxHp;
      p.baseDmg = Math.round(p.baseDmg * dmgMult);
      p.armorPct = Math.min(0.94, p.armorPct + armorBonus);
      p.speed = Math.round(p.speed * speedMult);
      p.heroSkillCooldown = 0;
      p.heroSkill2Cooldown = 0;
      p.vehicleSkillCooldown = 0;
      session.ultraSpecialCd = 0;
      session.vehicleHp = session.vehicleMaxHp;
      session.vehicleDestroyed = false;
      if (session.vehiclePlatesHp) {
        for (const slot of ['front', 'rear', 'wheels', 'undercarriage', 'hull'] as VehicleArmorPlateSlot[]) {
          const vp = session.vehiclePlatesHp[slot];
          if (vp && vp.equipped) {
            vp.hp = vp.maxHp;
            vp.broken = false;
            vp.hitFlash = 0;
          }
        }
      }

      audioEngine.explosion(2.0);
      audioEngine.phase2TransformBoom();
      session.shockwaves.push(
        { x: p.x, y: p.y, radius: 24, maxRadius: 620, life: 0.78, maxLife: 0.78, color: '#ffffff', lineWidth: 16 },
        { x: p.x, y: p.y, radius: 18, maxRadius: 480, life: 0.62, maxLife: 0.62, color: p2Meta.color, lineWidth: 11 },
        { x: p.x, y: p.y, radius: 12, maxRadius: 340, life: 0.45, maxLife: 0.45, color: '#ffd43b', lineWidth: 7 }
      );
      for (let b = 0; b < 6; b++) {
        const ba = (b * Math.PI * 2) / 6;
        pushSmitePillarSafe(session, {
          x: p.x + Math.cos(ba) * 125,
          y: p.y + Math.sin(ba) * 125,
          radius: 48,
          color: p2Meta.color,
          life: 0.65,
          maxLife: 0.65,
        });
      }
      for (let k = 0; k < 72; k++) {
        const ka = (k * Math.PI * 2) / 72;
        const spd = 200 + Math.random() * 380;
        pushParticleSafe(session, {
          x: p.x,
          y: p.y,
          vx: Math.cos(ka) * spd,
          vy: Math.sin(ka) * spd,
          size: k % 2 === 0 ? 10 : 6,
          color: k % 3 === 0 ? '#ffffff' : p2Meta.color,
          life: 0.72,
          maxLife: 0.72,
        });
      }
      const nukeDmg = Math.max(600, Math.round(p.baseDmg * 14));
      for (const e of session.enemies) {
        if (e.hp > 0) {
          const dist = Math.hypot(e.x - p.x, e.y - p.y);
          if (dist <= 520) {
            damageEnemy(session, e, nukeDmg, true, cb);
            if (!e.isBoss && dist > 1) {
              e.x += ((e.x - p.x) / dist) * 110;
              e.y += ((e.y - p.y) / dist) * 110;
            }
          }
        }
      }
      session.floatingTexts.push({
        x: p.x,
        y: p.y - 68,
        text: `🔥 PHASE 2: ${p2Meta.title.toUpperCase()}!`,
        color: p2Meta.color,
        life: 2.2,
        big: true,
      });
      cb.onToast(`⚡ ${p2Meta.title.toUpperCase()} ĐÃ THỨC TỈNH! SIÊU MẠNH, HỒI ĐẦY MÁU & GIÁP XE!`);
    }
    return;
  }

  // Cooldowns for Sky Summons, Ultra Special & Corpse lifetimes
  if (session.skyLightningCd > 0) session.skyLightningCd = Math.max(0, session.skyLightningCd - dt);
  if (session.skyFireballCd > 0) session.skyFireballCd = Math.max(0, session.skyFireballCd - dt);
  if (session.skyBeamCd > 0) session.skyBeamCd = Math.max(0, session.skyBeamCd - dt);
  if (session.ultraSpecialCd > 0) session.ultraSpecialCd = Math.max(0, session.ultraSpecialCd - dt);
  if (session.attackPotionCd > 0) session.attackPotionCd = Math.max(0, session.attackPotionCd - dt);
  if (session.corpseBuffTimer > 0) session.corpseBuffTimer = Math.max(0, session.corpseBuffTimer - dt);
  if (session.corpses && session.corpses.length > 0) {
    for (let ci = session.corpses.length - 1; ci >= 0; ci--) {
      const c = session.corpses[ci];
      c.life -= dt;
      c.bobPhase = (c.bobPhase || 0) + dt * 3.5;
      if (c.life <= 0) session.corpses.splice(ci, 1);
    }
  }

  session.elapsed += dt;
  session.wave = 1 + Math.floor(session.elapsed / 25);

  // Opening ultra-dense swarm immediately surrounds and chases the player!
  if (session.elapsed <= dt + 0.02 && session.enemies.length === 0) {
    const initialCount = 38;
    for (let i = 0; i < initialCount; i++) {
      spawnEnemy(session, viewW, viewH);
    }
  }

  if (session.screenShake > 0) session.screenShake = Math.max(0, session.screenShake - dt * 26);
  if (session.comboTimer > 0) {
    session.comboTimer = Math.max(0, session.comboTimer - dt);
    if (session.comboTimer <= 0) session.comboKills = 0;
  }
  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  if (p.shieldTimer > 0) p.shieldTimer = Math.max(0, p.shieldTimer - dt);
  if (p.slowTimer && p.slowTimer > 0) p.slowTimer = Math.max(0, p.slowTimer - dt);
  if (p.fireRateBoostTimer > 0) p.fireRateBoostTimer = Math.max(0, p.fireRateBoostTimer - dt);
  if (p.speedBoostTimer > 0) p.speedBoostTimer = Math.max(0, p.speedBoostTimer - dt);
  if (p.dmgBoostTimer > 0) p.dmgBoostTimer = Math.max(0, p.dmgBoostTimer - dt);
  if (p.gunOverdriveTimer > 0) p.gunOverdriveTimer = Math.max(0, p.gunOverdriveTimer - dt);
  if (p.dragonFireTimer > 0) p.dragonFireTimer = Math.max(0, p.dragonFireTimer - dt);
  if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  if (p.vehicleSkillCooldown > 0) p.vehicleSkillCooldown = Math.max(0, p.vehicleSkillCooldown - dt);
  if (p.heroSkillCooldown > 0) p.heroSkillCooldown = Math.max(0, p.heroSkillCooldown - dt);
  if (p.heroSkill2Cooldown > 0) p.heroSkill2Cooldown = Math.max(0, p.heroSkill2Cooldown - dt);
  if (p.skinSkillCooldown > 0) p.skinSkillCooldown = Math.max(0, p.skinSkillCooldown - dt);
  if (p.gunSkillCooldown > 0) p.gunSkillCooldown = Math.max(0, p.gunSkillCooldown - dt);
  if ((session.gunRecoilTimer || 0) > 0) session.gunRecoilTimer = Math.max(0, (session.gunRecoilTimer || 0) - dt);
  if ((session.gunReloadFlashTimer || 0) > 0) {
    session.gunReloadFlashTimer = Math.max(0, (session.gunReloadFlashTimer || 0) - dt);
  }
  if ((session.gunReloadTimer || 0) > 0) {
    const nextReload = Math.max(0, (session.gunReloadTimer || 0) - dt);
    session.gunReloadTimer = nextReload;
    if (nextReload <= 0) {
      session.gunReloadFlashTimer = 0.28;
      audioEngine.reloadCompleteSnap(Math.cos(p.aimAngle) * 0.28);
    }
  }
  if ((p.specialtySkillCd || 0) > 0) p.specialtySkillCd = Math.max(0, (p.specialtySkillCd || 0) - dt);
  if ((session.valkyrieTransformCd || 0) > 0) session.valkyrieTransformCd = Math.max(0, (session.valkyrieTransformCd || 0) - dt);
  if ((session.valkyrieTransformTimer || 0) > 0) session.valkyrieTransformTimer = Math.max(0, (session.valkyrieTransformTimer || 0) - dt);
  if (session.awakenedBanner) {
    session.awakenedBanner.timer -= dt;
    if (session.awakenedBanner.timer <= 0) session.awakenedBanner = null;
  }
  if (session.activeShrineMods && session.activeShrineMods.length > 0) {
    const shrineDrain = getShrineAggregates(session).hpDrainPerSec;
    if (shrineDrain > 0 && p.hp > 1) {
      p.hp = Math.max(1, p.hp - p.maxHp * shrineDrain * dt);
    }
    for (let smi = session.activeShrineMods.length - 1; smi >= 0; smi--) {
      session.activeShrineMods[smi].remainingSec -= dt;
      if (session.activeShrineMods[smi].remainingSec <= 0) {
        session.activeShrineMods.splice(smi, 1);
      }
    }
  }
  if (session.heroId === 'eclipse_valkyrie') {
    const coronaLv = p.skills.ev_corona_resonance || 0;
    if ((session.valkyrieForm || 'solar') === 'solar') {
      session.valkyrieEnergy = Math.min(100, (session.valkyrieEnergy ?? 50) + (3.6 + coronaLv * 0.6) * dt);
      p.hp = Math.min(p.maxHp, p.hp + p.maxHp * (0.016 + coronaLv * 0.002) * dt);
    } else {
      const drainPerSec = Math.max(3.2, 6.4 - coronaLv * 0.45);
      session.valkyrieEnergy = Math.max(0, (session.valkyrieEnergy ?? 0) - drainPerSec * dt);
      if (session.valkyrieEnergy <= 0) {
        session.valkyrieForm = 'solar';
        session.valkyrieTransformTimer = 0.45;
        pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 10, maxRadius: 190, life: 0.35, maxLife: 0.35, color: '#ffd43b', lineWidth: 5 });
        cb.onToast('☀️ Hết năng lượng Nhật Thực — Trở về Dạng Thái Dương!');
      }
    }
  }
  if ((p.tankFortressTimer || 0) > 0) p.tankFortressTimer = Math.max(0, (p.tankFortressTimer || 0) - dt);
  if (p.tankSkillCooldowns) {
    for (let ts = 0; ts < 5; ts++) {
      if (p.tankSkillCooldowns[ts] > 0) p.tankSkillCooldowns[ts] = Math.max(0, p.tankSkillCooldowns[ts] - dt);
    }
  }

  // Hazard Status Effects: 5s Freeze DoT, Burn Fire DoT, Witch Poison DoT
  if ((p.frozenTimer || 0) > 0) {
    const prevTick = Math.floor((p.frozenTimer || 0) * 2.0);
    p.frozenTimer = Math.max(0, (p.frozenTimer || 0) - dt);
    if (Math.floor((p.frozenTimer || 0) * 2.0) < prevTick && !p.isFlyingAerial) {
      const frostDmg = Math.max(5, Math.round(p.maxHp * 0.02));
      if (applyPlayerDamage(session, persist, frostDmg, 0.12, 2, 0.25)) return;
    }
  }
  if ((p.burnTimer || 0) > 0) {
    const prevTick = Math.floor((p.burnTimer || 0) * 2.2);
    p.burnTimer = Math.max(0, (p.burnTimer || 0) - dt);
    if (Math.floor((p.burnTimer || 0) * 2.2) < prevTick && !p.isFlyingAerial) {
      const fireDmg = Math.max(4, Math.round(p.maxHp * 0.016));
      if (applyPlayerDamage(session, persist, fireDmg, 0.12, 2, 0.2)) return;
    }
  }
  if ((p.poisonTimer || 0) > 0) {
    const prevTick = Math.floor((p.poisonTimer || 0) * 2.0);
    p.poisonTimer = Math.max(0, (p.poisonTimer || 0) - dt);
    if (Math.floor((p.poisonTimer || 0) * 2.0) < prevTick && !p.isFlyingAerial) {
      const pDmg = Math.max(4, p.poisonDps || Math.round(p.maxHp * 0.018));
      if (applyPlayerDamage(session, persist, pDmg, 0.12, 2, 0.2)) return;
    }
  }

  // Hero Specialty Biome VIP Buffs: 3.5x HP Regen, Faster Cooldowns, Auto-Cast Earth Wall & Tentacles!
  if (p.inSpecialtyBiome) {
    const specHealPerSec = Math.max(18, p.maxHp * 0.032);
    p.hp = Math.min(p.maxHp, p.hp + specHealPerSec * dt);
    p.stamina = Math.min(p.maxStamina, p.stamina + 14 * dt);
    if (p.heroSkillCooldown > 0) p.heroSkillCooldown = Math.max(0, p.heroSkillCooldown - dt * 0.35);
    if (p.heroSkill2Cooldown > 0) p.heroSkill2Cooldown = Math.max(0, p.heroSkill2Cooldown - dt * 0.35);
    if (p.vehicleSkillCooldown > 0) p.vehicleSkillCooldown = Math.max(0, p.vehicleSkillCooldown - dt * 0.3);
    if ((p.specialtySkillCd || 0) <= 0 && session.enemies.length > 0) {
      triggerSpecialtySkill(session, persist, cb, input, true);
    }
  }

  // Stamina / Sinh Lực System Update
  const isMovingOrActive =
    Math.hypot(p.vx, p.vy) > 10 ||
    input.keys['w'] ||
    input.keys['s'] ||
    input.keys['a'] ||
    input.keys['d'] ||
    input.keys['arrowup'] ||
    input.keys['arrowdown'] ||
    input.keys['arrowleft'] ||
    input.keys['arrowright'] ||
    input.moveVec.active;
  if (isMovingOrActive && (p.frozenTimer || 0) <= 0) {
    p.stamina = Math.max(0, p.stamina - (p.staminaDrainRate || 5) * dt * (p.isFlyingAerial ? 0.4 : 1));
  } else {
    p.stamina = Math.min(p.maxStamina, p.stamina + 32 * dt);
  }

  // 1. Song Kiếm Hợp Bích 20s Aerial Flight Update
  if ((p.aerialFlightTimer || 0) > 0) {
    p.aerialFlightTimer = Math.max(0, (p.aerialFlightTimer || 0) - dt);
    p.isFlyingAerial = p.aerialFlightTimer > 0;
    p.aerialStrikeTimer = (p.aerialStrikeTimer || 0) - dt;
    if (!session.autoFirePaused && p.aerialStrikeTimer <= 0) {
      p.aerialStrikeTimer = 0.26;
      const aerialDmgBase = getCurrentDamage(session, persist).amount;
      const aimAng = getAimAngle(session, input, 640);
      audioEngine.dash();
      // Launch Twin Combined Golden + Crimson Sky Sword Waves toward enemies below
      for (const side of [-1, 1]) {
        const ang = aimAng + side * 0.14;
        pushProjectileSafe(session, {
          x: p.x + Math.cos(ang + Math.PI / 2) * 14 * side,
          y: p.y - 20 + Math.sin(ang + Math.PI / 2) * 14 * side,
          vx: Math.cos(ang) * 740,
          vy: Math.sin(ang) * 740,
          radius: 17,
          dmg: Math.round(aerialDmgBase * 4.2),
          isCrit: true,
          isFireball: false,
          projKind: side === -1 ? 'crimson_slash' : 'crescent_slash',
          angle: ang,
          color: side === -1 ? '#ff1e3c' : '#ffe066',
          glowColor: '#ffd43b',
          starTier: 10,
          life: 0.9,
          maxLife: 0.9,
          pierce: 99,
          aoeRadius: 48,
          hitSet: new Set(),
        });
      }
      // Also rain 2 homing sky-swords onto strongest nearby targets without full array sort
      let sky1: EnemyEntity | null = null;
      let sky2: EnemyEntity | null = null;
      const isBetterSky = (a: EnemyEntity, b: EnemyEntity) =>
        (a.isBoss ? 1 : 0) > (b.isBoss ? 1 : 0) || (a.isBoss === b.isBoss && a.hp > b.hp);
      for (const e of session.enemies) {
        if (e.hp <= 0 || !distSqWithin(e.x, e.y, p.x, p.y, 580)) continue;
        if (!sky1 || isBetterSky(e, sky1)) {
          sky2 = sky1;
          sky1 = e;
        } else if (!sky2 || isBetterSky(e, sky2)) {
          sky2 = e;
        }
      }
      for (const t of [sky1, sky2]) {
        if (!t) continue;
        const sa = Math.atan2(t.y - (p.y - 42), t.x - p.x);
        pushProjectileSafe(session, {
          x: p.x,
          y: p.y - 42,
          vx: Math.cos(sa) * 820,
          vy: Math.sin(sa) * 820,
          radius: 12,
          dmg: Math.round(aerialDmgBase * 5.0),
          isCrit: true,
          isFireball: false,
          projKind: 'sniper_piercer',
          isHoming: true,
          angle: sa,
          color: '#fff3bf',
          glowColor: '#ff1e3c',
          starTier: 10,
          life: 0.9,
          maxLife: 0.9,
          pierce: 8,
          aoeRadius: 42,
          hitSet: new Set(),
        });
      }
    }
    if (!p.isFlyingAerial) {
      cb.onToast('⚔️ Song Kiếm Hợp Bích hạ cánh — Hạ thêm 5 Boss để tái phi thăng!');
    }
  } else {
    p.isFlyingAerial = false;
  }

  // 2. Immortal Dark Spike Shield 20s Update & Auto-Refresh
  const immShieldLv = p.skills.u10_immortal_shadow_shield || 0;
  if ((p.immortalSpikeShieldTimer || 0) > 0) {
    p.immortalSpikeShieldTimer = Math.max(0, (p.immortalSpikeShieldTimer || 0) - dt);
    p.immortalSpikeAngle = ((p.immortalSpikeAngle || 0) + dt * 4.2) % (Math.PI * 2);
    p.invulnTimer = Math.max(p.invulnTimer, 0.15);

    const orbR = 86;
    for (let epIdx = session.enemyProjectiles.length - 1; epIdx >= 0; epIdx--) {
      const ep = session.enemyProjectiles[epIdx];
      const dx = ep.x - p.x;
      const dy = ep.y - p.y;
      if (dx * dx + dy * dy <= (orbR + ep.radius) * (orbR + ep.radius)) {
        swapPop(session.enemyProjectiles, epIdx);
      }
    }

    const prevSpikeTick = Math.floor(((p.immortalSpikeShieldTimer || 0) + dt) * 4.5);
    const curSpikeTick = Math.floor((p.immortalSpikeShieldTimer || 0) * 4.5);
    if (curSpikeTick !== prevSpikeTick) {
      const spikeDmg = Math.round(getCurrentDamage(session, persist).amount * (4.5 + Math.max(1, immShieldLv) * 1.4));
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        const maxR = orbR + 10 + e.radius;
        const dx = e.x - p.x;
        if (Math.abs(dx) > maxR) continue;
        const dy = e.y - p.y;
        if (Math.abs(dy) > maxR) continue;
        if (dx * dx + dy * dy <= maxR * maxR) {
          const ka = Math.atan2(dy, dx);
          e.x += Math.cos(ka) * (e.isBoss ? 5 : 28);
          e.y += Math.sin(ka) * (e.isBoss ? 5 : 28);
          damageEnemy(session, e, spikeDmg, true, cb);
        }
      }
    }
  } else if (immShieldLv > 0) {
    const nextCd = (immortalShieldReapplyCd.get(session) ?? 20) - dt;
    if (nextCd <= 0) {
      p.immortalSpikeShieldTimer = 20.0;
      p.invulnTimer = Math.max(p.invulnTimer, 20.0);
      p.shieldTimer = Math.max(p.shieldTimer, 20.0);
      immortalShieldReapplyCd.set(session, Math.max(12, 24 - (immShieldLv - 1) * 2.5));
      pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 18, maxRadius: 235, life: 0.45, maxLife: 0.45, color: '#a855f7', lineWidth: 6 });
      pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 12, maxRadius: 165, life: 0.34, maxLife: 0.34, color: '#ff1e3c', lineWidth: 4 });
      cb.onToast('🛡️🌑 TÁI KÍCH HOẠT KHIÊN BÓNG TỐI BẤT TỬ 20S!');
    } else {
      immortalShieldReapplyCd.set(session, nextCd);
    }
  }

  for (let i = session.darkTrailMarks.length - 1; i >= 0; i--) {
    session.darkTrailMarks[i].life -= dt;
    if (session.darkTrailMarks[i].life <= 0) swapPop(session.darkTrailMarks, i);
  }

  // Gatling Overdrive 360° barrage ([R])
  if (p.gunOverdriveTimer > 0) {
    session.skillTimers.overdriveShot -= dt;
    if (session.skillTimers.overdriveShot <= 0) {
      session.skillTimers.overdriveShot = 0.085;
      const dmg = Math.round(getCurrentDamage(session, persist).amount * 0.85);
      for (let k = 0; k < 4; k++) {
        const a = session.elapsed * 9 + (k * Math.PI) / 2;
        session.projectiles.push({
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * 530,
          vy: Math.sin(a) * 530,
          radius: 5,
          dmg,
          isCrit: k % 2 === 0,
          isFireball: false,
          projKind: 'bullet',
          color: '#ffe066',
          life: 0.72,
          maxLife: 0.72,
          pierce: 2,
          aoeRadius: 0,
          hitSet: new Set(),
        });
      }
    }
  }

  // Dragon Chariot Fire Orbit ([SPACE])
  if (p.dragonFireTimer > 0) {
    session.dragonOrbAngle += dt * 4.8;
    session.skillTimers.dragonTick -= dt;
    if (session.skillTimers.dragonTick <= 0) {
      session.skillTimers.dragonTick = 0.18;
      const dmg = Math.round(getCurrentDamage(session, persist).amount * 1.15);
      for (let d = 0; d < 6; d++) {
        const a = session.dragonOrbAngle + (d * Math.PI * 2) / 6;
        const ox = p.x + Math.cos(a) * 105;
        const oy = p.y + Math.sin(a) * 105;
        for (const e of session.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - ox, e.y - oy) <= e.radius + 20) {
            damageEnemy(session, e, dmg, true, cb);
          }
        }
      }
    }
  }

  // Warrior Whirlwind Ultimate [Q]
  if (p.whirlwindTimer > 0) {
    p.whirlwindTimer = Math.max(0, p.whirlwindTimer - dt);
    p.whirlwindTick -= dt;
    if (p.whirlwindTick <= 0) {
      p.whirlwindTick = 0.22;
      const dmg = Math.round(getCurrentDamage(session, persist).amount * 1.15);
      for (const e of session.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 115 + e.radius) {
          damageEnemy(session, e, dmg, true, cb);
        }
      }
    }
  }

  // === BIOME SPECIAL TERRAIN PHYSICS & INTERACTIVE HAZARDS ===
  const biomeMastery = getEffectiveBiomeMastery(session, persist);
  const diffCfg = getDifficultyById(session.difficulty);
  let biomeSpeedMult = 1.0;
  let onQuicksand = false;
  let inBlizzard = false;
  let inDeepSnow = false;
  let inIceWaterPit = false;

  // Dedicated Mystery Shrine Spawning (interactive risk-reward pact events)
  session.shrineSpawnTimer = (session.shrineSpawnTimer ?? 22) - dt;
  if (session.shrineSpawnTimer <= 0) {
    const activeShrines = session.biomeFeatures.filter((bf) => bf.kind === 'mystery_shrine').length;
    if (activeShrines < 2 && !session.shrineOffer) {
      session.shrineSpawnTimer = 46 + Math.random() * 12;
      const sAng = Math.random() * Math.PI * 2;
      const sDist = 240 + Math.random() * 220;
      const sx = p.x + Math.cos(sAng) * sDist;
      const sy = p.y + Math.sin(sAng) * sDist;
      session.biomeFeatures.push({
        id: Math.floor(Math.random() * 1000000),
        x: sx,
        y: sy,
        radius: 36,
        kind: 'mystery_shrine',
        life: 65,
        maxLife: 65,
        tickTimer: 0,
        phase: Math.random() * Math.PI * 2,
      });
      cb.onToast('⛩️ Đền Thờ Bí Ẩn vừa xuất hiện! Xem chấm tím trên Radar.');
    } else {
      session.shrineSpawnTimer = 14;
    }
  }

  // Periodic Biome Feature & Landmark Spawning (Includes Ice Pits, Deep Snow, Flame Zones & Boss Buff Shrines)
  session.biomeFeatureTimer -= dt;
  if (session.biomeFeatureTimer <= 0 && session.biomeFeatures.length < 16) {
    session.biomeFeatureTimer = 2.3;
    const ang = Math.random() * Math.PI * 2;
    const dist = 200 + Math.random() * 340;
    const roll = Math.random();
    const hasActiveBoss = session.enemies.some((em) => em.isBoss && em.hp > 0);
    const heroStars = persist.heroStars?.[session.heroId] || 0;
    const heroCfg = HEROES.find((h) => h.id === session.heroId);
    const heroLuck = getHeroLuckBonus(session.heroId, heroStars, heroCfg?.unlockCost);
    let kind: BiomeTerrainFeature['kind'];
    let featRad = 44;

    if (hasActiveBoss && Math.random() < Math.min(0.45, (0.18 * diffCfg.bossShrineMult) / Math.max(1, heroLuck.dropLuckMult * 0.7))) {
      const shrineRoll = Math.random();
      kind = shrineRoll < 0.36 ? 'boss_buff_heal' : shrineRoll < 0.68 ? 'boss_buff_speed' : 'boss_buff_dmg';
      featRad = 48;
    } else if (roll < Math.min(0.55, 0.34 * Math.min(1.85, 0.85 + heroLuck.dropLuckMult * 0.25))) {
      const lRoll = Math.random();
      if (session.biomeId === 'ice' && lRoll < 0.25) {
        kind = 'gift_box';
        featRad = 24;
      } else if (lRoll < 0.24) {
        kind = 'heal_pillar';
        featRad = 48;
      } else if (lRoll < 0.48) {
        kind = 'speed_pad';
        featRad = 38;
      } else if (lRoll < 0.72) {
        kind = 'rage_altar';
        featRad = 40;
      } else if (lRoll < 0.88) {
        kind = 'gift_box';
        featRad = 24;
      } else {
        kind = 'mossy_chest';
        featRad = 28;
      }
    } else {
      const isBeneficial = Math.random() < Math.min(0.65, 0.32 * Math.min(2.0, heroLuck.dropLuckMult));
      featRad = isBeneficial ? 26 : 58;
      if (session.biomeId === 'inferno') {
        kind = isBeneficial ? 'fire_crystal' : Math.random() < 0.55 ? 'flame_zone' : 'lava_pool';
      } else if (session.biomeId === 'ice') {
        if (isBeneficial) {
          kind = 'ice_crystal';
        } else {
          const iceRoll = Math.random();
          kind = iceRoll < 0.36 ? 'ice_water_pit' : iceRoll < 0.74 ? 'deep_snow' : 'blizzard_zone';
          featRad = kind === 'deep_snow' ? 66 : kind === 'ice_water_pit' ? 50 : 56;
        }
      } else if (session.biomeId === 'ocean') {
        kind = isBeneficial ? 'pearl_bubble' : 'whirlpool';
      } else if (session.biomeId === 'abyss_sanctum') {
        kind = isBeneficial ? 'rage_altar' : Math.random() < 0.5 ? 'boss_buff_dmg' : 'flame_zone';
      } else if (session.biomeId === 'forest') {
        kind = isBeneficial ? 'heal_pillar' : Math.random() < 0.5 ? 'speed_pad' : 'mossy_chest';
      } else {
        kind = isBeneficial ? 'desert_oasis' : 'quicksand';
      }
    }
    session.biomeFeatures.push({
      id: session.nextEnemyId++,
      x: p.x + Math.cos(ang) * dist,
      y: p.y + Math.sin(ang) * dist,
      radius: featRad,
      kind,
      life: 28,
      maxLife: 28,
      tickTimer: 0.15,
      phase: Math.random() * Math.PI * 2,
    });
  }

  for (let i = session.biomeFeatures.length - 1; i >= 0; i--) {
    const bf = session.biomeFeatures[i];
    bf.life -= dt;
    bf.phase += dt * 3;
    bf.tickTimer -= dt;
    const dPlayer = Math.hypot(p.x - bf.x, p.y - bf.y);
    if (bf.life <= 0 || dPlayer > 1400) {
      session.biomeFeatures.splice(i, 1);
      continue;
    }

    if (bf.kind === 'ice_water_pit') {
      if (!p.isFlyingAerial && dPlayer <= bf.radius + p.radius * 0.45) {
        inIceWaterPit = true;
        p.stamina = Math.max(0, p.stamina - 36 * dt);
        if (bf.tickTimer <= 0) {
          bf.tickTimer = 0.85;
          session.floatingTexts.push({ x: p.x, y: p.y - 30, text: '🕳️ SỤT HỐ BĂNG! MẤT THỂ LỰC!', color: '#74c0fc', life: 0.7 });
        }
      }
    } else if (bf.kind === 'deep_snow') {
      if (!p.isFlyingAerial && dPlayer <= bf.radius + p.radius * 0.4) {
        inDeepSnow = true;
        if ((p.frozenTimer || 0) <= 0) {
          p.freezeGauge = Math.min(100, (p.freezeGauge || 0) + 46 * dt);
          if (p.freezeGauge >= 100) {
            p.frozenTimer = 5.0;
            p.freezeGauge = 0;
            audioEngine.bossShieldSound();
            session.floatingTexts.push({ x: p.x, y: p.y - 38, text: '🧊 ĐÓNG BĂNG 5 GIÂY!', color: '#a5f3fc', life: 1.5, big: true });
            cb.onToast('🧊 TUYẾT DÀY ĐÃ ĐÓNG BĂNG BẠN TRONG 5 GIÂY!');
          }
        }
      }
    } else if (bf.kind === 'flame_zone') {
      if (!p.isFlyingAerial && dPlayer <= bf.radius + p.radius * 0.5 && biomeMastery === 0) {
        p.burnTimer = Math.max(p.burnTimer || 0, 3.0);
        if (bf.tickTimer <= 0) {
          bf.tickTimer = 0.75;
          session.floatingTexts.push({ x: p.x, y: p.y - 30, text: '🔥 CHÁY RỰC!', color: '#ff922b', life: 0.65 });
        }
      }
      if (bf.tickTimer <= 0) {
        bf.tickTimer = 0.55;
        for (const e of session.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - bf.x, e.y - bf.y) <= bf.radius + e.radius) {
            damageEnemy(session, e, Math.max(10, Math.round(p.baseDmg * 0.4)), false, cb);
          }
        }
      }
    } else if (bf.kind === 'boss_buff_heal' || bf.kind === 'boss_buff_speed' || bf.kind === 'boss_buff_dmg') {
      if (bf.tickTimer <= 0) {
        bf.tickTimer = 0.85;
        for (const e of session.enemies) {
          if (e.isBoss && e.hp > 0 && Math.hypot(e.x - bf.x, e.y - bf.y) <= bf.radius + e.radius + 46) {
            if (bf.kind === 'boss_buff_heal') {
              const healAmt = Math.max(120, Math.round(e.maxHp * 0.032));
              e.hp = Math.min(e.maxHp, e.hp + healAmt);
              session.floatingTexts.push({ x: e.x, y: e.y - e.radius - 18, text: `💚 TRỤ BUFF +${healAmt} HP`, color: '#51cf66', life: 0.65 });
            } else if (bf.kind === 'boss_buff_speed') {
              e.bossSpeedBuffTimer = Math.max(e.bossSpeedBuffTimer || 0, 5.5);
              session.floatingTexts.push({ x: e.x, y: e.y - e.radius - 18, text: '⚡ BOSS BUFF TỐC ĐỘ!', color: '#22d3ee', life: 0.65 });
            } else {
              e.bossDmgBuffTimer = Math.max(e.bossDmgBuffTimer || 0, 5.5);
              session.floatingTexts.push({ x: e.x, y: e.y - e.radius - 18, text: '💢 BOSS BUFF SÁT THƯƠNG!', color: '#ff4d4f', life: 0.65 });
            }
          }
        }
      }
    }

    else if (bf.kind === 'lava_pool') {
      if (!p.isFlyingAerial && dPlayer <= bf.radius + p.radius * 0.5 && bf.tickTimer <= 0) {
        bf.tickTimer = 0.65;
        if (biomeMastery === 0 && p.invulnTimer <= 0) {
          const burnDmg = Math.max(5, Math.round(p.maxHp * 0.025));
          applyPlayerDamage(session, persist, burnDmg, 0.25, 2, 0.5);
          session.floatingTexts.push({ x: p.x, y: p.y - 26, text: '🔥 BỎNG NHAM THẠCH!', color: '#ff6b35', life: 0.65 });
        } else if (biomeMastery >= 1) {
          p.fireRateBoostTimer = Math.max(p.fireRateBoostTimer, 1.4);
        }
      }
      if (bf.tickTimer <= 0) {
        bf.tickTimer = 0.5;
        for (const e of session.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - bf.x, e.y - bf.y) <= bf.radius + e.radius) {
            damageEnemy(session, e, Math.max(12, Math.round(p.baseDmg * 0.45)), false, cb);
          }
        }
      }
    } else if (bf.kind === 'fire_crystal') {
      if (dPlayer <= bf.radius + p.radius + 14) {
        audioEngine.nukeBlast();
        session.shockwaves.push({ x: bf.x, y: bf.y, radius: 10, maxRadius: 185, life: 0.35, maxLife: 0.35, color: '#ff6b00', lineWidth: 5 });
        const crystalDmg = Math.round(getCurrentDamage(session, persist).amount * 3.8);
        for (const e of session.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - bf.x, e.y - bf.y) <= 185 + e.radius) {
            damageEnemy(session, e, crystalDmg, true, cb);
          }
        }
        session.runCoins += 20;
        session.floatingTexts.push({ x: bf.x, y: bf.y - 20, text: '💎 NỔ TINH THỂ LỬA +20 XU!', color: '#ffd43b', life: 0.95, big: true });
        session.biomeFeatures.splice(i, 1);
      }
    } else if (bf.kind === 'ice_crystal') {
      if (dPlayer <= bf.radius + p.radius + 14) {
        audioEngine.bossShieldSound();
        session.shockwaves.push({ x: bf.x, y: bf.y, radius: 10, maxRadius: 215, life: 0.38, maxLife: 0.38, color: '#74c0fc', lineWidth: 5 });
        const frostDmg = Math.round(getCurrentDamage(session, persist).amount * 3.0);
        for (const e of session.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - bf.x, e.y - bf.y) <= 215 + e.radius) {
            e.slowTimer = Math.max(e.slowTimer, 4.0);
            e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.6 : 1.8);
            damageEnemy(session, e, frostDmg, true, cb);
          }
        }
        session.floatingTexts.push({ x: bf.x, y: bf.y - 20, text: '❄️ ĐÓNG BĂNG TOÀN BỘ!', color: '#a5f3fc', life: 0.95, big: true });
        session.biomeFeatures.splice(i, 1);
      }
    } else if (bf.kind === 'blizzard_zone') {
      if (dPlayer <= bf.radius) inBlizzard = true;
      if (bf.tickTimer <= 0) {
        bf.tickTimer = 0.4;
        for (const e of session.enemies) {
          if (e.hp > 0 && Math.hypot(e.x - bf.x, e.y - bf.y) <= bf.radius + e.radius) {
            e.slowTimer = Math.max(e.slowTimer, 1.2);
          }
        }
      }
    } else if (bf.kind === 'whirlpool') {
      for (const e of session.enemies) {
        if (e.hp > 0) {
          const d = Math.hypot(bf.x - e.x, bf.y - e.y);
          if (d > 8 && d <= bf.radius * 2.2) {
            const pull = e.isBoss ? 22 : 95;
            e.x += ((bf.x - e.x) / d) * pull * dt;
            e.y += ((bf.y - e.y) / d) * pull * dt;
          }
        }
      }
      if (!p.isFlyingAerial && biomeMastery === 0 && dPlayer > 10 && dPlayer <= bf.radius * 1.6) {
        p.x += ((bf.x - p.x) / dPlayer) * 42 * dt;
        p.y += ((bf.y - p.y) / dPlayer) * 42 * dt;
      }
    } else if (bf.kind === 'pearl_bubble') {
      if (dPlayer <= bf.radius + p.radius + 10) {
        const heal = Math.max(15, Math.round(p.maxHp * 0.1));
        p.hp = Math.min(p.maxHp, p.hp + heal);
        p.fireRateBoostTimer = Math.max(p.fireRateBoostTimer, 3.0);
        session.runCoins += 15;
        audioEngine.pickupExp();
        session.floatingTexts.push({ x: bf.x, y: bf.y - 18, text: `🫧 NGỌC TRAI +${heal} HP & +15 XU!`, color: '#96f2d7', life: 0.95 });
        session.biomeFeatures.splice(i, 1);
      }
    } else if (bf.kind === 'quicksand') {
      if (!p.isFlyingAerial && dPlayer <= bf.radius) onQuicksand = true;
      for (const e of session.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - bf.x, e.y - bf.y) <= bf.radius + e.radius) {
          e.slowTimer = Math.max(e.slowTimer, 0.8);
        }
      }
    } else if (bf.kind === 'desert_oasis') {
      if (dPlayer <= bf.radius + p.radius * 0.5 && bf.tickTimer <= 0) {
        bf.tickTimer = 0.7;
        const heal = Math.max(10, Math.round(p.maxHp * 0.05));
        p.hp = Math.min(p.maxHp, p.hp + heal);
        session.runCoins += 10;
        gainExp(session, persist, 18, cb);
        audioEngine.pickupExp();
        session.floatingTexts.push({ x: p.x, y: p.y - 24, text: `🌴 ỐC ĐẢO +${heal} HP +18 EXP!`, color: '#69db7c', life: 0.75 });
      }
    } else if (bf.kind === 'heal_pillar') {
      if (dPlayer <= bf.radius + p.radius + 14 && bf.tickTimer <= 0) {
        bf.tickTimer = 0.95;
        const heal = Math.max(18, Math.round(p.maxHp * 0.09));
        p.hp = Math.min(p.maxHp, p.hp + heal);
        audioEngine.pickupExp();
        session.shockwaves.push({
          x: bf.x,
          y: bf.y,
          radius: 10,
          maxRadius: bf.radius + 16,
          life: 0.28,
          maxLife: 0.28,
          color: '#51cf66',
          lineWidth: 3,
        });
        session.floatingTexts.push({
          x: p.x,
          y: p.y - 28,
          text: `✚ CỘT HỒI MÁU +${heal} HP`,
          color: '#69db7c',
          life: 0.78,
        });
      }
    } else if (bf.kind === 'speed_pad') {
      if (dPlayer <= bf.radius + p.radius + 8 && bf.tickTimer <= 0) {
        bf.tickTimer = 2.0;
        p.speedBoostTimer = Math.max(p.speedBoostTimer, 6.5);
        audioEngine.dash();
        session.shockwaves.push({
          x: bf.x,
          y: bf.y,
          radius: 8,
          maxRadius: 68,
          life: 0.26,
          maxLife: 0.26,
          color: '#22d3ee',
          lineWidth: 4,
        });
        session.floatingTexts.push({
          x: p.x,
          y: p.y - 28,
          text: '⚡ Ô TĂNG TỐC +45%!',
          color: '#67e8f9',
          life: 0.85,
          big: true,
        });
      }
    } else if (bf.kind === 'rage_altar') {
      if (dPlayer <= bf.radius + p.radius + 10 && bf.tickTimer <= 0) {
        bf.tickTimer = 2.8;
        p.dmgBoostTimer = Math.max(p.dmgBoostTimer, 8.0);
        p.fireRateBoostTimer = Math.max(p.fireRateBoostTimer, 5.0);
        audioEngine.upgrade();
        session.shockwaves.push({
          x: bf.x,
          y: bf.y,
          radius: 10,
          maxRadius: 76,
          life: 0.3,
          maxLife: 0.3,
          color: '#ff6b6b',
          lineWidth: 4,
        });
        session.floatingTexts.push({
          x: p.x,
          y: p.y - 30,
          text: '🔥 BỆ CUỒNG NỘ +50% DAME!',
          color: '#ff8787',
          life: 0.9,
          big: true,
        });
      }
    } else if (bf.kind === 'gift_box') {
      if (dPlayer <= bf.radius + p.radius + 14) {
        const giftCoins = 45 + session.wave * 15;
        const heal = Math.max(25, Math.round(p.maxHp * 0.16));
        session.runCoins += giftCoins;
        p.hp = Math.min(p.maxHp, p.hp + heal);
        p.speedBoostTimer = Math.max(p.speedBoostTimer, 5.0);
        p.dmgBoostTimer = Math.max(p.dmgBoostTimer, 5.0);
        gainExp(session, persist, 45 + session.wave * 12, cb);
        audioEngine.upgrade();
        for (let k = 0; k < 12; k++) {
          const a = (k * Math.PI * 2) / 12;
          session.particles.push({
            x: bf.x,
            y: bf.y,
            vx: Math.cos(a) * 140,
            vy: Math.sin(a) * 140,
            size: 5,
            color: k % 2 === 0 ? '#ffd43b' : '#ff4d6d',
            life: 0.45,
            maxLife: 0.45,
          });
        }
        session.floatingTexts.push({
          x: bf.x,
          y: bf.y - 24,
          text: `🎁 HỘP QUÀ +${giftCoins} XU & BUFF!`,
          color: '#ffd43b',
          life: 1.05,
          big: true,
        });
        session.biomeFeatures.splice(i, 1);
      }
    } else if (bf.kind === 'mossy_chest') {
      if (dPlayer <= bf.radius + p.radius + 14) {
        session.biomeFeatures.splice(i, 1);
        session.paused = true;
        audioEngine.pickupSkill(5);
        cb.onOpenMossyChest?.();
      }
    } else if (bf.kind === 'mystery_shrine') {
      if (dPlayer <= bf.radius + p.radius + 14 && !session.shrineOffer) {
        const shrineId = bf.id;
        session.biomeFeatures.splice(i, 1);
        session.paused = true;
        audioEngine.pickupSkill(5);
        const pactPool = SHRINE_OFFER_POOL.filter((o) => o.kind === 'pact');
        const shuffled = [...pactPool].sort(() => Math.random() - 0.5);
        const blessing = SHRINE_OFFER_POOL.find((o) => o.id === 'purify_blessing')!;
        const options = [shuffled[0], shuffled[1], blessing];
        const offer: ShrineOfferState = {
          shrineId,
          title: 'ĐỀN THỜ BÍ ẨN',
          subtitle: 'Chọn một Huyết Ước đánh đổi sức mạnh hoặc nhận ân điển thanh tẩy',
          options,
        };
        session.shrineOffer = offer;
        cb.onOpenShrine?.(offer);
      }
    }
  }

  if (!inDeepSnow && (p.frozenTimer || 0) <= 0 && (p.freezeGauge || 0) > 0) {
    p.freezeGauge = Math.max(0, (p.freezeGauge || 0) - 20 * dt);
  }

  // Biome Speed & Drift Physics
  if (session.biomeId === 'inferno') {
    biomeSpeedMult = biomeMastery === 0 ? 0.85 : 1 + Math.min(0.24, 0.06 + biomeMastery * 0.035);
  } else if (session.biomeId === 'ice') {
    biomeSpeedMult = biomeMastery === 0 ? (inBlizzard ? 0.68 : 0.8) : 1 + Math.min(0.32, 0.08 + biomeMastery * 0.045);
  } else if (session.biomeId === 'ocean') {
    biomeSpeedMult = biomeMastery === 0 ? 0.78 : 1 + Math.min(0.35, 0.1 + biomeMastery * 0.045);
    if (biomeMastery <= 1) {
      session.biomeCurrentAngle += dt * 0.25;
      const pushStr = biomeMastery === 0 ? 34 : 14;
      p.x += Math.cos(session.biomeCurrentAngle) * pushStr * dt;
      p.y += Math.sin(session.biomeCurrentAngle) * pushStr * dt;
    }
  } else if (session.biomeId === 'desert') {
    if (biomeMastery === 0) {
      biomeSpeedMult = onQuicksand ? 0.45 : 0.72;
    } else if (biomeMastery === 1) {
      biomeSpeedMult = onQuicksand ? 0.78 : 0.92;
    } else {
      biomeSpeedMult = 1 + Math.min(0.36, 0.1 + (biomeMastery - 1) * 0.05);
    }
  } else if (session.biomeId === 'abyss_sanctum') {
    biomeSpeedMult = biomeMastery === 0 ? 0.92 : 1 + Math.min(0.32, 0.08 + biomeMastery * 0.04);
  }

  // Player Movement (Camera-relative forward/strafe in true First-Person POV!)
  let ix = 0;
  let iy = 0;
  if (input.keys['w'] || input.keys['arrowup']) iy -= 1;
  if (input.keys['s'] || input.keys['arrowdown']) iy += 1;
  if (input.keys['a'] || input.keys['arrowleft']) ix -= 1;
  if (input.keys['d'] || input.keys['arrowright']) ix += 1;
  if (input.moveVec.active) {
    ix = input.moveVec.x;
    iy = input.moveVec.y;
  }

  let moveX = ix;
  let moveY = iy;
  if (session.viewMode === 'character_pov') {
    const fwd = -iy; // W / Up -> forward along p.aimAngle
    const strafe = ix; // D / Right -> strafe right perpendicular to p.aimAngle
    const cosA = Math.cos(p.aimAngle);
    const sinA = Math.sin(p.aimAngle);
    moveX = fwd * cosA - strafe * sinA;
    moveY = fwd * sinA + strafe * cosA;
  }

  const aerialSpeedBonus = p.isFlyingAerial ? 1.42 : 1;
  const valkSpeedBonus =
    session.heroId === 'eclipse_valkyrie'
      ? (session.valkyrieForm === 'eclipse' ? 1.18 : 1) * (1 + (p.skills.ev_dual_wings || 0) * 0.06)
      : 1;
  const iceWaterMult = inIceWaterPit ? (p.stamina <= 6 ? 0.34 : 0.54) : 1;
  const deepSnowMult = inDeepSnow ? 0.58 : 1;
  const onFootMult = session.vehicleDestroyed ? 0.62 : 1;
  const corpseBuffSpeedMult = session.corpseBuffTimer > 0 ? 1.22 : 1;
  const effectiveSpeed =
    p.speed *
    (p.isFlyingAerial ? Math.max(1, biomeSpeedMult) : biomeSpeedMult) *
    iceWaterMult *
    deepSnowMult *
    onFootMult *
    corpseBuffSpeedMult *
    (p.speedBoostTimer > 0 ? 1.45 : 1) *
    getShrineAggregates(session).speedMult *
    aerialSpeedBonus *
    valkSpeedBonus;

  if ((p.frozenTimer || 0) > 0) {
    p.vx = 0;
    p.vy = 0;
    p.dashTimer = 0;
  } else if (p.dashTimer > 0) {
    p.dashTimer = Math.max(0, p.dashTimer - dt);
    const dashSpeed = effectiveSpeed * 3.65;
    p.vx = p.dashDirX * dashSpeed;
    p.vy = p.dashDirY * dashSpeed;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.walkPhase += dt * 22;

    p.dashTrailTimer -= dt;
    if (p.dashTrailTimer <= 0) {
      p.dashTrailTimer = 0.028;
      session.dashAfterimages.push({
        heroId: session.heroId,
        x: p.x,
        y: p.y,
        facingX: p.facingX,
        alpha: 0.65,
        life: 0.22,
        maxLife: 0.22,
      });
      const classSparkColor =
        session.heroId === 'warrior'
          ? Math.random() < 0.5 ? '#ff6b6b' : '#ffd43b'
          : session.heroId === 'ranger'
          ? Math.random() < 0.5 ? '#51cf66' : '#a9e34b'
          : session.heroId === 'thief'
          ? Math.random() < 0.5 ? '#7950f2' : '#20c997'
          : session.heroId === 'wizard'
          ? Math.random() < 0.5 ? '#74c0fc' : '#b197fc'
          : session.heroId === 'paladin'
          ? Math.random() < 0.5 ? '#ffd43b' : '#ffffff'
          : session.heroId === 'celestial_god'
          ? Math.random() < 0.5 ? '#74c0fc' : '#ffd43b'
          : Math.random() < 0.5 ? '#ff1e3c' : '#7209b7';

      pushParticleSafe(session, {
        x: p.x + (Math.random() - 0.5) * 14,
        y: p.y + (Math.random() - 0.5) * 10,
        vx: -p.dashDirX * (40 + Math.random() * 80) + (Math.random() - 0.5) * 40,
        vy: -p.dashDirY * (40 + Math.random() * 80) + (Math.random() - 0.5) * 40,
        size: 3.5,
        color: classSparkColor,
        life: 0.28,
        maxLife: 0.28,
        particleKind: 'spark',
      });
    }

    const dashDmg = Math.max(8, Math.round(getCurrentDamage(session, persist).amount * 0.6));
    for (const e of session.enemies) {
      if (e.hp > 0 && e.hitFlash <= 0 && Math.hypot(e.x - p.x, e.y - p.y) < e.radius + p.radius + 8) {
        damageEnemy(session, e, dashDmg, false, cb);
        e.x += p.dashDirX * 16;
        e.y += p.dashDirY * 16;
      }
    }
  } else {
    const mag = Math.hypot(moveX, moveY);
    const nx = mag > 0.05 ? (mag > 1 ? moveX / mag : moveX) : 0;
    const ny = mag > 0.05 ? (mag > 1 ? moveY / mag : moveY) : 0;
    const targetVx = nx * effectiveSpeed;
    const targetVy = ny * effectiveSpeed;

    // Ice Slip Inertia when lacking Ice Traction!
    if (session.biomeId === 'ice' && biomeMastery < 2) {
      const traction = biomeMastery === 0 ? 3.2 : 8.5;
      const blend = Math.min(1, dt * traction);
      p.vx += (targetVx - p.vx) * blend;
      p.vy += (targetVy - p.vy) * blend;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (Math.hypot(p.vx, p.vy) > 12) {
        p.walkPhase += dt * 11;
      }
    } else if (mag > 0.05) {
      p.vx = targetVx;
      p.vy = targetVy;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.walkPhase += dt * 13;
    } else {
      p.vx = 0;
      p.vy = 0;
    }

    if (mag > 0.05 && !input.aim.active && session.viewMode !== 'character_pov') {
      const moveAng = Math.atan2(ny, nx);
      const facing = angleToFacingDir(moveAng);
      p.facingDir = facing.dir;
      p.facingX = facing.facingX;
    }

    // Subtle vehicle tire dust / thruster exhaust sparks when driving at speed
    if (
      session.viewMode !== 'character_pov' &&
      Math.hypot(p.vx, p.vy) > 45 &&
      Math.random() < 0.35
    ) {
      const dustCol =
        session.biomeId === 'ice'
          ? '#e0f2fe'
          : session.biomeId === 'inferno'
          ? '#ff922b'
          : session.biomeId === 'ocean'
          ? '#74c0fc'
          : session.biomeId === 'abyss_sanctum'
          ? '#cc5de8'
          : '#c2a878';
      pushParticleSafe(session, {
        x: p.x - p.facingX * 14 + (Math.random() - 0.5) * 12,
        y: p.y + 14 + (Math.random() - 0.5) * 6,
        vx: -p.vx * 0.14 + (Math.random() - 0.5) * 18,
        vy: -p.vy * 0.14 - 8,
        size: 3.4,
        color: dustCol,
        life: 0.3,
        maxLife: 0.3,
        particleKind: session.biomeId === 'inferno' || session.biomeId === 'abyss_sanctum' ? 'trail' : 'smoke',
      });
    }
  }

  // Desert Sandstorm Wind Blowback (thổi lùi người chơi ra sau)
  if (session.biomeId === 'desert') {
    session.desertWindPhase += dt;
    session.desertWindGustTimer -= dt;
    if (session.desertWindGustTimer <= 0) {
      session.desertWindActive = !session.desertWindActive;
      session.desertWindGustTimer = session.desertWindActive ? 2.6 : 2.3;
      if (session.desertWindActive) {
        session.floatingTexts.push({
          x: p.x,
          y: p.y - 32,
          text: '💨 BÃO CÁT THỔI LÙI!',
          color: '#ffd43b',
          life: 0.9,
          big: true,
        });
      }
    }

    if (p.dashTimer <= 0) {
      const moveMag = Math.hypot(ix, iy);
      const backX = moveMag > 0.08 ? -ix / moveMag : -p.facingX;
      const backY = moveMag > 0.08 ? -iy / moveMag : Math.sin(session.desertWindPhase * 2.1) * 0.16;
      const norm = Math.hypot(backX, backY) || 1;
      const steadyPush = biomeMastery === 0 ? 32 : Math.max(10, 26 - biomeMastery * 3);
      const gustPush = session.desertWindActive
        ? biomeMastery === 0
          ? 112
          : Math.max(36, 98 - biomeMastery * 12)
        : 0;
      const totalPush = steadyPush + gustPush;
      p.x += (backX / norm) * totalPush * dt;
      p.y += (backY / norm) * totalPush * dt;

      if (session.desertWindActive && Math.random() < 0.72) {
        const px = p.x + (Math.random() - 0.5) * 260;
        const py = p.y + (Math.random() - 0.5) * 180;
        session.particles.push({
          x: px,
          y: py,
          vx: (backX / norm) * (240 + Math.random() * 140),
          vy: (backY / norm) * (240 + Math.random() * 140) + (Math.random() - 0.5) * 40,
          size: 3 + Math.random() * 3,
          color: Math.random() < 0.5 ? '#ffe066' : '#f0c674',
          life: 0.35,
          maxLife: 0.35,
        });
      }
    }
  } else {
    session.desertWindActive = false;
  }

  rebuildEnemyGrid(session.enemies);

  // Abyss Sovereign Godlike Suite: VIP Regen, Dense Black Smoke, Damaging Shadow Pools, Orbiting Shadow Ring, Auto-Nukes & Twin Eye Death Lasers
  if (session.heroId === 'abyss_sovereign') {
    const abDmg = getCurrentDamage(session, persist).amount;

    // 1. Super VIP Passive HP Regeneration (+4.2% maxHP + 18 HP / sec)
    p.hp = Math.min(p.maxHp, p.hp + (p.maxHp * 0.042 + 18) * dt);

    // 2. Drop Damaging Dark Shadow Circles wherever the Sovereign goes (and under feet)
    session.skillTimers.darkTrailTick -= dt;
    const isMoving = Math.hypot(p.vx, p.vy) > 10;
    if (session.skillTimers.darkTrailTick <= 0) {
      session.skillTimers.darkTrailTick = isMoving ? 0.065 : 0.45;
      const lastMark = session.darkTrailMarks[session.darkTrailMarks.length - 1];
      const movedEnough = !lastMark || Math.hypot(lastMark.x - p.x, lastMark.y - (p.y + 10)) > 22;
      if (isMoving || movedEnough) {
        session.darkTrailMarks.push({
          x: p.x,
          y: p.y + 10,
          radius: 44,
          life: 8.5,
          maxLife: 8.5,
        });
        if (session.darkTrailMarks.length > 96) {
          session.darkTrailMarks.shift();
        }
      }
    }

    // Continuous Shadow Pool Damage to any enemy stepping inside any darkTrailMark
    session.skillTimers.abTrailDmgTick -= dt;
    if (session.skillTimers.abTrailDmgTick <= 0) {
      session.skillTimers.abTrailDmgTick = 0.28;
      const trailBurnLv = p.skills.ab_dark_trail_burn || 0;
      const poolDmg = Math.round(abDmg * (0.95 + trailBurnLv * 0.35));
      const markLen = session.darkTrailMarks.length;
      const markStart = Math.max(0, markLen - 48);
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        for (let m = markLen - 1; m >= markStart; m -= 2) {
          const dm = session.darkTrailMarks[m];
          if (distSqWithin(e.x, e.y, dm.x, dm.y, dm.radius + e.radius)) {
            e.slowTimer = Math.max(e.slowTimer, 1.3);
            damageEnemy(session, e, poolDmg, false, cb);
            break;
          }
        }
      }
    }

    // 3. Dense Black Smoke & Dark Exhaust billowing around the Sovereign continuously
    const smokeId = persist.darkCosmetics?.exhaustColor || 'crimson';
    session.skillTimers.smokeExhaustTick -= dt;
    if (session.skillTimers.smokeExhaustTick <= 0) {
      session.skillTimers.smokeExhaustTick = 0.04;
      const rainbowPalette = ['#ff2a4b', '#ff922b', '#ffd43b', '#51cf66', '#00f0ff', '#b15cff'];
      const smokeMeta = DARK_SMOKE_COLORS.find((c) => c.id === smokeId);
      const accentCol =
        smokeId === 'rainbow'
          ? rainbowPalette[Math.floor(session.elapsed * 8) % rainbowPalette.length]
          : smokeId === 'none'
          ? '#1a111a'
          : smokeMeta?.color || '#ff2a4b';

      for (let s = 0; s < 3; s++) {
        const ang = Math.random() * Math.PI * 2;
        const spread = 8 + Math.random() * 24;
        pushParticleSafe(session, {
          x: p.x + Math.cos(ang) * spread,
          y: p.y + 4 + Math.sin(ang) * (spread * 0.65),
          vx: -p.vx * 0.16 + Math.cos(ang) * 26,
          vy: -p.vy * 0.16 - 18 + (Math.random() - 0.5) * 20,
          size: s === 0 ? 11 + Math.random() * 5 : 8 + Math.random() * 4,
          color: s < 2 ? '#0b090e' : accentCol,
          life: 0.55,
          maxLife: 0.55,
        });
      }
    }

    // 4. Permanent Orbiting Dark Shadow Circle (Damages enemies + destroys enemy bullets)
    session.skillTimers.abDarkCircleTick -= dt;
    if (session.skillTimers.abDarkCircleTick <= 0) {
      session.skillTimers.abDarkCircleTick = 0.18;
      const circleR = 96;
      const ringDmg = Math.round(abDmg * 1.85);
      for (const e of session.enemies) {
        if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, circleR + e.radius)) {
          damageEnemy(session, e, ringDmg, false, cb);
        }
      }
      for (let ep = session.enemyProjectiles.length - 1; ep >= 0; ep--) {
        if (distSqWithin(session.enemyProjectiles[ep].x, session.enemyProjectiles[ep].y, p.x, p.y, circleR + 8)) {
          swapPop(session.enemyProjectiles, ep);
        }
      }
    }

    // 5. Continuous Auto-Nuclear Bombs (Bắn Bom Nguyên Tử Liên Tục)
    session.skillTimers.abAutoNukeTimer -= dt;
    if (session.skillTimers.abAutoNukeTimer <= 0 && session.enemies.length > 0) {
      session.skillTimers.abAutoNukeTimer = Math.max(1.05, 1.55 * p.starCdrMult);
      let top1: EnemyEntity | null = null;
      let top2: EnemyEntity | null = null;
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        if (!top1 || e.hp > top1.hp) {
          top2 = top1;
          top1 = e;
        } else if (!top2 || e.hp > top2.hp) {
          top2 = e;
        }
      }
      if (top1) {
        audioEngine.nukeBlast();
        const nukeTargets = top2 ? [top1, top2] : [top1];
        for (let nt = 0; nt < nukeTargets.length; nt++) {
          const nukeTarget = nukeTargets[nt];
          const ang = Math.atan2(nukeTarget.y - p.y, nukeTarget.x - p.x) + (nt === 1 ? 0.14 : 0);
          pushProjectileSafe(session, {
            x: p.x + Math.cos(ang) * 18,
            y: p.y + Math.sin(ang) * 18,
            vx: Math.cos(ang) * 540,
            vy: Math.sin(ang) * 540,
            radius: nt === 0 ? 16 : 13,
            dmg: Math.round(abDmg * (nt === 0 ? 12.5 : 8.5)),
            isCrit: true,
            isFireball: true,
            projKind: 'nuke',
            isHoming: true,
            angle: ang,
            color: '#ff1e3c',
            glowColor: '#ffd43b',
            starTier: 10,
            life: 1.5,
            maxLife: 1.5,
            pierce: 1,
            aoeRadius: nt === 0 ? 220 : 170,
            hitSet: new Set(),
          });
        }
      }
    }

    // 6. Continuous Twin Crimson Eye Lasers + Heavy Tia Lazer Tử Thần (Bắn Liên Tục)
    session.skillTimers.abEyeLaserTimer -= dt;
    if (session.skillTimers.abEyeLaserTimer <= 0 && session.enemies.length > 0) {
      session.skillTimers.abEyeLaserTimer = Math.max(0.42, 0.58 * p.starCdrMult);
      session.skillTimers.abEyeLaserBurstCount += 1;
      const aimAng = getAimAngle(session, input, 680);
      const beamLen = 780;
      const dx = Math.cos(aimAng);
      const dy = Math.sin(aimAng);
      const perpX = -dy;
      const perpY = dx;
      audioEngine.deathRayBeam();

      // Twin crimson eye beams emerging continuously from Sovereign's eyes
      for (const eyeSide of [-5, 5]) {
        const ox = p.x + perpX * eyeSide;
        const oy = p.y - 14 + perpY * eyeSide;
        session.laserBeams.push({
          x1: ox,
          y1: oy,
          x2: ox + dx * beamLen,
          y2: oy + dy * beamLen,
          width: 12,
          color: '#ff1e3c',
          life: 0.24,
          maxLife: 0.24,
        });
      }

      // Massive central Tia Lazer Tử Thần firing every burst
      session.laserBeams.push({
        x1: p.x,
        y1: p.y - 12,
        x2: p.x + dx * beamLen,
        y2: p.y - 12 + dy * beamLen,
        width: 30,
        color: '#cc5de8',
        life: 0.28,
        maxLife: 0.28,
      });

      const eyeDmg = Math.round(abDmg * 11.5);
      const corridorHalfW = 36;
      for (const e of session.enemies) {
        if (e.hp <= 0) continue;
        const ex = e.x - p.x;
        const ey = e.y - (p.y - 12);
        const proj = ex * dx + ey * dy;
        if (proj >= -10 && proj <= beamLen) {
          const perp = Math.abs(ex * dy - ey * dx);
          if (perp <= corridorHalfW + e.radius) {
            damageEnemy(session, e, eyeDmg, true, cb);
          }
        }
      }
    }

    // 7. Continuous 5-Ray Dark Bolt Volley (Loạt đạn bóng tối 5 tia bắn liên tục)
    session.skillTimers.abDarkVolleyTimer -= dt;
    if (session.skillTimers.abDarkVolleyTimer <= 0 && session.enemies.length > 0) {
      session.skillTimers.abDarkVolleyTimer = Math.max(0.24, 0.38 * p.starCdrMult);
      const vAng = getAimAngle(session, input, 640);
      audioEngine.gunShot('abyss_reaper_cannon');
      for (let i = 0; i < 5; i++) {
        const spread = (i - 2) * 0.16;
        const a = vAng + spread;
        session.projectiles.push({
          x: p.x + Math.cos(a) * 18,
          y: p.y + Math.sin(a) * 18,
          vx: Math.cos(a) * 580,
          vy: Math.sin(a) * 580,
          radius: 10,
          dmg: Math.round(abDmg * 2.25),
          isCrit: true,
          isFireball: false,
          projKind: 'abyss_orb',
          angle: a,
          knockback: 22,
          color: '#ff1e3c',
          glowColor: '#7950f2',
          starTier: 10,
          life: 1.15,
          maxLife: 1.15,
          pierce: 6,
          aoeRadius: 32,
          hitSet: new Set(),
        });
      }
    }

    // 8. Continuous Body Shockwave Pulse (Sóng xung kích bắn liên tục ra từ người)
    session.skillTimers.abShockwaveTimer -= dt;
    if (session.skillTimers.abShockwaveTimer <= 0) {
      session.skillTimers.abShockwaveTimer = Math.max(0.62, 0.95 * p.starCdrMult);
      const swRad = 300;
      session.shockwaves.push(
        { x: p.x, y: p.y, radius: 18, maxRadius: swRad, life: 0.36, maxLife: 0.36, color: '#ff1e3c', lineWidth: 8 },
        { x: p.x, y: p.y, radius: 10, maxRadius: swRad * 0.72, life: 0.3, maxLife: 0.3, color: '#9c36b5', lineWidth: 5 }
      );
      const swDmg = Math.round(abDmg * 5.2);
      const swN = queryEnemyGrid(p.x, p.y, swRad, _zoneGridBuf);
      for (let zi = 0; zi < swN; zi++) {
        const e = _zoneGridBuf[zi];
        if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, swRad + e.radius)) {
          const ka = Math.atan2(e.y - p.y, e.x - p.x);
          e.x += Math.cos(ka) * (e.isBoss ? 8 : 42);
          e.y += Math.sin(ka) * (e.isBoss ? 8 : 42);
          damageEnemy(session, e, swDmg, true, cb);
        }
      }
      const swBulletR = swRad * 0.85;
      for (let ep = session.enemyProjectiles.length - 1; ep >= 0; ep--) {
        if (distSqWithin(session.enemyProjectiles[ep].x, session.enemyProjectiles[ep].y, p.x, p.y, swBulletR)) {
          swapPop(session.enemyProjectiles, ep);
        }
      }
    }

    // 9. Multi-Tier Dark Laser Domes Radiating Outward (Những vòm lazer bóng tối bắn nhiều tầng từ người ra)
    session.skillTimers.abLaserDomeTimer -= dt;
    if (session.skillTimers.abLaserDomeTimer <= 0 && session.enemies.length > 0) {
      session.skillTimers.abLaserDomeTimer = Math.max(0.88, 1.25 * p.starCdrMult);
      const domeTiers = [
        { rad: 175, spokes: 8, width: 10, color: '#ff1e3c', mult: 4.2, spin: session.elapsed * 1.4 },
        { rad: 315, spokes: 12, width: 14, color: '#cc5de8', mult: 5.5, spin: -session.elapsed * 1.1 },
        { rad: 465, spokes: 16, width: 18, color: '#7950f2', mult: 6.8, spin: session.elapsed * 0.8 },
      ];
      for (const tier of domeTiers) {
        session.shockwaves.push({
          x: p.x,
          y: p.y,
          radius: Math.max(18, tier.rad - 60),
          maxRadius: tier.rad,
          life: 0.34,
          maxLife: 0.34,
          color: tier.color,
          lineWidth: 5,
        });
        for (let i = 0; i < tier.spokes; i++) {
          const a1 = tier.spin + (i * Math.PI * 2) / tier.spokes;
          const a2 = tier.spin + ((i + 1) * Math.PI * 2) / tier.spokes;
          const rx1 = p.x + Math.cos(a1) * tier.rad;
          const ry1 = p.y + Math.sin(a1) * tier.rad;
          const rx2 = p.x + Math.cos(a2) * tier.rad;
          const ry2 = p.y + Math.sin(a2) * tier.rad;
          // Radial spoke + dome arc segment
          session.laserBeams.push(
            {
              x1: p.x,
              y1: p.y,
              x2: rx1,
              y2: ry1,
              width: tier.width * 0.72,
              color: tier.color,
              life: 0.28,
              maxLife: 0.28,
            },
            {
              x1: rx1,
              y1: ry1,
              x2: rx2,
              y2: ry2,
              width: tier.width,
              color: i % 2 === 0 ? '#ff1e3c' : tier.color,
              life: 0.3,
              maxLife: 0.3,
            }
          );
        }
        const tierDmg = Math.round(abDmg * tier.mult);
        const tierN = queryEnemyGrid(p.x, p.y, tier.rad + 22, _zoneGridBuf);
        for (let zi = 0; zi < tierN; zi++) {
          const e = _zoneGridBuf[zi];
          if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, tier.rad + 22 + e.radius)) {
            damageEnemy(session, e, tierDmg, true, cb);
          }
        }
      }
    }
  }

  // Update 360-degree gun aim & 4-way hero/vehicle facing toward mouse cursor (or nearest target fallback)
  p.aimAngle = getAimAngle(session, input, 540);
  if (input.aim.active) {
    const facing = angleToFacingDir(p.aimAngle);
    p.facingDir = facing.dir;
    p.facingX = facing.facingX;
  } else if (Math.hypot(p.vx, p.vy) <= 1 && session.enemies.length > 0) {
    const facing = angleToFacingDir(p.aimAngle);
    p.facingDir = facing.dir;
    p.facingX = facing.facingX;
  }

  // Update Spike Walls (Erupting Underground Spikes!)
  for (let i = session.spikeWalls.length - 1; i >= 0; i--) {
    const sp = session.spikeWalls[i];
    if (!sp.erupted) {
      sp.eruptDelay -= dt;
      if (sp.eruptDelay <= 0) {
        sp.erupted = true;
        audioEngine.spikeWall();
        session.screenShake = Math.max(session.screenShake, 3);
        session.shockwaves.push({
          x: sp.x,
          y: sp.y,
          radius: 6,
          maxRadius: sp.radius * 1.45,
          life: 0.22,
          maxLife: 0.22,
          color: sp.tipColor,
          lineWidth: 2.5,
        });
        for (let k = 0; k < 6; k++) {
          const a = -Math.PI + Math.random() * Math.PI;
          session.particles.push({
            x: sp.x + (Math.random() - 0.5) * 14,
            y: sp.y,
            vx: Math.cos(a) * (40 + Math.random() * 80),
            vy: Math.sin(a) * (70 + Math.random() * 90),
            size: 4 + (k % 2),
            color: k % 2 === 0 ? sp.tipColor : '#6b4f3a',
            life: 0.34,
            maxLife: 0.34,
          });
        }
        // Burst impale damage on eruption
        if (sp.isEnemySpike) {
          if (distSqWithin(p.x, p.y, sp.x, sp.y, sp.radius + p.radius + 4) && p.invulnTimer <= 0) {
            if (applyPlayerDamage(session, persist, sp.dmg, 0.5, 6, 0.6, true)) return;
          }
        } else {
          const spN = queryEnemyGrid(sp.x, sp.y, sp.radius + 6, _zoneGridBuf);
          for (let zi = 0; zi < spN; zi++) {
            const e = _zoneGridBuf[zi];
            if (e.hp > 0 && distSqWithin(e.x, e.y, sp.x, sp.y, sp.radius + e.radius + 6)) {
              sp.hitSet.add(e);
              const ka = Math.atan2(e.y - sp.y, e.x - sp.x);
              e.x += Math.cos(ka) * (e.isBoss ? 6 : 26);
              e.y += Math.sin(ka) * (e.isBoss ? 6 : 26);
              e.slowTimer = Math.max(e.slowTimer, 1.2);
              damageEnemy(session, e, sp.dmg, true, cb);
            }
          }
        }
      }
      continue;
    }

    sp.life -= dt;
    sp.tickTimer -= dt;
    if (sp.tickTimer <= 0) {
      sp.tickTimer = 0.3;
      if (sp.isEnemySpike) {
        if (distSqWithin(p.x, p.y, sp.x, sp.y, sp.radius + p.radius) && p.invulnTimer <= 0) {
          if (applyPlayerDamage(session, persist, Math.max(6, Math.round(sp.dmg * 0.45)), 0.4, 4, 0.6, true)) return;
        }
      } else {
        const spN = queryEnemyGrid(sp.x, sp.y, sp.radius, _zoneGridBuf);
        for (let zi = 0; zi < spN; zi++) {
          const e = _zoneGridBuf[zi];
          if (e.hp > 0 && distSqWithin(e.x, e.y, sp.x, sp.y, sp.radius + e.radius)) {
            const ka = Math.atan2(e.y - sp.y, e.x - sp.x);
            e.x += Math.cos(ka) * (e.isBoss ? 2 : 12);
            e.y += Math.sin(ka) * (e.isBoss ? 2 : 12);
            e.slowTimer = Math.max(e.slowTimer, 0.8);
            damageEnemy(session, e, Math.max(6, Math.round(sp.dmg * 0.5)), false, cb);
          }
        }
      }
    }
    if (sp.life <= 0) swapPop(session.spikeWalls, i);
  }

  for (let i = session.dashAfterimages.length - 1; i >= 0; i--) {
    const img = session.dashAfterimages[i];
    img.life -= dt;
    img.alpha = Math.max(0, (img.life / img.maxLife) * 0.65);
    if (img.life <= 0) swapPop(session.dashAfterimages, i);
  }
  for (let i = session.shockwaves.length - 1; i >= 0; i--) {
    const sw = session.shockwaves[i];
    sw.life -= dt;
    const progress = 1 - Math.max(0, sw.life / sw.maxLife);
    sw.radius = 8 + (sw.maxRadius - 8) * progress;
    if (sw.life <= 0) swapPop(session.shockwaves, i);
  }

  // Update Earth Walls (Unbreakable by time! Only break when enemies shoot them down to 0 HP)
  for (let i = session.earthWalls.length - 1; i >= 0; i--) {
    const ew = session.earthWalls[i];
    if (ew.hitFlash > 0) ew.hitFlash = Math.max(0, ew.hitFlash - dt);
    if (ew.hp <= 0 || Math.hypot(ew.x - p.x, ew.y - p.y) > 1650) {
      session.earthWalls.splice(i, 1);
    }
  }
  if (session.earthWalls.length > 14) {
    session.earthWalls.splice(0, session.earthWalls.length - 14);
  }

  // Update Body Tentacle Strikes
  for (let i = session.tentacleStrikes.length - 1; i >= 0; i--) {
    const t = session.tentacleStrikes[i];
    t.life -= dt;
    t.x = p.x;
    t.y = p.y;
    if (t.life <= 0) session.tentacleStrikes.splice(i, 1);
  }

  // Hyper-Dense Chasing Mob Swarm (Skipped in Boss Rush for pure All-Boss Gauntlet!)
  if (session.gameMode !== 'boss_rush') {
    session.spawnTimer -= dt;
    if (session.spawnTimer <= 0) {
      const maxEnemyCap = Math.min(180, Math.round((76 + session.wave * 14) * (session.difficulty === 'super_hard' ? 1.2 : 1)));
      if (session.enemies.length < maxEnemyCap) {
        const batch = session.wave === 1 ? 8 : session.wave === 2 ? 11 : Math.min(16, 9 + Math.floor(session.wave * 1.15));
        for (let i = 0; i < batch; i++) spawnEnemy(session, viewW, viewH);
      }
      session.spawnTimer = Math.max(0.14, (0.38 - session.wave * 0.03) * diffCfg.spawnIntervalMult);
    }
  }

  // Periodic God Chest (Rương Thần) Drop — balanced spawn cadence
  session.skillTimers.godChestTimer -= dt;
  if (session.skillTimers.godChestTimer <= 0) {
    session.skillTimers.godChestTimer = Math.max(56, 85 - session.wave * 2);
    if (session.bossKills >= 1 || session.elapsed >= 70) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 190 + Math.random() * 140;
      session.roadPickups.push({
        x: p.x + Math.cos(ang) * dist,
        y: p.y + Math.sin(ang) * dist,
        type: 'god_chest',
        bobPhase: 0,
      });
      cb.onToast('🌟 RƯƠNG THẦN ĐÃ GIÁNG LÂM GẦN BẠN!');
    }
  }

  // Mốc Màn 5, 10, 15, 20... tự động triệu hồi QUỶ VƯƠNG ĐỊA NGỤC 2 MẠNG! (Survival only)
  if (
    session.gameMode === 'survival' &&
    session.wave >= 5 &&
    session.wave % 5 === 0 &&
    (session.lastDemonKingWave || 0) < session.wave
  ) {
    session.lastDemonKingWave = session.wave;
    const hasLiveDemonKing = session.enemies.some((em) => em.isBoss && em.hp > 0 && em.bossVariant === 'demon_king');
    if (!hasLiveDemonKing) {
      const milestoneMult = 1.2 + Math.floor(session.wave / 5) * 0.25;
      spawnBossEnemy(session, viewW, viewH, persist, cb, milestoneMult, false, 'demon_king');
    }
    session.bossTimer = Math.max(12, (26 - session.wave * 1.0) * diffCfg.bossTimerMult);
  }

  session.bossTimer -= dt;
  if (session.gameMode === 'survival' && session.bossTimer <= 0) {
    const activeBossCount = session.enemies.filter((em) => em.isBoss && em.hp > 0).length;
    if (activeBossCount < 4) {
      spawnBossEnemy(session, viewW, viewH, persist, cb);
    }
    session.bossTimer = Math.max(12, (26 - session.wave * 1.0) * diffCfg.bossTimerMult);
  }
  // Boss Rush Sequential All-Boss Gauntlet Spawner
  if (session.gameMode === 'boss_rush' && !session.bossRushVictory) {
    const liveBosses = session.enemies.filter((em) => em.isBoss && em.hp > 0).length;
    const nextIdx = session.bossRushIndex || 0;
    if (liveBosses === 0 && nextIdx < BOSS_RUSH_ORDER.length) {
      session.bossRushNextTimer = (session.bossRushNextTimer || 0) - dt;
      if ((session.bossRushNextTimer || 0) <= 0) {
        const variant = BOSS_RUSH_ORDER[nextIdx];
        spawnBossEnemy(session, viewW, viewH, persist, cb, 1, false, variant);
        const label = BOSS_SKILL_POOLS[variant]?.name || variant;
        session.bossRushBanner = {
          text: `BOSS ${nextIdx + 1}/${BOSS_RUSH_ORDER.length} · ${label.toUpperCase()}`,
          timer: 2.4,
          maxTimer: 2.4,
        };
      }
    }
  }
  if (session.bossRushBanner) {
    session.bossRushBanner.timer -= dt;
    if (session.bossRushBanner.timer <= 0) session.bossRushBanner = null;
  }
  if (
    session.gameMode === 'endless_tower' &&
    Math.max(1, session.towerFloor || 1) % 3 === 0 &&
    !session.towerBossSpawned &&
    (session.towerKillsOnFloor || 0) >= Math.ceil((session.towerKillsNeeded || 15) * 0.5)
  ) {
    session.towerBossSpawned = true;
    const fl = Math.max(1, session.towerFloor || 1);
    spawnBossEnemy(session, viewW, viewH, persist, cb, 1 + (fl - 1) * 0.14);
  }
  if (session.towerFloorBanner) {
    session.towerFloorBanner.timer -= dt;
    if (session.towerFloorBanner.timer <= 0) session.towerFloorBanner = null;
  }

  // Stance timers
  if (p.swordSlashTimer > 0) p.swordSlashTimer = Math.max(0, p.swordSlashTimer - dt);
  if (p.shieldBlockFlash > 0) p.shieldBlockFlash = Math.max(0, p.shieldBlockFlash - dt);

  // Active Stance Combat: Gun (Dual Guns) vs Sword (Melee Cleave) vs Shield (Barrier + Bash + Reflect)
  const activeVehStats = getEquippedVehicleStats(persist);
  const insideTankMode = !!activeVehStats.veh.isTank && !p.tankHatchOpen;
  if (!session.autoFirePaused) {
    if (activeVehStats.veh.isTank) {
      updateTankMainTurret(session, persist, dt, cb, input);
    }
    if (!insideTankMode) {
      if (p.weaponMode === 'sword') {
        p.swordAutoCd -= dt;
        const rapidSword =
          (p.fireRateBoostTimer > 0 ? 1.4 : 1) *
          (p.gunOverdriveTimer > 0 ? 1.35 : 1) *
          (activeVehStats.veh.isTank ? 1.25 : 1) *
          getShrineAggregates(session).fireRateMult;
        const meleeId = getEquippedMeleeId(persist);
        if (p.swordAutoCd <= 0) {
          p.swordAutoCd = Math.max(0.22, (0.44 * p.starCdrMult) / rapidSword);
          const slashAng = getAimAngle(session, input, 520);
          p.swordSlashAngle = slashAng;
          p.swordSlashTimer = 0.22;
          audioEngine.dash();
          const forgeBonus = 1 + getForgeBonusStats(persist.forgedHeroes?.[session.heroId] || 0).dmgMultAdd;
          const meleeMult = meleeId === 'void_katana' ? 3.15 : meleeId === 'shock_baton' ? 2.65 : 2.45;
          const meleeDmg = Math.round(getCurrentDamage(session, persist).amount * meleeMult * forgeBonus);
          const slashRadius = (meleeId === 'shock_baton' ? 156 : 136) * p.starAoeMult;

          const slashN = queryEnemyGrid(p.x, p.y, slashRadius, _zoneGridBuf);
          for (let zi = 0; zi < slashN; zi++) {
            const e = _zoneGridBuf[zi];
            if (e.hp <= 0) continue;
            const dxS = e.x - p.x;
            const dyS = e.y - p.y;
            const maxS = slashRadius + e.radius;
            if (Math.abs(dxS) > maxS || Math.abs(dyS) > maxS) continue;
            const dist = Math.hypot(dxS, dyS);
            if (dist <= maxS) {
              const rawDiff = Math.atan2(dyS, dxS) - slashAng;
              const diff = Math.atan2(Math.sin(rawDiff), Math.cos(rawDiff));
              if (Math.abs(diff) <= 1.65 || dist < 44) {
                const ka = Math.atan2(dyS, dxS);
                e.x += Math.cos(ka) * (e.isBoss ? 4 : 24);
                e.y += Math.sin(ka) * (e.isBoss ? 4 : 24);
                if (meleeId === 'shock_baton') {
                  const hitDmg = e.isBoss ? meleeDmg : e.hp + 99999;
                  if (e.isBoss) e.stunTimer = Math.max(e.stunTimer, 0.75);
                  damageEnemy(session, e, hitDmg, true, cb);
                  session.lightningArcs.push({
                    x1: p.x,
                    y1: p.y,
                    x2: e.x,
                    y2: e.y,
                    life: 0.14,
                    color: '#00f0ff',
                  });
                } else {
                  damageEnemy(session, e, meleeDmg, true, cb);
                }
              }
            }
          }
          if (meleeId === 'void_katana') {
            for (const spread of [-0.22, 0, 0.22]) {
              const wa = slashAng + spread;
              session.projectiles.push({
                x: p.x + Math.cos(wa) * 16,
                y: p.y + Math.sin(wa) * 16,
                vx: Math.cos(wa) * 520,
                vy: Math.sin(wa) * 520,
                radius: 13,
                dmg: Math.round(meleeDmg * 0.75),
                isCrit: true,
                isFireball: false,
                projKind: 'crimson_slash',
                angle: wa,
                color: '#ff2a4b',
                glowColor: '#ffffff',
                life: 0.45,
                maxLife: 0.45,
                pierce: 6,
                aoeRadius: 24,
                hitSet: new Set(),
              });
            }
          }
          // Sword slashes cut incoming enemy bullets cleanly!
          for (let epIdx = session.enemyProjectiles.length - 1; epIdx >= 0; epIdx--) {
            const ep = session.enemyProjectiles[epIdx];
            if (distSqWithin(ep.x, ep.y, p.x, p.y, slashRadius)) {
              swapPop(session.enemyProjectiles, epIdx);
            }
          }
        }
      } else if (p.weaponMode === 'shield' && persist.equippedShieldId !== 'none') {
        p.shieldStanceBashCd -= dt;
        if (p.shieldStanceBashCd <= 0) {
          const shStats = getEquippedShieldStats(persist);
          const nearN = queryEnemyGrid(p.x, p.y, 135, _zoneGridBuf);
          let hasCloseEnemy = false;
          for (let zi = 0; zi < nearN; zi++) {
            const e = _zoneGridBuf[zi];
            if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, 135 + e.radius)) {
              hasCloseEnemy = true;
              break;
            }
          }
          if (hasCloseEnemy) {
            p.shieldStanceBashCd = 1.15;
            p.shieldBlockFlash = 0.28;
            audioEngine.bossShieldSound();
            const isAssDark = persist.equippedShieldId === 'ass_dark';
            const bashRad = isAssDark ? 175 : 135;
            const bashDmg = Math.round(getCurrentDamage(session, persist).amount * (1.8 + (shStats?.reflectMult || 0.8)));
            session.shockwaves.push({
              x: p.x,
              y: p.y,
              radius: 14,
              maxRadius: bashRad,
              life: 0.3,
              maxLife: 0.3,
              color: isAssDark ? '#ff1e3c' : shStats?.sh.coreColor || '#74c0fc',
              lineWidth: 5,
            });
            const bashN = queryEnemyGrid(p.x, p.y, bashRad, _zoneGridBuf);
            for (let zi = 0; zi < bashN; zi++) {
              const e = _zoneGridBuf[zi];
              if (e.hp > 0 && distSqWithin(e.x, e.y, p.x, p.y, bashRad + e.radius)) {
                const ka = Math.atan2(e.y - p.y, e.x - p.x);
                e.x += Math.cos(ka) * (e.isBoss ? 6 : 30);
                e.y += Math.sin(ka) * (e.isBoss ? 6 : 30);
                e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.25 : 0.9);
                damageEnemy(session, e, bashDmg, true, cb);
              }
            }
          } else {
            p.shieldStanceBashCd = 0.2;
          }
        }
      } else {
        const gunStats = getEquippedGunStats(persist);
        const secStats =
          persist.secondaryGunId && persist.secondaryGunId !== 'none' && persist.unlockedGuns?.[persist.secondaryGunId]
            ? getGunComputedStats(persist, persist.secondaryGunId)
            : null;
        const fireGun = !gunStats.isEmpty ? gunStats : secStats;
        if (fireGun) {
          session.attackTimer -= dt;
          const overdriveMult = p.gunOverdriveTimer > 0 ? 1.65 : 1;
          const rapidBonus =
            (1 +
              (p.skills.rapid_volley || 0) * 0.14 +
              (p.skills.w10_overdrive_ammo_core || 0) * 0.45 +
              (p.skills.s_chrono_field || 0) * 0.12 +
              (p.skills.w10_omega_arsenal_link || 0) * 0.35) *
            (p.fireRateBoostTimer > 0 ? 1.45 : 1) *
            (activeVehStats.veh.isTank ? 1.25 : 1) *
            getShrineAggregates(session).fireRateMult *
            overdriveMult;
          const cd = Math.max(0.045, 0.42 / (fireGun.fireRateMult * rapidBonus));
          if (session.attackTimer <= 0) {
            session.attackTimer = cd;
            session.attackCycleMax = cd;
            firePrimaryWeapon(session, persist, input, cb);
          }
        }
      }
      updateHeroDefaultWeapon(session, persist, dt, cb, input);
      updateAwakenedWeapons(session, persist, dt, cb, input);
    }

    fireVehicleMountedGuns(session, persist, dt, cb, input);
    updateVehicleAuxTurret(session, persist, dt, cb, input);
  }

  if ((p.skills.chain_bolt || 0) > 0) {
    session.lightningTimer -= dt;
    if (session.lightningTimer <= 0) {
      session.lightningTimer = Math.max(0.8, (2.2 - p.skills.chain_bolt * 0.22) * p.starCdrMult);
      triggerChainLightning(session, persist, cb);
    }
  }

  triggerCustomSkills(session, persist, dt, cb, input);
  updateHeroExclusiveSkills(session, persist, dt, cb, input);
  updateCuteChicks(session, dt, cb);
  updateNewSkillsAndArsenal(session, persist, dt, cb, input);
  updateVehicleAttachments(session, persist, dt, cb);
  updateGearUnlockableSkills(session, persist, dt, cb, input);
  updateSkinPassiveSkill(session, persist, dt, cb);
  updatePortalsAndShadowBosses(session, persist, dt, viewW, viewH, cb);
  updateAllySkulls(session, persist, dt, cb, input);
  updateLaserSalvoStreams(session, dt);
  updateFireDragons(session, dt, cb);
  updatePetRuntime(session, persist, dt, cb);

  // Update Destructible Obstacles, Reward Chests, Boss Telegraphs & Weather Banners
  if (!session.destructibles) session.destructibles = [];
  if (session.destructibles.length === 0) {
    for (let di = 0; di < 5; di++) spawnDestructibleProp(session, di === 0);
  }
  session.destructibleTimer = (session.destructibleTimer ?? 3.5) - dt;
  if (session.destructibleTimer <= 0) {
    session.destructibleTimer = session.wave <= 2 ? 4.2 : 5.6;
    spawnDestructibleProp(session, false);
  }
  for (let di = session.destructibles.length - 1; di >= 0; di--) {
    const dp = session.destructibles[di];
    dp.phase += dt * 3.0;
    if (dp.hitFlash > 0) dp.hitFlash = Math.max(0, dp.hitFlash - dt);
    if (Math.hypot(dp.x - p.x, dp.y - p.y) > 980) {
      session.destructibles.splice(di, 1);
      continue;
    }
    if (Math.hypot(dp.x - p.x, dp.y - p.y) <= dp.radius + p.radius + 8 && dp.kind === 'treasure_chest') {
      dp.hp -= 120 * dt;
      if (dp.hp <= 0) {
        breakDestructibleProp(session, dp, cb);
        session.destructibles.splice(di, 1);
      }
    }
  }
  if (session.bossTelegraphs && session.bossTelegraphs.length > 0) {
    for (let ti = session.bossTelegraphs.length - 1; ti >= 0; ti--) {
      session.bossTelegraphs[ti].timer -= dt;
      if (session.bossTelegraphs[ti].timer <= 0) {
        session.bossTelegraphs.splice(ti, 1);
      }
    }
  }
  if (session.bossPhase2Banner) {
    session.bossPhase2Banner.timer -= dt;
    if (session.bossPhase2Banner.timer <= 0) session.bossPhase2Banner = null;
  }
  if ((session.bossTelegraphSfxCd || 0) > 0) {
    session.bossTelegraphSfxCd = Math.max(0, (session.bossTelegraphSfxCd || 0) - dt);
  }
  if ((session.weatherFlashAlpha || 0) > 0) {
    session.weatherFlashAlpha = Math.max(0, (session.weatherFlashAlpha || 0) - dt * 1.45);
  }
  if ((session.bossFogTimer || 0) > 0) {
    session.bossFogTimer = Math.max(0, (session.bossFogTimer || 0) - dt);
  }

  rebuildEnemyGrid(session.enemies);

  // Continuous 10★ Spike Ring Halo Contact Damage & Knockback
  const spikeHaloLv = p.skills.u10_spike_ring_fortress || 0;
  if (spikeHaloLv > 0) {
    session.spikeRingTick -= dt;
    if (session.spikeRingTick <= 0) {
      session.spikeRingTick = 0.18;
      const haloR = (108 + spikeHaloLv * 8) * p.starAoeMult;
      const haloDmg = Math.max(20, Math.round(getCurrentDamage(session, persist).amount * (1.7 + spikeHaloLv * 0.45)));
      const haloN = queryEnemyGrid(p.x, p.y, haloR, _zoneGridBuf);
      for (let zi = 0; zi < haloN; zi++) {
        const e = _zoneGridBuf[zi];
        if (e.hp <= 0) continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d <= haloR + e.radius && d >= haloR - 46) {
          const ka = Math.atan2(e.y - p.y, e.x - p.x);
          e.x += Math.cos(ka) * (e.isBoss ? 5 : 22);
          e.y += Math.sin(ka) * (e.isBoss ? 5 : 22);
          damageEnemy(session, e, haloDmg, true, cb);
        }
      }
      for (let epIdx = session.enemyProjectiles.length - 1; epIdx >= 0; epIdx--) {
        const ep = session.enemyProjectiles[epIdx];
        if (distSqWithin(ep.x, ep.y, p.x, p.y, haloR + 8)) {
          swapPop(session.enemyProjectiles, epIdx);
        }
      }
    }
  }

  const bladeCount = p.skills.orbit_blade || 0;
  if (bladeCount > 0) {
    session.orbitAngle += dt * 4.4;
    const orbitTicks = getOrbitHitTicks(session);
    orbitTicks.orbitBlade -= dt;
    if (orbitTicks.orbitBlade <= 0) {
      orbitTicks.orbitBlade = 0.09;
      const bladeR = 56;
      const mult = getSkillStarMultiplier(session, 'orbit_blade');
      const bladeDmg = Math.max(6, Math.round(getCurrentDamage(session, persist).amount * 0.68 * mult));
      for (let b = 0; b < bladeCount; b++) {
        const a = session.orbitAngle + (b * Math.PI * 2) / bladeCount;
        const bx = p.x + Math.cos(a) * bladeR;
        const by = p.y + Math.sin(a) * bladeR;
        const bn = queryEnemyGrid(bx, by, 14, _zoneGridBuf);
        for (let zi = 0; zi < bn; zi++) {
          const e = _zoneGridBuf[zi];
          if (e.hp > 0 && e.hitFlash <= 0 && distSqWithin(e.x, e.y, bx, by, e.radius + 14)) {
            damageEnemy(session, e, bladeDmg, false, cb);
          }
        }
      }
    }
  }

  // Hazard Zones
  for (let i = session.hazardZones.length - 1; i >= 0; i--) {
    const hz = session.hazardZones[i];
    hz.life -= dt;
    hz.tickTimer -= dt;

    if (hz.kind === 'player_singularity') {
      const pullR = hz.radius * 1.9;
      const zn = queryEnemyGrid(hz.x, hz.y, pullR, _zoneGridBuf);
      for (let zi = 0; zi < zn; zi++) {
        const e = _zoneGridBuf[zi];
        if (e.hp <= 0) continue;
        const dx = hz.x - e.x;
        const dy = hz.y - e.y;
        if (Math.abs(dx) > pullR || Math.abs(dy) > pullR) continue;
        const d = Math.hypot(dx, dy);
        if (d < pullR && d > 8) {
          const pullSpeed = e.isBoss ? 55 : 155;
          e.x += (dx / d) * pullSpeed * dt;
          e.y += (dy / d) * pullSpeed * dt;
        }
      }
    }

    if (hz.kind === 'player_frost_trap') {
      if (!hz.triggered) {
        let stepped = false;
        const zn = queryEnemyGrid(hz.x, hz.y, hz.radius, _zoneGridBuf);
        for (let zi = 0; zi < zn; zi++) {
          const e = _zoneGridBuf[zi];
          if (e.hp > 0 && distSqWithin(e.x, e.y, hz.x, hz.y, hz.radius + e.radius)) {
            stepped = true;
            break;
          }
        }
        if (stepped) {
          hz.triggered = true;
          hz.life = 0;
          session.shockwaves.push({ x: hz.x, y: hz.y, radius: 10, maxRadius: hz.radius * 2.1, life: 0.32, maxLife: 0.32, color: '#74c0fc', lineWidth: 4 });
          const trapR = hz.radius * 2.1;
          const tn = queryEnemyGrid(hz.x, hz.y, trapR, _zoneGridBuf);
          for (let zi = 0; zi < tn; zi++) {
            const e = _zoneGridBuf[zi];
            if (e.hp > 0 && distSqWithin(e.x, e.y, hz.x, hz.y, trapR + e.radius)) {
              e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.75 : 1.8);
              e.slowTimer = Math.max(e.slowTimer, 3.2);
              damageEnemy(session, e, hz.dmg, true, cb);
            }
          }
        }
      }
    } else if (hz.kind === 'boss_meteor_warn' || hz.kind === 'boss_bomb_warn' || hz.kind === 'boss_lightning_warn') {
      if (hz.life <= 0 && !hz.triggered) {
        hz.triggered = true;
        const burstColor = hz.kind === 'boss_lightning_warn' ? '#ffe066' : hz.kind === 'boss_bomb_warn' ? '#fa5252' : '#ff6b00';
        session.shockwaves.push({ x: hz.x, y: hz.y, radius: 10, maxRadius: hz.radius, life: 0.3, maxLife: 0.3, color: burstColor, lineWidth: 5 });
        if (hz.kind === 'boss_lightning_warn') {
          session.smitePillars.push({ x: hz.x, y: hz.y, radius: hz.radius * 0.58, color: '#ffe066', life: 0.28, maxLife: 0.28 });
        }
        if (distSqWithin(p.x, p.y, hz.x, hz.y, hz.radius + p.radius) && p.invulnTimer <= 0) {
          if (applyPlayerDamage(session, persist, hz.dmg, 0.5, 8, 0.68, true)) return;
        }
        if (hz.kind === 'boss_meteor_warn') {
          session.hazardZones.push({
            x: hz.x,
            y: hz.y,
            radius: hz.radius * 0.85,
            life: 3.0,
            maxLife: 3.0,
            tickTimer: 0.25,
            dmg: Math.round(hz.dmg * 0.35),
            kind: 'boss_lava',
            color: '#ff6b00',
          });
        }
      }
    } else if (hz.tickTimer <= 0) {
      hz.tickTimer = 0.32;
      if (hz.kind === 'boss_lava' || hz.kind === 'boss_fire_wall' || hz.kind === 'boss_acid_pool') {
        if (!p.isFlyingAerial && distSqWithin(p.x, p.y, hz.x, hz.y, hz.radius + p.radius * 0.7)) {
          if (hz.kind === 'boss_acid_pool') {
            p.slowTimer = Math.max(p.slowTimer || 0, 1.0);
          }
          if (p.invulnTimer <= 0) {
            if (applyPlayerDamage(session, persist, hz.dmg, 0.42, 4, 0.68, true)) return;
          }
        }
      } else if (hz.kind === 'boss_black_hole') {
        const pd = Math.hypot(hz.x - p.x, hz.y - p.y);
        if (pd <= hz.radius * 1.8 && pd > 8) {
          p.x += ((hz.x - p.x) / pd) * 140 * dt;
          p.y += ((hz.y - p.y) / pd) * 140 * dt;
        }
        if (pd <= hz.radius && p.invulnTimer <= 0) {
          if (applyPlayerDamage(session, persist, hz.dmg, 0.38, 4, 0.65, true)) return;
        }
      } else if (hz.kind === 'boss_heal_circle') {
        const hn = queryEnemyGrid(hz.x, hz.y, hz.radius, _zoneGridBuf);
        for (let zi = 0; zi < hn; zi++) {
          const e = _zoneGridBuf[zi];
          if (e.isBoss && e.hp > 0 && distSqWithin(e.x, e.y, hz.x, hz.y, hz.radius + e.radius)) {
            e.hp = Math.min(e.maxHp, e.hp + Math.round(e.maxHp * 0.012));
          }
        }
      } else {
        const zn = queryEnemyGrid(hz.x, hz.y, hz.radius, _zoneGridBuf);
        for (let zi = 0; zi < zn; zi++) {
          const e = _zoneGridBuf[zi];
          if (e.hp > 0 && distSqWithin(e.x, e.y, hz.x, hz.y, hz.radius + e.radius)) {
            if (hz.kind === 'player_poison_mist' || hz.kind === 'player_abyss_pool' || hz.kind === 'player_acid_pool') {
              e.slowTimer = Math.max(e.slowTimer, 1.3);
              e.poisonTimer = Math.max(e.poisonTimer, 2.2);
              e.poisonDps = Math.max(e.poisonDps, Math.max(4, Math.round(hz.dmg * 0.65)));
              if (hz.kind === 'player_acid_pool' && e.isBoss && e.bossPlates && e.bossPlates > 0 && Math.random() < 0.25) {
                e.bossPlates -= 1;
              }
            } else if (hz.kind === 'player_frost_mist' || hz.kind === 'player_chrono_field') {
              e.slowTimer = Math.max(e.slowTimer, 2.2);
            }
            damageEnemy(session, e, hz.dmg, false, cb);
          }
        }
      }
    }

    if (hz.life <= 0) {
      if (hz.kind === 'player_singularity') {
        const singR = hz.radius * 1.4;
        session.shockwaves.push({ x: hz.x, y: hz.y, radius: 12, maxRadius: singR, life: 0.3, maxLife: 0.3, color: '#66d9e8' });
        const sn = queryEnemyGrid(hz.x, hz.y, singR, _zoneGridBuf);
        for (let zi = 0; zi < sn; zi++) {
          const e = _zoneGridBuf[zi];
          if (e.hp > 0 && distSqWithin(e.x, e.y, hz.x, hz.y, singR + e.radius)) {
            damageEnemy(session, e, hz.dmg * 2, true, cb);
          }
        }
      }
      swapPop(session.hazardZones, i);
    }
  }

  // Player Projectiles (including homing rockets, boomerangs, & ricochet saw discs!)
  for (let i = session.projectiles.length - 1; i >= 0; i--) {
    const pr = session.projectiles[i];
    if (pr.boomerangReturn && pr.life <= pr.maxLife * 0.52) {
      pr.boomerangReturn = false;
      pr.hitSet.clear();
      const backAng = Math.atan2(p.y - pr.y, p.x - pr.x);
      const spd = Math.hypot(pr.vx, pr.vy) || 470;
      pr.vx = Math.cos(backAng) * spd;
      pr.vy = Math.sin(backAng) * spd;
    }

    if (pr.isHoming) {
      let target: EnemyEntity | null = null;
      let minD2 = 380 * 380;
      const hn = queryEnemyGrid(pr.x, pr.y, 380, _targetGridBuf);
      for (let ti = 0; ti < hn; ti++) {
        const e = _targetGridBuf[ti];
        if (e.hp <= 0 || pr.hitSet.has(e)) continue;
        const dx = e.x - pr.x;
        const dy = e.y - pr.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < minD2) {
          minD2 = d2;
          target = e;
        }
      }
      if (target) {
        const desiredAng = Math.atan2(target.y - pr.y, target.x - pr.x);
        const curSpd = Math.hypot(pr.vx, pr.vy) || 340;
        const curAng = Math.atan2(pr.vy, pr.vx);
        const rawDiff = desiredAng - curAng;
        const diff = Math.atan2(Math.sin(rawDiff), Math.cos(rawDiff));
        const nextAng = curAng + Math.max(-7 * dt, Math.min(7 * dt, diff));
        pr.vx = Math.cos(nextAng) * curSpd;
        pr.vy = Math.sin(nextAng) * curSpd;
        pr.angle = nextAng;
      }
    }

    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.life -= dt;
    if (pr.projKind === 'hammer' || pr.projKind === 'phantom_shuriken' || pr.projKind === 'boomerang_scythe' || pr.projKind === 'saw_disc') {
      pr.spin = (pr.spin || 0) + dt * 20;
    }

    if (session.particles.length < MAX_PARTICLES * 0.84) {
      const isFireTrail =
        pr.projKind === 'homing_rocket' ||
        pr.projKind === 'nuke' ||
        pr.projKind === 'fire_breath' ||
        pr.projKind === 'phoenix_flame' ||
        pr.isFireball;
      const isHeavyTrail =
        isFireTrail ||
        pr.projKind === 'rail_beam' ||
        pr.projKind === 'cryo_shard' ||
        pr.projKind === 'abyss_orb' ||
        pr.projKind === 'sniper_piercer' ||
        pr.projKind === 'silver_piercer' ||
        pr.projKind === 'laser_bullet' ||
        pr.projKind === 'crimson_slash' ||
        pr.projKind === 'saw_disc';
      const trailChance = isHeavyTrail
        ? 0.72
        : pr.isCrit || (pr.starTier || 0) >= 2 || pr.projKind === 'arrow' || pr.projKind === 'phantom_shuriken'
          ? 0.45
          : 0.28;
      if (Math.random() < trailChance) {
        const trailColor =
          isFireTrail
            ? Math.random() < 0.25
              ? '#fff3bf'
              : Math.random() < 0.58
                ? '#ffd43b'
                : '#ff6b6b'
            : pr.projKind === 'cryo_shard'
              ? '#a5f3fc'
              : pr.projKind === 'abyss_orb'
                ? '#cc5de8'
                : pr.glowColor || pr.color || '#ffe066';
        const isSmokePuff = isFireTrail && Math.random() < 0.32;
        pushParticleSafe(session, {
          x: pr.x - pr.vx * 0.018 + (Math.random() - 0.5) * 4,
          y: pr.y - pr.vy * 0.018 + (Math.random() - 0.5) * 4,
          vx: -pr.vx * (isSmokePuff ? 0.04 : 0.14) + (Math.random() - 0.5) * (isFireTrail ? 42 : 24),
          vy: -pr.vy * (isSmokePuff ? 0.04 : 0.14) + (Math.random() - 0.5) * (isFireTrail ? 42 : 24) - (isSmokePuff ? 16 : 0),
          size: pr.projKind === 'nuke' ? 8 : isSmokePuff ? 6 : isHeavyTrail ? 5 : 3.5,
          color: isSmokePuff ? '#495057' : trailColor,
          life: isSmokePuff ? 0.34 : isHeavyTrail ? 0.22 : 0.14,
          maxLife: isSmokePuff ? 0.34 : isHeavyTrail ? 0.22 : 0.14,
          particleKind: isSmokePuff ? 'smoke' : pr.isCrit && Math.random() < 0.35 ? 'spark' : 'trail',
          drag: isSmokePuff ? 3.2 : 5.4,
        });
        if (isFireTrail && Math.random() < 0.38 && session.particles.length < MAX_PARTICLES * 0.8) {
          pushParticleSafe(session, {
            x: pr.x - pr.vx * 0.02 + (Math.random() - 0.5) * 5,
            y: pr.y - pr.vy * 0.02 + (Math.random() - 0.5) * 5,
            vx: -pr.vx * 0.18 + (Math.random() - 0.5) * 65,
            vy: -pr.vy * 0.18 + (Math.random() - 0.5) * 65,
            size: 3,
            color: Math.random() < 0.5 ? '#ffffff' : '#ffe066',
            life: 0.18 + Math.random() * 0.1,
            maxLife: 0.28,
            particleKind: 'ember',
            drag: 3.6,
          });
        }
      }
    }

    let removeProj = pr.life <= 0;
    if (session.destructibles && session.destructibles.length > 0 && !removeProj) {
      for (let di = session.destructibles.length - 1; di >= 0; di--) {
        const dp = session.destructibles[di];
        if (Math.hypot(dp.x - pr.x, dp.y - pr.y) <= dp.radius + pr.radius) {
          dp.hp -= Math.max(12, Math.round(pr.dmg * 0.65));
          dp.hitFlash = 0.14;
          if (dp.hp <= 0) {
            breakDestructibleProp(session, dp, cb);
            session.destructibles.splice(di, 1);
          }
          if (pr.pierce <= 1) removeProj = true;
          else pr.pierce -= 1;
          break;
        }
      }
    }
    const candCount = queryEnemyGrid(pr.x, pr.y, pr.radius, _projGridBuf);
    for (let ci = 0; ci < candCount; ci++) {
      const e = _projGridBuf[ci];
      if (e.hp <= 0 || pr.hitSet.has(e)) continue;
      const hitR = e.radius + pr.radius;
      const dx = e.x - pr.x;
      if (Math.abs(dx) > hitR) continue;
      const dy = e.y - pr.y;
      if (Math.abs(dy) > hitR) continue;
      if (dx * dx + dy * dy <= hitR * hitR) {
        pr.hitSet.add(e);
        // Boss Reflective Shield bounces player projectiles back toward player!
        if (e.isBoss && (e.bossReflectShieldTimer || 0) > 0) {
          audioEngine.bossReflectClang();
          const backAng = Math.atan2(p.y - e.y, p.x - e.x) + (Math.random() - 0.5) * 0.14;
          const refSpd = Math.max(300, Math.min(480, Math.hypot(pr.vx, pr.vy) * 0.85));
          if (session.enemyProjectiles.length < 180) {
            session.enemyProjectiles.push({
              x: e.x + Math.cos(backAng) * (e.radius + 10),
              y: e.y + Math.sin(backAng) * (e.radius + 10),
              vx: Math.cos(backAng) * refSpd,
              vy: Math.sin(backAng) * refSpd,
              radius: Math.max(7, Math.min(13, pr.radius + 2)),
              dmg: Math.max(8, Math.round(e.dmg * 0.72)),
              color: '#e879f9',
              kind: 'boss_orb',
              angle: backAng,
              life: 2.3,
            });
          }
          if (Math.random() < 0.4) {
            pushFloatingTextSafe(session, {
              x: e.x + (Math.random() - 0.5) * 20,
              y: e.y - e.radius - 16,
              text: '🪞 PHẢN ĐÒN!',
              color: '#e879f9',
              life: 0.45,
              big: true,
            });
          }
          pushShockwaveSafe(session, {
            x: pr.x,
            y: pr.y,
            radius: 6,
            maxRadius: 28,
            life: 0.18,
            maxLife: 0.18,
            color: '#22d3ee',
            lineWidth: 3,
          });
          removeProj = true;
          break;
        }
        const prSrc = getProjectileDamageSourceInfo(pr, persist);
        withDamageSource(session, prSrc.key, prSrc.label, prSrc.category, prSrc.color, () => {
          damageEnemy(session, e, pr.dmg, pr.isCrit, cb);
        });

        if (pr.appliesPoison) {
          e.poisonTimer = 3.0;
          e.poisonDps = Math.max(e.poisonDps, Math.round(pr.dmg * 0.45));
        }
        if (pr.appliesFrost) {
          e.slowTimer = Math.max(e.slowTimer, 2.5);
          pushHazardZoneSafe(session, {
            x: pr.x,
            y: pr.y,
            radius: 44,
            life: 2.0,
            maxLife: 2.0,
            tickTimer: 0.25,
            dmg: Math.max(5, Math.round(pr.dmg * 0.3)),
            kind: 'player_frost_mist',
            color: '#a5f3fc',
          });
        }

        if (pr.knockback) {
          const ka = Math.atan2(e.y - pr.y, e.x - pr.x);
          e.x += Math.cos(ka) * (e.isBoss ? 6 : pr.knockback * 0.65);
          e.y += Math.sin(ka) * (e.isBoss ? 6 : pr.knockback * 0.65);
        }

        if (pr.leavesFirePool) {
          pushHazardZoneSafe(session, {
            x: pr.x,
            y: pr.y,
            radius: 52,
            life: 3.4,
            maxLife: 3.4,
            tickTimer: 0.1,
            dmg: Math.max(8, Math.round(pr.dmg * 0.45)),
            kind: 'player_fire',
            color: '#ff922b',
          });
        }

        if (pr.isSingularity) {
          pushHazardZoneSafe(session, {
            x: pr.x,
            y: pr.y,
            radius: 75,
            life: 1.8,
            maxLife: 1.8,
            tickTimer: 0.25,
            dmg: Math.max(12, Math.round(pr.dmg * 0.55)),
            kind: 'player_singularity',
            color: '#66d9e8',
          });
        }

        if (pr.aoeRadius > 0) {
          const aoeR = pr.aoeRadius;
          const aoeDmg = Math.round(pr.dmg * 0.7);
          const aoeN = queryEnemyGrid(pr.x, pr.y, aoeR, _aoeGridBuf);
          for (let ai = 0; ai < aoeN; ai++) {
            const other = _aoeGridBuf[ai];
            if (other === e || other.hp <= 0) continue;
            const maxR = aoeR + other.radius;
            const odx = other.x - pr.x;
            if (Math.abs(odx) > maxR) continue;
            const ody = other.y - pr.y;
            if (Math.abs(ody) > maxR) continue;
            if (odx * odx + ody * ody <= maxR * maxR) {
              damageEnemy(session, other, aoeDmg, false, cb);
            }
          }
          if (pr.projKind !== 'bomb' && pr.projKind !== 'homing_rocket' && pr.projKind !== 'nuke') {
            spawnPixelExplosion(session, pr.x, pr.y, Math.min(1.1, Math.max(0.55, aoeR / 68)), pr.color || '#ff922b', false);
          }
        }

        if (pr.splitCount && pr.splitCount > 0) {
          const baseAng = pr.angle ?? Math.atan2(pr.vy, pr.vx);
          const splits = Math.min(4, 1 + pr.splitCount);
          pr.splitCount = 0;
          for (let sp = 0; sp < splits; sp++) {
            const ang = baseAng + (sp - (splits - 1) / 2) * 0.45;
            pushProjectileSafe(session, {
              x: pr.x,
              y: pr.y,
              vx: Math.cos(ang) * 460,
              vy: Math.sin(ang) * 460,
              radius: 5,
              dmg: Math.max(4, Math.round(pr.dmg * 0.52)),
              isCrit: false,
              isFireball: false,
              projKind: 'arrow',
              angle: ang,
              color: '#8ce99a',
              life: 0.55,
              maxLife: 0.55,
              pierce: 1,
              aoeRadius: 0,
              hitSet: new Set([e]),
            });
          }
        }

        if (pr.ricochetLeft && pr.ricochetLeft > 0) {
          pr.ricochetLeft -= 1;
          let nextTarget: EnemyEntity | null = null;
          let bestDist2 = 360 * 360;
          const rn = queryEnemyGrid(pr.x, pr.y, 360, _targetGridBuf);
          for (let ti = 0; ti < rn; ti++) {
            const cand = _targetGridBuf[ti];
            if (cand.hp <= 0 || pr.hitSet.has(cand)) continue;
            const cdx = cand.x - pr.x;
            const cdy = cand.y - pr.y;
            const d2 = cdx * cdx + cdy * cdy;
            if (d2 < bestDist2) {
              bestDist2 = d2;
              nextTarget = cand;
            }
          }
          if (nextTarget) {
            const rAng = Math.atan2(nextTarget.y - pr.y, nextTarget.x - pr.x);
            const spd = Math.hypot(pr.vx, pr.vy) || 520;
            pr.vx = Math.cos(rAng) * spd;
            pr.vy = Math.sin(rAng) * spd;
            pr.angle = rAng;
          }
        }

        pr.pierce -= 1;
        if (pr.pierce <= 0) {
          removeProj = true;
          break;
        }
      }
    }

    if (removeProj) {
      if ((pr.projKind === 'bomb' || pr.projKind === 'homing_rocket' || pr.projKind === 'nuke') && pr.aoeRadius > 0) {
        const isNuke = pr.projKind === 'nuke';
        if (isNuke) {
          audioEngine.nukeBlast();
          session.screenShake = Math.max(session.screenShake, 18);
          pushShockwaveSafe(session, { x: pr.x, y: pr.y, radius: 14, maxRadius: pr.aoeRadius * 1.45, life: 0.45, maxLife: 0.45, color: '#ffffff', lineWidth: 7 });
          pushShockwaveSafe(session, { x: pr.x, y: pr.y, radius: 10, maxRadius: pr.aoeRadius, life: 0.38, maxLife: 0.38, color: pr.color, lineWidth: 6 });
        } else {
          pushShockwaveSafe(session, { x: pr.x, y: pr.y, radius: 10, maxRadius: pr.aoeRadius, life: 0.26, maxLife: 0.26, color: '#ff6b6b' });
        }
        const blastR = isNuke ? pr.aoeRadius * 1.25 : pr.aoeRadius;
        const bn = queryEnemyGrid(pr.x, pr.y, blastR, _aoeGridBuf);
        for (let bi = 0; bi < bn; bi++) {
          const e = _aoeGridBuf[bi];
          if (e.hp <= 0) continue;
          const maxR = blastR + e.radius;
          const bdx = e.x - pr.x;
          if (Math.abs(bdx) > maxR) continue;
          const bdy = e.y - pr.y;
          if (Math.abs(bdy) > maxR) continue;
          if (bdx * bdx + bdy * bdy <= maxR * maxR) {
            if (isNuke) {
              const ka = Math.atan2(e.y - pr.y, e.x - pr.x);
              e.x += Math.cos(ka) * (e.isBoss ? 12 : 48);
              e.y += Math.sin(ka) * (e.isBoss ? 12 : 48);
            }
            damageEnemy(session, e, pr.dmg, pr.isCrit, cb);
          }
        }
        spawnPixelExplosion(session, pr.x, pr.y, isNuke ? 1.45 : 0.95, pr.color || '#ff6b6b', isNuke);
      }
      swapPop(session.projectiles, i);
    }
  }

  // Enemies & Boss AI
  for (let i = session.enemies.length - 1; i >= 0; i--) {
    const e = session.enemies[i];
    if (e.hp <= 0) {
      swapPop(session.enemies, i);
      continue;
    }

    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
    if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);

    if (e.poisonTimer > 0) {
      const prevFloor = Math.floor(e.poisonTimer * 2);
      e.poisonTimer = Math.max(0, e.poisonTimer - dt);
      if (Math.floor(e.poisonTimer * 2) < prevFloor) {
        damageEnemy(session, e, Math.max(2, e.poisonDps), false, cb);
        if (e.hp <= 0) {
          swapPop(session.enemies, i);
          continue;
        }
      }
    }

    if (e.stunTimer > 0) {
      e.stunTimer = Math.max(0, e.stunTimer - dt);
      continue;
    }

    if (!Number.isFinite(e.x) || !Number.isFinite(e.y)) {
      e.x = p.x + 160;
      e.y = p.y + 160;
    }
    e.animPhase += dt * 9;
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const rawDist = Math.hypot(dx, dy);
    const dist = Number.isFinite(rawDist) && rawDist > 0 ? Math.max(1, rawDist) : 1;
    const distSq = dist * dist;
    // Nếu quái nhỏ bị bỏ quá xa, kéo lại gần rìa màn hình để tiếp tục truy đuổi không ngừng!
    if (!e.isBoss && distSq > 1650000) {
      const wrapAng = Math.random() * Math.PI * 2;
      e.x = p.x + Math.cos(wrapAng) * 580;
      e.y = p.y + Math.sin(wrapAng) * 580;
    }
    if (Math.abs(dx) > 4) e.facingX = dx >= 0 ? 1 : -1;

    if (e.isBoss && e.bossPortalTimer && e.bossPortalTimer > 0) {
      e.bossPortalTimer = Math.max(0, e.bossPortalTimer - dt);
      e.hitFlash = 0;
      if (e.bossPortalTimer <= 0) {
        e.bossLevel2Armor = true;
        e.bossArmorPct = Math.min(0.68, (e.bossArmorPct || 0.22) + 0.24);
        e.bossPlates = Math.max(e.bossPlates || 0, 8);
        e.maxHp = Math.round(e.maxHp * 1.15);
        e.hp = Math.min(e.maxHp, Math.round(e.hp * 1.15) + Math.round(e.maxHp * 0.2));
        audioEngine.abyssCast();
        session.shockwaves.push({ x: e.x, y: e.y, radius: 18, maxRadius: 260, life: 0.45, maxLife: 0.45, color: '#cc5de8', lineWidth: 7 });
        cb.onToast(`🌀 ${e.bossName || 'BOSS'} BƯỚC RA TỪ CỔNG KHÔNG GIAN — GIÁP CẤP 2 KÍCH HOẠT!`);
      }
      continue;
    }

    if (e.isBoss) {
      if (e.bossSpeedBuffTimer && e.bossSpeedBuffTimer > 0) e.bossSpeedBuffTimer = Math.max(0, e.bossSpeedBuffTimer - dt);
      if (e.bossDmgBuffTimer && e.bossDmgBuffTimer > 0) e.bossDmgBuffTimer = Math.max(0, e.bossDmgBuffTimer - dt);
    }

    const slowMult = e.slowTimer > 0 ? 0.55 : e.poisonTimer > 0 ? 0.72 : 1;
    const keepDist =
      e.archetype === 'sniper_phantom'
        ? 185
        : e.archetype === 'witch_poison' || e.archetype === 'heavy_gunner'
        ? 155
        : e.archetype === 'archer_mob' ||
          e.archetype === 'thrower_kunai' ||
          e.archetype === 'bomber_mob' ||
          e.archetype === 'necromancer_mob' ||
          e.archetype === 'frost_wraith' ||
          e.archetype === 'gunner_raider' ||
          e.archetype === 'pyro_cultist' ||
          e.archetype === 'frost_stalker'
        ? 135
        : 0;

    if (dist > keepDist) {
      const isLife2 = (e.bossLife || 1) === 2;
      const isDemonKing = e.bossVariant === 'demon_king';
      const enrage = e.isBoss
        ? isDemonKing
          ? isLife2
            ? 2.15
            : 1.52
          : isLife2
          ? 1.78
          : e.hp < e.maxHp * 0.5
          ? 1.48
          : 1.26
        : 1;
      const flightSpeedBonus = e.isBoss && e.isFlyingBoss ? 1.18 : 1;
      const shrineSpeedBonus = e.isBoss && (e.bossSpeedBuffTimer || 0) > 0 ? 1.42 : 1;
      const effSlowMult = e.isBoss && e.isFlyingBoss ? Math.max(0.78, slowMult) : slowMult;
      const moveAmt = e.speed * effSlowMult * enrage * flightSpeedBonus * shrineSpeedBonus * dt;
      // Quỷ Vương & Rồng bay chủ động đón đầu hướng chạy của người chơi
      const predX = isDemonKing || e.isFlyingBoss ? p.x + p.vx * 0.24 : p.x;
      const predY = isDemonKing || e.isFlyingBoss ? p.y + p.vy * 0.24 : p.y;
      const chaseDx = predX - e.x;
      const chaseDy = predY - e.y;
      const chaseDist = Math.max(1, Math.hypot(chaseDx, chaseDy));
      e.x += (chaseDx / chaseDist) * moveAmt;
      e.y += (chaseDy / chaseDist) * moveAmt;
      if (e.isBoss) {
        // Boss di chuyển co giật điên loạn, lượn lách áp sát trên không hoặc mặt đất
        const swayAmp = e.isFlyingBoss ? (isLife2 ? 96 : 68) : isDemonKing && isLife2 ? 105 : isLife2 ? 78 : 46;
        const chaosSway =
          Math.sin(session.elapsed * (isDemonKing && isLife2 ? 19 : isLife2 ? 15 : 9.5) + e.id) * swayAmp * dt;
        e.x += (-chaseDy / chaseDist) * chaosSway;
        e.y += (chaseDx / chaseDist) * chaosSway;
      }
      if (e.archetype === 'blood_bat') {
        const sway = Math.sin(session.elapsed * 5 + e.id) * 48 * dt;
        e.x += (-(p.y - e.y) / dist) * sway;
        e.y += ((p.x - e.x) / dist) * sway;
      }
    }

    // Solid Earth Walls push back grounded monsters!
    if (!(e.isBoss && e.isFlyingBoss)) {
      for (const ew of session.earthWalls) {
        const blockR = Math.max(ew.width, ew.height) * 0.55 + e.radius;
        const exw = e.x - ew.x;
        const eyw = e.y - ew.y;
        const dWall = Math.hypot(exw, eyw);
        if (dWall < blockR && dWall > 0.5) {
          e.x = ew.x + (exw / dWall) * blockR;
          e.y = ew.y + (eyw / dWall) * blockR;
        }
      }
    }

    // Boss plate rotation, flight/dive mechanics, continuous dragon fire breath, frenzied shooting, dash, shield, heal, & 10-star move
    if (e.isBoss) {
      const isLife2 = (e.bossLife || 1) === 2;
      const isDemonKing = e.bossVariant === 'demon_king';
      const isDragonBoss = e.bossVariant === 'boss_fire_dragon' || e.bossVariant === 'sky_fire_dragon' || e.bossVariant === 'storm_dragon';
      e.bossPlateAngle = (e.bossPlateAngle || 0) + dt * (isDemonKing && isLife2 ? 7.6 : isLife2 ? 5.8 : 3.4);
      e.bossAuraAngle = (e.bossAuraAngle || 0) + dt * (isDemonKing && isLife2 ? 7.2 : isLife2 ? 5.5 : 3.2);
      if (e.bossReviveTimer && e.bossReviveTimer > 0) e.bossReviveTimer = Math.max(0, e.bossReviveTimer - dt);

      // Boss Aerial Flight Timer & Dive-Bomb Slam Impact
      if (e.bossFlightTimer && e.bossFlightTimer > 0) {
        e.bossFlightTimer = Math.max(0, e.bossFlightTimer - dt);
        e.isFlyingBoss = true;
        e.bossFlightAlt = Math.min(76, (e.bossFlightAlt || 42) + dt * 42);
        if (e.bossFlightTimer <= 0 && e.bossDivePending) {
          e.bossDivePending = false;
          audioEngine.nukeBlast();
          session.screenShake = Math.max(session.screenShake, 18);
          session.shockwaves.push({
            x: e.x,
            y: e.y,
            radius: 20,
            maxRadius: 340,
            life: 0.45,
            maxLife: 0.45,
            color: isDragonBoss ? '#ff6b00' : '#ffd43b',
            lineWidth: 9,
          });
          if (dist <= 245 && p.invulnTimer <= 0) {
            if (applyPlayerDamage(session, persist, Math.round(e.dmg * 1.15), 0.5, 14, 0.8, true)) return;
          }
          for (let k = 0; k < 16; k++) {
            const ka = (k * Math.PI * 2) / 16;
            session.enemyProjectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(ka) * 350,
              vy: Math.sin(ka) * 350,
              radius: 9,
              dmg: Math.round(e.dmg * 0.85),
              color: isDragonBoss ? '#ff6b00' : '#ff4d4f',
              kind: isDragonBoss ? 'boss_flame' : 'boss_orb',
              angle: ka,
              life: 2.2,
            });
          }
          e.isFlyingBoss =
            isDragonBoss || e.bossVariant === 'void_emperor' || e.bossVariant === 'demon_king';
          e.bossFlightAlt =
            e.bossVariant === 'sky_fire_dragon' ? 58 : e.bossVariant === 'boss_fire_dragon' ? 52 : 42;
        }
      }

      // Continuous Sweeping Dragon Fire Breath (Phun lửa quét liên hoàn từ miệng rồng)
      if (e.bossBreathTimer && e.bossBreathTimer > 0) {
        const prevTick = Math.floor(e.bossBreathTimer * 14);
        e.bossBreathTimer = Math.max(0, e.bossBreathTimer - dt);
        const dir = e.bossBreathDir || 1;
        e.bossBreathAngle = (e.bossBreathAngle ?? Math.atan2(p.y - e.y, p.x - e.x)) + dir * dt * 1.45;
        if (Math.floor(e.bossBreathTimer * 14) !== prevTick) {
          const bAng = e.bossBreathAngle;
          for (const spread of [-0.18, -0.09, 0, 0.09, 0.18]) {
            const fa = bAng + spread;
            const spd = 390 + Math.random() * 85;
            session.enemyProjectiles.push({
              x: e.x + Math.cos(bAng) * 28,
              y: e.y + Math.sin(bAng) * 28,
              vx: Math.cos(fa) * spd,
              vy: Math.sin(fa) * spd,
              radius: 12,
              dmg: Math.round(e.dmg * 0.72),
              color: Math.abs(spread) < 0.05 ? '#fff3bf' : Math.random() < 0.5 ? '#ff4d4f' : '#ff922b',
              kind: 'boss_flame',
              angle: fa,
              life: 1.55,
            });
          }
          if (prevTick % 3 === 0) {
            const fx = e.x + Math.cos(bAng) * (120 + Math.random() * 140);
            const fy = e.y + Math.sin(bAng) * (120 + Math.random() * 140);
            session.hazardZones.push({
              x: fx,
              y: fy,
              radius: 50,
              life: 2.6,
              maxLife: 2.6,
              tickTimer: 0.25,
              dmg: Math.round(e.dmg * 0.45),
              kind: 'boss_fire_wall',
              color: '#ff6b00',
            });
          }
        }
      }

      // Bắn đạn kinh dị điên cuồng (Quỷ Vương Mạng 2 bắn đánh điên loạn tốc độ cực đại!)
      e.bossChaosFireTimer = (e.bossChaosFireTimer ?? 0.15) - dt;
      if (e.bossChaosFireTimer <= 0 && dist < 860) {
        e.bossChaosFireTimer = isDemonKing ? (isLife2 ? 0.046 : 0.095) : isLife2 ? 0.065 : 0.125;
        const aimAng = Math.atan2(p.y - e.y, p.x - e.x);
        const chaosSpin = session.elapsed * (isDemonKing && isLife2 ? 16 : isLife2 ? 12.5 : 7.2);
        const burstCount = isDemonKing ? (isLife2 ? 9 : 6) : isLife2 ? 6 : 4;
        for (let cbIdx = 0; cbIdx < burstCount; cbIdx++) {
          const jitter = (Math.random() - 0.5) * (isLife2 ? 1.15 : 0.65);
          const a = cbIdx % 2 === 0 ? aimAng + jitter : chaosSpin + (cbIdx * Math.PI) / (burstCount / 2);
          const spd = (isDemonKing && isLife2 ? 410 : isLife2 ? 345 : 275) + Math.random() * 115;
          const projDmgMult = isDemonKing ? (isLife2 ? 0.68 : 0.52) : isLife2 ? 0.50 : 0.42;
          session.enemyProjectiles.push({
            x: e.x + Math.cos(a) * 22,
            y: e.y + Math.sin(a) * 22,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            radius: isDemonKing && isLife2 ? 10 : isLife2 ? 9 : 8,
            dmg: Math.max(1, Math.round(e.dmg * projDmgMult)),
            color: isDemonKing
              ? isLife2
                ? cbIdx % 3 === 0
                  ? '#ff1e3c'
                  : cbIdx % 3 === 1
                  ? '#111118'
                  : '#a855f7'
                : cbIdx % 2 === 0
                ? '#ff1e3c'
                : '#ffd43b'
              : isLife2
              ? cbIdx % 3 === 0
                ? '#ff1e3c'
                : cbIdx % 3 === 1
                ? '#a855f7'
                : '#ffd43b'
              : cbIdx % 2 === 0
              ? '#ff2a4b'
              : '#ff922b',
            kind: cbIdx % 3 === 0 ? 'blade_wave' : cbIdx % 2 === 0 ? 'boss_orb' : 'void_lance',
            angle: a,
            life: 2.5,
          });
        }
        if ((isLife2 || isDemonKing) && Math.random() < 0.28) {
          session.screenShake = Math.max(session.screenShake, isDemonKing && isLife2 ? 5 : 3.5);
        }
      }

      // Lướt điên cuồng liên tục & vung kiếm đạn máu giữa lúc lướt
      if (!e.bossDashTimer || e.bossDashTimer <= 0) {
        e.bossChaosDashCd = (e.bossChaosDashCd ?? (isLife2 ? 0.75 : 1.8)) - dt;
        if (e.bossChaosDashCd <= 0 && dist < 840) {
          e.bossChaosDashCd = isDemonKing
            ? isLife2
              ? 0.32 + Math.random() * 0.2
              : 0.85 + Math.random() * 0.4
            : isLife2
            ? 0.62 + Math.random() * 0.38
            : 1.6 + Math.random() * 0.6;
          const dashTargetX = isDemonKing ? p.x + p.vx * 0.2 : p.x;
          const dashTargetY = isDemonKing ? p.y + p.vy * 0.2 : p.y;
          const dashAng =
            Math.atan2(dashTargetY - e.y, dashTargetX - e.x) +
            (Math.random() - 0.5) * (isDemonKing && isLife2 ? 0.55 : isLife2 ? 1.05 : 0.65);
          const dashSpeed = isDemonKing ? (isLife2 ? 900 : 650) : isLife2 ? 780 : 540;
          e.bossDashTimer = isDemonKing && isLife2 ? 0.34 : isLife2 ? 0.38 : 0.32;
          e.bossDashVx = Math.cos(dashAng) * dashSpeed;
          e.bossDashVy = Math.sin(dashAng) * dashSpeed;
          audioEngine.bossDashSound();
          session.screenShake = Math.max(session.screenShake, isDemonKing && isLife2 ? 11 : isLife2 ? 8 : 4);
          session.shockwaves.push({
            x: e.x,
            y: e.y,
            radius: 14,
            maxRadius: isDemonKing && isLife2 ? 220 : isLife2 ? 180 : 130,
            life: 0.3,
            maxLife: 0.3,
            color: isLife2 ? '#ff1e3c' : '#ff922b',
            lineWidth: isLife2 ? 6 : 4,
          });
          const bladeCount = isDemonKing ? (isLife2 ? 18 : 12) : isLife2 ? 14 : 8;
          for (let r = 0; r < bladeCount; r++) {
            const ra = dashAng + (r * Math.PI * 2) / bladeCount;
            session.enemyProjectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(ra) * (isDemonKing && isLife2 ? 420 : isLife2 ? 360 : 280),
              vy: Math.sin(ra) * (isDemonKing && isLife2 ? 420 : isLife2 ? 360 : 280),
              radius: isDemonKing && isLife2 ? 10 : 8,
              dmg: Math.max(1, Math.round(e.dmg * (isDemonKing && isLife2 ? 0.72 : isLife2 ? 0.56 : 0.48))),
              color: r % 2 === 0 ? '#ff1e3c' : '#cc5de8',
              kind: 'blade_wave',
              angle: ra,
              life: 2.3,
            });
          }
        }
      }

      // Boss Supersonic Dash
      if (e.bossDashTimer && e.bossDashTimer > 0) {
        e.bossDashTimer = Math.max(0, e.bossDashTimer - dt);
        e.x += (e.bossDashVx || 0) * dt;
        e.y += (e.bossDashVy || 0) * dt;
        if (dist <= e.radius + p.radius + (isDemonKing ? 24 : 16) && p.invulnTimer <= 0) {
          if (applyPlayerDamage(session, persist, Math.round(e.dmg * (isDemonKing ? 1.15 : 0.85)), 0.46, 14, 0.78, true)) return;
        }
      }

      // Boss Shield Timer
      if (e.bossShieldTimer && e.bossShieldTimer > 0) {
        e.bossShieldTimer = Math.max(0, e.bossShieldTimer - dt);
      }

      // Boss Reflective Shield (bounces player projectiles back!)
      if (e.bossReflectShieldTimer && e.bossReflectShieldTimer > 0) {
        e.bossReflectShieldTimer = Math.max(0, e.bossReflectShieldTimer - dt);
      }
      e.bossReflectCooldown = Math.max(0, (e.bossReflectCooldown ?? 9.5) - dt);
      if (
        e.bossReflectCooldown <= 0 &&
        (e.bossReflectShieldTimer || 0) <= 0 &&
        (e.bossChargeLaserTimer || 0) <= 0 &&
        (e.bossFireLaserTimer || 0) <= 0 &&
        dist < 640
      ) {
        e.bossReflectShieldTimer = isDemonKing ? 4.2 : 3.4;
        e.bossReflectCooldown = isDemonKing ? 15.5 : 18.5;
        audioEngine.bossReflectClang();
        cb.onToast('🪞 BOSS BẬT KHIÊN PHẢN ĐÒN! Đừng bắn vào lá chắn!');
        pushShockwaveSafe(session, {
          x: e.x,
          y: e.y,
          radius: 16,
          maxRadius: e.radius + 48,
          life: 0.42,
          maxLife: 0.42,
          color: '#e879f9',
          lineWidth: 6,
        });
      }

      // Boss Fog Summon (dense swirling cursed fog reducing visibility!)
      e.bossFogCooldown = Math.max(0, (e.bossFogCooldown ?? 12.0) - dt);
      if (e.bossFogCooldown <= 0 && (session.bossFogTimer || 0) <= 0 && dist < 760) {
        session.bossFogTimer = 6.8;
        session.bossFogMaxTimer = 6.8;
        e.bossFogCooldown = isDemonKing ? 19.0 : 23.0;
        audioEngine.bossFogSummon();
        session.screenShake = Math.max(session.screenShake, 8);
        cb.onToast('🌫️ BOSS TRIỆU HỒI SƯƠNG MÙ HẮC ÁM!');
        pushShockwaveSafe(session, {
          x: e.x,
          y: e.y,
          radius: 20,
          maxRadius: 340,
          life: 0.65,
          maxLife: 0.65,
          color: '#9775fa',
          lineWidth: 8,
        });
      }

      // Boss Rare Charged Energy-Orb Giant Laser Ultimate!
      // Charges energy very slowly so it is rarely cast (~20-24s cooldown).
      const isChargingLaser = (e.bossChargeLaserTimer || 0) > 0;
      const isFiringLaser = (e.bossFireLaserTimer || 0) > 0;
      if (!isChargingLaser && !isFiringLaser) {
        const energyRate = isDemonKing ? 5.6 : isLife2 ? 5.2 : 4.2;
        e.bossLaserEnergy = Math.min(100, (e.bossLaserEnergy ?? 18) + energyRate * dt);
        if ((e.bossLaserEnergy || 0) >= 100 && dist < 720) {
          e.bossChargeLaserMax = 2.25;
          e.bossChargeLaserTimer = 2.25;
          e.bossLaserAngle = Math.atan2(p.y - e.y, p.x - e.x);
          e.bossChargeOrbRadius = 10;
          e.bossCurrentSkillName = 'NẠP ĐẠI LASER HỦY DIỆT';
          audioEngine.bossLaserCharge();
          cb.onToast('⚡ CẢNH BÁO! BOSS ĐANG HẤP THỤ NĂNG LƯỢNG BẮN ĐẠI LASER!');
          pushFloatingTextSafe(session, {
            x: e.x,
            y: e.y - e.radius - 28,
            text: '⚡ TỤ NĂNG LƯỢNG!',
            color: '#00f0ff',
            life: 1.5,
            big: true,
          });
        }
      } else if (isChargingLaser) {
        e.bossChargeLaserTimer = Math.max(0, (e.bossChargeLaserTimer || 0) - dt);
        const chargeMax = e.bossChargeLaserMax || 2.25;
        const chargeProg = 1 - e.bossChargeLaserTimer / chargeMax;
        e.bossChargeOrbRadius = 10 + chargeProg * 44;
        // Track player smoothly during first 66% of charge, then LOCK angle so player can dodge!
        if (chargeProg < 0.66) {
          const targetAng = Math.atan2(p.y - e.y, p.x - e.x);
          let diff = targetAng - (e.bossLaserAngle || 0);
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          e.bossLaserAngle = (e.bossLaserAngle || 0) + diff * Math.min(1, dt * 3.8);
        }
        // Pull glowing energy suction particles inward toward the growing orb
        const orbX = e.x + Math.cos(e.bossLaserAngle || 0) * (e.radius + 36);
        const orbY = e.y + Math.sin(e.bossLaserAngle || 0) * (e.radius + 36);
        if (session.particles.length < MAX_PARTICLES * 0.9 && Math.random() < 0.85) {
          const pa = Math.random() * Math.PI * 2;
          const pr = 95 + Math.random() * 145;
          pushParticleSafe(session, {
            x: orbX + Math.cos(pa) * pr,
            y: orbY + Math.sin(pa) * pr,
            vx: -Math.cos(pa) * (pr * 3.2),
            vy: -Math.sin(pa) * (pr * 3.2),
            size: 3 + Math.random() * 4,
            color: Math.random() < 0.5 ? '#00f0ff' : '#e879f9',
            life: 0.3,
            maxLife: 0.3,
            particleKind: 'spark',
          });
        }
        session.screenShake = Math.max(session.screenShake, 2 + chargeProg * 6);
        if (e.bossChargeLaserTimer <= 0) {
          // Stage 2: FIRE MASSIVE LASER BEAM!
          e.bossFireLaserMax = 1.45;
          e.bossFireLaserTimer = 1.45;
          e.bossLaserHitTick = 0;
          e.bossLaserEnergy = 0;
          audioEngine.bossLaserFireBoom();
          session.screenShake = Math.max(session.screenShake, 22);
          session.weatherFlashAlpha = Math.max(session.weatherFlashAlpha || 0, 0.25);
          cb.onToast('💥 BOSS PHÓNG ĐẠI TIA LASER HỦY DIỆT!');
          pushShockwaveSafe(session, {
            x: orbX,
            y: orbY,
            radius: 18,
            maxRadius: 210,
            life: 0.45,
            maxLife: 0.45,
            color: '#00f0ff',
            lineWidth: 9,
          });
        }
      } else if (isFiringLaser) {
        e.bossFireLaserTimer = Math.max(0, (e.bossFireLaserTimer || 0) - dt);
        session.screenShake = Math.max(session.screenShake, 12);
        const lang = e.bossLaserAngle || 0;
        const orbX = e.x + Math.cos(lang) * (e.radius + 32);
        const orbY = e.y + Math.sin(lang) * (e.radius + 32);
        const ldx = Math.cos(lang);
        const ldy = Math.sin(lang);
        const toPx = p.x - orbX;
        const toPy = p.y - orbY;
        const proj = toPx * ldx + toPy * ldy;
        const perp = Math.abs(toPx * -ldy + toPy * ldx);
        e.bossLaserHitTick = (e.bossLaserHitTick || 0) - dt;
        if (proj > -10 && proj < 1200 && perp <= p.radius + 34 && e.bossLaserHitTick <= 0 && p.invulnTimer <= 0) {
          e.bossLaserHitTick = 0.24;
          const beamDmg = Math.max(22, Math.round(e.dmg * (isDemonKing ? 2.4 : 1.95)));
          if (applyPlayerDamage(session, persist, beamDmg, 0.26, 18, 0.85, true)) return;
        }
        if (e.bossFireLaserTimer <= 0) {
          e.bossChargeOrbRadius = 0;
        }
      }

      // Boss Healing Circle & Buff Máu
      if (e.bossHealTimer && e.bossHealTimer > 0) {
        const prevHealTick = Math.floor(e.bossHealTimer * 2.8);
        e.bossHealTimer = Math.max(0, e.bossHealTimer - dt);
        if (Math.floor(e.bossHealTimer * 2.8) !== prevHealTick) {
          const healAmount = Math.round(e.maxHp * 0.016);
          e.hp = Math.min(e.maxHp, e.hp + healAmount);
          audioEngine.bossHealSound();
          session.floatingTexts.push({
            x: e.x + (Math.random() - 0.5) * 24,
            y: e.y - e.radius - 16,
            text: `💚 +${healAmount} HP`,
            color: '#69db7c',
            life: 0.6,
            big: true,
          });
        }
      }

      // Boss 10-Star Apocalypse Timer
      if (e.boss10StarTimer && e.boss10StarTimer > 0) {
        const prevStarTick = Math.floor(e.boss10StarTimer * 8);
        e.boss10StarTimer = Math.max(0, e.boss10StarTimer - dt);
        session.screenShake = Math.max(session.screenShake, 7);
        if (Math.floor(e.boss10StarTimer * 8) !== prevStarTick) {
          const starSpiralAngle = session.elapsed * 6.5;
          for (let sp = 0; sp < 4; sp++) {
            const a = starSpiralAngle + (sp * Math.PI) / 2;
            session.enemyProjectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 310,
              vy: Math.sin(a) * 310,
              radius: 9,
              dmg: Math.round(e.dmg * 0.95),
              color: sp % 2 === 0 ? '#ff2a4b' : '#ffd43b',
              kind: 'laser_10',
              angle: a,
              life: 2.8,
            });
          }
        }
      }

      if (e.bossDeathRayTimer && e.bossDeathRayTimer > 0) {
        const prevTick = Math.floor(e.bossDeathRayTimer * 6);
        e.bossDeathRayTimer = Math.max(0, e.bossDeathRayTimer - dt);
        e.bossDeathRayAngle = (e.bossDeathRayAngle || 0) + dt * 0.92;
        if (Math.floor(e.bossDeathRayTimer * 6) !== prevTick) {
          const rdx = Math.cos(e.bossDeathRayAngle);
          const rdy = Math.sin(e.bossDeathRayAngle);
          const ex = p.x - e.x;
          const ey = p.y - e.y;
          const proj = ex * rdx + ey * rdy;
          if (proj >= 0 && proj <= 620 && Math.abs(ex * rdy - ey * rdx) <= 22 + p.radius && p.invulnTimer <= 0) {
            if (applyPlayerDamage(session, persist, Math.round(e.dmg * 0.78), 0.36, 7, 0.7, true)) return;
          }
        }
      }

      if (e.bossChainCastRemaining && e.bossChainCastRemaining > 0) {
        e.bossChainCastTimer = (e.bossChainCastTimer || 0) - dt;
        if (e.bossChainCastTimer <= 0) {
          e.bossChainCastTimer = e.bossPattern === 'flame_stream' ? 0.14 : 0.25;
          e.bossChainCastRemaining -= 1;
          const baseAng = Math.atan2(dy, dx);
          if (e.bossPattern === 'chain_bombs') {
            session.hazardZones.push({
              x: p.x + (Math.random() - 0.5) * 190,
              y: p.y + (Math.random() - 0.5) * 190,
              radius: 56,
              life: 0.78,
              maxLife: 0.78,
              tickTimer: 99,
              dmg: Math.round(e.dmg * 1.05),
              kind: 'boss_bomb_warn',
              color: '#ff4d4f',
              triggered: false,
            });
          } else if (e.bossPattern === 'sky_lightning') {
            session.hazardZones.push({
              x: p.x + (Math.random() - 0.5) * 170,
              y: p.y + (Math.random() - 0.5) * 170,
              radius: 48,
              life: 0.65,
              maxLife: 0.65,
              tickTimer: 99,
              dmg: Math.round(e.dmg * 0.95),
              kind: 'boss_lightning_warn',
              color: '#ffe066',
              triggered: false,
            });
          } else if (e.bossPattern === 'flame_stream') {
            for (const spread of [-0.14, 0, 0.14]) {
              const fa = baseAng + spread;
              session.enemyProjectiles.push({
                x: e.x + Math.cos(fa) * 28,
                y: e.y + Math.sin(fa) * 28,
                vx: Math.cos(fa) * 320,
                vy: Math.sin(fa) * 320,
                radius: 10,
                dmg: Math.round(e.dmg * 0.72),
                color: '#ff6b6b',
                kind: 'boss_flame',
                life: 1.65,
              });
            }
          }
        }
      }
    } else {
      // Elite Mob timers
      if (e.mobShieldTimer && e.mobShieldTimer > 0) {
        e.mobShieldTimer = Math.max(0, e.mobShieldTimer - dt);
      }
      if (e.mobDashTimer && e.mobDashTimer > 0) {
        e.mobDashTimer = Math.max(0, e.mobDashTimer - dt);
        e.x += (e.mobDashVx || 0) * dt;
        e.y += (e.mobDashVy || 0) * dt;
        if (dist <= e.radius + p.radius + 6 && p.invulnTimer <= 0 && p.shieldTimer <= 0) {
          if (applyPlayerDamage(session, persist, Math.round(e.dmg * 1.15), 0.5, 6)) return;
        }
      }
    }

    if (e.telegraphTimer > 0) {
      e.telegraphTimer -= dt;
      if (e.telegraphTimer <= 0 && e.isBoss) {
        const baseAng = Math.atan2(dy, dx);
        const variant = e.bossVariant || 'overlord';
        const isPhase2 = e.hp < e.maxHp * 0.5;
        e.bossPatternTick = (e.bossPatternTick || 0) + 1;

        // 49+ VIP Horror Boss Pattern Rotation (Includes Aerial Dive Slam; Portals exclusive to Demon Boss)
        const patterns: BossPatternType[] = [
          'boss_aerial_dive_slam',
          'boss_abyss_eyebeam',
          'boss_crimson_vortex',
          'boss_blood_pentagram',
          'boss_meteor_barrage_12',
          'boss_skull_frenzy',
          'boss_cross_laser_grid',
          'boss_void_clones',
          'boss_acid_swamp',
          'boss_iron_cage',
          'boss_homing_skulls',
          'boss_solar_flare',
          'boss_thunder_prison',
          'boss_fan_of_knives',
          'boss_frost_blizzard',
          'boss_hellfire_dragon',
          'boss_gravity_crush',
          'boss_blade_pentagram',
          'boss_boulder_avalanche',
          'boss_necromancer_horde',
          'boss_plasma_nova',
          'boss_blood_sacrifice',
          'boss_mirror_barrage',
          'boss_apocalypse_skyfall',
          'boss_10_star_apocalypse',
          'boss_heal_ring',
          'boss_hyper_spread',
          'boss_dash',
          'boss_bomb_cluster',
          'boss_shield',
          'boss_spike_cross',
          'boss_fire_wall',
          'boss_death_laser',
          'boss_shuriken_storm',
          'boss_10_light_rays',
          'boss_meteor_rain',
          'boss_frost_nova',
          'boss_black_hole',
          'boss_orbit_hammers',
          'boss_earthquake',
          'boss_chain_lightning',
          'sky_lightning',
          'flame_stream',
          'sonic_knockback',
          'laser_12',
          'chain_bombs',
          'venom_hydra',
          'blade_tempest',
          'default_salvo',
        ];

        // Exclusive Demon King Summoning & Exclusive Cataclysm Patterns
        const isDemonKing = variant === 'demon_king';
        const isLife2 = (e.bossLife || 1) === 2;
        const isDemonBoss = variant === 'overlord' || isDemonKing;
        const activeBossPortals = session.voidPortals.filter((pt) => pt.kind === 'boss').length;
        const activeBossCount = session.enemies.filter((em) => em.isBoss && em.hp > 0).length;
        const canDemonSummon5Portals =
          isDemonBoss &&
          !e.isSummonedBoss &&
          activeBossPortals === 0 &&
          activeBossCount <= 3 &&
          (e.bossPatternTick % 10 === 0 || (!e.hasTriggeredPhase2Portals && isPhase2));

        const demonKingExclusivePatterns: BossPatternType[] = [
          'boss_demon_king_shadow_dash_barrage',
          'boss_demon_king_hell_pillars',
          'boss_demon_king_abyss_scythes',
          'boss_demon_king_cataclysm_cross',
          'boss_aerial_dive_slam',
        ];

        const fireDragonExclusivePatterns: BossPatternType[] = [
          'boss_fire_dragon_breath',
          'boss_dragon_inferno_sweep',
          'boss_fire_dragon_meteor_swarm',
          'boss_fire_dragon_wing_gust',
          'boss_aerial_dive_slam',
        ];

        const isFireDragon = variant === 'boss_fire_dragon' || variant === 'sky_fire_dragon';
        const dragonLabel = variant === 'sky_fire_dragon' ? 'THIÊN HỎA CỰ LONG' : 'HỎA LONG ĐẠI ĐẾ';

        const bossPool = BOSS_SKILL_POOLS[variant];
        let chosenPattern: BossPatternType = patterns[e.bossPatternTick % patterns.length];
        if (bossPool && bossPool.skills.length > 0) {
          const pickedSkill = bossPool.skills[Math.floor(Math.random() * bossPool.skills.length)];
          chosenPattern = pickedSkill.pattern;
          e.bossCurrentSkillName = pickedSkill.name;
        }
        if (isDemonKing && e.bossPatternTick % (isLife2 ? 2 : 3) === 1) {
          chosenPattern = demonKingExclusivePatterns[e.bossPatternTick % demonKingExclusivePatterns.length];
        } else if (isFireDragon && e.bossPatternTick % 3 === 1) {
          chosenPattern = fireDragonExclusivePatterns[e.bossPatternTick % fireDragonExclusivePatterns.length];
        }
        if (canDemonSummon5Portals && !(isDemonKing && e.bossPatternTick % 2 === 1)) {
          chosenPattern = 'boss_5_portals';
          if (isPhase2) e.hasTriggeredPhase2Portals = true;
        }
        e.bossPattern = chosenPattern;

        if (chosenPattern === 'boss_aerial_dive_slam') {
          audioEngine.bossDashSound();
          e.isFlyingBoss = true;
          e.bossFlightAlt = 68;
          e.bossFlightTimer = 1.55;
          e.bossDivePending = true;
          e.bossDashTimer = 0.55;
          e.bossDashVx = (dx / dist) * 680;
          e.bossDashVy = (dy / dist) * 680;
          cb.onToast(`🪽 ${e.bossName || 'BOSS'} CẤT CÁNH BAY LƯỢN TRÊN KHÔNG & SẮP LAO XUỐNG OANH TẠC!`);
          session.shockwaves.push({
            x: e.x,
            y: e.y,
            radius: 16,
            maxRadius: 220,
            life: 0.35,
            maxLife: 0.35,
            color: isFireDragon ? '#ff922b' : '#74c0fc',
            lineWidth: 6,
          });
          for (let m = 0; m < 5; m++) {
            session.hazardZones.push({
              x: p.x + p.vx * 0.25 + (Math.random() - 0.5) * 180,
              y: p.y + p.vy * 0.25 + (Math.random() - 0.5) * 180,
              radius: 56,
              life: 0.85 + m * 0.12,
              maxLife: 1.35,
              tickTimer: 99,
              dmg: Math.round(e.dmg * 1.15),
              kind: 'boss_meteor_warn',
              color: isFireDragon ? '#ff6b00' : '#ffd43b',
              triggered: false,
            });
          }
        } else if (chosenPattern === 'boss_dragon_inferno_sweep') {
          audioEngine.soundFX('dragon_roar');
          e.isFlyingBoss = true;
          e.bossFlightAlt = 66;
          e.bossBreathTimer = isPhase2 ? 3.1 : 2.3;
          e.bossBreathDir = Math.random() < 0.5 ? 1 : -1;
          e.bossBreathAngle = baseAng - e.bossBreathDir * 0.9;
          e.bossDashTimer = 0.45;
          e.bossDashVx = (-dy / dist) * 520;
          e.bossDashVy = (dx / dist) * 520;
          cb.onToast(`🐉 ${dragonLabel} BAY LƯỢN QUÉT HƠI THỞ LỬA THIÊU RỤI MỌI THỨ!`);
          session.screenShake = Math.max(session.screenShake, 14);
        } else if (chosenPattern === 'boss_fire_dragon_breath') {
          audioEngine.soundFX('dragon_roar');
          e.isFlyingBoss = true;
          e.bossBreathTimer = isPhase2 ? 2.4 : 1.75;
          e.bossBreathDir = Math.random() < 0.5 ? 1 : -1;
          e.bossBreathAngle = baseAng - e.bossBreathDir * 0.65;
          cb.onToast(`🔥 ${dragonLabel} PHUN LỬA DIỆT THẾ!`);
          const breathCount = isPhase2 ? 18 : 12;
          for (let f = 0; f < breathCount; f++) {
            const fa = baseAng + (f - (breathCount - 1) / 2) * 0.12;
            const spd = 340 + (f % 3) * 55;
            session.enemyProjectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(fa) * spd,
              vy: Math.sin(fa) * spd,
              radius: 12,
              dmg: Math.round(e.dmg * (isPhase2 ? 1.25 : 1.0)),
              color: f % 2 === 0 ? '#ff4d4f' : '#ffd43b',
              kind: 'boss_flame',
              angle: fa,
              life: 2.5,
            });
          }
          for (let w = -2; w <= 2; w++) {
            session.hazardZones.push({
              x: p.x + Math.cos(baseAng + Math.PI / 2) * (w * 60),
              y: p.y + Math.sin(baseAng + Math.PI / 2) * (w * 60),
              radius: 64,
              life: 3.8,
              maxLife: 3.8,
              tickTimer: 0.28,
              dmg: Math.round(e.dmg * 0.55),
              kind: 'boss_fire_wall',
              color: '#ff6b00',
            });
          }
        } else if (chosenPattern === 'boss_fire_dragon_meteor_swarm') {
          audioEngine.nukeBlast();
          e.isFlyingBoss = true;
          cb.onToast(`☄️ ${dragonLabel} PHÓNG MƯA THIÊN THẠCH HỎA NGỤC!`);
          const meteorCount = isPhase2 ? 10 : 7;
          for (let m = 0; m < meteorCount; m++) {
            session.hazardZones.push({
              x: p.x + (Math.random() - 0.5) * 250,
              y: p.y + (Math.random() - 0.5) * 250,
              radius: 65,
              life: 0.85 + (m % 3) * 0.14,
              maxLife: 1.2,
              tickTimer: 99,
              dmg: Math.round(e.dmg * 1.3),
              kind: 'boss_meteor_warn',
              color: '#ff922b',
              triggered: false,
            });
          }
          session.shockwaves.push({ x: e.x, y: e.y, radius: 20, maxRadius: 380, life: 0.5, maxLife: 0.5, color: '#ff6b00', lineWidth: 8 });
        } else if (chosenPattern === 'boss_fire_dragon_wing_gust') {
          audioEngine.sonicWave();
          e.isFlyingBoss = true;
          e.bossFlightAlt = 64;
          cb.onToast(`💨 ${dragonLabel} VUNG CÁNH TẠO BÃO LỬA QUÉT SẠCH!`);
          session.shockwaves.push({ x: e.x, y: e.y, radius: 22, maxRadius: 320, life: 0.45, maxLife: 0.45, color: '#ff4d4f', lineWidth: 8 });
          if (dist <= 380) {
            const pushDist = Math.max(1, dist);
            p.x += (dx / pushDist) * 140;
            p.y += (dy / pushDist) * 140;
            session.screenShake = Math.max(session.screenShake, 14);
            if (p.invulnTimer <= 0) {
              if (applyPlayerDamage(session, persist, Math.round(e.dmg * 1.1), 0.48, 10, 0.72, true)) return;
            }
          }
          for (let w = 0; w < 16; w++) {
            const wa = baseAng + (w * Math.PI * 2) / 16;
            session.enemyProjectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(wa) * 330,
              vy: Math.sin(wa) * 330,
              radius: 9,
              dmg: Math.round(e.dmg * 0.9),
              color: '#ffd43b',
              kind: 'blade_wave',
              angle: wa,
              life: 2.4,
            });
          }
        } else if (chosenPattern === 'boss_demon_king_shadow_dash_barrage') {
          audioEngine.bossDashSound();
          audioEngine.abyssCast();
          const dashTargetAng = Math.atan2(p.y + p.vy * 0.25 - e.y, p.x + p.vx * 0.25 - e.x);
          e.bossDashTimer = isLife2 ? 0.44 : 0.38;
          e.bossDashVx = Math.cos(dashTargetAng) * (isLife2 ? 960 : 720);
          e.bossDashVy = Math.sin(dashTargetAng) * (isLife2 ? 960 : 720);
          e.bossChaosDashCd = isLife2 ? 0.22 : 0.55;
          session.screenShake = Math.max(session.screenShake, isLife2 ? 20 : 14);
          session.shockwaves.push({
            x: e.x,
            y: e.y,
            radius: 18,
            maxRadius: isLife2 ? 320 : 240,
            life: 0.4,
            maxLife: 0.4,
            color: '#ff1e3c',
            lineWidth: 9,
          });
          // Phóng chùm đao hắc ám hình quạt 2 lớp + 2 ảnh phân thân quét chéo
          const slashFan = isLife2 ? 22 : 14;
          for (let s = 0; s < slashFan; s++) {
            const sa = dashTargetAng + (s - (slashFan - 1) / 2) * 0.14;
            session.enemyProjectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(sa) * (isLife2 ? 460 : 370),
              vy: Math.sin(sa) * (isLife2 ? 460 : 370),
              radius: 11,
              dmg: Math.round(e.dmg * (isLife2 ? 1.15 : 0.92)),
              color: s % 2 === 0 ? '#ff1e3c' : '#111118',
              kind: 'blade_wave',
              angle: sa,
              life: 2.3,
            });
          }
          if (isLife2) {
            for (const side of [-1, 1]) {
              const flankAng = dashTargetAng + side * 0.85;
              const fx = p.x + Math.cos(flankAng) * 185;
              const fy = p.y + Math.sin(flankAng) * 185;
              const fAim = Math.atan2(p.y - fy, p.x - fx);
              session.laserBeams.push({
                x1: fx,
                y1: fy,
                x2: fx + Math.cos(fAim) * 620,
                y2: fy + Math.sin(fAim) * 620,
                width: 20,
                color: '#ff1e3c',
                life: 0.34,
                maxLife: 0.34,
              });
              const ex = p.x - fx;
              const ey = p.y - fy;
              const proj = ex * Math.cos(fAim) + ey * Math.sin(fAim);
              if (proj >= 0 && proj <= 620 && Math.abs(ex * Math.sin(fAim) - ey * Math.cos(fAim)) <= 22 + p.radius && p.invulnTimer <= 0) {
                if (applyPlayerDamage(session, persist, Math.round(e.dmg * 1.1), 0.42, 12, 0.78, true)) return;
              }
            }
          }
        } else if (chosenPattern === 'boss_demon_king_hell_pillars') {
          audioEngine.nukeBlast();
          audioEngine.abyssCast();
          cb.onToast('🔥 QUỶ VƯƠNG KÍCH HOẠT: TRỤ LỬA ĐỊA NGỤC HẮC ÁM!');
          const pillarCount = isLife2 ? 12 : 8;
          for (let h = 0; h < pillarCount; h++) {
            const ha = baseAng + (h * Math.PI * 2) / pillarCount;
            const hd = h % 2 === 0 ? 95 : 185;
            session.hazardZones.push({
              x: p.x + Math.cos(ha) * hd,
              y: p.y + Math.sin(ha) * hd,
              radius: isLife2 ? 68 : 56,
              life: 0.72 + (h % 3) * 0.12,
              maxLife: 1.0,
              tickTimer: 99,
              dmg: Math.round(e.dmg * (isLife2 ? 1.45 : 1.15)),
              kind: 'boss_meteor_warn',
              color: '#ff1e3c',
              triggered: false,
            });
          }
          // Gai hắc thiết bao vây 4 hướng
          for (let d = 0; d < 4; d++) {
            const spAng = baseAng + (d * Math.PI) / 2 + 0.35;
            summonSpikeWallLine(session, e.x, e.y, spAng, isLife2 ? 7 : 5, Math.round(e.dmg * 1.1), 5, '#09090d', '#ff1e3c', true);
          }
        } else if (chosenPattern === 'boss_demon_king_abyss_scythes') {
          audioEngine.heavyTierSkill(7);
          const scytheCount = isLife2 ? 14 : 9;
          for (let k = 0; k < scytheCount; k++) {
            const ka = baseAng + (k * Math.PI * 2) / scytheCount;
            const spd = isLife2 ? 330 : 270;
            session.enemyProjectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(ka) * spd,
              vy: Math.sin(ka) * spd,
              radius: isLife2 ? 12 : 10,
              dmg: Math.round(e.dmg * (isLife2 ? 1.05 : 0.85)),
              color: k % 2 === 0 ? '#ff1e3c' : '#a855f7',
              kind: 'shuriken',
              angle: ka,
              homing: isLife2 ? 2.6 : 1.75,
              life: 3.1,
            });
          }
        } else if (chosenPattern === 'boss_demon_king_cataclysm_cross') {
          audioEngine.deathRayBeam();
          audioEngine.nukeBlast();
          cb.onToast('☠️ TUYỆT KỸ ĐỘC QUYỀN QUỶ VƯƠNG: THẬP TỰ HỦY DIỆT!');
          const beamCount = isLife2 ? 12 : 8;
          for (let b = 0; b < beamCount; b++) {
            const la = baseAng + (b * Math.PI * 2) / beamCount;
            const ldx = Math.cos(la);
            const ldy = Math.sin(la);
            session.laserBeams.push({
              x1: e.x,
              y1: e.y,
              x2: e.x + ldx * 920,
              y2: e.y + ldy * 920,
              width: isLife2 ? 24 : 18,
              color: b % 2 === 0 ? '#ff1e3c' : '#a855f7',
              life: 0.45,
              maxLife: 0.45,
            });
            const ex = p.x - e.x;
            const ey = p.y - e.y;
            const proj = ex * ldx + ey * ldy;
            if (proj >= 0 && proj <= 920 && Math.abs(ex * ldy - ey * ldx) <= (isLife2 ? 26 : 20) + p.radius && p.invulnTimer <= 0) {
              if (applyPlayerDamage(session, persist, Math.round(e.dmg * (isLife2 ? 1.35 : 1.05)), 0.45, 14, 0.82, true)) return;
            }
          }
          const novaOrbs = isLife2 ? 28 : 18;
          for (let n = 0; n < novaOrbs; n++) {
            const na = baseAng + (n * Math.PI * 2) / novaOrbs + 0.1;
            session.enemyProjectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(na) * (n % 2 === 0 ? 410 : 285),
              vy: Math.sin(na) * (n % 2 === 0 ? 410 : 285),
              radius: 10,
              dmg: Math.round(e.dmg * (isLife2 ? 0.95 : 0.78)),
              color: n % 2 === 0 ? '#ff1e3c' : '#ffd43b',
              kind: n % 2 === 0 ? 'laser_10' : 'boss_orb',
              angle: na,
              life: 2.7,
            });
          }
        } else if (chosenPattern === 'boss_5_portals') {
          audioEngine.abyssCast();
          session.screenShake = Math.max(session.screenShake, 22);
          session.shockwaves.push({ x: e.x, y: e.y, radius: 18, maxRadius: 280, life: 0.45, maxLife: 0.45, color: '#cc5de8', lineWidth: 7 });
          cb.onToast('🕳️ ĐẠI QUỶ VƯƠNG GIƠ TAY TRIỆU HỒI 5 CỔNG ĐẠI MA VƯƠNG TRỢ CHIẾN!');
          const pVariants: BossVariant[] = ['sky_fire_dragon', 'void_emperor', 'shadow_blade', 'boss_fire_dragon', 'lich_king'];
          for (let ptIdx = 0; ptIdx < 5; ptIdx++) {
            const pAng = baseAng + (ptIdx * Math.PI * 2) / 5;
            session.voidPortals.push({
              id: session.nextEnemyId++,
              x: e.x + Math.cos(pAng) * 185,
              y: e.y + Math.sin(pAng) * 185,
              radius: 38,
              life: 5.5,
              maxLife: 5.5,
              kind: 'boss',
              bossVariant: pVariants[ptIdx],
              spawnDelay: 0.65 + ptIdx * 0.45,
              spawnedBoss: false,
              portalBossMult: 6.0,
              color: ptIdx % 2 === 0 ? '#cc5de8' : '#ff1e3c',
              phase: ptIdx * 1.1,
              angle: pAng,
            });
          }
        } else if (chosenPattern === 'boss_10_star_apocalypse') {
          audioEngine.boss10StarAura();
          e.boss10StarTimer = 3.6;
          session.screenShake = 16;
          cb.onToast('⭐ BOSS PHÁT ĐỘNG TUYỆT THẾ 10 SAO TẬN THẾ!');
          // Carpet bombardment around player
          for (let c = 0; c < 8; c++) {
            const ca = (c * Math.PI * 2) / 8;
            session.hazardZones.push({
              x: p.x + Math.cos(ca) * 120,
              y: p.y + Math.sin(ca) * 120,
              radius: 65,
              life: 1.0,
              maxLife: 1.0,
              tickTimer: 99,
              dmg: Math.round(e.dmg * 1.3),
              kind: 'boss_bomb_warn',
              color: '#ffd43b',
              triggered: false,
            });
          }
          session.shockwaves.push({ x: e.x, y: e.y, radius: 20, maxRadius: 360, life: 0.5, maxLife: 0.5, color: '#ffd43b', lineWidth: 8 });
        } else if (chosenPattern === 'boss_heal_ring') {
          audioEngine.bossHealSound();
          e.bossHealTimer = 4.2;
          cb.onToast('💚 BOSS KÍCH HOẠT VÒNG TRÒN BUFF MÁU!');
          session.hazardZones.push({
            x: e.x,
            y: e.y,
            radius: e.radius * 2.2,
            life: 4.2,
            maxLife: 4.2,
            tickTimer: 0.4,
            dmg: 0,
            kind: 'boss_heal_circle',
            color: '#40c057',
          });
        } else if (chosenPattern === 'boss_hyper_spread') {
          audioEngine.heavyTierSkill(5);
          for (let b = 0; b < 24; b++) {
            const a = baseAng + (b * Math.PI * 2) / 24;
            const spd = b % 2 === 0 ? 360 : 250;
            session.enemyProjectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * spd,
              vy: Math.sin(a) * spd,
              radius: 9,
              dmg: Math.round(e.dmg * 1.1),
              color: b % 2 === 0 ? '#ff2a4b' : '#ff922b',
              kind: 'boss_orb',
              life: 2.8,
            });
          }
        } else if (chosenPattern === 'boss_dash') {
          audioEngine.bossDashSound();
          e.bossDashTimer = 0.55;
          e.bossDashVx = (dx / dist) * 620;
          e.bossDashVy = (dy / dist) * 620;
          session.screenShake = 10;
          session.shockwaves.push({ x: e.x, y: e.y, radius: 15, maxRadius: 180, life: 0.35, maxLife: 0.35, color: '#ff4d4f', lineWidth: 5 });
        } else if (chosenPattern === 'boss_bomb_cluster') {
          audioEngine.soundFX('explosion');
          for (let c = 0; c < 6; c++) {
            const ca = (c * Math.PI * 2) / 6 + Math.random() * 0.3;
            const cd = 80 + Math.random() * 100;
            session.hazardZones.push({
              x: p.x + Math.cos(ca) * cd,
              y: p.y + Math.sin(ca) * cd,
              radius: 64,
              life: 1.1,
              maxLife: 1.1,
              tickTimer: 99,
              dmg: Math.round(e.dmg * 1.25),
              kind: 'boss_bomb_warn',
              color: '#ff2a4b',
              triggered: false,
            });
          }
        } else if (chosenPattern === 'boss_shield') {
          audioEngine.bossShieldSound();
          e.bossShieldTimer = 4.0;
          e.bossPlates = Math.min(10, (e.bossPlates || 0) + 4);
          cb.onToast('🛡️ BOSS TRIỆU HỒI KHIÊN THẦN BẤT HOẠI!');
          session.shockwaves.push({ x: e.x, y: e.y, radius: 12, maxRadius: e.radius + 32, life: 0.4, maxLife: 0.4, color: '#22b8cf', lineWidth: 6 });
        } else if (chosenPattern === 'boss_spike_cross') {
          audioEngine.spikeCrack();
          for (let dir = 0; dir < 4; dir++) {
            const ang = baseAng + (dir * Math.PI) / 2;
            summonSpikeWallLine(session, e.x, e.y, ang, 6, Math.round(e.dmg * 0.95), 5, '#59111e', '#ff4d4f', true);
          }
        } else if (chosenPattern === 'boss_fire_wall') {
          audioEngine.soundFX('dragon_roar');
          for (let w = -2; w <= 2; w++) {
            session.hazardZones.push({
              x: p.x + Math.cos(baseAng + Math.PI / 2) * (w * 55),
              y: p.y + Math.sin(baseAng + Math.PI / 2) * (w * 55),
              radius: 52,
              life: 3.2,
              maxLife: 3.2,
              tickTimer: 0.3,
              dmg: Math.round(e.dmg * 0.5),
              kind: 'boss_fire_wall',
              color: '#ff6b00',
            });
          }
        } else if (chosenPattern === 'boss_death_laser') {
          audioEngine.deathRayBeam();
          e.bossDeathRayTimer = isPhase2 ? 3.6 : 2.8;
          e.bossDeathRayAngle = baseAng - 1.25;
        } else if (chosenPattern === 'boss_shuriken_storm') {
          audioEngine.heavyTierSkill(4);
          for (let s = 0; s < 18; s++) {
            const a = baseAng + (s * Math.PI * 2) / 18;
            session.enemyProjectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 310,
              vy: Math.sin(a) * 310,
              radius: 8,
              dmg: Math.round(e.dmg * 0.85),
              color: '#da77f2',
              kind: 'shuriken',
              angle: a,
              life: 2.6,
            });
          }
        } else if (chosenPattern === 'boss_10_light_rays') {
          audioEngine.soundFX('laser');
          for (let r = 0; r < 10; r++) {
            const a = baseAng + (r * Math.PI * 2) / 10;
            session.enemyProjectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 380,
              vy: Math.sin(a) * 380,
              radius: 8,
              dmg: Math.round(e.dmg * 0.95),
              color: '#ffd43b',
              kind: 'laser_10',
              angle: a,
              life: 2.6,
            });
          }
        } else if (chosenPattern === 'boss_meteor_rain') {
          audioEngine.soundFX('explosion');
          const count = isPhase2 ? 7 : 5;
          for (let m = 0; m < count; m++) {
            session.hazardZones.push({
              x: p.x + (Math.random() - 0.5) * 220,
              y: p.y + (Math.random() - 0.5) * 220,
              radius: 58,
              life: 0.9,
              maxLife: 0.9,
              tickTimer: 99,
              dmg: Math.round(e.dmg * 1.15),
              kind: 'boss_meteor_warn',
              color: '#ff922b',
              triggered: false,
            });
          }
        } else if (chosenPattern === 'boss_frost_nova') {
          audioEngine.sonicWave();
          session.shockwaves.push({ x: e.x, y: e.y, radius: 20, maxRadius: 360, life: 0.45, maxLife: 0.45, color: '#74c0fc', lineWidth: 6 });
          if (dist <= 370) {
            p.slowTimer = Math.max(p.slowTimer || 0, 2.8);
            if (p.invulnTimer <= 0) {
              if (applyPlayerDamage(session, persist, Math.round(e.dmg * 0.88), 0.45, 6, 0.68, true)) return;
            }
          }
        } else if (chosenPattern === 'boss_black_hole') {
          session.hazardZones.push({
            x: p.x,
            y: p.y,
            radius: 120,
            life: 3.5,
            maxLife: 3.5,
            tickTimer: 0.25,
            dmg: Math.round(e.dmg * 0.45),
            kind: 'boss_black_hole',
            color: '#ae3ec9',
          });
        } else if (chosenPattern === 'boss_orbit_hammers') {
          audioEngine.heavyTierSkill(3);
          for (let h = 0; h < 10; h++) {
            const a = baseAng + (h * Math.PI * 2) / 10;
            session.enemyProjectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 235,
              vy: Math.sin(a) * 235,
              radius: 9,
              dmg: Math.round(e.dmg * 0.9),
              color: '#ffa94d',
              kind: 'hammer',
              spin: 0,
              life: 2.7,
            });
          }
        } else if (chosenPattern === 'boss_earthquake') {
          audioEngine.spikeCrack();
          for (let eq = 0; eq < 5; eq++) {
            const eqAng = baseAng + (eq - 2) * 0.32;
            summonSpikeWallLine(session, e.x, e.y, eqAng, 6, Math.round(e.dmg * 0.9), 4, '#59111e', '#ffd43b', true);
          }
        } else if (chosenPattern === 'boss_chain_lightning') {
          audioEngine.soundFX('laser');
          for (let l = 0; l < 8; l++) {
            const a = baseAng + (l * Math.PI * 2) / 8;
            session.enemyProjectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 330,
              vy: Math.sin(a) * 330,
              radius: 7,
              dmg: Math.round(e.dmg * 0.88),
              color: '#7950f2',
              kind: 'chain_spark',
              life: 2.4,
            });
          }
        } else if (chosenPattern === 'spike_walls') {
          summonSpikeWallLine(session, e.x, e.y, baseAng, 7, Math.round(e.dmg * 0.95), 5, '#59111e', '#ff4d4f', true);
          summonSpikeWallLine(session, e.x, e.y, baseAng + 0.42, 5, Math.round(e.dmg * 0.95), 5, '#59111e', '#ff4d4f', true);
          summonSpikeWallLine(session, e.x, e.y, baseAng - 0.42, 5, Math.round(e.dmg * 0.95), 5, '#59111e', '#ff4d4f', true);
        } else if (chosenPattern === 'sonic_knockback') {
          audioEngine.sonicWave();
          session.shockwaves.push({ x: e.x, y: e.y, radius: 18, maxRadius: 290, life: 0.42, maxLife: 0.42, color: '#e599f7', lineWidth: 7 });
          if (dist <= 310) {
            const pushDist = Math.max(1, dist);
            p.x += (dx / pushDist) * 115;
            p.y += (dy / pushDist) * 115;
            session.screenShake = Math.max(session.screenShake, 12);
            if (p.invulnTimer <= 0) {
              if (applyPlayerDamage(session, persist, Math.round(e.dmg * 0.95), 0.45, 9, 0.68, true)) return;
            }
          }
        } else if (chosenPattern === 'laser_12') {
          audioEngine.soundFX('laser');
          for (let b = 0; b < 12; b++) {
            const a = baseAng + (b * Math.PI * 2) / 12;
            session.enemyProjectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 350,
              vy: Math.sin(a) * 350,
              radius: 8,
              dmg: Math.round(e.dmg * 0.85),
              color: '#ff2a4b',
              kind: 'void_lance',
              angle: a,
              life: 2.3,
            });
          }
        } else if (chosenPattern === 'chain_bombs') {
          e.bossChainCastRemaining = isPhase2 ? 8 : 6;
          e.bossChainCastTimer = 0.05;
        } else if (chosenPattern === 'sky_lightning') {
          e.bossChainCastRemaining = isPhase2 ? 9 : 7;
          e.bossChainCastTimer = 0.05;
        } else if (chosenPattern === 'flame_stream') {
          audioEngine.soundFX('dragon_roar');
          e.bossChainCastRemaining = isPhase2 ? 12 : 9;
          e.bossChainCastTimer = 0.05;
        } else if (chosenPattern === 'death_ray') {
          audioEngine.deathRayBeam();
          e.bossDeathRayTimer = isPhase2 ? 3.2 : 2.5;
          e.bossDeathRayAngle = baseAng - 1.15;
        } else if (chosenPattern === 'venom_hydra' || variant === 'venom_hydra') {
          const globs = isPhase2 ? 12 : 9;
          for (let b = 0; b < globs; b++) {
            const a = baseAng + (b - (globs - 1) / 2) * 0.2;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(a) * 265, vy: Math.sin(a) * 265, radius: 8, dmg: Math.round(e.dmg * 0.78), color: '#69db7c', kind: 'venom_glob', angle: a, life: 2.4 });
          }
        } else if (chosenPattern === 'blade_tempest' || variant === 'shadow_blade') {
          const blades = isPhase2 ? 12 : 8;
          for (let b = 0; b < blades; b++) {
            const a = baseAng + (b * Math.PI * 2) / blades;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(a) * 310, vy: Math.sin(a) * 310, radius: 9, dmg: Math.round(e.dmg * 0.82), color: '#b197fc', kind: 'blade_wave', angle: a, life: 2.3 });
          }
        } else if (chosenPattern === 'boss_crimson_vortex') {
          audioEngine.heavyTierSkill(6);
          session.shockwaves.push({ x: e.x, y: e.y, radius: 18, maxRadius: 280, life: 0.45, maxLife: 0.45, color: '#ff1e3c', lineWidth: 7 });
          if (dist < 420 && dist > 30) {
            const pullDist = Math.max(1, dist);
            p.x -= (dx / pullDist) * 70;
            p.y -= (dy / pullDist) * 70;
          }
          for (let b = 0; b < 16; b++) {
            const a1 = baseAng + (b * Math.PI * 2) / 16;
            const a2 = baseAng + (b * Math.PI * 2) / 16 + 0.2;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(a1) * 320, vy: Math.sin(a1) * 320, radius: 9, dmg: Math.round(e.dmg * 0.9), color: '#ff2a4b', kind: 'boss_orb', life: 2.6 });
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(a2) * 230, vy: Math.sin(a2) * 230, radius: 8, dmg: Math.round(e.dmg * 0.85), color: '#cc5de8', kind: 'boss_orb', life: 2.8 });
          }
        } else if (chosenPattern === 'boss_meteor_barrage_12') {
          audioEngine.soundFX('explosion');
          cb.onToast('☄️ BOSS TRIỆU HỒI 12 THIÊN THẠCH HỦY DIỆT!');
          for (let m = 0; m < 12; m++) {
            const ma = (m * Math.PI * 2) / 12;
            const md = m < 6 ? 95 : 185;
            session.hazardZones.push({
              x: p.x + Math.cos(ma) * md,
              y: p.y + Math.sin(ma) * md,
              radius: 56,
              life: 0.95 + (m % 3) * 0.15,
              maxLife: 1.25,
              tickTimer: 99,
              dmg: Math.round(e.dmg * 1.15),
              kind: 'boss_meteor_warn',
              color: '#ff6b00',
              triggered: false,
            });
          }
        } else if (chosenPattern === 'boss_cross_laser_grid') {
          audioEngine.deathRayBeam();
          cb.onToast('⚡ BOSS KHAI HỎA LƯỚI LASER TỬ THẦN!');
          for (let i = 0; i < 8; i++) {
            const la = baseAng + (i * Math.PI) / 4;
            const ldx = Math.cos(la);
            const ldy = Math.sin(la);
            session.laserBeams.push({ x1: e.x, y1: e.y, x2: e.x + ldx * 850, y2: e.y + ldy * 850, width: 18, color: '#ff2a4b', life: 0.38, maxLife: 0.38 });
            const ex = p.x - e.x;
            const ey = p.y - e.y;
            const proj = ex * ldx + ey * ldy;
            if (proj >= 0 && proj <= 850 && Math.abs(ex * ldy - ey * ldx) <= 22 + p.radius && p.invulnTimer <= 0) {
              if (applyPlayerDamage(session, persist, Math.round(e.dmg * 1.1), 0.45, 9, 0.72, true)) return;
            }
          }
        } else if (chosenPattern === 'boss_void_clones') {
          audioEngine.bossDashSound();
          const tpAng = Math.random() * Math.PI * 2;
          e.x = p.x + Math.cos(tpAng) * 185;
          e.y = p.y + Math.sin(tpAng) * 185;
          session.shockwaves.push({ x: e.x, y: e.y, radius: 14, maxRadius: 150, life: 0.32, maxLife: 0.32, color: '#9c36b5', lineWidth: 5 });
          for (let v = 0; v < 14; v++) {
            const va = Math.atan2(p.y - e.y, p.x - e.x) + (v - 6.5) * 0.22;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(va) * 355, vy: Math.sin(va) * 355, radius: 8, dmg: Math.round(e.dmg * 0.9), color: '#b197fc', kind: 'void_lance', angle: va, life: 2.3 });
          }
        } else if (chosenPattern === 'boss_acid_swamp') {
          audioEngine.soundFX('explosion');
          for (let s = 0; s < 6; s++) {
            const sa = (s * Math.PI * 2) / 6;
            session.hazardZones.push({
              x: p.x + Math.cos(sa) * 95,
              y: p.y + Math.sin(sa) * 95,
              radius: 68,
              life: 4.5,
              maxLife: 4.5,
              tickTimer: 0.3,
              dmg: Math.round(e.dmg * 0.38),
              kind: 'boss_acid_pool',
              color: '#69db7c',
            });
          }
        } else if (chosenPattern === 'boss_iron_cage') {
          audioEngine.spikeCrack();
          cb.onToast('⛓️ BOSS DỰNG LỒNG GAI GIAM CẦM!');
          for (let c = 0; c < 12; c++) {
            const ca = (c * Math.PI * 2) / 12;
            summonSpikeWallLine(session, p.x + Math.cos(ca) * 125, p.y + Math.sin(ca) * 125, ca, 1, Math.round(e.dmg * 0.95), 5, '#495057', '#ff6b6b', true);
          }
        } else if (chosenPattern === 'boss_homing_skulls') {
          audioEngine.abyssCast();
          for (let k = 0; k < 8; k++) {
            const ka = baseAng + (k - 3.5) * 0.16;
            const spd = 290 + (k % 3) * 45;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(ka) * spd, vy: Math.sin(ka) * spd, radius: 10, dmg: Math.round(e.dmg * 0.95), color: '#ff8787', kind: 'boss_orb', life: 2.6 });
          }
        } else if (chosenPattern === 'boss_solar_flare') {
          audioEngine.nukeBlast();
          session.shockwaves.push({ x: e.x, y: e.y, radius: 22, maxRadius: 440, life: 0.48, maxLife: 0.48, color: '#ffd43b', lineWidth: 9 });
          if (dist <= 440 && p.invulnTimer <= 0) {
            if (applyPlayerDamage(session, persist, Math.round(e.dmg * 1.0), 0.48, 12, 0.72, true)) return;
          }
          for (let r = 0; r < 18; r++) {
            const ra = baseAng + (r * Math.PI * 2) / 18;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(ra) * 340, vy: Math.sin(ra) * 340, radius: 8, dmg: Math.round(e.dmg * 0.9), color: '#ffe066', kind: 'laser_10', angle: ra, life: 2.5 });
          }
        } else if (chosenPattern === 'boss_thunder_prison') {
          audioEngine.heavyTierSkill(6);
          for (let t = 0; t < 10; t++) {
            const ta = (t * Math.PI * 2) / 10;
            session.hazardZones.push({
              x: p.x + Math.cos(ta) * (t % 2 === 0 ? 75 : 145),
              y: p.y + Math.sin(ta) * (t % 2 === 0 ? 75 : 145),
              radius: 52,
              life: 0.75 + t * 0.06,
              maxLife: 1.35,
              tickTimer: 99,
              dmg: Math.round(e.dmg * 1.05),
              kind: 'boss_lightning_warn',
              color: '#ffe066',
              triggered: false,
            });
          }
        } else if (chosenPattern === 'boss_fan_of_knives') {
          audioEngine.heavyTierSkill(4);
          for (let waveIdx = 0; waveIdx < 3; waveIdx++) {
            const spd = 260 + waveIdx * 65;
            for (let k = 0; k < 12; k++) {
              const ka = baseAng + waveIdx * 0.14 + (k * Math.PI * 2) / 12;
              session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(ka) * spd, vy: Math.sin(ka) * spd, radius: 7, dmg: Math.round(e.dmg * 0.85), color: '#63e6be', kind: 'shuriken', angle: ka, life: 2.5 });
            }
          }
        } else if (chosenPattern === 'boss_frost_blizzard') {
          audioEngine.sonicWave();
          session.shockwaves.push({ x: e.x, y: e.y, radius: 20, maxRadius: 340, life: 0.45, maxLife: 0.45, color: '#a5f3fc', lineWidth: 6 });
          if (dist < 350) p.slowTimer = Math.max(p.slowTimer || 0, 3.0);
          for (let f = 0; f < 20; f++) {
            const fa = baseAng + (f * Math.PI * 2) / 20;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(fa) * 320, vy: Math.sin(fa) * 320, radius: 7, dmg: Math.round(e.dmg * 0.85), color: '#74c0fc', kind: 'frost_shard', angle: fa, life: 2.5 });
          }
        } else if (chosenPattern === 'boss_hellfire_dragon') {
          audioEngine.soundFX('dragon_roar');
          e.bossDashTimer = 0.45;
          e.bossDashVx = (-dy / dist) * 480;
          e.bossDashVy = (dx / dist) * 480;
          for (let f = 0; f < 15; f++) {
            const fa = baseAng + (f - 7) * 0.12;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(fa) * 365, vy: Math.sin(fa) * 365, radius: 11, dmg: Math.round(e.dmg * 0.92), color: '#ff4d4f', kind: 'boss_flame', life: 2.0 });
          }
        } else if (chosenPattern === 'boss_gravity_crush') {
          audioEngine.abyssCast();
          for (let g = 0; g < 3; g++) {
            const ga = (g * Math.PI * 2) / 3;
            session.hazardZones.push({
              x: p.x + Math.cos(ga) * 140,
              y: p.y + Math.sin(ga) * 140,
              radius: 105,
              life: 3.4,
              maxLife: 3.4,
              tickTimer: 0.28,
              dmg: Math.round(e.dmg * 0.42),
              kind: 'boss_black_hole',
              color: '#ae3ec9',
            });
          }
        } else if (chosenPattern === 'boss_blade_pentagram') {
          audioEngine.heavyTierSkill(5);
          for (let pIdx = 0; pIdx < 5; pIdx++) {
            const pa = baseAng + (pIdx * Math.PI * 2) / 5;
            for (let b = -1; b <= 1; b++) {
              const ba = pa + b * 0.14;
              session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(ba) * 370, vy: Math.sin(ba) * 370, radius: 11, dmg: Math.round(e.dmg * 0.95), color: '#e599f7', kind: 'blade_wave', angle: ba, life: 2.4 });
            }
          }
        } else if (chosenPattern === 'boss_boulder_avalanche') {
          audioEngine.spikeCrack();
          for (let b = 0; b < 14; b++) {
            const ba = baseAng + (b * Math.PI * 2) / 14;
            const spd = 210 + (b % 3) * 45;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(ba) * spd, vy: Math.sin(ba) * spd, radius: 11, dmg: Math.round(e.dmg * 1.0), color: '#868e96', kind: 'boulder', spin: 0, life: 2.8 });
          }
        } else if (chosenPattern === 'boss_necromancer_horde') {
          audioEngine.bossHealSound();
          e.hp = Math.min(e.maxHp, e.hp + Math.round(e.maxHp * 0.025));
          cb.onToast('💀 BOSS TRIỆU HỒI BINH ĐOÀN TỬ THẦN!');
          for (let m = 0; m < 6; m++) {
            if (session.enemies.length >= 90) break;
            const ma = (m * Math.PI * 2) / 6;
            session.enemies.push({
              id: session.nextEnemyId++,
              x: e.x + Math.cos(ma) * 68,
              y: e.y + Math.sin(ma) * 68,
              facingX: p.x >= e.x ? 1 : -1,
              radius: 16,
              hp: Math.round(e.maxHp * 0.025),
              maxHp: Math.round(e.maxHp * 0.025),
              speed: 135,
              dmg: Math.round(e.dmg * 0.45),
              isBoss: false,
              isBrute: false,
              archetype: m % 2 === 0 ? 'frost_wraith' : 'skeleton_knight',
              skillCd: 1.5,
              telegraphTimer: 0,
              telegraphMax: 0.5,
              expVal: 25,
              hitFlash: 0,
              animPhase: 0,
              poisonTimer: 0,
              poisonDps: 0,
              stunTimer: 0,
              slowTimer: 0,
              mobShieldTimer: 0,
              mobDashTimer: 0,
            });
          }
        } else if (chosenPattern === 'boss_plasma_nova') {
          audioEngine.heavyTierSkill(7);
          for (let i = 0; i < 24; i++) {
            const a = baseAng + (i * Math.PI * 2) / 24;
            const fast = i % 2 === 0;
            session.enemyProjectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * (fast ? 400 : 240),
              vy: Math.sin(a) * (fast ? 400 : 240),
              radius: 9,
              dmg: Math.round(e.dmg * 0.95),
              color: fast ? '#00f0ff' : '#cc5de8',
              kind: fast ? 'laser_10' : 'boss_orb',
              angle: a,
              life: 2.7,
            });
          }
        } else if (chosenPattern === 'boss_blood_sacrifice') {
          audioEngine.boss10StarAura();
          e.bossShieldTimer = 2.5;
          e.bossDashTimer = 0.5;
          e.bossDashVx = (dx / dist) * 560;
          e.bossDashVy = (dy / dist) * 560;
          for (let s = 0; s < 16; s++) {
            const sa = baseAng + (s * Math.PI * 2) / 16;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(sa) * 340, vy: Math.sin(sa) * 340, radius: 9, dmg: Math.round(e.dmg * 1.0), color: '#ff1e3c', kind: 'void_lance', angle: sa, life: 2.5 });
          }
        } else if (chosenPattern === 'boss_mirror_barrage') {
          audioEngine.soundFX('laser');
          for (const side of [-1, 1]) {
            const ox = e.x + Math.cos(baseAng + (side * Math.PI) / 2) * 90;
            const oy = e.y + Math.sin(baseAng + (side * Math.PI) / 2) * 90;
            const aimFromSide = Math.atan2(p.y - oy, p.x - ox);
            for (let k = -2; k <= 2; k++) {
              const ka = aimFromSide + k * 0.14;
              session.enemyProjectiles.push({ x: ox, y: oy, vx: Math.cos(ka) * 355, vy: Math.sin(ka) * 355, radius: 8, dmg: Math.round(e.dmg * 0.9), color: '#ffd43b', kind: 'void_lance', angle: ka, life: 2.4 });
            }
          }
        } else if (chosenPattern === 'boss_apocalypse_skyfall') {
          audioEngine.nukeBlast();
          cb.onToast('☄️ BOSS PHÓNG TUYỆT KỸ TẬN THẾ GIÁNG LÂM!');
          for (let r = 0; r < 12; r++) {
            const ra = baseAng + (r * Math.PI * 2) / 12;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(ra) * 390, vy: Math.sin(ra) * 390, radius: 9, dmg: Math.round(e.dmg * 1.05), color: '#ffd43b', kind: 'laser_10', angle: ra, life: 2.6 });
          }
          for (let s = 0; s < 6; s++) {
            const sa = (s * Math.PI * 2) / 6;
            session.hazardZones.push({
              x: p.x + Math.cos(sa) * 110,
              y: p.y + Math.sin(sa) * 110,
              radius: 58,
              life: 0.9,
              maxLife: 0.9,
              tickTimer: 99,
              dmg: Math.round(e.dmg * 1.2),
              kind: 'boss_lightning_warn',
              color: '#ffe066',
              triggered: false,
            });
          }
          for (let dir = 0; dir < 4; dir++) {
            const ang = baseAng + (dir * Math.PI) / 2;
            summonSpikeWallLine(session, e.x, e.y, ang, 5, Math.round(e.dmg * 1.0), 5, '#59111e', '#ff4d4f', true);
          }
        } else if (chosenPattern === 'boss_abyss_eyebeam') {
          audioEngine.deathRayBeam();
          session.shockwaves.push({ x: e.x, y: e.y, radius: 18, maxRadius: 240, life: 0.36, maxLife: 0.36, color: '#ff1e3c', lineWidth: 6 });
          for (let i = 0; i < 6; i++) {
            const la = baseAng + (i - 2.5) * 0.24;
            const ldx = Math.cos(la);
            const ldy = Math.sin(la);
            session.laserBeams.push({ x1: e.x, y1: e.y, x2: e.x + ldx * 780, y2: e.y + ldy * 780, width: 14, color: i % 2 === 0 ? '#ff1e3c' : '#a855f7', life: 0.32, maxLife: 0.32 });
            const ex = p.x - e.x;
            const ey = p.y - e.y;
            const proj = ex * ldx + ey * ldy;
            if (proj >= 0 && proj <= 780 && Math.abs(ex * ldy - ey * ldx) <= 18 + p.radius && p.invulnTimer <= 0) {
              if (applyPlayerDamage(session, persist, Math.round(e.dmg * 0.78), 0.38, 7, 0.7, true)) return;
            }
          }
          for (let b = 0; b < 14; b++) {
            const ba = baseAng + (b * Math.PI * 2) / 14;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(ba) * 320, vy: Math.sin(ba) * 320, radius: 8, dmg: Math.round(e.dmg * 0.56), color: '#ff2a4b', kind: 'void_lance', angle: ba, life: 2.4 });
          }
        } else if (chosenPattern === 'boss_blood_pentagram') {
          audioEngine.abyssCast();
          session.shockwaves.push({ x: p.x, y: p.y, radius: 14, maxRadius: 210, life: 0.45, maxLife: 0.45, color: '#ff1e3c', lineWidth: 6 });
          for (let ptIdx = 0; ptIdx < 5; ptIdx++) {
            const pa = baseAng + (ptIdx * Math.PI * 2) / 5;
            session.hazardZones.push({
              x: p.x + Math.cos(pa) * 98,
              y: p.y + Math.sin(pa) * 98,
              radius: 52,
              life: 0.85,
              maxLife: 0.85,
              tickTimer: 99,
              dmg: Math.round(e.dmg * 0.85),
              kind: 'boss_bomb_warn',
              color: '#ff1e3c',
              triggered: false,
            });
          }
          for (let r = 0; r < 20; r++) {
            const ra = baseAng + (r * Math.PI * 2) / 20;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(ra) * 290, vy: Math.sin(ra) * 290, radius: 9, dmg: Math.round(e.dmg * 0.55), color: r % 2 === 0 ? '#ff1e3c' : '#ffd43b', kind: 'blade_wave', angle: ra, life: 2.5 });
          }
        } else if (chosenPattern === 'boss_skull_frenzy') {
          audioEngine.heavyTierSkill(7);
          for (let w = 0; w < 2; w++) {
            const spd = 250 + w * 95;
            for (let s = 0; s < 16; s++) {
              const sa = baseAng + w * 0.19 + (s * Math.PI * 2) / 16;
              session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(sa) * spd, vy: Math.sin(sa) * spd, radius: 9, dmg: Math.round(e.dmg * 0.54), color: s % 2 === 0 ? '#ff2a4b' : '#cc5de8', kind: 'boss_orb', life: 2.6 });
            }
          }
        } else if (
          chosenPattern === 'boss_vine_snare' ||
          chosenPattern === 'boss_spore_cloud' ||
          chosenPattern === 'boss_root_spikes' ||
          chosenPattern === 'boss_leaf_hurricane' ||
          chosenPattern === 'boss_iron_barrage' ||
          chosenPattern === 'boss_mortar_rain' ||
          chosenPattern === 'boss_turret_ring' ||
          chosenPattern === 'boss_steel_charge' ||
          chosenPattern === 'boss_solar_cross' ||
          chosenPattern === 'boss_holy_nova' ||
          chosenPattern === 'boss_dawn_pillars' ||
          chosenPattern === 'boss_light_prison' ||
          chosenPattern === 'boss_plague_wave' ||
          chosenPattern === 'boss_venom_meteors' ||
          chosenPattern === 'boss_toxic_spiral' ||
          chosenPattern === 'boss_swarm_burst' ||
          chosenPattern === 'boss_void_rift' ||
          chosenPattern === 'boss_gravity_vortex' ||
          chosenPattern === 'boss_star_collapse' ||
          chosenPattern === 'boss_cosmic_beams'
        ) {
          const patColor =
            chosenPattern.includes('vine') || chosenPattern.includes('leaf') || chosenPattern.includes('root') ? '#40c057'
            : chosenPattern.includes('spore') || chosenPattern.includes('plague') || chosenPattern.includes('venom') || chosenPattern.includes('toxic') || chosenPattern.includes('swarm') ? '#a9e34b'
            : chosenPattern.includes('iron') || chosenPattern.includes('mortar') || chosenPattern.includes('turret') || chosenPattern.includes('steel') ? '#ced4da'
            : chosenPattern.includes('solar') || chosenPattern.includes('holy') || chosenPattern.includes('dawn') || chosenPattern.includes('light') ? '#ffd43b'
            : '#a855f7';
          audioEngine.heavyTierSkill(chosenPattern.includes('star') || chosenPattern.includes('cosmic') ? 9 : 6);
          if (chosenPattern === 'boss_steel_charge') {
            e.bossDashTimer = 0.55;
            e.bossDashVx = (dx / Math.max(1, dist)) * 640;
            e.bossDashVy = (dy / Math.max(1, dist)) * 640;
            audioEngine.armorSteelClang(1.3);
          }
          if (chosenPattern === 'boss_gravity_vortex' || chosenPattern === 'boss_void_rift') {
            const pullAng = Math.atan2(e.y - p.y, e.x - p.x);
            p.x += Math.cos(pullAng) * 44;
            p.y += Math.sin(pullAng) * 44;
          }
          if (chosenPattern === 'boss_dawn_pillars' || chosenPattern === 'boss_cosmic_beams' || chosenPattern === 'boss_solar_cross') {
            const beamCount = chosenPattern === 'boss_solar_cross' ? 4 : isPhase2 ? 6 : 4;
            for (let bi = 0; bi < beamCount; bi++) {
              const ba = baseAng + (bi * Math.PI * 2) / beamCount;
              session.laserBeams.push({
                x1: e.x,
                y1: e.y,
                x2: e.x + Math.cos(ba) * 620,
                y2: e.y + Math.sin(ba) * 620,
                color: patColor,
                width: 14,
                life: 0.42,
                maxLife: 0.42,
              });
            }
          }
          if (chosenPattern === 'boss_mortar_rain' || chosenPattern === 'boss_venom_meteors' || chosenPattern === 'boss_spore_cloud' || chosenPattern === 'boss_root_spikes' || chosenPattern === 'boss_star_collapse') {
            const zCount = isPhase2 ? 7 : 5;
            for (let zi = 0; zi < zCount; zi++) {
              const za = (zi * Math.PI * 2) / zCount + Math.random() * 0.4;
              const zd = 60 + Math.random() * 190;
              session.hazardZones.push({
                x: p.x + Math.cos(za) * zd,
                y: p.y + Math.sin(za) * zd,
                radius: 56,
                life: 1.05 + zi * 0.1,
                maxLife: 1.45,
                tickTimer: 0.35,
                dmg: Math.round(e.dmg * 0.85),
                kind: 'boss_meteor_warn',
                color: patColor,
                triggered: false,
              });
            }
          }
          if (chosenPattern === 'boss_vine_snare') {
            p.slowTimer = Math.max(p.slowTimer ?? 0, 1.35);
            pushFloatingTextSafe(session, { x: p.x, y: p.y - 44, text: '🌿 BỊ DÂY LEO TRÓI!', color: '#69db7c', life: 0.9, big: true });
          }
          if (chosenPattern === 'boss_light_prison') {
            for (let li = 0; li < 6; li++) {
              const la = (li * Math.PI * 2) / 6;
              session.smitePillars.push({
                x: p.x + Math.cos(la) * 115,
                y: p.y + Math.sin(la) * 115,
                radius: 42,
                color: '#ffd43b',
                life: 0.65,
                maxLife: 0.65,
              });
            }
          }
          if (chosenPattern === 'boss_swarm_burst' && session.enemies.length < 95) {
            const swarmKind: EnemyArchetype = e.bossVariant === 'forest_ancient_king' ? 'moss_goblin' : 'slime_venom';
            for (let sm = 0; sm < 3; sm++) {
              const sa = (sm * Math.PI * 2) / 3;
              session.enemies.push({
                id: session.nextEnemyId++,
                x: e.x + Math.cos(sa) * 65,
                y: e.y + Math.sin(sa) * 65,
                facingX: 1,
                radius: 16,
                hp: Math.round(e.maxHp * 0.045),
                maxHp: Math.round(e.maxHp * 0.045),
                speed: 120,
                dmg: Math.round(e.dmg * 0.45),
                isBoss: false,
                isBrute: false,
                archetype: swarmKind,
                skillCd: 2.5,
                telegraphTimer: 0,
                telegraphMax: 0.6,
                expVal: 18,
                hitFlash: 0,
                animPhase: Math.random() * Math.PI * 2,
                poisonTimer: 0,
                poisonDps: 0,
                stunTimer: 0,
                slowTimer: 0,
                mobShieldTimer: 0,
                mobDashTimer: 0,
              });
            }
          }
          const doubleRing = chosenPattern === 'boss_holy_nova' || chosenPattern === 'boss_turret_ring' || chosenPattern === 'boss_plague_wave';
          const projCount = isPhase2 ? 22 : 16;
          for (let wave = 0; wave < (doubleRing ? 2 : 1); wave++) {
            for (let r = 0; r < projCount; r++) {
              const spiralOff = chosenPattern.includes('spiral') || chosenPattern.includes('hurricane') ? e.bossPatternTick * 0.35 + r * 0.08 : wave * 0.16;
              const a = baseAng + (r * Math.PI * 2) / projCount + spiralOff;
              const spd = (chosenPattern === 'boss_iron_barrage' ? 370 : 255 + (r % 3) * 45) + wave * 95;
              session.enemyProjectiles.push({
                x: e.x,
                y: e.y,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd,
                radius: 9,
                dmg: Math.round(e.dmg * 0.56),
                color: r % 2 === 0 ? patColor : '#ffffff',
                kind: 'boss_orb',
                angle: a,
                life: 2.6,
              });
            }
          }
          session.shockwaves.push({ x: e.x, y: e.y, radius: 16, maxRadius: 230, life: 0.4, maxLife: 0.4, color: patColor, lineWidth: 5 });
        } else {
          const ring = isPhase2 ? 20 : 14;
          for (let r = 0; r < ring; r++) {
            const a = baseAng + (r * Math.PI * 2) / ring;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(a) * 290, vy: Math.sin(a) * 290, radius: 8, dmg: Math.round(e.dmg * 0.58), color: '#e599f7', kind: 'void_lance', angle: a, life: 2.5 });
          }
        }
      }
    } else if (
      e.isBoss ||
      e.archetype === 'skeleton_knight' ||
      e.archetype === 'brute' ||
      e.archetype === 'thrower_hammer' ||
      e.archetype === 'thrower_kunai' ||
      e.archetype === 'archer_mob' ||
      e.archetype === 'bomber_mob' ||
      e.archetype === 'necromancer_mob' ||
      e.archetype === 'golem_stone' ||
      e.archetype === 'frost_wraith' ||
      e.archetype === 'witch_poison' ||
      e.archetype === 'gunner_raider' ||
      e.archetype === 'heavy_gunner' ||
      e.archetype === 'sniper_phantom' ||
      e.archetype === 'pyro_cultist' ||
      e.archetype === 'frost_stalker' ||
      e.archetype === 'bark_archer' ||
      e.archetype === 'spore_mushroom'
    ) {
      e.skillCd -= dt;
      if (e.skillCd <= 0 && dist < 680) {
        const baseAng = Math.atan2(dy, dx);
        const volleyCount = session.wave >= 5 ? 3 : session.wave >= 3 ? 2 : 1;
        const volleySpread = 0.22;
        if (e.isBoss) {
          const isLife2 = (e.bossLife || 1) === 2;
          const isDemonKing = e.bossVariant === 'demon_king';
          e.skillCd = isDemonKing
            ? isLife2
              ? Math.max(0.16, 0.30 - session.wave * 0.01)
              : Math.max(0.32, 0.56 - session.wave * 0.02)
            : isLife2
            ? Math.max(0.24, 0.46 - session.wave * 0.02)
            : Math.max(0.48, 0.88 - session.wave * 0.03);
          e.telegraphMax = isDemonKing ? (isLife2 ? 0.24 : 0.36) : isLife2 ? 0.3 : 0.44;
          e.telegraphTimer = e.telegraphMax;
          if (!session.bossTelegraphs) session.bossTelegraphs = [];
          const aimAng = Math.atan2(p.y - e.y, p.x - e.x);
          const tColor = isLife2 || isDemonKing ? '#ff1e3c' : '#ff922b';
          const isLineAttack = (e.bossPatternTick || 0) % 2 === 0;
          session.bossTelegraphs.push({
            id: (session.bossTelegraphNextId = (session.bossTelegraphNextId || 1) + 1),
            kind: isLineAttack ? 'line' : 'circle',
            x: isLineAttack ? e.x : p.x,
            y: isLineAttack ? e.y : p.y,
            angle: aimAng,
            radius: isLineAttack ? 0 : Math.min(130, 82 + e.radius * 0.6),
            length: Math.min(460, Math.max(240, dist + 90)),
            width: isDemonKing ? 44 : 34,
            timer: e.telegraphMax + 0.14,
            maxTimer: e.telegraphMax + 0.14,
            color: tColor,
            label: isLife2 ? '⚠ CHIÊU LV.2' : '⚠ NÉ!',
          });
          if ((session.bossTelegraphSfxCd || 0) <= 0) {
            audioEngine.bossTelegraphWarn();
            session.bossTelegraphSfxCd = 0.85;
          }
        } else if (e.archetype === 'skeleton_knight') {
          e.skillCd = 4.5 + Math.random() * 2;
          e.mobShieldTimer = 2.4;
          session.floatingTexts.push({ x: e.x, y: e.y - 18, text: '🛡️ GIÁP XƯƠNG', color: '#f1f3f5', life: 0.5 });
        } else if (e.archetype === 'brute') {
          e.skillCd = 3.8 + Math.random() * 2;
          e.mobDashTimer = 0.55;
          e.mobDashVx = (dx / dist) * 360;
          e.mobDashVy = (dy / dist) * 360;
        } else if (e.archetype === 'thrower_hammer') {
          e.skillCd = Math.max(1.6, 2.5 - session.wave * 0.06);
          for (let v = 0; v < volleyCount; v++) {
            const a = baseAng + (v - (volleyCount - 1) / 2) * volleySpread;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220, radius: 9, dmg: e.dmg, color: '#ffa94d', kind: 'hammer', spin: 0, life: 2.3 });
          }
        } else if (e.archetype === 'thrower_kunai') {
          e.skillCd = Math.max(1.3, 2.0 - session.wave * 0.05);
          const count = volleyCount + 1;
          for (let v = 0; v < count; v++) {
            const off = (v - (count - 1) / 2) * 0.16;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(baseAng + off) * 285, vy: Math.sin(baseAng + off) * 285, radius: 5, dmg: Math.round(e.dmg * 0.8), color: '#63e6be', kind: 'kunai', angle: baseAng + off, life: 2.1 });
          }
        } else if (e.archetype === 'archer_mob') {
          e.skillCd = Math.max(1.4, 2.2 - session.wave * 0.05);
          for (let v = 0; v < volleyCount; v++) {
            const a = baseAng + (v - (volleyCount - 1) / 2) * 0.15;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(a) * 320, vy: Math.sin(a) * 320, radius: 6, dmg: e.dmg, color: '#a9e34b', kind: 'arrow', angle: a, life: 2.2 });
          }
        } else if (e.archetype === 'bomber_mob') {
          e.skillCd = Math.max(1.8, 2.8 - session.wave * 0.06);
          for (let v = 0; v < volleyCount; v++) {
            const a = baseAng + (v - (volleyCount - 1) / 2) * 0.25;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(a) * 195, vy: Math.sin(a) * 195, radius: 9, dmg: Math.round(e.dmg * 1.2), color: '#ff8787', kind: 'bomb', life: 1.8 });
          }
        } else if (e.archetype === 'necromancer_mob') {
          e.skillCd = Math.max(2.2, 3.2 - session.wave * 0.06);
          const count = volleyCount + 1;
          for (let v = 0; v < count; v++) {
            const off = (v - (count - 1) / 2) * 0.18;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(baseAng + off) * 235, vy: Math.sin(baseAng + off) * 235, radius: 7, dmg: Math.round(e.dmg * 0.9), color: '#d0bfff', kind: 'void_lance', angle: baseAng + off, life: 2.3 });
          }
          if (session.enemies.length < 80) {
            session.enemies.push({
              id: session.nextEnemyId++,
              x: e.x + (Math.random() - 0.5) * 30,
              y: e.y + (Math.random() - 0.5) * 30,
              facingX: dx >= 0 ? 1 : -1,
              radius: 14,
              hp: 65,
              maxHp: 65,
              speed: 90,
              dmg: 8,
              isBoss: false,
              isBrute: false,
              archetype: 'zombie',
              skillCd: 99,
              telegraphTimer: 0,
              telegraphMax: 0.5,
              expVal: 6,
              hitFlash: 0,
              animPhase: 0,
              poisonTimer: 0,
              poisonDps: 0,
              stunTimer: 0,
              slowTimer: 0,
            });
          }
        } else if (e.archetype === 'golem_stone') {
          e.skillCd = Math.max(2.2, 3.2 - session.wave * 0.06);
          audioEngine.spikeCrack();
          session.shockwaves.push({ x: e.x, y: e.y, radius: 10, maxRadius: 160, life: 0.35, maxLife: 0.35, color: '#868e96', lineWidth: 4 });
          for (let v = 0; v < volleyCount; v++) {
            const a = baseAng + (v - (volleyCount - 1) / 2) * 0.28;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(a) * 205, vy: Math.sin(a) * 205, radius: 10, dmg: Math.round(e.dmg * 1.1), color: '#868e96', kind: 'boulder', spin: 0, life: 2.1 });
          }
        } else if (e.archetype === 'frost_wraith') {
          e.skillCd = Math.max(1.5, 2.4 - session.wave * 0.05);
          e.x += (Math.random() - 0.5) * 80;
          e.y += (Math.random() - 0.5) * 80;
          const count = volleyCount + 2;
          for (let v = 0; v < count; v++) {
            const off = (v - (count - 1) / 2) * 0.18;
            session.enemyProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(baseAng + off) * 255, vy: Math.sin(baseAng + off) * 255, radius: 6, dmg: Math.round(e.dmg * 0.8), color: '#74c0fc', kind: 'frost_shard', angle: baseAng + off, life: 2.2 });
          }
        } else if (e.archetype === 'witch_poison') {
          e.skillCd = Math.max(1.5, 2.35 - session.wave * 0.05);
          for (let v = 0; v < Math.min(3, volleyCount + 1); v++) {
            const off = (v - Math.min(2, volleyCount) * 0.5) * 0.24;
            session.enemyProjectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(baseAng + off) * 250,
              vy: Math.sin(baseAng + off) * 250,
              radius: 9,
              dmg: Math.round(e.dmg * 0.85),
              color: '#8ce99a',
              kind: 'poison_potion',
              spin: 0,
              life: 2.2,
            });
          }
        } else if (e.archetype === 'gunner_raider') {
          e.skillCd = Math.max(1.05, 1.85 - session.wave * 0.05);
          for (let v = -1; v <= 1; v++) {
            const a = baseAng + v * 0.1;
            session.enemyProjectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 380,
              vy: Math.sin(a) * 380,
              radius: 6,
              dmg: Math.round(e.dmg * 0.82),
              color: '#ffd43b',
              kind: 'mob_bullet',
              angle: a,
              life: 2.0,
            });
          }
        } else if (e.archetype === 'heavy_gunner') {
          e.skillCd = Math.max(1.4, 2.2 - session.wave * 0.05);
          for (let v = -2; v <= 2; v++) {
            const a = baseAng + v * 0.14;
            session.enemyProjectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 335,
              vy: Math.sin(a) * 335,
              radius: 7.5,
              dmg: Math.round(e.dmg * 0.92),
              color: '#ff922b',
              kind: 'mob_bullet',
              angle: a,
              life: 2.1,
            });
          }
        } else if (e.archetype === 'sniper_phantom') {
          e.skillCd = Math.max(1.9, 2.75 - session.wave * 0.05);
          session.laserBeams.push({
            x1: e.x,
            y1: e.y,
            x2: e.x + Math.cos(baseAng) * 520,
            y2: e.y + Math.sin(baseAng) * 520,
            width: 4,
            color: '#ff2a4b',
            life: 0.22,
            maxLife: 0.22,
          });
          session.enemyProjectiles.push({
            x: e.x,
            y: e.y,
            vx: Math.cos(baseAng) * 540,
            vy: Math.sin(baseAng) * 540,
            radius: 7,
            dmg: Math.round(e.dmg * 1.15),
            color: '#ff4d4f',
            kind: 'sniper_beam',
            angle: baseAng,
            life: 1.8,
          });
        } else if (e.archetype === 'pyro_cultist') {
          e.skillCd = Math.max(1.45, 2.25 - session.wave * 0.05);
          for (let v = -1; v <= 1; v++) {
            const a = baseAng + v * 0.18;
            session.enemyProjectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 290,
              vy: Math.sin(a) * 290,
              radius: 9,
              dmg: Math.round(e.dmg * 0.85),
              color: '#ff6b00',
              kind: 'boss_flame',
              angle: a,
              life: 2.1,
            });
          }
        } else if (e.archetype === 'frost_stalker') {
          e.skillCd = Math.max(1.35, 2.1 - session.wave * 0.05);
          for (let v = -1; v <= 1; v++) {
            const a = baseAng + v * 0.16;
            session.enemyProjectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 320,
              vy: Math.sin(a) * 320,
              radius: 7,
              dmg: Math.round(e.dmg * 0.8),
              color: '#74c0fc',
              kind: 'frost_bolt',
              angle: a,
              life: 2.1,
            });
          }
        }
      }
    }

    if (dist < e.radius + p.radius && p.invulnTimer <= 0) {
      if (e.isBoss) {
        if (applyPlayerDamage(session, persist, e.dmg, 0.48, 8, 0.68, true)) return;
      } else if (!p.isFlyingAerial && p.shieldTimer <= 0) {
        if (applyPlayerDamage(session, persist, e.dmg, 0.55, 6, session.wave >= 4 ? 0.28 : 0, false)) return;
      }
    }
  }

  // Enemy Projectiles
  const chronoZones = session.hazardZones.filter((hz) => hz.kind === 'player_chrono_field');
  for (let i = session.enemyProjectiles.length - 1; i >= 0; i--) {
    const ep = session.enemyProjectiles[i];
    let inChrono = false;
    for (let cz = 0; cz < chronoZones.length; cz++) {
      const hz = chronoZones[cz];
      if (distSqWithin(ep.x, ep.y, hz.x, hz.y, hz.radius)) {
        inChrono = true;
        break;
      }
    }
    const epDt = inChrono ? dt * 0.35 : dt;
    if (ep.homing && ep.homing > 0 && ep.life > 0.35) {
      const spd = Math.max(120, Math.hypot(ep.vx, ep.vy));
      const curAng = Math.atan2(ep.vy, ep.vx);
      const targetAng = Math.atan2(p.y - ep.y, p.x - ep.x);
      const rawDiff = targetAng - curAng;
      const diff = Math.atan2(Math.sin(rawDiff), Math.cos(rawDiff));
      const maxTurn = ep.homing * epDt;
      const nextAng = curAng + Math.max(-maxTurn, Math.min(maxTurn, diff));
      ep.vx = Math.cos(nextAng) * spd;
      ep.vy = Math.sin(nextAng) * spd;
      ep.angle = nextAng;
    }
    ep.x += ep.vx * epDt;
    ep.y += ep.vy * epDt;
    ep.life -= dt;
    if (ep.kind === 'hammer' || ep.kind === 'boulder' || ep.kind === 'shuriken' || ep.kind === 'poison_potion') {
      ep.spin = (ep.spin || 0) + epDt * 14;
    }

    if (session.particles.length < MAX_PARTICLES * 0.72) {
      const epTrailKind = ep.kind;
      const isDramaticEnemyProj =
        epTrailKind === 'boss_flame' ||
        epTrailKind === 'boss_orb' ||
        epTrailKind === 'void_lance' ||
        epTrailKind === 'laser_10' ||
        epTrailKind === 'sniper_beam' ||
        epTrailKind === 'frost_shard' ||
        epTrailKind === 'frost_bolt' ||
        epTrailKind === 'chain_spark' ||
        epTrailKind === 'thunder_orb' ||
        epTrailKind === 'venom_glob';
      if (isDramaticEnemyProj && Math.random() < (epTrailKind === 'boss_flame' || epTrailKind === 'boss_orb' ? 0.48 : 0.28)) {
        const epColor =
          epTrailKind === 'boss_flame'
            ? Math.random() < 0.45
              ? '#ffd43b'
              : '#ff4d4f'
            : epTrailKind === 'boss_orb'
              ? '#ff1e3c'
              : epTrailKind === 'void_lance'
                ? '#cc5de8'
                : epTrailKind === 'frost_shard' || epTrailKind === 'frost_bolt'
                  ? '#74c0fc'
                  : epTrailKind === 'venom_glob'
                    ? '#51cf66'
                    : ep.color || '#ffd43b';
        pushParticleSafe(session, {
          x: ep.x - ep.vx * 0.015 + (Math.random() - 0.5) * 4,
          y: ep.y - ep.vy * 0.015 + (Math.random() - 0.5) * 4,
          vx: -ep.vx * 0.09 + (Math.random() - 0.5) * 24,
          vy: -ep.vy * 0.09 + (Math.random() - 0.5) * 24,
          size: epTrailKind === 'boss_flame' || epTrailKind === 'boss_orb' ? 5 : 3.5,
          color: epColor,
          life: 0.16,
          maxLife: 0.16,
          particleKind: epTrailKind === 'boss_flame' && Math.random() < 0.35 ? 'ember' : 'trail',
          drag: 5.0,
        });
      }
    }

    // Solid Earth Walls intercept and block enemy bullets — wall ONLY breaks when shot to 0 HP!
    let hitEarthWall = false;
    for (let wi = session.earthWalls.length - 1; wi >= 0; wi--) {
      const ew = session.earthWalls[wi];
      const blockR = Math.max(ew.width, ew.height) * 0.56 + ep.radius;
      if (distSqWithin(ep.x, ep.y, ew.x, ew.y, blockR)) {
        ew.hp -= Math.max(12, ep.dmg);
        ew.hitFlash = 0.16;
        hitEarthWall = true;
        pushParticleSafe(session, {
          x: ep.x,
          y: ep.y,
          vx: (Math.random() - 0.5) * 90,
          vy: (Math.random() - 0.5) * 90,
          size: 4,
          color: '#b08968',
          life: 0.25,
          maxLife: 0.25,
        });
        if (ew.hp <= 0) {
          pushShockwaveSafe(session, { x: ew.x, y: ew.y, radius: 10, maxRadius: 72, life: 0.25, maxLife: 0.25, color: '#d4a373', lineWidth: 4 });
          pushFloatingTextSafe(session, { x: ew.x, y: ew.y - 24, text: '🪨 TƯỜNG ĐẤT ĐÃ VỠ!', color: '#dda15e', life: 0.7 });
          session.earthWalls.splice(wi, 1);
        }
        break;
      }
    }
    if (hitEarthWall) {
      swapPop(session.enemyProjectiles, i);
      continue;
    }

    const edx = ep.x - p.x;
    const edy = ep.y - p.y;
    const distEpSq = edx * edx + edy * edy;
    const reflectR = ep.radius + p.radius + 26;
    if (p.weaponMode === 'shield' && persist.equippedShieldId !== 'none' && distEpSq <= reflectR * reflectR) {
      const shStats = getEquippedShieldStats(persist);
      const refAng = Math.atan2(edy, edx);
      p.shieldBlockFlash = 0.25;
      audioEngine.bossShieldSound();
      pushProjectileSafe(session, {
        x: ep.x,
        y: ep.y,
        vx: Math.cos(refAng) * 520,
        vy: Math.sin(refAng) * 520,
        radius: 8,
        dmg: Math.round(getCurrentDamage(session, persist).amount * (shStats?.reflectMult || 1.2) + ep.dmg),
        isCrit: true,
        isFireball: false,
        projKind: 'bullet',
        angle: refAng,
        color: shStats?.sh.coreColor || '#ffd43b',
        glowColor: shStats?.sh.trimColor || '#ffffff',
        starTier: 3,
        life: 1.0,
        maxLife: 1.0,
        pierce: 3,
        aoeRadius: 28,
        hitSet: new Set(),
      });
      pushFloatingTextSafe(session, { x: p.x, y: p.y - 26, text: '🛡️ PHẢN ĐÒN!', color: '#74c0fc', life: 0.45 });
      swapPop(session.enemyProjectiles, i);
      continue;
    }

    const hitPlayerR = ep.radius + p.radius;
    if (distEpSq <= hitPlayerR * hitPlayerR) {
      if (ep.kind === 'poison_potion') {
        p.poisonTimer = Math.max(p.poisonTimer || 0, 3.6);
        p.poisonDps = Math.max(p.poisonDps || 0, Math.max(6, Math.round(ep.dmg * 0.45)));
        pushHazardZoneSafe(session, {
          x: ep.x,
          y: ep.y,
          radius: 48,
          life: 3.8,
          maxLife: 3.8,
          tickTimer: 0.3,
          dmg: Math.max(6, Math.round(ep.dmg * 0.4)),
          kind: 'boss_acid_pool',
          color: '#8ce99a',
        });
      } else if (ep.kind === 'frost_bolt' || ep.kind === 'frost_shard') {
        p.freezeGauge = Math.min(100, (p.freezeGauge || 0) + 18);
        if (p.freezeGauge >= 100 && (p.frozenTimer || 0) <= 0) {
          p.frozenTimer = 5.0;
          p.freezeGauge = 0;
          cb.onToast('🧊 ĐẠN BĂNG ĐÃ ĐÓNG BĂNG BẠN 5 GIÂY!');
        }
      } else if (ep.kind === 'boss_flame') {
        p.burnTimer = Math.max(p.burnTimer || 0, 2.5);
      }

      const isBossProj =
        ep.kind === 'boss_orb' ||
        ep.kind === 'boss_flame' ||
        ep.kind === 'laser_10' ||
        ep.kind === 'shuriken' ||
        ep.kind === 'blade_wave' ||
        ep.kind === 'venom_glob' ||
        ep.kind === 'cluster_bomb' ||
        ep.kind === 'chain_spark' ||
        ep.dmg >= p.maxHp * 0.12;
      if (p.invulnTimer <= 0 && (isBossProj || p.shieldTimer <= 0)) {
        if (applyPlayerDamage(session, persist, ep.dmg, 0.45, 5, isBossProj ? 0.68 : session.wave >= 4 ? 0.25 : 0, isBossProj)) return;
      }
      swapPop(session.enemyProjectiles, i);
      continue;
    }
    if (ep.life <= 0) swapPop(session.enemyProjectiles, i);
  }

  // EXP Orbs
  const pullRadius = p.pickupRadius + (p.skills.magnet_exp || 0) * 36;
  for (let i = session.expOrbs.length - 1; i >= 0; i--) {
    const orb = session.expOrbs[i];
    const d = Math.hypot(p.x - orb.x, p.y - orb.y);
    if (d < pullRadius) {
      orb.x += ((p.x - orb.x) / Math.max(1, d)) * 340 * dt;
      orb.y += ((p.y - orb.y) / Math.max(1, d)) * 340 * dt;
    }
    if (d < p.radius + 14) {
      audioEngine.pickupExp();
      gainExp(session, persist, orb.val, cb);
      swapPop(session.expOrbs, i);
    }
  }

  // Road Pickups (Coins, Jackpot Coins, Skulls, Armor Fragments, Heal Kits, Chests & God Chests)
  for (let i = session.roadPickups.length - 1; i >= 0; i--) {
    const pk = session.roadPickups[i];
    pk.bobPhase += dt * 5;
    pk.spawnAge = (pk.spawnAge || 0) + dt;

    // Outward drop drift with smooth drag
    if (pk.vx || pk.vy) {
      pk.x += (pk.vx || 0) * dt;
      pk.y += (pk.vy || 0) * dt;
      const drag = Math.exp(-4.8 * dt);
      pk.vx = Math.abs((pk.vx || 0) * drag) < 1.5 ? 0 : (pk.vx || 0) * drag;
      pk.vy = Math.abs((pk.vy || 0) * drag) < 1.5 ? 0 : (pk.vy || 0) * drag;
    }

    // Bouncing vertical arc when freshly dropped
    if ((pk.z || 0) > 0 || (pk.vz || 0) !== 0) {
      let z = pk.z || 0;
      let vz = (pk.vz || 0) - 560 * dt;
      z += vz * dt;
      if (z <= 0) {
        z = 0;
        if (vz < -55) {
          vz = -vz * 0.42;
          // Small bounce spark/dust puff on landing
          if (
            session.particles.length < MAX_PARTICLES * 0.8 &&
            (pk.type === 'coin_drop' ||
              pk.type === 'coin_jackpot' ||
              pk.type === 'skull_bone' ||
              pk.type === 'armor_fragment' ||
              pk.type === 'boss_armor')
          ) {
            const [bc] = getPickupPalette(pk.type);
            for (let bp = 0; bp < 2; bp++) {
              pushParticleSafe(session, {
                x: pk.x + (Math.random() - 0.5) * 8,
                y: pk.y + 3,
                vx: (Math.random() - 0.5) * 44,
                vy: -18 - Math.random() * 24,
                size: 2,
                color: bc,
                life: 0.22,
                maxLife: 0.22,
                particleKind: 'spark',
              });
            }
          }
        } else {
          vz = 0;
        }
      }
      pk.z = z;
      pk.vz = vz;
    }

    // Subtle ambient floating particles while resting in world
    if (
      session.particles.length < MAX_PARTICLES * 0.78 &&
      (pk.type === 'coin_drop' ||
        pk.type === 'coin_jackpot' ||
        pk.type === 'skull_bone' ||
        pk.type === 'armor_fragment' ||
        pk.type === 'diamond_gem')
    ) {
      const rate =
        pk.type === 'coin_jackpot'
          ? 6.5
          : pk.type === 'armor_fragment' || pk.type === 'skull_bone'
          ? 4.2
          : 2.8;
      if (Math.random() < dt * rate) {
        const [ac1, ac2] = getPickupPalette(pk.type);
        pushParticleSafe(session, {
          x: pk.x + (Math.random() - 0.5) * 14,
          y: pk.y - (pk.z || 0) + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 16,
          vy: -24 - Math.random() * 26,
          size: pk.type === 'coin_jackpot' ? 2.6 : 2,
          color: Math.random() < 0.65 ? ac1 : ac2,
          life: 0.42 + Math.random() * 0.22,
          maxLife: 0.64,
          particleKind: pk.type === 'skull_bone' ? 'ember' : 'spark',
        });
      }
    }

    if (pk.type === 'skull_bone' && session.heroId !== 'abyss_sovereign') {
      continue;
    }
    const isMagneticLoot =
      pk.type === 'skull_bone' ||
      pk.type === 'diamond_gem' ||
      pk.type === 'gacha_key' ||
      pk.type === 'coin_drop' ||
      pk.type === 'coin_jackpot' ||
      pk.type === 'armor_fragment' ||
      pk.type === 'boss_armor';
    const grabDist = isMagneticLoot ? p.radius + 46 : p.radius + 26;
    const d = Math.hypot(p.x - pk.x, p.y - pk.y);
    if (isMagneticLoot && d < p.pickupRadius + 115) {
      pk.vx = 0;
      pk.vy = 0;
      const pullSpd = 380 + Math.max(0, 1 - d / Math.max(1, p.pickupRadius + 115)) * 180;
      pk.x += ((p.x - pk.x) / Math.max(1, d)) * pullSpd * dt;
      pk.y += ((p.y - pk.y) / Math.max(1, d)) * pullSpd * dt;
    } else if (!isMagneticLoot && d < p.pickupRadius + 35) {
      pk.x += ((p.x - pk.x) / Math.max(1, d)) * 180 * dt;
      pk.y += ((p.y - pk.y) / Math.max(1, d)) * 180 * dt;
    }
    if (d < grabDist) {
      const cx = pk.x;
      const cy = pk.y - (pk.z || 0);
      if (pk.type === 'diamond_gem') {
        const gain = pk.val || 1;
        session.runDiamonds += gain;
        audioEngine.pickupExp();
        spawnPickupCollectBurst(session, cx, cy, pk.type);
        swapPop(session.roadPickups, i);
        pushFloatingTextSafe(session, { x: p.x, y: p.y - 28, text: `+${gain} 💎 KIM CƯƠNG`, color: '#22d3ee', life: 0.9, big: true });
      } else if (pk.type === 'gacha_key') {
        const gain = pk.val || 1;
        session.runGachaKeys += gain;
        audioEngine.upgrade();
        spawnPickupCollectBurst(session, cx, cy, pk.type);
        swapPop(session.roadPickups, i);
        pushFloatingTextSafe(session, { x: p.x, y: p.y - 30, text: `+${gain} 🔑 CHÌA GACHA`, color: '#ffd43b', life: 1.0, big: true });
      } else if (pk.type === 'skull_bone') {
        const gain = pk.val || 1;
        session.runSkulls += gain;
        audioEngine.pickupExp();
        spawnPickupCollectBurst(session, cx, cy, pk.type);
        swapPop(session.roadPickups, i);
        pushFloatingTextSafe(session, { x: p.x, y: p.y - 26, text: `+${gain} 💀 ĐẦU LÂU`, color: '#ff2a4b', life: 0.75 });
      } else if (pk.type === 'armor_fragment') {
        const gain = pk.val || 1;
        session.runArmorFragments += gain;
        audioEngine.upgrade();
        spawnPickupCollectBurst(session, cx, cy, pk.type);
        swapPop(session.roadPickups, i);
        pushFloatingTextSafe(session, { x: p.x, y: p.y - 28, text: `+${gain} ⚒️ MẢNH RÈN GIÁP`, color: '#ff922b', life: 0.95, big: true });
      } else if (pk.type === 'boss_armor') {
        const armId = pk.armorId && pk.armorId !== 'none' ? pk.armorId : 'demon_plate';
        const armCfg = getBossArmorById(armId);
        if (!session.lootedArmors.includes(armId)) {
          session.lootedArmors.push(armId);
        }
        audioEngine.pickupSkill(3);
        spawnPickupCollectBurst(session, cx, cy, pk.type);
        swapPop(session.roadPickups, i);
        pushFloatingTextSafe(session, {
          x: p.x,
          y: p.y - 34,
          text: `🛡️ NHẶT GIÁP BOSS: ${armCfg?.name || armId}!`,
          color: armCfg?.badgeColor || '#ffd43b',
          life: 1.2,
          big: true,
        });
        cb.onToast(`🛡️ ĐÃ LOOT GIÁP BOSS: ${armCfg?.name || armId}! Vào Kho Giáp sau trận để mặc.`);
      } else if (pk.type === 'coin_drop' || pk.type === 'coin_jackpot') {
        const baseGain = pk.val || (pk.type === 'coin_jackpot' ? 120 : 25);
        const gain = Math.round(baseGain * getShrineAggregates(session).coinsMult);
        session.runCoins += gain;
        audioEngine.pickupExp();
        spawnPickupCollectBurst(session, cx, cy, pk.type);
        swapPop(session.roadPickups, i);
        pushFloatingTextSafe(session, {
          x: p.x,
          y: p.y - 28,
          text: pk.type === 'coin_jackpot' ? `💰 KHO BÁU +${gain} XU!` : `+${gain} XU`,
          color: '#ffd43b',
          life: pk.type === 'coin_jackpot' ? 1.1 : 0.75,
          big: pk.type === 'coin_jackpot',
        });
      } else if (pk.type === 'god_chest') {
        const diffCfg = getDifficultyById(session.difficulty);
        const heroStars = persist.heroStars?.[session.heroId] || 0;
        const heroCfg = HEROES.find((h) => h.id === session.heroId);
        const heroLuck = getHeroLuckBonus(session.heroId, heroStars, heroCfg?.unlockCost);
        const effectiveDropLuck = diffCfg.dropLuckMult * heroLuck.dropLuckMult;
        const bonusCoins = Math.round((180 + session.wave * 65) * Math.min(2.4, 0.8 + heroLuck.dropLuckMult * 0.2));
        const healAmt = Math.round(p.maxHp * 0.45);
        session.runCoins += bonusCoins;
        p.hp = Math.min(p.maxHp, p.hp + healAmt);
        // Roll a Vehicle Armor Plate drop inside God Chest (boosted by Hero Luck)!
        if (Math.random() < Math.min(0.96, 0.48 * effectiveDropLuck)) {
          const slots = VEHICLE_ARMOR_PLATES.map((vp) => vp.slot);
          const pickedSlot = slots[Math.floor(Math.random() * slots.length)];
          if (!session.lootedVehiclePlates) session.lootedVehiclePlates = [];
          if (!session.lootedVehiclePlates.includes(pickedSlot)) {
            session.lootedVehiclePlates.push(pickedSlot);
          }
          const vpState = session.vehiclePlatesHp[pickedSlot];
          if (vpState) {
            vpState.equipped = true;
            vpState.broken = false;
            vpState.hp = vpState.maxHp;
          }
          const plateCfg = getVehiclePlateStats(persist, pickedSlot).cfg;
          cb.onToast(`🛡️ MỞ RƯƠNG THẦN RƠI GIÁP XE: ${plateCfg.name} (Đã lắp lên xe!)`);
        }
        pushShockwaveSafe(session, {
          x: p.x,
          y: p.y,
          radius: 16,
          maxRadius: 210,
          life: 0.45,
          maxLife: 0.45,
          color: '#ffe066',
          lineWidth: 6,
        });
        pushFloatingTextSafe(session, {
          x: p.x,
          y: p.y - 38,
          text: `🌟 RƯƠNG THẦN! +${bonusCoins} XU`,
          color: '#ffe066',
          life: 1.2,
          big: true,
        });
        swapPop(session.roadPickups, i);
        triggerGodChestUpgrade(session, persist, cb);
      } else {
        audioEngine.pickupSkill(2);
        swapPop(session.roadPickups, i);
        if (pk.type === 'heal_kit') {
          const healAmt = Math.round(p.maxHp * 0.3);
          p.hp = Math.min(p.maxHp, p.hp + healAmt);
          pushFloatingTextSafe(session, { x: p.x, y: p.y - 24, text: `+${healAmt} HP`, color: '#69db7c', life: 0.8 });
        } else {
          triggerLevelUp(session, persist, cb);
        }
      }
    }
  }

  for (let i = session.particles.length - 1; i >= 0; i--) {
    const pt = session.particles[i];
    if (pt.drag && pt.drag > 0) {
      const damp = Math.max(0, 1 - pt.drag * dt);
      pt.vx *= damp;
      pt.vy *= damp;
    }
    if (pt.gravity) {
      pt.vy += pt.gravity * dt;
    }
    if (pt.vrot) {
      pt.rot = (pt.rot || 0) + pt.vrot * dt;
    }
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.groundY !== undefined && pt.y >= pt.groundY && pt.vy > 0) {
      pt.y = pt.groundY;
      if ((pt.bounces || 0) > 0) {
        const wasFirstBounce = (pt.bounces || 0) === 2;
        pt.vy = -pt.vy * (0.42 + Math.random() * 0.14);
        pt.vx *= 0.66;
        pt.vrot = (pt.vrot || 0) * 0.52;
        pt.bounces = (pt.bounces || 1) - 1;
        if (wasFirstBounce && pt.particleKind === 'casing' && session.particles.length < getQualityParticleCap() - 1) {
          pushParticleSafe(session, {
            x: pt.x,
            y: pt.groundY - 1,
            vx: (Math.random() - 0.5) * 32,
            vy: -18 - Math.random() * 18,
            size: 2.0,
            color: pt.secondaryColor || '#fff3bf',
            life: 0.12,
            maxLife: 0.12,
            particleKind: 'pixel',
          });
        }
      } else {
        pt.vy = 0;
        pt.vx *= 0.72;
        pt.vrot = 0;
      }
    }
    pt.life -= dt;
    if (pt.life <= 0) swapPop(session.particles, i);
  }
  for (let i = session.floatingTexts.length - 1; i >= 0; i--) {
    const ft = session.floatingTexts[i];
    ft.y -= 28 * dt;
    ft.life -= dt;
    if (ft.life <= 0) swapPop(session.floatingTexts, i);
  }
  for (let i = session.lightningArcs.length - 1; i >= 0; i--) {
    session.lightningArcs[i].life -= dt;
    if (session.lightningArcs[i].life <= 0) swapPop(session.lightningArcs, i);
  }
  for (let i = session.laserBeams.length - 1; i >= 0; i--) {
    session.laserBeams[i].life -= dt;
    if (session.laserBeams[i].life <= 0) swapPop(session.laserBeams, i);
  }
  for (let i = session.smitePillars.length - 1; i >= 0; i--) {
    session.smitePillars[i].life -= dt;
    if (session.smitePillars[i].life <= 0) swapPop(session.smitePillars, i);
  }

  // Cap dynamic entity arrays according to graphics quality preset
  const qPtCap = getQualityParticleCap();
  const qFtCap = getQualityFloatingTextCap();
  if (session.particles.length > qPtCap) session.particles.length = qPtCap;
  if (session.projectiles.length > MAX_PROJECTILES_CAP) session.projectiles.length = MAX_PROJECTILES_CAP;
  if (session.enemyProjectiles.length > MAX_ENEMY_PROJECTILES_CAP) session.enemyProjectiles.length = MAX_ENEMY_PROJECTILES_CAP;
  if (session.floatingTexts.length > qFtCap) session.floatingTexts.length = qFtCap;
  if (session.hazardZones.length > MAX_HAZARD_ZONES) session.hazardZones.length = MAX_HAZARD_ZONES;
  if (session.shockwaves.length > MAX_SHOCKWAVES) session.shockwaves.length = MAX_SHOCKWAVES;
  if (session.laserBeams.length > MAX_LASER_BEAMS) session.laserBeams.length = MAX_LASER_BEAMS;
  if (session.lightningArcs.length > MAX_LIGHTNING_ARCS) session.lightningArcs.length = MAX_LIGHTNING_ARCS;
  if (session.smitePillars.length > MAX_SMITE_PILLARS) session.smitePillars.length = MAX_SMITE_PILLARS;
}

export function getHudSnapshot(
  session: GameSession,
  persist: PersistentState,
  input?: InputState
): HudSnapshot {
  const p = session.player;
  const gun = getEquippedGunStats(persist).gun;
  const vehStats = getEquippedVehicleStats(persist);
  const triggerMax = gun.specialSkill.triggerEveryShots || 5;
  const activeBoss =
    session.enemies.find((e) => e.isBoss && e.hp > 0 && e.bossVariant === 'demon_king') ||
    session.enemies.find((e) => e.isBoss && e.hp > 0 && (e.bossLife || 1) === 2) ||
    session.enemies.find((e) => e.isBoss && e.hp > 0);
  const ownedIds = Object.keys(p.skills).filter((id) => p.skills[id] > 0);

  const radarRange = 950;
  const radarRangeSq = radarRange * radarRange;
  const radarBlips: HudSnapshot['radarBlips'] = [];
  for (const e of session.enemies) {
    if (e.hp <= 0) continue;
    const rx = e.x - p.x;
    const ry = e.y - p.y;
    const dx = Math.max(-1, Math.min(1, rx / radarRange));
    const dy = Math.max(-1, Math.min(1, ry / radarRange));
    if (e.isBoss) {
      radarBlips.push({ dx, dy, kind: 'boss' });
    } else if (radarBlips.length < 34 && rx * rx + ry * ry <= radarRangeSq) {
      radarBlips.push({ dx, dy, kind: 'enemy' });
    }
  }
  for (const pk of session.roadPickups) {
    if (pk.type === 'skull_bone' && session.heroId !== 'abyss_sovereign') continue;
    const dx = Math.max(-1, Math.min(1, (pk.x - p.x) / radarRange));
    const dy = Math.max(-1, Math.min(1, (pk.y - p.y) / radarRange));
    radarBlips.push({
      dx,
      dy,
      kind:
        pk.type === 'god_chest' || pk.type === 'gacha_key'
          ? 'god_chest'
          : pk.type === 'diamond_gem'
          ? 'diamond'
          : pk.type === 'skull_bone'
          ? 'skull'
          : pk.type === 'armor_fragment' || pk.type === 'boss_armor'
          ? 'armor_loot'
          : 'pickup',
    });
  }
  for (const bf of session.biomeFeatures) {
    if (bf.kind === 'mystery_shrine') {
      const dx = Math.max(-1, Math.min(1, (bf.x - p.x) / radarRange));
      const dy = Math.max(-1, Math.min(1, (bf.y - p.y) / radarRange));
      radarBlips.push({ dx, dy, kind: 'shrine' });
    }
  }

  const heroComputed = getHeroComputedStats(persist, session.heroId);
  const shStats = getEquippedShieldStats(persist);
  const secGunCfg =
    persist.secondaryGunId && persist.secondaryGunId !== 'none'
      ? getGunComputedStats(persist, persist.secondaryGunId).gun
      : null;

  const auxGunCfg =
    persist.vehicleAuxGunId && persist.vehicleAuxGunId !== 'none'
      ? getVehicleAuxGunById(persist.vehicleAuxGunId)
      : null;

  const biomeMeta = getBiomeById(session.biomeId);
  const biomeMasteryLv = getEffectiveBiomeMastery(session, persist);
  const biomePenaltyActive = biomeMasteryLv === 0;
  const biomeStatusLabel =
    biomeMasteryLv === 0
      ? session.biomeId === 'desert'
        ? '⚠️ Lún Cát & Gió Thổi Lùi'
        : session.biomeId === 'ice'
        ? '⚠️ Trượt Băng & Tuyết Đóng Băng'
        : session.biomeId === 'ocean'
        ? '⚠️ Lực Cản Nước (-22% Tốc)'
        : session.biomeId === 'abyss_sanctum'
        ? '⚠️ Áp Lực Vực Thẳm'
        : session.biomeId === 'forest'
        ? '🌲 Rừng Cổ Thụ & Bào Tử Độc'
        : '⚠️ Thiêu Nóng & Ngọn Lửa'
      : `✅ ${biomeMeta.statName} LV.${biomeMasteryLv}`;

  return {
    elapsed: session.elapsed,
    level: p.level,
    wave: session.wave,
    kills: session.kills,
    bossKills: session.bossKills,
    hp: Math.round(p.hp),
    maxHp: Math.round(p.maxHp),
    exp: p.exp,
    expToNext: p.expToNext,
    totalCoins: persist.coins + session.runCoins,
    runCoins: session.runCoins,
    totalDiamonds: (persist.diamonds || 0) + session.runDiamonds,
    runDiamonds: session.runDiamonds,
    totalGachaKeys: (persist.gachaKeys || 0) + session.runGachaKeys,
    runGachaKeys: session.runGachaKeys,
    runSkulls: session.runSkulls,
    runArmorFragments: session.runArmorFragments,
    lootedArmorsCount: session.lootedArmors.length,
    weaponMode: p.weaponMode,
    hasShield: !!shStats,
    shieldName: shStats?.sh.name || 'Không',
    secondaryGunName: secGunCfg?.name || '',
    dashCd: p.dashCooldown,
    dashMaxCd: p.dashMaxCooldown * p.starCdrMult,
    vehCd: p.vehicleSkillCooldown,
    vehMaxCd: p.vehicleSkillMaxCooldown * p.starCdrMult,
    heroCd: p.heroSkillCooldown,
    heroMaxCd: p.heroSkillMaxCooldown * p.starCdrMult,
    hero2Cd: p.heroSkill2Cooldown,
    hero2MaxCd: p.heroSkill2MaxCooldown * p.starCdrMult,
    hasSecondHeroSkill: !!heroComputed.base.secondSpecialSkill,
    skinSkill: heroComputed.skinCfg
      ? {
          id: heroComputed.skinCfg.skinSkill.id,
          name: heroComputed.skinCfg.skinSkill.name,
          color: heroComputed.skinCfg.badgeColor,
          cd: p.skinSkillCooldown,
          maxCd: p.skinSkillMaxCooldown * p.starCdrMult,
          passiveName: heroComputed.skinCfg.skinSkill.passiveName,
          summary: heroComputed.skinCfg.skinSkill.activeSummary,
        }
      : null,
    gunSkillCd: p.gunSkillCooldown,
    gunSkillMaxCd: p.gunSkillMaxCooldown * p.starCdrMult,
    gunCharge: p.gunShotCounter % triggerMax,
    gunChargeMax: triggerMax,
    gunMagAmmo: session.gunMagAmmo ?? 0,
    gunMagMax: session.gunMagMax ?? 0,
    gunReloading: (session.gunReloadTimer || 0) > 0,
    gunReloadPct:
      (session.gunReloadTimer || 0) > 0 && (session.gunReloadDuration || 0) > 0
        ? Math.max(0, Math.min(1, 1 - (session.gunReloadTimer || 0) / Math.max(0.05, session.gunReloadDuration || 0.5)))
        : 0,
    gunChamberPct:
      (session.attackCycleMax || 0) > 0.05
        ? Math.max(0, Math.min(1, 1 - Math.max(0, session.attackTimer) / Math.max(0.05, session.attackCycleMax || 0.2)))
        : 1,
    stamina: Math.round(p.stamina || 0),
    maxStamina: Math.round(p.maxStamina || 120),
    shieldActive: p.shieldTimer > 0,
    fireBoostActive: p.fireRateBoostTimer > 0,
    speedBoostActive: p.speedBoostTimer > 0,
    dmgBoostActive: p.dmgBoostTimer > 0,
    overdriveActive: p.gunOverdriveTimer > 0,
    aerialFlightTimer: p.aerialFlightTimer || 0,
    immortalSpikeShieldTimer: p.immortalSpikeShieldTimer || 0,
    comboKills: session.comboKills,
    comboTimer: session.comboTimer,
    hasMysticCircle: p.hasMysticCircle,
    highestStar: p.highestSkillStar,
    manualAim: !!input?.aim.active,
    activeSkills: ownedIds
      .filter((id) => !id.startsWith('__'))
      .map((id) => {
        const rawMeta = SKILL_BY_ID.get(id);
        const meta = rawMeta ? getSkillForHero(rawMeta, session.heroId) : undefined;
        return {
          id,
          tag: meta ? meta.tag : id.toUpperCase(),
          name: meta ? meta.name : id,
          color: meta ? meta.color : '#ffd43b',
          lv: p.skills[id],
          starTier: p.skillStars[id] || 1,
          exclusive: meta?.heroExclusive,
        };
      }),
    activeBoss: activeBoss
      ? {
          name: activeBoss.bossName || 'BOSS',
          hp: Math.max(0, activeBoss.hp),
          maxHp: activeBoss.maxHp,
          phase2: activeBoss.hp < activeBoss.maxHp * 0.5 || (activeBoss.bossLife || 1) === 2,
          bossLife: activeBoss.bossLife || 1,
          hasSecondLife: !!activeBoss.bossHasSecondLife,
          bossVariant: activeBoss.bossVariant,
          bossArmorPct: activeBoss.bossArmorPct,
        }
      : null,
    radarBlips,
    biomeId: session.biomeId,
    biomeName: biomeMeta.name,
    biomeMasteryLv,
    biomeStatusLabel,
    biomePenaltyActive,
    desertWindActive: session.desertWindActive,
    vehicleAuxGunName: auxGunCfg ? auxGunCfg.name : undefined,
    vehicleAuxGunColor: auxGunCfg ? auxGunCfg.coreColor : undefined,
    autoFirePaused: session.autoFirePaused,
    viewMode: session.viewMode,
    allySkullsCount: session.allySkulls?.length || 0,
    skullCommandMode: session.skullCommandMode || 'cursor',
    isTank: !!vehStats.veh.isTank,
    tankHatchOpen: !!p.tankHatchOpen,
    tankSkills: vehStats.veh.tankSkills
      ? vehStats.veh.tankSkills.map((sk, idx) => ({
          id: sk.id,
          name: sk.name,
          keyLabel: sk.keyLabel,
          color: sk.color,
          iconKind: sk.iconKind,
          cd: p.tankSkillCooldowns?.[idx] || 0,
          maxCd: Math.max(1.5, sk.cooldownSec * vehStats.cdrMult * p.starCdrMult),
          summary: sk.summary,
        }))
      : undefined,
    difficulty: session.difficulty || 'normal',
    freezeGauge: Math.round(p.freezeGauge || 0),
    frozenTimer: p.frozenTimer || 0,
    burnTimer: p.burnTimer || 0,
    inSpecialtyBiome: !!p.inSpecialtyBiome,
    specialtySkillCd: p.specialtySkillCd || 0,
    specialtySkillMaxCd: p.specialtySkillMaxCd || 7.5,
    specialtySkillName: heroComputed.base.specialtySkillName || 'Tuyệt Kỹ Địa Hình',
    vehiclePlates: VEHICLE_ARMOR_PLATES.map((vp) => {
      const st = session.vehiclePlatesHp?.[vp.slot];
      return {
        slot: vp.slot,
        name: vp.shortLabel,
        hp: Math.round(st?.hp || 0),
        maxHp: Math.round(st?.maxHp || vp.baseHp),
        broken: !!st?.broken,
        equipped: !!st?.equipped,
      };
    }),
    vehicleHp: Math.round(session.vehicleHp || 0),
    vehicleMaxHp: Math.round(session.vehicleMaxHp || 1),
    vehicleDestroyed: !!session.vehicleDestroyed,
    vehicleName: vehStats.veh.name,
    activeHybridName: getActiveVehicleWeaponFusion(persist)?.name,
    activeHybridColorA: getActiveVehicleWeaponFusion(persist)?.primaryColor,
    activeHybridColorB: getActiveVehicleWeaponFusion(persist)?.secondaryColor,
    activeHybridPassive: (() => {
      const f = getActiveVehicleWeaponFusion(persist);
      return f?.combinedSkillName || f?.passiveName;
    })(),
    phase2Active: !!session.phase2Active,
    phase2Available: !!(persist.unlockedHeroPhase2?.[session.heroId] && !session.phase2Active),
    phase2Transforming: session.phase2TransformTimer > 0,
    carriedCorpse: session.carriedCorpse
      ? {
          archetype: session.carriedCorpse.archetype,
          color: session.carriedCorpse.color,
          healPct: session.carriedCorpse.healPct,
        }
      : null,
    nearCorpse: !!(session.corpses || []).some((c) => Math.hypot(c.x - p.x, c.y - p.y) <= 95),
    corpseBuffTimer: session.corpseBuffTimer || 0,
    skyLightningCd: session.skyLightningCd || 0,
    skyLightningMaxCd: session.skyLightningMaxCd || 6.5,
    skyFireballCd: session.skyFireballCd || 0,
    skyFireballMaxCd: session.skyFireballMaxCd || 8.5,
    skyBeamCd: session.skyBeamCd || 0,
    skyBeamMaxCd: session.skyBeamMaxCd || 11.0,
    ultraSpecialCd: session.ultraSpecialCd || 0,
    ultraSpecialMaxCd: session.ultraSpecialMaxCd || 15.0,
    attackPotions: persist.attackPotions || 0,
    attackPotionCd: session.attackPotionCd || 0,
    activeWingId: persist.equippedWingId,
    petStatus: session.pet
      ? (() => {
          const pStats = getPetComputedStats(persist, session.pet.petId);
          return {
            petId: session.pet.petId,
            name: pStats.pet.name || 'Pet',
            level: pStats.level || 1,
            tierLabel: pStats.evolution?.label || 'Bậc I',
            hp: Math.round(session.pet.hp),
            maxHp: Math.round(session.pet.maxHp),
            alive: session.pet.alive,
            respawnTimer: session.pet.respawnTimer,
            formation: session.pet.formation || persist.petFormation || 'orbit',
            skillName: pStats.pet.activeSkillName || 'Kỹ năng Pet',
            skillCd: session.pet.activeSkillCd || 0,
            skillMaxCd: session.pet.activeSkillMaxCd || pStats.activeSkillCooldown || 10,
            glowColor: pStats.pet.glowColor || '#74c0fc',
          };
        })()
      : null,
    bossPhase2Banner: session.bossPhase2Banner
      ? {
          text: session.bossPhase2Banner.text,
          color: session.bossPhase2Banner.color,
          ratio: Math.max(0, Math.min(1, session.bossPhase2Banner.timer / session.bossPhase2Banner.maxTimer)),
        }
      : null,
    dpsBreakdown: Object.values(session.damageStats || {})
      .filter((d) => d.totalDmg > 0)
      .sort((a, b) => b.totalDmg - a.totalDmg),
    skyPhaseLabel: getSkyCycleState(session.elapsed).label,
    bossFogActive: (session.bossFogTimer || 0) > 0,
    gameMode: session.gameMode || 'survival',
    perfectDodgeCount: session.perfectDodgeCount || 0,
    comboFinisherReady: !!session.comboFinisherReady,
    comboFinisherCd: session.comboFinisherCd || 0,
    runDarkSteel: session.runDarkSteel || 0,
    towerFloor: session.towerFloor || 0,
    towerKillsOnFloor: session.towerKillsOnFloor || 0,
    towerKillsNeeded: session.towerKillsNeeded || 15,
    towerFloorBanner: session.towerFloorBanner
      ? {
          text: session.towerFloorBanner.text,
          ratio: Math.max(0, Math.min(1, session.towerFloorBanner.timer / Math.max(0.1, session.towerFloorBanner.maxTimer))),
        }
      : null,
    bossRushIndex: session.bossRushIndex || 0,
    bossRushTotal: session.bossRushTotal || BOSS_RUSH_ORDER.length,
    bossRushNextTimer: Math.max(0, session.bossRushNextTimer || 0),
    bossRushVictory: !!session.bossRushVictory,
    bossRushBanner: session.bossRushBanner
      ? {
          text: session.bossRushBanner.text,
          ratio: Math.max(0, Math.min(1, session.bossRushBanner.timer / Math.max(0.1, session.bossRushBanner.maxTimer))),
        }
      : null,
    valkyrieForm: session.valkyrieForm,
    valkyrieEnergy: session.heroId === 'eclipse_valkyrie' ? Math.round(session.valkyrieEnergy ?? 50) : undefined,
    valkyrieTransformCd: session.valkyrieTransformCd || 0,
    valkyrieTransformMaxCd: session.valkyrieTransformMaxCd || 4.0,
    awakenedWeapons: [
      ...(session.awakenedWeapons || [])
        .map((awId) => getAwakenedFusionById(awId))
        .filter((f): f is NonNullable<typeof f> => !!f)
        .map((f) => ({ id: f.id, name: f.name, tag: f.tag, color: f.color })),
      ...(session.customAwakenedWeapons || []).map((cw) => ({
        id: cw.id,
        name: cw.name,
        tag: cw.tag,
        color: cw.color,
        colorB: cw.colorB,
        isCustom: true,
      })),
    ],
    fusionCandidates: getFusionCoreCandidates(session, persist),
    fusionReadyCount: Math.floor(getFusionCoreCandidates(session, persist).length / 2),
    awakenedBanner: session.awakenedBanner
      ? {
          id: session.awakenedBanner.id,
          name: session.awakenedBanner.name,
          color: session.awakenedBanner.color,
          colorB: session.awakenedBanner.colorB,
          desc: session.awakenedBanner.desc,
          ratio: Math.max(0, Math.min(1, session.awakenedBanner.timer / Math.max(0.1, session.awakenedBanner.maxTimer))),
        }
      : null,
    activeShrineMods: (session.activeShrineMods || []).map((m) => ({
      id: m.id,
      label: m.label,
      color: m.color,
      kind: m.kind,
      remainingSec: Math.max(0, m.remainingSec),
      ratio: Math.max(0, Math.min(1, m.remainingSec / Math.max(0.1, m.maxSec))),
    })),
    shrineOffer: session.shrineOffer || null,
  };
}

const _visExpOrbsX: number[] = [];
const _visExpOrbsY: number[] = [];

let _godChestBeamCtx: CanvasRenderingContext2D | null = null;
let _godChestBeamGrad: CanvasGradient | null = null;
function getCachedGodChestBeamGrad(ctx: CanvasRenderingContext2D): CanvasGradient {
  if (_godChestBeamCtx !== ctx || !_godChestBeamGrad) {
    _godChestBeamCtx = ctx;
    const beam = ctx.createLinearGradient(0, -140, 0, 10);
    beam.addColorStop(0, 'rgba(255, 232, 102, 0)');
    beam.addColorStop(1, 'rgba(255, 224, 102, 0.38)');
    _godChestBeamGrad = beam;
  }
  return _godChestBeamGrad;
}

let _immOrbCtx: CanvasRenderingContext2D | null = null;
let _immOrbKey = 0;
let _immOrbGrad: CanvasGradient | null = null;
function getCachedImmortalOrbGrad(ctx: CanvasRenderingContext2D, orbR: number): CanvasGradient {
  const key = Math.round(orbR);
  if (_immOrbCtx !== ctx || _immOrbKey !== key || !_immOrbGrad) {
    _immOrbCtx = ctx;
    _immOrbKey = key;
    const g = ctx.createRadialGradient(0, 0, 12, 0, 0, key);
    g.addColorStop(0, 'rgba(14, 6, 24, 0.08)');
    g.addColorStop(0.55, 'rgba(30, 10, 48, 0.46)');
    g.addColorStop(0.85, 'rgba(139, 92, 246, 0.42)');
    g.addColorStop(1, 'rgba(255, 30, 60, 0.52)');
    _immOrbGrad = g;
  }
  return _immOrbGrad;
}

let _immScreenCtx: CanvasRenderingContext2D | null = null;
let _immScreenW = 0;
let _immScreenH = 0;
let _immScreenGrad: CanvasGradient | null = null;
function getCachedImmortalScreenGrad(ctx: CanvasRenderingContext2D, viewW: number, viewH: number): CanvasGradient {
  if (_immScreenCtx !== ctx || _immScreenW !== viewW || _immScreenH !== viewH || !_immScreenGrad) {
    _immScreenCtx = ctx;
    _immScreenW = viewW;
    _immScreenH = viewH;
    const g = ctx.createRadialGradient(viewW / 2, viewH / 2, viewW * 0.28, viewW / 2, viewH / 2, viewW * 0.72);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(126, 34, 206, 0.42)');
    _immScreenGrad = g;
  }
  return _immScreenGrad;
}

let _povVigCtx: CanvasRenderingContext2D | null = null;
let _povVigW = 0;
let _povVigH = 0;
let _povVigGrad: CanvasGradient | null = null;
function getCachedPovVignetteGrad(ctx: CanvasRenderingContext2D, viewW: number, viewH: number): CanvasGradient {
  if (_povVigCtx !== ctx || _povVigW !== viewW || _povVigH !== viewH || !_povVigGrad) {
    _povVigCtx = ctx;
    _povVigW = viewW;
    _povVigH = viewH;
    const g = ctx.createRadialGradient(viewW / 2, viewH / 2, Math.min(viewW, viewH) * 0.28, viewW / 2, viewH / 2, Math.max(viewW, viewH) * 0.72);
    g.addColorStop(0, 'rgba(0, 0, 0, 0)');
    g.addColorStop(1, 'rgba(4, 10, 18, 0.45)');
    _povVigGrad = g;
  }
  return _povVigGrad;
}

let _mainVigCtx: CanvasRenderingContext2D | null = null;
let _mainVigW = 0;
let _mainVigH = 0;
let _mainVigGrad: CanvasGradient | null = null;
function getCachedMainVignetteGrad(ctx: CanvasRenderingContext2D, viewW: number, viewH: number): CanvasGradient {
  if (_mainVigCtx !== ctx || _mainVigW !== viewW || _mainVigH !== viewH || !_mainVigGrad) {
    _mainVigCtx = ctx;
    _mainVigW = viewW;
    _mainVigH = viewH;
    const g = ctx.createRadialGradient(
      viewW / 2,
      viewH / 2,
      Math.min(viewW, viewH) * 0.34,
      viewW / 2,
      viewH / 2,
      Math.max(viewW, viewH) * 0.72
    );
    g.addColorStop(0, 'rgba(0, 0, 0, 0)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
    _mainVigGrad = g;
  }
  return _mainVigGrad;
}

export function renderGameSession(
  ctx: CanvasRenderingContext2D,
  session: GameSession,
  viewW: number,
  viewH: number,
  persist: PersistentState,
  input: InputState,
  viewSettings?: GameViewSettings
) {
  const sCfg = viewSettings || DEFAULT_GAME_VIEW_SETTINGS;
  currentGraphicsQuality = sCfg.graphicsQuality || 'balanced';
  const p = session.player;
  const heroStars = persist.heroStars[session.heroId] || 0;
  const shakeActive = sCfg.screenShakeEnabled !== false && session.screenShake > 0;
  const shakeX = shakeActive ? Math.round((Math.random() - 0.5) * session.screenShake) : 0;
  const shakeY = shakeActive ? Math.round((Math.random() - 0.5) * session.screenShake) : 0;
  if (session.viewMode === 'character_pov') {
    renderFirstPersonGameSession(ctx, session, viewW, viewH, persist, input);
    return;
  }
  const isPov = false;
  const camZoom = Math.max(0.52, Math.min(1.8, sCfg.cameraZoom || 1.12));
  const lookAhead = 0;
  const camX = p.x + Math.cos(p.aimAngle) * lookAhead - shakeX;
  const camY = p.y + Math.sin(p.aimAngle) * lookAhead - shakeY;

  // Viewport culling bounds for high-framerate rendering
  const viewMargin = 140;
  const halfW = (viewW / 2) / camZoom + viewMargin;
  const halfH = (viewH / 2) / camZoom + viewMargin;
  const minCamX = camX - halfW;
  const maxCamX = camX + halfW;
  const minCamY = camY - halfH;
  const maxCamY = camY + halfH;

  ctx.clearRect(0, 0, viewW, viewH);

  ctx.save();
  if (Math.abs(camZoom - 1.0) > 0.005) {
    ctx.translate(viewW / 2, viewH / 2);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-viewW / 2, -viewH / 2);
  }

  // 1. World Terrain (4 selectable biomes)
  drawWorldBackground(
    ctx,
    camX,
    camY,
    Math.ceil(viewW / camZoom) + 120,
    Math.ceil(viewH / camZoom) + 120,
    session.elapsed,
    session.wave,
    session.biomeId
  );

  ctx.save();
  ctx.translate(Math.round(viewW / 2 - camX), Math.round(viewH / 2 - camY));

  // 1.1 Ground Impact Craters (from Hero Spawn Entrances)
  if (session.groundCraters && session.groundCraters.length > 0) {
    for (const cr of session.groundCraters) {
      if (cr.x + cr.radius * 1.4 < minCamX || cr.x - cr.radius * 1.4 > maxCamX || cr.y + cr.radius * 1.4 < minCamY || cr.y - cr.radius * 1.4 > maxCamY) continue;
      drawGroundCrater(ctx, cr);
    }
  }

  // 1.2 Biome Interactive Features (Lava, Crystals, Whirlpools, Pearls, Quicksand, Oases)
  for (const bf of session.biomeFeatures) {
    const r = bf.radius + 32;
    if (bf.x + r < minCamX || bf.x - r > maxCamX || bf.y + r < minCamY || bf.y - r > maxCamY) continue;
    ctx.save();
    const fade = Math.min(1, bf.life / 2.5);
    ctx.globalAlpha = fade;
    if (bf.kind === 'lava_pool') {
      ctx.fillStyle = 'rgba(255, 77, 0, 0.45)';
      ctx.beginPath();
      ctx.arc(bf.x, bf.y, bf.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff922b';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 212, 59, 0.65)';
      ctx.beginPath();
      ctx.arc(bf.x + Math.sin(bf.phase) * 8, bf.y + Math.cos(bf.phase) * 6, bf.radius * 0.42, 0, Math.PI * 2);
      ctx.fill();
    } else if (bf.kind === 'fire_crystal') {
      const bob = Math.sin(bf.phase) * 4;
      ctx.fillStyle = 'rgba(255, 107, 0, 0.25)';
      ctx.beginPath();
      ctx.arc(bf.x, bf.y, bf.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff4d4f';
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bf.x, bf.y - 18 + bob);
      ctx.lineTo(bf.x + 12, bf.y + bob);
      ctx.lineTo(bf.x, bf.y + 18 + bob);
      ctx.lineTo(bf.x - 12, bf.y + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (bf.kind === 'ice_crystal') {
      const bob = Math.sin(bf.phase) * 4;
      ctx.fillStyle = 'rgba(116, 192, 252, 0.25)';
      ctx.beginPath();
      ctx.arc(bf.x, bf.y, bf.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#74c0fc';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bf.x, bf.y - 19 + bob);
      ctx.lineTo(bf.x + 13, bf.y + bob);
      ctx.lineTo(bf.x, bf.y + 19 + bob);
      ctx.lineTo(bf.x - 13, bf.y + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (bf.kind === 'blizzard_zone') {
      ctx.fillStyle = 'rgba(165, 243, 252, 0.16)';
      ctx.beginPath();
      ctx.arc(bf.x, bf.y, bf.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(231, 245, 255, 0.65)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(bf.x, bf.y, bf.radius, bf.phase, bf.phase + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (bf.kind === 'whirlpool') {
      ctx.fillStyle = 'rgba(12, 133, 153, 0.25)';
      ctx.beginPath();
      ctx.arc(bf.x, bf.y, bf.radius, 0, Math.PI * 2);
      ctx.fill();
      for (let r = 1; r <= 3; r++) {
        ctx.strokeStyle = r === 1 ? '#96f2d7' : '#22b8cf';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(bf.x, bf.y, bf.radius * (r * 0.28), bf.phase * (4 - r), bf.phase * (4 - r) + Math.PI * 1.35);
        ctx.stroke();
      }
    } else if (bf.kind === 'pearl_bubble') {
      const bob = Math.sin(bf.phase) * 4;
      ctx.fillStyle = 'rgba(150, 242, 215, 0.3)';
      ctx.beginPath();
      ctx.arc(bf.x, bf.y + bob, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e6fcf5';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bf.x - 4, bf.y - 4 + bob, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (bf.kind === 'quicksand') {
      ctx.fillStyle = 'rgba(143, 98, 44, 0.55)';
      ctx.beginPath();
      ctx.arc(bf.x, bf.y, bf.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bf.x, bf.y, bf.radius * 0.7, bf.phase, bf.phase + Math.PI * 1.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(bf.x, bf.y, bf.radius * 0.38, -bf.phase * 1.4, -bf.phase * 1.4 + Math.PI * 1.4);
      ctx.stroke();
    } else if (bf.kind === 'desert_oasis') {
      ctx.fillStyle = 'rgba(32, 201, 151, 0.35)';
      ctx.beginPath();
      ctx.arc(bf.x, bf.y, bf.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#96f2d7';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(bf.x - 3, bf.y - 3, 6, 6);
    } else if (bf.kind === 'heal_pillar') {
      const pulse = 0.85 + Math.sin(bf.phase * 1.4) * 0.15;
      ctx.fillStyle = 'rgba(81, 207, 102, 0.16)';
      ctx.beginPath();
      ctx.arc(bf.x, bf.y, bf.radius * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(105, 219, 124, 0.8)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      // Stone Healing Pillar Base & Glowing Emerald Cross
      ctx.fillStyle = '#2b3a2e';
      ctx.fillRect(bf.x - 10, bf.y - 16, 20, 28);
      ctx.strokeStyle = '#0e120f';
      ctx.lineWidth = 2;
      ctx.strokeRect(bf.x - 10, bf.y - 16, 20, 28);
      ctx.fillStyle = '#51cf66';
      ctx.fillRect(bf.x - 7, bf.y - 26 + Math.sin(bf.phase) * 2, 14, 14);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bf.x - 1.5, bf.y - 24 + Math.sin(bf.phase) * 2, 3, 10);
      ctx.fillRect(bf.x - 5, bf.y - 20.5 + Math.sin(bf.phase) * 2, 10, 3);
    } else if (bf.kind === 'speed_pad') {
      ctx.fillStyle = 'rgba(34, 211, 238, 0.24)';
      ctx.beginPath();
      ctx.arc(bf.x, bf.y, bf.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Animated chevrons
      const shift = Math.sin(bf.phase * 1.8) * 4;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      for (const ox of [-9, 4]) {
        ctx.beginPath();
        ctx.moveTo(bf.x + ox + shift - 4, bf.y - 9);
        ctx.lineTo(bf.x + ox + shift + 5, bf.y);
        ctx.lineTo(bf.x + ox + shift - 4, bf.y + 9);
        ctx.stroke();
      }
    } else if (bf.kind === 'rage_altar') {
      ctx.fillStyle = 'rgba(255, 77, 79, 0.22)';
      ctx.beginPath();
      ctx.arc(bf.x, bf.y, bf.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff6b6b';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#3b1518';
      ctx.fillRect(bf.x - 11, bf.y - 12, 22, 20);
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.moveTo(bf.x, bf.y - 26 + Math.sin(bf.phase) * 2);
      ctx.lineTo(bf.x + 8, bf.y - 12);
      ctx.lineTo(bf.x, bf.y - 2);
      ctx.lineTo(bf.x - 8, bf.y - 12);
      ctx.closePath();
      ctx.fill();
    } else if (bf.kind === 'gift_box') {
      const bob = Math.sin(bf.phase * 1.3) * 3;
      ctx.fillStyle = 'rgba(255, 212, 59, 0.25)';
      ctx.beginPath();
      ctx.arc(bf.x, bf.y, bf.radius + 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff3b5c';
      ctx.fillRect(bf.x - 13, bf.y - 12 + bob, 26, 22);
      ctx.strokeStyle = '#0e120f';
      ctx.lineWidth = 2;
      ctx.strokeRect(bf.x - 13, bf.y - 12 + bob, 26, 22);
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(bf.x - 3, bf.y - 12 + bob, 6, 22);
      ctx.fillRect(bf.x - 13, bf.y - 4 + bob, 26, 5);
      // Bow on top
      ctx.beginPath();
      ctx.arc(bf.x - 5, bf.y - 15 + bob, 4, 0, Math.PI * 2);
      ctx.arc(bf.x + 5, bf.y - 15 + bob, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (bf.kind === 'mossy_chest') {
      drawMossyChestSprite(ctx, bf.x, bf.y, bf.phase);
      ctx.font = 'bold 9px monospace';
      ctx.fillStyle = '#69db7c';
      ctx.textAlign = 'center';
      ctx.fillText('RƯƠNG CỔ RONG RÊU', bf.x, bf.y - 22 + Math.sin(bf.phase * 3.2) * 3);
    } else if (bf.kind === 'mystery_shrine') {
      const pulse = 1 + Math.sin(bf.phase * 3.2) * 0.1;
      const bob = Math.sin(bf.phase * 2.8) * 3.5;
      // Outer arcane glow ring
      ctx.fillStyle = 'rgba(168, 85, 247, 0.22)';
      ctx.beginPath();
      ctx.arc(bf.x, bf.y, (bf.radius + 6) * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(bf.x, bf.y, bf.radius * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      // Stone pedestal
      ctx.fillStyle = '#1e1b2e';
      ctx.fillRect(bf.x - 16, bf.y - 4, 32, 16);
      ctx.fillStyle = '#3b2d5a';
      ctx.fillRect(bf.x - 12, bf.y - 12, 24, 10);
      ctx.strokeStyle = '#0e120f';
      ctx.lineWidth = 2;
      ctx.strokeRect(bf.x - 16, bf.y - 4, 32, 16);
      // Floating violet/gold crystal diamond
      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.moveTo(bf.x, bf.y - 36 + bob);
      ctx.lineTo(bf.x + 11, bf.y - 21 + bob);
      ctx.lineTo(bf.x, bf.y - 7 + bob);
      ctx.lineTo(bf.x - 11, bf.y - 21 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(bf.x, bf.y - 30 + bob);
      ctx.lineTo(bf.x + 5, bf.y - 21 + bob);
      ctx.lineTo(bf.x, bf.y - 13 + bob);
      ctx.lineTo(bf.x - 5, bf.y - 21 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.font = 'bold 9px monospace';
      ctx.fillStyle = '#e9d5ff';
      ctx.textAlign = 'center';
      ctx.fillText('ĐỀN THỜ BÍ ẨN', bf.x, bf.y - 42 + bob);
    } else if (
      bf.kind === 'ice_water_pit' ||
      bf.kind === 'deep_snow' ||
      bf.kind === 'flame_zone' ||
      bf.kind === 'boss_buff_heal' ||
      bf.kind === 'boss_buff_speed' ||
      bf.kind === 'boss_buff_dmg'
    ) {
      drawBiomeTerrainFeature(ctx, bf, session.elapsed);
    }
    ctx.restore();
  }

  // 1.3 Dimensional Portals (Boss 5-Portal & Ally Shadow Boss Portals)
  for (const pt of session.voidPortals) {
    const r = pt.radius * 1.3;
    if (pt.x + r < minCamX || pt.x - r > maxCamX || pt.y + r < minCamY || pt.y - r > maxCamY) continue;
    ctx.save();
    ctx.translate(pt.x, pt.y);
    const pulse = 1 + Math.sin((pt.phase || 0) * 2) * 0.1;
    const pCol = pt.color || '#cc5de8';
    ctx.fillStyle = pt.kind === 'ally' ? 'rgba(255, 30, 60, 0.25)' : 'rgba(130, 40, 210, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 0, pt.radius * pulse, pt.radius * 1.25 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pCol;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.ellipse(0, 0, pt.radius * 0.72, pt.radius * 0.92, pt.angle || 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#09060d';
    ctx.beginPath();
    ctx.ellipse(0, 0, pt.radius * 0.48, pt.radius * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 1.5 Abyss Sovereign Black Ground Corruption Trail
  if (session.darkTrailMarks.length > 0) {
    for (const dm of session.darkTrailMarks) {
      if (dm.x + dm.radius < minCamX || dm.x - dm.radius > maxCamX || dm.y + dm.radius < minCamY || dm.y - dm.radius > maxCamY) continue;
      const ratio = Math.max(0, dm.life / dm.maxLife);
      ctx.globalAlpha = ratio * 0.85;
      ctx.fillStyle = '#09080c';
      ctx.beginPath();
      ctx.ellipse(dm.x, dm.y, dm.radius, dm.radius * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = ratio * 0.35;
      ctx.fillStyle = '#b4122a';
      ctx.beginPath();
      ctx.ellipse(dm.x, dm.y, dm.radius * 0.45, dm.radius * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Paladin Consecration Aura
  const consLv = p.skills.pal_consecration || 0;
  if (consLv > 0) {
    const rad = Math.round((92 + consLv * 14) * p.starAoeMult);
    ctx.save();
    ctx.fillStyle = 'rgba(255, 212, 59, 0.14)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 212, 59, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad, session.elapsed * 0.9, session.elapsed * 0.9 + Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 2. Ground Hazard Zones
  for (const hz of session.hazardZones) {
    if (hz.x + hz.radius < minCamX || hz.x - hz.radius > maxCamX || hz.y + hz.radius < minCamY || hz.y - hz.radius > maxCamY) continue;
    ctx.save();
    const alpha = Math.min(0.65, (hz.life / hz.maxLife) * 0.7);
    if (hz.kind === 'boss_meteor_warn' || hz.kind === 'boss_bomb_warn' || hz.kind === 'boss_lightning_warn') {
      const pct = Math.max(0, Math.min(1, 1 - hz.life / Math.max(0.01, hz.maxLife)));
      const strokeC = hz.kind === 'boss_lightning_warn' ? '#ffe066' : '#ff4d4f';
      const fillC = hz.kind === 'boss_lightning_warn' ? 'rgba(255, 224, 102, 0.28)' : 'rgba(255, 70, 30, 0.24)';
      ctx.fillStyle = fillC;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = strokeC;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = hz.kind === 'boss_lightning_warn' ? 'rgba(255, 243, 191, 0.45)' : 'rgba(255, 77, 79, 0.42)';
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, Math.max(0, hz.radius * pct), 0, Math.PI * 2);
      ctx.fill();
    } else if (hz.kind === 'player_abyss_pool') {
      ctx.fillStyle = `rgba(20, 8, 22, ${Math.min(0.75, alpha + 0.15)})`;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 42, 75, ${Math.min(0.85, alpha + 0.2)})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else if (hz.kind === 'player_singularity') {
      ctx.fillStyle = `rgba(34, 184, 207, ${alpha * 0.45})`;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = hz.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius * 0.55, session.elapsed * 4, session.elapsed * 4 + Math.PI * 1.4);
      ctx.stroke();
    } else if (hz.kind === 'player_holy') {
      ctx.fillStyle = `rgba(255, 212, 59, ${alpha * 0.35})`;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else if (hz.kind === 'player_poison_mist') {
      ctx.fillStyle = `rgba(56, 217, 169, ${alpha * 0.36})`;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(105, 219, 124, ${alpha * 0.65})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (hz.kind === 'player_frost_mist') {
      ctx.fillStyle = `rgba(165, 243, 252, ${alpha * 0.35})`;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(116, 192, 252, ${alpha * 0.65})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (hz.kind === 'player_frost_trap') {
      ctx.fillStyle = 'rgba(116, 192, 252, 0.25)';
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#74c0fc';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#e7f5ff';
      ctx.fillRect(hz.x - 4, hz.y - 4, 8, 8);
    } else if (hz.kind === 'boss_fire_wall') {
      ctx.fillStyle = `rgba(255, 107, 0, ${alpha * 0.7})`;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (hz.kind === 'boss_black_hole') {
      ctx.fillStyle = `rgba(30, 10, 45, ${Math.min(0.85, alpha + 0.3)})`;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#da77f2';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius * 0.65, session.elapsed * 5, session.elapsed * 5 + Math.PI * 1.5);
      ctx.stroke();
    } else if (hz.kind === 'boss_heal_circle') {
      ctx.fillStyle = `rgba(64, 192, 87, ${alpha * 0.4})`;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b2f2bb';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else if (hz.kind === 'boss_acid_pool') {
      ctx.fillStyle = `rgba(43, 138, 62, ${alpha * 0.65})`;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8ce99a';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#d8f5a2';
      ctx.fillRect(hz.x - 8, hz.y - 4, 5, 5);
      ctx.fillRect(hz.x + 5, hz.y + 5, 4, 4);
    } else if (hz.kind === 'player_acid_pool') {
      ctx.fillStyle = `rgba(64, 192, 87, ${alpha * 0.52})`;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a9e34b';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#d8f5a2';
      ctx.fillRect(hz.x - 6, hz.y - 3, 4, 4);
      ctx.fillRect(hz.x + 4, hz.y + 4, 3, 3);
    } else if (hz.kind === 'player_chrono_field') {
      ctx.fillStyle = `rgba(116, 192, 252, ${alpha * 0.26})`;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#74c0fc';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(hz.x, hz.y);
      ctx.lineTo(hz.x + Math.cos(session.elapsed * 2.5) * hz.radius * 0.65, hz.y + Math.sin(session.elapsed * 2.5) * hz.radius * 0.65);
      ctx.stroke();
    } else {
      ctx.fillStyle = `rgba(232, 89, 12, ${alpha * 0.55})`;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 212, 59, ${alpha * 0.45})`;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2.5 Erupting Underground Spike Walls & Unbreakable Earth Stone Walls
  for (const sp of session.spikeWalls) {
    if (sp.x < minCamX || sp.x > maxCamX || sp.y < minCamY || sp.y > maxCamY) continue;
    drawSpikeWall(ctx, sp, session.elapsed);
  }
  for (const ew of session.earthWalls) {
    if (ew.x + 80 < minCamX || ew.x - 80 > maxCamX || ew.y + 80 < minCamY || ew.y - 80 > maxCamY) continue;
    drawEarthWall(ctx, ew, session.elapsed);
  }
  for (const ts of session.tentacleStrikes) {
    drawTentacleStrike(ctx, ts, session.elapsed);
  }

  // 3. EXP Orbs (Batched multi-pass draw for high FPS + emerald glow)
  _visExpOrbsX.length = 0;
  _visExpOrbsY.length = 0;
  for (let oi = 0; oi < session.expOrbs.length; oi++) {
    const orb = session.expOrbs[oi];
    if (orb.x < minCamX || orb.x > maxCamX || orb.y < minCamY || orb.y > maxCamY) continue;
    _visExpOrbsX.push(orb.x);
    _visExpOrbsY.push(orb.y);
  }
  const visExpN = _visExpOrbsX.length;
  if (visExpN > 0) {
    ctx.fillStyle = 'rgba(56, 217, 169, 0.24)';
    for (let oi = 0; oi < visExpN; oi++) {
      ctx.fillRect(_visExpOrbsX[oi] - 7, _visExpOrbsY[oi] - 7, 14, 14);
    }
    ctx.fillStyle = '#0b0d0c';
    for (let oi = 0; oi < visExpN; oi++) {
      ctx.fillRect(_visExpOrbsX[oi] - 5, _visExpOrbsY[oi] - 5, 10, 10);
    }
    ctx.fillStyle = '#38d9a9';
    for (let oi = 0; oi < visExpN; oi++) {
      ctx.fillRect(_visExpOrbsX[oi] - 4, _visExpOrbsY[oi] - 4, 8, 8);
    }
    ctx.fillStyle = '#e6fcf5';
    for (let oi = 0; oi < visExpN; oi++) {
      ctx.fillRect(_visExpOrbsX[oi] - 2, _visExpOrbsY[oi] - 2, 3, 3);
    }
  }

  // 4. Road Pickups (with bouncing drop arc, shrinking ground shadow, pop-in scale & glowing aura rings)
  for (const pk of session.roadPickups) {
    if (pk.x < minCamX || pk.x > maxCamX || pk.y < minCamY || pk.y > maxCamY) continue;
    const zLift = pk.z || 0;
    const bob = Math.sin(pk.bobPhase) * 4.2 - zLift;
    const age = pk.spawnAge ?? 1;
    const popScale = age < 0.28 ? 0.55 + 0.62 * Math.sin((age / 0.28) * Math.PI * 0.75) : 1;
    const drawY = pk.y - zLift;
    const isHighlightedLoot =
      pk.type === 'coin_drop' ||
      pk.type === 'coin_jackpot' ||
      pk.type === 'skull_bone' ||
      pk.type === 'armor_fragment' ||
      pk.type === 'boss_armor' ||
      pk.type === 'diamond_gem';

    if (isHighlightedLoot) {
      const shadowScale = Math.max(0.42, 1 - (zLift + Math.max(0, -Math.sin(pk.bobPhase) * 4)) * 0.016);
      const pulse = 0.5 + 0.5 * Math.sin(pk.bobPhase * 1.3);
      const [ac1, ac2] = getPickupPalette(pk.type);
      ctx.save();
      // Dynamic ground shadow shrinking as pickup floats upward
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.beginPath();
      ctx.ellipse(pk.x, pk.y + 8, (pk.type === 'coin_jackpot' ? 15 : 10) * shadowScale, 4.5 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
      // Soft radial aura ring (zero shadowBlur!)
      ctx.strokeStyle = ac1;
      ctx.globalAlpha = 0.22 + pulse * 0.28;
      ctx.lineWidth = pk.type === 'coin_jackpot' ? 2.4 : 1.7;
      ctx.beginPath();
      ctx.arc(pk.x, drawY + Math.sin(pk.bobPhase) * 4.2, (pk.type === 'coin_jackpot' ? 18 : 13) + pulse * 4, 0, Math.PI * 2);
      ctx.stroke();
      // Crisp twinkling star glint
      if (pulse > 0.72) {
        const gSize = (pulse - 0.72) * 18;
        ctx.globalAlpha = (pulse - 0.72) * 3.1;
        ctx.fillStyle = ac2;
        const gx = pk.x + (pk.type === 'coin_jackpot' ? 8 : 6);
        const gy = drawY + Math.sin(pk.bobPhase) * 4.2 - 8;
        ctx.fillRect(gx - gSize * 0.5, gy - 0.8, gSize, 1.6);
        ctx.fillRect(gx - 0.8, gy - gSize * 0.5, 1.6, gSize);
      }
      ctx.restore();
    }

    if (pk.type === 'skull_bone') {
      ctx.save();
      if (popScale !== 1) {
        ctx.translate(pk.x, drawY);
        ctx.scale(popScale, popScale);
        drawSkullPickup(ctx, 0, 0, pk.bobPhase);
      } else {
        drawSkullPickup(ctx, pk.x, drawY, pk.bobPhase);
      }
      ctx.restore();
    } else if (pk.type === 'diamond_gem') {
      ctx.save();
      if (popScale !== 1) {
        ctx.translate(pk.x, drawY);
        ctx.scale(popScale, popScale);
        drawDiamondPickup(ctx, 0, 0, pk.bobPhase);
      } else {
        drawDiamondPickup(ctx, pk.x, drawY, pk.bobPhase);
      }
      ctx.restore();
    } else if (pk.type === 'gacha_key') {
      drawGachaKeyPickup(ctx, pk.x, drawY, pk.bobPhase);
    } else if (pk.type === 'armor_fragment') {
      ctx.save();
      if (popScale !== 1) {
        ctx.translate(pk.x, drawY);
        ctx.scale(popScale, popScale);
        drawArmorFragmentPickup(ctx, 0, 0, pk.bobPhase);
      } else {
        drawArmorFragmentPickup(ctx, pk.x, drawY, pk.bobPhase);
      }
      ctx.restore();
    } else if (pk.type === 'boss_armor') {
      ctx.save();
      if (popScale !== 1) {
        ctx.translate(pk.x, drawY);
        ctx.scale(popScale, popScale);
        drawBossArmorPickup(ctx, 0, 0, pk.bobPhase, pk.armorId || 'demon_plate');
      } else {
        drawBossArmorPickup(ctx, pk.x, drawY, pk.bobPhase, pk.armorId || 'demon_plate');
      }
      ctx.restore();
    } else if (pk.type === 'coin_drop') {
      ctx.save();
      ctx.translate(pk.x, pk.y + bob);
      const spinX = Math.max(0.45, Math.abs(Math.cos(pk.bobPhase * 0.7)));
      ctx.scale(popScale * spinX, popScale);
      ctx.fillStyle = '#0b0d0c';
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff9db';
      ctx.fillRect(-2, -4, 3, 7);
      ctx.restore();
    } else if (pk.type === 'coin_jackpot') {
      ctx.save();
      ctx.translate(pk.x, pk.y + bob);
      ctx.scale(popScale, popScale);
      ctx.fillStyle = 'rgba(255, 212, 59, 0.25)';
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      for (let c = -1; c <= 1; c++) {
        ctx.fillStyle = '#0b0d0c';
        ctx.beginPath();
        ctx.arc(c * 6, c === 0 ? -3 : 2, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = c === 0 ? '#ffe066' : '#f59f00';
        ctx.beginPath();
        ctx.arc(c * 6, c === 0 ? -3 : 2, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1, -7, 2, 4);
      ctx.restore();
    } else if (pk.type === 'god_chest') {
      ctx.save();
      const pulse = 1 + Math.sin(session.elapsed * 6) * 0.14;
      // Radiant golden beam from sky (cached gradient)
      ctx.save();
      ctx.translate(pk.x, pk.y);
      ctx.fillStyle = getCachedGodChestBeamGrad(ctx);
      ctx.fillRect(-18, -140, 36, 150);
      ctx.restore();
      // Halo ring
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(pk.x, pk.y + bob, 24 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      // Ornate God Chest body
      ctx.fillStyle = '#5f3dc4';
      ctx.fillRect(pk.x - 15, pk.y - 12 + bob, 30, 22);
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 3;
      ctx.strokeRect(pk.x - 15, pk.y - 12 + bob, 30, 22);
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(pk.x - 15, pk.y - 14 + bob, 30, 6);
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(pk.x - 4, pk.y - 5 + bob, 8, 8);
      ctx.font = 'bold 9px monospace';
      ctx.fillStyle = '#ffe066';
      ctx.textAlign = 'center';
      ctx.fillText('RƯƠNG THẦN', pk.x, pk.y - 20 + bob);
      ctx.restore();
    } else if (pk.type === 'heal_kit') {
      ctx.fillStyle = '#f8f9fa';
      ctx.fillRect(pk.x - 10, pk.y - 9 + bob, 20, 18);
      ctx.strokeStyle = '#111412';
      ctx.lineWidth = 2;
      ctx.strokeRect(pk.x - 10, pk.y - 9 + bob, 20, 18);
      ctx.fillStyle = '#e03131';
      ctx.fillRect(pk.x - 2, pk.y - 5 + bob, 4, 10);
      ctx.fillRect(pk.x - 5, pk.y - 2 + bob, 10, 4);
    } else {
      ctx.fillStyle = pk.type === 'boss_chest' ? '#fab005' : '#74c0fc';
      ctx.fillRect(pk.x - 11, pk.y - 10 + bob, 22, 17);
      ctx.strokeStyle = '#111412';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(pk.x - 11, pk.y - 10 + bob, 22, 17);
      ctx.fillStyle = '#fff3bf';
      ctx.fillRect(pk.x - 3, pk.y - 4 + bob, 6, 5);
    }
  }

  // 4.6 Destructible Crates, Explosive Barrels, Crystals & Golden Treasure Chests
  if (session.destructibles && session.destructibles.length > 0) {
    for (const dp of session.destructibles) {
      if (dp.x + 36 < minCamX || dp.x - 36 > maxCamX || dp.y + 36 < minCamY || dp.y - 36 > maxCamY) continue;
      ctx.save();
      const bob = dp.kind === 'crystal' || dp.kind === 'treasure_chest' ? Math.sin(dp.phase) * 3 : 0;
      const shake = dp.hitFlash > 0 ? (Math.random() - 0.5) * 4 : 0;
      ctx.translate(Math.round(dp.x + shake), Math.round(dp.y + bob));
      // Soft ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.ellipse(0, 14 - bob * 0.5, dp.radius * 0.9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      if (dp.kind === 'treasure_chest') {
        ctx.fillStyle = 'rgba(255, 212, 59, 0.22)';
        ctx.beginPath();
        ctx.arc(0, 0, 26 + Math.sin(dp.phase * 2) * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = dp.hitFlash > 0 ? '#ffffff' : '#8d5524';
        ctx.strokeStyle = '#ffd43b';
        ctx.lineWidth = 2.5;
        ctx.fillRect(-16, -12, 32, 24);
        ctx.strokeRect(-16, -12, 32, 24);
        ctx.fillStyle = '#fab005';
        ctx.fillRect(-16, -2, 32, 5);
        ctx.fillStyle = '#fff3bf';
        ctx.fillRect(-4, -5, 8, 9);
      } else if (dp.kind === 'barrel') {
        ctx.fillStyle = dp.hitFlash > 0 ? '#ffffff' : '#c92a2a';
        ctx.strokeStyle = '#212529';
        ctx.lineWidth = 2;
        ctx.fillRect(-12, -14, 24, 28);
        ctx.strokeRect(-12, -14, 24, 28);
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(-12, -3, 24, 6);
        ctx.fillStyle = '#111';
        ctx.fillRect(-3, -2, 6, 4);
      } else if (dp.kind === 'crystal') {
        const traitCol = BIOME_ENEMY_TRAIT_META[dp.biomeId]?.color || '#74c0fc';
        ctx.fillStyle = dp.hitFlash > 0 ? '#ffffff' : traitCol;
        ctx.strokeStyle = '#e7f5ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.lineTo(12, -2);
        ctx.lineTo(7, 14);
        ctx.lineTo(-7, 14);
        ctx.lineTo(-12, -2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = dp.hitFlash > 0 ? '#ffffff' : '#a47148';
        ctx.strokeStyle = '#3d2412';
        ctx.lineWidth = 2;
        ctx.fillRect(-14, -14, 28, 28);
        ctx.strokeRect(-14, -14, 28, 28);
        ctx.beginPath();
        ctx.moveTo(-14, -14);
        ctx.lineTo(14, 14);
        ctx.moveTo(14, -14);
        ctx.lineTo(-14, 14);
        ctx.strokeStyle = '#6f4518';
        ctx.stroke();
      }
      if (dp.hp < dp.maxHp) {
        const r = Math.max(0, dp.hp / dp.maxHp);
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillRect(-14, -22, 28, 4);
        ctx.fillStyle = dp.kind === 'treasure_chest' ? '#ffd43b' : '#51cf66';
        ctx.fillRect(-14, -22, Math.round(28 * r), 4);
      }
      ctx.restore();
    }
  }

  // 4.8 Boss Attack Ground Telegraph Zones (Clear expanding warning lines & circles!)
  if (sCfg.showBossTelegraphs !== false && session.bossTelegraphs && session.bossTelegraphs.length > 0) {
    for (const tz of session.bossTelegraphs) {
      const prog = Math.max(0, Math.min(1, 1 - tz.timer / Math.max(0.05, tz.maxTimer)));
      ctx.save();
      if (tz.kind === 'line') {
        ctx.translate(tz.x, tz.y);
        ctx.rotate(tz.angle);
        ctx.fillStyle = `${tz.color}28`;
        ctx.fillRect(0, -tz.width / 2, tz.length, tz.width);
        ctx.fillStyle = `${tz.color}66`;
        ctx.fillRect(0, (-tz.width * prog) / 2, tz.length, tz.width * prog);
        ctx.strokeStyle = tz.color;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([12, 8]);
        ctx.strokeRect(0, -tz.width / 2, tz.length, tz.width);
        ctx.setLineDash([]);
      } else {
        ctx.translate(tz.x, tz.y);
        ctx.fillStyle = `${tz.color}24`;
        ctx.beginPath();
        ctx.arc(0, 0, tz.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `${tz.color}55`;
        ctx.beginPath();
        ctx.arc(0, 0, tz.radius * prog, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = tz.color;
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, tz.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        if (tz.label) {
          ctx.fillStyle = '#fff5f5';
          ctx.font = 'bold 12px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(tz.label, 0, -tz.radius - 6);
        }
      }
      ctx.restore();
    }
  }

  // 5. Monsters & Bosses (with Biome-Specific Armor Outfit, Trait Aura & Viewport Culling!)
  for (const e of session.enemies) {
    if (e.x < minCamX || e.x > maxCamX || e.y < minCamY || e.y > maxCamY) continue;
    if (e.biomeFlavor && !e.isBoss) {
      const trait = BIOME_ENEMY_TRAIT_META[e.biomeFlavor];
      if (trait) {
        ctx.save();
        ctx.strokeStyle = trait.auraColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(e.x, e.y + e.radius * 0.55, e.radius * 0.85, e.radius * 0.36, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    drawEnemySprite(ctx, e, session.elapsed, session.biomeId);

    // Boss Reflective Shield Ring (Mirror cyan/magenta energy barrier!)
    if (e.isBoss && (e.bossReflectShieldTimer || 0) > 0) {
      ctx.save();
      ctx.translate(e.x, e.y);
      const rR = e.radius + 22;
      const rot = session.elapsed * 2.8;
      ctx.rotate(rot);
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 4;
      ctx.fillStyle = 'rgba(34, 211, 238, 0.14)';
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        const px = Math.cos(a) * rR;
        const py = Math.sin(a) * rR;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.rotate(-rot * 2);
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, rR + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      ctx.save();
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f5d0fe';
      ctx.fillText('🪞 PHẢN ĐÒN', e.x, e.y - e.radius - 28);
      ctx.restore();
    }

    // Boss Rare Charged Energy-Orb Suction & Giant Laser Beam!
    if (e.isBoss && (e.bossChargeLaserTimer || 0) > 0) {
      const lang = e.bossLaserAngle || 0;
      const chargeMax = e.bossChargeLaserMax || 2.25;
      const prog = Math.max(0, Math.min(1, 1 - (e.bossChargeLaserTimer || 0) / chargeMax));
      const orbX = e.x + Math.cos(lang) * (e.radius + 36);
      const orbY = e.y + Math.sin(lang) * (e.radius + 36);
      const orbR = e.bossChargeOrbRadius || (10 + prog * 44);
      ctx.save();
      // Locking warning line
      ctx.translate(orbX, orbY);
      ctx.rotate(lang);
      const locked = prog >= 0.66;
      ctx.fillStyle = locked ? `rgba(255, 42, 75, ${0.14 + Math.sin(session.elapsed * 32) * 0.08})` : 'rgba(0, 240, 255, 0.1)';
      ctx.fillRect(0, -32, 1200, 64);
      ctx.strokeStyle = locked ? '#ff2a4b' : '#00f0ff';
      ctx.lineWidth = locked ? 3 : 2;
      ctx.setLineDash([18, 10]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(1200, 0);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      // Energy Orb & suction rings
      ctx.save();
      ctx.translate(orbX, orbY);
      for (let ring = 0; ring < 3; ring++) {
        const rr = orbR + ((session.elapsed * -90 + ring * 28) % 64 + 64) % 64;
        ctx.strokeStyle = ring % 2 === 0 ? `rgba(0, 240, 255, ${0.55 - rr / 180})` : `rgba(232, 121, 249, ${0.5 - rr / 180})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, rr, 0, Math.PI * 2);
        ctx.stroke();
      }
      const orbGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, orbR * 1.45);
      orbGrad.addColorStop(0, '#ffffff');
      orbGrad.addColorStop(0.35, '#00f0ff');
      orbGrad.addColorStop(0.75, '#a855f7');
      orbGrad.addColorStop(1, 'rgba(255, 42, 75, 0)');
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(0, 0, orbR * 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, orbR * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (e.isBoss && (e.bossFireLaserTimer || 0) > 0) {
      const lang = e.bossLaserAngle || 0;
      const fireMax = e.bossFireLaserMax || 1.45;
      const rem = (e.bossFireLaserTimer || 0) / fireMax;
      const beamScale = rem > 0.15 ? 1 : rem / 0.15;
      const orbX = e.x + Math.cos(lang) * (e.radius + 32);
      const orbY = e.y + Math.sin(lang) * (e.radius + 32);
      const pulse = 1 + Math.sin(session.elapsed * 48) * 0.1;
      const outerW = 86 * beamScale * pulse;
      const midW = 54 * beamScale * pulse;
      const coreW = 24 * beamScale;
      ctx.save();
      ctx.translate(orbX, orbY);
      ctx.rotate(lang);
      ctx.fillStyle = 'rgba(168, 85, 247, 0.32)';
      ctx.fillRect(0, -outerW / 2, 1280, outerW);
      ctx.fillStyle = 'rgba(0, 240, 255, 0.78)';
      ctx.fillRect(0, -midW / 2, 1280, midW);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, -coreW / 2, 1280, coreW);
      // Muzzle blast orb
      const mg = ctx.createRadialGradient(0, 0, 8, 0, 0, 62 * beamScale);
      mg.addColorStop(0, '#ffffff');
      mg.addColorStop(0.5, '#00f0ff');
      mg.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(0, 0, 62 * beamScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // 5.5 Ally Shadow Boss Summons
  for (const sb of session.shadowBossSummons) {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 42, 75, 0.22)';
    ctx.beginPath();
    ctx.arc(sb.x, sb.y, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#69db7c';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    drawEnemySprite(
      ctx,
      {
        id: sb.id,
        x: sb.x,
        y: sb.y,
        facingX: sb.facingX >= 0 ? 1 : -1,
        radius: 28,
        hp: 100,
        maxHp: 100,
        speed: 0,
        dmg: 0,
        isBoss: true,
        bossName: 'ĐỒNG MINH',
        bossVariant: sb.variant,
        isBrute: true,
        archetype: 'boss',
        skillCd: 99,
        telegraphTimer: 0,
        telegraphMax: 1,
        expVal: 0,
        hitFlash: 0,
        animPhase: session.elapsed * 7,
        poisonTimer: 0,
        poisonDps: 0,
        stunTimer: 0,
        slowTimer: 0,
      },
      session.elapsed,
      session.biomeId
    );
    ctx.restore();
  }

  // 5.6 Controllable Ally Mini-Skull Minions ([O])
  for (const sk of session.allySkulls || []) {
    if (sk.x < minCamX || sk.x > maxCamX || sk.y < minCamY || sk.y > maxCamY) continue;
    const bob = Math.sin(sk.phase) * 3;
    const cmdCol =
      session.skullCommandMode === 'guard'
        ? '#63e6be'
        : session.skullCommandMode === 'hunt'
        ? '#ff4d6d'
        : '#ffd43b';
    ctx.save();
    ctx.fillStyle = 'rgba(8, 10, 14, 0.32)';
    ctx.beginPath();
    ctx.ellipse(sk.x, sk.y + 12, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(sk.x, sk.y + bob);
    // Ground aura ring
    ctx.strokeStyle = cmdCol;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // Mini Skull silhouette
    if (sk.facingX < 0) ctx.scale(-1, 1);
    ctx.fillStyle = sk.variant === 'crimson_skull' ? '#ffe3e3' : sk.variant === 'void_bat' ? '#d0bfff' : '#f1f3f5';
    ctx.strokeStyle = '#0b0d0c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -2, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Horns / bat ears
    ctx.fillStyle = sk.variant === 'void_bat' ? '#9c36b5' : cmdCol;
    ctx.beginPath();
    ctx.moveTo(-6, -7);
    ctx.lineTo(-9, -13);
    ctx.lineTo(-2, -9);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6, -7);
    ctx.lineTo(9, -13);
    ctx.lineTo(2, -9);
    ctx.fill();
    // Jaw
    const jawDrop = sk.biteTimer > 0 ? 3 : 0;
    ctx.fillStyle = '#dee2e6';
    ctx.fillRect(-5, 3 + jawDrop, 10, 4);
    ctx.strokeRect(-5, 3 + jawDrop, 10, 4);
    // Glowing eyes
    ctx.fillStyle = cmdCol;
    ctx.fillRect(-4, -4, 3, 3);
    ctx.fillRect(2, -4, 3, 3);
    ctx.restore();
  }

  // 6. Companions
  for (const chick of session.cuteChicks) {
    const flap = Math.sin(chick.wingPhase) * 4;
    ctx.save();
    ctx.translate(chick.x, chick.y);
    ctx.fillStyle = 'rgba(8, 10, 14, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 13, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    if (chick.facingX < 0) ctx.scale(-1, 1);
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#111412';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#111412';
    ctx.fillRect(3, -4, 3, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(4, -4, 1, 1);
    ctx.fillStyle = '#ff8787';
    ctx.fillRect(1, 1, 3, 2);
    ctx.fillStyle = '#ff922b';
    ctx.beginPath();
    ctx.moveTo(10, -2);
    ctx.lineTo(15, 0);
    ctx.lineTo(10, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    ctx.ellipse(-2, 1 + flap * 0.4, 6, 4, -0.3 + flap * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (chick.fanActiveTimer > 0) {
      ctx.strokeStyle = 'rgba(255, 222, 235, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(2, 26 + (0.3 - Math.min(0.3, chick.fanActiveTimer)) * 90), -0.7, 0.7);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const hk of session.hawks) {
    const flap = Math.sin(hk.wingPhase) * 5;
    ctx.save();
    ctx.translate(hk.x, hk.y);
    ctx.fillStyle = 'rgba(8, 10, 14, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 15, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    if (hk.facingX < 0) ctx.scale(-1, 1);
    ctx.fillStyle = '#7c4d25';
    ctx.strokeStyle = '#0b0d0c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -3 + flap);
    ctx.lineTo(0, -8);
    ctx.lineTo(11, 0);
    ctx.lineTo(0, 7);
    ctx.lineTo(-10, 5 - flap * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(9, -2, 5, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(3, -3, 3, 2);
    ctx.restore();
  }

  for (const sc of session.shadowClones) {
    ctx.save();
    ctx.globalAlpha = 0.72;
    drawHeroSprite(
      ctx,
      'thief',
      sc.x,
      sc.y - 6,
      2.15,
      0,
      sc.facingX,
      false,
      session.elapsed,
      2,
      sc.facingX < 0 ? 'left' : 'right',
      false,
      false,
      'none',
      0,
      persist.equippedSkins?.thief || 'default',
      persist.equippedHeroArmorPieces
    );
    ctx.restore();
  }

  for (const dragon of session.fireDragons) {
    const flap = Math.sin(dragon.wingPhase) * 6;
    ctx.save();
    ctx.translate(dragon.x, dragon.y);
    if (dragon.facingX < 0) ctx.scale(-1, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#c92a2a';
    ctx.strokeStyle = '#0b0d0c';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.lineTo(-18, -16 + flap);
    ctx.lineTo(-12, 4 + flap * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(4, -2);
    ctx.lineTo(20, -16 + flap);
    ctx.lineTo(14, 4 + flap * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ff4d4f';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(4, -8, 3, 5);
    ctx.fillRect(-2, -8, 3, 5);
    ctx.fillStyle = '#c92a2a';
    ctx.beginPath();
    ctx.arc(6, -2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(8, -4, 3, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(9, -4, 1, 1);

    ctx.fillStyle = '#ff922b';
    ctx.fillRect(-13, -2, 6, 4);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(-15, -1, 3, 2);
    ctx.restore();
  }

  // 7. Shockwaves & Afterimages
  for (const sw of session.shockwaves) {
    if (sw.x + sw.radius < minCamX || sw.x - sw.radius > maxCamX || sw.y + sw.radius < minCamY || sw.y - sw.radius > maxCamY) continue;
    const swRatio = Math.max(0, sw.life / Math.max(0.01, sw.maxLife));
    const swLw = sw.lineWidth || 3;
    const swR = Math.max(0, sw.radius);
    ctx.save();
    ctx.strokeStyle = sw.color;
    ctx.globalAlpha = swRatio;
    ctx.lineWidth = swLw;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, swR, 0, Math.PI * 2);
    ctx.stroke();
    if (swLw >= 5) {
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = swRatio * 0.52;
      ctx.lineWidth = Math.max(1.5, swLw * 0.32);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const img of session.dashAfterimages) {
    ctx.save();
    ctx.globalAlpha = img.alpha;
    drawHeroSprite(
      ctx,
      img.heroId,
      img.x,
      img.y - 9,
      2.38,
      0,
      img.facingX,
      true,
      session.elapsed,
      heroStars,
      img.facingX < 0 ? 'left' : 'right',
      false,
      false,
      persist.equippedArmorId || 'none',
      persist.forgedHeroes?.[img.heroId] || 0,
      persist.equippedSkins?.[img.heroId] || 'default',
      persist.equippedHeroArmorPieces
    );
    ctx.restore();
  }

  // 8. Player Vehicle + Hero (with Star Evolution!) + Mounted Gun + Levitate-Light-Shake-Explode Death + Active Buffs
  const bob = Math.sin(p.walkPhase) * 1.5;
  if (session.deathBurstDone) {
    // Hố cháy xém dưới mặt đất & Bia Mộ đá hình chữ nhật đầu bo tròn khắc chữ RIP!
    ctx.save();
    ctx.fillStyle = 'rgba(18, 16, 16, 0.78)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 10, 34, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 107, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 10, 17, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    if (session.dyingTimer > 0.85) {
      const flashAlpha = Math.min(0.9, (session.dyingTimer - 0.85) / 0.27);
      ctx.globalAlpha = flashAlpha;
      ctx.fillStyle = '#fff9db';
      ctx.beginPath();
      ctx.arc(p.x, p.y - 56, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    if (session.deathTombstone) {
      drawTombstone(
        ctx,
        session.deathTombstone.x,
        session.deathTombstone.y,
        session.deathTombstone.dropY,
        session.deathTombstone.landed,
        session.deathTombstone.crackSeed
      );
    }
  } else {
    const isDying = session.dyingTimer > 0;
    const isAerial = !isDying && (p.aerialFlightTimer || 0) > 0;
    const ascendProg = isDying ? Math.min(1, (2.55 - session.dyingTimer) / 0.83) : 0;
    const easeLift = 1 - Math.pow(1 - ascendProg, 2.2);
    const aerialLift = isAerial ? 52 + Math.sin(session.elapsed * 5.2) * 6 : 0;
    const liftY = isDying ? easeLift * 56 : aerialLift;
    const isViolentShake = isDying && session.dyingTimer <= 1.72;
    const shakeProg = isViolentShake ? Math.min(1, (1.72 - session.dyingTimer) / 0.6) : 0;
    const shakeAmp = isViolentShake ? 5.5 + shakeProg * 8.5 : isDying ? 1.5 : 0;
    const jx = isDying ? Math.sin(session.elapsed * 105) * shakeAmp : 0;
    const jy = isDying ? Math.cos(session.elapsed * 130) * shakeAmp * 0.75 : 0;

    if (!isDying && !isAerial) {
      // Crisp grounded vehicle/hero contact shadow for visual depth
      ctx.fillStyle = 'rgba(6, 8, 12, 0.42)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 18, 30, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (isAerial) {
      // Ground shadow & Song Kiếm Hợp Bích Ascension Seal underneath the soaring hero
      ctx.save();
      ctx.fillStyle = 'rgba(8, 10, 14, 0.45)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 18, 30, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 18, 42, 16, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (isDying) {
      // Bóng dưới đất thu nhỏ khi nhân vật & xe bay lên + vòng ấn ký ánh sáng
      const shadowScale = Math.max(0.35, 1 - easeLift * 0.6);
      ctx.save();
      ctx.fillStyle = 'rgba(8, 10, 9, 0.45)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 14, 28 * shadowScale, 11 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Vòng ánh sáng thăng thiên dưới mặt đất
      ctx.strokeStyle = isViolentShake ? '#ff8787' : '#ffe066';
      ctx.globalAlpha = 0.55 + Math.sin(session.elapsed * 18) * 0.25;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 12, 34, 14, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Cột Ánh Sáng Rực Rỡ chiếu thẳng từ trời xuống bọc lấy nhân vật & xe!
      const beamAlpha = 0.24 + easeLift * 0.28 + Math.sin(session.elapsed * 20) * 0.08;
      ctx.globalAlpha = Math.min(0.65, beamAlpha);
      ctx.fillStyle = '#fff9db';
      const beamHalfW = 30 + easeLift * 14;
      ctx.fillRect(p.x - beamHalfW, p.y - 340, beamHalfW * 2, 360);

      // Lõi tia sáng trắng giữa cột
      ctx.globalAlpha = 0.22 + easeLift * 0.28;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(p.x - 10, p.y - 340, 20, 360);
      ctx.restore();
    }

    if (isDying || isAerial || (p.immortalSpikeShieldTimer || 0) > 0 || p.invulnTimer <= 0 || p.shieldTimer > 0 || Math.floor(p.invulnTimer * 18) % 2 === 0) {
      ctx.save();
      if (isDying) {
        ctx.translate(jx, jy - liftY);
        const auraR = 34 + easeLift * 8 + shakeProg * 8;
        ctx.strokeStyle = isViolentShake
          ? Math.floor(session.elapsed * 26) % 2 === 0
            ? '#ffffff'
            : '#ff3b3b'
          : '#fff3bf';
        ctx.globalAlpha = isViolentShake ? 0.22 + shakeProg * 0.34 : 0.22 + easeLift * 0.24;
        ctx.fillStyle = isViolentShake ? '#ff4632' : '#fff3bf';
        ctx.lineWidth = isViolentShake ? 3.5 : 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, auraR, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.stroke();
      } else if (isAerial) {
        ctx.translate(0, -liftY);
        // Radiant Song Kiếm Hợp Bích Wings & Twin Combined Sky Swords
        ctx.save();
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(p.x + side * 12, p.y - 8);
          ctx.rotate(side * (0.28 + Math.sin(session.elapsed * 9) * 0.14));
          ctx.fillStyle = side === -1 ? 'rgba(255, 30, 60, 0.72)' : 'rgba(255, 212, 59, 0.78)';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(side * 44, -22);
          ctx.lineTo(side * 34, 6);
          ctx.lineTo(side * 16, 12);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.restore();
        }
        // Two giant Song Kiếm Hợp Bích blades orbiting overhead
        for (let k = 0; k < 2; k++) {
          const ka = session.elapsed * 4.5 + k * Math.PI;
          const kx = p.x + Math.cos(ka) * 52;
          const ky = p.y - 6 + Math.sin(ka) * 28;
          ctx.save();
          ctx.translate(kx, ky);
          ctx.rotate(ka + Math.PI / 2);
          ctx.fillStyle = k === 0 ? '#ffe066' : '#ff2a4b';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(0, -24);
          ctx.lineTo(6, 4);
          ctx.lineTo(2, 4);
          ctx.lineTo(2, 14);
          ctx.lineTo(-2, 14);
          ctx.lineTo(-2, 4);
          ctx.lineTo(-6, 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }
      // Abyss Sovereign Permanent Orbiting Dark Shadow Circle
      if (session.heroId === 'abyss_sovereign' && !isDying) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 30, 60, 0.72)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 96, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(18, 8, 24, 0.88)';
        ctx.lineWidth = 7;
        ctx.setLineDash([16, 10]);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 88, session.elapsed * 2.2, session.elapsed * 2.2 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        for (let orb = 0; orb < 4; orb++) {
          const oa = session.elapsed * 3.4 + (orb * Math.PI * 2) / 4;
          const ox = p.x + Math.cos(oa) * 94;
          const oy = p.y + Math.sin(oa) * 94;
          ctx.fillStyle = '#09060d';
          ctx.beginPath();
          ctx.arc(ox, oy, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ff1e3c';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Hiệu ứng Hào quang Trận pháp Tộc Hệ dưới gầm xe / nhân vật (Ground Layer)
      if (!isDying) {
        drawHeroClassAuraEffects(
          ctx,
          session.heroId,
          p.x,
          p.y + 4,
          1.85,
          session.elapsed,
          true,
          'ground',
          heroStars,
          getHeroSkinById(persist.equippedSkins?.[session.heroId] || 'default'),
          session.valkyrieForm || 'solar'
        );
      }

      // 10★ Vòng Tròn Kỳ Bí xoay quanh bản thân
      if (p.hasMysticCircle && !isDying) {
        drawMysticCircle(ctx, p.x, p.y, 112 * p.starAoeMult, session.mysticCircleAngle, session.elapsed);
      }

      // 10★ Vòng Tròn Gai Hộ Thân xoay quanh nhân vật
      const spikeRingLv = p.skills.u10_spike_ring_fortress || 0;
      if (spikeRingLv > 0 && !isDying) {
        const haloR = (108 + spikeRingLv * 8) * p.starAoeMult;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 212, 59, 0.55)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
        ctx.stroke();
        const spikes = 16;
        for (let si = 0; si < spikes; si++) {
          const sa = session.elapsed * 2.1 + (si * Math.PI * 2) / spikes;
          const sx = p.x + Math.cos(sa) * haloR;
          const sy = p.y + Math.sin(sa) * haloR;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(sa + Math.PI / 2);
          ctx.fillStyle = si % 2 === 0 ? '#f59f00' : '#ff4d4f';
          ctx.strokeStyle = '#111412';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, -14);
          ctx.lineTo(5, 4);
          ctx.lineTo(-5, 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fff3bf';
          ctx.beginPath();
          ctx.moveTo(0, -12);
          ctx.lineTo(2, -1);
          ctx.lineTo(-2, -1);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      const vehStars = persist.vehicleStars?.[persist.equippedVehicleId] || 0;
      const vehSkinId = persist.equippedVehicleSkins?.[persist.equippedVehicleId] || 'default';
      const rawMountedId = persist.mountedGunId || persist.equippedGunId;
      const mountedId = rawMountedId && rawMountedId !== 'none' && !!persist.unlockedGuns?.[rawMountedId] ? rawMountedId : null;
      const gunStars = mountedId ? persist.gunStars?.[mountedId] || 0 : 0;
      const gunForgeLv = mountedId ? persist.forgedGuns?.[mountedId] || 0 : 0;
      const gunSkinId = mountedId ? persist.equippedGunSkins?.[mountedId] || 'default' : 'default';
      const secGunId =
        persist.secondaryGunId && persist.secondaryGunId !== 'none' && !!persist.unlockedGuns?.[persist.secondaryGunId]
          ? persist.secondaryGunId
          : null;
      const secGunStars = secGunId ? persist.gunStars?.[secGunId] || 0 : 0;
      const secGunForgeLv = secGunId ? persist.forgedGuns?.[secGunId] || 0 : 0;
      const secGunSkinId = secGunId ? persist.equippedGunSkins?.[secGunId] || 'default' : 'default';
      const vehForgeLv = persist.forgedVehicles?.[persist.equippedVehicleId] || 0;
      const heroForgeLv = persist.forgedHeroes?.[session.heroId] || 0;
      const heroSkinId = persist.equippedSkins?.[session.heroId] || 'default';
      const armorId = persist.equippedArmorId || 'none';
      const shieldId = persist.equippedShieldId || 'none';
      const shieldForgeLv = shieldId !== 'none' ? persist.forgedShields?.[shieldId] || 0 : 0;
      const shieldSkinId = shieldId !== 'none' ? persist.equippedShieldSkins?.[shieldId] || 'default' : 'default';
      const facingDir = p.facingDir || (p.facingX < 0 ? 'left' : 'right');
      const darkWings =
        session.heroId === 'abyss_sovereign' &&
        !!(persist.darkCosmetics?.shadowWingsUnlocked && persist.darkCosmetics?.shadowWingsEnabled);
      const darkAura =
        session.heroId === 'abyss_sovereign' &&
        !!(persist.darkCosmetics?.darkAuraUnlocked && persist.darkCosmetics?.darkAuraEnabled);

      const drawActiveStanceWeapon = () => {
        if (p.weaponMode === 'sword') {
          const meleeId = getEquippedMeleeId(persist);
          const meleeSkinId = meleeId !== 'hero_blade' ? persist.equippedGunSkins?.[meleeId] || 'default' : 'default';
          const swingProg = p.swordSlashTimer > 0 ? p.swordSlashTimer / 0.22 : 0;
          const swingOffset = swingProg > 0 ? (0.5 - swingProg) * 2.2 : Math.sin(session.elapsed * 4) * 0.1;
          ctx.save();
          const anchorX = p.x + Math.cos(p.aimAngle) * 12;
          const anchorY = p.y - 4 + bob * 0.4 + Math.sin(p.aimAngle) * 8;
          ctx.translate(anchorX, anchorY);
          ctx.rotate(p.aimAngle + swingOffset);
          if (meleeId === 'hero_blade') {
            drawHeldSwordSprite(ctx, session.heroId, 4, 0, 1.85, 0, session.elapsed, heroForgeLv);
          } else {
            drawGunSprite(ctx, meleeId, 4, 0, 1.8, 0, session.elapsed, persist.gunStars?.[meleeId] || 0, 0, meleeSkinId);
          }
          ctx.restore();
          if (swingProg > 0) {
            drawSwordSlashEffect(
              ctx,
              p.x,
              p.y,
              p.swordSlashAngle,
              (meleeId === 'shock_baton' ? 156 : 136) * p.starAoeMult,
              swingProg,
              session.heroId,
              heroForgeLv
            );
          }
          return;
        }
        if (p.weaponMode === 'shield' && shieldId !== 'none') {
          const anchorX = p.x + Math.cos(p.aimAngle) * 22;
          const anchorY = p.y - 4 + bob * 0.4 + Math.sin(p.aimAngle) * 16;
          drawShieldSprite(ctx, shieldId, anchorX, anchorY, 2.0, session.elapsed, shieldForgeLv, shieldSkinId);
          if (p.shieldBlockFlash > 0) {
            ctx.save();
            ctx.strokeStyle = shieldId === 'ass_dark' ? '#ff1e3c' : '#74c0fc';
            ctx.globalAlpha = p.shieldBlockFlash * 3;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 44, p.aimAngle - 1.2, p.aimAngle + 1.2);
            ctx.stroke();
            ctx.restore();
          }
          return;
        }
        // Gun stance (supports Dual Guns, Empty Hand & tactile recoil kick!)
        const perpX = -Math.sin(p.aimAngle);
        const perpY = Math.cos(p.aimAngle);
        const recoilKick = (session.gunRecoilTimer || 0) > 0 ? Math.min(1, (session.gunRecoilTimer || 0) / 0.088) * 5.2 : 0;
        const recoilX = -Math.cos(p.aimAngle) * recoilKick;
        const recoilY = -Math.sin(p.aimAngle) * recoilKick;
        if (secGunId) {
          ctx.save();
          ctx.translate(
            p.x + recoilX * 0.75 + Math.cos(p.aimAngle) * 9 - perpX * (mountedId ? 8 : 0),
            p.y - 5 + recoilY * 0.75 + bob * 0.4 + Math.sin(p.aimAngle) * 6 - perpY * (mountedId ? 6 : 0)
          );
          ctx.rotate(p.aimAngle);
          if (Math.cos(p.aimAngle) < 0) ctx.scale(1, -1);
          drawGunSprite(ctx, secGunId, 8, 0, 1.55, 0, session.elapsed, secGunStars, secGunForgeLv, secGunSkinId);
          ctx.restore();
        }
        if (mountedId) {
          ctx.save();
          const anchorX = p.x + recoilX + Math.cos(p.aimAngle) * 10 + (secGunId ? perpX * 8 : 0);
          const anchorY = p.y - 2 + recoilY + bob * 0.4 + Math.sin(p.aimAngle) * 6 + (secGunId ? perpY * 6 : 0);
          ctx.translate(anchorX, anchorY);
          ctx.rotate(p.aimAngle);
          if (Math.cos(p.aimAngle) < 0) ctx.scale(1, -1);
          drawGunSprite(ctx, mountedId, 8, 0, 1.72, 0, session.elapsed, gunStars, gunForgeLv, gunSkinId);
          ctx.restore();
        }
      };

      // Draw interactive slain enemy corpses on ground
      if (session.corpses && session.corpses.length > 0) {
        for (const c of session.corpses) {
          const cy = c.y + Math.sin(c.bobPhase || 0) * 2;
          ctx.save();
          ctx.globalAlpha = Math.min(1, c.life / 2);
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.fillRect(c.x - c.radius, c.y + 4, c.radius * 2, 6);
          ctx.fillStyle = c.color;
          ctx.strokeStyle = '#111412';
          ctx.lineWidth = 2;
          ctx.fillRect(c.x - c.radius * 0.85, cy - 5, c.radius * 1.7, 10);
          ctx.strokeRect(c.x - c.radius * 0.85, cy - 5, c.radius * 1.7, 10);
          // Pixel skull/bones marker
          ctx.fillStyle = '#f8f9fa';
          ctx.fillRect(c.x - 4, cy - 3, 8, 5);
          ctx.fillStyle = '#09090d';
          ctx.fillRect(c.x - 3, cy - 1, 2, 2);
          ctx.fillRect(c.x + 1, cy - 1, 2, 2);
          if (Math.hypot(c.x - p.x, c.y - p.y) <= 95 && !session.carriedCorpse) {
            ctx.fillStyle = '#ffe066';
            ctx.font = 'bold 10px "Press Start 2P", monospace';
            ctx.textAlign = 'center';
            ctx.fillText('[F]', c.x, cy - 10);
          }
          ctx.restore();
        }
      }

      const spawnDropOffsetY = session.spawnEntrance && !session.spawnEntrance.landed ? session.spawnEntrance.skyDropY : 0;
      const hideHeroPreDrop = !!(session.spawnEntrance && !session.spawnEntrance.flashFired);
      ctx.save();
      if (spawnDropOffsetY !== 0) {
        ctx.translate(0, spawnDropOffsetY);
      }

      // Draw equipped Wing behind the hero
      if (!hideHeroPreDrop && persist.equippedWingId && persist.equippedWingId !== 'none') {
        const wingY = session.vehicleDestroyed ? p.y - 6 + bob : p.y - 16 + bob;
        drawEquippedWingSprite(ctx, persist.equippedWingId, p.x, wingY, session.phase2Active ? 1.38 : 1.15, session.elapsed, p.facingX < 0 ? -1 : 1);
      }

      const phase2LiftY =
        session.phase2TransformTimer > 0
          ? session.phase2TransformTimer > 0.6
            ? ((1.55 - session.phase2TransformTimer) / 0.95) * 86
            : (session.phase2TransformTimer / 0.6) * 86
          : 0;
      const heroOffsetX = facingDir === 'left' || facingDir === 'right' ? -p.facingX * 2 : 0;
      const activeVehRender = getEquippedVehicleStats(persist);
      const isTankVeh = !!activeVehRender.veh.isTank;
      const onFootNow = !!session.vehicleDestroyed;
      const showVehNow = !hideHeroPreDrop && !onFootNow;
      const showHeroInVeh = !hideHeroPreDrop && (session.phase2Active || session.phase2TransformTimer > 0 || onFootNow || !isTankVeh || !!p.tankHatchOpen);
      const heroHatchY = (onFootNow ? p.y : isTankVeh ? p.y - 16 : p.y - 11) - phase2LiftY;
      const heroScaleMult = Math.max(1.0, Math.min(1.6, sCfg.heroScale || 1.28));
      const heroScale = (session.phase2Active ? 2.95 : session.phase2TransformTimer > 0 ? 2.82 : 2.42) * heroScaleMult;
      const vehScale = (isTankVeh ? 2.88 : 2.62) * (0.85 + heroScaleMult * 0.22);

      // Hybrid Vehicle-Weapon Dual-Color Underglow Aura & Orbiting Energy Sparks (zero shadowBlur!)
      const activeHybrid = getActiveVehicleWeaponFusion(persist);
      if (activeHybrid && showVehNow) {
        const pulse = 0.5 + 0.5 * Math.sin(session.elapsed * 5.2);
        const rx = isTankVeh ? 44 : 38;
        const ry = isTankVeh ? 24 : 20;
        ctx.save();
        ctx.translate(p.x, p.y + 10);
        // Outer soft dual-tone ground halo
        ctx.globalAlpha = 0.22 + pulse * 0.14;
        ctx.strokeStyle = activeHybrid.primaryColor;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx + pulse * 4, ry + pulse * 2.5, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Crisp rotating dual-arc ring
        const rotBase = session.elapsed * 2.4;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = activeHybrid.primaryColor;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, rotBase, rotBase + Math.PI * 0.78);
        ctx.stroke();
        ctx.strokeStyle = activeHybrid.secondaryColor;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, rotBase + Math.PI, rotBase + Math.PI * 1.78);
        ctx.stroke();

        // Orbiting hybrid energy motes
        for (let oi = 0; oi < 2; oi++) {
          const oa = rotBase * 1.35 + oi * Math.PI;
          const ox = Math.cos(oa) * (rx + 2);
          const oy = Math.sin(oa) * (ry + 1.5);
          ctx.globalAlpha = 0.4;
          ctx.fillStyle = oi === 0 ? activeHybrid.primaryColor : activeHybrid.secondaryColor;
          ctx.beginPath();
          ctx.arc(ox, oy, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 0.95;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(ox, oy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Dynamic Muzzle Ground-Glow Bounce on shot (fast alpha ellipse, zero shadowBlur)
      if ((session.gunRecoilTimer || 0) > 0 && p.weaponMode === 'gun' && !hideHeroPreDrop) {
        const gf = Math.min(1, (session.gunRecoilTimer || 0) / 0.088);
        const gx = p.x + Math.cos(p.aimAngle) * 34;
        const gy = p.y + 8 + Math.sin(p.aimAngle) * 20;
        ctx.save();
        ctx.globalAlpha = gf * 0.34;
        ctx.fillStyle = activeHybrid?.secondaryColor || session.gunReloadColor || '#ffd43b';
        ctx.beginPath();
        ctx.ellipse(gx, gy, 24 * gf + 10, 14 * gf + 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = gf * 0.5;
        ctx.fillStyle = '#fff9db';
        ctx.beginPath();
        ctx.ellipse(gx, gy, 10 * gf + 4, 6 * gf + 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (facingDir === 'up') {
        if (showHeroInVeh) {
          drawActiveStanceWeapon();
          drawHeroSprite(
            ctx,
            session.heroId,
            p.x,
            heroHatchY,
            heroScale,
            bob,
            p.facingX,
            !onFootNow,
            session.elapsed,
            heroStars,
            'up',
            darkWings,
            darkAura,
            armorId,
            heroForgeLv,
            heroSkinId,
            persist.equippedHeroArmorPieces,
            !!session.phase2Active,
            session.valkyrieForm || 'solar'
          );
        }
        if (showVehNow) {
          drawVehicleSprite(
            ctx,
            persist.equippedVehicleId,
            p.x,
            p.y + 8,
            vehScale,
            p.facingX,
            p.walkPhase,
            'up',
            vehStars,
            session.biomeId === 'ice',
            vehForgeLv,
            vehSkinId,
            p.aimAngle,
            !!p.tankHatchOpen
          );
        }
        if (showVehNow) {
          drawVehicleArmorPlatesOverlay(
            ctx,
            persist.equippedVehicleId,
            p.x,
            p.y + 8,
            vehScale,
            p.facingX,
            'up',
            session.vehiclePlatesHp,
            session.elapsed,
            vehSkinId
          );
          if (persist.vehicleAuxGunId && persist.vehicleAuxGunId !== 'none') {
            drawVehicleAuxTurret(
              ctx,
              persist.vehicleAuxGunId,
              p.x,
              p.y + 2,
              2.15,
              session.vehicleAuxAngle,
              session.elapsed
            );
          }
        }
      } else {
        if (showHeroInVeh) {
          drawHeroSprite(
            ctx,
            session.heroId,
            p.x + heroOffsetX,
            heroHatchY,
            heroScale,
            bob,
            p.facingX,
            !onFootNow,
            session.elapsed,
            heroStars,
            facingDir,
            darkWings,
            darkAura,
            armorId,
            heroForgeLv,
            heroSkinId,
            persist.equippedHeroArmorPieces,
            !!session.phase2Active,
            session.valkyrieForm || 'solar'
          );
        }
        if (showVehNow) {
          drawVehicleSprite(
            ctx,
            persist.equippedVehicleId,
            p.x,
            p.y + 8,
            vehScale,
            p.facingX,
            p.walkPhase,
            facingDir,
            vehStars,
            session.biomeId === 'ice',
            vehForgeLv,
            vehSkinId,
            p.aimAngle,
            !!p.tankHatchOpen
          );
        }
        if (showVehNow) {
          drawVehicleArmorPlatesOverlay(
            ctx,
            persist.equippedVehicleId,
            p.x,
            p.y + 8,
            vehScale,
            p.facingX,
            facingDir,
            session.vehiclePlatesHp,
            session.elapsed,
            vehSkinId
          );
          if (persist.vehicleAuxGunId && persist.vehicleAuxGunId !== 'none') {
            drawVehicleAuxTurret(
              ctx,
              persist.vehicleAuxGunId,
              p.x - p.facingX * 8,
              p.y + 1,
              2.15,
              session.vehicleAuxAngle,
              session.elapsed
            );
          }
        }
        if (showHeroInVeh) {
          drawActiveStanceWeapon();
        }
      }
      drawVehicleAttachmentsOverlay(
        ctx,
        p.x,
        p.y + 4,
        p.aimAngle,
        persist.equippedAttachments || {},
        session.attachmentAngle,
        session.elapsed
      );

      // Smooth World-Space Weapon Reload Progression Ring around Hero/Weapon
      if (p.weaponMode === 'gun' && !session.deathBurstDone) {
        const reloadRem = session.gunReloadTimer || 0;
        const reloadDur = Math.max(0.08, session.gunReloadDuration || 0.55);
        const flashRem = session.gunReloadFlashTimer || 0;
        const ringCenterX = p.x;
        const ringCenterY = (onFootNow ? p.y : heroHatchY) - 2;
        const ringColor = session.gunReloadColor || '#ffd43b';
        if (reloadRem > 0) {
          const prog = Math.max(0, Math.min(1, 1 - reloadRem / reloadDur));
          const r = 34;
          const startAng = -Math.PI / 2;
          const endAng = startAng + prog * Math.PI * 2;
          ctx.save();
          // Outer subtle aura track
          ctx.strokeStyle = 'rgba(8, 12, 16, 0.72)';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(ringCenterX, ringCenterY, r, 0, Math.PI * 2);
          ctx.stroke();

          // Soft ambient halo
          ctx.strokeStyle = ringColor;
          ctx.globalAlpha = 0.25;
          ctx.lineWidth = 7;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(ringCenterX, ringCenterY, r, startAng, endAng);
          ctx.stroke();

          // Crisp main progress arc
          ctx.globalAlpha = 0.96;
          ctx.strokeStyle = ringColor;
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(ringCenterX, ringCenterY, r, startAng, endAng);
          ctx.stroke();

          // Glowing leading spark tip (fast dual-circle halo, zero shadowBlur overhead)
          const tipX = ringCenterX + Math.cos(endAng) * r;
          const tipY = ringCenterY + Math.sin(endAng) * r;
          ctx.globalAlpha = 0.36;
          ctx.fillStyle = ringColor;
          ctx.beginPath();
          ctx.arc(tipX, tipY, 6.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 0.98;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(tipX, tipY, 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (flashRem > 0) {
          const fp = 1 - flashRem / 0.28;
          ctx.save();
          ctx.strokeStyle = '#fff9db';
          ctx.globalAlpha = (1 - fp) * 0.85;
          ctx.lineWidth = Math.max(1.2, (1 - fp) * 4.5);
          ctx.beginPath();
          ctx.arc(ringCenterX, ringCenterY, 34 + fp * 14, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
      const mountedSlotGuns = getVehicleGunSlots(persist);
      for (let sg = 0; sg < mountedSlotGuns.length; sg++) {
        const gId = mountedSlotGuns[sg];
        if (gId === 'none') continue;
        const ma = session.elapsed * 0.7 + (sg * Math.PI * 2) / mountedSlotGuns.length;
        const sx = p.x + Math.cos(ma) * 24;
        const sy = p.y + Math.sin(ma) * 14;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(p.aimAngle);
        if (Math.cos(p.aimAngle) < 0) ctx.scale(1, -1);
        drawGunSprite(
          ctx,
          gId as GunId,
          4,
          0,
          1.15,
          0,
          session.elapsed,
          persist.gunStars?.[gId as GunId] || 0,
          0,
          persist.equippedGunSkins?.[gId] || 'default'
        );
        ctx.restore();
      }

      // Visible hero arms carrying a slain corpse above head!
      if (session.carriedCorpse) {
        const liftY = heroHatchY - 26;
        ctx.save();
        ctx.fillStyle = '#ffe0bd';
        ctx.strokeStyle = '#111412';
        ctx.lineWidth = 2;
        // Left & right raised pixel arms
        ctx.fillRect(p.x - 16, liftY + 6, 6, 20);
        ctx.strokeRect(p.x - 16, liftY + 6, 6, 20);
        ctx.fillRect(p.x + 10, liftY + 6, 6, 20);
        ctx.strokeRect(p.x + 10, liftY + 6, 6, 20);
        // Carried corpse body
        ctx.fillStyle = session.carriedCorpse.color;
        ctx.fillRect(p.x - 15, liftY - 4, 30, 12);
        ctx.strokeRect(p.x - 15, liftY - 4, 30, 12);
        ctx.fillStyle = '#fff';
        ctx.fillRect(p.x - 5, liftY - 2, 10, 6);
        ctx.restore();
      }

      // Phase 2 aura & blinding flash beam during transformation
      if (session.phase2Active && !isDying) {
        const p2Meta = HERO_PHASE2_COSTS[session.heroId];
        ctx.save();
        ctx.strokeStyle = p2Meta.color;
        ctx.lineWidth = 4;
        ctx.globalAlpha = 0.8 + Math.sin(session.elapsed * 8) * 0.18;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 4, 46 + Math.sin(session.elapsed * 6) * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = session.heroId === 'abyss_sovereign' ? '#090203' : '#ffffff';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(p.x, p.y - 4, 54, session.elapsed * 3.2, session.elapsed * 3.2 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      if (session.phase2TransformTimer > 0) {
        const flashAlpha = session.phase2TransformTimer > 0.6 ? (1.55 - session.phase2TransformTimer) / 0.95 : session.phase2TransformTimer / 0.6;
        const glowY = heroHatchY - 8;
        ctx.save();
        ctx.fillStyle = `rgba(255,255,255,${Math.min(0.95, flashAlpha * 0.95)})`;
        ctx.fillRect(p.x - 86, glowY - 560, 172, 620);
        ctx.beginPath();
        ctx.arc(p.x, glowY, 68 + flashAlpha * 116, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = HERO_PHASE2_COSTS[session.heroId]?.color || '#ffd43b';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(p.x, glowY, 48 + flashAlpha * 88, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Hiệu ứng Cổ vật & Khí tượng bay quanh Nhân vật / Xe chiến đấu (Ambient Layer)
      if (!isDying) {
        drawHeroClassAuraEffects(
          ctx,
          session.heroId,
          p.x,
          p.y,
          1.85,
          session.elapsed,
          true,
          'ambient',
          heroStars,
          getHeroSkinById(persist.equippedSkins?.[session.heroId] || 'default'),
          session.valkyrieForm || 'solar'
        );
        // Awakened Weapons (preset + custom forged) orbital crest indicators around Hero
        const presetAw = session.awakenedWeapons || [];
        const customAw = session.customAwakenedWeapons || [];
        const totalAw = presetAw.length + customAw.length;
        if (totalAw > 0) {
          for (let wi = 0; wi < totalAw; wi++) {
            let c1 = '#ffd43b';
            let c2 = '#ffffff';
            let isCustom = false;
            if (wi < presetAw.length) {
              const fusion = getAwakenedFusionById(presetAw[wi]);
              if (!fusion) continue;
              c1 = fusion.color;
            } else {
              const cw = customAw[wi - presetAw.length];
              if (!cw) continue;
              c1 = cw.color;
              c2 = cw.colorB;
              isCustom = true;
            }
            const wa = session.elapsed * 2.4 + (wi * Math.PI * 2) / totalAw;
            const wx = p.x + Math.cos(wa) * 60;
            const wy = p.y - 12 + Math.sin(wa) * 34;
            ctx.save();
            ctx.translate(wx, wy);
            ctx.rotate(session.elapsed * 4.4 + wi);
            ctx.fillStyle = c1;
            ctx.strokeStyle = c2;
            ctx.lineWidth = isCustom ? 2.4 : 1.6;
            const sz = isCustom ? 9 : 7;
            ctx.beginPath();
            ctx.moveTo(0, -sz);
            ctx.lineTo(sz - 1, 0);
            ctx.lineTo(0, sz);
            ctx.lineTo(-(sz - 1), 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        }
      }
      ctx.restore(); // close spawnDropOffsetY save
      ctx.restore();
    }
  }

  // 8.2 Active Companion Pet (Mini-Vehicle or Flying Pet with equipped Gear!)
  if (session.pet && session.pet.alive) {
    const pet = session.pet;
    const petStats = getPetComputedStats(persist, pet.petId);
    // Subtle evolution aura ring for evolved pets (Lv.5+)
    if ((petStats.level || 1) >= 5) {
      ctx.save();
      const auraR = 24 + Math.sin(session.elapsed * 5) * 3;
      ctx.strokeStyle = petStats.evolution?.color || petStats.pet.glowColor;
      ctx.globalAlpha = (petStats.level || 1) >= 15 ? 0.65 : 0.42;
      ctx.lineWidth = (petStats.level || 1) >= 10 ? 2.5 : 1.6;
      ctx.beginPath();
      ctx.ellipse(pet.x, pet.y + 8, auraR, auraR * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    drawPetSprite(ctx, pet.petId, pet.x, pet.y, 2.0, session.elapsed, pet.facingX, {
      wingId: petStats.loadout.equippedWingId,
      shieldId: petStats.loadout.equippedShieldId,
      gunId: petStats.loadout.equippedGunId,
      secondaryGunId: petStats.loadout.secondaryGunId,
      armorId: petStats.loadout.equippedArmorId,
      aimAngle: pet.aimAngle,
      attAngle: pet.attAngle,
      activeAttachments: petStats.activeAttachments.map((a) => a.id),
      hitFlash: pet.hitFlash,
      shieldFlash: pet.shieldFlash,
      armorPiecesCount: petStats.piecesCount,
    });
    // Compact crisp HP bar + Lv tag above pet
    const hpRatio = Math.max(0, Math.min(1, pet.hp / Math.max(1, pet.maxHp)));
    const barW = 38;
    const barX = Math.round(pet.x - barW / 2);
    const barY = Math.round(pet.y - 26);
    ctx.fillStyle = 'rgba(0,0,0,0.78)';
    ctx.fillRect(barX - 1, barY - 1, barW + 2, 6);
    ctx.fillStyle = hpRatio > 0.45 ? petStats.pet.glowColor : '#ff4d4f';
    ctx.fillRect(barX, barY, Math.round(barW * hpRatio), 4);
    ctx.save();
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillText(`Lv.${petStats.level || 1}`, pet.x + 1, barY - 3);
    ctx.fillStyle = petStats.evolution?.color || '#ffe066';
    ctx.fillText(`Lv.${petStats.level || 1}`, pet.x, barY - 4);
    ctx.restore();
  }

  // 8.3 Unique Hero Spawn Entrance Sky Pillars & Rotating Halos
  if (session.spawnEntrance) {
    drawSpawnEntranceEffects(ctx, session.spawnEntrance, session.elapsed, true);
  }

  const activeLiftY = !session.deathBurstDone && session.dyingTimer <= 0 && (p.aerialFlightTimer || 0) > 0
    ? 52 + Math.sin(session.elapsed * 5.2) * 6
    : 0;

  if ((p.immortalSpikeShieldTimer || 0) > 0 && !session.deathBurstDone && session.dyingTimer <= 0) {
    const sy = p.y - activeLiftY;
    const orbR = 62 + Math.sin(session.elapsed * 6) * 2.5;
    const baseAng = p.immortalSpikeAngle || session.elapsed * 4.0;
    ctx.save();
    // Prestigious Obsidian-Violet Dark Orb Sphere (cached radial gradient)
    ctx.save();
    ctx.translate(p.x, sy);
    ctx.fillStyle = getCachedImmortalOrbGrad(ctx, orbR);
    ctx.beginPath();
    ctx.arc(0, 0, orbR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Outer Imperial Gold + Violet + Crimson Shield Rings
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, sy, orbR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 8]);
    ctx.beginPath();
    ctx.arc(p.x, sy, orbR - 7, baseAng, baseAng + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = '#ff1e3c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, sy, orbR - 14, -baseAng * 1.4, -baseAng * 1.4 + Math.PI * 1.65);
    ctx.stroke();

    // 16 Rotating Razor Dark-Steel & Crimson-Tipped Spikes around the Orb
    const totalSpikes = 16;
    for (let si = 0; si < totalSpikes; si++) {
      const sa = baseAng + (si * Math.PI * 2) / totalSpikes;
      const sx = p.x + Math.cos(sa) * orbR;
      const sySpike = sy + Math.sin(sa) * orbR;
      ctx.save();
      ctx.translate(sx, sySpike);
      ctx.rotate(sa + Math.PI / 2);
      ctx.fillStyle = si % 2 === 0 ? '#11071a' : '#2b091c';
      ctx.strokeStyle = si % 2 === 0 ? '#e9d5ff' : '#ffd43b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -21);
      ctx.lineTo(6.5, 4);
      ctx.lineTo(-6.5, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = si % 2 === 0 ? '#a855f7' : '#ff1e3c';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(2.6, -2);
      ctx.lineTo(-2.6, -2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 4 Orbiting Void Gem Nodes
    for (let g = 0; g < 4; g++) {
      const ga = -baseAng * 0.8 + (g * Math.PI) / 2;
      const gx = p.x + Math.cos(ga) * (orbR + 4);
      const gy = sy + Math.sin(ga) * (orbR + 4);
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.arc(gx, gy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#09060d';
      ctx.beginPath();
      ctx.arc(gx, gy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (p.shieldTimer > 0) {
    ctx.save();
    ctx.strokeStyle = '#ffd43b';
    ctx.fillStyle = 'rgba(255, 212, 59, 0.14)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y - activeLiftY, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (activeLiftY > 0) {
    ctx.save();
    ctx.translate(0, -activeLiftY);
  }

  if (p.dragonFireTimer > 0) {
    for (let d = 0; d < 6; d++) {
      const a = session.dragonOrbAngle + (d * Math.PI * 2) / 6;
      const ox = p.x + Math.cos(a) * 105;
      const oy = p.y + Math.sin(a) * 105;
      ctx.fillStyle = '#ff6b00';
      ctx.beginPath();
      ctx.arc(ox, oy, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3bf';
      ctx.beginPath();
      ctx.arc(ox, oy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (p.whirlwindTimer > 0) {
    for (let w = 0; w < 4; w++) {
      const a = session.elapsed * 12 + (w * Math.PI) / 2;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(a);
      ctx.fillStyle = '#ff6b6b';
      ctx.fillRect(30, -5, 62, 10);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(36, -2, 50, 4);
      ctx.restore();
    }
  }

  // Warrior Default Weapon: Spinning Steel Greatswords orbiting hero
  if (session.heroId === 'warrior' && !session.deathBurstDone && session.dyingTimer <= 0) {
    const defLv = p.skills.hero_default_weapon || 1;
    const defStar = p.skillStars.hero_default_weapon || 1;
    const swordCount = Math.min(6, 1 + Math.floor(defLv / 2) + (defStar >= 4 ? 1 : 0));
    const orbitR = 64 + defLv * 4;
    for (let sIdx = 0; sIdx < swordCount; sIdx++) {
      const a = session.defaultWeaponOrbitAngle + (sIdx * Math.PI * 2) / swordCount;
      const sx = p.x + Math.cos(a) * orbitR;
      const sy = p.y + Math.sin(a) * orbitR;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = '#090b0a';
      ctx.fillRect(-4.5, -17, 9, 30);
      ctx.fillStyle = defStar >= 3 ? '#fff3bf' : '#e9ecef';
      ctx.fillRect(-3, -15, 6, 22);
      ctx.fillStyle = '#ff6b6b';
      ctx.fillRect(-1, -13, 2, 16);
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(-7, 6, 14, 3.5);
      ctx.fillStyle = '#8d5524';
      ctx.fillRect(-2, 9.5, 4, 5);
      ctx.restore();
    }
  }

  const bladeCount = p.skills.orbit_blade || 0;
  if (bladeCount > 0) {
    for (let b = 0; b < bladeCount; b++) {
      const a = session.orbitAngle + (b * Math.PI * 2) / bladeCount;
      const bx = p.x + Math.cos(a) * 56;
      const by = p.y + Math.sin(a) * 56;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = '#74c0fc';
      ctx.fillRect(-3, -12, 6, 24);
      ctx.strokeStyle = '#111412';
      ctx.lineWidth = 2;
      ctx.strokeRect(-3, -12, 6, 24);
      ctx.restore();
    }
  }

  const orbLv = p.skills.wiz_arcane_orb || 0;
  if (orbLv > 0) {
    const orbCount = Math.min(6, orbLv + 1);
    for (let o = 0; o < orbCount; o++) {
      const a = session.arcaneOrbAngle + (o * Math.PI * 2) / orbCount;
      const ox = p.x + Math.cos(a) * 92;
      const oy = p.y + Math.sin(a) * 92;
      ctx.fillStyle = 'rgba(151, 117, 250, 0.42)';
      ctx.beginPath();
      ctx.arc(ox, oy, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e599f7';
      ctx.beginPath();
      ctx.arc(ox, oy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox - 2, oy - 2, 4, 4);
    }
  }

  const guardLv = p.skills.pal_guardian_angel || 0;
  if (guardLv > 0) {
    const shieldCount = Math.min(5, guardLv + 1);
    for (let sIdx = 0; sIdx < shieldCount; sIdx++) {
      const a = session.guardianAngle + (sIdx * Math.PI * 2) / shieldCount;
      const sx = p.x + Math.cos(a) * 68;
      const sy = p.y + Math.sin(a) * 68;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = '#ffd43b';
      ctx.strokeStyle = '#0b0d0c';
      ctx.lineWidth = 2;
      ctx.fillRect(-8, -6, 16, 12);
      ctx.strokeRect(-8, -6, 16, 12);
      ctx.fillStyle = '#fff9db';
      ctx.fillRect(-3, -4, 6, 8);
      ctx.restore();
    }
  }

  // Vòng Chùy Chiến Thần (Orbital Hammer Shield)
  const hammerShieldLv = p.skills.orbital_hammer_shield || 0;
  if (hammerShieldLv > 0 && !session.deathBurstDone && session.dyingTimer <= 0) {
    const starTier = p.skillStars.orbital_hammer_shield || 1;
    const hammerCount = Math.min(8, 2 + hammerShieldLv);
    const orbitR = 68 * p.starAoeMult;
    for (let h = 0; h < hammerCount; h++) {
      const a = session.orbitalHammerAngle + (h * Math.PI * 2) / hammerCount;
      const hx = p.x + Math.cos(a) * orbitR;
      const hy = p.y + Math.sin(a) * orbitR;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(a + Math.PI / 2 + session.elapsed * 6);
      ctx.fillStyle = '#8d5524';
      ctx.fillRect(-2.5, -11, 5, 22);
      ctx.fillStyle = '#0b0d0c';
      ctx.fillRect(-12, -14, 24, 12);
      ctx.fillStyle = starTier >= 4 ? '#ffd43b' : starTier >= 2 ? '#ffa94d' : '#ced4da';
      ctx.fillRect(-10, -12, 20, 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-6, -10, 12, 4);
      ctx.restore();
    }
  }

  // Vòng Khiên Lửa Thiêu Rụi (Flame Shield Barrier)
  const flameShieldLv = p.skills.flame_shield_barrier || 0;
  if (flameShieldLv > 0 && !session.deathBurstDone && session.dyingTimer <= 0) {
    const starTier = p.skillStars.flame_shield_barrier || 1;
    const barrierR = 76 * p.starAoeMult;
    ctx.save();
    ctx.strokeStyle = starTier >= 4 ? 'rgba(255, 146, 43, 0.85)' : 'rgba(255, 77, 79, 0.75)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, barrierR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 212, 59, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, barrierR - 4, 0, Math.PI * 2);
    ctx.stroke();

    for (let f = 0; f < 8; f++) {
      const fa = session.elapsed * 4.2 + (f * Math.PI * 2) / 8;
      const fx = p.x + Math.cos(fa) * barrierR;
      const fy = p.y + Math.sin(fa) * barrierR;
      ctx.fillStyle = f % 2 === 0 ? '#ff6b6b' : '#ffd43b';
      ctx.fillRect(fx - 3, fy - 3, 6, 6);
    }
    ctx.restore();
  }

  // Orbiting War Maces & Abyss Crimson Scythes (from 5★+ & Abyss skills)
  const orbitMaceTotal =
    (p.skills.s5_orbit_mace_storm || 0) +
    (p.skills.s5_iron_chain_flail || 0) +
    (p.skills.s5_war_mace_halo || 0) +
    (p.skills.s5_valkyrie_maces || 0) +
    (p.skills.ab_shadow_scythes || 0);
  if (orbitMaceTotal > 0 && !session.deathBurstDone && session.dyingTimer <= 0) {
    const maceCount = Math.min(12, 3 + Math.floor(orbitMaceTotal / 2));
    const orbitR = 96 * p.starAoeMult;
    const isAbyssScythe = (p.skills.ab_shadow_scythes || 0) > 0 || session.heroId === 'abyss_sovereign';
    for (let m = 0; m < maceCount; m++) {
      const a = session.maceOrbitAngle + (m * Math.PI * 2) / maceCount;
      const mx = p.x + Math.cos(a) * orbitR;
      const my = p.y + Math.sin(a) * orbitR;
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(a + session.elapsed * 7);
      if (isAbyssScythe) {
        ctx.fillStyle = '#090b0a';
        ctx.beginPath();
        ctx.arc(0, 0, 14, -1.2, 1.2);
        ctx.lineWidth = 7;
        ctx.strokeStyle = '#ff1e3c';
        ctx.stroke();
        ctx.fillStyle = '#9c36b5';
        ctx.fillRect(-3, -3, 6, 6);
      } else {
        ctx.fillStyle = '#495057';
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffd43b';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-3, -14, 6, 4);
        ctx.fillRect(-3, 10, 6, 4);
      }
      ctx.restore();
    }
  }

  // Render Orbiting Inferno Ring (Vòng Cầu Lửa Hộ Thân)
  const infRingLv = p.skills.s_inferno_ring || 0;
  if (infRingLv > 0 && !session.deathBurstDone && session.dyingTimer <= 0) {
    const orbCount = Math.min(8, 3 + Math.floor(infRingLv / 2));
    const ringR = 84 * p.starAoeMult;
    for (let i = 0; i < orbCount; i++) {
      const a = session.infernoRingAngle + (i * Math.PI * 2) / orbCount;
      const fx = p.x + Math.cos(a) * ringR;
      const fy = p.y + Math.sin(a) * ringR;
      ctx.fillStyle = '#ff4d4f';
      ctx.beginPath();
      ctx.arc(fx, fy, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.arc(fx, fy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Render Orbiting Combat Satellite (Vệ Tinh Pháo Hạm)
  if ((p.skills.s_orbital_satellite || 0) > 0 && !session.deathBurstDone && session.dyingTimer <= 0) {
    const sx = p.x + Math.cos(session.satelliteAngle) * 42;
    const sy = p.y + Math.sin(session.satelliteAngle) * 42 - 22;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.fillStyle = '#22b8cf';
    ctx.strokeStyle = '#090b0a';
    ctx.lineWidth = 2;
    ctx.fillRect(-10, -3, 20, 6);
    ctx.strokeRect(-10, -3, 20, 6);
    ctx.fillStyle = '#e7f5ff';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-2, -2, 4, 4);
    ctx.restore();
  }

  // Render Mounted 10★ Arsenal Weapons & Hardware on Player!
  if (!session.deathBurstDone && session.dyingTimer <= 0) {
    if ((p.skills.w10_twin_vulcan_turret || 0) > 0 || (p.skills.w10_shoulder_missile_pod || 0) > 0) {
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(p.x + side * 20, p.y - 10);
        ctx.fillStyle = '#495057';
        ctx.strokeStyle = '#0b0d0c';
        ctx.lineWidth = 1.8;
        ctx.fillRect(-5, -6, 10, 12);
        ctx.strokeRect(-5, -6, 10, 12);
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(-3, -4, 6, 4);
        ctx.restore();
      }
    }
    if ((p.skills.w10_dorsal_railgun || 0) > 0 || (p.skills.w10_hyper_sniper_rig || 0) > 0) {
      ctx.save();
      ctx.translate(p.x, p.y - 18);
      ctx.rotate(p.aimAngle);
      ctx.fillStyle = '#00f0ff';
      ctx.strokeStyle = '#0b0d0c';
      ctx.lineWidth = 1.5;
      ctx.fillRect(-6, -3, 26, 6);
      ctx.strokeRect(-6, -3, 26, 6);
      ctx.restore();
    }
    if ((p.skills.w10_prism_laser_crown || 0) > 0 || (p.skills.w10_omega_arsenal_link || 0) > 0) {
      ctx.save();
      ctx.strokeStyle = (p.skills.w10_omega_arsenal_link || 0) > 0 ? '#ffe066' : '#66d9e8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 26, 14, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if ((p.skills.w10_gatling_halo || 0) > 0) {
      for (let g = 0; g < 8; g++) {
        const ga = session.elapsed * 2.5 + (g * Math.PI * 2) / 8;
        const gx = p.x + Math.cos(ga) * 44;
        const gy = p.y + Math.sin(ga) * 44;
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(ga);
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(-5, -3, 12, 6);
        ctx.fillStyle = '#0b0d0c';
        ctx.fillRect(4, -2, 6, 4);
        ctx.restore();
      }
    }
    if ((p.skills.w10_abyss_reaper_array || 0) > 0) {
      const reaperR = 114 * p.starAoeMult;
      for (let r = 0; r < 6; r++) {
        const a = session.elapsed * 5.2 + (r * Math.PI * 2) / 6;
        const rx = p.x + Math.cos(a) * reaperR;
        const ry = p.y + Math.sin(a) * reaperR;
        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(a + session.elapsed * 8);
        ctx.strokeStyle = '#ff1e3c';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(0, 0, 15, -1.25, 1.25);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 13, -1.0, 1.0);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  if (activeLiftY > 0) {
    ctx.restore();
  }

  // 9. Projectiles (with Star-Tiered Glow Halos & Trails & Viewport Culling!)
  for (const pr of session.projectiles) {
    if (pr.x < minCamX || pr.x > maxCamX || pr.y < minCamY || pr.y > maxCamY) continue;
    const starTier = pr.starTier || 0;
    const pvx = pr.vx || 0;
    const pvy = pr.vy || 0;
    const pSpd = Math.hypot(pvx, pvy);

    // Continuous velocity-aligned tapered bullet trail (zero extra particle budget)
    if (pSpd > 60 && pr.projKind !== 'hammer' && pr.projKind !== 'bomb') {
      const pAng = Math.atan2(pvy, pvx);
      const baseLen =
        pr.projKind === 'sniper_piercer'
          ? 76
          : pr.projKind === 'rail_beam' || pr.projKind === 'laser_bullet'
            ? 64
            : pr.projKind === 'silver_piercer' || pr.projKind === 'homing_rocket'
              ? 48
              : pr.projKind === 'phoenix_flame' || pr.projKind === 'fire_breath' || pr.projKind === 'nuke' || pr.projKind === 'abyss_orb'
                ? 42
                : pr.projKind === 'arrow' || pr.projKind === 'kunai' || pr.projKind === 'cryo_shard'
                  ? 34
                  : pr.projKind === 'crescent_slash' || pr.projKind === 'crimson_slash' || pr.projKind === 'wind_gust'
                    ? 26
                    : 22;
      const trailLen = Math.min(92, baseLen * (0.72 + Math.min(0.65, pSpd / 850)) + starTier * 7 + (pr.isCrit ? 10 : 0));
      const trailW = Math.max(2.2, pr.radius * (pr.projKind === 'laser_bullet' || pr.projKind === 'rail_beam' || pr.projKind === 'sniper_piercer' ? 1.15 : 0.86));
      const trailOuter = pr.glowColor || pr.color || '#ffe066';
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(pAng);
      // Soft outer halo ribbon
      ctx.globalAlpha = pr.isCrit ? 0.34 : 0.24;
      ctx.fillStyle = trailOuter;
      ctx.beginPath();
      ctx.moveTo(2, -trailW * 1.15);
      ctx.lineTo(-trailLen, 0);
      ctx.lineTo(2, trailW * 1.15);
      ctx.closePath();
      ctx.fill();
      // Mid bright tapered streak
      ctx.globalAlpha = pr.isCrit ? 0.68 : 0.52;
      ctx.fillStyle = pr.color || trailOuter;
      ctx.beginPath();
      ctx.moveTo(2, -trailW * 0.62);
      ctx.lineTo(-trailLen * 0.72, 0);
      ctx.lineTo(2, trailW * 0.62);
      ctx.closePath();
      ctx.fill();
      // Hot white inner tracer line
      ctx.globalAlpha = pr.isCrit ? 0.9 : 0.72;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(2, -Math.max(1, trailW * 0.26));
      ctx.lineTo(-trailLen * 0.42, 0);
      ctx.lineTo(2, Math.max(1, trailW * 0.26));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(pr.x, pr.y);
    if (starTier >= 1 && pr.glowColor) {
      ctx.globalAlpha = starTier >= 3 ? 0.45 : starTier === 2 ? 0.34 : 0.24;
      ctx.fillStyle = pr.glowColor;
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius + starTier * 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    if (pr.projKind === 'hammer') {
      ctx.rotate(pr.spin || 0);
      ctx.fillStyle = '#8d5524';
      ctx.fillRect(-3, -12, 6, 24);
      ctx.fillStyle = '#ffa94d';
      ctx.fillRect(-10, -14, 20, 9);
      ctx.strokeStyle = '#111412';
      ctx.lineWidth = 2;
      ctx.strokeRect(-10, -14, 20, 9);
    } else if (pr.projKind === 'crescent_slash') {
      ctx.rotate(pr.angle || 0);
      ctx.strokeStyle = '#ff922b';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(-8, 0, pr.radius, -1.05, 1.05);
      ctx.stroke();
      ctx.strokeStyle = '#fff3bf';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-8, 0, pr.radius - 2, -0.9, 0.9);
      ctx.stroke();
    } else if (pr.projKind === 'wind_gust') {
      ctx.rotate(pr.angle || 0);
      ctx.strokeStyle = '#a9e34b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(-6, 0, pr.radius, -0.9, 0.9);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-10, 0, pr.radius * 0.7, -0.8, 0.8);
      ctx.stroke();
    } else if (pr.projKind === 'kunai' || pr.projKind === 'phantom_shuriken') {
      ctx.rotate(pr.projKind === 'phantom_shuriken' ? (pr.spin || 0) : pr.angle || 0);
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-7, -5);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-7, 5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#111412';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (pr.projKind === 'arrow') {
      ctx.rotate(pr.angle || 0);
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = pr.color;
      ctx.fillRect(-26, -1.5, 16, 3);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#d97706';
      ctx.fillRect(-13, -1.5, 22, 3);
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(6, -5);
      ctx.lineTo(6, 5);
      ctx.closePath();
      ctx.fill();
    } else if (pr.projKind === 'rail_beam') {
      ctx.rotate(pr.angle || 0);
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = pr.glowColor || '#3bc9db';
      ctx.fillRect(-38, -6.5, 56, 13);
      ctx.globalAlpha = 1;
      ctx.fillStyle = pr.glowColor || '#3bc9db';
      ctx.fillRect(-18, -4.5, 34, 9);
      ctx.fillStyle = pr.color || '#ffffff';
      ctx.fillRect(-13, -2, 26, 4);
    } else if (pr.projKind === 'homing_rocket') {
      ctx.rotate(pr.angle || 0);
      const flamePulse = 1 + Math.sin(session.elapsed * 42 + pr.x * 0.1) * 0.35;
      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath();
      ctx.moveTo(-10, -4.5);
      ctx.lineTo(-22 * flamePulse, 0);
      ctx.lineTo(-10, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.moveTo(-10, -2.5);
      ctx.lineTo(-17 * flamePulse, 0);
      ctx.lineTo(-10, 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pr.color || '#ff6b6b';
      ctx.fillRect(-10, -4, 16, 8);
      ctx.fillStyle = pr.glowColor || '#ffd43b';
      ctx.fillRect(-15, -3, 6, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(5, -2.5, 5, 5);
    } else if (pr.projKind === 'cryo_shard') {
      ctx.rotate(pr.angle || 0);
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = '#a5f3fc';
      ctx.fillRect(-22, -2, 16, 4);
      ctx.globalAlpha = 1;
      ctx.fillStyle = pr.glowColor || '#74c0fc';
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(0, -6);
      ctx.lineTo(-9, 0);
      ctx.lineTo(0, 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pr.color || '#ffffff';
      ctx.fillRect(-3, -1.5, 8, 3);
    } else if (pr.projKind === 'bomb') {
      ctx.fillStyle = '#212529';
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pr.color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(-2, -pr.radius - 4, 4, 4);
    } else if (pr.projKind === 'silver_piercer') {
      ctx.rotate(pr.angle || 0);
      ctx.globalAlpha = 0.32;
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(-28, -3.5, 18, 7);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(-14, -5, 24, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-8, -2, 16, 4);
    } else if (pr.projKind === 'laser_bullet') {
      ctx.rotate(pr.angle || 0);
      ctx.globalAlpha = 0.26;
      ctx.fillStyle = pr.glowColor || '#00f0ff';
      ctx.fillRect(-34, -6.5, 52, 13);
      ctx.globalAlpha = 1;
      ctx.fillStyle = pr.glowColor || '#00f0ff';
      ctx.fillRect(-18, -4.5, 36, 9);
      ctx.fillStyle = pr.color || '#ffffff';
      ctx.fillRect(-14, -2, 28, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(8, -1.5, 5, 3);
    } else if (pr.projKind === 'fire_breath') {
      ctx.rotate(pr.angle || 0);
      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.arc(2, 0, pr.radius * 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(1, -2, 4, 4);
    } else if (pr.projKind === 'nuke') {
      ctx.fillStyle = '#0b0d0c';
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius + 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#fff9db';
      ctx.fillRect(-4, -4, 8, 8);
    } else if (pr.projKind === 'crimson_slash') {
      ctx.rotate(pr.angle || 0);
      ctx.strokeStyle = '#09080c';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(-8, 0, pr.radius, -1.15, 1.15);
      ctx.stroke();
      ctx.strokeStyle = '#ff1e3c';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(-8, 0, pr.radius, -1.1, 1.1);
      ctx.stroke();
      ctx.strokeStyle = '#ffd8e4';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(-8, 0, pr.radius - 2, -0.9, 0.9);
      ctx.stroke();
    } else if (pr.projKind === 'abyss_orb') {
      ctx.fillStyle = 'rgba(156, 54, 181, 0.48)';
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius + 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0c0b10';
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff1e3c';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#ff2a4b';
      ctx.fillRect(-3, -3, 6, 6);
    } else if (pr.projKind === 'boomerang_scythe') {
      ctx.rotate(pr.spin || 0);
      ctx.strokeStyle = '#09080c';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, -1.4, 1.4);
      ctx.stroke();
      ctx.strokeStyle = '#e599f7';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, -1.35, 1.35);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-3, -3, 6, 6);
    } else if (pr.projKind === 'saw_disc') {
      ctx.rotate(pr.spin || 0);
      const r = pr.radius;
      // Outer serrated 10-tooth buzzsaw silhouette
      ctx.fillStyle = '#090b0a';
      ctx.beginPath();
      for (let t = 0; t < 10; t++) {
        const a0 = (t * Math.PI * 2) / 10;
        const aTip = a0 + 0.24;
        const aNext = ((t + 1) * Math.PI * 2) / 10;
        if (t === 0) ctx.moveTo(Math.cos(a0) * (r * 0.72), Math.sin(a0) * (r * 0.72));
        ctx.lineTo(Math.cos(aTip) * (r * 1.18), Math.sin(aTip) * (r * 1.18));
        ctx.lineTo(Math.cos(aNext) * (r * 0.72), Math.sin(aNext) * (r * 0.72));
      }
      ctx.closePath();
      ctx.fill();

      // Lit metallic serrated blade disc & fiery edge tips
      ctx.fillStyle = '#ff922b';
      ctx.beginPath();
      for (let t = 0; t < 10; t++) {
        const a0 = (t * Math.PI * 2) / 10;
        const aTip = a0 + 0.22;
        const aNext = ((t + 1) * Math.PI * 2) / 10;
        if (t === 0) ctx.moveTo(Math.cos(a0) * (r * 0.7), Math.sin(a0) * (r * 0.7));
        ctx.lineTo(Math.cos(aTip) * (r * 1.06), Math.sin(aTip) * (r * 1.06));
        ctx.lineTo(Math.cos(aNext) * (r * 0.7), Math.sin(aNext) * (r * 0.7));
      }
      ctx.closePath();
      ctx.fill();

      // Steel inner body & beveled flange ring
      ctx.fillStyle = '#adb5bd';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
      ctx.stroke();

      // Cooling vent slots & bolted arbor hub
      ctx.fillStyle = '#181a1c';
      for (let v = 0; v < 4; v++) {
        const va = (v * Math.PI) / 2;
        ctx.fillRect(Math.cos(va) * r * 0.36 - 1.5, Math.sin(va) * r * 0.36 - 1.5, 3, 3);
      }
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(3, r * 0.26), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111412';
      ctx.fillRect(-2, -2, 4, 4);
    } else if (pr.projKind === 'phoenix_flame') {
      ctx.rotate(pr.angle || 0);
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = '#ff922b';
      ctx.fillRect(-26, -5, 20, 10);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-10, -14);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-10, 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-4, -7);
      ctx.lineTo(-4, 7);
      ctx.closePath();
      ctx.fill();
    } else if (pr.projKind === 'sniper_piercer') {
      ctx.rotate(pr.angle || 0);
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(-44, -5.5, 68, 11);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(-24, -4, 48, 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-18, -2, 36, 4);
    } else {
      ctx.rotate(pr.angle || Math.atan2(pr.vy, pr.vx));
      if (starTier >= 2) {
        ctx.fillStyle = pr.glowColor || pr.color;
        ctx.fillRect(-pr.radius * 2.1, -pr.radius * 0.65, pr.radius * 2.4, pr.radius * 1.3);
      } else {
        ctx.globalAlpha = 0.26;
        ctx.fillStyle = pr.glowColor || pr.color;
        ctx.fillRect(-pr.radius * 2.1, -pr.radius * 0.45, pr.radius * 1.9, pr.radius * 0.9);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = starTier >= 3 ? '#ffd43b' : '#111412';
      ctx.lineWidth = starTier >= 2 ? 2 : 1.8;
      ctx.stroke();
      if (starTier >= 1) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(1, -1, Math.max(1.5, pr.radius * 0.38), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  for (const ep of session.enemyProjectiles) {
    if (ep.x < minCamX || ep.x > maxCamX || ep.y < minCamY || ep.y > maxCamY) continue;
    const epSpd = Math.hypot(ep.vx || 0, ep.vy || 0);
    if (
      epSpd > 50 &&
      ep.kind !== 'boulder' &&
      ep.kind !== 'hammer' &&
      ep.kind !== 'poison_potion' &&
      ep.kind !== 'shuriken'
    ) {
      const eAng = Math.atan2(ep.vy, ep.vx);
      const eLen =
        ep.kind === 'sniper_beam' || ep.kind === 'laser_10'
          ? 52
          : ep.kind === 'void_lance' || ep.kind === 'boss_flame' || ep.kind === 'boss_orb'
            ? 38
            : ep.kind === 'frost_shard' || ep.kind === 'frost_bolt' || ep.kind === 'arrow'
              ? 28
              : 20;
      const eW = Math.max(2, ep.radius * 0.8);
      const eColor =
        ep.kind === 'boss_flame'
          ? '#ff6b6b'
          : ep.kind === 'boss_orb'
            ? '#ff1e3c'
            : ep.kind === 'void_lance'
              ? '#cc5de8'
              : ep.kind === 'frost_shard' || ep.kind === 'frost_bolt'
                ? '#74c0fc'
                : ep.kind === 'venom_glob'
                  ? '#51cf66'
                  : ep.kind === 'arrow'
                    ? '#a9e34b'
                    : ep.color || '#ffd43b';
      ctx.save();
      ctx.translate(ep.x, ep.y);
      ctx.rotate(eAng);
      ctx.globalAlpha = 0.34;
      ctx.fillStyle = eColor;
      ctx.beginPath();
      ctx.moveTo(0, -eW * 1.1);
      ctx.lineTo(-eLen, 0);
      ctx.lineTo(0, eW * 1.1);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.65;
      ctx.fillStyle = '#fff3bf';
      ctx.beginPath();
      ctx.moveTo(0, -eW * 0.38);
      ctx.lineTo(-eLen * 0.48, 0);
      ctx.lineTo(0, eW * 0.38);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(ep.x, ep.y);
    if (ep.kind === 'blade_wave') {
      ctx.rotate(ep.angle || 0);
      ctx.beginPath();
      ctx.arc(0, 0, 12, -1.1, 1.1);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#e599f7';
      ctx.stroke();
    } else if (ep.kind === 'arrow') {
      ctx.rotate(ep.angle || 0);
      ctx.fillStyle = '#a9e34b';
      ctx.fillRect(-10, -2, 18, 4);
    } else if (ep.kind === 'frost_shard') {
      ctx.rotate(ep.angle || 0);
      ctx.fillStyle = '#74c0fc';
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-4, -5);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-4, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-2, -1.5, 6, 3);
    } else if (ep.kind === 'boulder') {
      ctx.rotate(ep.spin || 0);
      ctx.fillStyle = '#495057';
      ctx.fillRect(-8, -8, 16, 16);
      ctx.strokeStyle = '#0b0d0c';
      ctx.lineWidth = 2;
      ctx.strokeRect(-8, -8, 16, 16);
      ctx.fillStyle = '#ff922b';
      ctx.fillRect(-3, -3, 6, 6);
    } else if (ep.kind === 'hammer') {
      ctx.rotate(ep.spin || 0);
      ctx.fillStyle = '#8d5524';
      ctx.fillRect(-2, -9, 4, 18);
      ctx.fillStyle = '#ffa94d';
      ctx.fillRect(-8, -11, 16, 8);
      ctx.strokeStyle = '#0b0d0c';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-8, -11, 16, 8);
    } else if (ep.kind === 'venom_glob') {
      ctx.fillStyle = '#2f9e44';
      ctx.beginPath();
      ctx.arc(0, 0, ep.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b2f2bb';
      ctx.beginPath();
      ctx.arc(-2, -2, ep.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else if (ep.kind === 'boss_flame') {
      ctx.fillStyle = 'rgba(255, 77, 79, 0.45)';
      ctx.beginPath();
      ctx.arc(0, 0, ep.radius + 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ep.color || '#ff6b6b';
      ctx.beginPath();
      ctx.arc(0, 0, ep.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3bf';
      ctx.beginPath();
      ctx.arc(0, 0, ep.radius * 0.48, 0, Math.PI * 2);
      ctx.fill();
    } else if (ep.kind === 'shuriken') {
      ctx.rotate(session.elapsed * 16 + ep.x * 0.1);
      ctx.fillStyle = '#495057';
      ctx.fillRect(-6, -6, 12, 12);
      ctx.fillStyle = '#da77f2';
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(3, -2);
      ctx.lineTo(9, 0);
      ctx.lineTo(3, 2);
      ctx.lineTo(0, 9);
      ctx.lineTo(-3, 2);
      ctx.lineTo(-9, 0);
      ctx.lineTo(-3, -2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1.5, -1.5, 3, 3);
    } else if (ep.kind === 'laser_10') {
      ctx.rotate(ep.angle || 0);
      ctx.fillStyle = 'rgba(255, 212, 59, 0.4)';
      ctx.fillRect(-14, -5, 28, 10);
      ctx.fillStyle = ep.color || '#ffd43b';
      ctx.fillRect(-12, -3, 24, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-10, -1, 20, 2);
    } else if (ep.kind === 'chain_spark') {
      ctx.fillStyle = '#7950f2';
      ctx.beginPath();
      ctx.arc(0, 0, ep.radius + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e599f7';
      ctx.beginPath();
      ctx.arc(0, 0, ep.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, ep.radius * 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (ep.kind === 'boss_orb') {
      // Quả cầu kinh dị Boss với hào quang rực cháy & nhân mắt quỷ
      ctx.fillStyle = 'rgba(255, 30, 60, 0.34)';
      ctx.beginPath();
      ctx.arc(0, 0, ep.radius + 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ep.color || '#ff1e3c';
      ctx.beginPath();
      ctx.arc(0, 0, ep.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#09090b';
      ctx.fillRect(-2.5, -ep.radius * 0.55, 5, ep.radius * 1.1);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(-1.5, -2, 3, 4);
    } else if (ep.kind === 'void_lance') {
      ctx.rotate(ep.angle || 0);
      ctx.fillStyle = 'rgba(168, 85, 247, 0.38)';
      ctx.fillRect(-14, -5, 28, 10);
      ctx.fillStyle = ep.color || '#cc5de8';
      ctx.beginPath();
      ctx.moveTo(13, 0);
      ctx.lineTo(-8, -5);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-4, -1.2, 12, 2.4);
    } else if (ep.kind === 'mob_bullet') {
      ctx.rotate(ep.angle || 0);
      ctx.fillStyle = '#0b0d0c';
      ctx.fillRect(-8, -3.5, 16, 7);
      ctx.fillStyle = ep.color || '#ffd43b';
      ctx.fillRect(-6, -2.5, 12, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, -1.5, 4, 3);
    } else if (ep.kind === 'poison_potion') {
      ctx.rotate(ep.spin || 0);
      ctx.fillStyle = '#14331b';
      ctx.beginPath();
      ctx.arc(0, 2, ep.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#69db7c';
      ctx.beginPath();
      ctx.arc(0, 2, ep.radius - 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d8f5a2';
      ctx.fillRect(-3, -ep.radius - 2, 6, 4);
    } else if (ep.kind === 'sniper_beam') {
      ctx.rotate(ep.angle || 0);
      ctx.fillStyle = '#ff1e3c';
      ctx.fillRect(-16, -3, 32, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-12, -1.5, 24, 3);
    } else if (ep.kind === 'frost_bolt') {
      ctx.rotate(ep.angle || 0);
      ctx.fillStyle = '#339af0';
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-4, -5.5);
      ctx.lineTo(-9, 0);
      ctx.lineTo(-4, 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e7f5ff';
      ctx.fillRect(-3, -1.5, 9, 3);
    } else if (ep.kind === 'thunder_orb') {
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.arc(0, 0, ep.radius + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, ep.radius * 0.55, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = ep.color;
      ctx.beginPath();
      ctx.arc(0, 0, ep.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#111412';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  // 10. Laser Beams (3-layer plasma bloom), Smite Pillars (radiant aura + ground seal), Lightning, Particles, Floating Texts
  if (session.laserBeams.length > 0) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const beam of session.laserBeams) {
      if (Math.max(beam.x1, beam.x2) < minCamX || Math.min(beam.x1, beam.x2) > maxCamX || Math.max(beam.y1, beam.y2) < minCamY || Math.min(beam.y1, beam.y2) > maxCamY) continue;
      const ratio = Math.max(0, beam.life / beam.maxLife);
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.lineTo(beam.x2, beam.y2);
      // Outer bloom halo
      ctx.globalAlpha = ratio * 0.28;
      ctx.strokeStyle = beam.color;
      ctx.lineWidth = beam.width * 1.85 * ratio;
      ctx.stroke();
      // Mid plasma beam
      ctx.globalAlpha = ratio * 0.92;
      ctx.lineWidth = beam.width * ratio;
      ctx.stroke();
      // Hot white core
      ctx.globalAlpha = ratio;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, beam.width * 0.36 * ratio);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const pil of session.smitePillars) {
    if (pil.x + pil.radius < minCamX || pil.x - pil.radius > maxCamX || pil.y < minCamY - 320 || pil.y - 320 > maxCamY) continue;
    const ratio = Math.max(0, pil.life / pil.maxLife);
    ctx.save();
    ctx.globalAlpha = ratio * 0.26;
    ctx.fillStyle = pil.color;
    ctx.fillRect(pil.x - pil.radius * 0.78, pil.y - 320, pil.radius * 1.56, 325);
    ctx.beginPath();
    ctx.ellipse(pil.x, pil.y, pil.radius * 0.95, pil.radius * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = ratio * 0.85;
    ctx.fillRect(pil.x - pil.radius * 0.5, pil.y - 320, pil.radius, 325);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(pil.x - pil.radius * 0.22, pil.y - 320, pil.radius * 0.44, 325);
    ctx.restore();
  }

  ctx.lineWidth = 3;
  for (const arc of session.lightningArcs) {
    if (Math.max(arc.x1, arc.x2) < minCamX || Math.min(arc.x1, arc.x2) > maxCamX || Math.max(arc.y1, arc.y2) < minCamY || Math.min(arc.y1, arc.y2) > maxCamY) continue;
    ctx.strokeStyle = arc.color || '#ffe066';
    ctx.beginPath();
    ctx.moveTo(arc.x1, arc.y1);
    const midX = (arc.x1 + arc.x2) / 2 + (Math.random() - 0.5) * 18;
    const midY = (arc.y1 + arc.y2) / 2 + (Math.random() - 0.5) * 18;
    ctx.lineTo(midX, midY);
    ctx.lineTo(arc.x2, arc.y2);
    ctx.stroke();
  }

  let lastParticleColor = '';
  for (const pt of session.particles) {
    if (pt.x < minCamX || pt.x > maxCamX || pt.y < minCamY || pt.y > maxCamY) continue;
    const tRatio = Math.max(0, Math.min(1, pt.life / Math.max(0.01, pt.maxLife)));
    const fade = tRatio < 0.45 ? Math.max(0.08, tRatio / 0.45) : 1;
    const px = Math.round(pt.x);
    const py = Math.round(pt.y);
    const kind = pt.particleKind || 'pixel';

    if (kind === 'flash') {
      const expand = 1.0 + (1 - tRatio) * 1.35;
      const r = Math.max(6, Math.round(pt.size * expand));
      ctx.save();
      ctx.globalAlpha = tRatio * tRatio * 0.78;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
      // 4-way crisp pixel starburst rays
      const rayLen = Math.round(r * 1.45);
      const rayThick = Math.max(3, Math.round(r * 0.24));
      ctx.globalAlpha = tRatio * 0.92;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px - rayLen, py - Math.floor(rayThick / 2), rayLen * 2, rayThick);
      ctx.fillRect(px - Math.floor(rayThick / 2), py - rayLen, rayThick, rayLen * 2);
      ctx.beginPath();
      ctx.arc(px, py, Math.max(3, r * 0.48), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      lastParticleColor = '';
    } else if (kind === 'smoke') {
      const sz = Math.max(4, Math.round(pt.size * (0.72 + (1 - tRatio) * 0.95)));
      const half = Math.floor(sz / 2);
      ctx.globalAlpha = fade * 0.56;
      if (pt.color !== lastParticleColor) {
        lastParticleColor = pt.color;
        ctx.fillStyle = lastParticleColor;
      }
      // Billowing layered pixel puff
      ctx.fillRect(px - half, py - half, sz, sz);
      ctx.fillRect(px - Math.floor(sz * 0.65), py - Math.floor(sz * 0.3), Math.round(sz * 1.3), Math.round(sz * 0.6));
      if (tRatio > 0.68) {
        ctx.globalAlpha = (tRatio - 0.68) * 1.2;
        ctx.fillStyle = '#ff922b';
        lastParticleColor = '#ff922b';
        ctx.fillRect(px - Math.floor(sz * 0.25), py - Math.floor(sz * 0.25), Math.max(2, Math.floor(sz * 0.5)), Math.max(2, Math.floor(sz * 0.5)));
      } else {
        ctx.globalAlpha = fade * 0.24;
        ctx.fillStyle = '#adb5bd';
        lastParticleColor = '#adb5bd';
        ctx.fillRect(px - half, py - half, Math.max(2, Math.floor(sz * 0.55)), Math.max(2, Math.floor(sz * 0.42)));
      }
    } else if (kind === 'spark') {
      const spd = Math.hypot(pt.vx, pt.vy);
      if (spd > 28) {
        const len = Math.max(6, Math.min(34, Math.round(spd * 0.048 + pt.size * 1.45 * tRatio)));
        const tailX = px - (pt.vx / spd) * len;
        const tailY = py - (pt.vy / spd) * len;
        ctx.lineCap = 'round';
        ctx.globalAlpha = fade;
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(2, pt.size * 0.42 * (0.55 + tRatio * 0.45));
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(px, py);
        ctx.stroke();
        // Incandescent white head streak
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.2, pt.size * 0.18);
        ctx.beginPath();
        ctx.moveTo((tailX + px) * 0.5, (tailY + py) * 0.5);
        ctx.lineTo(px, py);
        ctx.stroke();
        lastParticleColor = '';
      } else {
        ctx.globalAlpha = fade;
        const arm = Math.max(2, Math.round(pt.size * (0.55 + tRatio * 0.55)));
        const thick = Math.max(2, Math.floor(arm * 0.42));
        if (pt.color !== lastParticleColor) {
          lastParticleColor = pt.color;
          ctx.fillStyle = lastParticleColor;
        }
        ctx.fillRect(px - arm, py - Math.floor(thick / 2), arm * 2, thick);
        ctx.fillRect(px - Math.floor(thick / 2), py - arm, thick, arm * 2);
        ctx.fillStyle = '#ffffff';
        lastParticleColor = '#ffffff';
        ctx.fillRect(px - 1, py - 1, 2, 2);
      }
    } else if (kind === 'ember') {
      const flicker = 0.65 + 0.35 * Math.sin(session.elapsed * 32 + pt.x * 0.25 + pt.y * 0.2);
      const sz = Math.max(2, Math.round(pt.size * (0.5 + tRatio * 0.65)));
      ctx.globalAlpha = fade * 0.35 * flicker;
      if (pt.color !== lastParticleColor) {
        lastParticleColor = pt.color;
        ctx.fillStyle = lastParticleColor;
      }
      ctx.fillRect(px - sz, py - sz, sz * 2, sz * 2);
      ctx.globalAlpha = fade * flicker;
      ctx.fillStyle = tRatio > 0.55 ? '#fff3bf' : pt.color;
      lastParticleColor = tRatio > 0.55 ? '#fff3bf' : pt.color;
      ctx.fillRect(px - Math.floor(sz / 2), py - Math.floor(sz / 2), sz, sz);
    } else if (kind === 'crit_shard') {
      const spd = Math.hypot(pt.vx, pt.vy);
      const sz = Math.max(3, Math.round(pt.size * (0.5 + tRatio * 0.65)));
      ctx.save();
      ctx.translate(px, py);
      if (spd > 15) ctx.rotate(Math.atan2(pt.vy, pt.vx));
      ctx.globalAlpha = fade * 0.45;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.moveTo(sz * 1.6, 0);
      ctx.lineTo(0, -sz * 0.9);
      ctx.lineTo(-sz * 1.1, 0);
      ctx.lineTo(0, sz * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = fade;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(sz * 1.0, 0);
      ctx.lineTo(0, -sz * 0.45);
      ctx.lineTo(-sz * 0.5, 0);
      ctx.lineTo(0, sz * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      lastParticleColor = '';
    } else if (kind === 'trail') {
      const spd = Math.hypot(pt.vx, pt.vy);
      if (spd > 20) {
        const len = Math.max(4, Math.min(20, Math.round(spd * 0.032 + pt.size * 1.1)));
        ctx.lineCap = 'round';
        ctx.globalAlpha = fade * 0.78;
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(1.8, pt.size * (0.45 + tRatio * 0.55));
        ctx.beginPath();
        ctx.moveTo(px - (pt.vx / spd) * len, py - (pt.vy / spd) * len);
        ctx.lineTo(px, py);
        ctx.stroke();
        lastParticleColor = '';
      } else {
        ctx.globalAlpha = fade * 0.85;
        const sz = Math.max(2, Math.round(pt.size * (0.45 + tRatio * 0.55)));
        const half = Math.floor(sz / 2);
        if (pt.color !== lastParticleColor) {
          lastParticleColor = pt.color;
          ctx.fillStyle = lastParticleColor;
        }
        ctx.fillRect(px - half, py - half, sz, sz);
      }
    } else if (kind === 'casing') {
      drawPixelCasing(ctx, pt, px, py, fade);
      lastParticleColor = '';
    } else {
      ctx.globalAlpha = fade;
      const sz = Math.max(2, Math.round(pt.size * (0.6 + tRatio * 0.45)));
      const half = Math.floor(sz / 2);
      if (pt.color !== lastParticleColor) {
        lastParticleColor = pt.color;
        ctx.fillStyle = lastParticleColor;
      }
      ctx.fillRect(px - half, py - half, sz, sz);
      if (sz >= 5) {
        ctx.fillStyle = tRatio > 0.55 ? '#fff3bf' : '#ffffff';
        lastParticleColor = tRatio > 0.55 ? '#fff3bf' : '#ffffff';
        ctx.globalAlpha = fade * 0.68;
        ctx.fillRect(px - half, py - half, 2, 2);
      }
    }
  }
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  let lastFtBig: boolean | null = null;
  for (const ft of session.floatingTexts) {
    if (sCfg.showDamageNumbers === false && !ft.big) continue;
    if (ft.x < minCamX || ft.x > maxCamX || ft.y < minCamY || ft.y > maxCamY) continue;
    if (lastFtBig !== !!ft.big) {
      lastFtBig = !!ft.big;
      ctx.font = lastFtBig ? '700 15px "JetBrains Mono", monospace' : '700 12px "JetBrains Mono", monospace';
    }
    ctx.globalAlpha = ft.life < 0.18 ? Math.max(0.15, ft.life / 0.18) : 1;
    ctx.fillStyle = '#0b0d0c';
    ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;

  if (input.aim.active && !session.deathBurstDone) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 212, 59, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(p.aimAngle) * 26, p.y - 2 + Math.sin(p.aimAngle) * 26);
    ctx.lineTo(input.aim.worldX, input.aim.worldY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(input.aim.worldX, input.aim.worldY, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(input.aim.worldX - 15, input.aim.worldY);
    ctx.lineTo(input.aim.worldX - 6, input.aim.worldY);
    ctx.moveTo(input.aim.worldX + 6, input.aim.worldY);
    ctx.lineTo(input.aim.worldX + 15, input.aim.worldY);
    ctx.moveTo(input.aim.worldX, input.aim.worldY - 15);
    ctx.lineTo(input.aim.worldX, input.aim.worldY - 6);
    ctx.moveTo(input.aim.worldX, input.aim.worldY + 6);
    ctx.lineTo(input.aim.worldX, input.aim.worldY + 15);
    ctx.stroke();
    ctx.fillStyle = '#ff6b6b';
    ctx.fillRect(input.aim.worldX - 1.5, input.aim.worldY - 1.5, 3, 3);
    // Sleek Reticle Reload / Heavy Chamber Progression Ring
    const retReloadRem = session.gunReloadTimer || 0;
    const retReloadDur = Math.max(0.08, session.gunReloadDuration || 0.55);
    const retCycleMax = session.attackCycleMax || 0;
    if (retReloadRem > 0) {
      const rp = Math.max(0, Math.min(1, 1 - retReloadRem / retReloadDur));
      ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(input.aim.worldX, input.aim.worldY, 17, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = session.gunReloadColor || '#ffd43b';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(input.aim.worldX, input.aim.worldY, 17, -Math.PI / 2, -Math.PI / 2 + rp * Math.PI * 2);
      ctx.stroke();
    } else if (retCycleMax >= 0.22 && session.attackTimer > 0) {
      const cp = Math.max(0, Math.min(1, 1 - session.attackTimer / retCycleMax));
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.78)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(input.aim.worldX, input.aim.worldY, 16, -Math.PI / 2, -Math.PI / 2 + cp * Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
  ctx.restore();

  // POV Visor Vignette & Crosshairs Overlay
  if (isPov) {
    ctx.save();
    ctx.fillStyle = getCachedPovVignetteGrad(ctx, viewW, viewH);
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, viewW - 28, viewH - 28);
    ctx.restore();
  }

  // Screen-Edge Frost Vignette & Crystal Shards when Freezing or Frozen for 5s!
  if (((p.freezeGauge || 0) > 15 || (p.frozenTimer || 0) > 0) && !session.deathBurstDone) {
    const iceAlpha = (p.frozenTimer || 0) > 0 ? 0.55 : Math.min(0.42, ((p.freezeGauge || 0) / 100) * 0.42);
    ctx.save();
    ctx.strokeStyle = `rgba(116, 192, 252, ${iceAlpha + 0.28})`;
    ctx.lineWidth = (p.frozenTimer || 0) > 0 ? 22 : 12;
    ctx.strokeRect(0, 0, viewW, viewH);
    ctx.fillStyle = `rgba(165, 243, 252, ${iceAlpha * 0.35})`;
    ctx.fillRect(0, 0, viewW, viewH);
    // Corner ice spikes
    ctx.fillStyle = `rgba(231, 245, 255, ${iceAlpha + 0.22})`;
    for (const [cx, cy, sx, sy] of [
      [0, 0, 1, 1],
      [viewW, 0, -1, 1],
      [0, viewH, 1, -1],
      [viewW, viewH, -1, -1],
    ]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + sx * 95, cy);
      ctx.lineTo(cx + sx * 42, cy + sy * 42);
      ctx.lineTo(cx, cy + sy * 95);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Screen-Edge Flame Vignette when Burning
  if ((p.burnTimer || 0) > 0 && !session.deathBurstDone) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 107, 0, ${0.42 + Math.sin(session.elapsed * 16) * 0.16})`;
    ctx.lineWidth = 14;
    ctx.strokeRect(0, 0, viewW, viewH);
    ctx.restore();
  }

  // Subtle Crisp Atmospheric Depth Vignette & Combo Fever Pulse Border
  if (!session.deathBurstDone) {
    ctx.save();
    ctx.fillStyle = getCachedMainVignetteGrad(ctx, viewW, viewH);
    ctx.fillRect(0, 0, viewW, viewH);
    if (session.comboKills >= 15) {
      const feverPulse = 0.26 + Math.sin(session.elapsed * 10) * 0.14;
      ctx.strokeStyle = `rgba(255, 107, 53, ${feverPulse + 0.18})`;
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, viewW - 8, viewH - 8);
      ctx.strokeStyle = `rgba(255, 224, 102, ${feverPulse})`;
      ctx.lineWidth = 3;
      ctx.strokeRect(10, 10, viewW - 20, viewH - 20);
    }
    ctx.restore();
  }

  // Ambient Atmospheric Weather Overlay for ALL 6 Biomes (scaled by Graphics Quality preset)
  const qPreset = currentGraphicsQuality;
  const qWeatherScale = qPreset === 'smooth' ? 0.35 : qPreset === 'balanced' ? 0.65 : 1.0;
  if (!session.deathBurstDone) {
    ctx.save();
    const t = session.elapsed;
    if (session.biomeId === 'inferno') {
      const haze = ctx.createLinearGradient(0, viewH * 0.68, 0, viewH);
      haze.addColorStop(0, 'rgba(255, 80, 0, 0)');
      haze.addColorStop(1, 'rgba(255, 70, 0, 0.14)');
      ctx.fillStyle = haze;
      ctx.fillRect(0, 0, viewW, viewH);
      const count = Math.max(6, Math.round(24 * qWeatherScale));
      for (let i = 0; i < count; i++) {
        const ex = ((i * 97 + Math.sin(t * 1.6 + i) * 32) % viewW + viewW) % viewW;
        const ey = ((viewH - ((t * (58 + (i % 5) * 16) + i * 83) % (viewH + 40))) + 20);
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 224, 102, 0.75)' : 'rgba(255, 107, 53, 0.62)';
        ctx.fillRect(ex, ey, i % 4 === 0 ? 4 : 2.5, i % 4 === 0 ? 4 : 2.5);
      }
    } else if (session.biomeId === 'ice') {
      ctx.fillStyle = 'rgba(165, 216, 255, 0.06)';
      ctx.fillRect(0, 0, viewW, viewH);
      const count = Math.max(8, Math.round(34 * qWeatherScale));
      for (let i = 0; i < count; i++) {
        const sx = ((i * 79 + t * (48 + (i % 4) * 16) + Math.sin(t * 2 + i) * 18) % viewW + viewW) % viewW;
        const sy = ((t * (82 + (i % 5) * 20) + i * 67) % viewH);
        const r = i % 5 === 0 ? 3 : 2;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.82)' : 'rgba(165, 243, 252, 0.58)';
        ctx.fillRect(sx, sy, r, r);
      }
    } else if (session.biomeId === 'ocean') {
      ctx.fillStyle = 'rgba(0, 120, 180, 0.07)';
      ctx.fillRect(0, 0, viewW, viewH);
      const count = Math.max(6, Math.round(20 * qWeatherScale));
      for (let i = 0; i < count; i++) {
        const bx = ((i * 113 + Math.sin(t * 1.4 + i) * 24) % viewW + viewW) % viewW;
        const by = viewH - ((t * (32 + (i % 4) * 14) + i * 91) % (viewH + 30));
        ctx.strokeStyle = 'rgba(153, 233, 242, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(bx, by, 3 + (i % 4) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (session.biomeId === 'desert') {
      ctx.fillStyle = 'rgba(245, 159, 0, 0.06)';
      ctx.fillRect(0, 0, viewW, viewH);
      const streakCount = Math.max(5, Math.round((session.desertWindActive ? 22 : 10) * qWeatherScale));
      const spd = session.desertWindActive ? 780 : 280;
      ctx.strokeStyle = session.desertWindActive ? 'rgba(255, 224, 130, 0.34)' : 'rgba(255, 224, 130, 0.16)';
      ctx.lineWidth = 2;
      const tShift = (t * spd) % (viewW + 240);
      for (let w = 0; w < streakCount; w++) {
        const sy = ((w * 67 + Math.sin(t * 3 + w) * 18) % viewH + viewH) % viewH;
        const sx = ((viewW + 120 - tShift + w * 137) % (viewW + 240)) - 120;
        const len = (session.desertWindActive ? 65 : 36) + (w % 4) * 24;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - len, sy + 7);
        ctx.stroke();
      }
    } else if (session.biomeId === 'abyss_sanctum') {
      const pulse = 0.09 + Math.sin(t * 2.5) * 0.04;
      ctx.strokeStyle = `rgba(255, 30, 60, ${pulse + 0.12})`;
      ctx.lineWidth = 18;
      ctx.strokeRect(0, 0, viewW, viewH);
      const count = Math.max(6, Math.round(20 * qWeatherScale));
      for (let i = 0; i < count; i++) {
        const ax = ((i * 101 + Math.sin(t * 1.2 + i) * 35) % viewW + viewW) % viewW;
        const ay = viewH - ((t * (28 + (i % 5) * 10) + i * 73) % (viewH + 20));
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 30, 60, 0.55)' : 'rgba(168, 85, 247, 0.45)';
        ctx.fillRect(ax, ay, 3, 3);
      }
    } else if (session.biomeId === 'forest') {
      ctx.fillStyle = 'rgba(43, 138, 62, 0.05)';
      ctx.fillRect(0, 0, viewW, viewH);
      const count = Math.max(6, Math.round(22 * qWeatherScale));
      for (let i = 0; i < count; i++) {
        const fx = ((i * 89 + Math.sin(t * 1.1 + i * 1.7) * 44) % viewW + viewW) % viewW;
        const fy = ((i * 71 + Math.cos(t * 0.9 + i) * 34) % viewH + viewH) % viewH;
        const glow = 0.35 + Math.sin(t * 4.2 + i) * 0.35;
        ctx.fillStyle = i % 3 === 0 ? `rgba(255, 224, 102, ${glow})` : `rgba(105, 219, 124, ${glow * 0.8})`;
        ctx.beginPath();
        ctx.arc(fx, fy, i % 4 === 0 ? 3.2 : 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if ((session.weatherFlashAlpha || 0) > 0.01) {
      ctx.fillStyle = `rgba(255, 30, 60, ${Math.min(0.45, session.weatherFlashAlpha || 0)})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }

    // Time-of-Survival Sky Color Cycle Ambient Tint
    const skyState = getSkyCycleState(session.elapsed);
    if (sCfg.skyCycleEnabled !== false) {
      ctx.fillStyle = `rgba(${skyState.r}, ${skyState.g}, ${skyState.b}, ${skyState.a})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }

    // Dynamic Drifting Fog Banks (quality-scaled screen-space atmospheric fog)
    if (sCfg.dynamicFogEnabled !== false && (sCfg.fogIntensity ?? 0.7) > 0.02) {
      const fInt = Math.max(0, Math.min(1, sCfg.fogIntensity ?? 0.7));
      const { fr, fg, fb } = skyState;
      if (qPreset === 'smooth') {
        ctx.fillStyle = `rgba(${fr}, ${fg}, ${fb}, ${0.09 * fInt})`;
        for (let i = 0; i < 2; i++) {
          const speed = 16 + i * 10;
          const fx = (((t * speed * (i === 0 ? 1 : -0.7)) + i * (viewW * 0.4)) % (viewW + 380) + (viewW + 380)) % (viewW + 380) - 190;
          const fy = i === 0 ? viewH * 0.2 : viewH * 0.78;
          ctx.beginPath();
          ctx.ellipse(fx, fy, 240, 120, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        const bankCount = qPreset === 'balanced' ? 3 : 6;
        for (let i = 0; i < bankCount; i++) {
          const speed = 14 + (i % 3) * 11;
          const fx = (((t * speed * (i % 2 === 0 ? 1 : -0.7)) + i * (viewW * 0.28)) % (viewW + 460) + (viewW + 460)) % (viewW + 460) - 230;
          const fy = (i % 2 === 0 ? viewH * 0.18 : viewH * 0.78) + Math.sin(t * 0.45 + i * 1.9) * 55;
          const rx = 240 + (i % 3) * 95;
          const fogGrad = ctx.createRadialGradient(fx, fy, 12, fx, fy, rx);
          fogGrad.addColorStop(0, `rgba(${fr}, ${fg}, ${fb}, ${0.18 * fInt})`);
          fogGrad.addColorStop(1, `rgba(${fr}, ${fg}, ${fb}, 0)`);
          ctx.fillStyle = fogGrad;
          ctx.fillRect(fx - rx, fy - rx, rx * 2, rx * 2);
        }
      }
    }

    // Boss Summoned Cursed Fog (Dense swirling veil with playable sightline around center)
    if ((session.bossFogTimer || 0) > 0) {
      const bFogMax = session.bossFogMaxTimer || 6.8;
      const bRatio = (session.bossFogTimer || 0) / bFogMax;
      const env = bRatio > 0.85 ? (1 - bRatio) / 0.15 : bRatio < 0.2 ? bRatio / 0.2 : 1;
      const clearR = Math.min(viewW, viewH) * 0.18;
      const outerR = Math.max(viewW, viewH) * 0.62;
      const cFog = ctx.createRadialGradient(viewW / 2, viewH / 2, clearR, viewW / 2, viewH / 2, outerR);
      cFog.addColorStop(0, 'rgba(20, 10, 36, 0)');
      cFog.addColorStop(0.55, `rgba(28, 16, 48, ${0.58 * env})`);
      cFog.addColorStop(1, `rgba(12, 6, 24, ${0.86 * env})`);
      ctx.fillStyle = cFog;
      ctx.fillRect(0, 0, viewW, viewH);
    }

    ctx.restore();
  }

  const activeBoss = session.enemies.find((e) => e.isBoss && e.hp > 0);
  if (activeBoss) {
    const sx = viewW / 2 + (activeBoss.x - camX) * camZoom;
    const sy = viewH / 2 + (activeBoss.y - camY) * camZoom;
    const margin = 40;
    if (sx < margin || sx > viewW - margin || sy < margin || sy > viewH - margin) {
      const ang = Math.atan2(activeBoss.y - camY, activeBoss.x - camX);
      const clampX = Math.max(margin, Math.min(viewW - margin, sx));
      const clampY = Math.max(margin + 46, Math.min(viewH - margin, sy));
      ctx.save();
      ctx.translate(clampX, clampY);
      ctx.rotate(ang);
      ctx.fillStyle = '#e03131';
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-10, -9);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-10, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Full-Screen Flash Overlay during Hero Spawn Entrance!
  if (session.spawnEntrance && session.spawnEntrance.flashAlpha > 0.01) {
    ctx.save();
    ctx.fillStyle = session.spawnEntrance.flashColor || '#ffffff';
    ctx.globalAlpha = Math.min(1, session.spawnEntrance.flashAlpha);
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();
  }
  // Full-Screen Impact Flash (Perfect Dodge / Combo Finisher / Boss Spawn)
  if ((session.impactFlashAlpha || 0) > 0.01) {
    ctx.save();
    ctx.fillStyle = session.impactFlashColor || '#ffffff';
    ctx.globalAlpha = Math.min(0.85, session.impactFlashAlpha || 0);
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();
  }
}

/**
 * GÓC NHÌN THỨ NHẤT THỰC THỤ (2.5D First-Person Perspective Renderer)
 * Hiển thị đường chân trời, lưới mặt đất 3D phối cảnh, quái/boss/đạn theo chiều sâu
 * và cặp tay + vũ khí của nhân vật cầm trực tiếp trước mắt!
 */
function renderFirstPersonGameSession(
  ctx: CanvasRenderingContext2D,
  session: GameSession,
  viewW: number,
  viewH: number,
  persist: PersistentState,
  input: InputState
) {
  const p = session.player;
  const shakeX = session.screenShake > 0 ? (Math.random() - 0.5) * session.screenShake : 0;
  const shakeY = session.screenShake > 0 ? (Math.random() - 0.5) * session.screenShake : 0;
  const isAerial = (p.aerialFlightTimer || 0) > 0;
  const speedNorm = Math.min(1, Math.hypot(p.vx, p.vy) / Math.max(1, p.speed));
  const walkBob = Math.sin(p.walkPhase * 1.15) * (2.5 + speedNorm * 6.5);
  const camYaw = p.aimAngle;
  const cosA = Math.cos(camYaw);
  const sinA = Math.sin(camYaw);
  const horizonY = Math.round(viewH * (isAerial ? 0.52 : 0.41) + walkBob * 0.45 + shakeY);
  const focal = viewW * 0.64;
  const camH = isAerial ? 82 : 42;

  ctx.clearRect(0, 0, viewW, viewH);

  // 1. Sky & Biome Atmosphere
  const skyColors: Record<BiomeId, [string, string, string]> = {
    inferno: ['#140509', '#3d0c14', '#8f2414'],
    ice: ['#061324', '#0f2c4c', '#2a5a8a'],
    ocean: ['#02101a', '#06283d', '#0b4d63'],
    desert: ['#1d1106', '#5e3410', '#c27929'],
    abyss_sanctum: ['#0d0414', '#2a0826', '#69123a'],
    forest: ['#0a1e12', '#1b4328', '#3a7d44'],
  };
  const pal = skyColors[session.biomeId] || skyColors.inferno;
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  skyGrad.addColorStop(0, pal[0]);
  skyGrad.addColorStop(0.65, pal[1]);
  skyGrad.addColorStop(1, pal[2]);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, viewW, horizonY);

  // Parallax Celestial Moon/Sun + Mountains along Yaw
  const yawNorm = ((camYaw / (Math.PI * 2)) % 1 + 1) % 1;
  const celestialX = viewW - yawNorm * viewW;
  ctx.save();
  ctx.fillStyle =
    session.biomeId === 'inferno'
      ? 'rgba(255, 77, 79, 0.32)'
      : session.biomeId === 'ice'
      ? 'rgba(116, 192, 252, 0.3)'
      : session.biomeId === 'ocean'
      ? 'rgba(56, 217, 169, 0.25)'
      : session.biomeId === 'abyss_sanctum'
      ? 'rgba(204, 93, 232, 0.36)'
      : 'rgba(255, 224, 102, 0.36)';
  ctx.beginPath();
  ctx.arc(celestialX, horizonY * 0.42, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle =
    session.biomeId === 'inferno'
      ? '#ff6b6b'
      : session.biomeId === 'ice'
      ? '#d0ebff'
      : session.biomeId === 'abyss_sanctum'
      ? '#ff2a4b'
      : '#fff3bf';
  ctx.beginPath();
  ctx.arc(celestialX, horizonY * 0.42, 24, 0, Math.PI * 2);
  ctx.fill();

  // Distant Mountain Peaks scrolling with camYaw
  ctx.fillStyle =
    session.biomeId === 'inferno'
      ? '#21080c'
      : session.biomeId === 'ice'
      ? '#0b2238'
      : session.biomeId === 'ocean'
      ? '#041c2c'
      : session.biomeId === 'abyss_sanctum'
      ? '#1b0724'
      : '#3b2109';
  const peakStep = 95;
  const shiftPx = ((camYaw * 240) % peakStep + peakStep) % peakStep;
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  for (let px = -peakStep; px <= viewW + peakStep; px += peakStep) {
    const idx = Math.floor((px + camYaw * 240) / peakStep);
    const h = 26 + Math.abs(Math.sin(idx * 1.73)) * 48;
    ctx.lineTo(px - shiftPx + peakStep * 0.5, horizonY - h);
    ctx.lineTo(px - shiftPx + peakStep, horizonY);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 2. Perspective Ground Plane + Depth Grid Lines
  const groundColors: Record<BiomeId, [string, string, string]> = {
    inferno: ['#19090d', '#291015', 'rgba(255, 90, 35, 0.22)'],
    ice: ['#0c2033', '#163856', 'rgba(165, 243, 252, 0.24)'],
    ocean: ['#051824', '#092c40', 'rgba(56, 217, 169, 0.2)'],
    desert: ['#3d2710', '#5a3a18', 'rgba(255, 212, 59, 0.2)'],
    abyss_sanctum: ['#12061c', '#240b30', 'rgba(255, 42, 75, 0.24)'],
    forest: ['#142c1a', '#214528', 'rgba(81, 207, 102, 0.22)'],
  };
  const gPal = groundColors[session.biomeId] || groundColors.inferno;
  const gGrad = ctx.createLinearGradient(0, horizonY, 0, viewH);
  gGrad.addColorStop(0, gPal[0]);
  gGrad.addColorStop(1, gPal[1]);
  ctx.fillStyle = gGrad;
  ctx.fillRect(0, horizonY, viewW, viewH - horizonY);

  // Project true world-locked grid lines on the ground plane
  ctx.save();
  ctx.strokeStyle = gPal[2];
  ctx.lineWidth = 1.4;
  const gridSpacing = 90;
  const minGx = Math.floor((p.x - 850) / gridSpacing) * gridSpacing;
  const maxGx = Math.ceil((p.x + 850) / gridSpacing) * gridSpacing;
  const minGy = Math.floor((p.y - 850) / gridSpacing) * gridSpacing;
  const maxGy = Math.ceil((p.y + 850) / gridSpacing) * gridSpacing;

  const projectGroundPt = (wx: number, wy: number): { sx: number; sy: number; fwd: number } | null => {
    const dx = wx - p.x;
    const dy = wy - p.y;
    const fwd = dx * cosA + dy * sinA;
    if (fwd <= 24 || fwd > 1100) return null;
    const right = -dx * sinA + dy * cosA;
    return {
      sx: viewW / 2 + (right / fwd) * focal + shakeX,
      sy: horizonY + (camH / fwd) * focal,
      fwd,
    };
  };

  const drawWorldGroundSeg = (x1: number, y1: number, x2: number, y2: number) => {
    const dx1 = x1 - p.x;
    const dy1 = y1 - p.y;
    const dx2 = x2 - p.x;
    const dy2 = y2 - p.y;
    let f1 = dx1 * cosA + dy1 * sinA;
    let r1 = -dx1 * sinA + dy1 * cosA;
    let f2 = dx2 * cosA + dy2 * sinA;
    let r2 = -dx2 * sinA + dy2 * cosA;
    const near = 24;
    if (f1 < near && f2 < near) return;
    if (f1 < near) {
      const t = (near - f1) / Math.max(0.001, f2 - f1);
      r1 = r1 + (r2 - r1) * t;
      f1 = near;
    } else if (f2 < near) {
      const t = (near - f2) / Math.max(0.001, f1 - f2);
      r2 = r2 + (r1 - r2) * t;
      f2 = near;
    }
    const sx1 = viewW / 2 + (r1 / f1) * focal + shakeX;
    const sy1 = horizonY + (camH / f1) * focal;
    const sx2 = viewW / 2 + (r2 / f2) * focal + shakeX;
    const sy2 = horizonY + (camH / f2) * focal;
    ctx.beginPath();
    ctx.moveTo(sx1, sy1);
    ctx.lineTo(sx2, sy2);
    ctx.stroke();
  };

  for (let gx = minGx; gx <= maxGx; gx += gridSpacing) {
    drawWorldGroundSeg(gx, minGy, gx, maxGy);
  }
  for (let gy = minGy; gy <= maxGy; gy += gridSpacing) {
    drawWorldGroundSeg(minGx, gy, maxGx, gy);
  }
  ctx.restore();

  // 3. Collect & Depth-Sort World Objects into 2.5D Perspective
  interface FpsRenderItem {
    fwd: number;
    draw: () => void;
  }
  const items: FpsRenderItem[] = [];

  const toScreen = (wx: number, wy: number, worldHeightOffset = 0) => {
    const dx = wx - p.x;
    const dy = wy - p.y;
    const fwd = dx * cosA + dy * sinA;
    if (fwd <= 20 || fwd > 1250) return null;
    const right = -dx * sinA + dy * cosA;
    const scale = Math.min(4.2, focal / fwd);
    const sx = viewW / 2 + (right / fwd) * focal + shakeX;
    if (sx < -240 || sx > viewW + 240) return null;
    const sy = horizonY + ((camH - worldHeightOffset) / fwd) * focal;
    return { sx, sy, fwd, scale };
  };

  // Ground hazard circles & dark pools
  for (const hz of session.hazardZones) {
    const pr = toScreen(hz.x, hz.y, 0);
    if (!pr) continue;
    items.push({
      fwd: pr.fwd + 30,
      draw: () => {
        const rx = Math.max(8, hz.radius * pr.scale * 0.95);
        const ry = rx * 0.28;
        ctx.save();
        ctx.fillStyle = hz.kind.includes('boss') ? 'rgba(255, 65, 54, 0.35)' : 'rgba(56, 217, 169, 0.25)';
        ctx.strokeStyle = hz.color || '#ffd43b';
        ctx.lineWidth = Math.max(1.5, 2 * pr.scale * 0.25);
        ctx.beginPath();
        ctx.ellipse(pr.sx, pr.sy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      },
    });
  }

  for (const dm of session.darkTrailMarks) {
    const pr = toScreen(dm.x, dm.y, 0);
    if (!pr) continue;
    items.push({
      fwd: pr.fwd + 35,
      draw: () => {
        const rx = Math.max(6, dm.radius * pr.scale);
        ctx.fillStyle = `rgba(10, 6, 14, ${Math.min(0.85, dm.life / dm.maxLife)})`;
        ctx.beginPath();
        ctx.ellipse(pr.sx, pr.sy, rx, rx * 0.26, 0, 0, Math.PI * 2);
        ctx.fill();
      },
    });
  }

  // Biome features (crystals, chests, pillars, lava pools)
  for (const bf of session.biomeFeatures) {
    const pr = toScreen(bf.x, bf.y, 0);
    if (!pr) continue;
    items.push({
      fwd: pr.fwd,
      draw: () => {
        const sc = Math.max(0.28, pr.scale * 0.055);
        if (bf.kind === 'mossy_chest') {
          ctx.save();
          ctx.translate(pr.sx, pr.sy - 14 * sc);
          ctx.scale(sc, sc);
          drawMossyChestSprite(ctx, 0, 0, bf.phase);
          ctx.restore();
        } else if (bf.kind === 'heal_pillar' || bf.kind === 'rage_altar') {
          const h = 44 * sc;
          const w = 22 * sc;
          ctx.save();
          ctx.fillStyle = bf.kind === 'heal_pillar' ? '#2b8a3e' : '#a61e1e';
          ctx.strokeStyle = '#ffd43b';
          ctx.lineWidth = 2;
          ctx.fillRect(pr.sx - w / 2, pr.sy - h, w, h);
          ctx.strokeRect(pr.sx - w / 2, pr.sy - h, w, h);
          ctx.restore();
        } else if (bf.kind === 'fire_crystal' || bf.kind === 'ice_crystal') {
          const h = 34 * sc;
          const w = 18 * sc;
          ctx.save();
          ctx.fillStyle = bf.kind === 'fire_crystal' ? '#ff4d4f' : '#74c0fc';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(pr.sx, pr.sy - h);
          ctx.lineTo(pr.sx + w / 2, pr.sy - h * 0.4);
          ctx.lineTo(pr.sx, pr.sy);
          ctx.lineTo(pr.sx - w / 2, pr.sy - h * 0.4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else {
          const rx = Math.max(6, bf.radius * pr.scale * 0.85);
          ctx.fillStyle =
            bf.kind === 'speed_pad'
              ? 'rgba(34, 211, 238, 0.35)'
              : bf.kind === 'quicksand'
              ? 'rgba(180, 120, 45, 0.5)'
              : bf.kind === 'ice_water_pit'
              ? 'rgba(12, 74, 138, 0.65)'
              : bf.kind === 'deep_snow'
              ? 'rgba(224, 242, 254, 0.62)'
              : bf.kind === 'boss_buff_heal'
              ? 'rgba(81, 207, 102, 0.45)'
              : bf.kind === 'boss_buff_speed'
              ? 'rgba(34, 211, 238, 0.45)'
              : 'rgba(255, 80, 30, 0.38)';
          ctx.beginPath();
          ctx.ellipse(pr.sx, pr.sy, rx, rx * 0.28, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      },
    });
  }

  // Earth Stone Walls in FPS
  for (const ew of session.earthWalls) {
    const pr = toScreen(ew.x, ew.y, 16);
    if (!pr) continue;
    items.push({
      fwd: pr.fwd,
      draw: () => {
        const sc = Math.max(0.32, Math.min(3.5, pr.scale * 0.095));
        ctx.save();
        ctx.translate(pr.sx, pr.sy);
        ctx.scale(sc, sc);
        drawEarthWall(ctx, { ...ew, x: 0, y: 0 }, session.elapsed);
        ctx.restore();
      },
    });
  }

  // Portals
  for (const pt of session.voidPortals) {
    const pr = toScreen(pt.x, pt.y, 22);
    if (!pr) continue;
    items.push({
      fwd: pr.fwd,
      draw: () => {
        const r = Math.max(10, pt.radius * pr.scale * 0.085);
        ctx.save();
        ctx.fillStyle = pt.kind === 'ally' ? 'rgba(255, 30, 60, 0.35)' : 'rgba(140, 40, 220, 0.4)';
        ctx.strokeStyle = pt.color || '#cc5de8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(pr.sx, pr.sy, r, r * 1.45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      },
    });
  }

  // EXP orbs & Pickups
  for (const orb of session.expOrbs) {
    const pr = toScreen(orb.x, orb.y, 5);
    if (!pr) continue;
    items.push({
      fwd: pr.fwd,
      draw: () => {
        const r = Math.max(2, Math.min(10, 5 * pr.scale * 0.06));
        ctx.fillStyle = '#38d9a9';
        ctx.fillRect(pr.sx - r, pr.sy - r, r * 2, r * 2);
      },
    });
  }

  for (const pk of session.roadPickups) {
    const pr = toScreen(pk.x, pk.y, 8 + (pk.z || 0) + Math.sin(pk.bobPhase) * 4);
    if (!pr) continue;
    items.push({
      fwd: pr.fwd,
      draw: () => {
        const sc = Math.max(0.35, pr.scale * 0.065);
        ctx.save();
        ctx.translate(pr.sx, pr.sy);
        ctx.scale(sc, sc);
        if (pk.type === 'skull_bone') {
          drawSkullPickup(ctx, 0, 0, pk.bobPhase);
        } else if (pk.type === 'armor_fragment') {
          drawArmorFragmentPickup(ctx, 0, 0, pk.bobPhase);
        } else if (pk.type === 'diamond_gem') {
          drawDiamondPickup(ctx, 0, 0, pk.bobPhase);
        } else if (pk.type === 'gacha_key') {
          drawGachaKeyPickup(ctx, 0, 0, pk.bobPhase);
        } else if (pk.type === 'boss_armor') {
          drawBossArmorPickup(ctx, 0, 0, pk.bobPhase, pk.armorId || 'demon_plate');
        } else if (pk.type === 'god_chest') {
          ctx.fillStyle = '#5f3dc4';
          ctx.fillRect(-15, -12, 30, 22);
          ctx.strokeStyle = '#ffe066';
          ctx.lineWidth = 3;
          ctx.strokeRect(-15, -12, 30, 22);
        } else {
          ctx.fillStyle = pk.type === 'heal_kit' ? '#51cf66' : '#ffd43b';
          ctx.beginPath();
          ctx.arc(0, 0, 10, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      },
    });
  }

  // Enemies & Bosses (True Depth-Scaled Sprites + Ground Shadow + Boss HP Overhead!)
  for (const e of session.enemies) {
    if (e.hp <= 0) continue;
    const flyZ = e.isBoss && e.isFlyingBoss ? (e.bossFlightAlt || 42) + Math.sin(session.elapsed * 4.8 + e.id) * 8 : 0;
    const pr = toScreen(e.x, e.y, e.isBoss ? 22 + flyZ : 13);
    if (!pr) continue;
    const gPr = toScreen(e.x, e.y, 0);
    items.push({
      fwd: pr.fwd,
      draw: () => {
        const spriteScale = Math.max(0.26, Math.min(5.5, pr.scale * (e.isBoss ? 0.18 : 0.072)));
        if (gPr) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
          const sr = Math.max(5, e.radius * pr.scale * 0.07);
          ctx.beginPath();
          ctx.ellipse(gPr.sx, gPr.sy, sr, sr * 0.3, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.save();
        ctx.translate(pr.sx, pr.sy);
        ctx.scale(spriteScale, spriteScale);
        drawEnemySprite(
          ctx,
          { ...e, x: 0, y: 0 },
          session.elapsed,
          session.biomeId
        );
        ctx.restore();
        if (e.isBoss) {
          const isLife2 = (e.bossLife || 1) === 2;
          const bw = Math.max(90, Math.min(220, 144 * spriteScale));
          const bh = 14;
          const bx = pr.sx - bw / 2;
          const by = pr.sy - 58 * spriteScale;
          const hpPct = Math.max(0, Math.min(1, e.hp / e.maxHp));
          const pulse = Math.sin(session.elapsed * 8) * 0.5 + 0.5;

          ctx.save();
          // Dark demonic plaque background (crisp layered frame without slow software shadowBlur)
          ctx.fillStyle = isLife2 ? 'rgba(255, 30, 60, 0.36)' : 'rgba(255, 69, 0, 0.32)';
          ctx.fillRect(bx - 6, by - 6, bw + 12, bh + 12);
          ctx.fillStyle = isLife2 ? '#020104' : '#0c0406';
          ctx.fillRect(bx - 4, by - 4, bw + 8, bh + 8);

          // Horror top & bottom bone fangs/spikes
          const spikeCount = 9;
          for (let sp = 0; sp < spikeCount; sp++) {
            const sxp = bx + ((sp + 0.5) / spikeCount) * bw;
            // Top spike
            ctx.fillStyle = isLife2 ? (sp % 2 === 0 ? '#ff1e3c' : '#495057') : (sp % 2 === 0 ? '#e03131' : '#f1f3f5');
            ctx.beginPath();
            ctx.moveTo(sxp - 3, by - 3);
            ctx.lineTo(sxp, by - 9 - (sp % 3 === 1 ? 4 : 0));
            ctx.lineTo(sxp + 3, by - 3);
            ctx.closePath();
            ctx.fill();
            // Bottom spike
            ctx.fillStyle = isLife2 ? '#7950f2' : '#c92a2a';
            ctx.beginPath();
            ctx.moveTo(sxp - 2.5, by + bh + 3);
            ctx.lineTo(sxp, by + bh + 8);
            ctx.lineTo(sxp + 2.5, by + bh + 3);
            ctx.closePath();
            ctx.fill();
          }

          // Blood dripping from bottom rail
          for (let d = 0; d < 5; d++) {
            const dxp = bx + (d * 0.22 + 0.08) * bw;
            const dripLen = 4 + Math.sin(session.elapsed * 5 + d * 1.5) * 3;
            ctx.fillStyle = '#ff1e3c';
            ctx.beginPath();
            ctx.arc(dxp, by + bh + 3 + dripLen, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }

          // Inner fill
          if (hpPct > 0) {
            const grad = ctx.createLinearGradient(bx, by, bx + bw * hpPct, by);
            if (isLife2) {
              grad.addColorStop(0, '#0a050e');
              grad.addColorStop(0.5, '#2b001a');
              grad.addColorStop(1, '#ff1e3c');
            } else {
              grad.addColorStop(0, '#e03131');
              grad.addColorStop(0.6, '#ff6b6b');
              grad.addColorStop(1, '#ffd43b');
            }
            ctx.fillStyle = grad;
            ctx.fillRect(bx, by, bw * hpPct, bh);

            // Lava crack lines
            ctx.fillStyle = isLife2 ? 'rgba(255, 30, 60, 0.65)' : 'rgba(255, 255, 255, 0.45)';
            ctx.fillRect(bx, by, bw * hpPct, 2);
            ctx.fillStyle = isLife2 ? 'rgba(168, 85, 247, 0.5)' : 'rgba(255, 107, 107, 0.4)';
            ctx.fillRect(bx, by + bh - 2, bw * hpPct, 2);
          }

          // Border outline
          ctx.strokeStyle = isLife2 ? '#ff1e3c' : '#ffa94d';
          ctx.lineWidth = 2;
          ctx.strokeRect(bx - 1, by - 1, bw + 2, bh + 2);

          // Terrifying Demonic Skull clamped on left side
          const skX = bx - 6;
          const skY = by + bh / 2;
          const skJawTremble = Math.sin(session.elapsed * 24) * 0.8;

          // Magnificent Dark Demon King Horns (Sừng Quỷ Vương hoành tráng)
          ctx.fillStyle = isLife2 ? '#ff1e3c' : '#ff6b6b';
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 1.5;
          // Left Horn
          ctx.beginPath();
          ctx.moveTo(skX - 3, skY - 6);
          ctx.quadraticCurveTo(skX - 15, skY - 18, skX - 12, skY - 26);
          ctx.lineTo(skX - 8, skY - 22);
          ctx.quadraticCurveTo(skX - 10, skY - 15, skX - 2, skY - 8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Right Horn
          ctx.beginPath();
          ctx.moveTo(skX + 3, skY - 6);
          ctx.quadraticCurveTo(skX + 15, skY - 18, skX + 12, skY - 26);
          ctx.lineTo(skX + 8, skY - 22);
          ctx.quadraticCurveTo(skX + 10, skY - 15, skX + 2, skY - 8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Skull cranium
          ctx.fillStyle = isLife2 ? '#1a1020' : '#f8f9fa';
          ctx.beginPath();
          ctx.arc(skX, skY - 3, 9, Math.PI, 0);
          ctx.lineTo(skX + 7, skY + 2);
          ctx.lineTo(skX - 7, skY + 2);
          ctx.closePath();
          ctx.fill();

          // Inverted red mark on forehead
          ctx.fillStyle = '#ff1e3c';
          ctx.beginPath();
          ctx.arc(skX, skY - 7, 1.8, 0, Math.PI * 2);
          ctx.fill();

          // Glowing demonic red eye sockets
          ctx.fillStyle = '#000000';
          ctx.beginPath();
          ctx.ellipse(skX - 3.5, skY - 3, 2.4, 3, 0.15, 0, Math.PI * 2);
          ctx.ellipse(skX + 3.5, skY - 3, 2.4, 3, -0.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = isLife2 ? '#ff1e3c' : '#ff0033';
          ctx.beginPath();
          ctx.arc(skX - 3.5, skY - 3, 1.2, 0, Math.PI * 2);
          ctx.arc(skX + 3.5, skY - 3, 1.2, 0, Math.PI * 2);
          ctx.fill();

          // Razor fangs biting top & bottom of the bar
          ctx.fillStyle = '#ffffff';
          // Upper fangs
          for (let f = -2; f <= 2; f++) {
            ctx.beginPath();
            ctx.moveTo(skX + f * 2.8 - 1, skY + 1);
            ctx.lineTo(skX + f * 2.8, skY + 5);
            ctx.lineTo(skX + f * 2.8 + 1, skY + 1);
            ctx.fill();
          }
          // Lower jaw + fangs biting up
          ctx.fillStyle = isLife2 ? '#1a1020' : '#f8f9fa';
          ctx.fillRect(skX - 5, skY + 7 + skJawTremble, 10, 3);
          ctx.fillStyle = '#ffffff';
          for (let f = -2; f <= 2; f++) {
            ctx.beginPath();
            ctx.moveTo(skX + f * 2.8 - 1, skY + 7 + skJawTremble);
            ctx.lineTo(skX + f * 2.8, skY + 3 + skJawTremble);
            ctx.lineTo(skX + f * 2.8 + 1, skY + 7 + skJawTremble);
            ctx.fill();
          }

          ctx.restore();
        } else if (e.hp < e.maxHp) {
          const bw = Math.max(22, Math.min(56, 36 * spriteScale));
          const bh = 4;
          const bx = pr.sx - bw / 2;
          const by = pr.sy - 20 * spriteScale;
          ctx.fillStyle = '#0c0f12';
          ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
          ctx.fillStyle = e.isBrute ? '#ff922b' : '#fa5252';
          ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), bh);
        }
      },
    });
  }

  // FPS Death Tombstone on ground
  if (session.deathTombstone) {
    const tb = session.deathTombstone;
    const pr = toScreen(tb.x, tb.y, Math.max(0, -tb.dropY * 0.45));
    if (pr) {
      items.push({
        fwd: pr.fwd,
        draw: () => {
          const sc = Math.max(0.45, Math.min(3.5, pr.scale * 0.14));
          ctx.save();
          ctx.translate(pr.sx, pr.sy);
          ctx.scale(sc, sc);
          drawTombstone(ctx, 0, 0, 0, tb.landed, tb.crackSeed);
          ctx.restore();
        },
      });
    }
  }

  // Ally Mini-Skulls ([O])
  for (const sk of session.allySkulls || []) {
    const pr = toScreen(sk.x, sk.y, 16 + Math.sin(sk.phase) * 3);
    if (!pr) continue;
    const cmdCol =
      session.skullCommandMode === 'guard'
        ? '#63e6be'
        : session.skullCommandMode === 'hunt'
        ? '#ff4d6d'
        : '#ffd43b';
    items.push({
      fwd: pr.fwd,
      draw: () => {
        const sc = Math.max(0.35, Math.min(3.5, pr.scale * 0.068));
        ctx.save();
        ctx.translate(pr.sx, pr.sy);
        ctx.scale(sc, sc);
        ctx.strokeStyle = cmdCol;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = sk.variant === 'crimson_skull' ? '#ffe3e3' : '#f1f3f5';
        ctx.beginPath();
        ctx.arc(0, -1, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = cmdCol;
        ctx.fillRect(-4, -3, 3, 3);
        ctx.fillRect(2, -3, 3, 3);
        ctx.restore();
      },
    });
  }

  // Ally Shadow Bosses
  for (const sb of session.shadowBossSummons) {
    const pr = toScreen(sb.x, sb.y, 20);
    if (!pr) continue;
    items.push({
      fwd: pr.fwd,
      draw: () => {
        const sc = Math.max(0.3, Math.min(4.2, pr.scale * 0.08));
        ctx.save();
        ctx.translate(pr.sx, pr.sy);
        ctx.scale(sc, sc);
        ctx.strokeStyle = '#69db7c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.stroke();
        drawEnemySprite(
          ctx,
          {
            id: sb.id,
            x: 0,
            y: 0,
            facingX: 1,
            radius: 26,
            hp: 100,
            maxHp: 100,
            speed: 0,
            dmg: 0,
            isBoss: true,
            bossName: 'ĐỒNG MINH',
            bossVariant: sb.variant,
            isBrute: true,
            archetype: 'boss',
            skillCd: 99,
            telegraphTimer: 0,
            telegraphMax: 1,
            expVal: 0,
            hitFlash: 0,
            animPhase: session.elapsed * 7,
            poisonTimer: 0,
            poisonDps: 0,
            stunTimer: 0,
            slowTimer: 0,
          },
          session.elapsed,
          session.biomeId
        );
        ctx.restore();
      },
    });
  }

  // Player & Enemy Projectiles
  for (const prj of session.projectiles) {
    const pr = toScreen(prj.x, prj.y, 14);
    if (!pr) continue;
    items.push({
      fwd: pr.fwd,
      draw: () => {
        const r = Math.max(2.5, Math.min(26, prj.radius * pr.scale * 0.08));
        ctx.save();
        ctx.fillStyle = prj.glowColor || prj.color;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc(pr.sx, pr.sy, r * 1.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = prj.color;
        ctx.beginPath();
        ctx.arc(pr.sx, pr.sy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      },
    });
  }

  for (const ep of session.enemyProjectiles) {
    const pr = toScreen(ep.x, ep.y, 14);
    if (!pr) continue;
    items.push({
      fwd: pr.fwd,
      draw: () => {
        const r = Math.max(3, Math.min(24, ep.radius * pr.scale * 0.085));
        ctx.save();
        ctx.fillStyle = ep.color || '#ff4d4f';
        ctx.beginPath();
        ctx.arc(pr.sx, pr.sy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      },
    });
  }

  // Smite Pillars
  for (const pil of session.smitePillars) {
    const pr = toScreen(pil.x, pil.y, 0);
    if (!pr) continue;
    items.push({
      fwd: pr.fwd,
      draw: () => {
        const w = Math.max(10, pil.radius * pr.scale * 0.12);
        ctx.save();
        ctx.globalAlpha = Math.max(0, (pil.life / pil.maxLife) * 0.8);
        ctx.fillStyle = pil.color;
        ctx.fillRect(pr.sx - w / 2, 0, w, pr.sy);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(pr.sx - w * 0.22, 0, w * 0.44, pr.sy);
        ctx.restore();
      },
    });
  }

  // Floating Damage & Combat Texts
  for (const ft of session.floatingTexts) {
    const pr = toScreen(ft.x, ft.y, 28);
    if (!pr) continue;
    items.push({
      fwd: pr.fwd,
      draw: () => {
        const fs = Math.max(10, Math.min(22, Math.round(16 * pr.scale * 0.065)));
        ctx.save();
        ctx.font = `700 ${fs}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#090b0a';
        ctx.fillText(ft.text, pr.sx + 1, pr.sy + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, pr.sx, pr.sy);
        ctx.restore();
      },
    });
  }

  // Draw far-to-near
  items.sort((a, b) => b.fwd - a.fwd);
  for (const it of items) it.draw();

  // Laser Beams (clipped to front half-space)
  for (const beam of session.laserBeams) {
    const p1 = projectGroundPt(beam.x1, beam.y1);
    const p2 = projectGroundPt(beam.x2, beam.y2);
    if (!p1 || !p2) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, beam.life / beam.maxLife);
    ctx.strokeStyle = beam.color;
    ctx.lineWidth = Math.max(3, beam.width * 0.45);
    ctx.beginPath();
    ctx.moveTo(p1.sx, p1.sy - 18);
    ctx.lineTo(p2.sx, p2.sy - 18);
    ctx.stroke();
    ctx.restore();
  }

  // 4. First-Person Massive Armored Vehicle Hood & Mounted VIP Guns
  const vehStats = getEquippedVehicleStats(persist);
  const attach = persist.equippedAttachments || {};
  const mountedSlotGuns = getVehicleGunSlots(persist);
  ctx.save();
  // Bulky, massive armored hood body
  ctx.fillStyle = '#0f1411';
  ctx.beginPath();
  ctx.moveTo(0, viewH);
  ctx.lineTo(viewW * 0.12, viewH - 72 + walkBob * 0.5);
  ctx.lineTo(viewW * 0.88, viewH - 72 + walkBob * 0.5);
  ctx.lineTo(viewW, viewH);
  ctx.closePath();
  ctx.fill();

  // Armored plating layers & metallic sheen
  ctx.fillStyle = vehStats.veh.bodyColor;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(viewW * 0.08, viewH);
  ctx.lineTo(viewW * 0.18, viewH - 60);
  ctx.lineTo(viewW * 0.82, viewH - 60);
  ctx.lineTo(viewW * 0.92, viewH);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1.0;

  // Neon glowing trim & LED stripes
  ctx.strokeStyle = vehStats.veh.trimColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(viewW * 0.14, viewH - 68);
  ctx.lineTo(viewW * 0.86, viewH - 68);
  ctx.stroke();

  // Center engine air intake scoop & glowing core
  ctx.fillStyle = '#1c241f';
  ctx.fillRect(viewW * 0.42, viewH - 85, viewW * 0.16, 22);
  ctx.strokeStyle = vehStats.veh.trimColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(viewW * 0.42, viewH - 85, viewW * 0.16, 22);
  ctx.fillStyle = '#ff6b6b';
  ctx.fillRect(viewW * 0.46, viewH - 78, viewW * 0.08, 8);

  // Render all mounted vehicle slot guns across the massive hood
  const gunCount = mountedSlotGuns.length;
  for (let i = 0; i < gunCount; i++) {
    const gId = mountedSlotGuns[i] || 'pistol';
    const tX = viewW * (0.22 + (0.56 * i) / Math.max(1, gunCount - 1));
    const tY = viewH - 65 + Math.sin(session.elapsed * 20 + i) * 2;
    
    // Gun mount base
    ctx.fillStyle = '#212924';
    ctx.fillRect(tX - 16, tY - 8, 32, 16);
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 2;
    ctx.strokeRect(tX - 16, tY - 8, 32, 16);

    // Gun Barrel pointing forward / up
    ctx.fillStyle = '#495057';
    ctx.fillRect(tX - 6, tY - 26, 12, 22);
    ctx.strokeStyle = '#ced4da';
    ctx.lineWidth = 2;
    ctx.strokeRect(tX - 6, tY - 26, 12, 22);

    // Muzzle flash / active shooting effect if firing
    if (session.elapsed % 0.3 < 0.15) {
      ctx.fillStyle = '#fffa65';
      ctx.beginPath();
      ctx.arc(tX, tY - 32, 10 + Math.random() * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Attachments (Detailed Chainsaw Teeth, Flange Hubs & Double-Strand Barbed Wire)
  if (attach.chainsaw) {
    for (const side of [-1, 1]) {
      const sx = viewW / 2 + side * (viewW * 0.36);
      const sy = viewH - 50 + Math.sin(session.elapsed * 35) * 3;
      ctx.fillStyle = '#090b0a';
      ctx.fillRect(sx - 28, sy - 13, 56, 26);
      ctx.fillStyle = '#343a40';
      ctx.fillRect(sx - 24, sy - 10, 48, 20);
      ctx.strokeStyle = '#ff922b';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(sx - 24, sy - 10, 48, 20);
      // Animated serrated saw teeth & inner hub bolts
      for (let tx = -18; tx <= 18; tx += 9) {
        const shift = ((session.elapsed * 60 * side + tx) % 36 + 36) % 36 - 18;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx + shift - 2, sy - 12, 5, 5);
        ctx.fillStyle = '#ff6b6b';
        ctx.fillRect(sx + shift - 2, sy + 7, 5, 5);
      }
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(sx - 4, sy - 4, 8, 8);
    }
  }
  if (attach.barbedWire) {
    ctx.strokeStyle = '#090b0a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(viewW * 0.15, viewH - 40);
    for (let x = viewW * 0.15; x < viewW * 0.85; x += 18) {
      ctx.lineTo(x, viewH - 42 + Math.sin(x * 0.14) * 6);
    }
    ctx.stroke();

    ctx.strokeStyle = '#ced4da';
    ctx.lineWidth = 2;
    ctx.stroke();

    for (let x = viewW * 0.17; x < viewW * 0.83; x += 28) {
      const by = viewH - 42 + Math.sin(x * 0.14) * 6;
      ctx.strokeStyle = '#ff8787';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x - 4, by - 4);
      ctx.lineTo(x + 4, by + 4);
      ctx.moveTo(x + 4, by - 4);
      ctx.lineTo(x - 4, by + 4);
      ctx.stroke();
    }
  }
  ctx.restore();



  // 6. Immortal Dark Spike Shield & Freeze/Burn Screen Vignettes
  if ((p.immortalSpikeShieldTimer || 0) > 0) {
    ctx.save();
    ctx.fillStyle = getCachedImmortalScreenGrad(ctx, viewW, viewH);
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, viewW - 16, viewH - 16);
    ctx.restore();
  }
  if ((p.freezeGauge || 0) > 15 || (p.frozenTimer || 0) > 0) {
    const iceA = (p.frozenTimer || 0) > 0 ? 0.52 : Math.min(0.4, ((p.freezeGauge || 0) / 100) * 0.4);
    ctx.save();
    ctx.strokeStyle = `rgba(116, 192, 252, ${iceA + 0.3})`;
    ctx.lineWidth = 18;
    ctx.strokeRect(0, 0, viewW, viewH);
    ctx.fillStyle = `rgba(165, 243, 252, ${iceA * 0.35})`;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();
  }
  if ((p.burnTimer || 0) > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 107, 0, 0.55)';
    ctx.lineWidth = 14;
    ctx.strokeRect(0, 0, viewW, viewH);
    ctx.restore();
  }
  if (session.comboKills >= 15) {
    ctx.save();
    const feverPulse = 0.24 + Math.sin(session.elapsed * 10) * 0.14;
    ctx.strokeStyle = `rgba(255, 107, 53, ${feverPulse + 0.18})`;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, viewW - 8, viewH - 8);
    ctx.restore();
  }
  if (session.phase2Active) {
    const p2Meta = HERO_PHASE2_COSTS[session.heroId];
    ctx.save();
    ctx.strokeStyle = p2Meta.color;
    ctx.globalAlpha = 0.48 + Math.sin(session.elapsed * 9) * 0.18;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, viewW - 10, viewH - 10);
    ctx.restore();
  }
  if (session.phase2TransformTimer > 0) {
    const flashA = session.phase2TransformTimer > 0.6 ? (1.55 - session.phase2TransformTimer) / 0.95 : session.phase2TransformTimer / 0.6;
    ctx.save();
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.88, flashA * 0.85)})`;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();
  }

  // 7. FPS Center Crosshair + Steering Hint Ring
  ctx.save();
  const cx = viewW / 2;
  const cy = horizonY;
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy);
  ctx.lineTo(cx - 7, cy);
  ctx.moveTo(cx + 7, cy);
  ctx.lineTo(cx + 20, cy);
  ctx.moveTo(cx, cy - 20);
  ctx.lineTo(cx, cy - 7);
  ctx.moveTo(cx, cy + 7);
  ctx.lineTo(cx, cy + 20);
  ctx.stroke();
  ctx.fillStyle = '#ff4d4f';
  ctx.fillRect(cx - 2, cy - 2, 4, 4);

  if (input.aim.active) {
    ctx.strokeStyle = 'rgba(255, 212, 59, 0.45)';
    ctx.beginPath();
    ctx.arc(input.aim.screenX, input.aim.screenY, 7, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // 8. Off-FOV Boss Direction Warning Arrows
  const activeBoss = session.enemies.find((e) => e.isBoss && e.hp > 0);
  if (activeBoss) {
    const dx = activeBoss.x - p.x;
    const dy = activeBoss.y - p.y;
    const fwd = dx * cosA + dy * sinA;
    const right = -dx * sinA + dy * cosA;
    const sx = fwd > 10 ? viewW / 2 + (right / fwd) * focal : right >= 0 ? viewW + 50 : -50;
    if (fwd <= 10 || sx < 24 || sx > viewW - 24) {
      const onRight = right >= 0;
      const ax = onRight ? viewW - 28 : 28;
      const ay = Math.max(84, Math.min(viewH - 120, horizonY));
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(onRight ? 0 : Math.PI);
      ctx.fillStyle = '#e03131';
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-10, -10);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-10, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
}

// ==================== SKY SUMMONS, ULTRA SPECIAL, CORPSE ACTIONS & QUICK SWAPS ====================

export function triggerSkyLightningStorm(
  session: GameSession,
  persist: PersistentState,
  cb: EngineCallbacks
) {
  if (session.paused || session.choosingSkill || session.gameOver || session.dyingTimer > 0) return;
  if (session.skyLightningCd > 0) return;
  const p = session.player;
  session.skyLightningCd = session.skyLightningMaxCd || 6.5;
  audioEngine.skyLightningStrike();
  session.screenShake = Math.max(session.screenShake, 20);
  const strikeDmg = Math.max(220, Math.round(p.baseDmg * 5.2 * (session.phase2Active ? 1.55 : 1)));
  const targets = session.enemies
    .filter((e) => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 560)
    .slice(0, 12);
  const count = Math.max(8, targets.length);
  for (let i = 0; i < count; i++) {
    const tx = targets[i] ? targets[i].x : p.x + (Math.random() - 0.5) * 420;
    const ty = targets[i] ? targets[i].y : p.y + (Math.random() - 0.5) * 340;
    session.lightningArcs.push({
      x1: tx + (Math.random() - 0.5) * 28,
      y1: ty - 380,
      x2: tx,
      y2: ty,
      color: i % 2 === 0 ? '#74c0fc' : '#ffe066',
      life: 0.36,
    });
    session.shockwaves.push({ x: tx, y: ty, radius: 10, maxRadius: 115, life: 0.3, maxLife: 0.3, color: '#74c0fc', lineWidth: 5 });
    for (const e of session.enemies) {
      if (e.hp > 0 && Math.hypot(e.x - tx, e.y - ty) <= 105 + e.radius) {
        withDamageSource(session, 'sky_lightning', 'Triệu Hồi Sấm Sét', 'skill', '#74c0fc', () => {
          damageEnemy(session, e, strikeDmg, true, cb);
        });
        e.stunTimer = Math.max(e.stunTimer, 0.7);
      }
    }
  }
  pushFloatingTextSafe(session, { x: p.x, y: p.y - 54, text: '⚡ TRIỆU HỒI SẤM SÉT!', color: '#74c0fc', life: 1.1, big: true });
}

export function triggerSkyFireballRain(
  session: GameSession,
  persist: PersistentState,
  cb: EngineCallbacks
) {
  if (session.paused || session.choosingSkill || session.gameOver || session.dyingTimer > 0) return;
  if (session.skyFireballCd > 0) return;
  const p = session.player;
  session.skyFireballCd = session.skyFireballMaxCd || 8.5;
  audioEngine.skyMeteorRain();
  session.screenShake = Math.max(session.screenShake, 24);
  const blastDmg = Math.max(280, Math.round(p.baseDmg * 6.4 * (session.phase2Active ? 1.6 : 1)));
  for (let i = 0; i < 12; i++) {
    const ang = (i * Math.PI * 2) / 12 + Math.random() * 0.25;
    const rad = 75 + Math.random() * 320;
    const mx = p.x + Math.cos(ang) * rad;
    const my = p.y + Math.sin(ang) * rad;
    session.smitePillars.push({
      x: mx,
      y: my,
      radius: 68,
      color: i % 2 === 0 ? '#ff6b00' : '#ffd43b',
      life: 0.42 + (i % 3) * 0.08,
      maxLife: 0.58,
    });
    session.shockwaves.push({ x: mx, y: my, radius: 12, maxRadius: 140, life: 0.36, maxLife: 0.36, color: '#ff4d4f', lineWidth: 6 });
    for (let k = 0; k < 6; k++) {
      const pa = Math.random() * Math.PI * 2;
      pushParticleSafe(session, {
        x: mx,
        y: my,
        vx: Math.cos(pa) * (100 + Math.random() * 140),
        vy: Math.sin(pa) * (100 + Math.random() * 140),
        size: 5 + Math.random() * 4,
        color: k % 2 === 0 ? '#ff6b00' : '#ffe066',
        life: 0.42,
        maxLife: 0.42,
      });
    }
    for (const e of session.enemies) {
      if (e.hp > 0 && Math.hypot(e.x - mx, e.y - my) <= 130 + e.radius) {
        withDamageSource(session, 'sky_meteor', 'Mưa Cầu Lửa', 'skill', '#ff922b', () => {
          damageEnemy(session, e, blastDmg, true, cb);
        });
      }
    }
  }
  pushFloatingTextSafe(session, { x: p.x, y: p.y - 54, text: '☄️ MƯA CẦU LỬA THIÊN THẠCH!', color: '#ff922b', life: 1.2, big: true });
}

export function triggerSkyBeamPillar(
  session: GameSession,
  persist: PersistentState,
  cb: EngineCallbacks,
  input?: InputState
) {
  if (session.paused || session.choosingSkill || session.gameOver || session.dyingTimer > 0) return;
  if (session.skyBeamCd > 0) return;
  const p = session.player;
  session.skyBeamCd = session.skyBeamMaxCd || 11.0;
  audioEngine.skyBeamPillar();
  session.screenShake = Math.max(session.screenShake, 30);
  const nearestBoss = session.enemies.find((e) => e.isBoss && e.hp > 0);
  const tx = input?.aim.active ? input.aim.worldX : nearestBoss ? nearestBoss.x : p.x + Math.cos(p.aimAngle) * 180;
  const ty = input?.aim.active ? input.aim.worldY : nearestBoss ? nearestBoss.y : p.y + Math.sin(p.aimAngle) * 180;
  const beamDmg = Math.max(650, Math.round(p.baseDmg * 14.5 * (session.phase2Active ? 1.75 : 1)));
  session.smitePillars.push({
    x: tx,
    y: ty,
    radius: 120,
    color: '#00f0ff',
    life: 0.72,
    maxLife: 0.72,
  });
  session.laserBeams.push({
    x1: tx,
    y1: ty - 650,
    x2: tx,
    y2: ty,
    color: '#fff3bf',
    width: 48,
    life: 0.65,
    maxLife: 0.65,
  });
  session.shockwaves.push(
    { x: tx, y: ty, radius: 18, maxRadius: 270, life: 0.48, maxLife: 0.48, color: '#00f0ff', lineWidth: 10 },
    { x: tx, y: ty, radius: 12, maxRadius: 195, life: 0.36, maxLife: 0.36, color: '#ffffff', lineWidth: 7 }
  );
  for (const e of session.enemies) {
    if (e.hp > 0 && Math.hypot(e.x - tx, e.y - ty) <= 190 + e.radius) {
      withDamageSource(session, 'sky_beam', 'Cột Tia Thần Phạt', 'skill', '#00f0ff', () => {
        damageEnemy(session, e, beamDmg, true, cb);
      });
    }
  }
  pushFloatingTextSafe(session, { x: tx, y: ty - 70, text: '🌠 CỘT TIA THẦN PHẠT!', color: '#00f0ff', life: 1.35, big: true });
}

export function triggerUltraSpecialSkill(
  session: GameSession,
  persist: PersistentState,
  cb: EngineCallbacks
) {
  if (session.paused || session.choosingSkill || session.gameOver || session.dyingTimer > 0) return;
  if (session.ultraSpecialCd > 0) return;
  const p = session.player;
  session.ultraSpecialCd = session.ultraSpecialMaxCd || 15.0;
  audioEngine.ultraSpecialBlast();
  session.screenShake = Math.max(session.screenShake, 34);
  p.invulnTimer = Math.max(p.invulnTimer, 1.5);
  p.shieldTimer = Math.max(p.shieldTimer, 2.2);
  const ultraDmg = Math.max(900, Math.round(p.baseDmg * 18.0 * (session.phase2Active ? 1.8 : 1)));
  // 8 sky pillars + 3 massive concentric shockwaves + radial laser volley
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    const bx = p.x + Math.cos(a) * 210;
    const by = p.y + Math.sin(a) * 210;
    session.smitePillars.push({ x: bx, y: by, radius: 85, color: i % 2 === 0 ? '#ffd43b' : '#ff1e3c', life: 0.62, maxLife: 0.62 });
    session.laserBeams.push({ x1: p.x, y1: p.y, x2: p.x + Math.cos(a) * 520, y2: p.y + Math.sin(a) * 520, color: i % 2 === 0 ? '#00f0ff' : '#ffd43b', width: 18, life: 0.45, maxLife: 0.45 });
  }
  session.shockwaves.push(
    { x: p.x, y: p.y, radius: 20, maxRadius: 520, life: 0.58, maxLife: 0.58, color: '#ffffff', lineWidth: 12 },
    { x: p.x, y: p.y, radius: 14, maxRadius: 380, life: 0.46, maxLife: 0.46, color: '#ffd43b', lineWidth: 8 },
    { x: p.x, y: p.y, radius: 8, maxRadius: 240, life: 0.36, maxLife: 0.36, color: '#ff1e3c', lineWidth: 6 }
  );
  for (const e of session.enemies) {
    if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 460 + e.radius) {
      withDamageSource(session, 'ultra_special', 'Tuyệt Kỹ Hủy Diệt', 'skill', '#ffd43b', () => {
        damageEnemy(session, e, ultraDmg, true, cb);
      });
      e.stunTimer = Math.max(e.stunTimer, 1.1);
    }
  }
  pushFloatingTextSafe(session, { x: p.x, y: p.y - 62, text: '👑 TUYỆT KỸ HỦY DIỆT TOÀN CẢNH!', color: '#ffd43b', life: 1.5, big: true });
}

export function pickupOrEatCorpse(
  session: GameSession,
  cb: EngineCallbacks
) {
  if (session.paused || session.choosingSkill || session.gameOver || session.dyingTimer > 0) return;
  const p = session.player;
  // If already carrying a corpse, eat it to heal + gain buff!
  if (session.carriedCorpse) {
    const c = session.carriedCorpse;
    const healAmt = Math.max(35, Math.round(p.maxHp * c.healPct));
    p.hp = Math.min(p.maxHp, p.hp + healAmt);
    session.corpseBuffTimer = 7.0;
    session.carriedCorpse = null;
    audioEngine.corpseEatCrunch();
    pushFloatingTextSafe(session, { x: p.x, y: p.y - 46, text: `🍖 ĂN XÁC +${healAmt} HP & TỐC!`, color: '#69db7c', life: 1.2, big: true });
    pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 10, maxRadius: 85, life: 0.25, maxLife: 0.25, color: '#69db7c', lineWidth: 4 });
    return;
  }
  if (!session.corpses || session.corpses.length === 0) {
    cb.onToast('Không có xác quái nào ở gần để nhặt!');
    return;
  }
  let bestIdx = -1;
  let bestDist = 115;
  for (let i = 0; i < session.corpses.length; i++) {
    const d = Math.hypot(session.corpses[i].x - p.x, session.corpses[i].y - p.y);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  if (bestIdx === -1) {
    cb.onToast('Lại gần xác quái hơn rồi bấm [F] để nhặt!');
    return;
  }
  session.carriedCorpse = session.corpses.splice(bestIdx, 1)[0];
  pushFloatingTextSafe(session, { x: p.x, y: p.y - 42, text: '✋ ĐÃ NHẶT XÁC! [F] ĂN · [T] NÉM', color: '#ffe066', life: 1.2, big: true });
}

export function throwCarriedCorpse(
  session: GameSession,
  persist: PersistentState,
  cb: EngineCallbacks,
  input?: InputState
) {
  if (session.paused || session.choosingSkill || session.gameOver || session.dyingTimer > 0) return;
  if (!session.carriedCorpse) return;
  const p = session.player;
  const c = session.carriedCorpse;
  session.carriedCorpse = null;
  audioEngine.corpseThrowWhoosh();
  const ang = input?.aim.active ? Math.atan2(input.aim.worldY - p.y, input.aim.worldX - p.x) : p.aimAngle;
  const tx = p.x + Math.cos(ang) * 260;
  const ty = p.y + Math.sin(ang) * 260;
  // Immediate visual arc & AoE throw blast
  for (let k = 0; k < 14; k++) {
    const frac = k / 13;
    pushParticleSafe(session, {
      x: p.x + (tx - p.x) * frac,
      y: p.y + (ty - p.y) * frac - Math.sin(frac * Math.PI) * 32,
      vx: (Math.random() - 0.5) * 60,
      vy: (Math.random() - 0.5) * 60,
      size: 6,
      color: c.color,
      life: 0.34,
      maxLife: 0.34,
    });
  }
  session.shockwaves.push({ x: tx, y: ty, radius: 14, maxRadius: 145, life: 0.34, maxLife: 0.34, color: c.color, lineWidth: 6 });
  audioEngine.explosion(0.85);
  const dmg = Math.max(c.throwDmg || c.dmgPower, Math.round(p.baseDmg * 4.2));
  let hitCount = 0;
  for (const e of session.enemies) {
    if (e.hp > 0 && Math.hypot(e.x - tx, e.y - ty) <= 135 + e.radius) {
      damageEnemy(session, e, dmg, true, cb);
      e.stunTimer = Math.max(e.stunTimer, 0.9);
      hitCount++;
    }
  }
  pushFloatingTextSafe(session, { x: tx, y: ty - 28, text: `💥 NÉM XÁC! (${hitCount} QUÁI)`, color: '#ff922b', life: 1.0, big: true });
}

export function swapInGameGun(
  session: GameSession,
  persist: PersistentState,
  gunId: GunId,
  cb: EngineCallbacks
) {
  if (!persist.unlockedGuns?.[gunId]) return;
  persist.equippedGunId = gunId;
  persist.mountedGunId = gunId;
  session.player.weaponMode = 'gun';
  const gStats = getGunComputedStats(persist, gunId);
  session.player.gunSkillMaxCooldown = (gStats.gun.activeSkill.cooldownSec || 7.5) * gStats.cdrMult;
  session.player.gunSkillCooldown = 0;
  pushFloatingTextSafe(session, { x: session.player.x, y: session.player.y - 44, text: `🔫 ${gStats.gun.name}`, color: '#ffe066', life: 1.0, big: true });
  cb.onToast(`Đã đổi súng: ${gStats.gun.name}`);
}

export function swapInGameVehicle(
  session: GameSession,
  persist: PersistentState,
  vehId: VehicleId,
  cb: EngineCallbacks
) {
  if (!persist.unlockedVehicles?.[vehId]) return;
  persist.equippedVehicleId = vehId;
  const vehStats = getEquippedVehicleStats(persist);
  const newMaxHp = Math.max(450, Math.round(vehStats.hpBonus * 2.2 + (vehStats.veh.isTank ? 560 : 280)));
  session.vehicleMaxHp = newMaxHp;
  session.vehicleHp = newMaxHp;
  session.vehicleDestroyed = false;
  session.player.vehicleSkillMaxCooldown = (vehStats.veh.specialSkill.cooldownSec || 8) * vehStats.cdrMult;
  audioEngine.armorSteelClang(1.1);
  pushShockwaveSafe(session, { x: session.player.x, y: session.player.y, radius: 14, maxRadius: 95, life: 0.28, maxLife: 0.28, color: '#74c0fc', lineWidth: 5 });
  pushFloatingTextSafe(session, { x: session.player.x, y: session.player.y - 44, text: `🛡️ ${vehStats.veh.name} (FULL GIÁP!)`, color: '#74c0fc', life: 1.15, big: true });
  cb.onToast(`Đã lên xe tăng: ${vehStats.veh.name} (Full máu xe!)`);
}

export function swapInGameHero(
  session: GameSession,
  persist: PersistentState,
  heroId: HeroId,
  cb: EngineCallbacks
) {
  if (!persist.unlockedHeroes?.[heroId]) return;
  const oldHpPct = Math.max(0.25, session.player.hp / Math.max(1, session.player.maxHp));
  const switched = switchHeroWithRemember(persist, heroId);
  Object.assign(persist, switched);
  session.heroId = heroId;
  session.heroStars = persist.heroStars?.[heroId] || 0;
  session.phase2Active = false;
  session.phase2TransformTimer = 0;
  const computed = getHeroComputedStats(persist, heroId);
  const wing = getWingById(persist.equippedWingId);
  const newMaxHp = computed.maxHp + (wing ? wing.hpBonus : 0);
  session.player.maxHp = newMaxHp;
  session.player.hp = Math.min(newMaxHp, Math.round(newMaxHp * oldHpPct));
  session.player.baseDmg = Math.round(computed.baseDmg * (wing ? 1 + wing.dmgPctBonus : 1));
  session.player.speed = computed.speed + (wing ? wing.speedBonus : 0);
  session.player.armorPct = Math.min(0.88, computed.armorPct + (wing ? wing.armorBonus : 0));
  session.player.heroSkillMaxCooldown = computed.base.specialSkill.cooldownSec || 9;
  session.player.heroSkill2MaxCooldown = computed.base.secondSpecialSkill?.cooldownSec || 16;
  session.pet = createInitialPetRuntime(persist, session.player.x, session.player.y);
  pushShockwaveSafe(session, { x: session.player.x, y: session.player.y, radius: 14, maxRadius: 120, life: 0.3, maxLife: 0.3, color: '#ffd43b', lineWidth: 5 });
  pushFloatingTextSafe(session, { x: session.player.x, y: session.player.y - 44, text: `⚔️ ĐỔI: ${computed.base.name}`, color: '#ffd43b', life: 1.2, big: true });
  cb.onToast(`Đã đổi nhân vật: ${computed.base.name}${persist.rememberLoadout ? ' (Đã khôi phục bộ đồ & Pet riêng!)' : ''}!`);
}

export function triggerAttackPotionWave(
  session: GameSession,
  persist: PersistentState,
  cb: EngineCallbacks,
  onConsumePotion: () => void
) {
  if (session.paused || session.choosingSkill || session.gameOver || session.dyingTimer > 0) return;
  if ((persist.attackPotions || 0) <= 0) {
    audioEngine.uiError();
    cb.onToast('Hết Thuốc Đợt Tấn Công! Hãy vào mục GACHA để mua thêm.');
    return;
  }
  if ((session.attackPotionCd || 0) > 0) return;

  onConsumePotion();
  session.attackPotionCd = 1.6;
  const p = session.player;
  const baseDmg = Math.max(55, Math.round(getCurrentDamage(session, persist).amount * 2.15));

  audioEngine.heavyCannonBlast();
  audioEngine.phase2TransformBoom();
  session.screenShake = Math.max(session.screenShake, 22);

  // Massive immediate attack shockwave rings around player
  pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 18, maxRadius: 480, life: 0.45, maxLife: 0.45, color: '#ff1e38', lineWidth: 9 });
  pushShockwaveSafe(session, { x: p.x, y: p.y, radius: 12, maxRadius: 340, life: 0.36, maxLife: 0.36, color: '#69db7c', lineWidth: 6 });

  // Attack wave damage + radial crimson strikes across enemies & Boss
  let bossTarget: EnemyEntity | null = null;
  let struck = 0;
  for (let i = session.enemies.length - 1; i >= 0; i--) {
    const e = session.enemies[i];
    if (e.hp <= 0) continue;
    if (e.isBoss && !bossTarget) bossTarget = e;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d <= 520 || e.isBoss) {
      damageEnemy(session, e, Math.round(baseDmg * (e.isBoss ? 2.4 : 3.2)), true, cb);
      if (struck < 12) {
        session.lightningArcs.push({
          x1: p.x,
          y1: p.y,
          x2: e.x,
          y2: e.y,
          color: struck % 2 === 0 ? '#ff1e38' : '#69db7c',
          life: 0.28,
        });
        struck++;
      }
    }
  }

  // Force aggressive hunt mode so all summoned monsters swarm enemies & Boss
  session.skullCommandMode = 'hunt';
  const MAX_POTION_ALLIES = 42;
  const variants: AllySkullMinion['variant'][] = ['crimson_skull', 'bone_knight', 'void_bat'];
  const toSpawn = 20;
  for (let i = 0; i < toSpawn; i++) {
    if (session.allySkulls.length >= MAX_POTION_ALLIES) {
      session.allySkulls.shift();
    }
    const anchorBoss = bossTarget && i >= 10;
    const ax = anchorBoss ? bossTarget!.x : p.x;
    const ay = anchorBoss ? bossTarget!.y : p.y;
    const ang = (i * Math.PI * 2) / 10 + Math.random() * 0.4;
    const dist = anchorBoss ? 70 + Math.random() * 90 : 48 + Math.random() * 88;
    const sx = ax + Math.cos(ang) * dist;
    const sy = ay + Math.sin(ang) * dist;
    session.allySkulls.push({
      id: session.nextEnemyId++,
      x: sx,
      y: sy,
      vx: Math.cos(ang) * 140,
      vy: Math.sin(ang) * 140,
      radius: 14,
      dmg: baseDmg,
      life: 38,
      maxLife: 38,
      attackCd: 0.08 + Math.random() * 0.12,
      biteTimer: 0.2,
      phase: Math.random() * Math.PI * 2,
      facingX: bossTarget && bossTarget.x >= sx ? 1 : -1,
      variant: variants[i % variants.length],
    });
    for (let k = 0; k < 4; k++) {
      const pa = Math.random() * Math.PI * 2;
      session.particles.push({
        x: sx,
        y: sy,
        vx: Math.cos(pa) * 95,
        vy: Math.sin(pa) * 95,
        size: 4,
        color: k % 2 === 0 ? '#ff1e38' : '#69db7c',
        life: 0.35,
        maxLife: 0.35,
      });
    }
  }

  pushFloatingTextSafe(session, {
    x: p.x,
    y: p.y - 52,
    text: `🧪 ĐỢT TẤN CÔNG! +${toSpawn} QUÁI CHI VIỆN!`,
    color: '#69db7c',
    life: 1.5,
    big: true,
  });
  cb.onToast(`🧪 Đã uống Thuốc Đợt Tấn Công! Phóng xung kích & triệu hồi ${toSpawn} quái hỗ trợ bâu quanh quái và Boss!`);
}



