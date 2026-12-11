export type HeroId = 'warrior' | 'ranger' | 'thief' | 'wizard' | 'paladin' | 'celestial_god';

export type VehicleId =
  | 'buggy_scout'
  | 'muscle_drift'
  | 'cyber_racer'
  | 'titan_tank'
  | 'phantom_hover'
  | 'inferno_drill'
  | 'frost_walker'
  | 'mecha_thunder'
  | 'dragon_chariot';

export type GunId =
  | 'pistol_silver'
  | 'shotgun_storm'
  | 'smg_viper'
  | 'flame_blaster'
  | 'plasma_cannon'
  | 'railgun_hyper'
  | 'gatling_vulcan'
  | 'cryo_launcher'
  | 'homing_missile'
  | 'tesla_coil'
  | 'flamethrower_continuous'
  | 'laser_cannon_super';

export type SkillStarTier = 1 | 2 | 3 | 4 | 5;

export type FacingDir = 'down' | 'up' | 'left' | 'right';

export type EnemyArchetype =
  | 'zombie'
  | 'skeleton_knight'
  | 'blood_bat'
  | 'slime_venom'
  | 'brute'
  | 'thrower_hammer'
  | 'thrower_kunai'
  | 'archer_mob'
  | 'bomber_mob'
  | 'necromancer_mob'
  | 'golem_stone'
  | 'frost_wraith'
  | 'boss';

export type BossVariant =
  | 'overlord'
  | 'shadow_blade'
  | 'inferno_titan'
  | 'void_emperor'
  | 'lich_king'
  | 'venom_hydra'
  | 'boss_fire_dragon'
  | 'boss_grand_knight';

export interface SpecialSkillInfo {
  name: string;
  keyLabel?: string;
  cooldownSec?: number;
  triggerEveryShots?: number;
  summary: string;
  badgeColor: string;
}

export interface VehicleConfig {
  id: VehicleId;
  name: string;
  tag: string;
  badgeColor: string;
  unlockCost: number;
  upgradeBaseCost: number;
  speedBonus: number;
  hpBonus: number;
  dmgMult: number;
  bodyColor: string;
  trimColor: string;
  desc: string;
  isNew?: boolean;
  specialSkill: SpecialSkillInfo;
}

export interface GunConfig {
  id: GunId;
  name: string;
  tag: string;
  badgeColor: string;
  unlockCost: number;
  upgradeBaseCost: number;
  dmgMult: number;
  fireRateMult: number;
  pellets: number;
  spread: number;
  bulletColor: string;
  bulletRadius: number;
  isFireball?: boolean;
  aoeRadius?: number;
  pierceBonus?: number;
  desc: string;
  isNew?: boolean;
  specialSkill: SpecialSkillInfo;
  activeSkill: SpecialSkillInfo;
}

export interface HeroConfig {
  id: HeroId;
  name: string;
  title: string;
  stars: number;
  unlockCost: number;
  upgradeCost: number;
  maxHp: number;
  speed: number;
  baseDmg: number;
  critChance: number;
  weapon: string;
  bonusText: string;
  desc: string;
  specialSkill: SpecialSkillInfo;
  palette: {
    helmet: string;
    visor: string;
    tunic: string;
    cape: string;
    skin: string;
  };
}

export interface LevelSkillConfig {
  id: string;
  name: string;
  tag: string;
  color: string;
  desc: string;
  maxStacks: number;
  heroExclusive?: HeroId;
}

export interface SkillStarTierMeta {
  tier: SkillStarTier;
  name: string;
  dmgBonusMult: number;
  extraStacks: number;
  cdrBonus: number;
  critBonus: number;
  aoeMult: number;
  borderColor: string;
  accentColor: string;
  bgGradient: string;
  glowShadow: string;
  bonusTitle: string;
  bonusDesc: string;
}

export interface SkillOffer {
  skill: LevelSkillConfig;
  starTier: SkillStarTier;
}

export interface PersistentState {
  coins: number;
  bestTimeSec: number;
  bestKills: number;
  selectedHeroId: HeroId;
  equippedGunId: GunId;
  equippedVehicleId: VehicleId;
  mountedGunId: GunId;
  unlockedGuns: Record<GunId, boolean>;
  gunLevels: Record<GunId, number>;
  gunStars: Record<GunId, number>;
  unlockedVehicles: Record<VehicleId, boolean>;
  vehicleLevels: Record<VehicleId, number>;
  vehicleStars: Record<VehicleId, number>;
  unlockedHeroes: Record<HeroId, boolean>;
  heroStars: Record<HeroId, number>;
  soundEnabled: boolean;
}

export interface EnemyEntity {
  id: number;
  x: number;
  y: number;
  facingX: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  dmg: number;
  isBoss: boolean;
  bossName?: string;
  bossVariant?: BossVariant;
  telegraphTimer: number;
  telegraphMax: number;
  isBrute: boolean;
  archetype: EnemyArchetype;
  skillCd: number;
  expVal: number;
  hitFlash: number;
  animPhase: number;
  poisonTimer: number;
  poisonDps: number;
  stunTimer: number;
  slowTimer: number;
}

export interface ProjectileEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  dmg: number;
  isCrit: boolean;
  isFireball: boolean;
  projKind:
    | 'bullet'
    | 'hammer'
    | 'kunai'
    | 'arrow'
    | 'bomb'
    | 'silver_piercer'
    | 'plasma_singularity'
    | 'holy_lance'
    | 'phantom_shuriken'
    | 'crescent_slash'
    | 'wind_gust'
    | 'arcane_orb'
    | 'rail_beam'
    | 'cryo_shard'
    | 'homing_rocket'
    | 'tesla_orb'
    | 'dragon_orb'
    | 'laser_bullet'
    | 'orbital_hammer'
    | 'fire_breath'
    | 'dragon_fireball';
  angle?: number;
  spin?: number;
  knockback?: number;
  color: string;
  glowColor?: string;
  starTier?: number;
  life: number;
  maxLife: number;
  pierce: number;
  aoeRadius: number;
  leavesFirePool?: boolean;
  appliesPoison?: boolean;
  appliesFrost?: boolean;
  appliesChain?: boolean;
  isHoming?: boolean;
  isSingularity?: boolean;
  splitCount?: number;
  hitSet: Set<EnemyEntity>;
}

export interface EnemyProjectileEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  dmg: number;
  color: string;
  kind:
    | 'boss_orb'
    | 'hammer'
    | 'kunai'
    | 'arrow'
    | 'bomb'
    | 'void_lance'
    | 'blade_wave'
    | 'frost_shard'
    | 'venom_glob'
    | 'boulder';
  angle?: number;
  spin?: number;
  life: number;
}

export interface HazardZone {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  tickTimer: number;
  dmg: number;
  kind:
    | 'player_fire'
    | 'player_singularity'
    | 'player_holy'
    | 'player_poison_mist'
    | 'player_frost_trap'
    | 'player_frost_mist'
    | 'boss_meteor_warn'
    | 'boss_lava';
  color: string;
  triggered?: boolean;
}

export interface SpikeWallEntity {
  x: number;
  y: number;
  radius: number;
  maxHeight: number;
  eruptDelay: number;
  erupted: boolean;
  life: number;
  maxLife: number;
  tickTimer: number;
  dmg: number;
  color: string;
  tipColor: string;
  starTier: SkillStarTier;
  hitSet: Set<EnemyEntity>;
}

export interface LaserBeamVfx {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface SmitePillarVfx {
  x: number;
  y: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface HawkCompanion {
  x: number;
  y: number;
  orbitAngle: number;
  wingPhase: number;
  attackCd: number;
  facingX: number;
}

export interface ShadowCloneEntity {
  x: number;
  y: number;
  orbitAngle: number;
  throwCd: number;
  facingX: number;
}

export interface CuteChickEntity {
  x: number;
  y: number;
  orbitAngle: number;
  wingPhase: number;
  fanTimer: number;
  fanActiveTimer: number;
  facingX: number;
}

export interface FireDragonCompanion {
  x: number;
  y: number;
  orbitAngle: number;
  wingPhase: number;
  breatheTimer: number;
  facingX: number;
}

export interface LaserSalvoStream {
  remainingPulses: number;
  pulseTimer: number;
  angle: number;
  dmg: number;
  pierce: number;
  color: string;
  glowColor: string;
  radius: number;
  starTier: SkillStarTier;
}

export interface RoadPickupEntity {
  x: number;
  y: number;
  type: 'boss_chest' | 'skill_scroll' | 'heal_kit';
  bobPhase: number;
}

export interface ParticleEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface FloatingTextEntity {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  big?: boolean;
}

export interface LightningArc {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  color?: string;
}

export interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth?: number;
}

export interface DashAfterimage {
  heroId: HeroId;
  x: number;
  y: number;
  facingX: number;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface PlayerRuntime {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingX: number;
  facingDir: FacingDir;
  aimAngle: number;
  armorPct: number;
  radius: number;
  hp: number;
  maxHp: number;
  level: number;
  exp: number;
  expToNext: number;
  speed: number;
  baseDmg: number;
  critChance: number;
  perLevelDmgBonus: number;
  expGainMult: number;
  pickupRadius: number;
  invulnTimer: number;
  shieldTimer: number;
  fireRateBoostTimer: number;
  gunOverdriveTimer: number;
  dragonFireTimer: number;
  dashTimer: number;
  dashCooldown: number;
  dashMaxCooldown: number;
  dashDirX: number;
  dashDirY: number;
  dashTrailTimer: number;
  vehicleSkillCooldown: number;
  vehicleSkillMaxCooldown: number;
  heroSkillCooldown: number;
  heroSkillMaxCooldown: number;
  gunSkillCooldown: number;
  gunSkillMaxCooldown: number;
  whirlwindTimer: number;
  whirlwindTick: number;
  gunShotCounter: number;
  walkPhase: number;
  regenAccum: number;
  skills: Record<string, number>;
  skillStars: Record<string, SkillStarTier>;
  starDmgMult: number;
  starCdrMult: number;
  starAoeMult: number;
}

export interface GameSession {
  heroId: HeroId;
  elapsed: number;
  wave: number;
  kills: number;
  bossKills: number;
  runCoins: number;
  paused: boolean;
  choosingSkill: boolean;
  gameOver: boolean;
  dyingTimer: number;
  deathBurstDone: boolean;
  spawnTimer: number;
  bossTimer: number;
  bossSpawnCount: number;
  attackTimer: number;
  lightningTimer: number;
  orbitAngle: number;
  defaultWeaponOrbitAngle: number;
  arcaneOrbAngle: number;
  guardianAngle: number;
  dragonOrbAngle: number;
  orbitalHammerAngle: number;
  nextEnemyId: number;
  screenShake: number;
  dashAfterimages: DashAfterimage[];
  shockwaves: ShockwaveRing[];
  spikeWalls: SpikeWallEntity[];
  cuteChicks: CuteChickEntity[];
  hawks: HawkCompanion[];
  shadowClones: ShadowCloneEntity[];
  fireDragons: FireDragonCompanion[];
  laserSalvoStreams: LaserSalvoStream[];
  enemyProjectiles: EnemyProjectileEntity[];
  hazardZones: HazardZone[];
  laserBeams: LaserBeamVfx[];
  smitePillars: SmitePillarVfx[];
  skillTimers: {
    defaultWeapon: number;
    hammer: number;
    kunai: number;
    bow: number;
    bomb: number;
    spikeWall: number;
    laserStream: number;
    orbitalHammer: number;
    flameShieldTick: number;
    fireDragon: number;
    earthshaker: number;
    titanCleave: number;
    frostTrap: number;
    tailwind: number;
    poisonMist: number;
    smokeBomb: number;
    frostNova: number;
    laserBeam: number;
    consecration: number;
    smitePillar: number;
    arcaneOrbHit: number;
    overdriveShot: number;
    dragonTick: number;
  };
  player: PlayerRuntime;
  enemies: EnemyEntity[];
  projectiles: ProjectileEntity[];
  expOrbs: Array<{ x: number; y: number; val: number }>;
  roadPickups: RoadPickupEntity[];
  particles: ParticleEntity[];
  floatingTexts: FloatingTextEntity[];
  lightningArcs: LightningArc[];
}

export interface RadarBlip {
  dx: number;
  dy: number;
  kind: 'boss' | 'pickup' | 'enemy';
}

export interface HudSnapshot {
  elapsed: number;
  level: number;
  wave: number;
  kills: number;
  bossKills: number;
  hp: number;
  maxHp: number;
  exp: number;
  expToNext: number;
  totalCoins: number;
  runCoins: number;
  dashCd: number;
  dashMaxCd: number;
  vehCd: number;
  vehMaxCd: number;
  heroCd: number;
  heroMaxCd: number;
  gunSkillCd: number;
  gunSkillMaxCd: number;
  gunCharge: number;
  gunChargeMax: number;
  shieldActive: boolean;
  fireBoostActive: boolean;
  overdriveActive: boolean;
  manualAim: boolean;
  activeSkills: Array<{
    id: string;
    tag: string;
    name: string;
    color: string;
    lv: number;
    starTier: SkillStarTier;
    exclusive?: HeroId;
  }>;
  activeBoss: { name: string; hp: number; maxHp: number; phase2: boolean } | null;
  radarBlips: RadarBlip[];
}
