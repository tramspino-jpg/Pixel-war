export type HeroId =
  | 'warrior'
  | 'ranger'
  | 'thief'
  | 'wizard'
  | 'paladin'
  | 'celestial_god'
  | 'abyss_sovereign'
  | 'eclipse_valkyrie';

export type BiomeId = 'inferno' | 'ice' | 'ocean' | 'desert' | 'abyss_sanctum' | 'forest';

export type DifficultyId = 'easy' | 'normal' | 'hard' | 'super_hard';

export interface DifficultyConfig {
  id: DifficultyId;
  name: string;
  tag: string;
  color: string;
  enemyHpMult: number;
  enemyDmgMult: number;
  bossHpMult: number;
  bossDmgMult: number;
  spawnIntervalMult: number;
  bossTimerMult: number;
  specialMobWeight: number;
  dropLuckMult: number;
  buffRarityMult: number;
  healDropMult: number;
  bossShrineMult: number;
  desc: string;
}

export interface BiomeConfig {
  id: BiomeId;
  name: string;
  subtitle: string;
  badgeColor: string;
  accentColor: string;
  bgGradient: string;
  monsterArmorName: string;
  monsterArmorColor: string;
  specialFeatureName: string;
  specialFeatureDesc: string;
  statName: string;
  statWithoutPenalty: string;
  statWithBonus: string;
  upgradeBaseCost: number;
}

export interface BiomeTerrainFeature {
  id: number;
  x: number;
  y: number;
  radius: number;
  kind:
    | 'lava_pool'
    | 'fire_crystal'
    | 'ice_crystal'
    | 'blizzard_zone'
    | 'whirlpool'
    | 'pearl_bubble'
    | 'quicksand'
    | 'desert_oasis'
    | 'heal_pillar'
    | 'speed_pad'
    | 'rage_altar'
    | 'gift_box'
    | 'mossy_chest'
    | 'ice_water_pit'
    | 'deep_snow'
    | 'flame_zone'
    | 'boss_buff_heal'
    | 'boss_buff_speed'
    | 'boss_buff_dmg'
    | 'mystery_shrine';
  life: number;
  maxLife: number;
  tickTimer: number;
  phase: number;
}

export type VehicleId =
  | 'buggy_scout'
  | 'muscle_drift'
  | 'cyber_racer'
  | 'titan_tank'
  | 'phantom_hover'
  | 'inferno_drill'
  | 'frost_walker'
  | 'mecha_thunder'
  | 'dragon_chariot'
  | 'obsidian_dreadnought'
  | 'tank_iron_bastion'
  | 'tank_inferno_siege'
  | 'tank_cryo_glacier'
  | 'tank_plasma_aegis'
  | 'tank_apocalypse_king'
  | 'tank_titanium_fortress'
  | 'tank_dread_behemoth'
  | 'tank_omega_citadel';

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
  | 'laser_cannon_super'
  | 'abyss_reaper_cannon'
  | 'shock_baton'
  | 'cryo_laser_beam'
  | 'void_katana';

export type VehicleAuxGunId =
  | 'none'
  | 'aux_gatling'
  | 'aux_flame'
  | 'aux_electric'
  | 'aux_laser'
  | 'aux_abyss_beam';

export type VehicleAttachmentId =
  | 'chainsaw'
  | 'barbed_wire'
  | 'ram_spikes'
  | 'tesla_grid'
  | 'spinning_scythes';

export interface VehicleAttachmentConfig {
  id: VehicleAttachmentId;
  name: string;
  tag: string;
  badgeColor: string;
  unlockCost: number;
  upgradeBaseCost: number;
  dmgMult: number;
  radius: number;
  desc: string;
}

export type ShieldId =
  | 'wood_buckler'
  | 'iron_kite'
  | 'steel_tower'
  | 'crimson_aegis'
  | 'frost_barrier'
  | 'thunder_ward'
  | 'dragon_scale'
  | 'celestial_bulwark'
  | 'void_prism'
  | 'ass_dark';

export type BossArmorId =
  | 'none'
  | 'demon_plate'
  | 'shadow_cloak'
  | 'magma_carapace'
  | 'frost_aegis'
  | 'dragon_mail'
  | 'void_overlord';

export type WeaponStance = 'gun' | 'sword' | 'shield';

export type SkillStarTier = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export type FacingDir = 'down' | 'up' | 'left' | 'right';

export type ExhaustSmokeColorId =
  | 'none'
  | 'crimson'
  | 'abyss_purple'
  | 'ice_cyan'
  | 'hell_gold'
  | 'toxic_green'
  | 'void_black'
  | 'rainbow';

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
  | 'witch_poison'
  | 'gunner_raider'
  | 'heavy_gunner'
  | 'sniper_phantom'
  | 'pyro_cultist'
  | 'frost_stalker'
  | 'forest_treant'
  | 'moss_goblin'
  | 'thorn_spider'
  | 'bark_archer'
  | 'spore_mushroom'
  | 'boss';

export type BossVariant =
  | 'overlord'
  | 'shadow_blade'
  | 'inferno_titan'
  | 'void_emperor'
  | 'lich_king'
  | 'venom_hydra'
  | 'boss_fire_dragon'
  | 'sky_fire_dragon'
  | 'boss_grand_knight'
  | 'demon_king'
  | 'frost_emperor'
  | 'flame_lord'
  | 'storm_dragon'
  | 'thunder_colossus'
  | 'abyss_kraken'
  | 'sand_pharaoh'
  | 'blood_valkyrie'
  | 'mech_annihilator'
  | 'fallen_celestial'
  | 'chronos_reaper'
  | 'forest_ancient_king'
  | 'iron_juggernaut'
  | 'solar_seraph'
  | 'plague_monarch'
  | 'void_leviathan';

export type VehicleArmorPlateSlot = 'front' | 'rear' | 'wheels' | 'undercarriage' | 'hull';

export interface VehicleArmorPlateConfig {
  slot: VehicleArmorPlateSlot;
  name: string;
  shortLabel: string;
  baseHp: number;
  deflectChance: number;
  absorbPct: number;
  unlockCost: number;
  upgradeBaseCost: number;
  desc: string;
}

export interface VehicleArmorPlateRuntime {
  slot: VehicleArmorPlateSlot;
  hp: number;
  maxHp: number;
  broken: boolean;
  hitFlash: number;
  equipped?: boolean;
}

export type HeroArmorPieceSlot = 'helm' | 'chest' | 'pauldrons' | 'gauntlets' | 'greaves';

export interface HeroArmorPieceConfig {
  slot: HeroArmorPieceSlot;
  name: string;
  hpBonus: number;
  armorBonus: number;
  dmgPctBonus: number;
  speedBonus: number;
  unlockCost: number;
  desc: string;
}

export interface BossSkillDef {
  id: string;
  name: string;
  pattern: BossPatternType;
  dmgMult: number;
  desc: string;
}

export interface SpecialSkillInfo {
  name: string;
  keyLabel?: string;
  cooldownSec?: number;
  triggerEveryShots?: number;
  summary: string;
  badgeColor: string;
}

export interface TankActiveSkillConfig {
  slot: 0 | 1 | 2 | 3 | 4;
  id: string;
  name: string;
  keyLabel: string;
  cooldownSec: number;
  color: string;
  iconKind: 'laser' | 'ice' | 'fire' | 'shell' | 'armor' | 'nuke' | 'barrage' | 'overdrive';
  summary: string;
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
  weaponSlotsCount: number;
  bodyColor: string;
  trimColor: string;
  desc: string;
  isNew?: boolean;
  isTank?: boolean;
  baseArmorPct?: number;
  tankAmmoBonus?: number;
  tankSkills?: TankActiveSkillConfig[];
  heroRestricted?: HeroId;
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
  isMelee?: boolean;
  isCryoBeam?: boolean;
  aoeRadius?: number;
  pierceBonus?: number;
  desc: string;
  isNew?: boolean;
  heroRestricted?: HeroId;
  biomeAffinity?: BiomeId;
  specialSkill: SpecialSkillInfo;
  activeSkill: SpecialSkillInfo;
}

export interface UnlockableGearSkill {
  tier: 1 | 2 | 3;
  requiredSkillLv: number;
  name: string;
  tag: string;
  color: string;
  summary: string;
}

export interface VehicleAuxGunConfig {
  id: Exclude<VehicleAuxGunId, 'none'>;
  name: string;
  tag: string;
  badgeColor: string;
  barrelColor: string;
  coreColor: string;
  unlockCost: number;
  upgradeBaseCost: number;
  cooldownSec: number;
  dmgMult: number;
  desc: string;
}

export interface ShieldConfig {
  id: ShieldId;
  name: string;
  tag: string;
  badgeColor: string;
  unlockCost: number;
  upgradeBaseCost: number;
  armorBonus: number;
  hpBonus: number;
  reflectDmgMult: number;
  reflectProjectiles: boolean;
  bashRadius: number;
  primaryColor: string;
  trimColor: string;
  coreColor: string;
  desc: string;
}

export interface BossArmorConfig {
  id: Exclude<BossArmorId, 'none'>;
  name: string;
  sourceBossVariant: BossVariant;
  badgeColor: string;
  armorBonus: number;
  hpBonus: number;
  speedBonus: number;
  dmgMultBonus: number;
  styleDesc: string;
  desc: string;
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
  secondSpecialSkill?: SpecialSkillInfo;
  specialtyBiomeId: BiomeId;
  specialtyBuffDesc: string;
  specialtySkillName: string;
  specialtySkillDesc: string;
  exclusiveVehicleId?: VehicleId;
  exclusiveGunId?: GunId;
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
  biomeExclusive?: BiomeId;
  minStar?: SkillStarTier;
  customEffectKind?:
    | 'nuke'
    | 'shockwave'
    | 'multi_laser'
    | 'orbit_mace'
    | 'divine_shield'
    | 'sky_lightning'
    | 'meteor'
    | 'void_slash'
    | 'frost_spike'
    | 'flame_geyser'
    | 'passive_hyper'
    | 'shadow_clone'
    | 'abyss_beam'
    | 'dark_nova'
    | 'boomerang'
    | 'satellite'
    | 'thunder_totem'
    | 'inferno_ring'
    | 'gravity_well'
    | 'ricochet_disc'
    | 'chrono_field'
    | 'acid_rain'
    | 'railgun_turret'
    | 'phoenix_rebirth'
    | 'weapon10_arsenal'
    | 'ultra10_skill'
    | 'ultra11_skill'
    | 'ultra12_immortal'
    | 'biome_mastery';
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

export interface RolledSkillPerk {
  id: string;
  label: string;
  detail: string;
  hpBonus?: number;
  speedBonus?: number;
  dmgPct?: number;
  critPct?: number;
  cdrPct?: number;
  aoePct?: number;
  armorPct?: number;
  healPct?: number;
  pickupBonus?: number;
  extraBullets?: number;
  instantBurst?: 'lightning' | 'shockwave' | 'spikes' | 'nuke' | 'shield';
}

export interface SkillOffer {
  skill: LevelSkillConfig;
  starTier: SkillStarTier;
  perk: RolledSkillPerk;
}

export type AwakenedWeaponId =
  | 'solar_thunder_halberd'
  | 'inferno_saw_tempest'
  | 'void_chrono_scythe'
  | 'plasma_rail_matrix'
  | 'frost_phoenix_crown'
  | 'eclipse_gravity_cannon';

export interface AwakenedFusionConfig {
  id: AwakenedWeaponId;
  name: string;
  tag: string;
  color: string;
  glowColor: string;
  desc: string;
  requiredSkills: [string, string];
  cooldownSec: number;
}

export type SkinSkillEffectKind =
  | 'blaze_meteor_storm'
  | 'frost_glacial_nova'
  | 'divine_holy_judgment'
  | 'cyber_rail_matrix'
  | 'void_abyss_vortex'
  | 'cosmic_dragon_apocalypse';

export interface HeroSkinSkillConfig {
  id: string;
  name: string;
  keyLabel: string;
  cooldownSec: number;
  dmgMult: number;
  badgeColor: string;
  effectKind: SkinSkillEffectKind;
  activeSummary: string;
  passiveName: string;
  passiveSummary: string;
}

export interface HeroSkinConfig {
  id: string;
  heroId: HeroId;
  name: string;
  title: string;
  rarityLabel: string;
  badgeColor: string;
  dropWeight: number;
  motif: 'blaze' | 'frost' | 'void' | 'cyber' | 'divine' | 'cosmic';
  capeColor: string;
  capeDarkColor: string;
  auraColor: string;
  wingColor: string;
  trimColor: string;
  eyeColor: string;
  paletteOverrides: Record<string, string>;
  hpBonus: number;
  dmgPctBonus: number;
  speedBonus: number;
  critBonus: number;
  armorBonus: number;
  unlockCostCoins: number;
  unlockCostDiamonds: number;
  desc: string;
  skinSkill: HeroSkinSkillConfig;
}

export type GearSkinKind = 'vehicle' | 'shield' | 'gun';

export interface GearSkinConfig {
  id: string;
  kind: GearSkinKind;
  itemId: string;
  tier: 1 | 2 | 3;
  name: string;
  rarityLabel: string;
  badgeColor: string;
  unlockCostCoins: number;
  unlockCostDiamonds: number;
  primaryColor: string;
  secondaryColor: string;
  trimColor: string;
  glowColor: string;
  hpBonus: number;
  speedBonus: number;
  dmgPctBonus: number;
  armorBonus: number;
  fireRatePctBonus: number;
  critBonus: number;
  reflectBonus: number;
  desc: string;
}

export type RiskForgeItemKind = 'gun' | 'shield' | 'vehicle' | 'attachment';

export type GachaRewardKind = 'coins' | 'diamonds' | 'gun' | 'shield' | 'vehicle' | 'attachment' | 'skin' | 'gear_skin';

export interface DarkCosmeticState {
  exhaustColor: ExhaustSmokeColorId;
  unlockedSmokeColors: ExhaustSmokeColorId[];
  shadowWingsUnlocked: boolean;
  shadowWingsEnabled: boolean;
  gunShockwaveUnlocked: boolean;
  gunShockwaveEnabled: boolean;
  darkAuraUnlocked: boolean;
  darkAuraEnabled: boolean;
}

export interface PersistentState {
  coins: number;
  diamonds: number;
  gachaKeys: number;
  gachaDailyDate: string;
  gachaDailyCount: number;
  skulls: number;
  darkCoins: number;
  bestTimeSec: number;
  bestKills: number;
  selectedHeroId: HeroId;
  equippedGunId: GunId | 'none';
  secondaryGunId: GunId | 'none';
  equippedVehicleId: VehicleId;
  mountedGunId: GunId | 'none';
  vehicleAuxGunId: VehicleAuxGunId;
  equippedShieldId: ShieldId | 'none';
  equippedArmorId: BossArmorId;
  armorFragments: number;
  darkSteel: number;
  attackPotions: number;
  unlockedGuns: Record<GunId, boolean>;
  gunCounts: Record<string, number>;
  gunLevels: Record<GunId, number>;
  gunStars: Record<GunId, number>;
  gunSkillLevels: Record<GunId, number>;
  unlockedVehicles: Record<VehicleId, boolean>;
  vehicleLevels: Record<VehicleId, number>;
  vehicleStars: Record<VehicleId, number>;
  vehicleArmorLevels: Record<VehicleId, number>;
  vehicleSpeedLevels: Record<VehicleId, number>;
  vehicleSkillLevels: Record<VehicleId, number>;
  unlockedVehicleAuxGuns: Record<VehicleAuxGunId, boolean>;
  vehicleAuxGunLevels: Record<VehicleAuxGunId, number>;
  unlockedShields: Record<ShieldId, boolean>;
  shieldLevels: Record<ShieldId, number>;
  shieldArmorLevels: Record<ShieldId, number>;
  shieldHpLevels: Record<ShieldId, number>;
  shieldReflectLevels: Record<ShieldId, number>;
  unlockedArmors: Record<string, boolean>;
  forgedGuns: Record<string, number>;
  forgedVehicles: Record<string, number>;
  forgedShields: Record<string, number>;
  forgedHeroes: Record<string, number>;
  unlockedHeroes: Record<HeroId, boolean>;
  heroStars: Record<HeroId, number>;
  unlockedSkins: Record<string, boolean>;
  equippedSkins: Record<string, string>;
  unlockedGearSkins: Record<string, boolean>;
  equippedVehicleSkins: Record<string, string>;
  equippedShieldSkins: Record<string, string>;
  equippedGunSkins: Record<string, string>;
  riskStatDeltas: Record<string, number>;
  riskBonusSkills: Record<string, boolean>;
  halfPowerItems: Record<string, boolean>;
  selectedBiomeId: BiomeId;
  biomeMasteryLevels: Record<BiomeId, number>;
  lastGiftClaimAt?: number;
  darkCosmetics: DarkCosmeticState;
  soundEnabled: boolean;
  activeSaveSlot: number;
  accountSlots: Record<number, PersistentState>;
  vehicleGunSlots: Record<string, (GunId | 'none')[]>;
  unlockedAttachments: Record<string, boolean>;
  equippedAttachments: Record<string, boolean>;
  attachmentLevels: Record<string, number>;
  mossyChestsOpened: number;
  defeatedBosses?: Record<string, number>;
  dailyQuests?: DailyQuestProgressState;
  totalKills?: number;
  totalGachaPulls?: number;
  claimedAchievements?: Record<string, boolean>;
  difficulty?: DifficultyId;
  unlockedVehicleArmorPlates?: Record<string, boolean>;
  equippedVehicleArmorPlates?: Record<string, boolean>;
  vehicleArmorPlateLevels?: Record<string, number>;
  unlockedHeroArmorPieces?: Record<string, boolean>;
  equippedHeroArmorPieces?: Record<string, boolean>;
  unlockedWings?: Record<string, boolean>;
  equippedWingId?: string;
  unlockedHeroPhase2?: Record<string, boolean>;
  rememberLoadout?: boolean;
  heroLoadouts?: Record<string, HeroSavedLoadout>;
  unlockedPets?: Record<string, boolean>;
  equippedPetId?: PetId | 'none';
  petFormation?: PetFormation;
  petUpgrades?: Record<string, PetUpgradeState>;
  petLoadout?: PetLoadoutState;
  bestTowerFloor?: number;
  bestBossRushTimeSec?: number;
  bossRushClears?: number;
  totalPerfectDodges?: number;
  claimedTowerMilestones?: Record<string, boolean>;
  unlockedTitles?: Record<string, boolean>;
  equippedTitleId?: string;
  loadoutPresets?: SavedLoadoutPreset[];
  vehicleWeaponFusions?: VehicleWeaponFusion[];
  activeVehicleWeaponFusionId?: string | null;
  unlockedFusionBlueprints?: Record<string, boolean>;
}

export interface VehicleWeaponFusion {
  id: string;
  name: string;
  vehicleId: VehicleId;
  gunId: GunId;
  tier?: 'A' | 'S' | 'SS' | 'SSS';
  blueprintId?: string;
  primaryColor: string;
  secondaryColor: string;
  passiveName: string;
  passiveDesc: string;
  combinedSkillName?: string;
  combinedSkillDesc?: string;
  passiveKind: 'plasma_bolt' | 'cryo_aura' | 'ember_trail' | 'void_siphon' | 'crit_overcharge' | 'rapid_barrage' | 'shock_ram';
  dmgPct: number;
  fireRatePct: number;
  speedBonus: number;
  hpBonus: number;
  armorPct: number;
  critBonus: number;
  aoePct: number;
  createdAt: number;
}

export interface SavedLoadoutPreset {
  id: string;
  name: string;
  heroId: HeroId;
  biomeId?: BiomeId;
  loadout: HeroSavedLoadout;
  updatedAt: number;
}

export interface ShrineChoiceOption {
  id: string;
  title: string;
  tag: string;
  color: string;
  kind: 'pact' | 'blessing';
  boonText: string;
  curseText: string;
  durationSec: number;
  dmgPct?: number;
  critPct?: number;
  fireRatePct?: number;
  speedPct?: number;
  coinsPct?: number;
  takenDmgPct?: number;
  hpDrainPerSec?: number;
  instantHealRatio?: number;
  instantCoins?: number;
  instantExp?: number;
  clearCurses?: boolean;
}

export interface ActiveShrineMod {
  id: string;
  label: string;
  color: string;
  kind: 'boon' | 'curse';
  remainingSec: number;
  maxSec: number;
  dmgPct: number;
  critPct: number;
  fireRatePct: number;
  speedPct: number;
  coinsPct: number;
  takenDmgPct: number;
  hpDrainPerSec: number;
}

export interface ShrineOfferState {
  shrineId: number;
  title: string;
  subtitle: string;
  options: ShrineChoiceOption[];
}

export interface WingConfig {
  id: string;
  name: string;
  tag: string;
  rarity: 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY' | 'MYTHIC';
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  span: number;
  style: 'feather' | 'bat' | 'crystal' | 'cyber' | 'flame' | 'void' | 'divine';
  unlockCostCoins: number;
  unlockCostDiamonds: number;
  hpBonus: number;
  dmgPctBonus: number;
  speedBonus: number;
  armorBonus: number;
  desc: string;
}

export interface CorpseEntity {
  id: number;
  x: number;
  y: number;
  archetype: EnemyArchetype;
  color: string;
  radius: number;
  life: number;
  maxLife: number;
  healPct: number;
  dmgPower: number;
  throwDmg?: number;
  bobPhase?: number;
}

export interface DailyQuestProgressState {
  date: string;
  progress: Record<string, number>;
  claimed: Record<string, boolean>;
}

export type BossPatternType =
  | 'default_salvo'
  | 'spike_walls'
  | 'sonic_knockback'
  | 'laser_12'
  | 'chain_bombs'
  | 'sky_lightning'
  | 'flame_stream'
  | 'death_ray'
  | 'boss_dash'
  | 'boss_bomb_cluster'
  | 'boss_shield'
  | 'boss_spike_cross'
  | 'boss_fire_wall'
  | 'boss_death_laser'
  | 'boss_shuriken_storm'
  | 'boss_10_light_rays'
  | 'boss_heal_ring'
  | 'boss_hyper_spread'
  | 'boss_meteor_rain'
  | 'boss_frost_nova'
  | 'boss_black_hole'
  | 'boss_orbit_hammers'
  | 'boss_earthquake'
  | 'boss_chain_lightning'
  | 'venom_hydra'
  | 'blade_tempest'
  | 'boss_10_star_apocalypse'
  | 'boss_crimson_vortex'
  | 'boss_meteor_barrage_12'
  | 'boss_cross_laser_grid'
  | 'boss_void_clones'
  | 'boss_acid_swamp'
  | 'boss_iron_cage'
  | 'boss_homing_skulls'
  | 'boss_solar_flare'
  | 'boss_thunder_prison'
  | 'boss_fan_of_knives'
  | 'boss_frost_blizzard'
  | 'boss_hellfire_dragon'
  | 'boss_gravity_crush'
  | 'boss_blade_pentagram'
  | 'boss_boulder_avalanche'
  | 'boss_necromancer_horde'
  | 'boss_plasma_nova'
  | 'boss_blood_sacrifice'
  | 'boss_mirror_barrage'
  | 'boss_apocalypse_skyfall'
  | 'boss_abyss_eyebeam'
  | 'boss_blood_pentagram'
  | 'boss_skull_frenzy'
  | 'boss_5_portals'
  | 'boss_demon_king_shadow_dash_barrage'
  | 'boss_demon_king_hell_pillars'
  | 'boss_demon_king_abyss_scythes'
  | 'boss_demon_king_cataclysm_cross'
  | 'boss_fire_dragon_breath'
  | 'boss_fire_dragon_meteor_swarm'
  | 'boss_fire_dragon_wing_gust'
  | 'boss_dragon_inferno_sweep'
  | 'boss_aerial_dive_slam'
  // 20 brand-new Boss attack patterns
  | 'boss_vine_snare'
  | 'boss_spore_cloud'
  | 'boss_root_spikes'
  | 'boss_leaf_hurricane'
  | 'boss_iron_barrage'
  | 'boss_mortar_rain'
  | 'boss_turret_ring'
  | 'boss_steel_charge'
  | 'boss_solar_cross'
  | 'boss_holy_nova'
  | 'boss_dawn_pillars'
  | 'boss_light_prison'
  | 'boss_plague_wave'
  | 'boss_venom_meteors'
  | 'boss_toxic_spiral'
  | 'boss_swarm_burst'
  | 'boss_void_rift'
  | 'boss_gravity_vortex'
  | 'boss_star_collapse'
  | 'boss_cosmic_beams';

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
  isSummonedBoss?: boolean;
  hasTriggeredPhase2Portals?: boolean;
  bossName?: string;
  bossVariant?: BossVariant;
  bossPattern?: BossPatternType;
  bossPatternTick?: number;
  bossPlates?: number;
  bossPlateAngle?: number;
  bossDeathRayAngle?: number;
  bossDeathRayTimer?: number;
  bossChainCastRemaining?: number;
  bossChainCastTimer?: number;
  bossShieldTimer?: number;
  bossReflectShieldTimer?: number;
  bossReflectCooldown?: number;
  bossFogCooldown?: number;
  bossLaserEnergy?: number;
  bossChargeLaserTimer?: number;
  bossChargeLaserMax?: number;
  bossFireLaserTimer?: number;
  bossFireLaserMax?: number;
  bossLaserAngle?: number;
  bossChargeOrbRadius?: number;
  bossLaserHitTick?: number;
  bossHealTimer?: number;
  bossDashTimer?: number;
  bossDashVx?: number;
  bossDashVy?: number;
  bossAuraAngle?: number;
  boss10StarTimer?: number;
  bossLife?: 1 | 2;
  bossHasSecondLife?: boolean;
  bossInitialMaxHp?: number;
  bossReviveTimer?: number;
  bossChaosFireTimer?: number;
  bossChaosDashCd?: number;
  bossArmorPct?: number;
  bossFrenzyDashCount?: number;
  isFlyingBoss?: boolean;
  bossFlightAlt?: number;
  bossFlightTimer?: number;
  bossDivePending?: boolean;
  bossBreathTimer?: number;
  bossBreathAngle?: number;
  bossBreathDir?: number;
  bossPortalTimer?: number;
  bossLevel2Armor?: boolean;
  bossSpeedBuffTimer?: number;
  bossDmgBuffTimer?: number;
  bossCurrentSkillName?: string;
  mobShieldTimer?: number;
  mobDashTimer?: number;
  mobDashVx?: number;
  mobDashVy?: number;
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
  biomeFlavor?: BiomeId;
  biomeTraitTimer?: number;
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
    | 'nuke'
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
    | 'dragon_fireball'
    | 'abyss_orb'
    | 'crimson_slash'
    | 'boomerang_scythe'
    | 'saw_disc'
    | 'phoenix_flame'
    | 'sniper_piercer';
  angle?: number;
  spin?: number;
  knockback?: number;
  color: string;
  glowColor?: string;
  starTier?: number;
  sourceLabel?: string;
  sourceCategory?: DamageStatEntry['category'];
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
  boomerangReturn?: boolean;
  ricochetLeft?: number;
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
    | 'boulder'
    | 'boss_flame'
    | 'shuriken'
    | 'laser_10'
    | 'cluster_bomb'
    | 'chain_spark'
    | 'mob_bullet'
    | 'poison_potion'
    | 'sniper_beam'
    | 'frost_bolt'
    | 'thunder_orb';
  angle?: number;
  spin?: number;
  homing?: number;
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
    | 'player_abyss_pool'
    | 'player_acid_pool'
    | 'player_chrono_field'
    | 'boss_meteor_warn'
    | 'boss_lightning_warn'
    | 'boss_bomb_warn'
    | 'boss_lava'
    | 'boss_spike_warn'
    | 'boss_heal_circle'
    | 'boss_fire_wall'
    | 'boss_black_hole'
    | 'boss_earthquake_warn'
    | 'boss_acid_pool';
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
  isEnemySpike?: boolean;
  hitSet: Set<EnemyEntity>;
}

export interface EarthWallEntity {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  angle: number;
  hp: number;
  maxHp: number;
  life: number;
  maxLife: number;
  color: string;
  hitFlash: number;
}

export interface TentacleStrikeEntity {
  id: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  life: number;
  maxLife: number;
  color: string;
  coreColor: string;
  width: number;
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

export interface DarkTrailMark {
  x: number;
  y: number;
  radius: number;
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

export interface VoidPortalEntity {
  id: number;
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  bossVariant?: BossVariant;
  spawnedBoss?: boolean;
  angle?: number;
  spawnDelay?: number;
  bossSummonsLeft?: number;
  kind?: 'boss' | 'ally';
  color?: string;
  phase?: number;
  portalBossMult?: number;
}

export interface ShadowBossSummon {
  id: number;
  x: number;
  y: number;
  variant: BossVariant;
  name: string;
  color: string;
  life: number;
  maxLife: number;
  attackTimer: number;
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
  type:
    | 'boss_chest'
    | 'god_chest'
    | 'skill_scroll'
    | 'heal_kit'
    | 'skull_bone'
    | 'coin_drop'
    | 'coin_jackpot'
    | 'armor_fragment'
    | 'boss_armor'
    | 'diamond_gem'
    | 'gacha_key';
  bobPhase: number;
  val?: number;
  armorId?: BossArmorId;
  spawnAge?: number;
  vx?: number;
  vy?: number;
  z?: number;
  vz?: number;
}

export type CasingStyle =
  | 'brass'
  | 'shotgun_red'
  | 'rifle_gold'
  | 'plasma_cell'
  | 'cryo_vial'
  | 'missile_tube'
  | 'rail_slug'
  | 'abyss_shard'
  | 'laser_core'
  | 'mag_box';

export interface ParticleEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  particleKind?: 'pixel' | 'spark' | 'smoke' | 'crit_shard' | 'trail' | 'flash' | 'ember' | 'casing';
  drag?: number;
  rot?: number;
  vrot?: number;
  gravity?: number;
  groundY?: number;
  bounces?: number;
  casingStyle?: CasingStyle;
  secondaryColor?: string;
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
  speedBoostTimer: number;
  dmgBoostTimer: number;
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
  heroSkill2Cooldown: number;
  heroSkill2MaxCooldown: number;
  skinSkillCooldown: number;
  skinSkillMaxCooldown: number;
  gunSkillCooldown: number;
  gunSkillMaxCooldown: number;
  whirlwindTimer: number;
  whirlwindTick: number;
  gunShotCounter: number;
  walkPhase: number;
  regenAccum: number;
  skills: Record<string, number>;
  skillStars: Record<string, SkillStarTier>;
  highestSkillStar: SkillStarTier;
  hasMysticCircle: boolean;
  starDmgMult: number;
  starCdrMult: number;
  starAoeMult: number;
  slowTimer?: number;
  weaponMode: WeaponStance;
  swordSlashTimer: number;
  swordSlashAngle: number;
  swordAutoCd: number;
  shieldStanceBashCd: number;
  shieldBlockFlash: number;
  isFlyingAerial?: boolean;
  aerialFlightTimer?: number;
  aerialStrikeTimer?: number;
  immortalSpikeShieldTimer?: number;
  immortalGodAuraTimer?: number;
  immortalSpikeAngle?: number;
  stamina: number;
  maxStamina: number;
  staminaDrainRate: number;
  tankHatchOpen?: boolean;
  tankSkillCooldowns?: [number, number, number, number, number];
  tankCannonTimer?: number;
  tankCannonStep?: number;
  tankFortressTimer?: number;
  freezeGauge?: number;
  frozenTimer?: number;
  burnTimer?: number;
  poisonTimer?: number;
  poisonDps?: number;
  inSpecialtyBiome?: boolean;
  specialtySkillCd?: number;
  specialtySkillMaxCd?: number;
}

export interface GameSession {
  heroId: HeroId;
  heroStars?: number;
  biomeId: BiomeId;
  difficulty: DifficultyId;
  elapsed: number;
  wave: number;
  kills: number;
  bossKills: number;
  portalBossKills?: number;
  defeatedBosses?: Record<string, number>;
  comboKills: number;
  comboTimer: number;
  bestCombo: number;
  runCoins: number;
  runDiamonds: number;
  runGachaKeys: number;
  runSkulls: number;
  runArmorFragments: number;
  lootedArmors: BossArmorId[];
  lootedVehiclePlates?: VehicleArmorPlateSlot[];
  paused: boolean;
  autoFirePaused: boolean;
  viewMode: 'topdown' | 'character_pov';
  choosingSkill: boolean;
  gameOver: boolean;
  dyingTimer: number;
  deathBurstDone: boolean;
  deathTombstone?: {
    x: number;
    y: number;
    dropY: number;
    vy: number;
    landed: boolean;
    impactTime: number;
    crackSeed: number;
  };
  spawnTimer: number;
  bossTimer: number;
  bossSpawnCount: number;
  lastDemonKingWave?: number;
  attackTimer: number;
  attackCycleMax?: number;
  gunMagAmmo?: number;
  gunMagMax?: number;
  gunMagWeaponId?: string;
  gunReloadTimer?: number;
  gunReloadDuration?: number;
  gunReloadColor?: string;
  gunReloadFlashTimer?: number;
  gunRecoilTimer?: number;
  lightningTimer: number;
  orbitAngle: number;
  defaultWeaponOrbitAngle: number;
  arcaneOrbAngle: number;
  guardianAngle: number;
  dragonOrbAngle: number;
  orbitalHammerAngle: number;
  mysticCircleAngle: number;
  maceOrbitAngle: number;
  infernoRingAngle: number;
  satelliteAngle: number;
  nextEnemyId: number;
  screenShake: number;
  biomeFeatures: BiomeTerrainFeature[];
  biomeFeatureTimer: number;
  biomeCurrentAngle: number;
  desertWindGustTimer: number;
  desertWindPhase: number;
  desertWindActive: boolean;
  vehicleAuxAngle: number;
  spikeRingTick: number;
  dashAfterimages: DashAfterimage[];
  shockwaves: ShockwaveRing[];
  spikeWalls: SpikeWallEntity[];
  earthWalls: EarthWallEntity[];
  tentacleStrikes: TentacleStrikeEntity[];
  vehiclePlatesHp: Record<VehicleArmorPlateSlot, VehicleArmorPlateRuntime>;
  cuteChicks: CuteChickEntity[];
  hawks: HawkCompanion[];
  shadowClones: ShadowCloneEntity[];
  fireDragons: FireDragonCompanion[];
  laserSalvoStreams: LaserSalvoStream[];
  enemyProjectiles: EnemyProjectileEntity[];
  hazardZones: HazardZone[];
  laserBeams: LaserBeamVfx[];
  smitePillars: SmitePillarVfx[];
  darkTrailMarks: DarkTrailMark[];
  voidPortals: VoidPortalEntity[];
  shadowBossSummons: ShadowBossSummon[];
  allySkulls: AllySkullMinion[];
  skullCommandMode: SkullCommandMode;
  attachmentAngle: number;
  attachmentTick: number;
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
    mysticTick: number;
    darkTrailTick: number;
    smokeExhaustTick: number;
    highTierBurst: number;
    maceTick: number;
    abyssSkillTick: number;
    newSkillTick: number;
    w10ArsenalTick: number;
    ultra10Tick: number;
    ultra11Tick: number;
    phoenixCd: number;
    godChestTimer: number;
    abAutoNukeTimer: number;
    abEyeLaserTimer: number;
    abEyeLaserBurstCount: number;
    abDarkCircleTick: number;
    abTrailDmgTick: number;
    abDarkVolleyTimer: number;
    abShockwaveTimer: number;
    abLaserDomeTimer: number;
    vehicleAuxCd: number;
    riskSkillTick: number;
    skinSkillTick: number;
    holyLance: number;
    evCrescent: number;
    evZenithNova: number;
  };
  player: PlayerRuntime;
  enemies: EnemyEntity[];
  projectiles: ProjectileEntity[];
  expOrbs: Array<{ x: number; y: number; val: number }>;
  roadPickups: RoadPickupEntity[];
  particles: ParticleEntity[];
  floatingTexts: FloatingTextEntity[];
  lightningArcs: LightningArc[];
  vehicleHp: number;
  vehicleMaxHp: number;
  vehicleDestroyed: boolean;
  phase2Active: boolean;
  phase2TransformTimer: number;
  phase2UsedHeroes?: Partial<Record<HeroId, boolean>>;
  corpses: CorpseEntity[];
  carriedCorpse: CorpseEntity | null;
  skyLightningCd: number;
  skyLightningMaxCd: number;
  skyFireballCd: number;
  skyFireballMaxCd: number;
  skyBeamCd: number;
  skyBeamMaxCd: number;
  ultraSpecialCd: number;
  ultraSpecialMaxCd: number;
  attackPotionCd: number;
  corpseBuffTimer: number;
  corpseNextId: number;
  spawnEntrance?: SpawnEntranceState | null;
  groundCraters?: GroundCrater[];
  pet?: PetRuntime | null;
  destructibles?: DestructibleProp[];
  destructibleTimer?: number;
  destructibleNextId?: number;
  bossTelegraphs?: BossTelegraphZone[];
  bossTelegraphNextId?: number;
  bossPhase2Banner?: { text: string; color: string; timer: number; maxTimer: number } | null;
  bossTelegraphSfxCd?: number;
  weatherFlashAlpha?: number;
  damageStats?: Record<string, DamageStatEntry>;
  activeDamageSource?: {
    key: string;
    label: string;
    category: DamageStatEntry['category'];
    color: string;
  } | null;
  bossFogTimer?: number;
  bossFogMaxTimer?: number;
  gameMode?: GameMode;
  hitstopTimer?: number;
  impactFlashAlpha?: number;
  impactFlashColor?: string;
  perfectDodgeCd?: number;
  perfectDodgeCount?: number;
  comboFinisherCd?: number;
  comboFinisherReady?: boolean;
  runDarkSteel?: number;
  towerFloor?: number;
  towerKillsOnFloor?: number;
  towerKillsNeeded?: number;
  towerBossSpawned?: boolean;
  towerFloorBanner?: { text: string; timer: number; maxTimer: number } | null;
  bossRushIndex?: number;
  bossRushTotal?: number;
  bossRushNextTimer?: number;
  bossRushVictory?: boolean;
  bossRushBanner?: { text: string; timer: number; maxTimer: number } | null;
  valkyrieForm?: 'solar' | 'eclipse';
  valkyrieEnergy?: number;
  valkyrieTransformCd?: number;
  valkyrieTransformMaxCd?: number;
  valkyrieTransformTimer?: number;
  awakenedWeapons?: AwakenedWeaponId[];
  customAwakenedWeapons?: CustomAwakenedWeapon[];
  fusedCoreIds?: string[];
  awakenedTimers?: Record<string, number>;
  awakenedBanner?: { id: string; name: string; desc: string; color: string; colorB?: string; timer: number; maxTimer: number } | null;
  activeShrineMods?: ActiveShrineMod[];
  shrineOffer?: ShrineOfferState | null;
  shrineSpawnTimer?: number;
  shrineClaimedCount?: number;
}

export type CustomAwakenedStyle =
  | 'starburst_tempest'
  | 'twin_orbital_beam'
  | 'void_meteor_storm'
  | 'hyper_nova_scythe';

export interface CustomAwakenedWeapon {
  id: string;
  name: string;
  tag: string;
  desc: string;
  coreAId: string;
  coreBId: string;
  coreAName: string;
  coreBName: string;
  color: string;
  colorB: string;
  style: CustomAwakenedStyle;
  cooldownSec: number;
}

export interface FusionCoreCandidate {
  id: string;
  name: string;
  kind: 'skill' | 'weapon';
  level: number;
  maxLevel: number;
  color: string;
  tag: string;
}

export interface RadarBlip {
  dx: number;
  dy: number;
  kind: 'boss' | 'pickup' | 'god_chest' | 'enemy' | 'skull' | 'armor_loot' | 'diamond' | 'shrine';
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
  totalDiamonds: number;
  runDiamonds: number;
  totalGachaKeys: number;
  runGachaKeys: number;
  runSkulls: number;
  runArmorFragments: number;
  lootedArmorsCount: number;
  weaponMode: WeaponStance;
  hasShield: boolean;
  shieldName: string;
  secondaryGunName: string;
  dashCd: number;
  dashMaxCd: number;
  vehCd: number;
  vehMaxCd: number;
  heroCd: number;
  heroMaxCd: number;
  hero2Cd: number;
  hero2MaxCd: number;
  hasSecondHeroSkill: boolean;
  skinSkill?: {
    id: string;
    name: string;
    color: string;
    cd: number;
    maxCd: number;
    passiveName: string;
    summary: string;
  } | null;
  gunSkillCd: number;
  gunSkillMaxCd: number;
  gunCharge: number;
  gunChargeMax: number;
  gunMagAmmo?: number;
  gunMagMax?: number;
  gunReloadPct?: number;
  gunReloading?: boolean;
  gunChamberPct?: number;
  activeHybridName?: string;
  activeHybridColorA?: string;
  activeHybridColorB?: string;
  activeHybridPassive?: string;
  stamina: number;
  maxStamina: number;
  shieldActive: boolean;
  fireBoostActive: boolean;
  overdriveActive: boolean;
  hasMysticCircle: boolean;
  highestStar: SkillStarTier;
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
  activeBoss: {
    name: string;
    hp: number;
    maxHp: number;
    phase2: boolean;
    bossLife?: 1 | 2;
    hasSecondLife?: boolean;
    bossVariant?: BossVariant;
    bossArmorPct?: number;
  } | null;
  radarBlips: RadarBlip[];
  biomeId: BiomeId;
  biomeName: string;
  biomeMasteryLv: number;
  biomeStatusLabel: string;
  biomePenaltyActive: boolean;
  desertWindActive?: boolean;
  vehicleAuxGunName?: string;
  vehicleAuxGunColor?: string;
  speedBoostActive: boolean;
  dmgBoostActive: boolean;
  comboKills: number;
  comboTimer: number;
  autoFirePaused: boolean;
  viewMode: 'topdown' | 'character_pov';
  aerialFlightTimer?: number;
  immortalSpikeShieldTimer?: number;
  immortalGodAuraTimer?: number;
  allySkullsCount?: number;
  skullCommandMode?: SkullCommandMode;
  isTank?: boolean;
  tankHatchOpen?: boolean;
  tankSkills?: Array<{
    id: string;
    name: string;
    keyLabel: string;
    color: string;
    iconKind: string;
    cd: number;
    maxCd: number;
    summary: string;
  }>;
  difficulty: DifficultyId;
  freezeGauge: number;
  frozenTimer: number;
  burnTimer: number;
  inSpecialtyBiome: boolean;
  specialtySkillCd: number;
  specialtySkillMaxCd: number;
  specialtySkillName: string;
  vehiclePlates: Array<{
    slot: VehicleArmorPlateSlot;
    name: string;
    hp: number;
    maxHp: number;
    broken: boolean;
    equipped: boolean;
  }>;
  vehicleHp: number;
  vehicleMaxHp: number;
  vehicleDestroyed: boolean;
  vehicleName: string;
  phase2Active: boolean;
  phase2Available: boolean;
  phase2Transforming: boolean;
  carriedCorpse: {
    archetype: EnemyArchetype;
    color: string;
    healPct: number;
  } | null;
  nearCorpse: boolean;
  corpseBuffTimer: number;
  skyLightningCd: number;
  skyLightningMaxCd: number;
  skyFireballCd: number;
  skyFireballMaxCd: number;
  skyBeamCd: number;
  skyBeamMaxCd: number;
  ultraSpecialCd: number;
  ultraSpecialMaxCd: number;
  attackPotions: number;
  attackPotionCd: number;
  activeWingId?: string;
  petStatus?: {
    petId: PetId;
    name: string;
    level?: number;
    tierLabel?: string;
    hp: number;
    maxHp: number;
    alive: boolean;
    respawnTimer: number;
    formation: PetFormation;
    skillName: string;
    skillCd: number;
    skillMaxCd: number;
    glowColor: string;
  } | null;
  bossPhase2Banner?: {
    text: string;
    color: string;
    ratio: number;
  } | null;
  dpsBreakdown?: DamageStatEntry[];
  skyPhaseLabel?: string;
  bossFogActive?: boolean;
  gameMode?: GameMode;
  perfectDodgeCount?: number;
  comboFinisherReady?: boolean;
  comboFinisherCd?: number;
  runDarkSteel?: number;
  towerFloor?: number;
  towerKillsOnFloor?: number;
  towerKillsNeeded?: number;
  towerFloorBanner?: { text: string; ratio: number } | null;
  bossRushIndex?: number;
  bossRushTotal?: number;
  bossRushNextTimer?: number;
  bossRushVictory?: boolean;
  bossRushBanner?: { text: string; ratio: number } | null;
  valkyrieForm?: 'solar' | 'eclipse';
  valkyrieEnergy?: number;
  valkyrieTransformCd?: number;
  valkyrieTransformMaxCd?: number;
  awakenedWeapons?: Array<{
    id: string;
    name: string;
    tag: string;
    color: string;
    colorB?: string;
    isCustom?: boolean;
  }>;
  fusionReadyCount?: number;
  fusionCandidates?: FusionCoreCandidate[];
  awakenedBanner?: {
    id: string;
    name: string;
    desc: string;
    color: string;
    colorB?: string;
    ratio: number;
  } | null;
  activeShrineMods?: Array<{
    id: string;
    label: string;
    color: string;
    kind: 'boon' | 'curse';
    remainingSec: number;
    ratio: number;
  }>;
  shrineOffer?: ShrineOfferState | null;
}

export interface DamageStatEntry {
  key: string;
  label: string;
  category: 'weapon' | 'skill' | 'pet' | 'vehicle' | 'other';
  totalDmg: number;
  hits: number;
  crits: number;
  maxHit: number;
  color: string;
}

export type GraphicsQualityPreset = 'high' | 'balanced' | 'smooth';

export interface GameViewSettings {
  cameraZoom: number;
  heroScale: number;
  showFps: boolean;
  dynamicFogEnabled: boolean;
  fogIntensity: number;
  skyCycleEnabled: boolean;
  screenShakeEnabled: boolean;
  showDamageNumbers: boolean;
  showBossTelegraphs: boolean;
  graphicsQuality: GraphicsQualityPreset;
  compactMobileHud: boolean;
}

export type SkullCommandMode = 'cursor' | 'guard' | 'hunt';

export interface AllySkullMinion {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  dmg: number;
  life: number;
  maxLife: number;
  attackCd: number;
  biteTimer: number;
  phase: number;
  facingX: number;
  variant: 'crimson_skull' | 'bone_knight' | 'void_bat';
}

export type PetId =
  | 'mini_buggy'
  | 'mini_tank'
  | 'abyss_rover'
  | 'sky_drone'
  | 'frost_wisp'
  | 'solar_phoenix';

export type PetFormation = 'orbit' | 'vanguard' | 'flank' | 'guard';

export type PetActiveSkillKind =
  | 'rocket_volley'
  | 'armor_bastion'
  | 'abyss_vortex'
  | 'emp_sweep'
  | 'frost_nova'
  | 'solar_flare';

export interface PetConfig {
  id: PetId;
  name: string;
  tag: string;
  kind: 'vehicle' | 'flying';
  unlockCostCoins: number;
  unlockCostDiamonds: number;
  baseHp: number;
  baseDmg: number;
  baseSpeed: number;
  baseRange: number;
  baseArmor: number;
  primaryColor: string;
  secondaryColor: string;
  trimColor: string;
  glowColor: string;
  desc: string;
  activeSkillName: string;
  activeSkillKind: PetActiveSkillKind;
  activeSkillCooldown: number;
  activeSkillDesc: string;
}

export interface PetUpgradeState {
  level?: number;
  rangeLv: number;
  speedLv: number;
  dmgLv: number;
  hpLv: number;
  armorLv: number;
  reflectLv: number;
}

export interface PetLoadoutState {
  equippedGunId: GunId | 'none';
  secondaryGunId: GunId | 'none';
  equippedShieldId: ShieldId | 'none';
  equippedVehicleId: VehicleId | 'none';
  equippedArmorId: BossArmorId;
  equippedWingId: string;
  equippedAttachments: Record<string, boolean>;
  equippedHeroArmorPieces: Record<string, boolean>;
}

export interface HeroSavedLoadout {
  equippedGunId: GunId | 'none';
  secondaryGunId: GunId | 'none';
  equippedVehicleId: VehicleId;
  mountedGunId: GunId | 'none';
  vehicleAuxGunId: VehicleAuxGunId;
  equippedShieldId: ShieldId | 'none';
  equippedArmorId: BossArmorId;
  equippedWingId: string;
  equippedAttachments: Record<string, boolean>;
  equippedHeroArmorPieces: Record<string, boolean>;
  equippedVehicleArmorPlates: Record<string, boolean>;
  vehicleGunSlots?: (GunId | 'none')[];
  equippedPetId: PetId | 'none';
  petLoadout: PetLoadoutState;
}

export interface PetRuntime {
  petId: PetId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingX: number;
  facingDir: FacingDir;
  aimAngle: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  walkPhase: number;
  hoverPhase: number;
  fireCd: number;
  secFireCd: number;
  attAngle: number;
  attTick: number;
  hitFlash: number;
  shieldFlash: number;
  activeSkillCd: number;
  activeSkillMaxCd: number;
  activeSkillTimer: number;
  formation: PetFormation;
}

export interface DestructibleProp {
  id: number;
  kind: 'crate' | 'barrel' | 'crystal' | 'treasure_chest';
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  biomeId: BiomeId;
  hitFlash: number;
  rewardTier: 1 | 2 | 3;
  phase: number;
}

export interface BossTelegraphZone {
  id: number;
  kind: 'circle' | 'line' | 'ring';
  x: number;
  y: number;
  angle: number;
  radius: number;
  length: number;
  width: number;
  timer: number;
  maxTimer: number;
  color: string;
  label?: string;
}

export interface SpawnEntranceState {
  heroId: HeroId;
  elapsed: number;
  duration: number;
  startX: number;
  startY: number;
  flashFired: boolean;
  burstFired: boolean;
  landed: boolean;
  flashAlpha: number;
  skyDropY: number;
  flashColor: string;
}

export interface GroundCrater {
  x: number;
  y: number;
  radius: number;
  seed: number;
  heroId: HeroId;
  color: string;
  glowColor: string;
  life: number;
  maxLife: number;
}

export type GameMode = 'survival' | 'boss_rush' | 'endless_tower';

export interface RunMatchSummary {
  heroId: HeroId;
  biomeId: BiomeId;
  mode: GameMode;
  difficulty: DifficultyId;
  wave: number;
  elapsedSec: number;
  kills: number;
  bossKills: number;
  totalDmg: number;
  overallDps: number;
  topWeaponLabel: string;
  perfectDodges: number;
  towerFloor: number;
  titleLabel?: string;
  createdAtMs: number;
}

export interface LeaderboardEntry extends RunMatchSummary {
  id: string;
  ownerUid: string;
  displayName: string;
  titleLabel?: string;
}

export interface MatchHistoryEntry extends RunMatchSummary {
  id: string;
  ownerUid?: string;
}


