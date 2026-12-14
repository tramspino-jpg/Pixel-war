import React, { useState } from 'react';
import { BookOpen, Car, Cloud, Compass, Crosshair, Diamond, Flame, Hammer, KeyRound, LogIn, LogOut, Maximize2, PackageOpen, Play, RotateCw, Shield, ShieldAlert, Skull, Sparkles, User, Volume2, VolumeX, Wrench, X } from 'lucide-react';
import {
  BIOMES,
  DARK_COSMETIC_COSTS,
  DARK_SMOKE_COLORS,
  getBossArmorById,
  getEquippedGunStats,
  getEquippedMeleeId,
  getEquippedShieldStats,
  getEquippedVehicleStats,
  getGunById,
  getHeroById,
  getHeroComputedStats,
  getHeroSkinById,
  getVehicleAuxGunById,
  getVehicleById,
  DEFAULT_PERSISTENT_STATE,
  GUNS,
  HERO_STAR_EVOLUTIONS,
  HEROES,
  SHIELDS,
  SKILL_POOL,
  SKILL_STAR_TIERS,
  SKULL_TO_DARK_COIN_RATE,
  VEHICLE_ATTACHMENTS,
  VEHICLES,
} from '../data/gameData';
import {
  BiomeId,
  BossVariant,
  EnemyArchetype,
  ExhaustSmokeColorId,
  FacingDir,
  GunId,
  HeroId,
  PersistentState,
  SkillStarTier,
} from '../types/game';
import { audioEngine } from '../utils/audio';
import { ForgeModal } from './ForgeModal';
import { GachaModal } from './GachaModal';
import { MossyChestModal } from './MossyChestModal';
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
  { name: 'BOSS: Golden Grand Knight', role: 'Divine Knight Boss', desc: 'Full golden armor, holy sword arrays and giant sweeping blade.', archetype: 'boss', bossVariant: 'boss_grand_knight', color: '#ffd43b' },
  { name: 'BOSS: Void Emperor', role: 'Void Boss', desc: 'Fires void lances and orbits 4 satellite spheres.', archetype: 'boss', bossVariant: 'void_emperor', color: '#e599f7' },
];

interface LobbyProps {
  state: PersistentState;
  onUpdateState: (updater: (prev: PersistentState) => PersistentState) => void;
  onStartGame: () => void;
  onToggleFullscreen: () => void;
  accountUser?: {
    displayName: string;
    email: string;
    photoURL: string;
  };
  syncingCloud?: boolean;
  onSignOut?: () => void;
  onLinkCloudSignIn?: () => void;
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
  onToggleFullscreen,
  accountUser,
  syncingCloud,
  onSignOut,
  onLinkCloudSignIn,
}) => {
  const [shopMode, setShopMode] = useState<ShopMode>(null);
  const [mossyChestOpen, setMossyChestOpen] = useState(false);
  const [forgeOpen, setForgeOpen] = useState(false);
  const [gachaOpen, setGachaOpen] = useState(false);
  const [darkShopOpen, setDarkShopOpen] = useState(false);
  const [codexOpen, setCodexOpen] = useState(false);
  const [codexFilter, setCodexFilter] = useState<HeroId | 'shared' | 'bestiary'>('warrior');
  const [selectedCodexSkillId, setSelectedCodexSkillId] = useState<string>('hero_default_weapon');
  const [selectedLobbySkillId, setSelectedLobbySkillId] = useState<string | null>(null);
  const [comboDir, setComboDir] = useState<FacingDir>('right');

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
      audioEngine.enabled = next;
      if (!next) audioEngine.stopBgm();
      else audioEngine.uiClick();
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
      {/* Decorative Starlight & Tactical Grid Backdrop */}
      <div className="pointer-events-none fixed inset-0 lobby-grid-overlay opacity-75" />
      <div className="pointer-events-none fixed -top-24 left-1/4 w-96 h-96 rounded-full bg-[#ffd43b]/10 blur-3xl" />
      <div className="pointer-events-none fixed -bottom-24 right-1/4 w-96 h-96 rounded-full bg-[#9c36b5]/15 blur-3xl" />

      {/* Top Bar */}
      <header className="relative z-10 w-full border-b-2 border-[#0e120f] bg-[#141c1c]/85 backdrop-blur-md px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shadow-lg">
        <div className="flex items-center gap-4 shrink-0">
          <span className="font-arcade text-lg sm:text-xl font-bold tracking-wide text-[#ffd43b] drop-shadow-[0_2px_8px_rgba(255,212,59,0.45)] whitespace-nowrap">
            LANDS OF BLIGHT
          </span>
          {state.bestTimeSec > 0 && (
            <span className="hidden md:inline text-xs text-[#9cb09e] font-mono-num whitespace-nowrap">
              Kỷ lục: {formatBestTime(state.bestTimeSec)} · {state.bestKills} Hạ gục
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <div className="flex items-center gap-1.5 bg-[#141c16] border-2 border-[#2f6b47] px-2 py-1 rounded">
            <span className="text-xs text-[#9cb09e]">Slot:</span>
            {[1, 2, 3].map((slotNum) => (
              <button
                key={slotNum}
                onClick={() => {
                  audioEngine.uiClick();
                  onUpdateState((prev) => {
                    const curSlot = prev.activeSaveSlot || 1;
                    if (curSlot === slotNum) return prev;
                    const slots = { ...(prev.accountSlots || {}) };
                    slots[curSlot] = { ...prev };
                    const targetSlotState = slots[slotNum] ? { ...slots[slotNum], activeSaveSlot: slotNum } : { ...DEFAULT_PERSISTENT_STATE, activeSaveSlot: slotNum };
                    return {
                      ...targetSlotState,
                      activeSaveSlot: slotNum,
                      accountSlots: { ...slots, [curSlot]: { ...prev } },
                    };
                  });
                }}
                className={`px-2 py-0.5 text-xs font-bold rounded ${
                  (state.activeSaveSlot || 1) === slotNum ? 'bg-[#ffd43b] text-[#141c1c]' : 'bg-[#222b24] text-[#ced4da]'
                }`}
              >
                #{slotNum}
              </button>
            ))}
            <button
              onClick={() => {
                audioEngine.upgrade();
                onUpdateState((prev) => {
                  const curSlot = prev.activeSaveSlot || 1;
                  const slots = { ...(prev.accountSlots || {}) };
                  slots[curSlot] = { ...prev };
                  const newSlotNum = Math.max(2, Object.keys(slots).length + 2);
                  return {
                    ...DEFAULT_PERSISTENT_STATE,
                    activeSaveSlot: newSlotNum,
                    accountSlots: slots,
                  };
                });
              }}
              className="pixel-btn px-2 py-0.5 bg-[#7048e8] text-white text-xs font-bold"
              title="Tạo acc mới để cày lại (giữ nguyên acc cũ)"
            >
              + Acc Mới
            </button>
          </div>
          <div className="bg-[#161c17] border-2 border-[#0e120f] px-3 py-1.5 rounded-md flex items-center gap-2 text-sm">
            <span className="inline-block w-3.5 h-3.5 rounded-full bg-[#ffd43b] border border-[#0e120f]" />
            <span className="font-mono-num font-bold text-[#ffd43b]">{state.coins.toLocaleString()}</span>
          </div>

          <div
            className="bg-[#0e1f26] border-2 border-[#22b8cf]/70 px-2.5 py-1.5 rounded-md flex items-center gap-1.5 text-xs sm:text-sm"
            title="Kim Cương (Rơi hiếm từ quái & Boss — dùng quay Máy Gacha khi hết chìa khóa)"
          >
            <Diamond className="w-3.5 h-3.5 text-[#00f0ff]" />
            <span className="font-mono-num font-bold text-[#66d9e8]">{(state.diamonds || 0).toLocaleString()}</span>
          </div>

          <div
            className="bg-[#241e0d] border-2 border-[#fcc419]/75 px-2.5 py-1.5 rounded-md flex items-center gap-1.5 text-xs sm:text-sm"
            title="Chìa Khóa Gacha (Hạ 1 Boss nhận 1 Chìa Khóa)"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#ffd43b]" />
            <span className="font-mono-num font-bold text-[#ffe066]">{state.gachaKeys || 0}</span>
          </div>

          <div
            className="bg-[#1b1218] border-2 border-[#4a1829] px-2.5 py-1.5 rounded-md flex items-center gap-1.5 text-xs sm:text-sm"
            title="Đầu Lâu Xương (Chỉ Abyss Sovereign nhặt được)"
          >
            <Skull className="w-3.5 h-3.5 text-[#ff8787]" />
            <span className="font-mono-num font-bold text-[#ffa8a8]">{state.skulls}</span>
          </div>

          <div
            className="bg-[#191124] border-2 border-[#5f3dc4] px-2.5 py-1.5 rounded-md flex items-center gap-1.5 text-xs sm:text-sm"
            title="Tiền Bóng Tối mua trang bị Abyss"
          >
            <Flame className="w-3.5 h-3.5 text-[#cc5de8]" />
            <span className="font-mono-num font-bold text-[#e599f7]">{state.darkCoins}</span>
          </div>

          <div
            className="bg-[#1b122b] border-2 border-[#7048e8] px-2.5 py-1.5 rounded-md flex items-center gap-1.5 text-xs sm:text-sm"
            title="Mảnh Thép Bóng Tối & Mảnh Rèn Giáp (Dùng trong Lò Rèn)"
          >
            <Hammer className="w-3.5 h-3.5 text-[#e599f7]" />
            <span className="font-mono-num font-bold text-[#e599f7]">
              {state.darkSteel || 0}⚡·{state.armorFragments || 0}🛡️
            </span>
          </div>

          <button
            onClick={() => {
              audioEngine.uiClick();
              setDarkShopOpen(true);
            }}
            className="pixel-btn px-3 py-1.5 bg-[#5f1942] text-[#ffd8eb] text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Skull className="w-4 h-4" />
            <span>SHOP BÓNG TỐI</span>
          </button>

          <button
            onClick={() => {
              audioEngine.uiClick();
              setShopMode('hero');
            }}
            className="pixel-btn min-h-[40px] px-3 py-1.5 bg-[#f59f00] text-[#111412] text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <User className="w-4 h-4" />
            <span>NHÂN VẬT</span>
          </button>

          <button
            onClick={() => {
              audioEngine.uiClick();
              setShopMode('gun');
            }}
            className="pixel-btn px-3 py-1.5 bg-[#e67700] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Crosshair className="w-4 h-4" />
            <span>KHO SÚNG ({GUNS.length})</span>
          </button>

          <button
            onClick={() => {
              audioEngine.uiClick();
              setShopMode('car');
            }}
            className="pixel-btn px-3 py-1.5 bg-[#1971c2] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Car className="w-4 h-4" />
            <span>GARAGE XE ({VEHICLES.length})</span>
          </button>

          <button
            onClick={() => {
              audioEngine.uiClick();
              setShopMode('shield');
            }}
            className="pixel-btn min-h-[40px] px-3 py-1.5 bg-[#0ca678] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Shield className="w-4 h-4" />
            <span>Khiên ({SHIELDS.length})</span>
          </button>

          <button
            onClick={() => {
              audioEngine.uiClick();
              setShopMode('attachments');
            }}
            className="pixel-btn min-h-[40px] px-3 py-1.5 bg-[#d9480f] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Wrench className="w-4 h-4" />
            <span>Trang Bị Xe ({VEHICLE_ATTACHMENTS.length})</span>
          </button>

          <button
            onClick={() => {
              audioEngine.uiClick();
              setMossyChestOpen(true);
            }}
            className="pixel-btn min-h-[40px] px-3 py-1.5 bg-[#2b8a3e] text-[#d8f5a2] text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <PackageOpen className="w-4 h-4" />
            <span>Rương Rong Rêu</span>
          </button>

          <button
            onClick={() => {
              audioEngine.uiClick();
              setGachaOpen(true);
            }}
            className="pixel-btn min-h-[40px] px-3 py-1.5 bg-gradient-to-r from-[#ff922b] via-[#fcc419] to-[#22b8cf] text-[#111412] text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 ring-2 ring-[#ffe066]/70"
          >
            <Sparkles className="w-4 h-4" />
            <span>MÁY GACHA 3 Ô</span>
          </button>

          <button
            onClick={() => {
              audioEngine.uiClick();
              setForgeOpen(true);
            }}
            className="pixel-btn min-h-[40px] px-3 py-1.5 bg-[#7048e8] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Hammer className="w-4 h-4" />
            <span>Lò Rèn &amp; May Rủi</span>
          </button>

          <button
            onClick={() => {
              audioEngine.uiClick();
              setCodexFilter(curHero.id);
              setCodexOpen(true);
            }}
            className="pixel-btn min-h-[40px] px-3 py-1.5 bg-[#2f6b47] text-[#e8f5e9] text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-4 h-4" />
            <span>Sổ Kỹ Năng</span>
          </button>

          {accountUser ? (
            <div
              className="bg-[#121c18] border-2 border-[#2f6b47] px-2.5 py-1 rounded-md flex items-center gap-2 text-xs shrink-0"
              title={`Tài khoản: ${accountUser.email}`}
            >
              {accountUser.photoURL ? (
                <img
                  src={accountUser.photoURL}
                  alt={accountUser.displayName}
                  className="w-5 h-5 rounded-full border border-[#ffd43b] object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <Cloud className="w-4 h-4 text-[#69db7c]" />
              )}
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
                  className="p-1 rounded bg-[#2b181c] hover:bg-[#492027] text-[#ffa8a8] cursor-pointer"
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
                className="pixel-btn px-2.5 py-1.5 bg-[#1b3a4b] text-[#a5f3fc] border border-[#3bc9db]/60 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                title="Đang lưu trên máy. Nhấn để đăng nhập Google đồng bộ Cloud!"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>LƯU CLOUD</span>
              </button>
            )
          )}

          <button
            onClick={handleToggleSound}
            className="pixel-btn p-2 bg-[#37414e] text-white flex items-center justify-center shrink-0"
            aria-label="Âm thanh"
            title={state.soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
          >
            {state.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-[#ff8787]" />}
          </button>

          <button
            onClick={onToggleFullscreen}
            className="pixel-btn p-2 bg-[#5f3dc4] text-white flex items-center justify-center shrink-0"
            aria-label="Toàn màn hình"
            title="Toàn màn hình"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-6xl mx-auto p-4 sm:p-5 flex flex-col justify-between gap-4">
        {/* Hero Roster */}
        <section aria-label="Danh sách Tướng">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <h1 className="font-arcade text-sm sm:text-base font-bold text-[#d8e6da] tracking-wide">
              01. CHỌN NHÂN VẬT RA TRẬN
            </h1>
            <span className="text-xs text-[#9cb09e]">
              Nâng sao (1★–5★) mở khóa giáp vai, áo choàng, vương miện, cánh &amp; thánh quang trực tiếp trên tướng
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {HEROES.map((hero) => {
              const selected = state.selectedHeroId === hero.id;
              const unlocked = !!state.unlockedHeroes?.[hero.id];
              const hStars = state.heroStars?.[hero.id] || 0;
              const isHeroAbyss = hero.id === 'abyss_sovereign';

              return (
                <button
                  key={hero.id}
                  onClick={() => {
                    audioEngine.uiClick();
                    onUpdateState((prev) => {
                      const curGun = prev.equippedGunId !== 'none' ? getGunById(prev.equippedGunId as GunId) : null;
                      const secGun = prev.secondaryGunId && prev.secondaryGunId !== 'none' ? getGunById(prev.secondaryGunId as GunId) : null;
                      const curVeh = getVehicleById(prev.equippedVehicleId);
                      const resetGun =
                        curGun && curGun.heroRestricted && curGun.heroRestricted !== hero.id
                          ? prev.unlockedGuns?.pistol_silver
                            ? 'pistol_silver'
                            : 'none'
                          : prev.equippedGunId;
                      const resetSecGun =
                        secGun && secGun.heroRestricted && secGun.heroRestricted !== hero.id ? 'none' : prev.secondaryGunId;
                      const resetVeh = curVeh.heroRestricted && curVeh.heroRestricted !== hero.id ? 'buggy_scout' : prev.equippedVehicleId;
                      return {
                        ...prev,
                        selectedHeroId: hero.id,
                        equippedGunId: resetGun,
                        secondaryGunId: resetSecGun,
                        mountedGunId: resetGun,
                        equippedVehicleId: resetVeh,
                      };
                    });
                  }}
                  className={`pixel-panel p-2 flex flex-col items-center text-left transition-transform cursor-pointer ${
                    selected
                      ? isHeroAbyss
                        ? 'ring-2 ring-[#ff2a4b] bg-[#2c1520] -translate-y-0.5'
                        : 'ring-2 ring-[#ffd43b] bg-[#334337] -translate-y-0.5'
                      : isHeroAbyss
                      ? 'bg-[#211319] hover:bg-[#2a1720] ring-1 ring-[#ff2a4b]/50'
                      : 'bg-[#263029] hover:bg-[#2d3930]'
                  }`}
                >
                  <div
                    className={`w-full text-center py-1 px-1.5 text-[11px] sm:text-xs font-arcade font-bold border-2 border-[#0e120f] rounded mb-1 truncate ${
                      selected
                        ? isHeroAbyss
                          ? 'bg-[#ff2a4b] text-white'
                          : 'bg-[#ffd43b] text-[#111412]'
                        : isHeroAbyss
                        ? 'bg-[#36111c] text-[#ff8787]'
                        : 'bg-[#3c4a5e] text-white'
                    }`}
                  >
                    {hero.name}
                  </div>
                  <div className="text-[10px] text-[#b2c4b4] mb-1 truncate w-full text-center">
                    {getHeroSkinById(state.equippedSkins?.[hero.id])?.name || hero.title}
                  </div>

                  <div className="w-full h-22 bg-[#59647f] border-2 border-[#0e120f] rounded flex items-center justify-center relative overflow-hidden">
                    <HeroPreviewCanvas
                      heroId={hero.id}
                      stars={hStars}
                      skinId={state.equippedSkins?.[hero.id] || 'default'}
                      darkWings={isHeroAbyss && !!state.darkCosmetics?.shadowWingsEnabled}
                      darkAura={isHeroAbyss && !!state.darkCosmetics?.darkAuraEnabled}
                      armorId={state.equippedArmorId}
                      forgeLv={state.forgedHeroes?.[hero.id] || 0}
                    />
                    {!unlocked && (
                      <div className="absolute inset-0 bg-black/65 flex flex-col items-center justify-center text-[11px] font-mono-num text-[#ffd43b] font-bold">
                        <span>CHƯA MỞ</span>
                        <span>{hero.unlockCost} XU</span>
                      </div>
                    )}
                  </div>

                  <div className="w-full mt-2 pt-1.5 border-t border-white/10 flex items-center justify-between text-xs">
                    {unlocked ? (
                      <div className="w-full flex items-center justify-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <span
                            key={i}
                            className={`text-sm ${i <= hStars ? 'text-[#ffd43b]' : 'text-[#525e54]'}`}
                          >
                            ★
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="w-full text-center font-mono-num text-[#ffd43b] font-bold">
                        {hero.unlockCost} XU
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 02. Selectable 4 Biomes & Terrain Mastery Stats */}
        <section aria-label="Chọn Nền Bản Đồ">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <h2 className="font-arcade text-sm sm:text-base font-bold text-[#ffe066] flex items-center gap-2 tracking-wide">
              <Compass className="w-4 h-4 text-[#74c0fc]" />
              <span>02. CHỌN NỀN CHIẾN ĐẤU &amp; CHỈ SỐ ĐỊA HÌNH (4 VÙNG ĐẤT)</span>
            </h2>
            <span className="text-xs text-[#b7c7b9]">
              Mỗi nền có cảnh quan, màu giáp quái, vật phẩm đặc biệt &amp; chỉ số thích nghi riêng (hoặc học trong trận khi lên cấp)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {BIOMES.map((biome) => {
              const selected = (state.selectedBiomeId || 'inferno') === biome.id;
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
                  className={`pixel-panel p-2.5 flex flex-col justify-between gap-2 cursor-pointer transition-all ${
                    selected
                      ? 'ring-2 ring-[#ffd43b] bg-[#2a3830] -translate-y-0.5 shadow-lg'
                      : 'bg-[#1f2823]/95 hover:bg-[#27332c]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className="px-2 py-0.5 rounded text-xs font-arcade font-bold text-[#111412] border border-black/60"
                        style={{ backgroundColor: biome.badgeColor }}
                      >
                        {biome.name}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          selected ? 'bg-[#ffd43b] text-[#111412]' : 'bg-black/40 text-[#9cb09e]'
                        }`}
                      >
                        {selected ? 'ĐANG CHỌN' : 'CHỌN NỀN'}
                      </span>
                    </div>

                    <div className="w-full h-22 rounded overflow-hidden relative border border-[#0e120f]">
                      <BiomePreviewCanvas biomeId={biome.id} width={256} height={88} />
                      <div className="absolute bottom-1 left-1.5 right-1.5 flex items-center justify-between text-[10px] font-bold drop-shadow">
                        <span className="px-1.5 py-0.5 rounded bg-black/70 text-white truncate">
                          {biome.monsterArmorName}
                        </span>
                      </div>
                    </div>

                    <div className="text-[11px] text-[#d8e6da] leading-snug">
                      <span className="font-bold" style={{ color: biome.accentColor }}>
                        Đặc biệt:
                      </span>{' '}
                      {biome.specialFeatureDesc}
                    </div>

                    <div
                      className={`rounded p-2 border text-[11px] leading-snug ${
                        masteryLv === 0
                          ? 'bg-[#2b1719]/90 border-[#ff6b6b]/45 text-[#ffc9c9]'
                          : 'bg-[#142a21]/90 border-[#38d9a9]/45 text-[#c3fae8]'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold mb-0.5">
                        <span className="flex items-center gap-1">
                          {masteryLv === 0 && <ShieldAlert className="w-3 h-3 text-[#ff8787]" />}
                          <span>Chỉ số: {biome.statName}</span>
                        </span>
                        <span className="font-mono-num text-[#ffd43b]">LV.{masteryLv}/5</span>
                      </div>
                      <div>{masteryLv === 0 ? biome.statWithoutPenalty : biome.statWithBonus}</div>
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
                    className={`pixel-btn w-full py-1.5 px-2 text-xs font-bold font-mono-num ${
                      masteryLv >= 5
                        ? 'bg-[#2f6b47] text-[#d8f5a2]'
                        : canUpgrade
                        ? 'bg-[#fab005] text-[#111412]'
                        : 'bg-[#343a40] text-[#adb5bd]'
                    }`}
                  >
                    {masteryLv >= 5
                      ? 'ĐÃ TỐI ĐA LV.5 ★'
                      : masteryLv === 0
                      ? `MỞ CHỈ SỐ (${statCost} XU)`
                      : `NÂNG LV.${masteryLv + 1} (${statCost} XU)`}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Two-column Command Deck */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left: Selected Hero Details, Star Visual Evolution, Ultimate & 4 Exclusive Skills */}
          <div className="lg:col-span-7 pixel-panel p-4 flex flex-col justify-between gap-3.5 bg-[#263029]">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-[#9cb09e]">
                    {curSkin ? curSkin.title : curHero.title}
                  </span>
                  <h2 className="font-arcade text-xl sm:text-2xl font-bold text-white flex flex-wrap items-center gap-2">
                    <span>{curHero.name}</span>
                    {curSkin ? (
                      <span
                        className="text-[11px] font-mono-num px-2 py-0.5 rounded border border-white/25 text-[#111412] font-bold"
                        style={{ backgroundColor: curSkin.badgeColor }}
                      >
                        Chiến Thần VIP (Nam) · +{curSkin.hpBonus} HP · +{Math.round(curSkin.dmgPctBonus * 100)}% ST · +{curSkin.speedBonus} Tốc
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono-num px-2 py-0.5 rounded bg-[#1a221d] border border-white/15 text-[#9cb09e]">
                        Chiến Thần Nam · Mở Skin VIP để buff toàn diện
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
                    className="pixel-btn px-3 py-1.5 bg-[#f59f00] text-[#111412] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>Trang Bị Cận Cảnh</span>
                  </button>
                  <div className="font-mono-num text-xs sm:text-sm font-bold px-3 py-1 bg-[#161c17] border border-white/10 rounded text-[#ffd43b]">
                    ★ {stars} / 5 SAO
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="bg-[#1c241e] border border-white/10 rounded p-2">
                  <div className="text-[11px] text-[#9cb09e]">Máu Tối Đa</div>
                  <div className="font-mono-num text-base font-bold text-[#ff8787]">{computed.maxHp}</div>
                </div>
                <div className="bg-[#1c241e] border border-white/10 rounded p-2">
                  <div className="text-[11px] text-[#9cb09e]">Tốc Chạy</div>
                  <div className="font-mono-num text-base font-bold text-[#74c0fc]">{computed.speed}</div>
                </div>
                <div className="bg-[#1c241e] border border-white/10 rounded p-2">
                  <div className="text-[11px] text-[#9cb09e]">Sát Thương</div>
                  <div className="font-mono-num text-base font-bold text-[#ffd43b]">{computed.baseDmg}</div>
                </div>
                <div className="bg-[#1c241e] border border-white/10 rounded p-2">
                  <div className="text-[11px] text-[#9cb09e]">Giáp Tổng</div>
                  <div className="font-mono-num text-base font-bold text-[#69db7c]">
                    {Math.round(computed.armorPct * 100)}%
                  </div>
                </div>
              </div>

              <p className="text-sm text-[#d4e2d6] leading-relaxed">{curHero.desc}</p>

              {/* Star Visual Evolution Strip (1★ -> 5★) */}
              <div className="bg-[#19221b] border border-white/10 rounded p-2.5 space-y-1.5">
                <div className="text-[11px] font-bold text-[#ffe066]">
                  TIẾN HÓA NGOẠI HÌNH THEO SAO ({stars}/5 ĐÃ MỞ)
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {HERO_STAR_EVOLUTIONS.map((evo) => {
                    const active = stars >= evo.star;
                    return (
                      <div
                        key={evo.star}
                        title={evo.detail}
                        className={`rounded p-1.5 border text-center ${
                          active
                            ? 'bg-[#352f16] border-[#ffd43b] text-[#fff3bf]'
                            : 'bg-[#131915] border-white/10 text-[#6e7e70]'
                        }`}
                      >
                        <div className="font-mono-num text-[11px] font-bold">
                          {evo.star}★
                        </div>
                        <div className="text-[10px] font-semibold leading-tight mt-0.5 line-clamp-2">
                          {evo.title}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Hero [Q] & optional [F] Ultimates */}
              <div className="bg-[#1d2820] border border-white/10 rounded p-3 space-y-1">
                <div className="flex items-center justify-between text-xs font-bold gap-2">
                  <span className="text-[#ffd43b]">TUYỆT CHIÊU [Q]: {curHero.specialSkill.name}</span>
                  <span className="font-mono-num text-[#9cb09e] shrink-0">Hồi {curHero.specialSkill.cooldownSec}s</span>
                </div>
                <p className="text-xs text-[#d6e3d7] leading-snug">{curHero.specialSkill.summary}</p>
              </div>

              {curHero.secondSpecialSkill && (
                <div className="bg-[#2a1521] border border-[#ff2a4b]/50 rounded p-3 space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold gap-2">
                    <span className="text-[#ff6b8b]">TUYỆT CHIÊU 2 [F]: {curHero.secondSpecialSkill.name}</span>
                    <span className="font-mono-num text-[#ffa8a8] shrink-0">
                      Hồi {curHero.secondSpecialSkill.cooldownSec}s
                    </span>
                  </div>
                  <p className="text-xs text-[#f3d9e2] leading-snug">{curHero.secondSpecialSkill.summary}</p>
                </div>
              )}

              {/* Exclusive Level-Up Skills for Selected Hero + Live Skill Simulator */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#8ce99a] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {heroExclusiveSkills.length} Kỹ Năng Độc Quyền của {curHero.name} (Nhấn để mô phỏng)
                    </span>
                  </span>
                  <button
                    onClick={() => {
                      setCodexFilter(curHero.id);
                      setCodexOpen(true);
                    }}
                    className="text-[#74c0fc] hover:underline font-semibold cursor-pointer"
                  >
                    Xem toàn bộ ({SKILL_POOL.length})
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
                        className={`text-left rounded p-2 border transition-colors cursor-pointer ${
                          activeSim
                            ? 'bg-[#243328] border-[#ffd43b]'
                            : 'bg-[#1a221c] border-white/10 hover:border-white/30'
                        }`}
                      >
                        <div className="text-xs font-bold" style={{ color: sk.color }}>
                          {sk.name}
                        </div>
                        <div className="text-[11px] text-[#c2d1c4] mt-0.5 leading-snug">{sk.desc}</div>
                      </button>
                    );
                  })}
                </div>
                {heroExclusiveSkills.length > 0 && (
                  <div className="pt-1 space-y-1">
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

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
              <div className="text-xs text-[#8ce99a] font-semibold whitespace-pre-line">
                {curHero.bonusText}
              </div>
              <button
                onClick={handleUpgradeOrUnlockHero}
                disabled={isUnlocked ? stars >= 5 || state.coins < upgradeCost : state.coins < curHero.unlockCost}
                className="pixel-btn px-5 py-2.5 bg-[#fab005] text-[#141714] font-bold text-sm font-mono-num whitespace-nowrap shrink-0"
              >
                {!isUnlocked
                  ? `MỞ KHÓA (${curHero.unlockCost} XU)`
                  : stars >= 5
                  ? 'ĐÃ TỐI ĐA ★'
                  : `NÂNG SAO (${upgradeCost} XU)`}
              </button>
            </div>
          </div>

          {/* Right: Live Loadout Combo (Hero + Car + Gun) & PLAY CTA */}
          <div className="lg:col-span-5 pixel-panel p-4 flex flex-col justify-between gap-3 bg-[#2a362d]">
            <div>
              <div className="flex items-center justify-between mb-2 gap-2">
                <span className="font-arcade text-sm font-bold text-[#ffd43b]">03. TỔ HỢP RA TRẬN</span>
                <button
                  onClick={() => {
                    audioEngine.uiClick();
                    setComboDir((cur) => PREVIEW_DIRS[(PREVIEW_DIRS.indexOf(cur) + 1) % PREVIEW_DIRS.length]);
                  }}
                  className="px-2 py-0.5 rounded bg-[#1b261e] border border-white/15 text-[11px] font-bold text-[#d8f5a2] flex items-center gap-1 cursor-pointer hover:bg-[#25352a] whitespace-nowrap"
                >
                  <RotateCw className="w-3 h-3" />
                  <span>Hướng: {PREVIEW_DIR_NAMES[comboDir]}</span>
                </button>
              </div>

              <div className="w-full h-32 bg-[#18201a] border-2 border-[#0e120f] rounded flex items-center justify-center">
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
                  shieldSkinId={state.equippedShieldId && state.equippedShieldId !== 'none' ? state.equippedShieldSkins?.[state.equippedShieldId] || 'default' : 'default'}
                  armorId={state.equippedArmorId}
                  heroForgeLv={heroForgeLv}
                  gunForgeLv={gunForgeLv}
                  vehForgeLv={vehForgeLv}
                  shieldForgeLv={shieldForgeLv}
                  dir={comboDir}
                  darkWings={abyssWingsOn}
                  darkAura={abyssAuraOn}
                />
              </div>

              <div className="mt-3 space-y-2.5 text-xs">
                {/* Vehicle & [SPACE] Skill */}
                <div className="bg-[#1c241e] border border-white/10 rounded p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#74c0fc] truncate">
                      XE [SPACE]: {equippedVeh.veh.name} LV.{equippedVeh.lv}{' '}
                      <span className="text-[#ffd43b]">{'★'.repeat(equippedVeh.stars)}</span>
                    </span>
                    <button
                      onClick={() => setShopMode('car')}
                      className="px-2 py-0.5 rounded bg-[#1971c2] text-white text-[11px] font-bold cursor-pointer hover:brightness-110 whitespace-nowrap shrink-0"
                    >
                      Đổi / Nâng Xe
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-[#ffd43b] font-semibold mt-1">
                    <span>{equippedVeh.veh.specialSkill.name}</span>
                    <span className="font-mono-num text-[#9cb09e]">
                      Giáp {Math.round(equippedVeh.armorPct * 100)}% · Hồi {((equippedVeh.veh.specialSkill.cooldownSec ?? 8) * equippedVeh.cdrMult).toFixed(1)}s
                    </span>
                  </div>
                  <div className="text-[11px] text-[#66d9e8] font-semibold mt-0.5">
                    Súng phụ gắn xe:{' '}
                    <span className="text-white">
                      {state.vehicleAuxGunId && state.vehicleAuxGunId !== 'none'
                        ? `${getVehicleAuxGunById(state.vehicleAuxGunId)?.name} LV.${state.vehicleAuxGunLevels?.[state.vehicleAuxGunId] || 1}`
                        : 'Chưa gắn (Vào Đổi/Nâng Xe để lắp Laser/Lửa/Điện)'}
                    </span>
                  </div>
                  <div className="text-[#c6d4c7] mt-0.5 leading-snug">{equippedVeh.veh.specialSkill.summary}</div>
                </div>

                {/* Dual Gun [R] Active Skill + Secondary Gun */}
                <div className="bg-[#1c241e] border border-white/10 rounded p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#ffa94d] truncate">
                      SÚNG 1:{' '}
                      {equippedGun.isEmpty
                        ? 'Chưa gắn (Nhấn Súng Đôi để chọn)'
                        : `${equippedGun.gun.name} LV.${equippedGun.lv} `}
                      {!equippedGun.isEmpty && <span className="text-[#ffd43b]">{'★'.repeat(equippedGun.stars)}</span>}
                    </span>
                    <button
                      onClick={() => setShopMode('gun')}
                      className="px-2 py-0.5 rounded bg-[#e67700] text-white text-[11px] font-bold cursor-pointer hover:brightness-110 whitespace-nowrap shrink-0"
                    >
                      Súng Đôi / Nâng
                    </button>
                  </div>
                  <div className="text-[11px] text-[#a5d8ff] font-semibold">
                    SÚNG 2 (Bắn song song):{' '}
                    <span className="text-white">
                      {secondaryGun ? `${secondaryGun.name} LV.${state.gunLevels?.[secondaryGun.id] || 1}` : 'Chưa gắn (Nhấn Súng Đôi để chọn)'}
                    </span>
                  </div>
                  {!equippedGun.isEmpty && (
                    <div>
                      <div className="flex items-center justify-between text-[#fff3bf] font-semibold">
                        <span>KỸ NĂNG SÚNG [R]: {equippedGun.gun.activeSkill.name}</span>
                        <span className="font-mono-num text-[#9cb09e]">
                          Xuyên {equippedGun.pierce} · Hồi {((equippedGun.gun.activeSkill.cooldownSec ?? 7.5) * equippedGun.cdrMult).toFixed(1)}s
                        </span>
                      </div>
                      <div className="text-[#d6e3d7] mt-0.5 leading-snug">{equippedGun.gun.activeSkill.summary}</div>
                    </div>
                  )}
                </div>

                {/* Shield, Melee & Boss Armor Quick Bar */}
                <div className="bg-[#192320] border border-[#38d9a9]/35 rounded p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#ff8787] truncate">
                      CẬN CHIẾN [2]: {equippedMeleeLabel}
                    </span>
                    <button
                      onClick={() => setShopMode('hero')}
                      className="px-2 py-0.5 rounded bg-[#f59f00] text-[#111412] text-[11px] font-bold cursor-pointer hover:brightness-110 whitespace-nowrap shrink-0"
                    >
                      Đổi Trang Bị Tướng
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                    <span className="font-bold text-[#38d9a9] truncate">
                      KHIÊN: {equippedShield ? `${equippedShield.sh.name} LV.${equippedShield.lv}` : 'Chưa trang bị'}
                    </span>
                    <button
                      onClick={() => setShopMode('shield')}
                      className="px-2 py-0.5 rounded bg-[#0ca678] text-white text-[11px] font-bold cursor-pointer hover:brightness-110 whitespace-nowrap shrink-0"
                    >
                      Kho Khiên (10)
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                    <span className="font-bold text-[#e599f7] truncate">
                      GIÁP BOSS: {equippedArmor ? equippedArmor.name : 'Chưa mặc (Hạ Boss để loot)'}
                    </span>
                    <button
                      onClick={() => setForgeOpen(true)}
                      className="px-2 py-0.5 rounded bg-[#7048e8] text-white text-[11px] font-bold cursor-pointer hover:brightness-110 whitespace-nowrap shrink-0"
                    >
                      Lò Rèn &amp; Giáp
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                audioEngine.uiClick();
                onStartGame();
              }}
              disabled={!isUnlocked}
              className="pixel-btn play-cta w-full py-3.5 px-6 font-arcade font-bold text-2xl tracking-wider flex items-center justify-center gap-3 whitespace-nowrap"
            >
              <Play className="w-6 h-6 fill-[#141714]" />
              <span>{isUnlocked ? 'VÀO TRẬN' : 'MỞ KHÓA TƯỚNG ĐỂ CHƠI'}</span>
            </button>
          </div>
        </section>

        {/* Controls Footer Legend */}
        <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-[#9cb09e] pb-1">
          <span>
            <strong className="text-[#ffd43b]">WASD</strong> Di chuyển
          </span>
          <span>·</span>
          <span>
            <strong className="text-[#38d9a9]">TAB / 1-2-3</strong> Đổi Súng·Kiếm·Khiên
          </span>
          <span>·</span>
          <span>
            <strong className="text-[#74c0fc]">E</strong> Lướt né
          </span>
          <span>·</span>
          <span>
            <strong className="text-[#69db7c]">SPACE</strong> Chiêu Xe
          </span>
          <span>·</span>
          <span>
            <strong className="text-[#ffa94d]">R</strong> Chiêu Súng
          </span>
          <span>·</span>
          <span>
            <strong className="text-[#da77f2]">Q</strong> Chiêu Tướng
          </span>
          <span>·</span>
          <span>
            <strong className="text-[#ff6b8b]">F / O</strong> Chiêu 2 &amp; Triệu hồi Đầu lâu
          </span>
          <span>·</span>
          <span>
            <strong className="text-[#00f0ff]">T / X</strong> Góc nhìn POV &amp; Ngừng bắn
          </span>
          <span>·</span>
          <span>
            <strong className="text-[#ffe066]">Chuột</strong> Xoay xe 4 hướng &amp; Bắn theo chuột
          </span>
        </footer>
      </main>

      <ShopModal
        mode={shopMode}
        state={state}
        onUpdateState={onUpdateState}
        onChangeMode={(next) => setShopMode(next)}
        onClose={() => setShopMode(null)}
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

      {/* Skill Codex Modal */}
      {codexOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-40 flex items-center justify-center p-3 sm:p-5">
          <div className="w-full max-w-4xl max-h-[90vh] pixel-panel p-4 sm:p-5 flex flex-col gap-4 overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <h2 className="font-arcade text-lg sm:text-xl font-bold text-[#ffd43b]">
                  SỔ TAY KỸ NĂNG &amp; HỆ THỐNG 1★–10★ ({SKILL_POOL.length} KỸ NĂNG)
                </h2>
                <p className="text-xs text-[#b7c7b9] mt-0.5">
                  Đầu trận chỉ mở 1★–2★; càng về sau mở 5★–10★ với 50 kỹ năng siêu cấp &amp; 20 kỹ năng Chúa Tể Hắc Ám.
                </p>
              </div>
              <button
                onClick={() => setCodexOpen(false)}
                className="pixel-btn p-2 bg-[#c92a2a] text-white shrink-0"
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
                    className="rounded p-2 border-2 text-left"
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

            <div className="flex flex-wrap gap-2">
              {HEROES.map((h) => {
                const count = SKILL_POOL.filter((s) => s.heroExclusive === h.id).length;
                return (
                  <button
                    key={h.id}
                    onClick={() => setCodexFilter(h.id)}
                    className={`pixel-btn px-3 py-1.5 text-xs font-bold whitespace-nowrap ${
                      codexFilter === h.id ? 'bg-[#ffd43b] text-[#111412]' : 'bg-[#2a342c] text-white'
                    }`}
                  >
                    {h.name} ({count})
                  </button>
                );
              })}
              <button
                onClick={() => setCodexFilter('shared')}
                className={`pixel-btn px-3 py-1.5 text-xs font-bold whitespace-nowrap ${
                  codexFilter === 'shared' ? 'bg-[#69db7c] text-[#111412]' : 'bg-[#2a342c] text-white'
                }`}
              >
                Kỹ Năng Chung ({sharedSkills.length})
              </button>
              <button
                onClick={() => setCodexFilter('bestiary')}
                className={`pixel-btn px-3 py-1.5 text-xs font-bold whitespace-nowrap ${
                  codexFilter === 'bestiary' ? 'bg-[#ff8787] text-[#111412]' : 'bg-[#2a342c] text-white'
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
                    className={`bg-[#1b221d] border-2 rounded p-3 flex items-center gap-3 ${
                      mob.archetype === 'boss' ? 'border-[#ff6b6b]/60 bg-[#251b1d]' : 'border-[#0e120f]'
                    }`}
                  >
                    <div className="w-24 h-22 bg-[#131814] border border-white/10 rounded flex items-center justify-center shrink-0">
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
                            className={`text-left border-2 rounded p-3 flex flex-col gap-1.5 cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[#243228] border-[#ffd43b]'
                                : 'bg-[#1b221d] border-[#0e120f] hover:border-white/25'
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
                      <div className="border-t border-white/15 pt-2.5 space-y-1.5 shrink-0">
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
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs z-40 flex items-center justify-center p-3 sm:p-5">
          <div className="w-full max-w-4xl max-h-[90vh] pixel-panel p-4 sm:p-5 flex flex-col gap-4 overflow-hidden bg-[#1b141c] border-[#ff2a4b]/60">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <h2 className="font-arcade text-lg sm:text-xl font-bold text-[#ff4d6d]">
                  CỬA HÀNG BÓNG TỐI · TRANG BỊ ABYSS SOVEREIGN
                </h2>
                <p className="text-xs text-[#d4b8c7] mt-0.5">
                  Chỉ Chúa Tể Hắc Ám mới nhặt được Đầu Lâu Xương từ quái &amp; Boss để đổi Tiền Bóng Tối mua hiệu ứng tối thượng!
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="bg-[#23151d] border border-[#ff4d6d]/50 px-3 py-1.5 rounded flex items-center gap-1.5 text-xs font-mono-num">
                  <Skull className="w-3.5 h-3.5 text-[#ff8787]" />
                  <span className="text-[#ffa8a8] font-bold">{state.skulls} Đầu lâu</span>
                </div>
                <div className="bg-[#1f142e] border border-[#cc5de8]/60 px-3 py-1.5 rounded flex items-center gap-1.5 text-xs font-mono-num">
                  <Flame className="w-3.5 h-3.5 text-[#cc5de8]" />
                  <span className="text-[#e599f7] font-bold">{state.darkCoins} Tiền Bóng Tối</span>
                </div>
                <button
                  onClick={() => setDarkShopOpen(false)}
                  className="pixel-btn p-2 bg-[#c92a2a] text-white"
                  aria-label="Đóng"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto custom-scroll pr-1 space-y-4">
              {/* Skull -> Dark Coin Converter */}
              <div className="bg-[#251821] border-2 border-[#ff2a4b]/40 rounded p-3.5 flex flex-wrap items-center justify-between gap-3">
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
                    className="pixel-btn px-3 py-2 bg-[#ae3ec9] text-white text-xs font-bold font-mono-num"
                  >
                    ĐỔI +1 ({SKULL_TO_DARK_COIN_RATE} 💀)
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
                    className="pixel-btn px-3 py-2 bg-[#ff2a4b] text-white text-xs font-bold font-mono-num"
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
                  <div key={item.key} className="bg-[#211824] border border-white/15 rounded p-3 flex flex-col justify-between gap-3">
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
                        className="pixel-btn w-full py-2 bg-[#ffd43b] text-[#111412] text-xs font-bold font-mono-num"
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
                        className={`pixel-btn w-full py-2 text-xs font-bold ${
                          item.enabled ? 'bg-[#51cf66] text-[#111412]' : 'bg-[#495057] text-white'
                        }`}
                      >
                        {item.enabled ? 'ĐANG BẬT (NHẤN ĐỂ TẮT)' : 'ĐANG TẮT (NHẤN ĐỂ BẬT)'}
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Exhaust Smoke Colors */}
              <div className="bg-[#211824] border border-white/15 rounded p-3.5 space-y-2.5">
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
    </div>
  );
};
