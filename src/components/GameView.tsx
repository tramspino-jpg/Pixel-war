import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Crosshair, Flame, Hammer, Maximize2, Pause, PauseCircle, Play, PlayCircle, RotateCcw, Shield, Skull, Swords, Volume2, VolumeX, Zap } from 'lucide-react';
import {
  getBiomeById,
  getEquippedGunStats,
  getEquippedVehicleStats,
  getHeroById,
  SKILL_STAR_TIERS,
} from '../data/gameData';
import {
  applySkillUpgrade,
  createGameSession,
  cycleWeaponMode,
  EngineCallbacks,
  getHudSnapshot,
  InputState,
  renderGameSession,
  setWeaponMode,
  stepGame,
  toggleCameraViewMode,
  toggleCeaseFire,
  triggerDash,
  triggerGunActiveSkill,
  triggerHeroSecondUltimate,
  triggerHeroUltimate,
  triggerSkullArmySummon,
  triggerVehicleSpecial,
} from '../engine/gameEngine';
import { BossArmorId, GameSession, HeroId, HudSnapshot, PersistentState, SkillOffer } from '../types/game';
import { audioEngine } from '../utils/audio';
import { MossyChestModal, MossyInGameReward } from './MossyChestModal';
import { SkillSimulatorCanvas } from './SpritePreview';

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
  onUpdateState: (updater: (prev: PersistentState) => PersistentState) => void;
  onFinishRun: (
    runCoins: number,
    elapsedSec: number,
    kills: number,
    runSkulls?: number,
    runArmorFragments?: number,
    lootedArmors?: BossArmorId[],
    runDiamonds?: number,
    runGachaKeys?: number
  ) => void;
  onExitLobby: (
    runCoins: number,
    elapsedSec: number,
    kills: number,
    runSkulls?: number,
    runArmorFragments?: number,
    lootedArmors?: BossArmorId[],
    runDiamonds?: number,
    runGachaKeys?: number
  ) => void;
  onToggleFullscreen: () => void;
  onToggleSound: () => void;
}

export const GameView: React.FC<GameViewProps> = ({
  persistState,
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
      setPreviewOfferIdx(0);
      setLevelUpState({ level, choices, isGodChest });
    },
    onOpenMossyChest: () => {
      setMossyChestOpen(true);
    },
    onGameOver: (finalCoins, finalSkulls, finalDiamonds, finalGachaKeys) => {
      audioEngine.stopBgm();
      const sess = sessionRef.current;
      if (sess) {
        onFinishRun(
          finalCoins,
          sess.elapsed,
          sess.kills,
          finalSkulls ?? sess.runSkulls,
          sess.runArmorFragments,
          sess.lootedArmors,
          finalDiamonds ?? sess.runDiamonds,
          finalGachaKeys ?? sess.runGachaKeys
        );
      }
      setEndModal('gameover');
    },
  });

  const initSession = useCallback(() => {
    inputRef.current.keys = {};
    inputRef.current.moveVec = { x: 0, y: 0, active: false };
    const sess = createGameSession(persistRef.current, persistRef.current.selectedHeroId);
    sessionRef.current = sess;
    setLevelUpState(null);
    setEndModal(null);
    setHud(getHudSnapshot(sess, persistRef.current, inputRef.current));
    if (persistRef.current.soundEnabled) {
      audioEngine.startBgm();
    }
  }, []);

  const handleSelectLevelSkill = useCallback((offer: SkillOffer) => {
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

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const canvas = canvasRef.current;
      const container = containerRef.current;
      const sess = sessionRef.current;

      if (canvas && container && sess) {
        const ctx = canvas.getContext('2d');
        const rect = container.getBoundingClientRect();
        const dpr = Math.min(1.5, window.devicePixelRatio || 1);
        const viewW = Math.max(320, Math.floor(rect.width));
        const viewH = Math.max(240, Math.floor(rect.height));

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
              sess.player.x + (inputRef.current.aim.screenX - rect.left - viewW / 2);
            inputRef.current.aim.worldY =
              sess.player.y + (inputRef.current.aim.screenY - rect.top - viewH / 2);
          }
        }

        stepGame(sess, dt, viewW, viewH, persistRef.current, inputRef.current, callbacksRef.current);

        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.imageSmoothingEnabled = false;
          renderGameSession(ctx, sess, viewW, viewH, persistRef.current, inputRef.current);
        }

        hudTick += dt;
        if (hudTick >= 0.08) {
          hudTick = 0;
          setHud(getHudSnapshot(sess, persistRef.current, inputRef.current));
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      audioEngine.stopBgm();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [initSession]);

  // Keyboard bindings (WASD, E, SPACE, R, Q, ESC, 1/2/3 for level up)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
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
        if (key === '1' && levelUpState.choices[0]) handleSelectLevelSkill(levelUpState.choices[0]);
        if (key === '2' && levelUpState.choices[1]) handleSelectLevelSkill(levelUpState.choices[1]);
        if (key === '3' && levelUpState.choices[2]) handleSelectLevelSkill(levelUpState.choices[2]);
        return;
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        cycleWeaponMode(sess, persistRef.current, callbacksRef.current);
      } else if (key === 'v') {
        cycleWeaponMode(sess, persistRef.current, callbacksRef.current);
      } else if (key === '1') {
        setWeaponMode(sess, persistRef.current, 'gun', callbacksRef.current);
      } else if (key === '2') {
        setWeaponMode(sess, persistRef.current, 'sword', callbacksRef.current);
      } else if (key === '3') {
        setWeaponMode(sess, persistRef.current, 'shield', callbacksRef.current);
      } else if (key === 'e') {
        triggerDash(sess, persistRef.current, inputRef.current);
      } else if (e.code === 'Space') {
        e.preventDefault();
        triggerVehicleSpecial(sess, persistRef.current, inputRef.current, callbacksRef.current);
      } else if (key === 'r') {
        triggerGunActiveSkill(sess, persistRef.current, inputRef.current, callbacksRef.current);
      } else if (key === 'q') {
        triggerHeroUltimate(sess, persistRef.current, callbacksRef.current, inputRef.current);
      } else if (key === 'f') {
        triggerHeroSecondUltimate(sess, persistRef.current, callbacksRef.current, inputRef.current);
      } else if (key === 'o') {
        triggerSkullArmySummon(sess, persistRef.current, callbacksRef.current);
      } else if (key === 't') {
        const nextView = toggleCameraViewMode(sess);
        showToast(nextView === 'character_pov' ? 'Góc nhìn: Thứ Nhất (FPS)' : 'Góc nhìn: Toàn cảnh');
      } else if (key === 'x') {
        const pausedFire = toggleCeaseFire(sess);
        showToast(pausedFire ? 'Đã ngừng bắn [X]' : 'Đã mở hỏa lực lại [X]');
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
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      if (Math.hypot(dx, dy) > 10) {
        inputRef.current.moveVec = {
          x: Math.max(-1, Math.min(1, dx / 70)),
          y: Math.max(-1, Math.min(1, dy / 70)),
          active: true,
        };
      }
    };

    const onMouseUp = () => {
      dragStart = null;
      inputRef.current.moveVec = { x: 0, y: 0, active: false };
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
      <canvas ref={canvasRef} className="block w-full h-full pixel-canvas" />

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
                  className={`relative w-[245px] sm:w-[355px] px-2.5 sm:px-3 py-2 rounded-lg transition-all duration-200 ${heroTheme.plaqueClass} ${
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
                      <span className="absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 bg-[#14060b] border border-[#ff1e3c] rounded-full flex items-center justify-center text-[7px] pointer-events-none z-20 shadow-[0_0_6px_#ff1e3c]">
                        💀
                      </span>
                      <span className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-[#14060b] border border-[#ff1e3c] rounded-full flex items-center justify-center text-[7px] pointer-events-none z-20 shadow-[0_0_6px_#ff1e3c]">
                        💀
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
                      {/* Twin Midnight Kunai Daggers at Corners */}
                      <span className="absolute -top-2 -left-2 text-[10px] pointer-events-none -rotate-45">🗡️</span>
                      <span className="absolute -top-2 -right-2 text-[10px] pointer-events-none rotate-45">🗡️</span>
                      <span className="absolute -bottom-1 -left-1 w-2 h-2 bg-[#da77f2] rotate-45 pointer-events-none" />
                      <span className="absolute -bottom-1 -right-1 w-2 h-2 bg-[#da77f2] rotate-45 pointer-events-none" />
                    </>
                  )}

                  {heroId === 'ranger' && (
                    <>
                      {/* Emerald Vine Leaves at Corners */}
                      <span className="absolute -top-1.5 -left-1.5 text-[9px] pointer-events-none">🍃</span>
                      <span className="absolute -top-1.5 -right-1.5 text-[9px] pointer-events-none">🍃</span>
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
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Active Gun Overdrive, Biome Status, Aim Mode & Learned Skills */}
            <div className="flex flex-wrap items-center gap-1.5 max-w-[300px] sm:max-w-[440px]">
              <span
                className="px-2 py-0.5 text-[10px] font-bold rounded border border-black/60 text-[#111412]"
                style={{ backgroundColor: getBiomeById(hud.biomeId).badgeColor }}
              >
                NỀN: {hud.biomeName}
              </span>
              <span
                className={`px-2 py-0.5 text-[10px] font-bold rounded border ${
                  hud.biomePenaltyActive
                    ? 'bg-[#4a181c]/95 text-[#ffc9c9] border-[#ff6b6b]'
                    : 'bg-[#133326]/95 text-[#96f2d7] border-[#38d9a9]'
                }`}
              >
                {hud.biomeStatusLabel}
              </span>
              <span
                className={`px-2 py-0.5 text-[10px] font-bold rounded border ${
                  hud.weaponMode === 'sword'
                    ? 'bg-[#3c1b29] text-[#ff8787] border-[#ff4d6d]'
                    : hud.weaponMode === 'shield'
                    ? 'bg-[#12352c] text-[#63e6be] border-[#20c997]'
                    : 'bg-[#2c2212] text-[#ffd43b] border-[#fab005]'
                }`}
              >
                {hud.weaponMode === 'sword'
                  ? '⚔️ KIẾM CẬN CHIẾN'
                  : hud.weaponMode === 'shield'
                  ? `🛡️ ${hud.shieldName || 'THẾ KHIÊN'}`
                  : hud.secondaryGunName
                  ? `🔫 SÚNG ĐÔI (+${hud.secondaryGunName})`
                  : '🔫 SÚNG CHÍNH'}
              </span>
              <span className="px-2 py-0.5 text-[10px] font-mono-num font-bold bg-[#1a221c]/90 border border-white/15 rounded text-[#ffa94d]">
                {gunStats.isEmpty
                  ? hud.secondaryGunName
                    ? `Tay 2: ${hud.secondaryGunName}`
                    : 'Chưa gắn súng Tay 1'
                  : `${gunStats.gun.specialSkill.name}: ${hud.gunCharge}/${hud.gunChargeMax}`}
              </span>
              <span
                className={`px-2 py-0.5 text-[10px] font-bold rounded border ${
                  hud.manualAim
                    ? 'bg-[#fab005] text-[#111412] border-[#0e120f]'
                    : 'bg-[#1a221c]/90 text-[#9cb09e] border-white/15'
                }`}
              >
                {hud.manualAim ? 'Ngắm Theo Chuột' : 'Tự Động Ngắm'}
              </span>
              {hud.fireBoostActive && (
                <span className="px-2 py-0.5 text-[10px] font-bold bg-[#e8590c] text-white rounded">
                  +45% TỐC BẮN
                </span>
              )}
              {hud.speedBoostActive && (
                <span className="px-2 py-0.5 text-[10px] font-bold bg-[#0c8599] text-[#e3fafc] border border-[#67e8f9] rounded">
                  +45% TỐC CHẠY
                </span>
              )}
              {hud.dmgBoostActive && (
                <span className="px-2 py-0.5 text-[10px] font-bold bg-[#c92a2a] text-[#ffe066] border border-[#ff8787] rounded">
                  +50% SÁT THƯƠNG
                </span>
              )}
              {hud.comboKills >= 3 && (
                <span className="px-2 py-0.5 text-[10px] font-mono-num font-bold bg-[#4a1a10] text-[#ffe066] border border-[#ff922b] rounded">
                  🔥 COMBO x{hud.comboKills}
                </span>
              )}
              {hud.overdriveActive && (
                <span className="px-2 py-0.5 text-[10px] font-bold bg-[#ff922b] text-[#111412] border border-[#0e120f] rounded">
                  QUÁ TẢI SÚNG
                </span>
              )}
              {hud.hasMysticCircle && (
                <span className="px-2 py-0.5 text-[10px] font-bold bg-[#3c1557] text-[#ffe066] border border-[#ffd43b] rounded">
                  10★ VÒNG KỲ BÍ
                </span>
              )}
              {hud.desertWindActive && (
                <span className="px-2 py-0.5 text-[10px] font-bold bg-[#5c3d10] text-[#ffe066] border border-[#ffd43b] rounded animate-pulse">
                  💨 BÃO CÁT THỔI LÙI!
                </span>
              )}
              {hud.vehicleAuxGunName && (
                <span
                  className="px-2 py-0.5 text-[10px] font-bold bg-[#142d38] text-[#99e9f2] border rounded"
                  style={{ borderColor: hud.vehicleAuxGunColor || '#22b8cf' }}
                >
                  🚙 SÚNG XE: {hud.vehicleAuxGunName}
                </span>
              )}
              {hud.activeSkills.map((sk) => {
                const stMeta = SKILL_STAR_TIERS[sk.starTier] || SKILL_STAR_TIERS[1];
                return (
                  <span
                    key={sk.id}
                    title={`${sk.name} (${sk.starTier}★)`}
                    className="px-1.5 py-0.5 text-[10px] font-bold text-[#111412] rounded border-2"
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
          </div>

          {/* Center Horror Boss Bar with Giant Terrifying Demon Skull Clamping & Gnashing the Entire Bar */}
          {hud.activeBoss && (() => {
            const isLife2 = hud.activeBoss.bossLife === 2;
            const hpPct = Math.max(0, Math.min(100, (hud.activeBoss.hp / Math.max(1, hud.activeBoss.maxHp)) * 100));
            return (
              <div
                className={`flex flex-col items-center relative px-7 sm:px-10 py-3.5 border-2 rounded-xl transition-all horror-heartbeat-anim ${
                  isLife2
                    ? 'bg-gradient-to-b from-[#180512]/98 via-[#0a0108]/98 to-[#020003]/98 border-[#ff1e3c] shadow-[0_0_55px_rgba(255,30,60,0.95)]'
                    : 'bg-gradient-to-b from-[#420a10]/98 via-[#1f0306]/98 to-[#0a0102]/98 border-[#ff1e3c] shadow-[0_0_45px_rgba(255,42,75,0.8)]'
                }`}
              >
                {/* Dancing Animated Hellfire Flames + Dark Necrotic Smoke leaping along Top Border */}
                <div className={`absolute -top-7 inset-x-3 flex justify-around pointer-events-none overflow-visible ${isLife2 ? 'void-flame-anim' : 'hell-flame-anim'}`}>
                  {Array.from({ length: 11 }).map((_, fIdx) => (
                    <svg key={fIdx} viewBox="0 0 24 34" className="w-5 h-8 sm:w-6 sm:h-9" style={{ animationDelay: `${(fIdx * 0.13) % 0.85}s` }}>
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

                {/* Jagged Obsidian & Blood-Tipped Hell Thorns along Top & Bottom Rails */}
                <div className="absolute -top-3.5 inset-x-6 flex justify-between pointer-events-none">
                  {Array.from({ length: 17 }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-b-[14px] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] ${
                        isLife2
                          ? idx % 2 === 0
                            ? 'border-b-[#ff1e3c]'
                            : 'border-b-[#1f0924]'
                          : idx % 2 === 0
                          ? 'border-b-[#ff1e3c]'
                          : 'border-b-[#8a0e22]'
                      }`}
                    />
                  ))}
                </div>
                <div className="absolute -bottom-3.5 inset-x-6 flex justify-between pointer-events-none">
                  {Array.from({ length: 17 }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-t-[14px] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] ${
                        isLife2
                          ? idx % 2 === 0
                            ? 'border-t-[#ff1e3c]'
                            : 'border-t-[#1f0924]'
                          : idx % 2 === 0
                          ? 'border-t-[#ff1e3c]'
                          : 'border-t-[#8a0e22]'
                      }`}
                    />
                  ))}
                </div>

                {/* Boss Header Title, Terrifying Tag & Life Indicator */}
                <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] sm:text-xs font-arcade font-bold tracking-wider mb-2 pl-8">
                  <span className="text-red-500 font-black animate-pulse">☠️</span>
                  <span className={isLife2 ? 'text-[#ff4d6d] drop-shadow-[0_0_10px_rgba(255,30,60,1)]' : 'text-[#ffd43b] drop-shadow-[0_0_8px_rgba(255,212,59,0.9)]'}>
                    {hud.activeBoss.name}
                  </span>
                  {hud.activeBoss.hasSecondLife && (
                    <span
                      className={`px-2 py-0.5 text-[9px] rounded font-black border tracking-wider shadow ${
                        isLife2
                          ? 'bg-[#18040a] text-[#ff4d6d] border-[#ff1e3c] animate-pulse shadow-[0_0_16px_rgba(255,30,60,1)]'
                          : 'bg-[#3b0b12] text-[#ffe066] border-[#ffd43b]'
                      }`}
                    >
                      {isLife2 ? '☠️ MẠNG 2 · HẮC ÁM CUỒNG BẠO x2 TRÂU' : '💀 2 MẠNG (1/2)'}
                    </span>
                  )}
                  {!hud.activeBoss.hasSecondLife && hud.activeBoss.phase2 && (
                    <span className="text-[#ff1e3c] font-black animate-pulse">· CUỒNG NỘ ĐẪM MÁU!</span>
                  )}
                  <span className="font-mono-num text-[11px] font-black text-[#ffa8a8]">
                    ({Math.ceil(hud.activeBoss.hp).toLocaleString()} / {Math.ceil(hud.activeBoss.maxHp).toLocaleString()})
                  </span>
                </div>

                {/* HP Bar with Supreme Terrifying Hell Demon Skull Embracing the Entire Bar in its Jaws */}
                <div className="relative flex items-center pl-8 pr-4 py-1">
                  {/* Supreme Hell Demon Skull with Gnashing Jaws, Blood Tears, Pentagram & Blood-Dripping Horns */}
                  <div className="absolute -left-9 -top-5 w-20 h-18 z-30 pointer-events-none select-none skull-gnash-anim demon-skull-pulse drop-shadow-[0_6px_16px_rgba(0,0,0,1)]">
                    <svg viewBox="0 0 80 72" className="w-full h-full overflow-visible">
                      {/* Colossal Blood-Dripping Obsidian Ram Horns */}
                      <path
                        d="M20 18 Q-8 -8 4 -28 Q18 -18 26 10 Z"
                        fill={isLife2 ? '#0b0409' : '#2b060d'}
                        stroke="#ff1e3c"
                        strokeWidth="2.4"
                      />
                      <path
                        d="M60 18 Q88 -8 76 -28 Q62 -18 54 10 Z"
                        fill={isLife2 ? '#0b0409' : '#2b060d'}
                        stroke="#ff1e3c"
                        strokeWidth="2.4"
                      />
                      {/* Blood Dripping from Horn Tips */}
                      <circle cx="4" cy="-28" r="2.2" fill="#ff1e3c" />
                      <circle cx="76" cy="-28" r="2.2" fill="#ff1e3c" />
                      {/* Inner Horn Magma Lightning Veins */}
                      <path d="M14 -12 Q20 -6 22 6" stroke={isLife2 ? '#a855f7' : '#ffd43b'} strokeWidth="1.8" fill="none" />
                      <path d="M66 -12 Q60 -6 58 6" stroke={isLife2 ? '#a855f7' : '#ffd43b'} strokeWidth="1.8" fill="none" />

                      {/* Angular Spiky Hell Demonic Skull Cranium & Heavy Brow Horns */}
                      <polygon
                        points="40,3 54,10 64,24 58,40 48,45 40,40 32,45 22,40 16,24 26,10"
                        fill={isLife2 ? '#1a0410' : '#8a0614'}
                        stroke={isLife2 ? '#ff1e3c' : '#e03131'}
                        strokeWidth="2.5"
                      />
                      {/* Forehead Carved Blood Pentagram / Inverted Demon Sigil */}
                      <polygon points="40,11 44,22 33,15 47,15 36,22" fill="none" stroke={isLife2 ? '#ff1e3c' : '#ffd43b'} strokeWidth="1.2" />

                      {/* Jagged Lateral Demon Face Spikes & Cheekbone Horns */}
                      <polygon points="16,24 2,30 18,35" fill={isLife2 ? '#090105' : '#c92a2a'} stroke="#ff1e3c" strokeWidth="1.8" />
                      <polygon points="64,24 78,30 62,35" fill={isLife2 ? '#090105' : '#c92a2a'} stroke="#ff1e3c" strokeWidth="1.8" />

                      {/* Glowing Magma Fissures Running Across Cranium */}
                      <path d="M40 5 L36 15 L43 23 L39 31" stroke={isLife2 ? '#ff1e3c' : '#ff922b'} strokeWidth="1.8" fill="none" />
                      <path d="M30 14 L23 19" stroke={isLife2 ? '#ff1e3c' : '#ffd43b'} strokeWidth="1.4" fill="none" />
                      <path d="M50 14 L57 19" stroke={isLife2 ? '#ff1e3c' : '#ffd43b'} strokeWidth="1.4" fill="none" />

                      {/* Piercing Sunken Abyssal Eye Sockets */}
                      <polygon points="25,20 34,22 31,30 22,28" fill="#040106" stroke="#ff1e3c" strokeWidth="1.4" />
                      <polygon points="55,20 46,22 49,30 58,28" fill="#040106" stroke="#ff1e3c" strokeWidth="1.4" />
                      {/* Blazing Red-Gold Demonic Pupils */}
                      <circle cx="28" cy="25" r="3.2" fill={isLife2 ? '#ff1e3c' : '#ff3b3b'} />
                      <circle cx="52" cy="25" r="3.2" fill={isLife2 ? '#ff1e3c' : '#ff3b3b'} />
                      <circle cx="28" cy="25" r="1.8" fill="#ffd43b" />
                      <circle cx="52" cy="25" r="1.8" fill="#ffd43b" />
                      <circle cx="28.5" cy="24.5" r="0.9" fill="#ffffff" />
                      <circle cx="52.5" cy="24.5" r="0.9" fill="#ffffff" />

                      {/* Fresh Blood Tears Dripping Down From Eyes Across Cheekbones */}
                      <path d="M26 30 Q24 38 25 43" stroke="#b91c1c" strokeWidth="2" strokeLinecap="round" fill="none" />
                      <circle cx="25" cy="44" r="1.5" fill="#ff1e3c" />
                      <path d="M54 30 Q56 38 55 43" stroke="#b91c1c" strokeWidth="2" strokeLinecap="round" fill="none" />
                      <circle cx="55" cy="44" r="1.5" fill="#ff1e3c" />

                      {/* Inverted Demonic Nasal Cavity */}
                      <polygon points="40,28 36,34 44,34" fill="#040106" />

                      {/* Heavy Spiked Lower Jaw Bone Gnashing Upward */}
                      <polygon
                        points="24,44 28,62 52,62 56,44 49,48 40,46 31,48"
                        fill={isLife2 ? '#0d0208' : '#5c060e'}
                        stroke={isLife2 ? '#ff1e3c' : '#c92a2a'}
                        strokeWidth="2.2"
                      />
                      {/* Lower Predatory Razor Fangs */}
                      <polygon points="28,47 31,37 34,47" fill="#ffffff" stroke="#ff1e3c" strokeWidth="1" />
                      <polygon points="37,46 40,35 43,46" fill="#ffffff" stroke="#ff1e3c" strokeWidth="1" />
                      <polygon points="46,47 49,37 52,47" fill="#ffffff" stroke="#ff1e3c" strokeWidth="1" />
                      {/* Blood Dripping from Chin */}
                      <circle cx="40" cy="65" r="2" fill="#ff1e3c" />
                    </svg>
                  </div>

                  {/* CONTINUOUS UPPER JAW WITH 22 BLOOD-STAINED FANGS EMBRACING TOP RAIL */}
                  <div className="absolute -top-2.5 left-7 right-1 z-25 pointer-events-none select-none flex items-start justify-between">
                    <svg viewBox="0 0 420 16" preserveAspectRatio="none" className="w-full h-4 overflow-visible">
                      {/* Heavy Crimson Bone Arch */}
                      <path d="M0 2 L420 2 L414 8 L0 8 Z" fill={isLife2 ? '#18040a' : '#7f0a14'} stroke={isLife2 ? '#ff1e3c' : '#dc2626'} strokeWidth="1.5" />
                      {/* Razor Fangs Biting DOWN Across Entire Top Border with Blood Tips */}
                      {Array.from({ length: 22 }).map((_, fIdx) => (
                        <g key={fIdx}>
                          <polygon
                            points={`${14 + fIdx * 18.5},6 ${18 + fIdx * 18.5},15 ${22 + fIdx * 18.5},6`}
                            fill="#f8f9fa"
                            stroke="#0a0104"
                            strokeWidth="0.8"
                          />
                          {/* Blood stain at tip of tooth */}
                          <polygon
                            points={`${16.5 + fIdx * 18.5},11 ${18 + fIdx * 18.5},15 ${19.5 + fIdx * 18.5},11`}
                            fill="#ff1e3c"
                          />
                        </g>
                      ))}
                    </svg>
                  </div>

                  {/* CONTINUOUS LOWER JAW WITH 22 BLOOD-STAINED FANGS & DRIPPING BLOOD DROPS */}
                  <div className="absolute -bottom-2.5 left-7 right-1 z-25 pointer-events-none select-none flex items-end justify-between">
                    <svg viewBox="0 0 420 16" preserveAspectRatio="none" className="w-full h-4 overflow-visible">
                      {/* Heavy Crimson Bone Arch */}
                      <path d="M0 14 L420 14 L414 8 L0 8 Z" fill={isLife2 ? '#18040a' : '#7f0a14'} stroke={isLife2 ? '#ff1e3c' : '#dc2626'} strokeWidth="1.5" />
                      {/* Razor Fangs Biting UP Across Entire Bottom Border with Blood Tips */}
                      {Array.from({ length: 22 }).map((_, fIdx) => (
                        <g key={fIdx}>
                          <polygon
                            points={`${14 + fIdx * 18.5},10 ${18 + fIdx * 18.5},1 ${22 + fIdx * 18.5},10`}
                            fill="#f8f9fa"
                            stroke="#0a0104"
                            strokeWidth="0.8"
                          />
                          {/* Blood stain at tip of tooth */}
                          <polygon
                            points={`${16.5 + fIdx * 18.5},5 ${18 + fIdx * 18.5},1 ${19.5 + fIdx * 18.5},5`}
                            fill="#ff1e3c"
                          />
                        </g>
                      ))}
                    </svg>
                  </div>

                  {/* Animated Blood Drops Dripping Below the Bottom Rail */}
                  <div className="absolute -bottom-5 left-12 right-6 pointer-events-none flex justify-between z-20">
                    {Array.from({ length: 9 }).map((_, dIdx) => (
                      <span
                        key={dIdx}
                        className="w-1.5 h-2 rounded-full bg-[#ff1e3c] blood-drip-anim shadow-[0_0_6px_#ff1e3c]"
                        style={{ animationDelay: `${(dIdx * 0.22) % 1.2}s` }}
                      />
                    ))}
                  </div>

                  {/* Right End Demonic Skeletal Talon & Hinge Clasp Locking the Jaws */}
                  <div className="absolute -right-3.5 top-1/2 -translate-y-1/2 w-7 h-9 z-30 pointer-events-none">
                    <svg viewBox="0 0 28 36" className="w-full h-full">
                      <polygon
                        points="0,3 24,18 0,33 8,18"
                        fill={isLife2 ? '#0b0409' : '#5c060e'}
                        stroke="#ff1e3c"
                        strokeWidth="2.2"
                      />
                      <circle cx="10" cy="18" r="2.5" fill="#ff1e3c" />
                      <circle cx="10" cy="18" r="1.2" fill="#ffd43b" />
                    </svg>
                  </div>

                  {/* HP Bar Track & Boiling Hellfire Magma Fill */}
                  <div
                    className={`relative w-64 sm:w-88 md:w-[440px] h-7 rounded overflow-hidden border-2 shadow-[inset_0_2px_10px_rgba(0,0,0,1)] ${
                      isLife2
                        ? 'bg-[#090207] border-[#ff1e3c] shadow-[0_0_22px_rgba(255,30,60,0.7)]'
                        : 'bg-[#180306] border-[#ff1e3c] shadow-[0_0_18px_rgba(255,77,79,0.55)]'
                    }`}
                  >
                    <div
                      className={`h-full transition-all duration-150 relative overflow-hidden ${
                        isLife2
                          ? 'bg-gradient-to-r from-[#020003] via-[#1f031b] via-[#3d0421] to-[#ff1e3c] border-r-2 border-[#ff1e3c]'
                          : 'bg-gradient-to-r from-[#2b0408] via-[#7f0a14] via-[#dc2626] via-[#ff1e3c] via-[#ff922b] to-[#ffd43b]'
                      }`}
                      style={{ width: `${hpPct}%` }}
                    >
                      <div className="vip-bar-sheen" />
                      {isLife2 ? (
                        <>
                          <div className="absolute inset-x-0 top-0 h-[2.5px] bg-[#ff1e3c]" />
                          <div className="absolute inset-x-0 bottom-0 h-[2.5px] bg-[#ff1e3c]" />
                        </>
                      ) : (
                        <>
                          <div className="absolute inset-x-0 top-0 h-[2.5px] bg-[#ffd43b]" />
                          <div className="absolute inset-x-0 bottom-0 h-[2px] bg-[#ff1e3c]" />
                        </>
                      )}
                    </div>
                    {/* Interior Gothic Notches */}
                    <div className="absolute inset-0 grid grid-cols-10 pointer-events-none">
                      {Array.from({ length: 9 }).map((_, nIdx) => (
                        <div key={nIdx} className="border-r border-black/60" />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Right Controls & Tactical Mini-Radar */}
          <div className="pointer-events-auto flex flex-col items-end gap-2">
            <div className="flex items-center gap-1.5 sm:gap-2">
              {(hud.runArmorFragments > 0 || hud.lootedArmorsCount > 0) && (
                <div className="pixel-panel px-2.5 py-1.5 flex items-center gap-1 text-xs bg-[#24182e] border-[#b15cff]/60">
                  <Hammer className="w-3.5 h-3.5 text-[#e599f7]" />
                  <span className="font-mono-num text-[#e599f7] font-bold">
                    {hud.runArmorFragments}
                    {hud.lootedArmorsCount > 0 ? ` (+${hud.lootedArmorsCount} Giáp)` : ''}
                  </span>
                </div>
              )}
              {persistState.selectedHeroId === 'abyss_sovereign' && (
                <div className="pixel-panel px-2.5 py-1.5 flex items-center gap-1 text-xs bg-[#26111b] border-[#ff2a4b]/60">
                  <Skull className="w-3.5 h-3.5 text-[#ff4d6d]" />
                  <span className="font-mono-num text-[#ffa8a8] font-bold">{hud.runSkulls}</span>
                </div>
              )}
              <div className="pixel-panel px-2 sm:px-2.5 py-1.5 flex items-center gap-1 text-xs sm:text-sm bg-[#0f2433] border-[#22d3ee]/60" title="Kim cương">
                <span className="text-xs">💎</span>
                <span className="font-mono-num text-[#67e8f9] font-bold">{hud.totalDiamonds}</span>
              </div>
              <div className="pixel-panel px-2 sm:px-2.5 py-1.5 flex items-center gap-1 text-xs sm:text-sm bg-[#2b2110] border-[#fcc419]/60" title="Chìa Gacha">
                <span className="text-xs">🔑</span>
                <span className="font-mono-num text-[#ffe066] font-bold">{hud.totalGachaKeys}</span>
              </div>
              <div className="pixel-panel px-2.5 sm:px-3 py-1.5 flex items-center gap-1.5 text-xs sm:text-sm">
                <span className="inline-block w-3.5 h-3.5 rounded-full bg-[#ffd43b] border border-[#0e120f]" />
                <span className="font-mono-num text-[#ffd43b] font-bold">{hud.totalCoins}</span>
              </div>
              <button
                onClick={onToggleSound}
                className="pixel-btn p-2 bg-[#37414e] text-white"
                title={persistState.soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                aria-label="Âm thanh"
              >
                {persistState.soundEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[#ff8787]" />
                )}
              </button>
              <button
                onClick={onToggleFullscreen}
                className="pixel-btn p-2 bg-[#5f3dc4] text-white"
                title="Toàn màn hình"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
              <button
                onClick={togglePause}
                className="pixel-btn p-2 bg-[#343d36] text-white"
                title="Tạm dừng"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>

            {/* Tactical Radar */}
            <div
              className="pointer-events-none relative w-20 h-20 sm:w-24 sm:h-24 pixel-panel bg-[#141a15]/85 overflow-hidden"
              aria-label="Radar chiến thuật"
            >
              <div className="absolute inset-x-0 top-1/2 h-px bg-white/10" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-white/10" />
              <div className="absolute left-1/2 top-1/2 w-2 h-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#69db7c] border border-[#0e120f]" />
              {hud.radarBlips.map((b, idx) => (
                <div
                  key={idx}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 ${
                    b.kind === 'boss'
                      ? 'w-2.5 h-2.5 bg-[#ff4d4d] border border-[#ffd43b] rotate-45 z-10'
                      : b.kind === 'god_chest'
                      ? 'w-3 h-3 bg-[#ffe066] border-2 border-white rotate-45 z-10 animate-pulse'
                      : b.kind === 'armor_loot'
                      ? 'w-2.5 h-2.5 bg-[#e599f7] border border-[#ffd43b] rotate-45 z-10 animate-pulse'
                      : b.kind === 'diamond'
                      ? 'w-2 h-2 bg-[#22d3ee] border border-white rotate-45 z-10'
                      : b.kind === 'skull'
                      ? 'w-2 h-2 rounded-full bg-[#ff2a4b] border border-white'
                      : b.kind === 'pickup'
                      ? 'w-2 h-2 bg-[#ffd43b] border border-[#0e120f]'
                      : 'w-1.5 h-1.5 rounded-full bg-[#ffa8a8]/75'
                  }`}
                  style={{
                    left: `${50 + b.dx * 42}%`,
                    top: `${50 + b.dy * 42}%`,
                  }}
                />
              ))}
              <span className="absolute bottom-0.5 right-1 text-[8px] font-mono-num text-[#9cb09e]">
                RADAR
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Spiked Boss Bar */}
      {hud?.activeBoss && (
        <div className="pointer-events-none md:hidden absolute top-24 left-1/2 -translate-x-1/2 z-10 px-3.5 py-1.5 bg-[#230e11]/95 border-2 border-[#ffd43b] rounded shadow-[0_0_16px_rgba(255,42,75,0.45)]">
          <div className="text-[11px] font-arcade font-bold text-[#ffe066] text-center mb-1 flex items-center justify-center gap-1">
            <Skull className="w-3 h-3 text-[#ff4d4f]" />
            <span>{hud.activeBoss.name}</span>
          </div>
          <div className="w-52 h-3 bg-[#120b0b] border border-[#ffd43b]/70 rounded-sm overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#a61e1e] via-[#ff2a4b] to-[#ff922b]"
              style={{ width: `${Math.max(0, (hud.activeBoss.hp / hud.activeBoss.maxHp) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Virtual Joystick for Mobile / Touch Devices (Always accessible on touch viewports) */}
      <div
        ref={joystickRef}
        onTouchStart={(e) => {
          e.preventDefault();
          e.stopPropagation();
          inputRef.current.aim.active = false;
          if (e.touches.length > 0) {
            handleTouchMove(e.touches[0].clientX, e.touches[0].clientY);
          }
        }}
        onTouchMove={(e) => {
          e.preventDefault();
          e.stopPropagation();
          inputRef.current.aim.active = false;
          if (e.touches.length > 0) {
            handleTouchMove(e.touches[0].clientX, e.touches[0].clientY);
          }
        }}
        onTouchEnd={(e) => {
          e.preventDefault();
          handleTouchEnd();
        }}
        onTouchCancel={handleTouchEnd}
        className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-black/45 border-2 border-[#ffd43b]/45 z-20 flex items-center justify-center touch-none select-none backdrop-blur-xs shadow-2xl"
        title="Cần gạt di chuyển cho điện thoại"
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
          className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-[#ffd43b] to-[#f59f00] border-2 border-[#0e120f] shadow-lg flex items-center justify-center font-bold text-[#111412] text-xs pointer-events-none transition-transform duration-75"
        >
          ✦
        </div>
      </div>

      {/* Weapon Mode & Tactical Controls Dock ([O] Skulls, [1] Gun, [2] Sword, [3] Shield, [T] FPS, [X] Ceasefire) */}
      {hud && (
        <div className="fixed bottom-24 right-3 sm:bottom-24 sm:right-4 z-20 flex flex-wrap items-center justify-end gap-1.5 touch-manipulation">
          <button
            onClick={() => {
              if (!sessionRef.current) return;
              triggerSkullArmySummon(sessionRef.current, persistRef.current, callbacksRef.current);
            }}
            className={`pixel-btn min-h-[38px] px-2.5 py-1.5 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap ${
              (hud.allySkullsCount || 0) > 0
                ? hud.skullCommandMode === 'guard'
                  ? 'bg-[#12b886] text-[#111412] ring-2 ring-white'
                  : hud.skullCommandMode === 'hunt'
                  ? 'bg-[#e03131] text-white ring-2 ring-white'
                  : 'bg-[#fab005] text-[#111412] ring-2 ring-white'
                : 'bg-[#2a151d]/90 text-[#ffa8a8]'
            }`}
            title="Thu phục đầu lâu làm đệ tử & đổi lệnh điều khiển [O]"
          >
            <Skull className="w-3.5 h-3.5" />
            <span>
              [O] Đệ ({hud.allySkullsCount || 0})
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
            className={`pixel-btn min-h-[38px] px-2.5 py-1.5 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap ${
              hud.viewMode === 'character_pov'
                ? 'bg-[#22b8cf] text-[#111412] ring-2 ring-white'
                : 'bg-[#1c241e]/90 text-[#99e9f2]'
            }`}
            title="Chuyển sang góc nhìn thứ nhất của nhân vật [T]"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>[T] {hud.viewMode === 'character_pov' ? 'FPS' : 'Góc nhìn'}</span>
          </button>
          <button
            onClick={() => {
              if (!sessionRef.current) return;
              const pausedFire = toggleCeaseFire(sessionRef.current);
              showToast(pausedFire ? 'Đã ngừng bắn [X]' : 'Đã mở hỏa lực lại [X]');
            }}
            className={`pixel-btn min-h-[38px] px-2.5 py-1.5 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap ${
              hud.autoFirePaused
                ? 'bg-[#e03131] text-white ring-2 ring-white'
                : 'bg-[#1c241e]/90 text-[#ffd43b]'
            }`}
            title="Tạm ngừng hoặc tiếp tục bắn [X]"
          >
            {hud.autoFirePaused ? <PlayCircle className="w-3.5 h-3.5" /> : <PauseCircle className="w-3.5 h-3.5" />}
            <span>[X] {hud.autoFirePaused ? 'Bắn lại' : 'Ngừng bắn'}</span>
          </button>
          <button
            onClick={() => {
              if (sessionRef.current) setWeaponMode(sessionRef.current, persistRef.current, 'gun', callbacksRef.current);
            }}
            className={`pixel-btn min-h-[38px] px-2.5 py-1.5 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap ${
              hud.weaponMode === 'gun'
                ? 'bg-[#f59f00] text-[#111412] ring-2 ring-white'
                : 'bg-[#1c241e]/90 text-[#ffe066]'
            }`}
            title="Đổi sang Súng ([1] hoặc [TAB])"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>[1] Súng</span>
          </button>
          <button
            onClick={() => {
              if (sessionRef.current) setWeaponMode(sessionRef.current, persistRef.current, 'sword', callbacksRef.current);
            }}
            className={`pixel-btn min-h-[38px] px-2.5 py-1.5 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap ${
              hud.weaponMode === 'sword'
                ? 'bg-[#ff4d6d] text-white ring-2 ring-white'
                : 'bg-[#1c241e]/90 text-[#ffa8a8]'
            }`}
            title="Đổi sang Kiếm Cận Chiến ([2] hoặc [TAB])"
          >
            <Swords className="w-3.5 h-3.5" />
            <span>[2] Kiếm</span>
          </button>
          <button
            onClick={() => {
              if (sessionRef.current) setWeaponMode(sessionRef.current, persistRef.current, 'shield', callbacksRef.current);
            }}
            disabled={!hud.hasShield}
            className={`pixel-btn min-h-[38px] px-2.5 py-1.5 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap ${
              hud.weaponMode === 'shield'
                ? 'bg-[#20c997] text-[#111412] ring-2 ring-white'
                : hud.hasShield
                ? 'bg-[#1c241e]/90 text-[#63e6be]'
                : 'bg-[#1c241e]/50 text-[#6c757d]'
            }`}
            title={hud.hasShield ? `Bật Khiên ${hud.shieldName} ([3] hoặc [TAB])` : 'Chưa trang bị khiên'}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>[3] Khiên</span>
          </button>
        </div>
      )}

      {/* Bottom-Right 4-Button Active Skill Dock ([Q] Hero Ult, [SPACE] Vehicle Skill, [R] Gun Skill, [E] Dash) */}
      {hud && (
        <div className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-20 flex items-end gap-2 sm:gap-2.5 touch-manipulation">
          {/* [F] Second Hero Ultimate (Abyss Sovereign) */}
          {hud.hasSecondHeroSkill && heroCfg.secondSpecialSkill && (
            <button
              onClick={() => {
                if (sessionRef.current)
                  triggerHeroSecondUltimate(sessionRef.current, persistRef.current, callbacksRef.current, inputRef.current);
              }}
              disabled={hud.hero2Cd > 0}
              className={`relative overflow-hidden pixel-btn px-2.5 sm:px-3 py-2 sm:py-2.5 flex flex-col items-center min-w-[70px] sm:min-w-[84px] touch-manipulation select-none active:scale-95 transition-transform ${
                hud.hero2Cd > 0 ? 'bg-[#2a312c] text-[#9cb09e]' : 'bg-[#c92a2a] text-white shadow-lg'
              }`}
            >
              {hud.hero2Cd > 0 && (
                <div
                  className="absolute bottom-0 left-0 right-0 bg-black/45 pointer-events-none"
                  style={{ height: `${Math.min(100, (hud.hero2Cd / Math.max(0.1, hud.hero2MaxCd)) * 100)}%` }}
                />
              )}
              <div className="relative z-10 flex items-center gap-1 text-[11px] sm:text-xs font-bold">
                <Flame className="w-3.5 h-3.5" />
                <span>[F]</span>
              </div>
              <span className="relative z-10 text-[9px] sm:text-[10px] truncate max-w-[66px] sm:max-w-[82px] font-semibold">
                {heroCfg.secondSpecialSkill.name}
              </span>
              <span className="relative z-10 font-mono-num text-[10px] sm:text-[11px] font-bold text-[#ffd43b]">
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
            className={`relative overflow-hidden pixel-btn px-2.5 sm:px-3 py-2 sm:py-2.5 flex flex-col items-center min-w-[70px] sm:min-w-[84px] touch-manipulation select-none active:scale-95 transition-transform ${
              hud.heroCd > 0 ? 'bg-[#2a312c] text-[#9cb09e]' : 'bg-[#7048e8] text-white shadow-lg'
            }`}
          >
            {hud.heroCd > 0 && (
              <div
                className="absolute bottom-0 left-0 right-0 bg-black/45 pointer-events-none"
                style={{ height: `${Math.min(100, (hud.heroCd / Math.max(0.1, hud.heroMaxCd)) * 100)}%` }}
              />
            )}
            <div className="relative z-10 flex items-center gap-1 text-[11px] sm:text-xs font-bold">
              <Shield className="w-3.5 h-3.5" />
              <span>[Q]</span>
            </div>
            <span className="relative z-10 text-[9px] sm:text-[10px] truncate max-w-[66px] sm:max-w-[82px] font-semibold">
              {heroCfg.specialSkill.name}
            </span>
            <span className="relative z-10 font-mono-num text-[10px] sm:text-[11px] font-bold text-[#ffd43b]">
              {hud.heroCd > 0 ? `${hud.heroCd.toFixed(1)}s` : 'SẴN SÀNG'}
            </span>
          </button>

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
            className={`relative overflow-hidden pixel-btn px-2.5 sm:px-3 py-2 sm:py-2.5 flex flex-col items-center min-w-[72px] sm:min-w-[88px] touch-manipulation select-none active:scale-95 transition-transform ${
              hud.vehCd > 0 ? 'bg-[#2a312c] text-[#9cb09e]' : 'bg-[#2f9e44] text-white shadow-lg'
            }`}
          >
            {hud.vehCd > 0 && (
              <div
                className="absolute bottom-0 left-0 right-0 bg-black/45 pointer-events-none"
                style={{ height: `${Math.min(100, (hud.vehCd / Math.max(0.1, hud.vehMaxCd)) * 100)}%` }}
              />
            )}
            <div className="relative z-10 flex items-center gap-1 text-[11px] sm:text-xs font-bold">
              <span>[SPACE]</span>
            </div>
            <span className="relative z-10 text-[9px] sm:text-[10px] truncate max-w-[68px] sm:max-w-[84px] font-semibold">
              {vehStats.veh.specialSkill.name}
            </span>
            <span className="relative z-10 font-mono-num text-[10px] sm:text-[11px] font-bold text-[#ffe066]">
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
            className={`relative overflow-hidden pixel-btn px-2.5 sm:px-3 py-2 sm:py-2.5 flex flex-col items-center min-w-[72px] sm:min-w-[88px] touch-manipulation select-none active:scale-95 transition-transform ${
              hud.gunSkillCd > 0 ? 'bg-[#2a312c] text-[#9cb09e]' : 'bg-[#e67700] text-white shadow-lg'
            }`}
          >
            {hud.gunSkillCd > 0 && (
              <div
                className="absolute bottom-0 left-0 right-0 bg-black/45 pointer-events-none"
                style={{ height: `${Math.min(100, (hud.gunSkillCd / Math.max(0.1, hud.gunSkillMaxCd)) * 100)}%` }}
              />
            )}
            <div className="relative z-10 flex items-center gap-1 text-[11px] sm:text-xs font-bold">
              <Crosshair className="w-3.5 h-3.5" />
              <span>[R]</span>
            </div>
            <span className="relative z-10 text-[9px] sm:text-[10px] truncate max-w-[68px] sm:max-w-[84px] font-semibold">
              {gunStats.isEmpty ? 'Chưa gắn súng' : gunStats.gun.activeSkill.name}
            </span>
            <span className="relative z-10 font-mono-num text-[10px] sm:text-[11px] font-bold text-[#fff3bf]">
              {hud.gunSkillCd > 0 ? `${hud.gunSkillCd.toFixed(1)}s` : 'SẴN SÀNG'}
            </span>
          </button>

          {/* [E] Dash */}
          <button
            onClick={() => {
              if (sessionRef.current) triggerDash(sessionRef.current, persistRef.current, inputRef.current);
            }}
            disabled={hud.dashCd > 0}
            className={`relative overflow-hidden pixel-btn px-2.5 sm:px-3 py-2 sm:py-2.5 flex flex-col items-center min-w-[62px] sm:min-w-[72px] touch-manipulation select-none active:scale-95 transition-transform ${
              hud.dashCd > 0
                ? 'bg-[#2a312c] text-[#9cb09e]'
                : 'bg-gradient-to-b from-[#74c0fc] to-[#228be6] text-[#0b0d0c] shadow-lg font-bold'
            }`}
          >
            {hud.dashCd > 0 && (
              <div
                className="absolute bottom-0 left-0 right-0 bg-black/45 pointer-events-none"
                style={{ height: `${Math.min(100, (hud.dashCd / Math.max(0.1, hud.dashMaxCd)) * 100)}%` }}
              />
            )}
            <div className="relative z-10 flex items-center gap-1 text-[11px] sm:text-xs font-bold">
              <Zap className="w-3.5 h-3.5" />
              <span>[E]</span>
            </div>
            <span className="relative z-10 text-[9px] sm:text-[10px] font-bold">LƯỚT</span>
            <span className="relative z-10 font-mono-num text-[10px] sm:text-[11px] font-bold">
              {hud.dashCd > 0 ? `${hud.dashCd.toFixed(1)}s` : 'SẴN SÀNG'}
            </span>
          </button>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-30 pixel-panel px-4 py-1.5 bg-[#1e2920] text-[#ffe066] text-xs sm:text-sm font-bold whitespace-nowrap shadow-xl">
          {toastMsg}
        </div>
      )}

      {/* Level-Up & God Chest Skill Modal with 1★–10★ Colored Tier Frames & Random Perks */}
      {levelUpState && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs z-30 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div
            className={`w-full max-w-4xl pixel-panel p-4 sm:p-6 flex flex-col gap-4 my-auto ${
              levelUpState.isGodChest
                ? 'border-4 border-[#ffe066] bg-gradient-to-b from-[#2f1a47] via-[#1b1228] to-[#120d1a] shadow-[0_0_40px_rgba(255,224,102,0.45)]'
                : ''
            }`}
          >
            <div className="text-center border-b border-white/10 pb-3">
              <div
                className={`text-xs font-bold ${
                  levelUpState.isGodChest ? 'text-[#ffe066] tracking-widest' : 'text-[#74c0fc]'
                }`}
              >
                {levelUpState.isGodChest
                  ? '🌟 KHO BÁU RƯƠNG THẦN · CHỌN NÂNG CẤP 4★ – 10★!'
                  : 'THĂNG CẤP · BẢN NÂNG CẤP 1★ – 10★'}
              </div>
              <h2 className="font-arcade text-xl sm:text-2xl text-[#ffd43b] font-bold mt-1">
                {levelUpState.isGodChest
                  ? 'RƯƠNG THẦN KỲ BÍ'
                  : `CHỌN KỸ NĂNG — LV ${levelUpState.level}`}
              </h2>
              <div className="text-xs text-[#b5c7b7] mt-0.5">
                {levelUpState.isGodChest
                  ? 'Rương Thần ban tặng 3 kỹ năng 4★–5★ (cực hiếm 6★–10★ tùy nhân phẩm). Nhấn 1, 2, 3 để nhận!'
                  : 'Trước khi hạ Boss 1 chỉ mở 1★–2★; hạ Boss 1 sẽ mở khóa 5★ và hiếm 6★–10★! Nhấn 1, 2, 3 để chọn.'}
              </div>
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

                return (
                  <button
                    key={`${sk.id}-${starTier}-${offer.perk.id}`}
                    onMouseEnter={() => setPreviewOfferIdx(idx)}
                    onFocus={() => setPreviewOfferIdx(idx)}
                    onClick={() => handleSelectLevelSkill(offer)}
                    className={`pixel-btn text-left p-4 flex flex-col justify-between gap-3 transition-transform hover:-translate-y-1 ${
                      previewOfferIdx === idx ? 'ring-2 ring-white' : ''
                    }`}
                    style={{
                      background: tierMeta.bgGradient,
                      borderColor: tierMeta.borderColor,
                      borderWidth: '3px',
                      boxShadow: `${tierMeta.glowShadow}, 0 5px 0 #0e120f`,
                    }}
                  >
                    <div>
                      {/* Star Tier Banner */}
                      <div
                        className="flex items-center justify-between gap-2 pb-2 mb-2 border-b"
                        style={{ borderColor: `${tierMeta.borderColor}44` }}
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
                        <span className="font-mono-num font-bold text-[#ffd43b]">
                          {curLv === 0 ? `MỚI → LV.${nextLv}` : `LV.${curLv} → ${nextLv}`}
                        </span>
                      </div>

                      <h3 className="font-arcade text-base font-bold text-white mb-1.5">{sk.name}</h3>
                      <p className="text-xs sm:text-[13px] text-[#dce8dc] leading-relaxed">{sk.desc}</p>

                      {/* Rolled Random Perk Box */}
                      <div className="mt-2.5 rounded p-2 border border-[#69db7c]/45 bg-[#112418]/80">
                        <div className="text-[11px] font-bold text-[#69db7c]">
                          + PERK RIÊNG: {offer.perk.label}
                        </div>
                        <div className="text-[11px] text-[#d8f5a2] mt-0.5 leading-snug">{offer.perk.detail}</div>
                      </div>

                      {/* Star Tier Bonus Box */}
                      <div
                        className="mt-2 rounded p-2 border"
                        style={{
                          backgroundColor: 'rgba(10, 14, 11, 0.55)',
                          borderColor: `${tierMeta.borderColor}66`,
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
                      className="flex items-center justify-between text-xs font-bold pt-2 border-t"
                      style={{ color: tierMeta.accentColor, borderColor: `${tierMeta.borderColor}44` }}
                    >
                      <span>[{idx + 1}] CHỌN THẺ NÀY</span>
                      <span className="font-mono-num text-[11px] text-[#b7c7b9]">Max {maxCap}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Live Skill Simulation Box below Offer Cards */}
            {levelUpState.choices.length > 0 && (
              <div className="border-t border-white/15 pt-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#ffe066]">
                    Mô phỏng trước khi chọn:{' '}
                    {(levelUpState.choices[previewOfferIdx] || levelUpState.choices[0]).skill.name}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {levelUpState.choices.map((ch, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setPreviewOfferIdx(idx)}
                        className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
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

      {/* Pause / Game Over Modal */}
      {endModal && hud && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-30 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-md max-h-[90vh] pixel-panel p-4 sm:p-5 text-center flex flex-col gap-3.5 my-auto">
            <h2 className="font-arcade text-xl sm:text-2xl text-[#ffd43b] font-bold shrink-0">
              {endModal === 'paused' ? 'TẠM DỪNG' : 'KẾT THÚC TRẬN ĐẤU'}
            </h2>

            <div className="bg-[#1b221d] border-2 border-[#0e120f] rounded p-3 text-xs sm:text-sm space-y-1.5 text-left font-mono-num shrink-0">
              <div className="flex justify-between">
                <span className="text-[#9cb09e]">Thời gian sống sót:</span>
                <span className="text-white font-bold">{formatTimer(hud.elapsed)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9cb09e]">Cấp độ / Wave:</span>
                <span className="text-[#74c0fc] font-bold">
                  LV.{hud.level} · WAVE {hud.wave}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9cb09e]">Quái / Boss đã hạ:</span>
                <span className="text-[#ff8787] font-bold">
                  {hud.kills} Quái · {hud.bossKills} Boss
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9cb09e]">Xu kiếm được:</span>
                <span className="text-[#ffd43b] font-bold">+{hud.runCoins} XU</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9cb09e]">Kim cương / Chìa Gacha:</span>
                <span className="text-[#67e8f9] font-bold">
                  +{hud.runDiamonds} 💎 · +{hud.runGachaKeys} 🔑
                </span>
              </div>
              {persistState.selectedHeroId === 'abyss_sovereign' && (
                <div className="flex justify-between">
                  <span className="text-[#9cb09e]">Đầu lâu thu thập:</span>
                  <span className="text-[#ff4d6d] font-bold">+{hud.runSkulls} ĐẦU LÂU</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#9cb09e]">Mảnh Rèn Giáp / Giáp Boss:</span>
                <span className="text-[#e599f7] font-bold">
                  +{hud.runArmorFragments} Mảnh · +{hud.lootedArmorsCount} Giáp
                </span>
              </div>
            </div>

            {hud.activeSkills.length > 0 && (
              <div className="bg-[#161c17] border border-white/10 rounded p-2.5 text-left flex flex-col min-h-0 overflow-hidden">
                <div className="text-[11px] text-[#9cb09e] font-bold mb-1.5 shrink-0 flex items-center justify-between">
                  <span>KỸ NĂNG ĐÃ SỞ HỮU ({hud.activeSkills.length}):</span>
                  <span className="text-[10px] text-[#74c0fc]">Cuộn để xem thêm ↕</span>
                </div>
                <div className="flex flex-wrap gap-1.5 overflow-y-auto max-h-[28vh] sm:max-h-[34vh] pr-1">
                  {hud.activeSkills.map((sk) => {
                    const stMeta = SKILL_STAR_TIERS[sk.starTier] || SKILL_STAR_TIERS[1];
                    return (
                      <span
                        key={sk.id}
                        className="px-2 py-0.5 text-[10px] font-bold text-[#111412] rounded border-2"
                        style={{ backgroundColor: sk.color, borderColor: stMeta.borderColor }}
                      >
                        {sk.starTier}★ {sk.name} Lv.{sk.lv}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 shrink-0 pt-1">
              {endModal === 'paused' && (
                <button
                  onClick={togglePause}
                  className="pixel-btn flex-1 py-2.5 px-4 bg-[#51cf66] text-[#111412] font-bold text-sm flex items-center justify-center gap-1.5"
                >
                  <Play className="w-4 h-4 fill-[#111412]" />
                  <span>TIẾP TỤC</span>
                </button>
              )}
              <button
                onClick={() => {
                  if (endModal === 'paused' && sessionRef.current) {
                    onFinishRun(
                      sessionRef.current.runCoins,
                      sessionRef.current.elapsed,
                      sessionRef.current.kills,
                      sessionRef.current.runSkulls,
                      sessionRef.current.runArmorFragments,
                      sessionRef.current.lootedArmors,
                      sessionRef.current.runDiamonds,
                      sessionRef.current.runGachaKeys
                    );
                  }
                  initSession();
                }}
                className="pixel-btn flex-1 py-2.5 px-4 bg-[#ffd43b] text-[#111412] font-bold text-sm flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                <span>CHƠI LẠI</span>
              </button>
              <button
                onClick={() => {
                  const sess = sessionRef.current;
                  onExitLobby(
                    endModal === 'paused' && sess ? sess.runCoins : 0,
                    sess ? sess.elapsed : 0,
                    sess ? sess.kills : 0,
                    endModal === 'paused' && sess ? sess.runSkulls : 0,
                    endModal === 'paused' && sess ? sess.runArmorFragments : 0,
                    endModal === 'paused' && sess ? sess.lootedArmors : [],
                    endModal === 'paused' && sess ? sess.runDiamonds : 0,
                    endModal === 'paused' && sess ? sess.runGachaKeys : 0
                  );
                }}
                className="pixel-btn flex-1 py-2.5 px-4 bg-[#495057] text-white font-bold text-sm"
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
