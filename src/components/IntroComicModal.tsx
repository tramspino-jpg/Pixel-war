import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FastForward,
  LockOpen,
  Pause,
  Play,
  ScrollText,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ComicPanelSpec, INTRO_COMIC_PAGES } from '../data/introComicData';
import { audioEngine } from '../utils/audio';
import { ComicPanelCanvas } from './ComicPanelCanvas';

type FinaleStage = 'idle' | 'zooming' | 'flashing' | 'fading';

interface IntroComicModalProps {
  onSkip: () => void;
  onRevealLobby: () => void;
  onComplete: () => void;
}

const TOTAL_PAGES = INTRO_COMIC_PAGES.length; // 20
const AUTO_READ_MS = 6000;

const BUBBLE_POS_CLASS: Record<'top-left' | 'top-right' | 'bottom-left' | 'bottom-right', string> = {
  'top-left': 'top-1.5 left-1.5',
  'top-right': 'top-1.5 right-1.5',
  'bottom-left': 'bottom-1.5 left-1.5',
  'bottom-right': 'bottom-1.5 right-1.5',
};

const BUBBLE_TONE_CLASS: Record<'hero' | 'dark' | 'divine' | 'mystery' | 'comedy', string> = {
  hero: 'bg-[#fffef5] text-[#111318] border-[#0b0d12]',
  dark: 'bg-[#190811] text-[#ffd8de] border-[#ff2a4b]',
  divine: 'bg-[#eef8ff] text-[#0c1b2e] border-[#0284c7]',
  mystery: 'bg-[#160f26] text-[#f3e8ff] border-[#c084fc]',
  comedy: 'bg-[#fff3bf] text-[#2b1700] border-[#d97706]',
};

const BUBBLE_TAIL_BORDER: Record<'hero' | 'dark' | 'divine' | 'mystery' | 'comedy', string> = {
  hero: '#fffef5',
  dark: '#190811',
  divine: '#eef8ff',
  mystery: '#160f26',
  comedy: '#fff3bf',
};

const BUBBLE_TAIL_STROKE: Record<'hero' | 'dark' | 'divine' | 'mystery' | 'comedy', string> = {
  hero: '#0b0d12',
  dark: '#ff2a4b',
  divine: '#0284c7',
  mystery: '#c084fc',
  comedy: '#d97706',
};

export const IntroComicModal: React.FC<IntroComicModalProps> = ({
  onSkip,
  onRevealLobby,
  onComplete,
}) => {
  const [pageIdx, setPageIdx] = useState(0);
  const [turnDir, setTurnDir] = useState<'next' | 'prev'>('next');
  const [turnVersion, setTurnVersion] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [soundOn, setSoundOn] = useState(() => audioEngine.getEnabled());
  const [secretOpened, setSecretOpened] = useState<Record<number, boolean>>({});
  const [pulsingSfxId, setPulsingSfxId] = useState<string | null>(null);
  const [finaleStage, setFinaleStage] = useState<FinaleStage>('idle');

  const timersRef = useRef<number[]>([]);
  const touchStartXRef = useRef<number | null>(null);
  const page = INTRO_COMIC_PAGES[pageIdx];
  const isLastPage = pageIdx === TOTAL_PAGES - 1;

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  // Play atmospheric cue + battle panel foley slightly after page turn settles
  useEffect(() => {
    if (finaleStage !== 'idle') return;
    const ids: number[] = [];
    if (page.cueSound) {
      ids.push(
        window.setTimeout(() => {
          if (page.cueSound) audioEngine.comicSceneCue(page.cueSound);
        }, 140)
      );
    }
    const extraSounds = Array.from(
      new Set(
        page.panels
          .map((p) => p.sfxSound)
          .filter((s): s is NonNullable<ComicPanelSpec['sfxSound']> => Boolean(s && s !== page.cueSound))
      )
    ).slice(0, 2);
    extraSounds.forEach((snd, idx) => {
      ids.push(
        window.setTimeout(() => {
          audioEngine.comicSceneCue(snd);
        }, 560 + idx * 460)
      );
    });
    return () => {
      for (const id of ids) window.clearTimeout(id);
    };
  }, [pageIdx, page.cueSound, page.panels, finaleStage]);

  // Optional hands-free Auto-Read timer
  useEffect(() => {
    if (!autoPlay || finaleStage !== 'idle' || isLastPage) {
      if (isLastPage && autoPlay) setAutoPlay(false);
      return;
    }
    const id = window.setTimeout(() => {
      audioEngine.comicPageFlip('next');
      setTurnDir('next');
      setTurnVersion((v) => v + 1);
      setPageIdx((cur) => Math.min(TOTAL_PAGES - 1, cur + 1));
    }, AUTO_READ_MS);
    return () => window.clearTimeout(id);
  }, [autoPlay, finaleStage, isLastPage, pageIdx]);

  const handleToggleSound = useCallback(() => {
    const next = !audioEngine.getEnabled();
    audioEngine.setEnabled(next);
    setSoundOn(next);
    if (next) audioEngine.uiClick();
  }, []);

  const handleSkip = useCallback(() => {
    if (finaleStage !== 'idle') return;
    clearTimers();
    setAutoPlay(false);
    audioEngine.uiClick();
    onSkip();
  }, [finaleStage, clearTimers, onSkip]);

  const handleStartFinale = useCallback(() => {
    if (finaleStage !== 'idle') return;
    clearTimers();
    setAutoPlay(false);
    audioEngine.comicPortalFlash();
    setFinaleStage('zooming');

    const t1 = window.setTimeout(() => {
      setFinaleStage('flashing');
    }, 660);

    const t2 = window.setTimeout(() => {
      onRevealLobby();
    }, 930);

    const t3 = window.setTimeout(() => {
      setFinaleStage('fading');
    }, 1120);

    const t4 = window.setTimeout(() => {
      onComplete();
    }, 1780);

    timersRef.current.push(t1, t2, t3, t4);
  }, [finaleStage, clearTimers, onRevealLobby, onComplete]);

  const goToPage = useCallback(
    (nextIdx: number, manual = true) => {
      if (finaleStage !== 'idle') return;
      const clamped = Math.max(0, Math.min(TOTAL_PAGES - 1, nextIdx));
      if (clamped !== pageIdx) {
        if (manual) setAutoPlay(false);
        const dir: 'next' | 'prev' = clamped > pageIdx ? 'next' : 'prev';
        audioEngine.comicPageFlip(dir);
        setTurnDir(dir);
        setTurnVersion((v) => v + 1);
        setPageIdx(clamped);
      }
    },
    [finaleStage, pageIdx]
  );

  const handleNext = useCallback(() => {
    if (finaleStage !== 'idle') return;
    if (isLastPage) {
      handleStartFinale();
    } else {
      goToPage(pageIdx + 1, true);
    }
  }, [finaleStage, isLastPage, handleStartFinale, goToPage, pageIdx]);

  const handlePrev = useCallback(() => {
    if (finaleStage !== 'idle') return;
    if (pageIdx > 0) goToPage(pageIdx - 1, true);
  }, [finaleStage, pageIdx, goToPage]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (finaleStage !== 'idle') return;
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finaleStage, handleNext, handlePrev, handleSkip]);

  const handleTriggerPanelSfx = (panel: ComicPanelSpec) => {
    audioEngine.comicSfxPop();
    if (panel.sfxSound) {
      audioEngine.comicSceneCue(panel.sfxSound);
    }
    setPulsingSfxId(panel.id);
    window.setTimeout(() => {
      setPulsingSfxId((cur) => (cur === panel.id ? null : cur));
    }, 360);
  };

  const handleToggleSecretNote = (pageNumber: number) => {
    audioEngine.comicMysteryWhisper();
    setAutoPlay(false);
    setSecretOpened((prev) => ({ ...prev, [pageNumber]: !prev[pageNumber] }));
  };

  const renderPanel = (panel: ComicPanelSpec, panelIndex: number, extraClass = '') => {
    const isPortal = Boolean(panel.isPortalFinale);
    const tiltClass =
      panel.tilt === 'left'
        ? 'md:-rotate-[0.45deg]'
        : panel.tilt === 'right'
        ? 'md:rotate-[0.45deg]'
        : '';

    return (
      <div
        key={`${panel.id}_v${turnVersion}`}
        style={{ animationDelay: `${panelIndex * 65}ms` }}
        className={`comic-panel-enter relative bg-[#07090d] p-[3px] shadow-[6px_7px_0_rgba(7,9,13,0.9)] ${tiltClass} ${extraClass} ${
          isPortal ? 'ring-2 ring-[#ffd43b]' : ''
        }`}
      >
        {/* Inner White Comic Print Margin + Hand-Inked Panel Frame */}
        <div className="relative h-full bg-[#0a0d14] border-[2.5px] border-[#f4ebd4]/85 flex flex-col justify-between overflow-hidden">
          {/* Comic Corner Ink Accent Brackets */}
          <span className="pointer-events-none absolute top-0 left-0 w-2.5 h-2.5 border-t-[3px] border-l-[3px] border-[#0a0d14] z-20" />
          <span className="pointer-events-none absolute top-0 right-0 w-2.5 h-2.5 border-t-[3px] border-r-[3px] border-[#0a0d14] z-20" />

          {/* Artwork Area — larger aspect ratio on small screens so heroes & bosses never feel cramped */}
          <div
            onClick={panel.sfxSound ? () => handleTriggerPanelSfx(panel) : undefined}
            className={`relative w-full aspect-[5/3] min-h-[212px] sm:min-h-[238px] flex-1 overflow-hidden ${
              panel.sfxSound ? 'cursor-pointer' : ''
            }`}
          >
            <ComicPanelCanvas
              scene={panel.scene}
              zoomBoosting={finaleStage !== 'idle' && isPortal}
            />

            {/* Scene Location / Timestamp Stamp */}
            {panel.sceneTag && (
              <div className="pointer-events-none absolute top-1 left-1 z-10 bg-[#0b0e14]/92 border border-[#d6c7a5]/70 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-mono-num font-bold tracking-wider text-[#fde68a] shadow-[2px_2px_0_#000]">
                {panel.sceneTag}
              </div>
            )}

            {/* Interactive Comic Sound Effect (SFX) Pop — click to replay foley! */}
            {panel.sfx && (
              <button
                type="button"
                onClick={() => handleTriggerPanelSfx(panel)}
                title="Nhấn để phát lại hiệu ứng âm thanh"
                className={`comic-sfx-pop absolute top-1.5 right-2 z-20 font-arcade font-black text-xs sm:text-base tracking-wider italic select-none cursor-pointer transition-transform hover:scale-110 active:scale-95 ${
                  pulsingSfxId === panel.id ? 'scale-125' : ''
                }`}
                style={{
                  animationDelay: `${panelIndex * 70 + 100}ms`,
                  color: panel.sfxColor || '#ffd43b',
                  textShadow:
                    '-2px -2px 0 #07090d, 2px -2px 0 #07090d, -2px 2px 0 #07090d, 2px 2px 0 #07090d, 3px 4px 0 rgba(0,0,0,0.9)',
                }}
              >
                {panel.sfx}
              </button>
            )}

            {/* Desktop Speech / Lore Balloons docked neatly in outer corners */}
            {panel.bubbles?.map((b, bIdx) => {
              const tone = b.tone || 'hero';
              const toneCls = BUBBLE_TONE_CLASS[tone];
              const isRight = b.position.endsWith('right');
              const isTop = b.position.startsWith('top');
              const posCls =
                isTop && (panel.sceneTag || panel.sfx)
                  ? isRight
                    ? 'top-7 right-1.5'
                    : 'top-7 left-1.5'
                  : BUBBLE_POS_CLASS[b.position];
              return (
                <div
                  key={`${panel.id}_b_${bIdx}`}
                  className={`hidden md:block pointer-events-none absolute ${posCls} z-10 max-w-[54%] border-[2px] px-2 py-0.5 shadow-[3px_3px_0_rgba(0,0,0,0.88)] ${toneCls}`}
                >
                  <div className="text-[8px] font-arcade font-bold uppercase tracking-wide opacity-80 leading-tight">
                    {b.speaker}
                  </div>
                  <p className="text-[10px] font-semibold leading-snug">{b.text}</p>
                  <svg
                    width="11"
                    height="8"
                    viewBox="0 0 14 10"
                    className={`absolute ${isTop ? '-bottom-[8px]' : '-top-[8px] rotate-180'} ${
                      isRight ? 'right-3' : 'left-3'
                    }`}
                  >
                    <polygon
                      points="0,0 14,0 5,10"
                      fill={BUBBLE_TAIL_BORDER[tone]}
                      stroke={BUBBLE_TAIL_STROKE[tone]}
                      strokeWidth="2"
                    />
                  </svg>
                </div>
              );
            })}

            {/* Portal Finale Glow Ring during zoom */}
            {isPortal && finaleStage !== 'idle' && (
              <div
                className="pointer-events-none absolute inset-0 z-20"
                style={{
                  background:
                    'radial-gradient(circle at 50% 48%, rgba(255,255,255,0.96) 0%, rgba(254,240,138,0.72) 40%, transparent 76%)',
                }}
              />
            )}
          </div>

          {/* Mobile / Small-Screen Speech Dialogue Strip below artwork so characters are 100% uncovered */}
          {panel.bubbles && panel.bubbles.length > 0 && (
            <div className="md:hidden flex flex-col gap-1.5 bg-[#0f131b] border-t-[2px] border-[#090b0f] px-2.5 py-2">
              {panel.bubbles.map((b, bIdx) => {
                const tone = b.tone || 'hero';
                const toneCls = BUBBLE_TONE_CLASS[tone];
                return (
                  <div
                    key={`${panel.id}_mb_${bIdx}`}
                    className={`border-[1.5px] px-2.5 py-1 shadow-[2px_2px_0_rgba(0,0,0,0.85)] ${toneCls}`}
                  >
                    <span className="font-arcade text-[9px] font-bold uppercase tracking-wide opacity-85 mr-1.5">
                      {b.speaker}:
                    </span>
                    <span className="text-[11px] font-semibold leading-snug">{b.text}</span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Authentic Parchment Comic Narrator Box */}
          <div
            className="relative border-t-[2.5px] border-[#090b0f] px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold leading-snug text-[#15120e]"
            style={{
              background: 'linear-gradient(180deg, #fef5d4 0%, #f3e2af 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.85)',
            }}
          >
            <span className="pointer-events-none absolute top-1 left-1 w-1 h-1 bg-[#7c5e2b]" />
            <span className="pointer-events-none absolute top-1 right-1 w-1 h-1 bg-[#7c5e2b]" />
            <span className="block px-0.5">{panel.caption}</span>
          </div>
        </div>
      </div>
    );
  };

  const renderPageGrid = () => {
    const panels = page.panels;
    if (page.layout === 'manga-quad' && panels.length >= 4) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-full">
          {renderPanel(panels[0], 0)}
          {renderPanel(panels[1], 1)}
          {renderPanel(panels[2], 2)}
          {renderPanel(panels[3], 3)}
        </div>
      );
    }
    if (page.layout === 'action-five' && panels.length >= 5) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-6 gap-3 h-full">
          {renderPanel(panels[0], 0, 'md:col-span-3')}
          {renderPanel(panels[1], 1, 'md:col-span-3')}
          {renderPanel(panels[2], 2, 'md:col-span-2')}
          {renderPanel(panels[3], 3, 'md:col-span-2')}
          {renderPanel(panels[4], 4, 'md:col-span-2')}
        </div>
      );
    }
    if (page.layout === 'story-five' && panels.length >= 5) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-6 gap-3 h-full">
          {renderPanel(panels[0], 0, 'md:col-span-2')}
          {renderPanel(panels[1], 1, 'md:col-span-2')}
          {renderPanel(panels[2], 2, 'md:col-span-2')}
          {renderPanel(panels[3], 3, 'md:col-span-3')}
          {renderPanel(panels[4], 4, 'md:col-span-3')}
        </div>
      );
    }
    if (page.layout === 'climax-five' && panels.length >= 5) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-6 gap-3 h-full">
          {renderPanel(panels[0], 0, 'md:col-span-2')}
          {renderPanel(panels[1], 1, 'md:col-span-2')}
          {renderPanel(panels[2], 2, 'md:col-span-2')}
          {renderPanel(panels[3], 3, 'md:col-span-3 min-h-[160px]')}
          {renderPanel(panels[4], 4, 'md:col-span-3 min-h-[160px]')}
        </div>
      );
    }
    if (page.layout === 'hero-top' && panels.length >= 3) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-full">
          {renderPanel(panels[0], 0, 'md:col-span-2 min-h-[240px] sm:min-h-[260px]')}
          {renderPanel(panels[1], 1)}
          {renderPanel(panels[2], 2)}
        </div>
      );
    }
    if (page.layout === 'cinema-trio' && panels.length >= 3) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 h-full">
          {renderPanel(panels[0], 0)}
          {renderPanel(panels[1], 1)}
          {renderPanel(panels[2], 2)}
        </div>
      );
    }
    if (page.layout === 'climax-spread' && panels.length >= 2) {
      return (
        <div className="grid grid-cols-1 gap-3 h-full">
          {renderPanel(panels[0], 0, 'min-h-[230px] sm:min-h-[250px]')}
          {renderPanel(panels[1], 1, 'min-h-[255px] sm:min-h-[275px]')}
        </div>
      );
    }
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-full">
        {panels.map((p, idx) => renderPanel(p, idx))}
      </div>
    );
  };

  const showComicBody = finaleStage !== 'fading';
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const isSecretOpen = Boolean(secretOpened[page.pageNumber]);

  return (
    <div
      className={`fixed inset-0 z-[120] overflow-hidden select-none ${
        finaleStage === 'fading' ? 'pointer-events-none' : ''
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Truyện Tranh Mở Đầu Lands of Blight"
      onTouchStart={(e) => {
        touchStartXRef.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartXRef.current === null || finaleStage !== 'idle') return;
        const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
        const dx = endX - touchStartXRef.current;
        touchStartXRef.current = null;
        if (Math.abs(dx) >= 48) {
          if (dx < 0) handleNext();
          else handlePrev();
        }
      }}
    >
      {showComicBody && (
        <div
          className="absolute inset-0 flex flex-col justify-between"
          style={{
            background:
              'radial-gradient(ellipse 75% 65% at 50% 48%, rgba(44, 32, 22, 0.96) 0%, rgba(16, 13, 12, 0.98) 60%, rgba(6, 7, 10, 1) 100%)',
          }}
        >
          {/* Ambient War-Table Texture & Vignette */}
          <div
            className="pointer-events-none absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(255,255,255,0.015) 0 1px, transparent 1px 28px), radial-gradient(circle at 20% 15%, rgba(255, 196, 86, 0.08), transparent 45%)',
            }}
          />

          {/* Top Comic Reader Header */}
          <header className="relative z-20 border-b border-[#ffd43b]/20 bg-[#0b0d11]/95 px-4 sm:px-6 py-2.5 shadow-lg">
            {/* Auto-Play Reading Timer Progress Hairline */}
            {autoPlay && !isLastPage && finaleStage === 'idle' && (
              <div
                key={`autobar_${pageIdx}`}
                className="comic-auto-bar absolute top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-[#ffd43b] via-[#ff922b] to-[#3bc9db]"
              />
            )}

            <div className="max-w-[1220px] mx-auto flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <BookOpen className="w-5 h-5 text-[#ffd43b] shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#b8afa2]">
                    <span className="font-mono-num font-bold text-[#ffd43b] whitespace-nowrap">
                      Trang {String(page.pageNumber).padStart(2, '0')} / {TOTAL_PAGES}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{page.chapterLabel}</span>
                    {page.isMysteryPage && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-bold text-[#e599f7] whitespace-nowrap">
                          Bí Ẩn {page.isMysteryPage}/5
                        </span>
                      </>
                    )}
                  </div>
                  <h1
                    className="font-arcade text-base sm:text-xl font-black tracking-wide truncate"
                    style={{ color: page.accentColor }}
                  >
                    {page.title}
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleToggleSound}
                  disabled={finaleStage !== 'idle'}
                  title={soundOn ? 'Tắt âm thanh truyện' : 'Bật âm thanh truyện'}
                  aria-label={soundOn ? 'Tắt âm thanh' : 'Bật âm thanh'}
                  className="combat-btn min-h-[34px] px-2.5 py-1.5 bg-[#1b1f26] hover:bg-[#252b34] border-white/20 text-[#fef3c7] flex items-center justify-center shrink-0"
                >
                  {soundOn ? (
                    <Volume2 className="w-4 h-4 text-[#ffd43b]" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[#ff8787]" />
                  )}
                </button>

                {!isLastPage && (
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.uiClick();
                      setAutoPlay((p) => !p);
                    }}
                    disabled={finaleStage !== 'idle'}
                    className={`combat-btn min-h-[34px] px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                      autoPlay
                        ? 'bg-[#2b3f36] border-[#51cf66]/65 text-[#b2f2bb]'
                        : 'bg-[#1a1d24] hover:bg-[#252933] border-white/20 text-[#dcebe2]'
                    }`}
                    title="Tự động lật trang sau mỗi 6 giây"
                  >
                    {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span className="hidden sm:inline">{autoPlay ? 'Dừng tự đọc' : 'Tự đọc'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleSkip}
                  disabled={finaleStage !== 'idle'}
                  className="combat-btn min-h-[34px] px-3.5 py-1.5 bg-[#231d19] hover:bg-[#332922] border-[#ffd43b]/35 text-[#fef3c7] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <FastForward className="w-3.5 h-3.5 text-[#ffd43b]" />
                  <span>Bỏ qua</span>
                </button>
              </div>
            </div>
          </header>

          {/* Center Tactile Physical Graphic-Novel Book Stage */}
          <main className="relative flex-1 overflow-y-auto custom-scroll px-1 sm:px-6 py-2 sm:py-4 flex flex-col">
            <div
              className="relative w-full max-w-[1180px] my-auto mx-auto will-change-transform"
              style={{
                transformOrigin: isLastPage ? '50% 68%' : '50% 50%',
                transform:
                  !prefersReducedMotion && (finaleStage === 'zooming' || finaleStage === 'flashing')
                    ? 'scale(2.78) translate3d(0, -14%, 0)'
                    : 'scale(1) translate3d(0, 0, 0)',
                opacity: finaleStage === 'flashing' ? 0.3 : 1,
                transition: prefersReducedMotion
                  ? 'opacity 300ms ease'
                  : 'transform 680ms cubic-bezier(0.22, 1, 0.36, 1), opacity 350ms ease',
              }}
            >
              {/* Outer Dark Leather Hardcover Backing with Brass Corner Clasps */}
              <div className="relative bg-[#1d1410] border-[2.5px] border-[#4b3826] p-1 sm:p-3 shadow-[0_28px_80px_rgba(0,0,0,0.94),0_0_40px_rgba(255,180,60,0.08)]">
                {/* Crimson Satin Bookmark Ribbon Peek */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-3 right-8 w-4 h-6 bg-gradient-to-b from-[#991b1b] to-[#dc2626] border-x border-[#450a0a] z-10 shadow-md"
                  style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)' }}
                />
                {/* Brass Corner Brackets */}
                <span className="pointer-events-none absolute top-1 left-1 w-4 h-4 border-t-[3px] border-l-[3px] border-[#d4a347] z-30" />
                <span className="pointer-events-none absolute top-1 right-1 w-4 h-4 border-t-[3px] border-r-[3px] border-[#d4a347] z-30" />
                <span className="pointer-events-none absolute bottom-1 left-1 w-4 h-4 border-b-[3px] border-l-[3px] border-[#d4a347] z-30" />
                <span className="pointer-events-none absolute bottom-1 right-1 w-4 h-4 border-b-[3px] border-r-[3px] border-[#d4a347] z-30" />

                {/* Layered Physical Paper Stack Depth (Underneath Page Edges) */}
                <div className="relative bg-[#9f8f70] pb-[3px] pr-[3px] pl-[1px] sm:pb-[4px] sm:pr-[4px] sm:pl-[2px] border border-[#5e513b]">
                  <div className="relative bg-[#c9ba9b] pb-[3px] pr-[3px] pl-[1px] sm:pb-[4px] sm:pr-[4px] sm:pl-[2px] border border-[#7c6d52]">
                    {/* Animated 3D Page Leaf Wrapper */}
                    <div
                      key={`leaf_${page.pageNumber}_${turnVersion}`}
                      className={`relative border-[2px] border-[#261f16] p-1.5 sm:p-5 overflow-hidden ${
                        turnVersion > 0
                          ? turnDir === 'next'
                            ? 'comic-turn-next'
                            : 'comic-turn-prev'
                          : ''
                      }`}
                      style={{
                        background:
                          'radial-gradient(circle at 50% 45%, #ede3ca 0%, #e1d3b3 68%, #ccb992 100%)',
                        boxShadow: 'inset 0 0 38px rgba(42, 28, 12, 0.25)',
                      }}
                    >
                      {/* Page-Turn Shadow Sweep Overlay */}
                      {turnVersion > 0 && (
                        <div
                          aria-hidden="true"
                          className={`pointer-events-none absolute inset-y-0 left-0 w-1/2 z-30 ${
                            turnDir === 'next' ? 'comic-shadow-next' : 'comic-shadow-prev'
                          }`}
                          style={{
                            background:
                              'linear-gradient(90deg, transparent 0%, rgba(16, 10, 4, 0.36) 50%, transparent 100%)',
                          }}
                        />
                      )}

                      {/* Center Comic Book Spine Fold Shadow on Wide Layouts */}
                      {page.layout !== 'climax-spread' && (
                        <div
                          className="pointer-events-none hidden md:block absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-8 z-10"
                          style={{
                            background:
                              'linear-gradient(90deg, transparent 0%, rgba(20,14,8,0.18) 44%, rgba(12,8,4,0.34) 50%, rgba(20,14,8,0.18) 56%, transparent 100%)',
                          }}
                        />
                      )}

                      {/* Subtle Halftone Ink Print Texture Across Paper Margin */}
                      <div
                        className="pointer-events-none absolute inset-0 opacity-[0.07]"
                        style={{
                          backgroundImage: 'radial-gradient(#1a140d 1px, transparent 1px)',
                          backgroundSize: '8px 8px',
                        }}
                      />

                      {/* Comic Page Header Strip Printed on Vellum */}
                      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-3.5 border-b-[2.5px] border-[#1f1912]/80">
                        <p className="text-xs sm:text-sm text-[#241c13] font-bold">
                          {page.subtitle}
                        </p>

                        <div className="flex items-center gap-3">
                          {page.secretNote && (
                            <button
                              type="button"
                              onClick={() => handleToggleSecretNote(page.pageNumber)}
                              className={`px-2.5 py-1 border-[1.5px] text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                                isSecretOpen
                                  ? 'bg-[#2a173d] text-[#f3e8ff] border-[#c084fc]'
                                  : 'bg-[#361c12] hover:bg-[#4d2719] text-[#fef3c7] border-[#b45309]'
                              }`}
                            >
                              {isSecretOpen ? (
                                <LockOpen className="w-3.5 h-3.5 text-[#e599f7]" />
                              ) : (
                                <ScrollText className="w-3.5 h-3.5 text-[#ffd43b]" />
                              )}
                              <span>{isSecretOpen ? 'Ẩn Mật Thư' : 'Mở Mật Thư Bí Mật'}</span>
                            </button>
                          )}

                          <div className="flex items-center gap-2 font-mono-num text-[11px] font-black text-[#493822] whitespace-nowrap">
                            <span>KỲ ÁN LANDS OF BLIGHT</span>
                            <span aria-hidden="true">·</span>
                            <span>#{String(page.pageNumber).padStart(2, '0')}</span>
                          </div>
                        </div>
                      </div>

                      {/* Optional Unsealed Secret Lore Drawer Inside Page */}
                      {page.secretNote && isSecretOpen && (
                        <div className="relative z-20 mb-3.5 bg-[#1b1224] border-[2px] border-[#c084fc] p-3 text-[#f3e8ff] shadow-[4px_4px_0_rgba(12,8,18,0.85)]">
                          <div className="font-arcade text-xs font-bold text-[#ffd43b] mb-1">
                            {page.secretNote.title}
                          </div>
                          <p className="text-xs leading-relaxed text-[#e9d5ff]">{page.secretNote.detail}</p>
                        </div>
                      )}

                      {/* Multi-Panel Inked Comic Spread */}
                      <div className="relative z-20">{renderPageGrid()}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </main>

          {/* Bottom Page Strip & Navigation Controls */}
          <footer className="relative z-20 border-t border-[#ffd43b]/20 bg-[#0b0d11]/95 px-4 sm:px-6 py-2.5">
            <div className="max-w-[1220px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2.5">
              <div className="flex items-center gap-1 overflow-x-auto max-w-full pb-1 sm:pb-0 custom-scroll">
                {INTRO_COMIC_PAGES.map((p, idx) => {
                  const active = idx === pageIdx;
                  const isMyst = Boolean(p.isMysteryPage);
                  return (
                    <button
                      key={p.pageNumber}
                      type="button"
                      onClick={() => goToPage(idx, true)}
                      disabled={finaleStage !== 'idle'}
                      title={`Trang ${p.pageNumber}: ${p.title}`}
                      className={`font-mono-num text-[11px] font-bold min-w-[26px] h-[26px] px-1 border transition-colors cursor-pointer shrink-0 ${
                        active
                          ? 'bg-[#ffd43b] text-[#101316] border-[#fff3bf]'
                          : isMyst
                          ? 'bg-[#251538] text-[#e599f7] border-[#9775fa]/55 hover:bg-[#341d4f]'
                          : idx < pageIdx
                          ? 'bg-[#1a2822] text-[#8ce99a] border-[#40c057]/40 hover:bg-[#24382f]'
                          : 'bg-[#141920] text-[#9cb0a5] border-white/15 hover:bg-[#1f2630]'
                      }`}
                    >
                      {p.pageNumber}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="hidden lg:inline-flex items-center gap-1 text-[11px] text-[#8fa699] mr-1 whitespace-nowrap">
                  <span className="tactical-kbd">←</span>
                  <span className="tactical-kbd">→</span>
                  <span>lật trang ·</span>
                  <span className="tactical-kbd">Space</span>
                  <span>tiếp</span>
                </span>

                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={pageIdx === 0 || finaleStage !== 'idle'}
                  className="combat-btn px-3.5 py-2 bg-[#1a1d24] border-white/20 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Trang trước</span>
                </button>

                {!isLastPage ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    disabled={finaleStage !== 'idle'}
                    className="combat-btn px-4 py-2 bg-gradient-to-r from-[#f59f00] to-[#ff922b] text-[#101316] text-xs font-black flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <span>Trang tiếp</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStartFinale}
                    disabled={finaleStage !== 'idle'}
                    className="play-cta px-5 py-2 font-arcade text-xs sm:text-sm font-black tracking-wide flex items-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Bước Vào Chiến Trường</span>
                  </button>
                )}
              </div>
            </div>
          </footer>
        </div>
      )}

      {/* Blinding White-Gold Flash Overlay */}
      {finaleStage !== 'idle' && (
        <div
          className="pointer-events-none fixed inset-0 z-[130]"
          style={{
            background:
              finaleStage === 'zooming'
                ? 'radial-gradient(circle at 50% 62%, rgba(255,255,255,0.92) 0%, rgba(254,240,138,0.48) 38%, rgba(255,255,255,0.08) 78%)'
                : 'radial-gradient(circle at 50% 50%, #ffffff 0%, #fef9c3 62%, #ffffff 100%)',
            opacity: finaleStage === 'zooming' ? 0.58 : finaleStage === 'flashing' ? 1 : 0,
            transition:
              finaleStage === 'zooming'
                ? 'opacity 640ms ease-in'
                : finaleStage === 'flashing'
                ? 'opacity 220ms ease-out'
                : 'opacity 640ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
      )}
    </div>
  );
};
