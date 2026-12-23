import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BarChart3, Camera, Crosshair, Diamond, Flame, Gamepad2, Hammer, KeyRound, Maximize2, MoreVertical, Music, Pause, PauseCircle, Play, PlayCircle, RotateCcw, Settings, Shield, Skull, Sparkles, Swords, Volume2, VolumeX, X, Zap, ZoomIn, ZoomOut } from 'lucide-react';
import {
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
  applySkillUpgrade,
  createGameSession,
  cycleWeaponMode,
  DEFAULT_GAME_VIEW_SETTINGS,
  EngineCallbacks,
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
import { BossArmorId, GameMode, GameSession, GameViewSettings, GunId, HeroId, HudSnapshot, PersistentState, RunMatchSummary, SkillOffer, VehicleArmorPlateSlot, VehicleId } from '../types/game';

const VIEW_SETTINGS_STORAGE_KEY = 'lob_view_settings_v1';

function loadGameViewSettings(): GameViewSettings {
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(VIEW_SETTINGS_STORAGE_KEY) : null;
    if (!raw) return { ...DEFAULT_GAME_VIEW_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameViewSettings>;
    return {
      cameraZoom:
        typeof parsed.cameraZoom === 'number' && Number.isFinite(parsed.cameraZoom)
          ? Math.max(0.65, Math.min(1.8, parsed.cameraZoom))
          : DEFAULT_GAME_VIEW_SETTINGS.cameraZoom,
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
    };
  } catch {
    return { ...DEFAULT_GAME_VIEW_SETTINGS };
  }
}
import { audioEngine } from '../utils/audio';
import { MossyChestModal, MossyInGameReward } from './MossyChestModal';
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
  const [fpsDisplay, setFpsDisplay] = useState(60);
  const recordedRunRef = useRef(false);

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
        const nextZoom = Math.round(Math.max(0.65, Math.min(1.8, prev.cameraZoom + delta)) * 100) / 100;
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
      setEndModal('gameover');
    },
  });

  const initSession = useCallback(() => {
    inputRef.current.keys = {};
    inputRef.current.moveVec = { x: 0, y: 0, active: false };
    joystickTouchIdRef.current = null;
    setJoystickDragging(false);
    recordedRunRef.current = false;
    setUtilityMenuOpen(false);
    audioEngine.setBgmMode('normal');
    lastBgmModeRef.current = 'normal';
    const sess = createGameSession(persistRef.current, persistRef.current.selectedHeroId, gameMode);
    sessionRef.current = sess;
    setLevelUpState(null);
    setEndModal(null);
    setHud(getHudSnapshot(sess, persistRef.current, inputRef.current));
    if (persistRef.current.soundEnabled) {
      audioEngine.startBgm();
    }
  }, [gameMode]);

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
      const dpr = Math.min(2, window.devicePixelRatio || 1);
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
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const viewW = Math.max(320, Math.floor(rect.width));
        const viewH = Math.max(240, Math.floor(rect.height));
        const curZoom = Math.max(0.65, Math.min(1.8, viewSettingsRef.current.cameraZoom || 1.12));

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

      if (sess.choosingSkill && levelUpState) {
        if (key === '1' && levelUpState.choices[0]) handleSelectLevelSkill(levelUpState.choices[0], true);
        if (key === '2' && levelUpState.choices[1]) handleSelectLevelSkill(levelUpState.choices[1], true);
        if (key === '3' && levelUpState.choices[2]) handleSelectLevelSkill(levelUpState.choices[2], true);
        return;
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        cycleWeaponMode(sess, persistRef.current, callbacksRef.current);
      } else if (key === 'v') {
        triggerUltraSpecialSkill(sess, persistRef.current, callbacksRef.current);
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
      } else if (key === 'v') {
        triggerComboFinisher(sess, persistRef.current, callbacksRef.current);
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
        sess.paused = !sess.paused;
        setEndModal(sess.paused ? 'paused' : null);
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
  }, [levelUpState, mossyChestOpen, handleSelectLevelSkill, showToast]);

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
    const onCanvasTouchStart = (e: TouchEvent) => {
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
      for (let i = 0; i < e.touches.length; i++) {
        const t = e.touches[i];
        const isLeftZone = t.clientX < window.innerWidth * 0.45;
        if (isLeftZone && !canvasTouchOrigin) {
          canvasTouchOrigin = { x: t.clientX, y: t.clientY, id: t.identifier };
        } else {
          inputRef.current.aim.active = true;
          inputRef.current.aim.screenX = t.clientX;
          inputRef.current.aim.screenY = t.clientY;
        }
      }
    };

    const onCanvasTouchMove = (e: TouchEvent) => {
      const sess = sessionRef.current;
      if (!sess || sess.paused || sess.choosingSkill || sess.gameOver || sess.dyingTimer > 0) return;
      for (let i = 0; i < e.touches.length; i++) {
        const t = e.touches[i];
        if (canvasTouchOrigin && t.identifier === canvasTouchOrigin.id) {
          const dx = t.clientX - canvasTouchOrigin.x;
          const dy = t.clientY - canvasTouchOrigin.y;
          if (Math.hypot(dx, dy) > 8) {
            inputRef.current.moveVec = {
              x: Math.max(-1, Math.min(1, dx / 55)),
              y: Math.max(-1, Math.min(1, dy / 55)),
              active: true,
            };
          }
        } else {
          inputRef.current.aim.active = true;
          inputRef.current.aim.screenX = t.clientX;
          inputRef.current.aim.screenY = t.clientY;
        }
      }
    };

    const onCanvasTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        canvasTouchOrigin = null;
        inputRef.current.moveVec = { x: 0, y: 0, active: false };
      } else if (canvasTouchOrigin) {
        let stillActive = false;
        for (let i = 0; i < e.touches.length; i++) {
          if (e.touches[i].identifier === canvasTouchOrigin.id) {
            stillActive = true;
            break;
          }
        }
        if (!stillActive) {
          canvasTouchOrigin = null;
          inputRef.current.moveVec = { x: 0, y: 0, active: false };
        }
      }
    };

    canvas.addEventListener('mousedown', onMouseDown);
    canvas.addEventListener('contextmenu', onContext);
    canvas.addEventListener('touchstart', onCanvasTouchStart, { passive: true });
    canvas.addEventListener('touchmove', onCanvasTouchMove, { passive: true });
    canvas.addEventListener('touchend', onCanvasTouchEnd);
    canvas.addEventListener('touchcancel', onCanvasTouchEnd);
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

  const handleTouchMove = (clientX: number, clientY: number) => {
    const joy = joystickRef.current;
    const knob = knobRef.current;
    if (!joy || !knob) return;
    const rect = joy.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const maxR = rect.width * 0.42;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    if (Math.hypot(dx, dy) > 6) {
      inputRef.current.moveVec = { x: dx / maxR, y: dy / maxR, active: true };
    } else {
      inputRef.current.moveVec = { x: 0, y: 0, active: false };
    }
  };

  const handleTouchEnd = () => {
    joystickTouchIdRef.current = null;
    setJoystickDragging(false);
    inputRef.current.moveVec = { x: 0, y: 0, active: false };
    if (knobRef.current) knobRef.current.style.transform = 'translate(0px, 0px)';
  };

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
      className="relative w-full h-full bg-[#4c7f47] overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        className="block w-full h-full pixel-canvas"
        onWheel={(e) => {
          if (endModal || levelUpState || settingsOpen || mossyChestOpen) return;
          adjustZoom(e.deltaY < 0 ? 0.08 : -0.08);
        }}
      />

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
        <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 sm:top-3.5 sm:left-3.5 sm:right-3.5 flex items-start justify-between gap-2 z-10">
          {/* Left VIP Imperial Player Status Plaque - Distinct Themed Health Bar per Hero */}
          <div className="flex flex-col gap-1.5">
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
                  className={`relative w-[205px] sm:w-[335px] px-2.5 sm:px-3 py-2 rounded-lg transition-all duration-200 ${heroTheme.plaqueClass} ${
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

                  <div className="flex items-center gap-2.5">
                    {/* Themed Level Crest Diamond / Sigil */}
                    <div className="relative shrink-0 w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center">
                      <div
                        className={`w-8 h-8 sm:w-9 sm:h-9 rotate-45 rounded-[4px] border-2 shadow-inner ${
                          hasImmortalShield
                            ? 'bg-gradient-to-br from-[#581c87] to-[#1e1035] border-[#e9d5ff]'
                            : isFlying
                              ? 'bg-gradient-to-br from-[#0e7490] to-[#4c1d95] border-[#99e9f2]'
                              : `${heroTheme.levelCrestBg} ${heroTheme.levelCrestBorder}`
                        }`}
                      />
                      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                        <span className="text-[7.5px] font-black tracking-wider text-white/90 drop-shadow flex items-center gap-0.5">
                          <span>{heroTheme.crestIcon}</span>
                          <span>LV</span>
                        </span>
                        <span className="font-mono-num text-xs sm:text-sm font-black text-white drop-shadow">
                          {hud.level}
                        </span>
                      </div>
                    </div>

                    {/* Bars + Themed Telemetry */}
                    <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-1.5 text-[10px] sm:text-xs font-mono-num">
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

                      {/* Unique Glossy VIP HP Bar with Hero Signature Fill & Notches */}
                      <div
                        className={`relative h-5 bg-[#080a0e] border rounded overflow-hidden shadow-[inset_0_2px_6px_rgba(0,0,0,0.9)] ${
                          heroId === 'abyss_sovereign'
                            ? 'border-[#ff1e3c] shadow-[0_0_12px_rgba(255,30,60,0.5)]'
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
                          className={`relative h-full bg-gradient-to-r ${hpFillClass} transition-all duration-150 overflow-hidden`}
                          style={{ width: `${hasImmortalShield ? 100 : hpPct}%` }}
                        >
                          <div className="vip-bar-sheen" />
                        </div>
                        {/* 5-segment hero luxury notches */}
                        <div className="absolute inset-0 grid grid-cols-5 pointer-events-none">
                          <div className="border-r border-black/40" />
                          <div className="border-r border-black/40" />
                          <div className="border-r border-black/40" />
                          <div className="border-r border-black/40" />
                          <div />
                        </div>
                        <div className="absolute inset-0 px-2 flex items-center justify-between font-mono-num text-[10px] sm:text-[11px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                          <span>{hasImmortalShield ? 'BẤT TỬ HOÀN TOÀN' : `HP ${hud.hp} / ${hud.maxHp}`}</span>
                          <span style={{ color: heroTheme.accentColor }}>{hasImmortalShield ? '∞' : `${Math.ceil(hpPct)}%`}</span>
                        </div>
                      </div>

                      {/* Custom Themed EXP Bar */}
                      <div className={`relative h-2.5 bg-[#080a0e] border ${heroTheme.expBorder} rounded overflow-hidden shadow-[inset_0_1px_4px_rgba(0,0,0,0.85)]`}>
                        <div
                          className={`relative h-full bg-gradient-to-r ${heroTheme.expFill} transition-all duration-150 overflow-hidden`}
                          style={{ width: `${expPct}%` }}
                        >
                          <div className="vip-bar-sheen" />
                        </div>
                        <span className="absolute inset-0 px-1.5 flex items-center justify-end font-mono-num text-[8px] font-bold text-white drop-shadow">
                          EXP {Math.floor(expPct)}%
                        </span>
                      </div>

                      {/* Custom Stamina / Sinh Lực Bar */}
                      {(() => {
                        const staminaPct = Math.max(0, Math.min(100, ((hud.stamina ?? 120) / Math.max(1, hud.maxStamina ?? 120)) * 100));
                        return (
                          <div className="relative h-2.5 bg-[#080a0e] border border-[#22d3ee]/60 rounded overflow-hidden shadow-[inset_0_1px_4px_rgba(0,0,0,0.85)] mt-1">
                            <div
                              className={`relative h-full bg-gradient-to-r ${staminaPct <= 15 ? 'from-[#7f1d1d] via-[#dc2626] to-[#ff6b6b] animate-pulse' : 'from-[#0369a1] via-[#0284c7] to-[#22d3ee]'} transition-all duration-150 overflow-hidden`}
                              style={{ width: `${staminaPct}%` }}
                            >
                              <div className="vip-bar-sheen" />
                            </div>
                            <div className="absolute inset-0 px-1.5 flex items-center justify-between font-mono-num text-[8px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                              <span className="inline-flex items-center gap-0.5">
                                <Zap className="w-2.5 h-2.5 text-[#22d3ee]" />
                                <span>SINH LỰC</span>
                              </span>
                              <span>{Math.ceil(hud.stamina ?? 120)} / {hud.maxStamina ?? 120}</span>
                            </div>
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
                <span className="px-2 py-0.5 text-[10px] font-mono-num font-bold bg-[#0c1214]/85 border border-white/15 rounded-md text-[#ffa94d]">
                  {gunStats.isEmpty
                    ? hud.secondaryGunName
                      ? `Tay 2: ${hud.secondaryGunName}`
                      : 'Chưa gắn súng Tay 1'
                    : `${gunStats.gun.specialSkill.name}: ${hud.gunCharge}/${hud.gunChargeMax}`}
                </span>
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
                    className={`px-1.5 py-0.5 text-[10px] font-mono-num font-bold border rounded-md ${
                      hud.comboKills >= 15
                        ? 'bg-[#7f1d1d] text-[#ffe066] border-[#ffd43b] shadow-[0_0_10px_rgba(255,146,43,0.75)] animate-pulse'
                        : 'bg-[#4a1a10]/90 text-[#ffe066] border-[#ff922b]/70'
                    }`}
                  >
                    {hud.comboKills >= 15 ? `🔥 CUỒNG CHIẾN x${hud.comboKills}` : `COMBO x${hud.comboKills}`}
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
              <div
                className={`rounded-lg px-2.5 py-1.5 border-2 font-mono-num text-[10px] ${
                  hud.vehicleDestroyed
                    ? 'bg-[#3b0b12]/95 border-[#ff4d4f] text-[#ffe3e3] animate-pulse'
                    : 'bg-[#0e1a24]/92 border-[#74c0fc]/60 text-[#d0ebff]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-bold leading-none mb-1">
                  <span>
                    {hud.vehicleDestroyed
                      ? '⚠️ ĐANG ĐI BỘ (XE ĐÃ HƯ · CHẬM & YẾU GIÁP!)'
                      : `🛡️ XE TĂNG: ${hud.vehicleName}`}
                  </span>
                  <span>
                    {hud.vehicleDestroyed ? '0 HP' : `${hud.vehicleHp}/${hud.vehicleMaxHp}`}
                  </span>
                </div>
                <div className="w-full h-2 bg-black/75 rounded-xs overflow-hidden border border-white/15">
                  <div
                    className={`h-full transition-all duration-150 ${
                      hud.vehicleDestroyed
                        ? 'bg-[#e03131]'
                        : hud.vehicleHp / Math.max(1, hud.vehicleMaxHp) < 0.35
                        ? 'bg-[#ff922b]'
                        : 'bg-gradient-to-r from-[#228be6] to-[#66d9e8]'
                    }`}
                    style={{
                      width: `${hud.vehicleDestroyed ? 0 : Math.max(0, Math.min(100, (hud.vehicleHp / Math.max(1, hud.vehicleMaxHp)) * 100))}%`,
                    }}
                  />
                </div>
                {hud.phase2Active && (
                  <div className="mt-1 text-[9.5px] font-black text-[#ffd43b]">
                    ⚡ ĐANG Ở PHASE 2 THỨC TỈNH!
                  </div>
                )}
                {!hud.phase2Active && hud.phase2Available && (
                  <div className="mt-1 text-[9.5px] font-bold text-[#8ce99a]">
                    ✓ Sẵn sàng hồi sinh Phase 2 khi chết
                  </div>
                )}
              </div>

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
          <div className="pointer-events-auto relative flex flex-col items-end gap-2 max-w-[46vw] sm:max-w-none">
            <div className="flex items-center justify-end gap-1.5">
              <div className="hud-glass px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 text-xs sm:text-sm border-[#ffd43b]/35" title="Xu vàng">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#ffd43b] shadow-[0_0_6px_rgba(255,212,59,0.5)]" />
                <span className="font-mono-num text-[#ffd43b] font-bold">{hud.totalCoins.toLocaleString()}</span>
              </div>
              {viewSettings.showFps && (
                <div
                  className={`hud-glass px-2 py-1.5 rounded-lg text-[11px] font-mono-num font-bold border ${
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
                className="pixel-btn min-h-[36px] min-w-[36px] p-2 bg-[#1c2621] text-white flex items-center justify-center"
                title="Tạm dừng"
                aria-label="Tạm dừng"
              >
                <Pause className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  audioEngine.uiClick();
                  setUtilityMenuOpen((v) => !v);
                }}
                className={`pixel-btn min-h-[36px] min-w-[36px] p-2 flex items-center justify-center ${
                  utilityMenuOpen ? 'bg-[#1d3557] text-[#67e8f9] ring-1 ring-[#22d3ee]/60' : 'bg-[#1c2529] text-[#d0ebff]'
                }`}
                title="Tiện ích & Tài nguyên"
                aria-label="Mở menu tiện ích"
              >
                {utilityMenuOpen ? <X className="w-4 h-4" /> : <MoreVertical className="w-4 h-4" />}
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
              className="pointer-events-none relative w-20 h-20 sm:w-24 sm:h-24 hud-glass rounded-xl overflow-hidden border-[#38d9a9]/30"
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
                      ? 'w-2.5 h-2.5 bg-[#ff4d4d] border border-[#ffd43b] rotate-45 z-10 shadow-[0_0_8px_#ff4d4d]'
                      : b.kind === 'god_chest'
                      ? 'w-2.5 h-2.5 bg-[#ffe066] border border-white rotate-45 z-10'
                      : b.kind === 'armor_loot'
                      ? 'w-2.5 h-2.5 bg-[#e599f7] border border-[#ffd43b] rotate-45 z-10'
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
          <div
            className={`pointer-events-none lg:hidden absolute top-[122px] sm:top-[155px] left-1/2 -translate-x-1/2 z-10 px-3.5 py-1.5 rounded-lg border-2 ${
              isLife2
                ? 'bg-[#0b0208]/95 border-[#ff1e3c] shadow-[0_0_24px_rgba(255,30,60,0.65)]'
                : 'bg-[#230e11]/95 border-[#ffd43b] shadow-[0_0_16px_rgba(255,42,75,0.45)]'
            }`}
          >
            <div className="text-[11px] font-arcade font-bold text-[#ffe066] text-center mb-1 flex items-center justify-center gap-1.5 whitespace-nowrap">
              <Skull className={`w-3.5 h-3.5 ${isLife2 ? 'text-[#ff1e3c]' : 'text-[#ff4d4f]'}`} />
              <span>{isLife2 ? 'MẠNG 2 · ' : ''}{b.name}</span>
              <span className="font-mono-num text-[10px] text-[#ffa8a8]">{pct.toFixed(0)}%</span>
            </div>
            <div className="w-56 sm:w-72 h-3 bg-[#120b0b] border border-[#ffd43b]/70 rounded-sm overflow-hidden">
              <div
                className={`h-full transition-all duration-150 ${
                  isLife2
                    ? 'bg-gradient-to-r from-[#050107] via-[#4a041a] to-[#ff1e3c]'
                    : 'bg-gradient-to-r from-[#a61e1e] via-[#ff2a4b] to-[#ff922b]'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })()}

      {/* Virtual Joystick for Touch Devices (Multi-Touch Identifier Tracked & Toggleable) */}
      {showJoystick && (
        <div
          ref={joystickRef}
          onTouchStart={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (joystickTouchIdRef.current !== null) return;
            const t = e.changedTouches[0];
            if (!t) return;
            joystickTouchIdRef.current = t.identifier;
            setJoystickDragging(true);
            handleTouchMove(t.clientX, t.clientY);
          }}
          onTouchMove={(e) => {
            e.preventDefault();
            e.stopPropagation();
            const activeId = joystickTouchIdRef.current;
            if (activeId === null) return;
            for (let i = 0; i < e.touches.length; i++) {
              if (e.touches[i].identifier === activeId) {
                handleTouchMove(e.touches[i].clientX, e.touches[i].clientY);
                break;
              }
            }
          }}
          onTouchEnd={(e) => {
            e.preventDefault();
            const activeId = joystickTouchIdRef.current;
            if (activeId === null) return;
            for (let i = 0; i < e.changedTouches.length; i++) {
              if (e.changedTouches[i].identifier === activeId) {
                handleTouchEnd();
                break;
              }
            }
          }}
          onTouchCancel={() => handleTouchEnd()}
          className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-black/45 border-2 border-[#ffd43b]/45 z-20 flex items-center justify-center touch-none select-none backdrop-blur-xs shadow-2xl"
          title="Cần gạt di chuyển"
        >
          <div className="absolute inset-0 flex items-center justify-between px-2 text-[10px] font-mono-num text-white/30 pointer-events-none select-none">
            <span>◀</span>
            <span>▶</span>
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-between py-2 text-[10px] font-mono-num text-white/30 pointer-events-none select-none">
            <span>▲</span>
            <span>▼</span>
          </div>
          <div
            ref={knobRef}
            className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-[#ffd43b] to-[#f59f00] border-2 border-[#0e120f] shadow-lg flex items-center justify-center font-bold text-[#111412] text-xs pointer-events-none ${
              joystickDragging ? '' : 'transition-transform duration-100'
            }`}
          >
            ✦
          </div>
        </div>
      )}

      {/* Unified Bottom-Right Tactical & Skill Dock Stack (Zero Vertical Overlap) */}
      {hud && (
        <div className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-20 flex flex-col items-end gap-1.5 max-w-[calc(100vw-24px)] touch-manipulation">
          {/* Weapon Mode & Tactical Controls Dock ([O] Skulls, [1] Gun, [2] Sword, [3] Shield, [T] FPS, [X] Ceasefire) */}
          <div className="hud-glass rounded-xl p-1.5 flex flex-wrap items-center justify-end gap-1.5 shadow-xl">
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
            title="Chuyển sang góc nhìn thứ nhất của nhân vật [T]"
          >
            <span className="tactical-kbd text-[10px] px-1 py-0">T</span>
            <Camera className="w-3.5 h-3.5" />
            <span>{hud.viewMode === 'character_pov' ? 'FPS' : 'Góc nhìn'}</span>
          </button>

          <button
            onClick={() => {
              if (!sessionRef.current) return;
              const pausedFire = toggleCeaseFire(sessionRef.current);
              showToast(pausedFire ? 'Đã ngừng bắn [X]' : 'Đã mở hỏa lực lại [X]');
            }}
            className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all active:scale-95 ${
              hud.autoFirePaused
                ? 'bg-[#e03131]/30 border-[#ff6b6b] text-[#ffe3e3] shadow-[0_0_12px_rgba(255,107,107,0.3)]'
                : 'bg-[#121916]/90 border-white/10 text-[#ffd43b] hover:border-white/25'
            }`}
            title="Tạm ngừng hoặc tiếp tục bắn [X]"
          >
            <span className="tactical-kbd text-[10px] px-1 py-0">X</span>
            {hud.autoFirePaused ? <PlayCircle className="w-3.5 h-3.5" /> : <PauseCircle className="w-3.5 h-3.5" />}
            <span>{hud.autoFirePaused ? 'Bắn lại' : 'Ngừng bắn'}</span>
          </button>

          <div className="w-px h-5 bg-white/10 hidden sm:block" aria-hidden="true" />

          <button
            onClick={() => {
              if (sessionRef.current) setWeaponMode(sessionRef.current, persistRef.current, 'gun', callbacksRef.current);
            }}
            className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all active:scale-95 ${
              hud.weaponMode === 'gun'
                ? 'bg-[#f59f00] border-[#fff3bf] text-[#111412] shadow-[0_0_14px_rgba(245,159,0,0.4)]'
                : 'bg-[#121916]/90 border-white/10 text-[#ffe066] hover:border-white/25'
            }`}
            title="Đổi sang Súng ([1] hoặc [TAB])"
          >
            <span className={`tactical-kbd text-[10px] px-1 py-0 ${hud.weaponMode === 'gun' ? 'bg-black/25 text-[#111412] border-black/20' : ''}`}>1</span>
            <Crosshair className="w-3.5 h-3.5" />
            <span>Súng</span>
          </button>

          <button
            onClick={() => {
              if (sessionRef.current) setWeaponMode(sessionRef.current, persistRef.current, 'sword', callbacksRef.current);
            }}
            className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all active:scale-95 ${
              hud.weaponMode === 'sword'
                ? 'bg-[#ff4d6d] border-[#ffc9c9] text-white shadow-[0_0_14px_rgba(255,77,109,0.4)]'
                : 'bg-[#121916]/90 border-white/10 text-[#ffa8a8] hover:border-white/25'
            }`}
            title="Đổi sang Kiếm Cận Chiến ([2] hoặc [TAB])"
          >
            <span className="tactical-kbd text-[10px] px-1 py-0">2</span>
            <Swords className="w-3.5 h-3.5" />
            <span>Kiếm</span>
          </button>

          <button
            onClick={() => {
              if (sessionRef.current) setWeaponMode(sessionRef.current, persistRef.current, 'shield', callbacksRef.current);
            }}
            disabled={!hud.hasShield}
            className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed ${
              hud.weaponMode === 'shield'
                ? 'bg-[#20c997] border-[#c3fae8] text-[#111412] shadow-[0_0_14px_rgba(32,201,151,0.4)]'
                : hud.hasShield
                ? 'bg-[#121916]/90 border-white/10 text-[#63e6be] hover:border-white/25'
                : 'bg-[#121916]/50 border-white/5 text-[#6c757d]'
            }`}
            title={hud.hasShield ? `Bật Khiên ${hud.shieldName} ([3] hoặc [TAB])` : 'Chưa trang bị khiên'}
          >
            <span className="tactical-kbd text-[10px] px-1 py-0">3</span>
            <Shield className="w-3.5 h-3.5" />
            <span>Khiên</span>
          </button>
          </div>

          {/* Bottom-Right Active Skill Dock ([F], [Q], [SPACE], [R], [E]) */}
          <div className="flex flex-wrap items-end justify-end gap-1.5 sm:gap-2">
          {/* [F] Second Hero Ultimate (Abyss Sovereign) */}
          {hud.hasSecondHeroSkill && heroCfg.secondSpecialSkill && (
            <button
              onClick={() => {
                if (sessionRef.current)
                  triggerHeroSecondUltimate(sessionRef.current, persistRef.current, callbacksRef.current, inputRef.current);
              }}
              disabled={hud.hero2Cd > 0}
              className={`relative overflow-hidden rounded-xl border px-2.5 sm:px-3 py-2 flex flex-col items-center min-w-[74px] sm:min-w-[88px] touch-manipulation select-none transition-all cursor-pointer active:scale-95 ${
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
                <span className="tactical-kbd text-[10px] px-1 py-0">F</span>
                <Flame className="w-3.5 h-3.5" />
              </div>
              <span className="relative z-10 text-[9.5px] sm:text-[10px] truncate max-w-[70px] sm:max-w-[84px] font-semibold mt-1">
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
            className={`relative overflow-hidden rounded-xl border px-2.5 sm:px-3 py-2 flex flex-col items-center min-w-[74px] sm:min-w-[88px] touch-manipulation select-none transition-all cursor-pointer active:scale-95 ${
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
            <span className="relative z-10 text-[9.5px] sm:text-[10px] truncate max-w-[70px] sm:max-w-[84px] font-semibold mt-1">
              {heroCfg.specialSkill.name}
            </span>
            <span className="relative z-10 font-mono-num text-[10px] font-bold text-[#ffd43b] mt-0.5 tabular-nums">
              {hud.heroCd > 0 ? `${hud.heroCd.toFixed(1)}s` : 'SẴN SÀNG'}
            </span>
          </button>

          {/* [H] Specialty Terrain Skill (Earth Wall + Body Tentacles) */}
          <button
            onClick={() => {
              if (sessionRef.current)
                triggerSpecialtySkill(sessionRef.current, persistRef.current, callbacksRef.current, inputRef.current);
            }}
            disabled={hud.specialtySkillCd > 0}
            title={`[H] ${hud.specialtySkillName}: ${heroCfg.specialtySkillDesc}`}
            className={`relative overflow-hidden rounded-xl border px-2.5 sm:px-3 py-2 flex flex-col items-center min-w-[76px] sm:min-w-[92px] touch-manipulation select-none transition-all cursor-pointer active:scale-95 ${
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
            <span className="relative z-10 text-[9.5px] sm:text-[10px] truncate max-w-[72px] sm:max-w-[88px] font-semibold mt-1">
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

          {/* [G] Skin Signature Skill */}
          {hud.skinSkill && (
            <button
              onClick={() => {
                if (sessionRef.current)
                  triggerSkinSkill(sessionRef.current, persistRef.current, callbacksRef.current, inputRef.current);
              }}
              disabled={hud.skinSkill.cd > 0}
              title={`${hud.skinSkill.name}: ${hud.skinSkill.summary} | Nội tại: ${hud.skinSkill.passiveName}`}
              className={`relative overflow-hidden rounded-xl border px-2.5 sm:px-3 py-2 flex flex-col items-center min-w-[76px] sm:min-w-[92px] touch-manipulation select-none transition-all cursor-pointer active:scale-95 ${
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
            className={`relative overflow-hidden rounded-xl border px-2.5 sm:px-3 py-2 flex flex-col items-center min-w-[76px] sm:min-w-[92px] touch-manipulation select-none transition-all cursor-pointer active:scale-95 ${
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
            <span className="relative z-10 text-[9.5px] sm:text-[10px] truncate max-w-[72px] sm:max-w-[88px] font-semibold mt-1">
              {vehStats.veh.specialSkill.name}
            </span>
            <span className="relative z-10 font-mono-num text-[10px] font-bold text-[#ffe066] mt-0.5 tabular-nums">
              {hud.vehCd > 0 ? `${hud.vehCd.toFixed(1)}s` : 'SẴN SÀNG'}
            </span>
          </button>

          {/* [R] Gun Active Skill */}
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
            className={`relative overflow-hidden rounded-xl border px-2.5 sm:px-3 py-2 flex flex-col items-center min-w-[76px] sm:min-w-[92px] touch-manipulation select-none transition-all cursor-pointer active:scale-95 ${
              hud.gunSkillCd > 0
                ? 'hud-glass border-white/10 text-[#869689] cursor-not-allowed'
                : 'bg-gradient-to-b from-[#f08c00] to-[#c96a00] border-[#ffd8a8]/70 text-white shadow-[0_6px_20px_rgba(240,140,0,0.4)] hover:brightness-110'
            }`}
          >
            {hud.gunSkillCd > 0 && (
              <div
                className="absolute bottom-0 left-0 right-0 bg-black/55 pointer-events-none"
                style={{ height: `${Math.min(100, (hud.gunSkillCd / Math.max(0.1, hud.gunSkillMaxCd)) * 100)}%` }}
              />
            )}
            <div className="relative z-10 flex items-center gap-1 text-[11px] font-bold">
              <span className="tactical-kbd text-[10px] px-1 py-0">R</span>
              <Crosshair className="w-3.5 h-3.5" />
            </div>
            <span className="relative z-10 text-[9.5px] sm:text-[10px] truncate max-w-[72px] sm:max-w-[88px] font-semibold mt-1">
              {gunStats.isEmpty ? 'Chưa gắn súng' : gunStats.gun.activeSkill.name}
            </span>
            <span className="relative z-10 font-mono-num text-[10px] font-bold text-[#fff3bf] mt-0.5 tabular-nums">
              {hud.gunSkillCd > 0 ? `${hud.gunSkillCd.toFixed(1)}s` : 'SẴN SÀNG'}
            </span>
          </button>

          {/* [E] Dash */}
          <button
            onClick={() => {
              if (sessionRef.current) triggerDash(sessionRef.current, persistRef.current, inputRef.current, callbacksRef.current);
            }}
            disabled={hud.dashCd > 0}
            className={`relative overflow-hidden rounded-xl border px-2.5 sm:px-3 py-2 flex flex-col items-center min-w-[66px] sm:min-w-[76px] touch-manipulation select-none transition-all cursor-pointer active:scale-95 ${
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

      {/* Sky Summons ([Z][X][C]), Ultra Special ([V]), Corpse Arms ([F][T]) & Instant Quick-Swap Slots (Guns / Vehicles / Heroes) */}
      {hud && (
        <div className="fixed top-[186px] sm:top-[200px] right-2 sm:right-3 z-20 flex flex-col items-end gap-1.5 pointer-events-auto">
          {/* Sky Summons & Special Bar */}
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
              [J] 🧪 {hud.attackPotionCd > 0 ? `${hud.attackPotionCd.toFixed(1)}s` : `THUỐC (${hud.attackPotions || 0})`}
            </button>
          </div>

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

          {/* In-Game Quick-Swap Slots: Guns / Vehicles / Heroes */}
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
                      border: `1.5px solid ${tierMeta.borderColor}`,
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
                  min={65}
                  max={180}
                  step={1}
                  value={Math.round(viewSettings.cameraZoom * 100)}
                  onChange={(e) => updateViewSettings({ cameraZoom: Number(e.target.value) / 100 })}
                  className="w-full accent-[#ffd43b] cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-[#9cb09e] font-mono-num">
                  <span>65% (Rộng)</span>
                  <span>112% (Chuẩn)</span>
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
                {(
                  [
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
      {endModal && hud && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-30 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-xl max-h-[90vh] vip-glass-card p-5 sm:p-6 text-center flex flex-col gap-3.5 my-auto overflow-y-auto custom-scroll">
            <div className="border-b border-white/10 pb-3">
              <div className="text-[11px] font-mono-num uppercase tracking-widest text-[#9cb09e]">
                {endModal === 'paused'
                  ? 'CHIẾN DỊCH ĐANG TẠM DỪNG'
                  : hud.bossRushVictory
                  ? 'PHÁ ĐẢO TOÀN BỘ 25 BOSS'
                  : 'BÁO CÁO CHIẾN TRƯỜNG'}
              </div>
              <h2
                className={`font-arcade text-2xl sm:text-3xl font-bold mt-0.5 ${
                  hud.bossRushVictory ? 'text-[#51cf66]' : 'text-[#ffd43b]'
                }`}
              >
                {endModal === 'paused'
                  ? 'TẠM DỪNG'
                  : hud.bossRushVictory
                  ? '🏆 CHIẾN THẮNG BOSS RUSH!'
                  : 'KẾT THÚC TRẬN ĐẤU'}
              </h2>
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
      )}
    </div>
  );
};
