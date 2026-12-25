import React, { useEffect, useRef, useState } from 'react';
import { HudSparkles } from './HudSparkles';
import { AlertTriangle, BookOpen, Car, ChevronLeft, ChevronRight, Cloud, Crosshair, Crown, Diamond, Feather, Flame, Hammer, KeyRound, LogIn, LogOut, Maximize2, Music, PackageOpen, Play, RotateCw, ScrollText, Shield, ShieldAlert, Skull, SlidersHorizontal, Sparkles, Swords, Trophy, User, Volume2, VolumeX, Wrench, X } from 'lucide-react';
import {
  BIOMES,
  DARK_COSMETIC_COSTS,
  DARK_SMOKE_COLORS,
  DEFAULT_PERSISTENT_STATE,
  DIFFICULTIES,
  DEFAULT_PET_UPGRADES,
  getBiomeById,
  getBossArmorById,
  getDifficultyById,
  getEquippedGunStats,
  getEquippedMeleeId,
  getEquippedShieldStats,
  getEquippedVehicleStats,
  getFusionCodexBonus,
  getGunById,
  getHeroById,
  getHeroComputedStats,
  getHeroSkinById,
  getPetById,
  getPetComputedStats,
  getPetLevelUpgradeCost,
  getVehicleAuxGunById,
  getVehicleById,
  GUNS,
  HERO_STAR_EVOLUTIONS,
  HEROES,
  PET_MAX_LEVEL,
  PETS,
  SHIELDS,
  SKILL_POOL,
  SKILL_STAR_TIERS,
  SKULL_TO_DARK_COIN_RATE,
  switchHeroWithRemember,
  syncCurrentHeroLoadout,
  VEHICLE_ATTACHMENTS,
  VEHICLES,
} from '../data/gameData';
import { countClaimableDailyQuests } from '../data/dailyQuestsData';
import {
  countClaimableAchievements,
  countClaimableTowerMilestones,
  getTitleById,
} from '../data/progressionData';
import {
  BiomeId,
  BossVariant,
  DifficultyId,
  EnemyArchetype,
  ExhaustSmokeColorId,
  FacingDir,
  GameMode,
  GunId,
  HeroId,
  PersistentState,
  SkillStarTier,
} from '../types/game';
import { ActiveSessionAccountRef } from '../utils/adminAccounts';
import { sanitizeAvatarUrl } from '../utils/passwordCrypto';
import { audioEngine } from '../utils/audio';
import { AchievementModal } from './AchievementModal';
import { CodexModal } from './CodexModal';
import { DailyQuestsModal } from './DailyQuestsModal';
import { ForgeModal } from './ForgeModal';
import { GachaModal } from './GachaModal';
import { LeaderboardModal } from './LeaderboardModal';
import { LoadoutPresetsBar } from './LoadoutPresetsBar';
import { FusionCodexModal } from './FusionCodexModal';
import { VehicleWeaponFusionLab } from './VehicleWeaponFusionLab';
import { MossyChestModal } from './MossyChestModal';
import { PetModal, PetPreviewCanvas } from './PetModal';
import { ShopModal, ShopMode } from './ShopModal';
import { BiomePreviewCanvas, EnemyPreviewCanvas, HeroPreviewCanvas, LoadoutComboPreview, SkillSimulatorCanvas } from './SpritePreview';

const BESTIARY_LIST: Array<{
  name: string;
  role: string;
  desc: string;
  archetype: EnemyArchetype;
  bossVariant?: BossVariant;
  color: string;
}> = [
  { name: 'Plague Zombie', role: 'Melee · Wave 1+', desc: 'Charges in packs at average speed.', archetype: 'zombie', color: '#a9e34b' },
  { name: 'Shield Skeleton Knight', role: 'Armored · Wave 1+', desc: 'Skel warrior with sword & heavy shield.', archetype: 'skeleton_knight', color: '#dee2e6' },
  { name: 'Blood Fiend Bat', role: 'Flying · Wave 1+', desc: 'Swarming flying beast from unpredictable angles.', archetype: 'blood_bat', color: '#ff6b6b' },
  { name: 'Venom Slime', role: 'Creature · Wave 2+', desc: 'Bouncing blob radiating toxic slime.', archetype: 'slime_venom', color: '#40c057' },
  { name: 'Hammer Orc Thrower', role: 'Thrower · Wave 2+', desc: 'Swings and throws heavy spinning battle hammers.', archetype: 'thrower_hammer', color: '#ffa94d' },
  { name: 'Kunai Assassin', role: 'Ranged · Wave 2+', desc: 'Maintains distance and throws fast double kunai.', archetype: 'thrower_kunai', color: '#63e6be' },
  { name: 'Armored Brute', role: 'Heavy · Wave 2+', desc: 'Wields a colossal spiked club with thick armor.', archetype: 'brute', color: '#adb5bd' },
  { name: 'Wild Elf Archer', role: 'Sniper · Wave 3+', desc: 'Fires accurate poison arrows from long range.', archetype: 'archer_mob', color: '#a9e34b' },
  { name: 'Goblin Bomber', role: 'Bomber · Wave 3+', desc: 'Carries ticking dynamite barrels with high blast radius.', archetype: 'bomber_mob', color: '#ff8787' },
  { name: 'Necromancer Warlock', role: 'Mage · Wave 3+', desc: 'Casts dual purple soul projectiles.', archetype: 'necromancer_mob', color: '#d0bfff' },
  { name: 'Ancient Stone Golem', role: 'Giant · Wave 3+', desc: 'Massive HP pool, hurls heavy rolling boulders.', archetype: 'golem_stone', color: '#ff922b' },
  { name: 'Frost Wraith', role: 'Ghost · Wave 4+', desc: 'Hovering spirit casting triple piercing frost shards.', archetype: 'frost_wraith', color: '#74c0fc' },
  { name: 'BOSS: Arch Demon Overlord', role: 'Demon Boss', desc: 'Fires 8-12 directional dark fireballs.', archetype: 'boss', bossVariant: 'overlord', color: '#ff6b6b' },
  { name: 'BOSS: Shadow Blade General', role: 'Dual Blade Boss', desc: 'Slashes sweeping purple blade waves across the screen.', archetype: 'boss', bossVariant: 'shadow_blade', color: '#b197fc' },
  { name: 'BOSS: Inferno Titan Lord', role: 'Magma Boss', desc: 'Summons widespread fire meteor strikes.', archetype: 'boss', bossVariant: 'inferno_titan', color: '#ff922b' },
  { name: 'BOSS: Immortal Lich King', role: 'Frost Boss', desc: 'Fires spiraling ice shards and protective crystal rings.', archetype: 'boss', bossVariant: 'lich_king', color: '#74c0fc' },
  { name: 'BOSS: Fire Dragon Emperor', role: 'Dragon God Boss', desc: 'Fires twin flame storms and rains magma meteors.', archetype: 'boss', bossVariant: 'boss_fire_dragon', color: '#ff4d4f' },
  { name: 'BOSS: Thiên Hỏa Cự Long', role: 'Flying Sky Dragon Boss', desc: 'Rồng thần bay lượn trên không, phun lửa quét liên hoàn và gọi bão thiên thạch.', archetype: 'boss', bossVariant: 'sky_fire_dragon', color: '#ff6b00' },
  { name: 'BOSS: Golden Grand Knight', role: 'Divine Knight Boss', desc: 'Full golden armor, holy sword arrays and giant sweeping blade.', archetype: 'boss', bossVariant: 'boss_grand_knight', color: '#ffd43b' },
  { name: 'BOSS: Void Emperor', role: 'Void Boss', desc: 'Fires void lances and orbits 4 satellite spheres.', archetype: 'boss', bossVariant: 'void_emperor', color: '#e599f7' },
];

interface LobbyProps {
  state: PersistentState;
  onUpdateState: (updater: (prev: PersistentState) => PersistentState) => void;
  onStartGame: () => void;
  gameMode?: GameMode;
  onChangeGameMode?: (mode: GameMode) => void;
  currentUid?: string | null;
  onToggleFullscreen: () => void;
  accountUser?: {
    displayName: string;
    email: string;
    photoURL: string;
  };
  activeAccountSession?: ActiveSessionAccountRef | null;
  isAdminUnlocked?: boolean;
  onSetAdminUnlocked?: (unlocked: boolean) => void;
  syncingCloud?: boolean;
  cloudSyncError?: string | null;
  onRetryCloudSync?: () => void;
  onDismissCloudError?: () => void;
  onSignOut?: () => void;
  onLinkCloudSignIn?: () => void;
  onOpenIntroComic?: () => void;
}

const PREVIEW_DIRS: FacingDir[] = ['right', 'down', 'left', 'up'];
const PREVIEW_DIR_NAMES: Record<FacingDir, string> = {
  right: 'Phải',
  down: 'Quay Mặt',
  left: 'Trái',
  up: 'Quay Lưng',
};

export const Lobby: React.FC<LobbyProps> = ({
  state,
  onUpdateState,
  onStartGame,
  gameMode = 'survival',
  onChangeGameMode,
  currentUid = null,
  onToggleFullscreen,
  accountUser,
  activeAccountSession = null,
  isAdminUnlocked = false,
  onSetAdminUnlocked,
  syncingCloud,
  cloudSyncError,
  onRetryCloudSync,
  onDismissCloudError,
  onSignOut,
  onLinkCloudSignIn,
  onOpenIntroComic,
}) => {
  const [shopMode, setShopMode] = useState<ShopMode>(null);
  const [mossyChestOpen, setMossyChestOpen] = useState(false);
  const [forgeOpen, setForgeOpen] = useState(false);
  const [gachaOpen, setGachaOpen] = useState(false);
  const [petOpen, setPetOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [darkShopOpen, setDarkShopOpen] = useState(false);
  const [codexOpen, setCodexOpen] = useState(false);
  const [fusionCodexOpen, setFusionCodexOpen] = useState(false);
  const [bestiaryOpen, setBestiaryOpen] = useState(false);
  const [dailyQuestsOpen, setDailyQuestsOpen] = useState(false);
  const [codexFilter, setCodexFilter] = useState<HeroId | 'shared' | 'bestiary'>('warrior');
  const [selectedCodexSkillId, setSelectedCodexSkillId] = useState<string>('hero_default_weapon');
  const [selectedLobbySkillId, setSelectedLobbySkillId] = useState<string | null>(null);
  const [comboDir, setComboDir] = useState<FacingDir>('right');
  const [audioMixerOpen, setAudioMixerOpen] = useState(false);
  const [achievementModalOpen, setAchievementModalOpen] = useState(false);
  const [mobileLobbyTab, setMobileLobbyTab] = useState<'gear' | 'shop' | 'challenge' | 'codex'>('gear');
  const [masterVol, setMasterVol] = useState(() => Math.round(audioEngine.getMasterVolume() * 100));
  const [sfxVol, setSfxVol] = useState(() => Math.round(audioEngine.getSfxVolume() * 100));
  const [bgmVol, setBgmVol] = useState(() => Math.round(audioEngine.getBgmVolume() * 100));
  const [gunshotsVol, setGunshotsVol] = useState(() => Math.round(audioEngine.getGunshotsVolume() * 100));
  const [uiVol, setUiVol] = useState(() => Math.round(audioEngine.getUiVolume() * 100));
  const navScrollRef = useRef<HTMLElement | null>(null);
  const claimableQuests = countClaimableDailyQuests(state);
  const claimableAchievementsCount =
    countClaimableAchievements(state) + countClaimableTowerMilestones(state);
  const equippedTitle = getTitleById(state.equippedTitleId);
  const fusionCodexSummary = getFusionCodexBonus(state);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (achievementModalOpen) setAchievementModalOpen(false);
      else if (dailyQuestsOpen) setDailyQuestsOpen(false);
      else if (fusionCodexOpen) setFusionCodexOpen(false);
      else if (bestiaryOpen) setBestiaryOpen(false);
      else if (codexOpen) setCodexOpen(false);
      else if (darkShopOpen) setDarkShopOpen(false);
      else if (audioMixerOpen) setAudioMixerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [achievementModalOpen, dailyQuestsOpen, fusionCodexOpen, bestiaryOpen, codexOpen, darkShopOpen, audioMixerOpen]);

  const curHero = getHeroById(state.selectedHeroId);
  const isUnlocked = !!state.unlockedHeroes?.[curHero.id];
  const stars = state.heroStars?.[curHero.id] || 0;
  const computed = getHeroComputedStats(state, curHero.id);
  const equippedGun = getEquippedGunStats(state);
  const secondaryGun = state.secondaryGunId && state.secondaryGunId !== 'none' && !!state.unlockedGuns?.[state.secondaryGunId]
    ? getGunById(state.secondaryGunId)
    : null;
  const equippedVeh = getEquippedVehicleStats(state);
  const equippedShield = getEquippedShieldStats(state);
  const equippedArmor = getBossArmorById(state.equippedArmorId);
  const equippedMeleeId = getEquippedMeleeId(state);
  const equippedMeleeLabel =
    equippedMeleeId === 'hero_blade' ? 'Kiếm Chiến Thần' : getGunById(equippedMeleeId).name;
  const heroForgeLv = state.forgedHeroes?.[curHero.id] || 0;
  const gunForgeLv = !equippedGun.isEmpty ? state.forgedGuns?.[equippedGun.gun.id] || 0 : 0;
  const vehForgeLv = state.forgedVehicles?.[equippedVeh.veh.id] || 0;
  const shieldForgeLv = equippedShield ? state.forgedShields?.[equippedShield.sh.id] || 0 : 0;
  const curSkin = getHeroSkinById(state.equippedSkins?.[curHero.id]);

  const upgradeCost = !isUnlocked
    ? curHero.unlockCost
    : Math.round(curHero.upgradeCost * Math.pow(1.45, stars));

  const heroExclusiveSkills = SKILL_POOL.filter((s) => s.heroExclusive === curHero.id);
  const sharedSkills = SKILL_POOL.filter((s) => !s.heroExclusive);
  const isAbyss = curHero.id === 'abyss_sovereign';
  const abyssWingsOn = isAbyss && !!state.darkCosmetics?.shadowWingsEnabled;
  const abyssAuraOn = isAbyss && !!state.darkCosmetics?.darkAuraEnabled;

  const handleUpgradeOrUnlockHero = () => {
    if (!isUnlocked) {
      if (state.coins < curHero.unlockCost) return;
      audioEngine.upgrade();
      onUpdateState((prev) => ({
        ...prev,
        coins: prev.coins - curHero.unlockCost,
        unlockedHeroes: { ...prev.unlockedHeroes, [curHero.id]: true },
      }));
      return;
    }

    if (stars < 5 && state.coins >= upgradeCost) {
      audioEngine.upgrade();
      onUpdateState((prev) => ({
        ...prev,
        coins: prev.coins - upgradeCost,
        heroStars: { ...prev.heroStars, [curHero.id]: stars + 1 },
      }));
    }
  };

  const handleToggleSound = () => {
    onUpdateState((prev) => {
      const next = !prev.soundEnabled;
      audioEngine.setEnabled(next);
      if (next) audioEngine.uiClick();
      return { ...prev, soundEnabled: next };
    });
  };

  const formatBestTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="w-full h-full flex flex-col lobby-aurora-bg overflow-y-auto custom-scroll relative">
      {/* Detailed Tactical Citadel Backdrop (Clean, High-Contrast Foreground Support) */}
      <div className="pointer-events-none fixed inset-0 lobby-grid-overlay opacity-75" />
      <div className="pointer-events-none fixed -top-32 left-1/6 w-[28rem] h-[28rem] rounded-full bg-[#ff922b]/10 blur-3xl" />
      <div className="pointer-events-none fixed top-1/3 right-1/6 w-[24rem] h-[24rem] rounded-full bg-[#22b8cf]/8 blur-3xl" />
      <div className="pointer-events-none fixed -bottom-32 left-1/3 w-[32rem] h-[22rem] rounded-full bg-[#e03131]/14 blur-3xl" />

      {/* Architectural Two-Tier Armored Command Header */}
      <header className="relative z-20 w-full bg-[#090d11]/95 backdrop-blur-md border-b-2 border-[#ff922b]/30 shadow-[0_10px_34px_rgba(0,0,0,0.68)] shrink-0">
        {/* Tier 1: Brand, Best Record, Save Slots, Account & System Toggles */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08]">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 combat-chamfer-sm bg-gradient-to-br from-[#ffd43b] via-[#ff922b] to-[#c92a2a] p-[1.5px] shrink-0 shadow-[0_0_16px_rgba(255,146,43,0.35)]">
                <div className="w-full h-full combat-chamfer-sm bg-[#0c1015] flex items-center justify-center">
                  <Swords className="w-4 h-4 text-[#ffd43b]" />
                </div>
              </div>
              <span className="font-arcade text-lg sm:text-xl font-bold tracking-wider text-white whitespace-nowrap">
                LANDS OF <span className="text-[#ffd43b]">BLIGHT</span>
              </span>
            </div>
            {state.bestTimeSec > 0 && (
              <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-xs font-mono-num text-[#b8c9bf] whitespace-nowrap">
                <span className="text-[#ffd43b] font-bold">KỶ LỤC</span>
                <span>{formatBestTime(state.bestTimeSec)}</span>
                <span className="text-white/25">·</span>
                <span>{state.bestKills.toLocaleString()} Hạ gục</span>
                {(state.bestTowerFloor || 0) > 0 && (
                  <>
                    <span className="text-white/25">·</span>
                    <span className="text-fuchsia-300 font-bold">T{state.bestTowerFloor}</span>
                  </>
                )}
                {(state.bestBossRushTimeSec || 0) > 0 && (
                  <>
                    <span className="text-white/25">·</span>
                    <span className="text-rose-300 font-bold">BR {formatBestTime(state.bestBossRushTimeSec || 0)}</span>
                  </>
                )}
              </div>
            )}
            {equippedTitle && (
              <span
                className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold whitespace-nowrap ${equippedTitle.bgClass} ${equippedTitle.borderClass}`}
                style={{ color: equippedTitle.color }}
                title={equippedTitle.desc}
              >
                ✦ {equippedTitle.label}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Save Slot Segmented Control */}
            {(() => {
              const curSlot = state.activeSaveSlot || 1;
              const savedSlotsMap = state.accountSlots || {};
              const visibleSlotNums = Array.from(
                new Set([
                  1,
                  2,
                  3,
                  curSlot,
                  ...Object.keys(savedSlotsMap)
                    .map(Number)
                    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 10),
                ])
              ).sort((a, b) => a - b);
              const usedSet = new Set([curSlot, ...Object.keys(savedSlotsMap).map(Number)]);
              const nextFreeSlot = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].find((n) => !usedSet.has(n));

              return (
                <div className="flex flex-wrap items-center gap-1 bg-[#080c0e] border border-white/12 px-2 py-1 rounded-lg">
                  <span className="text-[11px] font-semibold text-[#8ea398] px-1">Slot</span>
                  {visibleSlotNums.map((slotNum) => {
                    const slotData = slotNum === curSlot ? state : savedSlotsMap[slotNum];
                    const slotTip = slotData
                      ? `Slot #${slotNum}: ${getHeroById(slotData.selectedHeroId).name} · ${slotData.coins.toLocaleString()} Xu`
                      : `Slot #${slotNum}: Trống (chưa tạo nhân vật)`;
                    return (
                      <button
                        key={slotNum}
                        title={slotTip}
                        onClick={() => {
                          audioEngine.uiClick();
                          onUpdateState((prev) => {
                            const active = prev.activeSaveSlot || 1;
                            if (active === slotNum) return prev;
                            const slots = { ...(prev.accountSlots || {}) };
                            const { accountSlots: _dropSlots, ...cleanCur } = prev;
                            void _dropSlots;
                            slots[active] = cleanCur as PersistentState;
                            const targetSlotState = slots[slotNum]
                              ? { ...slots[slotNum], activeSaveSlot: slotNum }
                              : { ...DEFAULT_PERSISTENT_STATE, activeSaveSlot: slotNum };
                            return {
                              ...targetSlotState,
                              activeSaveSlot: slotNum,
                              accountSlots: slots,
                            };
                          });
                        }}
                        className={`px-2 py-0.5 text-xs font-mono-num font-bold rounded transition-colors cursor-pointer ${
                          curSlot === slotNum
                            ? 'bg-[#ffd43b] text-[#111412]'
                            : slotData
                            ? 'bg-white/[0.1] text-white hover:bg-white/20'
                            : 'bg-white/[0.04] text-[#8ea398] hover:bg-white/10'
                        }`}
                      >
                        #{slotNum}
                      </button>
                    );
                  })}
                  <button
                    disabled={!nextFreeSlot}
                    onClick={() => {
                      if (!nextFreeSlot) return;
                      audioEngine.equip();
                      onUpdateState((prev) => {
                        const active = prev.activeSaveSlot || 1;
                        const slots = { ...(prev.accountSlots || {}) };
                        const { accountSlots: _dropSlots, ...cleanCur } = prev;
                        void _dropSlots;
                        slots[active] = cleanCur as PersistentState;
                        const used = new Set([active, ...Object.keys(slots).map(Number)]);
                        const free = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].find((n) => !used.has(n));
                        if (!free) return prev;
                        return {
                          ...DEFAULT_PERSISTENT_STATE,
                          activeSaveSlot: free,
                          accountSlots: slots,
                        };
                      });
                    }}
                    className="ml-0.5 px-2 py-0.5 rounded bg-[#5f3dc4] hover:bg-[#7048e8] disabled:bg-[#2a2835] disabled:text-[#6c757d] text-white text-[11px] font-bold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                    title={nextFreeSlot ? `Tạo acc mới tại Slot #${nextFreeSlot} (giữ nguyên acc cũ)` : 'Đã dùng hết tối đa 10 Slot'}
                  >
                    {nextFreeSlot ? `+ Acc Mới (#${nextFreeSlot})` : 'Đầy 10 Slot'}
                  </button>
                </div>
              );
            })()}

            {accountUser ? (
              <div
                className="bg-[#0d1814] border border-[#2f6b47]/70 px-2.5 py-1 rounded-lg flex items-center gap-2 text-xs shrink-0"
                title={`Tài khoản: ${accountUser.email}`}
              >
                {(() => {
                  const safePhoto = sanitizeAvatarUrl(accountUser.photoURL);
                  return safePhoto ? (
                    <img
                      src={safePhoto}
                      alt={accountUser.displayName}
                      className="w-5 h-5 rounded-full border border-[#ffd43b]/80 object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <Cloud className="w-4 h-4 text-[#69db7c]" />
                  );
                })()}
                <div className="hidden sm:flex flex-col leading-tight">
                  <span className="font-bold text-white max-w-[110px] truncate">{accountUser.displayName}</span>
                  <span className="text-[10px] text-[#69db7c]">
                    {syncingCloud ? 'Đang lưu...' : 'Đã lưu Cloud'}
                  </span>
                </div>
                {onSignOut && (
                  <button
                    onClick={() => {
                      audioEngine.uiClick();
                      onSignOut();
                    }}
                    className="p-1 rounded bg-[#2b181c] hover:bg-[#492027] text-[#ffa8a8] cursor-pointer transition-colors"
                    title="Đăng xuất tài khoản"
                    aria-label="Đăng xuất"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ) : (
              onLinkCloudSignIn && (
                <button
                  onClick={() => {
                    audioEngine.uiClick();
                    onLinkCloudSignIn();
                  }}
                  className="pixel-btn min-h-[36px] px-2.5 py-1 bg-[#143040] text-[#a5f3fc] border border-[#3bc9db]/50 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  title="Đang lưu trên máy. Nhấn để đăng nhập Google đồng bộ Cloud!"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Lưu Cloud</span>
                </button>
              )
            )}

            <div className="relative flex items-center gap-1.5 shrink-0">
              <button
                onClick={handleToggleSound}
                className="pixel-btn min-h-[36px] min-w-[36px] p-2 bg-[#1c2529] text-white flex items-center justify-center shrink-0"
                aria-label="Âm thanh"
                title={state.soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              >
                {state.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-[#ff8787]" />}
              </button>

              <button
                onClick={() => {
                  audioEngine.uiClick();
                  setAudioMixerOpen((o) => !o);
                }}
                className={`pixel-btn min-h-[36px] min-w-[36px] p-2 flex items-center justify-center shrink-0 ${
                  audioMixerOpen ? 'bg-[#2b3f36] text-[#ffd43b]' : 'bg-[#1c2529] text-[#c2d1c8]'
                }`}
                aria-label="Chỉnh âm lượng"
                title="Chỉnh âm lượng SFX & Nhạc nền"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>

              {audioMixerOpen && (
                <div className="absolute right-0 top-11 z-50 w-64 vip-glass-card p-3.5 border border-[#ffd43b]/40 shadow-2xl space-y-3">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="font-arcade text-xs font-bold text-[#ffd43b]">BỘ CHỈNH ÂM THANH</span>
                    <button
                      type="button"
                      onClick={() => setAudioMixerOpen(false)}
                      className="text-white/60 hover:text-white cursor-pointer"
                      aria-label="Đóng"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="space-y-1 pb-2 border-b border-white/10">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-white flex items-center gap-1">
                        <Volume2 className="w-3.5 h-3.5 text-[#ffd43b]" />
                        <span>Âm lượng tổng (Master)</span>
                      </span>
                      <span className="font-mono-num text-[#ffd43b]">{masterVol}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={masterVol}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setMasterVol(v);
                        audioEngine.setMasterVolume(v / 100);
                      }}
                      className="w-full accent-[#fff3bf] cursor-pointer"
                      aria-label="Âm lượng tổng (Master Volume)"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-[#ffe066] flex items-center gap-1">
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Hiệu ứng (SFX)</span>
                      </span>
                      <span className="font-mono-num text-white">{sfxVol}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={sfxVol}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setSfxVol(v);
                        audioEngine.setSfxVolume(v / 100);
                      }}
                      className="w-full accent-[#ffd43b] cursor-pointer"
                      aria-label="Âm lượng hiệu ứng (SFX)"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-[#74c0fc] flex items-center gap-1">
                        <Music className="w-3.5 h-3.5" />
                        <span>Nhạc nền (BGM)</span>
                      </span>
                      <span className="font-mono-num text-white">{bgmVol}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={bgmVol}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setBgmVol(v);
                        audioEngine.setBgmVolume(v / 100);
                      }}
                      className="w-full accent-[#74c0fc] cursor-pointer"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-[#ff922b] flex items-center gap-1">
                        <Crosshair className="w-3.5 h-3.5" />
                        <span>Tiếng súng (Gunshots)</span>
                      </span>
                      <span className="font-mono-num text-white">{gunshotsVol}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={gunshotsVol}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setGunshotsVol(v);
                        audioEngine.setGunshotsVolume(v / 100);
                      }}
                      className="w-full accent-[#ff922b] cursor-pointer"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-[#51cf66] flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Âm thanh UI & Nút</span>
                      </span>
                      <span className="font-mono-num text-white">{uiVol}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={uiVol}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setUiVol(v);
                        audioEngine.setUiVolume(v / 100);
                      }}
                      className="w-full accent-[#51cf66] cursor-pointer"
                    />
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={onToggleFullscreen}
              className="pixel-btn min-h-[36px] min-w-[36px] p-2 bg-[#362666] text-white flex items-center justify-center shrink-0"
              aria-label="Toàn màn hình"
              title="Toàn màn hình"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tier 2: Unified Resource Ledger & Responsive Navigation (4-Tab Hub on Mobile, Scroll Dock on Desktop) */}
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 py-1.5 sm:py-2 flex flex-col xl:flex-row xl:items-center justify-between gap-2 sm:gap-2.5">
          {/* Resource Ledger (Single-row scroll on small phones, wraps nicely on desktop) */}
          <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap items-center gap-1 sm:gap-1.5 shrink-0 pb-0.5 sm:pb-0">
            <div className="combat-chamfer-sm hud-ledger-chip hud-accent-gold bg-[#151812] border border-[#ffd43b]/45 px-2 sm:px-2.5 py-0.5 sm:py-1 flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-sm shrink-0" title="Xu Vàng">
              <span className="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rotate-45 bg-[#ffd43b] shadow-[0_0_8px_rgba(255,212,59,0.85)] animate-pulse" />
              <span className="font-mono-num font-bold text-[#ffd43b]">{state.coins.toLocaleString()}</span>
            </div>

            <div
              className="combat-chamfer-sm hud-ledger-chip hud-accent-cyan bg-[#0b1920] border border-[#22b8cf]/50 px-2 sm:px-2.5 py-0.5 sm:py-1 flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-sm shrink-0"
              style={{ animationDelay: '0.6s' }}
              title="Kim Cương (Rơi hiếm từ quái & Boss — dùng quay Máy Gacha khi hết chìa khóa)"
            >
              <Diamond className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#22d3ee] drop-shadow-[0_0_6px_rgba(34,211,238,0.75)]" />
              <span className="font-mono-num font-bold text-[#66d9e8]">{(state.diamonds || 0).toLocaleString()}</span>
            </div>

            <div
              className="combat-chamfer-sm hud-ledger-chip hud-accent-gold bg-[#1f180b] border border-[#fcc419]/50 px-2 sm:px-2.5 py-0.5 sm:py-1 flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-sm shrink-0"
              style={{ animationDelay: '1.2s' }}
              title="Chìa Khóa Gacha (Hạ 1 Boss nhận 1 Chìa Khóa)"
            >
              <KeyRound className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#ffd43b] drop-shadow-[0_0_6px_rgba(255,212,59,0.65)]" />
              <span className="font-mono-num font-bold text-[#ffe066]">{state.gachaKeys || 0}</span>
            </div>

            <div
              className="combat-chamfer-sm hud-ledger-chip hud-accent-coral bg-[#1c1016] border border-[#ff6b6b]/45 px-2 sm:px-2.5 py-0.5 sm:py-1 flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-sm shrink-0"
              style={{ animationDelay: '1.8s' }}
              title="Đầu Lâu Xương (Chỉ Abyss Sovereign nhặt được)"
            >
              <Skull className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#ff8787]" />
              <span className="font-mono-num font-bold text-[#ffa8a8]">{state.skulls}</span>
            </div>

            <div
              className="combat-chamfer-sm hud-ledger-chip hud-accent-violet bg-[#181024] border border-[#cc5de8]/45 px-2 sm:px-2.5 py-0.5 sm:py-1 flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-sm shrink-0"
              style={{ animationDelay: '2.3s' }}
              title="Tiền Bóng Tối mua trang bị Abyss"
            >
              <Flame className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#cc5de8] drop-shadow-[0_0_6px_rgba(204,93,232,0.65)]" />
              <span className="font-mono-num font-bold text-[#e599f7]">{state.darkCoins}</span>
            </div>

            <div
              className="combat-chamfer-sm hud-ledger-chip hud-accent-violet bg-[#191329] border border-[#7048e8]/50 px-2 sm:px-2.5 py-0.5 sm:py-1 flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-sm shrink-0"
              style={{ animationDelay: '2.9s' }}
              title="Mảnh Thép Bóng Tối & Mảnh Rèn Giáp (Dùng trong Lò Rèn)"
            >
              <Hammer className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#b197fc]" />
              <span className="font-mono-num font-bold text-[#e599f7] whitespace-nowrap">
                {state.darkSteel || 0} Thép · {state.armorFragments || 0} Giáp
              </span>
            </div>
          </div>

          {/* Mobile 4-Tab Categorized Lobby Switcher (< md) */}
          <div className="md:hidden w-full space-y-1.5">
            <div className="grid grid-cols-4 gap-1 bg-[#0b1014]/90 p-1 rounded-lg border border-white/10">
              {([
                { id: 'gear', label: 'Trang Bị', icon: Swords, badge: 0 },
                { id: 'shop', label: 'Quay & Shop', icon: Sparkles, badge: 0 },
                { id: 'challenge', label: 'Thử Thách', icon: Trophy, badge: claimableQuests + claimableAchievementsCount },
                { id: 'codex', label: 'Sổ Tay', icon: BookOpen, badge: 0 },
              ] as const).map((tab) => {
                const Icon = tab.icon;
                const active = mobileLobbyTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      audioEngine.uiClick();
                      setMobileLobbyTab(tab.id);
                    }}
                    className={`relative py-1.5 px-1 rounded-md text-[10px] font-black flex flex-col items-center justify-center gap-0.5 transition cursor-pointer ${
                      active
                        ? 'bg-[#ffd43b] text-[#111412] shadow-sm'
                        : 'text-[#b5c7bc] hover:bg-white/5'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="leading-none truncate max-w-full">{tab.label}</span>
                    {tab.badge > 0 && (
                      <span className="absolute -top-1 -right-0.5 min-w-[14px] h-[14px] px-1 rounded-full bg-[#ff4d6d] text-white text-[8px] font-mono-num font-black flex items-center justify-center shadow">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {mobileLobbyTab === 'gear' && (
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => { audioEngine.uiClick(); setShopMode('hero'); }}
                  className="combat-btn min-h-[38px] px-2 py-1.5 bg-[#f59f00] text-[#111412] text-[10.5px] font-black flex items-center justify-center gap-1"
                >
                  <User className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Nhân Vật</span>
                </button>
                <button
                  type="button"
                  onClick={() => { audioEngine.uiClick(); setShopMode('gun'); }}
                  className="combat-btn min-h-[38px] px-2 py-1.5 bg-[#1b232a] border-[#ff922b]/50 text-[#ffe8cc] text-[10.5px] font-bold flex items-center justify-center gap-1"
                >
                  <Crosshair className="w-3.5 h-3.5 text-[#ffa94d] shrink-0" />
                  <span className="truncate">Súng ({GUNS.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => { audioEngine.uiClick(); setShopMode('car'); }}
                  className="combat-btn min-h-[38px] px-2 py-1.5 bg-[#152232] border-[#339af0]/50 text-[#d0ebff] text-[10.5px] font-bold flex items-center justify-center gap-1"
                >
                  <Car className="w-3.5 h-3.5 text-[#74c0fc] shrink-0" />
                  <span className="truncate">Xe ({VEHICLES.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => { audioEngine.uiClick(); setShopMode('shield'); }}
                  className="combat-btn min-h-[38px] px-2 py-1.5 bg-[#112824] border-[#20c997]/45 text-[#c3fae8] text-[10.5px] font-bold flex items-center justify-center gap-1"
                >
                  <Shield className="w-3.5 h-3.5 text-[#38d9a9] shrink-0" />
                  <span className="truncate">Khiên ({SHIELDS.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => { audioEngine.uiClick(); setShopMode('attachments'); }}
                  className="combat-btn min-h-[38px] px-2 py-1.5 bg-[#2a1a14] border-[#ff922b]/45 text-[#ffd8a8] text-[10.5px] font-bold flex items-center justify-center gap-1"
                >
                  <Wrench className="w-3.5 h-3.5 text-[#ffa94d] shrink-0" />
                  <span className="truncate">Phụ Kiện</span>
                </button>
                <button
                  type="button"
                  onClick={() => { audioEngine.uiClick(); setShopMode('wings'); }}
                  className="combat-btn min-h-[38px] px-2 py-1.5 bg-[#193047] border-[#74c0fc]/60 text-[#d0ebff] text-[10.5px] font-bold flex items-center justify-center gap-1"
                >
                  <Feather className="w-3.5 h-3.5 text-[#74c0fc] shrink-0" />
                  <span className="truncate">Cánh (20)</span>
                </button>
                <button
                  type="button"
                  onClick={() => { audioEngine.uiClick(); setPetOpen(true); }}
                  className="col-span-3 combat-btn min-h-[38px] px-2 py-1.5 bg-gradient-to-r from-[#0c3a4f] to-[#13546b] border-[#38bdf8]/70 text-[#e0f2fe] text-[11px] font-black flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#7dd3fc]" />
                  <span>Pet Đồng Hành ({PETS.length}) &amp; Trang Bị Pet</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.uiClick();
                    document.getElementById('vehicle-fusion-lab')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className="col-span-3 combat-btn min-h-[38px] px-2 py-1.5 bg-gradient-to-r from-[#1f1238] via-[#133245] to-[#361d0f] border-[#22d3ee]/70 text-[#e0f2fe] text-[11px] font-black flex items-center justify-center gap-1.5"
                >
                  <Flame className="w-3.5 h-3.5 text-[#ffd43b]" />
                  <span>Hợp Thể Xe &amp; Vũ Khí (Siêu Xe)</span>
                </button>
              </div>
            )}

            {mobileLobbyTab === 'shop' && (
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => { audioEngine.uiClick(); setForgeOpen(true); }}
                  className="combat-btn min-h-[40px] px-2.5 py-1.5 bg-[#231838] border-[#9775fa]/50 text-[#e5dbff] text-[11px] font-bold flex items-center justify-center gap-1.5"
                >
                  <Hammer className="w-3.5 h-3.5 text-[#b197fc]" />
                  <span>Lò Rèn</span>
                </button>
                <button
                  type="button"
                  onClick={() => { audioEngine.uiClick(); setGachaOpen(true); }}
                  className="combat-btn min-h-[40px] px-2.5 py-1.5 bg-gradient-to-r from-[#ffd43b] via-[#fcc419] to-[#3bc9db] text-[#111412] text-[11px] font-black flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Gacha 3 Ô</span>
                </button>
                <button
                  type="button"
                  onClick={() => { audioEngine.uiClick(); setMossyChestOpen(true); }}
                  className="combat-btn min-h-[40px] px-2.5 py-1.5 bg-[#152b1c] border-[#51cf66]/45 text-[#d3f9d8] text-[11px] font-bold flex items-center justify-center gap-1.5"
                >
                  <PackageOpen className="w-3.5 h-3.5 text-[#69db7c]" />
                  <span>Rương Rêu</span>
                </button>
                <button
                  type="button"
                  onClick={() => { audioEngine.uiClick(); setDarkShopOpen(true); }}
                  className="combat-btn min-h-[40px] px-2.5 py-1.5 bg-[#311222] border-[#f06595]/45 text-[#ffdeeb] text-[11px] font-bold flex items-center justify-center gap-1.5"
                >
                  <Skull className="w-3.5 h-3.5 text-[#ff8787]" />
                  <span>Shop Bóng Tối</span>
                </button>
              </div>
            )}

            {mobileLobbyTab === 'challenge' && (
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => { audioEngine.uiClick(); setDailyQuestsOpen(true); }}
                  className={`combat-btn min-h-[40px] px-2 py-1.5 text-[10.5px] font-bold flex items-center justify-center gap-1 ${
                    claimableQuests > 0
                      ? 'bg-gradient-to-r from-[#ff922b] via-[#ffd43b] to-[#ff6b6b] text-[#111412]'
                      : 'bg-[#261a11] border-[#ff922b]/60 text-[#ffe8cc]'
                  }`}
                >
                  <ScrollText className={`w-3.5 h-3.5 shrink-0 ${claimableQuests > 0 ? 'text-[#111412]' : 'text-[#ffd43b]'}`} />
                  <span className="truncate">Nhiệm Vụ{claimableQuests > 0 ? ` (${claimableQuests})` : ''}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { audioEngine.uiClick(); setAchievementModalOpen(true); }}
                  className={`combat-btn min-h-[40px] px-2 py-1.5 text-[10.5px] font-bold flex items-center justify-center gap-1 ${
                    claimableAchievementsCount > 0
                      ? 'bg-gradient-to-r from-[#ffd43b] via-[#ff922b] to-[#ff6b6b] text-[#111412]'
                      : 'bg-[#1a2026] border-[#ffd43b]/50 text-[#ffd43b]'
                  }`}
                >
                  <Trophy className={`w-3.5 h-3.5 shrink-0 ${claimableAchievementsCount > 0 ? 'text-[#111412]' : 'text-[#ffd43b]'}`} />
                  <span className="truncate">Thành Tựu{claimableAchievementsCount > 0 ? ` (${claimableAchievementsCount})` : ''}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { audioEngine.uiClick(); setLeaderboardOpen(true); }}
                  className="combat-btn min-h-[40px] px-2 py-1.5 bg-[#122638] border-[#22d3ee]/60 text-[#a5f3fc] text-[10.5px] font-bold flex items-center justify-center gap-1"
                >
                  <Trophy className="w-3.5 h-3.5 text-[#22d3ee] shrink-0" />
                  <span className="truncate">Xếp Hạng</span>
                </button>
              </div>
            )}

            {mobileLobbyTab === 'codex' && (
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => { audioEngine.uiClick(); setBestiaryOpen(true); }}
                  className="combat-btn min-h-[40px] px-2.5 py-1.5 bg-gradient-to-r from-[#291b42] to-[#1d2b3a] border-[#ffd43b]/45 text-[#fff3bf] text-[11px] font-bold flex items-center justify-center gap-1.5"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#ffd43b]" />
                  <span>Bách Khoa</span>
                </button>
                <button
                  type="button"
                  onClick={() => { audioEngine.uiClick(); setCodexFilter(curHero.id); setCodexOpen(true); }}
                  className="combat-btn min-h-[40px] px-2.5 py-1.5 bg-[#182520] border-white/20 text-[#dcebe2] text-[11px] font-bold flex items-center justify-center gap-1.5"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#8ce99a]" />
                  <span>Sổ Kỹ Năng</span>
                </button>
                <button
                  type="button"
                  onClick={() => { audioEngine.uiClick(); setFusionCodexOpen(true); }}
                  className="col-span-2 combat-btn min-h-[40px] px-2.5 py-1.5 bg-gradient-to-r from-[#1f1238] via-[#133245] to-[#2e1e0f] border-[#22d3ee]/65 text-[#e0f2fe] text-[11px] font-black flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#ffd43b]" />
                  <span>Fusion Codex ({fusionCodexSummary.unlockedCount}/{fusionCodexSummary.totalCount})</span>
                </button>
                {onOpenIntroComic && (
                  <button
                    type="button"
                    onClick={() => { audioEngine.uiClick(); onOpenIntroComic(); }}
                    className="combat-btn min-h-[40px] px-2.5 py-1.5 bg-[#261c12] border-[#ffd43b]/45 text-[#fef3c7] text-[11px] font-bold flex items-center justify-center gap-1.5"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#ffd43b]" />
                    <span>Cốt Truyện</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => { audioEngine.uiClick(); setShopMode('admin'); }}
                  className={`combat-btn min-h-[40px] px-2.5 py-1.5 text-[11px] font-bold flex items-center justify-center gap-1.5 ${
                    isAdminUnlocked
                      ? 'bg-gradient-to-r from-[#ff4d6d] to-[#f59f00] text-white'
                      : 'bg-[#2a121b] border-[#ff4d6d]/50 text-[#ffa8a8]'
                  } ${onOpenIntroComic ? '' : 'col-span-2'}`}
                >
                  <Crown className="w-3.5 h-3.5 text-[#ffd43b]" />
                  <span>{isAdminUnlocked ? 'ADMIN (MỞ)' : 'Admin'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Scrollable Armory & Feature Navigation Dock (Desktop md+) */}
          <div className="hidden md:flex min-w-0 flex-1 items-center gap-1">
            <button
              type="button"
              onClick={() => {
                audioEngine.uiClick();
                navScrollRef.current?.scrollBy({ left: -240, behavior: 'smooth' });
              }}
              className="combat-btn min-h-[36px] px-1.5 bg-[#151b22] border-[#ff922b]/35 text-[#ffd43b] flex items-center justify-center shrink-0"
              aria-label="Cuộn menu sang trái"
              title="Cuộn sang trái"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <nav
              ref={navScrollRef}
              aria-label="Kho Trang Bị & Tính Năng"
              onWheel={(e) => {
                if (navScrollRef.current && Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
                  e.preventDefault();
                  navScrollRef.current.scrollLeft += e.deltaY;
                }
              }}
              className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto custom-scroll pb-1"
            >
              <button
                onClick={() => {
                  audioEngine.uiClick();
                  setDailyQuestsOpen(true);
                }}
                className={`combat-btn min-h-[38px] px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  claimableQuests > 0
                    ? 'bg-gradient-to-r from-[#ff922b] via-[#ffd43b] to-[#ff6b6b] text-[#111412]'
                    : 'bg-[#261a11] hover:bg-[#332215] border-[#ff922b]/60 text-[#ffe8cc]'
                }`}
                title="Nhiệm vụ hàng ngày nhận Vàng, Kim Cương và Chìa khóa Gacha"
              >
                <ScrollText className={`w-3.5 h-3.5 ${claimableQuests > 0 ? 'text-[#111412]' : 'text-[#ffd43b]'}`} />
                <span>Nhiệm Vụ{claimableQuests > 0 ? ` (${claimableQuests})` : ''}</span>
              </button>

              <button
                onClick={() => {
                  audioEngine.uiClick();
                  setAchievementModalOpen(true);
                }}
                className={`combat-btn min-h-[38px] px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  claimableAchievementsCount > 0
                    ? 'bg-gradient-to-r from-[#ffd43b] via-[#ff922b] to-[#ff6b6b] text-[#111412] shadow-[0_0_15px_rgba(255,212,59,0.5)]'
                    : 'bg-[#1a2026] hover:bg-[#252f38] border-[#ffd43b]/50 text-[#ffd43b]'
                }`}
                title="Phòng Vinh Quang & Thành Tựu nhận thưởng Vàng, Kim Cương, Chìa Khóa Gacha"
              >
                <Trophy className={`w-3.5 h-3.5 ${claimableAchievementsCount > 0 ? 'text-[#111412]' : 'text-[#ffd43b]'}`} />
                <span>Vinh Quang{claimableAchievementsCount > 0 ? ` (${claimableAchievementsCount})` : ''}</span>
              </button>

              <button
                onClick={() => {
                  audioEngine.uiClick();
                  setLeaderboardOpen(true);
                }}
                className="combat-btn min-h-[38px] px-3 py-1.5 bg-[#122638] hover:bg-[#19344c] border-[#22d3ee]/60 text-[#a5f3fc] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                title="Bảng Xếp Hạng toàn cầu (DPS, Sinh Tồn, Leo Tháp) & Lịch Sử Trận Đấu"
              >
                <Trophy className="w-3.5 h-3.5 text-[#22d3ee]" />
                <span>Xếp Hạng</span>
              </button>

              <button
                onClick={() => {
                  audioEngine.uiClick();
                  setShopMode('hero');
                }}
                className="combat-btn min-h-[38px] px-3 py-1.5 bg-[#f59f00] text-[#111412] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <User className="w-3.5 h-3.5" />
                <span>Nhân Vật</span>
              </button>

              <button
                onClick={() => {
                  audioEngine.uiClick();
                  setShopMode('wings');
                }}
                className="combat-btn min-h-[38px] px-3 py-1.5 bg-[#193047] hover:bg-[#21405e] border-[#74c0fc]/60 text-[#d0ebff] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Feather className="w-3.5 h-3.5 text-[#74c0fc]" />
                <span>Cánh (20)</span>
              </button>

              <button
                onClick={() => {
                  audioEngine.uiClick();
                  setPetOpen(true);
                }}
                className="combat-btn min-h-[38px] px-3 py-1.5 bg-gradient-to-r from-[#0c3a4f] to-[#13546b] hover:brightness-110 border-[#38bdf8]/70 text-[#e0f2fe] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                title="Mua & nâng cấp Pet xe mini / bay, lắp đủ súng, khiên, gai, cưa, giáp, cánh!"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#7dd3fc]" />
                <span>Pet ({PETS.length})</span>
              </button>

              <button
                onClick={() => {
                  audioEngine.uiClick();
                  setShopMode('gun');
                }}
                className="combat-btn min-h-[38px] px-3 py-1.5 bg-[#1b232a] hover:bg-[#232e36] border-[#ff922b]/50 text-[#ffe8cc] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Crosshair className="w-3.5 h-3.5 text-[#ffa94d]" />
                <span>Kho Súng ({GUNS.length})</span>
              </button>

              <button
                onClick={() => {
                  audioEngine.uiClick();
                  setShopMode('car');
                }}
                className="combat-btn min-h-[38px] px-3 py-1.5 bg-[#152232] hover:bg-[#1c2e44] border-[#339af0]/50 text-[#d0ebff] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Car className="w-3.5 h-3.5 text-[#74c0fc]" />
                <span>Garage Xe ({VEHICLES.length})</span>
              </button>

              <button
                onClick={() => {
                  audioEngine.uiClick();
                  setShopMode('shield');
                }}
                className="combat-btn min-h-[38px] px-3 py-1.5 bg-[#112824] hover:bg-[#163630] border-[#20c997]/45 text-[#c3fae8] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Shield className="w-3.5 h-3.5 text-[#38d9a9]" />
                <span>Khiên ({SHIELDS.length})</span>
              </button>

              <button
                onClick={() => {
                  audioEngine.uiClick();
                  setShopMode('attachments');
                }}
                className="combat-btn min-h-[38px] px-3 py-1.5 bg-[#2a1a14] hover:bg-[#38221a] border-[#ff922b]/45 text-[#ffd8a8] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Wrench className="w-3.5 h-3.5 text-[#ffa94d]" />
                <span>Trang Bị Xe ({VEHICLE_ATTACHMENTS.length})</span>
              </button>

              <button
                onClick={() => {
                  audioEngine.uiClick();
                  setForgeOpen(true);
                }}
                className="combat-btn min-h-[38px] px-3 py-1.5 bg-[#231838] hover:bg-[#2f204a] border-[#9775fa]/50 text-[#e5dbff] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Hammer className="w-3.5 h-3.5 text-[#b197fc]" />
                <span>Lò Rèn</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.uiClick();
                  document.getElementById('vehicle-fusion-lab')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }}
                className="combat-btn min-h-[38px] px-3 py-1.5 bg-gradient-to-r from-[#1f1238] via-[#133245] to-[#361d0f] hover:brightness-115 border-[#22d3ee]/65 text-[#e0f2fe] text-xs font-black flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Flame className="w-3.5 h-3.5 text-[#ffd43b]" />
                <span>Hợp Thể</span>
              </button>

              <button
                onClick={() => {
                  audioEngine.uiClick();
                  setGachaOpen(true);
                }}
                className="combat-btn min-h-[38px] px-3 py-1.5 bg-gradient-to-r from-[#ffd43b] via-[#fcc419] to-[#3bc9db] text-[#111412] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Gacha 3 Ô</span>
              </button>

              <button
                onClick={() => {
                  audioEngine.uiClick();
                  setMossyChestOpen(true);
                }}
                className="combat-btn min-h-[38px] px-3 py-1.5 bg-[#152b1c] hover:bg-[#1c3a25] border-[#51cf66]/45 text-[#d3f9d8] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <PackageOpen className="w-3.5 h-3.5 text-[#69db7c]" />
                <span>Rương Rêu</span>
              </button>

              <button
                onClick={() => {
                  audioEngine.uiClick();
                  setDarkShopOpen(true);
                }}
                className="combat-btn min-h-[38px] px-3 py-1.5 bg-[#311222] hover:bg-[#40172d] border-[#f06595]/45 text-[#ffdeeb] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Skull className="w-3.5 h-3.5 text-[#ff8787]" />
                <span>Shop Bóng Tối</span>
              </button>

              <button
                onClick={() => {
                  audioEngine.uiClick();
                  setBestiaryOpen(true);
                }}
                className="combat-btn min-h-[38px] px-3 py-1.5 bg-gradient-to-r from-[#291b42] to-[#1d2b3a] hover:brightness-110 border-[#ffd43b]/45 text-[#fff3bf] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                title="Bách Khoa Toàn Thư & Quái Vật: Lore, Chỉ Số, Tỷ Lệ Rơi"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#ffd43b]" />
                <span>Bách Khoa</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.uiClick();
                  setFusionCodexOpen(true);
                }}
                className="combat-btn min-h-[38px] px-3 py-1.5 bg-gradient-to-r from-[#1f1238] via-[#133245] to-[#2e1e0f] hover:brightness-115 border-[#22d3ee]/65 text-[#e0f2fe] text-xs font-black flex items-center gap-1.5 whitespace-nowrap shrink-0"
                title="Fusion Codex: Danh sách công thức Siêu Phương Tiện lai & phần thưởng chỉ số vĩnh viễn"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#ffd43b]" />
                <span>Fusion Codex ({fusionCodexSummary.unlockedCount}/{fusionCodexSummary.totalCount})</span>
              </button>

              <button
                onClick={() => {
                  audioEngine.uiClick();
                  setCodexFilter(curHero.id);
                  setCodexOpen(true);
                }}
                className="combat-btn min-h-[38px] px-3 py-1.5 bg-[#182520] hover:bg-[#20332b] border-white/20 text-[#dcebe2] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#8ce99a]" />
                <span>Sổ Kỹ Năng</span>
              </button>

              {onOpenIntroComic && (
                <button
                  onClick={() => {
                    audioEngine.uiClick();
                    onOpenIntroComic();
                  }}
                  className="combat-btn min-h-[38px] px-3 py-1.5 bg-[#261c12] hover:bg-[#352617] border-[#ffd43b]/45 text-[#fef3c7] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  title="Đọc lại truyện tranh 20 trang: Nguồn gốc, Nhân vật & 5 Bí Ẩn"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#ffd43b]" />
                  <span>Cốt Truyện</span>
                </button>
              )}

              <button
                onClick={() => {
                  audioEngine.uiClick();
                  setShopMode('admin');
                }}
                className={`combat-btn min-h-[38px] px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  isAdminUnlocked
                    ? 'bg-gradient-to-r from-[#ff4d6d] to-[#f59f00] text-white'
                    : 'bg-[#2a121b] hover:bg-[#381724] border-[#ff4d6d]/50 text-[#ffa8a8]'
                }`}
                title="Nhập mã Admin trong Shop để xem tất cả tài khoản, tặng tiền, tặng đồ & bán tài khoản"
              >
                <Crown className="w-3.5 h-3.5 text-[#ffd43b]" />
                <span>{isAdminUnlocked ? 'ADMIN (MỞ)' : 'Admin'}</span>
              </button>
            </nav>

            <button
              type="button"
              onClick={() => {
                audioEngine.uiClick();
                navScrollRef.current?.scrollBy({ left: 240, behavior: 'smooth' });
              }}
              className="combat-btn min-h-[36px] px-1.5 bg-[#151b22] border-[#ff922b]/35 text-[#ffd43b] flex items-center justify-center shrink-0"
              aria-label="Cuộn menu sang phải"
              title="Cuộn sang phải"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Command Stage */}
      <main className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto p-3 sm:p-6 flex flex-col justify-between gap-4 sm:gap-6">
        {cloudSyncError && (
          <div className="vip-glass-card border-[#ff6b6b]/60 bg-[#271016]/90 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-[#ffd8d8]">
              <AlertTriangle className="w-4 h-4 text-[#ff8787] shrink-0" />
              <span>
                <strong className="text-[#ffa8a8]">Chưa đồng bộ Cloud:</strong> {cloudSyncError} (Dữ liệu vẫn được lưu an toàn trên máy)
              </span>
            </div>
            <div className="flex items-center gap-2">
              {onRetryCloudSync && (
                <button
                  onClick={() => {
                    audioEngine.uiClick();
                    onRetryCloudSync();
                  }}
                  className="px-2.5 py-1 rounded-md bg-[#ffd43b] text-[#111412] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <RotateCw className="w-3 h-3" />
                  <span>Lưu Cloud Lại</span>
                </button>
              )}
              {onDismissCloudError && (
                <button
                  onClick={onDismissCloudError}
                  className="p-1 rounded-md bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  aria-label="Ẩn thông báo"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* 01. Hero Roster */}
        <section aria-label="Danh sách Tướng" className="space-y-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h1 className="font-arcade text-base sm:text-lg font-bold text-white tracking-wider flex items-center gap-2">
                <span className="combat-chamfer-sm bg-[#ffd43b] text-[#111412] px-2 py-0.5 text-xs font-mono-num font-bold">
                  01
                </span>
                <span>CHỌN CHIẾN THẦN RA TRẬN</span>
              </h1>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.uiClick();
                    onUpdateState((prev) => {
                      const nextRemember = !prev.rememberLoadout;
                      const updated: PersistentState = { ...prev, rememberLoadout: nextRemember };
                      return nextRemember ? syncCurrentHeroLoadout(updated) : updated;
                    });
                  }}
                  className={`combat-btn px-3 py-1.5 text-[11px] font-bold flex items-center gap-1.5 border cursor-pointer transition ${
                    state.rememberLoadout
                      ? 'bg-[#194225] border-[#51cf66] text-[#b2f2bb] shadow-[0_0_12px_rgba(81,207,102,0.3)]'
                      : 'bg-[#1b2024] border-white/20 text-[#9eb2a7]'
                  }`}
                  title="Khi BẬT: mỗi nhân vật sẽ tự lưu và khôi phục riêng bộ Giáp, Xe, Súng, Cánh & Pet khi chuyển qua lại!"
                >
                  <span>{state.rememberLoadout ? '🔒' : '🔓'}</span>
                  <span>Ghi nhớ vũ khí: {state.rememberLoadout ? 'BẬT' : 'TẮT'}</span>
                </button>
                <span className="text-xs text-[#b5c7bc] hidden md:inline">
                  Nâng sao (1★–5★) mở khóa giáp vai, áo choàng, vương miện, cánh &amp; thánh quang trực tiếp
                </span>
              </div>
            </div>
            <div className="combat-spike-divider" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
            {HEROES.map((hero) => {
              const selected = state.selectedHeroId === hero.id;
              const unlocked = !!state.unlockedHeroes?.[hero.id];
              const hStars = state.heroStars?.[hero.id] || 0;
              const isHeroAbyss = hero.id === 'abyss_sovereign';
              const isHeroEclipse = hero.id === 'eclipse_valkyrie';

              return (
                <button
                  key={hero.id}
                  onClick={() => {
                    audioEngine.uiClick();
                    onUpdateState((prev) => switchHeroWithRemember(prev, hero.id));
                  }}
                  className={`pixel-panel p-2.5 flex flex-col items-center text-left transition-all duration-150 cursor-pointer relative overflow-hidden ${
                    selected
                      ? isHeroAbyss
                        ? 'border-[#ff2a4b] ring-2 ring-[#ff2a4b]/70 bg-[#251019] -translate-y-1 shadow-[0_12px_28px_rgba(255,42,75,0.28)]'
                        : isHeroEclipse
                        ? 'border-[#c084fc] ring-2 ring-[#ffd43b]/75 bg-[#201633] -translate-y-1 shadow-[0_12px_28px_rgba(192,132,252,0.32)]'
                        : 'border-[#ffd43b] ring-2 ring-[#ffd43b]/70 bg-[#1a2624] -translate-y-1 shadow-[0_12px_28px_rgba(255,212,59,0.2)]'
                      : isHeroAbyss
                      ? 'bg-[#1a0f15]/90 hover:bg-[#23131b] border-[#ff2a4b]/35 hover:-translate-y-0.5'
                      : isHeroEclipse
                      ? 'bg-[#171126]/90 hover:bg-[#201736] border-[#c084fc]/40 hover:-translate-y-0.5'
                      : 'bg-[#131b1d]/90 hover:bg-[#192427] hover:-translate-y-0.5'
                  }`}
                >
                  <div
                    className={`w-full text-center py-1 px-1.5 text-[11px] sm:text-xs font-arcade font-bold rounded-md mb-1 truncate ${
                      selected
                        ? isHeroAbyss
                          ? 'bg-[#ff2a4b] text-white'
                          : isHeroEclipse
                          ? 'bg-gradient-to-r from-[#ffd43b] to-[#c084fc] text-[#111412]'
                          : 'bg-[#ffd43b] text-[#111412]'
                        : isHeroAbyss
                        ? 'bg-[#33101a] text-[#ff8787]'
                        : isHeroEclipse
                        ? 'bg-[#2a1942] text-[#e599f7]'
                        : 'bg-white/[0.07] text-white'
                    }`}
                  >
                    {hero.name}
                  </div>
                  <div className="text-[10px] text-[#9eb2a7] mb-1.5 truncate w-full text-center">
                    {getHeroSkinById(state.equippedSkins?.[hero.id])?.name || hero.title}
                  </div>

                  <div className="w-full h-24 rounded-lg bg-gradient-to-b from-[#2b3446] to-[#171d26] border border-white/10 flex items-center justify-center relative overflow-hidden">
                    <div
                      className="pointer-events-none absolute inset-x-4 bottom-2 h-4 rounded-full blur-md opacity-45"
                      style={{
                        backgroundColor: isHeroAbyss
                          ? '#ff2a4b'
                          : isHeroEclipse
                          ? '#c084fc'
                          : selected
                          ? '#ffd43b'
                          : '#74c0fc',
                      }}
                    />
                    <HeroPreviewCanvas
                      heroId={hero.id}
                      stars={hStars}
                      skinId={state.equippedSkins?.[hero.id] || 'default'}
                      wingId={selected ? state.equippedWingId : undefined}
                      equippedHeroArmorPieces={state.equippedHeroArmorPieces}
                      darkWings={isHeroAbyss && !!state.darkCosmetics?.shadowWingsEnabled}
                      darkAura={isHeroAbyss && !!state.darkCosmetics?.darkAuraEnabled}
                      armorId={state.equippedArmorId}
                      forgeLv={state.forgedHeroes?.[hero.id] || 0}
                    />
                    {!unlocked && (
                      <div className="absolute inset-0 bg-[#080b0d]/78 backdrop-blur-[1px] flex flex-col items-center justify-center text-[11px] font-mono-num text-[#ffd43b] font-bold">
                        <span className="text-[10px] tracking-wider text-white/75">CHƯA MỞ</span>
                        <span>{hero.unlockCost.toLocaleString()} XU</span>
                      </div>
                    )}
                  </div>

                  <div className="w-full mt-2 pt-1.5 border-t border-white/[0.07] flex items-center justify-center text-xs">
                    {unlocked ? (
                      <div className="flex items-center justify-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <span
                            key={i}
                            className={`text-sm ${i <= hStars ? 'text-[#ffd43b]' : 'text-white/15'}`}
                          >
                            ★
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="font-mono-num text-[#ffd43b] font-bold">
                        {hero.unlockCost.toLocaleString()} XU
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Saved Hero Loadout Presets (Quick Swap up to 6 Named Builds) */}
          <LoadoutPresetsBar state={state} onUpdateState={onUpdateState} variant="full" />

          {/* Vehicle + Weapon Fusion Lab (Forge brand-new Hybrid Vehicles & Weapons) */}
          <VehicleWeaponFusionLab
            state={state}
            onUpdateState={onUpdateState}
            variant="full"
            onOpenCodex={() => setFusionCodexOpen(true)}
          />
        </section>

        {/* 02. Selectable 5 Biomes & Terrain Mastery Stats */}
        <section aria-label="Chọn Nền Bản Đồ" className="space-y-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 className="font-arcade text-base sm:text-lg font-bold text-white flex items-center gap-2 tracking-wider">
                <span className="combat-chamfer-sm bg-[#22b8cf] text-[#091216] px-2 py-0.5 text-xs font-mono-num font-bold">
                  02
                </span>
                <span>CHỌN VÙNG ĐẤT &amp; SỞ TRƯỜNG NHÂN VẬT (5 BẢN ĐỒ)</span>
              </h2>
              <span className="text-xs text-[#b5c7bc]">
                Vào đúng vùng đất sở trường của tướng sẽ tự động được buff cực mạnh &amp; mở chiêu đặc biệt [H]!
              </span>
            </div>
            <div className="combat-spike-divider" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {BIOMES.map((biome) => {
              const selected = (state.selectedBiomeId || 'inferno') === biome.id;
              const isHeroSpecialty = curHero.specialtyBiomeId === biome.id;
              const masteryLv = state.biomeMasteryLevels?.[biome.id] || 0;
              const statCost = Math.round(biome.upgradeBaseCost * Math.pow(1.65, masteryLv));
              const canUpgrade = masteryLv < 5 && state.coins >= statCost;

              return (
                <div
                  key={biome.id}
                  onClick={() => {
                    audioEngine.uiClick();
                    onUpdateState((prev) => ({ ...prev, selectedBiomeId: biome.id as BiomeId }));
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      audioEngine.uiClick();
                      onUpdateState((prev) => ({ ...prev, selectedBiomeId: biome.id as BiomeId }));
                    }
                  }}
                  className={`pixel-panel p-3 flex flex-col justify-between gap-2.5 cursor-pointer transition-all duration-150 ${
                    selected
                      ? 'border-[#ffd43b] ring-2 ring-[#ffd43b]/65 bg-[#182422] -translate-y-0.5 shadow-[0_12px_28px_rgba(255,212,59,0.16)]'
                      : isHeroSpecialty
                      ? 'border-[#51cf66]/60 bg-[#121f1a]/95 hover:bg-[#162821] hover:-translate-y-0.5'
                      : 'bg-[#12191b]/90 hover:bg-[#172124] hover:-translate-y-0.5'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-1.5 flex-wrap">
                      <span
                        className="px-2 py-0.5 rounded-md text-[11px] font-arcade font-bold text-[#111412]"
                        style={{ backgroundColor: biome.badgeColor }}
                      >
                        {biome.name}
                      </span>
                      <div className="flex items-center gap-1">
                        {isHeroSpecialty && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#2b8a3e] text-[#d3f9d8] border border-[#69db7c]/50">
                            ★ SỞ TRƯỜNG
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                            selected ? 'bg-[#ffd43b] text-[#111412]' : 'bg-white/[0.06] text-[#9cb09e]'
                          }`}
                        >
                          {selected ? 'ĐANG CHỌN' : 'CHỌN'}
                        </span>
                      </div>
                    </div>

                    <div className="w-full h-24 rounded-lg overflow-hidden relative border border-white/10">
                      <BiomePreviewCanvas biomeId={biome.id} width={280} height={96} />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-2 py-1.5 flex items-center justify-between text-[10px] font-bold">
                        <span className="text-white/95 truncate">{biome.monsterArmorName}</span>
                      </div>
                    </div>

                    <div className="text-[11px] text-[#d4e3d8] leading-snug">
                      <span className="font-bold" style={{ color: biome.accentColor }}>
                        Đặc biệt:
                      </span>{' '}
                      {biome.specialFeatureDesc}
                    </div>

                    <div
                      className={`rounded-lg p-2.5 border text-[11px] leading-snug ${
                        masteryLv === 0
                          ? 'bg-[#291317]/80 border-[#ff6b6b]/35 text-[#ffd2d2]'
                          : 'bg-[#10261d]/80 border-[#38d9a9]/35 text-[#c3fae8]'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold mb-0.5">
                        <span className="flex items-center gap-1">
                          {masteryLv === 0 && <ShieldAlert className="w-3.5 h-3.5 text-[#ff8787]" />}
                          <span>{biome.statName}</span>
                        </span>
                        <span className="font-mono-num text-[#ffd43b]">LV.{masteryLv}/5</span>
                      </div>
                      <div className="opacity-95">{masteryLv === 0 ? biome.statWithoutPenalty : biome.statWithBonus}</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={masteryLv >= 5 || !canUpgrade}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (masteryLv >= 5 || state.coins < statCost) return;
                      audioEngine.upgrade();
                      onUpdateState((prev) => ({
                        ...prev,
                        coins: prev.coins - statCost,
                        biomeMasteryLevels: {
                          ...prev.biomeMasteryLevels,
                          [biome.id]: masteryLv + 1,
                        },
                      }));
                    }}
                    className={`pixel-btn w-full min-h-[38px] py-1.5 px-2 text-xs font-bold font-mono-num ${
                      masteryLv >= 5
                        ? 'bg-[#24593c] text-[#d8f5a2]'
                        : canUpgrade
                        ? 'bg-[#fab005] text-[#111412]'
                        : 'bg-[#252c2f] text-[#909ea5]'
                    }`}
                  >
                    {masteryLv >= 5
                      ? 'ĐÃ TỐI ĐA LV.5 ★'
                      : masteryLv === 0
                      ? `MỞ CHỈ SỐ (${statCost.toLocaleString()} XU)`
                      : `NÂNG LV.${masteryLv + 1} (${statCost.toLocaleString()} XU)`}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* 03. Two-Column Tactical Command Deck */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left 7 Cols: Hero Telemetry, Evolution, Ultimates & Skill Simulator */}
          <div className="lg:col-span-7 vip-glass-card p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9cb09e]">
                    {curSkin ? curSkin.title : curHero.title}
                  </span>
                  <h2 className="font-arcade text-xl sm:text-2xl font-bold text-white flex flex-wrap items-center gap-2 mt-0.5">
                    <span>{curHero.name}</span>
                    {curSkin ? (
                      <span
                        className="text-[11px] font-mono-num px-2 py-0.5 rounded-md text-[#111412] font-bold"
                        style={{ backgroundColor: curSkin.badgeColor }}
                      >
                        VIP +{curSkin.hpBonus} HP · +{Math.round(curSkin.dmgPctBonus * 100)}% ST · +{curSkin.speedBonus} Tốc
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium text-[#8fa699]">
                        · Chiến Thần Nam
                      </span>
                    )}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      audioEngine.uiClick();
                      setShopMode('hero');
                    }}
                    className="pixel-btn min-h-[38px] px-3 py-1.5 bg-[#f59f00] text-[#111412] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>Trang Bị Cận Cảnh</span>
                  </button>
                  <div className="relative overflow-hidden hud-stat-pulse hud-accent-gold font-mono-num text-xs sm:text-sm font-bold px-3 py-1.5 bg-[#090e10] border border-[#ffd43b]/45 rounded-lg text-[#ffd43b]">
                    <HudSparkles count={3} color="#ffe066" secondaryColor="#fff3bf" size="xs" speed="calm" seed={19} />
                    <span className="relative z-10 hud-value-pulse">★ {stars} / 5</span>
                  </div>
                </div>
              </div>

              {/* 4-Column Stat Telemetry Grid with Smooth Pulsing Glow & Particle Motes */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="vip-stat-tile hud-stat-pulse hud-accent-coral p-2.5 text-center" style={{ '--hud-pulse-dur': '3.0s' } as React.CSSProperties}>
                  <HudSparkles count={4} color="#ff8787" secondaryColor="#ffa8a8" size="xs" speed="calm" seed={1} />
                  <div className="relative z-10 text-[11px] text-[#9cb09e]">Máu Tối Đa</div>
                  <div className="relative z-10 font-mono-num text-lg font-bold text-[#ff8787] hud-value-pulse mt-0.5">{computed.maxHp}</div>
                </div>
                <div className="vip-stat-tile hud-stat-pulse hud-accent-sky p-2.5 text-center" style={{ '--hud-pulse-dur': '3.4s', animationDelay: '0.4s' } as React.CSSProperties}>
                  <HudSparkles count={4} color="#74c0fc" secondaryColor="#a5d8ff" size="xs" speed="calm" seed={2} />
                  <div className="relative z-10 text-[11px] text-[#9cb09e]">Tốc Chạy</div>
                  <div className="relative z-10 font-mono-num text-lg font-bold text-[#74c0fc] hud-value-pulse mt-0.5">{computed.speed}</div>
                </div>
                <div className="vip-stat-tile hud-stat-pulse hud-accent-gold p-2.5 text-center" style={{ '--hud-pulse-dur': '2.8s', animationDelay: '0.8s' } as React.CSSProperties}>
                  <HudSparkles count={5} color="#ffd43b" secondaryColor="#ff922b" size="xs" speed="normal" seed={3} />
                  <div className="relative z-10 text-[11px] text-[#9cb09e]">Sát Thương</div>
                  <div className="relative z-10 font-mono-num text-lg font-bold text-[#ffd43b] hud-value-pulse mt-0.5">{computed.baseDmg}</div>
                </div>
                <div className="vip-stat-tile hud-stat-pulse hud-accent-emerald p-2.5 text-center" style={{ '--hud-pulse-dur': '3.6s', animationDelay: '1.2s' } as React.CSSProperties}>
                  <HudSparkles count={4} color="#69db7c" secondaryColor="#b2f2bb" size="xs" speed="calm" seed={4} />
                  <div className="relative z-10 text-[11px] text-[#9cb09e]">Giáp Tổng</div>
                  <div className="relative z-10 font-mono-num text-lg font-bold text-[#69db7c] hud-value-pulse mt-0.5">
                    {Math.round(computed.armorPct * 100)}%
                  </div>
                </div>
              </div>

              {/* Hero Luck & VIP Drop Multiplier Banner */}
              <div className="relative overflow-hidden hud-stat-pulse hud-accent-emerald rounded-xl p-2.5 bg-gradient-to-r from-[#14231b] via-[#10242a] to-[#1c1224] border border-[#51cf66]/45 flex flex-wrap items-center justify-between gap-2">
                <HudSparkles count={7} color="#69db7c" secondaryColor="#ffd43b" size="xs" speed="calm" seed={11} />
                <div className="relative z-10 flex items-center gap-2">
                  <span className="text-base hud-aura-breath">🍀</span>
                  <div>
                    <div className="text-[11px] font-bold text-[#8ce99a] flex items-center gap-1.5">
                      <span>VẬN MAY &amp; RƠI ĐỒ XỊN:</span>
                      <span className="font-mono-num px-1.5 py-0.5 rounded bg-black/40 border border-white/10 hud-value-pulse" style={{ color: computed.luck.color }}>
                        {computed.luck.tierName}
                      </span>
                    </div>
                    <div className="text-[10px] text-[#bfd0c6]">
                      Tướng cấp cao tăng mạnh tỷ lệ rớt Giáp Xe, Kim Cương, Chìa Gacha &amp; Buff 5★–12★
                    </div>
                  </div>
                </div>
                <div className="relative z-10 flex items-center gap-2.5 font-mono-num text-xs font-bold shrink-0">
                  <span className="text-[#ffd43b] drop-shadow-[0_0_8px_rgba(255,212,59,0.45)]">Rơi Đồ x{computed.luck.dropLuckMult.toFixed(2)}</span>
                  <span className="text-[#a5d8ff] drop-shadow-[0_0_8px_rgba(116,192,252,0.4)]">Buff Xịn x{computed.luck.buffRarityMult.toFixed(2)}</span>
                  <span className="text-[#69db7c] drop-shadow-[0_0_8px_rgba(105,219,124,0.45)]">+{computed.luck.luckPercent}% May Mắn</span>
                </div>
              </div>

              <p className="text-sm text-[#d4e2d6] leading-relaxed">{curHero.desc}</p>

              {/* Star Visual Evolution Strip (1★ -> 5★) */}
              <div className="pixel-panel-soft p-3 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-[#ffe066]">TIẾN HÓA NGOẠI HÌNH THEO SAO</span>
                  <span className="font-mono-num text-[#9cb09e]">{stars}/5 ĐÃ MỞ</span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {HERO_STAR_EVOLUTIONS.map((evo) => {
                    const active = stars >= evo.star;
                    return (
                      <div
                        key={evo.star}
                        title={evo.detail}
                        className={`rounded-lg p-1.5 border text-center transition-colors ${
                          active
                            ? 'bg-[#2c2511] border-[#ffd43b]/70 text-[#fff3bf]'
                            : 'bg-[#0b1012] border-white/[0.08] text-[#6d7e77]'
                        }`}
                      >
                        <div className="font-mono-num text-[11px] font-bold">{evo.star}★</div>
                        <div className="text-[10px] font-semibold leading-tight mt-0.5 line-clamp-2">
                          {evo.title}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Hero [Q] & optional [F] Ultimates */}
              <div className="grid grid-cols-1 gap-2.5">
                <div className="pixel-panel-soft p-3 space-y-1 border-white/10">
                  <div className="flex items-center justify-between text-xs font-bold gap-2">
                    <span className="text-[#ffd43b] flex items-center gap-1.5">
                      <span className="tactical-kbd text-[#ffd43b]">Q</span>
                      <span>TUYỆT CHIÊU: {curHero.specialSkill.name}</span>
                    </span>
                    <span className="font-mono-num text-[#9cb09e] shrink-0">Hồi {curHero.specialSkill.cooldownSec}s</span>
                  </div>
                  <p className="text-xs text-[#d6e3d7] leading-snug">{curHero.specialSkill.summary}</p>
                </div>

                {curHero.secondSpecialSkill && (
                  <div className="rounded-xl bg-[#27111c]/85 border border-[#ff2a4b]/45 p-3 space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold gap-2">
                      <span className="text-[#ff6b8b] flex items-center gap-1.5">
                        <span className="tactical-kbd text-[#ff8787]">F</span>
                        <span>TUYỆT CHIÊU 2: {curHero.secondSpecialSkill.name}</span>
                      </span>
                      <span className="font-mono-num text-[#ffa8a8] shrink-0">
                        Hồi {curHero.secondSpecialSkill.cooldownSec}s
                      </span>
                    </div>
                    <p className="text-xs text-[#f3d9e2] leading-snug">{curHero.secondSpecialSkill.summary}</p>
                  </div>
                )}

                {(() => {
                  const specBiome = getBiomeById(curHero.specialtyBiomeId);
                  const isActiveSpec = (state.selectedBiomeId || 'inferno') === curHero.specialtyBiomeId;
                  return (
                    <div
                      className={`rounded-xl p-3 space-y-1 border ${
                        isActiveSpec
                          ? 'bg-[#112c20]/90 border-[#51cf66]/70 shadow-[0_0_16px_rgba(81,207,102,0.18)]'
                          : 'bg-[#131d1b]/85 border-[#20c997]/35'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold gap-2 flex-wrap">
                        <span className="text-[#69db7c] flex items-center gap-1.5">
                          <span className="tactical-kbd text-[#69db7c]">H</span>
                          <span>SỞ TRƯỜNG ({specBiome.name}): {curHero.specialtySkillName}</span>
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                            isActiveSpec
                              ? 'bg-[#51cf66] text-[#111412]'
                              : 'bg-white/10 text-[#9cb09e]'
                          }`}
                        >
                          {isActiveSpec ? '★ ĐANG KÍCH HOẠT' : `CHỌN ${specBiome.name}`}
                        </span>
                      </div>
                      <p className="text-xs text-[#d3f9d8] leading-snug">{curHero.specialtyBuffDesc}</p>
                      <p className="text-[11px] text-[#a5d8ff] leading-snug">{curHero.specialtySkillDesc}</p>
                    </div>
                  );
                })()}
              </div>

              {/* Exclusive Level-Up Skills + Live Skill Simulator */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#8ce99a] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {heroExclusiveSkills.length} Kỹ Năng Độc Quyền · Nhấn để mô phỏng
                    </span>
                  </span>
                  <button
                    onClick={() => {
                      audioEngine.uiClick();
                      setCodexFilter(curHero.id);
                      setCodexOpen(true);
                    }}
                    className="text-[#74c0fc] hover:text-white hover:underline font-semibold cursor-pointer"
                  >
                    Xem tất cả ({SKILL_POOL.length})
                  </button>
                </div>
                <div
                  className={`grid grid-cols-1 sm:grid-cols-2 gap-2 ${
                    heroExclusiveSkills.length > 4 ? 'max-h-36 overflow-y-auto custom-scroll pr-1' : ''
                  }`}
                >
                  {heroExclusiveSkills.map((sk) => {
                    const activeSim =
                      (heroExclusiveSkills.find((x) => x.id === selectedLobbySkillId) || heroExclusiveSkills[0])?.id === sk.id;
                    return (
                      <button
                        type="button"
                        key={sk.id}
                        onClick={() => {
                          audioEngine.uiClick();
                          setSelectedLobbySkillId(sk.id);
                        }}
                        className={`text-left rounded-lg p-2.5 border transition-all cursor-pointer ${
                          activeSim
                            ? 'bg-[#1a2923] border-[#ffd43b] shadow-[0_0_16px_rgba(255,212,59,0.12)]'
                            : 'bg-[#0c1214] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="text-xs font-bold" style={{ color: sk.color }}>
                          {sk.name}
                        </div>
                        <div className="text-[11px] text-[#bfd0c6] mt-0.5 leading-snug">{sk.desc}</div>
                      </button>
                    );
                  })}
                </div>
                {heroExclusiveSkills.length > 0 && (
                  <div className="pt-1 space-y-1.5">
                    <div className="text-[11px] text-[#ffe066] font-bold">
                      Mô phỏng thực chiến:{' '}
                      {(heroExclusiveSkills.find((x) => x.id === selectedLobbySkillId) || heroExclusiveSkills[0]).name}
                    </div>
                    <SkillSimulatorCanvas
                      heroId={curHero.id}
                      skill={heroExclusiveSkills.find((x) => x.id === selectedLobbySkillId) || heroExclusiveSkills[0]}
                      heroStars={stars}
                      height={118}
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
              <div className="text-xs text-[#8ce99a] font-semibold whitespace-pre-line">
                {curHero.bonusText}
              </div>
              <button
                onClick={handleUpgradeOrUnlockHero}
                disabled={isUnlocked ? stars >= 5 || state.coins < upgradeCost : state.coins < curHero.unlockCost}
                className="pixel-btn min-h-[42px] px-5 py-2.5 bg-[#fab005] text-[#141714] font-bold text-sm font-mono-num whitespace-nowrap shrink-0"
              >
                {!isUnlocked
                  ? `MỞ KHÓA (${curHero.unlockCost.toLocaleString()} XU)`
                  : stars >= 5
                  ? 'ĐÃ TỐI ĐA ★'
                  : `NÂNG SAO (${upgradeCost.toLocaleString()} XU)`}
              </button>
            </div>
          </div>

          {/* Right 5 Cols: Spotlight Loadout Combo & PLAY CTA */}
          <div className="lg:col-span-5 vip-glass-card p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-arcade text-base font-bold text-[#ffd43b] tracking-wide flex items-center gap-2">
                  <span>03.</span>
                  <span>TỔ HỢP RA TRẬN</span>
                </h2>
                <button
                  onClick={() => {
                    audioEngine.uiClick();
                    setComboDir((cur) => PREVIEW_DIRS[(PREVIEW_DIRS.indexOf(cur) + 1) % PREVIEW_DIRS.length]);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white/[0.06] border border-white/15 text-[11px] font-bold text-[#d8f5a2] flex items-center gap-1.5 cursor-pointer hover:bg-white/12 whitespace-nowrap"
                >
                  <RotateCw className="w-3 h-3" />
                  <span>Hướng: {PREVIEW_DIR_NAMES[comboDir]}</span>
                </button>
              </div>

              <div className="w-full h-36 rounded-xl bg-gradient-to-b from-[#131d21] to-[#0a0e10] border border-white/12 flex items-center justify-center relative overflow-hidden">
                <div className="pointer-events-none absolute inset-x-10 bottom-3 h-6 rounded-full bg-[#ffd43b]/15 blur-xl" />
                <LoadoutComboPreview
                  heroId={curHero.id}
                  stars={stars}
                  skinId={state.equippedSkins?.[curHero.id] || 'default'}
                  vehicleId={equippedVeh.veh.id}
                  vehicleSkinId={state.equippedVehicleSkins?.[equippedVeh.veh.id] || 'default'}
                  vehicleStars={equippedVeh.stars}
                  gunId={state.mountedGunId !== 'none' ? state.mountedGunId : state.equippedGunId}
                  gunSkinId={(() => {
                    const gId = state.mountedGunId !== 'none' ? state.mountedGunId : state.equippedGunId;
                    return gId !== 'none' ? state.equippedGunSkins?.[gId] || 'default' : 'default';
                  })()}
                  gunStars={(() => {
                    const gId = state.mountedGunId !== 'none' ? state.mountedGunId : state.equippedGunId;
                    return gId !== 'none' ? state.gunStars?.[gId] || 0 : 0;
                  })()}
                  secondaryGunId={secondaryGun ? secondaryGun.id : 'none'}
                  secondaryGunSkinId={secondaryGun ? state.equippedGunSkins?.[secondaryGun.id] || 'default' : 'default'}
                  secondaryGunStars={secondaryGun ? state.gunStars?.[secondaryGun.id] || 0 : 0}
                  auxGunId={state.vehicleAuxGunId}
                  shieldId={state.equippedShieldId}
                  shieldSkinId={
                    state.equippedShieldId && state.equippedShieldId !== 'none'
                      ? state.equippedShieldSkins?.[state.equippedShieldId] || 'default'
                      : 'default'
                  }
                  armorId={state.equippedArmorId}
                  equippedHeroArmorPieces={state.equippedHeroArmorPieces}
                  equippedVehicleArmorPlates={state.equippedVehicleArmorPlates}
                  heroForgeLv={heroForgeLv}
                  gunForgeLv={gunForgeLv}
                  vehForgeLv={vehForgeLv}
                  shieldForgeLv={shieldForgeLv}
                  dir={comboDir}
                  darkWings={abyssWingsOn}
                  darkAura={abyssAuraOn}
                />
              </div>

              <div className="space-y-2.5 text-xs">
                {curSkin && (
                  <div className="pixel-panel-soft p-3 space-y-1 border border-[#ffd43b]/35">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold truncate flex items-center gap-1.5" style={{ color: curSkin.badgeColor }}>
                        <span className="tactical-kbd" style={{ color: curSkin.badgeColor }}>G</span>
                        <span className="truncate">CHIÊU SKIN: {curSkin.skinSkill.name}</span>
                      </span>
                      <span className="font-mono-num text-[#9cb09e] shrink-0">
                        x{curSkin.skinSkill.dmgMult} ST · {curSkin.skinSkill.cooldownSec}s
                      </span>
                    </div>
                    <div className="text-[#dce8df] leading-snug">{curSkin.skinSkill.activeSummary}</div>
                    <div className="text-[11px] text-[#69db7c]">
                      ✦ Nội tại ({curSkin.skinSkill.passiveName}): {curSkin.skinSkill.passiveSummary}
                    </div>
                  </div>
                )}

                {/* Vehicle & [SPACE] Skill */}
                <div className="pixel-panel-soft p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#74c0fc] truncate flex items-center gap-1.5">
                      <span className="tactical-kbd text-[#74c0fc]">SPACE</span>
                      <span className="truncate">
                        {equippedVeh.veh.name} LV.{equippedVeh.lv}{' '}
                        <span className="text-[#ffd43b]">{'★'.repeat(equippedVeh.stars)}</span>
                      </span>
                    </span>
                    <button
                      onClick={() => {
                        audioEngine.uiClick();
                        setShopMode('car');
                      }}
                      className="px-2.5 py-1 rounded-md bg-[#1971c2] hover:bg-[#1c7ed6] text-white text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Đổi / Nâng Xe
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-[#ffd43b] font-semibold">
                    <span>{equippedVeh.veh.specialSkill.name}</span>
                    <span className="font-mono-num text-[#9cb09e]">
                      Giáp {Math.round(equippedVeh.armorPct * 100)}% · Hồi{' '}
                      {((equippedVeh.veh.specialSkill.cooldownSec ?? 8) * equippedVeh.cdrMult).toFixed(1)}s
                    </span>
                  </div>
                  <div className="text-[11px] text-[#66d9e8]">
                    Súng phụ xe:{' '}
                    <span className="text-white font-semibold">
                      {state.vehicleAuxGunId && state.vehicleAuxGunId !== 'none'
                        ? `${getVehicleAuxGunById(state.vehicleAuxGunId)?.name} LV.${state.vehicleAuxGunLevels?.[state.vehicleAuxGunId] || 1}`
                        : 'Chưa gắn'}
                    </span>
                  </div>
                  <div className="text-[#b8c9bf] leading-snug">{equippedVeh.veh.specialSkill.summary}</div>
                </div>

                {/* Dual Gun [R] Active Skill + Secondary Gun */}
                <div className="pixel-panel-soft p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#ffa94d] truncate flex items-center gap-1.5">
                      <span className="tactical-kbd text-[#ffa94d]">R</span>
                      <span className="truncate">
                        {equippedGun.isEmpty ? 'Chưa gắn Súng 1' : `${equippedGun.gun.name} LV.${equippedGun.lv}`}{' '}
                        {!equippedGun.isEmpty && <span className="text-[#ffd43b]">{'★'.repeat(equippedGun.stars)}</span>}
                      </span>
                    </span>
                    <button
                      onClick={() => {
                        audioEngine.uiClick();
                        setShopMode('gun');
                      }}
                      className="px-2.5 py-1 rounded-md bg-[#e67700] hover:bg-[#f08c00] text-white text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Súng Đôi / Nâng
                    </button>
                  </div>
                  <div className="text-[11px] text-[#a5d8ff]">
                    Súng 2 song song:{' '}
                    <span className="text-white font-semibold">
                      {secondaryGun ? `${secondaryGun.name} LV.${state.gunLevels?.[secondaryGun.id] || 1}` : 'Chưa gắn'}
                    </span>
                  </div>
                  {!equippedGun.isEmpty && (
                    <div>
                      <div className="flex items-center justify-between text-[#fff3bf] font-semibold">
                        <span>{equippedGun.gun.activeSkill.name}</span>
                        <span className="font-mono-num text-[#9cb09e]">
                          Xuyên {equippedGun.pierce} · Hồi{' '}
                          {((equippedGun.gun.activeSkill.cooldownSec ?? 7.5) * equippedGun.cdrMult).toFixed(1)}s
                        </span>
                      </div>
                      <div className="text-[#c5d6cc] mt-0.5 leading-snug">{equippedGun.gun.activeSkill.summary}</div>
                    </div>
                  )}
                </div>

                {/* Shield, Melee & Boss Armor Quick Bar */}
                <div className="pixel-panel-soft p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#ff8787] truncate flex items-center gap-1.5">
                      <span className="tactical-kbd text-[#ff8787]">2</span>
                      <span className="truncate">Cận Chiến: {equippedMeleeLabel}</span>
                    </span>
                    <button
                      onClick={() => {
                        audioEngine.uiClick();
                        setShopMode('hero');
                      }}
                      className="px-2.5 py-1 rounded-md bg-[#f59f00] hover:bg-[#fcc419] text-[#111412] text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                    >
                      Trang Bị Tướng
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.07]">
                    <span className="font-bold text-[#38d9a9] truncate flex items-center gap-1.5">
                      <span className="tactical-kbd text-[#38d9a9]">3</span>
                      <span className="truncate">
                        Khiên: {equippedShield ? `${equippedShield.sh.name} LV.${equippedShield.lv}` : 'Chưa trang bị'}
                      </span>
                    </span>
                    <button
                      onClick={() => {
                        audioEngine.uiClick();
                        setShopMode('shield');
                      }}
                      className="px-2.5 py-1 rounded-md bg-[#0ca678] hover:bg-[#12b886] text-white text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                    >
                      Kho Khiên
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.07]">
                    <span className="font-bold text-[#e599f7] truncate flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-[#e599f7] shrink-0" />
                      <span className="truncate">Giáp Boss: {equippedArmor ? equippedArmor.name : 'Chưa mặc'}</span>
                    </span>
                    <button
                      onClick={() => {
                        audioEngine.uiClick();
                        setForgeOpen(true);
                      }}
                      className="px-2.5 py-1 rounded-md bg-[#7048e8] hover:bg-[#7950f2] text-white text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                    >
                      Lò Rèn &amp; Giáp
                    </button>
                  </div>
                  {(() => {
                    const eqPet = getPetById(state.equippedPetId);
                    if (!eqPet) {
                      return (
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.07]">
                          <span className="font-bold text-[#7dd3fc] truncate flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-[#7dd3fc] shrink-0" />
                            <span className="truncate">Pet: Chưa mang pet đồng hành</span>
                          </span>
                          <button
                            onClick={() => {
                              audioEngine.uiClick();
                              setPetOpen(true);
                            }}
                            className="px-2.5 py-1 rounded-md bg-[#0284c7] hover:bg-[#0369a1] text-white text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                          >
                            Chọn / Mua Pet
                          </button>
                        </div>
                      );
                    }
                    const pStats = getPetComputedStats(state, eqPet.id);
                    const curLv = pStats.level || 1;
                    const isMax = curLv >= PET_MAX_LEVEL;
                    const lvCost = getPetLevelUpgradeCost(eqPet, curLv);
                    const canUp = !isMax && state.coins >= lvCost.coins && (state.darkSteel || 0) >= lvCost.darkSteel;
                    return (
                      <div className="pt-2 border-t border-white/[0.07] space-y-2">
                        <div className="flex items-center gap-2.5 bg-[#0b1b26] border border-[#38bdf8]/35 rounded-lg p-2">
                          <div className="w-12 h-10 rounded bg-black/45 border border-white/10 shrink-0 overflow-hidden">
                            <PetPreviewCanvas petId={eqPet.id} state={state} width={76} height={60} scale={1.55} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-xs text-white truncate">{eqPet.name}</span>
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-black font-mono-num bg-amber-500/25 text-amber-200 border border-amber-400/45">
                                Lv.{curLv}/{PET_MAX_LEVEL}
                              </span>
                            </div>
                            <div className="text-[10px] text-[#7dd3fc] truncate">
                              ⚡ {eqPet.activeSkillName} ({pStats.activeSkillCooldown}s)
                            </div>
                            <div className="text-[9px] text-[#9eb2a7] font-mono-num">
                              HP {pStats.maxHp} · ST {pStats.dmg} · {pStats.evolution.label}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            disabled={!canUp}
                            onClick={() => {
                              if (!canUp) return;
                              audioEngine.upgrade();
                              onUpdateState((prev) => {
                                const prevUp = { ...DEFAULT_PET_UPGRADES, ...(prev.petUpgrades?.[eqPet.id] || {}) };
                                return {
                                  ...prev,
                                  coins: prev.coins - lvCost.coins,
                                  darkSteel: Math.max(0, (prev.darkSteel || 0) - lvCost.darkSteel),
                                  petUpgrades: {
                                    ...(prev.petUpgrades || {}),
                                    [eqPet.id]: {
                                      ...prevUp,
                                      level: Math.min(PET_MAX_LEVEL, Math.max(1, Math.floor(prevUp.level || 1)) + 1),
                                    },
                                  },
                                };
                              });
                            }}
                            className={`flex-1 py-1.5 px-2 rounded-md text-[10px] font-black font-mono-num border transition cursor-pointer ${
                              isMax
                                ? 'bg-[#2b8a3e]/30 border-[#51cf66]/40 text-[#8ce99a] cursor-default'
                                : canUp
                                ? 'bg-gradient-to-r from-[#38bdf8] to-[#a855f7] text-white border-white/50 hover:brightness-110'
                                : 'bg-white/5 border-white/10 text-[#7d8b95] cursor-not-allowed'
                            }`}
                          >
                            {isMax
                              ? 'PET CẤP MAX'
                              : `NÂNG Lv.${curLv + 1} (${lvCost.coins.toLocaleString()} Xu${lvCost.darkSteel > 0 ? `+${lvCost.darkSteel}ĐHT` : ''})`}
                          </button>
                          <button
                            onClick={() => {
                              audioEngine.uiClick();
                              setPetOpen(true);
                            }}
                            className="px-2.5 py-1.5 rounded-md bg-[#0284c7] hover:bg-[#0369a1] text-white text-[10px] font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                          >
                            Trại Pet
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* Game Mode Selector: Sinh Tồn vs Boss Rush vs Tháp Vô Tận */}
            <div className="pixel-panel-soft p-2.5 border border-white/15 bg-[#0c1317]/90">
              <div className="flex items-center justify-between text-[11px] font-bold mb-1.5 gap-2">
                <span className="text-[#a5f3fc]">CHẾ ĐỘ CHƠI</span>
                <span
                  className={
                    gameMode === 'boss_rush'
                      ? 'text-[#ff8787]'
                      : gameMode === 'endless_tower'
                      ? 'text-fuchsia-300'
                      : 'text-[#69db7c]'
                  }
                >
                  {gameMode === 'boss_rush'
                    ? (state.bestBossRushTimeSec || 0) > 0
                      ? `25 Boss · Kỷ lục: ${formatBestTime(state.bestBossRushTimeSec || 0)} (${state.bossRushClears || 0} lần)`
                      : '25 Boss liên hoàn · Thưởng đặc biệt'
                    : gameMode === 'endless_tower'
                    ? `Kỷ lục: Tầng ${state.bestTowerFloor || 0} · Đá Hắc Thiết`
                    : 'Sinh tồn theo màn'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.uiClick();
                    onChangeGameMode?.('survival');
                  }}
                  className={`py-2 px-1.5 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                    gameMode === 'survival'
                      ? 'bg-[#2b8a3e] border-[#8ce99a] text-white shadow'
                      : 'bg-white/[0.04] border-white/10 text-[#b8c9bf] hover:border-white/30'
                  }`}
                >
                  <Swords className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Sinh Tồn</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.uiClick();
                    onChangeGameMode?.('boss_rush');
                  }}
                  className={`py-2 px-1.5 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                    gameMode === 'boss_rush'
                      ? 'bg-[#c92a2a] border-[#ffa8a8] text-white shadow'
                      : 'bg-white/[0.04] border-white/10 text-[#b8c9bf] hover:border-white/30'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Boss Rush</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.uiClick();
                    onChangeGameMode?.('endless_tower');
                  }}
                  className={`py-2 px-1.5 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                    gameMode === 'endless_tower'
                      ? 'bg-[#a21caf] border-[#f0abfc] text-white shadow-[0_0_12px_rgba(217,70,239,0.4)]'
                      : 'bg-white/[0.04] border-white/10 text-[#e9d5ff] hover:border-fuchsia-400/50'
                  }`}
                >
                  <Crown className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Tháp Vô Tận</span>
                </button>
              </div>
            </div>

            {/* 4-Tier Difficulty Selector */}
            {(() => {
              const curDiff = getDifficultyById(state.difficulty || 'normal');
              return (
                <div className="pixel-panel-soft p-3 space-y-2 border border-white/15 bg-[#0c1317]/90">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#ffd43b]">ĐỘ KHÓ CHIẾN TRƯỜNG</span>
                    <span className="font-mono-num text-[11px]" style={{ color: curDiff.color }}>
                      {curDiff.name} · {curDiff.tag}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {DIFFICULTIES.map((df) => {
                      const active = (state.difficulty || 'normal') === df.id;
                      return (
                        <button
                          key={df.id}
                          type="button"
                          onClick={() => {
                            audioEngine.uiClick();
                            onUpdateState((prev) => ({ ...prev, difficulty: df.id as DifficultyId }));
                          }}
                          className={`py-1.5 px-1 rounded-lg border text-[11px] font-arcade font-bold transition-all cursor-pointer ${
                            active
                              ? 'text-[#111412] border-white shadow-md scale-[1.02]'
                              : 'bg-white/[0.04] text-[#b8c9bf] border-white/10 hover:border-white/30'
                          }`}
                          style={active ? { backgroundColor: df.color } : undefined}
                        >
                          {df.name}
                        </button>
                      );
                    })}
                  </div>
                  <div className="text-[11px] text-[#bfd0c6] leading-snug">{curDiff.desc}</div>
                </div>
              );
            })()}

            <button
              onClick={() => {
                audioEngine.uiClick();
                onStartGame();
              }}
              disabled={!isUnlocked}
              className="pixel-btn play-cta hud-play-aura w-full min-h-[56px] py-3.5 px-6 font-arcade font-bold text-2xl tracking-wider flex items-center justify-center gap-3 whitespace-nowrap"
            >
              {isUnlocked && (
                <HudSparkles count={7} color="#fff3bf" secondaryColor="#ffd43b" size="sm" speed="normal" seed={27} />
              )}
              <Play className="relative z-10 w-6 h-6 fill-[#141714]" />
              <span className="relative z-10">{isUnlocked ? 'VÀO TRẬN' : 'MỞ KHÓA TƯỚNG ĐỂ CHƠI'}</span>
            </button>
          </div>
        </section>

        {/* Controls Footer Legend */}
        <footer className="pixel-panel-soft px-4 py-2.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-[#a9bdb2]">
          <span className="flex items-center gap-1.5">
            <span className="tactical-kbd text-[#ffd43b]">WASD</span>
            <span>Di chuyển</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="tactical-kbd text-[#38d9a9]">TAB / 1-3</span>
            <span>Đổi Súng · Kiếm · Khiên</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="tactical-kbd text-[#74c0fc]">E</span>
            <span>Lướt né</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="tactical-kbd text-[#69db7c]">SPACE</span>
            <span>Chiêu Xe</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="tactical-kbd text-[#ffa94d]">R</span>
            <span>Chiêu Súng</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="tactical-kbd text-[#da77f2]">Q</span>
            <span>Chiêu Tướng</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="tactical-kbd text-[#51cf66]">H</span>
            <span>Chiêu Sở Trường</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="tactical-kbd text-[#ff6b8b]">F / O</span>
            <span>Chiêu 2 &amp; Đầu lâu</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="tactical-kbd text-[#22d3ee]">T / X</span>
            <span>Góc nhìn &amp; Ngừng bắn</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="tactical-kbd text-[#ffe066]">Chuột</span>
            <span>Xoay xe &amp; Bắn</span>
          </span>
        </footer>
      </main>

      <ShopModal
        mode={shopMode}
        state={state}
        onUpdateState={onUpdateState}
        onChangeMode={(next) => setShopMode(next)}
        onClose={() => setShopMode(null)}
        isAdminUnlocked={isAdminUnlocked}
        onSetAdminUnlocked={onSetAdminUnlocked}
        activeAccountSession={activeAccountSession}
      />

      {mossyChestOpen && (
        <MossyChestModal
          persist={state}
          onUpdatePersist={onUpdateState}
          onClose={() => setMossyChestOpen(false)}
        />
      )}

      <ForgeModal
        open={forgeOpen}
        state={state}
        onUpdateState={onUpdateState}
        onClose={() => setForgeOpen(false)}
      />

      {gachaOpen && (
        <GachaModal
          state={state}
          onUpdateState={onUpdateState}
          onClose={() => setGachaOpen(false)}
        />
      )}

      {bestiaryOpen && (
        <CodexModal
          state={state}
          onClose={() => setBestiaryOpen(false)}
        />
      )}

      {fusionCodexOpen && (
        <FusionCodexModal
          state={state}
          onUpdateState={onUpdateState}
          onClose={() => setFusionCodexOpen(false)}
          onJumpToFusionLab={() => {
            window.setTimeout(() => {
              document.getElementById('vehicle-fusion-lab')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 60);
          }}
        />
      )}

      {dailyQuestsOpen && (
        <DailyQuestsModal
          state={state}
          onUpdateState={onUpdateState}
          onClose={() => setDailyQuestsOpen(false)}
        />
      )}

      {achievementModalOpen && (
        <AchievementModal
          state={state}
          onUpdateState={onUpdateState}
          onClose={() => setAchievementModalOpen(false)}
        />
      )}

      {/* Skill Codex Modal */}
      {codexOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-40 flex items-center justify-center p-3 sm:p-5">
          <div className="w-full max-w-5xl max-h-[90vh] vip-glass-card p-4 sm:p-6 flex flex-col gap-4 overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <h2 className="font-arcade text-lg sm:text-xl font-bold text-[#ffd43b]">
                  SỔ TAY KỸ NĂNG &amp; HỆ THỐNG 1★–10★ ({SKILL_POOL.length} KỸ NĂNG)
                </h2>
                <p className="text-xs text-[#b7c7b9] mt-0.5">
                  Đầu trận mở 1★–2★; càng về sau mở 5★–10★ với 50 kỹ năng siêu cấp &amp; 20 kỹ năng Chúa Tể Hắc Ám.
                </p>
              </div>
              <button
                onClick={() => setCodexOpen(false)}
                className="pixel-btn min-h-[38px] min-w-[38px] p-2 bg-[#c92a2a] text-white shrink-0 flex items-center justify-center"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 1★–10★ Skill Tier Guide */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 max-h-40 overflow-y-auto custom-scroll pr-1">
              {([1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as SkillStarTier[]).map((t) => {
                const tm = SKILL_STAR_TIERS[t];
                return (
                  <div
                    key={t}
                    className="rounded-lg p-2 border text-left"
                    style={{
                      background: tm.bgGradient,
                      borderColor: tm.borderColor,
                    }}
                  >
                    <div className="text-[11px] font-arcade font-bold" style={{ color: tm.accentColor }}>
                      {t}★ {tm.name.split(' · ')[1]}
                    </div>
                    <div className="text-[10px] text-[#dce8dc] mt-0.5 leading-snug">{tm.bonusDesc}</div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 shrink-0">
              {HEROES.map((h) => {
                const count = SKILL_POOL.filter((s) => s.heroExclusive === h.id).length;
                return (
                  <button
                    key={h.id}
                    onClick={() => {
                      audioEngine.uiClick();
                      setCodexFilter(h.id);
                    }}
                    className={`pixel-btn px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
                      codexFilter === h.id ? 'bg-[#ffd43b] text-[#111412]' : 'bg-[#192224] text-white'
                    }`}
                  >
                    {h.name} ({count})
                  </button>
                );
              })}
              <button
                onClick={() => {
                  audioEngine.uiClick();
                  setCodexFilter('shared');
                }}
                className={`pixel-btn px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
                  codexFilter === 'shared' ? 'bg-[#69db7c] text-[#111412]' : 'bg-[#192224] text-white'
                }`}
              >
                Kỹ Năng Chung ({sharedSkills.length})
              </button>
              <button
                onClick={() => {
                  audioEngine.uiClick();
                  setCodexFilter('bestiary');
                }}
                className={`pixel-btn px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
                  codexFilter === 'bestiary' ? 'bg-[#ff8787] text-[#111412]' : 'bg-[#192224] text-white'
                }`}
              >
                Quái Vật &amp; Boss ({BESTIARY_LIST.length})
              </button>
            </div>

            {codexFilter === 'bestiary' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 overflow-y-auto custom-scroll pr-1">
                {BESTIARY_LIST.map((mob) => (
                  <div
                    key={`${mob.archetype}-${mob.bossVariant || 'base'}`}
                    className={`pixel-panel-soft p-3 flex items-center gap-3 ${
                      mob.archetype === 'boss' ? 'border-[#ff6b6b]/45 bg-[#221417]' : ''
                    }`}
                  >
                    <div className="w-24 h-22 bg-[#0b1012] border border-white/10 rounded-lg flex items-center justify-center shrink-0">
                      <EnemyPreviewCanvas archetype={mob.archetype} bossVariant={mob.bossVariant} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold" style={{ color: mob.color }}>
                        {mob.role}
                      </div>
                      <div className="font-arcade text-sm font-bold text-white leading-tight mt-0.5">
                        {mob.name}
                      </div>
                      <p className="text-[11px] text-[#c7d6c8] mt-1 leading-snug">{mob.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              (() => {
                const codexSkills =
                  codexFilter === 'shared'
                    ? sharedSkills
                    : SKILL_POOL.filter((s) => s.heroExclusive === codexFilter);
                const activeSimSkill = codexSkills.find((s) => s.id === selectedCodexSkillId) || codexSkills[0];
                const simHeroId: HeroId = codexFilter === 'shared' ? state.selectedHeroId : codexFilter;

                return (
                  <div className="flex flex-col gap-3 min-h-0 overflow-hidden">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto custom-scroll pr-1 max-h-[38vh]">
                      {codexSkills.map((sk) => {
                        const isSelected = activeSimSkill?.id === sk.id;
                        return (
                          <button
                            type="button"
                            key={sk.id}
                            onClick={() => {
                              audioEngine.uiClick();
                              setSelectedCodexSkillId(sk.id);
                            }}
                            className={`text-left border rounded-xl p-3 flex flex-col gap-1.5 cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[#1c2b25] border-[#ffd43b]'
                                : 'bg-[#0c1214] border-white/10 hover:border-white/25'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-bold" style={{ color: sk.color }}>
                                {sk.minStar ? `${sk.minStar}★+ · ${sk.tag}` : sk.tag}
                              </span>
                              <span className="font-mono-num text-[#9cb09e]">Tối đa Lv.{(sk.maxStacks || 5) + 4}</span>
                            </div>
                            <div className="font-arcade text-sm font-bold text-white">{sk.name}</div>
                            <p className="text-xs text-[#d0ded1] leading-relaxed">{sk.desc}</p>
                          </button>
                        );
                      })}
                    </div>

                    {activeSimSkill && (
                      <div className="border-t border-white/10 pt-2.5 space-y-1.5 shrink-0">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-[#ffe066]">
                            Mô phỏng thực chiến: {activeSimSkill.name}
                          </span>
                          <span className="text-[#9cb09e]">
                            {getHeroById(simHeroId).name} đấu lần lượt Quái &amp; Boss
                          </span>
                        </div>
                        <SkillSimulatorCanvas
                          heroId={simHeroId}
                          skill={activeSimSkill}
                          heroStars={state.heroStars?.[simHeroId] || 1}
                          height={136}
                        />
                      </div>
                    )}
                  </div>
                );
              })()
            )}
          </div>
        </div>
      )}

      {/* Dark Shop Modal: Convert Skulls -> Dark Coins & Unlock Abyss Cosmetics */}
      {darkShopOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-40 flex items-center justify-center p-3 sm:p-5">
          <div className="w-full max-w-4xl max-h-[90vh] vip-glass-card p-4 sm:p-6 flex flex-col gap-4 overflow-hidden bg-[#161018] border-[#ff2a4b]/50">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <h2 className="font-arcade text-lg sm:text-xl font-bold text-[#ff4d6d]">
                  CỬA HÀNG BÓNG TỐI · ABYSS SOVEREIGN
                </h2>
                <p className="text-xs text-[#d4b8c7] mt-0.5">
                  Chỉ Chúa Tể Hắc Ám nhặt được Đầu Lâu Xương từ quái &amp; Boss để đổi Tiền Bóng Tối mở khóa hiệu ứng tối thượng.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="bg-[#23151d] border border-[#ff4d6d]/45 px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-xs font-mono-num">
                  <Skull className="w-3.5 h-3.5 text-[#ff8787]" />
                  <span className="text-[#ffa8a8] font-bold">{state.skulls} Đầu lâu</span>
                </div>
                <div className="bg-[#1f142e] border border-[#cc5de8]/55 px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-xs font-mono-num">
                  <Flame className="w-3.5 h-3.5 text-[#cc5de8]" />
                  <span className="text-[#e599f7] font-bold">{state.darkCoins} Tiền Bóng Tối</span>
                </div>
                <button
                  onClick={() => setDarkShopOpen(false)}
                  className="pixel-btn min-h-[38px] min-w-[38px] p-2 bg-[#c92a2a] text-white flex items-center justify-center"
                  aria-label="Đóng"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto custom-scroll pr-1 space-y-4">
              {/* Skull -> Dark Coin Converter */}
              <div className="pixel-panel-soft bg-[#21151d] border-[#ff2a4b]/40 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-arcade text-sm font-bold text-[#ffd43b]">
                    LÒ LUYỆN ĐẦU LÂU XƯƠNG → TIỀN BÓNG TỐI
                  </div>
                  <div className="text-xs text-[#e0c8d3] mt-0.5">
                    Tỷ lệ quy đổi: <strong className="text-[#ff8787]">{SKULL_TO_DARK_COIN_RATE} Đầu Lâu</strong> ={' '}
                    <strong className="text-[#e599f7]">1 Tiền Bóng Tối</strong>. Hiện đổi được tối đa{' '}
                    <strong className="text-[#ffd43b]">{Math.floor(state.skulls / SKULL_TO_DARK_COIN_RATE)}</strong> Tiền Bóng Tối.
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      if (state.skulls < SKULL_TO_DARK_COIN_RATE) return;
                      audioEngine.upgrade();
                      onUpdateState((prev) => ({
                        ...prev,
                        skulls: prev.skulls - SKULL_TO_DARK_COIN_RATE,
                        darkCoins: prev.darkCoins + 1,
                      }));
                    }}
                    disabled={state.skulls < SKULL_TO_DARK_COIN_RATE}
                    className="pixel-btn min-h-[38px] px-3 py-2 bg-[#ae3ec9] text-white text-xs font-bold font-mono-num"
                  >
                    ĐỔI +1 ({SKULL_TO_DARK_COIN_RATE} Đầu Lâu)
                  </button>
                  <button
                    onClick={() => {
                      const canExchange = Math.floor(state.skulls / SKULL_TO_DARK_COIN_RATE);
                      if (canExchange <= 0) return;
                      audioEngine.upgrade();
                      onUpdateState((prev) => ({
                        ...prev,
                        skulls: prev.skulls - canExchange * SKULL_TO_DARK_COIN_RATE,
                        darkCoins: prev.darkCoins + canExchange,
                      }));
                    }}
                    disabled={state.skulls < SKULL_TO_DARK_COIN_RATE}
                    className="pixel-btn min-h-[38px] px-3 py-2 bg-[#ff2a4b] text-white text-xs font-bold font-mono-num"
                  >
                    ĐỔI TẤT CẢ (+{Math.floor(state.skulls / SKULL_TO_DARK_COIN_RATE)})
                  </button>
                </div>
              </div>

              {/* 3 Major Abyss Cosmetics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    key: 'shadowWings' as const,
                    title: 'Đôi Cánh Bóng Tối',
                    desc: 'Đôi cánh quỷ đen viền đỏ cực ngầu tung bay sau lưng Chúa Tể Hắc Ám.',
                    cost: DARK_COSMETIC_COSTS.shadowWings,
                    unlocked: state.darkCosmetics.shadowWingsUnlocked,
                    enabled: state.darkCosmetics.shadowWingsEnabled,
                  },
                  {
                    key: 'darkAura' as const,
                    title: 'Hào Quang Hắc Ám',
                    desc: 'Vòng ma lực đỏ đen rực cháy xoay quanh cơ thể nhân vật.',
                    cost: DARK_COSMETIC_COSTS.darkAura,
                    unlocked: state.darkCosmetics.darkAuraUnlocked,
                    enabled: state.darkCosmetics.darkAuraEnabled,
                  },
                  {
                    key: 'gunShockwave' as const,
                    title: 'Sóng Xung Kích Khai Hỏa',
                    desc: 'Mỗi phát súng bắn ra kèm luồng sóng xung kích đỏ đen đánh bật & gây sát thương quái!',
                    cost: DARK_COSMETIC_COSTS.gunShockwave,
                    unlocked: state.darkCosmetics.gunShockwaveUnlocked,
                    enabled: state.darkCosmetics.gunShockwaveEnabled,
                  },
                ].map((item) => (
                  <div key={item.key} className="pixel-panel-soft p-3.5 flex flex-col justify-between gap-3">
                    <div>
                      <div className="font-arcade text-sm font-bold text-[#ff8787]">{item.title}</div>
                      <p className="text-xs text-[#d7cadb] mt-1 leading-relaxed">{item.desc}</p>
                    </div>
                    {!item.unlocked ? (
                      <button
                        onClick={() => {
                          if (state.darkCoins < item.cost) return;
                          audioEngine.upgrade();
                          onUpdateState((prev) => ({
                            ...prev,
                            darkCoins: prev.darkCoins - item.cost,
                            darkCosmetics: {
                              ...prev.darkCosmetics,
                              [`${item.key}Unlocked`]: true,
                              [`${item.key}Enabled`]: true,
                            },
                          }));
                        }}
                        disabled={state.darkCoins < item.cost}
                        className="pixel-btn min-h-[38px] w-full py-2 bg-[#ffd43b] text-[#111412] text-xs font-bold font-mono-num"
                      >
                        MUA ({item.cost} TIỀN BÓNG TỐI)
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          audioEngine.uiClick();
                          onUpdateState((prev) => ({
                            ...prev,
                            darkCosmetics: {
                              ...prev.darkCosmetics,
                              [`${item.key}Enabled`]: !item.enabled,
                            },
                          }));
                        }}
                        className={`pixel-btn min-h-[38px] w-full py-2 text-xs font-bold ${
                          item.enabled ? 'bg-[#51cf66] text-[#111412]' : 'bg-[#343a40] text-white'
                        }`}
                      >
                        {item.enabled ? 'ĐANG BẬT (NHẤN ĐỂ TẮT)' : 'ĐANG TẮT (NHẤN ĐỂ BẬT)'}
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Exhaust Smoke Colors */}
              <div className="pixel-panel-soft p-4 space-y-2.5">
                <div className="font-arcade text-sm font-bold text-[#e599f7]">
                  KHÓI XE ĐA SẮC KHI LÁI (TỰ CHỌN MÀU)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {DARK_SMOKE_COLORS.map((sm) => {
                    const owned = state.darkCosmetics.unlockedSmokeColors.includes(sm.id);
                    const active = state.darkCosmetics.exhaustColor === sm.id;
                    return (
                      <button
                        key={sm.id}
                        onClick={() => {
                          if (owned) {
                            audioEngine.uiClick();
                            onUpdateState((prev) => ({
                              ...prev,
                              darkCosmetics: { ...prev.darkCosmetics, exhaustColor: sm.id },
                            }));
                          } else if (state.darkCoins >= sm.cost) {
                            audioEngine.upgrade();
                            onUpdateState((prev) => ({
                              ...prev,
                              darkCoins: prev.darkCoins - sm.cost,
                              darkCosmetics: {
                                ...prev.darkCosmetics,
                                exhaustColor: sm.id,
                                unlockedSmokeColors: [...prev.darkCosmetics.unlockedSmokeColors, sm.id] as ExhaustSmokeColorId[],
                              },
                            }));
                          }
                        }}
                        disabled={!owned && state.darkCoins < sm.cost}
                        className={`pixel-btn p-2.5 text-left flex flex-col gap-1.5 ${
                          active
                            ? 'ring-2 ring-[#ffd43b] bg-[#36223c]'
                            : owned
                            ? 'bg-[#2a1f2e]'
                            : 'bg-[#1a131c]'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="inline-block w-4 h-4 rounded-full border border-white/60 shrink-0"
                            style={{
                              background:
                                sm.id === 'rainbow'
                                  ? 'linear-gradient(90deg, #ff2a4b, #ffd43b, #51cf66, #00f0ff, #b15cff)'
                                  : sm.color,
                            }}
                          />
                          <span className="text-[11px] font-bold text-white leading-tight">{sm.name}</span>
                        </div>
                        <div className="text-[10px] font-mono-num font-bold text-[#ffd43b]">
                          {active ? '✓ ĐANG CHỌN' : owned ? 'ĐÃ SỞ HỮU' : `${sm.cost} TIỀN BÓNG TỐI`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {petOpen && (
        <PetModal
          state={state}
          onUpdateState={onUpdateState}
          onClose={() => setPetOpen(false)}
        />
      )}

      <LeaderboardModal
        open={leaderboardOpen}
        onClose={() => setLeaderboardOpen(false)}
        currentUid={currentUid}
      />
    </div>
  );
};
