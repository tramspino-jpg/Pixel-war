import React, { useCallback, useEffect, useRef, useState } from 'react';
import { HudSparkles } from './HudSparkles';
import { BarChart3, Camera, Compass, Crosshair, Diamond, Flame, Gamepad2, Hammer, KeyRound, Maximize2, MoreVertical, Music, Pause, PauseCircle, Play, PlayCircle, RefreshCw, RotateCcw, Settings, Shield, Skull, Sparkles, Swords, Volume2, VolumeX, X, Zap, ZoomIn, ZoomOut } from 'lucide-react';
import {
  getAwakenedCompletionForCandidate,
  getAwakenedPartnerHintForCandidate,
  getBiomeById,
  getDifficultyById,
  getEquippedGunStats,
  getEquippedVehicleStats,
  getHeroById,
  getHeroLuckBonus,
  getPetFormationMeta,
  GUNS,
  HEROES,
  SKILL_STAR_TIERS,
  VEHICLES,
} from '../data/gameData';
import { getTitleById } from '../data/progressionData';
import {
  applyShrineChoice,
  applySkillUpgrade,
  createGameSession,
  cycleWeaponMode,
  DEFAULT_GAME_VIEW_SETTINGS,
  EngineCallbacks,
  fuseAnyTwoToAwakenedWeapon,
  getHudSnapshot,
  InputState,
  pickupOrEatCorpse,
  renderGameSession,
  setWeaponMode,
  stepGame,
  swapInGameGun,
  swapInGameHero,
  swapInGameVehicle,
  throwCarriedCorpse,
  toggleCameraViewMode,
  toggleCeaseFire,
  toggleTankHatch,
  triggerDash,
  triggerGunActiveSkill,
  triggerHeroSecondUltimate,
  triggerHeroTransform,
  triggerHeroUltimate,
  triggerSkinSkill,
  triggerSkyBeamPillar,
  triggerSkyFireballRain,
  triggerSkyLightningStorm,
  triggerSkullArmySummon,
  triggerSpecialtySkill,
  triggerTankActiveSkill,
  triggerUltraSpecialSkill,
  triggerAttackPotionWave,
  triggerComboFinisher,
  triggerVehicleSpecial,
  cyclePetFormation,
  triggerPetActiveSkill,
} from '../engine/gameEngine';
import { BossArmorId, GameMode, GameSession, GameViewSettings, GraphicsQualityPreset, GunId, HeroId, HudSnapshot, PersistentState, RunMatchSummary, ShrineOfferState, SkillOffer, VehicleArmorPlateSlot, VehicleId } from '../types/game';

const VIEW_SETTINGS_STORAGE_KEY = 'lob_view_settings_v2';

function detectAutoCompactMobile(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 900 || !!window.matchMedia?.('(pointer: coarse)').matches;
}

function getDefaultCameraZoom(isMobile: boolean): number {
  return isMobile ? 0.76 : DEFAULT_GAME_VIEW_SETTINGS.cameraZoom;
}

function loadGameViewSettings(): GameViewSettings {
  const autoCompact = detectAutoCompactMobile();
  const defaultZoom = getDefaultCameraZoom(autoCompact);
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(VIEW_SETTINGS_STORAGE_KEY) : null;
    if (!raw) return { ...DEFAULT_GAME_VIEW_SETTINGS, cameraZoom: defaultZoom, compactMobileHud: autoCompact };
    const parsed = JSON.parse(raw) as Partial<GameViewSettings>;
    const gq: GraphicsQualityPreset =
      parsed.graphicsQuality === 'high' || parsed.graphicsQuality === 'balanced' || parsed.graphicsQuality === 'smooth'
        ? parsed.graphicsQuality
        : DEFAULT_GAME_VIEW_SETTINGS.graphicsQuality;
    return {
      cameraZoom:
        typeof parsed.cameraZoom === 'number' && Number.isFinite(parsed.cameraZoom)
          ? Math.max(0.52, Math.min(1.8, parsed.cameraZoom))
          : defaultZoom,
      heroScale:
        typeof parsed.heroScale === 'number' && Number.isFinite(parsed.heroScale)
          ? Math.max(1.0, Math.min(1.6, parsed.heroScale))
          : DEFAULT_GAME_VIEW_SETTINGS.heroScale,
      showFps: typeof parsed.showFps === 'boolean' ? parsed.showFps : DEFAULT_GAME_VIEW_SETTINGS.showFps,
      dynamicFogEnabled:
        typeof parsed.dynamicFogEnabled === 'boolean'
          ? parsed.dynamicFogEnabled
          : DEFAULT_GAME_VIEW_SETTINGS.dynamicFogEnabled,
      fogIntensity:
        typeof parsed.fogIntensity === 'number' && Number.isFinite(parsed.fogIntensity)
          ? Math.max(0, Math.min(1, parsed.fogIntensity))
          : DEFAULT_GAME_VIEW_SETTINGS.fogIntensity,
      skyCycleEnabled:
        typeof parsed.skyCycleEnabled === 'boolean'
          ? parsed.skyCycleEnabled
          : DEFAULT_GAME_VIEW_SETTINGS.skyCycleEnabled,
      screenShakeEnabled:
        typeof parsed.screenShakeEnabled === 'boolean'
          ? parsed.screenShakeEnabled
          : DEFAULT_GAME_VIEW_SETTINGS.screenShakeEnabled,
      showDamageNumbers:
        typeof parsed.showDamageNumbers === 'boolean'
          ? parsed.showDamageNumbers
          : DEFAULT_GAME_VIEW_SETTINGS.showDamageNumbers,
      showBossTelegraphs:
        typeof parsed.showBossTelegraphs === 'boolean'
          ? parsed.showBossTelegraphs
          : DEFAULT_GAME_VIEW_SETTINGS.showBossTelegraphs,
      graphicsQuality: gq,
      compactMobileHud: typeof parsed.compactMobileHud === 'boolean' ? parsed.compactMobileHud : autoCompact,
    };
  } catch {
    return { ...DEFAULT_GAME_VIEW_SETTINGS, compactMobileHud: autoCompact };
  }
}
import { audioEngine } from '../utils/audio';
import { MossyChestModal, MossyInGameReward } from './MossyChestModal';
import { PixelFireworksOverlay } from './PixelFireworksOverlay';
import { SkillSimulatorCanvas } from './SpritePreview';

const ActiveSkillsStrip = React.memo(
  ({ skills }: { skills: HudSnapshot['activeSkills'] }) => {
    if (skills.length === 0) return null;
    return (
      <div className="flex flex-wrap items-center gap-1">
        {skills.map((sk) => {
          const stMeta = SKILL_STAR_TIERS[sk.starTier] || SKILL_STAR_TIERS[1];
          return (
            <span
              key={sk.id}
              title={`${sk.name} (${sk.starTier}★)`}
              className="px-1.5 py-0.5 text-[9.5px] font-bold text-[#111412] rounded border"
              style={{
                backgroundColor: sk.color,
                borderColor: stMeta.borderColor,
              }}
            >
              {sk.starTier}★ {sk.exclusive ? sk.name : sk.tag} Lv.{sk.lv}
            </span>
          );
        })}
      </div>
    );
  },
  (prev, next) => {
    const a = prev.skills;
    const b = next.skills;
    if (a === b) return true;
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (a[i].id !== b[i].id || a[i].lv !== b[i].lv || a[i].starTier !== b[i].starTier) {
        return false;
      }
    }
    return true;
  }
);
ActiveSkillsStrip.displayName = 'ActiveSkillsStrip';

interface HeroHudTheme {
  tag: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  crestIcon: string;
  plaqueClass: string;
  cornerStyle: string;
  hpFill: string;
  expBorder: string;
  expFill: string;
  accentColor: string;
  levelCrestBorder: string;
  levelCrestBg: string;
  ornamentTitle: string;
}

const HERO_HUD_THEMES: Record<HeroId, HeroHudTheme> = {
  warrior: {
    tag: 'CHIẾN BINH GIÁP THÉP · 0 XU',
    badgeBg: 'bg-[#2b3035]',
    badgeBorder: 'border-[#ced4da]/70',
    badgeText: 'text-[#e9ecef]',
    crestIcon: '⚔️',
    plaqueClass: 'hero-hud-warrior',
    cornerStyle: 'border-[#ced4da]',
    hpFill: 'from-[#7f1d1d] via-[#b91c1c] to-[#ef4444]',
    expBorder: 'border-[#ced4da]/50',
    expFill: 'from-[#495057] via-[#868e96] to-[#dee2e6]',
    accentColor: '#ced4da',
    levelCrestBorder: 'border-[#ced4da]',
    levelCrestBg: 'bg-gradient-to-br from-[#495057] via-[#343a40] to-[#212529]',
    ornamentTitle: 'Giáp Thép Đúc Nặng & Đinh Tán Rèn',
  },
  wizard: {
    tag: 'CỔ ĐẠI PHÁP SƯ · 0 XU',
    badgeBg: 'bg-[#2b1947]',
    badgeBorder: 'border-[#9775fa]/70',
    badgeText: 'text-[#e599f7]',
    crestIcon: '🔮',
    plaqueClass: 'hero-hud-wizard',
    cornerStyle: 'border-[#b197fc]',
    hpFill: 'from-[#3b0764] via-[#7e22ce] via-[#a855f7] to-[#22d3ee]',
    expBorder: 'border-[#9775fa]/60',
    expFill: 'from-[#5f3dc4] via-[#7950f2] to-[#da77f2]',
    accentColor: '#da77f2',
    levelCrestBorder: 'border-[#d0bfff]',
    levelCrestBg: 'bg-gradient-to-br from-[#5f3dc4] via-[#3c1e91] to-[#1e1035]',
    ornamentTitle: 'Cổ Tự Huyền Bí & Pha Lê Hư Vô Tím Lam',
  },
  ranger: {
    tag: 'THỐNG SOÁI CUNG THỦ · 48K XU',
    badgeBg: 'bg-[#0f2e1a]',
    badgeBorder: 'border-[#40c057]/70',
    badgeText: 'text-[#8ce99a]',
    crestIcon: '🏹',
    plaqueClass: 'hero-hud-ranger',
    cornerStyle: 'border-[#69db7c]',
    hpFill: 'from-[#064e3b] via-[#059669] via-[#10b981] to-[#34d399]',
    expBorder: 'border-[#51cf66]/60',
    expFill: 'from-[#2b8a3e] via-[#37b24d] to-[#b2f2bb]',
    accentColor: '#69db7c',
    levelCrestBorder: 'border-[#8ce99a]',
    levelCrestBg: 'bg-gradient-to-br from-[#2b8a3e] via-[#1e5e22] to-[#0d280f]',
    ornamentTitle: 'Dây Leo Rừng Sâu & Lá Ngọc Lục Bảo Tiên Tộc',
  },
  thief: {
    tag: 'ẢNH TƯỚNG BÓNG ĐÊM · 68K XU',
    badgeBg: 'bg-[#2b1035]',
    badgeBorder: 'border-[#da77f2]/70',
    badgeText: 'text-[#f783ac]',
    crestIcon: '🗡️',
    plaqueClass: 'hero-hud-thief',
    cornerStyle: 'border-[#f06595]',
    hpFill: 'from-[#180828] via-[#701a75] via-[#c026d3] to-[#f472b6]',
    expBorder: 'border-[#da77f2]/60',
    expFill: 'from-[#862e9c] via-[#be4bdb] to-[#fcc2d7]',
    accentColor: '#f783ac',
    levelCrestBorder: 'border-[#f783ac]',
    levelCrestBg: 'bg-gradient-to-br from-[#862e9c] via-[#4a154b] to-[#1c081e]',
    ornamentTitle: 'Song Dao Phi Tiêu Kunai & Khói Bóng Đêm',
  },
  paladin: {
    tag: 'THÁNH HIỆP SĨ HOÀNG KIM · 120K XU',
    badgeBg: 'bg-[#3d2806]',
    badgeBorder: 'border-[#fcc419]/80',
    badgeText: 'text-[#ffe066]',
    crestIcon: '🛡️',
    plaqueClass: 'hero-hud-paladin',
    cornerStyle: 'border-[#ffd43b]',
    hpFill: 'from-[#7f1d1d] via-[#d97706] via-[#f59e0b] to-[#fef08a]',
    expBorder: 'border-[#fcc419]/70',
    expFill: 'from-[#b45309] via-[#f59e0b] to-[#fff3bf]',
    accentColor: '#ffd43b',
    levelCrestBorder: 'border-[#fff3bf]',
    levelCrestBg: 'bg-gradient-to-br from-[#fcc419] via-[#f08c00] to-[#7a3b00]',
    ornamentTitle: 'Thánh Điện Gothic 24K & Ánh Dương Phán Quyết',
  },
  celestial_god: {
    tag: 'THẦN VƯƠNG THIÊN GIỚI · 380K XU',
    badgeBg: 'bg-[#0c2438]',
    badgeBorder: 'border-[#38bdf8]',
    badgeText: 'text-[#7dd3fc]',
    crestIcon: '✨',
    plaqueClass: 'hero-hud-celestial_god',
    cornerStyle: 'border-[#7dd3fc]',
    hpFill: 'from-[#0369a1] via-[#0284c7] via-[#38bdf8] via-[#fef08a] to-[#ffffff]',
    expBorder: 'border-[#38bdf8]/80',
    expFill: 'from-[#0284c7] via-[#38bdf8] to-[#fef08a]',
    accentColor: '#38bdf8',
    levelCrestBorder: 'border-[#fef08a]',
    levelCrestBg: 'bg-gradient-to-br from-[#0284c7] via-[#0369a1] to-[#0f172a]',
    ornamentTitle: 'Cánh Thần Thánh Kim Cương & Vầng Thái Dương Tối Cao',
  },
  abyss_sovereign: {
    tag: 'CHÚA TỂ HẮC ÁM (2000 HP · TỐI THƯỢNG 950K)',
    badgeBg: 'bg-[#29050d]',
    badgeBorder: 'border-[#ff1e3c]',
    badgeText: 'text-[#ff4d6d]',
    crestIcon: '☠️',
    plaqueClass: 'hero-hud-abyss_sovereign',
    cornerStyle: 'border-[#ff1e3c]',
    hpFill: 'from-[#000000] via-[#450a0a] via-[#991b1b] via-[#ff1e3c] to-[#ffd43b]',
    expBorder: 'border-[#ff1e3c]/80',
    expFill: 'from-[#450a0a] via-[#b91c1c] via-[#ff1e3c] to-[#ff8787]',
    accentColor: '#ff1e3c',
    levelCrestBorder: 'border-[#ff1e3c]',
    levelCrestBg: 'bg-gradient-to-br from-[#450a0a] via-[#1f050b] to-[#030104]',
    ornamentTitle: 'Sừng Quỷ Hắc Diện Thạch, Đầu Lâu Gào Thét & Dung Nham Địa Ngục',
  },
  eclipse_valkyrie: {
    tag: 'CHIẾN THẦN NHẬT THỰC · 650K XU',
    badgeBg: 'bg-[#221238]',
    badgeBorder: 'border-[#c084fc]',
    badgeText: 'text-[#ffe066]',
    crestIcon: '🌓',
    plaqueClass: 'hero-hud-eclipse_valkyrie',
    cornerStyle: 'border-[#c084fc]',
    hpFill: 'from-[#4c1d95] via-[#a855f7] via-[#f59f00] to-[#ffe066]',
    expBorder: 'border-[#c084fc]/80',
    expFill: 'from-[#7e22ce] via-[#c084fc] to-[#ffd43b]',
    accentColor: '#ffd43b',
    levelCrestBorder: 'border-[#ffd43b]',
    levelCrestBg: 'bg-gradient-to-br from-[#5f3dc4] via-[#4c1d95] to-[#1e1035]',
    ornamentTitle: 'Song Dực Nhật Thực · Thái Dương Hoàng Kim & Nguyệt Thực Hư Vô',
  },
};

interface GameViewProps {
  persistState: PersistentState;
  gameMode?: GameMode;
  onUpdateState: (updater: (prev: PersistentState) => PersistentState) => void;
  onFinishRun: (
    runCoins: number,
    elapsedSec: number,
    kills: number,
    runSkulls?: number,
    runArmorFragments?: number,
    lootedArmors?: BossArmorId[],
    runDiamonds?: number,
    runGachaKeys?: number,
    runDefeatedBosses?: Record<string, number>,
    lootedVehiclePlates?: VehicleArmorPlateSlot[],
    runSummary?: Omit<RunMatchSummary, 'createdAtMs'>,
    runDarkSteel?: number,
    bossRushCleared?: boolean
  ) => void;
  onExitLobby: (
    runCoins: number,
    elapsedSec: number,
    kills: number,
    runSkulls?: number,
    runArmorFragments?: number,
    lootedArmors?: BossArmorId[],
    runDiamonds?: number,
    runGachaKeys?: number,
    runDefeatedBosses?: Record<string, number>,
    lootedVehiclePlates?: VehicleArmorPlateSlot[],
    runSummary?: Omit<RunMatchSummary, 'createdAtMs'>,
    runDarkSteel?: number
  ) => void;
  onToggleFullscreen: () => void;
  onToggleSound: () => void;
}

export const GameView: React.FC<GameViewProps> = ({
  persistState,
  gameMode = 'survival',
  onUpdateState,
  onFinishRun,
  onExitLobby,
  onToggleFullscreen,
  onToggleSound,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const joystickRef = useRef<HTMLDivElement | null>(null);

  const sessionRef = useRef<GameSession | null>(null);
  const persistRef = useRef<PersistentState>(persistState);
  persistRef.current = persistState;

  const inputRef = useRef<InputState>({
    keys: {},
    moveVec: { x: 0, y: 0, active: false },
    aim: { active: false, worldX: 0, worldY: 0, screenX: 0, screenY: 0 },
  });

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [levelUpState, setLevelUpState] = useState<{ level: number; choices: SkillOffer[]; isGodChest?: boolean } | null>(null);
  const [previewOfferIdx, setPreviewOfferIdx] = useState(0);
  const [mossyChestOpen, setMossyChestOpen] = useState(false);
  const [shrineOffer, setShrineOffer] = useState<ShrineOfferState | null>(null);
  const [endModal, setEndModal] = useState<'paused' | 'gameover' | null>(null);
  const [bossTrailPct, setBossTrailPct] = useState(100);
  const [masterVol, setMasterVol] = useState(() => Math.round(audioEngine.getMasterVolume() * 100));
  const [sfxVol, setSfxVol] = useState(() => Math.round(audioEngine.getSfxVolume() * 100));
  const [bgmVol, setBgmVol] = useState(() => Math.round(audioEngine.getBgmVolume() * 100));
  const [gunshotsVol, setGunshotsVol] = useState(() => Math.round(audioEngine.getGunshotsVolume() * 100));
  const [uiVol, setUiVol] = useState(() => Math.round(audioEngine.getUiVolume() * 100));
  const [showJoystick, setShowJoystick] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  });
  const [joystickDragging, setJoystickDragging] = useState(false);
  const [quickSwapTab, setQuickSwapTab] = useState<'gun' | 'vehicle' | 'hero' | null>(null);
  const [viewSettings, setViewSettings] = useState<GameViewSettings>(() => loadGameViewSettings());
  const viewSettingsRef = useRef<GameViewSettings>(viewSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [utilityMenuOpen, setUtilityMenuOpen] = useState(false);
  const [quickWheelOpen, setQuickWheelOpen] = useState(false);
  const [fusionForgeOpen, setFusionForgeOpen] = useState(false);
  const [selectedCoreIds, setSelectedCoreIds] = useState<string[]>([]);
  const [bossRushIntro, setBossRushIntro] = useState<'3' | '2' | '1' | 'FIGHT' | null>(null);
  const [bossRushVictoryCine, setBossRushVictoryCine] = useState(false);
  const bossRushTimersRef = useRef<number[]>([]);
  const bossRushVictoryShakeRef = useRef<HTMLDivElement | null>(null);
  const victoryShakeRef = useRef<HTMLDivElement | null>(null);
  const touchGuideRef = useRef<HTMLDivElement | null>(null);
  const touchGuideKnobRef = useRef<HTMLDivElement | null>(null);
  const [fpsDisplay, setFpsDisplay] = useState(60);
  const recordedRunRef = useRef(false);

  const clearBossRushTimers = useCallback(() => {
    bossRushTimersRef.current.forEach((id) => window.clearTimeout(id));
    bossRushTimersRef.current = [];
  }, []);

  const dismissBossRushIntro = useCallback(() => {
    clearBossRushTimers();
    setBossRushIntro(null);
    const sess = sessionRef.current;
    if (sess && !sess.gameOver && !sess.choosingSkill && !fusionForgeOpen && !settingsOpen && endModal !== 'paused') {
      sess.paused = false;
    }
  }, [clearBossRushTimers, endModal, fusionForgeOpen, settingsOpen]);

  const startBossRushIntro = useCallback(() => {
    clearBossRushTimers();
    setBossRushIntro('3');
    const sess = sessionRef.current;
    if (sess) sess.paused = true;
    audioEngine.bossSignatureSpawn('demon_king');
    bossRushTimersRef.current.push(
      window.setTimeout(() => {
        setBossRushIntro('2');
        audioEngine.uiClick();
      }, 650),
      window.setTimeout(() => {
        setBossRushIntro('1');
        audioEngine.uiClick();
      }, 1300),
      window.setTimeout(() => {
        setBossRushIntro('FIGHT');
        audioEngine.heavyTierSkill(9);
      }, 1950),
      window.setTimeout(() => {
        setBossRushIntro(null);
        const s = sessionRef.current;
        if (s && !s.gameOver && !s.choosingSkill) s.paused = false;
      }, 2750)
    );
  }, [clearBossRushTimers]);

  const openFusionForge = useCallback(() => {
    const sess = sessionRef.current;
    if (!sess || sess.gameOver || sess.choosingSkill || sess.dyingTimer > 0) return;
    sess.paused = true;
    setSelectedCoreIds([]);
    setQuickWheelOpen(false);
    setFusionForgeOpen(true);
    audioEngine.uiClick();
  }, []);

  const closeFusionForge = useCallback(() => {
    setFusionForgeOpen(false);
    setSelectedCoreIds([]);
    const sess = sessionRef.current;
    if (sess && !sess.gameOver && !sess.choosingSkill && !endModal && !bossRushIntro) {
      sess.paused = false;
    }
  }, [bossRushIntro, endModal]);

  const toggleFusionCore = useCallback((id: string) => {
    setSelectedCoreIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
    audioEngine.uiClick();
  }, []);

  const handleConfirmFusion = useCallback(() => {
    const sess = sessionRef.current;
    if (!sess || selectedCoreIds.length !== 2) return;
    const [a, b] = selectedCoreIds;
    const created = fuseAnyTwoToAwakenedWeapon(sess, persistRef.current, a, b, callbacksRef.current);
    if (created) {
      setSelectedCoreIds([]);
      setFusionForgeOpen(false);
      sess.paused = false;
      setHud(getHudSnapshot(sess, persistRef.current, inputRef.current));
    }
  }, [selectedCoreIds]);

  useEffect(() => {
    return () => {
      clearBossRushTimers();
    };
  }, [clearBossRushTimers]);

  const buildRunSummary = useCallback((sess: GameSession): Omit<RunMatchSummary, 'createdAtMs'> => {
    const entries = Object.values(sess.damageStats || {}).filter((d) => d.totalDmg > 0);
    entries.sort((a, b) => b.totalDmg - a.totalDmg);
    const totalDmg = entries.reduce((acc, r) => acc + r.totalDmg, 0);
    const dur = Math.max(1, sess.elapsed);
    return {
      heroId: sess.heroId,
      biomeId: sess.biomeId,
      mode: sess.gameMode || 'survival',
      difficulty: sess.difficulty,
      wave: Math.max(1, sess.wave),
      elapsedSec: Math.round(sess.elapsed),
      kills: sess.kills,
      bossKills: sess.bossKills,
      totalDmg: Math.round(totalDmg),
      overallDps: Math.round(totalDmg / dur),
      topWeaponLabel: entries[0]?.label || 'Vũ khí chính',
      perfectDodges: sess.perfectDodgeCount || 0,
      towerFloor: sess.gameMode === 'endless_tower' ? Math.max(1, sess.towerFloor || 1) : 0,
      titleLabel: getTitleById(persistRef.current.equippedTitleId)?.label || '',
    };
  }, []);

  const updateViewSettings = useCallback((patch: Partial<GameViewSettings>) => {
    setViewSettings((prev) => {
      const next: GameViewSettings = { ...prev, ...patch };
      viewSettingsRef.current = next;
      try {
        window.localStorage.setItem(VIEW_SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const adjustZoom = useCallback(
    (delta: number) => {
      setViewSettings((prev) => {
        const nextZoom = Math.round(Math.max(0.52, Math.min(1.8, prev.cameraZoom + delta)) * 100) / 100;
        const next = { ...prev, cameraZoom: nextZoom };
        viewSettingsRef.current = next;
        try {
          window.localStorage.setItem(VIEW_SETTINGS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );

  useEffect(() => {
    viewSettingsRef.current = viewSettings;
  }, [viewSettings]);

  const lastBossSigRef = useRef<string>('');
  const lastBgmModeRef = useRef<'normal' | 'boss' | 'phase2'>('normal');
  const levelUpOpenedAtRef = useRef<number>(0);
  const joystickTouchIdRef = useRef<number | null>(null);

  const heroCfg = getHeroById(persistState.selectedHeroId);
  const vehStats = getEquippedVehicleStats(persistState);
  const gunStats = getEquippedGunStats(persistState);

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2200);
  }, []);

  const callbacksRef = useRef<EngineCallbacks>({
    onToast: showToast,
    onOpenLevelUp: (level, choices, isGodChest) => {
      levelUpOpenedAtRef.current = performance.now();
      setPreviewOfferIdx(0);
      setLevelUpState({ level, choices, isGodChest });
    },
    onOpenMossyChest: () => {
      setMossyChestOpen(true);
    },
    onOpenShrine: (offer) => {
      setShrineOffer(offer);
    },
    onGameOver: (finalCoins, finalSkulls, finalDiamonds, finalGachaKeys) => {
      audioEngine.setBgmMode('normal');
      lastBgmModeRef.current = 'normal';
      audioEngine.stopBgm();
      const sess = sessionRef.current;
      if (sess && !recordedRunRef.current) {
        recordedRunRef.current = true;
        onFinishRun(
          finalCoins,
          sess.elapsed,
          sess.kills,
          finalSkulls ?? sess.runSkulls,
          sess.runArmorFragments,
          sess.lootedArmors,
          finalDiamonds ?? sess.runDiamonds,
          finalGachaKeys ?? sess.runGachaKeys,
          sess.defeatedBosses,
          sess.lootedVehiclePlates,
          buildRunSummary(sess),
          sess.runDarkSteel || 0,
          !!sess.bossRushVictory
        );
      }
      if (sess?.bossRushVictory) {
        setBossRushVictoryCine(true);
        audioEngine.heavyTierSkill(10);
        audioEngine.bossSpawn();
        clearBossRushTimers();
        bossRushTimersRef.current.push(
          window.setTimeout(() => {
            setBossRushVictoryCine(false);
            setEndModal('gameover');
          }, 5600)
        );
      } else {
        setEndModal('gameover');
      }
    },
  });

  const initSession = useCallback(() => {
    clearBossRushTimers();
    setBossRushVictoryCine(false);
    setFusionForgeOpen(false);
    setSelectedCoreIds([]);
    inputRef.current.keys = {};
    inputRef.current.moveVec = { x: 0, y: 0, active: false };
    joystickTouchIdRef.current = null;
    setJoystickDragging(false);
    recordedRunRef.current = false;
    setUtilityMenuOpen(false);
    setQuickWheelOpen(false);
    audioEngine.setBgmMode('normal');
    lastBgmModeRef.current = 'normal';
    const sess = createGameSession(persistRef.current, persistRef.current.selectedHeroId, gameMode);
    sessionRef.current = sess;
    setLevelUpState(null);
    setShrineOffer(null);
    setEndModal(null);
    setHud(getHudSnapshot(sess, persistRef.current, inputRef.current));
    if (persistRef.current.soundEnabled) {
      audioEngine.startBgm();
    }
    if (gameMode === 'boss_rush') {
      startBossRushIntro();
    } else {
      setBossRushIntro(null);
    }
  }, [clearBossRushTimers, gameMode, startBossRushIntro]);

  const handleSelectLevelSkill = useCallback((offer: SkillOffer, bypassGuard = false) => {
    if (!bypassGuard && performance.now() - levelUpOpenedAtRef.current < 320) return;
    const sess = sessionRef.current;
    if (!sess) return;
    applySkillUpgrade(sess, offer.skill.id, callbacksRef.current, offer.starTier, offer.perk);
    sess.choosingSkill = false;
    setLevelUpState(null);
    setHud(getHudSnapshot(sess, persistRef.current, inputRef.current));
  }, []);

  // Sync combat BGM with sound setting & modal state
  useEffect(() => {
    if (persistState.soundEnabled && endModal === null) {
      audioEngine.startBgm();
    } else {
      audioEngine.stopBgm();
    }
    return () => {
      audioEngine.stopBgm();
    };
  }, [persistState.soundEnabled, endModal]);

  // Smooth delayed damage trail for Boss Health Bar
  useEffect(() => {
    if (!hud?.activeBoss) {
      lastBossSigRef.current = '';
      setBossTrailPct(100);
      return;
    }
    const sig = `${hud.activeBoss.name}:${hud.activeBoss.bossLife || 1}:${hud.activeBoss.maxHp}`;
    const pct = Math.max(0, Math.min(100, (hud.activeBoss.hp / Math.max(1, hud.activeBoss.maxHp)) * 100));
    if (lastBossSigRef.current !== sig) {
      lastBossSigRef.current = sig;
      setBossTrailPct(pct);
      return;
    }
    if (pct > bossTrailPct) {
      setBossTrailPct(pct);
      return;
    }
    const timer = window.setTimeout(() => setBossTrailPct(pct), 130);
    return () => window.clearTimeout(timer);
  }, [hud?.activeBoss?.name, hud?.activeBoss?.bossLife, hud?.activeBoss?.hp, hud?.activeBoss?.maxHp]);

  // Main animation loop & resize handler
  useEffect(() => {
    initSession();

    const resize = () => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;
      const rect = container.getBoundingClientRect();
      const qualityPref = viewSettingsRef.current.graphicsQuality || 'balanced';
      const isCompactViewport = window.innerWidth < 768;
      const dprCap = qualityPref === 'smooth' ? 1.25 : isCompactViewport ? 1.5 : 2;
      const dpr = Math.min(dprCap, window.devicePixelRatio || 1);
      const cssW = Math.max(320, Math.floor(rect.width));
      const cssH = Math.max(240, Math.floor(rect.height));
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();
    let hudTick = 0;
    let fpsFrames = 0;
    let fpsAccum = 0;

    const loop = (now: number) => {
      const rawDt = Math.max(0.001, (now - lastTime) / 1000);
      const dt = Math.min(0.05, rawDt);
      lastTime = now;
      fpsFrames += 1;
      fpsAccum += rawDt;
      if (fpsAccum >= 0.35) {
        setFpsDisplay(Math.min(240, Math.round(fpsFrames / fpsAccum)));
        fpsFrames = 0;
        fpsAccum = 0;
      }

      const canvas = canvasRef.current;
      const container = containerRef.current;
      const sess = sessionRef.current;

      if (canvas && container && sess) {
        const ctx = canvas.getContext('2d', { alpha: false });
        const rect = container.getBoundingClientRect();
        const qualityPref = viewSettingsRef.current.graphicsQuality || 'balanced';
        const isCompactViewport = window.innerWidth < 768;
        const dprCap = qualityPref === 'smooth' ? 1.25 : isCompactViewport ? 1.5 : 2;
        const dpr = Math.min(dprCap, window.devicePixelRatio || 1);
        const viewW = Math.max(320, Math.floor(rect.width));
        const viewH = Math.max(240, Math.floor(rect.height));
        const curZoom = Math.max(0.52, Math.min(1.8, viewSettingsRef.current.cameraZoom || 1.12));

        // Update world aim coordinates (true First-Person steering vs Top-Down cursor world coords)
        if (inputRef.current.aim.active) {
          if (sess.viewMode === 'character_pov') {
            const normX = Math.max(
              -1,
              Math.min(1, (inputRef.current.aim.screenX - rect.left - viewW / 2) / Math.max(1, viewW / 2))
            );
            if (Math.abs(normX) > 0.08 && !sess.paused && !sess.choosingSkill && !sess.gameOver && sess.dyingTimer <= 0) {
              sess.player.aimAngle += normX * 2.65 * dt;
            }
            inputRef.current.aim.worldX = sess.player.x + Math.cos(sess.player.aimAngle) * 260;
            inputRef.current.aim.worldY = sess.player.y + Math.sin(sess.player.aimAngle) * 260;
          } else {
            inputRef.current.aim.worldX =
              sess.player.x + (inputRef.current.aim.screenX - rect.left - viewW / 2) / curZoom;
            inputRef.current.aim.worldY =
              sess.player.y + (inputRef.current.aim.screenY - rect.top - viewH / 2) / curZoom;
          }
        }

        try {
          stepGame(sess, dt, viewW, viewH, persistRef.current, inputRef.current, callbacksRef.current);

          if (ctx) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.imageSmoothingEnabled = false;
            renderGameSession(ctx, sess, viewW, viewH, persistRef.current, inputRef.current, viewSettingsRef.current);
          }
        } catch (combatErr) {
          console.error('Recovered from combat frame anomaly:', combatErr);
        }

        hudTick += dt;
        if (hudTick >= 0.095) {
          hudTick = 0;
          const snap = getHudSnapshot(sess, persistRef.current, inputRef.current);
          const nextMode: 'normal' | 'boss' | 'phase2' = snap.activeBoss
            ? snap.activeBoss.bossLife === 2
              ? 'phase2'
              : 'boss'
            : 'normal';
          if (lastBgmModeRef.current !== nextMode) {
            lastBgmModeRef.current = nextMode;
            audioEngine.setBgmMode(nextMode);
          }
          setHud(snap);
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      audioEngine.setBgmMode('normal');
      lastBgmModeRef.current = 'normal';
      audioEngine.stopBgm();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [initSession]);

  // Keyboard bindings (WASD, E, SPACE, R, Q, ESC, 1/2/3 for level up)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'arrowup' || key === 'arrowdown' || key === 'arrowleft' || key === 'arrowright') {
        e.preventDefault();
      }
      inputRef.current.keys[key] = true;

      if (
        persistRef.current.soundEnabled &&
        !sessionRef.current?.paused &&
        !sessionRef.current?.gameOver &&
        !(sessionRef.current && sessionRef.current.dyingTimer > 0)
      ) {
        audioEngine.startBgm();
      }

      const sess = sessionRef.current;
      if (!sess || mossyChestOpen) return;

      if (shrineOffer) {
        if (key === '1' && shrineOffer.options[0]) {
          applyShrineChoice(sess, persistRef.current, shrineOffer.options[0].id, callbacksRef.current);
          setShrineOffer(null);
          setHud(getHudSnapshot(sess, persistRef.current, inputRef.current));
        } else if (key === '2' && shrineOffer.options[1]) {
          applyShrineChoice(sess, persistRef.current, shrineOffer.options[1].id, callbacksRef.current);
          setShrineOffer(null);
          setHud(getHudSnapshot(sess, persistRef.current, inputRef.current));
        } else if (key === '3' && shrineOffer.options[2]) {
          applyShrineChoice(sess, persistRef.current, shrineOffer.options[2].id, callbacksRef.current);
          setShrineOffer(null);
          setHud(getHudSnapshot(sess, persistRef.current, inputRef.current));
        } else if (e.key === 'Escape') {
          applyShrineChoice(sess, persistRef.current, null, callbacksRef.current);
          setShrineOffer(null);
          setHud(getHudSnapshot(sess, persistRef.current, inputRef.current));
        }
        return;
      }

      if (sess.choosingSkill && levelUpState) {
        if (key === '1' && levelUpState.choices[0]) handleSelectLevelSkill(levelUpState.choices[0], true);
        if (key === '2' && levelUpState.choices[1]) handleSelectLevelSkill(levelUpState.choices[1], true);
        if (key === '3' && levelUpState.choices[2]) handleSelectLevelSkill(levelUpState.choices[2], true);
        return;
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        cycleWeaponMode(sess, persistRef.current, callbacksRef.current);
      } else if (key === 'k') {
        triggerHeroTransform(sess, persistRef.current, callbacksRef.current);
      } else if (key === 'm' && !sess.paused && !sess.choosingSkill && !sess.gameOver && sess.dyingTimer <= 0) {
        e.preventDefault();
        setQuickWheelOpen((v) => !v);
      } else if (key === 'n' && !sess.choosingSkill && !sess.gameOver && sess.dyingTimer <= 0) {
        e.preventDefault();
        if (fusionForgeOpen) {
          closeFusionForge();
        } else {
          openFusionForge();
        }
      } else if (key === 'v') {
        if (sess.comboFinisherReady) {
          triggerComboFinisher(sess, persistRef.current, callbacksRef.current);
        } else {
          triggerUltraSpecialSkill(sess, persistRef.current, callbacksRef.current);
        }
      } else if (key === 'z') {
        triggerSkyLightningStorm(sess, persistRef.current, callbacksRef.current);
      } else if (key === 'x') {
        triggerSkyFireballRain(sess, persistRef.current, callbacksRef.current);
      } else if (key === 'c') {
        triggerSkyBeamPillar(sess, persistRef.current, callbacksRef.current, inputRef.current);
      } else if (key === 'f') {
        pickupOrEatCorpse(sess, callbacksRef.current);
      } else if (key === 't') {
        throwCarriedCorpse(sess, persistRef.current, callbacksRef.current, inputRef.current);
      } else if (key === '1') {
        setWeaponMode(sess, persistRef.current, 'gun', callbacksRef.current);
      } else if (key === '2') {
        setWeaponMode(sess, persistRef.current, 'sword', callbacksRef.current);
      } else if (key === '3') {
        setWeaponMode(sess, persistRef.current, 'shield', callbacksRef.current);
      } else if (key === 'e') {
        triggerDash(sess, persistRef.current, inputRef.current, callbacksRef.current);
      } else if (e.code === 'Space') {
        e.preventDefault();
        triggerVehicleSpecial(sess, persistRef.current, inputRef.current, callbacksRef.current);
      } else if (key === 'r') {
        triggerGunActiveSkill(sess, persistRef.current, inputRef.current, callbacksRef.current);
      } else if (key === 'q') {
        triggerHeroUltimate(sess, persistRef.current, callbacksRef.current, inputRef.current);
      } else if (key === 'b') {
        triggerHeroSecondUltimate(sess, persistRef.current, callbacksRef.current, inputRef.current);
      } else if (key === 'h') {
        triggerSpecialtySkill(sess, persistRef.current, callbacksRef.current, inputRef.current);
      } else if (key === 'g') {
        triggerSkinSkill(sess, persistRef.current, callbacksRef.current, inputRef.current);
      } else if (key === 'o') {
        triggerSkullArmySummon(sess, persistRef.current, callbacksRef.current);
      } else if (key === 'j') {
        triggerAttackPotionWave(sess, persistRef.current, callbacksRef.current, () => {
          persistRef.current = {
            ...persistRef.current,
            attackPotions: Math.max(0, (persistRef.current.attackPotions || 0) - 1),
          };
          onUpdateState((prev) => ({
            ...prev,
            attackPotions: Math.max(0, (prev.attackPotions || 0) - 1),
          }));
        });
      } else if (key === 'y') {
        triggerPetActiveSkill(sess, persistRef.current, callbacksRef.current);
      } else if (key === 'u') {
        const nextForm = cyclePetFormation(sess, persistRef.current, callbacksRef.current);
        persistRef.current = { ...persistRef.current, petFormation: nextForm };
        onUpdateState((prev) => ({ ...prev, petFormation: nextForm }));
      } else if (key === 'p') {
        const nextView = toggleCameraViewMode(sess);
        showToast(nextView === 'character_pov' ? 'Góc nhìn: Thứ Nhất (FPS)' : 'Góc nhìn: Toàn cảnh');
      } else if (key === '4' || key === '5' || key === '6' || key === '7' || key === '8') {
        if (getEquippedVehicleStats(persistRef.current).veh.isTank) {
          triggerTankActiveSkill(sess, persistRef.current, inputRef.current, Number(key) - 4, callbacksRef.current);
        }
      } else if (e.key === 'Escape' && !sess.gameOver && !sess.choosingSkill && sess.dyingTimer <= 0) {
        if (fusionForgeOpen) {
          closeFusionForge();
        } else if (quickWheelOpen) {
          setQuickWheelOpen(false);
        } else {
          sess.paused = !sess.paused;
          setEndModal(sess.paused ? 'paused' : null);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      inputRef.current.keys[e.key.toLowerCase()] = false;
    };

    const onBlur = () => {
      inputRef.current.keys = {};
      inputRef.current.moveVec = { x: 0, y: 0, active: false };
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [levelUpState, mossyChestOpen, shrineOffer, quickWheelOpen, fusionForgeOpen, openFusionForge, closeFusionForge, handleSelectLevelSkill, showToast]);

  // Continuous mouse aiming + optional left-drag movement
  useEffect(() => {
    let dragStart: { x: number; y: number } | null = null;
    let dragActivated = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onMouseDown = (e: MouseEvent) => {
      if (
        persistRef.current.soundEnabled &&
        !sessionRef.current?.paused &&
        !sessionRef.current?.gameOver &&
        !(sessionRef.current && sessionRef.current.dyingTimer > 0)
      ) {
        audioEngine.startBgm();
      }
      const sess = sessionRef.current;
      if (!sess || sess.paused || sess.choosingSkill || sess.gameOver || sess.dyingTimer > 0) return;
      inputRef.current.aim.active = true;
      inputRef.current.aim.screenX = e.clientX;
      inputRef.current.aim.screenY = e.clientY;
      if (e.button === 0) {
        dragStart = { x: e.clientX, y: e.clientY };
        dragActivated = false;
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      const sess = sessionRef.current;
      if (sess && !sess.paused && !sess.choosingSkill && !sess.gameOver && sess.dyingTimer <= 0) {
        inputRef.current.aim.active = true;
        inputRef.current.aim.screenX = e.clientX;
        inputRef.current.aim.screenY = e.clientY;
      }
      if (!dragStart) return;
      const keys = inputRef.current.keys;
      const usingKeyboardMove =
        keys['w'] || keys['a'] || keys['s'] || keys['d'] ||
        keys['arrowup'] || keys['arrowdown'] || keys['arrowleft'] || keys['arrowright'];
      if (usingKeyboardMove || joystickTouchIdRef.current !== null) return;
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      if (Math.hypot(dx, dy) > 18) {
        dragActivated = true;
        inputRef.current.moveVec = {
          x: Math.max(-1, Math.min(1, dx / 70)),
          y: Math.max(-1, Math.min(1, dy / 70)),
          active: true,
        };
      }
    };

    const onMouseUp = () => {
      dragStart = null;
      if (dragActivated) {
        dragActivated = false;
        if (joystickTouchIdRef.current === null) {
          inputRef.current.moveVec = { x: 0, y: 0, active: false };
        }
      }
    };

    const onContext = (e: MouseEvent) => e.preventDefault();

    let canvasTouchOrigin: { x: number; y: number; id: number } | null = null;
    const hideTouchGuide = () => {
      if (touchGuideRef.current) touchGuideRef.current.style.opacity = '0';
      if (touchGuideKnobRef.current) touchGuideKnobRef.current.style.transform = 'translate(0px, 0px)';
    };
    const showTouchGuideAt = (x: number, y: number) => {
      if (!touchGuideRef.current) return;
      touchGuideRef.current.style.left = `${x}px`;
      touchGuideRef.current.style.top = `${y}px`;
      touchGuideRef.current.style.opacity = '1';
      if (touchGuideKnobRef.current) touchGuideKnobRef.current.style.transform = 'translate(0px, 0px)';
    };

    const onCanvasTouchStart = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
      if (
        persistRef.current.soundEnabled &&
        !sessionRef.current?.paused &&
        !sessionRef.current?.gameOver &&
        !(sessionRef.current && sessionRef.current.dyingTimer > 0)
      ) {
        audioEngine.startBgm();
      }
      const sess = sessionRef.current;
      if (!sess || sess.paused || sess.choosingSkill || sess.gameOver || sess.dyingTimer > 0) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        const isLeftZone = t.clientX < window.innerWidth * 0.55;
        if (isLeftZone && canvasTouchOrigin === null && joystickTouchIdRef.current === null) {
          canvasTouchOrigin = { x: t.clientX, y: t.clientY, id: t.identifier };
          showTouchGuideAt(t.clientX, t.clientY);
        } else {
          inputRef.current.aim.active = true;
          inputRef.current.aim.screenX = t.clientX;
          inputRef.current.aim.screenY = t.clientY;
        }
      }
    };

    const onCanvasTouchMove = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
      const sess = sessionRef.current;
      if (!sess || sess.paused || sess.choosingSkill || sess.gameOver || sess.dyingTimer > 0) return;
      for (let i = 0; i < e.touches.length; i++) {
        const t = e.touches[i];
        if (canvasTouchOrigin && t.identifier === canvasTouchOrigin.id) {
          if (joystickTouchIdRef.current !== null) continue;
          const dx = t.clientX - canvasTouchOrigin.x;
          const dy = t.clientY - canvasTouchOrigin.y;
          const maxR = 46;
          const dist = Math.hypot(dx, dy);
          const clampedX = dist > maxR ? (dx / dist) * maxR : dx;
          const clampedY = dist > maxR ? (dy / dist) * maxR : dy;
          if (touchGuideKnobRef.current) {
            touchGuideKnobRef.current.style.transform = `translate(${clampedX}px, ${clampedY}px)`;
          }
          if (dist > 6) {
            inputRef.current.moveVec = {
              x: clampedX / maxR,
              y: clampedY / maxR,
              active: true,
            };
          } else {
            inputRef.current.moveVec = { x: 0, y: 0, active: false };
          }
        } else if (t.identifier !== joystickTouchIdRef.current) {
          inputRef.current.aim.active = true;
          inputRef.current.aim.screenX = t.clientX;
          inputRef.current.aim.screenY = t.clientY;
        }
      }
    };

    const onCanvasTouchEnd = (e: TouchEvent) => {
      if (canvasTouchOrigin) {
        let endedOrigin = false;
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === canvasTouchOrigin.id) {
            endedOrigin = true;
            break;
          }
        }
        if (endedOrigin) {
          canvasTouchOrigin = null;
          hideTouchGuide();
          if (joystickTouchIdRef.current === null) {
            inputRef.current.moveVec = { x: 0, y: 0, active: false };
          }
        }
      }
      if (e.touches.length === 0 && joystickTouchIdRef.current === null) {
        canvasTouchOrigin = null;
        hideTouchGuide();
        inputRef.current.moveVec = { x: 0, y: 0, active: false };
      }
    };

    canvas.addEventListener('mousedown', onMouseDown);
    canvas.addEventListener('contextmenu', onContext);
    canvas.addEventListener('touchstart', onCanvasTouchStart, { passive: false });
    canvas.addEventListener('touchmove', onCanvasTouchMove, { passive: false });
    canvas.addEventListener('touchend', onCanvasTouchEnd, { passive: false });
    canvas.addEventListener('touchcancel', onCanvasTouchEnd, { passive: false });
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    return () => {
      canvas.removeEventListener('mousedown', onMouseDown);
      canvas.removeEventListener('contextmenu', onContext);
      canvas.removeEventListener('touchstart', onCanvasTouchStart);
      canvas.removeEventListener('touchmove', onCanvasTouchMove);
      canvas.removeEventListener('touchend', onCanvasTouchEnd);
      canvas.removeEventListener('touchcancel', onCanvasTouchEnd);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, []);

  const handleTouchMove = useCallback((clientX: number, clientY: number) => {
    const joy = joystickRef.current;
    const knob = knobRef.current;
    if (!joy || !knob) return;
    const rect = joy.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const maxR = rect.width * 0.44;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    if (dist > 4) {
      inputRef.current.moveVec = { x: dx / maxR, y: dy / maxR, active: true };
    } else {
      inputRef.current.moveVec = { x: 0, y: 0, active: false };
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    joystickTouchIdRef.current = null;
    setJoystickDragging(false);
    inputRef.current.moveVec = { x: 0, y: 0, active: false };
    if (knobRef.current) knobRef.current.style.transform = 'translate(0px, 0px)';
  }, []);

  // Native non-passive touch & mouse listeners for the Virtual Joystick (fixes broken mobile touch steering)
  useEffect(() => {
    if (!showJoystick) return;
    const joy = joystickRef.current;
    if (!joy) return;
    let mouseDragging = false;

    const onJoyTouchStart = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
      if (
        persistRef.current.soundEnabled &&
        !sessionRef.current?.paused &&
        !sessionRef.current?.gameOver &&
        !(sessionRef.current && sessionRef.current.dyingTimer > 0)
      ) {
        audioEngine.startBgm();
      }
      if (joystickTouchIdRef.current !== null) return;
      const t = e.changedTouches[0];
      if (!t) return;
      joystickTouchIdRef.current = t.identifier;
      setJoystickDragging(true);
      handleTouchMove(t.clientX, t.clientY);
    };

    const onWindowTouchMove = (e: TouchEvent) => {
      const activeId = joystickTouchIdRef.current;
      if (activeId === null) return;
      if (e.cancelable) e.preventDefault();
      for (let i = 0; i < e.touches.length; i++) {
        if (e.touches[i].identifier === activeId) {
          handleTouchMove(e.touches[i].clientX, e.touches[i].clientY);
          return;
        }
      }
    };

    const onWindowTouchEnd = (e: TouchEvent) => {
      const activeId = joystickTouchIdRef.current;
      if (activeId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === activeId) {
          handleTouchEnd();
          return;
        }
      }
    };

    const onJoyMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      mouseDragging = true;
      setJoystickDragging(true);
      handleTouchMove(e.clientX, e.clientY);
    };

    const onWindowMouseMove = (e: MouseEvent) => {
      if (!mouseDragging) return;
      handleTouchMove(e.clientX, e.clientY);
    };

    const onWindowMouseUp = () => {
      if (!mouseDragging) return;
      mouseDragging = false;
      handleTouchEnd();
    };

    joy.addEventListener('touchstart', onJoyTouchStart, { passive: false });
    joy.addEventListener('mousedown', onJoyMouseDown);
    window.addEventListener('touchmove', onWindowTouchMove, { passive: false });
    window.addEventListener('touchend', onWindowTouchEnd, { passive: false });
    window.addEventListener('touchcancel', onWindowTouchEnd, { passive: false });
    window.addEventListener('mousemove', onWindowMouseMove);
    window.addEventListener('mouseup', onWindowMouseUp);

    return () => {
      joy.removeEventListener('touchstart', onJoyTouchStart);
      joy.removeEventListener('mousedown', onJoyMouseDown);
      window.removeEventListener('touchmove', onWindowTouchMove);
      window.removeEventListener('touchend', onWindowTouchEnd);
      window.removeEventListener('touchcancel', onWindowTouchEnd);
      window.removeEventListener('mousemove', onWindowMouseMove);
      window.removeEventListener('mouseup', onWindowMouseUp);
    };
  }, [showJoystick, handleTouchMove, handleTouchEnd]);

  const togglePause = () => {
    const sess = sessionRef.current;
    if (!sess || sess.gameOver || sess.choosingSkill || sess.dyingTimer > 0) return;
    sess.paused = !sess.paused;
    setEndModal(sess.paused ? 'paused' : null);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div
      ref={containerRef}
      onContextMenu={(e) => {
        e.preventDefault();
        if (sessionRef.current) cycleWeaponMode(sessionRef.current, persistRef.current, callbacksRef.current);
      }}
      className="relative w-full h-full bg-[#4c7f47] overflow-hidden touch-none select-none"
    >
      <canvas
        ref={canvasRef}
        className="block w-full h-full pixel-canvas touch-none select-none"
        onWheel={(e) => {
          if (endModal || levelUpState || settingsOpen || mossyChestOpen || fusionForgeOpen || shrineOffer) return;
          adjustZoom(e.deltaY < 0 ? 0.08 : -0.08);
        }}
      />

      {/* Floating Touch-Drag Steering Guide (shown only while dragging directly on left half of screen) */}
      <div
        ref={touchGuideRef}
        className="pointer-events-none fixed z-15 w-20 h-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#ffd43b]/55 bg-black/25 flex items-center justify-center transition-opacity duration-100"
        style={{ opacity: 0, left: 0, top: 0 }}
      >
        <div
          ref={touchGuideKnobRef}
          className="w-8 h-8 rounded-full bg-[#ffd43b]/75 border border-white/80 shadow-lg"
        />
      </div>

      {/* Full-Screen 5s Deep Snow Ice Crystal Freeze Overlay + Frost & Flame Vignettes */}
      {hud && hud.frozenTimer > 0 && (
        <div
          className="pointer-events-none fixed inset-0 z-15 flex items-center justify-center"
          style={{
            background:
              'radial-gradient(circle at center, rgba(165,243,252,0.12) 25%, rgba(56,189,248,0.42) 70%, rgba(14,116,144,0.72) 100%)',
            boxShadow: 'inset 0 0 90px rgba(186,230,253,0.9)',
            backdropFilter: 'blur(1.5px)',
          }}
        >
          {/* Crystalline Ice Edges */}
          <svg
            viewBox="0 0 1000 600"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full opacity-75"
          >
            <polygon points="0,0 180,0 75,110 0,180" fill="#bae6fd" fillOpacity="0.45" />
            <polygon points="1000,0 820,0 925,110 1000,180" fill="#bae6fd" fillOpacity="0.45" />
            <polygon points="0,600 180,600 75,490 0,420" fill="#bae6fd" fillOpacity="0.45" />
            <polygon points="1000,600 820,600 925,490 1000,420" fill="#bae6fd" fillOpacity="0.45" />
            <path
              d="M0 0 L130 90 L70 150 M1000 0 L870 90 L930 150 M0 600 L130 510 L70 450 M1000 600 L870 510 L930 450"
              stroke="#e0f2fe"
              strokeWidth="4"
              fill="none"
            />
          </svg>
          <div className="relative px-6 py-3 rounded-xl bg-[#072438]/90 border-2 border-[#7dd3fc] shadow-[0_0_32px_rgba(56,189,248,0.85)] text-center">
            <div className="font-arcade text-lg sm:text-2xl font-black text-[#e0f2fe] tracking-wider">
              ❄️ ĐÓNG BĂNG TOÀN THÂN ({hud.frozenTimer.toFixed(1)}s)
            </div>
            <div className="text-xs sm:text-sm font-bold text-[#7dd3fc] mt-0.5">
              KHÔNG THỂ DI CHUYỂN · CHỊU SÁT THƯƠNG GIÁ RÉT LIÊN TỤC!
            </div>
          </div>
        </div>
      )}

      {hud && hud.frozenTimer <= 0 && hud.freezeGauge > 12 && (
        <div
          className="pointer-events-none fixed inset-0 z-14 transition-opacity duration-150"
          style={{
            opacity: Math.min(0.68, hud.freezeGauge / 115),
            boxShadow: 'inset 0 0 85px rgba(56,189,248,0.85)',
          }}
        />
      )}

      {hud && hud.burnTimer > 0 && (
        <div
          className="pointer-events-none fixed inset-0 z-14"
          style={{
            boxShadow: 'inset 0 0 90px rgba(249,115,22,0.68)',
          }}
        />
      )}

      {/* Top HUD */}
      {hud && (
        <div className="pointer-events-none absolute top-1.5 left-1.5 right-1.5 sm:top-3.5 sm:left-3.5 sm:right-3.5 flex items-start justify-between gap-1.5 sm:gap-2 z-10">
          {/* Left VIP Imperial Player Status Plaque - Distinct Themed Health Bar per Hero */}
          <div className="flex flex-col gap-1 sm:gap-1.5">
            {(() => {
              const heroId = (persistState.selectedHeroId || 'warrior') as HeroId;
              const heroTheme = HERO_HUD_THEMES[heroId] || HERO_HUD_THEMES.warrior;
              const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
              const expPct = Math.max(0, Math.min(100, (hud.exp / Math.max(1, hud.expToNext)) * 100));
              const hasImmortalShield = (hud.immortalSpikeShieldTimer || 0) > 0;
              const isFlying = (hud.aerialFlightTimer || 0) > 0;
              const hpFillClass = hasImmortalShield
                ? 'from-[#3b0764] via-[#7e22ce] to-[#ffd43b]'
                : isFlying
                  ? 'from-[#d97706] via-[#f59f00] to-[#3bc9db]'
                  : hpPct <= 25
                    ? 'from-[#7f1d1d] via-[#dc2626] to-[#ff6b6b]'
                    : heroTheme.hpFill;

              return (
                <div
                  className={`relative w-[166px] sm:w-[325px] px-1.5 sm:px-3 py-1 sm:py-2 rounded-lg transition-all duration-200 ${heroTheme.plaqueClass} ${
                    hasImmortalShield
                      ? 'border-[#c084fc] shadow-[0_0_26px_rgba(168,85,247,0.55)]'
                      : isFlying
                        ? 'border-[#3bc9db] shadow-[0_0_26px_rgba(59,201,219,0.5)]'
                        : ''
                  }`}
                  title={`${heroTheme.tag} · ${heroTheme.ornamentTitle}`}
                >
                  {/* HERO-SPECIFIC CORNER ORNAMENTS & WINGS */}
                  {heroId === 'abyss_sovereign' && (
                    <>
                      {/* Colossal Curved Crimson Demon Horns Flanking Top Corners */}
                      <span className="absolute -top-3.5 -left-2.5 w-6 h-6 pointer-events-none select-none z-20">
                        <svg viewBox="0 0 24 24" className="w-full h-full overflow-visible">
                          <path d="M12 18 Q0 4 2 -4 Q8 2 14 12 Z" fill="#0d040a" stroke="#ff1e3c" strokeWidth="1.8" />
                          <circle cx="2" cy="-4" r="1.5" fill="#ffd43b" />
                        </svg>
                      </span>
                      <span className="absolute -top-3.5 -right-2.5 w-6 h-6 pointer-events-none select-none z-20">
                        <svg viewBox="0 0 24 24" className="w-full h-full overflow-visible">
                          <path d="M12 18 Q24 4 22 -4 Q16 2 10 12 Z" fill="#0d040a" stroke="#ff1e3c" strokeWidth="1.8" />
                          <circle cx="22" cy="-4" r="1.5" fill="#ffd43b" />
                        </svg>
                      </span>
                      {/* Mini Screaming Hell Skulls on Bottom Corners */}
                      <span className="absolute -bottom-1.5 -left-1.5 w-4 h-4 bg-[#14060b] border border-[#ff1e3c] rounded-full flex items-center justify-center pointer-events-none z-20 shadow-[0_0_6px_#ff1e3c]">
                        <Skull className="w-2.5 h-2.5 text-[#ff4d6d]" />
                      </span>
                      <span className="absolute -bottom-1.5 -right-1.5 w-4 h-4 bg-[#14060b] border border-[#ff1e3c] rounded-full flex items-center justify-center pointer-events-none z-20 shadow-[0_0_6px_#ff1e3c]">
                        <Skull className="w-2.5 h-2.5 text-[#ff4d6d]" />
                      </span>
                    </>
                  )}

                  {heroId === 'celestial_god' && (
                    <>
                      {/* Sacred Diamond Angel Wings Flanking Sides */}
                      <span className="absolute -left-3 top-1/2 -translate-y-1/2 w-4 h-9 pointer-events-none z-20">
                        <svg viewBox="0 0 16 36" className="w-full h-full overflow-visible">
                          <path d="M16 18 Q-4 4 0 0 Q6 8 16 12 Z M16 20 Q-2 28 2 34 Q8 28 16 24 Z" fill="#0c2538" stroke="#38bdf8" strokeWidth="1.6" />
                          <circle cx="0" cy="0" r="1.2" fill="#fef08a" />
                        </svg>
                      </span>
                      <span className="absolute -right-3 top-1/2 -translate-y-1/2 w-4 h-9 pointer-events-none z-20">
                        <svg viewBox="0 0 16 36" className="w-full h-full overflow-visible">
                          <path d="M0 18 Q20 4 16 0 Q10 8 0 12 Z M0 20 Q18 28 14 34 Q8 28 0 24 Z" fill="#0c2538" stroke="#38bdf8" strokeWidth="1.6" />
                          <circle cx="16" cy="0" r="1.2" fill="#fef08a" />
                        </svg>
                      </span>
                      {/* Prismatic Diamond Star Studs on Corners */}
                      <span className="absolute -top-[3px] -left-[3px] w-2.5 h-2.5 rotate-45 bg-[#38bdf8] border border-[#fef08a] pointer-events-none" />
                      <span className="absolute -top-[3px] -right-[3px] w-2.5 h-2.5 rotate-45 bg-[#38bdf8] border border-[#fef08a] pointer-events-none" />
                      <span className="absolute -bottom-[3px] -left-[3px] w-2.5 h-2.5 rotate-45 bg-[#38bdf8] border border-[#fef08a] pointer-events-none" />
                      <span className="absolute -bottom-[3px] -right-[3px] w-2.5 h-2.5 rotate-45 bg-[#38bdf8] border border-[#fef08a] pointer-events-none" />
                    </>
                  )}

                  {heroId === 'paladin' && (
                    <>
                      {/* 24K Cathedral Gothic Gold Finials on Corners */}
                      <span className="absolute -top-[3px] -left-[3px] w-3 h-3 border-t-2 border-l-2 border-[#ffd43b] rounded-tl pointer-events-none shadow-[0_0_8px_#fcc419]" />
                      <span className="absolute -top-[3px] -right-[3px] w-3 h-3 border-t-2 border-r-2 border-[#ffd43b] rounded-tr pointer-events-none shadow-[0_0_8px_#fcc419]" />
                      <span className="absolute -bottom-[3px] -left-[3px] w-3 h-3 border-b-2 border-l-2 border-[#ffd43b] rounded-bl pointer-events-none shadow-[0_0_8px_#fcc419]" />
                      <span className="absolute -bottom-[3px] -right-[3px] w-3 h-3 border-b-2 border-r-2 border-[#ffd43b] rounded-br pointer-events-none shadow-[0_0_8px_#fcc419]" />
                      <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 px-1 text-[8px] font-black text-[#ffd43b] bg-[#3a2505] border border-[#ffd43b]/80 rounded">
                        ✝ PHÁN QUYẾT ✝
                      </span>
                    </>
                  )}

                  {heroId === 'thief' && (
                    <>
                      {/* Twin Midnight Kunai Daggers at Corners (SVG) */}
                      <span className="absolute -top-2 -left-2 w-4 h-4 pointer-events-none -rotate-45">
                        <svg viewBox="0 0 16 16" className="w-full h-full">
                          <polygon points="8,0 11,9 8,11 5,9" fill="#f783ac" stroke="#18081e" strokeWidth="1.2" />
                          <circle cx="8" cy="13.5" r="1.8" fill="none" stroke="#da77f2" strokeWidth="1.4" />
                        </svg>
                      </span>
                      <span className="absolute -top-2 -right-2 w-4 h-4 pointer-events-none rotate-45">
                        <svg viewBox="0 0 16 16" className="w-full h-full">
                          <polygon points="8,0 11,9 8,11 5,9" fill="#f783ac" stroke="#18081e" strokeWidth="1.2" />
                          <circle cx="8" cy="13.5" r="1.8" fill="none" stroke="#da77f2" strokeWidth="1.4" />
                        </svg>
                      </span>
                      <span className="absolute -bottom-1 -left-1 w-2 h-2 bg-[#da77f2] rotate-45 pointer-events-none" />
                      <span className="absolute -bottom-1 -right-1 w-2 h-2 bg-[#da77f2] rotate-45 pointer-events-none" />
                    </>
                  )}

                  {heroId === 'ranger' && (
                    <>
                      {/* Emerald Vine Leaves at Corners (SVG) */}
                      <span className="absolute -top-2 -left-2 w-4 h-4 pointer-events-none">
                        <svg viewBox="0 0 16 16" className="w-full h-full">
                          <path d="M2 13 C2 5, 8 2, 14 2 C14 8, 10 13, 2 13 Z" fill="#40c057" stroke="#081c0e" strokeWidth="1.2" />
                          <path d="M3 12 L11 4" stroke="#b2f2bb" strokeWidth="1.1" />
                        </svg>
                      </span>
                      <span className="absolute -top-2 -right-2 w-4 h-4 pointer-events-none -scale-x-100">
                        <svg viewBox="0 0 16 16" className="w-full h-full">
                          <path d="M2 13 C2 5, 8 2, 14 2 C14 8, 10 13, 2 13 Z" fill="#40c057" stroke="#081c0e" strokeWidth="1.2" />
                          <path d="M3 12 L11 4" stroke="#b2f2bb" strokeWidth="1.1" />
                        </svg>
                      </span>
                      <span className="absolute -bottom-1 -left-1 w-2.5 h-2.5 border-b-2 border-l-2 border-[#69db7c] rounded-bl pointer-events-none" />
                      <span className="absolute -bottom-1 -right-1 w-2.5 h-2.5 border-b-2 border-r-2 border-[#69db7c] rounded-br pointer-events-none" />
                    </>
                  )}

                  {heroId === 'wizard' && (
                    <>
                      {/* Arcane Glowing Amethyst Runic Crystals */}
                      <span className="absolute -top-1.5 -left-1.5 w-3 h-3 rotate-45 bg-[#7950f2] border border-[#e599f7] pointer-events-none shadow-[0_0_8px_#9775fa]" />
                      <span className="absolute -top-1.5 -right-1.5 w-3 h-3 rotate-45 bg-[#7950f2] border border-[#e599f7] pointer-events-none shadow-[0_0_8px_#9775fa]" />
                      <span className="absolute -bottom-1 -left-1 w-2.5 h-2.5 border-b-2 border-l-2 border-[#b197fc] rounded-bl pointer-events-none" />
                      <span className="absolute -bottom-1 -right-1 w-2.5 h-2.5 border-b-2 border-r-2 border-[#b197fc] rounded-br pointer-events-none" />
                    </>
                  )}

                  {heroId === 'warrior' && (
                    <>
                      {/* Forged Steel Iron Rivets */}
                      <span className="absolute -top-1 -left-1 w-2.5 h-2.5 rounded-full bg-[#495057] border border-[#dee2e6] pointer-events-none shadow-sm" />
                      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#495057] border border-[#dee2e6] pointer-events-none shadow-sm" />
                      <span className="absolute -bottom-1 -left-1 w-2.5 h-2.5 rounded-full bg-[#495057] border border-[#dee2e6] pointer-events-none shadow-sm" />
                      <span className="absolute -bottom-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#495057] border border-[#dee2e6] pointer-events-none shadow-sm" />
                    </>
                  )}

                  {heroId === 'eclipse_valkyrie' && (
                    <>
                      <span className="absolute -top-[3px] -left-[3px] w-3 h-3 rotate-45 bg-[#ffd43b] border border-[#1e1035] pointer-events-none shadow-[0_0_8px_#ffd43b]" />
                      <span className="absolute -top-[3px] -right-[3px] w-3 h-3 rotate-45 bg-[#c084fc] border border-[#1e1035] pointer-events-none shadow-[0_0_8px_#c084fc]" />
                      <span className="absolute -bottom-[3px] -left-[3px] w-2.5 h-2.5 border-b-2 border-l-2 border-[#ffd43b] rounded-bl pointer-events-none" />
                      <span className="absolute -bottom-[3px] -right-[3px] w-2.5 h-2.5 border-b-2 border-r-2 border-[#c084fc] rounded-br pointer-events-none" />
                    </>
                  )}

                  <div className="flex items-center gap-1.5 sm:gap-2.5">
                    {/* Themed Level Crest Diamond / Sigil */}
                    <div className="relative shrink-0 w-7 h-7 sm:w-11 sm:h-11 flex items-center justify-center">
                      <div
                        className={`w-6 h-6 sm:w-9 sm:h-9 rotate-45 rounded-[3px] sm:rounded-[4px] border sm:border-2 shadow-inner ${
                          hasImmortalShield
                            ? 'bg-gradient-to-br from-[#581c87] to-[#1e1035] border-[#e9d5ff]'
                            : isFlying
                              ? 'bg-gradient-to-br from-[#0e7490] to-[#4c1d95] border-[#99e9f2]'
                              : `${heroTheme.levelCrestBg} ${heroTheme.levelCrestBorder}`
                        }`}
                      />
                      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                        <span className="text-[6px] sm:text-[7.5px] font-black tracking-wider text-white/90 drop-shadow flex items-center gap-0.5">
                          <span className="hidden sm:inline">{heroTheme.crestIcon}</span>
                          <span>LV</span>
                        </span>
                        <span className="font-mono-num text-[10px] sm:text-sm font-black text-white drop-shadow">
                          {hud.level}
                        </span>
                      </div>
                    </div>

                    {/* Bars + Themed Telemetry */}
                    <div className="flex-1 min-w-0 flex flex-col gap-0.5 sm:gap-1.5">
                      <div className="flex items-center justify-between gap-1 text-[9px] sm:text-xs font-mono-num">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-[#ffe066] font-extrabold">{formatTimer(hud.elapsed)}</span>
                          <span className="text-white/25">·</span>
                          <span className="text-[#95f985] font-bold">W{hud.wave}</span>
                          {hud.gameMode === 'boss_rush' && (
                            <span className="px-1.5 py-0.2 rounded bg-rose-600/85 text-white text-[9px] font-black tracking-wide border border-rose-300/70">
                              BOSS {Math.min(hud.bossRushTotal || 25, (hud.bossRushIndex || 0) + (hud.bossRushVictory ? 0 : 1))}/{hud.bossRushTotal || 25}
                            </span>
                          )}
                          {hud.gameMode === 'endless_tower' && (
                            <span className="px-1.5 py-0.2 rounded bg-fuchsia-600/85 text-white text-[9px] font-black tracking-wide border border-fuchsia-300/70">
                              TẦNG {Math.max(1, hud.towerFloor || 1)} ({hud.towerKillsOnFloor || 0}/{hud.towerKillsNeeded || 15})
                            </span>
                          )}
                          <span className="hidden sm:inline text-white/25">·</span>
                          <span className="hidden sm:inline text-[#ffa8a8] font-bold">{hud.kills} Hạ</span>
                        </div>
                        <span
                          className={`font-black tracking-wide truncate ${
                            hasImmortalShield
                              ? 'text-[#e9d5ff]'
                              : isFlying
                                ? 'text-[#66d9e8]'
                                : heroTheme.badgeText
                          }`}
                        >
                          {hasImmortalShield
                            ? `BẤT TỬ ${(hud.immortalSpikeShieldTimer || 0).toFixed(1)}s`
                            : isFlying
                              ? `PHI THĂNG ${(hud.aerialFlightTimer || 0).toFixed(1)}s`
                              : hud.shieldActive
                                ? 'KHIÊN ĐẦY'
                                : heroTheme.tag}
                        </span>
                      </div>

                      {/* Unique Glossy VIP HP Bar with Two-Stage Smooth Low/Critical Pulsing Glow & Ember Particles */}
                      <div
                        className={`relative h-3.5 sm:h-5 bg-[#080a0e] border rounded overflow-hidden shadow-[inset_0_2px_6px_rgba(0,0,0,0.9)] ${
                            !hasImmortalShield && hpPct <= 20
                              ? 'hud-critical-hp-glow border-[#ff2a4b]'
                              : !hasImmortalShield && hpPct <= 35
                                ? 'hud-low-hp-glow border-[#ff4d4f]'
                                : heroId === 'abyss_sovereign'
                                  ? 'border-[#ff1e3c] shadow-[0_0_12px_rgba(255,30,60,0.5)]'
                                  : heroId === 'eclipse_valkyrie'
                                    ? 'border-[#c084fc] shadow-[0_0_12px_rgba(192,132,252,0.45)]'
                                    : heroId === 'celestial_god'
                                      ? 'border-[#38bdf8] shadow-[0_0_12px_rgba(56,189,248,0.4)]'
                                      : heroId === 'paladin'
                                        ? 'border-[#ffd43b] shadow-[0_0_10px_rgba(255,212,59,0.35)]'
                                        : heroId === 'thief'
                                          ? 'border-[#da77f2] shadow-[0_0_10px_rgba(218,119,242,0.3)]'
                                          : heroId === 'ranger'
                                            ? 'border-[#40c057] shadow-[0_0_10px_rgba(64,192,87,0.3)]'
                                            : heroId === 'wizard'
                                              ? 'border-[#9775fa] shadow-[0_0_10px_rgba(151,117,250,0.3)]'
                                              : 'border-[#ced4da]'
                        }`}
                      >
                        <div
                          className={`relative h-full bg-gradient-to-r ${hpFillClass} ${!hasImmortalShield && hpPct <= 35 ? 'hud-fill-pulse-glow' : ''} transition-all duration-150 overflow-hidden`}
                          style={{
                            width: `${hasImmortalShield ? 100 : hpPct}%`,
                            '--hud-fill-dur': !hasImmortalShield && hpPct <= 20 ? '0.78s' : '1.5s',
                          } as React.CSSProperties}
                        >
                          <div className="vip-bar-sheen" />
                          <div className="hud-bar-flow" style={{ '--hud-flow-dur': !hasImmortalShield && hpPct <= 20 ? '0.9s' : !hasImmortalShield && hpPct <= 35 ? '1.25s' : '2.9s' } as React.CSSProperties} />
                        </div>
                        {hasImmortalShield ? (
                          <HudSparkles count={5} color="#e9d5ff" secondaryColor="#c084fc" size="xs" speed="normal" seed={31} />
                        ) : hpPct <= 35 ? (
                          <HudSparkles count={hpPct <= 20 ? 8 : 6} color="#ff6b6b" secondaryColor="#ffd43b" size="xs" speed="urgent" seed={32} />
                        ) : null}
                        {/* 5-segment hero luxury notches */}
                        <div className="absolute inset-0 grid grid-cols-5 pointer-events-none">
                          <div className="border-r border-black/40" />
                          <div className="border-r border-black/40" />
                          <div className="border-r border-black/40" />
                          <div className="border-r border-black/40" />
                          <div />
                        </div>
                        <div className="absolute inset-0 px-1.5 sm:px-2 flex items-center justify-between font-mono-num text-[8px] sm:text-[11px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                          <span className="truncate">{hasImmortalShield ? 'BẤT TỬ' : `${hud.hp}/${hud.maxHp}`}</span>
                          <span
                            className={!hasImmortalShield && hpPct <= 35 ? 'hud-value-pulse' : ''}
                            style={{
                              color: !hasImmortalShield && hpPct <= 35 ? '#ffc9c9' : heroTheme.accentColor,
                              '--hud-pulse-dur': !hasImmortalShield && hpPct <= 20 ? '0.8s' : '1.4s',
                            } as React.CSSProperties}
                          >
                            {hasImmortalShield ? '∞' : `${Math.ceil(hpPct)}%`}
                          </span>
                        </div>
                      </div>

                      {/* Custom Themed EXP Bar */}
                      <div className={`relative h-1.5 sm:h-2.5 bg-[#080a0e] border ${heroTheme.expBorder} rounded overflow-hidden shadow-[inset_0_1px_4px_rgba(0,0,0,0.85)]`}>
                        <div
                          className={`relative h-full bg-gradient-to-r ${heroTheme.expFill} transition-all duration-150 overflow-hidden`}
                          style={{ width: `${expPct}%` }}
                        >
                          <div className="vip-bar-sheen" />
                          <div className="hud-bar-flow" style={{ '--hud-flow-dur': '3.4s' } as React.CSSProperties} />
                        </div>
                        <HudSparkles count={3} color="#a5d8ff" secondaryColor="#ffe066" size="xs" speed="calm" seed={33} />
                        <span className="hidden sm:flex absolute inset-0 px-1.5 items-center justify-end font-mono-num text-[8px] font-bold text-white drop-shadow">
                          EXP {Math.floor(expPct)}%
                        </span>
                      </div>

                      {/* Custom Stamina / Sinh Lực Bar with Smooth Low/Critical Pulsing Glow */}
                      {(() => {
                        const staminaPct = Math.max(0, Math.min(100, ((hud.stamina ?? 120) / Math.max(1, hud.maxStamina ?? 120)) * 100));
                        const isEnergyCritical = staminaPct <= 15;
                        const isEnergyLow = staminaPct <= 30;
                        return (
                          <div
                            className={`relative h-1.5 sm:h-2.5 bg-[#080a0e] border rounded overflow-hidden shadow-[inset_0_1px_4px_rgba(0,0,0,0.85)] mt-0.5 sm:mt-1 ${
                              isEnergyCritical
                                ? 'hud-critical-energy-glow border-[#ff6b6b]'
                                : isEnergyLow
                                  ? 'hud-low-energy-glow border-[#ffd43b]/80'
                                  : 'border-[#22d3ee]/60'
                            }`}
                          >
                            <div
                              className={`relative h-full bg-gradient-to-r ${
                                isEnergyCritical
                                  ? 'from-[#7f1d1d] via-[#dc2626] to-[#ff922b] hud-fill-pulse-glow'
                                  : isEnergyLow
                                    ? 'from-[#b45309] via-[#f59e0b] to-[#fde047] hud-fill-pulse-glow'
                                    : 'from-[#0369a1] via-[#0284c7] to-[#22d3ee]'
                              } transition-all duration-150 overflow-hidden`}
                              style={{
                                width: `${staminaPct}%`,
                                '--hud-fill-dur': isEnergyCritical ? '0.82s' : '1.45s',
                              } as React.CSSProperties}
                            >
                              <div className="vip-bar-sheen" />
                              <div
                                className="hud-bar-flow"
                                style={{ '--hud-flow-dur': isEnergyCritical ? '0.95s' : isEnergyLow ? '1.35s' : '3.6s' } as React.CSSProperties}
                              />
                            </div>
                            {isEnergyLow && (
                              <HudSparkles
                                count={isEnergyCritical ? 5 : 3}
                                color={isEnergyCritical ? '#ff6b6b' : '#ffd43b'}
                                secondaryColor={isEnergyCritical ? '#ffa94d' : '#22d3ee'}
                                size="xs"
                                speed={isEnergyCritical ? 'urgent' : 'normal'}
                                seed={39}
                              />
                            )}
                            <div className="absolute inset-0 px-1.5 flex items-center justify-between font-mono-num text-[8px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                              <span className="inline-flex items-center gap-0.5">
                                <Zap className={`w-2.5 h-2.5 ${isEnergyCritical ? 'text-[#ffa8a8]' : isEnergyLow ? 'text-[#ffe066]' : 'text-[#22d3ee]'}`} />
                                <span>SINH LỰC</span>
                              </span>
                              <span className={isEnergyLow ? 'hud-value-pulse' : ''} style={isEnergyLow ? ({ color: isEnergyCritical ? '#ffc9c9' : '#fff3bf', '--hud-pulse-dur': isEnergyCritical ? '0.82s' : '1.4s' } as React.CSSProperties) : undefined}>
                                {Math.ceil(hud.stamina ?? 120)} / {hud.maxStamina ?? 120}
                              </span>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Eclipse Valkyrie Solar <-> Eclipse Transformation Energy Gauge */}
                      {hud.valkyrieEnergy !== undefined && (() => {
                        const isEclipse = hud.valkyrieForm === 'eclipse';
                        const en = Math.max(0, Math.min(100, hud.valkyrieEnergy));
                        const cd = hud.valkyrieTransformCd || 0;
                        const canTransform = cd <= 0 && (isEclipse || en >= 20);
                        const isValkLow = isEclipse && en <= 25;
                        return (
                          <div className="flex items-center gap-1.5 mt-1 pointer-events-auto">
                            <div
                              className={`relative flex-1 h-3 bg-[#090612] border rounded overflow-hidden ${
                                isValkLow
                                  ? 'hud-critical-energy-glow border-[#ff6b6b]'
                                  : isEclipse
                                    ? 'border-[#c084fc] shadow-[0_0_8px_rgba(192,132,252,0.45)]'
                                    : 'border-[#ffd43b]/70'
                              }`}
                            >
                              <div
                                className={`relative h-full transition-all duration-150 overflow-hidden ${
                                  isEclipse
                                    ? 'bg-gradient-to-r from-[#6b21a8] via-[#c084fc] to-[#ff4d6d]'
                                    : 'bg-gradient-to-r from-[#d97706] via-[#f59e0b] to-[#fef08a]'
                                } ${isValkLow ? 'hud-fill-pulse-glow' : ''}`}
                                style={{ width: `${en}%`, '--hud-fill-dur': '0.9s' } as React.CSSProperties}
                              >
                                {isValkLow && (
                                  <div className="hud-bar-flow" style={{ '--hud-flow-dur': '1.0s' } as React.CSSProperties} />
                                )}
                              </div>
                              <div className="absolute inset-0 px-1.5 flex items-center justify-between font-mono-num text-[8px] font-black text-white drop-shadow">
                                <span>{isEclipse ? '🌑 NGUYỆT THỰC (+45% DMG)' : '☀️ THÁI DƯƠNG'}</span>
                                <span>{en}%</span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => sessionRef.current && triggerHeroTransform(sessionRef.current, persistRef.current, callbacksRef.current)}
                              disabled={!canTransform}
                              className={`px-1.5 py-0.5 rounded text-[8.5px] font-black border shrink-0 cursor-pointer ${
                                !canTransform
                                  ? 'bg-black/50 border-white/10 text-[#868e96] cursor-not-allowed'
                                  : isEclipse
                                  ? 'bg-[#f59f00] border-[#fff3bf] text-[#111412]'
                                  : 'bg-[#7950f2] border-[#e599f7] text-white animate-pulse'
                              }`}
                              title="Chuyển dạng Thái Dương / Nguyệt Thực [K]"
                            >
                              {cd > 0 ? `${cd.toFixed(1)}s` : '[K] ĐỔI DẠNG'}
                            </button>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Compact Companion Pet Live Status Strip */}
            {hud.petStatus && (
              <div className="hud-glass rounded-lg px-2.5 py-1.5 border border-[#38bdf8]/40 flex items-center gap-2 max-w-[300px] sm:max-w-[340px]">
                <div className="w-6 h-6 rounded-md bg-[#0b3954] border border-[#74c0fc]/50 flex items-center justify-center text-xs shrink-0">
                  🐾
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
                    <span className="truncate text-[#e0f2fe]">
                      {hud.petStatus.name}{' '}
                      <span className="text-[#ffd43b] font-mono-num">Lv.{hud.petStatus.level || 1}</span>
                    </span>
                    <span className="font-mono-num shrink-0" style={{ color: hud.petStatus.alive ? hud.petStatus.glowColor : '#ff8787' }}>
                      {hud.petStatus.alive
                        ? `${Math.round(hud.petStatus.hp)}/${Math.round(hud.petStatus.maxHp)}`
                        : `Hồi ${hud.petStatus.respawnTimer.toFixed(0)}s`}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-black/60 rounded-full overflow-hidden mt-0.5">
                    <div
                      className="h-full transition-all duration-150"
                      style={{
                        width: `${hud.petStatus.alive ? Math.max(0, Math.min(100, (hud.petStatus.hp / Math.max(1, hud.petStatus.maxHp)) * 100)) : 0}%`,
                        backgroundColor: hud.petStatus.alive ? hud.petStatus.glowColor : '#ff4d4f',
                      }}
                    />
                  </div>
                </div>
                <button
                  onClick={() => sessionRef.current && triggerPetActiveSkill(sessionRef.current, persistRef.current, callbacksRef.current)}
                  disabled={!hud.petStatus.alive || hud.petStatus.skillCd > 0}
                  className={`px-2 py-1 rounded text-[9px] font-black border shrink-0 cursor-pointer ${
                    !hud.petStatus.alive || hud.petStatus.skillCd > 0
                      ? 'bg-black/45 border-white/10 text-[#868e96]'
                      : 'bg-[#0284c7] border-[#bae6fd] text-white'
                  }`}
                  title={`${hud.petStatus.skillName} [Y]`}
                >
                  {hud.petStatus.skillCd > 0 ? `${hud.petStatus.skillCd.toFixed(1)}s` : '[Y] CHIÊU'}
                </button>
              </div>
            )}

            {/* Compact Tactical Status Strip */}
            <div className="hidden sm:flex flex-col gap-1 max-w-[300px] lg:max-w-[410px]">
              <div className="hud-glass rounded-lg px-2 py-1 flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                <span
                  className="px-1.5 py-0.5 rounded text-[#111412]"
                  style={{ backgroundColor: getDifficultyById(hud.difficulty).color }}
                >
                  {getDifficultyById(hud.difficulty).name}
                </span>
                <span
                  className="px-1.5 py-0.5 rounded text-[#111412]"
                  style={{ backgroundColor: getBiomeById(hud.biomeId).badgeColor }}
                >
                  {hud.biomeName}
                </span>
                {hud.inSpecialtyBiome && (
                  <span className="px-1.5 py-0.5 rounded bg-[#2b8a3e] text-[#d3f9d8] border border-[#69db7c]/60">
                    ★ SỞ TRƯỜNG
                  </span>
                )}
                <span
                  className={`px-1.5 py-0.5 rounded ${
                    hud.biomePenaltyActive
                      ? 'bg-[#4a181c]/90 text-[#ffc9c9]'
                      : 'bg-[#123023]/90 text-[#96f2d7]'
                  }`}
                >
                  {hud.biomeStatusLabel}
                </span>
                <span className="text-white/20">·</span>
                <span
                  className={
                    hud.weaponMode === 'sword'
                      ? 'text-[#ff8787]'
                      : hud.weaponMode === 'shield'
                      ? 'text-[#63e6be]'
                      : 'text-[#ffd43b]'
                  }
                >
                  {hud.weaponMode === 'sword'
                    ? 'Kiếm Cận Chiến'
                    : hud.weaponMode === 'shield'
                    ? hud.shieldName || 'Thế Khiên'
                    : hud.secondaryGunName
                    ? `Súng Đôi (+${hud.secondaryGunName})`
                    : 'Súng Chính'}
                </span>
                <span className="text-white/20">·</span>
                <span className={hud.manualAim ? 'text-[#ffd43b]' : 'text-[#9cb09e]'}>
                  {hud.manualAim ? 'Ngắm Chuột' : 'Tự Ngắm'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                {hud.isTank && (
                  <span
                    className={`px-2 py-0.5 text-[10px] font-bold rounded-md border ${
                      hud.tankHatchOpen
                        ? 'bg-[#3b270c]/90 text-[#ffe066] border-[#ffd43b]/60'
                        : 'bg-[#0e2a38]/90 text-[#74c0fc] border-[#22b8cf]/60'
                    }`}
                  >
                    {hud.tankHatchOpen ? 'Ngó lên (+25% Sức mạnh)' : 'Trong Xe Tăng (+26% Giáp)'}
                  </span>
                )}
                {(() => {
                  const isReloading = !!hud.gunReloading;
                  const ringPct = isReloading
                    ? Math.max(0, Math.min(1, hud.gunReloadPct || 0))
                    : Math.max(0, Math.min(1, hud.gunCharge / Math.max(1, hud.gunChargeMax)));
                  const ringR = 5.5;
                  const ringC = 2 * Math.PI * ringR;
                  const ringOff = ringC * (1 - ringPct);
                  return (
                    <span
                      className={`px-2 py-0.5 text-[10px] font-mono-num font-bold bg-[#0c1214]/90 border rounded-md flex items-center gap-1.5 transition-colors ${
                        isReloading
                          ? 'border-[#ffd43b]/70 text-[#fff3bf] shadow-[0_0_10px_rgba(255,212,59,0.28)]'
                          : 'border-white/15 text-[#ffa94d]'
                      }`}
                    >
                      <svg viewBox="0 0 14 14" className="w-3.5 h-3.5 -rotate-90 shrink-0" aria-hidden="true">
                        <circle cx="7" cy="7" r={ringR} fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
                        <circle
                          cx="7"
                          cy="7"
                          r={ringR}
                          fill="none"
                          stroke={isReloading ? '#ffd43b' : '#ff922b'}
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeDasharray={ringC}
                          strokeDashoffset={ringOff}
                          style={{ transition: 'stroke-dashoffset 60ms linear' }}
                        />
                      </svg>
                      <span>
                        {gunStats.isEmpty
                          ? hud.secondaryGunName
                            ? `Tay 2: ${hud.secondaryGunName}`
                            : 'Chưa gắn súng Tay 1'
                          : isReloading
                          ? `NẠP ĐẠN ${Math.round(ringPct * 100)}%`
                          : `${gunStats.gun.specialSkill.name}: ${hud.gunCharge}/${hud.gunChargeMax}`}
                      </span>
                      {!gunStats.isEmpty && (hud.gunMagMax || 0) > 0 && (
                        <span className={`text-[9px] px-1 rounded bg-black/50 ${isReloading ? 'text-[#ffd43b]' : 'text-[#cbd5e1]'}`}>
                          {hud.gunMagAmmo ?? hud.gunMagMax}/{hud.gunMagMax}
                        </span>
                      )}
                    </span>
                  );
                })()}
                {hud.vehicleAuxGunName && (
                  <span
                    className="px-2 py-0.5 text-[10px] font-bold bg-[#10242d]/90 text-[#99e9f2] border rounded-md"
                    style={{ borderColor: hud.vehicleAuxGunColor || '#22b8cf' }}
                  >
                    Pháo xe: {hud.vehicleAuxGunName}
                  </span>
                )}
                {hud.freezeGauge > 0 && hud.frozenTimer <= 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-mono-num font-bold bg-[#0c2d48] text-[#7dd3fc] border border-[#38bdf8]/60 rounded-md">
                    ❄️ Rét {Math.round(hud.freezeGauge)}%
                  </span>
                )}
                {hud.burnTimer > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-mono-num font-bold bg-[#5c190c] text-[#ffa94d] border border-[#ff6b00]/70 rounded-md">
                    🔥 Cháy {hud.burnTimer.toFixed(1)}s
                  </span>
                )}
                {hud.fireBoostActive && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#e8590c] text-white rounded-md">
                    +45% TỐC BẮN
                  </span>
                )}
                {hud.speedBoostActive && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#0c8599] text-[#e3fafc] rounded-md">
                    +45% TỐC CHẠY
                  </span>
                )}
                {hud.dmgBoostActive && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#c92a2a] text-[#ffe066] rounded-md">
                    +50% SÁT THƯƠNG
                  </span>
                )}
                {hud.comboKills >= 3 && (
                  <span
                    className={`relative overflow-hidden px-1.5 py-0.5 text-[10px] font-mono-num font-bold border rounded-md ${
                      hud.comboKills >= 15
                        ? 'bg-[#7f1d1d] text-[#ffe066] border-[#ffd43b] hud-combo-pulse'
                        : hud.comboKills >= 10
                        ? 'bg-[#5c2010]/95 text-[#ffe066] border-[#ff922b] hud-combo-pulse'
                        : 'bg-[#4a1a10]/90 text-[#ffe066] border-[#ff922b]/70'
                    }`}
                  >
                    {hud.comboKills >= 10 && (
                      <HudSparkles count={4} color="#ffd43b" secondaryColor="#ff6b6b" size="xs" speed={hud.comboKills >= 15 ? 'urgent' : 'normal'} seed={41} />
                    )}
                    <span className="relative z-10">
                      {hud.comboKills >= 15 ? `🔥 CUỒNG CHIẾN x${hud.comboKills}` : `COMBO x${hud.comboKills}`}
                    </span>
                  </span>
                )}
                {hud.overdriveActive && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#ff922b] text-[#111412] rounded-md">
                    QUÁ TẢI SÚNG
                  </span>
                )}
                {hud.hasMysticCircle && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#3c1557]/90 text-[#ffe066] border border-[#ffd43b]/70 rounded-md">
                    10★ VÒNG KỲ BÍ
                  </span>
                )}
                {hud.desertWindActive && (
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-[#5c3d10]/95 text-[#ffe066] border border-[#ffd43b] rounded-md">
                    BÃO CÁT THỔI LÙI
                  </span>
                )}
              </div>

              {/* Tank / Vehicle HP Bar & On-Foot Alert */}
              {(() => {
                const tankPct = hud.vehicleDestroyed ? 0 : Math.max(0, Math.min(100, (hud.vehicleHp / Math.max(1, hud.vehicleMaxHp)) * 100));
                const tankLow = hud.vehicleDestroyed || tankPct < 35;
                return (
              <div
                className={`relative overflow-hidden rounded-lg px-2.5 py-1.5 border-2 font-mono-num text-[10px] ${
                  hud.vehicleDestroyed
                    ? 'bg-[#3b0b12]/95 border-[#ff4d4f] text-[#ffe3e3] hud-critical-pulse'
                    : tankLow
                    ? 'bg-[#2b140d]/95 border-[#ff922b] text-[#ffe8cc] hud-critical-pulse'
                    : 'bg-[#0e1a24]/92 border-[#74c0fc]/60 text-[#d0ebff]'
                }`}
              >
                {tankLow && (
                  <HudSparkles count={5} color="#ff6b6b" secondaryColor="#ffa94d" size="xs" speed="urgent" seed={44} />
                )}
                <div className="relative z-10 flex items-center justify-between gap-2 font-bold leading-none mb-1">
                  <span>
                    {hud.vehicleDestroyed
                      ? '⚠️ ĐANG ĐI BỘ (XE ĐÃ HƯ · CHẬM & YẾU GIÁP!)'
                      : hud.activeHybridName
                      ? `⚡ HỢP THỂ: ${hud.activeHybridName}`
                      : `🛡️ XE TĂNG: ${hud.vehicleName}`}
                  </span>
                  <span>
                    {hud.vehicleDestroyed ? '0 HP' : `${hud.vehicleHp}/${hud.vehicleMaxHp}`}
                  </span>
                </div>
                <div className="relative z-10 w-full h-2 bg-black/75 rounded-xs overflow-hidden border border-white/15">
                  <div
                    className={`relative h-full transition-all duration-150 overflow-hidden ${
                      hud.vehicleDestroyed
                        ? 'bg-[#e03131]'
                        : tankLow
                        ? 'bg-gradient-to-r from-[#d9480f] to-[#ff922b]'
                        : 'bg-gradient-to-r from-[#228be6] to-[#66d9e8]'
                    }`}
                    style={{
                      width: `${tankPct}%`,
                    }}
                  >
                    <div className="hud-bar-flow" style={{ '--hud-flow-dur': tankLow ? '1.3s' : '3.2s' } as React.CSSProperties} />
                  </div>
                </div>
                {hud.activeHybridName && !hud.vehicleDestroyed && hud.activeHybridPassive && (
                  <div
                    className="relative z-10 mt-1 flex items-center justify-between gap-1.5 px-1.5 py-0.5 rounded bg-black/55 border border-white/15 text-[9.5px] font-black hud-stat-glow"
                    style={{
                      color: hud.activeHybridColorA || '#67e8f9',
                      borderColor: `${hud.activeHybridColorB || hud.activeHybridColorA || '#22d3ee'}66`,
                    }}
                  >
                    <span className="truncate">⚡ [SPACE] {hud.activeHybridPassive}</span>
                  </div>
                )}
                {hud.phase2Active && (
                  <div className="relative z-10 mt-1 text-[9.5px] font-black text-[#ffd43b]">
                    ⚡ ĐANG Ở PHASE 2 THỨC TỈNH!
                  </div>
                )}
                {!hud.phase2Active && hud.phase2Available && (
                  <div className="relative z-10 mt-1 text-[9.5px] font-bold text-[#8ce99a]">
                    ✓ Sẵn sàng hồi sinh Phase 2 khi chết
                  </div>
                )}
              </div>
                );
              })()}

              {/* 5 Vehicle Armor Plates HP Mini-Bars */}
              {hud.vehiclePlates.some((vp) => vp.equipped) && (
                <div className="hud-glass rounded-lg px-2 py-1 flex flex-wrap items-center gap-1.5">
                  {hud.vehiclePlates
                    .filter((vp) => vp.equipped)
                    .map((vp) => {
                      const pct = vp.broken ? 0 : Math.max(0, Math.min(100, (vp.hp / Math.max(1, vp.maxHp)) * 100));
                      return (
                        <div
                          key={vp.slot}
                          className={`px-1.5 py-0.5 rounded border text-[9px] font-mono-num flex flex-col min-w-[54px] ${
                            vp.broken
                              ? 'bg-[#2a0f12]/90 border-[#ff6b6b]/60 text-[#ffa8a8]'
                              : 'bg-[#0e1920]/90 border-[#74c0fc]/45 text-[#d0ebff]'
                          }`}
                          title={`${vp.name}: ${vp.broken ? 'Đã vỡ!' : `${Math.ceil(vp.hp)}/${vp.maxHp} HP`}`}
                        >
                          <div className="flex items-center justify-between gap-1 font-bold leading-none">
                            <span>{vp.name}</span>
                            <span>{vp.broken ? 'VỠ' : `${Math.ceil(vp.hp)}`}</span>
                          </div>
                          <div className="w-full h-1 bg-black/70 rounded-xs overflow-hidden mt-0.5">
                            <div
                              className={`h-full transition-all duration-150 ${
                                vp.broken ? 'bg-[#e03131]' : pct < 50 ? 'bg-[#ff922b]' : 'bg-[#51cf66]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}

              <ActiveSkillsStrip skills={hud.activeSkills} />
            </div>

            {/* Awakened Weapons Fusion Strip (dual-color glow for custom fused weapons) */}
            {hud.awakenedWeapons && hud.awakenedWeapons.length > 0 && (
              <div className="flex flex-wrap items-center gap-1 max-w-[180px] sm:max-w-[390px]">
                {hud.awakenedWeapons.map((aw, awIdx) => (
                  <span
                    key={aw.id}
                    className="relative overflow-hidden hud-aura-breath px-1.5 sm:px-2 py-0.5 rounded-md border text-[8.5px] sm:text-[9.5px] font-black text-[#111412] shadow-md flex items-center gap-1"
                    style={{
                      background: aw.colorB
                        ? `linear-gradient(110deg, ${aw.color}, ${aw.colorB})`
                        : aw.color,
                      borderColor: '#fff3bf',
                      boxShadow: `0 0 12px ${aw.color}90`,
                    }}
                    title={`Vũ Khí Thức Tỉnh: ${aw.name}`}
                  >
                    <HudSparkles count={3} color="#fff9db" secondaryColor={aw.colorB || aw.color} size="xs" speed="normal" seed={60 + awIdx} />
                    <span className="relative z-10">✨ {aw.name}</span>
                  </span>
                ))}
              </div>
            )}

            {/* Active Mystery Shrine Boons & Curses Countdown Chips */}
            {hud.activeShrineMods && hud.activeShrineMods.length > 0 && (
              <div className="flex flex-wrap items-center gap-1 max-w-[200px] sm:max-w-[400px]">
                {hud.activeShrineMods.map((mod) => (
                  <span
                    key={mod.id}
                    className={`relative overflow-hidden hud-aura-breath px-1.5 sm:px-2 py-0.5 rounded-md border text-[8.5px] sm:text-[9.5px] font-bold flex items-center gap-1 shadow-md ${
                      mod.kind === 'curse'
                        ? 'bg-[#3b0a14]/90 border-[#f43f5e] text-[#fda4af] shadow-[0_0_10px_rgba(244,63,94,0.45)]'
                        : 'bg-[#1f1035]/90 border-[#c084fc] text-[#f3e8ff] shadow-[0_0_10px_rgba(192,132,252,0.4)]'
                    }`}
                  >
                    <span className="font-black">{mod.kind === 'curse' ? '☠' : '⛩'}</span>
                    <span className="truncate max-w-[130px] sm:max-w-[180px]">{mod.label}</span>
                    <span className="font-mono-num text-[8px] opacity-85">
                      {Math.ceil(mod.remainingSec)}s
                    </span>
                    <span
                      className="absolute bottom-0 left-0 h-[2px]"
                      style={{
                        width: `${Math.round(mod.ratio * 100)}%`,
                        backgroundColor: mod.kind === 'curse' ? '#f43f5e' : mod.color,
                      }}
                    />
                  </span>
                ))}
              </div>
            )}

            {/* Free-Form Max-Level Weapon Fusion Trigger Button */}
            {((hud.fusionReadyCount || 0) > 0 || (hud.fusionCandidates?.length || 0) >= 1) && (
              <button
                type="button"
                onClick={openFusionForge}
                className={`pointer-events-auto self-start px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg border text-[9px] sm:text-[10.5px] font-black flex items-center gap-1 cursor-pointer transition-all active:scale-95 ${
                  (hud.fusionReadyCount || 0) > 0
                    ? 'bg-gradient-to-r from-[#f59f00] via-[#ec4899] to-[#7c3aed] border-[#fff3bf] text-white shadow-[0_0_16px_rgba(236,72,153,0.65)] animate-pulse'
                    : 'hud-glass border-white/20 text-[#d0bfff] hover:border-[#ffd43b]/70'
                }`}
                title="Ghép 2 kỹ năng/vũ khí cấp tối đa thành Vũ Khí Thức Tỉnh [N]"
              >
                <Sparkles className="w-3 h-3" />
                <span>
                  {(hud.fusionReadyCount || 0) > 0
                    ? `HỢP THỂ (${hud.fusionReadyCount}) [N]`
                    : `Lõi Max: ${hud.fusionCandidates?.length || 0}/2`}
                </span>
              </button>
            )}
          </div>

          {/* Center Sovereign Boss Health Bar with Horned Demon King Skull, Soul Crystals & Pitch-Black Life 2 State */}
          {hud.activeBoss && (() => {
            const boss = hud.activeBoss;
            const isLife2 = boss.bossLife === 2;
            const isDemonKing = boss.bossVariant === 'demon_king';
            const hpPct = Math.max(0, Math.min(100, (boss.hp / Math.max(1, boss.maxHp)) * 100));
            const trailPct = Math.max(hpPct, Math.min(100, bossTrailPct));
            const armorPctLabel = boss.bossArmorPct && boss.bossArmorPct > 0 ? Math.round(boss.bossArmorPct * 100) : 0;
            return (
              <div
                className={`hidden lg:flex flex-col items-center relative w-full max-w-[min(480px,40vw)] px-8 xl:px-11 pt-4 pb-4 border-2 rounded-xl transition-all duration-200 ${
                  isLife2
                    ? 'bg-gradient-to-b from-[#12030d]/98 via-[#070107]/98 to-[#010002]/98 border-[#ff1e3c] shadow-[0_0_60px_rgba(255,30,60,0.92),inset_0_1px_0_rgba(255,30,60,0.35)] horror-heartbeat-anim'
                    : isDemonKing
                    ? 'bg-gradient-to-b from-[#2f050b]/98 via-[#140205]/98 to-[#070002]/98 border-[#ff4d4f] shadow-[0_0_52px_rgba(255,42,75,0.88),inset_0_1px_0_rgba(255,212,59,0.28)]'
                    : 'bg-gradient-to-b from-[#2b090e]/96 via-[#160407]/96 to-[#090103]/96 border-[#e03131] shadow-[0_12px_40px_rgba(0,0,0,0.92),0_0_32px_rgba(224,49,49,0.55)]'
                }`}
              >
                {/* Ambient Rising Sparks behind Boss Frame */}
                <HudSparkles
                  count={isLife2 ? 12 : 8}
                  color={isLife2 ? '#ff1e3c' : '#ff922b'}
                  secondaryColor={isLife2 ? '#c084fc' : '#ffd43b'}
                  size="sm"
                  speed={isLife2 ? 'urgent' : 'normal'}
                  className="rounded-xl"
                  seed={77}
                />

                {/* Sovereign Metallic Corner Brackets */}
                <span className={`absolute top-1 left-1 w-3.5 h-3.5 border-t-2 border-l-2 pointer-events-none ${isLife2 ? 'border-[#ff1e3c]' : 'border-[#ffd43b]'}`} />
                <span className={`absolute top-1 right-1 w-3.5 h-3.5 border-t-2 border-r-2 pointer-events-none ${isLife2 ? 'border-[#ff1e3c]' : 'border-[#ffd43b]'}`} />
                <span className={`absolute bottom-1 left-1 w-3.5 h-3.5 border-b-2 border-l-2 pointer-events-none ${isLife2 ? 'border-[#ff1e3c]' : 'border-[#ffd43b]'}`} />
                <span className={`absolute bottom-1 right-1 w-3.5 h-3.5 border-b-2 border-r-2 pointer-events-none ${isLife2 ? 'border-[#ff1e3c]' : 'border-[#ffd43b]'}`} />

                {/* Top Heraldic Hellfire Crest along Top Frame */}
                <div className={`absolute -top-6 inset-x-8 flex justify-around pointer-events-none overflow-visible ${isLife2 ? 'void-flame-anim' : 'hell-flame-anim'}`}>
                  {Array.from({ length: isDemonKing || isLife2 ? 11 : 7 }).map((_, fIdx) => (
                    <svg key={fIdx} viewBox="0 0 24 34" className="w-4 h-7 sm:w-5 sm:h-8" style={{ animationDelay: `${(fIdx * 0.14) % 0.85}s` }}>
                      <path
                        d="M12 0 C15 7, 24 13, 21 25 C18 33, 6 33, 3 25 C0 17, 9 11, 12 0 Z"
                        fill={isLife2 ? (fIdx % 2 === 0 ? '#ff1e3c' : '#7950f2') : (fIdx % 2 === 0 ? '#ff2a4b' : '#ff922b')}
                      />
                      <path
                        d="M12 7 C14 13, 20 17, 18 25 C16 29, 8 29, 6 25 C4 19, 10 15, 12 7 Z"
                        fill={isLife2 ? '#ffffff' : '#ffd43b'}
                      />
                    </svg>
                  ))}
                </div>

                {/* Boss Header: Rank Emblem, Boss Name, 2-Life Soul Crystals, Armor & Tabular HP Readout */}
                <div className="w-full flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 mb-2.5 pl-9 pr-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 text-[9px] sm:text-[10px] font-arcade font-black tracking-widest rounded border ${
                        isLife2
                          ? 'bg-[#090207] text-[#ff4d6d] border-[#ff1e3c] shadow-[0_0_12px_rgba(255,30,60,0.7)]'
                          : isDemonKing
                          ? 'bg-[#3d0610] text-[#ffd43b] border-[#ffd43b]/80'
                          : 'bg-[#2b090e] text-[#ffa8a8] border-[#e03131]/70'
                      }`}
                    >
                      {isLife2 ? 'QUỶ VƯƠNG · MẠNG 2' : isDemonKing ? 'QUỶ VƯƠNG' : 'ĐẠI BOSS'}
                    </span>
                    <span
                      className={`text-xs sm:text-sm font-arcade font-black tracking-wider ${
                        isLife2
                          ? 'text-[#ff4d6d] drop-shadow-[0_0_12px_rgba(255,30,60,0.95)]'
                          : isDemonKing
                          ? 'text-[#ffe066] drop-shadow-[0_0_10px_rgba(255,212,59,0.75)]'
                          : 'text-[#fff5f5] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]'
                      }`}
                    >
                      {boss.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {/* 2-Life Phylactery Crystals */}
                    {boss.hasSecondLife && (
                      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-black/70 border border-white/15">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-300">MẠNG</span>
                        <span
                          title="Mạng 1"
                          className={`inline-block w-2.5 h-2.5 rotate-45 border ${
                            isLife2
                              ? 'bg-slate-800 border-slate-600 opacity-50'
                              : 'bg-[#ffd43b] border-[#fff3bf] shadow-[0_0_8px_#ffd43b]'
                          }`}
                        />
                        <span
                          title="Mạng 2 Hắc Ám"
                          className={`inline-block w-2.5 h-2.5 rotate-45 border ${
                            isLife2
                              ? 'bg-[#090207] border-[#ff1e3c] shadow-[0_0_10px_#ff1e3c]'
                              : 'bg-[#ff1e3c] border-[#ffa8a8] shadow-[0_0_8px_#ff1e3c]'
                          }`}
                        />
                      </div>
                    )}

                    {armorPctLabel > 0 && (
                      <span className="text-[10px] font-bold text-[#d0bfff] bg-[#1b0c26] border border-[#9c36b5]/60 px-1.5 py-0.5 rounded">
                        GIÁP +{armorPctLabel}%
                      </span>
                    )}

                    <div className="font-mono-num text-[11px] sm:text-xs font-black text-[#ffe3e3] tracking-tight">
                      <span>{Math.ceil(boss.hp).toLocaleString()}</span>
                      <span className="text-slate-400 mx-1">/</span>
                      <span className="text-slate-300">{Math.ceil(boss.maxHp).toLocaleString()}</span>
                      <span className={`ml-1.5 ${isLife2 ? 'text-[#ff4d6d]' : 'text-[#ffd43b]'}`}>
                        ({hpPct.toFixed(1)}%)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Armored HP Track with Horned Demon King Skull & Fang Jaws */}
                <div className="relative flex items-center pl-9 pr-3 py-1">
                  {/* Grand Horned Demon King Skull Clamping Left Edge */}
                  <div className="absolute -left-9 -top-5 w-20 h-18 z-30 pointer-events-none select-none skull-gnash-anim demon-skull-pulse drop-shadow-[0_6px_16px_rgba(0,0,0,1)]">
                    <svg viewBox="0 0 80 72" className="w-full h-full overflow-visible">
                      {/* Swept Demon King Obsidian Horns */}
                      <path
                        d="M20 18 Q-10 -10 3 -30 Q19 -20 27 10 Z"
                        fill={isLife2 ? '#080308' : '#2b060d'}
                        stroke={isLife2 ? '#ff1e3c' : '#ffd43b'}
                        strokeWidth="2.4"
                      />
                      <path
                        d="M60 18 Q90 -10 77 -30 Q61 -20 53 10 Z"
                        fill={isLife2 ? '#080308' : '#2b060d'}
                        stroke={isLife2 ? '#ff1e3c' : '#ffd43b'}
                        strokeWidth="2.4"
                      />
                      <path d="M13 -13 Q20 -6 22 6" stroke={isLife2 ? '#a855f7' : '#ff922b'} strokeWidth="1.8" fill="none" />
                      <path d="M67 -13 Q60 -6 58 6" stroke={isLife2 ? '#a855f7' : '#ff922b'} strokeWidth="1.8" fill="none" />

                      {/* Angular Armored Demonic Skull Cranium */}
                      <polygon
                        points="40,3 54,10 64,24 58,40 48,45 40,40 32,45 22,40 16,24 26,10"
                        fill={isLife2 ? '#12040d' : '#7f0a14'}
                        stroke={isLife2 ? '#ff1e3c' : '#ffd43b'}
                        strokeWidth="2.4"
                      />
                      {/* Carved Crown Sigil */}
                      <polygon points="40,10 44,21 33,14 47,14 36,21" fill="none" stroke={isLife2 ? '#ff1e3c' : '#ffd43b'} strokeWidth="1.3" />

                      {/* Cheekbone Razor Horns */}
                      <polygon points="16,24 2,30 18,35" fill={isLife2 ? '#090105' : '#9b111e'} stroke="#ff1e3c" strokeWidth="1.7" />
                      <polygon points="64,24 78,30 62,35" fill={isLife2 ? '#090105' : '#9b111e'} stroke="#ff1e3c" strokeWidth="1.7" />

                      {/* Sunken Eye Sockets & Blazing Pupils */}
                      <polygon points="25,20 34,22 31,30 22,28" fill="#040106" stroke="#ff1e3c" strokeWidth="1.4" />
                      <polygon points="55,20 46,22 49,30 58,28" fill="#040106" stroke="#ff1e3c" strokeWidth="1.4" />
                      <circle cx="28" cy="25" r="3.2" fill="#ff1e3c" />
                      <circle cx="52" cy="25" r="3.2" fill="#ff1e3c" />
                      <circle cx="28" cy="25" r="1.6" fill="#ffd43b" />
                      <circle cx="52" cy="25" r="1.6" fill="#ffd43b" />

                      {/* Inverted Nasal Cavity */}
                      <polygon points="40,28 36,34 44,34" fill="#040106" />

                      {/* Heavy Jaw & Fangs */}
                      <polygon
                        points="24,44 28,62 52,62 56,44 49,48 40,46 31,48"
                        fill={isLife2 ? '#0b0208' : '#4a050c'}
                        stroke={isLife2 ? '#ff1e3c' : '#dc2626'}
                        strokeWidth="2.2"
                      />
                      <polygon points="28,47 31,37 34,47" fill="#ffffff" stroke="#ff1e3c" strokeWidth="0.9" />
                      <polygon points="37,46 40,35 43,46" fill="#ffffff" stroke="#ff1e3c" strokeWidth="0.9" />
                      <polygon points="46,47 49,37 52,47" fill="#ffffff" stroke="#ff1e3c" strokeWidth="0.9" />
                    </svg>
                  </div>

                  {/* Upper & Lower Spiked Jaw Rails */}
                  <div className="absolute -top-2 left-8 right-1 z-25 pointer-events-none select-none flex items-start justify-between">
                    <svg viewBox="0 0 420 14" preserveAspectRatio="none" className="w-full h-3.5 overflow-visible">
                      <path d="M0 2 L420 2 L414 7 L0 7 Z" fill={isLife2 ? '#15030b' : '#590811'} stroke={isLife2 ? '#ff1e3c' : '#dc2626'} strokeWidth="1.4" />
                      {Array.from({ length: 20 }).map((_, fIdx) => (
                        <polygon
                          key={fIdx}
                          points={`${14 + fIdx * 20},5 ${18 + fIdx * 20},13 ${22 + fIdx * 20},5`}
                          fill="#f8f9fa"
                          stroke="#0a0104"
                          strokeWidth="0.8"
                        />
                      ))}
                    </svg>
                  </div>
                  <div className="absolute -bottom-2 left-8 right-1 z-25 pointer-events-none select-none flex items-end justify-between">
                    <svg viewBox="0 0 420 14" preserveAspectRatio="none" className="w-full h-3.5 overflow-visible">
                      <path d="M0 12 L420 12 L414 7 L0 7 Z" fill={isLife2 ? '#15030b' : '#590811'} stroke={isLife2 ? '#ff1e3c' : '#dc2626'} strokeWidth="1.4" />
                      {Array.from({ length: 20 }).map((_, fIdx) => (
                        <polygon
                          key={fIdx}
                          points={`${14 + fIdx * 20},9 ${18 + fIdx * 20},1 ${22 + fIdx * 20},9`}
                          fill="#f8f9fa"
                          stroke="#0a0104"
                          strokeWidth="0.8"
                        />
                      ))}
                    </svg>
                  </div>

                  {/* Right End Obsidian Clasp */}
                  <div className="absolute -right-3.5 top-1/2 -translate-y-1/2 w-7 h-10 z-30 pointer-events-none">
                    <svg viewBox="0 0 28 36" className="w-full h-full">
                      <polygon
                        points="0,2 26,18 0,34 8,18"
                        fill={isLife2 ? '#080209' : '#4a050c'}
                        stroke={isLife2 ? '#ff1e3c' : '#ffd43b'}
                        strokeWidth="2.2"
                      />
                      <circle cx="10" cy="18" r="2.5" fill="#ff1e3c" />
                    </svg>
                  </div>

                  {/* Armored HP Track + Delayed Damage Trail + Pitch-Black Life 2 Fill */}
                  <div
                    className={`relative w-full h-8 rounded overflow-hidden border-2 shadow-[inset_0_3px_12px_rgba(0,0,0,1)] ${
                      isLife2
                        ? 'bg-[#2a0511] border-[#ff1e3c] shadow-[0_0_28px_rgba(255,30,60,0.85)]'
                        : isDemonKing
                        ? 'bg-[#1a0307] border-[#ffd43b] shadow-[0_0_24px_rgba(255,42,75,0.68)]'
                        : 'bg-[#160406] border-[#e03131] shadow-[0_0_18px_rgba(224,49,49,0.5)]'
                    }`}
                  >
                    {/* Delayed Damage Trail Bar */}
                    <div
                      className={`absolute inset-y-0 left-0 transition-all duration-500 ease-out ${
                        isLife2 ? 'bg-[#ff1e3c]/65' : 'bg-[#ffe066]/70'
                      }`}
                      style={{ width: `${trailPct}%` }}
                    />

                    {/* Active HP Fill: Pitch-Black Obsidian in Life 2, Molten Crimson-Gold in Life 1 */}
                    <div
                      className={`relative h-full transition-all duration-150 overflow-hidden ${
                        isLife2
                          ? 'bg-gradient-to-r from-[#000000] via-[#07030a] via-[#120412] to-[#260312] border-r-2 border-[#ff1e3c] shadow-[inset_0_0_14px_rgba(255,30,60,0.45)]'
                          : isDemonKing
                          ? 'bg-gradient-to-r from-[#3b030c] via-[#991b1b] via-[#ef4444] to-[#f97316] border-r-2 border-[#fff3bf]'
                          : 'bg-gradient-to-r from-[#5c0612] via-[#b91c1c] via-[#ef4444] to-[#fbbf24] border-r-2 border-[#fff3bf]'
                      }`}
                      style={{ width: `${hpPct}%` }}
                    >
                      <div className="vip-bar-sheen" />
                      <div className="hud-bar-flow" style={{ '--hud-flow-dur': isLife2 ? '1.4s' : '2.2s' } as React.CSSProperties} />
                      {isLife2 ? (
                        <>
                          <div className="absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-[#ff1e3c] via-[#a855f7] to-[#ff1e3c]" />
                          <div className="absolute inset-x-0 bottom-0 h-[2.5px] bg-gradient-to-r from-[#ff1e3c] via-[#a855f7] to-[#ff1e3c]" />
                          <div className="absolute right-0 inset-y-0 w-1 bg-[#ffffff]/80 shadow-[0_0_8px_#ff1e3c]" />
                        </>
                      ) : (
                        <>
                          <div className="absolute inset-x-0 top-0 h-[2px] bg-[#ffd43b]" />
                          <div className="absolute inset-x-0 bottom-0 h-[2px] bg-[#991b1b]" />
                        </>
                      )}
                    </div>

                    {/* 10% Minor Ticks + 25%/50%/75% Phase Dividers */}
                    <div className="absolute inset-0 grid grid-cols-10 pointer-events-none">
                      {Array.from({ length: 9 }).map((_, nIdx) => (
                        <div key={nIdx} className="border-r border-black/55" />
                      ))}
                    </div>
                    <div className="absolute inset-0 pointer-events-none">
                      {[25, 50, 75].map((mark) => (
                        <div
                          key={mark}
                          style={{ left: `${mark}%` }}
                          className={`absolute inset-y-0 w-[1.5px] ${
                            isLife2 ? 'bg-[#ff1e3c]/50' : 'bg-[#ffd43b]/45'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Right Controls (Compact Bar + Collapsible Utility Menu) & Tactical Mini-Radar */}
          <div className="pointer-events-auto relative flex flex-col items-end gap-1 sm:gap-2 max-w-[48vw] sm:max-w-none">
            <div className="flex items-center justify-end gap-1 sm:gap-1.5">
              <div className="hud-glass px-1.5 py-1 sm:px-2.5 sm:py-1.5 rounded-lg flex items-center gap-1 text-[10px] sm:text-sm border-[#ffd43b]/35" title="Xu vàng">
                <span className="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#ffd43b] shadow-[0_0_6px_rgba(255,212,59,0.5)]" />
                <span className="font-mono-num text-[#ffd43b] font-bold">{hud.totalCoins.toLocaleString()}</span>
              </div>
              {viewSettings.showFps && (
                <div
                  className={`hud-glass px-1.5 py-1 sm:px-2 sm:py-1.5 rounded-lg text-[9px] sm:text-[11px] font-mono-num font-bold border ${
                    fpsDisplay >= 50
                      ? 'text-[#69db7c] border-[#51cf66]/40'
                      : fpsDisplay >= 30
                      ? 'text-[#ffd43b] border-[#ffd43b]/40'
                      : 'text-[#ff8787] border-[#ff6b6b]/45'
                  }`}
                  title="Tốc độ khung hình (FPS)"
                >
                  {fpsDisplay} FPS
                </div>
              )}
              <button
                onClick={togglePause}
                className="pixel-btn min-h-[29px] min-w-[29px] p-1 sm:min-h-[36px] sm:min-w-[36px] sm:p-2 bg-[#1c2621] text-white flex items-center justify-center"
                title="Tạm dừng"
                aria-label="Tạm dừng"
              >
                <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
              <button
                onClick={() => {
                  audioEngine.uiClick();
                  setUtilityMenuOpen((v) => !v);
                }}
                className={`pixel-btn min-h-[29px] min-w-[29px] p-1 sm:min-h-[36px] sm:min-w-[36px] sm:p-2 flex items-center justify-center ${
                  utilityMenuOpen ? 'bg-[#1d3557] text-[#67e8f9] ring-1 ring-[#22d3ee]/60' : 'bg-[#1c2529] text-[#d0ebff]'
                }`}
                title="Tiện ích & Tài nguyên"
                aria-label="Mở menu tiện ích"
              >
                {utilityMenuOpen ? <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <MoreVertical className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
              </button>
            </div>

            {utilityMenuOpen && (
              <div className="hud-glass rounded-xl p-2.5 border border-white/20 bg-[#0c1317]/95 shadow-2xl flex flex-col gap-2 min-w-[205px] z-30">
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  <div className="px-2 py-1 rounded-lg bg-black/40 border border-[#22d3ee]/35 flex items-center gap-1.5" title="Kim cương">
                    <Diamond className="w-3.5 h-3.5 text-[#22d3ee]" />
                    <span className="font-mono-num text-[#67e8f9] font-bold">{hud.totalDiamonds}</span>
                  </div>
                  <div className="px-2 py-1 rounded-lg bg-black/40 border border-[#fcc419]/35 flex items-center gap-1.5" title="Chìa Gacha">
                    <KeyRound className="w-3.5 h-3.5 text-[#ffd43b]" />
                    <span className="font-mono-num text-[#ffe066] font-bold">{hud.totalGachaKeys}</span>
                  </div>
                  {(hud.runArmorFragments > 0 || hud.lootedArmorsCount > 0) && (
                    <div className="px-2 py-1 rounded-lg bg-black/40 border border-[#b15cff]/40 flex items-center gap-1.5 col-span-2">
                      <Hammer className="w-3.5 h-3.5 text-[#e599f7]" />
                      <span className="font-mono-num text-[#e599f7] font-bold">
                        {hud.runArmorFragments} mảnh{hud.lootedArmorsCount > 0 ? ` (+${hud.lootedArmorsCount} giáp)` : ''}
                      </span>
                    </div>
                  )}
                  {persistState.selectedHeroId === 'abyss_sovereign' && (
                    <div className="px-2 py-1 rounded-lg bg-black/40 border border-[#ff2a4b]/40 flex items-center gap-1.5 col-span-2">
                      <Skull className="w-3.5 h-3.5 text-[#ff4d6d]" />
                      <span className="font-mono-num text-[#ffa8a8] font-bold">{hud.runSkulls} đầu lâu</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between rounded-lg bg-black/40 border border-white/10 overflow-hidden">
                  <button
                    onClick={() => adjustZoom(-0.1)}
                    className="px-2.5 py-1.5 text-[#bfd0c6] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    title="Thu nhỏ camera"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[11px] font-mono-num font-bold text-[#e5dbff]">
                    Zoom {Math.round(viewSettings.cameraZoom * 100)}%
                  </span>
                  <button
                    onClick={() => adjustZoom(0.1)}
                    className="px-2.5 py-1.5 text-[#bfd0c6] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    title="Phóng to camera"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  <button
                    onClick={() => {
                      audioEngine.uiClick();
                      setSettingsOpen((v) => !v);
                      setUtilityMenuOpen(false);
                    }}
                    className={`pixel-btn min-h-[36px] p-1.5 flex items-center justify-center ${
                      settingsOpen ? 'bg-[#3b2978] text-[#ffd43b]' : 'bg-[#1c2529] text-[#d0ebff]'
                    }`}
                    title="Cài đặt hiển thị"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setShowJoystick((v) => !v)}
                    className={`pixel-btn min-h-[36px] p-1.5 flex items-center justify-center ${
                      showJoystick ? 'bg-[#1c3229] text-[#69db7c]' : 'bg-[#1c2529] text-[#9cb09e]'
                    }`}
                    title="Cần gạt ảo"
                  >
                    <Gamepad2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={onToggleSound}
                    className="pixel-btn min-h-[36px] p-1.5 bg-[#1c2529] text-white flex items-center justify-center"
                    title={persistState.soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                  >
                    {persistState.soundEnabled ? (
                      <Volume2 className="w-4 h-4" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-[#ff8787]" />
                    )}
                  </button>
                  <button
                    onClick={onToggleFullscreen}
                    className="pixel-btn min-h-[36px] p-1.5 bg-[#3b2978] text-white flex items-center justify-center"
                    title="Toàn màn hình"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Tactical Radar */}
            <div
              className="pointer-events-none relative w-14 h-14 sm:w-24 sm:h-24 hud-glass rounded-xl overflow-hidden border-[#38d9a9]/30"
              aria-label="Radar chiến thuật"
            >
              <div className="absolute inset-2 rounded-full border border-white/[0.08]" />
              <div className="absolute inset-5 rounded-full border border-white/[0.06]" />
              <div className="absolute inset-x-0 top-1/2 h-px bg-white/10" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-white/10" />
              <div className="absolute left-1/2 top-1/2 w-2 h-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#69db7c] shadow-[0_0_6px_#69db7c]" />
              {hud.radarBlips.map((b, idx) => (
                <div
                  key={idx}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 ${
                    b.kind === 'boss'
                      ? 'w-2.5 h-2.5 bg-[#ff4d4d] border border-[#ffd43b] rotate-45 z-10 shadow-[0_0_10px_#ff4d4d] hud-radar-ping'
                      : b.kind === 'god_chest'
                      ? 'w-2.5 h-2.5 bg-[#ffe066] border border-white rotate-45 z-10'
                      : b.kind === 'armor_loot'
                      ? 'w-2.5 h-2.5 bg-[#e599f7] border border-[#ffd43b] rotate-45 z-10'
                      : b.kind === 'shrine'
                      ? 'w-2.5 h-2.5 bg-[#c084fc] border border-[#fef08a] rotate-45 z-10 animate-pulse shadow-[0_0_8px_#c084fc]'
                      : b.kind === 'diamond'
                      ? 'w-2 h-2 bg-[#22d3ee] border border-white rotate-45 z-10'
                      : b.kind === 'skull'
                      ? 'w-2 h-2 rounded-full bg-[#ff2a4b] border border-white'
                      : b.kind === 'pickup'
                      ? 'w-1.5 h-1.5 bg-[#ffd43b] rounded-xs'
                      : 'w-1.5 h-1.5 rounded-full bg-[#ffa8a8]/75'
                  }`}
                  style={{
                    left: `${50 + b.dx * 42}%`,
                    top: `${50 + b.dy * 42}%`,
                  }}
                />
              ))}
              <span className="absolute bottom-1 right-1.5 text-[8px] font-mono-num tracking-wider text-[#9cb09e]">
                RADAR
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Mobile & Tablet Compact Boss Bar */}
      {hud?.activeBoss && (() => {
        const b = hud.activeBoss;
        const isLife2 = b.bossLife === 2;
        const pct = Math.max(0, Math.min(100, (b.hp / Math.max(1, b.maxHp)) * 100));
        return (
          <div className="pointer-events-none lg:hidden absolute top-[96px] sm:top-[155px] left-1/2 -translate-x-1/2 z-10">
            <div
              className={`relative overflow-hidden px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg border-2 ${
                isLife2
                  ? 'bg-[#0b0208]/95 border-[#ff1e3c] shadow-[0_0_24px_rgba(255,30,60,0.65)] hud-critical-pulse'
                  : 'bg-[#230e11]/95 border-[#ffd43b] shadow-[0_0_16px_rgba(255,42,75,0.45)]'
              }`}
            >
              <HudSparkles
                count={isLife2 ? 7 : 5}
                color={isLife2 ? '#ff1e3c' : '#ff922b'}
                secondaryColor={isLife2 ? '#c084fc' : '#ffd43b'}
                size="xs"
                speed={isLife2 ? 'urgent' : 'normal'}
                seed={88}
              />
              <div className="relative z-10 text-[9.5px] sm:text-[11px] font-arcade font-bold text-[#ffe066] text-center mb-0.5 sm:mb-1 flex items-center justify-center gap-1 whitespace-nowrap">
                <Skull className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${isLife2 ? 'text-[#ff1e3c]' : 'text-[#ff4d4f]'}`} />
                <span>{isLife2 ? 'MẠNG 2 · ' : ''}{b.name}</span>
                <span className="font-mono-num text-[9px] sm:text-[10px] text-[#ffa8a8]">{pct.toFixed(0)}%</span>
              </div>
              <div className="relative z-10 w-44 sm:w-72 h-2 sm:h-3 bg-[#120b0b] border border-[#ffd43b]/70 rounded-sm overflow-hidden">
                <div
                  className={`relative h-full transition-all duration-150 overflow-hidden ${
                    isLife2
                      ? 'bg-gradient-to-r from-[#050107] via-[#4a041a] to-[#ff1e3c]'
                      : 'bg-gradient-to-r from-[#a61e1e] via-[#ff2a4b] to-[#ff922b]'
                  }`}
                  style={{ width: `${pct}%` }}
                >
                  <div className="hud-bar-flow" style={{ '--hud-flow-dur': isLife2 ? '1.3s' : '2.1s' } as React.CSSProperties} />
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Virtual Joystick for Touch Devices (Native non-passive touch listeners for reliable mobile movement) */}
      {showJoystick && (
        <div
          ref={joystickRef}
          className="fixed bottom-3 left-3 sm:bottom-6 sm:left-6 w-[84px] h-[84px] sm:w-32 sm:h-32 rounded-full bg-black/45 border-2 border-[#ffd43b]/50 z-20 flex items-center justify-center touch-none select-none backdrop-blur-xs shadow-2xl"
          title="Cần gạt di chuyển"
        >
          <div className="absolute inset-0 flex items-center justify-between px-1.5 sm:px-2 text-[8px] sm:text-[10px] font-mono-num text-white/35 pointer-events-none select-none">
            <span>◀</span>
            <span>▶</span>
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-between py-1.5 sm:py-2 text-[8px] sm:text-[10px] font-mono-num text-white/35 pointer-events-none select-none">
            <span>▲</span>
            <span>▼</span>
          </div>
          <div
            ref={knobRef}
            className={`w-9 h-9 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-[#ffd43b] to-[#f59f00] border-2 border-[#0e120f] shadow-lg flex items-center justify-center font-bold text-[#111412] text-[10px] sm:text-xs pointer-events-none ${
              joystickDragging ? '' : 'transition-transform duration-100'
            }`}
          >
            ✦
          </div>
        </div>
      )}

      {/* Unified Bottom-Right Tactical & Skill Dock Stack (Compact on Mobile so Center Field stays Clear) */}
      {hud && (
        <div className="fixed bottom-2 right-2 sm:bottom-4 sm:right-4 z-20 flex flex-col items-end gap-1 sm:gap-1.5 max-w-[calc(100vw-108px)] sm:max-w-[calc(100vw-24px)] touch-manipulation">
          {/* Weapon Mode & Tactical Controls Dock */}
          <div className="hud-glass rounded-xl p-1 sm:p-1.5 flex flex-wrap items-center justify-end gap-1 sm:gap-1.5 shadow-xl">
            <button
              onClick={() => {
                audioEngine.uiClick();
                setQuickWheelOpen((v) => !v);
              }}
              className={`min-h-[28px] sm:min-h-[36px] px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-lg border text-[9.5px] sm:text-[11px] font-black flex items-center gap-1 whitespace-nowrap cursor-pointer transition-all active:scale-95 ${
                quickWheelOpen
                  ? 'bg-[#ffd43b] border-white text-[#111412] shadow-[0_0_16px_rgba(255,212,59,0.55)]'
                  : 'bg-[#1f1636]/95 border-[#c084fc]/60 text-[#e9d5ff] hover:border-[#ffd43b]'
              }`}
              title="Mở Bánh Xe Chiêu Nhanh [M]"
            >
              <span className={`hidden sm:inline tactical-kbd text-[10px] px-1 py-0 ${quickWheelOpen ? 'bg-black/25 text-[#111412] border-black/20' : ''}`}>M</span>
              <Compass className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>Chiêu</span>
            </button>

            {!viewSettings.compactMobileHud && (
              <>
                <button
                  onClick={() => {
                    if (!sessionRef.current) return;
                    triggerSkullArmySummon(sessionRef.current, persistRef.current, callbacksRef.current);
                  }}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all active:scale-95 ${
                    (hud.allySkullsCount || 0) > 0
                      ? hud.skullCommandMode === 'guard'
                        ? 'bg-[#12b886]/25 border-[#20c997] text-[#c3fae8] shadow-[0_0_12px_rgba(32,201,151,0.3)]'
                        : hud.skullCommandMode === 'hunt'
                        ? 'bg-[#e03131]/25 border-[#ff6b6b] text-[#ffe3e3] shadow-[0_0_12px_rgba(255,107,107,0.3)]'
                        : 'bg-[#fab005]/25 border-[#ffd43b] text-[#fff3bf] shadow-[0_0_12px_rgba(255,212,59,0.28)]'
                      : 'bg-[#211319]/90 border-[#ff6b6b]/30 text-[#ffa8a8] hover:border-[#ff6b6b]/60'
                  }`}
                  title="Thu phục đầu lâu làm đệ tử & đổi lệnh điều khiển [O]"
                >
                  <span className="tactical-kbd text-[10px] px-1 py-0">O</span>
                  <Skull className="w-3.5 h-3.5" />
                  <span className="font-mono-num">
                    Đệ {hud.allySkullsCount || 0}
                    {(hud.allySkullsCount || 0) > 0
                      ? hud.skullCommandMode === 'guard'
                        ? ' · Hộ vệ'
                        : hud.skullCommandMode === 'hunt'
                        ? ' · Săn'
                        : ' · Trỏ'
                      : ''}
                  </span>
                </button>

                <button
                  onClick={() => {
                    if (!sessionRef.current) return;
                    const nextView = toggleCameraViewMode(sessionRef.current);
                    showToast(nextView === 'character_pov' ? 'Góc nhìn: Thứ Nhất (FPS)' : 'Góc nhìn: Toàn cảnh');
                  }}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all active:scale-95 ${
                    hud.viewMode === 'character_pov'
                      ? 'bg-[#22b8cf]/25 border-[#66d9e8] text-[#e3fafc] shadow-[0_0_12px_rgba(34,184,207,0.3)]'
                      : 'bg-[#121916]/90 border-white/10 text-[#99e9f2] hover:border-white/25'
                  }`}
                  title="Chuyển góc nhìn thứ nhất [P]"
                >
                  <span className="tactical-kbd text-[10px] px-1 py-0">P</span>
                  <Camera className="w-3.5 h-3.5" />
                  <span>{hud.viewMode === 'character_pov' ? 'FPS' : 'Góc nhìn'}</span>
                </button>

                <button
                  onClick={() => {
                    if (!sessionRef.current) return;
                    const pausedFire = toggleCeaseFire(sessionRef.current);
                    showToast(pausedFire ? 'Đã ngừng bắn' : 'Đã mở hỏa lực lại');
                  }}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all active:scale-95 ${
                    hud.autoFirePaused
                      ? 'bg-[#e03131]/30 border-[#ff6b6b] text-[#ffe3e3] shadow-[0_0_12px_rgba(255,107,107,0.3)]'
                      : 'bg-[#121916]/90 border-white/10 text-[#ffd43b] hover:border-white/25'
                  }`}
                  title="Tạm ngừng hoặc tiếp tục bắn"
                >
                  {hud.autoFirePaused ? <PlayCircle className="w-3.5 h-3.5" /> : <PauseCircle className="w-3.5 h-3.5" />}
                  <span>{hud.autoFirePaused ? 'Bắn lại' : 'Ngừng bắn'}</span>
                </button>

                <div className="w-px h-5 bg-white/10 hidden sm:block" aria-hidden="true" />
              </>
            )}

            <button
              onClick={() => {
                if (sessionRef.current) setWeaponMode(sessionRef.current, persistRef.current, 'gun', callbacksRef.current);
              }}
              className={`min-h-[28px] sm:min-h-[36px] px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-lg border text-[9.5px] sm:text-[11px] font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer transition-all active:scale-95 ${
                hud.weaponMode === 'gun'
                  ? 'bg-[#f59f00] border-[#fff3bf] text-[#111412] shadow-[0_0_14px_rgba(245,159,0,0.4)]'
                  : 'bg-[#121916]/90 border-white/10 text-[#ffe066] hover:border-white/25'
              }`}
              title="Đổi sang Súng ([1] hoặc [TAB])"
            >
              <span className={`hidden sm:inline tactical-kbd text-[10px] px-1 py-0 ${hud.weaponMode === 'gun' ? 'bg-black/25 text-[#111412] border-black/20' : ''}`}>1</span>
              <Crosshair className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>Súng</span>
            </button>

            <button
              onClick={() => {
                if (sessionRef.current) setWeaponMode(sessionRef.current, persistRef.current, 'sword', callbacksRef.current);
              }}
              className={`min-h-[28px] sm:min-h-[36px] px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-lg border text-[9.5px] sm:text-[11px] font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer transition-all active:scale-95 ${
                hud.weaponMode === 'sword'
                  ? 'bg-[#ff4d6d] border-[#ffc9c9] text-white shadow-[0_0_14px_rgba(255,77,109,0.4)]'
                  : 'bg-[#121916]/90 border-white/10 text-[#ffa8a8] hover:border-white/25'
              }`}
              title="Đổi sang Kiếm Cận Chiến ([2] hoặc [TAB])"
            >
              <span className="hidden sm:inline tactical-kbd text-[10px] px-1 py-0">2</span>
              <Swords className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>Kiếm</span>
            </button>

            <button
              onClick={() => {
                if (sessionRef.current) setWeaponMode(sessionRef.current, persistRef.current, 'shield', callbacksRef.current);
              }}
              disabled={!hud.hasShield}
              className={`min-h-[28px] sm:min-h-[36px] px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-lg border text-[9.5px] sm:text-[11px] font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer transition-all active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed ${
                hud.weaponMode === 'shield'
                  ? 'bg-[#20c997] border-[#c3fae8] text-[#111412] shadow-[0_0_14px_rgba(32,201,151,0.4)]'
                  : hud.hasShield
                  ? 'bg-[#121916]/90 border-white/10 text-[#63e6be] hover:border-white/25'
                  : 'bg-[#121916]/50 border-white/5 text-[#6c757d]'
              }`}
              title={hud.hasShield ? `Bật Khiên ${hud.shieldName} ([3] hoặc [TAB])` : 'Chưa trang bị khiên'}
            >
              <span className="hidden sm:inline tactical-kbd text-[10px] px-1 py-0">3</span>
              <Shield className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>Khiên</span>
            </button>
          </div>

          {/* Bottom-Right Active Skill Dock */}
          <div className="flex flex-wrap items-end justify-end gap-1 sm:gap-2">
          {/* [K] Eclipse Valkyrie Solar <-> Eclipse Transformation */}
          {hud.valkyrieEnergy !== undefined && (() => {
            const isEclipse = hud.valkyrieForm === 'eclipse';
            const en = hud.valkyrieEnergy;
            const cd = hud.valkyrieTransformCd || 0;
            const ready = cd <= 0 && (isEclipse || en >= 20);
            return (
              <button
                onClick={() => {
                  if (sessionRef.current) triggerHeroTransform(sessionRef.current, persistRef.current, callbacksRef.current);
                }}
                disabled={!ready}
                className={`relative overflow-hidden rounded-xl border px-1.5 sm:px-3 py-1 sm:py-2 flex flex-col items-center min-w-[46px] sm:min-w-[84px] touch-manipulation select-none transition-all cursor-pointer active:scale-95 ${
                  !ready
                    ? 'hud-glass border-white/10 text-[#869689] cursor-not-allowed'
                    : isEclipse
                    ? 'bg-gradient-to-b from-[#f59f00] to-[#d97706] border-[#fef08a] text-[#111412] shadow-[0_6px_20px_rgba(245,159,0,0.45)] hover:brightness-110'
                    : 'bg-gradient-to-b from-[#7e22ce] to-[#3b0764] border-[#e9d5ff] text-white shadow-[0_6px_22px_rgba(168,85,247,0.55)] hover:brightness-110'
                }`}
                title="Biến Hình Thái Dương <-> Nguyệt Thực [K]"
              >
                {cd > 0 && (
                  <div
                    className="absolute bottom-0 left-0 right-0 bg-black/55 pointer-events-none"
                    style={{ height: `${Math.min(100, (cd / Math.max(0.1, hud.valkyrieTransformMaxCd || 4)) * 100)}%` }}
                  />
                )}
                <div className="relative z-10 flex items-center gap-1 text-[11px] font-bold">
                  <span className="tactical-kbd text-[10px] px-1 py-0">K</span>
                  <RefreshCw className="w-3.5 h-3.5" />
                </div>
                <span className="relative z-10 text-[8px] sm:text-[10px] truncate max-w-[42px] sm:max-w-[84px] font-semibold mt-1">
                  {isEclipse ? 'Về Thái Dương' : 'Hóa Nguyệt Thực'}
                </span>
                <span className="relative z-10 font-mono-num text-[10px] font-bold mt-0.5 tabular-nums">
                  {cd > 0 ? `${cd.toFixed(1)}s` : `${en}%`}
                </span>
              </button>
            );
          })()}

          {/* [F] Second Hero Ultimate */}
          {hud.hasSecondHeroSkill && heroCfg.secondSpecialSkill && (
            <button
              onClick={() => {
                if (sessionRef.current)
                  triggerHeroSecondUltimate(sessionRef.current, persistRef.current, callbacksRef.current, inputRef.current);
              }}
              disabled={hud.hero2Cd > 0}
              className={`relative overflow-hidden rounded-xl border px-1.5 sm:px-3 py-1 sm:py-2 flex flex-col items-center min-w-[46px] sm:min-w-[84px] touch-manipulation select-none transition-all cursor-pointer active:scale-95 ${
                hud.hero2Cd > 0
                  ? 'hud-glass border-white/10 text-[#869689] cursor-not-allowed'
                  : 'bg-gradient-to-b from-[#e03131] to-[#9c1c28] border-[#ffa8a8]/70 text-white shadow-[0_6px_20px_rgba(224,49,49,0.45)] hover:brightness-110'
              }`}
            >
              {hud.hero2Cd > 0 && (
                <div
                  className="absolute bottom-0 left-0 right-0 bg-black/55 pointer-events-none"
                  style={{ height: `${Math.min(100, (hud.hero2Cd / Math.max(0.1, hud.hero2MaxCd)) * 100)}%` }}
                />
              )}
              <div className="relative z-10 flex items-center gap-1 text-[11px] font-bold">
                <span className="tactical-kbd text-[10px] px-1 py-0">B</span>
                <Flame className="w-3.5 h-3.5" />
              </div>
              <span className="relative z-10 text-[8px] sm:text-[10px] truncate max-w-[42px] sm:max-w-[84px] font-semibold mt-1">
                {heroCfg.secondSpecialSkill.name}
              </span>
              <span className="relative z-10 font-mono-num text-[10px] font-bold text-[#ffd43b] mt-0.5 tabular-nums">
                {hud.hero2Cd > 0 ? `${hud.hero2Cd.toFixed(1)}s` : 'SẴN SÀNG'}
              </span>
            </button>
          )}

          {/* [Q] Hero Ultimate */}
          <button
            onClick={() => {
              if (sessionRef.current)
                triggerHeroUltimate(sessionRef.current, persistRef.current, callbacksRef.current, inputRef.current);
            }}
            disabled={hud.heroCd > 0}
            className={`relative overflow-hidden rounded-xl border px-1.5 sm:px-3 py-1 sm:py-2 flex flex-col items-center min-w-[46px] sm:min-w-[84px] touch-manipulation select-none transition-all cursor-pointer active:scale-95 ${
              hud.heroCd > 0
                ? 'hud-glass border-white/10 text-[#869689] cursor-not-allowed'
                : 'bg-gradient-to-b from-[#7950f2] to-[#5f3dc4] border-[#d0bfff]/65 text-white shadow-[0_6px_20px_rgba(121,80,242,0.45)] hover:brightness-110'
            }`}
          >
            {hud.heroCd > 0 && (
              <div
                className="absolute bottom-0 left-0 right-0 bg-black/55 pointer-events-none"
                style={{ height: `${Math.min(100, (hud.heroCd / Math.max(0.1, hud.heroMaxCd)) * 100)}%` }}
              />
            )}
            <div className="relative z-10 flex items-center gap-1 text-[11px] font-bold">
              <span className="tactical-kbd text-[10px] px-1 py-0">Q</span>
              <Shield className="w-3.5 h-3.5" />
            </div>
            <span className="relative z-10 text-[8px] sm:text-[10px] truncate max-w-[42px] sm:max-w-[84px] font-semibold mt-1">
              {heroCfg.specialSkill.name}
            </span>
            <span className="relative z-10 font-mono-num text-[10px] font-bold text-[#ffd43b] mt-0.5 tabular-nums">
              {hud.heroCd > 0 ? `${hud.heroCd.toFixed(1)}s` : 'SẴN SÀNG'}
            </span>
          </button>

          {/* [H] Specialty Terrain Skill (shown directly on desktop; inside Quick Wheel when compactMobileHud is active) */}
          {!viewSettings.compactMobileHud && (
          <button
            onClick={() => {
              if (sessionRef.current)
                triggerSpecialtySkill(sessionRef.current, persistRef.current, callbacksRef.current, inputRef.current);
            }}
            disabled={hud.specialtySkillCd > 0}
            title={`[H] ${hud.specialtySkillName}: ${heroCfg.specialtySkillDesc}`}
            className={`relative overflow-hidden rounded-xl border px-1.5 sm:px-3 py-1 sm:py-2 flex flex-col items-center min-w-[48px] sm:min-w-[88px] touch-manipulation select-none transition-all cursor-pointer active:scale-95 ${
              hud.specialtySkillCd > 0
                ? 'hud-glass border-white/10 text-[#869689] cursor-not-allowed'
                : hud.inSpecialtyBiome
                ? 'bg-gradient-to-b from-[#12b886] to-[#087f5b] border-[#ffd43b] text-white shadow-[0_0_22px_rgba(32,201,151,0.65)] hover:brightness-110'
                : 'bg-gradient-to-b from-[#2b3a34] to-[#19231f] border-[#69db7c]/55 text-[#d3f9d8] shadow-[0_6px_18px_rgba(32,201,151,0.28)] hover:brightness-110'
            }`}
          >
            {hud.specialtySkillCd > 0 && (
              <div
                className="absolute bottom-0 left-0 right-0 bg-black/55 pointer-events-none"
                style={{
                  height: `${Math.min(100, (hud.specialtySkillCd / Math.max(0.1, hud.specialtySkillMaxCd)) * 100)}%`,
                }}
              />
            )}
            <div className="relative z-10 flex items-center gap-1 text-[11px] font-bold">
              <span className="tactical-kbd text-[10px] px-1 py-0 text-[#69db7c]">H</span>
              <Shield className="w-3.5 h-3.5 text-[#69db7c]" />
            </div>
            <span className="relative z-10 text-[8px] sm:text-[10px] truncate max-w-[44px] sm:max-w-[88px] font-semibold mt-1">
              {hud.specialtySkillName}
            </span>
            <span className="relative z-10 font-mono-num text-[10px] font-bold text-[#ffd43b] mt-0.5 tabular-nums">
              {hud.specialtySkillCd > 0
                ? `${hud.specialtySkillCd.toFixed(1)}s`
                : hud.inSpecialtyBiome
                ? '★ SỞ TRƯỜNG'
                : 'ĐẤT & XÚC TU'}
            </span>
          </button>
          )}

          {/* [G] Skin Signature Skill (shown directly on desktop; inside Quick Wheel when compactMobileHud is active) */}
          {!viewSettings.compactMobileHud && hud.skinSkill && (
            <button
              onClick={() => {
                if (sessionRef.current)
                  triggerSkinSkill(sessionRef.current, persistRef.current, callbacksRef.current, inputRef.current);
              }}
              disabled={hud.skinSkill.cd > 0}
              title={`${hud.skinSkill.name}: ${hud.skinSkill.summary} | Nội tại: ${hud.skinSkill.passiveName}`}
              className={`relative overflow-hidden rounded-xl border px-1.5 sm:px-3 py-1 sm:py-2 flex flex-col items-center min-w-[48px] sm:min-w-[88px] touch-manipulation select-none transition-all cursor-pointer active:scale-95 ${
                hud.skinSkill.cd > 0
                  ? 'hud-glass border-white/10 text-[#869689] cursor-not-allowed'
                  : 'bg-gradient-to-b from-[#ae3ec9] to-[#6741d9] border-[#ffd43b]/75 text-white shadow-[0_6px_22px_rgba(174,62,201,0.5)] hover:brightness-110'
              }`}
              style={hud.skinSkill.cd <= 0 ? { borderColor: hud.skinSkill.color } : undefined}
            >
              {hud.skinSkill.cd > 0 && (
                <div
                  className="absolute bottom-0 left-0 right-0 bg-black/55 pointer-events-none"
                  style={{ height: `${Math.min(100, (hud.skinSkill.cd / Math.max(0.1, hud.skinSkill.maxCd)) * 100)}%` }}
                />
              )}
              <div className="relative z-10 flex items-center gap-1 text-[11px] font-bold">
                <span className="tactical-kbd text-[10px] px-1 py-0" style={{ color: hud.skinSkill.color }}>G</span>
                <Zap className="w-3.5 h-3.5" style={{ color: hud.skinSkill.color }} />
              </div>
              <span className="relative z-10 text-[9.5px] sm:text-[10px] truncate max-w-[74px] sm:max-w-[90px] font-semibold mt-1">
                {hud.skinSkill.name}
              </span>
              <span className="relative z-10 font-mono-num text-[10px] font-bold text-[#ffd43b] mt-0.5 tabular-nums">
                {hud.skinSkill.cd > 0 ? `${hud.skinSkill.cd.toFixed(1)}s` : 'CHIÊU SKIN'}
              </span>
            </button>
          )}

          {/* [SPACE] Vehicle Special Skill */}
          <button
            onClick={() => {
              if (sessionRef.current)
                triggerVehicleSpecial(
                  sessionRef.current,
                  persistRef.current,
                  inputRef.current,
                  callbacksRef.current
                );
            }}
            disabled={hud.vehCd > 0}
            className={`relative overflow-hidden rounded-xl border px-1.5 sm:px-3 py-1 sm:py-2 flex flex-col items-center min-w-[48px] sm:min-w-[88px] touch-manipulation select-none transition-all cursor-pointer active:scale-95 ${
              hud.vehCd > 0
                ? 'hud-glass border-white/10 text-[#869689] cursor-not-allowed'
                : 'bg-gradient-to-b from-[#2f9e44] to-[#237032] border-[#8ce99a]/65 text-white shadow-[0_6px_20px_rgba(47,158,68,0.4)] hover:brightness-110'
            }`}
          >
            {hud.vehCd > 0 && (
              <div
                className="absolute bottom-0 left-0 right-0 bg-black/55 pointer-events-none"
                style={{ height: `${Math.min(100, (hud.vehCd / Math.max(0.1, hud.vehMaxCd)) * 100)}%` }}
              />
            )}
            <div className="relative z-10 flex items-center gap-1 text-[11px] font-bold">
              <span className="tactical-kbd text-[10px] px-1.5 py-0">SPACE</span>
            </div>
            <span className="relative z-10 text-[8px] sm:text-[10px] truncate max-w-[44px] sm:max-w-[88px] font-semibold mt-1">
              {vehStats.veh.specialSkill.name}
            </span>
            <span className="relative z-10 font-mono-num text-[10px] font-bold text-[#ffe066] mt-0.5 tabular-nums">
              {hud.vehCd > 0 ? `${hud.vehCd.toFixed(1)}s` : 'SẴN SÀNG'}
            </span>
          </button>

          {/* [R] Gun Active Skill with Smooth Circular Reload Progression Ring */}
          {(() => {
            const rMax = Math.max(0.1, hud.gunSkillMaxCd);
            const rProg = hud.gunSkillCd > 0 ? Math.max(0, Math.min(1, 1 - hud.gunSkillCd / rMax)) : 1;
            const rr = 11;
            const rc = 2 * Math.PI * rr;
            const rOff = rc * (1 - rProg);
            return (
              <button
                onClick={() => {
                  if (sessionRef.current)
                    triggerGunActiveSkill(
                      sessionRef.current,
                      persistRef.current,
                      inputRef.current,
                      callbacksRef.current
                    );
                }}
                disabled={hud.gunSkillCd > 0}
                className={`relative overflow-hidden rounded-xl border px-1.5 sm:px-3 py-1 sm:py-2 flex flex-col items-center min-w-[48px] sm:min-w-[88px] touch-manipulation select-none transition-all cursor-pointer active:scale-95 ${
                  hud.gunSkillCd > 0
                    ? 'hud-glass border-amber-400/25 text-[#869689] cursor-not-allowed'
                    : 'bg-gradient-to-b from-[#f08c00] to-[#c96a00] border-[#ffd8a8]/70 text-white shadow-[0_6px_20px_rgba(240,140,0,0.4)] hover:brightness-110'
                }`}
              >
                {hud.gunSkillCd > 0 && (
                  <div
                    className="absolute bottom-0 left-0 right-0 bg-black/50 pointer-events-none"
                    style={{ height: `${Math.min(100, (hud.gunSkillCd / rMax) * 100)}%` }}
                  />
                )}
                <div className="relative z-10 flex items-center gap-1 text-[11px] font-bold">
                  <span className="tactical-kbd text-[10px] px-1 py-0">R</span>
                  <div className="relative w-6 h-6 flex items-center justify-center">
                    <svg viewBox="0 0 26 26" className="absolute inset-0 w-full h-full -rotate-90" aria-hidden="true">
                      <circle cx="13" cy="13" r={rr} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="2.2" />
                      <circle
                        cx="13"
                        cy="13"
                        r={rr}
                        fill="none"
                        stroke={hud.gunSkillCd > 0 ? '#ffd43b' : '#fff9db'}
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeDasharray={rc}
                        strokeDashoffset={rOff}
                        style={{
                          transition: 'stroke-dashoffset 80ms linear',
                          filter: hud.gunSkillCd > 0 ? 'drop-shadow(0 0 3px rgba(255,212,59,0.75))' : undefined,
                        }}
                      />
                    </svg>
                    <Crosshair className={`w-3 h-3 ${hud.gunSkillCd > 0 ? 'text-[#ffe066]/80' : 'text-white'}`} />
                  </div>
                </div>
                <span className="relative z-10 text-[8px] sm:text-[10px] truncate max-w-[44px] sm:max-w-[88px] font-semibold mt-0.5">
                  {gunStats.isEmpty ? 'Chưa gắn súng' : gunStats.gun.activeSkill.name}
                </span>
                <span className="relative z-10 font-mono-num text-[10px] font-bold text-[#fff3bf] mt-0.5 tabular-nums">
                  {hud.gunSkillCd > 0 ? `${hud.gunSkillCd.toFixed(1)}s` : 'SẴN SÀNG'}
                </span>
              </button>
            );
          })()}

          {/* [E] Dash */}
          <button
            onClick={() => {
              if (sessionRef.current) triggerDash(sessionRef.current, persistRef.current, inputRef.current, callbacksRef.current);
            }}
            disabled={hud.dashCd > 0}
            className={`relative overflow-hidden rounded-xl border px-1.5 sm:px-3 py-1 sm:py-2 flex flex-col items-center min-w-[44px] sm:min-w-[76px] touch-manipulation select-none transition-all cursor-pointer active:scale-95 ${
              hud.dashCd > 0
                ? 'hud-glass border-white/10 text-[#869689] cursor-not-allowed'
                : 'bg-gradient-to-b from-[#4dabf7] to-[#1c7ed6] border-[#d0ebff]/75 text-[#08121c] shadow-[0_6px_20px_rgba(34,139,230,0.45)] font-bold hover:brightness-110'
            }`}
          >
            {hud.dashCd > 0 && (
              <div
                className="absolute bottom-0 left-0 right-0 bg-black/55 pointer-events-none"
                style={{ height: `${Math.min(100, (hud.dashCd / Math.max(0.1, hud.dashMaxCd)) * 100)}%` }}
              />
            )}
            <div className="relative z-10 flex items-center gap-1 text-[11px] font-bold">
              <span className="tactical-kbd text-[10px] px-1 py-0 bg-black/25 text-white border-white/20">E</span>
              <Zap className="w-3.5 h-3.5" />
            </div>
            <span className="relative z-10 text-[9.5px] sm:text-[10px] font-bold mt-1">LƯỚT</span>
            <span className="relative z-10 font-mono-num text-[10px] font-bold mt-0.5 tabular-nums">
              {hud.dashCd > 0 ? `${hud.dashCd.toFixed(1)}s` : 'SẴN SÀNG'}
            </span>
          </button>

          {/* [V] Combo Finisher (shown when combo >= 15 and ready) */}
          {hud.comboFinisherReady && (
            <button
              onClick={() => {
                if (sessionRef.current) triggerComboFinisher(sessionRef.current, persistRef.current, callbacksRef.current);
              }}
              className="relative overflow-hidden rounded-xl border border-[#ffe066] px-2.5 sm:px-3 py-2 flex flex-col items-center min-w-[70px] bg-gradient-to-b from-[#ff922b] via-[#fa5252] to-[#a61e4d] text-white shadow-[0_0_20px_rgba(255,212,59,0.65)] animate-pulse cursor-pointer active:scale-95"
              title="Combo Kết Liễu (Phím V)"
            >
              <div className="flex items-center gap-1 text-[11px] font-black">
                <span className="tactical-kbd text-[10px] px-1 py-0 bg-black/30 text-[#ffe066] border-[#ffe066]/60">V</span>
                <Flame className="w-3.5 h-3.5 text-[#ffe066]" />
              </div>
              <span className="text-[9.5px] sm:text-[10px] font-black mt-1">KẾT LIỄU</span>
              <span className="font-mono-num text-[9.5px] font-bold text-[#ffe066] mt-0.5">x{hud.comboKills}</span>
            </button>
          )}
          </div>
        </div>
      )}

      {/* Full-Screen Blinding Flash during Phase 2 Ascension Transformation */}
      {hud?.phase2Transforming && (
        <div className="pointer-events-none fixed inset-0 z-40 bg-white/55 animate-pulse" />
      )}

      {/* Boss Phase 2 Dramatic Transition Banner */}
      {hud?.bossPhase2Banner && (
        <div
          className="fixed top-20 left-1/2 -translate-x-1/2 z-30 pointer-events-none transition-opacity duration-200"
          style={{ opacity: Math.min(1, hud.bossPhase2Banner.ratio * 2.2) }}
        >
          <div
            className="px-6 py-2 rounded-lg border-2 bg-black/85 font-arcade text-sm sm:text-lg font-black tracking-widest uppercase shadow-2xl animate-pulse"
            style={{
              borderColor: hud.bossPhase2Banner.color,
              color: hud.bossPhase2Banner.color,
              boxShadow: `0 0 28px ${hud.bossPhase2Banner.color}80`,
            }}
          >
            ⚠ {hud.bossPhase2Banner.text} ⚠
          </div>
        </div>
      )}

      {/* Sky Summons ([Z][X][C]), Ultra Special ([V]), Corpse Arms ([F][T]) & Instant Quick-Swap Slots (collapsed into [M] Wheel in compactMobileHud) */}
      {hud && (
        <div className="fixed top-[186px] sm:top-[200px] right-2 sm:right-3 z-20 flex flex-col items-end gap-1.5 pointer-events-auto">
          {/* Sky Summons & Special Bar (hidden in compactMobileHud — accessible via [M] Bánh Xe Chiêu) */}
          {!viewSettings.compactMobileHud && (
          <div className="hud-glass rounded-xl p-1.5 border border-[#ffd43b]/40 flex flex-wrap justify-end gap-1 max-w-[330px]">
            <button
              onClick={() => sessionRef.current && triggerSkyLightningStorm(sessionRef.current, persistRef.current, callbacksRef.current)}
              disabled={hud.skyLightningCd > 0}
              className={`px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer active:scale-95 ${
                hud.skyLightningCd > 0
                  ? 'bg-black/45 border-white/10 text-[#868e96]'
                  : 'bg-[#1864ab] border-[#74c0fc] text-white'
              }`}
              title="Triệu hồi Sấm Sét từ trên trời [Z]"
            >
              [Z] ⚡ {hud.skyLightningCd > 0 ? `${hud.skyLightningCd.toFixed(1)}s` : 'SẤM'}
            </button>
            <button
              onClick={() => sessionRef.current && triggerSkyFireballRain(sessionRef.current, persistRef.current, callbacksRef.current)}
              disabled={hud.skyFireballCd > 0}
              className={`px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer active:scale-95 ${
                hud.skyFireballCd > 0
                  ? 'bg-black/45 border-white/10 text-[#868e96]'
                  : 'bg-[#c92a2a] border-[#ff922b] text-white'
              }`}
              title="Triệu hồi Mưa Cầu Lửa từ trên trời [X]"
            >
              [X] ☄️ {hud.skyFireballCd > 0 ? `${hud.skyFireballCd.toFixed(1)}s` : 'LỬA'}
            </button>
            <button
              onClick={() => sessionRef.current && triggerSkyBeamPillar(sessionRef.current, persistRef.current, callbacksRef.current, inputRef.current)}
              disabled={hud.skyBeamCd > 0}
              className={`px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer active:scale-95 ${
                hud.skyBeamCd > 0
                  ? 'bg-black/45 border-white/10 text-[#868e96]'
                  : 'bg-[#0b7285] border-[#00f0ff] text-white'
              }`}
              title="Triệu hồi Cột Tia từ trên trời gây sát thương siêu cao [C]"
            >
              [C] 🌠 {hud.skyBeamCd > 0 ? `${hud.skyBeamCd.toFixed(1)}s` : 'CỘT TIA'}
            </button>
            <button
              onClick={() => sessionRef.current && triggerUltraSpecialSkill(sessionRef.current, persistRef.current, callbacksRef.current)}
              disabled={hud.ultraSpecialCd > 0}
              className={`px-2 py-1 rounded-lg border text-[10px] font-black cursor-pointer active:scale-95 ${
                hud.ultraSpecialCd > 0
                  ? 'bg-black/45 border-white/10 text-[#868e96]'
                  : 'bg-gradient-to-r from-[#f08c00] to-[#ff1e3c] border-[#ffd43b] text-white'
              }`}
              title="Tuyệt Kỹ Đặc Biệt siêu mạnh [V]"
            >
              [V] 👑 {hud.ultraSpecialCd > 0 ? `${hud.ultraSpecialCd.toFixed(1)}s` : 'TUYỆT KỸ'}
            </button>
            {hud.petStatus && (
              <>
                <button
                  onClick={() => sessionRef.current && triggerPetActiveSkill(sessionRef.current, persistRef.current, callbacksRef.current)}
                  disabled={!hud.petStatus.alive || hud.petStatus.skillCd > 0}
                  className={`px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer active:scale-95 ${
                    !hud.petStatus.alive || hud.petStatus.skillCd > 0
                      ? 'bg-black/45 border-white/10 text-[#868e96]'
                      : 'bg-[#0b3954] border-[#74c0fc] text-[#e7f5ff]'
                  }`}
                  title={`${hud.petStatus.name} — ${hud.petStatus.skillName} [Y]`}
                >
                  [Y] 🐾 {!hud.petStatus.alive ? `${hud.petStatus.respawnTimer.toFixed(0)}s` : hud.petStatus.skillCd > 0 ? `${hud.petStatus.skillCd.toFixed(1)}s` : 'PET CHIÊU'}
                </button>
                <button
                  onClick={() => {
                    if (!sessionRef.current) return;
                    const nextForm = cyclePetFormation(sessionRef.current, persistRef.current, callbacksRef.current);
                    persistRef.current = { ...persistRef.current, petFormation: nextForm };
                    onUpdateState((prev) => ({ ...prev, petFormation: nextForm }));
                  }}
                  className="px-2 py-1 rounded-lg border border-[#63e6be]/60 bg-[#0f2e2b] text-[#c3fae8] text-[10px] font-bold cursor-pointer active:scale-95"
                  title="Đổi đội hình Pet theo nhân vật [U]"
                >
                  [U] {getPetFormationMeta(hud.petStatus.formation).icon} {getPetFormationMeta(hud.petStatus.formation).shortLabel}
                </button>
              </>
            )}
            <button
              onClick={() =>
                sessionRef.current &&
                triggerAttackPotionWave(sessionRef.current, persistRef.current, callbacksRef.current, () => {
                  persistRef.current = {
                    ...persistRef.current,
                    attackPotions: Math.max(0, (persistRef.current.attackPotions || 0) - 1),
                  };
                  onUpdateState((prev) => ({
                    ...prev,
                    attackPotions: Math.max(0, (prev.attackPotions || 0) - 1),
                  }));
                })
              }
              disabled={hud.attackPotionCd > 0 || (hud.attackPotions || 0) <= 0}
              className={`px-2 py-1 rounded-lg border text-[10px] font-black cursor-pointer active:scale-95 ${
                (hud.attackPotions || 0) > 0 && hud.attackPotionCd <= 0
                  ? 'bg-gradient-to-r from-[#2b8a3e] to-[#51cf66] border-[#b2f2bb] text-[#081a0f]'
                  : 'bg-black/45 border-white/10 text-[#868e96]'
              }`}
              title="Uống Thuốc Đợt Tấn Công: Xung kích + 20 quái chi viện [J] (Chỉ mua ở Gacha)"
            >
              <span className="tactical-kbd text-[10px] px-1 py-0">J</span> 🧪 {hud.attackPotionCd > 0 ? `${hud.attackPotionCd.toFixed(1)}s` : `THUỐC (${hud.attackPotions || 0})`}
            </button>
          </div>
          )}

          {/* Corpse Pickup / Eat / Throw Bar */}
          {(hud.nearCorpse || hud.carriedCorpse) && (
            <div className="hud-glass rounded-xl p-1.5 border border-[#69db7c]/60 flex items-center gap-1">
              <button
                onClick={() => sessionRef.current && pickupOrEatCorpse(sessionRef.current, callbacksRef.current)}
                className="px-2.5 py-1 rounded-lg bg-[#2b8a3e] border border-[#69db7c] text-white text-[10px] font-bold cursor-pointer active:scale-95"
              >
                [F] {hud.carriedCorpse ? '🍖 ĂN XÁC (+HP)' : '✋ NHẶT XÁC'}
              </button>
              {hud.carriedCorpse && (
                <button
                  onClick={() => sessionRef.current && throwCarriedCorpse(sessionRef.current, persistRef.current, callbacksRef.current, inputRef.current)}
                  className="px-2.5 py-1 rounded-lg bg-[#d9480f] border border-[#ffd43b] text-white text-[10px] font-bold cursor-pointer active:scale-95"
                >
                  [T] 💥 NÉM XÁC
                </button>
              )}
            </div>
          )}

          {/* In-Game Quick-Swap Slots: Guns / Vehicles / Heroes (hidden in compactMobileHud — available in [M] Wheel) */}
          {!viewSettings.compactMobileHud && (
          <>
          <div className="hud-glass rounded-xl p-1 border border-white/20 flex items-center gap-1">
            <button
              onClick={() => setQuickSwapTab((t) => (t === 'gun' ? null : 'gun'))}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                quickSwapTab === 'gun' ? 'bg-[#ffd43b] text-[#111412] border-white' : 'bg-black/45 text-[#ffe066] border-white/15'
              }`}
            >
              🔫 Đổi Súng
            </button>
            <button
              onClick={() => setQuickSwapTab((t) => (t === 'vehicle' ? null : 'vehicle'))}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                quickSwapTab === 'vehicle'
                  ? 'bg-[#74c0fc] text-[#111412] border-white'
                  : hud.vehicleDestroyed
                  ? 'bg-[#c92a2a] text-white border-[#ff8787] animate-pulse'
                  : 'bg-black/45 text-[#74c0fc] border-white/15'
              }`}
            >
              🛡️ Đổi Xe
            </button>
            <button
              onClick={() => setQuickSwapTab((t) => (t === 'hero' ? null : 'hero'))}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                quickSwapTab === 'hero' ? 'bg-[#e599f7] text-[#111412] border-white' : 'bg-black/45 text-[#e599f7] border-white/15'
              }`}
            >
              ⚔️ Đổi Tướng
            </button>
          </div>

          {quickSwapTab && (
            <div className="hud-glass rounded-xl p-2 border-2 border-[#ffd43b]/60 w-[230px] max-h-[210px] overflow-y-auto custom-scroll space-y-1">
              <div className="flex items-center justify-between text-[10px] font-bold text-[#ffd43b] mb-1">
                <span>
                  {quickSwapTab === 'gun' ? 'CHỌN SÚNG ĐÃ MUA' : quickSwapTab === 'vehicle' ? 'CHỌN XE ĐÃ MUA (FULL HP)' : 'ĐỔI NHÂN VẬT NGAY'}
                </span>
                <button onClick={() => setQuickSwapTab(null)} className="text-white/75 hover:text-white cursor-pointer">✕</button>
              </div>
              {quickSwapTab === 'gun' &&
                GUNS.filter((g) => !!persistRef.current.unlockedGuns?.[g.id]).map((g) => (
                  <button
                    key={g.id}
                    onClick={() => {
                      if (sessionRef.current) swapInGameGun(sessionRef.current, persistRef.current, g.id as GunId, callbacksRef.current);
                      setQuickSwapTab(null);
                    }}
                    className={`w-full text-left px-2 py-1.5 rounded text-[10.5px] font-bold border cursor-pointer ${
                      persistRef.current.equippedGunId === g.id
                        ? 'bg-[#ffd43b] text-[#111412] border-white'
                        : 'bg-black/45 text-white border-white/10 hover:bg-white/10'
                    }`}
                  >
                    🔫 {g.name}
                  </button>
                ))}
              {quickSwapTab === 'vehicle' &&
                VEHICLES.filter((v) => !!persistRef.current.unlockedVehicles?.[v.id]).map((v) => (
                  <button
                    key={v.id}
                    onClick={() => {
                      if (sessionRef.current) swapInGameVehicle(sessionRef.current, persistRef.current, v.id as VehicleId, callbacksRef.current);
                      setQuickSwapTab(null);
                    }}
                    className={`w-full text-left px-2 py-1.5 rounded text-[10.5px] font-bold border cursor-pointer ${
                      persistRef.current.equippedVehicleId === v.id && !hud.vehicleDestroyed
                        ? 'bg-[#74c0fc] text-[#111412] border-white'
                        : 'bg-black/45 text-white border-white/10 hover:bg-white/10'
                    }`}
                  >
                    🛡️ {v.name}
                  </button>
                ))}
              {quickSwapTab === 'hero' &&
                HEROES.filter((h) => !!persistRef.current.unlockedHeroes?.[h.id]).map((h) => (
                  <button
                    key={h.id}
                    onClick={() => {
                      if (sessionRef.current) swapInGameHero(sessionRef.current, persistRef.current, h.id as HeroId, callbacksRef.current);
                      setQuickSwapTab(null);
                    }}
                    className={`w-full text-left px-2 py-1.5 rounded text-[10.5px] font-bold border cursor-pointer ${
                      persistRef.current.selectedHeroId === h.id
                        ? 'bg-[#e599f7] text-[#111412] border-white'
                        : 'bg-black/45 text-white border-white/10 hover:bg-white/10'
                    }`}
                  >
                    ⚔️ {h.name}
                  </button>
                ))}
            </div>
          )}
          </>
          )}
        </div>
      )}

      {/* Bottom Tank Command Bar: [C] Hatch Stance Toggle + 5 Unique Tank Special Skills ([4]-[8]) */}
      {hud && hud.isTank && hud.tankSkills && hud.tankSkills.length > 0 && (
        <div
          className={`fixed bottom-[172px] sm:bottom-[180px] left-1/2 -translate-x-1/2 lg:bottom-4 ${
            showJoystick ? 'lg:left-[164px]' : 'lg:left-4'
          } lg:translate-x-0 z-20 hud-glass rounded-xl p-1.5 flex flex-wrap items-end justify-center lg:justify-start gap-1.5 max-w-[calc(100vw-16px)] touch-manipulation shadow-xl`}
        >
          {/* [C] Hatch Stance Toggle: Chui vô xe tăng vs Ngó lên dùng sức mạnh & súng */}
          <button
            onClick={() => {
              if (sessionRef.current) {
                toggleTankHatch(sessionRef.current, persistRef.current, callbacksRef.current);
              }
            }}
            className={`rounded-lg px-2.5 py-1.5 flex flex-col items-center min-w-[82px] sm:min-w-[96px] touch-manipulation select-none cursor-pointer active:scale-95 transition-all border ${
              hud.tankHatchOpen
                ? 'bg-gradient-to-b from-[#f59f00] to-[#d9480f] text-white border-[#ffe066]/80 shadow-[0_0_14px_rgba(255,212,59,0.45)]'
                : 'bg-gradient-to-b from-[#1971c2] to-[#0b3d6e] text-white border-[#74c0fc]/80 shadow-[0_0_14px_rgba(34,184,207,0.4)]'
            }`}
            title="Chuyển tư thế: Chui vô trong (Giáp tối đa + Pháo tăng) hoặc Ngó lên (Dùng Sức mạnh & Súng cá nhân)"
          >
            <div className="flex items-center gap-1 text-[10px] sm:text-[11px] font-black leading-none">
              <span className="tactical-kbd text-[9.5px] px-1 py-0">C</span>
              <span>{hud.tankHatchOpen ? 'NGÓ LÊN' : 'CHUI VÔ'}</span>
            </div>
            <span className="text-[9px] font-semibold mt-1 whitespace-nowrap">
              {hud.tankHatchOpen ? 'Sức Mạnh & Súng' : 'Pháo & Siêu Giáp'}
            </span>
          </button>

          {/* 5 Tank Unique Special Skills ([4] - [8]) */}
          {hud.tankSkills.map((ts, idx) => {
            const onCd = ts.cd > 0;
            const pct = onCd ? Math.min(100, (ts.cd / Math.max(0.1, ts.maxCd)) * 100) : 0;
            return (
              <button
                key={ts.id}
                onClick={() => {
                  if (sessionRef.current) {
                    triggerTankActiveSkill(
                      sessionRef.current,
                      persistRef.current,
                      inputRef.current,
                      idx,
                      callbacksRef.current
                    );
                  }
                }}
                disabled={onCd}
                style={{
                  borderColor: onCd ? 'rgba(255,255,255,0.1)' : `${ts.color}aa`,
                  backgroundColor: onCd ? 'rgba(18, 24, 21, 0.88)' : 'rgba(14, 22, 27, 0.94)',
                  boxShadow: onCd ? undefined : `0 0 12px ${ts.color}38`,
                }}
                className={`relative overflow-hidden rounded-lg border px-2 py-1.5 flex flex-col items-center min-w-[64px] sm:min-w-[74px] touch-manipulation select-none cursor-pointer active:scale-95 transition-all ${
                  onCd ? 'text-[#8e9e91] cursor-not-allowed' : 'text-white hover:brightness-110'
                }`}
                title={`[${idx + 4}] ${ts.name}: ${ts.summary}`}
              >
                {onCd && (
                  <div
                    className="absolute bottom-0 left-0 right-0 bg-black/55 pointer-events-none"
                    style={{ height: `${pct}%` }}
                  />
                )}
                <div className="relative z-10 text-[10px] font-black leading-none" style={{ color: onCd ? '#adb5bd' : ts.color }}>
                  [{idx + 4}]
                </div>
                <span className="relative z-10 text-[9px] font-bold truncate max-w-[60px] sm:max-w-[70px] mt-0.5">
                  {ts.name}
                </span>
                <span className="relative z-10 font-mono-num text-[9.5px] font-bold text-[#ffd43b] tabular-nums">
                  {onCd ? `${ts.cd.toFixed(1)}s` : 'SẴN'}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Boss Rush Gauntlet Banner */}
      {hud?.bossRushBanner && (
        <div
          className="pointer-events-none fixed top-28 left-1/2 -translate-x-1/2 z-30 px-5 py-2.5 rounded-2xl border-2 border-[#ff8787] bg-gradient-to-r from-rose-950/95 via-amber-950/95 to-rose-950/95 text-[#ffe066] text-xs sm:text-sm font-black tracking-wide shadow-[0_0_28px_rgba(244,63,94,0.55)] whitespace-nowrap"
          style={{ opacity: Math.min(1, hud.bossRushBanner.ratio * 2.5) }}
        >
          ⚔️ {hud.bossRushBanner.text}
        </div>
      )}

      {/* Endless Tower Celebratory Floor Banner */}
      {hud?.towerFloorBanner && (
        <div
          className="pointer-events-none fixed top-28 left-1/2 -translate-x-1/2 z-30 px-5 py-2.5 rounded-2xl border-2 border-[#fbbf24] bg-gradient-to-r from-fuchsia-950/95 via-amber-950/95 to-fuchsia-950/95 text-[#ffe066] text-xs sm:text-sm font-black tracking-wide shadow-[0_0_28px_rgba(217,70,239,0.55)] whitespace-nowrap"
          style={{ opacity: Math.min(1, hud.towerFloorBanner.ratio * 2.5) }}
        >
          🗼 {hud.towerFloorBanner.text}
        </div>
      )}

      {/* Awakened Weapon Fusion Celebratory Banner */}
      {hud?.awakenedBanner && (
        <div
          className="pointer-events-none fixed top-20 sm:top-24 left-1/2 -translate-x-1/2 z-30 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl border-2 bg-black/92 text-center shadow-2xl max-w-[92vw]"
          style={{
            opacity: Math.min(1, hud.awakenedBanner.ratio * 2.5),
            borderColor: hud.awakenedBanner.color,
            boxShadow: `0 0 32px ${hud.awakenedBanner.color}88${
              hud.awakenedBanner.colorB ? `, 0 0 46px ${hud.awakenedBanner.colorB}66` : ''
            }`,
          }}
        >
          <div className="text-[9.5px] sm:text-[10px] font-arcade font-black tracking-widest uppercase text-[#ffe066]">
            ✨ THỨC TỈNH VŨ KHÍ TỐI THƯỢNG ✨
          </div>
          <div
            className="text-xs sm:text-base font-arcade font-black mt-0.5"
            style={
              hud.awakenedBanner.colorB
                ? {
                    background: `linear-gradient(90deg, ${hud.awakenedBanner.color}, ${hud.awakenedBanner.colorB})`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }
                : { color: hud.awakenedBanner.color }
            }
          >
            {hud.awakenedBanner.name}
          </div>
          <div className="text-[10px] sm:text-[11px] text-[#dce8dc] mt-0.5">{hud.awakenedBanner.desc}</div>
        </div>
      )}

      {/* Quick Skill & Tactical Radial Wheel ([M]) */}
      {quickWheelOpen && hud && (
        <div
          className="fixed inset-0 z-30 bg-black/65 backdrop-blur-xs flex flex-col items-center justify-center p-3"
          onClick={() => setQuickWheelOpen(false)}
        >
          <div
            className="relative w-[330px] h-[330px] sm:w-[390px] sm:h-[390px] rounded-full border-2 border-[#c084fc]/55 bg-[#0e1018]/92 shadow-[0_0_50px_rgba(192,132,252,0.35)] flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute inset-8 rounded-full border border-white/10 pointer-events-none" />
            <div className="absolute inset-20 rounded-full border border-[#ffd43b]/20 pointer-events-none" />

            {/* Radial Skill Nodes */}
            {(() => {
              const wheelNodes: Array<{
                id: string;
                kbd: string;
                label: string;
                sub: string;
                color: string;
                disabled?: boolean;
                onTrigger: () => void;
              }> = [
                {
                  id: 'z',
                  kbd: 'Z',
                  label: '⚡ Sấm',
                  sub: hud.skyLightningCd > 0 ? `${hud.skyLightningCd.toFixed(1)}s` : 'SẴN',
                  color: '#38bdf8',
                  disabled: hud.skyLightningCd > 0,
                  onTrigger: () => sessionRef.current && triggerSkyLightningStorm(sessionRef.current, persistRef.current, callbacksRef.current),
                },
                {
                  id: 'x',
                  kbd: 'X',
                  label: '☄️ Lửa',
                  sub: hud.skyFireballCd > 0 ? `${hud.skyFireballCd.toFixed(1)}s` : 'SẴN',
                  color: '#ff6b6b',
                  disabled: hud.skyFireballCd > 0,
                  onTrigger: () => sessionRef.current && triggerSkyFireballRain(sessionRef.current, persistRef.current, callbacksRef.current),
                },
                {
                  id: 'c',
                  kbd: 'C',
                  label: '🌠 Cột Tia',
                  sub: hud.skyBeamCd > 0 ? `${hud.skyBeamCd.toFixed(1)}s` : 'SẴN',
                  color: '#22d3ee',
                  disabled: hud.skyBeamCd > 0,
                  onTrigger: () => sessionRef.current && triggerSkyBeamPillar(sessionRef.current, persistRef.current, callbacksRef.current, inputRef.current),
                },
                {
                  id: 'v',
                  kbd: 'V',
                  label: '👑 Tuyệt Kỹ',
                  sub: hud.ultraSpecialCd > 0 ? `${hud.ultraSpecialCd.toFixed(1)}s` : 'SẴN',
                  color: '#ffd43b',
                  disabled: hud.ultraSpecialCd > 0,
                  onTrigger: () => sessionRef.current && triggerUltraSpecialSkill(sessionRef.current, persistRef.current, callbacksRef.current),
                },
                {
                  id: 'h',
                  kbd: 'H',
                  label: '⛰️ Sở Trường',
                  sub: hud.specialtySkillCd > 0 ? `${hud.specialtySkillCd.toFixed(1)}s` : 'SẴN',
                  color: '#51cf66',
                  disabled: hud.specialtySkillCd > 0,
                  onTrigger: () => sessionRef.current && triggerSpecialtySkill(sessionRef.current, persistRef.current, callbacksRef.current, inputRef.current),
                },
                {
                  id: 'g',
                  kbd: 'G',
                  label: hud.skinSkill ? '✨ Skin' : '🧪 Thuốc',
                  sub: hud.skinSkill
                    ? hud.skinSkill.cd > 0
                      ? `${hud.skinSkill.cd.toFixed(1)}s`
                      : 'SẴN'
                    : `${hud.attackPotions || 0}`,
                  color: hud.skinSkill ? hud.skinSkill.color : '#69db7c',
                  disabled: hud.skinSkill ? hud.skinSkill.cd > 0 : hud.attackPotionCd > 0 || (hud.attackPotions || 0) <= 0,
                  onTrigger: () => {
                    if (!sessionRef.current) return;
                    if (hud.skinSkill) {
                      triggerSkinSkill(sessionRef.current, persistRef.current, callbacksRef.current, inputRef.current);
                    } else {
                      triggerAttackPotionWave(sessionRef.current, persistRef.current, callbacksRef.current, () => {
                        persistRef.current = { ...persistRef.current, attackPotions: Math.max(0, (persistRef.current.attackPotions || 0) - 1) };
                        onUpdateState((prev) => ({ ...prev, attackPotions: Math.max(0, (prev.attackPotions || 0) - 1) }));
                      });
                    }
                  },
                },
                {
                  id: 'y',
                  kbd: hud.petStatus ? 'Y' : 'J',
                  label: hud.petStatus ? '🐾 Pet Chiêu' : '🧪 Thuốc',
                  sub: hud.petStatus
                    ? !hud.petStatus.alive
                      ? `${hud.petStatus.respawnTimer.toFixed(0)}s`
                      : hud.petStatus.skillCd > 0
                      ? `${hud.petStatus.skillCd.toFixed(1)}s`
                      : 'SẴN'
                    : `${hud.attackPotions || 0}`,
                  color: '#74c0fc',
                  disabled: hud.petStatus ? !hud.petStatus.alive || hud.petStatus.skillCd > 0 : hud.attackPotionCd > 0 || (hud.attackPotions || 0) <= 0,
                  onTrigger: () => {
                    if (!sessionRef.current) return;
                    if (hud.petStatus) {
                      triggerPetActiveSkill(sessionRef.current, persistRef.current, callbacksRef.current);
                    } else {
                      triggerAttackPotionWave(sessionRef.current, persistRef.current, callbacksRef.current, () => {
                        persistRef.current = { ...persistRef.current, attackPotions: Math.max(0, (persistRef.current.attackPotions || 0) - 1) };
                        onUpdateState((prev) => ({ ...prev, attackPotions: Math.max(0, (prev.attackPotions || 0) - 1) }));
                      });
                    }
                  },
                },
                {
                  id: 'o',
                  kbd: 'O',
                  label: `💀 Đệ (${hud.allySkullsCount || 0})`,
                  sub: hud.skullCommandMode === 'guard' ? 'Hộ vệ' : hud.skullCommandMode === 'hunt' ? 'Săn' : 'Trỏ',
                  color: '#ff8787',
                  onTrigger: () => sessionRef.current && triggerSkullArmySummon(sessionRef.current, persistRef.current, callbacksRef.current),
                },
                {
                  id: 'p',
                  kbd: 'P',
                  label: '🎥 Góc Nhìn',
                  sub: hud.viewMode === 'character_pov' ? 'FPS' : 'Toàn',
                  color: '#66d9e8',
                  onTrigger: () => {
                    if (!sessionRef.current) return;
                    const nextView = toggleCameraViewMode(sessionRef.current);
                    showToast(nextView === 'character_pov' ? 'Góc nhìn: Thứ Nhất (FPS)' : 'Góc nhìn: Toàn cảnh');
                  },
                },
                {
                  id: 'fire',
                  kbd: '•',
                  label: hud.autoFirePaused ? '▶ Bắn Lại' : '⏸ Ngừng Bắn',
                  sub: hud.autoFirePaused ? 'Đang tắt' : 'Tự bắn',
                  color: '#ffa94d',
                  onTrigger: () => {
                    if (!sessionRef.current) return;
                    const pausedFire = toggleCeaseFire(sessionRef.current);
                    showToast(pausedFire ? 'Đã ngừng bắn' : 'Đã mở hỏa lực lại');
                  },
                },
              ];
              const radius = 122;
              return wheelNodes.map((node, i) => {
                const ang = (i / wheelNodes.length) * Math.PI * 2 - Math.PI / 2;
                const nx = Math.cos(ang) * radius;
                const ny = Math.sin(ang) * radius;
                return (
                  <button
                    key={node.id}
                    type="button"
                    disabled={node.disabled}
                    onClick={() => {
                      node.onTrigger();
                      setQuickWheelOpen(false);
                    }}
                    style={{
                      transform: `translate(${nx}px, ${ny}px)`,
                      borderColor: node.disabled ? 'rgba(255,255,255,0.12)' : `${node.color}aa`,
                    }}
                    className={`absolute min-w-[68px] min-h-[48px] px-2 py-1.5 rounded-xl border flex flex-col items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer ${
                      node.disabled ? 'bg-[#12161e]/90 text-[#868e96] cursor-not-allowed' : 'bg-[#151926]/95 text-white'
                    }`}
                  >
                    <div className="text-[10px] font-black leading-tight whitespace-nowrap" style={{ color: node.disabled ? '#868e96' : node.color }}>
                      [{node.kbd}] {node.label}
                    </div>
                    <div className="font-mono-num text-[9px] text-[#ffd43b] tabular-nums mt-0.5">{node.sub}</div>
                  </button>
                );
              });
            })()}

            {/* Center Close Hub */}
            <button
              type="button"
              onClick={() => setQuickWheelOpen(false)}
              className="relative z-10 w-24 h-24 rounded-full bg-gradient-to-b from-[#2b1947] to-[#140e24] border-2 border-[#ffd43b] text-white flex flex-col items-center justify-center shadow-[0_0_24px_rgba(255,212,59,0.45)] cursor-pointer hover:brightness-110"
            >
              <Compass className="w-5 h-5 text-[#ffd43b]" />
              <span className="text-[10px] font-arcade font-bold mt-1 text-[#ffe066]">ĐÓNG [M]</span>
            </button>
          </div>

          {/* Quick-Swap, Fusion Forge & Pet Formation Row under the Wheel */}
          <div
            className="mt-3 hud-glass rounded-xl p-2 border border-white/20 flex flex-wrap items-center justify-center gap-1.5 max-w-[380px]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={openFusionForge}
              className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-[10.5px] font-black cursor-pointer ${
                (hud.fusionReadyCount || 0) > 0
                  ? 'bg-gradient-to-r from-[#f59f00] via-[#ec4899] to-[#7c3aed] border-[#fff3bf] text-white'
                  : 'border-[#c084fc]/50 bg-[#1e1233] text-[#e5dbff]'
              }`}
            >
              [N] ✨ Hợp Thể{(hud.fusionReadyCount || 0) > 0 ? ` (${hud.fusionReadyCount})` : ''}
            </button>
            {hud.petStatus && (
              <button
                type="button"
                onClick={() => {
                  if (!sessionRef.current) return;
                  const nextForm = cyclePetFormation(sessionRef.current, persistRef.current, callbacksRef.current);
                  persistRef.current = { ...persistRef.current, petFormation: nextForm };
                  onUpdateState((prev) => ({ ...prev, petFormation: nextForm }));
                }}
                className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[#63e6be]/60 bg-[#0f2e2b] text-[#c3fae8] text-[10.5px] font-bold cursor-pointer"
              >
                [U] {getPetFormationMeta(hud.petStatus.formation).icon} {getPetFormationMeta(hud.petStatus.formation).shortLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => setQuickSwapTab((t) => (t === 'gun' ? null : 'gun'))}
              className="min-h-[36px] px-2.5 py-1 rounded-lg border border-white/20 bg-black/60 text-[#ffe066] text-[10.5px] font-bold cursor-pointer"
            >
              🔫 Đổi Súng
            </button>
            <button
              type="button"
              onClick={() => setQuickSwapTab((t) => (t === 'vehicle' ? null : 'vehicle'))}
              className="min-h-[36px] px-2.5 py-1 rounded-lg border border-white/20 bg-black/60 text-[#74c0fc] text-[10.5px] font-bold cursor-pointer"
            >
              🛡️ Đổi Xe
            </button>
            <button
              type="button"
              onClick={() => setQuickSwapTab((t) => (t === 'hero' ? null : 'hero'))}
              className="min-h-[36px] px-2.5 py-1 rounded-lg border border-white/20 bg-black/60 text-[#e599f7] text-[10.5px] font-bold cursor-pointer"
            >
              ⚔️ Đổi Tướng
            </button>
            {(hud.attackPotions || 0) > 0 && (
              <button
                type="button"
                disabled={hud.attackPotionCd > 0}
                onClick={() => {
                  if (!sessionRef.current) return;
                  triggerAttackPotionWave(sessionRef.current, persistRef.current, callbacksRef.current, () => {
                    persistRef.current = { ...persistRef.current, attackPotions: Math.max(0, (persistRef.current.attackPotions || 0) - 1) };
                    onUpdateState((prev) => ({ ...prev, attackPotions: Math.max(0, (prev.attackPotions || 0) - 1) }));
                  });
                  setQuickWheelOpen(false);
                }}
                className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[#b2f2bb] bg-[#2b8a3e] text-white text-[10.5px] font-bold cursor-pointer"
              >
                [J] 🧪 Thuốc ({hud.attackPotions})
              </button>
            )}
          </div>

          {quickSwapTab && (
            <div
              className="mt-2 hud-glass rounded-xl p-2 border-2 border-[#ffd43b]/60 w-[260px] max-h-[170px] overflow-y-auto custom-scroll space-y-1"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between text-[10px] font-bold text-[#ffd43b] mb-1">
                <span>
                  {quickSwapTab === 'gun' ? 'CHỌN SÚNG ĐÃ MUA' : quickSwapTab === 'vehicle' ? 'CHỌN XE ĐÃ MUA' : 'ĐỔI NHÂN VẬT'}
                </span>
                <button onClick={() => setQuickSwapTab(null)} className="text-white/75 hover:text-white cursor-pointer">✕</button>
              </div>
              {quickSwapTab === 'gun' &&
                GUNS.filter((g) => !!persistRef.current.unlockedGuns?.[g.id]).map((g) => (
                  <button
                    key={g.id}
                    onClick={() => {
                      if (sessionRef.current) swapInGameGun(sessionRef.current, persistRef.current, g.id as GunId, callbacksRef.current);
                      setQuickSwapTab(null);
                      setQuickWheelOpen(false);
                    }}
                    className={`w-full text-left px-2 py-1.5 rounded text-[11px] font-bold border cursor-pointer ${
                      persistRef.current.equippedGunId === g.id ? 'bg-[#ffd43b] text-[#111412] border-white' : 'bg-black/50 text-white border-white/10'
                    }`}
                  >
                    🔫 {g.name}
                  </button>
                ))}
              {quickSwapTab === 'vehicle' &&
                VEHICLES.filter((v) => !!persistRef.current.unlockedVehicles?.[v.id]).map((v) => (
                  <button
                    key={v.id}
                    onClick={() => {
                      if (sessionRef.current) swapInGameVehicle(sessionRef.current, persistRef.current, v.id as VehicleId, callbacksRef.current);
                      setQuickSwapTab(null);
                      setQuickWheelOpen(false);
                    }}
                    className={`w-full text-left px-2 py-1.5 rounded text-[11px] font-bold border cursor-pointer ${
                      persistRef.current.equippedVehicleId === v.id && !hud.vehicleDestroyed
                        ? 'bg-[#74c0fc] text-[#111412] border-white'
                        : 'bg-black/50 text-white border-white/10'
                    }`}
                  >
                    🛡️ {v.name}
                  </button>
                ))}
              {quickSwapTab === 'hero' &&
                HEROES.filter((h) => !!persistRef.current.unlockedHeroes?.[h.id]).map((h) => (
                  <button
                    key={h.id}
                    onClick={() => {
                      if (sessionRef.current) swapInGameHero(sessionRef.current, persistRef.current, h.id as HeroId, callbacksRef.current);
                      setQuickSwapTab(null);
                      setQuickWheelOpen(false);
                    }}
                    className={`w-full text-left px-2 py-1.5 rounded text-[11px] font-bold border cursor-pointer ${
                      persistRef.current.selectedHeroId === h.id ? 'bg-[#e599f7] text-[#111412] border-white' : 'bg-black/50 text-white border-white/10'
                    }`}
                  >
                    ⚔️ {h.name}
                  </button>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-30 hud-glass rounded-xl border border-[#ffd43b]/45 px-4 py-2 text-[#ffe066] text-xs sm:text-sm font-bold whitespace-nowrap shadow-2xl">
          {toastMsg}
        </div>
      )}

      {/* Level-Up & God Chest Skill Modal with 1★–10★ Colored Tier Frames & Random Perks */}
      {levelUpState && (
        <div className="fixed inset-0 bg-black/82 backdrop-blur-md z-30 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div
            className={`w-full max-w-4xl vip-glass-card p-4 sm:p-6 flex flex-col gap-4 my-auto ${
              levelUpState.isGodChest
                ? 'border-[#ffe066]/80 bg-gradient-to-b from-[#2b1742] via-[#171024] to-[#0f0b17] shadow-[0_0_45px_rgba(255,224,102,0.38)]'
                : ''
            }`}
          >
            <div className="text-center border-b border-white/10 pb-3.5">
              <div
                className={`text-[11px] font-mono-num font-bold uppercase tracking-widest ${
                  levelUpState.isGodChest ? 'text-[#ffe066]' : 'text-[#74c0fc]'
                }`}
              >
                {levelUpState.isGodChest
                  ? 'KHO BÁU RƯƠNG THẦN · CHỌN NÂNG CẤP 4★ – 10★'
                  : 'THĂNG CẤP · BẢN NÂNG CẤP 1★ – 10★'}
              </div>
              <h2 className="font-arcade text-xl sm:text-2xl text-[#ffd43b] font-bold mt-1">
                {levelUpState.isGodChest
                  ? 'RƯƠNG THẦN KỲ BÍ'
                  : `CHỌN KỸ NĂNG — LV ${levelUpState.level}`}
              </h2>
              <p className="text-xs text-[#b5c7b7] mt-1 max-w-2xl mx-auto">
                {levelUpState.isGodChest
                  ? 'Rương Thần ban tặng 3 kỹ năng 4★–5★ (cực hiếm 6★–10★ tùy nhân phẩm). Nhấn phím 1, 2, 3 để nhận.'
                  : 'Trước khi hạ Boss 1 chỉ mở 1★–2★; hạ Boss 1 sẽ mở khóa 5★ và hiếm 6★–10★. Nhấn phím 1, 2, 3 để chọn.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {levelUpState.choices.map((offer, idx) => {
                const sk = offer.skill;
                const starTier = offer.starTier;
                const tierMeta = SKILL_STAR_TIERS[starTier] || SKILL_STAR_TIERS[1];
                const curLv = sessionRef.current?.player.skills[sk.id] || 0;
                const maxCap = (sk.maxStacks || 5) + 4;
                const nextLv = Math.min(maxCap, curLv + 1 + tierMeta.extraStacks);
                const isExclusive = !!sk.heroExclusive;
                const totalStarSlots = starTier > 5 ? 10 : 5;
                const emptyStars = Math.max(0, totalStarSlots - starTier);
                const isActivePreview = previewOfferIdx === idx;
                const ownedSkills = sessionRef.current?.player.skills || {};
                const unlockedAwakened = sessionRef.current?.awakenedWeapons || [];
                const completesFusion = getAwakenedCompletionForCandidate(ownedSkills, unlockedAwakened, sk.id);
                const partnerHint = !completesFusion
                  ? getAwakenedPartnerHintForCandidate(ownedSkills, unlockedAwakened, sk.id)
                  : null;

                return (
                  <button
                    key={`${sk.id}-${starTier}-${offer.perk.id}`}
                    onMouseEnter={() => setPreviewOfferIdx(idx)}
                    onFocus={() => setPreviewOfferIdx(idx)}
                    onClick={() => handleSelectLevelSkill(offer)}
                    className={`rounded-xl text-left p-4 flex flex-col justify-between gap-3 cursor-pointer transition-all duration-150 hover:-translate-y-1 ${
                      isActivePreview ? 'ring-2 ring-white/90' : ''
                    }`}
                    style={{
                      background: tierMeta.bgGradient,
                      border: `1.5px solid ${completesFusion ? '#ffd43b' : tierMeta.borderColor}`,
                      boxShadow: `${tierMeta.glowShadow}, inset 0 1px 0 rgba(255,255,255,0.16)`,
                    }}
                  >
                    <div>
                      {/* Star Tier Banner */}
                      <div
                        className="flex items-center justify-between gap-2 pb-2 mb-2.5 border-b"
                        style={{ borderColor: `${tierMeta.borderColor}40` }}
                      >
                        <div className="flex items-center gap-1 min-w-0">
                          <span className="text-xs tracking-tight truncate" style={{ color: tierMeta.borderColor }}>
                            {'★'.repeat(starTier)}
                            {emptyStars > 0 && <span className="text-white/20">{'★'.repeat(emptyStars)}</span>}
                          </span>
                        </div>
                        <span
                          className="text-[10px] font-arcade font-bold tracking-wide shrink-0"
                          style={{ color: tierMeta.accentColor }}
                        >
                          {tierMeta.name}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                        <span className="font-bold" style={{ color: sk.color }}>
                          {isExclusive ? `ĐỘC QUYỀN · ${sk.tag}` : sk.tag}
                        </span>
                        <span className="font-mono-num font-bold text-[#ffd43b] tabular-nums">
                          {curLv === 0 ? `MỚI → LV.${nextLv}` : `LV.${curLv} → ${nextLv}`}
                        </span>
                      </div>

                      <h3 className="font-arcade text-base font-bold text-white mb-1.5">{sk.name}</h3>
                      <p className="text-xs sm:text-[13px] text-[#dce8dc] leading-relaxed">{sk.desc}</p>

                      {completesFusion && (
                        <div
                          className="mt-2.5 rounded-lg p-2.5 border-2 bg-[#231036]/90"
                          style={{ borderColor: completesFusion.color }}
                        >
                          <div className="text-[11px] font-black text-[#ffe066]">
                            ✨ HỢP THỂ NGAY → {completesFusion.name}
                          </div>
                          <div className="text-[11px] text-[#f3d9fa] mt-0.5 leading-snug">{completesFusion.desc}</div>
                        </div>
                      )}

                      {!completesFusion && partnerHint && (
                        <div className="mt-2 rounded-lg px-2.5 py-1.5 border border-[#74c0fc]/35 bg-[#0b1b29]/80 text-[10.5px] font-bold text-[#a5d8ff]">
                          🔗 Ghép cùng <span className="text-[#ffd43b]">{partnerHint.partnerName}</span> → {partnerHint.fusion.name}
                        </div>
                      )}

                      {/* Rolled Random Perk Box */}
                      <div className="mt-2.5 rounded-lg p-2.5 border border-[#69db7c]/35 bg-[#0e1e14]/80">
                        <div className="text-[11px] font-bold text-[#69db7c]">
                          + PERK RIÊNG: {offer.perk.label}
                        </div>
                        <div className="text-[11px] text-[#d8f5a2] mt-0.5 leading-snug">{offer.perk.detail}</div>
                      </div>

                      {/* Star Tier Bonus Box */}
                      <div
                        className="mt-2 rounded-lg p-2.5 border"
                        style={{
                          backgroundColor: 'rgba(10, 14, 11, 0.6)',
                          borderColor: `${tierMeta.borderColor}55`,
                        }}
                      >
                        <div className="text-[11px] font-bold" style={{ color: tierMeta.accentColor }}>
                          {tierMeta.bonusTitle}
                        </div>
                        <div className="text-[11px] text-[#e7f0e7] mt-0.5 leading-snug">
                          {tierMeta.bonusDesc}
                        </div>
                      </div>
                    </div>

                    <div
                      className="flex items-center justify-between text-xs font-bold pt-2.5 border-t"
                      style={{ color: tierMeta.accentColor, borderColor: `${tierMeta.borderColor}40` }}
                    >
                      <span className="flex items-center gap-1.5">
                        <span className="tactical-kbd text-[10px] px-1.5 py-0">{idx + 1}</span>
                        <span>CHỌN THẺ NÀY</span>
                      </span>
                      <span className="font-mono-num text-[11px] text-[#b7c7b9] tabular-nums">Max {maxCap}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Live Skill Simulation Box below Offer Cards */}
            {levelUpState.choices.length > 0 && (
              <div className="pixel-panel-soft p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#ffe066]">
                    Mô phỏng trước khi chọn:{' '}
                    {(levelUpState.choices[previewOfferIdx] || levelUpState.choices[0]).skill.name}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {levelUpState.choices.map((_ch, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setPreviewOfferIdx(idx)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                          previewOfferIdx === idx
                            ? 'bg-[#ffd43b] text-[#111412]'
                            : 'bg-[#1a221d] text-[#c7d6c8] hover:bg-[#243129]'
                        }`}
                      >
                        Xem thử [{idx + 1}]
                      </button>
                    ))}
                  </div>
                </div>
                <SkillSimulatorCanvas
                  heroId={persistState.selectedHeroId}
                  skill={(levelUpState.choices[previewOfferIdx] || levelUpState.choices[0]).skill}
                  heroStars={persistState.heroStars?.[persistState.selectedHeroId] || 1}
                  height={128}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {mossyChestOpen && (
        <MossyChestModal
          persist={persistRef.current}
          inGame
          onUpdatePersist={onUpdateState}
          onInGameReward={(r: MossyInGameReward) => {
            const sess = sessionRef.current;
            if (!sess) return;
            if (r.healPct > 0) {
              sess.player.hp = Math.min(sess.player.maxHp, sess.player.hp + Math.round(sess.player.maxHp * r.healPct));
            }
            if (r.shieldSec > 0) {
              sess.player.shieldTimer = Math.max(sess.player.shieldTimer, r.shieldSec);
            }
            if (r.dmgBoostSec > 0) {
              sess.player.dmgBoostTimer = Math.max(sess.player.dmgBoostTimer, r.dmgBoostSec);
            }
            showToast(r.msg);
          }}
          onClose={() => {
            setMossyChestOpen(false);
            if (sessionRef.current) {
              sessionRef.current.paused = false;
              setHud(getHudSnapshot(sessionRef.current, persistRef.current, inputRef.current));
            }
          }}
        />
      )}

      {shrineOffer && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="Đền Thờ Bí Ẩn"
        >
          <div className="w-full max-w-2xl rounded-2xl border-2 border-[#c084fc]/80 bg-gradient-to-b from-[#1c102e]/95 via-[#120d1f]/95 to-[#0b0a12]/98 shadow-[0_0_48px_rgba(192,132,252,0.38)] p-4 sm:p-5 text-white">
            <div className="flex items-start justify-between gap-3 mb-3 sm:mb-4 border-b border-white/10 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl sm:text-2xl">⛩️</span>
                  <h2 className="text-base sm:text-xl font-black tracking-wider text-[#f3e8ff] uppercase">
                    {shrineOffer.title}
                  </h2>
                </div>
                <p className="text-[11px] sm:text-xs text-[#d8b4fe]/90 mt-0.5">
                  {shrineOffer.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const sess = sessionRef.current;
                  if (sess) {
                    applyShrineChoice(sess, persistRef.current, null, callbacksRef.current);
                    setHud(getHudSnapshot(sess, persistRef.current, inputRef.current));
                  }
                  setShrineOffer(null);
                }}
                className="px-2.5 py-1 rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 text-[10px] sm:text-xs font-bold text-[#e2e8f0] cursor-pointer shrink-0"
              >
                Bỏ qua [ESC]
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
              {shrineOffer.options.map((opt, idx) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    const sess = sessionRef.current;
                    if (sess) {
                      applyShrineChoice(sess, persistRef.current, opt.id, callbacksRef.current);
                      setHud(getHudSnapshot(sess, persistRef.current, inputRef.current));
                    }
                    setShrineOffer(null);
                  }}
                  className="group text-left rounded-xl border-2 p-3 transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98] flex flex-col justify-between min-h-[145px] sm:min-h-[175px]"
                  style={{
                    borderColor: `${opt.color}99`,
                    background:
                      opt.kind === 'blessing'
                        ? 'linear-gradient(160deg, rgba(16,60,46,0.9), rgba(9,24,20,0.96))'
                        : `linear-gradient(160deg, ${opt.color}26, rgba(14,10,22,0.96))`,
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <span
                        className="text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider text-[#0e0c14]"
                        style={{ backgroundColor: opt.color }}
                      >
                        {opt.tag}
                      </span>
                      <span className="text-[10px] font-mono-num font-bold text-white/60">
                        [{idx + 1}]
                      </span>
                    </div>
                    <h3 className="text-xs sm:text-sm font-black text-white leading-snug mb-2">
                      {opt.title}
                    </h3>

                    <div className="space-y-1.5">
                      <div className="rounded-lg bg-emerald-500/12 border border-emerald-400/30 px-2 py-1">
                        <div className="text-[9px] font-black text-emerald-300 uppercase">Phước Lành</div>
                        <div className="text-[10.5px] sm:text-[11px] font-bold text-emerald-100 leading-tight">
                          {opt.boonText}
                        </div>
                      </div>
                      <div
                        className={`rounded-lg border px-2 py-1 ${
                          opt.kind === 'blessing'
                            ? 'bg-white/5 border-white/15'
                            : 'bg-rose-500/12 border-rose-400/35'
                        }`}
                      >
                        <div
                          className={`text-[9px] font-black uppercase ${
                            opt.kind === 'blessing' ? 'text-slate-300' : 'text-rose-300'
                          }`}
                        >
                          {opt.kind === 'blessing' ? 'Đánh Đổi' : 'Lời Nguyền'}
                        </div>
                        <div
                          className={`text-[10.5px] sm:text-[11px] font-bold leading-tight ${
                            opt.kind === 'blessing' ? 'text-slate-200' : 'text-rose-100'
                          }`}
                        >
                          {opt.curseText}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between text-[9.5px] font-bold text-white/70">
                    <span>{opt.durationSec > 0 ? `Thời hạn: ${opt.durationSec}s` : 'Hiệu lực ngay'}</span>
                    <span className="group-hover:translate-x-0.5 transition-transform" style={{ color: opt.color }}>
                      Ký ước →
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* In-Battle Display & Camera Settings Modal */}
      {settingsOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-md vip-glass-card p-5 text-left flex flex-col gap-3.5 max-h-[88vh] overflow-y-auto custom-scroll">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-[#ffd43b]" />
                <h3 className="font-arcade text-lg font-bold text-[#ffd43b]">CÀI ĐẶT HIỂN THỊ</h3>
              </div>
              <button
                onClick={() => setSettingsOpen(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                aria-label="Đóng cài đặt"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3 text-xs">
              <div className="pixel-panel-soft p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#e5dbff]">Độ Zoom Camera</span>
                  <span className="font-mono-num font-bold text-[#ffd43b]">{Math.round(viewSettings.cameraZoom * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={52}
                  max={180}
                  step={1}
                  value={Math.round(viewSettings.cameraZoom * 100)}
                  onChange={(e) => updateViewSettings({ cameraZoom: Number(e.target.value) / 100 })}
                  className="w-full accent-[#ffd43b] cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-[#9cb09e] font-mono-num">
                  <span>52% (Siêu rộng)</span>
                  <span>76% (Điện thoại)</span>
                  <span>180% (Cận)</span>
                </div>
              </div>

              <div className="pixel-panel-soft p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#d0ebff]">Kích thước Nhân vật</span>
                  <span className="font-mono-num font-bold text-[#74c0fc]">{Math.round(viewSettings.heroScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={160}
                  step={2}
                  value={Math.round(viewSettings.heroScale * 100)}
                  onChange={(e) => updateViewSettings({ heroScale: Number(e.target.value) / 100 })}
                  className="w-full accent-[#74c0fc] cursor-pointer"
                />
              </div>

              <div className="pixel-panel-soft p-3 flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#e5dbff]">Độ đậm Sương mù động</span>
                  <span className="font-mono-num font-bold text-[#d0bfff]">{Math.round(viewSettings.fogIntensity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(viewSettings.fogIntensity * 100)}
                  onChange={(e) => updateViewSettings({ fogIntensity: Number(e.target.value) / 100 })}
                  className="w-full accent-[#b197fc] cursor-pointer"
                  disabled={!viewSettings.dynamicFogEnabled}
                />
              </div>

              <div className="pixel-panel-soft p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#ffe066]">Chất lượng đồ họa & Hiệu năng</span>
                  <span className="text-[10px] font-mono-num text-[#9cb09e]">
                    {viewSettings.graphicsQuality === 'smooth'
                      ? 'Ưu tiên FPS'
                      : viewSettings.graphicsQuality === 'high'
                      ? 'Tối đa hiệu ứng'
                      : 'Chuẩn cân bằng'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['smooth', 'Mượt Tối Đa'],
                      ['balanced', 'Cân Bằng'],
                      ['high', 'Siêu Nét'],
                    ] as Array<[GraphicsQualityPreset, string]>
                  ).map(([preset, title]) => {
                    const active = viewSettings.graphicsQuality === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          audioEngine.uiClick();
                          updateViewSettings({ graphicsQuality: preset });
                        }}
                        className={`py-1.5 px-2 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#ffd43b] border-white text-[#111412]'
                            : 'bg-[#1a221d] border-white/15 text-[#c7d6c8] hover:bg-[#243129]'
                        }`}
                      >
                        {title}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pixel-panel-soft p-3 flex flex-col gap-2">
                {(
                  [
                    ['compactMobileHud', 'HUD gọn & Bánh xe chiêu [M]'],
                    ['showFps', 'Hiển thị bộ đo FPS'],
                    ['dynamicFogEnabled', 'Hiệu ứng sương mù động'],
                    ['skyCycleEnabled', 'Đổi màu bầu trời theo thời gian'],
                    ['screenShakeEnabled', 'Rung màn hình khi nổ / chiêu'],
                    ['showDamageNumbers', 'Hiện số sát thương bay'],
                    ['showBossTelegraphs', 'Vùng cảnh báo chiêu Boss'],
                  ] as Array<[keyof GameViewSettings, string]>
                ).map(([key, label]) => {
                  const active = Boolean(viewSettings[key]);
                  return (
                    <div key={key} className="flex items-center justify-between py-0.5">
                      <span className="font-semibold text-[#e6fcf5]">{label}</span>
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.uiClick();
                          updateViewSettings({ [key]: !active } as Partial<GameViewSettings>);
                        }}
                        className={`px-2.5 py-1 rounded-md text-[10px] font-bold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#2b8a3e] border-[#69db7c]/70 text-white'
                            : 'bg-[#1a221d] border-white/15 text-[#9cb09e]'
                        }`}
                      >
                        {active ? 'BẬT' : 'TẮT'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  audioEngine.uiClick();
                  updateViewSettings({ ...DEFAULT_GAME_VIEW_SETTINGS });
                }}
                className="pixel-btn flex-1 py-2 bg-[#2e383c] text-white text-xs font-bold"
              >
                MẶC ĐỊNH
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="pixel-btn flex-1 py-2 bg-[#51cf66] text-[#111412] text-xs font-bold"
              >
                XONG
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pause / Game Over Modal */}
      {endModal && hud && (() => {
        const isVictoryCelebration =
          endModal === 'gameover' &&
          Boolean(
            hud.bossRushVictory ||
              hud.bossKills > 0 ||
              (hud.towerFloor || 0) >= 2 ||
              hud.kills >= 30 ||
              hud.elapsed >= 60
          );
        return (
        <div className="fixed inset-0 bg-black/82 backdrop-blur-md z-30 flex items-center justify-center p-3 sm:p-4 overflow-hidden">
          {isVictoryCelebration && (
            <PixelFireworksOverlay
              variant={hud.bossRushVictory ? 'boss_rush' : 'victory'}
              shakeTargetRef={victoryShakeRef}
              shakeEnabled={viewSettings.screenShakeEnabled}
              soundEnabled={persistState.soundEnabled}
              interactive
            />
          )}
          <div
            ref={victoryShakeRef}
            className="relative z-10 w-full max-w-xl max-h-[90vh] flex flex-col my-auto will-change-transform"
          >
          <div
            className={`w-full max-h-[90vh] vip-glass-card p-5 sm:p-6 text-center flex flex-col gap-3.5 overflow-y-auto custom-scroll ${
              isVictoryCelebration ? 'victory-card-pop border-[#ffd43b]/65 shadow-[0_0_48px_rgba(255,212,59,0.28)]' : ''
            }`}
          >
            <div className="border-b border-white/10 pb-3">
              <div className="text-[11px] font-mono-num uppercase tracking-widest text-[#9cb09e]">
                {endModal === 'paused'
                  ? 'CHIẾN DỊCH ĐANG TẠM DỪNG'
                  : hud.bossRushVictory
                  ? 'PHÁ ĐẢO TOÀN BỘ 25 BOSS'
                  : isVictoryCelebration
                  ? 'CHIẾN CÔNG RỰC RỠ · BÁO CÁO CHIẾN TRƯỜNG'
                  : 'BÁO CÁO CHIẾN TRƯỜNG'}
              </div>
              <h2
                className={`font-arcade text-2xl sm:text-3xl font-bold mt-0.5 ${
                  hud.bossRushVictory
                    ? 'text-[#51cf66] victory-title-shimmer'
                    : isVictoryCelebration
                    ? 'text-[#ffd43b] victory-title-shimmer'
                    : 'text-[#ffd43b]'
                }`}
              >
                {endModal === 'paused'
                  ? 'TẠM DỪNG'
                  : hud.bossRushVictory
                  ? '🏆 CHIẾN THẮNG BOSS RUSH!'
                  : isVictoryCelebration
                  ? '✨ HOÀN THÀNH CHIẾN DỊCH!'
                  : 'KẾT THÚC TRẬN ĐẤU'}
              </h2>
              {isVictoryCelebration && (
                <div className="mt-1 text-[10px] text-[#ffe066]/80 font-semibold tracking-wide">
                  Chạm ra nền tối để bắn thêm pháo hoa pixel
                </div>
              )}
              {hud.bossRushVictory && (
                <div className="mt-1.5 inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-emerald-950/70 border border-emerald-400/50 text-xs font-bold text-emerald-200">
                  <span>⏱ Thời gian hoàn thành: {formatTimer(hud.elapsed)}</span>
                  {(persistState.bestBossRushTimeSec || 0) > 0 && (
                    <span className="text-[#ffd43b]">
                      · Kỷ lục: {formatTimer(persistState.bestBossRushTimeSec || 0)}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-left font-mono-num shrink-0">
              <div className="vip-stat-tile p-2.5">
                <div className="text-[10px] text-[#9cb09e]">
                  {hud.bossRushVictory ? 'Thời gian phá đảo' : 'Thời gian sống sót'}
                </div>
                <div className="text-sm sm:text-base font-bold text-white">{formatTimer(hud.elapsed)}</div>
              </div>
              <div className="vip-stat-tile p-2.5">
                <div className="text-[10px] text-[#9cb09e]">Cấp độ / Wave</div>
                <div className="text-sm sm:text-base font-bold text-[#74c0fc]">
                  LV.{hud.level} · WAVE {hud.wave}
                </div>
              </div>
              <div className="vip-stat-tile p-2.5">
                <div className="text-[10px] text-[#9cb09e]">Quái / Boss đã hạ</div>
                <div className="text-sm sm:text-base font-bold text-[#ff8787]">
                  {hud.kills} Quái · {hud.bossKills} Boss
                </div>
              </div>
              <div className="vip-stat-tile p-2.5">
                <div className="text-[10px] text-[#9cb09e]">Xu thu được</div>
                <div className="text-sm sm:text-base font-bold text-[#ffd43b]">+{hud.runCoins.toLocaleString()} XU</div>
              </div>
              <div className="vip-stat-tile p-2.5">
                <div className="text-[10px] text-[#9cb09e]">Kim Cương / Chìa</div>
                <div className="text-sm font-bold text-[#67e8f9]">
                  +{hud.runDiamonds} KC · +{hud.runGachaKeys} Chìa
                </div>
              </div>
              <div className="vip-stat-tile p-2.5">
                <div className="text-[10px] text-[#9cb09e]">Mảnh Giáp / Giáp Boss</div>
                <div className="text-sm font-bold text-[#e599f7]">
                  +{hud.runArmorFragments} Mảnh · +{hud.lootedArmorsCount} Giáp
                </div>
              </div>
              <div className="vip-stat-tile p-2.5">
                <div className="text-[10px] text-[#9cb09e]">Né Hoàn Hảo / Chế độ</div>
                <div className="text-sm font-bold text-[#66d9e8]">
                  {hud.perfectDodgeCount || 0} lần ·{' '}
                  {hud.gameMode === 'boss_rush'
                    ? `Boss Rush (${hud.bossRushIndex || 0}/${hud.bossRushTotal || 25})`
                    : hud.gameMode === 'endless_tower'
                    ? `Tháp T${Math.max(1, hud.towerFloor || 1)}`
                    : 'Sinh Tồn'}
                </div>
              </div>
              {hud.gameMode === 'boss_rush' && (
                <div className="col-span-2 pixel-panel-soft p-2.5 flex items-center justify-between border border-rose-400/45 bg-rose-950/35">
                  <span className="text-xs text-rose-200 font-bold">
                    Tiến độ Boss Rush: {hud.bossRushIndex || 0}/{hud.bossRushTotal || 25} Boss
                  </span>
                  <span className="text-sm font-black text-amber-300">
                    +{(hud.runDarkSteel || 0).toLocaleString()} ĐÁ HẮC THIẾT
                  </span>
                </div>
              )}
              {hud.gameMode === 'endless_tower' && (
                <div className="col-span-2 pixel-panel-soft p-2.5 flex items-center justify-between border border-fuchsia-400/40 bg-fuchsia-950/35">
                  <span className="text-xs text-fuchsia-200 font-bold">
                    Tháp Vô Tận · Tầng {Math.max(1, hud.towerFloor || 1)}
                  </span>
                  <span className="text-sm font-black text-fuchsia-300">
                    +{(hud.runDarkSteel || 0).toLocaleString()} ĐÁ HẮC THIẾT
                  </span>
                </div>
              )}
              {persistState.selectedHeroId === 'abyss_sovereign' && (
                <div className="col-span-2 pixel-panel-soft p-2.5 flex items-center justify-between">
                  <span className="text-xs text-[#9cb09e]">Đầu lâu thu thập:</span>
                  <span className="text-sm font-bold text-[#ff4d6d]">+{hud.runSkulls} ĐẦU LÂU</span>
                </div>
              )}
            </div>

            {hud.dpsBreakdown && hud.dpsBreakdown.length > 0 && (() => {
              const totalDmgAll = hud.dpsBreakdown.reduce((acc, row) => acc + row.totalDmg, 0);
              const durSec = Math.max(1, hud.elapsed);
              const overallDps = Math.round(totalDmgAll / durSec);
              const catLabel: Record<string, string> = {
                weapon: 'Vũ khí',
                skill: 'Kỹ năng',
                pet: 'Pet',
                vehicle: 'Xe',
                other: 'Khác',
              };
              return (
                <div className="pixel-panel-soft p-3 text-left flex flex-col gap-2 min-h-0">
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/10">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#ffd43b]">
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>THỐNG KÊ SÁT THƯƠNG (DPS BREAKDOWN)</span>
                    </div>
                    <div className="text-[10px] font-mono-num text-[#d0ebff]">
                      {overallDps.toLocaleString()} DPS · {hud.skyPhaseLabel || 'Bình Minh'}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-mono-num text-[#9cb09e]">
                    <span>Tổng sát thương: <b className="text-white">{totalDmgAll.toLocaleString()}</b></span>
                    <span>Nguồn: <b className="text-[#ffd43b]">{hud.dpsBreakdown.length}</b></span>
                  </div>
                  <div className="flex flex-col gap-1.5 max-h-[24vh] overflow-y-auto custom-scroll pr-1">
                    {hud.dpsBreakdown.map((row) => {
                      const pct = totalDmgAll > 0 ? (row.totalDmg / totalDmgAll) * 100 : 0;
                      const rowDps = Math.round(row.totalDmg / durSec);
                      return (
                        <div key={row.key} className="flex flex-col gap-0.5 bg-black/30 rounded-lg px-2 py-1.5 border border-white/5">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: row.color }} />
                              <span className="font-bold text-white truncate">{row.label}</span>
                              <span className="text-[9px] text-[#9cb09e] shrink-0">[{catLabel[row.category] || 'Khác'}]</span>
                            </div>
                            <span className="font-mono-num text-[10px] font-bold text-[#ffd43b] shrink-0">
                              {pct.toFixed(1)}%
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{ width: `${Math.min(100, Math.max(2, pct))}%`, backgroundColor: row.color }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[9.5px] font-mono-num text-[#bfd0c6]">
                            <span>{row.totalDmg.toLocaleString()} DMG · {rowDps.toLocaleString()}/s</span>
                            <span>{row.hits} hit · Max {row.maxHit.toLocaleString()}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {hud.activeSkills.length > 0 && (
              <div className="pixel-panel-soft p-3 text-left flex flex-col min-h-0 overflow-hidden">
                <div className="text-[11px] text-[#9cb09e] font-bold mb-2 shrink-0 flex items-center justify-between">
                  <span>KỸ NĂNG ĐÃ SỞ HỮU ({hud.activeSkills.length})</span>
                  <span className="text-[10px] text-[#74c0fc]">Cuộn để xem thêm</span>
                </div>
                <div className="flex flex-wrap gap-1.5 overflow-y-auto custom-scroll max-h-[26vh] pr-1">
                  {hud.activeSkills.map((sk) => {
                    const stMeta = SKILL_STAR_TIERS[sk.starTier] || SKILL_STAR_TIERS[1];
                    return (
                      <span
                        key={sk.id}
                        className="px-2 py-0.5 text-[10px] font-bold text-[#111412] rounded border"
                        style={{ backgroundColor: sk.color, borderColor: stMeta.borderColor }}
                      >
                        {sk.starTier}★ {sk.name} Lv.{sk.lv}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {endModal === 'paused' && (() => {
              const curDiff = getDifficultyById(hud.difficulty);
              const curHeroId = sessionRef.current?.heroId || persistState.selectedHeroId;
              const heroStars = persistState.heroStars?.[curHeroId] || 0;
              const heroCfg = getHeroById(curHeroId);
              const heroLuck = getHeroLuckBonus(curHeroId, heroStars, heroCfg?.unlockCost);
              return (
                <div className="rounded-xl p-2.5 bg-[#121c21]/90 border border-white/10 text-left flex flex-col gap-1.5 shrink-0">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded text-[#111412] font-arcade text-[10px]" style={{ backgroundColor: curDiff.color }}>
                        {curDiff.name}
                      </span>
                      <span className="text-[#bfd0c6]">{curDiff.tag}</span>
                    </span>
                    <span className="font-mono-num text-[11px]" style={{ color: heroLuck.color }}>
                      🍀 {heroLuck.tierName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono-num font-bold text-[#a5d8ff] pt-1 border-t border-white/10">
                    <span>Tỷ lệ Rơi Đồ: <b className="text-[#ffd43b]">x{(curDiff.dropLuckMult * heroLuck.dropLuckMult).toFixed(2)}</b></span>
                    <span>Xác suất Buff Xịn: <b className="text-[#69db7c]">x{(curDiff.buffRarityMult * heroLuck.buffRarityMult).toFixed(2)}</b></span>
                  </div>
                </div>
              );
            })()}

            {endModal === 'paused' && (
              <div className="pixel-panel-soft p-3 text-left flex flex-col gap-2 shrink-0">
                <div className="flex items-center justify-between gap-3 pb-1.5 border-b border-white/10">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-white whitespace-nowrap">
                    <Volume2 className="w-3.5 h-3.5 text-[#ffd43b]" />
                    <span>Âm lượng tổng (Master)</span>
                  </div>
                  <div className="flex items-center gap-2 flex-1 max-w-[200px]">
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
                    <span className="font-mono-num text-[11px] font-bold text-[#ffd43b] w-9 text-right">{masterVol}%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#ffe066] whitespace-nowrap">
                    <Volume2 className="w-3.5 h-3.5 text-[#ffd43b]" />
                    <span>Hiệu ứng (SFX)</span>
                  </div>
                  <div className="flex items-center gap-2 flex-1 max-w-[200px]">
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
                      aria-label="Âm lượng hiệu ứng (Sound Effects)"
                    />
                    <span className="font-mono-num text-[11px] font-bold text-white w-9 text-right">{sfxVol}%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#74c0fc] whitespace-nowrap">
                    <Music className="w-3.5 h-3.5 text-[#74c0fc]" />
                    <span>Nhạc nền (BGM)</span>
                  </div>
                  <div className="flex items-center gap-2 flex-1 max-w-[200px]">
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
                      aria-label="Âm lượng nhạc nền (BGM)"
                    />
                    <span className="font-mono-num text-[11px] font-bold text-white w-9 text-right">{bgmVol}%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#ff922b] whitespace-nowrap">
                    <Crosshair className="w-3.5 h-3.5 text-[#ff922b]" />
                    <span>Tiếng súng</span>
                  </div>
                  <div className="flex items-center gap-2 flex-1 max-w-[200px]">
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
                      aria-label="Âm lượng tiếng súng"
                    />
                    <span className="font-mono-num text-[11px] font-bold text-white w-9 text-right">{gunshotsVol}%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#51cf66] whitespace-nowrap">
                    <Sparkles className="w-3.5 h-3.5 text-[#51cf66]" />
                    <span>Âm thanh UI</span>
                  </div>
                  <div className="flex items-center gap-2 flex-1 max-w-[200px]">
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
                      aria-label="Âm lượng giao diện"
                    />
                    <span className="font-mono-num text-[11px] font-bold text-white w-9 text-right">{uiVol}%</span>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-white/10">
                  <span className="text-xs font-bold text-[#96f2d7] flex items-center gap-1.5">
                    <Gamepad2 className="w-3.5 h-3.5" />
                    <span>Cần gạt di chuyển trên màn hình</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.uiClick();
                      setShowJoystick((v) => !v);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                      showJoystick
                        ? 'bg-[#2b8a3e] border-[#69db7c]/70 text-white'
                        : 'bg-[#1a221d] border-white/15 text-[#9cb09e]'
                    }`}
                  >
                    {showJoystick ? 'ĐANG BẬT' : 'ĐANG TẮT'}
                  </button>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-white/10">
                  <span className="text-xs font-bold text-[#d0ebff] flex items-center gap-1.5">
                    <Settings className="w-3.5 h-3.5 text-[#ffd43b]" />
                    <span>Zoom camera ({Math.round(viewSettings.cameraZoom * 100)}%) & Hiển thị</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.uiClick();
                      setSettingsOpen(true);
                    }}
                    className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#3b2978] border border-[#b197fc]/60 text-white cursor-pointer hover:bg-[#4c3599]"
                  >
                    MỞ CÀI ĐẶT
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 shrink-0 pt-1">
              {endModal === 'paused' && (
                <button
                  onClick={togglePause}
                  className="pixel-btn min-h-[44px] flex-1 py-2.5 px-4 bg-[#51cf66] text-[#111412] font-bold text-sm flex items-center justify-center gap-1.5"
                >
                  <Play className="w-4 h-4 fill-[#111412]" />
                  <span>TIẾP TỤC</span>
                </button>
              )}
              <button
                onClick={() => {
                  if (endModal === 'paused' && sessionRef.current && !recordedRunRef.current) {
                    recordedRunRef.current = true;
                    onFinishRun(
                      sessionRef.current.runCoins,
                      sessionRef.current.elapsed,
                      sessionRef.current.kills,
                      sessionRef.current.runSkulls,
                      sessionRef.current.runArmorFragments,
                      sessionRef.current.lootedArmors,
                      sessionRef.current.runDiamonds,
                      sessionRef.current.runGachaKeys,
                      sessionRef.current.defeatedBosses,
                      sessionRef.current.lootedVehiclePlates,
                      buildRunSummary(sessionRef.current),
                      sessionRef.current.runDarkSteel || 0
                    );
                  }
                  initSession();
                }}
                className="pixel-btn min-h-[44px] flex-1 py-2.5 px-4 bg-[#ffd43b] text-[#111412] font-bold text-sm flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                <span>CHƠI LẠI</span>
              </button>
              <button
                onClick={() => {
                  const sess = sessionRef.current;
                  const summary = sess && !recordedRunRef.current ? buildRunSummary(sess) : undefined;
                  if (sess && summary) recordedRunRef.current = true;
                  onExitLobby(
                    endModal === 'paused' && sess ? sess.runCoins : 0,
                    sess ? sess.elapsed : 0,
                    sess ? sess.kills : 0,
                    endModal === 'paused' && sess ? sess.runSkulls : 0,
                    endModal === 'paused' && sess ? sess.runArmorFragments : 0,
                    endModal === 'paused' && sess ? sess.lootedArmors : [],
                    endModal === 'paused' && sess ? sess.runDiamonds : 0,
                    endModal === 'paused' && sess ? sess.runGachaKeys : 0,
                    endModal === 'paused' && sess ? sess.defeatedBosses : undefined,
                    endModal === 'paused' && sess ? sess.lootedVehiclePlates : [],
                    summary,
                    endModal === 'paused' && sess ? sess.runDarkSteel || 0 : 0
                  );
                }}
                className="pixel-btn min-h-[44px] flex-1 py-2.5 px-4 bg-[#2e383c] text-white font-bold text-sm"
              >
                VỀ SẢNH
              </button>
            </div>
          </div>
          </div>
        </div>
        );
      })()}

      {/* Free-Form Max-Level Awakened Weapon Fusion Forge Modal ([N]) */}
      {fusionForgeOpen && hud && (
        <div
          className="fixed inset-0 z-40 bg-black/82 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          onClick={closeFusionForge}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border-2 border-[#ffd43b]/70 bg-gradient-to-b from-[#1f1033] via-[#130b20] to-[#0a0712] p-4 sm:p-5 shadow-[0_0_50px_rgba(236,72,153,0.4)] flex flex-col gap-3.5 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div>
                <div className="text-[10px] font-arcade font-black tracking-widest uppercase text-[#f783ac]">
                  LÒ RÈN THỨC TỈNH · GHÉP NỐI TỰ DO
                </div>
                <h2 className="font-arcade text-base sm:text-xl font-black text-[#ffe066] mt-0.5">
                  HỢP THỂ 2 KỸ NĂNG / VŨ KHÍ CẤP TỐI ĐA
                </h2>
              </div>
              <button
                type="button"
                onClick={closeFusionForge}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                aria-label="Đóng lò rèn thức tỉnh"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-[11px] sm:text-xs text-[#d0bfff] leading-relaxed">
              Chọn bất kỳ 2 kỹ năng đã đạt cấp tối đa (hoặc Súng/Kiếm chính từ Lv.5 trở lên) để rèn thành một <span className="text-[#ffe066] font-bold">Vũ Khí Thức Tỉnh</span> song sắc với đòn tấn công hoành tráng và vòng ấn ký hộ thể!
            </p>

            {/* Core Candidates Grid */}
            {(!hud.fusionCandidates || hud.fusionCandidates.length === 0) ? (
              <div className="rounded-xl border border-white/10 bg-black/40 p-5 text-center text-xs text-[#adb5bd]">
                Chưa có lõi nào đạt cấp tối đa. Hãy nâng kỹ năng lên cấp tối đa hoặc đạt Lv.5 để mở khóa Súng & Kiếm chính!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[260px] overflow-y-auto custom-scroll pr-1">
                {hud.fusionCandidates.map((core) => {
                  const selIdx = selectedCoreIds.indexOf(core.id);
                  const isSelected = selIdx >= 0;
                  return (
                    <button
                      key={core.id}
                      type="button"
                      onClick={() => toggleFusionCore(core.id)}
                      className={`text-left p-2.5 rounded-xl border-2 transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-[#2e1848] border-[#ffd43b] shadow-[0_0_16px_rgba(255,212,59,0.45)]'
                          : 'bg-black/45 border-white/15 hover:border-white/40'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-8 h-8 rounded-lg border border-white/40 shrink-0 flex items-center justify-center font-black text-xs text-[#111412] shadow"
                          style={{ backgroundColor: core.color }}
                        >
                          {core.kind === 'weapon' ? '⚔' : '✦'}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{core.name}</div>
                          <div className="text-[10px] text-[#adb5bd] flex items-center gap-1.5">
                            <span>{core.kind === 'weapon' ? 'Vũ khí chính' : 'Kỹ năng tối đa'}</span>
                            <span className="text-[#ffd43b] font-mono-num font-bold">Lv.{core.level}</span>
                          </div>
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-black shrink-0 ${
                          isSelected ? 'bg-[#ffd43b] text-[#111412]' : 'bg-white/10 text-white/65'
                        }`}
                      >
                        {isSelected ? `LÕI ${selIdx + 1}` : 'CHỌN'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Fusion Action Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-2 border-t border-white/10">
              <div className="text-[11px] text-[#e5dbff]">
                {selectedCoreIds.length === 2 ? (
                  <span className="text-[#ffe066] font-bold">
                    ✨ Đã sẵn sàng ghép nối 2 lõi thành Vũ Khí Thức Tỉnh!
                  </span>
                ) : (
                  <span>Đã chọn {selectedCoreIds.length}/2 lõi cấp tối đa</span>
                )}
              </div>
              <button
                type="button"
                disabled={selectedCoreIds.length !== 2}
                onClick={handleConfirmFusion}
                className={`min-h-[42px] px-5 py-2 rounded-xl font-arcade text-xs sm:text-sm font-black border-2 transition-all cursor-pointer ${
                  selectedCoreIds.length === 2
                    ? 'bg-gradient-to-r from-[#f59f00] via-[#ec4899] to-[#7c3aed] border-[#fff3bf] text-white shadow-[0_0_24px_rgba(236,72,153,0.65)] hover:brightness-110 active:scale-95'
                    : 'bg-black/45 border-white/15 text-[#868e96] cursor-not-allowed'
                }`}
              >
                ✨ HỢP THỂ NGAY
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Boss Rush Full-Screen Dramatic Start Cinematic */}
      {bossRushIntro && (
        <div
          onClick={dismissBossRushIntro}
          className="fixed inset-0 z-50 overflow-hidden bg-black/85 flex flex-col items-center justify-center cursor-pointer select-none"
        >
          <div className="boss-rush-vignette-pulse absolute inset-0 pointer-events-none" />
          <div className="boss-rush-slash absolute top-1/3 left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-[#ff2a4b] to-transparent shadow-[0_0_24px_#ff2a4b]" />
          <div className="boss-rush-slash absolute bottom-1/3 left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-[#ffd43b] to-transparent shadow-[0_0_24px_#ffd43b]" style={{ animationDelay: '0.18s' }} />

          <div className="relative z-10 text-center px-6">
            <div className="boss-rush-slam text-[11px] sm:text-sm font-arcade font-black tracking-[0.28em] text-[#ff8787] uppercase mb-2">
              ⚔ ĐẤU TRƯỜNG SINH TỬ · 25 BOSS LIÊN TIẾP ⚔
            </div>
            <h1 className="boss-rush-slam font-arcade text-4xl sm:text-7xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-b from-[#fff3bf] via-[#ffd43b] to-[#ff2a4b] drop-shadow-[0_0_32px_rgba(255,42,75,0.85)]">
              BOSS RUSH
            </h1>
            <div
              key={bossRushIntro}
              className="boss-rush-countdown-pop mt-5 font-arcade text-6xl sm:text-8xl font-black"
              style={{
                color: bossRushIntro === 'FIGHT' ? '#ffd43b' : '#ffffff',
                textShadow:
                  bossRushIntro === 'FIGHT'
                    ? '0 0 38px rgba(255,212,59,0.95), 0 0 70px rgba(255,42,75,0.85)'
                    : '0 0 32px rgba(255,42,75,0.9)',
              }}
            >
              {bossRushIntro === 'FIGHT' ? 'CHIẾN!' : bossRushIntro}
            </div>
            <div className="mt-6 text-[11px] sm:text-xs font-bold tracking-widest uppercase text-white/65">
              Chạm màn hình để bỏ qua
            </div>
          </div>
        </div>
      )}

      {/* Boss Rush Full-Screen Victory Celebration Cinematic */}
      {bossRushVictoryCine && hud && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-gradient-to-b from-[#1a0d2e]/96 via-[#1e0b16]/96 to-[#09060d]/98 select-none">
          <div
            ref={bossRushVictoryShakeRef}
            className="relative w-full h-full flex flex-col items-center justify-center p-4 will-change-transform"
          >
          {/* Rotating Golden Sunburst Rays */}
          <div
            className="boss-rush-ray-spin absolute w-[140vmax] h-[140vmax] pointer-events-none opacity-30"
            style={{
              background:
                'repeating-conic-gradient(from 0deg, rgba(255,212,59,0.45) 0deg 10deg, transparent 10deg 26deg)',
            }}
          />
          {/* Custom Pixel Particle Fireworks Canvas with Synced Screen Shake */}
          <PixelFireworksOverlay
            variant="boss_rush"
            shakeTargetRef={bossRushVictoryShakeRef}
            shakeEnabled={viewSettings.screenShakeEnabled}
            soundEnabled={persistState.soundEnabled}
            interactive
          />
          {/* Falling Confetti Particles */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {Array.from({ length: 28 }).map((_, i) => (
              <span
                key={i}
                className="boss-rush-confetti absolute top-[-20px] w-2.5 h-4 rounded-xs"
                style={{
                  left: `${(i * 3.7) % 100}%`,
                  backgroundColor: ['#ffd43b', '#ff6b6b', '#51cf66', '#38bdf8', '#e599f7', '#ffffff'][i % 6],
                  animationDuration: `${2.2 + (i % 5) * 0.45}s`,
                  animationDelay: `${(i % 7) * 0.16}s`,
                }}
              />
            ))}
          </div>

          <div className="relative z-10 text-center max-w-lg flex flex-col items-center gap-3 pointer-events-none">
            <div className="boss-rush-slam text-5xl sm:text-6xl drop-shadow-[0_0_24px_#ffd43b]">🏆</div>
            <div className="boss-rush-slam text-[11px] sm:text-xs font-arcade font-black tracking-[0.26em] text-[#ffe066] uppercase">
              CHIẾN TÍCH HUYỀN THOẠI · 25/25 BOSS ĐÃ BỊ HẠ
            </div>
            <h1 className="boss-rush-slam victory-title-shimmer font-arcade text-3xl sm:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-b from-[#ffffff] via-[#ffd43b] to-[#f59f00] drop-shadow-[0_0_28px_rgba(255,212,59,0.8)]">
              PHÁ ĐẢO BOSS RUSH!
            </h1>
            <div className="font-mono-num text-base sm:text-lg font-black text-[#69db7c] mt-1">
              Thời gian hoàn thành: {formatTimer(hud.elapsed)}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 mt-1 text-[11px] sm:text-xs font-bold">
              <span className="px-3 py-1 rounded-full bg-[#ffd43b]/20 border border-[#ffd43b] text-[#ffe066]">+500.000 Xu</span>
              <span className="px-3 py-1 rounded-full bg-[#22d3ee]/20 border border-[#22d3ee] text-[#99e9f2]">+250 Kim Cương</span>
              <span className="px-3 py-1 rounded-full bg-[#a855f7]/20 border border-[#c084fc] text-[#e9d5ff]">+20 Đá Hắc Thiết</span>
              <span className="px-3 py-1 rounded-full bg-[#f59f00]/20 border border-[#fcc419] text-[#fff3bf]">+15 Chìa</span>
            </div>
            <div className="text-[10px] sm:text-[11px] font-bold text-[#ffe066]/80 tracking-wide">
              Chạm màn hình để bắn thêm pháo hoa pixel!
            </div>
            <button
              type="button"
              onClick={() => {
                clearBossRushTimers();
                setBossRushVictoryCine(false);
                setEndModal('gameover');
              }}
              className="pointer-events-auto mt-3 px-7 py-3 rounded-xl bg-gradient-to-r from-[#ffd43b] via-[#f59f00] to-[#ff6b6b] border-2 border-white text-[#111412] font-arcade text-sm sm:text-base font-black shadow-[0_0_32px_rgba(255,212,59,0.7)] hover:brightness-110 active:scale-95 cursor-pointer"
            >
              XEM TỔNG KẾT
            </button>
          </div>
          </div>
        </div>
      )}
    </div>
  );
};
