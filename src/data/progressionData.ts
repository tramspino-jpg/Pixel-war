import { HeroId, PersistentState } from '../types/game';

export interface TitleConfig {
  id: string;
  label: string;
  color: string;
  bgClass: string;
  borderClass: string;
  desc: string;
}

export const TITLE_CATALOG: TitleConfig[] = [
  {
    id: 'rookie_slayer',
    label: 'Tân Binh Diệt Quái',
    color: '#95f985',
    bgClass: 'bg-emerald-950/60',
    borderClass: 'border-emerald-400/50',
    desc: 'Hạ gục 50 quái vật đầu tiên.',
  },
  {
    id: 'deathland_butcher',
    label: 'Đồ Tể Vùng Đất Chết',
    color: '#ff8787',
    bgClass: 'bg-rose-950/60',
    borderClass: 'border-rose-400/50',
    desc: 'Hạ gục 1.000 quái vật.',
  },
  {
    id: 'boss_breaker',
    label: 'Vua Diệt Trùm',
    color: '#ffd43b',
    bgClass: 'bg-amber-950/60',
    borderClass: 'border-amber-400/50',
    desc: 'Đánh bại 5 Boss hùng mạnh.',
  },
  {
    id: 'immortal_wargod',
    label: 'Bất Tử Chiến Thần',
    color: '#ff4d6d',
    bgClass: 'bg-red-950/70',
    borderClass: 'border-red-400/60',
    desc: 'Đánh bại 50 Boss huyền thoại.',
  },
  {
    id: 'iron_survivor',
    label: 'Kẻ Sống Sót Sắt Thép',
    color: '#74c0fc',
    bgClass: 'bg-sky-950/60',
    borderClass: 'border-sky-400/50',
    desc: 'Sinh tồn liên tục 5 phút trong một trận.',
  },
  {
    id: 'eternal_survivor',
    label: 'Huyền Thoại Bất Diệt',
    color: '#66d9e8',
    bgClass: 'bg-cyan-950/60',
    borderClass: 'border-cyan-300/60',
    desc: 'Sinh tồn liên tục 15 phút trong một trận.',
  },
  {
    id: 'shadow_dancer',
    label: 'Vũ Công Bóng Tối',
    color: '#38bdf8',
    bgClass: 'bg-indigo-950/60',
    borderClass: 'border-sky-300/60',
    desc: 'Thực hiện 25 lần Né Hoàn Hảo phản đòn.',
  },
  {
    id: 'tower_climber',
    label: 'Kẻ Chinh Phục Tháp',
    color: '#fbbf24',
    bgClass: 'bg-amber-950/60',
    borderClass: 'border-yellow-400/60',
    desc: 'Chinh phục Tầng 5 Tháp Vô Tận.',
  },
  {
    id: 'tower_monarch',
    label: 'Quân Vương Vô Tận',
    color: '#f59e0b',
    bgClass: 'bg-orange-950/70',
    borderClass: 'border-amber-300/70',
    desc: 'Chinh phục Tầng 12 Tháp Vô Tận.',
  },
  {
    id: 'tower_god',
    label: 'Chúa Tể Đỉnh Tháp',
    color: '#e879f9',
    bgClass: 'bg-fuchsia-950/70',
    borderClass: 'border-fuchsia-300/70',
    desc: 'Chinh phục Tầng 20 Tháp Vô Tận.',
  },
  {
    id: 'gacha_noble',
    label: 'Đại Gia Vận May',
    color: '#ffe066',
    bgClass: 'bg-yellow-950/60',
    borderClass: 'border-yellow-300/60',
    desc: 'Quay Gacha tổng cộng 50 lần.',
  },
];

export function getTitleById(titleId?: string): TitleConfig | null {
  if (!titleId) return null;
  return TITLE_CATALOG.find((t) => t.id === titleId) || null;
}

export interface TowerMilestone {
  id: string;
  floor: number;
  name: string;
  rewardCoins: number;
  rewardDarkSteel: number;
  rewardDiamonds: number;
  rewardTitleId?: string;
  rewardSkinId?: string;
  rewardSkinHeroId?: HeroId;
  rewardSkinLabel?: string;
}

export const TOWER_MILESTONES: TowerMilestone[] = [
  {
    id: 'tower_m3',
    floor: 3,
    name: 'Người Vượt Cổng',
    rewardCoins: 12000,
    rewardDarkSteel: 2,
    rewardDiamonds: 40,
  },
  {
    id: 'tower_m5',
    floor: 5,
    name: 'Chiến Giáp Hắc Thiết',
    rewardCoins: 35000,
    rewardDarkSteel: 5,
    rewardDiamonds: 100,
    rewardTitleId: 'tower_climber',
    rewardSkinId: 'warrior_tower_sentinel',
    rewardSkinHeroId: 'warrior',
    rewardSkinLabel: 'Trang phục Chiến Binh: Canh Tháp Hắc Thiết',
  },
  {
    id: 'tower_m8',
    floor: 8,
    name: 'Thợ Săn Vực Cao',
    rewardCoins: 70000,
    rewardDarkSteel: 8,
    rewardDiamonds: 180,
  },
  {
    id: 'tower_m12',
    floor: 12,
    name: 'Vương Miện Tháp Vô Tận',
    rewardCoins: 150000,
    rewardDarkSteel: 14,
    rewardDiamonds: 350,
    rewardTitleId: 'tower_monarch',
    rewardSkinId: 'paladin_tower_monarch',
    rewardSkinHeroId: 'paladin',
    rewardSkinLabel: 'Trang phục Thánh Hiệp Sĩ: Quân Vương Tháp',
  },
  {
    id: 'tower_m16',
    floor: 16,
    name: 'Thánh Đồ Bầu Trời',
    rewardCoins: 280000,
    rewardDarkSteel: 20,
    rewardDiamonds: 550,
  },
  {
    id: 'tower_m20',
    floor: 20,
    name: 'Đỉnh Cao Hư Không',
    rewardCoins: 500000,
    rewardDarkSteel: 30,
    rewardDiamonds: 1000,
    rewardTitleId: 'tower_god',
    rewardSkinId: 'abyss_tower_sovereign',
    rewardSkinHeroId: 'abyss_sovereign',
    rewardSkinLabel: 'Trang phục Chúa Tể: Đỉnh Tháp Hư Không',
  },
  {
    id: 'tower_m30',
    floor: 30,
    name: 'Vĩnh Hằng Vô Cực',
    rewardCoins: 1200000,
    rewardDarkSteel: 50,
    rewardDiamonds: 2000,
  },
];

export type AchievementCategory = 'survival' | 'tower' | 'kills' | 'bosses' | 'dodge' | 'gacha';

export interface AchievementDef {
  id: string;
  category: AchievementCategory;
  title: string;
  description: string;
  target: number;
  unitLabel?: string;
  rewardCoins: number;
  rewardDiamonds: number;
  rewardGachaKeys: number;
  rewardDarkSteel?: number;
  rewardTitleId?: string;
}

export const ACHIEVEMENTS_CATALOG: AchievementDef[] = [
  // Survival Time Tiers
  {
    id: 'surv_1',
    category: 'survival',
    title: 'Bước Chân Đầu Tiên',
    description: 'Sinh tồn liên tục 2 phút trong một ván đấu',
    target: 120,
    unitLabel: 'giây',
    rewardCoins: 2500,
    rewardDiamonds: 40,
    rewardGachaKeys: 1,
  },
  {
    id: 'surv_2',
    category: 'survival',
    title: 'Kẻ Sống Sót Sắt Thép',
    description: 'Sinh tồn liên tục 5 phút trong một ván đấu',
    target: 300,
    unitLabel: 'giây',
    rewardCoins: 12000,
    rewardDiamonds: 120,
    rewardGachaKeys: 3,
    rewardTitleId: 'iron_survivor',
  },
  {
    id: 'surv_3',
    category: 'survival',
    title: 'Ý Chí Không Khuất Phục',
    description: 'Sinh tồn liên tục 10 phút trong một ván đấu',
    target: 600,
    unitLabel: 'giây',
    rewardCoins: 45000,
    rewardDiamonds: 350,
    rewardGachaKeys: 8,
    rewardDarkSteel: 4,
  },
  {
    id: 'surv_4',
    category: 'survival',
    title: 'Huyền Thoại Bất Diệt',
    description: 'Sinh tồn liên tục 15 phút trong một ván đấu',
    target: 900,
    unitLabel: 'giây',
    rewardCoins: 180000,
    rewardDiamonds: 900,
    rewardGachaKeys: 15,
    rewardDarkSteel: 10,
    rewardTitleId: 'eternal_survivor',
  },

  // Endless Tower Tiers
  {
    id: 'tower_1',
    category: 'tower',
    title: 'Người Leo Tháp',
    description: 'Đạt tới Tầng 3 trong Tháp Vô Tận',
    target: 3,
    unitLabel: 'tầng',
    rewardCoins: 8000,
    rewardDiamonds: 80,
    rewardGachaKeys: 2,
    rewardDarkSteel: 2,
  },
  {
    id: 'tower_2',
    category: 'tower',
    title: 'Kẻ Chinh Phục Tháp',
    description: 'Đạt tới Tầng 5 trong Tháp Vô Tận',
    target: 5,
    unitLabel: 'tầng',
    rewardCoins: 25000,
    rewardDiamonds: 200,
    rewardGachaKeys: 4,
    rewardDarkSteel: 4,
    rewardTitleId: 'tower_climber',
  },
  {
    id: 'tower_3',
    category: 'tower',
    title: 'Quân Vương Tháp Cao',
    description: 'Đạt tới Tầng 10 trong Tháp Vô Tận',
    target: 10,
    unitLabel: 'tầng',
    rewardCoins: 100000,
    rewardDiamonds: 500,
    rewardGachaKeys: 10,
    rewardDarkSteel: 8,
  },
  {
    id: 'tower_4',
    category: 'tower',
    title: 'Chúa Tể Đỉnh Tháp',
    description: 'Đạt tới Tầng 20 trong Tháp Vô Tận',
    target: 20,
    unitLabel: 'tầng',
    rewardCoins: 350000,
    rewardDiamonds: 1500,
    rewardGachaKeys: 25,
    rewardDarkSteel: 18,
    rewardTitleId: 'tower_god',
  },

  // Perfect Dodge Tiers
  {
    id: 'dodge_1',
    category: 'dodge',
    title: 'Phản Xạ Nhanh Nhẹn',
    description: 'Thực hiện 5 lần Né Hoàn Hảo phản đòn',
    target: 5,
    unitLabel: 'lần',
    rewardCoins: 3000,
    rewardDiamonds: 45,
    rewardGachaKeys: 1,
  },
  {
    id: 'dodge_2',
    category: 'dodge',
    title: 'Vũ Công Bóng Tối',
    description: 'Thực hiện 25 lần Né Hoàn Hảo phản đòn',
    target: 25,
    unitLabel: 'lần',
    rewardCoins: 18000,
    rewardDiamonds: 180,
    rewardGachaKeys: 4,
    rewardTitleId: 'shadow_dancer',
  },
  {
    id: 'dodge_3',
    category: 'dodge',
    title: 'Bậc Thầy Vô Ảnh',
    description: 'Thực hiện 75 lần Né Hoàn Hảo phản đòn',
    target: 75,
    unitLabel: 'lần',
    rewardCoins: 75000,
    rewardDiamonds: 480,
    rewardGachaKeys: 10,
    rewardDarkSteel: 6,
  },

  // Kills Tiers (preserve legacy IDs)
  {
    id: 'kill_1',
    category: 'kills',
    title: 'Tân Binh Diệt Quái',
    description: 'Tiêu diệt tổng cộng 50 quái vật',
    target: 50,
    rewardCoins: 1500,
    rewardDiamonds: 25,
    rewardGachaKeys: 1,
    rewardTitleId: 'rookie_slayer',
  },
  {
    id: 'kill_2',
    category: 'kills',
    title: 'Chiến Binh Săn Mồi',
    description: 'Tiêu diệt tổng cộng 250 quái vật',
    target: 250,
    rewardCoins: 8000,
    rewardDiamonds: 80,
    rewardGachaKeys: 2,
  },
  {
    id: 'kill_3',
    category: 'kills',
    title: 'Đồ Tể Vùng Đất Chết',
    description: 'Tiêu diệt tổng cộng 1.000 quái vật',
    target: 1000,
    rewardCoins: 35000,
    rewardDiamonds: 250,
    rewardGachaKeys: 5,
    rewardTitleId: 'deathland_butcher',
  },
  {
    id: 'kill_4',
    category: 'kills',
    title: 'Hủy Diệt Quân Đoàn',
    description: 'Tiêu diệt tổng cộng 5.000 quái vật',
    target: 5000,
    rewardCoins: 150000,
    rewardDiamonds: 800,
    rewardGachaKeys: 15,
  },

  // Boss Tiers (preserve legacy IDs)
  {
    id: 'boss_1',
    category: 'bosses',
    title: 'Kẻ Sát Trùm',
    description: 'Tiêu diệt thành công 1 Boss',
    target: 1,
    rewardCoins: 3000,
    rewardDiamonds: 50,
    rewardGachaKeys: 2,
  },
  {
    id: 'boss_2',
    category: 'bosses',
    title: 'Vua Diệt Trùm',
    description: 'Tiêu diệt thành công 5 Boss',
    target: 5,
    rewardCoins: 20000,
    rewardDiamonds: 200,
    rewardGachaKeys: 6,
    rewardTitleId: 'boss_breaker',
  },
  {
    id: 'boss_3',
    category: 'bosses',
    title: 'Sơn Trấn Ma Vương',
    description: 'Tiêu diệt thành công 20 Boss',
    target: 20,
    rewardCoins: 100000,
    rewardDiamonds: 600,
    rewardGachaKeys: 20,
  },
  {
    id: 'boss_4',
    category: 'bosses',
    title: 'Bất Tử Chiến Thần',
    description: 'Tiêu diệt thành công 50 Boss',
    target: 50,
    rewardCoins: 400000,
    rewardDiamonds: 2000,
    rewardGachaKeys: 50,
    rewardTitleId: 'immortal_wargod',
  },

  // Gacha Tiers (preserve legacy IDs)
  {
    id: 'gacha_1',
    category: 'gacha',
    title: 'Vận May Ban Đầu',
    description: 'Quay Gacha tổng cộng 3 lần',
    target: 3,
    rewardCoins: 2000,
    rewardDiamonds: 40,
    rewardGachaKeys: 1,
  },
  {
    id: 'gacha_2',
    category: 'gacha',
    title: 'Con Cưng Thần Linh',
    description: 'Quay Gacha tổng cộng 15 lần',
    target: 15,
    rewardCoins: 15000,
    rewardDiamonds: 150,
    rewardGachaKeys: 5,
  },
  {
    id: 'gacha_3',
    category: 'gacha',
    title: 'Đại Gia Vận May',
    description: 'Quay Gacha tổng cộng 50 lần',
    target: 50,
    rewardCoins: 80000,
    rewardDiamonds: 500,
    rewardGachaKeys: 15,
    rewardTitleId: 'gacha_noble',
  },
];

export function getAchievementProgress(state: PersistentState, cat: AchievementCategory): number {
  switch (cat) {
    case 'kills':
      return state.totalKills || state.bestKills || 0;
    case 'bosses':
      return Object.values(state.defeatedBosses || {}).reduce((a, b) => a + b, 0);
    case 'gacha':
      return state.totalGachaPulls || 0;
    case 'survival':
      return state.bestTimeSec || 0;
    case 'tower':
      return state.bestTowerFloor || 0;
    case 'dodge':
      return state.totalPerfectDodges || 0;
  }
}

export function countClaimableAchievements(state: PersistentState): number {
  const claimed = state.claimedAchievements || {};
  return ACHIEVEMENTS_CATALOG.filter(
    (ach) => !claimed[ach.id] && getAchievementProgress(state, ach.category) >= ach.target
  ).length;
}

export function countClaimableTowerMilestones(state: PersistentState): number {
  const claimed = state.claimedTowerMilestones || {};
  const best = state.bestTowerFloor || 0;
  return TOWER_MILESTONES.filter((m) => !claimed[m.id] && best >= m.floor).length;
}
