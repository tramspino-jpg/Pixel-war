import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Crosshair, Maximize2, Pause, Play, RotateCcw, Shield, Volume2, VolumeX, Zap } from 'lucide-react';
import {
  getEquippedGunStats,
  getEquippedVehicleStats,
  getHeroById,
  SKILL_STAR_TIERS,
} from '../data/gameData';
import {
  applySkillUpgrade,
  createGameSession,
  EngineCallbacks,
  getHudSnapshot,
  InputState,
  renderGameSession,
  stepGame,
  triggerDash,
  triggerGunActiveSkill,
  triggerHeroUltimate,
  triggerVehicleSpecial,
} from '../engine/gameEngine';
import { GameSession, HudSnapshot, PersistentState, SkillOffer } from '../types/game';
import { audioEngine } from '../utils/audio';

interface GameViewProps {
  persistState: PersistentState;
  onFinishRun: (runCoins: number, elapsedSec: number, kills: number) => void;
  onExitLobby: (runCoins: number, elapsedSec: number, kills: number) => void;
  onToggleFullscreen: () => void;
  onToggleSound: () => void;
}

export const GameView: React.FC<GameViewProps> = ({
  persistState,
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
  const [levelUpState, setLevelUpState] = useState<{ level: number; choices: SkillOffer[] } | null>(null);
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
    onOpenLevelUp: (level, choices) => {
      setLevelUpState({ level, choices });
    },
    onGameOver: (finalCoins) => {
      audioEngine.stopBgm();
      const sess = sessionRef.current;
      if (sess) {
        onFinishRun(finalCoins, sess.elapsed, sess.kills);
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
    applySkillUpgrade(sess, offer.skill.id, callbacksRef.current, offer.starTier);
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
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const viewW = Math.max(320, Math.floor(rect.width));
        const viewH = Math.max(240, Math.floor(rect.height));

        // Update world aim coordinates if right mouse is held
        if (inputRef.current.aim.active) {
          inputRef.current.aim.worldX =
            sess.player.x + (inputRef.current.aim.screenX - rect.left - viewW / 2);
          inputRef.current.aim.worldY =
            sess.player.y + (inputRef.current.aim.screenY - rect.top - viewH / 2);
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
      if (!sess) return;

      if (sess.choosingSkill && levelUpState) {
        if (key === '1' && levelUpState.choices[0]) handleSelectLevelSkill(levelUpState.choices[0]);
        if (key === '2' && levelUpState.choices[1]) handleSelectLevelSkill(levelUpState.choices[1]);
        if (key === '3' && levelUpState.choices[2]) handleSelectLevelSkill(levelUpState.choices[2]);
        return;
      }

      if (key === 'e') {
        triggerDash(sess, persistRef.current, inputRef.current);
      } else if (e.code === 'Space') {
        e.preventDefault();
        triggerVehicleSpecial(sess, persistRef.current, inputRef.current, callbacksRef.current);
      } else if (key === 'r') {
        triggerGunActiveSkill(sess, persistRef.current, inputRef.current, callbacksRef.current);
      } else if (key === 'q') {
        triggerHeroUltimate(sess, persistRef.current, callbacksRef.current, inputRef.current);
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
  }, [levelUpState, handleSelectLevelSkill]);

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
    <div ref={containerRef} className="relative w-full h-full bg-[#4c7f47] overflow-hidden cursor-crosshair">
      <canvas ref={canvasRef} className="block w-full h-full pixel-canvas" />

      {/* Top HUD */}
      {hud && (
        <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 sm:top-3.5 sm:left-3.5 sm:right-3.5 flex items-start justify-between gap-2 z-10">
          {/* Left Status Stack */}
          <div className="flex flex-col gap-1.5">
            <div className="pixel-panel px-3 py-1.5 flex items-center gap-3 text-xs sm:text-sm font-mono-num">
              <span className="text-[#ffe066] font-bold">{formatTimer(hud.elapsed)}</span>
              <span className="text-white/30">·</span>
              <span className="text-white font-bold">LV {hud.level}</span>
              <span className="text-white/30">·</span>
              <span className="text-[#95f985] font-bold">WAVE {hud.wave}</span>
              <span className="hidden sm:inline text-white/30">·</span>
              <span className="hidden sm:inline text-[#ffa8a8] font-bold">{hud.kills} Hạ</span>
            </div>

            {/* HP Bar with numeric value */}
            <div className="relative w-48 sm:w-72 h-4 bg-[#171e18] border-2 border-[#0e120f] rounded overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#e03131] to-[#ff6b6b] transition-all duration-150"
                style={{ width: `${Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100))}%` }}
              />
              <span className="absolute inset-0 flex items-center justify-center font-mono-num text-[10px] font-bold text-white drop-shadow">
                HP {hud.hp} / {hud.maxHp} {hud.shieldActive ? '· KHIÊN' : ''}
              </span>
            </div>

            {/* EXP Bar */}
            <div className="relative w-48 sm:w-72 h-3 bg-[#171e18] border-2 border-[#0e120f] rounded overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#228be6] to-[#66d9e8] transition-all duration-150"
                style={{ width: `${Math.min(100, (hud.exp / hud.expToNext) * 100)}%` }}
              />
            </div>

            {/* Active Gun Overdrive, Aim Mode & Learned Skills */}
            <div className="flex flex-wrap items-center gap-1.5 max-w-[280px] sm:max-w-[390px]">
              <span className="px-2 py-0.5 text-[10px] font-mono-num font-bold bg-[#1a221c]/90 border border-white/15 rounded text-[#ffa94d]">
                {gunStats.gun.specialSkill.name}: {hud.gunCharge}/{hud.gunChargeMax}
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
              {hud.overdriveActive && (
                <span className="px-2 py-0.5 text-[10px] font-bold bg-[#ff922b] text-[#111412] border border-[#0e120f] rounded">
                  QUÁ TẢI SÚNG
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

          {/* Center Boss Bar */}
          {hud.activeBoss && (
            <div className="hidden md:flex flex-col items-center pixel-panel px-4 py-2 bg-[#231818]/95">
              <div className="text-xs font-arcade font-bold text-[#ff8787] tracking-wider mb-1">
                {hud.activeBoss.name} {hud.activeBoss.phase2 ? '· CUỒNG NỘ!' : ''}
              </div>
              <div className="w-72 h-3.5 bg-[#120b0b] border-2 border-[#0e120f] rounded overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#c92a2a] via-[#fa5252] to-[#ff922b] transition-all duration-150"
                  style={{ width: `${Math.max(0, (hud.activeBoss.hp / hud.activeBoss.maxHp) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Right Controls & Tactical Mini-Radar */}
          <div className="pointer-events-auto flex flex-col items-end gap-2">
            <div className="flex items-center gap-1.5 sm:gap-2">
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

      {/* Mobile Boss Bar */}
      {hud?.activeBoss && (
        <div className="pointer-events-none md:hidden absolute top-24 left-1/2 -translate-x-1/2 z-10 pixel-panel px-3 py-1.5 bg-[#231818]/95">
          <div className="text-[11px] font-arcade font-bold text-[#ff8787] text-center mb-1">
            {hud.activeBoss.name}
          </div>
          <div className="w-48 h-2.5 bg-[#120b0b] border border-[#0e120f] rounded overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#c92a2a] to-[#ff922b]"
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

      {/* Bottom-Right 4-Button Active Skill Dock ([Q] Hero Ult, [SPACE] Vehicle Skill, [R] Gun Skill, [E] Dash) */}
      {hud && (
        <div className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-20 flex items-end gap-2 sm:gap-2.5 touch-manipulation">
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
              {gunStats.gun.activeSkill.name}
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

      {/* Level-Up Skill Modal with 1★–5★ Colored Tier Frames & Bonus Details */}
      {levelUpState && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs z-30 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="w-full max-w-4xl pixel-panel p-4 sm:p-6 flex flex-col gap-4 my-auto">
            <div className="text-center border-b border-white/10 pb-3">
              <div className="text-xs font-bold text-[#74c0fc]">THĂNG CẤP · BẢN NÂNG CẤP 1★ – 5★</div>
              <h2 className="font-arcade text-xl sm:text-2xl text-[#ffd43b] font-bold mt-1">
                CHỌN KỸ NĂNG — LV {levelUpState.level}
              </h2>
              <div className="text-xs text-[#b5c7b7] mt-0.5">
                Phẩm chất sao cao hơn mở khóa khung màu hiếm &amp; thưởng chỉ số vượt trội! Nhấn 1, 2, 3 hoặc chạm để chọn.
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {levelUpState.choices.map((offer, idx) => {
                const sk = offer.skill;
                const starTier = offer.starTier;
                const tierMeta = SKILL_STAR_TIERS[starTier] || SKILL_STAR_TIERS[1];
                const curLv = sessionRef.current?.player.skills[sk.id] || 0;
                const nextLv = Math.min(sk.maxStacks + 2, curLv + 1 + tierMeta.extraStacks);
                const isExclusive = !!sk.heroExclusive;

                return (
                  <button
                    key={`${sk.id}-${starTier}`}
                    onClick={() => handleSelectLevelSkill(offer)}
                    className="pixel-btn text-left p-4 flex flex-col justify-between gap-3 transition-transform hover:-translate-y-1"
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
                        <div className="flex items-center gap-1">
                          <span className="text-sm tracking-tight" style={{ color: tierMeta.borderColor }}>
                            {'★'.repeat(starTier)}
                            <span className="text-white/20">{'★'.repeat(5 - starTier)}</span>
                          </span>
                        </div>
                        <span
                          className="text-[10px] font-arcade font-bold tracking-wide"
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

                      {/* Star Tier Bonus Box */}
                      <div
                        className="mt-3 rounded p-2.5 border"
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
                      <span className="font-mono-num text-[11px] text-[#b7c7b9]">Max {sk.maxStacks + 2}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Pause / Game Over Modal */}
      {endModal && hud && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-30 flex items-center justify-center p-4">
          <div className="w-full max-w-md pixel-panel p-5 text-center flex flex-col gap-4">
            <h2 className="font-arcade text-2xl text-[#ffd43b] font-bold">
              {endModal === 'paused' ? 'TẠM DỪNG' : 'KẾT THÚC TRẬN ĐẤU'}
            </h2>

            <div className="bg-[#1b221d] border-2 border-[#0e120f] rounded p-3.5 text-xs sm:text-sm space-y-2 text-left font-mono-num">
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
            </div>

            {hud.activeSkills.length > 0 && (
              <div className="bg-[#161c17] border border-white/10 rounded p-2.5 text-left">
                <div className="text-[11px] text-[#9cb09e] font-bold mb-1.5">KỸ NĂNG ĐÃ SỞ HỮU:</div>
                <div className="flex flex-wrap gap-1.5">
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

            <div className="flex flex-col sm:flex-row gap-2.5">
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
                      sessionRef.current.kills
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
                    sess ? sess.kills : 0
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
