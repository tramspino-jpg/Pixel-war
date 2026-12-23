import React, { useEffect, useState } from 'react';
import { Clock, Flame, History, RefreshCw, Shield, Skull, Swords, Trophy, X, Zap } from 'lucide-react';
import { getBiomeById, getDifficultyById, getHeroById } from '../data/gameData';
import { fetchLeaderboardEntries, fetchUserMatchHistory } from '../firebase';
import { GameMode, LeaderboardEntry, MatchHistoryEntry } from '../types/game';

interface LeaderboardModalProps {
  open: boolean;
  onClose: () => void;
  currentUid?: string | null;
}

type LeaderboardSort = 'dps' | 'survival' | 'tower' | 'boss_rush_time';

function fmtCompact(n: number): string {
  if (!Number.isFinite(n)) return '0';
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(Math.round(n));
}

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function modeBadge(mode: GameMode): { label: string; cls: string } {
  if (mode === 'boss_rush') {
    return {
      label: 'Boss Rush',
      cls: 'bg-rose-500/25 text-rose-300 border border-rose-500/40',
    };
  }
  if (mode === 'endless_tower') {
    return {
      label: 'Tháp Vô Tận',
      cls: 'bg-fuchsia-500/25 text-fuchsia-300 border border-fuchsia-400/45',
    };
  }
  return {
    label: 'Sinh Tồn',
    cls: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35',
  };
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({ open, onClose, currentUid }) => {
  const [tab, setTab] = useState<'leaderboard' | 'history'>('leaderboard');
  const [sortBy, setSortBy] = useState<LeaderboardSort>('dps');
  const [modeFilter, setModeFilter] = useState<'all' | GameMode>('all');
  const [lbEntries, setLbEntries] = useState<LeaderboardEntry[]>([]);
  const [lbCloudOk, setLbCloudOk] = useState(true);
  const [histEntries, setHistEntries] = useState<MatchHistoryEntry[]>([]);
  const [histFromCloud, setHistFromCloud] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      if (tab === 'leaderboard') {
        const effectiveMode =
          sortBy === 'tower'
            ? 'endless_tower'
            : sortBy === 'boss_rush_time'
            ? 'boss_rush'
            : modeFilter;
        const apiSort = sortBy === 'boss_rush_time' ? 'dps' : sortBy;
        const res = await fetchLeaderboardEntries(effectiveMode, apiSort);
        const rows =
          sortBy === 'boss_rush_time'
            ? [...res.entries].sort((a, b) => {
                const aClear = a.bossKills >= 25 ? 1 : 0;
                const bClear = b.bossKills >= 25 ? 1 : 0;
                if (aClear !== bClear) return bClear - aClear;
                if (aClear && bClear) return a.elapsedSec - b.elapsedSec;
                return b.bossKills - a.bossKills || a.elapsedSec - b.elapsedSec;
              })
            : res.entries;
        setLbEntries(rows);
        setLbCloudOk(res.cloudAvailable);
      } else {
        const res = await fetchUserMatchHistory();
        const filtered =
          modeFilter === 'all' ? res.entries : res.entries.filter((item) => item.mode === modeFilter);
        setHistEntries(filtered);
        setHistFromCloud(res.fromCloud);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tab, sortBy, modeFilter]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl border border-amber-500/40 bg-[#0d1119]/95 shadow-2xl overflow-hidden text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-700/70 bg-gradient-to-r from-amber-950/60 via-slate-900/90 to-fuchsia-950/45">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-amber-400" />
            <div>
              <h2 className="text-lg font-black tracking-wide text-amber-300 leading-tight">
                BẢNG XẾP HẠNG & LỊCH SỬ
              </h2>
              <p className="text-[11px] text-slate-400">
                Top toàn cầu: Sinh tồn lâu nhất, Điểm DPS cao nhất & Leo Tháp Vô Tận
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => void loadData()}
              disabled={loading}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-slate-200 transition disabled:opacity-50"
              title="Làm mới dữ liệu"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Làm mới
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/70 border border-slate-600 text-slate-200 transition"
              title="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 border-b border-slate-800 bg-slate-900/70">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setTab('leaderboard')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                tab === 'leaderboard'
                  ? 'bg-amber-500 text-slate-950 shadow'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              Bảng Xếp Hạng
            </button>
            <button
              onClick={() => setTab('history')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                tab === 'history'
                  ? 'bg-cyan-500 text-slate-950 shadow'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              Lịch Sử Trận Đấu
            </button>
          </div>

          {/* Mode filter pills */}
          <div className="flex flex-wrap items-center gap-1">
            {([
              { id: 'all', label: 'Tất cả' },
              { id: 'survival', label: 'Sinh Tồn' },
              { id: 'boss_rush', label: 'Boss Rush' },
              { id: 'endless_tower', label: 'Tháp Vô Tận' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                onClick={() => {
                  setModeFilter(opt.id);
                  if (opt.id !== 'endless_tower' && sortBy === 'tower') {
                    setSortBy('dps');
                  }
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                  modeFilter === opt.id
                    ? opt.id === 'boss_rush'
                      ? 'bg-rose-600 text-white'
                      : opt.id === 'endless_tower'
                      ? 'bg-fuchsia-600 text-white'
                      : 'bg-emerald-600 text-white'
                    : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Ranking Category Sort Bar (Leaderboard Tab only) */}
        {tab === 'leaderboard' && (
          <div className="flex flex-wrap items-center gap-2 px-5 py-2 border-b border-slate-800/80 bg-slate-950/60">
            <span className="text-[11px] font-bold text-slate-400 mr-1">Xếp hạng theo:</span>
            {([
              { id: 'dps', label: 'Top DPS Cao Nhất', icon: Flame, activeCls: 'bg-amber-500/25 text-amber-200 border-amber-400/70' },
              { id: 'survival', label: 'Sinh Tồn Lâu Nhất', icon: Clock, activeCls: 'bg-sky-500/25 text-sky-200 border-sky-400/70' },
              { id: 'tower', label: 'Leo Tháp Cao Nhất', icon: Trophy, activeCls: 'bg-fuchsia-500/25 text-fuchsia-200 border-fuchsia-400/70' },
              { id: 'boss_rush_time', label: 'Boss Rush Nhanh Nhất', icon: Zap, activeCls: 'bg-rose-500/25 text-rose-200 border-rose-400/70' },
            ] as const).map((s) => {
              const Icon = s.icon;
              const active = sortBy === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => {
                    setSortBy(s.id);
                    if (s.id === 'tower') {
                      setModeFilter('endless_tower');
                    } else if (s.id === 'boss_rush_time') {
                      setModeFilter('boss_rush');
                    }
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer ${
                    active
                      ? s.activeCls
                      : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-600'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{s.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
          {loading ? (
            <div className="py-12 text-center text-sm text-slate-400">Đang tải dữ liệu...</div>
          ) : tab === 'leaderboard' ? (
            !lbCloudOk ? (
              <div className="py-12 text-center space-y-2">
                <Trophy className="w-10 h-10 mx-auto text-slate-600" />
                <p className="text-sm font-semibold text-slate-300">
                  Hãy đăng nhập tài khoản Google để xem và lưu điểm lên Bảng Xếp Hạng toàn cầu.
                </p>
                <p className="text-xs text-slate-500">
                  Trong khi chơi ngoại tuyến, bạn vẫn xem được kết quả tại mục Lịch Sử Trận Đấu.
                </p>
              </div>
            ) : lbEntries.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-400">
                Chưa có kỷ lục nào trong mục này. Hãy vào trận để trở thành người dẫn đầu đầu tiên!
              </div>
            ) : (
              <div className="space-y-1.5">
                {lbEntries.map((row, idx) => {
                  const hero = getHeroById(row.heroId);
                  const biome = getBiomeById(row.biomeId);
                  const diff = getDifficultyById(row.difficulty);
                  const badge = modeBadge(row.mode);
                  const isMe = !!currentUid && row.ownerUid === currentUid;
                  const rankColor =
                    idx === 0
                      ? 'text-amber-300 border-amber-400/60 bg-amber-950/35'
                      : idx === 1
                      ? 'text-slate-200 border-slate-400/50 bg-slate-800/70'
                      : idx === 2
                      ? 'text-orange-300 border-orange-500/50 bg-orange-950/30'
                      : isMe
                      ? 'text-cyan-200 border-cyan-500/50 bg-cyan-950/30'
                      : 'text-slate-300 border-slate-800 bg-slate-900/65';

                  return (
                    <div
                      key={row.id}
                      className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl border ${rankColor}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-7 text-center font-black text-base shrink-0">
                          {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-sm truncate max-w-[160px] text-white">
                              {row.displayName}
                            </span>
                            {row.titleLabel && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 border border-amber-400/45 truncate max-w-[150px]">
                                ✦ {row.titleLabel}
                              </span>
                            )}
                            {isMe && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                                Bạn
                              </span>
                            )}
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${badge.cls}`}>
                              {badge.label}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-2 flex-wrap mt-0.5">
                            <span>{hero.name}</span>
                            <span>•</span>
                            <span>{biome.name}</span>
                            <span>•</span>
                            <span className="text-slate-300">{diff.name}</span>
                            <span>•</span>
                            <span className="text-amber-300/90 truncate max-w-[160px]">{row.topWeaponLabel}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3.5 text-right shrink-0 ml-auto">
                        <div>
                          {sortBy === 'survival' ? (
                            <>
                              <div className="text-sm font-black text-sky-300 leading-tight">
                                {fmtTime(row.elapsedSec)}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                {fmtCompact(row.overallDps)} DPS
                              </div>
                            </>
                          ) : sortBy === 'tower' ? (
                            <>
                              <div className="text-sm font-black text-fuchsia-300 leading-tight">
                                Tầng {Math.max(1, row.towerFloor || 1)}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                {fmtCompact(row.overallDps)} DPS
                              </div>
                            </>
                          ) : sortBy === 'boss_rush_time' ? (
                            <>
                              <div className="text-sm font-black text-rose-300 leading-tight">
                                {row.bossKills >= 25 ? `⏱ ${fmtTime(row.elapsedSec)}` : `${row.bossKills}/25 Boss`}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                {row.bossKills >= 25 ? 'Hoàn thành 25/25' : fmtTime(row.elapsedSec)}
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="text-sm font-black text-amber-300 leading-tight">
                                {fmtCompact(row.overallDps)} DPS
                              </div>
                              <div className="text-[10px] text-slate-400">
                                Tổng {fmtCompact(row.totalDmg)}
                              </div>
                            </>
                          )}
                        </div>
                        <div className="hidden md:flex items-center gap-2.5 text-[11px] text-slate-300 border-l border-slate-700/70 pl-3">
                          {row.mode === 'endless_tower' && (
                            <span className="text-fuchsia-300 font-bold">T{Math.max(1, row.towerFloor || 1)}</span>
                          )}
                          <span className="flex items-center gap-1" title="Màn">
                            <Flame className="w-3 h-3 text-orange-400" />M{row.wave}
                          </span>
                          <span className="flex items-center gap-1" title="Thời gian">
                            <Clock className="w-3 h-3 text-sky-400" />
                            {fmtTime(row.elapsedSec)}
                          </span>
                          <span className="flex items-center gap-1" title="Hạ quái / Boss">
                            <Skull className="w-3 h-3 text-rose-400" />
                            {row.kills}/{row.bossKills}B
                          </span>
                          {row.perfectDodges > 0 && (
                            <span className="flex items-center gap-0.5 text-cyan-300" title="Né Hoàn Hảo">
                              <Zap className="w-3 h-3" />
                              {row.perfectDodges}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : histEntries.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              Chưa có trận đấu nào được lưu. Hoàn thành một ván chơi để xem thống kê tại đây!
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="text-[11px] text-slate-400 px-1 pb-1">
                Nguồn: {histFromCloud ? 'Đồng bộ Đám mây + Máy này' : 'Lưu trên máy này'} ({histEntries.length} trận gần nhất)
              </div>
              {histEntries.map((row) => {
                const hero = getHeroById(row.heroId);
                const biome = getBiomeById(row.biomeId);
                const diff = getDifficultyById(row.difficulty);
                const badge = modeBadge(row.mode);
                const dateText = new Date(row.createdAtMs).toLocaleString('vi-VN', {
                  day: '2-digit',
                  month: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                });
                return (
                  <div
                    key={row.id}
                    className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-slate-800 bg-slate-900/70"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-white flex items-center gap-1">
                          <Swords className="w-3.5 h-3.5 text-amber-400" />
                          {hero.name}
                        </span>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${badge.cls}`}>
                          {badge.label}
                        </span>
                        {row.mode === 'endless_tower' && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-fuchsia-950 text-fuchsia-200 border border-fuchsia-400/40">
                            Tầng {Math.max(1, row.towerFloor || 1)}
                          </span>
                        )}
                        <span className="text-[10px] text-slate-400">{dateText}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-2 flex-wrap mt-0.5">
                        <span>{biome.name}</span>
                        <span>•</span>
                        <span>{diff.name}</span>
                        <span>•</span>
                        <span className="text-amber-300/90 truncate max-w-[180px]">
                          Mạnh nhất: {row.topWeaponLabel}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] shrink-0 ml-auto">
                      <div className="text-right">
                        <div className="text-sm font-black text-cyan-300">{fmtCompact(row.overallDps)} DPS</div>
                        <div className="text-[10px] text-slate-400">Tổng {fmtCompact(row.totalDmg)}</div>
                      </div>
                      <div className="flex items-center gap-2 border-l border-slate-700/70 pl-2.5 text-slate-300">
                        {row.mode === 'endless_tower' && (
                          <span className="text-fuchsia-300 font-bold">T{Math.max(1, row.towerFloor || 1)}</span>
                        )}
                        <span>M{row.wave}</span>
                        <span>{fmtTime(row.elapsedSec)}</span>
                        <span className="text-rose-300">{row.kills}/{row.bossKills}B</span>
                        <span className="flex items-center gap-0.5 text-cyan-300" title="Né Hoàn Hảo">
                          <Shield className="w-3 h-3" />
                          {row.perfectDodges}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
