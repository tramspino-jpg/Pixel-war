import React, { useState, useMemo } from 'react';
import {
  X,
  Search,
  Shield,
  Crosshair,
  Car,
  Skull,
  BookOpen,
  Lock,
  Award,
  Flame,
  Zap,
  Swords,
  CheckCircle2,
  TrendingUp,
  Globe,
  Sparkles,
  Ghost,
} from 'lucide-react';
import { BossVariant, EnemyArchetype, GunId, HeroId, PersistentState, VehicleId } from '../types/game';
import {
  BIOMES,
  BOSS_SKILL_POOLS,
  DIFFICULTIES,
  getBiomeById,
  getBossArmorForBossVariant,
  getHeroSkins,
  GUNS,
  HERO_DEFAULT_WEAPONS,
  HEROES,
  SKILL_POOL,
  VEHICLES,
} from '../data/gameData';
import {
  HERO_CODEX_ENTRIES,
  GUN_CODEX_ENTRIES,
  VEHICLE_CODEX_ENTRIES,
  BOSS_CODEX_ENTRIES,
  MONSTER_CODEX_ENTRIES,
  HAZARD_CODEX_ENTRIES,
  HeroCodexEntry,
  GunCodexEntry,
  VehicleCodexEntry,
  BossCodexEntry,
} from '../data/codexData';
import {
  BiomePreviewCanvas,
  HeroPreviewCanvas,
  GunPreviewCanvas,
  VehiclePreviewCanvas,
  EnemyPreviewCanvas,
} from './SpritePreview';
import { audioEngine } from '../utils/audio';

type CodexTab = 'bosses' | 'monsters' | 'heroes' | 'skills' | 'guns' | 'vehicles';
type UnlockFilter = 'all' | 'unlocked' | 'locked';

interface CodexModalProps {
  state: PersistentState;
  initialTab?: CodexTab;
  onClose: () => void;
}

export const CodexModal: React.FC<CodexModalProps> = ({
  state,
  initialTab = 'bosses',
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<CodexTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<UnlockFilter>('all');

  // Selected item IDs for detailed view
  const [selectedHeroId, setSelectedHeroId] = useState<HeroId>(state.selectedHeroId || 'warrior');
  const [selectedGunId, setSelectedGunId] = useState<GunId>(
    state.equippedGunId && state.equippedGunId !== 'none' ? state.equippedGunId : 'pistol_silver'
  );
  const [selectedVehicleId, setSelectedVehicleId] = useState<VehicleId>(
    state.equippedVehicleId || 'buggy_scout'
  );
  const [selectedBossVariant, setSelectedBossVariant] = useState<BossVariant>('demon_king');
  const [selectedMonsterArchetype, setSelectedMonsterArchetype] = useState<EnemyArchetype>('witch_poison');

  // Unlock determination helpers
  const isHeroUnlocked = (id: HeroId) => !!state.unlockedHeroes?.[id];
  const isGunUnlocked = (id: GunId) => !!state.unlockedGuns?.[id];
  const isVehicleUnlocked = (id: VehicleId) => !!state.unlockedVehicles?.[id];
  const isBossDefeated = (variant: BossVariant) => {
    const kills = state.defeatedBosses?.[variant] || 0;
    if (kills > 0) return true;
    const armorId = getBossArmorForBossVariant(variant);
    if (armorId && state.unlockedArmors?.[armorId]) return true;
    if (armorId && state.equippedArmorId === armorId) return true;
    return false;
  };

  const getBossKillCount = (variant: BossVariant) => {
    const recorded = state.defeatedBosses?.[variant] || 0;
    if (recorded > 0) return recorded;
    const armorId = getBossArmorForBossVariant(variant);
    if (armorId && state.unlockedArmors?.[armorId]) return 1;
    return 0;
  };

  // Completion stats
  const totalHeroes = HEROES.length;
  const unlockedHeroesCount = HEROES.filter((h) => isHeroUnlocked(h.id)).length;

  const totalGuns = GUNS.length;
  const unlockedGunsCount = GUNS.filter((g) => isGunUnlocked(g.id)).length;

  const totalVehicles = VEHICLES.length;
  const unlockedVehiclesCount = VEHICLES.filter((v) => isVehicleUnlocked(v.id)).length;

  const bossList: BossVariant[] = [
    'demon_king',
    'sky_fire_dragon',
    'boss_fire_dragon',
    'boss_grand_knight',
    'void_emperor',
    'inferno_titan',
    'shadow_blade',
    'lich_king',
    'venom_hydra',
    'overlord',
    'frost_emperor',
    'flame_lord',
    'storm_dragon',
    'thunder_colossus',
    'abyss_kraken',
    'sand_pharaoh',
    'blood_valkyrie',
    'mech_annihilator',
    'fallen_celestial',
    'chronos_reaper',
  ];
  const totalBosses = bossList.length;
  const defeatedBossesCount = bossList.filter((b) => isBossDefeated(b)).length;

  const grandTotal = totalHeroes + totalGuns + totalVehicles + totalBosses;
  const grandUnlocked =
    unlockedHeroesCount + unlockedGunsCount + unlockedVehiclesCount + defeatedBossesCount;
  const completionPercent = Math.round((grandUnlocked / grandTotal) * 100);

  // Filtered lists
  const filteredHeroes = useMemo(() => {
    return HEROES.filter((h) => {
      const unlocked = isHeroUnlocked(h.id);
      if (filterMode === 'unlocked' && !unlocked) return false;
      if (filterMode === 'locked' && unlocked) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const meta = HERO_CODEX_ENTRIES[h.id];
      return (
        h.name.toLowerCase().includes(q) ||
        h.title.toLowerCase().includes(q) ||
        h.weapon.toLowerCase().includes(q) ||
        meta?.lore.toLowerCase().includes(q) ||
        meta?.role.toLowerCase().includes(q)
      );
    });
  }, [filterMode, searchQuery, state.unlockedHeroes]);

  const filteredGuns = useMemo(() => {
    return GUNS.filter((g) => {
      const unlocked = isGunUnlocked(g.id);
      if (filterMode === 'unlocked' && !unlocked) return false;
      if (filterMode === 'locked' && unlocked) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const meta = GUN_CODEX_ENTRIES[g.id];
      return (
        g.name.toLowerCase().includes(q) ||
        g.desc.toLowerCase().includes(q) ||
        meta?.category.toLowerCase().includes(q) ||
        meta?.lore.toLowerCase().includes(q) ||
        meta?.specialTrait.toLowerCase().includes(q)
      );
    });
  }, [filterMode, searchQuery, state.unlockedGuns]);

  const filteredVehicles = useMemo(() => {
    return VEHICLES.filter((v) => {
      const unlocked = isVehicleUnlocked(v.id);
      if (filterMode === 'unlocked' && !unlocked) return false;
      if (filterMode === 'locked' && unlocked) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const meta = VEHICLE_CODEX_ENTRIES[v.id];
      return (
        v.name.toLowerCase().includes(q) ||
        v.desc.toLowerCase().includes(q) ||
        meta?.category.toLowerCase().includes(q) ||
        meta?.lore.toLowerCase().includes(q) ||
        meta?.specialSkillName.toLowerCase().includes(q)
      );
    });
  }, [filterMode, searchQuery, state.unlockedVehicles]);

  const filteredBosses = useMemo(() => {
    return bossList.filter((b) => {
      const defeated = isBossDefeated(b);
      if (filterMode === 'unlocked' && !defeated) return false;
      if (filterMode === 'locked' && defeated) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const meta = BOSS_CODEX_ENTRIES[b];
      return (
        meta?.name.toLowerCase().includes(q) ||
        meta?.title.toLowerCase().includes(q) ||
        meta?.domain.toLowerCase().includes(q) ||
        meta?.lore.toLowerCase().includes(q) ||
        meta?.tactics.toLowerCase().includes(q)
      );
    });
  }, [filterMode, searchQuery, state.defeatedBosses, state.unlockedArmors]);

  const filteredMonsters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MONSTER_CODEX_ENTRIES.filter((m) => {
      if (!q) return true;
      return `${m.name} ${m.role} ${m.weaponInfo} ${m.desc}`.toLowerCase().includes(q);
    });
  }, [searchQuery]);

  const filteredSkills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SKILL_POOL.filter((s) => {
      if (!q) return true;
      return `${s.name} ${s.tag} ${s.desc} ${s.heroExclusive || ''}`.toLowerCase().includes(q);
    });
  }, [searchQuery]);

  // Current active entity data
  const currentHero = HEROES.find((h) => h.id === selectedHeroId) || HEROES[0];
  const currentHeroCodex: HeroCodexEntry = HERO_CODEX_ENTRIES[currentHero.id] || HERO_CODEX_ENTRIES.warrior;

  const currentGun = GUNS.find((g) => g.id === selectedGunId) || GUNS[0];
  const currentGunCodex: GunCodexEntry = GUN_CODEX_ENTRIES[currentGun.id] || GUN_CODEX_ENTRIES.pistol_silver;

  const currentVehicle = VEHICLES.find((v) => v.id === selectedVehicleId) || VEHICLES[0];
  const currentVehicleCodex: VehicleCodexEntry =
    VEHICLE_CODEX_ENTRIES[currentVehicle.id] || VEHICLE_CODEX_ENTRIES.buggy_scout;

  const currentBossCodex: BossCodexEntry =
    BOSS_CODEX_ENTRIES[selectedBossVariant] || BOSS_CODEX_ENTRIES.demon_king;
  const currentBossPool = BOSS_SKILL_POOLS[selectedBossVariant] || BOSS_SKILL_POOLS.overlord;
  const currentMonsterCodex =
    MONSTER_CODEX_ENTRIES.find((m) => m.archetype === selectedMonsterArchetype) || MONSTER_CODEX_ENTRIES[0];

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-2 sm:p-4 select-none">
      <div className="w-full max-w-6xl h-[94vh] vip-glass-card border border-white/20 p-3 sm:p-5 flex flex-col gap-3.5 overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.85)]">
        {/* Top Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#ffd43b]/25 to-[#ff922b]/10 border border-[#ffd43b]/40 flex items-center justify-center shadow-[0_0_16px_rgba(255,212,59,0.2)]">
              <BookOpen className="w-5 h-5 text-[#ffd43b]" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-arcade text-base sm:text-lg font-bold text-[#ffd43b] tracking-wide">
                  CẨM NANG &amp; BÁCH KHOA QUÁI VẬT
                </h2>
                <span className="text-[11px] font-mono-num uppercase tracking-widest text-[#9cb09e]">
                  · CODEX &amp; BESTIARY
                </span>
              </div>
              <p className="text-xs text-[#b7c7b9] mt-0.5">
                Tra cứu tiểu sử, thông số kỹ thuật, tỷ lệ rơi trang bị và chiến thuật tiêu diệt Boss.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            {/* Global Completion Progress */}
            <div className="hidden md:flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-[#141b18] border border-white/10 text-xs">
              <Award className="w-4 h-4 text-[#74c0fc]" />
              <div className="flex flex-col">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-[#a6b8a8]">Khám Phá:</span>
                  <span className="font-mono-num font-bold text-[#ffd43b]">{completionPercent}%</span>
                </div>
                <div className="w-28 h-1.5 bg-[#25332c] rounded-sm overflow-hidden mt-0.5">
                  <div
                    className="h-full bg-gradient-to-r from-[#51cf66] via-[#ffd43b] to-[#f06595] transition-all duration-500"
                    style={{ width: `${completionPercent}%` }}
                  />
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                audioEngine.uiClick();
                onClose();
              }}
              className="pixel-btn min-h-[38px] min-w-[38px] p-2 bg-[#c92a2a] hover:bg-[#e03131] text-white shrink-0 flex items-center justify-center cursor-pointer shadow-lg"
              aria-label="Đóng Cẩm Nang"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs + Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shrink-0">
          {/* Main Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              onClick={() => {
                audioEngine.uiClick();
                setActiveTab('bosses');
              }}
              className={`pixel-btn px-3 py-2 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                activeTab === 'bosses'
                  ? 'bg-gradient-to-r from-[#ff1e3c] to-[#e03131] text-white shadow-[0_0_16px_rgba(255,30,60,0.35)] border-[#ff6b6b]'
                  : 'bg-[#1b1e24] text-[#d0d7de] hover:bg-[#252a32] border-white/10'
              }`}
            >
              <Skull className="w-3.5 h-3.5 text-[#ff8787]" />
              <span>Boss ({defeatedBossesCount}/{totalBosses})</span>
            </button>

            <button
              onClick={() => {
                audioEngine.uiClick();
                setActiveTab('monsters');
              }}
              className={`pixel-btn px-3 py-2 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                activeTab === 'monsters'
                  ? 'bg-gradient-to-r from-[#82c91e] to-[#2b8a3e] text-[#111412] shadow-[0_0_16px_rgba(130,201,30,0.35)] border-[#a9e34b]'
                  : 'bg-[#1b1e24] text-[#d0d7de] hover:bg-[#252a32] border-white/10'
              }`}
            >
              <Ghost className="w-3.5 h-3.5 text-[#a9e34b]" />
              <span>Quái Vật ({MONSTER_CODEX_ENTRIES.length})</span>
            </button>

            <button
              onClick={() => {
                audioEngine.uiClick();
                setActiveTab('heroes');
              }}
              className={`pixel-btn px-3 py-2 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                activeTab === 'heroes'
                  ? 'bg-gradient-to-r from-[#ffd43b] to-[#f59f00] text-[#111412] shadow-[0_0_16px_rgba(255,212,59,0.35)] border-[#ffe066]'
                  : 'bg-[#1b1e24] text-[#d0d7de] hover:bg-[#252a32] border-white/10'
              }`}
            >
              <Shield className="w-3.5 h-3.5 text-[#ffd43b]" />
              <span>Anh Hùng ({unlockedHeroesCount}/{totalHeroes})</span>
            </button>

            <button
              onClick={() => {
                audioEngine.uiClick();
                setActiveTab('skills');
              }}
              className={`pixel-btn px-3 py-2 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                activeTab === 'skills'
                  ? 'bg-gradient-to-r from-[#ae3ec9] to-[#7048e8] text-white shadow-[0_0_16px_rgba(174,62,201,0.35)] border-[#e599f7]'
                  : 'bg-[#1b1e24] text-[#d0d7de] hover:bg-[#252a32] border-white/10'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-[#e599f7]" />
              <span>Chiêu &amp; Vùng Đất</span>
            </button>

            <button
              onClick={() => {
                audioEngine.uiClick();
                setActiveTab('guns');
              }}
              className={`pixel-btn px-3 py-2 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                activeTab === 'guns'
                  ? 'bg-gradient-to-r from-[#22d3ee] to-[#0284c7] text-[#111412] shadow-[0_0_16px_rgba(34,211,238,0.35)] border-[#38bdf8]'
                  : 'bg-[#1b1e24] text-[#d0d7de] hover:bg-[#252a32] border-white/10'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5 text-[#22d3ee]" />
              <span>Súng ({unlockedGunsCount}/{totalGuns})</span>
            </button>

            <button
              onClick={() => {
                audioEngine.uiClick();
                setActiveTab('vehicles');
              }}
              className={`pixel-btn px-3 py-2 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                activeTab === 'vehicles'
                  ? 'bg-gradient-to-r from-[#51cf66] to-[#2f9e44] text-[#111412] shadow-[0_0_16px_rgba(81,207,102,0.35)] border-[#69db7c]'
                  : 'bg-[#1b1e24] text-[#d0d7de] hover:bg-[#252a32] border-white/10'
              }`}
            >
              <Car className="w-3.5 h-3.5 text-[#51cf66]" />
              <span>Chiến Xa ({unlockedVehiclesCount}/{totalVehicles})</span>
            </button>
          </div>

          {/* Search + Filter */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 text-white/40 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên, lore, chỉ số..."
                className="w-full pl-8 pr-2.5 py-1.5 bg-[#121617] border border-white/15 rounded text-xs text-white placeholder-white/40 focus:outline-none focus:border-[#ffd43b]"
              />
            </div>

            <div className="flex items-center p-0.5 rounded bg-[#121617] border border-white/10">
              <button
                onClick={() => setFilterMode('all')}
                className={`px-2 py-1 text-[11px] font-bold rounded ${
                  filterMode === 'all' ? 'bg-white/20 text-white' : 'text-white/60 hover:text-white'
                }`}
              >
                Tất cả
              </button>
              <button
                onClick={() => setFilterMode('unlocked')}
                className={`px-2 py-1 text-[11px] font-bold rounded ${
                  filterMode === 'unlocked' ? 'bg-[#51cf66]/30 text-[#8ce99a]' : 'text-white/60 hover:text-white'
                }`}
              >
                Đã mở
              </button>
              <button
                onClick={() => setFilterMode('locked')}
                className={`px-2 py-1 text-[11px] font-bold rounded ${
                  filterMode === 'locked' ? 'bg-[#ff6b6b]/30 text-[#ff8787]' : 'text-white/60 hover:text-white'
                }`}
              >
                Chưa mở
              </button>
            </div>
          </div>
        </div>

        {/* Content Body: Left List + Right Detailed Dossier */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 flex-1 min-h-0 overflow-hidden">
          {/* Left Column: Entity Grid / List */}
          <div className="lg:col-span-5 flex flex-col gap-2 overflow-y-auto custom-scroll pr-1">
            {activeTab === 'bosses' && (
              <div className="space-y-2">
                {filteredBosses.map((variant) => {
                  const meta = BOSS_CODEX_ENTRIES[variant];
                  const pool = BOSS_SKILL_POOLS[variant];
                  const defeated = isBossDefeated(variant);
                  const kills = getBossKillCount(variant);
                  const isSelected = selectedBossVariant === variant;
                  return (
                    <div
                      key={variant}
                      onClick={() => {
                        audioEngine.uiClick();
                        setSelectedBossVariant(variant);
                      }}
                      className={`p-2.5 rounded-lg border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#38161e] to-[#201015] border-[#ff4d4f] shadow-[0_0_20px_rgba(255,77,79,0.22)]'
                          : 'bg-[#15191c]/80 hover:bg-[#1f2429] border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-14 h-14 rounded-lg bg-black/60 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden relative">
                          <EnemyPreviewCanvas archetype="boss" bossVariant={variant} width={56} height={56} />
                          {!defeated && (
                            <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                              <Lock className="w-4 h-4 text-white/50" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-arcade text-xs font-bold text-white truncate">
                              {pool?.name || meta?.name.split(' (')[0] || variant}
                            </span>
                            {pool?.isFlying && (
                              <span className="text-[9px] font-bold px-1 rounded bg-[#183044] text-[#74c0fc] border border-[#339af0]/50">
                                BAY
                              </span>
                            )}
                            {pool?.canPortal && (
                              <span className="text-[9px] font-bold px-1 rounded bg-[#2a153a] text-[#e599f7] border border-[#cc5de8]/50">
                                CỔNG LV.2
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#ff8787] font-medium truncate mt-0.5">
                            {meta?.title || pool?.title}
                          </div>
                          <div className="flex items-center gap-2 mt-1 text-[10px] text-white/60">
                            <span>{pool?.skills?.length || 10} Chiêu Riêng</span>
                            <span>·</span>
                            <span className="text-[#ffd43b] font-mono-num">
                              {'★'.repeat(meta?.dangerRating || 5)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        {defeated ? (
                          <div className="flex flex-col items-end">
                            <span className="text-[10px] font-bold text-[#8ce99a] flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>ĐÃ THU PHỤC</span>
                            </span>
                            <span className="text-[10px] font-mono-num text-white/60 mt-0.5">Hạ: {kills} lần</span>
                          </div>
                        ) : (
                          <span className="text-[10px] font-bold text-[#ff8787] flex items-center gap-1">
                            <Lock className="w-3 h-3" />
                            <span>CHƯA HẠ</span>
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'monsters' && (
              <div className="space-y-2">
                {filteredMonsters.map((m) => {
                  const isSelected = selectedMonsterArchetype === m.archetype;
                  return (
                    <div
                      key={m.archetype}
                      onClick={() => {
                        audioEngine.uiClick();
                        setSelectedMonsterArchetype(m.archetype);
                      }}
                      className={`p-2.5 rounded-lg border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#1f2e18] to-[#121a10] border-[#82c91e] shadow-[0_0_20px_rgba(130,201,30,0.2)]'
                          : 'bg-[#15191c]/80 hover:bg-[#1f2429] border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-14 h-14 rounded-lg bg-black/60 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                          <EnemyPreviewCanvas archetype={m.archetype} width={56} height={56} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-arcade text-xs font-bold text-white truncate">{m.name}</span>
                            {m.isNew && (
                              <span className="text-[9px] font-bold px-1 rounded bg-[#2b3b14] text-[#a9e34b] border border-[#82c91e]/60">
                                MỚI
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-medium truncate mt-0.5" style={{ color: m.color }}>
                            {m.role}
                          </div>
                          <div className="text-[10px] text-white/60 truncate mt-0.5">
                            {m.weaponInfo}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono-num text-[#ffd43b] shrink-0">
                        {m.waveFrom.split(' ')[0]} {m.waveFrom.split(' ')[1]}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'skills' && (
              <div className="space-y-2">
                <div className="p-2.5 rounded-lg bg-[#1d1429] border border-[#cc5de8]/40 text-xs">
                  <div className="font-bold text-[#e599f7]">TỔNG HỢP KỸ NĂNG CHIẾN ĐẤU ({filteredSkills.length})</div>
                  <div className="text-[11px] text-[#cbb6e2] mt-0.5">
                    Bao gồm kỹ năng mặc định của từng Tướng, Chiêu Độc Quyền và Kỹ Năng Chung nâng cấp trong trận.
                  </div>
                </div>
                {filteredSkills.map((sk) => (
                  <div
                    key={sk.id}
                    className="p-2.5 rounded-lg bg-[#15191c]/90 border border-white/10 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold" style={{ color: sk.color }}>
                        {sk.name}
                      </span>
                      <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-black/50 text-[#ffd43b]">
                        {sk.heroExclusive ? `RIÊNG: ${sk.heroExclusive.toUpperCase()}` : sk.tag}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#dce8dc] leading-snug">{sk.desc}</div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'heroes' && (
              <div className="space-y-2">
                {filteredHeroes.map((h) => {
                  const unlocked = isHeroUnlocked(h.id);
                  const isSelected = selectedHeroId === h.id;
                  const stars = state.heroStars?.[h.id] || 0;
                  const forgeLv = state.forgedHeroes?.[h.id] || 0;
                  return (
                    <div
                      key={h.id}
                      onClick={() => {
                        audioEngine.uiClick();
                        setSelectedHeroId(h.id);
                      }}
                      className={`p-2.5 rounded-lg border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#2a2614] to-[#1a1810] border-[#ffd43b] shadow-[0_0_20px_rgba(255,212,59,0.2)]'
                          : 'bg-[#15191c]/80 hover:bg-[#1f2429] border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-14 h-14 rounded-lg bg-black/60 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden relative">
                          <HeroPreviewCanvas
                            heroId={h.id}
                            stars={stars}
                            dir="down"
                            scale={2.2}
                            forgeLv={forgeLv}
                            skinId={state.equippedSkins?.[h.id] || 'default'}
                            width={56}
                            height={56}
                          />
                          {!unlocked && (
                            <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                              <Lock className="w-4 h-4 text-white/50" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-arcade text-xs font-bold text-white truncate">
                              {h.name}
                            </span>
                            {stars > 0 && (
                              <span className="text-[10px] font-mono-num font-bold text-[#ffd43b]">
                                · {stars}★
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#ffd43b] font-medium truncate mt-0.5">
                            {h.title}
                          </div>
                          <div className="text-[10px] text-white/60 truncate mt-0.5">
                            Vũ khí: {h.weapon}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        {unlocked ? (
                          <span className="text-[10px] font-bold text-[#8ce99a]">ĐÃ MỞ</span>
                        ) : (
                          <span className="text-[10px] font-bold text-[#ff8787]">CHƯA MỞ</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'guns' && (
              <div className="space-y-2">
                {filteredGuns.map((g) => {
                  const unlocked = isGunUnlocked(g.id);
                  const isSelected = selectedGunId === g.id;
                  const stars = state.gunStars?.[g.id] || 0;
                  const forgeLv = state.forgedGuns?.[g.id] || 0;
                  return (
                    <div
                      key={g.id}
                      onClick={() => {
                        audioEngine.uiClick();
                        setSelectedGunId(g.id);
                      }}
                      className={`p-2.5 rounded-lg border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#122830] to-[#0c181d] border-[#22d3ee] shadow-[0_0_20px_rgba(34,211,238,0.2)]'
                          : 'bg-[#15191c]/80 hover:bg-[#1f2429] border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-14 h-14 rounded-lg bg-black/60 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden relative">
                          <GunPreviewCanvas
                            gunId={g.id}
                            stars={stars}
                            forgeLv={forgeLv}
                            skinId={state.equippedGunSkins?.[g.id] || 'default'}
                            scale={2.2}
                            width={56}
                            height={56}
                          />
                          {!unlocked && (
                            <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                              <Lock className="w-4 h-4 text-white/50" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-arcade text-xs font-bold text-white truncate">
                              {g.name}
                            </span>
                            {stars > 0 && (
                              <span className="text-[10px] font-mono-num font-bold text-[#22d3ee]">
                                · {stars}★
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#38bdf8] font-medium truncate mt-0.5">
                            {g.activeSkill.name}
                          </div>
                          <div className="text-[10px] font-mono-num text-white/60 truncate mt-0.5">
                            DPS: {GUN_CODEX_ENTRIES[g.id]?.stats.dpsGrade || 'A'} · {GUN_CODEX_ENTRIES[g.id]?.stats.range || 'Tầm trung'}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        {unlocked ? (
                          <span className="text-[10px] font-bold text-[#8ce99a]">SỞ HỮU</span>
                        ) : (
                          <span className="text-[10px] font-bold text-[#ff8787]">CHƯA MỞ</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'vehicles' && (
              <div className="space-y-2">
                {filteredVehicles.map((v) => {
                  const unlocked = isVehicleUnlocked(v.id);
                  const isSelected = selectedVehicleId === v.id;
                  const stars = state.vehicleStars?.[v.id] || 0;
                  return (
                    <div
                      key={v.id}
                      onClick={() => {
                        audioEngine.uiClick();
                        setSelectedVehicleId(v.id);
                      }}
                      className={`p-2.5 rounded-lg border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#172d1f] to-[#0f1d14] border-[#51cf66] shadow-[0_0_20px_rgba(81,207,102,0.2)]'
                          : 'bg-[#15191c]/80 hover:bg-[#1f2429] border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-14 h-14 rounded-lg bg-black/60 border border-white/10 flex items-center justify-center shrink-0 overflow-hidden relative">
                          <VehiclePreviewCanvas
                            vehicleId={v.id}
                            stars={stars}
                            forgeLv={state.forgedVehicles?.[v.id] || 0}
                            skinId={state.equippedVehicleSkins?.[v.id] || 'default'}
                            scale={1.8}
                            dir="right"
                            width={56}
                            height={56}
                          />
                          {!unlocked && (
                            <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                              <Lock className="w-4 h-4 text-white/50" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-arcade text-xs font-bold text-white truncate">
                              {v.name}
                            </span>
                            {stars > 0 && (
                              <span className="text-[10px] font-mono-num font-bold text-[#8ce99a]">
                                · {stars}★
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#69db7c] font-medium truncate mt-0.5">
                            {v.specialSkill.name}
                          </div>
                          <div className="text-[10px] font-mono-num text-white/60 truncate mt-0.5">
                            Tốc độ: +{v.speedBonus} · HP: +{v.hpBonus}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        {unlocked ? (
                          <span className="text-[10px] font-bold text-[#8ce99a]">SỞ HỮU</span>
                        ) : (
                          <span className="text-[10px] font-bold text-[#ff8787]">CHƯA MỞ</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: In-Depth Dossier Panel */}
          <div className="lg:col-span-7 bg-[#101416]/95 border border-white/15 rounded-xl p-3.5 sm:p-5 flex flex-col gap-4 overflow-y-auto custom-scroll shadow-inner">
            {/* BESTIARY BOSS VIEW */}
            {activeTab === 'bosses' && (
              <div className="space-y-4">
                {/* Heroic Header with 2x Retina Preview Canvas */}
                <div className="flex flex-col sm:flex-row items-center gap-4 bg-gradient-to-r from-[#200e13] to-[#12080a] p-3.5 rounded-xl border border-[#ff4d4f]/30">
                  <div className="w-28 h-28 rounded-xl bg-black/70 border border-[#ff4d4f]/40 flex items-center justify-center shrink-0 shadow-[0_0_24px_rgba(255,77,79,0.25)] relative overflow-hidden">
                    <EnemyPreviewCanvas archetype="boss" bossVariant={selectedBossVariant} width={112} height={112} />
                    {!isBossDefeated(selectedBossVariant) && (
                      <div className="absolute inset-x-0 bottom-0 bg-black/80 py-0.5 text-center text-[10px] font-bold text-white/75 border-t border-white/15">
                        Chưa thu phục
                      </div>
                    )}
                  </div>
                  <div className="flex-1 text-center sm:text-left">
                    <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                      <h3 className="font-arcade text-base sm:text-lg font-bold text-white">
                        {currentBossCodex.name}
                      </h3>
                      <span className="text-[11px] font-mono-num font-bold text-[#ff8787]">
                        · NGUY HIỂM {'★'.repeat(currentBossCodex.dangerRating)}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-[#ffd43b] mt-0.5">
                      {currentBossCodex.title}
                    </div>
                    <div className="text-[11px] text-[#b7c7b9] mt-1.5 flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                      <span>Lãnh Địa: {currentBossCodex.domain}</span>
                      <span>·</span>
                      <span className="text-[#8ce99a] font-mono-num">
                        Hạ gục: {getBossKillCount(selectedBossVariant)} lần
                      </span>
                    </div>
                  </div>
                </div>

                {/* Lore / Backstory Section */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#ffd43b]">
                    <BookOpen className="w-4 h-4 text-[#ffd43b]" />
                    <span>TRUYỀN THUYẾT &amp; NGUỒN GỐC HẮC ÁM</span>
                  </div>
                  <div className="p-3 rounded-lg bg-[#151a1d] border border-white/10 text-xs text-[#dce8dc] leading-relaxed italic">
                    "{currentBossCodex.lore}"
                  </div>
                </div>

                {/* Stats & Combat Specs */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#74c0fc]">
                    <TrendingUp className="w-4 h-4 text-[#74c0fc]" />
                    <span>CHỈ SỐ CHIẾN ĐẤU &amp; MẬT ĐỘ ĐẠN</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="p-2.5 rounded-lg bg-[#151a1d] border border-white/10 text-left">
                      <div className="text-[10px] text-white/50">Lượng Máu (HP)</div>
                      <div className="text-xs font-bold text-[#ff6b6b] mt-0.5">
                        {currentBossCodex.baseStats.healthTier}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#151a1d] border border-white/10 text-left">
                      <div className="text-[10px] text-white/50">Mức Sát Thương</div>
                      <div className="text-xs font-bold text-[#ffd43b] mt-0.5">
                        {currentBossCodex.baseStats.damageRating}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#151a1d] border border-white/10 text-left">
                      <div className="text-[10px] text-white/50">Tốc Độ Di Chuyển</div>
                      <div className="text-xs font-bold text-[#51cf66] mt-0.5">
                        {currentBossCodex.baseStats.speedClass}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#151a1d] border border-white/10 text-left">
                      <div className="text-[10px] text-white/50">Độ Dày Mưa Đạn</div>
                      <div className="text-xs font-bold text-[#a855f7] mt-0.5">
                        {currentBossCodex.baseStats.bulletHellDensity}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Combat Attacks & Phase Triggers */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#ff8787]">
                    <Flame className="w-4 h-4 text-[#ff8787]" />
                    <span>CƠ CHẾ GIAI ĐOẠN &amp; CỔNG KHÔNG GIAN</span>
                  </div>
                  <div className="space-y-2">
                    {currentBossCodex.combatMechanics.map((mech, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-lg bg-[#171d21] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-bold text-white flex items-center gap-2">
                            <span>{mech.name}</span>
                          </div>
                          <div className="text-[11px] text-[#b7c7b9] mt-0.5 leading-snug">
                            {mech.desc}
                          </div>
                        </div>
                        <span className="self-start sm:self-auto text-[10px] font-mono-num font-bold text-[#ff8787] whitespace-nowrap">
                          {mech.phase}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 10 Randomized Boss Skills */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#ffd43b]">
                      <Zap className="w-4 h-4 text-[#ffd43b]" />
                      <span>BỘ {currentBossPool.skills.length} CHIÊU NGẪU NHIÊN CỦA {currentBossPool.name}</span>
                    </div>
                    <span className="text-[10px] font-mono-num text-[#74c0fc]">
                      {currentBossPool.isFlying ? '✦ Boss Bay' : '✦ Mặt Đất'} ·{' '}
                      {currentBossPool.canPortal ? '✦ Có Cổng Lv.2' : '✦ Cuồng Nộ Phase 2'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {currentBossPool.skills.map((sk, idx) => (
                      <div
                        key={sk.id}
                        className="p-2.5 rounded-lg bg-[#161920] border border-white/10 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
                          <span style={{ color: currentBossPool.accentColor }}>
                            #{idx + 1} · {sk.name}
                          </span>
                          <span className="font-mono-num text-[#ffd43b] shrink-0">
                            x{sk.dmgMult.toFixed(2)} ST
                          </span>
                        </div>
                        <div className="text-[11px] text-[#c8d8ca] leading-snug">{sk.desc}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Weakness & Counter-Tactics */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#51cf66]">
                    <Swords className="w-4 h-4 text-[#51cf66]" />
                    <span>CHIẾN THUẬT KHẮC CHẾ &amp; LỜI KHUYÊN</span>
                  </div>
                  <div className="p-3 rounded-lg bg-[#142319] border border-[#51cf66]/30 text-xs text-[#dce8dc] leading-relaxed">
                    💡 <strong>Mẹo sống sót:</strong> {currentBossCodex.tactics}
                  </div>
                </div>

                {/* Guaranteed Drop Rates Table */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#ffd43b] flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-[#ffd43b]" />
                      <span>BẢNG TỶ LỆ RƠI ĐỒ KHI HẠ BOSS (DROP TABLE)</span>
                    </span>
                    <span className="text-[11px] text-[#8ce99a] font-normal">
                      100% Chìa Khóa, Kim Cương &amp; Giáp
                    </span>
                  </div>
                  <div className="border border-white/15 rounded-lg overflow-hidden text-xs">
                    <div className="bg-[#1c2226] text-white/60 grid grid-cols-12 p-2 font-bold text-[11px] border-b border-white/10">
                      <span className="col-span-5">Vật Phẩm Rơi</span>
                      <span className="col-span-3 text-center">Tỷ Lệ</span>
                      <span className="col-span-4 text-right">Chi Tiết</span>
                    </div>
                    <div className="divide-y divide-white/5 bg-[#121619]">
                      {currentBossCodex.guaranteedDropTable.map((drop, idx) => (
                        <div key={idx} className="grid grid-cols-12 p-2 items-center text-[11px]">
                          <span className="col-span-5 font-bold" style={{ color: drop.color }}>
                            {drop.item}
                          </span>
                          <span className="col-span-3 text-center font-bold text-[#8ce99a]">
                            {drop.rate}
                          </span>
                          <span className="col-span-4 text-right text-white/70">
                            {drop.amount} ({drop.note})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* HEROES VIEW */}
            {activeTab === 'heroes' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-center gap-4 bg-gradient-to-r from-[#201c10] to-[#121008] p-3.5 rounded-xl border border-[#ffd43b]/30">
                  <div className="w-28 h-28 rounded-xl bg-black/70 border border-[#ffd43b]/40 flex items-center justify-center shrink-0 shadow-[0_0_24px_rgba(255,212,59,0.2)]">
                    <HeroPreviewCanvas
                      heroId={currentHero.id}
                      stars={state.heroStars?.[currentHero.id] || 0}
                      dir="down"
                      scale={3.2}
                      forgeLv={state.forgedHeroes?.[currentHero.id] || 0}
                      skinId={state.equippedSkins?.[currentHero.id] || 'default'}
                      width={112}
                      height={112}
                    />
                  </div>
                  <div className="flex-1 text-center sm:text-left">
                    <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                      <h3 className="font-arcade text-base sm:text-lg font-bold text-white">
                        {currentHero.name}
                      </h3>
                      <span className={`text-[11px] font-bold ${isHeroUnlocked(currentHero.id) ? 'text-[#8ce99a]' : 'text-[#ff8787]'}`}>
                        · {isHeroUnlocked(currentHero.id) ? 'ĐÃ MỞ KHÓA' : 'CHƯA MỞ KHÓA'}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-[#ffd43b] mt-0.5">
                      {currentHero.title}
                    </div>
                    <div className="text-[11px] text-[#b7c7b9] mt-1">
                      {currentHeroCodex.role} · {currentHeroCodex.origin}
                    </div>
                  </div>
                </div>

                {/* Lore */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#ffd43b]">
                    <BookOpen className="w-4 h-4 text-[#ffd43b]" />
                    <span>TIỂU SỬ ANH HÙNG &amp; SỨ MỆNH</span>
                  </div>
                  <div className="p-3 rounded-lg bg-[#151a1d] border border-white/10 text-xs text-[#dce8dc] leading-relaxed italic">
                    "{currentHeroCodex.lore}"
                  </div>
                </div>

                {/* Base Stats Highlights */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#74c0fc]">
                    <TrendingUp className="w-4 h-4 text-[#74c0fc]" />
                    <span>CHỈ SỐ CƠ BẢN KHỞI ĐIỂM</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {currentHeroCodex.primaryStatHighlights.map((stat, idx) => (
                      <div key={idx} className="p-2.5 rounded-lg bg-[#151a1d] border border-white/10">
                        <div className="text-[10px] text-white/50">{stat.label}</div>
                        <div className="text-xs font-bold mt-0.5" style={{ color: stat.color || '#fff' }}>
                          {stat.value}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Signature Skill + Second Skill + Specialty Biome & Skill */}
                <div className="space-y-2">
                  <div className="p-3 rounded-lg bg-[#1b2520] border border-[#51cf66]/30 space-y-1">
                    <div className="text-xs font-bold text-[#8ce99a] flex items-center justify-between">
                      <span>Vũ Khí Mặc Định: {HERO_DEFAULT_WEAPONS[currentHero.id].name}</span>
                      <span className="text-[10px] text-[#ffd43b]">Tự động tấn công</span>
                    </div>
                    <div className="text-xs text-[#dce8dc] leading-relaxed">
                      {HERO_DEFAULT_WEAPONS[currentHero.id].desc}
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-[#1b2520] border border-[#51cf66]/30 space-y-1">
                    <div className="text-xs font-bold text-[#8ce99a] flex items-center justify-between">
                      <span>Tuyệt Chiêu [Q]: {currentHeroCodex.signatureSkillName}</span>
                      <span className="text-[10px] text-white/60">Hồi chiêu: {currentHero.specialSkill.cooldownSec}s</span>
                    </div>
                    <div className="text-xs text-[#dce8dc] leading-relaxed">
                      {currentHeroCodex.signatureSkillDesc}
                    </div>
                  </div>

                  {currentHero.secondSpecialSkill && (
                    <div className="p-3 rounded-lg bg-[#26162c] border border-[#cc5de8]/40 space-y-1">
                      <div className="text-xs font-bold text-[#e599f7] flex items-center justify-between">
                        <span>Đại Chiêu Tối Thượng [F]: {currentHero.secondSpecialSkill.name}</span>
                        <span className="text-[10px] text-white/60">Hồi chiêu: {currentHero.secondSpecialSkill.cooldownSec}s</span>
                      </div>
                      <div className="text-xs text-[#dce8dc] leading-relaxed">
                        {currentHero.secondSpecialSkill.summary}
                      </div>
                    </div>
                  )}

                  {currentHero.specialtyBiomeId && (
                    <div className="p-3 rounded-lg bg-[#231914] border border-[#ff922b]/45 space-y-1.5">
                      <div className="text-xs font-bold text-[#ffa94d] flex items-center justify-between flex-wrap gap-1">
                        <span>
                          Vùng Sở Trường: {getBiomeById(currentHero.specialtyBiomeId).name} · Chiêu [H]: {currentHero.specialtySkillName}
                        </span>
                        <span className="text-[10px] text-[#ffd43b]">Buff + Tường Đá / Xúc Tu</span>
                      </div>
                      <div className="text-[11px] text-[#8ce99a] font-semibold">
                        ✦ {currentHero.specialtyBuffDesc}
                      </div>
                      <div className="text-xs text-[#dce8dc] leading-relaxed">
                        {currentHero.specialtySkillDesc}
                      </div>
                    </div>
                  )}
                </div>

                {/* All Hero Exclusive Level-up Skills */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#e599f7]">
                    <Sparkles className="w-4 h-4 text-[#e599f7]" />
                    <span>
                      TẤT CẢ KỸ NĂNG ĐỘC QUYỀN TRONG TRẬN ({SKILL_POOL.filter((s) => s.heroExclusive === currentHero.id).length})
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {SKILL_POOL.filter((s) => s.heroExclusive === currentHero.id).map((sk) => (
                      <div key={sk.id} className="p-2.5 rounded-lg bg-[#161a1f] border border-white/10 space-y-0.5">
                        <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
                          <span style={{ color: sk.color }}>{sk.name}</span>
                          <span className="text-[10px] font-mono-num text-[#ffd43b]">{sk.tag}</span>
                        </div>
                        <div className="text-[11px] text-[#c8d8ca] leading-snug">{sk.desc}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* All Skin Skills [G] for this Hero */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#74c0fc]">
                    <Zap className="w-4 h-4 text-[#74c0fc]" />
                    <span>KỸ NĂNG SKIN VIP [G] ({getHeroSkins(currentHero.id).length} MẪU)</span>
                  </div>
                  <div className="space-y-1.5">
                    {getHeroSkins(currentHero.id).map((sk) => (
                      <div key={sk.id} className="p-2.5 rounded-lg bg-[#141920] border border-white/10 space-y-0.5">
                        <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
                          <span style={{ color: sk.badgeColor }}>
                            {sk.name} · [{sk.skinSkill.name}]
                          </span>
                          <span className="text-[10px] font-mono-num text-[#ffd43b]">
                            Hồi {sk.skinSkill.cooldownSec}s · x{sk.skinSkill.dmgMult} ST
                          </span>
                        </div>
                        <div className="text-[11px] text-[#dce8dc]">{sk.skinSkill.activeSummary}</div>
                        <div className="text-[10px] text-[#8ce99a]">✦ Nội tại: {sk.skinSkill.passiveSummary}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Unlock Requirement & Progression */}
                <div className="p-3 rounded-lg bg-[#1a1e22] border border-white/10 space-y-1 text-xs">
                  <div className="font-bold text-[#ffd43b]">Điều Kiện Sở Hữu:</div>
                  <div className="text-white/80">{currentHeroCodex.unlockRequirement}</div>
                  <div className="text-[#a6b8a8] mt-1 pt-1 border-t border-white/5">
                    <strong>Chiến thuật:</strong> {currentHeroCodex.tactics}
                  </div>
                </div>
              </div>
            )}

            {/* MONSTER DETAIL VIEW */}
            {activeTab === 'monsters' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-center gap-4 bg-gradient-to-r from-[#172414] to-[#0e150c] p-3.5 rounded-xl border border-[#82c91e]/35">
                  <div className="w-28 h-28 rounded-xl bg-black/70 border border-[#82c91e]/40 flex items-center justify-center shrink-0">
                    <EnemyPreviewCanvas archetype={currentMonsterCodex.archetype} width={112} height={112} />
                  </div>
                  <div className="flex-1 text-center sm:text-left">
                    <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                      <h3 className="font-arcade text-base sm:text-lg font-bold text-white">
                        {currentMonsterCodex.name}
                      </h3>
                      {currentMonsterCodex.isNew && (
                        <span className="px-2 py-0.5 rounded bg-[#2b3b14] text-[#a9e34b] text-[10px] font-bold border border-[#82c91e]/60">
                          QUÁI MỚI
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-semibold mt-0.5" style={{ color: currentMonsterCodex.color }}>
                      {currentMonsterCodex.role}
                    </div>
                    <div className="text-[11px] text-[#b7c7b9] mt-1">
                      Xuất hiện: <strong className="text-[#ffd43b]">{currentMonsterCodex.waveFrom}</strong>
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-[#151a1d] border border-white/10 space-y-1 text-xs">
                  <div className="font-bold text-[#ffd43b]">Vũ Khí &amp; Chiêu Thức:</div>
                  <div className="text-[#8ce99a] font-semibold">{currentMonsterCodex.weaponInfo}</div>
                  <div className="text-[#dce8dc] mt-1 leading-relaxed">{currentMonsterCodex.desc}</div>
                </div>

                <div className="p-3 rounded-lg bg-[#142319] border border-[#51cf66]/30 text-xs text-[#dce8dc] leading-relaxed">
                  💡 <strong>Cách khắc chế:</strong> {currentMonsterCodex.tactics}
                </div>
              </div>
            )}

            {/* BIOMES, HAZARDS & DIFFICULTIES VIEW */}
            {activeTab === 'skills' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#ffd43b]">
                    <Globe className="w-4 h-4 text-[#ffd43b]" />
                    <span>5 VÙNG ĐẤT &amp; VÙNG SỞ TRƯỜNG NHÂN VẬT</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {BIOMES.map((b) => (
                      <div key={b.id} className="p-2.5 rounded-lg bg-[#151a1d] border border-white/15 space-y-1.5">
                        <div className="h-16 rounded overflow-hidden border border-black/50">
                          <BiomePreviewCanvas biomeId={b.id} width={260} height={64} />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="font-arcade text-xs font-bold" style={{ color: b.accentColor }}>
                            {b.name}
                          </span>
                          <span className="text-[10px] text-[#8ce99a] font-bold">
                            Sở trường: {HEROES.filter((h) => h.specialtyBiomeId === b.id).map((h) => h.name).join(', ')}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#dce8dc] leading-snug">{b.specialFeatureDesc}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#74c0fc]">
                    <Flame className="w-4 h-4 text-[#ff6b6b]" />
                    <span>CẠM BẪY ĐỊA HÌNH &amp; TRỤ BUFF BOSS</span>
                  </div>
                  <div className="space-y-2">
                    {HAZARD_CODEX_ENTRIES.map((hz) => (
                      <div key={hz.id} className="p-2.5 rounded-lg bg-[#151a1d] border border-white/10 space-y-1 text-xs">
                        <div className="flex items-center justify-between gap-2 font-bold">
                          <span style={{ color: hz.color }}>{hz.name}</span>
                          <span className="text-[10px] text-white/60">{hz.biomeLabel}</span>
                        </div>
                        <div className="text-[11px] text-[#dce8dc]">{hz.effect}</div>
                        <div className="text-[11px] text-[#8ce99a]">✦ Khắc chế: {hz.counter}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#ff922b]">4 CHẾ ĐỘ ĐỘ KHÓ CHIẾN TRƯỜNG</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {DIFFICULTIES.map((d) => (
                      <div key={d.id} className="p-2.5 rounded-lg bg-[#151a1d] border border-white/10 space-y-1 text-xs">
                        <div className="flex items-center justify-between font-bold">
                          <span style={{ color: d.color }}>{d.name} · {d.tag}</span>
                          <span className="text-[10px] font-mono-num text-[#ffd43b]">
                            Rơi đồ x{d.dropLuckMult.toFixed(1)}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#c8d8ca]">{d.desc}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* GUNS VIEW */}
            {activeTab === 'guns' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-center gap-4 bg-gradient-to-r from-[#10222a] to-[#0a151a] p-3.5 rounded-xl border border-[#22d3ee]/30">
                  <div className="w-28 h-28 rounded-xl bg-black/70 border border-[#22d3ee]/40 flex items-center justify-center shrink-0 shadow-[0_0_24px_rgba(34,211,238,0.2)]">
                    <GunPreviewCanvas
                      gunId={currentGun.id}
                      stars={state.gunStars?.[currentGun.id] || 0}
                      forgeLv={state.forgedGuns?.[currentGun.id] || 0}
                      skinId={state.equippedGunSkins?.[currentGun.id] || 'default'}
                      scale={3.0}
                      width={112}
                      height={112}
                    />
                  </div>
                  <div className="flex-1 text-center sm:text-left">
                    <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                      <h3 className="font-arcade text-base sm:text-lg font-bold text-white">
                        {currentGun.name}
                      </h3>
                      <span className={`text-[11px] font-bold ${isGunUnlocked(currentGun.id) ? 'text-[#8ce99a]' : 'text-[#ff8787]'}`}>
                        · {isGunUnlocked(currentGun.id) ? 'ĐÃ SỞ HỮU' : 'CHƯA MỞ'}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-[#38bdf8] mt-0.5">
                      {currentGunCodex.category} · Cỡ đạn: {currentGunCodex.caliber}
                    </div>
                    <div className="text-[11px] text-[#b7c7b9] mt-1">
                      Nhà sản xuất: {currentGunCodex.manufacturer}
                    </div>
                  </div>
                </div>

                {/* Lore */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#ffd43b]">
                    <BookOpen className="w-4 h-4 text-[#ffd43b]" />
                    <span>LỊCH SỬ CHẾ TÁC &amp; CÔNG NGHỆ NÒNG</span>
                  </div>
                  <div className="p-3 rounded-lg bg-[#151a1d] border border-white/10 text-xs text-[#dce8dc] leading-relaxed italic">
                    "{currentGunCodex.lore}"
                  </div>
                </div>

                {/* Combat Stats Grid */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#22d3ee]">
                    <TrendingUp className="w-4 h-4 text-[#22d3ee]" />
                    <span>THÔNG SỐ HỎA LỰC CHI TIẾT</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <div className="p-2.5 rounded-lg bg-[#151a1d] border border-white/10">
                      <div className="text-[10px] text-white/50">Sát Thương / Viên</div>
                      <div className="text-xs font-mono-num font-bold text-[#ff6b6b] mt-0.5">
                        {currentGunCodex.stats.damagePerBullet}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#151a1d] border border-white/10">
                      <div className="text-[10px] text-white/50">Tốc Độ Xả Đạn</div>
                      <div className="text-xs font-mono-num font-bold text-[#ffd43b] mt-0.5">
                        {currentGunCodex.stats.fireRate}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#151a1d] border border-white/10">
                      <div className="text-[10px] text-white/50">Đánh Giá DPS</div>
                      <div className="text-xs font-mono-num font-bold text-[#51cf66] mt-0.5">
                        Cấp {currentGunCodex.stats.dpsGrade}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#151a1d] border border-white/10">
                      <div className="text-[10px] text-white/50">Tầm Bắn</div>
                      <div className="text-xs font-mono-num font-bold text-[#74c0fc] mt-0.5">
                        {currentGunCodex.stats.range}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#151a1d] border border-white/10">
                      <div className="text-[10px] text-white/50">Độ Tản Đạn</div>
                      <div className="text-xs font-mono-num font-bold text-[#a855f7] mt-0.5">
                        {currentGunCodex.stats.spread}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#151a1d] border border-white/10">
                      <div className="text-[10px] text-white/50">Khả Năng Xuyên</div>
                      <div className="text-xs font-mono-num font-bold text-[#ffa94d] mt-0.5">
                        {currentGunCodex.stats.pierce}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Special Trait */}
                <div className="p-3 rounded-lg bg-[#10222a] border border-[#22d3ee]/30 space-y-1 text-xs">
                  <div className="font-bold text-[#38bdf8] flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5" />
                    <span>Đặc tính đạn: {currentGunCodex.specialTrait}</span>
                  </div>
                  <div className="text-white/80">
                    Kỹ năng chủ động: <strong>{currentGun.activeSkill.name}</strong> — {currentGun.activeSkill.summary}
                  </div>
                </div>

                {/* Drop Rates & Acquisition Methods */}
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-[#ffd43b]">
                    TỶ LỆ RƠI &amp; PHƯƠNG THỨC MỞ KHÓA
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className="p-2.5 rounded-lg bg-[#151a1d] border border-white/10">
                      <div className="text-[10px] text-white/50">Cửa Hàng Vàng</div>
                      <div className="text-xs font-mono-num font-bold text-[#ffd43b] mt-0.5">
                        {currentGunCodex.dropRates.shopCost}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#151a1d] border border-white/10">
                      <div className="text-[10px] text-white/50">Gacha Kim Cương</div>
                      <div className="text-xs font-mono-num font-bold text-[#22d3ee] mt-0.5">
                        {currentGunCodex.dropRates.diamondGachaRate}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#151a1d] border border-white/10">
                      <div className="text-[10px] text-white/50">Rương Rêu Phong</div>
                      <div className="text-xs font-mono-num font-bold text-[#8ce99a] mt-0.5">
                        {currentGunCodex.dropRates.mossyChestRate}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#151a1d] border border-white/10">
                      <div className="text-[10px] text-white/50">Rương Thần Boss</div>
                      <div className="text-xs font-mono-num font-bold text-[#f06595] mt-0.5">
                        {currentGunCodex.dropRates.bossChestRate}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* VEHICLES VIEW */}
            {activeTab === 'vehicles' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-center gap-4 bg-gradient-to-r from-[#122419] to-[#0a150e] p-3.5 rounded-xl border border-[#51cf66]/30">
                  <div className="w-28 h-28 rounded-xl bg-black/70 border border-[#51cf66]/40 flex items-center justify-center shrink-0 shadow-[0_0_24px_rgba(81,207,102,0.2)]">
                    <VehiclePreviewCanvas
                      vehicleId={currentVehicle.id}
                      stars={state.vehicleStars?.[currentVehicle.id] || 0}
                      forgeLv={state.forgedVehicles?.[currentVehicle.id] || 0}
                      skinId={state.equippedVehicleSkins?.[currentVehicle.id] || 'default'}
                      scale={2.6}
                      dir="right"
                      width={112}
                      height={112}
                    />
                  </div>
                  <div className="flex-1 text-center sm:text-left">
                    <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                      <h3 className="font-arcade text-base sm:text-lg font-bold text-white">
                        {currentVehicle.name}
                      </h3>
                      <span className={`text-[11px] font-bold ${isVehicleUnlocked(currentVehicle.id) ? 'text-[#8ce99a]' : 'text-[#ff8787]'}`}>
                        · {isVehicleUnlocked(currentVehicle.id) ? 'ĐÃ SỞ HỮU' : 'CHƯA MỞ'}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-[#69db7c] mt-0.5">
                      {currentVehicleCodex.category} · {currentVehicleCodex.engineSpecs}
                    </div>
                    <div className="text-[11px] text-[#b7c7b9] mt-1">
                      Xưởng chế tạo: {currentVehicleCodex.manufacturer}
                    </div>
                  </div>
                </div>

                {/* Lore */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#ffd43b]">
                    <BookOpen className="w-4 h-4 text-[#ffd43b]" />
                    <span>LỊCH SỬ THIẾT KẾ &amp; VỎ GIÁP CHIẾN XA</span>
                  </div>
                  <div className="p-3 rounded-lg bg-[#151a1d] border border-white/10 text-xs text-[#dce8dc] leading-relaxed italic">
                    "{currentVehicleCodex.lore}"
                  </div>
                </div>

                {/* Vehicle Stats */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#51cf66]">
                    <TrendingUp className="w-4 h-4 text-[#51cf66]" />
                    <span>CHỈ SỐ BỌC THÉP &amp; LỰC HÚC</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="p-2.5 rounded-lg bg-[#151a1d] border border-white/10">
                      <div className="text-[10px] text-white/50">Giảm Sát Thương</div>
                      <div className="text-xs font-mono-num font-bold text-[#51cf66] mt-0.5">
                        {currentVehicleCodex.stats.armorReduction}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#151a1d] border border-white/10">
                      <div className="text-[10px] text-white/50">Sát Thương Húc Quái</div>
                      <div className="text-xs font-mono-num font-bold text-[#ff6b6b] mt-0.5">
                        {currentVehicleCodex.stats.ramDamage}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#151a1d] border border-white/10">
                      <div className="text-[10px] text-white/50">Tốc Độ Tối Đa</div>
                      <div className="text-xs font-mono-num font-bold text-[#ffd43b] mt-0.5">
                        {currentVehicleCodex.stats.topSpeed}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#151a1d] border border-white/10">
                      <div className="text-[10px] text-white/50">Độ Bền Vỏ Xe</div>
                      <div className="text-xs font-mono-num font-bold text-[#74c0fc] mt-0.5">
                        Hạng {currentVehicleCodex.stats.durabilityGrade}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Special Ability */}
                <div className="p-3 rounded-lg bg-[#142319] border border-[#51cf66]/30 space-y-1 text-xs">
                  <div className="font-bold text-[#8ce99a] flex items-center justify-between">
                    <span>Tuyệt Chiêu Chiến Xa: {currentVehicleCodex.specialSkillName}</span>
                    <span className="text-[10px] text-white/60">Phím: Space / Nhấn icon</span>
                  </div>
                  <div className="text-white/80 leading-relaxed">
                    {currentVehicleCodex.specialSkillDesc}
                  </div>
                </div>

                {/* Drop Rates & Evolution */}
                <div className="p-3 rounded-lg bg-[#1a1e22] border border-white/10 space-y-1 text-xs">
                  <div className="font-bold text-[#ffd43b]">Phương Thức Mở Khóa:</div>
                  <div className="text-white/80">{currentVehicleCodex.dropRates.unlockMethod}</div>
                  <div className="text-[#a6b8a8] mt-1 pt-1 border-t border-white/5">
                    <strong>Nâng Cấp Sao:</strong> {currentVehicleCodex.dropRates.evolutionStars}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
