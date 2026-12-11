import React, { useState } from 'react';
import { BookOpen, Car, Crosshair, Maximize2, Play, RotateCw, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import {
  getEquippedGunStats,
  getEquippedVehicleStats,
  getHeroById,
  getHeroComputedStats,
  HERO_STAR_EVOLUTIONS,
  HEROES,
  SKILL_POOL,
  SKILL_STAR_TIERS,
} from '../data/gameData';
import { BossVariant, EnemyArchetype, FacingDir, HeroId, PersistentState, SkillStarTier } from '../types/game';
import { audioEngine } from '../utils/audio';
import { ShopModal } from './ShopModal';
import { EnemyPreviewCanvas, HeroPreviewCanvas, LoadoutComboPreview } from './SpritePreview';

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
}) => {
  const [shopMode, setShopMode] = useState<'gun' | 'car' | null>(null);
  const [codexOpen, setCodexOpen] = useState(false);
  const [codexFilter, setCodexFilter] = useState<HeroId | 'shared' | 'bestiary'>('warrior');
  const [comboDir, setComboDir] = useState<FacingDir>('right');

  const curHero = getHeroById(state.selectedHeroId);
  const isUnlocked = !!state.unlockedHeroes?.[curHero.id];
  const stars = state.heroStars?.[curHero.id] || 0;
  const computed = getHeroComputedStats(state, curHero.id);
  const equippedGun = getEquippedGunStats(state);
  const equippedVeh = getEquippedVehicleStats(state);
  const upgradeCost = !isUnlocked ? curHero.unlockCost : curHero.upgradeCost + stars * 350;

  const heroExclusiveSkills = SKILL_POOL.filter((s) => s.heroExclusive === curHero.id);
  const sharedSkills = SKILL_POOL.filter((s) => !s.heroExclusive);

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
    <div className="w-full h-full flex flex-col bg-[#1b221d] overflow-y-auto custom-scroll">
      {/* Top Bar */}
      <header className="w-full border-b-2 border-[#0e120f] bg-[#222b24] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 shrink-0">
          <span className="font-arcade text-lg sm:text-xl font-bold tracking-wide text-[#ffd43b] whitespace-nowrap">
            LANDS OF BLIGHT
          </span>
          {state.bestTimeSec > 0 && (
            <span className="hidden md:inline text-xs text-[#9cb09e] font-mono-num whitespace-nowrap">
              Kỷ lục: {formatBestTime(state.bestTimeSec)} · {state.bestKills} Hạ gục
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <div className="bg-[#161c17] border-2 border-[#0e120f] px-3 py-1.5 rounded-md flex items-center gap-2 text-sm">
            <span className="inline-block w-3.5 h-3.5 rounded-full bg-[#ffd43b] border border-[#0e120f]" />
            <span className="font-mono-num font-bold text-[#ffd43b]">{state.coins}</span>
          </div>

          <button
            onClick={() => {
              audioEngine.uiClick();
              setShopMode('gun');
            }}
            className="pixel-btn px-3 py-1.5 bg-[#e67700] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Crosshair className="w-4 h-4" />
            <span>KHO SÚNG (10)</span>
          </button>

          <button
            onClick={() => {
              audioEngine.uiClick();
              setShopMode('car');
            }}
            className="pixel-btn px-3 py-1.5 bg-[#1971c2] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Car className="w-4 h-4" />
            <span>GARAGE XE (9)</span>
          </button>

          <button
            onClick={() => {
              audioEngine.uiClick();
              setCodexFilter(curHero.id);
              setCodexOpen(true);
            }}
            className="pixel-btn px-3 py-1.5 bg-[#2f6b47] text-[#e8f5e9] text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-4 h-4" />
            <span>SỔ KỸ NĂNG</span>
          </button>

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

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {HEROES.map((hero) => {
              const selected = state.selectedHeroId === hero.id;
              const unlocked = !!state.unlockedHeroes?.[hero.id];
              const hStars = state.heroStars?.[hero.id] || 0;

              return (
                <button
                  key={hero.id}
                  onClick={() => {
                    audioEngine.uiClick();
                    onUpdateState((prev) => ({ ...prev, selectedHeroId: hero.id }));
                  }}
                  className={`pixel-panel p-2.5 flex flex-col items-center text-left transition-transform cursor-pointer ${
                    selected
                      ? 'ring-2 ring-[#ffd43b] bg-[#334337] -translate-y-0.5'
                      : 'bg-[#263029] hover:bg-[#2d3930]'
                  }`}
                >
                  <div
                    className={`w-full text-center py-1 px-2 text-xs sm:text-sm font-arcade font-bold border-2 border-[#0e120f] rounded mb-1.5 ${
                      selected ? 'bg-[#ffd43b] text-[#111412]' : 'bg-[#3c4a5e] text-white'
                    }`}
                  >
                    {hero.name}
                  </div>
                  <div className="text-[11px] text-[#b2c4b4] mb-1.5 truncate w-full text-center">
                    {hero.title}
                  </div>

                  <div className="w-full h-24 bg-[#59647f] border-2 border-[#0e120f] rounded flex items-center justify-center relative overflow-hidden">
                    <HeroPreviewCanvas heroId={hero.id} stars={hStars} />
                    {!unlocked && (
                      <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center text-xs font-mono-num text-[#ffd43b] font-bold">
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

        {/* Two-column Command Deck */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left: Selected Hero Details, Star Visual Evolution, Ultimate & 4 Exclusive Skills */}
          <div className="lg:col-span-7 pixel-panel p-4 flex flex-col justify-between gap-3.5 bg-[#263029]">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-[#9cb09e]">{curHero.title}</span>
                  <h2 className="font-arcade text-xl sm:text-2xl font-bold text-white">{curHero.name}</h2>
                </div>
                <div className="font-mono-num text-xs sm:text-sm font-bold px-3 py-1 bg-[#161c17] border border-white/10 rounded text-[#ffd43b]">
                  ★ {stars} / 5 SAO
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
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

              {/* Hero [Q] Ultimate */}
              <div className="bg-[#1d2820] border border-white/10 rounded p-3 space-y-1">
                <div className="flex items-center justify-between text-xs font-bold gap-2">
                  <span className="text-[#ffd43b]">TUYỆT CHIÊU [Q]: {curHero.specialSkill.name}</span>
                  <span className="font-mono-num text-[#9cb09e] shrink-0">Hồi {curHero.specialSkill.cooldownSec}s</span>
                </div>
                <p className="text-xs text-[#d6e3d7] leading-snug">{curHero.specialSkill.summary}</p>
              </div>

              {/* 4 Exclusive Level-Up Skills for Selected Hero */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#8ce99a] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>4 KỸ NĂNG LÊN CẤP ĐỘC QUYỀN CỦA {curHero.name}</span>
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {heroExclusiveSkills.map((sk) => (
                    <div key={sk.id} className="bg-[#1a221c] border border-white/10 rounded p-2">
                      <div className="text-xs font-bold" style={{ color: sk.color }}>
                        {sk.name}
                      </div>
                      <div className="text-[11px] text-[#c2d1c4] mt-0.5 leading-snug">{sk.desc}</div>
                    </div>
                  ))}
                </div>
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
                <span className="font-arcade text-sm font-bold text-[#ffd43b]">02. TỔ HỢP RA TRẬN</span>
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
                  vehicleId={equippedVeh.veh.id}
                  vehicleStars={equippedVeh.stars}
                  gunId={state.mountedGunId || state.equippedGunId}
                  gunStars={state.gunStars?.[state.mountedGunId || state.equippedGunId] || 0}
                  dir={comboDir}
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
                  <div className="text-[#c6d4c7] mt-0.5 leading-snug">{equippedVeh.veh.specialSkill.summary}</div>
                </div>

                {/* Gun [R] Active Skill + Passive Cycle */}
                <div className="bg-[#1c241e] border border-white/10 rounded p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#ffa94d] truncate">
                      SÚNG: {equippedGun.gun.name} LV.{equippedGun.lv}{' '}
                      <span className="text-[#ffd43b]">{'★'.repeat(equippedGun.stars)}</span>
                    </span>
                    <button
                      onClick={() => setShopMode('gun')}
                      className="px-2 py-0.5 rounded bg-[#e67700] text-white text-[11px] font-bold cursor-pointer hover:brightness-110 whitespace-nowrap shrink-0"
                    >
                      Đổi / Nâng Súng
                    </button>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[#fff3bf] font-semibold">
                      <span>KỸ NĂNG SÚNG [R]: {equippedGun.gun.activeSkill.name}</span>
                      <span className="font-mono-num text-[#9cb09e]">
                        Xuyên {equippedGun.pierce} · Hồi {((equippedGun.gun.activeSkill.cooldownSec ?? 7.5) * equippedGun.cdrMult).toFixed(1)}s
                      </span>
                    </div>
                    <div className="text-[#d6e3d7] mt-0.5 leading-snug">{equippedGun.gun.activeSkill.summary}</div>
                  </div>
                  <div className="pt-1 border-t border-white/10 text-[11px] text-[#b2c4b4]">
                    <span className="text-[#ffd43b] font-semibold">Nội tại: {equippedGun.gun.specialSkill.name}</span> —{' '}
                    {equippedGun.gun.specialSkill.summary}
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
            <strong className="text-[#ffe066]">Chuột</strong> Xoay xe 4 hướng &amp; Bắn theo chuột
          </span>
        </footer>
      </main>

      <ShopModal
        mode={shopMode}
        state={state}
        onUpdateState={onUpdateState}
        onClose={() => setShopMode(null)}
      />

      {/* Skill Codex Modal */}
      {codexOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-40 flex items-center justify-center p-3 sm:p-5">
          <div className="w-full max-w-4xl max-h-[90vh] pixel-panel p-4 sm:p-5 flex flex-col gap-4 overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <h2 className="font-arcade text-lg sm:text-xl font-bold text-[#ffd43b]">
                  SỔ TAY KỸ NĂNG &amp; HỆ THỐNG SAO ({SKILL_POOL.length} KỸ NĂNG)
                </h2>
                <p className="text-xs text-[#b7c7b9] mt-0.5">
                  Bao gồm 20 kỹ năng độc quyền theo tướng và {sharedSkills.length} kỹ năng chung (gồm Tường Gai Địa Ngục).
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

            {/* 1★–5★ Skill Tier Guide */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {([1, 2, 3, 4, 5] as SkillStarTier[]).map((t) => {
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
                      {'★'.repeat(t)} {tm.name.split(' · ')[1]}
                    </div>
                    <div className="text-[10px] text-[#dce8dc] mt-0.5 leading-snug">{tm.bonusDesc}</div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-2">
              {HEROES.map((h) => (
                <button
                  key={h.id}
                  onClick={() => setCodexFilter(h.id)}
                  className={`pixel-btn px-3 py-1.5 text-xs font-bold whitespace-nowrap ${
                    codexFilter === h.id ? 'bg-[#ffd43b] text-[#111412]' : 'bg-[#2a342c] text-white'
                  }`}
                >
                  {h.name} (4)
                </button>
              ))}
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto custom-scroll pr-1">
                {(codexFilter === 'shared'
                  ? sharedSkills
                  : SKILL_POOL.filter((s) => s.heroExclusive === codexFilter)
                ).map((sk) => (
                  <div key={sk.id} className="bg-[#1b221d] border-2 border-[#0e120f] rounded p-3 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold" style={{ color: sk.color }}>
                        {sk.tag}
                      </span>
                      <span className="font-mono-num text-[#9cb09e]">Tối đa Lv.{sk.maxStacks + 2}</span>
                    </div>
                    <div className="font-arcade text-sm font-bold text-white">{sk.name}</div>
                    <p className="text-xs text-[#d0ded1] leading-relaxed">{sk.desc}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
