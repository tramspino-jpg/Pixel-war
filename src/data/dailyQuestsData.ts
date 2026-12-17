import { DailyQuestProgressState, PersistentState } from '../types/game';
import { getTodayDateKey } from './gameData';

export type DailyQuestMetric = 'runs' | 'kills' | 'bossKills' | 'gachaSpins' | 'upgrades' | 'chests';

export interface DailyQuestConfig {
  id: string;
  metric: DailyQuestMetric;
  title: string;
  desc: string;
  target: number;
  rewardCoins: number;
  rewardDiamonds: number;
  rewardGachaKeys: number;
  accentColor: string;
}

export const DAILY_QUESTS: DailyQuestConfig[] = [
  {
    id: 'dq_runs_2',
    metric: 'runs',
    title: 'Xuất Kích Chiến Trường',
    desc: 'Hoàn thành 2 trận chiến ở bất kỳ bản đồ nào.',
    target: 2,
    rewardCoins: 1500,
    rewardDiamonds: 25,
    rewardGachaKeys: 0,
    accentColor: '#74c0fc',
  },
  {
    id: 'dq_kills_250',
    metric: 'kills',
    title: 'Thợ Săn Quái Vật',
    desc: 'Tiêu diệt tổng cộng 250 quái vật trong ngày.',
    target: 250,
    rewardCoins: 2000,
    rewardDiamonds: 35,
    rewardGachaKeys: 1,
    accentColor: '#69db7c',
  },
  {
    id: 'dq_boss_3',
    metric: 'bossKills',
    title: 'Diệt Trừ Boss Hắc Ám',
    desc: 'Hạ gục 3 Boss trong các trận chiến hôm nay.',
    target: 3,
    rewardCoins: 3500,
    rewardDiamonds: 60,
    rewardGachaKeys: 2,
    accentColor: '#ff6b6b',
  },
  {
    id: 'dq_gacha_3',
    metric: 'gachaSpins',
    title: 'Vòng Quay Vận Mệnh',
    desc: 'Thực hiện 3 lượt quay Máy Gacha 3 Ô.',
    target: 3,
    rewardCoins: 1800,
    rewardDiamonds: 45,
    rewardGachaKeys: 1,
    accentColor: '#ffd43b',
  },
  {
    id: 'dq_upgrade_2',
    metric: 'upgrades',
    title: 'Cường Hóa Chiến Thần',
    desc: 'Nâng cấp hoặc Rèn trang bị / Tướng / Xe / Súng 2 lần.',
    target: 2,
    rewardCoins: 2500,
    rewardDiamonds: 40,
    rewardGachaKeys: 1,
    accentColor: '#ffa94d',
  },
  {
    id: 'dq_chest_1',
    metric: 'chests',
    title: 'Khai Mở Cổ Rương',
    desc: 'Đập mở 1 Rương Rêu cổ đại trong Sảnh hoặc trong trận.',
    target: 1,
    rewardCoins: 2200,
    rewardDiamonds: 50,
    rewardGachaKeys: 1,
    accentColor: '#da77f2',
  },
];

export function normalizeTodayDailyQuests(dq?: DailyQuestProgressState): DailyQuestProgressState {
  const today = getTodayDateKey();
  if (!dq || dq.date !== today) {
    return {
      date: today,
      progress: {},
      claimed: {},
    };
  }
  return {
    date: today,
    progress: { ...(dq.progress || {}) },
    claimed: { ...(dq.claimed || {}) },
  };
}

export function bumpDailyQuestMetric(
  state: PersistentState,
  deltas: Partial<Record<DailyQuestMetric, number>>
): DailyQuestProgressState {
  const dq = normalizeTodayDailyQuests(state.dailyQuests);
  for (const [metric, amt] of Object.entries(deltas)) {
    if (typeof amt === 'number' && Number.isFinite(amt) && amt > 0) {
      dq.progress[metric] = Math.min(999999, (dq.progress[metric] || 0) + Math.floor(amt));
    }
  }
  return dq;
}

export function getQuestProgress(dq: DailyQuestProgressState, quest: DailyQuestConfig): number {
  return Math.min(quest.target, dq.progress[quest.metric] || 0);
}

export function isQuestClaimed(dq: DailyQuestProgressState, questId: string): boolean {
  return !!dq.claimed[questId];
}

export function isQuestClaimable(dq: DailyQuestProgressState, quest: DailyQuestConfig): boolean {
  return !dq.claimed[quest.id] && getQuestProgress(dq, quest) >= quest.target;
}

export function countClaimableDailyQuests(state: PersistentState): number {
  const dq = normalizeTodayDailyQuests(state.dailyQuests);
  return DAILY_QUESTS.reduce((acc, q) => acc + (isQuestClaimable(dq, q) ? 1 : 0), 0);
}
