import {
  AwakenedFusionConfig,
  AwakenedWeaponId,
  BiomeConfig,
  BiomeId,
  BossArmorConfig,
  BossArmorId,
  BossSkillDef,
  BossVariant,
  DifficultyConfig,
  DifficultyId,
  ExhaustSmokeColorId,
  GearSkinConfig,
  GearSkinKind,
  GunConfig,
  GunId,
  HeroArmorPieceConfig,
  HeroArmorPieceSlot,
  HeroConfig,
  HeroId,
  HeroSkinConfig,
  HeroSkinSkillConfig,
  LevelSkillConfig,
  PersistentState,
  RiskForgeItemKind,
  RolledSkillPerk,
  ShieldConfig,
  ShieldId,
  SkinSkillEffectKind,
  SkillStarTier,
  SkillStarTierMeta,
  UnlockableGearSkill,
  VehicleArmorPlateConfig,
  VehicleArmorPlateSlot,
  VehicleAuxGunConfig,
  VehicleAuxGunId,
  VehicleConfig,
  VehicleId,
  VehicleAttachmentConfig,
  VehicleAttachmentId,
  VehicleWeaponFusion,
  WingConfig,
  PetId,
  PetConfig,
  PetFormation,
  PetUpgradeState,
  PetLoadoutState,
  HeroSavedLoadout,
  SavedLoadoutPreset,
} from '../types/game';

export const GACHA_DAILY_LIMIT = 100;
export const GACHA_DIAMOND_COST = 100;
export const GACHA_GOLD_COST = 1000;
export const GACHA_GOLD_MIN_COST = 50;
export const RISK_FORGE_COST = 100;
export const STEEL_SHARD_COST = 10000;
export const ATTACK_POTION_COST = 8000;

export function getGachaGoldCostInfo(coins: number): { percent: number; cost: number } {
  const safeCoins = Math.max(0, Math.floor(Number.isFinite(coins) ? coins : 0));
  let percent = 2.0;
  if (safeCoins >= 1_000_000) {
    percent = 1.0;
  } else if (safeCoins > 50_000) {
    const ratio = (safeCoins - 50_000) / (1_000_000 - 50_000);
    percent = Math.round((2.0 - ratio * 1.0) * 10) / 10;
  }
  const rawCost = Math.round((safeCoins * percent) / 100);
  const cost = Math.max(GACHA_GOLD_MIN_COST, rawCost);
  return { percent, cost };
}

export function getTodayDateKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const BIOMES: BiomeConfig[] = [
  {
    id: 'inferno',
    name: 'ĐỊA NGỤC',
    subtitle: 'Núi Lửa Obsidian & Nham Thạch',
    badgeColor: '#ff4d4f',
    accentColor: '#ff922b',
    bgGradient: 'linear-gradient(135deg, #2b0910 0%, #5c1610 55%, #ff6b00 100%)',
    monsterArmorName: 'Giáp Hỏa Ngục Đỏ Đen',
    monsterArmorColor: '#ff6b6b',
    specialFeatureName: 'Hồ Dung Nham & Tinh Thể Lửa',
    specialFeatureDesc: 'Mặt đất xuất hiện Hồ Dung Nham đốt cháy & Tinh Thể Lửa phát nổ quét quái + rớt thêm Xu.',
    statName: 'Ủng Cách Nhiệt',
    statWithoutPenalty: 'Chưa có: Bị sức nóng làm chậm -15% Tốc chạy & mất máu khi dẫm Dung Nham!',
    statWithBonus: 'Có chỉ số: Kháng bỏng hoàn toàn · +8%→+28% Sát Thương & +15% Tốc khi lướt lửa!',
    upgradeBaseCost: 350,
  },
  {
    id: 'ice',
    name: 'BĂNG GIÁ',
    subtitle: 'Sông Băng Bắc Cực & Cực Quang',
    badgeColor: '#339af0',
    accentColor: '#74c0fc',
    bgGradient: 'linear-gradient(135deg, #0b1d2e 0%, #143d59 55%, #4dabf7 100%)',
    monsterArmorName: 'Giáp Băng Sương Lam Ngọc',
    monsterArmorColor: '#74c0fc',
    specialFeatureName: 'Trụ Pha Lê Băng & Mặt Băng Trơn',
    specialFeatureDesc: 'Phá Trụ Pha Lê Băng để đóng băng bầy quái xung quanh; bão tuyết thổi dọc chiến trường.',
    statName: 'Đinh Bám Băng',
    statWithoutPenalty: 'Chưa có: Xe bị Trượt Băng quán tính khó lái & giá rét làm chậm -20% Tốc chạy!',
    statWithBonus: 'Có chỉ số: Triệt tiêu trơn trượt · +10%→+32% Tốc Chạy & +10% Chí Mạng trên băng!',
    upgradeBaseCost: 350,
  },
  {
    id: 'ocean',
    name: 'BIỂN KHƠI',
    subtitle: 'Đáy Đại Dương San Hô Phát Quang',
    badgeColor: '#12b886',
    accentColor: '#38d9a9',
    bgGradient: 'linear-gradient(135deg, #061826 0%, #0b3c49 55%, #20c997 100%)',
    monsterArmorName: 'Giáp Thủy Quái Ngọc Lục Bảo',
    monsterArmorColor: '#38d9a9',
    specialFeatureName: 'Xoáy Nước Đại Dương & Ngọc Trai',
    specialFeatureDesc: 'Xoáy Nước hút gom quái vào tâm; chạm Bong Bóng Ngọc Trai hồi +10% HP & tăng tốc bắn!',
    statName: 'Vây Lướt Sóng',
    statWithoutPenalty: 'Chưa có: Áp suất nước làm chậm -22% Tốc chạy & bị Dòng Hải Lưu đẩy trôi!',
    statWithBonus: 'Có chỉ số: Cưỡi sóng miễn nhiễm hải lưu · +12%→+35% Tốc & +6%→+18% Giáp Nước!',
    upgradeBaseCost: 350,
  },
  {
    id: 'desert',
    name: 'SA MẠC',
    subtitle: 'Cồn Cát Vàng & Đền Thờ Pharaon',
    badgeColor: '#f59f00',
    accentColor: '#ffd43b',
    bgGradient: 'linear-gradient(135deg, #3d240b 0%, #7a4b14 55%, #fab005 100%)',
    monsterArmorName: 'Giáp Chiến Binh Cát Hoàng Kim',
    monsterArmorColor: '#ffd43b',
    specialFeatureName: 'Gió Thổi Lùi, Cát Lún & Ốc Đảo',
    specialFeatureDesc: 'Gió Bão Sa Mạc thổi lùi bạn ra sau, Hố Cát Lún giữ chân quái & Ốc Đảo Ánh Kim hồi HP + thưởng Xu!',
    statName: 'Đi Trên Cát',
    statWithoutPenalty: 'Chưa có: Lún cát làm chậm -30% & Cơn Gió Sa Mạc thổi lùi bạn ra sau liên tục!',
    statWithBonus: 'Có chỉ số: Chống trượt cát, giảm mạnh gió thổi lùi · Miễn nhiễm Hố Cát Lún & +12%→+36% Tốc Chạy!',
    upgradeBaseCost: 350,
  },
  {
    id: 'abyss_sanctum',
    name: 'THÁNH ĐỊA HUYẾT NGỤC',
    subtitle: 'Lãnh Địa Cổ Xưa · Đất Đá & Xúc Tu Hắc Ám',
    badgeColor: '#e03131',
    accentColor: '#cc5de8',
    bgGradient: 'linear-gradient(135deg, #120618 0%, #3b0820 55%, #9c1c3b 100%)',
    monsterArmorName: 'Giáp Hư Không Huyết Thạch',
    monsterArmorColor: '#ff2a4b',
    specialFeatureName: 'Tường Đất Đá Bất Hoại & Xúc Tu Hắc Ám',
    specialFeatureDesc: 'Vùng đất sở trường của Chúa Tể Hắc Ám! Triệu hồi tường đất đá chắn đạn và xúc tu cơ thể xuyên đâm kẻ thù.',
    statName: 'Ấn Ký Vực Thẳm',
    statWithoutPenalty: 'Chưa có: Áp lực vực thẳm tăng sát thương Boss & quái súng xuất hiện dày đặc!',
    statWithBonus: 'Có chỉ số: +15%→+45% Dame Vực Thẳm, +12% Máu Tối Đa & Hồi HP liên tục!',
    upgradeBaseCost: 500,
  },
  {
    id: 'forest',
    name: 'RỪNG CÂY CỔ THỤ',
    subtitle: 'Đại Ngàn Thần Mộc & 5 Quái Rừng Độc Quyền',
    badgeColor: '#40c057',
    accentColor: '#8ce99a',
    bgGradient: 'linear-gradient(135deg, #0d2818 0%, #1b4332 55%, #40916c 100%)',
    monsterArmorName: 'Giáp Vỏ Cây & Rêu Cổ Thụ',
    monsterArmorColor: '#69db7c',
    specialFeatureName: 'Cây Cổ Thụ, Nấm Bào Tử & Đầm Rêu Hồi Phục',
    specialFeatureDesc: 'Bản đồ rừng rậm với 5 quái riêng biệt (Mộc Tinh, Yêu Tinh Rêu, Nhện Gai, Cung Thủ Vỏ Cây, Nấm Bào Tử) & Cổ Thụ Vương canh giữ!',
    statName: 'Giày Rừng Cổ Thụ',
    statWithoutPenalty: 'Chưa có: Rễ cây quấn chân giảm -15% Tốc chạy & bào tử độc làm hao HP!',
    statWithBonus: 'Có chỉ số: Miễn nhiễm rễ cây · +12%→+36% Sát Thương & Hồi HP khi gần bụi rêu!',
    upgradeBaseCost: 380,
  },
];

export function getBiomeById(id?: BiomeId): BiomeConfig {
  return BIOMES.find((b) => b.id === id) || BIOMES[0];
}

export const DIFFICULTIES: DifficultyConfig[] = [
  {
    id: 'easy',
    name: 'CỰC DỄ',
    tag: 'Cực Dễ & Thần Tài Rơi Đồ',
    color: '#51cf66',
    enemyHpMult: 0.32,
    enemyDmgMult: 0.3,
    bossHpMult: 0.35,
    bossDmgMult: 0.32,
    spawnIntervalMult: 1.55,
    bossTimerMult: 1.45,
    specialMobWeight: 0.2,
    dropLuckMult: 3.6,
    buffRarityMult: 3.5,
    healDropMult: 2.8,
    bossShrineMult: 0.15,
    desc: 'Chế độ CỰC DỄ: Quái & Boss siêu yếu, đánh nhàn nhã, tỷ lệ rớt Giáp Xe, Rương Thần & Buff Thần Thoại (5★–12★) cực kỳ cao!',
  },
  {
    id: 'normal',
    name: 'VỪA',
    tag: 'Vừa Phải & Cân Bằng',
    color: '#339af0',
    enemyHpMult: 1.0,
    enemyDmgMult: 1.0,
    bossHpMult: 1.0,
    bossDmgMult: 1.0,
    spawnIntervalMult: 1.0,
    bossTimerMult: 1.0,
    specialMobWeight: 1.0,
    dropLuckMult: 1.0,
    buffRarityMult: 1.0,
    healDropMult: 1.0,
    bossShrineMult: 1.0,
    desc: 'Chế độ VỪA PHẢI: Chuẩn mực cân bằng giữa độ trâu của quái, tần suất Boss và tỷ lệ rớt đồ, trải nghiệm mượt mà.',
  },
  {
    id: 'hard',
    name: 'KHÓ',
    tag: 'Khó Hơn Một Chút',
    color: '#ff922b',
    enemyHpMult: 1.38,
    enemyDmgMult: 1.24,
    bossHpMult: 1.45,
    bossDmgMult: 1.26,
    spawnIntervalMult: 0.86,
    bossTimerMult: 0.88,
    specialMobWeight: 1.35,
    dropLuckMult: 0.88,
    buffRarityMult: 0.82,
    healDropMult: 0.82,
    bossShrineMult: 1.35,
    desc: 'Khó hơn một chút: Quái súng & quái đặc biệt xuất hiện nhiều hơn một nhịp, Boss dai sức hơn, yêu cầu phản xạ khéo léo!',
  },
  {
    id: 'super_hard',
    name: 'SIÊU KHÓ',
    tag: 'Khó Hơn Vượt Bậc',
    color: '#ff2a4b',
    enemyHpMult: 3.35,
    enemyDmgMult: 2.15,
    bossHpMult: 3.85,
    bossDmgMult: 2.05,
    spawnIntervalMult: 0.46,
    bossTimerMult: 0.65,
    specialMobWeight: 2.85,
    dropLuckMult: 0.45,
    buffRarityMult: 0.25,
    healDropMult: 0.32,
    bossShrineMult: 2.75,
    desc: 'Khó hơn vượt bậc: Quái súng & Phù Thủy Độc vây kín màn hình, Boss trâu như núi & chiêu thức cuồng nộ, buff xịn cực hiếm!',
  },
];

export function getDifficultyById(id?: DifficultyId): DifficultyConfig {
  return DIFFICULTIES.find((d) => d.id === id) || DIFFICULTIES[1];
}

export interface HeroLuckBonus {
  dropLuckMult: number;
  buffRarityMult: number;
  gachaLuckBonus: number;
  luckPercent: number;
  tierName: string;
  color: string;
}

export function getHeroLuckBonus(heroId: HeroId, stars = 0, unlockCost?: number): HeroLuckBonus {
  const safeStars = Math.max(0, Math.min(5, Math.floor(stars)));

  let baseDrop = 1.0;
  let baseBuff = 1.0;
  let gachaBonus = 0;
  let tierName = 'Chiến Binh Cơ Bản';
  let color = '#adb5bd';

  if (heroId === 'abyss_sovereign') {
    baseDrop = 2.85;
    baseBuff = 2.75;
    gachaBonus = 0.16;
    tierName = 'Chúa Tể Tối Thượng';
    color = '#ff2a4b';
  } else if (heroId === 'celestial_god') {
    baseDrop = 2.15;
    baseBuff = 2.1;
    gachaBonus = 0.12;
    tierName = 'Thần Vương Thánh Quang';
    color = '#ffd43b';
  } else if (heroId === 'eclipse_valkyrie') {
    baseDrop = 1.95;
    baseBuff = 1.95;
    gachaBonus = 0.1;
    tierName = 'Chiến Thần Nhật Thực';
    color = '#c084fc';
  } else if (heroId === 'paladin') {
    baseDrop = 1.65;
    baseBuff = 1.6;
    gachaBonus = 0.08;
    tierName = 'Hoàng Kim Thánh Tướng';
    color = '#fab005';
  } else if (heroId === 'thief') {
    baseDrop = 1.4;
    baseBuff = 1.35;
    gachaBonus = 0.05;
    tierName = 'Bậc Thầy Săn Báu';
    color = '#da77f2';
  } else if (heroId === 'ranger') {
    baseDrop = 1.25;
    baseBuff = 1.2;
    gachaBonus = 0.03;
    tierName = 'Thống Soái Tinh Anh';
    color = '#69db7c';
  } else if (heroId === 'wizard') {
    baseDrop = 1.15;
    baseBuff = 1.15;
    gachaBonus = 0.02;
    tierName = 'Đại Pháp Sư';
    color = '#9775fa';
  }

  const perStarMult =
    heroId === 'abyss_sovereign'
      ? 0.22
      : heroId === 'eclipse_valkyrie'
      ? 0.16
      : heroId === 'celestial_god'
      ? 0.15
      : heroId === 'paladin'
      ? 0.1
      : 0.06;
  const dropLuckMult = Math.round((baseDrop + safeStars * perStarMult) * 100) / 100;
  const buffRarityMult = Math.round((baseBuff + safeStars * perStarMult) * 100) / 100;
  const totalGachaLuck = Math.min(0.24, gachaBonus + safeStars * 0.015);
  const luckPercent = Math.round((dropLuckMult - 1.0) * 100);

  return {
    dropLuckMult,
    buffRarityMult,
    gachaLuckBonus: totalGachaLuck,
    luckPercent,
    tierName,
    color,
  };
}

export const HERO_STAR_EVOLUTIONS: Array<{ star: number; title: string; detail: string }> = [
  { star: 1, title: 'Giáp Vai Hoàng Kim', detail: 'Thêm viền giáp vai phát sáng & khóa thắt lưng vàng' },
  { star: 2, title: 'Áo Choàng Chiến Tướng', detail: 'Mở khóa áo choàng hai tầng tung bay theo bước chạy' },
  { star: 3, title: 'Vương Miện & Ấn Ký', detail: 'Thêm mào chiến thần trên đầu & vòng ấn ký dưới chân' },
  { star: 4, title: 'Đôi Cánh Năng Lượng', detail: 'Mọc đôi cánh pixel vỗ nhịp tỏa ánh sáng rực rỡ' },
  { star: 5, title: 'Thần Khí Tối Thượng', detail: 'Vòng thánh quang đỉnh đầu & các tinh tú xoay quanh' },
];

export const SKILL_STAR_TIERS: Record<SkillStarTier, SkillStarTierMeta> = {
  1: {
    tier: 1,
    name: '1 SAO · CƠ BẢN',
    dmgBonusMult: 1.0,
    extraStacks: 0,
    cdrBonus: 0,
    critBonus: 0,
    aoeMult: 1.0,
    borderColor: '#868e96',
    accentColor: '#ced4da',
    bgGradient: 'linear-gradient(160deg, #27302a 0%, #1c221e 100%)',
    glowShadow: '0 0 0 1px rgba(206, 212, 218, 0.2)',
    bonusTitle: 'Hiệu lực chuẩn 1★',
    bonusDesc: 'Cộng chỉ số nền tảng + Perk ngẫu nhiên đi kèm.',
  },
  2: {
    tier: 2,
    name: '2 SAO · TINH ANH',
    dmgBonusMult: 1.18,
    extraStacks: 0,
    cdrBonus: 0.05,
    critBonus: 0.02,
    aoeMult: 1.08,
    borderColor: '#20c997',
    accentColor: '#63e6be',
    bgGradient: 'linear-gradient(160deg, #1b3830 0%, #16241f 100%)',
    glowShadow: '0 0 14px rgba(32, 201, 151, 0.25)',
    bonusTitle: 'Bonus Tinh Anh 2★',
    bonusDesc: '+18% Uy lực · -5% Hồi chiêu · +2% Chí mạng.',
  },
  3: {
    tier: 3,
    name: '3 SAO · SỬ THI',
    dmgBonusMult: 1.38,
    extraStacks: 0,
    cdrBonus: 0.09,
    critBonus: 0.04,
    aoeMult: 1.16,
    borderColor: '#339af0',
    accentColor: '#74c0fc',
    bgGradient: 'linear-gradient(160deg, #1a2f4b 0%, #141d2b 100%)',
    glowShadow: '0 0 18px rgba(51, 154, 240, 0.35)',
    bonusTitle: 'Bonus Sử Thi 3★',
    bonusDesc: '+38% Uy lực · +16% Phạm vi · Giật 3 tia sét phụ!',
  },
  4: {
    tier: 4,
    name: '4 SAO · TRUYỀN THUYẾT',
    dmgBonusMult: 1.65,
    extraStacks: 1,
    cdrBonus: 0.13,
    critBonus: 0.07,
    aoeMult: 1.28,
    borderColor: '#ae3ec9',
    accentColor: '#e599f7',
    bgGradient: 'linear-gradient(160deg, #3b1c4a 0%, #1f1329 100%)',
    glowShadow: '0 0 22px rgba(174, 62, 201, 0.45)',
    bonusTitle: 'Bonus Truyền Thuyết 4★',
    bonusDesc: '+65% Uy lực · +2 Cấp kỹ năng · Nổ sóng chấn động!',
  },
  5: {
    tier: 5,
    name: '5 SAO · THẦN THOẠI',
    dmgBonusMult: 2.05,
    extraStacks: 1,
    cdrBonus: 0.18,
    critBonus: 0.1,
    aoeMult: 1.4,
    borderColor: '#ffd43b',
    accentColor: '#fff3bf',
    bgGradient: 'linear-gradient(155deg, #4f3812 0%, #3a1f28 55%, #22172b 100%)',
    glowShadow: '0 0 28px rgba(255, 212, 59, 0.52)',
    bonusTitle: 'Uy Lực Hầm Hố 5★',
    bonusDesc: 'Mở khóa Kỹ năng 5★+ · Âm thanh hầm hố · Quét đạn quái!',
  },
  6: {
    tier: 6,
    name: '6 SAO · BÁN THẦN',
    dmgBonusMult: 2.45,
    extraStacks: 2,
    cdrBonus: 0.22,
    critBonus: 0.14,
    aoeMult: 1.55,
    borderColor: '#ff922b',
    accentColor: '#ffd8a8',
    bgGradient: 'linear-gradient(155deg, #5c2b0c 0%, #3d1810 60%, #1e1214 100%)',
    glowShadow: '0 0 32px rgba(255, 146, 43, 0.58)',
    bonusTitle: 'Chấn Động Bán Thần 6★',
    bonusDesc: '+145% Uy lực · +3 Cấp kỹ năng · Giáng sấm sét & Đạn lửa phụ!',
  },
  7: {
    tier: 7,
    name: '7 SAO · THIÊN TÔN',
    dmgBonusMult: 2.95,
    extraStacks: 2,
    cdrBonus: 0.26,
    critBonus: 0.18,
    aoeMult: 1.7,
    borderColor: '#ff4d4f',
    accentColor: '#ffa8a8',
    bgGradient: 'linear-gradient(155deg, #59111e 0%, #360f2b 60%, #170d1e 100%)',
    glowShadow: '0 0 34px rgba(255, 77, 79, 0.62)',
    bonusTitle: 'Huyết Chiến Thiên Tôn 7★',
    bonusDesc: '+195% Uy lực · Sóng âm đẩy văng quái · Hồi 25% HP!',
  },
  8: {
    tier: 8,
    name: '8 SAO · HỖN ĐỘN',
    dmgBonusMult: 3.55,
    extraStacks: 3,
    cdrBonus: 0.3,
    critBonus: 0.22,
    aoeMult: 1.88,
    borderColor: '#00f0ff',
    accentColor: '#a5f3fc',
    bgGradient: 'linear-gradient(155deg, #0d3b4d 0%, #2b124d 60%, #111322 100%)',
    glowShadow: '0 0 38px rgba(0, 240, 255, 0.65)',
    bonusTitle: 'Quang Năng Hỗn Độn 8★',
    bonusDesc: '+255% Uy lực · +4 Cấp · Bắn 8 tia Laser Hỗn Độn tức thì!',
  },
  9: {
    tier: 9,
    name: '9 SAO · HỦY DIỆT',
    dmgBonusMult: 4.3,
    extraStacks: 3,
    cdrBonus: 0.34,
    critBonus: 0.28,
    aoeMult: 2.08,
    borderColor: '#e64980',
    accentColor: '#ffdeeb',
    bgGradient: 'linear-gradient(155deg, #4d0c2d 0%, #2a0c3d 55%, #0e0a16 100%)',
    glowShadow: '0 0 42px rgba(230, 73, 128, 0.72)',
    bonusTitle: 'Hủy Diệt Tận Thế 9★',
    bonusDesc: '+330% Uy lực · Kích hoạt Bom Hạt Nhân càn quét màn hình!',
  },
  10: {
    tier: 10,
    name: '10 SAO · VÒNG KỲ BÍ',
    dmgBonusMult: 5.4,
    extraStacks: 4,
    cdrBonus: 0.4,
    critBonus: 0.35,
    aoeMult: 2.35,
    borderColor: '#ffe066',
    accentColor: '#ffffff',
    bgGradient: 'linear-gradient(150deg, #421459 0%, #6b141a 48%, #594408 100%)',
    glowShadow: '0 0 48px rgba(255, 212, 59, 0.85)',
    bonusTitle: 'VÒNG TRÒN KỲ BÍ 10★',
    bonusDesc: 'Triệu hồi Vòng Ma Trận Kỳ Bí xoay quanh bản thân + Uy lực x5.4 + Hồi 50% HP!',
  },
  11: {
    tier: 11,
    name: '11 SAO · SIÊU VIP',
    dmgBonusMult: 7.2,
    extraStacks: 5,
    cdrBonus: 0.48,
    critBonus: 0.42,
    aoeMult: 2.75,
    borderColor: '#ff1e3c',
    accentColor: '#ffd43b',
    bgGradient: 'linear-gradient(150deg, #591422 0%, #3a0e4a 50%, #171126 100%)',
    glowShadow: '0 0 54px rgba(255, 30, 60, 0.92)',
    bonusTitle: 'QUYỀN NĂNG SIÊU VIP 11★',
    bonusDesc: 'Khuếch đại Uy lực x7.2 · Xả bão đạn thần thánh · Tăng toàn diện chỉ số!',
  },
  12: {
    tier: 12,
    name: '12 SAO · TUYỆT ĐỈNH',
    dmgBonusMult: 10.0,
    extraStacks: 6,
    cdrBonus: 0.6,
    critBonus: 0.55,
    aoeMult: 3.4,
    borderColor: '#ffd43b',
    accentColor: '#ffffff',
    bgGradient: 'linear-gradient(150deg, #6b4408 0%, #5e0c28 50%, #0d0a14 100%)',
    glowShadow: '0 0 65px rgba(255, 212, 59, 1)',
    bonusTitle: 'HÀO QUANG THẦN THÁNH 12★',
    bonusDesc: 'Bất tử 50s khi kích hoạt · Uy lực x10.0 · Tự động hủy diệt mọi quái vật!',
  },
};

export const ROLLABLE_SKILL_PERKS: RolledSkillPerk[] = [
  { id: 'vital_shell', label: 'Giáp Thép & Máu', detail: '+45 Máu tối đa · +4% Giáp cứng', hpBonus: 45, armorPct: 0.04 },
  { id: 'turbo_engine', label: 'Động Cơ Tăng Áp', detail: '+14 Tốc chạy · Giảm 8% Hồi chiêu', speedBonus: 14, cdrPct: 0.08 },
  { id: 'critical_lens', label: 'Kính Ngắm Chí Tử', detail: '+8% Chí mạng · +12% Sát thương gốc', critPct: 0.08, dmgPct: 0.12 },
  { id: 'multi_barrel', label: 'Nòng Kép Tản Đạn', detail: '+1 Viên Đạn Chính · +10% Phạm vi nổ', extraBullets: 1, aoePct: 0.1 },
  { id: 'regen_core', label: 'Lõi Hồi Sinh Tức Thì', detail: 'Hồi 28% HP ngay · +25 Máu tối đa', healPct: 0.28, hpBonus: 25 },
  { id: 'magnetic_coil', label: 'Từ Trường Hút Vật Phẩm', detail: '+55 Phạm vi nhặt EXP · +8% Sát thương', pickupBonus: 55, dmgPct: 0.08 },
  { id: 'lightning_surge', label: 'Nạp Sét Phóng Điện', detail: 'Giật sét ngay lập tức + +10% Hồi chiêu', cdrPct: 0.1, instantBurst: 'lightning' },
  { id: 'shockwave_pulse', label: 'Xung Kích Chấn Động', detail: 'Đẩy văng quái quanh xe + +15% AOE', aoePct: 0.15, instantBurst: 'shockwave' },
  { id: 'spike_eruption', label: 'Trồi Gai Phá Trận', detail: 'Trồi 4 cột gai bảo vệ + +30 Máu', hpBonus: 30, instantBurst: 'spikes' },
  { id: 'divine_aegis', label: 'Tấm Khiên Thần Hộ Mệnh', detail: 'Bất tử 2.5s ngay lập tức + +5% Giáp', armorPct: 0.05, instantBurst: 'shield' },
  { id: 'overclock_barrel', label: 'Quá Tải Hỏa Lực', detail: '+18% Sát thương · +6% Chí mạng', dmgPct: 0.18, critPct: 0.06 },
  { id: 'tactical_nuke_spark', label: 'Kíp Nổ Hạt Nhân Phụ', detail: 'Thả 1 quả Bom Xung Kích + +12% AOE', aoePct: 0.12, instantBurst: 'nuke' },
];

export function rollSkillPerk(starTier: SkillStarTier): RolledSkillPerk {
  const pool =
    starTier >= 5
      ? ROLLABLE_SKILL_PERKS
      : ROLLABLE_SKILL_PERKS.filter((p) => p.instantBurst !== 'nuke');
  const base = pool[Math.floor(Math.random() * pool.length)];
  const mult = 1 + (starTier - 1) * 0.18;
  return {
    ...base,
    hpBonus: base.hpBonus ? Math.round(base.hpBonus * mult) : undefined,
    speedBonus: base.speedBonus ? Math.round(base.speedBonus * (1 + (starTier - 1) * 0.1)) : undefined,
    dmgPct: base.dmgPct ? Number((base.dmgPct * mult).toFixed(2)) : undefined,
    critPct: base.critPct ? Number((base.critPct * (1 + (starTier - 1) * 0.08)).toFixed(2)) : undefined,
    cdrPct: base.cdrPct ? Number(Math.min(0.25, base.cdrPct * (1 + (starTier - 1) * 0.08)).toFixed(2)) : undefined,
    aoePct: base.aoePct ? Number((base.aoePct * mult).toFixed(2)) : undefined,
    armorPct: base.armorPct ? Number(Math.min(0.12, base.armorPct * (1 + (starTier - 1) * 0.08)).toFixed(3)) : undefined,
    pickupBonus: base.pickupBonus ? Math.round(base.pickupBonus * mult) : undefined,
    extraBullets: base.extraBullets ? base.extraBullets + (starTier >= 8 ? 1 : 0) : undefined,
  };
}

export const DARK_SMOKE_COLORS: Array<{
  id: ExhaustSmokeColorId;
  name: string;
  color: string;
  cost: number;
}> = [
  { id: 'none', name: 'Mặc Định (Tắt Khói)', color: '#495057', cost: 0 },
  { id: 'crimson', name: 'Khói Huyết Sắc Đỏ', color: '#ff2a4b', cost: 25 },
  { id: 'abyss_purple', name: 'Khói Hư Không Tím', color: '#b15cff', cost: 35 },
  { id: 'ice_cyan', name: 'Khói Băng Lam Huyền Ảo', color: '#00f0ff', cost: 40 },
  { id: 'hell_gold', name: 'Khói Lửa Vàng Địa Ngục', color: '#ffd43b', cost: 50 },
  { id: 'toxic_green', name: 'Khói Độc Lục Bảo', color: '#51cf66', cost: 50 },
  { id: 'void_black', name: 'Khói Đen Tuyệt Đối', color: '#0b090f', cost: 65 },
  { id: 'rainbow', name: 'Khói Cầu Vồng Hắc Ám', color: '#ff66c4', cost: 120 },
];

export const DARK_COSMETIC_COSTS = {
  shadowWings: 80,
  gunShockwave: 110,
  darkAura: 95,
};

export const SKULL_TO_DARK_COIN_RATE = 15;
export const SKULLS_PER_DARK_STEEL = 9;

export const SHIELDS: ShieldConfig[] = [
  {
    id: 'wood_buckler',
    name: 'KHIÊN GỖ TÂN THỦ',
    tag: 'CẤP 1 · CƠ BẢN',
    badgeColor: '#d99b66',
    unlockCost: 0,
    upgradeBaseCost: 8000,
    armorBonus: 0.06,
    hpBonus: 45,
    reflectDmgMult: 1.0,
    reflectProjectiles: false,
    bashRadius: 120,
    primaryColor: '#8d5524',
    trimColor: '#ced4da',
    coreColor: '#ffd43b',
    desc: 'Tấm khiên gỗ bọc viền sắt chắc chắn, giúp chặn đạn và đẩy lùi quái áp sát.',
  },
  {
    id: 'iron_kite',
    name: 'KHIÊN THÉP KỴ SĨ',
    tag: 'CẤP 2 · THÉP RÈN',
    badgeColor: '#adb5bd',
    unlockCost: 22000,
    upgradeBaseCost: 14000,
    armorBonus: 0.09,
    hpBonus: 85,
    reflectDmgMult: 1.35,
    reflectProjectiles: false,
    bashRadius: 135,
    primaryColor: '#6c757d',
    trimColor: '#e9ecef',
    coreColor: '#74c0fc',
    desc: 'Khiên hình giọt nước đúc thép nguyên khối, tăng giáp và phản đạn ổn định.',
  },
  {
    id: 'steel_tower',
    name: 'ĐẠI THUẪN PHÁO ĐÀI',
    tag: 'CẤP 3 · HẠNG NẶNG',
    badgeColor: '#868e96',
    unlockCost: 48000,
    upgradeBaseCost: 21000,
    armorBonus: 0.12,
    hpBonus: 135,
    reflectDmgMult: 1.65,
    reflectProjectiles: false,
    bashRadius: 150,
    primaryColor: '#343a40',
    trimColor: '#ffd43b',
    coreColor: '#ffa94d',
    desc: 'Đại thuẫn cao ngang thân bảo vệ toàn diện trước mưa đạn của Boss.',
  },
  {
    id: 'crimson_aegis',
    name: 'KHIÊN HUYẾT CHIẾN',
    tag: 'CẤP 4 · HÚT MÁU & PHẢN ĐÒN',
    badgeColor: '#ff6b6b',
    unlockCost: 82000,
    upgradeBaseCost: 30000,
    armorBonus: 0.15,
    hpBonus: 185,
    reflectDmgMult: 2.0,
    reflectProjectiles: true,
    bashRadius: 165,
    primaryColor: '#a61e1e',
    trimColor: '#ff8787',
    coreColor: '#ffe066',
    desc: 'Khiên đỏ rực chiến ý, tự động phản lại đạn quái & phóng sóng xung kích huyết sắc.',
  },
  {
    id: 'frost_barrier',
    name: 'KHIÊN BĂNG VĨNH CỬU',
    tag: 'CẤP 5 · HÀN BĂNG PHẢN XẠ',
    badgeColor: '#74c0fc',
    unlockCost: 125000,
    upgradeBaseCost: 40000,
    armorBonus: 0.18,
    hpBonus: 240,
    reflectDmgMult: 2.35,
    reflectProjectiles: true,
    bashRadius: 175,
    primaryColor: '#1971c2',
    trimColor: '#a5f3fc',
    coreColor: '#ffffff',
    desc: 'Kết tinh từ sông băng vĩnh cửu, đóng băng & phản xạ đạn thù địch trực diện.',
  },
  {
    id: 'thunder_ward',
    name: 'KHIÊN LÔI ĐÌNH',
    tag: 'CẤP 6 · SẤM SÉT PHẢN XẠ',
    badgeColor: '#ffe066',
    unlockCost: 175000,
    upgradeBaseCost: 52000,
    armorBonus: 0.21,
    hpBonus: 310,
    reflectDmgMult: 2.75,
    reflectProjectiles: true,
    bashRadius: 190,
    primaryColor: '#2b3035',
    trimColor: '#ffd43b',
    coreColor: '#00f0ff',
    desc: 'Tích hợp cuộn cao áp Tesla phản xạ đạn thành tia sét chuỗi lôi đình hủy diệt.',
  },
  {
    id: 'dragon_scale',
    name: 'KHIÊN VẢY HỎA LONG',
    tag: 'CẤP 7 · THẦN THÚ PHẢN XẠ',
    badgeColor: '#ff922b',
    unlockCost: 240000,
    upgradeBaseCost: 68000,
    armorBonus: 0.25,
    hpBonus: 400,
    reflectDmgMult: 3.2,
    reflectProjectiles: true,
    bashRadius: 205,
    primaryColor: '#c92a2a',
    trimColor: '#ffd43b',
    coreColor: '#ff922b',
    desc: 'Rèn từ vảy Rồng Lửa cổ đại, bùng nổ phản đạn hỏa diệm thiêu rụi kẻ địch.',
  },
  {
    id: 'celestial_bulwark',
    name: 'KHIÊN THÁNH QUANG THIÊN THẦN',
    tag: 'CẤP 8 · THIÊN ĐÀNG',
    badgeColor: '#69db7c',
    unlockCost: 320000,
    upgradeBaseCost: 85000,
    armorBonus: 0.30,
    hpBonus: 520,
    reflectDmgMult: 3.8,
    reflectProjectiles: true,
    bashRadius: 220,
    primaryColor: '#1b4332',
    trimColor: '#52b788',
    coreColor: '#95f985',
    desc: 'Hào quang thiên thần phản xạ toàn bộ đạn phép & hồi phục liên tục.',
  },
  {
    id: 'void_prism',
    name: 'KHIÊN LĂNG KÍNH HƯ KHÔNG',
    tag: 'CẤP 9 · HƯ KHÔNG',
    badgeColor: '#be4bdb',
    unlockCost: 450000,
    upgradeBaseCost: 110000,
    armorBonus: 0.36,
    hpBonus: 680,
    reflectDmgMult: 4.6,
    reflectProjectiles: true,
    bashRadius: 235,
    primaryColor: '#3b0764',
    trimColor: '#a855f7',
    coreColor: '#e879f9',
    desc: 'Bẻ cong không thời gian, phản xạ đạn thù địch thành tia lăng kính hư không.',
  },
  {
    id: 'ass_dark',
    name: 'KHIÊN ASS DARK TỐI THƯỢNG',
    tag: 'CẤP 10 · VÔ ĐỐI',
    badgeColor: '#ff2a4b',
    unlockCost: 880000,
    upgradeBaseCost: 180000,
    armorBonus: 0.45,
    hpBonus: 950,
    reflectDmgMult: 6.0,
    reflectProjectiles: true,
    bashRadius: 260,
    primaryColor: '#09070d',
    trimColor: '#ff2a4b',
    coreColor: '#ffd43b',
    desc: 'Tôn vinh danh hiệu tối cao: Khiên Ass Dark phản chiếu và bẻ gãy mọi chiêu thức của Boss!',
  },
];

export const VEHICLE_ATTACHMENTS: VehicleAttachmentConfig[] = [
  {
    id: 'chainsaw',
    name: 'Máy Cưa Hắc Ám Hai Bên',
    tag: 'CẬN CHIẾN · CẮT XÉ',
    badgeColor: '#ff6b6b',
    unlockCost: 25000,
    upgradeBaseCost: 15000,
    dmgMult: 1.85,
    radius: 46,
    desc: 'Lưỡi cưa đôi xoay tít tốc độ cực cao hai bên sườn xe, cưa xé nát bất kỳ quái nào tiếp cận!',
  },
  {
    id: 'barbed_wire',
    name: 'Dây Thép Gai Phòng Ngự',
    tag: 'PHẢN ĐÒN · LÀM CHẬM',
    badgeColor: '#ced4da',
    unlockCost: 35000,
    upgradeBaseCost: 18000,
    dmgMult: 1.45,
    radius: 42,
    desc: 'Cuộn dây thép gai dày đặc bọc quanh xe làm chậm 50% quái va vào và phản lại 200% sát thương!',
  },
  {
    id: 'ram_spikes',
    name: 'Mũi Gai Thép Xung Kích',
    tag: 'TÔNG XE · ĐẨY LÙI',
    badgeColor: '#ffd43b',
    unlockCost: 48000,
    upgradeBaseCost: 22000,
    dmgMult: 2.2,
    radius: 52,
    desc: 'Bộ mũi đâm gai thép hạng nặng gắn cản trước xe, húc bay và nghiền nát hàng quái khi di chuyển!',
  },
  {
    id: 'tesla_grid',
    name: 'Lưới Điện Cao Áp Tesla',
    tag: 'SẤM SÉT · CHOÁNG',
    badgeColor: '#b197fc',
    unlockCost: 65000,
    upgradeBaseCost: 28000,
    dmgMult: 2.4,
    radius: 75,
    desc: 'Khung lưới điện cao thế bao bọc xe liên tục giật sét 6 mục tiêu áp sát và làm choáng 0.8s!',
  },
  {
    id: 'spinning_scythes',
    name: 'Tứ Lưỡi Liềm Bão Táp',
    tag: 'XOAY 360° · CHÉM ĐẠN',
    badgeColor: '#00f0ff',
    unlockCost: 88000,
    upgradeBaseCost: 36000,
    dmgMult: 2.8,
    radius: 60,
    desc: '4 lưỡi liềm tử thần xoay tròn 360 độ quanh xe nghiền nát mọi kẻ địch và cắt ngọt đạn quái áp sát!',
  },
];

export function getVehicleAttachmentById(id?: string): VehicleAttachmentConfig | null {
  if (!id) return null;
  return VEHICLE_ATTACHMENTS.find((a) => a.id === id) || null;
}

export function getAttachmentUpgradeCost(att: VehicleAttachmentConfig, lv: number): number {
  return Math.round(att.upgradeBaseCost * Math.pow(1.5, Math.max(0, lv - 1)));
}

export const BOSS_ARMORS: BossArmorConfig[] = [
  {
    id: 'demon_plate',
    name: 'CHIẾN GIÁP QUỶ VƯƠNG',
    sourceBossVariant: 'overlord',
    badgeColor: '#ff6b6b',
    armorBonus: 0.1,
    hpBonus: 180,
    speedBonus: 12,
    dmgMultBonus: 0.16,
    styleDesc: 'Giáp vai sừng quỷ & ngực khắc ấn đỏ (tự đổi màu theo nhân vật)',
    desc: 'Rơi từ Arch Demon Overlord. Bổ sung giáp ngực sừng gai hầm hố và tăng uy lực đòn đánh.',
  },
  {
    id: 'shadow_cloak',
    name: 'ÁO GIÁP ẢNH KIẾM',
    sourceBossVariant: 'shadow_blade',
    badgeColor: '#cc5de8',
    armorBonus: 0.09,
    hpBonus: 150,
    speedBonus: 28,
    dmgMultBonus: 0.22,
    styleDesc: 'Khăn choàng ảnh kiếm & cầu vai sắc nhọn theo màu tướng',
    desc: 'Rơi từ Shadow Blade General. Gia tăng tốc độ di chuyển, chí mạng và sát thương kiếm/súng.',
  },
  {
    id: 'magma_carapace',
    name: 'GIÁP NHAM THẠCH TITAN',
    sourceBossVariant: 'inferno_titan',
    badgeColor: '#ff922b',
    armorBonus: 0.14,
    hpBonus: 320,
    speedBonus: 8,
    dmgMultBonus: 0.18,
    styleDesc: 'Giáp khối nham thạch phát sáng rực lửa hòa tông nhân vật',
    desc: 'Rơi từ Inferno Titan Lord. Tăng mạnh máu tối đa & lớp vỏ kháng va chạm cực dày.',
  },
  {
    id: 'frost_aegis',
    name: 'THÁNH GIÁP HÀN BĂNG',
    sourceBossVariant: 'lich_king',
    badgeColor: '#74c0fc',
    armorBonus: 0.13,
    hpBonus: 260,
    speedBonus: 18,
    dmgMultBonus: 0.2,
    styleDesc: 'Cầu vai pha lê băng & viền giáp tinh thể theo màu tướng',
    desc: 'Rơi từ Immortal Lich King. Kết tinh pha lê hộ thể, giảm sát thương nhận vào đáng kể.',
  },
  {
    id: 'dragon_mail',
    name: 'LONG LÂN CHIẾN GIÁP',
    sourceBossVariant: 'boss_fire_dragon',
    badgeColor: '#ffd43b',
    armorBonus: 0.16,
    hpBonus: 420,
    speedBonus: 22,
    dmgMultBonus: 0.28,
    styleDesc: 'Giáp vảy rồng & cánh giáp sau lưng đồng bộ màu nhân vật',
    desc: 'Rơi từ Fire Dragon Emperor & Golden Grand Knight. Sức mạnh rồng thiêng toàn diện.',
  },
  {
    id: 'void_overlord',
    name: 'THẦN GIÁP HƯ KHÔNG TỐI THƯỢNG',
    sourceBossVariant: 'void_emperor',
    badgeColor: '#e599f7',
    armorBonus: 0.2,
    hpBonus: 580,
    speedBonus: 32,
    dmgMultBonus: 0.36,
    styleDesc: 'Hào quang giáp thần tối thượng & cầu năng lượng xoay theo màu tướng',
    desc: 'Rơi từ Void Emperor. Bộ giáp hiếm mạnh nhất tăng giáp, máu, tốc chạy và sát thương vượt trội.',
  },
];

export function getShieldById(id?: ShieldId | 'none'): ShieldConfig | null {
  if (!id || id === 'none') return null;
  return SHIELDS.find((s) => s.id === id) || null;
}

export function getBossArmorById(id?: BossArmorId): BossArmorConfig | null {
  if (!id || id === 'none') return null;
  return BOSS_ARMORS.find((a) => a.id === id) || null;
}

export function getBossArmorForBossVariant(variant?: BossVariant): Exclude<BossArmorId, 'none'> {
  switch (variant) {
    case 'shadow_blade':
    case 'blood_valkyrie':
    case 'chronos_reaper':
      return 'shadow_cloak';
    case 'inferno_titan':
    case 'flame_lord':
      return 'magma_carapace';
    case 'lich_king':
    case 'venom_hydra':
    case 'frost_emperor':
    case 'abyss_kraken':
      return 'frost_aegis';
    case 'boss_fire_dragon':
    case 'sky_fire_dragon':
    case 'boss_grand_knight':
    case 'storm_dragon':
    case 'sand_pharaoh':
    case 'fallen_celestial':
      return 'dragon_mail';
    case 'void_emperor':
    case 'demon_king':
    case 'thunder_colossus':
    case 'mech_annihilator':
    case 'iron_juggernaut':
    case 'void_leviathan':
      return 'void_overlord';
    case 'forest_ancient_king':
    case 'plague_monarch':
      return 'frost_aegis';
    case 'solar_seraph':
      return 'dragon_mail';
    case 'overlord':
    default:
      return 'demon_plate';
  }
}

export const VEHICLE_ARMOR_PLATES: VehicleArmorPlateConfig[] = [
  {
    slot: 'front',
    name: 'Giáp Húc Đầu Xe',
    shortLabel: 'ĐẦU XE',
    baseHp: 280,
    deflectChance: 0.14,
    absorbPct: 0.68,
    unlockCost: 14000,
    upgradeBaseCost: 4200,
    desc: 'Lắp trực tiếp vào mũi xe với lưỡi húc thép đa tầng. Chặn đạn trực diện, trừ sát thương và có tỷ lệ làm chệch đạn Boss!',
  },
  {
    slot: 'rear',
    name: 'Giáp Đuôi Phản Lực',
    shortLabel: 'ĐUÔI XE',
    baseHp: 240,
    deflectChance: 0.1,
    absorbPct: 0.62,
    unlockCost: 12000,
    upgradeBaseCost: 3800,
    desc: 'Bao bọc đuôi xe & ống xả bằng tấm thép chịu nhiệt, đổi màu theo loại xe đang lái.',
  },
  {
    slot: 'wheels',
    name: 'Giáp Bảo Vệ Bánh Xe',
    shortLabel: 'BÁNH XE',
    baseHp: 250,
    deflectChance: 0.11,
    absorbPct: 0.64,
    unlockCost: 13000,
    upgradeBaseCost: 4000,
    desc: 'Vành giáp bọc lốp chống nổ & đinh thép, bảo vệ bánh xe/xích xe tăng khỏi quái lao vào.',
  },
  {
    slot: 'undercarriage',
    name: 'Giáp Gầm Siêu Cứng',
    shortLabel: 'GẦM XE',
    baseHp: 260,
    deflectChance: 0.09,
    absorbPct: 0.65,
    unlockCost: 13500,
    upgradeBaseCost: 4100,
    desc: 'Tấm giáp gầm nặng gia cố khung sườn dưới, giảm mạnh sát thương từ gai đất & bẫy mặt đất.',
  },
  {
    slot: 'hull',
    name: 'Giáp Thân & Nóc Chiến Đấu',
    shortLabel: 'THÂN XE',
    baseHp: 340,
    deflectChance: 0.18,
    absorbPct: 0.74,
    unlockCost: 18000,
    upgradeBaseCost: 5200,
    desc: 'Lớp giáp trung tâm bọc sườn & nóc xe, máu giáp cao nhất và tỷ lệ làm chệch đạn Boss cao nhất!',
  },
];

export function getVehiclePlateStats(st: PersistentState, slot: VehicleArmorPlateSlot) {
  const cfg = VEHICLE_ARMOR_PLATES.find((p) => p.slot === slot) || VEHICLE_ARMOR_PLATES[0];
  const lv = st.vehicleArmorPlateLevels?.[slot] || 1;
  const maxHp = Math.round(cfg.baseHp * (1 + (lv - 1) * 0.35));
  const deflectChance = Math.min(0.32, cfg.deflectChance + (lv - 1) * 0.015);
  return { cfg, lv, maxHp, deflectChance };
}

export const HERO_ARMOR_PIECES: HeroArmorPieceConfig[] = [
  {
    slot: 'helm',
    name: 'Mũ Vương Giả Chiến Thần',
    hpBonus: 85,
    armorBonus: 0.04,
    dmgPctBonus: 0.06,
    speedBonus: 2,
    unlockCost: 9000,
    desc: 'Khắc ấn hoàng gia & mào lông tối thượng lắp ngay trên đầu, tự đổi tông màu sang trọng theo chiến binh đang chọn.',
  },
  {
    slot: 'chest',
    name: 'Giáp Ngực Lõi Tinh Tú',
    hpBonus: 145,
    armorBonus: 0.07,
    dmgPctBonus: 0.08,
    speedBonus: 0,
    unlockCost: 14000,
    desc: 'Chiến giáp đa tầng khảm viên lõi năng lượng phát sáng ở trung tâm ngực, gia tăng vượt trội Máu Tối Đa & Giáp.',
  },
  {
    slot: 'pauldrons',
    name: 'Cầu Vai Long Lân Khắc Ấn',
    hpBonus: 95,
    armorBonus: 0.05,
    dmgPctBonus: 0.1,
    speedBonus: 3,
    unlockCost: 11500,
    desc: 'Đôi cầu vai viền vàng ròng với gai năng lượng uy nghi gắn hai vai, tự động đồng bộ màu theo trang phục.',
  },
  {
    slot: 'gauntlets',
    name: 'Thiết Găng Phá Thiên',
    hpBonus: 65,
    armorBonus: 0.03,
    dmgPctBonus: 0.14,
    speedBonus: 4,
    unlockCost: 10500,
    desc: 'Hộ uyển hợp kim khảm ấn chú cường hóa nắm đấm, gia tăng mạnh sát thương vũ khí & uy lực cận chiến.',
  },
  {
    slot: 'greaves',
    name: 'Chiến Hài Lướt Sấm',
    hpBonus: 90,
    armorBonus: 0.04,
    dmgPctBonus: 0.05,
    speedBonus: 16,
    unlockCost: 10000,
    desc: 'Giáp ống chân bọc lõi tinh thể ánh sáng bảo vệ toàn thân và bứt tốc độ di chuyển mượt mà trên mọi địa hình.',
  },
];

export function getHeroArmorPiecesBonus(st: PersistentState) {
  let hpBonus = 0;
  let armorBonus = 0;
  let dmgPctBonus = 0;
  let speedBonus = 0;
  const equipped = st.equippedHeroArmorPieces || {};
  for (const piece of HERO_ARMOR_PIECES) {
    if (st.unlockedHeroArmorPieces?.[piece.slot] && equipped[piece.slot]) {
      hpBonus += piece.hpBonus;
      armorBonus += piece.armorBonus;
      dmgPctBonus += piece.dmgPctBonus;
      speedBonus += piece.speedBonus;
    }
  }
  return { hpBonus, armorBonus, dmgPctBonus, speedBonus };
}

export const BOSS_SKILL_POOLS: Record<
  BossVariant,
  {
    name: string;
    title: string;
    isFlying: boolean;
    canPortal: boolean;
    accentColor: string;
    secondaryColor: string;
    skills: BossSkillDef[];
  }
> = {
  overlord: {
    name: 'ĐẠI QUỶ VƯƠNG',
    title: 'Bạo Chúa Vực Sâu',
    isFlying: false,
    canPortal: true,
    accentColor: '#ff2a4b',
    secondaryColor: '#9c36b5',
    skills: [
      { id: 'ov_1', name: 'Liên Hoàn Cầu Máu', pattern: 'default_salvo', dmgMult: 1.0, desc: 'Bắn chùm cầu năng lượng huyết ma.' },
      { id: 'ov_2', name: 'Địa Ngục Chông Gai', pattern: 'boss_spike_cross', dmgMult: 1.15, desc: 'Triệu hồi chông gai chữ thập từ lòng đất.' },
      { id: 'ov_3', name: 'Sóng Âm Phá Giáp', pattern: 'sonic_knockback', dmgMult: 1.05, desc: 'Gầm rú sóng xung kích hất văng xe.' },
      { id: 'ov_4', name: '12 Tia Hủy Diệt', pattern: 'laser_12', dmgMult: 1.2, desc: 'Phóng 12 tia năng lượng quét 360°.' },
      { id: 'ov_5', name: 'Mưa Bom Hắc Ám', pattern: 'chain_bombs', dmgMult: 1.15, desc: 'Đặt chuỗi bom nổ liên hoàn dưới bánh xe.' },
      { id: 'ov_6', name: 'Hộ Thuẫn Lục Giác', pattern: 'boss_shield', dmgMult: 0.9, desc: 'Dựng khiên bất khả xâm phạm ngắn hạn.' },
      { id: 'ov_7', name: 'Lao Húc Cuồng Nộ', pattern: 'boss_dash', dmgMult: 1.25, desc: 'Lao tốc độ cao húc trực diện.' },
      { id: 'ov_8', name: 'Vòng Hồi Phục Ma Vương', pattern: 'boss_heal_ring', dmgMult: 0.95, desc: 'Tạo ấn ký hồi máu cho bản thân.' },
      { id: 'ov_9', name: 'Hố Đen Hút Hồn', pattern: 'boss_black_hole', dmgMult: 1.2, desc: 'Tạo hố đen hút xe vào tâm nổ.' },
      { id: 'ov_10', name: 'Triệu Hồi Cổng Không Gian', pattern: 'boss_5_portals', dmgMult: 1.3, desc: 'Mở 5 cổng dị giới gọi thêm Boss viện binh!' },
    ],
  },
  shadow_blade: {
    name: 'HẮC KIẾM TƯỚNG',
    title: 'Kiếm Sĩ Bóng Đêm',
    isFlying: false,
    canPortal: false,
    accentColor: '#be4bdb',
    secondaryColor: '#3bc9db',
    skills: [
      { id: 'sb_1', name: 'Bão Phi Tiêu Đoạt Mệnh', pattern: 'boss_shuriken_storm', dmgMult: 1.05, desc: 'Vung hàng chục phi tiêu xoáy.' },
      { id: 'sb_2', name: 'Kiếm Khí Ngũ Giác', pattern: 'boss_blade_pentagram', dmgMult: 1.2, desc: 'Vẽ ngũ giác kiếm khí cắt ngang.' },
      { id: 'sb_3', name: 'Ảnh Phân Thân Bóng Tối', pattern: 'boss_void_clones', dmgMult: 1.15, desc: 'Phân thân phóng đạn từ nhiều góc.' },
      { id: 'sb_4', name: 'Bão Kiếm Quét Sạch', pattern: 'blade_tempest', dmgMult: 1.25, desc: 'Tạo cơn bão đao kiếm xoay tròn.' },
      { id: 'sb_5', name: 'Quạt Dao Tử Thần', pattern: 'boss_fan_of_knives', dmgMult: 1.0, desc: 'Phóng dao găm hình quạt tốc độ cao.' },
      { id: 'sb_6', name: 'Đột Kích Ám Sát', pattern: 'boss_dash', dmgMult: 1.3, desc: 'Lướt xuyên chiến trường chém chí mạng.' },
      { id: 'sb_7', name: 'Lưới Laser Chữ Thập', pattern: 'boss_cross_laser_grid', dmgMult: 1.15, desc: 'Cắt chiến trường bằng lưới tia chéo.' },
      { id: 'sb_8', name: 'Xuyên Ảnh Liên Xạ', pattern: 'boss_mirror_barrage', dmgMult: 1.1, desc: 'Phản chiếu đạn kiếm từ hai hướng.' },
      { id: 'sb_9', name: 'Khiên Bóng Ảnh', pattern: 'boss_shield', dmgMult: 0.85, desc: 'Bật màn chắn bóng đêm né sát thương.' },
      { id: 'sb_10', name: 'Huyệt Mộ Thập Tự', pattern: 'boss_blood_pentagram', dmgMult: 1.25, desc: 'Triệu hồi trận đồ huyết kiếm.' },
    ],
  },
  inferno_titan: {
    name: 'CHÚA TỂ HỎA NGỤC',
    title: 'Người Khổng Lồ Dung Nham',
    isFlying: false,
    canPortal: false,
    accentColor: '#ff6b00',
    secondaryColor: '#ffd43b',
    skills: [
      { id: 'it_1', name: 'Bức Tường Lửa Ngục', pattern: 'boss_fire_wall', dmgMult: 1.1, desc: 'Dựng hàng rào lửa thiêu đốt.' },
      { id: 'it_2', name: 'Mưa Thiên Thạch 12 Tầng', pattern: 'boss_meteor_barrage_12', dmgMult: 1.25, desc: 'Giáng 12 thiên thạch nổ rực trời.' },
      { id: 'it_3', name: 'Sóng Dung Nham Phun Trào', pattern: 'flame_stream', dmgMult: 1.05, desc: 'Phun dòng lửa liên tục về phía mục tiêu.' },
      { id: 'it_4', name: 'Động Đất Nứt Vỡ', pattern: 'boss_earthquake', dmgMult: 1.2, desc: 'Dậm nát mặt đất tạo chấn động.' },
      { id: 'it_5', name: 'Bùng Nổ Mặt Trời', pattern: 'boss_solar_flare', dmgMult: 1.25, desc: 'Tỏa vầng hào quang lửa cực đại.' },
      { id: 'it_6', name: 'Búa Xoay Dung Nham', pattern: 'boss_orbit_hammers', dmgMult: 1.1, desc: 'Ném búa lửa xoay quanh chiến trường.' },
      { id: 'it_7', name: 'Lao Húc Nham Thạch', pattern: 'boss_dash', dmgMult: 1.2, desc: 'Húc tới kèm vệt lửa nóng chảy.' },
      { id: 'it_8', name: 'Mưa Sao Băng Hủy Diệt', pattern: 'boss_meteor_rain', dmgMult: 1.15, desc: 'Rải mưa cầu lửa diện rộng.' },
      { id: 'it_9', name: 'Chùm Bom Nhiệt Hạch', pattern: 'boss_bomb_cluster', dmgMult: 1.2, desc: 'Quăng chùm bom phát nổ nhiều mảnh.' },
      { id: 'it_10', name: 'Giáp Nham Thạch', pattern: 'boss_shield', dmgMult: 0.9, desc: 'Bao phủ lớp vỏ magma cứng rắn.' },
    ],
  },
  void_emperor: {
    name: 'HOÀNG ĐẾ BÓNG TỐI',
    title: 'Đế Vương Không Gian',
    isFlying: true,
    canPortal: true,
    accentColor: '#9c36b5',
    secondaryColor: '#00f0ff',
    skills: [
      { id: 've_1', name: 'Tia Mắt Vực Thẳm', pattern: 'boss_abyss_eyebeam', dmgMult: 1.2, desc: 'Bắn tia laser tử thần quét ngang.' },
      { id: 've_2', name: 'Hố Đen Trọng Lực', pattern: 'boss_black_hole', dmgMult: 1.15, desc: 'Hút mọi thứ vào tâm xoáy không gian.' },
      { id: 've_3', name: 'Nghiền Nát Trọng Lực', pattern: 'boss_gravity_crush', dmgMult: 1.25, desc: 'Ép trọng lực cực đại gây choáng.' },
      { id: 've_4', name: 'Vòng Xoáy Thập Tinh', pattern: 'boss_10_star_apocalypse', dmgMult: 1.3, desc: 'Phóng đạn xoắn ốc tận thế.' },
      { id: 've_5', name: '10 Tia Sáng Hư Không', pattern: 'boss_10_light_rays', dmgMult: 1.15, desc: 'Phóng 10 tia laser xuyên phá.' },
      { id: 've_6', name: 'Cổng Viện Binh Hắc Ám', pattern: 'boss_5_portals', dmgMult: 1.2, desc: 'Mở vết nứt không gian triệu hồi đệ.' },
      { id: 've_7', name: 'Bắn Tỏa Siêu Cấp', pattern: 'boss_hyper_spread', dmgMult: 1.1, desc: 'Mưa đạn năng lượng tỏa 360°.' },
      { id: 've_8', name: 'Sà Xuống Từ Không Trung', pattern: 'boss_aerial_dive_slam', dmgMult: 1.25, desc: 'Bay cao rồi lao xuống oanh tạc.' },
      { id: 've_9', name: 'Nổ Hạt Nhân Plasma', pattern: 'boss_plasma_nova', dmgMult: 1.2, desc: 'Tạo sóng xung kích plasma tím.' },
      { id: 've_10', name: 'Khiên Không Gian', pattern: 'boss_shield', dmgMult: 0.9, desc: 'Bẻ cong không gian chặn mọi đòn.' },
    ],
  },
  lich_king: {
    name: 'VUA PHÁP SƯ BẤT TỬ',
    title: 'Chúa Tể Tử Linh & Băng',
    isFlying: true,
    canPortal: false,
    accentColor: '#74c0fc',
    secondaryColor: '#b197fc',
    skills: [
      { id: 'lk_1', name: 'Bão Tuyết Tử Thần', pattern: 'boss_frost_blizzard', dmgMult: 1.15, desc: 'Gọi bão tuyết đóng băng người chơi.' },
      { id: 'lk_2', name: 'Triệu Hồi Binh Đoàn Xác Sống', pattern: 'boss_necromancer_horde', dmgMult: 1.05, desc: 'Gọi bầy xác sống & pháp sư.' },
      { id: 'lk_3', name: 'Đầu Lâu Truy Đuổi', pattern: 'boss_homing_skulls', dmgMult: 1.15, desc: 'Phóng bầy đầu lâu tự tìm mục tiêu.' },
      { id: 'lk_4', name: 'Lồng Giam Sét Lạnh', pattern: 'boss_thunder_prison', dmgMult: 1.2, desc: 'Nhốt mục tiêu trong vòng sét.' },
      { id: 'lk_5', name: 'Bùng Nổ Băng Giá', pattern: 'boss_frost_nova', dmgMult: 1.1, desc: 'Phóng vòng mảnh băng 360°.' },
      { id: 'lk_6', name: 'Tia Chết Chóc Xoay Tròn', pattern: 'boss_death_laser', dmgMult: 1.25, desc: 'Quét tia tử quang quanh trục.' },
      { id: 'lk_7', name: 'Hồi Phục Linh Hồn', pattern: 'boss_heal_ring', dmgMult: 0.9, desc: 'Hấp thụ linh hồn để hồi HP.' },
      { id: 'lk_8', name: 'Cơn Cuồng Loạn Đầu Lâu', pattern: 'boss_skull_frenzy', dmgMult: 1.2, desc: 'Xả hàng loạt sọ ma phát nổ.' },
      { id: 'lk_9', name: 'Sét Trời Phán Xét', pattern: 'sky_lightning', dmgMult: 1.15, desc: 'Gọi sấm sét giáng liên hoàn.' },
      { id: 'lk_10', name: 'Ngục Băng Bất Hoại', pattern: 'boss_iron_cage', dmgMult: 1.2, desc: 'Vây hãm bằng cọc sắt & băng.' },
    ],
  },
  venom_hydra: {
    name: 'MÃNG XÀ CHÚA ĐỘC DƯỢC',
    title: 'Quái Thú Độc Tố 9 Đầu',
    isFlying: false,
    canPortal: false,
    accentColor: '#51cf66',
    secondaryColor: '#94d82d',
    skills: [
      { id: 'vh_1', name: 'Đầm Lầy Axit Chết Người', pattern: 'boss_acid_swamp', dmgMult: 1.15, desc: 'Phủ kín mặt đất bằng hồ axit độc.' },
      { id: 'vh_2', name: 'Mưa Độc Mãng Xà', pattern: 'venom_hydra', dmgMult: 1.2, desc: 'Phun nọc độc 9 hướng kèm làm chậm.' },
      { id: 'vh_3', name: 'Hiến Tế Huyết Độc', pattern: 'boss_blood_sacrifice', dmgMult: 1.1, desc: 'Tăng sát thương & bắn sóng độc.' },
      { id: 'vh_4', name: 'Chùm Bom Độc Dược', pattern: 'boss_bomb_cluster', dmgMult: 1.15, desc: 'Ném bọc nọc phát nổ.' },
      { id: 'vh_5', name: 'Hồ Hồi Sinh Xà Vương', pattern: 'boss_heal_ring', dmgMult: 0.9, desc: 'Tái tạo vảy độc hồi phục máu.' },
      { id: 'vh_6', name: 'Lao Phóng Đớp Mồi', pattern: 'boss_dash', dmgMult: 1.2, desc: 'Trườn lao cực nhanh cắn xé.' },
      { id: 'vh_7', name: 'Xoáy Độc Đỏ Tím', pattern: 'boss_crimson_vortex', dmgMult: 1.15, desc: 'Phóng xoáy cầu độc xoay tròn.' },
      { id: 'vh_8', name: 'Chông Độc Gai Sắt', pattern: 'boss_spike_cross', dmgMult: 1.1, desc: 'Đẩy hàng chông độc xuyên đất.' },
      { id: 'vh_9', name: 'Chuỗi Bom Axit', pattern: 'chain_bombs', dmgMult: 1.15, desc: 'Nổ liên tiếp tạo vệt độc.' },
      { id: 'vh_10', name: 'Vảy Rắn Bất Hoại', pattern: 'boss_shield', dmgMult: 0.9, desc: 'Dựng lá chắn vảy rắn phản đòn.' },
    ],
  },
  boss_fire_dragon: {
    name: 'HỎA LONG ĐẠI ĐẾ',
    title: 'Long Vương Lửa Thiêng',
    isFlying: true,
    canPortal: false,
    accentColor: '#ff4d4f',
    secondaryColor: '#ffd43b',
    skills: [
      { id: 'fd_1', name: 'Hơi Thở Long Vương', pattern: 'boss_fire_dragon_breath', dmgMult: 1.25, desc: 'Phun ngọn lửa rồng quét hình nón.' },
      { id: 'fd_2', name: 'Bão Thiên Thạch Rồng', pattern: 'boss_fire_dragon_meteor_swarm', dmgMult: 1.2, desc: 'Triệu hồi mưa sao băng lửa.' },
      { id: 'fd_3', name: 'Cuồng Phong Cánh Rồng', pattern: 'boss_fire_dragon_wing_gust', dmgMult: 1.1, desc: 'Đập cánh tạo gió bão đẩy lùi.' },
      { id: 'fd_4', name: 'Quét Lửa Tận Thế', pattern: 'boss_dragon_inferno_sweep', dmgMult: 1.25, desc: 'Bay lượn phun cột lửa ngang màn hình.' },
      { id: 'fd_5', name: 'Long Tức Bầu Trời', pattern: 'boss_aerial_dive_slam', dmgMult: 1.3, desc: 'Lao từ trên không đập tan mặt đất.' },
      { id: 'fd_6', name: 'Triệu Hồi Rồng Con Lửa', pattern: 'boss_hellfire_dragon', dmgMult: 1.2, desc: 'Phóng linh hồn hỏa long truy đuổi.' },
      { id: 'fd_7', name: 'Tường Lửa Địa Ngục', pattern: 'boss_fire_wall', dmgMult: 1.15, desc: 'Bao vây bằng biển lửa.' },
      { id: 'fd_8', name: 'Vầng Hào Quang Mặt Trời', pattern: 'boss_solar_flare', dmgMult: 1.2, desc: 'Bùng nổ cầu lửa 360°.' },
      { id: 'fd_9', name: 'Giáp Vảy Rồng Vàng', pattern: 'boss_shield', dmgMult: 0.9, desc: 'Bật hộ thuẫn vảy rồng.' },
      { id: 'fd_10', name: 'Ngày Tận Thế Rơi', pattern: 'boss_apocalypse_skyfall', dmgMult: 1.3, desc: 'Mưa thiên thạch hủy diệt toàn vùng.' },
    ],
  },
  sky_fire_dragon: {
    name: 'THIÊN HỎA CỰ LONG',
    title: 'Thần Rồng Bầu Trời',
    isFlying: true,
    canPortal: true,
    accentColor: '#ff922b',
    secondaryColor: '#ffe066',
    skills: [
      { id: 'sfd_1', name: 'Thiên Hỏa Long Tức', pattern: 'boss_fire_dragon_breath', dmgMult: 1.3, desc: 'Phun hơi thở lửa vàng siêu nóng.' },
      { id: 'sfd_2', name: 'Phi Thiên Quét Lửa', pattern: 'boss_dragon_inferno_sweep', dmgMult: 1.3, desc: 'Lượn vòng quanh mục tiêu phun lửa.' },
      { id: 'sfd_3', name: 'Bão Thiên Thạch Hoàng Kim', pattern: 'boss_fire_dragon_meteor_swarm', dmgMult: 1.25, desc: 'Ném hàng loạt thiên thạch.' },
      { id: 'sfd_4', name: 'Sải Cánh Phá Không', pattern: 'boss_fire_dragon_wing_gust', dmgMult: 1.15, desc: 'Sóng gió lửa thổi bay xe.' },
      { id: 'sfd_5', name: 'Cú Bổ Nhào Thần Long', pattern: 'boss_aerial_dive_slam', dmgMult: 1.35, desc: 'Đột kích từ độ cao tối đa.' },
      { id: 'sfd_6', name: '12 Tia Quang Hỏa', pattern: 'laser_12', dmgMult: 1.2, desc: 'Bắn 12 tia nhiệt hạch.' },
      { id: 'sfd_7', name: 'Lồng Đạn Thần Long', pattern: 'boss_hyper_spread', dmgMult: 1.15, desc: 'Xả mưa cầu lửa dày đặc.' },
      { id: 'sfd_8', name: 'Cộng Hưởng Sét Lửa', pattern: 'boss_chain_lightning', dmgMult: 1.2, desc: 'Phóng sét nhiệt hạch giật lan.' },
      { id: 'sfd_9', name: 'Thánh Hộ Thuẫn Rồng', pattern: 'boss_shield', dmgMult: 0.9, desc: 'Tạo khiên năng lượng rồng.' },
      { id: 'sfd_10', name: 'Thiên Phạt Giáng Lâm', pattern: 'boss_apocalypse_skyfall', dmgMult: 1.35, desc: 'Trút bão lửa toàn chiến trường.' },
    ],
  },
  boss_grand_knight: {
    name: 'ĐẠI THÁNH KỴ SĨ HOÀNG KIM',
    title: 'Thủ Lĩnh Thánh Chiến',
    isFlying: false,
    canPortal: false,
    accentColor: '#ffd43b',
    secondaryColor: '#ffffff',
    skills: [
      { id: 'gk_1', name: '10 Tia Thánh Quang', pattern: 'boss_10_light_rays', dmgMult: 1.2, desc: 'Phóng 10 tia ánh sáng thánh phạt.' },
      { id: 'gk_2', name: 'Búa Thần Xoay Vòng', pattern: 'boss_orbit_hammers', dmgMult: 1.15, desc: 'Quăng búa vàng bay quanh.' },
      { id: 'gk_3', name: 'Ngục Sắt Thập Tự', pattern: 'boss_iron_cage', dmgMult: 1.2, desc: 'Vây chặt xe bằng trụ thép.' },
      { id: 'gk_4', name: 'Xung Phong Thánh Kỵ', pattern: 'boss_dash', dmgMult: 1.25, desc: 'Lao thẳng húc tung đội hình.' },
      { id: 'gk_5', name: 'Vòng Thánh Hồi Phục', pattern: 'boss_heal_ring', dmgMult: 0.95, desc: 'Hồi máu dưới ánh sáng thánh.' },
      { id: 'gk_6', name: 'Khiên Hoàng Kim Tuyệt Đối', pattern: 'boss_shield', dmgMult: 0.9, desc: 'Dựng khiên vàng chắn mọi đòn.' },
      { id: 'gk_7', name: 'Địa Chấn Trọng Chùy', pattern: 'boss_earthquake', dmgMult: 1.2, desc: 'Nện búa rung chuyển mặt đất.' },
      { id: 'gk_8', name: 'Lưới Kiếm Hoàng Đạo', pattern: 'boss_cross_laser_grid', dmgMult: 1.2, desc: 'Cắt chiến trường bằng lưới thánh.' },
      { id: 'gk_9', name: 'Sét Phán Quyết', pattern: 'sky_lightning', dmgMult: 1.15, desc: 'Gọi sét vàng đánh thẳng xuống.' },
      { id: 'gk_10', name: 'Bão Kiếm Thánh Chiến', pattern: 'blade_tempest', dmgMult: 1.25, desc: 'Xoáy kiếm hoàng kim 360°.' },
    ],
  },
  demon_king: {
    name: 'QUỶ VƯƠNG ĐỊA NGỤC',
    title: 'Đấng Tối Cao Hắc Ám',
    isFlying: true,
    canPortal: true,
    accentColor: '#ff1e3c',
    secondaryColor: '#7209b7',
    skills: [
      { id: 'dk_1', name: 'Ảnh Bộ Huyết Đạn', pattern: 'boss_demon_king_shadow_dash_barrage', dmgMult: 1.3, desc: 'Lướt ảnh liên hoàn xả mưa đạn.' },
      { id: 'dk_2', name: 'Trụ Lửa Địa Ngục', pattern: 'boss_demon_king_hell_pillars', dmgMult: 1.25, desc: 'Đánh sập 8 cột hỏa ngục.' },
      { id: 'dk_3', name: 'Lưỡi Hái Vực Thẳm', pattern: 'boss_demon_king_abyss_scythes', dmgMult: 1.3, desc: 'Phóng lưỡi hái tử thần xoay.' },
      { id: 'dk_4', name: 'Thập Tự Đại Thảm Họa', pattern: 'boss_demon_king_cataclysm_cross', dmgMult: 1.35, desc: 'Quét chữ thập hủy diệt cực đại.' },
      { id: 'dk_5', name: '5 Cổng Địa Ngục', pattern: 'boss_5_portals', dmgMult: 1.35, desc: 'Mở 5 cổng triệu hồi quân đoàn Boss.' },
      { id: 'dk_6', name: 'Mắt Quỷ Laser', pattern: 'boss_abyss_eyebeam', dmgMult: 1.25, desc: 'Chiếu tia mắt đỏ hủy diệt.' },
      { id: 'dk_7', name: 'Thập Tinh Tận Thế', pattern: 'boss_10_star_apocalypse', dmgMult: 1.35, desc: 'Xoáy đạn 10 sao hủy diệt.' },
      { id: 'dk_8', name: 'Ngũ Giác Huyết Tế', pattern: 'boss_blood_pentagram', dmgMult: 1.25, desc: 'Triệu hồi ấn ký máu nổ tung.' },
      { id: 'dk_9', name: 'Cú Bổ Nhào Quỷ Vương', pattern: 'boss_aerial_dive_slam', dmgMult: 1.35, desc: 'Bay vút lên và giáng xuống hủy diệt.' },
      { id: 'dk_10', name: 'Bất Tử Hộ Thuẫn', pattern: 'boss_shield', dmgMult: 0.95, desc: 'Khiên hắc ám bảo vệ tuyệt đối.' },
    ],
  },
  // ==================== 10 BRAND NEW BOSSES ====================
  frost_emperor: {
    name: 'BĂNG ĐẾ VĨNH CỬU',
    title: 'Hoàng Đế Tuyết Lạnh (Bay)',
    isFlying: true,
    canPortal: true,
    accentColor: '#74c0fc',
    secondaryColor: '#e7f5ff',
    skills: [
      { id: 'fe_1', name: 'Bão Tuyết Đóng Băng', pattern: 'boss_frost_blizzard', dmgMult: 1.2, desc: 'Phủ băng tuyết làm cóng người chơi.' },
      { id: 'fe_2', name: 'Bùng Nổ Mảnh Băng', pattern: 'boss_frost_nova', dmgMult: 1.15, desc: 'Bắn hàng chục mảnh băng sắc bén.' },
      { id: 'fe_3', name: 'Nhà Tù Pha Lê Băng', pattern: 'boss_iron_cage', dmgMult: 1.2, desc: 'Dựng cọc băng bao vây mục tiêu.' },
      { id: 'fe_4', name: 'Tia Quang Băng Vĩnh Cửu', pattern: 'boss_10_light_rays', dmgMult: 1.25, desc: 'Phóng 10 tia sáng lạnh buốt.' },
      { id: 'fe_5', name: 'Lao Xuyên Bão Tuyết', pattern: 'boss_aerial_dive_slam', dmgMult: 1.25, desc: 'Bay lượn rồi bổ nhào tạo sóng băng.' },
      { id: 'fe_6', name: 'Mưa Đá Băng 12 Tầng', pattern: 'boss_meteor_barrage_12', dmgMult: 1.2, desc: 'Giáng tảng băng khổng lồ xuống.' },
      { id: 'fe_7', name: 'Lưới Lazer Bắc Cực', pattern: 'boss_cross_laser_grid', dmgMult: 1.15, desc: 'Quét tia cực quang cắt ngang.' },
      { id: 'fe_8', name: 'Khiên Pha Lê Bất Hoại', pattern: 'boss_shield', dmgMult: 0.9, desc: 'Bao bọc bằng giáp băng vĩnh cửu.' },
      { id: 'fe_9', name: 'Hồi Sinh Băng Tâm', pattern: 'boss_heal_ring', dmgMult: 0.95, desc: 'Hấp thu hơi lạnh để hồi máu.' },
      { id: 'fe_10', name: 'Cổng Băng Giới', pattern: 'boss_5_portals', dmgMult: 1.25, desc: 'Mở cổng dị giới gọi quái băng.' },
    ],
  },
  flame_lord: {
    name: 'CHÚA TỂ LỬA ĐỎ',
    title: 'Vua Dung Nham Bất Diệt',
    isFlying: false,
    canPortal: true,
    accentColor: '#ff5722',
    secondaryColor: '#ffd43b',
    skills: [
      { id: 'fl_1', name: 'Cột Lửa Địa Ngục', pattern: 'boss_demon_king_hell_pillars', dmgMult: 1.25, desc: 'Phun trào 8 cột lửa từ dưới đất.' },
      { id: 'fl_2', name: 'Mặt Trời Đỏ Rực', pattern: 'boss_solar_flare', dmgMult: 1.2, desc: 'Phóng quả cầu lửa mặt trời.' },
      { id: 'fl_3', name: 'Tường Lửa Thiêu Rụi', pattern: 'boss_fire_wall', dmgMult: 1.15, desc: 'Dựng hàng rào lửa chặn đường.' },
      { id: 'fl_4', name: 'Suối Phun Dung Nham', pattern: 'flame_stream', dmgMult: 1.1, desc: 'Phun liên hoàn dòng lửa đỏ.' },
      { id: 'fl_5', name: 'Mưa Thiên Thạch Đỏ', pattern: 'boss_meteor_rain', dmgMult: 1.2, desc: 'Trút mưa cầu lửa liên tục.' },
      { id: 'fl_6', name: 'Chùm Bom Lửa Nổ', pattern: 'boss_bomb_cluster', dmgMult: 1.15, desc: 'Rải chùm bom magma.' },
      { id: 'fl_7', name: 'Xung Kích Lửa Giận', pattern: 'sonic_knockback', dmgMult: 1.05, desc: 'Đẩy lùi mọi xe xung quanh.' },
      { id: 'fl_8', name: 'Chông Lửa Xuyên Đất', pattern: 'boss_spike_cross', dmgMult: 1.2, desc: 'Đâm lên hàng chông dung nham.' },
      { id: 'fl_9', name: 'Giáp Hỏa Thần', pattern: 'boss_shield', dmgMult: 0.9, desc: 'Khiên lửa thiêu đốt đạn bắn tới.' },
      { id: 'fl_10', name: 'Triệu Hồi Hỏa Long', pattern: 'boss_hellfire_dragon', dmgMult: 1.3, desc: 'Gọi đầu rồng lửa càn quét.' },
    ],
  },
  storm_dragon: {
    name: 'BÃO TỐ THẦN LONG',
    title: 'Thanh Long Phong Lôi (Bay)',
    isFlying: true,
    canPortal: false,
    accentColor: '#20c997',
    secondaryColor: '#66d9e8',
    skills: [
      { id: 'sd_1', name: 'Hơi Thở Bão Tố', pattern: 'boss_fire_dragon_breath', dmgMult: 1.2, desc: 'Phun luồng gió sét cực mạnh.' },
      { id: 'sd_2', name: 'Quét Phong Lôi Trên Không', pattern: 'boss_dragon_inferno_sweep', dmgMult: 1.25, desc: 'Bay vòng quét bão sấm sét.' },
      { id: 'sd_3', name: 'Cuồng Phong Bão Táp', pattern: 'boss_fire_dragon_wing_gust', dmgMult: 1.15, desc: 'Đập cánh thổi lốc xoáy.' },
      { id: 'sd_4', name: 'Sét Chuỗi Thần Long', pattern: 'boss_chain_lightning', dmgMult: 1.2, desc: 'Giật sét liên hoàn tốc độ cao.' },
      { id: 'sd_5', name: 'Lồng Sấm Sét', pattern: 'boss_thunder_prison', dmgMult: 1.25, desc: 'Nhốt xe vào vòng điện áp cao.' },
      { id: 'sd_6', name: 'Cú Lao Bầu Trời', pattern: 'boss_aerial_dive_slam', dmgMult: 1.3, desc: 'Lao xuống từ tầng mây tạo nổ.' },
      { id: 'sd_7', name: 'Sấm Trời Liên Hoàn', pattern: 'sky_lightning', dmgMult: 1.15, desc: 'Gọi sét đánh xuống vị trí người chơi.' },
      { id: 'sd_8', name: '12 Tia Phong Quang', pattern: 'laser_12', dmgMult: 1.2, desc: 'Phóng 12 tia năng lượng bão.' },
      { id: 'sd_9', name: 'Bão Đạn Xoáy Lốc', pattern: 'boss_hyper_spread', dmgMult: 1.15, desc: 'Xả đạn bão tố 360°.' },
      { id: 'sd_10', name: 'Vảy Rồng Bão Táp', pattern: 'boss_shield', dmgMult: 0.9, desc: 'Dựng lá chắn phong lôi.' },
    ],
  },
  thunder_colossus: {
    name: 'LÔI THẦN KHỔNG LỒ',
    title: 'Người Máy Sấm Sét',
    isFlying: false,
    canPortal: true,
    accentColor: '#ffe066',
    secondaryColor: '#3bc9db',
    skills: [
      { id: 'tc_1', name: 'Nhà Tù Sấm Sét', pattern: 'boss_thunder_prison', dmgMult: 1.25, desc: 'Phóng điện trường vây hãm.' },
      { id: 'tc_2', name: 'Chuỗi Sét Hủy Diệt', pattern: 'boss_chain_lightning', dmgMult: 1.2, desc: 'Bắn hàng loạt tia sét đuổi.' },
      { id: 'tc_3', name: 'Sét Trời Giáng Lâm', pattern: 'sky_lightning', dmgMult: 1.2, desc: 'Gọi cột sét giáng liên tiếp.' },
      { id: 'tc_4', name: 'Nổ Plasma Siêu Tụ', pattern: 'boss_plasma_nova', dmgMult: 1.25, desc: 'Giải phóng sóng xung kích điện.' },
      { id: 'tc_5', name: 'Động Đất Lôi Đình', pattern: 'boss_earthquake', dmgMult: 1.2, desc: 'Đập tay xuống gây địa chấn.' },
      { id: 'tc_6', name: 'Búa Sét Bay Vòng', pattern: 'boss_orbit_hammers', dmgMult: 1.15, desc: 'Ném búa điện xoay quanh.' },
      { id: 'tc_7', name: '12 Tia Laser Lôi Điện', pattern: 'laser_12', dmgMult: 1.2, desc: 'Bắn 12 tia cao áp.' },
      { id: 'tc_8', name: 'Tia Tử Thần Quét Ngang', pattern: 'boss_death_laser', dmgMult: 1.3, desc: 'Quét tia điện khổng lồ.' },
      { id: 'tc_9', name: 'Từ Trường Hút Sắt', pattern: 'boss_black_hole', dmgMult: 1.15, desc: 'Hút xe vào tâm phóng điện.' },
      { id: 'tc_10', name: 'Khiên Điện Từ', pattern: 'boss_shield', dmgMult: 0.9, desc: 'Bật màn chắn từ trường.' },
    ],
  },
  abyss_kraken: {
    name: 'THỦY QUÁI VỰC THẲM',
    title: 'Kraken Xúc Tu Cổ Đại',
    isFlying: false,
    canPortal: true,
    accentColor: '#15aabf',
    secondaryColor: '#9c36b5',
    skills: [
      { id: 'ak_1', name: 'Xoáy Nước Đen Hút Hồn', pattern: 'boss_black_hole', dmgMult: 1.25, desc: 'Tạo xoáy nước khổng lồ.' },
      { id: 'ak_2', name: 'Đầm Lầy Mực Độc', pattern: 'boss_acid_swamp', dmgMult: 1.2, desc: 'Phun mực axit ăn mòn.' },
      { id: 'ak_3', name: 'Mưa Xúc Tu Axit', pattern: 'venom_hydra', dmgMult: 1.15, desc: 'Bắn chùm nọc độc biển sâu.' },
      { id: 'ak_4', name: 'Nghiền Nát Áp Suất', pattern: 'boss_gravity_crush', dmgMult: 1.25, desc: 'Áp suất đại dương làm chậm & đau.' },
      { id: 'ak_5', name: 'Sóng Âm Hải Quái', pattern: 'sonic_knockback', dmgMult: 1.1, desc: 'Đẩy văng mục tiêu ra xa.' },
      { id: 'ak_6', name: 'Cổng Hải Vực', pattern: 'boss_5_portals', dmgMult: 1.25, desc: 'Triệu hồi quái từ vực sâu.' },
      { id: 'ak_7', name: 'Mưa Bom Thủy Lôi', pattern: 'chain_bombs', dmgMult: 1.2, desc: 'Thả chuỗi thủy lôi nổ liên hoàn.' },
      { id: 'ak_8', name: 'Xoáy Đạn Vực Sâu', pattern: 'boss_crimson_vortex', dmgMult: 1.15, desc: 'Phóng cầu năng lượng xoáy.' },
      { id: 'ak_9', name: 'Hồi Sinh Biển Cả', pattern: 'boss_heal_ring', dmgMult: 0.95, desc: 'Hút sinh lực nước hồi HP.' },
      { id: 'ak_10', name: 'Khiên Vỏ Sò Cổ', pattern: 'boss_shield', dmgMult: 0.9, desc: 'Đóng vỏ thép chống sát thương.' },
    ],
  },
  sand_pharaoh: {
    name: 'PHARAOH SA MẠC',
    title: 'Thần Hoàng Kim Tự Tháp (Bay)',
    isFlying: true,
    canPortal: true,
    accentColor: '#fab005',
    secondaryColor: '#e67700',
    skills: [
      { id: 'sp_1', name: 'Thiên Thạch Cát Vàng', pattern: 'boss_boulder_avalanche', dmgMult: 1.2, desc: 'Lăn tảng đá kim tự tháp khổng lồ.' },
      { id: 'sp_2', name: '10 Tia Nắng Thần Ra', pattern: 'boss_10_light_rays', dmgMult: 1.25, desc: 'Bắn 10 tia sáng thiêu đốt.' },
      { id: 'sp_3', name: 'Bão Cát Hủy Diệt', pattern: 'boss_solar_flare', dmgMult: 1.2, desc: 'Tạo vụ nổ năng lượng mặt trời.' },
      { id: 'sp_4', name: 'Đạo Quân Xác Ướp', pattern: 'boss_necromancer_horde', dmgMult: 1.1, desc: 'Gọi xác ướp trỗi dậy từ cát.' },
      { id: 'sp_5', name: 'Ngục Đá Cổ Đại', pattern: 'boss_iron_cage', dmgMult: 1.2, desc: 'Nhốt xe bằng cột đá Pharaoh.' },
      { id: 'sp_6', name: 'Tia Mắt Horus', pattern: 'boss_abyss_eyebeam', dmgMult: 1.25, desc: 'Quét tia laser vàng sắc lẹm.' },
      { id: 'sp_7', name: 'Động Đất Kim Tự Tháp', pattern: 'boss_earthquake', dmgMult: 1.2, desc: 'Rung chuyển sa mạc.' },
      { id: 'sp_8', name: 'Đầu Lâu Lời Nguyền', pattern: 'boss_homing_skulls', dmgMult: 1.15, desc: 'Phóng sọ vàng truy đuổi.' },
      { id: 'sp_9', name: 'Hộ Thuẫn Hoàng Kim', pattern: 'boss_shield', dmgMult: 0.9, desc: 'Bật khiên vàng bất hoại.' },
      { id: 'sp_10', name: 'Cú Giáng Thần Sa Mạc', pattern: 'boss_aerial_dive_slam', dmgMult: 1.3, desc: 'Bay cao rồi giáng xuống nổ tung.' },
    ],
  },
  blood_valkyrie: {
    name: 'NỮ THẦN CHIẾN TRANH MÁU',
    title: 'Valkyrie Huyết Dực (Bay)',
    isFlying: true,
    canPortal: false,
    accentColor: '#ff2a4b',
    secondaryColor: '#ffe066',
    skills: [
      { id: 'bv_1', name: 'Ngũ Giác Huyết Kiếm', pattern: 'boss_blade_pentagram', dmgMult: 1.25, desc: 'Vung ấn kiếm máu 5 cánh.' },
      { id: 'bv_2', name: 'Đột Kích Huyết Dực', pattern: 'boss_demon_king_shadow_dash_barrage', dmgMult: 1.3, desc: 'Lướt nhanh tung mưa đao máu.' },
      { id: 'bv_3', name: 'Cơn Bão Dao Găm', pattern: 'boss_fan_of_knives', dmgMult: 1.1, desc: 'Phóng loạt dao máu hình quạt.' },
      { id: 'bv_4', name: 'Huyết Tế Tái Sinh', pattern: 'boss_blood_sacrifice', dmgMult: 1.2, desc: 'Hiến tế máu tăng cuồng nộ.' },
      { id: 'bv_5', name: 'Cú Bổ Nhào Thiên Thần Máu', pattern: 'boss_aerial_dive_slam', dmgMult: 1.3, desc: 'Đâm thẳng từ không trung xuống.' },
      { id: 'bv_6', name: 'Xoáy Máu Tận Thế', pattern: 'boss_crimson_vortex', dmgMult: 1.2, desc: 'Tạo vòng xoáy cầu máu.' },
      { id: 'bv_7', name: 'Lưỡi Hái Đỏ Rực', pattern: 'boss_demon_king_abyss_scythes', dmgMult: 1.25, desc: 'Phóng lưỡi hái cắt đôi màn hình.' },
      { id: 'bv_8', name: 'Bão Kiếm Cánh Máu', pattern: 'blade_tempest', dmgMult: 1.2, desc: 'Xoáy kiếm không ngừng quanh thân.' },
      { id: 'bv_9', name: 'Ấn Ký Huyết Thệ', pattern: 'boss_blood_pentagram', dmgMult: 1.25, desc: 'Kích nổ trận đồ máu.' },
      { id: 'bv_10', name: 'Khiên Cánh Thiên Thần', pattern: 'boss_shield', dmgMult: 0.9, desc: 'Khép cánh đỡ sát thương.' },
    ],
  },
  mech_annihilator: {
    name: 'CƠ GIÁP HỦY DIỆT',
    title: 'Pháo Đài Bay Cơ Khí (Bay)',
    isFlying: true,
    canPortal: true,
    accentColor: '#00f0ff',
    secondaryColor: '#ff922b',
    skills: [
      { id: 'ma_1', name: 'Lưới Laser Quét Sạch', pattern: 'boss_cross_laser_grid', dmgMult: 1.25, desc: 'Chiếu lưới laser chính xác cao.' },
      { id: 'ma_2', name: '12 Tia Pháo Hạt Nhân', pattern: 'laser_12', dmgMult: 1.25, desc: 'Phóng 12 tia railgun 360°.' },
      { id: 'ma_3', name: 'Tia Hủy Diệt Xoay 360°', pattern: 'boss_death_laser', dmgMult: 1.3, desc: 'Quét tia laser hạng nặng.' },
      { id: 'ma_4', name: 'Chùm Tên Lửa Bầy Đàn', pattern: 'boss_bomb_cluster', dmgMult: 1.2, desc: 'Phóng loạt tên lửa nổ lan.' },
      { id: 'ma_5', name: 'Bão Đạn Gatling Plasma', pattern: 'boss_hyper_spread', dmgMult: 1.15, desc: 'Xả đạn plasma không ngừng.' },
      { id: 'ma_6', name: 'Sóng Phản Chiếu Gương', pattern: 'boss_mirror_barrage', dmgMult: 1.2, desc: 'Bắn đạn tách đôi đa hướng.' },
      { id: 'ma_7', name: 'Hạt Nhân Plasma Đen', pattern: 'boss_plasma_nova', dmgMult: 1.25, desc: 'Kích nổ lò phản ứng plasma.' },
      { id: 'ma_8', name: 'Trụ Sắt Vây Hãm', pattern: 'boss_iron_cage', dmgMult: 1.15, desc: 'Bắn cọc từ tính khóa xe.' },
      { id: 'ma_9', name: 'Khiên Năng Lượng Nano', pattern: 'boss_shield', dmgMult: 0.9, desc: 'Bật trường lực nano phòng thủ.' },
      { id: 'ma_10', name: 'Oanh Tạc Phản Lực', pattern: 'boss_aerial_dive_slam', dmgMult: 1.3, desc: 'Bay cao thả bom và đáp đất.' },
    ],
  },
  fallen_celestial: {
    name: 'THIÊN THẦN SA NGÃ',
    title: 'Lục Dực Thần Sứ Hắc Ám (Bay)',
    isFlying: true,
    canPortal: true,
    accentColor: '#ffd43b',
    secondaryColor: '#9c36b5',
    skills: [
      { id: 'fc_1', name: 'Thập Tự Đại Thảm Họa', pattern: 'boss_demon_king_cataclysm_cross', dmgMult: 1.3, desc: 'Giáng ánh sáng đen chữ thập.' },
      { id: 'fc_2', name: '10 Tia Thần Phạt', pattern: 'boss_10_light_rays', dmgMult: 1.25, desc: 'Phóng 10 tia quang âm.' },
      { id: 'fc_3', name: 'Thiên Sứ Hủy Diệt Bầu Trời', pattern: 'boss_apocalypse_skyfall', dmgMult: 1.3, desc: 'Trút thiên thạch thánh hắc ám.' },
      { id: 'fc_4', name: 'Mắt Thần Sa Ngã', pattern: 'boss_abyss_eyebeam', dmgMult: 1.25, desc: 'Tia sáng tử thần từ đỉnh đầu.' },
      { id: 'fc_5', name: 'Vòng Thập Tinh Đen', pattern: 'boss_10_star_apocalypse', dmgMult: 1.3, desc: 'Xoáy 10 cánh sao hủy diệt.' },
      { id: 'fc_6', name: 'Phân Thân Thiên Giới', pattern: 'boss_void_clones', dmgMult: 1.2, desc: 'Gọi 2 bản thể thiên thần.' },
      { id: 'fc_7', name: 'Cổng Thiên Giới Vỡ', pattern: 'boss_5_portals', dmgMult: 1.3, desc: 'Mở 5 cổng triệu hồi quân đoàn.' },
      { id: 'fc_8', name: 'Hồi Sinh Thánh Đen', pattern: 'boss_heal_ring', dmgMult: 0.95, desc: 'Hồi máu bằng hào quang sa ngã.' },
      { id: 'fc_9', name: 'Lục Dực Phản Đòn', pattern: 'boss_shield', dmgMult: 0.9, desc: 'Khép 6 cánh chắn mọi sát thương.' },
      { id: 'fc_10', name: 'Thiên Giáng Phán Quyết', pattern: 'boss_aerial_dive_slam', dmgMult: 1.35, desc: 'Lao từ trời cao xuống nổ tung.' },
    ],
  },
  chronos_reaper: {
    name: 'THẦN CHẾT THỜI GIAN',
    title: 'Tử Thần Đồng Hồ Cát (Bay)',
    isFlying: true,
    canPortal: true,
    accentColor: '#3bc9db',
    secondaryColor: '#ff1e3c',
    skills: [
      { id: 'cr_1', name: 'Lưỡi Hái Cắt Thời Gian', pattern: 'boss_demon_king_abyss_scythes', dmgMult: 1.3, desc: 'Phóng lưỡi hái thời không.' },
      { id: 'cr_2', name: 'Xuyên Ảnh Đoạt Hồn', pattern: 'boss_demon_king_shadow_dash_barrage', dmgMult: 1.25, desc: 'Dịch chuyển liên tục tấn công.' },
      { id: 'cr_3', name: 'Hố Đen Ngưng Đọng', pattern: 'boss_black_hole', dmgMult: 1.2, desc: 'Bóp méo không gian hút mục tiêu.' },
      { id: 'cr_4', name: 'Bầy Sọ Tử Thần', pattern: 'boss_skull_frenzy', dmgMult: 1.2, desc: 'Thả bầy đầu lâu truy sát.' },
      { id: 'cr_5', name: 'Kim Đồng Hồ Laser', pattern: 'boss_death_laser', dmgMult: 1.3, desc: 'Quét tia tử thần như kim đồng hồ.' },
      { id: 'cr_6', name: 'Mưa Phi Tiêu Thời Không', pattern: 'boss_shuriken_storm', dmgMult: 1.15, desc: 'Phóng bánh răng & phi tiêu xoay.' },
      { id: 'cr_7', name: 'Trọng Lực Ngưng Kết', pattern: 'boss_gravity_crush', dmgMult: 1.25, desc: 'Đè nặng không gian xung quanh.' },
      { id: 'cr_8', name: 'Cổng Thời Gian Hỗn Loạn', pattern: 'boss_5_portals', dmgMult: 1.3, desc: 'Mở 5 cổng xuyên không gian.' },
      { id: 'cr_9', name: 'Đảo Ngược Sinh Mệnh', pattern: 'boss_heal_ring', dmgMult: 0.95, desc: 'Quay ngược thời gian hồi HP.' },
      { id: 'cr_10', name: 'Màn Chắn Thời Không', pattern: 'boss_shield', dmgMult: 0.9, desc: 'Đóng băng đạn trước khi chạm.' },
    ],
  },
  // ==================== 5 BRAND NEW BOSSES WITH 20 NEW PATTERNS ====================
  forest_ancient_king: {
    name: 'CỔ THỤ VƯƠNG RỪNG SÂU',
    title: 'Chúa Tể Đại Ngàn Cổ Thụ',
    isFlying: false,
    canPortal: false,
    accentColor: '#40c057',
    secondaryColor: '#a9e34b',
    skills: [
      { id: 'fak_1', name: 'Dây Leo Trói Buộc', pattern: 'boss_vine_snare', dmgMult: 1.15, desc: 'Phóng dây leo cổ thụ trói và bắn gai quanh xe.' },
      { id: 'fak_2', name: 'Đám Mây Bào Tử Độc', pattern: 'boss_spore_cloud', dmgMult: 1.15, desc: 'Rải bào tử nấm độc nổ lan diện rộng.' },
      { id: 'fak_3', name: 'Rễ Cây Xuyên Đất', pattern: 'boss_root_spikes', dmgMult: 1.25, desc: 'Gọi 8 hàng rễ nhọn đâm lên từ lòng đất.' },
      { id: 'fak_4', name: 'Bão Lá Kiếm Xanh', pattern: 'boss_leaf_hurricane', dmgMult: 1.2, desc: 'Xoáy bão lá sắc lẹm quét 360°.' },
      { id: 'fak_5', name: 'Khiên Vỏ Cây Nghìn Năm', pattern: 'boss_shield', dmgMult: 0.9, desc: 'Bọc vỏ gỗ thép giảm sát thương.' },
      { id: 'fak_6', name: 'Mưa Độc Rừng Rậm', pattern: 'boss_venom_meteors', dmgMult: 1.2, desc: 'Gọi quả cầu độc rơi từ vòm cây.' },
    ],
  },
  iron_juggernaut: {
    name: 'THIẾT GIÁP CỰ THẦN',
    title: 'Pháo Đài Xe Tăng Khổng Lồ',
    isFlying: false,
    canPortal: false,
    accentColor: '#adb5bd',
    secondaryColor: '#ff922b',
    skills: [
      { id: 'ij_1', name: 'Mưa Đạn Thép Liên Hoàn', pattern: 'boss_iron_barrage', dmgMult: 1.25, desc: 'Xả hàng chục viên đạn xuyên thép hạng nặng.' },
      { id: 'ij_2', name: 'Pháo Cối Rải Thảm', pattern: 'boss_mortar_rain', dmgMult: 1.3, desc: 'Oanh tạc mưa pháo cối nổ vang trời.' },
      { id: 'ij_3', name: 'Vòng Tháp Pháo 360°', pattern: 'boss_turret_ring', dmgMult: 1.2, desc: 'Xoay 12 nòng súng thép bắn tỏa ra.' },
      { id: 'ij_4', name: 'Húc Xe Thiết Giáp', pattern: 'boss_steel_charge', dmgMult: 1.35, desc: 'Tăng tốc húc thẳng xuyên đội hình.' },
      { id: 'ij_5', name: 'Vỏ Thép Phản Đạn', pattern: 'boss_shield', dmgMult: 0.95, desc: 'Đóng kín giáp thép hạng nặng.' },
      { id: 'ij_6', name: 'Siêu Tia Pháo Đài', pattern: 'boss_cosmic_beams', dmgMult: 1.3, desc: 'Bắn chùm tia năng lượng công thành.' },
    ],
  },
  solar_seraph: {
    name: 'THÁI DƯƠNG CHIẾN THẦN',
    title: 'Thần Quang Minh Cánh Vàng (Bay)',
    isFlying: true,
    canPortal: true,
    accentColor: '#ffd43b',
    secondaryColor: '#ff922b',
    skills: [
      { id: 'ss_1', name: 'Thập Tự Thái Dương', pattern: 'boss_solar_cross', dmgMult: 1.3, desc: 'Bắn tia chữ thập mặt trời thiêu đốt.' },
      { id: 'ss_2', name: 'Thánh Quang Bùng Nổ', pattern: 'boss_holy_nova', dmgMult: 1.25, desc: 'Phát nổ sóng ánh sáng 360° cực mạnh.' },
      { id: 'ss_3', name: 'Cột Sáng Bình Minh', pattern: 'boss_dawn_pillars', dmgMult: 1.3, desc: 'Triệu hồi 6 cột sáng từ trời bắn xuống.' },
      { id: 'ss_4', name: 'Ngục Ánh Sáng', pattern: 'boss_light_prison', dmgMult: 1.2, desc: 'Khóa vòng tia sáng bao vây người chơi.' },
      { id: 'ss_5', name: 'Hào Quang Hồi Sinh', pattern: 'boss_heal_ring', dmgMult: 0.9, desc: 'Tự hồi sinh lực dưới ánh mặt trời.' },
      { id: 'ss_6', name: 'Ngôi Sao Sụp Đổ', pattern: 'boss_star_collapse', dmgMult: 1.35, desc: 'Nén tinh cầu rồi phát nổ hủy diệt.' },
    ],
  },
  plague_monarch: {
    name: 'ĐỘC VƯƠNG BÓNG TỐI',
    title: 'Chúa Tể Dịch Bệnh & Bào Tử',
    isFlying: false,
    canPortal: true,
    accentColor: '#51cf66',
    secondaryColor: '#9c36b5',
    skills: [
      { id: 'pm_1', name: 'Sóng Dịch Bệnh', pattern: 'boss_plague_wave', dmgMult: 1.2, desc: 'Phóng làn sóng độc lan rộng.' },
      { id: 'pm_2', name: 'Thiên Thạch Nọc Độc', pattern: 'boss_venom_meteors', dmgMult: 1.25, desc: 'Thả thiên thạch axit nổ tung.' },
      { id: 'pm_3', name: 'Xoắn Ốc Độc Tố', pattern: 'boss_toxic_spiral', dmgMult: 1.2, desc: 'Bắn vòng xoắn đạn độc dày đặc.' },
      { id: 'pm_4', name: 'Bầy Côn Trùng Nổ', pattern: 'boss_swarm_burst', dmgMult: 1.2, desc: 'Phóng bầy ký sinh độc truy đuổi.' },
      { id: 'pm_5', name: 'Đầm Lầy Tử Thần', pattern: 'boss_spore_cloud', dmgMult: 1.15, desc: 'Tạo sương độc quanh mục tiêu.' },
      { id: 'pm_6', name: 'Giáp Nọc Độc', pattern: 'boss_shield', dmgMult: 0.9, desc: 'Khiên dịch bệnh chống đạn.' },
    ],
  },
  void_leviathan: {
    name: 'HƯ KHÔNG CỰ THÚ',
    title: 'Quái Vật Vũ Trụ Nuốt Sao (Bay)',
    isFlying: true,
    canPortal: true,
    accentColor: '#9775fa',
    secondaryColor: '#ff2a4b',
    skills: [
      { id: 'vl_1', name: 'Vết Nứt Hư Không', pattern: 'boss_void_rift', dmgMult: 1.35, desc: 'Xé không gian bắn tia tím hủy diệt.' },
      { id: 'vl_2', name: 'Xoáy Trọng Lực Đen', pattern: 'boss_gravity_vortex', dmgMult: 1.25, desc: 'Hút chặt xe về tâm lỗ đen.' },
      { id: 'vl_3', name: 'Tinh Tú Sụp Đổ', pattern: 'boss_star_collapse', dmgMult: 1.35, desc: 'Tạo vụ nổ siêu tân tinh rung màn hình.' },
      { id: 'vl_4', name: 'Chùm Tia Vũ Trụ', pattern: 'boss_cosmic_beams', dmgMult: 1.35, desc: 'Quét 8 tia laser thiên hà.' },
      { id: 'vl_5', name: 'Xoắn Ốc Vô Tận', pattern: 'boss_toxic_spiral', dmgMult: 1.25, desc: 'Mưa cầu hư không xoay tròn.' },
      { id: 'vl_6', name: 'Pháo Đài Bóng Tối', pattern: 'boss_turret_ring', dmgMult: 1.25, desc: 'Mở 12 mắt hư không xả đạn.' },
    ],
  },
};

export function getForgeBonusStats(tier = 0) {
  const lv = Math.max(0, Math.min(10, Math.floor(tier)));
  return {
    lv,
    dmgMultAdd: lv * 0.48,
    hpAdd: lv * 220,
    armorAdd: Math.min(0.42, lv * 0.045),
    speedAdd: lv * 14,
    reflectAdd: lv * 0.65,
  };
}

export function getForgeCost(currentTier: number): { darkSteel: number; armorFragments: number } {
  return {
    darkSteel: 1 + Math.floor(currentTier / 2),
    armorFragments: 0,
  };
}

export function getShieldUpgradeCost(sh: ShieldConfig, level: number): number {
  return Math.round(sh.upgradeBaseCost * Math.pow(1.48, level - 1));
}

export function getShieldArmorCost(sh: ShieldConfig, armorLv: number): number {
  return Math.round(sh.upgradeBaseCost * 0.9 * Math.pow(1.5, armorLv - 1));
}

export function getShieldHpCost(sh: ShieldConfig, hpLv: number): number {
  return Math.round(sh.upgradeBaseCost * 0.85 * Math.pow(1.48, hpLv - 1));
}

export function getShieldReflectCost(sh: ShieldConfig, reflectLv: number): number {
  return Math.round(sh.upgradeBaseCost * 1.1 * Math.pow(1.52, reflectLv - 1));
}

export function getShieldComputedStats(st: PersistentState, shieldId: ShieldId) {
  const sh = SHIELDS.find((s) => s.id === shieldId) || SHIELDS[0];
  const lv = st.shieldLevels?.[sh.id] || 1;
  const armorLv = st.shieldArmorLevels?.[sh.id] || 1;
  const hpLv = st.shieldHpLevels?.[sh.id] || 1;
  const reflectLv = st.shieldReflectLevels?.[sh.id] || 1;
  const forgeLv = st.forgedShields?.[sh.id] || 0;
  const forgeBonus = getForgeBonusStats(forgeLv);
  const skinCfg = getGearSkinById(st.equippedShieldSkins?.[sh.id]);
  const key = getRiskItemKey('shield', sh.id);
  const riskDelta = st.riskStatDeltas?.[key] || 0;
  const isHalfPower = !!st.halfPowerItems?.[key];
  const hasRiskSkill = !!st.riskBonusSkills?.[key];
  const halfMult = isHalfPower ? 0.5 : 1;
  const riskMult = Math.max(0.35, 1 + riskDelta * 0.14);

  const rawArmor = Math.min(
    0.72,
    sh.armorBonus + (lv - 1) * 0.012 + (armorLv - 1) * 0.025 + forgeBonus.armorAdd + (skinCfg?.armorBonus || 0) + riskDelta * 0.02
  );
  const armorBonus = Math.max(0.01, Math.min(0.76, Number((rawArmor * halfMult).toFixed(3))));
  const hpBonus = Math.max(
    10,
    Math.round((sh.hpBonus + (lv - 1) * 28 + (hpLv - 1) * 55 + forgeBonus.hpAdd + (skinCfg?.hpBonus || 0) + riskDelta * 35) * halfMult)
  );
  const reflectMult = Math.max(
    0.25,
    Number(
      ((sh.reflectDmgMult + (lv - 1) * 0.25 + (reflectLv - 1) * 0.45 + forgeBonus.reflectAdd + (skinCfg?.reflectBonus || 0)) * riskMult * halfMult).toFixed(2)
    )
  );
  const bashRadius = Math.round((sh.bashRadius + (lv - 1) * 6 + forgeLv * 12 + (skinCfg ? skinCfg.tier * 10 : 0)) * (isHalfPower ? 0.78 : 1));
  return {
    sh,
    lv,
    armorLv,
    hpLv,
    reflectLv,
    forgeLv,
    skinId: skinCfg?.id || 'default',
    skinCfg,
    armorBonus,
    hpBonus,
    reflectMult,
    bashRadius,
    riskDelta,
    isHalfPower,
    hasRiskSkill,
  };
}

export function getEquippedShieldStats(st: PersistentState) {
  if (!st.equippedShieldId || st.equippedShieldId === 'none') return null;
  return getShieldComputedStats(st, st.equippedShieldId);
}

export const VEHICLES: VehicleConfig[] = [
  {
    id: 'buggy_scout',
    name: 'XE BUGGY ĐỊA HÌNH',
    tag: 'LINH HOẠT',
    badgeColor: '#69db7c',
    unlockCost: 0,
    upgradeBaseCost: 15000,
    speedBonus: 24,
    hpBonus: 30,
    dmgMult: 1.05,
    weaponSlotsCount: 4,
    bodyColor: '#37b24d',
    trimColor: '#ffd43b',
    desc: 'Xe địa hình khung ống siêu nhẹ, 4 ô trống gắn súng tự động cực VIP.',
    specialSkill: {
      name: 'Nhảy Cóc Xung Kích',
      keyLabel: 'SPACE',
      cooldownSec: 7.5,
      badgeColor: '#69db7c',
      summary: 'Bật nhảy phóng vọt tới trước, tạo sóng chấn động đẩy lùi & gây sát thương quái quanh điểm đáp, miễn nhiễm 0.9s.',
    },
  },
  {
    id: 'muscle_drift',
    name: 'XE CƠ BẮP ĐỘ V8',
    tag: 'TỐC ĐỘ',
    badgeColor: '#ff922b',
    unlockCost: 45000,
    upgradeBaseCost: 22000,
    speedBonus: 48,
    hpBonus: 50,
    dmgMult: 1.18,
    weaponSlotsCount: 5,
    bodyColor: '#e8590c',
    trimColor: '#ffe066',
    desc: 'Động cơ V8 hút gió nhô cao, 5 ô trống gắn súng tối tân.',
    specialSkill: {
      name: 'Drift Bão Lửa',
      keyLabel: 'SPACE',
      cooldownSec: 8.5,
      badgeColor: '#ff922b',
      summary: 'Rải 4 vũng lửa cháy rực trên mặt đường thiêu đốt bầy quái và tăng +45% tốc độ bắn trong 3.5 giây.',
    },
  },
  {
    id: 'cyber_racer',
    name: 'SIÊU XE CÔNG NGHỆ',
    tag: 'SIÊU TỐC',
    badgeColor: '#66d9e8',
    unlockCost: 75000,
    upgradeBaseCost: 28000,
    speedBonus: 72,
    hpBonus: 70,
    dmgMult: 1.34,
    weaponSlotsCount: 6,
    bodyColor: '#1c7ed6',
    trimColor: '#99e9f2',
    desc: 'Khung gầm phát sáng neon, 6 ô trống gắn súng tự động toàn lực.',
    specialSkill: {
      name: 'Xung Điện Từ EMP',
      keyLabel: 'SPACE',
      cooldownSec: 9.0,
      badgeColor: '#66d9e8',
      summary: 'Phóng sóng EMP làm choáng quái xung quanh trong 2.5s, gây sát thương điện và hút toàn bộ hạt EXP trên màn hình.',
    },
  },
  {
    id: 'titan_tank',
    name: 'XE CHIẾN ĐẤU TITAN',
    tag: 'GIÁP THÉP',
    badgeColor: '#ffd43b',
    unlockCost: 110000,
    upgradeBaseCost: 35000,
    speedBonus: 36,
    hpBonus: 145,
    dmgMult: 1.54,
    weaponSlotsCount: 7,
    bodyColor: '#5c665d',
    trimColor: '#ffd43b',
    desc: 'Cỗ xe bọc thép siêu trâu bò với 7 ô trống gắn súng hạng nặng.',
    specialSkill: {
      name: 'Pháo Đài Bất Tử',
      keyLabel: 'SPACE',
      cooldownSec: 11.0,
      badgeColor: '#ffd43b',
      summary: 'Bật khiên vàng bất tử trong 3.5s đồng thời khai hỏa 12 quả pháo cối nổ tung tứ phía.',
    },
  },
  {
    id: 'phantom_hover',
    name: 'PHI THUYỀN BÓNG MA',
    tag: 'XE MỚI · HƯ KHÔNG',
    badgeColor: '#cc5de8',
    unlockCost: 95000,
    upgradeBaseCost: 32000,
    speedBonus: 80,
    hpBonus: 85,
    dmgMult: 1.4,
    weaponSlotsCount: 7,
    bodyColor: '#6741d9',
    trimColor: '#e599f7',
    isNew: true,
    desc: 'Phi thuyền phản lực từ trường bay là mặt đất, 7 ô trống gắn súng.',
    specialSkill: {
      name: 'Dịch Chuyển Hư Không',
      keyLabel: 'SPACE',
      cooldownSec: 8.0,
      badgeColor: '#cc5de8',
      summary: 'Dịch chuyển tức thì tới trước, để lại 2 Hố Đen Hư Không hút & nghiền nát quái, miễn nhiễm 1.1s.',
    },
  },
  {
    id: 'inferno_drill',
    name: 'XE KHOAN DUNG NHAM',
    tag: 'XE MỚI · ĐỊA CHẤN',
    badgeColor: '#ff6b6b',
    unlockCost: 125000,
    upgradeBaseCost: 38000,
    speedBonus: 54,
    hpBonus: 125,
    dmgMult: 1.48,
    weaponSlotsCount: 8,
    bodyColor: '#c92a2a',
    trimColor: '#ffa94d',
    isNew: true,
    desc: 'Chiến xa gắn mũi khoan dung nham, 8 ô trống gắn súng tự động.',
    specialSkill: {
      name: 'Mũi Khoan Tường Gai',
      keyLabel: 'SPACE',
      cooldownSec: 9.0,
      badgeColor: '#ff6b6b',
      summary: 'Triệu hồi hàng Tường Gai Dung Nham trồi lên từ mặt đất quanh xe gây sát thương liên tục & bất tử 1.2s.',
    },
  },
  {
    id: 'frost_walker',
    name: 'CỖ MÁY BĂNG GIÁ',
    tag: 'XE MỚI · HÀN BĂNG',
    badgeColor: '#74c0fc',
    unlockCost: 150000,
    upgradeBaseCost: 44000,
    speedBonus: 60,
    hpBonus: 135,
    dmgMult: 1.52,
    weaponSlotsCount: 8,
    bodyColor: '#1971c2',
    trimColor: '#a5f3fc',
    isNew: true,
    desc: 'Xe trượt tuyết bọc tinh thể băng vĩnh cửu, 8 ô trống gắn súng.',
    specialSkill: {
      name: 'Bão Tuyết Vĩnh Cửu',
      keyLabel: 'SPACE',
      cooldownSec: 8.5,
      badgeColor: '#74c0fc',
      summary: 'Bung vòng bão tuyết khổng lồ đóng băng toàn bộ quái lân cận 3.0s & tạo khiên băng hồi 12% HP.',
    },
  },
  {
    id: 'mecha_thunder',
    name: 'CHIẾN GIÁP LÔI ĐÌNH',
    tag: 'XE MỚI · SẤM SÉT',
    badgeColor: '#ffe066',
    unlockCost: 185000,
    upgradeBaseCost: 52000,
    speedBonus: 68,
    hpBonus: 140,
    dmgMult: 1.65,
    weaponSlotsCount: 9,
    bodyColor: '#2b3035',
    trimColor: '#ffd43b',
    isNew: true,
    desc: 'Chiến giáp cơ khí Tesla tối tân, 9 ô trống gắn súng tự động.',
    specialSkill: {
      name: 'Thiên Lôi Giáng Thế',
      keyLabel: 'SPACE',
      cooldownSec: 9.5,
      badgeColor: '#ffe066',
      summary: 'Giáng 10 cột sét cao áp xuống đám quái gần nhất, làm choáng & tăng +55% tốc độ bắn trong 4.0s.',
    },
  },
  {
    id: 'dragon_chariot',
    name: 'LONG XA HOÀNG KIM',
    tag: 'XE MỚI · THẦN THÚ',
    badgeColor: '#fcc419',
    unlockCost: 240000,
    upgradeBaseCost: 65000,
    speedBonus: 78,
    hpBonus: 180,
    dmgMult: 1.8,
    weaponSlotsCount: 10,
    bodyColor: '#b83227',
    trimColor: '#ffd43b',
    isNew: true,
    desc: 'Chiến xa đầu rồng vàng tối thượng, 10 ô trống gắn súng cực VIP.',
    specialSkill: {
      name: 'Hỏa Long Cuồng Nộ',
      keyLabel: 'SPACE',
      cooldownSec: 10.5,
      badgeColor: '#fcc419',
      summary: 'Bật Long Thuẫn 3.0s, phun 16 quả cầu Hỏa Long xoay tròn quanh xe thiêu rụi toàn bộ chiến trường!',
    },
  },
  {
    id: 'obsidian_dreadnought',
    name: 'CHIẾN XA HẮC ÁM VỰC SÂU',
    tag: 'ĐỘC QUYỀN · HẮC ÁM',
    badgeColor: '#ff2a4b',
    unlockCost: 580000,
    upgradeBaseCost: 120000,
    speedBonus: 105,
    hpBonus: 320,
    dmgMult: 2.35,
    weaponSlotsCount: 10,
    bodyColor: '#0b0a0e',
    trimColor: '#ff2a4b',
    isNew: true,
    heroRestricted: 'abyss_sovereign',
    desc: 'Cỗ chiến xa đen tuyền hắc diện thạch, 10 ô trống gắn súng tự động vô đối vô cực!',
    specialSkill: {
      name: 'Vực Thẳm Nghiền Nát',
      keyLabel: 'SPACE',
      cooldownSec: 8.0,
      badgeColor: '#ff2a4b',
      summary: 'Phóng sóng xung kích hắc ám khổng lồ kèm 3 Hố Đen Vực Sâu hút nát quái, miễn nhiễm 2.2s!',
    },
  },
  {
    id: 'tank_iron_bastion',
    name: 'XE TĂNG PHÁO ĐÀI THÉP',
    tag: 'XE TĂNG #1 · 8 Ô SÚNG',
    badgeColor: '#94d82d',
    unlockCost: 65000,
    upgradeBaseCost: 25000,
    speedBonus: 42,
    hpBonus: 280,
    dmgMult: 1.95,
    weaponSlotsCount: 8,
    bodyColor: '#2f5233',
    trimColor: '#ffd43b',
    isNew: true,
    isTank: true,
    baseArmorPct: 0.22,
    tankAmmoBonus: 2.6,
    desc: 'Xe tăng hạng nặng thế hệ 1: 8 ô kéo thả súng trực tiếp, giáp thép dày +22%, tháp pháo tự động bắn Laser, Băng, Lửa & Pháo thường sát thương cực cao!',
    specialSkill: {
      name: 'Pháo Kích Tổng Lực',
      keyLabel: 'SPACE',
      cooldownSec: 9.0,
      badgeColor: '#94d82d',
      summary: 'Bật Khiên Thép 3s & khai hỏa đồng loạt Laser + Đạn Băng + Đạn Lửa + Pháo Xuyên Giáp 360°!',
    },
    tankSkills: [
      {
        slot: 0,
        id: 't1_ap_salvo',
        name: 'Pháo Đôi Xuyên Giáp',
        keyLabel: '4',
        cooldownSec: 5.5,
        color: '#ffd43b',
        iconKind: 'shell',
        summary: 'Bắn 12 quả đạn pháo hạng nặng 360° xuyên thủng mọi quái & đẩy lùi cực mạnh.',
      },
      {
        slot: 1,
        id: 't1_laser_sweep',
        name: 'Tia Laser Hủy Diệt',
        keyLabel: '5',
        cooldownSec: 7.0,
        color: '#00f0ff',
        iconKind: 'laser',
        summary: 'Quét chùm 3 tia Laser công suất cao theo hướng ngắm cắt nát hàng quái.',
      },
      {
        slot: 2,
        id: 't1_cryo_blast',
        name: 'Đạn Băng Đông Cứng',
        keyLabel: '6',
        cooldownSec: 8.0,
        color: '#74c0fc',
        iconKind: 'ice',
        summary: 'Bắn 10 quả đạn Hàn Băng đóng băng toàn bộ quái trúng đạn trong 3.5 giây.',
      },
      {
        slot: 3,
        id: 't1_hell_mortar',
        name: 'Mưa Pháo Lửa Địa Ngục',
        keyLabel: '7',
        cooldownSec: 8.5,
        color: '#ff6b6b',
        iconKind: 'fire',
        summary: 'Oanh tạc 8 quả bom lửa rải thảm hồ lửa thiêu cháy mọi quái vật.',
      },
      {
        slot: 4,
        id: 't1_steel_bunker',
        name: 'Kén Giáp Phản Kích',
        keyLabel: '8',
        cooldownSec: 12.0,
        color: '#69db7c',
        iconKind: 'armor',
        summary: 'Đóng kín giáp bất tử 4s + tăng +60% tốc độ bắn pháo tăng & nổ sóng đẩy văng quái.',
      },
    ],
  },
  {
    id: 'tank_inferno_siege',
    name: 'XE TĂNG HỎA NGỤC SIÊU TRỌNG',
    tag: 'XE TĂNG #2 · 10 Ô SÚNG',
    badgeColor: '#ff6b6b',
    unlockCost: 145000,
    upgradeBaseCost: 42000,
    speedBonus: 50,
    hpBonus: 420,
    dmgMult: 2.25,
    weaponSlotsCount: 10,
    bodyColor: '#8c1818',
    trimColor: '#ffa94d',
    isNew: true,
    isTank: true,
    baseArmorPct: 0.28,
    tankAmmoBonus: 3.1,
    desc: 'Chiến tăng công thành Nham Thạch: 10 ô gắn súng, giáp +28%, tháp pháo đôi rải lửa dung nham + laser + băng + pháo hủy diệt!',
    specialSkill: {
      name: 'Núi Lửa Phun Trào',
      keyLabel: 'SPACE',
      cooldownSec: 9.0,
      badgeColor: '#ff6b6b',
      summary: 'Bật Giáp Dung Nham 3.5s & phun 16 hỏa cầu rồng + 4 tia Laser Đỏ quanh xe!',
    },
    tankSkills: [
      {
        slot: 0,
        id: 't2_magma_cannon',
        name: 'Hỏa Ngục Liên Hoàn Pháo',
        keyLabel: '4',
        cooldownSec: 5.5,
        color: '#ff922b',
        iconKind: 'fire',
        summary: 'Bắn 16 cầu lửa khổng lồ nổ lan & rải hồ nham thạch thiêu đốt.',
      },
      {
        slot: 1,
        id: 't2_crimson_laser',
        name: 'Laser Dung Nham Đỏ',
        keyLabel: '5',
        cooldownSec: 7.0,
        color: '#ff2a4b',
        iconKind: 'laser',
        summary: 'Phóng 5 tia Laser Hỏa Ngục đỏ rực thiêu cháy mọi mục tiêu trên đường thẳng.',
      },
      {
        slot: 2,
        id: 't2_frostfire_vortex',
        name: 'Băng Hỏa Giao Tranh',
        keyLabel: '6',
        cooldownSec: 8.5,
        color: '#74c0fc',
        iconKind: 'ice',
        summary: 'Bắn xoáy kép 10 đạn Băng đóng băng + 10 đạn Lửa gây nổ nhiệt sốc.',
      },
      {
        slot: 3,
        id: 't2_earthshaker',
        name: 'Đại Pháo Nứt Đất',
        keyLabel: '7',
        cooldownSec: 8.5,
        color: '#ffd43b',
        iconKind: 'shell',
        summary: 'Triệu hồi hàng Tường Gai Dung Nham dài & bắn loạt đạn pháo siêu nặng.',
      },
      {
        slot: 4,
        id: 't2_reactor_overdrive',
        name: 'Lò Phản Ứng Hỏa Lực',
        keyLabel: '8',
        cooldownSec: 12.5,
        color: '#ff4d4f',
        iconKind: 'overdrive',
        summary: 'Tăng +90% tốc độ bắn pháo tăng trong 6s + bật khiên bất tử 3.5s.',
      },
    ],
  },
  {
    id: 'tank_cryo_glacier',
    name: 'XE TĂNG HÀN BĂNG CỰC QUANG',
    tag: 'XE TĂNG #3 · 10 Ô SÚNG',
    badgeColor: '#3bc9db',
    unlockCost: 225000,
    upgradeBaseCost: 56000,
    speedBonus: 56,
    hpBonus: 540,
    dmgMult: 2.5,
    weaponSlotsCount: 10,
    bodyColor: '#0e4a73',
    trimColor: '#a5f3fc',
    isNew: true,
    isTank: true,
    baseArmorPct: 0.32,
    tankAmmoBonus: 3.5,
    desc: 'Pháo đài băng di động: 10 ô kéo súng, giáp pha lê +32%, đóng băng cả chiến trường bằng Laser Băng & Pháo Cực Quang!',
    specialSkill: {
      name: 'Bão Tuyết Tuyệt Đối',
      keyLabel: 'SPACE',
      cooldownSec: 9.0,
      badgeColor: '#3bc9db',
      summary: 'Đóng băng quái 300px, hồi 18% HP & xả 16 đạn băng xuyên giáp!',
    },
    tankSkills: [
      {
        slot: 0,
        id: 't3_blizzard_barrage',
        name: 'Bão Đạn Băng Tối Thượng',
        keyLabel: '4',
        cooldownSec: 5.5,
        color: '#74c0fc',
        iconKind: 'ice',
        summary: 'Xả 18 đạn Hàn Băng tỏa tròn đóng băng cả Boss và quái tinh anh.',
      },
      {
        slot: 1,
        id: 't3_cryo_beam',
        name: 'Siêu Laser Băng Lam',
        keyLabel: '5',
        cooldownSec: 6.5,
        color: '#00f0ff',
        iconKind: 'laser',
        summary: 'Bắn chùm Laser Băng cực rộng đóng băng & xuyên thấu toàn bộ bản đồ.',
      },
      {
        slot: 2,
        id: 't3_thermal_shock',
        name: 'Pháo Nhiệt Hạch Phản Băng',
        keyLabel: '6',
        cooldownSec: 8.5,
        color: '#ffa94d',
        iconKind: 'fire',
        summary: 'Kích nổ 12 đạn Lửa + 12 đạn Băng gây sát thương phản ứng liên hoàn.',
      },
      {
        slot: 3,
        id: 't3_glacier_shells',
        name: 'Đạn Bạc Phá Giáp',
        keyLabel: '7',
        cooldownSec: 7.5,
        color: '#e7f5ff',
        iconKind: 'shell',
        summary: 'Xả 14 viên đạn pháo Bạc tốc độ cực cao xuyên 99 mục tiêu.',
      },
      {
        slot: 4,
        id: 't3_ice_citadel',
        name: 'Pháo Đài Băng Vĩnh Cửu',
        keyLabel: '8',
        cooldownSec: 13.0,
        color: '#a5f3fc',
        iconKind: 'armor',
        summary: 'Hồi ngay 25% HP, bật khiên bất tử 4.5s & đóng băng 280px quanh xe.',
      },
    ],
  },
  {
    id: 'tank_plasma_aegis',
    name: 'XE TĂNG QUANG TỬ LASER VIP',
    tag: 'XE TĂNG #4 · 12 Ô SÚNG',
    badgeColor: '#cc5de8',
    unlockCost: 340000,
    upgradeBaseCost: 78000,
    speedBonus: 66,
    hpBonus: 680,
    dmgMult: 2.85,
    weaponSlotsCount: 12,
    bodyColor: '#2d1657',
    trimColor: '#00f0ff',
    isNew: true,
    isTank: true,
    baseArmorPct: 0.36,
    tankAmmoBonus: 4.0,
    desc: 'Siêu tăng công nghệ tương lai: 12 ô gắn súng từ kho, giáp năng lượng +36%, bắn chùm Laser vệ tinh & đạn hỗn hợp 4 hệ siêu mạnh!',
    specialSkill: {
      name: 'Quang Tử Đại Pháo',
      keyLabel: 'SPACE',
      cooldownSec: 8.5,
      badgeColor: '#cc5de8',
      summary: 'Bật Aegis 4s + bắn 8 tia Laser 360° và 12 cầu Plasma nổ hủy diệt!',
    },
    tankSkills: [
      {
        slot: 0,
        id: 't4_orbital_laser',
        name: 'Chùm Laser Vệ Tinh 360°',
        keyLabel: '4',
        cooldownSec: 6.0,
        color: '#00f0ff',
        iconKind: 'laser',
        summary: 'Bắn 12 tia Laser Quang Tử quét xoay 360° cắt đứt mọi đội hình quái.',
      },
      {
        slot: 1,
        id: 't4_quad_element',
        name: 'Mưa Đạn Hỗn Hợp 4 Hệ',
        keyLabel: '5',
        cooldownSec: 6.5,
        color: '#e599f7',
        iconKind: 'barrage',
        summary: 'Phóng đồng thời 24 viên gồm Laser + Đạn Băng + Đạn Lửa + Pháo thường!',
      },
      {
        slot: 2,
        id: 't4_cryo_tesla',
        name: 'Lồng Băng Điện Từ',
        keyLabel: '6',
        cooldownSec: 8.0,
        color: '#74c0fc',
        iconKind: 'ice',
        summary: 'Đóng băng diện rộng & giật 12 tia sét cao áp xuyên qua Boss.',
      },
      {
        slot: 3,
        id: 't4_plasma_nuke',
        name: 'Siêu Pháo Plasma Hủy Diệt',
        keyLabel: '7',
        cooldownSec: 9.0,
        color: '#ff6b6b',
        iconKind: 'fire',
        summary: 'Nã 8 quả cầu Plasma + lửa địa ngục kích nổ diện rộng sát thương cực đại.',
      },
      {
        slot: 4,
        id: 't4_aegis_protocol',
        name: 'Khiên Năng Lượng Aegis',
        keyLabel: '8',
        cooldownSec: 12.5,
        color: '#ffd43b',
        iconKind: 'armor',
        summary: 'Bất tử 5s + tăng +100% tốc độ bắn pháo tăng & đẩy văng toàn bộ đạn quái.',
      },
    ],
  },
  {
    id: 'tank_apocalypse_king',
    name: 'SIÊU XE TĂNG ĐẾ VƯƠNG TẬN THẾ',
    tag: 'XE TĂNG #5 · 14 Ô SÚNG VIP',
    badgeColor: '#ffd43b',
    unlockCost: 490000,
    upgradeBaseCost: 110000,
    speedBonus: 76,
    hpBonus: 920,
    dmgMult: 3.4,
    weaponSlotsCount: 14,
    bodyColor: '#16121b',
    trimColor: '#ffd43b',
    isNew: true,
    isTank: true,
    baseArmorPct: 0.42,
    tankAmmoBonus: 4.8,
    desc: 'VUA CỦA MỌI CHIẾN XA: 14 ô gắn súng trực tiếp, giáp Hoàng Kim +42%, 4 nòng pháo Laser/Băng/Lửa/Pháo Thần sát thương hủy diệt tối thượng!',
    specialSkill: {
      name: 'Thần Uy Hoàng Gia',
      keyLabel: 'SPACE',
      cooldownSec: 8.0,
      badgeColor: '#ffd43b',
      summary: 'Bất tử 4.5s, hồi 20% HP & khai hỏa bão pháo 4 hệ 360° nghiền nát chiến trường!',
    },
    tankSkills: [
      {
        slot: 0,
        id: 't5_royal_barrage',
        name: 'Thiên Pháo Hoàng Gia',
        keyLabel: '4',
        cooldownSec: 5.0,
        color: '#ffd43b',
        iconKind: 'barrage',
        summary: 'Bắn 28 đạn pháo hạng nặng + Băng + Lửa + Laser bủa vây toàn màn hình!',
      },
      {
        slot: 1,
        id: 't5_emperor_beam',
        name: 'Tia Hủy Diệt Đế Vương',
        keyLabel: '5',
        cooldownSec: 6.0,
        color: '#00f0ff',
        iconKind: 'laser',
        summary: 'Phóng đại chùm 7 tia Laser Vàng-Lam cực đại xuyên phá mọi Boss.',
      },
      {
        slot: 2,
        id: 't5_absolute_zero',
        name: 'Kỷ Băng Hà Tuyệt Đối',
        keyLabel: '6',
        cooldownSec: 8.0,
        color: '#a5f3fc',
        iconKind: 'ice',
        summary: 'Đóng băng 360px trong 4s & giáng 18 mảnh băng vĩnh cửu.',
      },
      {
        slot: 3,
        id: 't5_inferno_apocalypse',
        name: 'Bão Lửa Địa Ngục Tận Thế',
        keyLabel: '7',
        cooldownSec: 8.5,
        color: '#ff2a4b',
        iconKind: 'fire',
        summary: 'Rải 8 hồ dung nham & 18 hỏa cầu rồng thiêu rụi toàn bộ quái.',
      },
      {
        slot: 4,
        id: 't5_immortal_emperor',
        name: 'Đế Vương Bất Khả Xâm Phạm',
        keyLabel: '8',
        cooldownSec: 13.0,
        color: '#ffe066',
        iconKind: 'nuke',
        summary: 'Bất tử 6s, hồi 35% HP, tăng gấp đôi tốc độ bắn pháo tăng & nổ chấn động!',
      },
    ],
  },
  {
    id: 'tank_titanium_fortress',
    name: 'PHÁO ĐÀI TITAN BỌC THÉP',
    tag: 'XE TĂNG MỚI #6 · SIÊU GIÁP',
    badgeColor: '#ced4da',
    unlockCost: 620000,
    upgradeBaseCost: 135000,
    speedBonus: 68,
    hpBonus: 1450,
    dmgMult: 3.85,
    weaponSlotsCount: 15,
    bodyColor: '#495057',
    trimColor: '#e9ecef',
    isNew: true,
    isTank: true,
    baseArmorPct: 0.54,
    tankAmmoBonus: 5.5,
    desc: 'Pháo đài xe tăng thép Titan bọc kín 360°! Giáp +54%, 15 ô gắn súng, chịu đạn cực trâu phát tiếng thép keng keng!',
    specialSkill: {
      name: 'Bức Tường Thép Titan',
      keyLabel: 'SPACE',
      cooldownSec: 9.0,
      badgeColor: '#dee2e6',
      summary: 'Khóa giáp thép phản đòn 5s, đẩy lùi mọi quái & bắn 20 đạn xuyên thép!',
    },
  },
  {
    id: 'tank_dread_behemoth',
    name: 'QUÁI VẬT THIẾT GIÁP DREADNOUGHT',
    tag: 'XE TĂNG MỚI #7 · HẠNG NẶNG',
    badgeColor: '#ff4d4f',
    unlockCost: 850000,
    upgradeBaseCost: 175000,
    speedBonus: 72,
    hpBonus: 2100,
    dmgMult: 4.35,
    weaponSlotsCount: 16,
    bodyColor: '#2d0a0e',
    trimColor: '#ff6b6b',
    isNew: true,
    isTank: true,
    baseArmorPct: 0.62,
    tankAmmoBonus: 6.4,
    desc: 'Cỗ máy chiến tranh hủy diệt bọc giáp phản ứng nổ. Giáp +62%, pháo đôi siêu nặng nổ rung chuyển cả chiến trường!',
    specialSkill: {
      name: 'Oanh Tạc Hủy Diệt',
      keyLabel: 'SPACE',
      cooldownSec: 8.5,
      badgeColor: '#ff4d4f',
      summary: 'Xả 12 quả pháo nổ + 6 tia Laser Đỏ quanh xe, tăng mạnh tốc bắn!',
    },
  },
  {
    id: 'tank_omega_citadel',
    name: 'SIÊU THÀNH TRÌ OMEGA TỐI THƯỢNG',
    tag: 'XE TĂNG MỚI #8 · THẦN THOẠI',
    badgeColor: '#00f0ff',
    unlockCost: 1200000,
    upgradeBaseCost: 240000,
    speedBonus: 84,
    hpBonus: 3200,
    dmgMult: 5.2,
    weaponSlotsCount: 18,
    bodyColor: '#0c1f2e',
    trimColor: '#38bdf8',
    isNew: true,
    isTank: true,
    baseArmorPct: 0.72,
    tankAmmoBonus: 7.5,
    desc: 'CHIẾN XA CỨNG NHẤT TOÀN GAME! Giáp năng lượng thép +72%, HP xe siêu khủng +3200, 18 ô súng hủy diệt mọi Boss!',
    specialSkill: {
      name: 'Phán Quyết Thành Trì Omega',
      keyLabel: 'SPACE',
      cooldownSec: 7.5,
      badgeColor: '#00f0ff',
      summary: 'Kích hoạt khiên bất tử Omega 6s, hồi 40% HP xe & giáng 8 cột sét laser!',
    },
  },
];

// ==================== 20 PURCHASABLE WINGS ====================
export const WINGS: WingConfig[] = [
  { id: 'wing_white_feather', name: 'Cánh Lông Trắng', tag: 'THƯỜNG', rarity: 'COMMON', primaryColor: '#f8f9fa', secondaryColor: '#ced4da', glowColor: '#ffffff', span: 22, style: 'feather', unlockCostCoins: 1500, unlockCostDiamonds: 15, hpBonus: 40, dmgPctBonus: 0.05, speedBonus: 12, armorBonus: 0.02, desc: 'Đôi cánh trắng thanh thoát tăng tốc di chuyển nhẹ.' },
  { id: 'wing_crow_shadow', name: 'Cánh Quạ Đen', tag: 'THƯỜNG', rarity: 'COMMON', primaryColor: '#212529', secondaryColor: '#495057', glowColor: '#868e96', span: 24, style: 'feather', unlockCostCoins: 2800, unlockCostDiamonds: 25, hpBonus: 55, dmgPctBonus: 0.07, speedBonus: 16, armorBonus: 0.03, desc: 'Đôi cánh bóng tối nhanh nhẹn của sát thủ.' },
  { id: 'wing_leaf_emerald', name: 'Cánh Lá Đại Ngàn', tag: 'THƯỜNG', rarity: 'COMMON', primaryColor: '#40c057', secondaryColor: '#b2f2bb', glowColor: '#69db7c', span: 25, style: 'feather', unlockCostCoins: 4200, unlockCostDiamonds: 35, hpBonus: 80, dmgPctBonus: 0.08, speedBonus: 18, armorBonus: 0.03, desc: 'Đôi cánh thần mộc từ rừng cổ thụ.' },
  { id: 'wing_bronze_falcon', name: 'Cánh Ưng Đồng Cổ', tag: 'THƯỜNG', rarity: 'COMMON', primaryColor: '#b08968', secondaryColor: '#e6b84c', glowColor: '#ffd43b', span: 26, style: 'feather', unlockCostCoins: 6000, unlockCostDiamonds: 45, hpBonus: 95, dmgPctBonus: 0.1, speedBonus: 20, armorBonus: 0.04, desc: 'Cánh kim loại đồng tăng độ bền giáp.' },
  { id: 'wing_bat_crimson', name: 'Cánh Dơi Huyết Nguyệt', tag: 'HIẾM', rarity: 'RARE', primaryColor: '#8b0024', secondaryColor: '#ff4d6d', glowColor: '#ff6b6b', span: 28, style: 'bat', unlockCostCoins: 12000, unlockCostDiamonds: 65, hpBonus: 130, dmgPctBonus: 0.14, speedBonus: 24, armorBonus: 0.05, desc: 'Đôi cánh quỷ hút máu mang sắc đỏ thẫm.' },
  { id: 'wing_frost_crystal', name: 'Cánh Pha Lê Băng', tag: 'HIẾM', rarity: 'RARE', primaryColor: '#339af0', secondaryColor: '#d0ebff', glowColor: '#74c0fc', span: 29, style: 'crystal', unlockCostCoins: 18000, unlockCostDiamonds: 80, hpBonus: 160, dmgPctBonus: 0.16, speedBonus: 26, armorBonus: 0.06, desc: 'Tinh thể băng lấp lánh cứng như thép.' },
  { id: 'wing_storm_volt', name: 'Cánh Sấm Sét Xanh', tag: 'HIẾM', rarity: 'RARE', primaryColor: '#0ca678', secondaryColor: '#66d9e8', glowColor: '#00f0ff', span: 30, style: 'crystal', unlockCostCoins: 24000, unlockCostDiamonds: 95, hpBonus: 180, dmgPctBonus: 0.18, speedBonus: 32, armorBonus: 0.06, desc: 'Tia điện chạy dọc sải cánh siêu tốc.' },
  { id: 'wing_amber_phoenix', name: 'Cánh Phượng Hoàng Vàng', tag: 'HIẾM', rarity: 'RARE', primaryColor: '#f08c00', secondaryColor: '#ffe066', glowColor: '#ffd43b', span: 31, style: 'flame', unlockCostCoins: 32000, unlockCostDiamonds: 120, hpBonus: 210, dmgPctBonus: 0.22, speedBonus: 30, armorBonus: 0.07, desc: 'Lông vũ cháy rực hồi sinh dũng khí.' },
  { id: 'wing_cyber_neon', name: 'Cánh Cơ Khí Neon', tag: 'SỬ THI', rarity: 'EPIC', primaryColor: '#1971c2', secondaryColor: '#00f0ff', glowColor: '#38bdf8', span: 32, style: 'cyber', unlockCostCoins: 48000, unlockCostDiamonds: 160, hpBonus: 260, dmgPctBonus: 0.26, speedBonus: 38, armorBonus: 0.09, desc: 'Động cơ phản lực cánh thép tương lai.' },
  { id: 'wing_violet_eclipse', name: 'Cánh Nhật Thực Tím', tag: 'SỬ THI', rarity: 'EPIC', primaryColor: '#5f3dc4', secondaryColor: '#e599f7', glowColor: '#cc5de8', span: 33, style: 'void', unlockCostCoins: 65000, unlockCostDiamonds: 190, hpBonus: 300, dmgPctBonus: 0.3, speedBonus: 36, armorBonus: 0.1, desc: 'Năng lượng bóng tối bao quanh từng sải cánh.' },
  { id: 'wing_inferno_dragon', name: 'Cánh Hỏa Long', tag: 'SỬ THI', rarity: 'EPIC', primaryColor: '#c92a2a', secondaryColor: '#ff922b', glowColor: '#ff6b6b', span: 34, style: 'bat', unlockCostCoins: 85000, unlockCostDiamonds: 230, hpBonus: 360, dmgPctBonus: 0.35, speedBonus: 38, armorBonus: 0.11, desc: 'Sải cánh rồng lửa uy nghi khổng lồ.' },
  { id: 'wing_toxic_hydra', name: 'Cánh Độc Xà Lục Bảo', tag: 'SỬ THI', rarity: 'EPIC', primaryColor: '#2b8a3e', secondaryColor: '#a9e34b', glowColor: '#51cf66', span: 34, style: 'bat', unlockCostCoins: 105000, unlockCostDiamonds: 260, hpBonus: 410, dmgPctBonus: 0.38, speedBonus: 40, armorBonus: 0.12, desc: 'Đôi cánh chứa nọc độc ăn mòn kẻ thù.' },
  { id: 'wing_steel_valkyrie', name: 'Cánh Chiến Thần Thép', tag: 'HUYỀN THOẠI', rarity: 'LEGENDARY', primaryColor: '#868e96', secondaryColor: '#ffd43b', glowColor: '#f8f9fa', span: 36, style: 'cyber', unlockCostCoins: 145000, unlockCostDiamonds: 320, hpBonus: 520, dmgPctBonus: 0.44, speedBonus: 44, armorBonus: 0.16, desc: 'Mỗi lưỡi cánh là một thanh kiếm thép sắc bén.' },
  { id: 'wing_sakura_spirit', name: 'Cánh Anh Đào Thần', tag: 'HUYỀN THOẠI', rarity: 'LEGENDARY', primaryColor: '#f06595', secondaryColor: '#ffdeeb', glowColor: '#fcc2d7', span: 36, style: 'feather', unlockCostCoins: 175000, unlockCostDiamonds: 360, hpBonus: 580, dmgPctBonus: 0.48, speedBonus: 48, armorBonus: 0.15, desc: 'Cánh hoa phát sáng bay lượn cực đẹp mắt.' },
  { id: 'wing_thunder_emperor', name: 'Cánh Lôi Đế Tối Cao', tag: 'HUYỀN THOẠI', rarity: 'LEGENDARY', primaryColor: '#fab005', secondaryColor: '#74c0fc', glowColor: '#ffe066', span: 38, style: 'crystal', unlockCostCoins: 220000, unlockCostDiamonds: 420, hpBonus: 680, dmgPctBonus: 0.55, speedBonus: 54, armorBonus: 0.17, desc: 'Cặp cánh mang uy lực sấm sét trời cao.' },
  { id: 'wing_blood_seraph', name: 'Cánh Lục Dực Huyết Ma', tag: 'HUYỀN THOẠI', rarity: 'LEGENDARY', primaryColor: '#450a0a', secondaryColor: '#ff1e3c', glowColor: '#ff4d6d', span: 39, style: 'bat', unlockCostCoins: 280000, unlockCostDiamonds: 500, hpBonus: 820, dmgPctBonus: 0.65, speedBonus: 52, armorBonus: 0.19, desc: 'Biểu tượng quyền lực đỏ rực giữa chiến trường.' },
  { id: 'wing_solar_archangel', name: 'Cánh Đại Thiên Thần', tag: 'THẦN THOẠI', rarity: 'MYTHIC', primaryColor: '#ffd43b', secondaryColor: '#ffffff', glowColor: '#fff3bf', span: 42, style: 'divine', unlockCostCoins: 380000, unlockCostDiamonds: 650, hpBonus: 1050, dmgPctBonus: 0.78, speedBonus: 58, armorBonus: 0.22, desc: 'Đôi cánh ánh sáng thần thánh tỏa hào quang vàng.' },
  { id: 'wing_abyss_overlord', name: 'Cánh Ma Vương Vực Thẳm', tag: 'THẦN THOẠI', rarity: 'MYTHIC', primaryColor: '#0c0b10', secondaryColor: '#9c36b5', glowColor: '#ff1e3c', span: 43, style: 'void', unlockCostCoins: 520000, unlockCostDiamonds: 820, hpBonus: 1350, dmgPctBonus: 0.92, speedBonus: 62, armorBonus: 0.25, desc: 'Đôi cánh xé toạc không gian của Chúa Tể Hắc Ám.' },
  { id: 'wing_galaxy_eternal', name: 'Cánh Ngân Hà Vĩnh Cửu', tag: 'THẦN THOẠI', rarity: 'MYTHIC', primaryColor: '#1d4ed8', secondaryColor: '#38bdf8', glowColor: '#e599f7', span: 45, style: 'crystal', unlockCostCoins: 750000, unlockCostDiamonds: 1050, hpBonus: 1750, dmgPctBonus: 1.12, speedBonus: 68, armorBonus: 0.28, desc: 'Chứa đựng sức mạnh của hàng triệu vì sao.' },
  { id: 'wing_supreme_god', name: 'Cánh Chí Tôn Tối Thượng', tag: 'TỐI THƯỢNG', rarity: 'MYTHIC', primaryColor: '#fff3bf', secondaryColor: '#00f0ff', glowColor: '#ffd43b', span: 48, style: 'divine', unlockCostCoins: 1100000, unlockCostDiamonds: 1400, hpBonus: 2400, dmgPctBonus: 1.45, speedBonus: 78, armorBonus: 0.34, desc: 'Đôi cánh mạnh nhất vũ trụ — bứt phá mọi giới hạn!' },
];

export function getWingById(id?: string): WingConfig | null {
  if (!id || id === 'none') return null;
  return WINGS.find((w) => w.id === id) || null;
}

// ==================== PHASE 2 (THỨC TỈNH) PER HERO ====================
export const HERO_PHASE2_COSTS: Record<HeroId, { coins: number; diamonds: number; title: string; color: string; desc: string }> = {
  warrior: { coins: 45000, diamonds: 120, title: 'Chiến Thần Bất Diệt II', color: '#ff6b6b', desc: 'Khi chết bay lên nổ sáng → HP x2.2, +80% Dame, +35% Giáp thép!' },
  ranger: { coins: 65000, diamonds: 160, title: 'Thần Tiễn Hoàng Kim II', color: '#69db7c', desc: 'Khi chết bay lên nổ sáng → HP x2.2, +85% Dame, +35% Tốc chạy!' },
  thief: { coins: 85000, diamonds: 200, title: 'Quỷ Ảnh Tốc Độ II', color: '#e599f7', desc: 'Khi chết bay lên nổ sáng → HP x2.2, +95% Dame, +40% Tốc chạy!' },
  wizard: { coins: 75000, diamonds: 180, title: 'Đại Pháp Sư Thái Dương II', color: '#74c0fc', desc: 'Khi chết bay lên nổ sáng → HP x2.2, +90% Dame phép, +30% Giáp!' },
  paladin: { coins: 120000, diamonds: 260, title: 'Thánh Hoàng Kim Quang II', color: '#ffd43b', desc: 'Khi chết bay lên nổ sáng → HP x2.4, +85% Dame, +40% Giáp thánh!' },
  celestial_god: { coins: 240000, diamonds: 450, title: 'Thiên Đế Vô Cực II', color: '#38bdf8', desc: 'Khi chết bay lên nổ sáng → HP x2.5, +110% Dame, +38% Giáp thần!' },
  abyss_sovereign: { coins: 480000, diamonds: 800, title: 'Chúa Tể Hắc Ám Tối Thượng II', color: '#ff1e3c', desc: 'Khi chết bay lên nổ sáng → HP x2.8, +130% Dame, +42% Giáp vực thẳm!' },
  eclipse_valkyrie: { coins: 340000, diamonds: 580, title: 'Nhật Thực Song Thần Tối Thượng II', color: '#c084fc', desc: 'Khi chết bay lên nổ sáng → HP x2.6, +120% Dame, hồi năng lượng Nhật Thực x2!' },
};

export const VEHICLE_AUX_GUNS: VehicleAuxGunConfig[] = [
  {
    id: 'aux_gatling',
    name: 'Súng Máy Phụ Gắn Xe',
    tag: 'HỖ TRỢ · LIÊN THANH',
    badgeColor: '#ffd43b',
    barrelColor: '#ced4da',
    coreColor: '#ffe066',
    unlockCost: 8000,
    upgradeBaseCost: 7000,
    cooldownSec: 0.42,
    dmgMult: 0.95,
    desc: 'Ụ súng máy xoay gắn trên nóc xe tự động khóa quái gần nhất bắn yểm trợ liên thanh.',
  },
  {
    id: 'aux_flame',
    name: 'Súng Lửa Phụ Gắn Xe',
    tag: 'HỖ TRỢ · PHUN LỬA',
    badgeColor: '#ff6b6b',
    barrelColor: '#e8590c',
    coreColor: '#ffa94d',
    unlockCost: 18000,
    upgradeBaseCost: 11000,
    cooldownSec: 0.55,
    dmgMult: 1.35,
    desc: 'Phun luồng cầu lửa nóng rực từ tháp pháo xe & rải hồ lửa thiêu cháy bầy quái truy đuổi.',
  },
  {
    id: 'aux_electric',
    name: 'Súng Điện Tesla Gắn Xe',
    tag: 'HỖ TRỢ · SẤM SÉT',
    badgeColor: '#b197fc',
    barrelColor: '#7950f2',
    coreColor: '#d0bfff',
    unlockCost: 24000,
    upgradeBaseCost: 14000,
    cooldownSec: 0.72,
    dmgMult: 1.55,
    desc: 'Cuộn cao áp gắn trên xe tự động phóng tia sét chuỗi giật 5–8 mục tiêu kèm làm choáng!',
  },
  {
    id: 'aux_laser',
    name: 'Súng Laser Phụ Gắn Xe',
    tag: 'HỖ TRỢ · TIA LASER',
    badgeColor: '#00f0ff',
    barrelColor: '#22b8cf',
    coreColor: '#a5f3fc',
    unlockCost: 32000,
    upgradeBaseCost: 18000,
    cooldownSec: 0.78,
    dmgMult: 1.95,
    desc: 'Tháp pháo Laser quang năng gắn trên xe bắn chùm tia Laser xuyên thẳng toàn bộ đội hình quái!',
  },
  {
    id: 'aux_abyss_beam',
    name: 'Pháo Hắc Quang Hỗ Trợ',
    tag: 'HỖ TRỢ · TỐI THƯỢNG',
    badgeColor: '#ff2a4b',
    barrelColor: '#21131d',
    coreColor: '#ff2a4b',
    unlockCost: 65000,
    upgradeBaseCost: 28000,
    cooldownSec: 0.68,
    dmgMult: 2.45,
    desc: 'Siêu pháo gắn xe bắn tia Laser Hắc Ám kết hợp cầu nổ hút quái hỗ trợ mọi thế đánh!',
  },
];

export function getVehicleAuxGunById(id?: VehicleAuxGunId | string): VehicleAuxGunConfig | null {
  if (!id || id === 'none') return null;
  return VEHICLE_AUX_GUNS.find((g) => g.id === id) || null;
}

export function getVehicleAuxGunUpgradeCost(cfg: VehicleAuxGunConfig, lv: number): number {
  return Math.round(cfg.upgradeBaseCost * Math.pow(1.48, Math.max(0, lv - 1)));
}

export function getVehicleAuxGunComputedStats(st: PersistentState, id: VehicleAuxGunId) {
  const cfg = getVehicleAuxGunById(id);
  if (!cfg) return null;
  const lv = st.vehicleAuxGunLevels?.[cfg.id] || 1;
  const vehStats = getEquippedVehicleStats(st);
  const dmgMult = cfg.dmgMult * (1 + (lv - 1) * 0.24) * (1 + (vehStats.dmgMult - 1) * 0.45);
  const cooldownSec = Math.max(0.22, cfg.cooldownSec * Math.max(0.5, 1 - (lv - 1) * 0.045));
  return { cfg, lv, dmgMult, cooldownSec };
}

export function getEquippedVehicleAuxGunStats(st: PersistentState) {
  return getVehicleAuxGunComputedStats(st, st.vehicleAuxGunId || 'none');
}

export const GUNS: GunConfig[] = [
  {
    id: 'pistol_silver',
    name: 'SÚNG LỤC BẠC',
    tag: 'CÂN BẰNG',
    badgeColor: '#dee2e6',
    unlockCost: 0,
    upgradeBaseCost: 14000,
    dmgMult: 1.0,
    fireRateMult: 1.0,
    pellets: 1,
    spread: 0,
    bulletColor: '#ffe066',
    bulletRadius: 6,
    desc: 'Khẩu lục bạc tinh xảo nòng khắc rãnh, bắn chuẩn xác mọi tình huống.',
    specialSkill: {
      name: 'Phát Bắn Chí Tử',
      triggerEveryShots: 5,
      badgeColor: '#ffd43b',
      summary: 'Mỗi phát thứ 5 bắn Đạn Bạc Hoàng Kim khổng lồ, chắc chắn Chí Mạng (x2.5 ST) & xuyên 6 mục tiêu.',
    },
    activeSkill: {
      name: 'Loạt Đạn Hoàng Kim',
      keyLabel: 'R',
      cooldownSec: 6.5,
      badgeColor: '#ffd43b',
      summary: 'Bắn tức thì 7 viên Đạn Bạc Chí Tử xuyên thẳng hướng quái gần nhất.',
    },
  },
  {
    id: 'shotgun_storm',
    name: 'SÚNG SĂN 5 NÒNG',
    tag: 'NỔ TỎA',
    badgeColor: '#ff922b',
    unlockCost: 38000,
    upgradeBaseCost: 20000,
    dmgMult: 0.78,
    fireRateMult: 0.85,
    pellets: 5,
    spread: 0.44,
    bulletColor: '#ffa94d',
    bulletRadius: 6,
    desc: 'Nả 5 viên đạn tỏa hình quạt càn quét bầy quái áp sát.',
    specialSkill: {
      name: 'Mưa Đạn Chấn Động',
      triggerEveryShots: 4,
      badgeColor: '#ff922b',
      summary: 'Mỗi loạt thứ 4 phóng thêm 9 mảnh đạn tầm gần cực mạnh kèm lực đẩy lùi quái.',
    },
    activeSkill: {
      name: 'Pháo Hoa Đạn Ghém',
      keyLabel: 'R',
      cooldownSec: 7.5,
      badgeColor: '#ff922b',
      summary: 'Nổ tung 22 mảnh đạn tỏa vòng cung 360° hất văng toàn bộ quái áp sát.',
    },
  },
  {
    id: 'smg_viper',
    name: 'LIÊN THANH VIPER',
    tag: 'TỐC ĐỘ',
    badgeColor: '#69db7c',
    unlockCost: 55000,
    upgradeBaseCost: 24000,
    dmgMult: 0.65,
    fireRateMult: 1.88,
    pellets: 1,
    spread: 0.08,
    bulletColor: '#8ce99a',
    bulletRadius: 5,
    desc: 'Bắn xả đạn cực nhanh, áp đảo tốc độ dọn quái liên tục.',
    specialSkill: {
      name: 'Độc Tố Viper 360°',
      triggerEveryShots: 14,
      badgeColor: '#69db7c',
      summary: 'Đạn tẩm độc rút máu theo giây; mỗi 14 phát bung vòng 12 viên đạn độc quanh xe.',
    },
    activeSkill: {
      name: 'Mưa Độc Xuyên Tâm',
      keyLabel: 'R',
      cooldownSec: 7.5,
      badgeColor: '#69db7c',
      summary: 'Bung 24 viên đạn độc xoáy tròn quanh xe & rải sương độc làm chậm bầy quái.',
    },
  },
  {
    id: 'flame_blaster',
    name: 'SÚNG PHUN LỬA',
    tag: 'HỎA DIỆM',
    badgeColor: '#ff6b6b',
    unlockCost: 78000,
    upgradeBaseCost: 30000,
    dmgMult: 1.15,
    fireRateMult: 1.15,
    pellets: 2,
    spread: 0.16,
    bulletColor: '#ff922b',
    bulletRadius: 8,
    isFireball: true,
    aoeRadius: 44,
    desc: 'Bắn đạn lửa rực cháy kèm bình áp suất kép và nổ lan diện rộng.',
    specialSkill: {
      name: 'Biển Lửa Địa Ngục',
      triggerEveryShots: 4,
      badgeColor: '#ff6b6b',
      summary: 'Mỗi phát thứ 4 bắn cầu lửa cỡ lớn để lại vùng nham thạch thiêu đốt trên mặt đất.',
    },
    activeSkill: {
      name: 'Vòng Xoáy Dung Nham',
      keyLabel: 'R',
      cooldownSec: 8.5,
      badgeColor: '#ff6b6b',
      summary: 'Phóng 8 cầu lửa đại bác nổ lan tạo 6 vùng dung nham thiêu rụi chiến trường.',
    },
  },
  {
    id: 'plasma_cannon',
    name: 'ĐẠI PHÁO PLASMA',
    tag: 'XUYÊN PHÁ',
    badgeColor: '#74c0fc',
    unlockCost: 105000,
    upgradeBaseCost: 36000,
    dmgMult: 1.68,
    fireRateMult: 0.92,
    pellets: 1,
    spread: 0,
    bulletColor: '#66d9e8',
    bulletRadius: 10,
    pierceBonus: 2,
    desc: 'Năng lượng plasma lõi xanh cực mạnh, xuyên qua nhiều kẻ địch trên đường bay.',
    specialSkill: {
      name: 'Hố Đen Plasma',
      triggerEveryShots: 4,
      badgeColor: '#66d9e8',
      summary: 'Mỗi phát thứ 4 tạo Lõi Kỳ Dị hút quái vật vào tâm điểm rồi nổ dây chuyền.',
    },
    activeSkill: {
      name: 'Siêu Hố Đen Hủy Diệt',
      keyLabel: 'R',
      cooldownSec: 9.5,
      badgeColor: '#66d9e8',
      summary: 'Tạo ngay 3 Hố Đen Plasma lớn quanh đám quái đông nhất, hút & nổ tung sát thương cực đại!',
    },
  },
  {
    id: 'railgun_hyper',
    name: 'ĐIỆN TỪ RAILGUN',
    tag: 'SÚNG MỚI · XUYÊN TÂM',
    badgeColor: '#3bc9db',
    unlockCost: 92000,
    upgradeBaseCost: 34000,
    dmgMult: 1.85,
    fireRateMult: 0.88,
    pellets: 1,
    spread: 0,
    bulletColor: '#99e9f2',
    bulletRadius: 8,
    pierceBonus: 6,
    isNew: true,
    desc: 'Súng trường điện từ nòng dài siêu thanh, bắn tia năng lượng xuyên thẳng hàng dài quái.',
    specialSkill: {
      name: 'Tia Xuyên Siêu Thanh',
      triggerEveryShots: 4,
      badgeColor: '#3bc9db',
      summary: 'Mỗi phát thứ 4 phóng chùm tia Railgun tức thời xuyên toàn màn hình gây 240% sát thương.',
    },
    activeSkill: {
      name: 'Xung Pháo Hủy Diệt',
      keyLabel: 'R',
      cooldownSec: 7.5,
      badgeColor: '#3bc9db',
      summary: 'Khai hỏa 3 luồng tia Railgun siêu đại hình quạt xuyên thẳng bản đồ & làm choáng 1.8s!',
    },
  },
  {
    id: 'gatling_vulcan',
    name: 'SÚNG MÁY 6 NÒNG VULCAN',
    tag: 'SÚNG MỚI · BÃO ĐẠN',
    badgeColor: '#fcc419',
    unlockCost: 115000,
    upgradeBaseCost: 38000,
    dmgMult: 0.62,
    fireRateMult: 2.35,
    pellets: 2,
    spread: 0.14,
    bulletColor: '#ffe066',
    bulletRadius: 5,
    isNew: true,
    desc: 'Khẩu 6 nòng xoay công nghiệp hạng nặng, dội cơn mưa đạn dày đặc không ngớt.',
    specialSkill: {
      name: 'Đạn Xuyên Giáp Nóng Đỏ',
      triggerEveryShots: 12,
      badgeColor: '#fcc419',
      summary: 'Mỗi 12 phát bắn loạt 5 viên đạn cháy nổ xuyên 4 mục tiêu liên tiếp.',
    },
    activeSkill: {
      name: 'Bão Đạn Quá Tải',
      keyLabel: 'R',
      cooldownSec: 8.0,
      badgeColor: '#fcc419',
      summary: 'Kích hoạt Quá Tải 3.5s: +110% tốc bắn & tự động xả đạn xoay vòng 360° liên tục!',
    },
  },
  {
    id: 'cryo_launcher',
    name: 'PHÁO BĂNG VĨNH CỬU',
    tag: 'SÚNG MỚI · ĐÓNG BĂNG',
    badgeColor: '#74c0fc',
    unlockCost: 135000,
    upgradeBaseCost: 42000,
    dmgMult: 1.25,
    fireRateMult: 1.05,
    pellets: 2,
    spread: 0.18,
    bulletColor: '#a5f3fc',
    bulletRadius: 8,
    aoeRadius: 48,
    isNew: true,
    desc: 'Pháo bắn tinh thể hàn băng phát nổ tạo vùng sương giá làm chậm & đóng băng bầy quái.',
    specialSkill: {
      name: 'Mảnh Băng Vỡ Vụn',
      triggerEveryShots: 4,
      badgeColor: '#74c0fc',
      summary: 'Đạn làm chậm quái; mỗi phát thứ 4 nổ băng diện rộng đóng băng cứng quái trong 1.5s.',
    },
    activeSkill: {
      name: 'Băng Sơn Nổ Vỡ',
      keyLabel: 'R',
      cooldownSec: 8.5,
      badgeColor: '#74c0fc',
      summary: 'Phóng 10 cầu băng lớn tỏa tròn phát nổ để lại vùng sương băng đóng băng toàn bộ quái!',
    },
  },
  {
    id: 'homing_missile',
    name: 'BỆ PHÓNG TÊN LỬA',
    tag: 'SÚNG MỚI · TỰ DẪN',
    badgeColor: '#ff8787',
    unlockCost: 160000,
    upgradeBaseCost: 48000,
    dmgMult: 1.48,
    fireRateMult: 0.96,
    pellets: 2,
    spread: 0.3,
    bulletColor: '#ff6b6b',
    bulletRadius: 8,
    isFireball: true,
    aoeRadius: 56,
    isNew: true,
    desc: 'Ống phóng tên lửa tầm nhiệt quân sự, đầu đạn tự bẻ lái bám đuổi mục tiêu & phát nổ.',
    specialSkill: {
      name: 'Tên Lửa Chùm Tự Dẫn',
      triggerEveryShots: 4,
      badgeColor: '#ff8787',
      summary: 'Mỗi loạt thứ 4 phóng thêm 4 tên lửa tầm nhiệt cực mạnh tự săn đuổi Boss & quái tinh anh.',
    },
    activeSkill: {
      name: 'Mưa Tên Lửa Hủy Diệt',
      keyLabel: 'R',
      cooldownSec: 9.0,
      badgeColor: '#ff8787',
      summary: 'Phóng 14 quả tên lửa tầm nhiệt bay vút ra tứ phía tự khóa & nổ tan nát mọi mục tiêu!',
    },
  },
  {
    id: 'tesla_coil',
    name: 'SÚNG PHÓNG SÉT TESLA',
    tag: 'SÚNG MỚI · LÔI ĐIỆN',
    badgeColor: '#b197fc',
    unlockCost: 185000,
    upgradeBaseCost: 54000,
    dmgMult: 1.55,
    fireRateMult: 1.2,
    pellets: 1,
    spread: 0,
    bulletColor: '#d0bfff',
    bulletRadius: 9,
    pierceBonus: 2,
    isNew: true,
    desc: 'Vũ khí cuộn đồng hồ quang phóng cầu sét nảy chuỗi điện giật giữa bầy quái vật.',
    specialSkill: {
      name: 'Cầu Sét Nảy Chuỗi',
      triggerEveryShots: 3,
      badgeColor: '#b197fc',
      summary: 'Mỗi phát thứ 3 kích hoạt tia sét chuỗi giật lan 4 mục tiêu & làm choáng nhẹ quái.',
    },
    activeSkill: {
      name: 'Cơn Giông Cao Áp',
      keyLabel: 'R',
      cooldownSec: 8.5,
      badgeColor: '#b197fc',
      summary: 'Tạo trường từ cao áp phóng 18 tia sét chuỗi cực mạnh giật nát toàn bộ quái trên màn hình!',
    },
  },
  {
    id: 'flamethrower_continuous',
    name: 'SÚNG PHUN LỬA LIÊN TỤC',
    tag: 'PHUN LỬA · LIÊN TỤC',
    badgeColor: '#ff6b6b',
    unlockCost: 210000,
    upgradeBaseCost: 60000,
    dmgMult: 1.45,
    fireRateMult: 3.2,
    pellets: 3,
    spread: 0.22,
    bulletColor: '#ff922b',
    bulletRadius: 9,
    isFireball: true,
    aoeRadius: 48,
    isNew: true,
    desc: 'Súng phun lửa áp suất cao phóng dòng hỏa diệm liên tục thiêu đốt mọi kẻ địch trên đường.',
    specialSkill: {
      name: 'Bão Lửa Phừng Phừng',
      triggerEveryShots: 10,
      badgeColor: '#ff6b6b',
      summary: 'Mỗi 10 phát bắn vòng cầu lửa diện rộng thiêu đốt toàn bộ mặt đất.',
    },
    activeSkill: {
      name: 'Biển Lửa Tận Thế',
      keyLabel: 'R',
      cooldownSec: 8.0,
      badgeColor: '#ff6b6b',
      summary: 'Phun sóng lửa cực đại 360 độ thiêu rụi toàn bộ quái vật quanh xe!',
    },
  },
  {
    id: 'laser_cannon_super',
    name: 'ĐẠI PHÁO LASER TỐI THƯỢNG',
    tag: 'SIÊU LASER · HỦY DIỆT',
    badgeColor: '#00f0ff',
    unlockCost: 260000,
    upgradeBaseCost: 72000,
    dmgMult: 3.2,
    fireRateMult: 1.1,
    pellets: 1,
    spread: 0,
    bulletColor: '#66d9e8',
    bulletRadius: 12,
    pierceBonus: 10,
    isNew: true,
    desc: 'Đại pháo năng lượng laser hội tụ tối thượng, bắn tia laser thẳng xuyên màn hình gây sát thương siêu khủng khiếp.',
    specialSkill: {
      name: 'Tia Hủy Diệt Quang Năng',
      triggerEveryShots: 3,
      badgeColor: '#00f0ff',
      summary: 'Mỗi phát thứ 3 bắn chùm tia laser siêu rộng xuyên thủng toàn bộ kẻ địch.',
    },
    activeSkill: {
      name: 'Khai Hỏa Vô Tận',
      keyLabel: 'R',
      cooldownSec: 7.5,
      badgeColor: '#00f0ff',
      summary: 'Phóng 3 tia laser siêu đại quạt quét sạch toàn bộ chiến trường!',
    },
  },
  {
    id: 'abyss_reaper_cannon',
    name: 'PHÁO TỬ THẦN VỰC SÂU',
    tag: 'ĐỘC QUYỀN · HẮC ÁM',
    badgeColor: '#ff2a4b',
    unlockCost: 650000,
    upgradeBaseCost: 135000,
    dmgMult: 4.1,
    fireRateMult: 1.45,
    pellets: 3,
    spread: 0.24,
    bulletColor: '#ff2a4b',
    bulletRadius: 11,
    pierceBonus: 8,
    aoeRadius: 68,
    isNew: true,
    heroRestricted: 'abyss_sovereign',
    desc: 'Đại pháo bóng tối nã chùm cầu Hắc Ám Đỏ & nhát chém hủy diệt chuyên dụng của Chúa Tể Hắc Ám.',
    specialSkill: {
      name: 'Trảm Hắc Ám Liên Hoàn',
      triggerEveryShots: 3,
      badgeColor: '#ff2a4b',
      summary: 'Mỗi 3 phát phóng vòng Trảm Hắc Ám đỏ rực + tạo vùng độc vực sâu nghiền nát Boss.',
    },
    activeSkill: {
      name: 'Hủy Diệt Hắc Ám',
      keyLabel: 'R',
      cooldownSec: 7.0,
      badgeColor: '#ff2a4b',
      summary: 'Phóng 8 Tia Tử Thần Đen Đỏ xuyên toàn bản đồ & giáng 4 vụ nổ Hư Không!',
    },
  },
  {
    id: 'shock_baton',
    name: 'GẬY ĐIỆN TỬ THẦN',
    tag: 'CẬN CHIẾN · CHẠM CHẾT QUÁI',
    badgeColor: '#00f0ff',
    unlockCost: 65000,
    upgradeBaseCost: 26000,
    dmgMult: 2.3,
    fireRateMult: 2.1,
    pellets: 1,
    spread: 0,
    bulletColor: '#00f0ff',
    bulletRadius: 11,
    isMelee: true,
    aoeRadius: 96,
    pierceBonus: 8,
    isNew: true,
    desc: 'Vũ khí cận chiến cao áp! Quét điện xung quanh: chạm vào quái thường sẽ sốc điện CHẾT NGAY LẬP TỨC, giật choáng Boss cực mạnh!',
    specialSkill: {
      name: 'Sốc Điện Tức Tử',
      triggerEveryShots: 1,
      badgeColor: '#00f0ff',
      summary: 'Mỗi nhát vung gậy tạo hồ quang điện giết ngay lập tức quái thường chạm phải & làm choáng Boss 0.8s!',
    },
    activeSkill: {
      name: 'Lưới Sét Cận Chiến 360°',
      keyLabel: 'R',
      cooldownSec: 6.0,
      badgeColor: '#00f0ff',
      summary: 'Bung vòng điện từ bán kính cực đại tiêu diệt tức thì toàn bộ quái thường quanh xe & giật nát Boss!',
    },
  },
  {
    id: 'cryo_laser_beam',
    name: 'SÚNG BĂNG LASER CỰC HÀN',
    tag: 'BĂNG LASER · ĐÓNG BĂNG',
    badgeColor: '#74c0fc',
    unlockCost: 235000,
    upgradeBaseCost: 66000,
    dmgMult: 2.65,
    fireRateMult: 1.55,
    pellets: 2,
    spread: 0.08,
    bulletColor: '#a5f3fc',
    bulletRadius: 10,
    isCryoBeam: true,
    aoeRadius: 56,
    pierceBonus: 12,
    isNew: true,
    desc: 'Phóng luồng tia Laser Băng Giá liên tục xuyên thủng đội hình quái, đóng băng cứng Boss & để lại sương tuyết!',
    specialSkill: {
      name: 'Tia Băng Tuyệt Đối',
      triggerEveryShots: 3,
      badgeColor: '#74c0fc',
      summary: 'Mỗi 3 phát bắn luồng Laser Băng cực đại xuyên bản đồ đóng băng quái vật trong 2.0s!',
    },
    activeSkill: {
      name: 'Quang Tuyến Băng Giá',
      keyLabel: 'R',
      cooldownSec: 7.5,
      badgeColor: '#74c0fc',
      summary: 'Quét 5 tia Laser Băng tỏa quạt đóng băng toàn bộ chiến trường & tạo hồ băng!',
    },
  },
  {
    id: 'void_katana',
    name: 'KIẾM ĐIỆN HƯ KHÔNG',
    tag: 'CẬN CHIẾN · CHÉM ĐẠN',
    badgeColor: '#cc5de8',
    unlockCost: 145000,
    upgradeBaseCost: 44000,
    dmgMult: 2.85,
    fireRateMult: 1.9,
    pellets: 2,
    spread: 0.3,
    bulletColor: '#e599f7',
    bulletRadius: 12,
    isMelee: true,
    aoeRadius: 105,
    pierceBonus: 10,
    isNew: true,
    desc: 'Thanh kiếm điện tử hư không cận chiến: vung trảm rộng kết liễu quái áp sát, chém rụng đạn địch & phóng kiếm khí tím!',
    specialSkill: {
      name: 'Nhát Chém Đoạn Hồn',
      triggerEveryShots: 3,
      badgeColor: '#cc5de8',
      summary: 'Mỗi 3 nhát vung phóng vầng trăng kiếm khí tím xuyên 10 mục tiêu & xóa sạch đạn địch trước mặt!',
    },
    activeSkill: {
      name: 'Bão Kiếm Hư Không',
      keyLabel: 'R',
      cooldownSec: 6.5,
      badgeColor: '#cc5de8',
      summary: 'Chém liên hoàn 12 nhát kiếm điện 360° xung quanh xe xóa sổ toàn bộ đạn & kết liễu quái áp sát!',
    },
  },
];

export const HEROES: HeroConfig[] = [
  {
    id: 'warrior',
    name: 'WARRIOR',
    title: 'Chiến Binh Giáp Thép (Nam)',
    stars: 0,
    unlockCost: 0,
    upgradeCost: 28000,
    maxHp: 220,
    speed: 184,
    baseDmg: 36,
    critChance: 0.14,
    weapon: 'Kiếm Xoay Thép',
    bonusText: '+30% SÁT THƯƠNG CẬN CHIẾN\n+32 MÁU MỖI SAO',
    desc: 'Đại chiến binh nam khoác toàn thân giáp thép nặng, chém quét tầm gần và chịu đòn bền bỉ.',
    specialSkill: {
      name: 'Cuồng Nộ Trảm',
      keyLabel: 'Q',
      cooldownSec: 9.0,
      badgeColor: '#ff6b6b',
      summary: 'Tạo lốc xoáy đại kiếm quay liên tục quanh xe trong 2.4s, chém tan mọi quái áp sát và hồi 15% HP.',
    },
    specialtyBiomeId: 'inferno',
    specialtyBuffDesc: 'Vùng Sở Trường (ĐỊA NGỤC): +45% Máu Tối Đa, Hồi HP nhanh x3, +55% Sát Thương, +25% Tốc Chạy.',
    specialtySkillName: 'Tường Đá Nham Thạch',
    specialtySkillDesc: 'Triệu hồi Bức Tường Đất Đá Bất Hoại chắn đạn & đẩy lùi quái, kèm hàng chông nham thạch nổ tung!',
    palette: { helmet: '#8d9296', visor: '#c7a47c', tunic: '#6f7375', cape: '#b83227', skin: '#f2cba7' },
  },
  {
    id: 'ranger',
    name: 'RANGER',
    title: 'Thống Soái Cung Thủ (Nam)',
    stars: 0,
    unlockCost: 48000,
    upgradeCost: 32000,
    maxHp: 175,
    speed: 220,
    baseDmg: 34,
    critChance: 0.24,
    weapon: 'Cung Tiễn Xuyên Phá',
    bonusText: '+20% TỐC ĐỘ DI CHUYỂN\n+14% TỶ LỆ CHÍ MẠNG',
    desc: 'Kỵ sĩ cung thủ nam mặc giáp rừng sâu, bắn mũi tên xuyên nhiều mục tiêu trên đường.',
    specialSkill: {
      name: 'Bão Tên Xuyên Phá',
      keyLabel: 'Q',
      cooldownSec: 8.5,
      badgeColor: '#69db7c',
      summary: 'Phóng 18 mũi tên ngọc lục bảo tỏa quạt cực nhanh, xuyên thủng hàng dài quái vật và chí mạng cao.',
    },
    specialtyBiomeId: 'desert',
    specialtyBuffDesc: 'Vùng Sở Trường (SA MẠC): +45% Máu Tối Đa, Hồi HP cực nhanh, +55% Sát Thương & miễn gió cát.',
    specialtySkillName: 'Lũy Đá Sa Mạc & Mưa Tên',
    specialtySkillDesc: 'Dựng tường đá chắn bão cát và bắn 24 mũi tên chí mạng xuyên phá xung quanh!',
    palette: { helmet: '#2b8a3e', visor: '#f2cba7', tunic: '#37b24d', cape: '#1e3a29', skin: '#f2cba7' },
  },
  {
    id: 'thief',
    name: 'THIEF',
    title: 'Ảnh Tướng Bóng Đêm (Nam)',
    stars: 0,
    unlockCost: 68000,
    upgradeCost: 38000,
    maxHp: 165,
    speed: 238,
    baseDmg: 32,
    critChance: 0.32,
    weapon: 'Phi Tiêu Bóng Đêm',
    bonusText: '+28% TỶ LỆ CHÍ MẠNG\n+28% TỐC ĐỘ NHẶT EXP',
    desc: 'Nhẫn giả thiết giáp nam tốc độ siêu việt, phóng phi tiêu liên hoàn và gom kinh nghiệm nhanh.',
    specialSkill: {
      name: 'Vũ Điệu Ám Ảnh',
      keyLabel: 'Q',
      cooldownSec: 7.5,
      badgeColor: '#da77f2',
      summary: 'Bung 16 phi tiêu bóng đêm chí mạng 100% tỏa 360° kèm sóng tàng hình miễn sát thương 1.5s.',
    },
    specialtyBiomeId: 'ocean',
    specialtyBuffDesc: 'Vùng Sở Trường (BIỂN KHƠI): +45% Máu Tối Đa, Hồi HP cực nhanh, +55% Sát Thương & +20% Chí Mạng.',
    specialtySkillName: 'San Hô Chắn Đạn & Xúc Tu Biển',
    specialtySkillDesc: 'Dựng tường đá san hô chắn đạn và phóng xúc tu hắc ám chọc xuyên bầy quái!',
    palette: { helmet: '#2d333f', visor: '#ffd43b', tunic: '#1e222a', cape: '#8a1414', skin: '#f2cba7' },
  },
  {
    id: 'wizard',
    name: 'WIZARD',
    title: 'Đại Pháp Sư Cổ Đại (Nam)',
    stars: 0,
    unlockCost: 36000,
    upgradeCost: 28000,
    maxHp: 160,
    speed: 190,
    baseDmg: 38,
    critChance: 0.16,
    weapon: 'Cầu Lửa Ma Thuật',
    bonusText: '+55% DAMAGE EVERY LEVEL\n+50% EXP GAIN',
    desc: 'Pháp sư chiến giáp nam quyền năng, cầu lửa nổ lan rộng và thăng cấp cực nhanh.',
    specialSkill: {
      name: 'Thiên Thạch Cổ Đại',
      keyLabel: 'Q',
      cooldownSec: 9.5,
      badgeColor: '#9775fa',
      summary: 'Triệu hồi 5 thiên thạch tím giáng xuống bầy quái đông nhất, gây nổ diện rộng & giật sét chuỗi.',
    },
    specialtyBiomeId: 'ice',
    specialtyBuffDesc: 'Vùng Sở Trường (BĂNG GIÁ): +45% Máu Tối Đa, Hồi HP cực nhanh, Kháng Đóng Băng & +55% Sát Thương.',
    specialtySkillName: 'Tường Băng Thạch Cổ Đại',
    specialtySkillDesc: 'Dựng bức tường băng đá bất hoại chắn đạn địch & đóng băng toàn bộ kẻ thù xung quanh!',
    palette: { helmet: '#5f3dc4', visor: '#e9ecef', tunic: '#4c2889', cape: '#2f1c59', skin: '#f2cba7' },
  },
  {
    id: 'paladin',
    name: 'PALADIN',
    title: 'Thánh Hiệp Sĩ Hoàng Kim (Nam)',
    stars: 0,
    unlockCost: 120000,
    upgradeCost: 55000,
    maxHp: 290,
    speed: 180,
    baseDmg: 35,
    critChance: 0.16,
    weapon: 'Búa Thánh Quang',
    bonusText: '+50 MÁU TỐI ĐA MỖI SAO\nHỒI MÁU KHI LÊN CẤP',
    desc: 'Hiệp sĩ thánh chiến hoàng kim giáp kín toàn thân, càn quét bầy quái với Búa Thánh.',
    specialSkill: {
      name: 'Thánh Quang Phán Quyết',
      keyLabel: 'Q',
      cooldownSec: 10.5,
      badgeColor: '#ffd43b',
      summary: 'Thanh tẩy toàn bộ đạn quái trên màn hình, tạo vùng Thánh Quang nổ lan & hồi ngay 32% HP tối đa.',
    },
    specialtyBiomeId: 'ice',
    specialtyBuffDesc: 'Vùng Sở Trường (BĂNG GIÁ): +45% Máu Tối Đa, Hồi HP siêu tốc, +25% Giáp & +55% Sát Thương Thánh.',
    specialtySkillName: 'Pháo Đài Thánh Thạch',
    specialtySkillDesc: 'Triệu hồi bức tường đá thánh quang bất hoại chắn mọi đạn & hồi ngay 20% HP!',
    palette: { helmet: '#e6b84c', visor: '#f2cba7', tunic: '#d99b26', cape: '#c92a2a', skin: '#f2cba7' },
  },
  {
    id: 'celestial_god',
    name: 'CELESTIAL GOD',
    title: 'Thần Vương Thánh Quang (Nam)',
    stars: 0,
    unlockCost: 380000,
    upgradeCost: 110000,
    maxHp: 560,
    speed: 212,
    baseDmg: 75,
    critChance: 0.28,
    weapon: 'Thiên Giới Kiếm Trận',
    bonusText: '+75% SÁT THƯƠNG TỐI THƯỢNG\n+95 MÁU TỐI ĐA MỖI SAO',
    desc: 'Vị thần vương thiết giáp tối cao từ thiên giới, sở hữu Bom Nguyên Tử & kiếm trận thánh quang.',
    specialSkill: {
      name: 'Thả Bom Nguyên Tử Tối Thượng',
      keyLabel: 'Q',
      cooldownSec: 16.0,
      badgeColor: '#ffd43b',
      summary: 'Thả Siêu Bom Nguyên Tử phát sóng xung kích đẩy văng rồi nổ tan nát toàn bộ chiến trường!',
    },
    specialtyBiomeId: 'inferno',
    specialtyBuffDesc: 'Vùng Sở Trường (ĐỊA NGỤC): +45% Máu Tối Đa, Hồi HP thần tốc, +65% Sát Thương & -25% Hồi Chiêu.',
    specialtySkillName: 'Tường Thần Thạch & Sấm Sét',
    specialtySkillDesc: 'Dựng tường đất đá thiên giới chắn đạn và giáng 8 cột sét thánh xuống quái!',
    palette: { helmet: '#ffd43b', visor: '#ffffff', tunic: '#f59f00', cape: '#ffffff', skin: '#ffe3cc' },
  },
  {
    id: 'abyss_sovereign',
    name: 'ABYSS SOVEREIGN',
    title: 'Chúa Tể Hắc Ám (Nam · 2000 HP)',
    stars: 0,
    unlockCost: 950000,
    upgradeBaseCost: 180000,
    upgradeCost: 180000,
    maxHp: 2000,
    speed: 235,
    baseDmg: 165,
    critChance: 0.42,
    weapon: 'Liềm Tử Thần Đỏ',
    bonusText: '2000 HP · DAME VÔ ĐỐI · BOM NGUYÊN TỬ LIÊN TỤC\nTIA LAZER TỬ THẦN · VÒNG BÓNG TỐI · KHÓI ĐEN · HỒI MÁU VIP',
    desc: 'Đại Ma Vương nam tối thượng 2000 HP với sát thương vô đối: tự động ném Bom Nguyên Tử liên tục, mắt phóng Tia Lazer Tử Thần, vòng tròn bóng tối hộ thể, khói đen dày đặc, hồi máu siêu VIP & đi tới đâu tạo vùng bóng tối đốt máu địch tới đó!',
    exclusiveVehicleId: 'obsidian_dreadnought',
    exclusiveGunId: 'abyss_reaper_cannon',
    specialSkill: {
      name: 'Siêu Bom Nguyên Tử Hắc Ám (x2)',
      keyLabel: 'Q',
      cooldownSec: 11.0,
      badgeColor: '#ff2a4b',
      summary: 'Sức mạnh GẤP 2 LẦN Bom Nguyên Tử! Phóng 28 Tên Lửa Nguyên Tử, 24 Tia Tử Thần, 4 Hố Đen & hồi 55% HP!',
    },
    secondSpecialSkill: {
      name: 'Tận Thế Nguyên Tử Hắc Ám (x2)',
      keyLabel: 'F',
      cooldownSec: 15.0,
      badgeColor: '#cc5de8',
      summary: 'Vụ nổ GẤP 2 LẦN Bom Nguyên Tử xóa sạch màn hình, dựng 6 Tường Gai Bóng Tối, 4 Hố Đen & bất tử 5.0s!',
    },
    specialtyBiomeId: 'abyss_sanctum',
    specialtyBuffDesc: 'Vùng Sở Trường ĐẶC BIỆT (THÁNH ĐỊA HUYẾT NGỤC): +60% Máu Tối Đa, Hồi HP siêu VIP, +75% Sát Thương, -30% Hồi Chiêu!',
    specialtySkillName: 'Tường Đất Đá & Xúc Tu Cơ Thể',
    specialtySkillDesc: 'Triệu hồi Bức Tường Đất Đá Bất Hoại trồi lên từ lòng đất (không tự vỡ trừ khi địch bắn phá) & bung 6 Xúc Tu từ cơ thể chọc nát đối thủ!',
    palette: { helmet: '#0c0b10', visor: '#ff1e3c', tunic: '#14121a', cape: '#3a0611', skin: '#17151c' },
  } as HeroConfig & { upgradeBaseCost?: number },
  {
    id: 'eclipse_valkyrie',
    name: 'CHIẾN THẦN NHẬT THỰC',
    title: 'Nữ Thần Song Dạng (Thái Dương ↔ Nguyệt Thực)',
    stars: 0,
    unlockCost: 520000,
    upgradeBaseCost: 95000,
    upgradeCost: 95000,
    maxHp: 820,
    speed: 232,
    baseDmg: 72,
    critChance: 0.24,
    weapon: 'Song Kích Nhật Thực',
    bonusText: 'BIẾN HÌNH [K]: THÁI DƯƠNG ↔ NGUYỆT THỰC\nDẠNG NGUYỆT THỰC +45% DAME · +20% CRIT · +18% TỐC ĐÁNH',
    desc: 'Chiến thần song dạng đầu tiên có khả năng Biến Hình [K] ngay trong trận! Dạng Thái Dương bắn giáo xuyên sáng & tích Năng lượng Nhật Thực; biến hình sang Nguyệt Thực xóa đạn quanh thân và chém bão trăng khuyết hủy diệt.',
    exclusiveVehicleId: 'mecha_thunder',
    exclusiveGunId: 'plasma_cannon',
    specialSkill: {
      name: 'Phán Quyết Nhật Thực',
      keyLabel: 'Q',
      cooldownSec: 11.5,
      badgeColor: '#ffd43b',
      summary: 'Giáng 16 mũi giáo Thái Dương & Hắc Nguyệt nổ lan toàn vùng + sạc ngay 45% Năng Lượng Nhật Thực!',
    },
    secondSpecialSkill: {
      name: 'Hắc Nguyệt Hủy Diệt',
      keyLabel: 'F',
      cooldownSec: 15.0,
      badgeColor: '#c084fc',
      summary: 'Mở vòng nhật thực nghiền nát bầy quái, phóng 18 lưỡi trăng khuyết & tự động kích hoạt Dạng Nguyệt Thực!',
    },
    specialtyBiomeId: 'inferno',
    specialtyBuffDesc: 'Vùng Sở Trường (ĐỊA NGỤC): +45% Máu Tối Đa, Năng Lượng Nhật Thực sạc nhanh x1.6 & +55% Sát Thương!',
    specialtySkillName: 'Thiên Hỏa Nhật Thực',
    specialtySkillDesc: 'Dựng tường dung nham chắn đạn & phóng xúc tu hắc quang đốt cháy toàn bộ kẻ địch áp sát!',
    palette: { helmet: '#ffd43b', visor: '#38bdf8', tunic: '#1e1b4b', cape: '#f59f00', skin: '#ffe3cc' },
  } as HeroConfig & { upgradeBaseCost?: number },
];

export const HERO_DEFAULT_WEAPONS: Record<
  HeroId,
  { name: string; color: string; desc: string; autoSummary: string }
> = {
  warrior: {
    name: 'Kiếm Xoay Thép',
    color: '#ff8787',
    desc: 'Vũ khí mặc định tự động quay Đại Kiếm thép quanh xe & phóng kiếm khí chém tan quái áp sát.',
    autoSummary: 'Tự quay Đại Kiếm quanh xe & quét kiếm khí liên tục; nâng cấp khi lên Level!',
  },
  ranger: {
    name: 'Cung Tiễn Xuyên Phá',
    color: '#69db7c',
    desc: 'Vũ khí mặc định tự động bắn chùm Cung Tiễn lục bảo xuyên thủng hàng dài quái.',
    autoSummary: 'Tự động bắn loạt Cung Tiễn xuyên thấu mục tiêu; nâng cấp khi lên Level!',
  },
  thief: {
    name: 'Phi Tiêu Bóng Đêm',
    color: '#da77f2',
    desc: 'Vũ khí mặc định tự động ném Phi Tiêu Bóng Đêm tốc độ cao chí mạng liên hoàn.',
    autoSummary: 'Tự động phóng chùm Phi Tiêu chí mạng liên tục; nâng cấp khi lên Level!',
  },
  wizard: {
    name: 'Cầu Lửa Ma Thuật',
    color: '#ff922b',
    desc: 'Vũ khí mặc định tự động phóng Cầu Lửa Ma Thuật nổ lan diện rộng & đốt cháy mặt đất.',
    autoSummary: 'Tự động phóng Cầu Lửa nổ lan thiêu đốt quái; nâng cấp khi lên Level!',
  },
  paladin: {
    name: 'Búa Thánh Quang',
    color: '#ffd43b',
    desc: 'Vũ khí mặc định tự động ném Búa Thánh Hoàng Kim xoay tròn gây nổ Thánh Quang & đẩy lùi quái.',
    autoSummary: 'Tự động ném Búa Thánh Quang gây nổ lan & đẩy lùi; nâng cấp khi lên Level!',
  },
  celestial_god: {
    name: 'Thiên Giới Kiếm Trận',
    color: '#ffd43b',
    desc: 'Vũ khí mặc định tự động phóng các Thanh Kiếm Thánh Quang xoay tròn và chém xuyên thủng mọi mục tiêu.',
    autoSummary: 'Tự động phóng Kiếm Thánh Quang quét sạch quái; nâng cấp khi lên Level!',
  },
  abyss_sovereign: {
    name: 'Liềm Tử Thần Đỏ',
    color: '#ff2a4b',
    desc: 'Vũ khí mặc định hắc ám chém sóng Trảm Đỏ Đen cực rộng & nổ cầu Hắc Ám Vực Sâu.',
    autoSummary: 'Tự động chém sóng Hắc Ám Đỏ rực & phóng cầu Vực Sâu liên hoàn!',
  },
  eclipse_valkyrie: {
    name: 'Song Kích Nhật Thực',
    color: '#ffd43b',
    desc: 'Vũ khí biến hóa theo hình thái: Dạng Thái Dương phóng Giáo Ánh Sáng xuyên giáp; Dạng Nguyệt Thực chém bão Trăng Khuyết Đỏ Tím!',
    autoSummary: 'Tự động phóng Giáo Thái Dương hoặc Bão Trăng Khuyết theo dạng biến hình [K]!',
  },
};

export const SKILL_POOL: LevelSkillConfig[] = [
  // === KỸ NĂNG CƠ BẢN (1★+) ===
  {
    id: 'hero_default_weapon',
    name: 'Vũ Khí Mặc Định',
    tag: 'VŨ KHÍ GỐC',
    color: '#ffd43b',
    desc: 'Tự động kích hoạt tấn công không cần thao tác! Nâng cấp tăng số lượng đòn đánh & sát thương.',
    maxStacks: 8,
  },
  {
    id: 'earth_spike_wall',
    name: 'Tường Gai Địa Ngục',
    tag: 'TRIỆU HỒI GAI',
    color: '#ff922b',
    desc: 'Liên tục triệu hồi hàng Tường Gai nhọn trồi lên từ mặt đất gây sát thương lớn & chặn quái.',
    maxStacks: 8,
  },
  {
    id: 'laser_stream_salvo',
    name: 'Chùm Laser Siêu Quang',
    tag: 'SIÊU LASER',
    color: '#00f0ff',
    desc: 'Bắn chùm tia đạn laser siêu tốc theo hướng ngắm! Càng lên cấp càng nhiều tia xuyên phá.',
    maxStacks: 10,
  },
  {
    id: 'orbital_hammer_shield',
    name: 'Vòng Chùy Chiến Thần',
    tag: 'ĐẠI CHÙY XOAY',
    color: '#ffa94d',
    desc: 'Triệu hồi Đại Chùy Hoàng Kim xoay vòng quanh xe đập nát bầy quái và phá hủy đạn địch!',
    maxStacks: 8,
  },
  {
    id: 'flame_shield_barrier',
    name: 'Vòng Khiên Lửa Thiêu Rụi',
    tag: 'KHIÊN LỬA',
    color: '#ff6b6b',
    desc: 'Dựng kết giới lửa quanh xe, thiêu rụi và nổ tung mọi quái vật bước vào.',
    maxStacks: 8,
  },
  {
    id: 'summon_fire_dragon',
    name: 'Triệu Hồi Hỏa Long Thần',
    tag: 'HỎA LONG',
    color: '#ff4d4f',
    desc: 'Triệu hồi Hỏa Long bay hộ tống phun bão lửa & thả cầu dung nham phát nổ.',
    maxStacks: 6,
  },
  { id: 'fireball', name: 'Cầu Lửa Hủy Diệt', tag: 'TẤN CÔNG', color: '#ff922b', desc: 'Đạn chính phát nổ diện rộng gây sát thương lan.', maxStacks: 6 },
  { id: 'orbit_blade', name: 'Lưỡi Kiếm Xoay', tag: 'PHÒNG THỦ', color: '#74c0fc', desc: 'Tạo thêm lưỡi kiếm xoay quanh xe chém quái áp sát.', maxStacks: 6 },
  { id: 'chain_bolt', name: 'Sét Giật Chuỗi', tag: 'SẤM SÉT', color: '#ffe066', desc: 'Phóng tia sét giật liên hoàn vào nhiều quái gần nhau.', maxStacks: 6 },
  { id: 'rapid_volley', name: 'Bắn Hình Tròn', tag: 'VÒNG TRÒN', color: '#69db7c', desc: 'Tăng tốc bắn và tỏa đạn vòng tròn quanh xe.', maxStacks: 6 },
  { id: 'vital_heal', name: 'Giáp Hồn & Hồi Máu', tag: 'SINH TỒN', color: '#51cf66', desc: 'Tăng +40 Máu tối đa và hồi ngay 45% HP hiện tại.', maxStacks: 8 },
  { id: 'magnet_exp', name: 'Nam Châm Hút EXP', tag: 'THĂNG CẤP', color: '#38d9a9', desc: 'Tăng tầm hút hạt kinh nghiệm và +20% EXP nhận được.', maxStacks: 6 },
  { id: 'dash_nova', name: 'Lướt Sấm Sét [E]', tag: 'KỸ NĂNG E', color: '#74c0fc', desc: 'Giảm hồi chiêu Lướt [E] và phóng tia sét khi lướt.', maxStacks: 6 },
  { id: 'twin_nova', name: 'Bão Đạn Chùm', tag: 'CHÙM ĐẠN', color: '#da77f2', desc: 'Tăng thêm đạn tỏa xung quanh và tăng sát thương.', maxStacks: 6 },
  { id: 'hammer_throw', name: 'Ném Chùy Sấm', tag: 'NÉM CHÙY', color: '#ffa94d', desc: 'Ném chùy xoay nặng nề gây sát thương lan và hất lùi.', maxStacks: 6 },
  { id: 'kunai_volley', name: 'Ném Phi Tiêu', tag: 'PHI TIÊU', color: '#63e6be', desc: 'Phóng loạt phi tiêu sắc bén tốc độ cao xuyên nhiều quái.', maxStacks: 6 },
  { id: 'bow_arrow', name: 'Bắn Cung Xuyên', tag: 'BẮN CUNG', color: '#a9e34b', desc: 'Bắn mũi tên năng lượng tầm xa xuyên thủng hàng quái.', maxStacks: 6 },
  { id: 'bomb_toss', name: 'Ném Bom Nổ', tag: 'NÉM BOM', color: '#ff6b6b', desc: 'Ném bom hẹn giờ phát nổ diện rộng thiêu rụi bầy quái.', maxStacks: 6 },
  { id: 'cute_chick', name: 'Gà Con Quạt Bay', tag: 'GÀ CUTE', color: '#ffdeeb', desc: 'Triệu hồi gà con vỗ cánh quạt bay quái vật!', maxStacks: 6 },
  { id: 'spread_shot_barrage', name: 'Bắn Đạn Laser Tỏa', tag: 'ĐẠN TỎA', color: '#00f0ff', desc: 'Phóng hàng loạt tia đạn laser tỏa khắp các hướng xung quanh.', maxStacks: 8 },

  // === KỸ NĂNG ĐỘC QUYỀN CHO CÁC TƯỚNG CŨ ===
  { id: 'war_earthshaker', name: 'Chấn Địa Phá', tag: 'WARRIOR', color: '#ff6b6b', desc: 'Mỗi 2.8s dậm đất tạo sóng xung kích đỏ gây sát thương lớn.', maxStacks: 6, heroExclusive: 'warrior' },
  { id: 'war_bloodthirst', name: 'Huyết Chiến Cuồng Nộ', tag: 'WARRIOR', color: '#fa5252', desc: 'Hạ quái hồi HP và tăng +15% sát thương khi máu dưới 70%.', maxStacks: 6, heroExclusive: 'warrior' },
  { id: 'war_iron_spikes', name: 'Giáp Gai Phản Kích', tag: 'WARRIOR', color: '#adb5bd', desc: 'Tăng +30 Máu & phóng mảnh gai thép khi chịu đòn hoặc lướt.', maxStacks: 6, heroExclusive: 'warrior' },
  { id: 'war_titan_cleave', name: 'Kiếm Khí Xung Thiên', tag: 'WARRIOR', color: '#ff922b', desc: 'Chém vệt kiếm khí khổng lồ xuyên thủng hàng dài quái.', maxStacks: 6, heroExclusive: 'warrior' },
  { id: 'rng_split_arrow', name: 'Tiễn Phân Tán', tag: 'RANGER', color: '#69db7c', desc: 'Đạn trúng quái tách thêm mũi tên phụ bật sang mục tiêu gần.', maxStacks: 6, heroExclusive: 'ranger' },
  { id: 'rng_frost_trap', name: 'Bẫy Băng Rừng Sâu', tag: 'RANGER', color: '#74c0fc', desc: 'Đặt bẫy băng trên mặt đường; quái giẫm phải bị đóng băng.', maxStacks: 6, heroExclusive: 'ranger' },
  { id: 'rng_hawk_companion', name: 'Chim Ưng Săn Mồi', tag: 'RANGER', color: '#ffe066', desc: 'Triệu hồi Chim Ưng lao xuống cắn xé chí mạng quái tầm xa.', maxStacks: 6, heroExclusive: 'ranger' },
  { id: 'rng_tailwind', name: 'Phong Hành Tốc Độ', tag: 'RANGER', color: '#a9e34b', desc: 'Tăng +12% tốc chạy, +8% chí mạng & thổi gió đẩy quái.', maxStacks: 6, heroExclusive: 'ranger' },
  { id: 'thf_poison_mist', name: 'Sương Độc Bóng Đêm', tag: 'THIEF', color: '#38d9a9', desc: 'Để lại sương độc khi di chuyển làm chậm & rút máu quái.', maxStacks: 6, heroExclusive: 'thief' },
  { id: 'thf_shadow_clone', name: 'Phân Thân Bóng Ảnh', tag: 'THIEF', color: '#da77f2', desc: 'Tạo phân thân chạy quanh xe tự động ném phi tiêu chí mạng.', maxStacks: 6, heroExclusive: 'thief' },
  { id: 'thf_execute_mark', name: 'Ám Sát Kết Liễu', tag: 'THIEF', color: '#ff8787', desc: 'Gây x2 sát thương lên quái dưới 38% HP & nhận thêm Xu.', maxStacks: 6, heroExclusive: 'thief' },
  { id: 'thf_smoke_bomb', name: 'Bom Khói Chớp Nhoáng', tag: 'THIEF', color: '#b197fc', desc: 'Tung bom khói làm choáng quái và giảm hồi chiêu [E] & [Q].', maxStacks: 6, heroExclusive: 'thief' },
  { id: 'wiz_arcane_orb', name: 'Cầu Ma Thuật Xoáy', tag: 'WIZARD', color: '#9775fa', desc: 'Tạo quả cầu tím bay vòng rộng quanh xe gây sát thương phép.', maxStacks: 6, heroExclusive: 'wizard' },
  { id: 'wiz_frost_nova', name: 'Bão Tuyết Đóng Băng', tag: 'WIZARD', color: '#66d9e8', desc: 'Tung vòng sóng băng đóng băng toàn bộ quái xung quanh.', maxStacks: 6, heroExclusive: 'wizard' },
  { id: 'wiz_laser_beam', name: 'Tia Hủy Diệt Cổ Đại', tag: 'WIZARD', color: '#e599f7', desc: 'Bắn chùm tia laser ma thuật xuyên thẳng toàn bộ kẻ địch.', maxStacks: 6, heroExclusive: 'wizard' },
  { id: 'wiz_mana_surge', name: 'Triều Cường Ma Lực', tag: 'WIZARD', color: '#748ffc', desc: 'Tăng +18% EXP, +16% sát thương phép & hồi nhanh [Q].', maxStacks: 6, heroExclusive: 'wizard' },
  { id: 'pal_consecration', name: 'Thánh Địa Thiêng Liêng', tag: 'PALADIN', color: '#ffd43b', desc: 'Tạo vùng Thánh Quang vàng thiêu đốt mọi quái áp sát.', maxStacks: 6, heroExclusive: 'paladin' },
  { id: 'pal_guardian_angel', name: 'Khiên Thiên Thần', tag: 'PALADIN', color: '#fff3bf', desc: 'Khiên Thánh xoay quanh xe tiêu hủy đạn quái & đẩy lùi địch.', maxStacks: 6, heroExclusive: 'paladin' },
  { id: 'pal_smite_pillar', name: 'Cột Sáng Trừng Phạt', tag: 'PALADIN', color: '#fcc419', desc: 'Giáng cột sáng từ trời xuống đầu Boss hoặc quái mạnh nhất.', maxStacks: 6, heroExclusive: 'paladin' },
  { id: 'pal_divine_grace', name: 'Ân Sủng Thánh Chiến', tag: 'PALADIN', color: '#8ce99a', desc: 'Hồi máu liên tục, +30 Máu tối đa & +14% sát thương.', maxStacks: 6, heroExclusive: 'paladin' },

  // === 5 KỸ NĂNG MỚI ĐỘC QUYỀN CHO WARRIOR ===
  { id: 'war_colossus_rage', name: 'Thịnh Nộ Khổng Lồ', tag: 'WARRIOR', color: '#ff6b6b', desc: 'Phóng sóng kiếm chấn động kép cực mạnh hất tung quái & tăng +15% Giáp.', maxStacks: 6, heroExclusive: 'warrior', customEffectKind: 'shockwave' },
  { id: 'war_blade_storm_spin', name: 'Kiếm Trận Bão Táp', tag: 'WARRIOR', color: '#ffa94d', desc: '4 đại đao xoay tít quanh người chém nát quái áp sát và phá hủy đạn địch.', maxStacks: 6, heroExclusive: 'warrior', customEffectKind: 'orbit_mace' },
  { id: 'war_battle_cry', name: 'Tiếng Thét Chiến Tướng', tag: 'WARRIOR', color: '#ff922b', desc: 'Gầm vang đẩy lùi toàn bộ quái xung quanh, làm choáng 1.5s & hồi ngay 12% HP.', maxStacks: 6, heroExclusive: 'warrior', customEffectKind: 'shockwave' },
  { id: 'war_meteor_slam', name: 'Đại Đao Giáng Địa', tag: 'WARRIOR', color: '#fa5252', desc: 'Cắm đại đao năng lượng xuống đất tạo sóng lửa địa chấn thiêu rụi bầy quái.', maxStacks: 6, heroExclusive: 'warrior', customEffectKind: 'meteor' },
  { id: 'war_vanguard_shield', name: 'Giáp Tiên Phong Bất Bại', tag: 'WARRIOR', color: '#ced4da', desc: 'Tăng +120 Máu tối đa, +8% Giáp và tăng +35% Sát thương cận chiến.', maxStacks: 6, heroExclusive: 'warrior', customEffectKind: 'passive_hyper' },

  // === 5 KỸ NĂNG MỚI ĐỘC QUYỀN CHO RANGER ===
  { id: 'rng_plasma_arrows', name: 'Mưa Tên Plasma', tag: 'RANGER', color: '#69db7c', desc: 'Bắn loạt 8 mũi tên Plasma năng lượng siêu thanh xuyên suốt toàn màn hình.', maxStacks: 6, heroExclusive: 'ranger', customEffectKind: 'multi_laser' },
  { id: 'rng_sniper_focus', name: 'Tâm Ngắm Thần Tiễn', tag: 'RANGER', color: '#74c0fc', desc: 'Mỗi 3 phát ngắm bắn xuyên thấu chắc chắn Chí Mạng 100% kèm vệt đạn điện tử.', maxStacks: 6, heroExclusive: 'ranger', customEffectKind: 'passive_hyper' },
  { id: 'rng_trap_cluster', name: 'Bụi Bẫy Gai Chông', tag: 'RANGER', color: '#a9e34b', desc: 'Rải cụm bẫy gai trồi lên từ mặt đất đâm nát bầy quái truy đuổi xe.', maxStacks: 6, heroExclusive: 'ranger', customEffectKind: 'frost_spike' },
  { id: 'rng_gale_force', name: 'Phong Tiễn Siêu Tốc', tag: 'RANGER', color: '#38d9a9', desc: 'Cơn lốc xoáy trợ lực tăng +30% Tốc bắn, +25 Tốc chạy & đẩy lùi kẻ địch.', maxStacks: 6, heroExclusive: 'ranger', customEffectKind: 'shockwave' },
  { id: 'rng_phoenix_arrow', name: 'Thần Tiễn Phượng Hoàng', tag: 'RANGER', color: '#ffd43b', desc: 'Bắn đại tiễn hình phượng hoàng lửa bùng cháy thiêu rụi hàng dài kẻ thù.', maxStacks: 6, heroExclusive: 'ranger', customEffectKind: 'phoenix_rebirth' },

  // === 5 KỸ NĂNG MỚI ĐỘC QUYỀN CHO THIEF ===
  { id: 'thf_shadow_shuriken', name: 'Đại Phi Tiêu Bóng Ma', tag: 'THIEF', color: '#da77f2', desc: 'Phóng phi tiêu bóng ma 8 cánh xoay tròn nảy bật liên tục qua 8 mục tiêu.', maxStacks: 6, heroExclusive: 'thief', customEffectKind: 'ricochet_disc' },
  { id: 'thf_venom_burst', name: 'Độc Bạo Kích Điểm', tag: 'THIEF', color: '#51cf66', desc: 'Quái trúng độc tử vong sẽ phát nổ sương độc lan rộng sang đàn quái lân cận.', maxStacks: 6, heroExclusive: 'thief', customEffectKind: 'dark_nova' },
  { id: 'thf_phantom_dash_strike', name: 'Trảm Khí Hư Ảnh', tag: 'THIEF', color: '#b197fc', desc: 'Để lại 2 phân thân tung chiêu chém quét đao khí mỗi khi lướt né [E].', maxStacks: 6, heroExclusive: 'thief', customEffectKind: 'shadow_clone' },
  { id: 'thf_deadly_poison_pool', name: 'Vũng Độc Tử Thần', tag: 'THIEF', color: '#20c997', desc: 'Rải các hồ độc tím ăn mòn rút máu quái vật cực nhanh theo giây.', maxStacks: 6, heroExclusive: 'thief', customEffectKind: 'acid_rain' },
  { id: 'thf_greed_mastery', name: 'Bậc Thầy Đạo Tặc', tag: 'THIEF', color: '#ffd43b', desc: 'Tăng +40% Xu rơi từ quái, +15% Tỷ lệ Chí Mạng & hồi 5 HP mỗi đòn chí tử.', maxStacks: 6, heroExclusive: 'thief', customEffectKind: 'passive_hyper' },

  // === 5 KỸ NĂNG MỚI ĐỘC QUYỀN CHO WIZARD ===
  { id: 'wiz_meteor_shower', name: 'Mưa Sao Băng Ma Pháp', tag: 'WIZARD', color: '#9775fa', desc: 'Gọi 5 viên thiên thạch ma thuật tím rơi liên tiếp nổ tung đám quái đông nhất.', maxStacks: 6, heroExclusive: 'wizard', customEffectKind: 'meteor' },
  { id: 'wiz_chain_lightning_orb', name: 'Cầu Sét Phân Tách', tag: 'WIZARD', color: '#ffe066', desc: 'Quả cầu điện cao áp bay quanh liên tục phóng sét giật 6 mục tiêu kèm làm choáng.', maxStacks: 6, heroExclusive: 'wizard', customEffectKind: 'thunder_totem' },
  { id: 'wiz_blizzard_storm', name: 'Bão Tuyết Cực Hàn', tag: 'WIZARD', color: '#66d9e8', desc: 'Bung vòng sương giá cực đại làm chậm 80% quái và đóng băng tức thì 1.5s.', maxStacks: 6, heroExclusive: 'wizard', customEffectKind: 'frost_spike' },
  { id: 'wiz_arcane_singularity', name: 'Hố Đen Ma Thuật', tag: 'WIZARD', color: '#cc5de8', desc: 'Tạo hố đen bí thuật hút gom toàn bộ quái vật lại tâm điểm rồi kích nổ.', maxStacks: 6, heroExclusive: 'wizard', customEffectKind: 'gravity_well' },
  { id: 'wiz_mana_shield', name: 'Khiên Hộ Thể Ma Lực', tag: 'WIZARD', color: '#748ffc', desc: 'Lớp khiên ma thuật hấp thụ 40% sát thương nhận vào và phản lại tia năng lượng.', maxStacks: 6, heroExclusive: 'wizard', customEffectKind: 'divine_shield' },

  // === 5 KỸ NĂNG MỚI ĐỘC QUYỀN CHO PALADIN ===
  { id: 'pal_holy_hammer_ring', name: 'Vòng Búa Thánh Quang', tag: 'PALADIN', color: '#ffd43b', desc: '6 cây búa hoàng kim xoay vây quanh người đập tan quái và xóa đạn thù địch.', maxStacks: 6, heroExclusive: 'paladin', customEffectKind: 'orbit_mace' },
  { id: 'pal_heavenly_smite', name: 'Thánh Lôi Giáng Thế', tag: 'PALADIN', color: '#fff3bf', desc: 'Giáng luồng sấm sét thánh quang rực rỡ nã thẳng xuống đầu Boss gây sát thương khủng.', maxStacks: 6, heroExclusive: 'paladin', customEffectKind: 'sky_lightning' },
  { id: 'pal_divine_barrier', name: 'Tường Thánh Bất Diệt', tag: 'PALADIN', color: '#ffd43b', desc: 'Dựng rào chắn ánh sáng đẩy lùi quái áp sát và tăng giáp cho bản thân.', maxStacks: 6, heroExclusive: 'paladin', customEffectKind: 'divine_shield' },
  { id: 'pal_aura_of_courage', name: 'Hào Quang Dũng Khí', tag: 'PALADIN', color: '#8ce99a', desc: 'Tăng +140 Máu tối đa, +12% Giáp và phản lại 250% sát thương khi va chạm.', maxStacks: 6, heroExclusive: 'paladin', customEffectKind: 'passive_hyper' },
  { id: 'pal_radiant_beam', name: 'Chùm Sáng Cứu Rỗi', tag: 'PALADIN', color: '#fcc419', desc: 'Bắn cột sáng thánh quang cực đại xuyên thủng mọi kẻ thù trên đường thẳng.', maxStacks: 6, heroExclusive: 'paladin', customEffectKind: 'abyss_beam' },

  // === 5 KỸ NĂNG MỚI ĐỘC QUYỀN CHO CELESTIAL GOD ===
  { id: 'cel_golden_swords', name: 'Vạn Kiếm Kim Cang', tag: 'CELESTIAL', color: '#ffd43b', desc: 'Phóng cơn mưa 16 thanh kiếm thần thánh hoàng kim xuyên toàn bản đồ.', maxStacks: 6, heroExclusive: 'celestial_god', customEffectKind: 'ultra10_skill' },
  { id: 'cel_divine_wrath', name: 'Thần Nộ Thái Dương', tag: 'CELESTIAL', color: '#ffa94d', desc: 'Cầu lửa mặt trời thiêu rụi bầy quái và xóa sạch các loại đạn tiếp cận xe.', maxStacks: 6, heroExclusive: 'celestial_god', customEffectKind: 'meteor' },
  { id: 'cel_astral_wings', name: 'Đôi Cánh Tinh Tú', tag: 'CELESTIAL', color: '#fff3bf', desc: 'Tăng +35 Tốc chạy, bay lướt để lại vệt sao băng phát nổ sau lưng.', maxStacks: 6, heroExclusive: 'celestial_god', customEffectKind: 'passive_hyper' },
  { id: 'cel_solar_flare_pulse', name: 'Sóng Quang Thái Dương', tag: 'CELESTIAL', color: '#ffd43b', desc: 'Bung xung lực ánh sáng chói lòa đẩy lùi quái và làm mù Boss trong 2s.', maxStacks: 6, heroExclusive: 'celestial_god', customEffectKind: 'shockwave' },
  { id: 'cel_godly_resilience', name: 'Thần Thể Bất Tử', tag: 'CELESTIAL', color: '#69db7c', desc: 'Hồi ngay 35% HP khi máu tụt xuống thấp và miễn nhiễm sát thương 2.5s.', maxStacks: 6, heroExclusive: 'celestial_god', customEffectKind: 'passive_hyper' },

  // === 5 KỸ NĂNG MỚI ĐỘC QUYỀN CHO ABYSS SOVEREIGN ===
  { id: 'ab_portal_legion', name: 'Cổng Hư Không Triệu Hồi', tag: 'ABYSS · 5 CỔNG', color: '#ff2a4b', desc: 'Gọi 5 Cổng Hư Không mở ra triệu hồi 5 Boss Bóng Tối trợ chiến quét sạch đàn quái!', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'dark_nova' },
  { id: 'ab_death_scythe_tempest', name: 'Cuồng Phong Liềm Tử Thần', tag: 'ABYSS · BÃO LIỀM', color: '#ff1e3c', desc: 'Hàng loạt đại liềm đỏ đen quét 360 độ xé toạc mọi kẻ thù áp sát xe.', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'void_slash' },
  { id: 'ab_dark_laser_dome', name: 'Vòm Laser Hắc Ám', tag: 'ABYSS · VÒM LASER', color: '#be4bdb', desc: 'Vòm laser đen đỏ từ trên cao trút xuống nát bét đội hình quái vật.', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'multi_laser' },
  { id: 'ab_nether_singularity', name: 'Hố Đen Địa Ngục', tag: 'ABYSS · HỐ ĐEN', color: '#7950f2', desc: 'Hút nát cả bầy quái và Boss vào tâm xoáy hủy diệt kèm bom nổ cực đại.', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'gravity_well' },
  { id: 'ab_void_corruption', name: 'Lãnh Địa Ăn Mòn', tag: 'ABYSS · LÃNH ĐỊA', color: '#09070d', desc: 'Lan rộng vùng chất lỏng đen bóng bẩy gây sát thương liên tục và buff 5 chỉ số cực mạnh!', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'dark_nova' },

  // === 50 KỸ NĂNG & LOẠI TẤN CÔNG MỚI TỪ 5 SAO TRỞ LÊN (minStar: 5) ===
  { id: 's5_shockwave_kick', name: 'Đá Sóng Xung Kích', tag: '5★+ · XUNG KÍCH', color: '#ff922b', desc: 'Định kỳ tung cú Đá Sóng Xung Kích cực mạnh thổi bay mọi quái & đạn địch!', maxStacks: 8, minStar: 5, customEffectKind: 'shockwave' },
  { id: 's5_nuclear_bomb', name: 'Thả Bom Hạt Nhân', tag: '5★+ · HẠT NHÂN', color: '#ffd43b', desc: 'Thả Bom Hạt Nhân từ trên cao tạo sóng xung kích rồi nổ tan tành vùng rộng lớn!', maxStacks: 8, minStar: 5, customEffectKind: 'nuke' },
  { id: 's5_multi_laser_12', name: 'Nát Tia Laser 12 Hướng', tag: '5★+ · LASER', color: '#00f0ff', desc: 'Bắn nát 12 tia Laser năng lượng hủy diệt xuyên toàn màn hình!', maxStacks: 8, minStar: 5, customEffectKind: 'multi_laser' },
  { id: 's5_orbit_mace_storm', name: 'Chùy Xoay Bão Tố', tag: '5★+ · CHÙY BAY', color: '#ffa94d', desc: 'Ném ra hàng loạt Chùy Thép gai bay vòng xoay quanh xe nghiền nát quái!', maxStacks: 8, minStar: 5, customEffectKind: 'orbit_mace' },
  { id: 's5_divine_god_shield', name: 'Tấm Khiên Thần Bất Hoại', tag: '5★+ · KHIÊN THẦN', color: '#fff3bf', desc: 'Kích hoạt Tấm Khiên Thần hấp thụ sát thương, xóa đạn địch & hồi giáp liên tục!', maxStacks: 8, minStar: 5, customEffectKind: 'divine_shield' },
  { id: 's5_sky_thunder_rain', name: 'Mưa Sấm Sét Thiên Lôi', tag: '5★+ · SẤM SÉT', color: '#ffe066', desc: 'Giáng mưa sét liên hoàn từ bầu trời xuống hàng loạt quái & Boss!', maxStacks: 8, minStar: 5, customEffectKind: 'sky_lightning' },
  { id: 's5_meteor_cataclysm', name: 'Đại Hồng Thủy Thiên Thạch', tag: '5★+ · THIÊN THẠCH', color: '#ff6b6b', desc: 'Gọi 4 thiên thạch khổng lồ rơi xuống đốt cháy toàn bộ bãi quái!', maxStacks: 8, minStar: 5, customEffectKind: 'meteor' },
  { id: 's5_void_blade_fan', name: 'Trảm Khí Hư Không', tag: '5★+ · KIẾM KHÍ', color: '#cc5de8', desc: 'Phóng 7 luồng Trảm Khí sắc lẹm cắt đôi toàn bộ đội hình quái!', maxStacks: 8, minStar: 5, customEffectKind: 'void_slash' },
  { id: 's5_cryo_spike_ring', name: 'Vòng Gai Băng Tuyệt Đối', tag: '5★+ · BĂNG GIÁ', color: '#74c0fc', desc: 'Trồi 6 cột gai băng khổng lồ quanh xe đóng băng & xuyên thủng quái!', maxStacks: 8, minStar: 5, customEffectKind: 'frost_spike' },
  { id: 's5_flame_geyser_eruption', name: 'Mạch Phun Dung Nham', tag: '5★+ · HỎA NGỤC', color: '#ff4d4f', desc: 'Kích nổ các mạch phun nham thạch dưới chân đám quái đông nhất!', maxStacks: 8, minStar: 5, customEffectKind: 'flame_geyser' },
  { id: 's5_sonic_boom_pulse', name: 'Sóng Âm Nổ Vang', tag: '5★+ · SÓNG ÂM', color: '#66d9e8', desc: 'Phát sóng âm siêu tần đẩy văng & làm choáng quái liên hoàn!', maxStacks: 8, minStar: 5, customEffectKind: 'shockwave' },
  { id: 's5_orbital_plasma_beams', name: 'Quang Tuyến Vệ Tinh', tag: '5★+ · LASER', color: '#3bc9db', desc: 'Bắn tia laser vệ tinh từ quỹ đạo quét sạch bầy quái xung quanh!', maxStacks: 8, minStar: 5, customEffectKind: 'multi_laser' },
  { id: 's5_iron_chain_flail', name: 'Chùy Xích Phá Thành', tag: '5★+ · CHÙY BAY', color: '#adb5bd', desc: 'Tung chùy xích hạng nặng quay nhanh đánh bật Boss & quái tinh anh!', maxStacks: 8, minStar: 5, customEffectKind: 'orbit_mace' },
  { id: 's5_cobalt_nuke_cluster', name: 'Bom Chùm Hạt Nhân', tag: '5★+ · HẠT NHÂN', color: '#99e9f2', desc: 'Thả cụm bom hạt nhân phóng xạ nổ liên tiếp gây sát thương cực đại!', maxStacks: 8, minStar: 5, customEffectKind: 'nuke' },
  { id: 's5_aegis_fortress', name: 'Pháo Đài Thánh Giáp', tag: '5★+ · KHIÊN THẦN', color: '#ffd43b', desc: 'Bật khiên thần miễn nhiễm định kỳ & phản 150% sát thương khi bị chạm!', maxStacks: 8, minStar: 5, customEffectKind: 'divine_shield' },
  { id: 's5_tempest_arc_matrix', name: 'Lưới Điện Cao Thế', tag: '5★+ · SẤM SÉT', color: '#b197fc', desc: 'Kéo lưới điện cao áp giật 8 mục tiêu cùng lúc và làm chậm!', maxStacks: 8, minStar: 5, customEffectKind: 'sky_lightning' },
  { id: 's5_magma_core_burst', name: 'Lõi Địa Tâm Bùng Nổ', tag: '5★+ · HỎA NGỤC', color: '#ff922b', desc: 'Kích nổ núi lửa nhỏ phun dung nham đốt cháy toàn bộ mặt đường!', maxStacks: 8, minStar: 5, customEffectKind: 'flame_geyser' },
  { id: 's5_astral_starfall', name: 'Sao Băng Hủy Diệt', tag: '5★+ · THIÊN THẠCH', color: '#e599f7', desc: 'Mưa sao băng tím giáng xuống liên tục nổ tung bầy quái!', maxStacks: 8, minStar: 5, customEffectKind: 'meteor' },
  { id: 's5_crescent_cross_cut', name: 'Thập Tự Trảm Đỏ', tag: '5★+ · KIẾM KHÍ', color: '#ff8787', desc: 'Chém chữ thập năng lượng khổng lồ xuyên thấu toàn bộ quái!', maxStacks: 8, minStar: 5, customEffectKind: 'void_slash' },
  { id: 's5_glacial_prism', name: 'Lăng Kính Tuyết Sơn', tag: '5★+ · BĂNG GIÁ', color: '#a5f3fc', desc: 'Gọi tinh thể băng nhọn đâm xuyên và đóng băng Boss 1.2s!', maxStacks: 8, minStar: 5, customEffectKind: 'frost_spike' },
  { id: 's5_hyper_reactor', name: 'Lò Phản Ứng Siêu Tốc', tag: '5★+ · NỘI TẠI', color: '#69db7c', desc: 'Tăng +28% Tốc độ bắn & +22% Sát thương toàn diện!', maxStacks: 8, minStar: 5, customEffectKind: 'passive_hyper' },
  { id: 's5_titan_hull_plating', name: 'Hợp Kim Siêu Trọng', tag: '5★+ · NỘI TẠI', color: '#ced4da', desc: 'Tăng +110 Máu tối đa, +6% Giáp và hồi máu theo cấp!', maxStacks: 8, minStar: 5, customEffectKind: 'passive_hyper' },
  { id: 's5_crit_overdrive', name: 'Quá Tải Chí Mạng', tag: '5★+ · NỘI TẠI', color: '#fcc419', desc: 'Tăng +12% Tỷ lệ Chí Mạng & +30% Uy lực đòn đánh!', maxStacks: 8, minStar: 5, customEffectKind: 'passive_hyper' },
  { id: 's5_phantom_clones', name: 'Đội Quân Phân Thân', tag: '5★+ · TRIỆU HỒI', color: '#da77f2', desc: 'Triệu hồi thêm Phân Thân Chiến Đấu phụ bắn liên hoàn!', maxStacks: 6, minStar: 5, customEffectKind: 'shadow_clone' },
  { id: 's5_quake_stomp', name: 'Giẫm Chân Địa Chấn', tag: '5★+ · XUNG KÍCH', color: '#ffa94d', desc: 'Tạo dư chấn cực mạnh hất tung toàn bộ quái áp sát xe!', maxStacks: 8, minStar: 5, customEffectKind: 'shockwave' },
  { id: 's5_ion_laser_array', name: 'Ma Trận Laser Ion', tag: '5★+ · LASER', color: '#00f0ff', desc: 'Bắn chùm 10 tia Laser Ion quét xoay 360 độ quanh xe!', maxStacks: 8, minStar: 5, customEffectKind: 'multi_laser' },
  { id: 's5_thermonuclear_warhead', name: 'Đầu Đạn Nhiệt Hạch', tag: '5★+ · HẠT NHÂN', color: '#ff6b6b', desc: 'Phóng đầu đạn nhiệt hạch nổ tan nát cả khu vực rộng lớn!', maxStacks: 8, minStar: 5, customEffectKind: 'nuke' },
  { id: 's5_war_mace_halo', name: 'Vầng Hào Quang Chùy Sắt', tag: '5★+ · CHÙY BAY', color: '#ffd43b', desc: 'Thêm chùy gai cỡ lớn quay tốc độ cao chặn sạch đạn địch!', maxStacks: 8, minStar: 5, customEffectKind: 'orbit_mace' },
  { id: 's5_holy_barrier_dome', name: 'Mái Vòm Thánh Quang', tag: '5★+ · KHIÊN THẦN', color: '#fff9db', desc: 'Bật vòm khiên bất hoại định kỳ và hồi ngay lượng lớn HP!', maxStacks: 8, minStar: 5, customEffectKind: 'divine_shield' },
  { id: 's5_zeus_judgment', name: 'Lôi Đình Phán Quyết', tag: '5★+ · SẤM SÉT', color: '#ffe066', desc: 'Gọi 6 cột sét trắng hủy diệt nã thẳng xuống đầu Boss!', maxStacks: 8, minStar: 5, customEffectKind: 'sky_lightning' },
  { id: 's5_solar_flare_impact', name: 'Bùng Nổ Thái Dương', tag: '5★+ · THIÊN THẠCH', color: '#ff922b', desc: 'Giáng cầu lửa mặt trời thiêu cháy không khí quanh chiến trường!', maxStacks: 8, minStar: 5, customEffectKind: 'meteor' },
  { id: 's5_dimension_cutter', name: 'Nhát Chém Không Gian', tag: '5★+ · KIẾM KHÍ', color: '#b197fc', desc: 'Xé toạc không gian bằng sóng kiếm năng lượng xuyên 12 quái!', maxStacks: 8, minStar: 5, customEffectKind: 'void_slash' },
  { id: 's5_absolute_zero', name: 'Độ Không Tuyệt Đối', tag: '5★+ · BĂNG GIÁ', color: '#66d9e8', desc: 'Phóng gai băng đóng băng toàn màn hình và đập vỡ giáp Boss!', maxStacks: 8, minStar: 5, customEffectKind: 'frost_spike' },
  { id: 's5_hellfire_fissure', name: 'Khe Nứt Địa Ngục', tag: '5★+ · HỎA NGỤC', color: '#fa5252', desc: 'Tách mặt đất phun trào cột lửa địa ngục thiêu rụi quái!', maxStacks: 8, minStar: 5, customEffectKind: 'flame_geyser' },
  { id: 's5_quantum_accelerator', name: 'Bộ Gia Tốc Lượng Tử', tag: '5★+ · NỘI TẠI', color: '#3bc9db', desc: '+25 Tốc chạy · -15% Hồi chiêu toàn bộ kỹ năng!', maxStacks: 8, minStar: 5, customEffectKind: 'passive_hyper' },
  { id: 's5_nova_repulsor', name: 'Sóng Đẩy Phản Lực', tag: '5★+ · XUNG KÍCH', color: '#ffdeeb', desc: 'Tỏa sóng xung kích lực đẩy cực mạnh xóa đạn và đẩy lùi Boss!', maxStacks: 8, minStar: 5, customEffectKind: 'shockwave' },
  { id: 's5_prismatic_laser_web', name: 'Lưới Laser Lăng Kính', tag: '5★+ · LASER', color: '#e599f7', desc: 'Phóng mạng lưới 12 tia Laser đa sắc cắt ngang chiến trường!', maxStacks: 8, minStar: 5, customEffectKind: 'multi_laser' },
  { id: 's5_antimatter_drop', name: 'Bom Phản Vật Chất', tag: '5★+ · HẠT NHÂN', color: '#7950f2', desc: 'Thả bom phản vật chất hút nhẹ rồi nổ tung sát thương khủng!', maxStacks: 8, minStar: 5, customEffectKind: 'nuke' },
  { id: 's5_valkyrie_maces', name: 'Chùy Chiến Thần Hộ Vệ', tag: '5★+ · CHÙY BAY', color: '#ffc078', desc: 'Các đại chùy quay vây quanh phá hủy tường đạn dày đặc!', maxStacks: 8, minStar: 5, customEffectKind: 'orbit_mace' },
  { id: 's5_immortal_mantle', name: 'Áo Choàng Bất Tử', tag: '5★+ · KHIÊN THẦN', color: '#ffd43b', desc: 'Cung cấp lớp khiên thần tái tạo liên tục khi chiến đấu!', maxStacks: 8, minStar: 5, customEffectKind: 'divine_shield' },
  { id: 's5_storm_conductor', name: 'Cột Thu Lôi Bão Tố', tag: '5★+ · SẤM SÉT', color: '#74c0fc', desc: 'Liên tục giáng sét lan tỏa khắp đàn quái xung quanh!', maxStacks: 8, minStar: 5, customEffectKind: 'sky_lightning' },
  { id: 's5_doomsday_comets', name: 'Mưa Sao Chổi Tận Thế', tag: '5★+ · THIÊN THẠCH', color: '#ff4d4f', desc: 'Gọi sao chổi khổng lồ lao xuống nát bét đội hình địch!', maxStacks: 8, minStar: 5, customEffectKind: 'meteor' },
  { id: 's5_crimson_hurricane', name: 'Cuồng Phong Kiếm Đỏ', tag: '5★+ · KIẾM KHÍ', color: '#ff2a4b', desc: 'Phóng bão kiếm khí đỏ rực càn quét mọi hướng!', maxStacks: 8, minStar: 5, customEffectKind: 'void_slash' },
  { id: 's5_permafrost_lance', name: 'Thương Băng Vĩnh Hằng', tag: '5★+ · BĂNG GIÁ', color: '#a5f3fc', desc: 'Phóng hàng loạt thương băng xuyên thẳng & làm chậm Boss!', maxStacks: 8, minStar: 5, customEffectKind: 'frost_spike' },
  { id: 's5_volcanic_overlord', name: 'Hỏa Diệm Chúa Tể', tag: '5★+ · HỎA NGỤC', color: '#ff6b6b', desc: 'Tạo biển dung nham sôi sục liên hoàn dưới chân kẻ địch!', maxStacks: 8, minStar: 5, customEffectKind: 'flame_geyser' },
  { id: 's5_berserker_core', name: 'Hạch Tâm Cuồng Chiến', tag: '5★+ · NỘI TẠI', color: '#ff8787', desc: '+40% Sát thương tổng · +8% Chí mạng · +50 Máu!', maxStacks: 8, minStar: 5, customEffectKind: 'passive_hyper' },
  { id: 's5_twin_shadow_elite', name: 'Bóng Ma Hộ Vệ Tinh Anh', tag: '5★+ · TRIỆU HỒI', color: '#b197fc', desc: 'Tạo thêm phân thân tinh anh liên tục xả đạn yểm trợ!', maxStacks: 6, minStar: 5, customEffectKind: 'shadow_clone' },
  { id: 's5_omega_shockwave', name: 'Sóng Xung Kích Omega', tag: '5★+ · XUNG KÍCH', color: '#ffe066', desc: 'Sóng xung kích khổng lồ quét sạch đạn và dọn quái quanh xe!', maxStacks: 8, minStar: 5, customEffectKind: 'shockwave' },
  { id: 's5_supernova_beam', name: 'Siêu Tân Tinh Quang Pháo', tag: '5★+ · LASER', color: '#ffffff', desc: 'Khai hỏa chùm tia laser cực đại thiêu rụi mọi mục tiêu thẳng hàng!', maxStacks: 8, minStar: 5, customEffectKind: 'multi_laser' },
  { id: 's5_apocalypse_nuke', name: 'Bom Tận Thế Siêu Cấp', tag: '5★+ · HẠT NHÂN', color: '#ff922b', desc: 'Thả siêu bom hạt nhân cấp cuối xóa sổ gần như toàn màn hình!', maxStacks: 8, minStar: 5, customEffectKind: 'nuke' },

  // === 20 KỸ NĂNG ĐỘC QUYỀN CHO NHÂN VẬT CUỐI: ABYSS SOVEREIGN ===
  { id: 'ab_dark_trail_burn', name: 'Mặt Đất Hắc Ám Thiêu Đốt', tag: 'ABYSS · 1/20', color: '#ff2a4b', desc: 'Vệt đất đen dưới chân liên tục gây sát thương & làm chậm quái cực mạnh.', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'dark_nova' },
  { id: 'ab_crimson_eye_beam', name: 'Tia Nhìn Hủy Diệt Đỏ', tag: 'ABYSS · 2/20', color: '#ff1e3c', desc: 'Đôi mắt đỏ bắn đôi tia Laser Tử Thần thẳng vào Boss & quái mạnh nhất!', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'abyss_beam' },
  { id: 'ab_obsidian_spikes', name: 'Gai Hắc Diện Thạch', tag: 'ABYSS · 3/20', color: '#9c36b5', desc: 'Trồi hàng loạt tường gai đen đỏ xung quanh xuyên thủng quái vật.', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'frost_spike' },
  { id: 'ab_abyss_nuke', name: 'Hạt Nhân Hư Không Đen', tag: 'ABYSS · 4/20', color: '#ff2a4b', desc: 'Thả quả cầu Bom Hắc Ám phát sóng xung kích rồi nổ đen rực cả bản đồ!', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'nuke' },
  { id: 'ab_shadow_scythes', name: 'Vòng Liềm Tử Thần Xoay', tag: 'ABYSS · 5/20', color: '#fa5252', desc: 'Triệu hồi các Lưỡi Liềm Đỏ Đen xoay quanh xé nát quái & đạn địch!', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'orbit_mace' },
  { id: 'ab_void_shockwave', name: 'Sóng Âm Vực Thẳm', tag: 'ABYSS · 6/20', color: '#cc5de8', desc: 'Phát sóng xung kích hắc ám đẩy văng toàn bộ đàn quái & xóa đạn!', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'shockwave' },
  { id: 'ab_eclipse_lasers', name: 'Nhật Thực 12 Tia Hắc Ám', tag: 'ABYSS · 7/20', color: '#ff2a4b', desc: 'Bắn 12 tia Laser Đen Đỏ tỏa 360° xuyên thủng toàn màn hình!', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'multi_laser' },
  { id: 'ab_black_lightning', name: 'Hắc Lôi Địa Ngục', tag: 'ABYSS · 8/20', color: '#e64980', desc: 'Giáng sét đỏ đen liên hoàn xuống bầy quái kèm hiệu ứng choáng!', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'sky_lightning' },
  { id: 'ab_demon_armor', name: 'Thiết Giáp Ma Thần', tag: 'ABYSS · 9/20', color: '#495057', desc: '+140 Máu tối đa · +8% Giáp · +20% Sát thương Hắc Ám!', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'passive_hyper' },
  { id: 'ab_blood_harvest', name: 'Gặt Hồn Hút Máu', tag: 'ABYSS · 10/20', color: '#ff2a4b', desc: 'Hạ quái hồi +6 HP mỗi tầng & tăng +15% Tỉ lệ Đầu Lâu rơi!', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'passive_hyper' },
  { id: 'ab_abyssal_meteor', name: 'Thiên Thạch Hắc Ám', tag: 'ABYSS · 11/20', color: '#be4bdb', desc: 'Gọi thiên thạch đen lửa rơi nổ liên hoàn đốt sạch bầy quái!', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'meteor' },
  { id: 'ab_dark_shield', name: 'Khiên Bóng Tối Bất Diệt', tag: 'ABYSS · 12/20', color: '#ff4d4f', desc: 'Dựng khiên hắc ám định kỳ giúp miễn nhiễm sát thương & phản đòn!', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'divine_shield' },
  { id: 'ab_shadow_legion', name: 'Quân Đoàn Bóng Tối', tag: 'ABYSS · 13/20', color: '#9c36b5', desc: 'Triệu hồi kỵ sĩ bóng đêm chạy quanh tự động xả đạn đỏ!', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'shadow_clone' },
  { id: 'ab_crimson_slashes', name: 'Vạn Trảm Huyết Sắc', tag: 'ABYSS · 14/20', color: '#ff1e3c', desc: 'Chém hàng loạt sóng kiếm khí đỏ đen cực đại về mọi phía!', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'void_slash' },
  { id: 'ab_nether_geyser', name: 'Hồ Máu Địa Ngục', tag: 'ABYSS · 15/20', color: '#c92a2a', desc: 'Kích nổ hồ lửa hắc ám dưới chân Boss gây sát thương theo giây!', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'flame_geyser' },
  { id: 'ab_doom_chronos', name: 'Hồi Chiêu Tận Thế', tag: 'ABYSS · 16/20', color: '#da77f2', desc: 'Giảm 16% thời gian hồi [Q], [F], [SPACE] & [R] cùng +18% Tốc chạy!', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'passive_hyper' },
  { id: 'ab_sovereign_wrath', name: 'Cuồng Nộ Chúa Tể', tag: 'ABYSS · 17/20', color: '#ff2a4b', desc: 'Tăng +45% Sát thương & +10% Chí mạng cho mọi vũ khí!', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'passive_hyper' },
  { id: 'ab_void_singularity', name: 'Vòng Xoáy Hố Đen', tag: 'ABYSS · 18/20', color: '#7950f2', desc: 'Tạo hố đen hút nát đàn quái lại một điểm rồi kích nổ!', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'dark_nova' },
  { id: 'ab_hell_barrage', name: 'Mưa Đạn Vực Thẳm', tag: 'ABYSS · 19/20', color: '#ff6b6b', desc: 'Phóng 16 quả cầu Hắc Ám tỏa vòng tròn xung quanh liên tục!', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'void_slash' },
  { id: 'ab_eternal_eclipse', name: 'Nhật Thực Vĩnh Hằng', tag: 'ABYSS · 20/20', color: '#ffd43b', desc: 'Khuếch đại +60% uy lực kỹ năng [Q] & [F] và cộng +100 Máu tối đa!', maxStacks: 6, heroExclusive: 'abyss_sovereign', customEffectKind: 'dark_nova' },

  // === 10 CHIÊU MỚI KHI LÊN LEVEL (TẤN CÔNG & KHỐNG CHẾ ĐA DẠNG) ===
  { id: 's_phantom_boomerang', name: 'Lưỡi Hái Hồi Mã', tag: 'CHIÊU MỚI · 1/10', color: '#e599f7', desc: 'Phóng đại lưỡi hái xoáy bay ra chém xuyên bầy quái rồi quay ngược về gây sát thương kép!', maxStacks: 8, customEffectKind: 'boomerang' },
  { id: 's_orbital_satellite', name: 'Vệ Tinh Pháo Hạm', tag: 'CHIÊU MỚI · 2/10', color: '#3bc9db', desc: 'Triệu hồi Vệ Tinh chiến đấu bay trên đầu tự động khóa mục tiêu bắn Plasma truy đuổi!', maxStacks: 8, customEffectKind: 'satellite' },
  { id: 's_thunder_totem', name: 'Trụ Sét Thiên Lôi', tag: 'CHIÊU MỚI · 3/10', color: '#ffe066', desc: 'Phóng hồ quang điện cao thế giật liên hoàn 7 mục tiêu kèm hiệu ứng làm choáng!', maxStacks: 8, customEffectKind: 'thunder_totem' },
  { id: 's_inferno_ring', name: 'Vòng Cầu Lửa Hộ Thân', tag: 'CHIÊU MỚI · 4/10', color: '#ff6b6b', desc: 'Tạo vòng cầu lửa hỏa ngục xoay vây quanh thân đốt cháy & nổ lan mọi quái áp sát!', maxStacks: 8, customEffectKind: 'inferno_ring' },
  { id: 's_gravity_well', name: 'Giếng Trọng Lực Hư Không', tag: 'CHIÊU MỚI · 5/10', color: '#9775fa', desc: 'Mở giếng trọng lực hút toàn bộ quái xung quanh gom lại một điểm rồi nghiền nát!', maxStacks: 8, customEffectKind: 'gravity_well' },
  { id: 's_ricochet_discs', name: 'Đĩa Cưa Nảy Liên Hoàn', tag: 'CHIÊU MỚI · 6/10', color: '#ffa94d', desc: 'Phóng đĩa cưa hợp kim sắc bén nảy bật liên tiếp qua 6 mục tiêu tốc độ cực cao!', maxStacks: 8, customEffectKind: 'ricochet_disc' },
  { id: 's_chrono_field', name: 'Trường Ngưng Đọng Thời Gian', tag: 'CHIÊU MỚI · 7/10', color: '#74c0fc', desc: 'Tạo kết giới thời gian làm chậm 70% quái vật trong phạm vi & tăng tốc bắn cho bản thân!', maxStacks: 8, minStar: 3, customEffectKind: 'chrono_field' },
  { id: 's_acid_rain_storm', name: 'Cơn Mưa Axit Ăn Mòn', tag: 'CHIÊU MỚI · 8/10', color: '#69db7c', desc: 'Gọi vùng axit độc ăn mòn rỉ sét giáp Boss & rút máu liên tục theo giây!', maxStacks: 8, customEffectKind: 'acid_rain' },
  { id: 's_railgun_turret', name: 'Pháo Tự Hành Railgun', tag: 'CHIÊU MỚI · 9/10', color: '#22b8cf', desc: 'Gắn ụ pháo Railgun tự động khóa thẳng đầu Boss bắn tia xuyên thấu giáp cực đại!', maxStacks: 8, minStar: 3, customEffectKind: 'railgun_turret' },
  { id: 's_phoenix_rebirth', name: 'Phượng Hoàng Lửa Bất Diệt', tag: 'CHIÊU MỚI · 10/10', color: '#ff922b', desc: 'Phóng chim lửa Phượng Hoàng thiêu rụi hàng dài quái & tự hồi 35% HP khi máu thấp!', maxStacks: 8, minStar: 3, customEffectKind: 'phoenix_rebirth' },

  // === 20 NÂNG CẤP VŨ KHÍ & HỎA LỰC TRÊN NGƯỜI 10 SAO (minStar: 10) ===
  { id: 'w10_twin_vulcan_turret', name: 'Súng Máy 6 Nòng Gắn Vai', tag: '10★ HỎA LỰC · 1/20', color: '#ffd43b', desc: 'Gắn thêm cặp ụ súng Vulcan 6 nòng trên vai xe tự động xả mưa đạn liên thanh siêu tốc!', maxStacks: 6, minStar: 10, customEffectKind: 'weapon10_arsenal' },
  { id: 'w10_shoulder_missile_pod', name: 'Giàn Tên Lửa Đeo Lưng', tag: '10★ VŨ KHÍ · 2/20', color: '#ff6b6b', desc: 'Gắn bệ phóng 6 tên lửa tầm nhiệt trên lưng tự động khóa mục tiêu Boss phát nổ diện rộng!', maxStacks: 6, minStar: 10, customEffectKind: 'weapon10_arsenal' },
  { id: 'w10_dorsal_railgun', name: 'Siêu Pháo Railgun Đeo Vai', tag: '10★ VŨ KHÍ · 3/20', color: '#00f0ff', desc: 'Gắn siêu nòng Railgun trên nóc xe bắn tia xuyên phá vô hạn kèm sát thương chí mạng!', maxStacks: 6, minStar: 10, customEffectKind: 'weapon10_arsenal' },
  { id: 'w10_wing_flamethrowers', name: 'Đôi Cánh Phun Lửa Kép', tag: '10★ HỎA LỰC · 4/20', color: '#ff922b', desc: 'Trang bị 2 vòi phun lửa áp suất cao hai bên hông xe thiêu cháy quái 2 bên sườn!', maxStacks: 6, minStar: 10, customEffectKind: 'weapon10_arsenal' },
  { id: 'w10_orbital_plasma_cannon', name: 'Pháo Plasma Hạt Nhân', tag: '10★ VŨ KHÍ · 5/20', color: '#cc5de8', desc: 'Gắn pháo Plasma hạng nặng phóng cầu năng lượng tím nổ hố đen hút nát bầy quái!', maxStacks: 6, minStar: 10, customEffectKind: 'weapon10_arsenal' },
  { id: 'w10_quad_shotgun_wings', name: 'Tứ Nòng Hoa Cải Gắn Thân', tag: '10★ VŨ KHÍ · 6/20', color: '#ffa94d', desc: 'Gắn thêm 4 nòng Shotgun công suất lớn bắn chùm đạn hoa cải quét sạch phía trước!', maxStacks: 6, minStar: 10, customEffectKind: 'weapon10_arsenal' },
  { id: 'w10_prism_laser_crown', name: 'Vương Miện Laser 16 Tia', tag: '10★ HỎA LỰC · 7/20', color: '#66d9e8', desc: 'Trang bị vòng phát Laser trên đầu bắn nát 16 tia ánh sáng hủy diệt xung quanh!', maxStacks: 6, minStar: 10, customEffectKind: 'weapon10_arsenal' },
  { id: 'w10_tesla_coil_backpack', name: 'Lò Sét Cao Áp Đeo Lưng', tag: '10★ HỎA LỰC · 8/20', color: '#7950f2', desc: 'Đeo lò cuộn Tesla sau lưng phóng sét cao thế giật liên hoàn 10 mục tiêu cùng lúc!', maxStacks: 6, minStar: 10, customEffectKind: 'weapon10_arsenal' },
  { id: 'w10_cryo_blizzard_cannon', name: 'Pháo Bão Tuyết Gắn Nóc', tag: '10★ VŨ KHÍ · 9/20', color: '#a5f3fc', desc: 'Gắn pháo băng siêu lạnh bắn loạt gai băng xuyên giáp đóng băng toàn bộ Boss & quái!', maxStacks: 6, minStar: 10, customEffectKind: 'weapon10_arsenal' },
  { id: 'w10_blade_launcher_rack', name: 'Giá Phóng Đại Đao Xuyên', tag: '10★ VŨ KHÍ · 10/20', color: '#da77f2', desc: 'Gắn giá phóng đại đao năng lượng khổng lồ chém xuyên thủng cả đoàn quân quái!', maxStacks: 6, minStar: 10, customEffectKind: 'weapon10_arsenal' },
  { id: 'w10_antimatter_mortar', name: 'Pháo Cối Phản Vật Chất', tag: '10★ HỎA LỰC · 11/20', color: '#be4bdb', desc: 'Gắn pháo cối hạng nặng bắn đạn bom nguyên tử mini nổ liên hoàn trên đường!', maxStacks: 6, minStar: 10, customEffectKind: 'weapon10_arsenal' },
  { id: 'w10_gatling_halo', name: 'Vòng Tròn 8 Súng Bay', tag: '10★ VŨ KHÍ · 12/20', color: '#ffd43b', desc: 'Triệu hồi 8 khẩu súng ma thuật bay lơ lửng quanh người tự động xả đạn 360 độ!', maxStacks: 6, minStar: 10, customEffectKind: 'weapon10_arsenal' },
  { id: 'w10_inferno_tailpipe', name: 'Ống Xả Tên Lửa Hỏa Ngục', tag: '10★ HỎA LỰC · 13/20', color: '#fa5252', desc: 'Nâng cấp ống xả rải biển lửa dung nham & phóng tên lửa truy đuổi mỗi giây!', maxStacks: 6, minStar: 10, customEffectKind: 'weapon10_arsenal' },
  { id: 'w10_hyper_sniper_rig', name: 'Giàn Bắn Tỉa Xuyên Tâm', tag: '10★ VŨ KHÍ · 14/20', color: '#ffffff', desc: 'Gắn nòng súng bắn tỉa siêu thanh chí mạng 100% nhắm thẳng Boss gây sát thương khủng!', maxStacks: 6, minStar: 10, customEffectKind: 'weapon10_arsenal' },
  { id: 'w10_abyss_reaper_array', name: 'Thập Tự Liềm Tử Thần', tag: '10★ VŨ KHÍ · 15/20', color: '#ff2a4b', desc: 'Trang bị 6 đại liềm tử thần xoay quanh thân chém tan quái & phá hủy đạn địch!', maxStacks: 6, minStar: 10, customEffectKind: 'weapon10_arsenal' },
  { id: 'w10_overdrive_ammo_core', name: 'Lõi Đạn Vô Tận Siêu Thanh', tag: '10★ HỎA LỰC · 16/20', color: '#69db7c', desc: 'Tăng +45% Tốc độ bắn & +3 Tia đạn bổ sung cho toàn bộ súng chính trên người!', maxStacks: 6, minStar: 10, customEffectKind: 'weapon10_arsenal' },
  { id: 'w10_titan_firepower_core', name: 'Lõi Hỏa Lực Tối Thượng', tag: '10★ HỎA LỰC · 17/20', color: '#ff922b', desc: 'Khuếch đại +65% Toàn bộ Sát Thương Hỏa Lực & +15% Tỷ lệ Chí Mạng!', maxStacks: 6, minStar: 10, customEffectKind: 'weapon10_arsenal' },
  { id: 'w10_cluster_bomb_bay', name: 'Khoang Thả Bom Chùm', tag: '10★ HỎA LỰC · 18/20', color: '#ff4d4f', desc: 'Gắn khoang bom dưới gầm xe rải hàng loạt bom chùm phát nổ tan xác bầy quái!', maxStacks: 6, minStar: 10, customEffectKind: 'weapon10_arsenal' },
  { id: 'w10_dragon_breath_turret', name: 'Đầu Rồng Phun Lửa Gắn Mũi', tag: '10★ VŨ KHÍ · 19/20', color: '#ff6b6b', desc: 'Gắn đầu rồng cơ khí trước mũi xe phun chùm cầu lửa rồng khổng lồ bất tận!', maxStacks: 6, minStar: 10, customEffectKind: 'weapon10_arsenal' },
  { id: 'w10_omega_arsenal_link', name: 'Liên Kết Kho Vũ Khí Omega', tag: '10★ HỎA LỰC · 20/20', color: '#ffe066', desc: 'Kích hoạt toàn bộ vũ khí gắn trên người bắn nhanh gấp đôi & +120 Máu tối đa!', maxStacks: 6, minStar: 10, customEffectKind: 'weapon10_arsenal' },

  // === 10 NÂNG CẤP CHIÊU MỚI 10 SAO SÁT THƯƠNG CỰC CAO (minStar: 10) ===
  { id: 'u10_supernova_annihilation', name: 'Siêu Tân Tinh Hủy Diệt', tag: '10★ SIÊU CHIÊU · 1/10', color: '#ffe066', desc: 'Kích nổ Siêu Tân Tinh cực đại thiêu rụi toàn bộ quái vật trên màn hình với sát thương x14!', maxStacks: 6, minStar: 10, customEffectKind: 'ultra10_skill' },
  { id: 'u10_void_cataclysm', name: 'Đại Hồng Thủy Hư Không', tag: '10★ SIÊU CHIÊU · 2/10', color: '#be4bdb', desc: 'Mở 4 Hố Đen Hư Không khổng lồ hút chặt & nghiền nát bầy quái sát thương x6.5 mỗi nhịp!', maxStacks: 6, minStar: 10, customEffectKind: 'ultra10_skill' },
  { id: 'u10_celestial_sword_rain', name: 'Vạn Kiếm Thiên Giới', tag: '10★ SIÊU CHIÊU · 3/10', color: '#fff3bf', desc: 'Phóng cơn mưa 18 Thanh Thần Kiếm Hoàng Kim xuyên thấu toàn bộ đội hình quái (x9.5 ST)!', maxStacks: 6, minStar: 10, customEffectKind: 'ultra10_skill' },
  { id: 'u10_orbital_nuke_swarm', name: 'Bão Bom Nguyên Tử Quỹ Đạo', tag: '10★ SIÊU CHIÊU · 4/10', color: '#ff4d4f', desc: 'Nã 5 quả Bom Hạt Nhân Quỹ Đạo nổ tan xác Boss & xóa sổ đạn địch (x12 ST)!', maxStacks: 6, minStar: 10, customEffectKind: 'ultra10_skill' },
  { id: 'u10_prism_death_matrix', name: 'Ma Trận Laze Tử Thần 24 Tia', tag: '10★ SIÊU CHIÊU · 5/10', color: '#00f0ff', desc: 'Khai hỏa 24 tia Laze Tử Thần đa sắc cắt nát toàn bản đồ gây sát thương x10.5!', maxStacks: 6, minStar: 10, customEffectKind: 'ultra10_skill' },
  { id: 'u10_abyss_god_judgement', name: 'Thẩm Phán Hắc Thần Vương', tag: '10★ SIÊU CHIÊU · 6/10', color: '#ff1e3c', desc: 'Giáng 8 Cột Sáng Trừng Phạt Tử Thần thẳng xuống đầu Boss gây sát thương x13!', maxStacks: 6, minStar: 10, customEffectKind: 'ultra10_skill' },
  { id: 'u10_infinity_thunder_god', name: 'Vô Cực Lôi Thần Liên Hoàn', tag: '10★ SIÊU CHIÊU · 7/10', color: '#74c0fc', desc: 'Giáng 16 tia Thiên Lôi trắng xanh giật lan hủy diệt làm choáng Boss (x9.8 ST)!', maxStacks: 6, minStar: 10, customEffectKind: 'ultra10_skill' },
  { id: 'u10_crimson_star_collapse', name: 'Hồng Tinh Sụp Đổ', tag: '10★ SIÊU CHIÊU · 8/10', color: '#ff6b6b', desc: 'Gọi 6 Thiên Thạch Đỏ khổng lồ rơi nổ chấn động kép nghiền nát chiến trường (x11.5 ST)!', maxStacks: 6, minStar: 10, customEffectKind: 'ultra10_skill' },
  { id: 'u10_quantum_blade_storm', name: 'Cuồng Phong Đao Lượng Tử', tag: '10★ SIÊU CHIÊU · 9/10', color: '#3bc9db', desc: 'Phóng 14 Đại Đao Lượng Tử xoay tốc độ cao xuyên phá vô hạn gây sát thương x8.8!', maxStacks: 6, minStar: 10, customEffectKind: 'ultra10_skill' },
  { id: 'u10_hyper_omega_beam', name: 'Đại Pháo Omega Tận Thế', tag: '10★ SIÊU CHIÊU · 10/11', color: '#ff2a4b', desc: 'Bắn chùm Tia Omega siêu khổng lồ xuyên thẳng bản đồ với sát thương hủy diệt x16!', maxStacks: 6, minStar: 10, customEffectKind: 'ultra10_skill' },
  { id: 'u10_spike_ring_fortress', name: 'Vòng Tròn Gai Tử Thần 10★', tag: '10★ SIÊU CHIÊU · VÒNG GAI', color: '#ff922b', desc: 'Triệu hồi Vòng Tròn Gai khổng lồ bọc kín 360° quanh người, đâm xuyên, đẩy lùi và gây sát thương cực lớn x11!', maxStacks: 6, minStar: 10, customEffectKind: 'ultra10_skill' },
  { id: 'u10_immortal_shadow_shield', name: 'Khiên Bóng Tối Bất Tử', tag: '10★ TỐI THƯỢNG · BẤT TỬ 20S', color: '#a855f7', desc: 'Triệu hồi Quả Cầu Khiên Bóng Tối đầy gai xoay quanh thân, BẤT TỬ hoàn toàn trong 20 giây, xóa đạn địch & nghiền nát bầy quái!', maxStacks: 5, minStar: 10, customEffectKind: 'ultra10_skill' },

  // === 30 NÂNG CẤP 11 SAO VIP TỐI THƯỢNG (minStar: 11) ===
  { id: 'u11_god_gatling_storm', name: 'Đại Pháo Gatling Thần Thánh 11★', tag: '11★ SIÊU VIP · 1/30', color: '#ffd43b', desc: 'Xả bão đạn ánh sáng thần thánh cực nhanh quét sạch mọi kẻ thù (x18 ST)!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_quantum_black_hole', name: 'Hố Đen Lượng Tử Tối Thượng', tag: '11★ SIÊU VIP · 2/30', color: '#9c36b5', desc: 'Tạo hố đen hút nát toàn bộ bản đồ & kích nổ nguyên tử (x20 ST)!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_celestial_sword_apocalypse', name: 'Thần Kiếm Trấn Thiên 11★', tag: '11★ SIÊU VIP · 3/30', color: '#fff3bf', desc: 'Triệu hồi 30 thanh Thần Kiếm chém nát đội hình quái vật (x19 ST)!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_orbital_nuke_matrix', name: 'Ma Trận Hạt Nhân Quỹ Đạo', tag: '11★ SIÊU VIP · 4/30', color: '#ff4d4f', desc: 'Nã liên hoàn 10 quả bom nguyên tử quỹ đạo phá hủy màn hình (x22 ST)!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_prism_death_ray_36', name: '36 Tia Laze Tử Thần Quang Phổ', tag: '11★ SIÊU VIP · 5/30', color: '#00f0ff', desc: 'Phóng 36 tia laze quang phổ cắt nát mọi sinh vật trên bản đồ (x21 ST)!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_abyss_hell_judgement', name: 'Phán Xét Hắc Ám Tối Cao', tag: '11★ SIÊU VIP · 6/30', color: '#ff1e3c', desc: 'Giáng 16 cột sáng trừng phạt hắc ám thiêu rụi Boss (x25 ST)!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_infinity_thunder_storm', name: 'Bão Sấm Vô Cực 11★', tag: '11★ SIÊU VIP · 7/30', color: '#74c0fc', desc: 'Giáng 32 tia Thiên Lôi cao áp giật lan làm choáng toàn bản đồ (x18 ST)!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_supernova_collapse', name: 'Sụp Đổ Siêu Tân Tinh 11★', tag: '11★ SIÊU VIP · 8/30', color: '#ff922b', desc: 'Kích nổ siêu tân tinh kép nghiền nát chiến trường (x23 ST)!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_quantum_blade_maelstrom', name: 'Bão Đao Lượng Tử Vô Hạn', tag: '11★ SIÊU VIP · 9/30', color: '#3bc9db', desc: 'Phóng 24 đại đao lượng tử xoay bão xuyên phá mọi mục tiêu (x19 ST)!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_omega_apocalypse_cannon', name: 'Đại Pháo Omega Tận Thế 11★', tag: '11★ SIÊU VIP · 10/30', color: '#ff2a4b', desc: 'Bắn chùm pháo Omega xuyên thẳng bản đồ với sát thương tuyệt đối x28!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_spike_ring_fortress_11', name: 'Vòng Tròn Gai Vô Cực 11★', tag: '11★ SIÊU VIP · 11/30', color: '#f59f00', desc: 'Tạo giáp vòng tròn gai bọc thép khổng lồ xoay đâm xuyên x20 ST!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_immortal_shadow_shield_11', name: 'Khiên Bóng Tối Vĩnh Hằng', tag: '11★ SIÊU VIP · 12/30', color: '#a855f7', desc: 'Dựng khiên bóng tối bất tử liên tục xóa đạn & nghiền nát bầy quái!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_titan_armor_bastion', name: 'Thành Trì Giáp Titan', tag: '11★ SIÊU VIP · 13/30', color: '#868e96', desc: '+300 Máu tối đa · +25% Giáp · Giảm tối đa mọi sát thương nhận vào!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_divine_phoenix_wrath', name: 'Phượng Hoàng Lửa Tối Thượng', tag: '11★ SIÊU VIP · 14/30', color: '#ff6b6b', desc: 'Triệu hồi phượng hoàng lửa thiêu rụi toàn bộ quái & hồi máu liên tục!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_chrono_freeze_matrix', name: 'Kết Giới Ngưng Đọng Vĩnh Hằng', tag: '11★ SIÊU VIP · 15/30', color: '#38d9a9', desc: 'Đóng băng toàn bộ thời gian của quái vật trong bán kính siêu rộng!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_railgun_satellite_grid', name: 'Mạng Lưới Vệ Tinh Railgun', tag: '11★ SIÊU VIP · 16/30', color: '#22b8cf', desc: 'Gắn 4 vệ tinh Railgun tự động bắn tỉa xuyên giáp chí mạng 100%!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_inferno_meteor_shower', name: 'Mưa Thiên Thạch Dung Nham', tag: '11★ SIÊU VIP · 17/30', color: '#e03131', desc: 'Gọi mưa thiên thạch lửa dung nham rải khắp bản đồ (x21 ST)!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_shadow_legion_lord', name: 'Đại Quân Đoàn Bóng Tối', tag: '11★ SIÊU VIP · 18/30', color: '#9c36b5', desc: 'Triệu hồi 8 kỵ sĩ bóng đêm chiến đấu tự động xả đạn hắc ám cực mạnh!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_abyss_reaper_storm', name: 'Bão Liềm Tử Thần Vô Cực', tag: '11★ SIÊU VIP · 19/30', color: '#fa5252', desc: 'Phóng bão lưỡi hái tử thần quét 360 độ xé toạc mọi kẻ thù (x24 ST)!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_godly_crit_overdrive', name: 'Quá Tải Chí Mạng Thần Thánh', tag: '11★ SIÊU VIP · 20/30', color: '#ffd43b', desc: 'Tăng +40% Tỷ lệ Chí Mạng & +150% Sát Thương Chí Mạng toàn cục!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_tesla_coil_megastorm', name: 'Lò Sét Siêu Dẫn Megastorm', tag: '11★ SIÊU VIP · 21/30', color: '#7950f2', desc: 'Phóng bão điện cao thế siêu dẫn giật liên hoàn toàn bộ kẻ địch (x19 ST)!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_cryo_glacier_blizzard', name: 'Bão Băng Tuyết Bắc Cực', tag: '11★ SIÊU VIP · 22/30', color: '#74c0fc', desc: 'Tạo bão băng tuyết đông cứng và nghiền nát toàn bộ đội hình quái!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_antimatter_cluster_storm', name: 'Bão Bom Phản Vật Chất', tag: '11★ SIÊU VIP · 23/30', color: '#be4bdb', desc: 'Nã liên hoàn bom phản vật chất phát nổ nguyên tử diện rộng (x22 ST)!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_dragon_breath_inferno', name: 'Hơi Thở Rồng Lửa Tận Thế', tag: '11★ SIÊU VIP · 24/30', color: '#ff6b6b', desc: 'Phun chùm lửa rồng nguyên thủy thiêu rụi Boss trong chớp mắt (x25 ST)!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_hyper_speed_overdrive', name: 'Siêu Tốc Độ Ánh Sáng', tag: '11★ SIÊU VIP · 25/30', color: '#69db7c', desc: 'Tăng +60 Tốc chạy & +50% Tốc độ bắn cho toàn bộ vũ khí!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_godly_vampire_harvest', name: 'Gặt Hồn Hút Máu Thần Thánh', tag: '11★ SIÊU VIP · 26/30', color: '#ff2a4b', desc: 'Hạ quái hồi +20 HP và tăng cường sát thương dựa trên lượng máu đã mất!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_gravity_crush_singularity', name: 'Nghiền Nát Trọng Lực 11★', tag: '11★ SIÊU VIP · 27/30', color: '#9775fa', desc: 'Tạo áp suất trọng lực cực đại đè bẹp toàn bộ quái vật trên bản đồ (x20 ST)!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_multi_missile_swarm_32', name: '32 Tên Lửa Hành Tinh Tự Dẫn', tag: '11★ SIÊU VIP · 28/30', color: '#ffa94d', desc: 'Phóng 32 tên lửa tự dẫn đường liên tục oanh tạc Boss không ngừng nghỉ!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_ultimate_arsenal_fusion', name: 'Dung Hợp Kho Vũ Khối Tối Cao', tag: '11★ SIÊU VIP · 29/30', color: '#ffd43b', desc: 'Kích hoạt toàn bộ hỏa lực vũ khí hoạt động đồng thời với công suất x3!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },
  { id: 'u11_godly_sovereign_dominion', name: 'Thống Trị Vực Thẳm 11★', tag: '11★ SIÊU VIP · 30/30', color: '#ff1e3c', desc: 'Tăng toàn bộ Sát Thương, Tốc Bắn, Máu và Giáp thêm +100% vĩnh viễn!', maxStacks: 5, minStar: 11, customEffectKind: 'ultra11_skill' },

  // === 12 SAO ULTIMATE: BẤT TỬ 50S & TỐI THƯỢNG (minStar: 12) ===
  { id: 'u12_absolute_immortal_god_aura', name: 'Hào Quang Thần Thánh Tối Thượng 12★', tag: '12★ TUYỆT ĐỈNH · BẤT TỬ 50S', color: '#ffd43b', desc: 'Kích hoạt Hào Quang Thần Thánh Tối Thượng, BẤT TỬ hoàn toàn không nhận bất kỳ sát thương nào trong 50 giây, tăng x30 Sát Thương, +1000 Máu tối đa và tự động hủy diệt mọi quái!', maxStacks: 3, minStar: 12, customEffectKind: 'ultra12_immortal' },

  // === 4 CHỈ SỐ ĐỊA HÌNH CHUYÊN BIỆT THEO NỀN ===
  { id: 'biome_inferno_boots', name: 'Ủng Cách Nhiệt Địa Ngục', tag: 'ĐỊA HÌNH · ĐỊA NGỤC', color: '#ff922b', desc: 'Nâng chỉ số Kháng Nhiệt: xóa phạt nóng địa ngục, miễn nhiễm bỏng dung nham & +12% Sát thương!', maxStacks: 5, biomeExclusive: 'inferno', customEffectKind: 'biome_mastery' },
  { id: 'biome_ice_grip', name: 'Đinh Bám Băng Bắc Cực', tag: 'ĐỊA HÌNH · BĂNG GIÁ', color: '#74c0fc', desc: 'Nâng chỉ số Bám Băng: xóa trượt băng quán tính, hết chậm giá rét & +12% Tốc chạy!', maxStacks: 5, biomeExclusive: 'ice', customEffectKind: 'biome_mastery' },
  { id: 'biome_ocean_fin', name: 'Vây Lướt Sóng Đại Dương', tag: 'ĐỊA HÌNH · BIỂN KHƠI', color: '#38d9a9', desc: 'Nâng chỉ số Lướt Sóng: xóa lực cản nước, kháng dòng hải lưu & +6% Giáp Nước!', maxStacks: 5, biomeExclusive: 'ocean', customEffectKind: 'biome_mastery' },
  { id: 'biome_desert_stride', name: 'Kỹ Năng Đi Trên Cát', tag: 'ĐỊA HÌNH · SA MẠC', color: '#ffd43b', desc: 'Nâng chỉ số Đi Trên Cát: xóa phạt lún cát chậm, miễn nhiễm hố cát lún & +14% Tốc chạy!', maxStacks: 5, biomeExclusive: 'desert', customEffectKind: 'biome_mastery' },

  // === 5 KỸ NĂNG ĐỘC QUYỀN CHO CHIẾN THẦN NHẬT THỰC (ECLIPSE VALKYRIE) ===
  { id: 'ev_solar_lances', name: 'Thương Quang Thái Dương', tag: 'NHẬT THỰC · 1/5', color: '#ffd43b', desc: 'Định kỳ phóng 8 mũi giáo Thái Dương vàng rực xuyên thấu đội hình quái & sạc Năng lượng Nhật Thực!', maxStacks: 6, heroExclusive: 'eclipse_valkyrie', customEffectKind: 'ultra10_skill' },
  { id: 'ev_eclipse_crescents', name: 'Nguyệt Thực Song Trảm', tag: 'NHẬT THỰC · 2/5', color: '#c084fc', desc: 'Chém bão lưỡi trăng khuyết tím đỏ 360 độ xé nát quái vật áp sát và xóa đạn địch!', maxStacks: 6, heroExclusive: 'eclipse_valkyrie', customEffectKind: 'void_slash' },
  { id: 'ev_corona_resonance', name: 'Cộng Hưởng Vành Nhật Thực', tag: 'NHẬT THỰC · 3/5', color: '#38bdf8', desc: 'Tăng +35% Sát thương khi Biến Hình [K] & giảm 40% lượng năng lượng tiêu hao ở Dạng Nguyệt Thực!', maxStacks: 6, heroExclusive: 'eclipse_valkyrie', customEffectKind: 'passive_hyper' },
  { id: 'ev_dual_wings', name: 'Song Dực Quang Ảnh', tag: 'NHẬT THỰC · 4/5', color: '#ffe066', desc: '+30 Tốc chạy · +10% Tỷ lệ Chí Mạng · Giảm 14% Hồi chiêu toàn bộ kỹ năng!', maxStacks: 6, heroExclusive: 'eclipse_valkyrie', customEffectKind: 'passive_hyper' },
  { id: 'ev_zenith_nova', name: 'Thiên Đỉnh Siêu Tân Tinh', tag: 'NHẬT THỰC · 5/5', color: '#ff6b6b', desc: 'Mỗi 4s bung siêu tân tinh nhật thực nổ tung bầy quái và hồi ngay +6% HP!', maxStacks: 6, heroExclusive: 'eclipse_valkyrie', customEffectKind: 'shockwave' },
];

export const AWAKENED_FUSIONS: AwakenedFusionConfig[] = [
  {
    id: 'solar_thunder_halberd',
    name: 'Kích Thiên Lôi Thái Dương',
    tag: 'THỨC TỈNH · LÔI QUANG',
    color: '#ffd43b',
    glowColor: '#00f0ff',
    desc: 'Hợp thể Chùy Sấm & Sét Giật Chuỗi → Tự động phóng Kích Thiên Lôi xuyên thủng hàng quái & giáng bão sét liên hoàn!',
    requiredSkills: ['hammer_throw', 'chain_bolt'],
    cooldownSec: 1.45,
  },
  {
    id: 'inferno_saw_tempest',
    name: 'Bão Đĩa Cưa Địa Ngục',
    tag: 'THỨC TỈNH · HỎA CƯA',
    color: '#ff6b6b',
    glowColor: '#ffa94d',
    desc: 'Hợp thể Khiên Lửa & Đĩa Cưa Nảy → Ném đại đĩa cưa rực lửa nảy bật 8 mục tiêu kèm vụ nổ dung nham!',
    requiredSkills: ['flame_shield_barrier', 's_ricochet_discs'],
    cooldownSec: 1.35,
  },
  {
    id: 'void_chrono_scythe',
    name: 'Lưỡi Hái Hư Không Vĩnh Cửu',
    tag: 'THỨC TỈNH · THỜI KHÔNG',
    color: '#c084fc',
    glowColor: '#74c0fc',
    desc: 'Hợp thể Lưỡi Hái Hồi Mã & Ngưng Đọng Thời Gian → Phóng cặp đại liềm đóng băng thời gian chém kép toàn vùng!',
    requiredSkills: ['s_phantom_boomerang', 's_chrono_field'],
    cooldownSec: 1.65,
  },
  {
    id: 'plasma_rail_matrix',
    name: 'Siêu Pháo Quang Tử Laser',
    tag: 'THỨC TỈNH · QUANG TỬ',
    color: '#00f0ff',
    glowColor: '#66d9e8',
    desc: 'Hợp thể Chùm Laser & Pháo Railgun → Bắn chùm siêu tia xuyên giáp tuyệt đối & cầu Plasma hủy diệt!',
    requiredSkills: ['laser_stream_salvo', 's_railgun_turret'],
    cooldownSec: 1.55,
  },
  {
    id: 'frost_phoenix_crown',
    name: 'Vương Miện Phượng Hoàng Băng Hỏa',
    tag: 'THỨC TỈNH · SONG LONG',
    color: '#ff922b',
    glowColor: '#74c0fc',
    desc: 'Hợp thể Hỏa Long Thần & Phượng Hoàng Lửa → Phóng luồng Băng Hỏa Phượng Hoàng vừa đốt cháy vừa đóng băng Boss!',
    requiredSkills: ['summon_fire_dragon', 's_phoenix_rebirth'],
    cooldownSec: 1.7,
  },
  {
    id: 'eclipse_gravity_cannon',
    name: 'Đại Pháo Trọng Lực Nhật Thực',
    tag: 'THỨC TỈNH · TRỌNG LỰC',
    color: '#a855f7',
    glowColor: '#ff2a4b',
    desc: 'Hợp thể Ném Bom Nổ & Giếng Trọng Lực → Hút gom đàn quái vào tâm hố đen và kích nổ siêu bom trọng lực!',
    requiredSkills: ['bomb_toss', 's_gravity_well'],
    cooldownSec: 2.1,
  },
];

export function getAwakenedFusionById(id: AwakenedWeaponId): AwakenedFusionConfig | undefined {
  return AWAKENED_FUSIONS.find((f) => f.id === id);
}

export function getAwakenedCompletionForCandidate(
  ownedSkills: Record<string, number>,
  awakenedIds: string[],
  candidateSkillId: string
): AwakenedFusionConfig | null {
  for (const fus of AWAKENED_FUSIONS) {
    if (awakenedIds.includes(fus.id)) continue;
    const [a, b] = fus.requiredSkills;
    if (candidateSkillId === a && (ownedSkills[b] || 0) > 0) return fus;
    if (candidateSkillId === b && (ownedSkills[a] || 0) > 0) return fus;
  }
  return null;
}

export function getAwakenedPartnerHintForCandidate(
  ownedSkills: Record<string, number>,
  awakenedIds: string[],
  candidateSkillId: string
): { fusion: AwakenedFusionConfig; partnerName: string } | null {
  for (const fus of AWAKENED_FUSIONS) {
    if (awakenedIds.includes(fus.id)) continue;
    const [a, b] = fus.requiredSkills;
    if (candidateSkillId === a || candidateSkillId === b) {
      const partnerId = candidateSkillId === a ? b : a;
      if ((ownedSkills[partnerId] || 0) === 0) {
        const partnerMeta = SKILL_POOL.find((s) => s.id === partnerId);
        return { fusion: fus, partnerName: partnerMeta?.name || partnerId };
      }
    }
  }
  return null;
}

type RawHeroSkinEntry = Omit<
  HeroSkinConfig,
  'hpBonus' | 'dmgPctBonus' | 'speedBonus' | 'critBonus' | 'armorBonus' | 'unlockCostCoins' | 'unlockCostDiamonds' | 'skinSkill'
>;

const HERO_SKINS_RAW: RawHeroSkinEntry[] = [
  // WARRIOR (5 skins)
  {
    id: 'warrior_crimson_shogun',
    heroId: 'warrior',
    name: 'Huyết Tướng Shogun',
    title: 'Chiến Giáp Đỏ Hoàng Gia',
    rarityLabel: 'CỰC HIẾM',
    badgeColor: '#ff6b6b',
    dropWeight: 10,
    motif: 'blaze',
    capeColor: '#e03131',
    capeDarkColor: '#730c0c',
    auraColor: '#ff922b',
    wingColor: '#ffd43b',
    trimColor: '#ffd43b',
    eyeColor: '#ffe066',
    paletteOverrides: { M: '#c92a2a', m: '#7f1d1d', R: '#ffd43b', H: '#fff3bf', Y: '#ffec99', D: '#2b0b0e' },
    desc: 'Giáp đỏ khảm vàng cổ điển với sừng chiến tướng và áo choàng hoa văn rực lửa.',
  },
  {
    id: 'warrior_frost_valkyrie',
    heroId: 'warrior',
    name: 'Kiếm Thánh Băng Sương',
    title: 'Giáp Pha Lê Bắc Cực',
    rarityLabel: 'SIÊU HIẾM',
    badgeColor: '#74c0fc',
    dropWeight: 7.5,
    motif: 'frost',
    capeColor: '#1971c2',
    capeDarkColor: '#0b2e59',
    auraColor: '#a5f3fc',
    wingColor: '#e7f5ff',
    trimColor: '#74c0fc',
    eyeColor: '#a5f3fc',
    paletteOverrides: { M: '#a5d8ff', m: '#339af0', R: '#00f0ff', H: '#ffffff', Y: '#e7f5ff', D: '#183153' },
    desc: 'Khoác toàn bộ giáp tinh thể băng xanh sáng lấp lánh kèm tinh tú tuyết xoay quanh.',
  },
  {
    id: 'warrior_golden_emperor',
    heroId: 'warrior',
    name: 'Hoàng Kim Chiến Đế',
    title: 'Thần Giáp Vàng Ròng',
    rarityLabel: 'THẦN THOẠI',
    badgeColor: '#ffd43b',
    dropWeight: 5.5,
    motif: 'divine',
    capeColor: '#f59f00',
    capeDarkColor: '#8c4a00',
    auraColor: '#fff3bf',
    wingColor: '#ffd43b',
    trimColor: '#ffffff',
    eyeColor: '#ffffff',
    paletteOverrides: { M: '#ffd43b', m: '#d97706', R: '#ffffff', H: '#fff9db', Y: '#ffffff', D: '#78350f' },
    desc: 'Bộ chiến giáp mạ vàng ròng hoàng đế tỏa vầng hào quang chói lọi.',
  },
  {
    id: 'warrior_cyber_ronin',
    heroId: 'warrior',
    name: 'Cyber Samurai X',
    title: 'Chiến Giáp Neon Tương Lai',
    rarityLabel: 'VÔ CỰC',
    badgeColor: '#00f0ff',
    dropWeight: 3.8,
    motif: 'cyber',
    capeColor: '#1098ad',
    capeDarkColor: '#0c2333',
    auraColor: '#00f0ff',
    wingColor: '#66d9e8',
    trimColor: '#ff4d94',
    eyeColor: '#00f0ff',
    paletteOverrides: { M: '#212529', m: '#0b7285', R: '#00f0ff', H: '#ff4d94', Y: '#00f0ff', D: '#111827' },
    desc: 'Giáp hợp kim đen ánh neon xanh hồng cùng kiếm quang tử phát sáng.',
  },
  {
    id: 'warrior_abyss_berserker',
    heroId: 'warrior',
    name: 'Cuồng Thần Hắc Ngục',
    title: 'Chiến Giáp Hư Vô Tối Thượng',
    rarityLabel: 'ĐỘC TÔN',
    badgeColor: '#e64980',
    dropWeight: 2.2,
    motif: 'void',
    capeColor: '#9c36b5',
    capeDarkColor: '#1f0829',
    auraColor: '#ff2a4b',
    wingColor: '#f06595',
    trimColor: '#ff2a4b',
    eyeColor: '#ff2a4b',
    paletteOverrides: { M: '#2b1038', m: '#14081c', R: '#ff2a4b', H: '#f783ac', Y: '#ff2a4b', D: '#09050d' },
    desc: 'Áo giáp hắc thạch nứt rạn năng lượng đỏ tím rực cháy quanh thân.',
  },
  {
    id: 'warrior_dragon_sovereign',
    heroId: 'warrior',
    name: 'Thiên Long Chiến Đế',
    title: 'Vương Giả Tinh Vân Vũ Trụ',
    rarityLabel: 'TỐI THƯỢNG',
    badgeColor: '#ffd43b',
    dropWeight: 1.3,
    motif: 'cosmic',
    capeColor: '#f59f00',
    capeDarkColor: '#240b36',
    auraColor: '#00f0ff',
    wingColor: '#ffd43b',
    trimColor: '#fff3bf',
    eyeColor: '#00f0ff',
    paletteOverrides: { M: '#3b0764', m: '#170426', R: '#ffd43b', H: '#00f0ff', Y: '#fff3bf', D: '#090312' },
    desc: 'Chiến giáp Long Thần Vũ Trụ tối thượng với vương miện thiên hà và song dực tinh vân.',
  },

  // RANGER (5 skins)
  {
    id: 'ranger_autumn_lord',
    heroId: 'ranger',
    name: 'Phong Diệp Xạ Thủ',
    title: 'Hành Giả Rừng Thu Vàng',
    rarityLabel: 'CỰC HIẾM',
    badgeColor: '#ffa94d',
    dropWeight: 7.5,
    motif: 'blaze',
    capeColor: '#d9480f',
    capeDarkColor: '#662004',
    auraColor: '#ffc078',
    wingColor: '#ffd43b',
    trimColor: '#ffd8a8',
    eyeColor: '#ffd43b',
    paletteOverrides: { G: '#e8590c', g: '#9c3605', L: '#ffd8a8', Y: '#ffe066', N: '#6b3e1b' },
    desc: 'Trang phục lá phong rực rỡ với cầu vai vàng đồng và dây cung phát sáng.',
  },
  {
    id: 'ranger_arctic_stalker',
    heroId: 'ranger',
    name: 'Băng Tiễn Sát Thủ',
    title: 'Kỵ Sĩ Tuyết Bắc Cực',
    rarityLabel: 'SIÊU HIẾM',
    badgeColor: '#66d9e8',
    dropWeight: 5.5,
    motif: 'frost',
    capeColor: '#22b8cf',
    capeDarkColor: '#0b3d4a',
    auraColor: '#a5f3fc',
    wingColor: '#e3fafc',
    trimColor: '#ffffff',
    eyeColor: '#66d9e8',
    paletteOverrides: { G: '#3bc9db', g: '#1098ad', L: '#e3fafc', Y: '#ffffff', N: '#1f3a4d' },
    desc: 'Áo choàng lông trắng tuyết và cung băng tinh khiết lấp lánh.',
  },
  {
    id: 'ranger_jade_phoenix',
    heroId: 'ranger',
    name: 'Ngọc Phượng Thần Cung',
    title: 'Truyền Nhân Linh Thú',
    rarityLabel: 'THẦN THOẠI',
    badgeColor: '#38d9a9',
    dropWeight: 4.0,
    motif: 'divine',
    capeColor: '#12b886',
    capeDarkColor: '#064e3b',
    auraColor: '#63e6be',
    wingColor: '#96f2d7',
    trimColor: '#ffd43b',
    eyeColor: '#fff3bf',
    paletteOverrides: { G: '#20c997', g: '#0ca678', L: '#fff3bf', Y: '#ffd43b', N: '#099268' },
    desc: 'Giáp ngọc lục bảo khảm vàng cùng hào quang phượng hoàng lục sắc.',
  },
  {
    id: 'ranger_neon_sniper',
    heroId: 'ranger',
    name: 'Xạ Thủ Lượng Tử',
    title: 'Công Nghệ Quang Học',
    rarityLabel: 'VÔ CỰC',
    badgeColor: '#9775fa',
    dropWeight: 2.8,
    motif: 'cyber',
    capeColor: '#5f3dc4',
    capeDarkColor: '#1b1140',
    auraColor: '#00f0ff',
    wingColor: '#b197fc',
    trimColor: '#00f0ff',
    eyeColor: '#00f0ff',
    paletteOverrides: { G: '#343a40', g: '#1c1f24', L: '#00f0ff', Y: '#b197fc', N: '#495057' },
    desc: 'Kính ngắm laser điện tử với bộ giáp tàng hình công nghệ cao.',
  },
  {
    id: 'ranger_eclipse_hunter',
    heroId: 'ranger',
    name: 'Thợ Săn Nhật Thực',
    title: 'Chúa Tể Mũi Tên Hắc Ám',
    rarityLabel: 'ĐỘC TÔN',
    badgeColor: '#ff4d4f',
    dropWeight: 1.6,
    motif: 'void',
    capeColor: '#2b0912',
    capeDarkColor: '#090306',
    auraColor: '#ff2a4b',
    wingColor: '#ffd43b',
    trimColor: '#ff4d4f',
    eyeColor: '#ff2a4b',
    paletteOverrides: { G: '#18141c', g: '#0a070d', L: '#ff6b6b', Y: '#ff2a4b', N: '#3b0712' },
    desc: 'Mũ trùm hắc ám viền nhật thực đỏ rực với cánh cung lửa địa ngục.',
  },
  {
    id: 'ranger_starlight_seraph',
    heroId: 'ranger',
    name: 'Tinh Tú Thần Tiễn',
    title: 'Cung Thủ Thiên Hà Tối Thượng',
    rarityLabel: 'TỐI THƯỢNG',
    badgeColor: '#00f0ff',
    dropWeight: 1.0,
    motif: 'cosmic',
    capeColor: '#5f3dc4',
    capeDarkColor: '#0e0826',
    auraColor: '#ffd43b',
    wingColor: '#00f0ff',
    trimColor: '#fff3bf',
    eyeColor: '#ffd43b',
    paletteOverrides: { G: '#1e1b4b', g: '#0c0a24', L: '#00f0ff', Y: '#ffd43b', N: '#312e81' },
    desc: 'Áo choàng tinh tú lấp lánh ánh sao băng với cánh thiên hà bắn tiễn xuyên không.',
  },

  // THIEF (5 skins)
  {
    id: 'thief_blood_oni',
    heroId: 'thief',
    name: 'Quỷ Dạ Xoa Đỏ',
    title: 'Nhẫn Giả Huyết Ảnh',
    rarityLabel: 'CỰC HIẾM',
    badgeColor: '#fa5252',
    dropWeight: 6.5,
    motif: 'blaze',
    capeColor: '#c92a2a',
    capeDarkColor: '#4a0c0c',
    auraColor: '#ff6b6b',
    wingColor: '#ffa8a8',
    trimColor: '#ffd43b',
    eyeColor: '#ff2a4b',
    paletteOverrides: { P: '#a61e1e', p: '#5c0f0f', v: '#ff8787', R: '#ffd43b', d: '#1c0b0e' },
    desc: 'Khăn choàng đỏ thẫm rực lửa cùng cặp đoản kiếm huyết sắc.',
  },
  {
    id: 'thief_glacier_shinobi',
    heroId: 'thief',
    name: 'Nhẫn Giả Băng Ảnh',
    title: 'Bóng Ma Bão Tuyết',
    rarityLabel: 'SIÊU HIẾM',
    badgeColor: '#4dabf7',
    dropWeight: 4.8,
    motif: 'frost',
    capeColor: '#1c7ed6',
    capeDarkColor: '#0a2540',
    auraColor: '#a5f3fc',
    wingColor: '#74c0fc',
    trimColor: '#e7f5ff',
    eyeColor: '#a5f3fc',
    paletteOverrides: { P: '#1864ab', p: '#0b2e59', v: '#a5f3fc', R: '#74c0fc', d: '#112233' },
    desc: 'Giáp ẩn thân băng lam tỏa khí lạnh sắc bén quanh đôi dao găm.',
  },
  {
    id: 'thief_celestial_assassin',
    heroId: 'thief',
    name: 'Thích Khách Bạch Kim',
    title: 'Thánh Ảnh Hoàng Đạo',
    rarityLabel: 'THẦN THOẠI',
    badgeColor: '#ffe066',
    dropWeight: 3.5,
    motif: 'divine',
    capeColor: '#f8f9fa',
    capeDarkColor: '#868e96',
    auraColor: '#ffd43b',
    wingColor: '#fff3bf',
    trimColor: '#ffd43b',
    eyeColor: '#ffd43b',
    paletteOverrides: { P: '#e9ecef', p: '#adb5bd', v: '#ffd43b', R: '#fcc419', d: '#495057' },
    desc: 'Trang phục bạch kim hoàng gia điểm vàng sang trọng cực hiếm.',
  },
  {
    id: 'thief_cyber_phantom',
    heroId: 'thief',
    name: 'Ảo Ảnh Ma Trận',
    title: 'Cyber Ninja 2099',
    rarityLabel: 'VÔ CỰC',
    badgeColor: '#00f0ff',
    dropWeight: 2.4,
    motif: 'cyber',
    capeColor: '#15aabf',
    capeDarkColor: '#091f2c',
    auraColor: '#00f0ff',
    wingColor: '#ff4d94',
    trimColor: '#00f0ff',
    eyeColor: '#00f0ff',
    paletteOverrides: { P: '#0c1824', p: '#050b12', v: '#00f0ff', R: '#ff4d94', d: '#102a43' },
    desc: 'Mặt nạ kỹ thuật số và lưỡi kiếm plasma chớp tắt liên hoàn.',
  },
  {
    id: 'thief_void_nightmare',
    heroId: 'thief',
    name: 'Ác Mộng Hư Không',
    title: 'Tuyệt Sát Bóng Tối',
    rarityLabel: 'ĐỘC TÔN',
    badgeColor: '#cc5de8',
    dropWeight: 1.4,
    motif: 'void',
    capeColor: '#862e9c',
    capeDarkColor: '#14051a',
    auraColor: '#e599f7',
    wingColor: '#be4bdb',
    trimColor: '#ff2a4b',
    eyeColor: '#ff2a4b',
    paletteOverrides: { P: '#190a24', p: '#0c0512', v: '#e599f7', R: '#be4bdb', d: '#09030f' },
    desc: 'Hình thái tối thượng tan vào bóng đêm với 4 ấn ký hư không xoay quanh.',
  },
  {
    id: 'thief_eclipse_shinobi',
    heroId: 'thief',
    name: 'Nhật Thực Vô Ảnh',
    title: 'Thần Ảnh Xuyên Không Gian',
    rarityLabel: 'TỐI THƯỢNG',
    badgeColor: '#f783ac',
    dropWeight: 0.9,
    motif: 'cosmic',
    capeColor: '#9c36b5',
    capeDarkColor: '#0b0314',
    auraColor: '#ff4d94',
    wingColor: '#00f0ff',
    trimColor: '#ffd43b',
    eyeColor: '#00f0ff',
    paletteOverrides: { P: '#1b0b2e', p: '#090312', v: '#00f0ff', R: '#ff4d94', d: '#05020a' },
    desc: 'Chiến giáp Nhẫn Giả Tinh Không ẩn hiện giữa nhật thực hồng tím và tia sáng lượng tử.',
  },

  // WIZARD (5 skins)
  {
    id: 'wizard_pyro_archmage',
    heroId: 'wizard',
    name: 'Hỏa Ngục Pháp Sư',
    title: 'Đại Sư Ngọn Lửa Vĩnh Cửu',
    rarityLabel: 'CỰC HIẾM',
    badgeColor: '#ff922b',
    dropWeight: 10,
    motif: 'blaze',
    capeColor: '#e8590c',
    capeDarkColor: '#5c1804',
    auraColor: '#ffa94d',
    wingColor: '#ffd43b',
    trimColor: '#ffd43b',
    eyeColor: '#ffe066',
    paletteOverrides: { P: '#c92a2a', p: '#731010', v: '#ff922b', C: '#ffd43b', Y: '#ffa94d' },
    desc: 'Áo bào đỏ cam cổ xưa với ngọc trượng mặt trời rực cháy.',
  },
  {
    id: 'wizard_starlight_oracle',
    heroId: 'wizard',
    name: 'Tiên Tri Tinh Tú',
    title: 'Pháp Sư Ngân Hà Băng',
    rarityLabel: 'SIÊU HIẾM',
    badgeColor: '#74c0fc',
    dropWeight: 7.5,
    motif: 'frost',
    capeColor: '#1c7ed6',
    capeDarkColor: '#0b1e3b',
    auraColor: '#a5f3fc',
    wingColor: '#d0ebff',
    trimColor: '#ffffff',
    eyeColor: '#a5f3fc',
    paletteOverrides: { P: '#1971c2', p: '#0d3166', v: '#a5f3fc', C: '#ffffff', Y: '#74c0fc' },
    desc: 'Mũ pháp sư ánh sao ngân hà kèm tinh cầu băng trôi nổi.',
  },
  {
    id: 'wizard_arcane_seraph',
    heroId: 'wizard',
    name: 'Thiên Sứ Cổ Ngữ',
    title: 'Bậc Thầy Thánh Phép',
    rarityLabel: 'THẦN THOẠI',
    badgeColor: '#ffd43b',
    dropWeight: 5.5,
    motif: 'divine',
    capeColor: '#fab005',
    capeDarkColor: '#7a4900',
    auraColor: '#fff9db',
    wingColor: '#ffffff',
    trimColor: '#ffd43b',
    eyeColor: '#ffffff',
    paletteOverrides: { P: '#f8f9fa', p: '#ced4da', v: '#ffd43b', C: '#fff3bf', Y: '#fcc419' },
    desc: 'Áo choàng trắng viền vàng cổ ngữ tỏa vòng ma trận thánh quang.',
  },
  {
    id: 'wizard_techno_mage',
    heroId: 'wizard',
    name: 'Pháp Sư Lượng Tử',
    title: 'Kỹ Sư Năng Lượng Lõi',
    rarityLabel: 'VÔ CỰC',
    badgeColor: '#00f0ff',
    dropWeight: 3.8,
    motif: 'cyber',
    capeColor: '#0ca678',
    capeDarkColor: '#072a24',
    auraColor: '#00f0ff',
    wingColor: '#38d9a9',
    trimColor: '#00f0ff',
    eyeColor: '#00f0ff',
    paletteOverrides: { P: '#1e293b', p: '#0f172a', v: '#00f0ff', C: '#38d9a9', Y: '#00f0ff' },
    desc: 'Trượng hạt nhân lượng tử kèm vòng dữ liệu quay quanh thân.',
  },
  {
    id: 'wizard_eldritch_lich',
    heroId: 'wizard',
    name: 'Vu Sư Hắc Đế',
    title: 'Chúa Tể Ma Thuật Vực Sâu',
    rarityLabel: 'ĐỘC TÔN',
    badgeColor: '#e64980',
    dropWeight: 2.2,
    motif: 'void',
    capeColor: '#6741d9',
    capeDarkColor: '#120726',
    auraColor: '#ff2a4b',
    wingColor: '#cc5de8',
    trimColor: '#ff2a4b',
    eyeColor: '#ff2a4b',
    paletteOverrides: { P: '#1a0b2e', p: '#090314', v: '#ff2a4b', C: '#e599f7', Y: '#be4bdb' },
    desc: 'Bào hắc ám thêu ấn ký đỏ tím với hỏa ngục ma pháp quanh trượng.',
  },
  {
    id: 'wizard_supernova_sage',
    heroId: 'wizard',
    name: 'Siêu Tân Tinh Đại Đế',
    title: 'Pháp Sư Tinh Vân Tối Cao',
    rarityLabel: 'TỐI THƯỢNG',
    badgeColor: '#ffd43b',
    dropWeight: 1.2,
    motif: 'cosmic',
    capeColor: '#364fc7',
    capeDarkColor: '#0a0c2b',
    auraColor: '#ffd43b',
    wingColor: '#74c0fc',
    trimColor: '#ff4d94',
    eyeColor: '#ffd43b',
    paletteOverrides: { P: '#18143b', p: '#0a071c', v: '#ffd43b', C: '#00f0ff', Y: '#ff66c4' },
    desc: 'Áo bào Siêu Tân Tinh hội tụ năng lượng nghìn ngôi sao phát sáng rực rỡ.',
  },

  // PALADIN (5 skins)
  {
    id: 'paladin_solar_templar',
    heroId: 'paladin',
    name: 'Thái Dương Hiệp Sĩ',
    title: 'Hộ Vệ Ngọn Lửa Thánh',
    rarityLabel: 'CỰC HIẾM',
    badgeColor: '#ff922b',
    dropWeight: 4.8,
    motif: 'blaze',
    capeColor: '#d9480f',
    capeDarkColor: '#5c1404',
    auraColor: '#ffd43b',
    wingColor: '#ffa94d',
    trimColor: '#ffe066',
    eyeColor: '#fff3bf',
    paletteOverrides: { Y: '#ff922b', y: '#c92a2a', R: '#ffd43b', W: '#fff3bf' },
    desc: 'Giáp mặt trời cam đỏ rực rỡ cùng búa thánh hỏa diệm.',
  },
  {
    id: 'paladin_glacial_crusader',
    heroId: 'paladin',
    name: 'Thánh Kỵ Sĩ Băng',
    title: 'Pháo Đài Tuyết Vĩnh Cửu',
    rarityLabel: 'SIÊU HIẾM',
    badgeColor: '#74c0fc',
    dropWeight: 3.5,
    motif: 'frost',
    capeColor: '#1864ab',
    capeDarkColor: '#071c36',
    auraColor: '#a5f3fc',
    wingColor: '#e7f5ff',
    trimColor: '#74c0fc',
    eyeColor: '#a5f3fc',
    paletteOverrides: { Y: '#74c0fc', y: '#1c7ed6', R: '#e7f5ff', W: '#ffffff' },
    desc: 'Bộ giáp băng tinh thể xanh ngọc bảo vệ tuyệt đối.',
  },
  {
    id: 'paladin_archangel_guard',
    heroId: 'paladin',
    name: 'Thiên Thần Hộ Quốc',
    title: 'Quang Minh Tối Cao',
    rarityLabel: 'THẦN THOẠI',
    badgeColor: '#69db7c',
    dropWeight: 2.4,
    motif: 'divine',
    capeColor: '#20c997',
    capeDarkColor: '#064e3b',
    auraColor: '#d8f5a2',
    wingColor: '#ffffff',
    trimColor: '#ffd43b',
    eyeColor: '#ffffff',
    paletteOverrides: { Y: '#f8f9fa', y: '#adb5bd', R: '#20c997', W: '#ffd43b' },
    desc: 'Giáp bạch kim ngọc lục bảo với đôi cánh thiên thần rực sáng.',
  },
  {
    id: 'paladin_mecha_aegis',
    heroId: 'paladin',
    name: 'Chiến Giáp Titan Zero',
    title: 'Cơ Giáp Pháo Đài',
    rarityLabel: 'VÔ CỰC',
    badgeColor: '#00f0ff',
    dropWeight: 1.6,
    motif: 'cyber',
    capeColor: '#22b8cf',
    capeDarkColor: '#0a1f2e',
    auraColor: '#00f0ff',
    wingColor: '#66d9e8',
    trimColor: '#00f0ff',
    eyeColor: '#00f0ff',
    paletteOverrides: { Y: '#2b3035', y: '#14171a', R: '#00f0ff', W: '#66d9e8' },
    desc: 'Giáp cơ khí Titan tối tân khảm lõi năng lượng cyan.',
  },
  {
    id: 'paladin_fallen_knight',
    heroId: 'paladin',
    name: 'Thánh Kỵ Sĩ Sa Ngã',
    title: 'Huyền Thoại Hắc Quang',
    rarityLabel: 'ĐỘC TÔN',
    badgeColor: '#ff2a4b',
    dropWeight: 0.9,
    motif: 'void',
    capeColor: '#a61e4d',
    capeDarkColor: '#17040b',
    auraColor: '#ff2a4b',
    wingColor: '#e64980',
    trimColor: '#ff2a4b',
    eyeColor: '#ff2a4b',
    paletteOverrides: { Y: '#1e1624', y: '#0b080f', R: '#ff2a4b', W: '#e599f7' },
    desc: 'Khi thánh kỵ sĩ hấp thụ hắc ám vực sâu tạo nên uy áp kinh hoàng.',
  },
  {
    id: 'paladin_eternal_aegis',
    heroId: 'paladin',
    name: 'Thánh Đế Vĩnh Hằng',
    title: 'Chiến Giáp Thần Vũ Trụ',
    rarityLabel: 'TỐI THƯỢNG',
    badgeColor: '#38d9a9',
    dropWeight: 0.65,
    motif: 'cosmic',
    capeColor: '#0ca678',
    capeDarkColor: '#04241b',
    auraColor: '#ffd43b',
    wingColor: '#63e6be',
    trimColor: '#ffffff',
    eyeColor: '#00f0ff',
    paletteOverrides: { Y: '#112a2e', y: '#071518', R: '#ffd43b', W: '#63e6be' },
    desc: 'Thánh giáp ngọc lục bảo nạm sao vàng và khiên thánh quang vĩnh cửu.',
  },

  // CELESTIAL_GOD (5 VIP skins)
  {
    id: 'celestial_phoenix_sovereign',
    heroId: 'celestial_god',
    name: 'Thái Dương Thần Đế',
    title: 'Vinh Quang Phượng Hoàng',
    rarityLabel: 'VIP · CỰC HIẾM',
    badgeColor: '#ff922b',
    dropWeight: 2.4,
    motif: 'blaze',
    capeColor: '#ff6b00',
    capeDarkColor: '#6b1900',
    auraColor: '#ffe066',
    wingColor: '#ffa94d',
    trimColor: '#ffffff',
    eyeColor: '#fff9db',
    paletteOverrides: { Y: '#ffa94d', y: '#e8590c', W: '#fff9db' },
    desc: 'Thần y rực lửa mặt trời với hào quang phượng hoàng vàng chói.',
  },
  {
    id: 'celestial_astral_frost',
    heroId: 'celestial_god',
    name: 'Thiên Thần Ngân Hà',
    title: 'Tinh Tú Bất Diệt',
    rarityLabel: 'VIP · SIÊU HIẾM',
    badgeColor: '#74c0fc',
    dropWeight: 1.7,
    motif: 'frost',
    capeColor: '#339af0',
    capeDarkColor: '#0b2242',
    auraColor: '#a5f3fc',
    wingColor: '#ffffff',
    trimColor: '#a5f3fc',
    eyeColor: '#ffffff',
    paletteOverrides: { Y: '#a5d8ff', y: '#339af0', W: '#ffffff' },
    desc: 'Khoác ánh sáng sao băng xanh trắng tinh khiết chói lọi.',
  },
  {
    id: 'celestial_emerald_seraph',
    heroId: 'celestial_god',
    name: 'Ngọc Hoàng Thiên Tôn',
    title: 'Thần Chủ Sinh Mệnh',
    rarityLabel: 'VIP · THẦN THOẠI',
    badgeColor: '#51cf66',
    dropWeight: 1.2,
    motif: 'divine',
    capeColor: '#12b886',
    capeDarkColor: '#053b2b',
    auraColor: '#8ce99a',
    wingColor: '#fff9db',
    trimColor: '#ffd43b',
    eyeColor: '#fff9db',
    paletteOverrides: { Y: '#69db7c', y: '#0ca678', W: '#fff9db' },
    desc: 'Bào ngọc lục bảo khảm thánh kim và vòng thiên thần xanh biếc.',
  },
  {
    id: 'celestial_cyber_deity',
    heroId: 'celestial_god',
    name: 'Thần Quang Lượng Tử',
    title: 'Đấng Sáng Tạo Số',
    rarityLabel: 'VIP · VÔ CỰC',
    badgeColor: '#00f0ff',
    dropWeight: 0.8,
    motif: 'cyber',
    capeColor: '#00f0ff',
    capeDarkColor: '#082032',
    auraColor: '#ffffff',
    wingColor: '#00f0ff',
    trimColor: '#ff66c4',
    eyeColor: '#00f0ff',
    paletteOverrides: { Y: '#e3fafc', y: '#15aabf', W: '#00f0ff' },
    desc: 'Đôi cánh năng lượng lập thể và vầng hào quang tương lai.',
  },
  {
    id: 'celestial_cosmic_infinity',
    heroId: 'celestial_god',
    name: 'Thần Chủ Vô Cực',
    title: 'Ánh Sáng Tối Thượng',
    rarityLabel: 'VIP · ĐỘC TÔN',
    badgeColor: '#f783ac',
    dropWeight: 0.4,
    motif: 'void',
    capeColor: '#ae3ec9',
    capeDarkColor: '#1a0626',
    auraColor: '#ffd43b',
    wingColor: '#fcc2d7',
    trimColor: '#ffd43b',
    eyeColor: '#ffffff',
    paletteOverrides: { Y: '#f3d9fa', y: '#ae3ec9', W: '#fff3bf' },
    desc: 'Skin hiếm bậc nhất của Thần Thiên Đàng hội tụ tinh hoa vũ trụ!',
  },
  {
    id: 'celestial_genesis_prime',
    heroId: 'celestial_god',
    name: 'Thái Cổ Sáng Thế Chủ',
    title: 'Chí Tôn Vũ Trụ Toàn Năng',
    rarityLabel: 'VIP · TỐI THƯỢNG',
    badgeColor: '#ffd43b',
    dropWeight: 0.3,
    motif: 'cosmic',
    capeColor: '#f59f00',
    capeDarkColor: '#24113b',
    auraColor: '#00f0ff',
    wingColor: '#fff9db',
    trimColor: '#ffd43b',
    eyeColor: '#ffffff',
    paletteOverrides: { Y: '#fff3bf', y: '#7048e8', W: '#00f0ff' },
    desc: 'Hình thái Sáng Thế Chủ tối thượng tỏa thánh quang bảy sắc và tinh cầu nguyên thủy.',
  },

  // ABYSS_SOVEREIGN (6 Ultra-VIP skins - pure shadow black & blood red only)
  {
    id: 'abyss_blood_emperor',
    heroId: 'abyss_sovereign',
    name: 'Huyết Đế Bóng Tối',
    title: 'Ma Vương Máu Đỏ',
    rarityLabel: 'SIÊU VIP · HIẾM',
    badgeColor: '#ff1e38',
    dropWeight: 1.5,
    motif: 'void',
    capeColor: '#7a0616',
    capeDarkColor: '#0c0204',
    auraColor: '#ff1a35',
    wingColor: '#9e0b1f',
    trimColor: '#c91229',
    eyeColor: '#ff1e38',
    paletteOverrides: { K: '#140407', d: '#26060b', D: '#3d0912', M: '#c9182e', m: '#7d0a1a', R: '#ff1a35', H: '#ff475e', r: '#5c0512', v: '#a80d22', Y: '#9e0b1f', W: '#ff3b52' },
    desc: 'Bóng tối đen tuyền pha huyết sắc đỏ thẫm rực cháy của Huyết Đế.',
  },
  {
    id: 'abyss_frost_monarch',
    heroId: 'abyss_sovereign',
    name: 'Ám Ảnh Hắc Huyết',
    title: 'Chúa Tể Đêm Đỏ',
    rarityLabel: 'SIÊU VIP · CỰC HIẾM',
    badgeColor: '#d9142b',
    dropWeight: 1.0,
    motif: 'void',
    capeColor: '#5c0612',
    capeDarkColor: '#080203',
    auraColor: '#e61932',
    wingColor: '#700816',
    trimColor: '#ff2942',
    eyeColor: '#ff2442',
    paletteOverrides: { K: '#0d0305', d: '#1c0509', D: '#33080f', M: '#b51226', m: '#690916', R: '#e61932', H: '#ff4259', r: '#4a040e', v: '#8f0c1d', Y: '#850b1b', W: '#ff2e47' },
    desc: 'Hắc giáp đen kịt với từng đường gân máu đỏ lạnh lùng chết chóc.',
  },
  {
    id: 'abyss_golden_tyrant',
    heroId: 'abyss_sovereign',
    name: 'Bạo Chúa Đen Đỏ',
    title: 'Bạo Chúa Đế Vương',
    rarityLabel: 'SIÊU VIP · THẦN THOẠI',
    badgeColor: '#ff122e',
    dropWeight: 0.7,
    motif: 'void',
    capeColor: '#8c0819',
    capeDarkColor: '#0a0203',
    auraColor: '#ff122e',
    wingColor: '#660613',
    trimColor: '#e0142c',
    eyeColor: '#ff122e',
    paletteOverrides: { K: '#120306', d: '#24050a', D: '#450913', M: '#e0142c', m: '#8a0a1c', R: '#ff122e', H: '#ff4d63', r: '#590511', v: '#b30c22', Y: '#c40f25', W: '#ff364e' },
    desc: 'Chiến giáp đen sẫm viền huyết ấn đỏ thẫm quyền uy tuyệt đối.',
  },
  {
    id: 'abyss_cyber_overlord',
    heroId: 'abyss_sovereign',
    name: 'Chiến Thần Hắc Sát',
    title: 'Cỗ Máy Hủy Diệt',
    rarityLabel: 'SIÊU VIP · VÔ CỰC',
    badgeColor: '#ff2442',
    dropWeight: 0.45,
    motif: 'void',
    capeColor: '#6e0715',
    capeDarkColor: '#070103',
    auraColor: '#ff2442',
    wingColor: '#8f0a1c',
    trimColor: '#ff0f2b',
    eyeColor: '#ff0f2b',
    paletteOverrides: { K: '#0a0204', d: '#1a0408', D: '#2f070d', M: '#d1132a', m: '#730816', R: '#ff0f2b', H: '#ff475e', r: '#42030c', v: '#9e0b1f', Y: '#a60c20', W: '#ff2b45' },
    desc: 'Cơ giáp bóng tối đen tuyền điểm các mạch năng lượng đỏ tươi sắc lẹm.',
  },
  {
    id: 'abyss_cosmic_annihilator',
    heroId: 'abyss_sovereign',
    name: 'Hủy Diệt Hắc Huyết',
    title: 'Huyền Thoại Tối Cao',
    rarityLabel: 'SIÊU VIP · ĐỘC TÔN',
    badgeColor: '#ff1c37',
    dropWeight: 0.2,
    motif: 'void',
    capeColor: '#850718',
    capeDarkColor: '#060102',
    auraColor: '#ff1c37',
    wingColor: '#520510',
    trimColor: '#b80d22',
    eyeColor: '#ff1c37',
    paletteOverrides: { K: '#0f0306', d: '#210509', D: '#380810', M: '#bf1126', m: '#6e0815', R: '#ff1c37', H: '#ff5268', r: '#4d040f', v: '#940a1d', Y: '#ad0c20', W: '#ff334d' },
    desc: 'Bóng tối vô tận bao trùm toàn thân cùng hào quang đỏ máu hủy diệt.',
  },
  {
    id: 'abyss_chaos_origin',
    heroId: 'abyss_sovereign',
    name: 'Khởi Nguyên Bóng Tối',
    title: 'Đế Vương Đen Đỏ Tối Thượng',
    rarityLabel: 'SIÊU VIP · TỐI THƯỢNG',
    badgeColor: '#ff0d29',
    dropWeight: 0.16,
    motif: 'void',
    capeColor: '#9c081c',
    capeDarkColor: '#050102',
    auraColor: '#ff0d29',
    wingColor: '#5e0512',
    trimColor: '#ff1e38',
    eyeColor: '#ff0d29',
    paletteOverrides: { K: '#090204', d: '#1c0408', D: '#36070f', M: '#de122b', m: '#80091a', R: '#ff0d29', H: '#ff4259', r: '#47030d', v: '#ab0c21', Y: '#cc1027', W: '#ff2943' },
    desc: 'Hình thái tối thượng thuần đen bóng tối và đỏ máu của Chúa Tể Hắc Ám!',
  },
  // Exclusive Endless Tower Milestone Skins (dropWeight: 0 -> cannot drop from Gacha)
  {
    id: 'warrior_tower_sentinel',
    heroId: 'warrior',
    name: 'Canh Tháp Hắc Thiết',
    title: 'Độc Quyền Tháp Vô Tận · Tầng 5',
    rarityLabel: 'ĐỘC QUYỀN THÁP',
    badgeColor: '#fbbf24',
    dropWeight: 0,
    motif: 'cyber',
    capeColor: '#1e293b',
    capeDarkColor: '#0f172a',
    auraColor: '#fbbf24',
    wingColor: '#f59e0b',
    trimColor: '#fef08a',
    eyeColor: '#38bdf8',
    paletteOverrides: { M: '#334155', m: '#1e293b', R: '#fbbf24', H: '#fef08a', Y: '#38bdf8', D: '#090d16' },
    desc: 'Trang phục độc quyền trao cho người chinh phục Tầng 5 Tháp Vô Tận.',
  },
  {
    id: 'paladin_tower_monarch',
    heroId: 'paladin',
    name: 'Quân Vương Tháp Vô Tận',
    title: 'Độc Quyền Tháp Vô Tận · Tầng 12',
    rarityLabel: 'ĐỘC QUYỀN THÁP',
    badgeColor: '#f59e0b',
    dropWeight: 0,
    motif: 'divine',
    capeColor: '#b45309',
    capeDarkColor: '#451a03',
    auraColor: '#fde047',
    wingColor: '#fbbf24',
    trimColor: '#ffffff',
    eyeColor: '#ffffff',
    paletteOverrides: { M: '#f59e0b', m: '#92400e', R: '#fef08a', H: '#ffffff', Y: '#fde047', D: '#291505' },
    desc: 'Trang phục hoàng gia độc quyền khi vượt qua Tầng 12 Tháp Vô Tận.',
  },
  {
    id: 'abyss_tower_sovereign',
    heroId: 'abyss_sovereign',
    name: 'Đỉnh Tháp Hư Không',
    title: 'Độc Quyền Tháp Vô Tận · Tầng 20',
    rarityLabel: 'TỐI THƯỢNG THÁP',
    badgeColor: '#e879f9',
    dropWeight: 0,
    motif: 'cosmic',
    capeColor: '#581c87',
    capeDarkColor: '#1e1b4b',
    auraColor: '#e879f9',
    wingColor: '#a855f7',
    trimColor: '#f0abfc',
    eyeColor: '#38bdf8',
    paletteOverrides: { K: '#090312', d: '#1e1033', D: '#3b0764', M: '#c026d3', m: '#701a75', R: '#e879f9', H: '#f5d0fe', r: '#4a044e', v: '#9333ea', Y: '#38bdf8', W: '#ffffff' },
    desc: 'Hình thái tinh vân hư không tối thượng chỉ dành cho Chúa Tể vượt Tầng 20 Tháp Vô Tận.',
  },
  // ECLIPSE_VALKYRIE (2 signature skins)
  {
    id: 'valkyrie_solar_seraph',
    heroId: 'eclipse_valkyrie',
    name: 'Thiên Sứ Quang Minh',
    title: 'Chiến Giáp Thái Dương Hoàng Kim',
    rarityLabel: 'VIP · THẦN THOẠI',
    badgeColor: '#ffd43b',
    dropWeight: 1.8,
    motif: 'divine',
    capeColor: '#f59f00',
    capeDarkColor: '#7c2d12',
    auraColor: '#ffd43b',
    wingColor: '#fff3bf',
    trimColor: '#38bdf8',
    eyeColor: '#38bdf8',
    paletteOverrides: { M: '#ffd43b', m: '#d97706', R: '#38bdf8', H: '#ffffff', Y: '#fff3bf', D: '#451a03' },
    desc: 'Bộ chiến giáp Thái Dương dát vàng sáng chói với đôi cánh quang tử lam rực rỡ.',
  },
  {
    id: 'valkyrie_eclipse_monarch',
    heroId: 'eclipse_valkyrie',
    name: 'Nữ Hoàng Hắc Nguyệt',
    title: 'Huyết Nguyệt Nhật Thực Tối Thượng',
    rarityLabel: 'VIP · ĐỘC TÔN',
    badgeColor: '#c084fc',
    dropWeight: 0.75,
    motif: 'void',
    capeColor: '#7e22ce',
    capeDarkColor: '#1e062c',
    auraColor: '#ff2a4b',
    wingColor: '#e879f9',
    trimColor: '#ff2a4b',
    eyeColor: '#ff2a4b',
    paletteOverrides: { M: '#3b0764', m: '#140524', R: '#ff2a4b', H: '#f0abfc', Y: '#c084fc', D: '#090310' },
    desc: 'Hóa thân Nữ Hoàng Nhật Thực khoác hắc giáp tím đen nạm hồng ngọc hủy diệt.',
  },
];

interface SkinSkillMetaEntry {
  name: string;
  passiveName: string;
  activeSummary: string;
  passiveSummary: string;
  cooldownSec: number;
  dmgMult: number;
}

const MOTIF_TO_EFFECT_KIND: Record<HeroSkinConfig['motif'], SkinSkillEffectKind> = {
  blaze: 'blaze_meteor_storm',
  frost: 'frost_glacial_nova',
  divine: 'divine_holy_judgment',
  cyber: 'cyber_rail_matrix',
  void: 'void_abyss_vortex',
  cosmic: 'cosmic_dragon_apocalypse',
};

const SKIN_SKILL_CUSTOM_META: Record<string, SkinSkillMetaEntry> = {
  // WARRIOR
  warrior_crimson_shogun: {
    name: 'Huyết Long Trảm Viêm',
    passiveName: 'Long Hồn Bùng Cháy',
    activeSummary: 'Phóng vòng 14 cầu lửa Shogun xuyên giáp & sóng xung kích rực lửa (x4.2 ST).',
    passiveSummary: 'Mỗi 3.6s tự động phóng 4 hỏa cầu xoắn quét quanh thân.',
    cooldownSec: 10,
    dmgMult: 4.2,
  },
  warrior_frost_valkyrie: {
    name: 'Hàn Băng Tuyệt Kiếm',
    passiveName: 'Sương Giá Hộ Thể',
    activeSummary: 'Nổ sóng băng đóng băng quái 3.5s & bắn 16 thương băng xuyên thấu (x4.6 ST).',
    passiveSummary: 'Mỗi 3.6s tự phóng 4 mũi thương băng làm chậm & xuyên quái.',
    cooldownSec: 10,
    dmgMult: 4.6,
  },
  warrior_golden_emperor: {
    name: 'Hoàng Kim Thần Phán',
    passiveName: 'Thánh Quang Đế Vương',
    activeSummary: 'Giáng 8 cột ánh sáng hoàng kim lên Boss/quái mạnh & hồi +18% HP (x5.2 ST).',
    passiveSummary: 'Mỗi 3.5s triệu hồi cột thánh quang giáng xuống kẻ địch gần.',
    cooldownSec: 9.5,
    dmgMult: 5.2,
  },
  warrior_cyber_ronin: {
    name: 'Quang Tử Liên Trảm',
    passiveName: 'Mạch Laser Samurai',
    activeSummary: 'Quét 10 tia laser neon 360° & giật sét liên hoàn toàn vùng (x5.8 ST).',
    passiveSummary: 'Mỗi 3.3s bắn 2 tia laser lượng tử khóa mục tiêu gần nhất.',
    cooldownSec: 9,
    dmgMult: 5.8,
  },
  warrior_abyss_berserker: {
    name: 'Hắc Ngục Bạo Toái',
    passiveName: 'Cuồng Nộ Hư Không',
    activeSummary: 'Tạo 3 hố đen hút nghiền nát quái & phóng 16 lưỡi hái tử thần (x6.6 ST).',
    passiveSummary: 'Mỗi 3.3s chém vòng 4 lưỡi hái hắc ám xuyên mọi mục tiêu.',
    cooldownSec: 9,
    dmgMult: 6.6,
  },
  warrior_dragon_sovereign: {
    name: 'Thiên Long Hủy Diệt',
    passiveName: 'Tinh Vân Long Khí',
    activeSummary: 'Triệu hồi Bão Sao Băng Vũ Trụ + 12 Tia Thần Long + Bất tử 1.8s (x8.2 ST).',
    passiveSummary: 'Mỗi 2.9s phóng 5 ngôi sao tinh vân nổ diện rộng.',
    cooldownSec: 8.5,
    dmgMult: 8.2,
  },

  // RANGER
  ranger_autumn_lord: {
    name: 'Bão Lá Phong Rực Cháy',
    passiveName: 'Hỏa Tiễn Phong Diệp',
    activeSummary: 'Bắn quạt 16 mũi tên lửa nổ liên hoàn theo hướng ngắm (x4.4 ST).',
    passiveSummary: 'Mỗi 3.6s tự bắn 4 mũi tên lửa tự tìm quái.',
    cooldownSec: 10,
    dmgMult: 4.4,
  },
  ranger_arctic_stalker: {
    name: 'Mưa Tên Băng Bắc Cực',
    passiveName: 'Mũi Tên Hàn Băng',
    activeSummary: 'Đóng băng diện rộng & phóng 18 tiễn pha lê xuyên thấu (x4.8 ST).',
    passiveSummary: 'Mỗi 3.5s bắn 4 mũi tên băng làm chậm kẻ thù.',
    cooldownSec: 9.5,
    dmgMult: 4.8,
  },
  ranger_jade_phoenix: {
    name: 'Ngọc Phượng Tái Sinh',
    passiveName: 'Linh Vũ Phượng Hoàng',
    activeSummary: 'Giáng 8 cột ngọc thánh quang, hồi +20% HP & tăng tốc bắn 3s (x5.4 ST).',
    passiveSummary: 'Mỗi 3.4s giáng thánh quang lục bảo lên mục tiêu máu cao nhất.',
    cooldownSec: 9.5,
    dmgMult: 5.4,
  },
  ranger_neon_sniper: {
    name: 'Ma Trận Bắn Tỉa Laser',
    passiveName: 'Đạn Quang Học Tự Dẫn',
    activeSummary: 'Bắn chùm 12 tia laser xuyên bản đồ & kích nổ xung điện EMP (x6.2 ST).',
    passiveSummary: 'Mỗi 3.2s bắn tia laser tỉa chuẩn xác vào quái/Boss.',
    cooldownSec: 9,
    dmgMult: 6.2,
  },
  ranger_eclipse_hunter: {
    name: 'Nhật Thực Xuyên Tâm',
    passiveName: 'Mũi Tên Bóng Tối',
    activeSummary: 'Mở hố đen nhật thực & phóng 18 phi tiêu bóng đêm xoáy ngược (x7.0 ST).',
    passiveSummary: 'Mỗi 3.2s phóng 4 mũi tên hư không xuyên thấu.',
    cooldownSec: 8.8,
    dmgMult: 7.0,
  },
  ranger_starlight_seraph: {
    name: 'Vũ Điệu Sao Băng Thần Tiễn',
    passiveName: 'Mưa Sao Thiên Hà',
    activeSummary: 'Trút bão tên sao băng đa sắc + 12 tia tinh vân xuyên màn hình (x8.8 ST).',
    passiveSummary: 'Mỗi 2.9s phóng chùm sao băng tự dẫn đường.',
    cooldownSec: 8.5,
    dmgMult: 8.8,
  },

  // THIEF
  thief_blood_oni: {
    name: 'Huyết Ảnh Cuồng Đao',
    passiveName: 'Dạ Xoa Huyết Sát',
    activeSummary: 'Bùng nổ vòng lửa huyết sắc 16 đạn nổ & bất tử 1.2s (x4.6 ST).',
    passiveSummary: 'Mỗi 3.5s phóng 4 đoản kiếm lửa quanh thân.',
    cooldownSec: 9.5,
    dmgMult: 4.6,
  },
  thief_glacier_shinobi: {
    name: 'Bão Tuyết Ảo Ảnh',
    passiveName: 'Phi Tiêu Băng Giá',
    activeSummary: 'Đóng băng kẻ thù 3.5s & ném 18 phi tiêu băng quay vòng (x5.2 ST).',
    passiveSummary: 'Mỗi 3.4s ném 4 phi tiêu băng làm chậm quái.',
    cooldownSec: 9.2,
    dmgMult: 5.2,
  },
  thief_celestial_assassin: {
    name: 'Thánh Ảnh Phán Quyết',
    passiveName: 'Quang Minh Ám Sát',
    activeSummary: 'Giáng 9 cột sét hoàng đạo, hồi +18% HP & tăng tốc chạy (x5.8 ST).',
    passiveSummary: 'Mỗi 3.3s giáng cột ánh sáng trừng phạt kẻ địch.',
    cooldownSec: 9,
    dmgMult: 5.8,
  },
  thief_cyber_phantom: {
    name: 'Xung Nhịp Ma Trận 2099',
    passiveName: 'Ảnh Ảo Plasma',
    activeSummary: 'Tạo lưới 12 tia laser plasma & giật điện liên hoàn 10 mục tiêu (x6.6 ST).',
    passiveSummary: 'Mỗi 3.1s phóng 2 tia laser chớp nhoáng vào kẻ địch gần.',
    cooldownSec: 8.5,
    dmgMult: 6.6,
  },
  thief_void_nightmare: {
    name: 'Tuyệt Sát Ác Mộng',
    passiveName: 'Ấn Ký Hư Không',
    activeSummary: 'Triệu hồi 3 hố đen tuyệt diệt & bão phi tiêu bóng tối (x7.4 ST).',
    passiveSummary: 'Mỗi 3.0s phóng 4 lưỡi hái bóng tối xoáy tròn.',
    cooldownSec: 8.5,
    dmgMult: 7.4,
  },
  thief_eclipse_shinobi: {
    name: 'Nhật Thực Xuyên Không',
    passiveName: 'Tinh Vân Phân Ảnh',
    activeSummary: 'Kích nổ bão nhật thực 24 tia tinh không + bất tử 1.8s (x9.2 ST).',
    passiveSummary: 'Mỗi 2.8s phóng 5 phi tiêu tinh vân xuyên giáp.',
    cooldownSec: 8.2,
    dmgMult: 9.2,
  },

  // WIZARD
  wizard_pyro_archmage: {
    name: 'Địa Ngục Thiên Thạch',
    passiveName: 'Ngọn Lửa Vĩnh Cửu',
    activeSummary: 'Gọi 16 cầu thiên thạch hỏa ngục nổ liên hoàn diện rộng (x4.5 ST).',
    passiveSummary: 'Mỗi 3.5s bắn 4 hỏa cầu nổ vào nhóm quái đông.',
    cooldownSec: 9.5,
    dmgMult: 4.5,
  },
  wizard_starlight_oracle: {
    name: 'Tinh Cầu Băng Ngân Hà',
    passiveName: 'Ánh Sao Đóng Băng',
    activeSummary: 'Đóng băng toàn vùng & phóng 18 luồng băng ngân hà (x5.0 ST).',
    passiveSummary: 'Mỗi 3.4s bắn 4 tinh cầu băng làm chậm quái.',
    cooldownSec: 9.2,
    dmgMult: 5.0,
  },
  wizard_arcane_seraph: {
    name: 'Ma Trận Cổ Ngữ Thần Thánh',
    passiveName: 'Thánh Phép Tế Đàn',
    activeSummary: 'Triệu hồi 10 cột thánh quang nổ sát thương lớn & hồi +20% HP (x5.6 ST).',
    passiveSummary: 'Mỗi 3.3s giáng cột cổ ngữ lên Boss/quái mạnh nhất.',
    cooldownSec: 9,
    dmgMult: 5.6,
  },
  wizard_techno_mage: {
    name: 'Lò Phản Ứng Lượng Tử',
    passiveName: 'Tia Dữ Liệu Hạt Nhân',
    activeSummary: 'Bắn 14 tia laser lượng tử đa hướng & giật sét siêu dẫn (x6.4 ST).',
    passiveSummary: 'Mỗi 3.1s bắn 2 tia năng lượng hạt nhân.',
    cooldownSec: 8.8,
    dmgMult: 6.4,
  },
  wizard_eldritch_lich: {
    name: 'Vực Sâu Ma Pháp Trận',
    passiveName: 'Hồn Ma Vực Sâu',
    activeSummary: 'Mở 4 vòng xoáy hư không hút quái & phóng bão đạn tà ma (x7.2 ST).',
    passiveSummary: 'Mỗi 3.0s triệu hồi 4 quả cầu hắc ma tự tìm địch.',
    cooldownSec: 8.5,
    dmgMult: 7.2,
  },
  wizard_supernova_sage: {
    name: 'Vụ Nổ Siêu Tân Tinh',
    passiveName: 'Hào Quang Tân Tinh',
    activeSummary: 'Kích nổ Siêu Tân Tinh toàn màn hình + 14 tia tinh vân (x9.0 ST).',
    passiveSummary: 'Mỗi 2.8s phóng chùm 5 tia sáng tân tinh nổ lan.',
    cooldownSec: 8.2,
    dmgMult: 9.0,
  },

  // PALADIN
  paladin_solar_templar: {
    name: 'Mặt Trời Thánh Hỏa',
    passiveName: 'Hộ Thể Thánh Viêm',
    activeSummary: 'Nổ sóng lửa mặt trời 16 hướng & hồi +18% máu tức thì (x5.0 ST).',
    passiveSummary: 'Mỗi 3.5s phóng 4 cầu lửa thái dương đẩy lùi quái.',
    cooldownSec: 9.5,
    dmgMult: 5.0,
  },
  paladin_glacial_crusader: {
    name: 'Pháo Đài Tuyết Vĩnh Cửu',
    passiveName: 'Băng Giáp Phản Kích',
    activeSummary: 'Đóng băng kẻ thù 3.5s, tạo khiên bảo vệ & phóng 16 băng thương (x5.6 ST).',
    passiveSummary: 'Mỗi 3.4s nổ vòng băng làm chậm kẻ địch xung quanh.',
    cooldownSec: 9.2,
    dmgMult: 5.6,
  },
  paladin_archangel_guard: {
    name: 'Cánh Thiên Thần Cứu Rỗi',
    passiveName: 'Thánh Quang Hộ Mệnh',
    activeSummary: 'Giáng 10 cột thánh quang, xóa đạn địch, hồi +24% HP & bật khiên (x6.4 ST).',
    passiveSummary: 'Mỗi 3.3s giáng thánh quang & hồi nhẹ HP.',
    cooldownSec: 9,
    dmgMult: 6.4,
  },
  paladin_mecha_aegis: {
    name: 'Pháo Đài Titan Laser',
    passiveName: 'Pháo Phụ Cơ Khí',
    activeSummary: 'Quét 14 tia laser phòng thủ toàn diện & xung điện từ cực mạnh (x7.2 ST).',
    passiveSummary: 'Mỗi 3.1s phóng 2 tia laser Titan bảo vệ thân chủ.',
    cooldownSec: 8.8,
    dmgMult: 7.2,
  },
  paladin_fallen_knight: {
    name: 'Hắc Quang Sa Ngã',
    passiveName: 'Uy Áp Sa Ngã',
    activeSummary: 'Tạo 4 hố đen hắc quang nuốt chửng quái & phóng bão đao (x8.0 ST).',
    passiveSummary: 'Mỗi 3.0s chém 4 luồng kiếm khí hắc ám.',
    cooldownSec: 8.5,
    dmgMult: 8.0,
  },
  paladin_eternal_aegis: {
    name: 'Thánh Đế Vĩnh Hằng',
    passiveName: 'Khiên Sao Vĩnh Cửu',
    activeSummary: 'Triệu hồi bão tinh cầu vĩnh hằng + khiên bất tử 2s + hồi +25% HP (x9.8 ST).',
    passiveSummary: 'Mỗi 2.8s phóng 5 sao ánh sáng bảo hộ xung quanh.',
    cooldownSec: 8.2,
    dmgMult: 9.8,
  },

  // CELESTIAL_GOD
  celestial_phoenix_sovereign: {
    name: 'Phượng Hoàng Lửa Thiên Đàng',
    passiveName: 'Vũ Điệu Phượng Hoàng',
    activeSummary: 'Phóng 20 cầu lửa phượng hoàng rực cháy & đốt cháy toàn vùng (x6.8 ST).',
    passiveSummary: 'Mỗi 3.2s bắn 5 lông vũ hỏa phượng xuyên quái.',
    cooldownSec: 9,
    dmgMult: 6.8,
  },
  celestial_astral_frost: {
    name: 'Ngân Hà Băng Bất Diệt',
    passiveName: 'Sao Băng Hàn Thạch',
    activeSummary: 'Đóng băng màn hình 3.5s & bắn 20 tia sao băng pha lê (x7.6 ST).',
    passiveSummary: 'Mỗi 3.1s thả 5 sao băng băng giá.',
    cooldownSec: 8.8,
    dmgMult: 7.6,
  },
  celestial_emerald_seraph: {
    name: 'Thiên Tôn Ngọc Lục Bảo',
    passiveName: 'Sinh Mệnh Vô Tận',
    activeSummary: 'Giáng 12 cột thánh quang sinh mệnh, xóa đạn & hồi +28% HP (x8.5 ST).',
    passiveSummary: 'Mỗi 3.0s giáng thánh quang lục bảo lên kẻ địch mạnh.',
    cooldownSec: 8.5,
    dmgMult: 8.5,
  },
  celestial_cyber_deity: {
    name: 'Thần Quang Lượng Tử Tối Cao',
    passiveName: 'Ma Trận Sáng Tạo',
    activeSummary: 'Phóng 16 tia laser thiên thần siêu dẫn & giật sét hủy diệt (x9.4 ST).',
    passiveSummary: 'Mỗi 2.9s phóng 3 tia laser quang tử.',
    cooldownSec: 8.2,
    dmgMult: 9.4,
  },
  celestial_cosmic_infinity: {
    name: 'Tinh Hoa Vô Cực',
    passiveName: 'Vòng Xoay Vũ Trụ',
    activeSummary: 'Mở 4 hố đen ánh sáng & giải phóng bão tinh cầu vũ trụ (x10.8 ST).',
    passiveSummary: 'Mỗi 2.8s phóng 5 ngôi sao vô cực xuyên thấu.',
    cooldownSec: 8.0,
    dmgMult: 10.8,
  },
  celestial_genesis_prime: {
    name: 'Sáng Thế Nguyên Thủy',
    passiveName: 'Thần Khí Sáng Thế',
    activeSummary: 'Bùng nổ Đại Sáng Thế xóa sạch đạn địch, +30% HP & 16 tia hủy diệt (x13.0 ST).',
    passiveSummary: 'Mỗi 2.6s phóng 6 tinh tú sáng thế nổ diện rộng.',
    cooldownSec: 7.8,
    dmgMult: 13.0,
  },

  // ABYSS_SOVEREIGN
  abyss_blood_emperor: {
    name: 'Huyết Đế Bạo Huyết',
    passiveName: 'Huyết Khí Vực Sâu',
    activeSummary: 'Nổ 22 bom máu địa ngục & sóng xung kích huyết sắc (x8.8 ST).',
    passiveSummary: 'Mỗi 3.0s phóng 5 cầu máu nổ lan.',
    cooldownSec: 8.8,
    dmgMult: 8.8,
  },
  abyss_frost_monarch: {
    name: 'Hàn Thạch Vĩnh Cửu',
    passiveName: 'Băng Ngục Tử Thần',
    activeSummary: 'Đóng băng 4s & nã 22 mũi thương hàn thạch xuyên giáp Boss (x9.6 ST).',
    passiveSummary: 'Mỗi 2.9s phóng 5 gai băng tử thần.',
    cooldownSec: 8.5,
    dmgMult: 9.6,
  },
  abyss_golden_tyrant: {
    name: 'Hoàng Kim Đế Vương Phán Quyết',
    passiveName: 'Uy Quyền Ma Thần',
    activeSummary: 'Giáng 14 cột lôi hoàng kim hủy diệt & hồi +25% HP (x10.8 ST).',
    passiveSummary: 'Mỗi 2.9s giáng cột ma quang hoàng kim lên Boss.',
    cooldownSec: 8.2,
    dmgMult: 10.8,
  },
  abyss_cyber_overlord: {
    name: 'Hủy Diệt Cyber Vực Sâu',
    passiveName: 'Lưỡi Hái Laser Kép',
    activeSummary: 'Quét 18 tia laser tử thần đỏ-cyan & giật điện siêu cấp (x12.0 ST).',
    passiveSummary: 'Mỗi 2.8s bắn 3 tia laser tử thần.',
    cooldownSec: 8.0,
    dmgMult: 12.0,
  },
  abyss_cosmic_annihilator: {
    name: 'Hư Vô Diệt Thế',
    passiveName: 'Ấn Ký Tận Thế',
    activeSummary: 'Triệu hồi 5 hố đen tận thế & bão 24 lưỡi hái hắc ám (x13.5 ST).',
    passiveSummary: 'Mỗi 2.7s phóng 5 lưỡi hái tận thế xuyên bản đồ.',
    cooldownSec: 7.8,
    dmgMult: 13.5,
  },
  abyss_chaos_origin: {
    name: 'Khởi Nguyên Hỗn Mang Tối Thượng',
    passiveName: 'Tinh Vân Hỗn Mang',
    activeSummary: 'Siêu Bùng Nổ Hỗn Mang: xóa đạn địch, bất tử 2.2s & 20 tia vũ trụ (x16.5 ST).',
    passiveSummary: 'Mỗi 2.5s phóng 6 tinh cầu hỗn mang truy kích Boss.',
    cooldownSec: 7.5,
    dmgMult: 16.5,
  },
  warrior_tower_sentinel: {
    name: 'Pháo Đài Hắc Thiết',
    passiveName: 'Mảnh Tháp Vô Tận',
    activeSummary: 'Phóng 14 mũi giáo hắc thiết xuyên giáp & tăng tốc 3s (x7.4 ST).',
    passiveSummary: 'Mỗi 3.1s phóng 4 tia thép hoàng kim.',
    cooldownSec: 8.6,
    dmgMult: 7.4,
  },
  paladin_tower_monarch: {
    name: 'Ánh Sáng Đỉnh Tháp',
    passiveName: 'Vương Miện Thánh Quang',
    activeSummary: 'Giáng 12 cột thánh quang hoàng kim & hồi +22% HP (x9.8 ST).',
    passiveSummary: 'Mỗi 2.9s phóng kiếm ánh sáng truy kích.',
    cooldownSec: 8.2,
    dmgMult: 9.8,
  },
  abyss_tower_sovereign: {
    name: 'Hư Không Vĩnh Cửu',
    passiveName: 'Ấn Ký Vô Tận',
    activeSummary: 'Mở cổng hư không quét 24 tia tinh vân khắp bản đồ (x15.8 ST).',
    passiveSummary: 'Mỗi 2.5s bắn 6 mảnh hư không đuổi Boss.',
    cooldownSec: 7.6,
    dmgMult: 15.8,
  },
  valkyrie_solar_seraph: {
    name: 'Thánh Quang Nhật Thực',
    passiveName: 'Hào Quang Thiên Sứ',
    activeSummary: 'Phóng 16 thánh thương nhật thực xuyên bản đồ & hồi +22% HP (x10.2 ST).',
    passiveSummary: 'Mỗi 2.8s bắn 5 tia quang tử truy đuổi mục tiêu.',
    cooldownSec: 8.2,
    dmgMult: 10.2,
  },
  valkyrie_eclipse_monarch: {
    name: 'Hắc Nguyệt Trảm Diệt',
    passiveName: 'Ấn Ký Nguyệt Thực',
    activeSummary: 'Mở kết giới hắc nguyệt phóng 22 lưỡi trăng khuyết & xóa đạn địch (x13.2 ST).',
    passiveSummary: 'Mỗi 2.6s chém 5 trăng khuyết tím đỏ xuyên giáp.',
    cooldownSec: 7.8,
    dmgMult: 13.2,
  },
};

const HERO_SKIN_TIER_SCALE: Record<HeroId, number> = {
  warrior: 1.0,
  wizard: 1.0,
  ranger: 1.18,
  thief: 1.3,
  paladin: 1.55,
  celestial_god: 2.35,
  eclipse_valkyrie: 2.75,
  abyss_sovereign: 3.6,
};

export const HERO_SKINS: HeroSkinConfig[] = (() => {
  const counts: Partial<Record<HeroId, number>> = {};
  return HERO_SKINS_RAW.map((raw) => {
    const tierIdx = counts[raw.heroId] || 0;
    counts[raw.heroId] = tierIdx + 1;
    const hScale = HERO_SKIN_TIER_SCALE[raw.heroId] || 1;
    const hpBonus = Math.round((85 + tierIdx * 60) * hScale);
    const dmgPctBonus = Number((0.16 + tierIdx * 0.11).toFixed(2));
    const speedBonus = 8 + tierIdx * 5;
    const critBonus = Number((0.03 + tierIdx * 0.025).toFixed(3));
    const armorBonus = Number((0.03 + tierIdx * 0.022).toFixed(3));
    const unlockCostDiamonds = Math.round((75 + tierIdx * 50) * Math.min(2.3, 0.85 + hScale * 0.35));
    const unlockCostCoins = Math.round((32000 + tierIdx * 26000) * Math.min(3.5, hScale));
    const meta = SKIN_SKILL_CUSTOM_META[raw.id];
    const effectKind = MOTIF_TO_EFFECT_KIND[raw.motif];
    const skinSkill: HeroSkinSkillConfig = {
      id: `sk_${raw.id}`,
      name: meta?.name || `Tuyệt Kỹ ${raw.name}`,
      keyLabel: 'G',
      cooldownSec: meta?.cooldownSec || 9.5,
      dmgMult: meta?.dmgMult || Number((4.5 + tierIdx * 1.2).toFixed(1)),
      badgeColor: raw.badgeColor,
      effectKind,
      activeSummary: meta?.activeSummary || `Giải phóng tuyệt kỹ nguyên tố ${raw.motif} gây sát thương diện rộng.`,
      passiveName: meta?.passiveName || `Hào Quang ${raw.name}`,
      passiveSummary: meta?.passiveSummary || 'Tự động phóng đạn năng lượng hỗ trợ trong giao tranh.',
    };
    return {
      ...raw,
      title: `Chiến Thần VIP (Nam) · ${raw.title}`,
      hpBonus,
      dmgPctBonus,
      speedBonus,
      critBonus,
      armorBonus,
      unlockCostCoins,
      unlockCostDiamonds,
      desc: `${raw.desc} Chiêu Mới [G]: ${skinSkill.name} (+${hpBonus} HP, +${Math.round(dmgPctBonus * 100)}% ST).`,
      skinSkill,
    };
  });
})();

export function getHeroSkins(heroId: HeroId): HeroSkinConfig[] {
  return HERO_SKINS.filter((s) => s.heroId === heroId);
}

export function getHeroSkinById(skinId?: string): HeroSkinConfig | null {
  if (!skinId || skinId === 'default') return null;
  return HERO_SKINS.find((s) => s.id === skinId) || null;
}

const GEAR_SKIN_THEMES: Array<{
  tier: 1 | 2 | 3;
  vehPrefix: string;
  shPrefix: string;
  gunPrefix: string;
  rarityLabel: string;
  badgeColor: string;
  primaryColor: string;
  secondaryColor: string;
  trimColor: string;
  glowColor: string;
}> = [
  {
    tier: 1,
    vehPrefix: 'Huyết Long',
    shPrefix: 'Huyết Giáp',
    gunPrefix: 'Huyết Hỏa',
    rarityLabel: 'VIP I · HUYẾT VIÊM',
    badgeColor: '#ff6b6b',
    primaryColor: '#c92a2a',
    secondaryColor: '#3b0a12',
    trimColor: '#ffd43b',
    glowColor: '#ff4d6d',
  },
  {
    tier: 2,
    vehPrefix: 'Lượng Tử',
    shPrefix: 'Băng Tinh',
    gunPrefix: 'Quang Tử',
    rarityLabel: 'VIP II · LƯỢNG TỬ',
    badgeColor: '#00f0ff',
    primaryColor: '#0c8599',
    secondaryColor: '#081e30',
    trimColor: '#e3fafc',
    glowColor: '#00f0ff',
  },
  {
    tier: 3,
    vehPrefix: 'Đế Vương',
    shPrefix: 'Thần Quang',
    gunPrefix: 'Vô Cực',
    rarityLabel: 'VIP III · ĐỘC TÔN',
    badgeColor: '#ffd43b',
    primaryColor: '#f59f00',
    secondaryColor: '#221036',
    trimColor: '#ffffff',
    glowColor: '#e599f7',
  },
];

function shortItemTitle(name: string): string {
  return name
    .replace(/^XE\s+/i, '')
    .replace(/^KHIÊN\s+/i, '')
    .replace(/^SÚNG\s+/i, '')
    .trim();
}

export const GEAR_SKINS: GearSkinConfig[] = (() => {
  const list: GearSkinConfig[] = [];

  VEHICLES.forEach((veh, idx) => {
    const baseName = shortItemTitle(veh.name);
    GEAR_SKIN_THEMES.forEach((theme) => {
      const hpBonus = Math.round((50 + theme.tier * 55) * (1 + idx * 0.28));
      const speedBonus = 10 + theme.tier * 8 + idx * 2;
      const dmgPctBonus = Number((0.12 + theme.tier * 0.12).toFixed(2));
      const armorBonus = Number((0.03 + theme.tier * 0.025).toFixed(3));
      list.push({
        id: `vskin_${veh.id}_t${theme.tier}`,
        kind: 'vehicle',
        itemId: veh.id,
        tier: theme.tier,
        name: `${theme.vehPrefix} · ${baseName}`,
        rarityLabel: theme.rarityLabel,
        badgeColor: theme.badgeColor,
        unlockCostCoins: Math.round((24000 + idx * 14000) * theme.tier),
        unlockCostDiamonds: Math.round((28 + idx * 8) * theme.tier),
        primaryColor: theme.primaryColor,
        secondaryColor: theme.secondaryColor,
        trimColor: theme.trimColor,
        glowColor: theme.glowColor,
        hpBonus,
        speedBonus,
        dmgPctBonus,
        armorBonus,
        fireRatePctBonus: 0,
        critBonus: 0,
        reflectBonus: 0,
        desc: `Giáp xe ${theme.rarityLabel}: +${hpBonus} HP, +${speedBonus} Tốc, +${Math.round(dmgPctBonus * 100)}% ST, +${Math.round(armorBonus * 100)}% Giáp.`,
      });
    });
  });

  SHIELDS.forEach((sh, idx) => {
    const baseName = shortItemTitle(sh.name);
    GEAR_SKIN_THEMES.forEach((theme) => {
      const hpBonus = Math.round((65 + theme.tier * 70) * (1 + idx * 0.28));
      const armorBonus = Number((0.04 + theme.tier * 0.03).toFixed(3));
      const reflectBonus = Number((0.45 + theme.tier * 0.45).toFixed(2));
      list.push({
        id: `sskin_${sh.id}_t${theme.tier}`,
        kind: 'shield',
        itemId: sh.id,
        tier: theme.tier,
        name: `${theme.shPrefix} · ${baseName}`,
        rarityLabel: theme.rarityLabel,
        badgeColor: theme.badgeColor,
        unlockCostCoins: Math.round((22000 + idx * 13000) * theme.tier),
        unlockCostDiamonds: Math.round((26 + idx * 8) * theme.tier),
        primaryColor: theme.primaryColor,
        secondaryColor: theme.secondaryColor,
        trimColor: theme.trimColor,
        glowColor: theme.glowColor,
        hpBonus,
        speedBonus: 0,
        dmgPctBonus: 0,
        armorBonus,
        fireRatePctBonus: 0,
        critBonus: 0,
        reflectBonus,
        desc: `Khiên ${theme.rarityLabel}: +${hpBonus} HP, +${Math.round(armorBonus * 100)}% Giáp, +x${reflectBonus} Phản đòn.`,
      });
    });
  });

  GUNS.forEach((gun, idx) => {
    const baseName = shortItemTitle(gun.name);
    GEAR_SKIN_THEMES.forEach((theme) => {
      const dmgPctBonus = Number((0.14 + theme.tier * 0.14).toFixed(2));
      const fireRatePctBonus = Number((0.08 + theme.tier * 0.08).toFixed(2));
      const critBonus = Number((0.03 + theme.tier * 0.03).toFixed(3));
      list.push({
        id: `gskin_${gun.id}_t${theme.tier}`,
        kind: 'gun',
        itemId: gun.id,
        tier: theme.tier,
        name: `${theme.gunPrefix} · ${baseName}`,
        rarityLabel: theme.rarityLabel,
        badgeColor: theme.badgeColor,
        unlockCostCoins: Math.round((20000 + idx * 11000) * theme.tier),
        unlockCostDiamonds: Math.round((24 + idx * 6) * theme.tier),
        primaryColor: theme.primaryColor,
        secondaryColor: theme.secondaryColor,
        trimColor: theme.trimColor,
        glowColor: theme.glowColor,
        hpBonus: 0,
        speedBonus: 0,
        dmgPctBonus,
        armorBonus: 0,
        fireRatePctBonus,
        critBonus,
        reflectBonus: 0,
        desc: `Súng ${theme.rarityLabel}: +${Math.round(dmgPctBonus * 100)}% ST, +${Math.round(fireRatePctBonus * 100)}% Tốc bắn, +${Math.round(critBonus * 100)}% CM.`,
      });
    });
  });

  return list;
})();

export function getGearSkins(kind: GearSkinKind, itemId: string): GearSkinConfig[] {
  return GEAR_SKINS.filter((s) => s.kind === kind && s.itemId === itemId);
}

export function getGearSkinById(skinId?: string): GearSkinConfig | null {
  if (!skinId || skinId === 'default') return null;
  return GEAR_SKINS.find((s) => s.id === skinId) || null;
}

export function getRiskItemKey(kind: RiskForgeItemKind, id: string): string {
  return `${kind}:${id}`;
}

export function getRiskStatDelta(st: PersistentState, kind: RiskForgeItemKind, id: string): number {
  return st.riskStatDeltas?.[getRiskItemKey(kind, id)] || 0;
}

export function hasRiskBonusSkill(st: PersistentState, kind: RiskForgeItemKind, id: string): boolean {
  return !!st.riskBonusSkills?.[getRiskItemKey(kind, id)];
}

export function isHalfPowerItem(st: PersistentState, kind: RiskForgeItemKind, id: string): boolean {
  return !!st.halfPowerItems?.[getRiskItemKey(kind, id)];
}

export function getGunExtraCopyCost(gun: GunConfig): number {
  return gun.unlockCost > 0 ? gun.unlockCost : 18000;
}

export function getGunOwnedCount(st: PersistentState, gunId: GunId | 'none'): number {
  if (!gunId || gunId === 'none') return 0;
  if (!st.unlockedGuns?.[gunId]) return 0;
  const raw = st.gunCounts?.[gunId];
  return typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, Math.floor(raw)) : 1;
}

export function getGunHandUsedCount(st: PersistentState, gunId: GunId): number {
  let used = 0;
  if (st.equippedGunId === gunId) used += 1;
  if (st.secondaryGunId === gunId) used += 1;
  const savedMelee = st.vehicleGunSlots?.['__hero_melee']?.[0];
  if (savedMelee === gunId && GUNS.some((g) => g.id === gunId && g.isMelee) && st.unlockedGuns?.[gunId]) {
    used += 1;
  }
  return used;
}

export function getGunUsedCount(st: PersistentState, gunId: GunId): number {
  let used = getGunHandUsedCount(st, gunId);
  const vehSlots = getVehicleGunSlots(st, st.equippedVehicleId);
  for (const s of vehSlots) {
    if (s === gunId) used += 1;
  }
  return used;
}

export function getGunRemainingCount(st: PersistentState, gunId: GunId): number {
  return Math.max(0, getGunOwnedCount(st, gunId) - getGunUsedCount(st, gunId));
}

export function getAttachmentComputedStats(st: PersistentState, attId: VehicleAttachmentId) {
  const att = getVehicleAttachmentById(attId) || VEHICLE_ATTACHMENTS[0];
  const lv = st.attachmentLevels?.[att.id] || 1;
  const key = getRiskItemKey('attachment', att.id);
  const riskDelta = st.riskStatDeltas?.[key] || 0;
  const isHalfPower = !!st.halfPowerItems?.[key];
  const hasRiskSkill = !!st.riskBonusSkills?.[key];
  const halfMult = isHalfPower ? 0.5 : 1;
  const riskMult = Math.max(0.35, 1 + riskDelta * 0.14);
  return {
    att,
    lv,
    dmgMult: Number((att.dmgMult * (1 + (lv - 1) * 0.28) * riskMult * halfMult).toFixed(2)),
    radius: Math.round((att.radius + (lv - 1) * 6) * (isHalfPower ? 0.8 : 1)),
    riskDelta,
    isHalfPower,
    hasRiskSkill,
  };
}

export const DEFAULT_PERSISTENT_STATE: PersistentState = {
  coins: 0,
  diamonds: 0,
  gachaKeys: 0,
  gachaDailyDate: '',
  gachaDailyCount: 0,
  skulls: 0,
  darkCoins: 0,
  bestTimeSec: 0,
  bestKills: 0,
  selectedHeroId: 'warrior',
  equippedGunId: 'pistol_silver',
  secondaryGunId: 'none',
  equippedVehicleId: 'buggy_scout',
  mountedGunId: 'pistol_silver',
  vehicleAuxGunId: 'none',
  equippedShieldId: 'wood_buckler',
  equippedArmorId: 'none',
  armorFragments: 0,
  darkSteel: 0,
  attackPotions: 0,
  activeSaveSlot: 1,
  accountSlots: {},
  vehicleGunSlots: {},
  gunCounts: {
    pistol_silver: 1,
    shotgun_storm: 0,
    smg_viper: 0,
    flame_blaster: 0,
    plasma_cannon: 0,
    railgun_hyper: 0,
    gatling_vulcan: 0,
    cryo_launcher: 0,
    homing_missile: 0,
    tesla_coil: 0,
    flamethrower_continuous: 0,
    laser_cannon_super: 0,
    abyss_reaper_cannon: 0,
    shock_baton: 0,
    cryo_laser_beam: 0,
    void_katana: 0,
  },
  unlockedGuns: {
    pistol_silver: true,
    shotgun_storm: false,
    smg_viper: false,
    flame_blaster: false,
    plasma_cannon: false,
    railgun_hyper: false,
    gatling_vulcan: false,
    cryo_launcher: false,
    homing_missile: false,
    tesla_coil: false,
    flamethrower_continuous: false,
    laser_cannon_super: false,
    abyss_reaper_cannon: false,
    shock_baton: false,
    cryo_laser_beam: false,
    void_katana: false,
  },
  gunLevels: {
    pistol_silver: 1,
    shotgun_storm: 1,
    smg_viper: 1,
    flame_blaster: 1,
    plasma_cannon: 1,
    railgun_hyper: 1,
    gatling_vulcan: 1,
    cryo_launcher: 1,
    homing_missile: 1,
    tesla_coil: 1,
    flamethrower_continuous: 1,
    laser_cannon_super: 1,
    abyss_reaper_cannon: 1,
    shock_baton: 1,
    cryo_laser_beam: 1,
    void_katana: 1,
  },
  gunStars: {
    pistol_silver: 0,
    shotgun_storm: 0,
    smg_viper: 0,
    flame_blaster: 0,
    plasma_cannon: 0,
    railgun_hyper: 0,
    gatling_vulcan: 0,
    cryo_launcher: 0,
    homing_missile: 0,
    tesla_coil: 0,
    flamethrower_continuous: 0,
    laser_cannon_super: 0,
    abyss_reaper_cannon: 0,
    shock_baton: 0,
    cryo_laser_beam: 0,
    void_katana: 0,
  },
  gunSkillLevels: {
    pistol_silver: 1,
    shotgun_storm: 1,
    smg_viper: 1,
    flame_blaster: 1,
    plasma_cannon: 1,
    railgun_hyper: 1,
    gatling_vulcan: 1,
    cryo_launcher: 1,
    homing_missile: 1,
    tesla_coil: 1,
    flamethrower_continuous: 1,
    laser_cannon_super: 1,
    abyss_reaper_cannon: 1,
    shock_baton: 1,
    cryo_laser_beam: 1,
    void_katana: 1,
  },
  unlockedVehicles: {
    buggy_scout: true,
    muscle_drift: false,
    cyber_racer: false,
    titan_tank: false,
    phantom_hover: false,
    inferno_drill: false,
    frost_walker: false,
    mecha_thunder: false,
    dragon_chariot: false,
    obsidian_dreadnought: false,
    tank_iron_bastion: false,
    tank_inferno_siege: false,
    tank_cryo_glacier: false,
    tank_plasma_aegis: false,
    tank_apocalypse_king: false,
    tank_titanium_fortress: false,
    tank_dread_behemoth: false,
    tank_omega_citadel: false,
  },
  vehicleLevels: {
    buggy_scout: 1,
    muscle_drift: 1,
    cyber_racer: 1,
    titan_tank: 1,
    phantom_hover: 1,
    inferno_drill: 1,
    frost_walker: 1,
    mecha_thunder: 1,
    dragon_chariot: 1,
    obsidian_dreadnought: 1,
    tank_iron_bastion: 1,
    tank_inferno_siege: 1,
    tank_cryo_glacier: 1,
    tank_plasma_aegis: 1,
    tank_apocalypse_king: 1,
    tank_titanium_fortress: 1,
    tank_dread_behemoth: 1,
    tank_omega_citadel: 1,
  },
  vehicleStars: {
    buggy_scout: 0,
    muscle_drift: 0,
    cyber_racer: 0,
    titan_tank: 0,
    phantom_hover: 0,
    inferno_drill: 0,
    frost_walker: 0,
    mecha_thunder: 0,
    dragon_chariot: 0,
    obsidian_dreadnought: 0,
    tank_iron_bastion: 0,
    tank_inferno_siege: 0,
    tank_cryo_glacier: 0,
    tank_plasma_aegis: 0,
    tank_apocalypse_king: 0,
    tank_titanium_fortress: 0,
    tank_dread_behemoth: 0,
    tank_omega_citadel: 0,
  },
  vehicleArmorLevels: {
    buggy_scout: 1,
    muscle_drift: 1,
    cyber_racer: 1,
    titan_tank: 1,
    phantom_hover: 1,
    inferno_drill: 1,
    frost_walker: 1,
    mecha_thunder: 1,
    dragon_chariot: 1,
    obsidian_dreadnought: 1,
    tank_iron_bastion: 1,
    tank_inferno_siege: 1,
    tank_cryo_glacier: 1,
    tank_plasma_aegis: 1,
    tank_apocalypse_king: 1,
    tank_titanium_fortress: 1,
    tank_dread_behemoth: 1,
    tank_omega_citadel: 1,
  },
  vehicleSpeedLevels: {
    buggy_scout: 1,
    muscle_drift: 1,
    cyber_racer: 1,
    titan_tank: 1,
    phantom_hover: 1,
    inferno_drill: 1,
    frost_walker: 1,
    mecha_thunder: 1,
    dragon_chariot: 1,
    obsidian_dreadnought: 1,
    tank_iron_bastion: 1,
    tank_inferno_siege: 1,
    tank_cryo_glacier: 1,
    tank_plasma_aegis: 1,
    tank_apocalypse_king: 1,
    tank_titanium_fortress: 1,
    tank_dread_behemoth: 1,
    tank_omega_citadel: 1,
  },
  vehicleSkillLevels: {
    buggy_scout: 1,
    muscle_drift: 1,
    cyber_racer: 1,
    titan_tank: 1,
    phantom_hover: 1,
    inferno_drill: 1,
    frost_walker: 1,
    mecha_thunder: 1,
    dragon_chariot: 1,
    obsidian_dreadnought: 1,
    tank_iron_bastion: 1,
    tank_inferno_siege: 1,
    tank_cryo_glacier: 1,
    tank_plasma_aegis: 1,
    tank_apocalypse_king: 1,
    tank_titanium_fortress: 1,
    tank_dread_behemoth: 1,
    tank_omega_citadel: 1,
  },
  unlockedVehicleAuxGuns: {
    none: true,
    aux_gatling: false,
    aux_flame: false,
    aux_electric: false,
    aux_laser: false,
    aux_abyss_beam: false,
  },
  vehicleAuxGunLevels: {
    none: 1,
    aux_gatling: 1,
    aux_flame: 1,
    aux_electric: 1,
    aux_laser: 1,
    aux_abyss_beam: 1,
  },
  unlockedShields: {
    wood_buckler: true,
    iron_kite: false,
    steel_tower: false,
    crimson_aegis: false,
    frost_barrier: false,
    thunder_ward: false,
    dragon_scale: false,
    celestial_bulwark: false,
    void_prism: false,
    ass_dark: false,
  },
  shieldLevels: {
    wood_buckler: 1,
    iron_kite: 1,
    steel_tower: 1,
    crimson_aegis: 1,
    frost_barrier: 1,
    thunder_ward: 1,
    dragon_scale: 1,
    celestial_bulwark: 1,
    void_prism: 1,
    ass_dark: 1,
  },
  shieldArmorLevels: {
    wood_buckler: 1,
    iron_kite: 1,
    steel_tower: 1,
    crimson_aegis: 1,
    frost_barrier: 1,
    thunder_ward: 1,
    dragon_scale: 1,
    celestial_bulwark: 1,
    void_prism: 1,
    ass_dark: 1,
  },
  shieldHpLevels: {
    wood_buckler: 1,
    iron_kite: 1,
    steel_tower: 1,
    crimson_aegis: 1,
    frost_barrier: 1,
    thunder_ward: 1,
    dragon_scale: 1,
    celestial_bulwark: 1,
    void_prism: 1,
    ass_dark: 1,
  },
  shieldReflectLevels: {
    wood_buckler: 1,
    iron_kite: 1,
    steel_tower: 1,
    crimson_aegis: 1,
    frost_barrier: 1,
    thunder_ward: 1,
    dragon_scale: 1,
    celestial_bulwark: 1,
    void_prism: 1,
    ass_dark: 1,
  },
  unlockedArmors: {
    demon_plate: false,
    shadow_cloak: false,
    magma_carapace: false,
    frost_aegis: false,
    dragon_mail: false,
    void_overlord: false,
  },
  forgedGuns: {},
  forgedVehicles: {},
  forgedShields: {},
  forgedHeroes: {},
  unlockedHeroes: {
    warrior: true,
    ranger: false,
    thief: false,
    wizard: false,
    paladin: false,
    celestial_god: false,
    abyss_sovereign: false,
    eclipse_valkyrie: false,
  },
  heroStars: {
    warrior: 0,
    ranger: 0,
    thief: 0,
    wizard: 0,
    paladin: 0,
    celestial_god: 0,
    abyss_sovereign: 0,
    eclipse_valkyrie: 0,
  },
  selectedBiomeId: 'inferno',
  biomeMasteryLevels: {
    inferno: 0,
    ice: 0,
    ocean: 0,
    desert: 0,
    abyss_sanctum: 0,
    forest: 0,
  },
  unlockedWings: {},
  equippedWingId: 'none',
  unlockedHeroPhase2: {},
  lastGiftClaimAt: 0,
  darkCosmetics: {
    exhaustColor: 'crimson',
    unlockedSmokeColors: ['none', 'crimson'],
    shadowWingsUnlocked: false,
    shadowWingsEnabled: true,
    gunShockwaveUnlocked: false,
    gunShockwaveEnabled: true,
    darkAuraUnlocked: false,
    darkAuraEnabled: true,
  },
  unlockedSkins: {},
  equippedSkins: {
    warrior: 'default',
    ranger: 'default',
    thief: 'default',
    wizard: 'default',
    paladin: 'default',
    celestial_god: 'default',
    abyss_sovereign: 'default',
    eclipse_valkyrie: 'default',
  },
  unlockedGearSkins: {},
  equippedVehicleSkins: {},
  equippedShieldSkins: {},
  equippedGunSkins: {},
  riskStatDeltas: {},
  riskBonusSkills: {},
  halfPowerItems: {},
  soundEnabled: true,
  unlockedAttachments: {
    chainsaw: true,
    barbed_wire: false,
    ram_spikes: false,
    tesla_grid: false,
    spinning_scythes: false,
  },
  equippedAttachments: {
    chainsaw: false,
    barbed_wire: false,
    ram_spikes: false,
    tesla_grid: false,
    spinning_scythes: false,
  },
  attachmentLevels: {
    chainsaw: 1,
    barbed_wire: 1,
    ram_spikes: 1,
    tesla_grid: 1,
    spinning_scythes: 1,
  },
  mossyChestsOpened: 0,
  defeatedBosses: {},
  dailyQuests: {
    date: '',
    progress: {},
    claimed: {},
  },
  difficulty: 'normal',
  unlockedVehicleArmorPlates: {
    front: false,
    rear: false,
    wheels: false,
    undercarriage: false,
    hull: false,
  },
  equippedVehicleArmorPlates: {
    front: false,
    rear: false,
    wheels: false,
    undercarriage: false,
    hull: false,
  },
  vehicleArmorPlateLevels: {
    front: 1,
    rear: 1,
    wheels: 1,
    undercarriage: 1,
    hull: 1,
  },
  unlockedHeroArmorPieces: {
    helm: false,
    chest: false,
    pauldrons: false,
    gauntlets: false,
    greaves: false,
  },
  equippedHeroArmorPieces: {
    helm: false,
    chest: false,
    pauldrons: false,
    gauntlets: false,
    greaves: false,
  },
  rememberLoadout: true,
  heroLoadouts: {},
  loadoutPresets: [],
  vehicleWeaponFusions: [],
  activeVehicleWeaponFusionId: null,
  unlockedFusionBlueprints: {},
  unlockedPets: {
    mini_buggy: false,
    mini_tank: false,
    abyss_rover: false,
    sky_drone: false,
    frost_wisp: false,
    solar_phoenix: false,
  },
  equippedPetId: 'none',
  petFormation: 'orbit',
  petUpgrades: {},
  petLoadout: {
    equippedGunId: 'none',
    secondaryGunId: 'none',
    equippedShieldId: 'none',
    equippedVehicleId: 'none',
    equippedArmorId: 'none',
    equippedWingId: 'none',
    equippedAttachments: {
      chainsaw: false,
      barbed_wire: false,
      ram_spikes: false,
      tesla_grid: false,
      spinning_scythes: false,
    },
    equippedHeroArmorPieces: {
      helm: false,
      chest: false,
      pauldrons: false,
      gauntlets: false,
      greaves: false,
    },
  },
  bestTowerFloor: 0,
  bestBossRushTimeSec: 0,
  bossRushClears: 0,
  totalPerfectDodges: 0,
  claimedTowerMilestones: {},
  unlockedTitles: {},
  equippedTitleId: '',
};

export const BOSS_RUSH_ORDER: BossVariant[] = [
  'overlord',
  'shadow_blade',
  'lich_king',
  'venom_hydra',
  'inferno_titan',
  'sand_pharaoh',
  'forest_ancient_king',
  'plague_monarch',
  'frost_emperor',
  'flame_lord',
  'blood_valkyrie',
  'iron_juggernaut',
  'thunder_colossus',
  'abyss_kraken',
  'mech_annihilator',
  'void_emperor',
  'boss_fire_dragon',
  'storm_dragon',
  'boss_grand_knight',
  'fallen_celestial',
  'solar_seraph',
  'chronos_reaper',
  'sky_fire_dragon',
  'void_leviathan',
  'demon_king',
];

const STORAGE_KEY = 'lands_of_blight_save_v2';
const WARRIOR_FIX_KEY = 'lands_of_blight_warrior_fix_v1';
export const WIZARD_LOCK_FIX_KEY = 'lands_of_blight_wizard_lock_v1';

export function loadPersistentState(): PersistentState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(WARRIOR_FIX_KEY, '1');
      localStorage.setItem(WIZARD_LOCK_FIX_KEY, '1');
      return structuredClone(DEFAULT_PERSISTENT_STATE);
    }
    const stripUnsafeKeys = (val: unknown, depth = 5): unknown => {
      if (val === null || val === undefined || typeof val !== 'object' || depth <= 0) return val;
      if (Array.isArray(val)) return val.map((x) => stripUnsafeKeys(x, depth - 1));
      const clean: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
        clean[k] = stripUnsafeKeys(v, depth - 1);
      }
      return clean;
    };
    const parsedRaw = stripUnsafeKeys(JSON.parse(raw));
    if (!parsedRaw || typeof parsedRaw !== 'object' || Array.isArray(parsedRaw)) {
      return structuredClone(DEFAULT_PERSISTENT_STATE);
    }
    const parsed = parsedRaw as Partial<PersistentState>;
    const objOrEmpty = <T extends object>(val: unknown): Partial<T> =>
      val && typeof val === 'object' && !Array.isArray(val) ? (val as Partial<T>) : {};

    const merged: PersistentState = {
      ...structuredClone(DEFAULT_PERSISTENT_STATE),
      ...parsed,
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, parsed.coins) : 0,
      diamonds: typeof parsed.diamonds === 'number' && Number.isFinite(parsed.diamonds) ? Math.max(0, Math.floor(parsed.diamonds)) : 0,
      gachaKeys: typeof parsed.gachaKeys === 'number' && Number.isFinite(parsed.gachaKeys) ? Math.max(0, Math.floor(parsed.gachaKeys)) : 0,
      gachaDailyDate: typeof parsed.gachaDailyDate === 'string' ? parsed.gachaDailyDate : '',
      gachaDailyCount:
        typeof parsed.gachaDailyCount === 'number' && Number.isFinite(parsed.gachaDailyCount)
          ? Math.max(0, Math.min(GACHA_DAILY_LIMIT, Math.floor(parsed.gachaDailyCount)))
          : 0,
      skulls: typeof parsed.skulls === 'number' && Number.isFinite(parsed.skulls) ? Math.max(0, parsed.skulls) : 0,
      darkCoins: typeof parsed.darkCoins === 'number' && Number.isFinite(parsed.darkCoins) ? Math.max(0, parsed.darkCoins) : 0,
      bestTimeSec: typeof parsed.bestTimeSec === 'number' && Number.isFinite(parsed.bestTimeSec) ? Math.max(0, parsed.bestTimeSec) : 0,
      bestKills: typeof parsed.bestKills === 'number' && Number.isFinite(parsed.bestKills) ? Math.max(0, parsed.bestKills) : 0,
      selectedHeroId: getHeroById((parsed.selectedHeroId || 'warrior') as HeroId).id,
      equippedGunId:
        parsed.equippedGunId === 'none'
          ? 'none'
          : getGunById((parsed.equippedGunId || 'pistol_silver') as GunId).id,
      secondaryGunId:
        parsed.secondaryGunId && parsed.secondaryGunId !== 'none'
          ? getGunById(parsed.secondaryGunId as GunId).id
          : 'none',
      equippedVehicleId: getVehicleById((parsed.equippedVehicleId || 'buggy_scout') as VehicleId).id,
      mountedGunId:
        parsed.mountedGunId === 'none'
          ? 'none'
          : getGunById((parsed.mountedGunId || (parsed.equippedGunId !== 'none' ? parsed.equippedGunId : 'pistol_silver') || 'pistol_silver') as GunId).id,
      vehicleAuxGunId: getVehicleAuxGunById(parsed.vehicleAuxGunId)?.id || 'none',
      equippedShieldId:
        parsed.equippedShieldId === 'none'
          ? 'none'
          : getShieldById(parsed.equippedShieldId as ShieldId)?.id || 'wood_buckler',
      equippedArmorId: getBossArmorById(parsed.equippedArmorId as BossArmorId)?.id || 'none',
      armorFragments:
        typeof parsed.armorFragments === 'number' && Number.isFinite(parsed.armorFragments)
          ? Math.max(0, Math.floor(parsed.armorFragments))
          : 0,
      darkSteel:
        typeof parsed.darkSteel === 'number' && Number.isFinite(parsed.darkSteel)
          ? Math.max(0, Math.floor(parsed.darkSteel))
          : 0,
      attackPotions:
        typeof parsed.attackPotions === 'number' && Number.isFinite(parsed.attackPotions)
          ? Math.max(0, Math.floor(parsed.attackPotions))
          : 0,
      unlockedGuns: { ...DEFAULT_PERSISTENT_STATE.unlockedGuns, ...objOrEmpty(parsed.unlockedGuns) },
      gunCounts: (() => {
        const mergedUnlocked = { ...DEFAULT_PERSISTENT_STATE.unlockedGuns, ...objOrEmpty(parsed.unlockedGuns) };
        const rawCounts = objOrEmpty<Record<string, unknown>>(parsed.gunCounts);
        const out: Record<string, number> = { ...DEFAULT_PERSISTENT_STATE.gunCounts };
        for (const g of GUNS) {
          const val = rawCounts[g.id];
          if (typeof val === 'number' && Number.isFinite(val)) {
            out[g.id] = Math.max(0, Math.floor(val));
          } else {
            out[g.id] = mergedUnlocked[g.id] ? 1 : 0;
          }
          if (out[g.id] === 0 && mergedUnlocked[g.id]) {
            mergedUnlocked[g.id] = false;
          }
        }
        return out;
      })(),
      gunLevels: { ...DEFAULT_PERSISTENT_STATE.gunLevels, ...objOrEmpty(parsed.gunLevels) },
      gunStars: { ...DEFAULT_PERSISTENT_STATE.gunStars, ...objOrEmpty(parsed.gunStars) },
      gunSkillLevels: { ...DEFAULT_PERSISTENT_STATE.gunSkillLevels, ...objOrEmpty(parsed.gunSkillLevels) },
      unlockedVehicles: { ...DEFAULT_PERSISTENT_STATE.unlockedVehicles, ...objOrEmpty(parsed.unlockedVehicles) },
      vehicleLevels: { ...DEFAULT_PERSISTENT_STATE.vehicleLevels, ...objOrEmpty(parsed.vehicleLevels) },
      vehicleStars: { ...DEFAULT_PERSISTENT_STATE.vehicleStars, ...objOrEmpty(parsed.vehicleStars) },
      vehicleArmorLevels: { ...DEFAULT_PERSISTENT_STATE.vehicleArmorLevels, ...objOrEmpty(parsed.vehicleArmorLevels) },
      vehicleSpeedLevels: { ...DEFAULT_PERSISTENT_STATE.vehicleSpeedLevels, ...objOrEmpty(parsed.vehicleSpeedLevels) },
      vehicleSkillLevels: { ...DEFAULT_PERSISTENT_STATE.vehicleSkillLevels, ...objOrEmpty(parsed.vehicleSkillLevels) },
      unlockedVehicleAuxGuns: {
        ...DEFAULT_PERSISTENT_STATE.unlockedVehicleAuxGuns,
        ...objOrEmpty(parsed.unlockedVehicleAuxGuns),
      },
      vehicleAuxGunLevels: {
        ...DEFAULT_PERSISTENT_STATE.vehicleAuxGunLevels,
        ...objOrEmpty(parsed.vehicleAuxGunLevels),
      },
      unlockedShields: { ...DEFAULT_PERSISTENT_STATE.unlockedShields, ...objOrEmpty(parsed.unlockedShields) },
      shieldLevels: { ...DEFAULT_PERSISTENT_STATE.shieldLevels, ...objOrEmpty(parsed.shieldLevels) },
      shieldArmorLevels: { ...DEFAULT_PERSISTENT_STATE.shieldArmorLevels, ...objOrEmpty(parsed.shieldArmorLevels) },
      shieldHpLevels: { ...DEFAULT_PERSISTENT_STATE.shieldHpLevels, ...objOrEmpty(parsed.shieldHpLevels) },
      shieldReflectLevels: { ...DEFAULT_PERSISTENT_STATE.shieldReflectLevels, ...objOrEmpty(parsed.shieldReflectLevels) },
      unlockedArmors: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.unlockedArmors)).reduce<Record<string, boolean>>(
        (acc, [k, v]) => {
          if (typeof v === 'boolean') acc[k] = v;
          return acc;
        },
        { ...DEFAULT_PERSISTENT_STATE.unlockedArmors }
      ),
      forgedGuns: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.forgedGuns)).reduce<Record<string, number>>(
        (acc, [k, v]) => {
          if (typeof v === 'number' && Number.isFinite(v)) acc[k] = v;
          return acc;
        },
        {}
      ),
      forgedVehicles: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.forgedVehicles)).reduce<Record<string, number>>(
        (acc, [k, v]) => {
          if (typeof v === 'number' && Number.isFinite(v)) acc[k] = v;
          return acc;
        },
        {}
      ),
      forgedShields: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.forgedShields)).reduce<Record<string, number>>(
        (acc, [k, v]) => {
          if (typeof v === 'number' && Number.isFinite(v)) acc[k] = v;
          return acc;
        },
        {}
      ),
      forgedHeroes: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.forgedHeroes)).reduce<Record<string, number>>(
        (acc, [k, v]) => {
          if (typeof v === 'number' && Number.isFinite(v)) acc[k] = v;
          return acc;
        },
        {}
      ),
      unlockedHeroes: { ...DEFAULT_PERSISTENT_STATE.unlockedHeroes, ...objOrEmpty(parsed.unlockedHeroes) },
      heroStars: { ...DEFAULT_PERSISTENT_STATE.heroStars, ...objOrEmpty(parsed.heroStars) },
      unlockedSkins: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.unlockedSkins)).reduce<Record<string, boolean>>(
        (acc, [k, v]) => {
          if (typeof v === 'boolean') acc[k] = v;
          return acc;
        },
        {}
      ),
      equippedSkins: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.equippedSkins)).reduce<Record<string, string>>(
        (acc, [k, v]) => {
          if (typeof v === 'string') acc[k] = v;
          return acc;
        },
        { ...DEFAULT_PERSISTENT_STATE.equippedSkins }
      ),
      unlockedGearSkins: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.unlockedGearSkins)).reduce<Record<string, boolean>>(
        (acc, [k, v]) => {
          if (typeof v === 'boolean') acc[k] = v;
          return acc;
        },
        {}
      ),
      equippedVehicleSkins: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.equippedVehicleSkins)).reduce<Record<string, string>>(
        (acc, [k, v]) => {
          if (typeof v === 'string') acc[k] = v;
          return acc;
        },
        {}
      ),
      equippedShieldSkins: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.equippedShieldSkins)).reduce<Record<string, string>>(
        (acc, [k, v]) => {
          if (typeof v === 'string') acc[k] = v;
          return acc;
        },
        {}
      ),
      equippedGunSkins: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.equippedGunSkins)).reduce<Record<string, string>>(
        (acc, [k, v]) => {
          if (typeof v === 'string') acc[k] = v;
          return acc;
        },
        {}
      ),
      riskStatDeltas: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.riskStatDeltas)).reduce<Record<string, number>>(
        (acc, [k, v]) => {
          if (typeof v === 'number' && Number.isFinite(v)) acc[k] = Math.max(-20, Math.min(50, Math.floor(v)));
          return acc;
        },
        {}
      ),
      riskBonusSkills: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.riskBonusSkills)).reduce<Record<string, boolean>>(
        (acc, [k, v]) => {
          if (typeof v === 'boolean') acc[k] = v;
          return acc;
        },
        {}
      ),
      halfPowerItems: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.halfPowerItems)).reduce<Record<string, boolean>>(
        (acc, [k, v]) => {
          if (typeof v === 'boolean') acc[k] = v;
          return acc;
        },
        {}
      ),
      selectedBiomeId: getBiomeById(parsed.selectedBiomeId as BiomeId).id,
      biomeMasteryLevels: { ...DEFAULT_PERSISTENT_STATE.biomeMasteryLevels, ...objOrEmpty(parsed.biomeMasteryLevels) },
      lastGiftClaimAt: typeof parsed.lastGiftClaimAt === 'number' && Number.isFinite(parsed.lastGiftClaimAt) ? Math.max(0, parsed.lastGiftClaimAt) : 0,
      darkCosmetics: {
        ...DEFAULT_PERSISTENT_STATE.darkCosmetics,
        ...objOrEmpty(parsed.darkCosmetics),
        unlockedSmokeColors: Array.isArray(parsed.darkCosmetics?.unlockedSmokeColors)
          ? parsed.darkCosmetics.unlockedSmokeColors
          : DEFAULT_PERSISTENT_STATE.darkCosmetics.unlockedSmokeColors,
      },
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      unlockedAttachments: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.unlockedAttachments)).reduce<Record<string, boolean>>(
        (acc, [k, v]) => {
          if (typeof v === 'boolean') acc[k] = v;
          return acc;
        },
        { ...DEFAULT_PERSISTENT_STATE.unlockedAttachments }
      ),
      equippedAttachments: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.equippedAttachments)).reduce<Record<string, boolean>>(
        (acc, [k, v]) => {
          if (typeof v === 'boolean') acc[k] = v;
          return acc;
        },
        { ...DEFAULT_PERSISTENT_STATE.equippedAttachments }
      ),
      attachmentLevels: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.attachmentLevels)).reduce<Record<string, number>>(
        (acc, [k, v]) => {
          if (typeof v === 'number' && Number.isFinite(v)) acc[k] = Math.max(0, Math.floor(v));
          return acc;
        },
        { ...DEFAULT_PERSISTENT_STATE.attachmentLevels }
      ),
      mossyChestsOpened:
        typeof parsed.mossyChestsOpened === 'number' && Number.isFinite(parsed.mossyChestsOpened)
          ? Math.max(0, Math.floor(parsed.mossyChestsOpened))
          : 0,
      activeSaveSlot:
        typeof parsed.activeSaveSlot === 'number' && Number.isFinite(parsed.activeSaveSlot)
          ? Math.max(1, Math.floor(parsed.activeSaveSlot))
          : 1,
      accountSlots: objOrEmpty<Record<number, PersistentState>>(parsed.accountSlots) as Record<number, PersistentState>,
      vehicleGunSlots: objOrEmpty<Record<string, GunId[]>>(parsed.vehicleGunSlots) as Record<string, GunId[]>,
      defeatedBosses: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.defeatedBosses)).reduce<Record<string, number>>(
        (acc, [k, v]) => {
          if (typeof v === 'number' && Number.isFinite(v)) acc[k] = Math.max(0, Math.floor(v));
          return acc;
        },
        {}
      ),
      dailyQuests: (() => {
        const rawDq = objOrEmpty<{ date?: unknown; progress?: unknown; claimed?: unknown }>(parsed.dailyQuests);
        const date = typeof rawDq.date === 'string' ? rawDq.date.slice(0, 20) : '';
        const progress = Object.entries(objOrEmpty<Record<string, unknown>>(rawDq.progress)).reduce<Record<string, number>>(
          (acc, [k, v]) => {
            if (typeof v === 'number' && Number.isFinite(v)) acc[k.slice(0, 40)] = Math.max(0, Math.floor(v));
            return acc;
          },
          {}
        );
        const claimed = Object.entries(objOrEmpty<Record<string, unknown>>(rawDq.claimed)).reduce<Record<string, boolean>>(
          (acc, [k, v]) => {
            if (typeof v === 'boolean') acc[k.slice(0, 40)] = v;
            return acc;
          },
          {}
        );
        return { date, progress, claimed };
      })(),
      difficulty: getDifficultyById(parsed.difficulty as DifficultyId).id,
      unlockedVehicleArmorPlates: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.unlockedVehicleArmorPlates)).reduce<Record<string, boolean>>(
        (acc, [k, v]) => {
          if (typeof v === 'boolean') acc[k] = v;
          return acc;
        },
        { ...DEFAULT_PERSISTENT_STATE.unlockedVehicleArmorPlates }
      ),
      equippedVehicleArmorPlates: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.equippedVehicleArmorPlates)).reduce<Record<string, boolean>>(
        (acc, [k, v]) => {
          if (typeof v === 'boolean') acc[k] = v;
          return acc;
        },
        { ...DEFAULT_PERSISTENT_STATE.equippedVehicleArmorPlates }
      ),
      vehicleArmorPlateLevels: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.vehicleArmorPlateLevels)).reduce<Record<string, number>>(
        (acc, [k, v]) => {
          if (typeof v === 'number' && Number.isFinite(v)) acc[k] = Math.max(1, Math.floor(v));
          return acc;
        },
        { ...DEFAULT_PERSISTENT_STATE.vehicleArmorPlateLevels }
      ),
      unlockedHeroArmorPieces: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.unlockedHeroArmorPieces)).reduce<Record<string, boolean>>(
        (acc, [k, v]) => {
          if (typeof v === 'boolean') acc[k] = v;
          return acc;
        },
        { ...DEFAULT_PERSISTENT_STATE.unlockedHeroArmorPieces }
      ),
      equippedHeroArmorPieces: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.equippedHeroArmorPieces)).reduce<Record<string, boolean>>(
        (acc, [k, v]) => {
          if (typeof v === 'boolean') acc[k] = v;
          return acc;
        },
        { ...DEFAULT_PERSISTENT_STATE.equippedHeroArmorPieces }
      ),
      unlockedWings: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.unlockedWings)).reduce<Record<string, boolean>>(
        (acc, [k, v]) => {
          if (typeof v === 'boolean') acc[k] = v;
          return acc;
        },
        {}
      ),
      equippedWingId:
        parsed.equippedWingId && parsed.equippedWingId !== 'none'
          ? getWingById(String(parsed.equippedWingId))?.id || 'none'
          : 'none',
      unlockedHeroPhase2: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.unlockedHeroPhase2)).reduce<Record<string, boolean>>(
        (acc, [k, v]) => {
          if (typeof v === 'boolean') acc[k] = v;
          return acc;
        },
        {}
      ),
      rememberLoadout: typeof parsed.rememberLoadout === 'boolean' ? parsed.rememberLoadout : true,
      heroLoadouts: objOrEmpty<Record<string, HeroSavedLoadout>>(parsed.heroLoadouts) as Record<string, HeroSavedLoadout>,
      loadoutPresets: Array.isArray(parsed.loadoutPresets)
        ? parsed.loadoutPresets
            .filter(
              (item): item is SavedLoadoutPreset =>
                !!item &&
                typeof item === 'object' &&
                typeof (item as SavedLoadoutPreset).id === 'string' &&
                typeof (item as SavedLoadoutPreset).name === 'string' &&
                typeof (item as SavedLoadoutPreset).heroId === 'string' &&
                !!(item as SavedLoadoutPreset).loadout &&
                typeof (item as SavedLoadoutPreset).loadout === 'object'
            )
            .slice(0, 6)
            .map((item) => ({
              id: String(item.id).slice(0, 64),
              name: String(item.name).trim().slice(0, 26) || 'Bộ Trang Bị',
              heroId: item.heroId,
              biomeId: item.biomeId,
              loadout: item.loadout,
              updatedAt: typeof item.updatedAt === 'number' && Number.isFinite(item.updatedAt) ? item.updatedAt : Date.now(),
            }))
        : [],
      vehicleWeaponFusions: Array.isArray(parsed.vehicleWeaponFusions)
        ? parsed.vehicleWeaponFusions
            .filter(
              (item): item is VehicleWeaponFusion =>
                !!item &&
                typeof item === 'object' &&
                typeof (item as VehicleWeaponFusion).id === 'string' &&
                typeof (item as VehicleWeaponFusion).name === 'string' &&
                typeof (item as VehicleWeaponFusion).vehicleId === 'string' &&
                typeof (item as VehicleWeaponFusion).gunId === 'string'
            )
            .slice(0, 8)
            .map((item) => ({
              id: String(item.id).slice(0, 64),
              name: String(item.name).trim().slice(0, 34) || 'Chiến Xa Hợp Thể',
              vehicleId: item.vehicleId,
              gunId: item.gunId,
              tier: item.tier === 'SSS' || item.tier === 'SS' || item.tier === 'S' || item.tier === 'A' ? item.tier : undefined,
              blueprintId: typeof item.blueprintId === 'string' ? item.blueprintId : undefined,
              primaryColor: typeof item.primaryColor === 'string' ? item.primaryColor : '#ffd43b',
              secondaryColor: typeof item.secondaryColor === 'string' ? item.secondaryColor : '#38bdf8',
              passiveName: typeof item.passiveName === 'string' ? item.passiveName : 'Lõi Cộng Hưởng',
              passiveDesc: typeof item.passiveDesc === 'string' ? item.passiveDesc : 'Tăng mạnh hỏa lực & độ cơ động',
              combinedSkillName: typeof item.combinedSkillName === 'string' ? item.combinedSkillName : undefined,
              combinedSkillDesc: typeof item.combinedSkillDesc === 'string' ? item.combinedSkillDesc : undefined,
              passiveKind: item.passiveKind || 'plasma_bolt',
              dmgPct: Number.isFinite(item.dmgPct) ? Math.max(0.05, Math.min(0.65, item.dmgPct)) : 0.2,
              fireRatePct: Number.isFinite(item.fireRatePct) ? Math.max(0.04, Math.min(0.5, item.fireRatePct)) : 0.14,
              speedBonus: Number.isFinite(item.speedBonus) ? Math.max(4, Math.min(60, item.speedBonus)) : 16,
              hpBonus: Number.isFinite(item.hpBonus) ? Math.max(20, Math.min(400, item.hpBonus)) : 80,
              armorPct: Number.isFinite(item.armorPct) ? Math.max(0.02, Math.min(0.22, item.armorPct)) : 0.06,
              critBonus: Number.isFinite(item.critBonus) ? Math.max(0.02, Math.min(0.2, item.critBonus)) : 0.05,
              aoePct: Number.isFinite(item.aoePct) ? Math.max(0.05, Math.min(0.5, item.aoePct)) : 0.16,
              createdAt: typeof item.createdAt === 'number' && Number.isFinite(item.createdAt) ? item.createdAt : Date.now(),
            }))
        : [],
      activeVehicleWeaponFusionId:
        typeof parsed.activeVehicleWeaponFusionId === 'string' ? parsed.activeVehicleWeaponFusionId : null,
      unlockedFusionBlueprints: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.unlockedFusionBlueprints)).reduce<Record<string, boolean>>(
        (acc, [k, v]) => {
          if (v === true) acc[k] = true;
          return acc;
        },
        {}
      ),
      unlockedPets: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.unlockedPets)).reduce<Record<string, boolean>>(
        (acc, [k, v]) => {
          if (typeof v === 'boolean') acc[k] = v;
          return acc;
        },
        { ...(DEFAULT_PERSISTENT_STATE.unlockedPets || {}) }
      ),
      equippedPetId:
        parsed.equippedPetId && parsed.equippedPetId !== 'none' && PETS.some((p) => p.id === parsed.equippedPetId)
          ? parsed.equippedPetId
          : 'none',
      petFormation:
        parsed.petFormation && ['orbit', 'vanguard', 'flank', 'guard'].includes(parsed.petFormation)
          ? parsed.petFormation
          : 'orbit',
      petUpgrades: objOrEmpty<Record<string, PetUpgradeState>>(parsed.petUpgrades) as Record<string, PetUpgradeState>,
      petLoadout: (() => {
        const raw = objOrEmpty<Partial<PetLoadoutState>>(parsed.petLoadout);
        return {
          equippedGunId:
            raw.equippedGunId && raw.equippedGunId !== 'none' ? getGunById(raw.equippedGunId as GunId).id : 'none',
          secondaryGunId:
            raw.secondaryGunId && raw.secondaryGunId !== 'none' ? getGunById(raw.secondaryGunId as GunId).id : 'none',
          equippedShieldId:
            raw.equippedShieldId && raw.equippedShieldId !== 'none'
              ? getShieldById(raw.equippedShieldId as ShieldId)?.id || 'none'
              : 'none',
          equippedVehicleId:
            raw.equippedVehicleId && raw.equippedVehicleId !== 'none'
              ? getVehicleById(raw.equippedVehicleId as VehicleId).id
              : 'none',
          equippedArmorId: getBossArmorById(raw.equippedArmorId as BossArmorId)?.id || 'none',
          equippedWingId:
            raw.equippedWingId && raw.equippedWingId !== 'none'
              ? getWingById(String(raw.equippedWingId))?.id || 'none'
              : 'none',
          equippedAttachments: Object.entries(objOrEmpty<Record<string, unknown>>(raw.equippedAttachments)).reduce<Record<string, boolean>>(
            (acc, [k, v]) => {
              if (typeof v === 'boolean') acc[k] = v;
              return acc;
            },
            { ...DEFAULT_PET_LOADOUT.equippedAttachments }
          ),
          equippedHeroArmorPieces: Object.entries(objOrEmpty<Record<string, unknown>>(raw.equippedHeroArmorPieces)).reduce<Record<string, boolean>>(
            (acc, [k, v]) => {
              if (typeof v === 'boolean') acc[k] = v;
              return acc;
            },
            { ...DEFAULT_PET_LOADOUT.equippedHeroArmorPieces }
          ),
        };
      })(),
      bestTowerFloor:
        typeof parsed.bestTowerFloor === 'number' && Number.isFinite(parsed.bestTowerFloor)
          ? Math.max(0, Math.floor(parsed.bestTowerFloor))
          : 0,
      bestBossRushTimeSec:
        typeof parsed.bestBossRushTimeSec === 'number' && Number.isFinite(parsed.bestBossRushTimeSec)
          ? Math.max(0, Math.floor(parsed.bestBossRushTimeSec))
          : 0,
      bossRushClears:
        typeof parsed.bossRushClears === 'number' && Number.isFinite(parsed.bossRushClears)
          ? Math.max(0, Math.floor(parsed.bossRushClears))
          : 0,
      totalPerfectDodges:
        typeof parsed.totalPerfectDodges === 'number' && Number.isFinite(parsed.totalPerfectDodges)
          ? Math.max(0, Math.floor(parsed.totalPerfectDodges))
          : 0,
      claimedTowerMilestones: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.claimedTowerMilestones)).reduce<Record<string, boolean>>(
        (acc, [k, v]) => {
          if (typeof v === 'boolean') acc[k] = v;
          return acc;
        },
        {}
      ),
      unlockedTitles: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.unlockedTitles)).reduce<Record<string, boolean>>(
        (acc, [k, v]) => {
          if (typeof v === 'boolean') acc[k] = v;
          return acc;
        },
        {}
      ),
      equippedTitleId: typeof parsed.equippedTitleId === 'string' ? parsed.equippedTitleId.slice(0, 40) : '',
    };

    if (!localStorage.getItem(WARRIOR_FIX_KEY)) {
      if (merged.heroStars.warrior === 5) {
        merged.heroStars.warrior = 0;
        savePersistentState(merged);
      }
      localStorage.setItem(WARRIOR_FIX_KEY, '1');
    }

    if (!localStorage.getItem(WIZARD_LOCK_FIX_KEY)) {
      if (merged.unlockedHeroes.wizard && (merged.heroStars.wizard || 0) === 0) {
        merged.unlockedHeroes.wizard = false;
        if (merged.selectedHeroId === 'wizard') {
          merged.selectedHeroId = 'warrior';
        }
        savePersistentState(merged);
      }
      localStorage.setItem(WIZARD_LOCK_FIX_KEY, '1');
    }

    return merged;
  } catch {
    return structuredClone(DEFAULT_PERSISTENT_STATE);
  }
}

export function savePersistentState(st: PersistentState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
  } catch {
    // ignore storage quota errors
  }
}

export function getHeroById(id: HeroId): HeroConfig {
  return HEROES.find((h) => h.id === id) || HEROES[0];
}

export function getVehicleById(id: VehicleId): VehicleConfig {
  return VEHICLES.find((v) => v.id === id) || VEHICLES[0];
}

export function getGunById(id: GunId): GunConfig {
  return GUNS.find((g) => g.id === id) || GUNS[0];
}

export function getSkillForHero(skill: LevelSkillConfig, heroId: HeroId): LevelSkillConfig {
  if (skill.id !== 'hero_default_weapon') return skill;
  const def = HERO_DEFAULT_WEAPONS[heroId] || HERO_DEFAULT_WEAPONS.warrior;
  return {
    ...skill,
    name: def.name,
    tag: 'VŨ KHÍ MẶC ĐỊNH',
    color: def.color,
    desc: def.desc,
  };
}

export const VEHICLE_STAR_TIERS: Array<{
  star: number;
  title: string;
  armorPct: number;
  hpAdd: number;
  speedAdd: number;
  dmgAdd: number;
  cdrPct: number;
  detail: string;
}> = [
  { star: 1, title: 'Giáp Thép Gia Cường', armorPct: 0.08, hpAdd: 40, speedAdd: 12, dmgAdd: 0.14, cdrPct: 0.1, detail: 'Bọc thép hông & cản trước, +8% Giáp, +40 HP, +12 Tốc' },
  { star: 2, title: 'Giáp Vàng & Gai Húc', armorPct: 0.16, hpAdd: 95, speedAdd: 25, dmgAdd: 0.30, cdrPct: 0.2, detail: 'Giáp vai vàng & gai húc trước, +16% Giáp, -20% Hồi chiêu xe' },
  { star: 3, title: 'Chiến Giáp Thần Khí', armorPct: 0.25, hpAdd: 175, speedAdd: 42, dmgAdd: 0.50, cdrPct: 0.3, detail: 'Toàn thân bọc giáp phát sáng, +25% Giáp, +175 HP, -30% Hồi chiêu' },
];

export const GUN_STAR_TIERS: Array<{
  star: number;
  title: string;
  dmgAdd: number;
  fireRateAdd: number;
  pierceAdd: number;
  critAdd: number;
  bulletSpeedMult: number;
  extraPellets: number;
  cdrPct: number;
  detail: string;
}> = [
  { star: 1, title: 'Hợp Kim Sắc Bén', dmgAdd: 0.22, fireRateAdd: 0.16, pierceAdd: 1, critAdd: 0.06, bulletSpeedMult: 1.14, extraPellets: 0, cdrPct: 0.08, detail: 'Sơn titan & nòng kéo dài, +16% Tốc bắn, +1 Xuyên, +6% Chí mạng, Đạn Neon' },
  { star: 2, title: 'Hoàng Kim & Ống Ngắm', dmgAdd: 0.48, fireRateAdd: 0.35, pierceAdd: 2, critAdd: 0.14, bulletSpeedMult: 1.28, extraPellets: 0, cdrPct: 0.18, detail: 'Sơn vàng + ống ngắm laser, +35% Tốc bắn, +2 Xuyên, +14% Chí mạng, Đạn Pha Lê' },
  { star: 3, title: 'Thần Khí Quang Năng', dmgAdd: 0.85, fireRateAdd: 0.58, pierceAdd: 3, critAdd: 0.22, bulletSpeedMult: 1.45, extraPellets: 1, cdrPct: 0.28, detail: 'Màu Thần Khí + khe tản nhiệt sáng, +58% Tốc bắn, +1 Tia đạn, Đạn Huyền Thoại' },
];

export function getVehicleUpgradeCost(veh: VehicleConfig, level: number): number {
  return Math.round(veh.upgradeBaseCost * Math.pow(1.52, level - 1));
}

export function getVehicleArmorCost(veh: VehicleConfig, armorLv: number): number {
  return Math.round(veh.upgradeBaseCost * 0.95 * Math.pow(1.54, armorLv - 1));
}

export function getVehicleSpeedCost(veh: VehicleConfig, speedLv: number): number {
  return Math.round(veh.upgradeBaseCost * 0.9 * Math.pow(1.52, speedLv - 1));
}

export function getVehicleSkillCost(veh: VehicleConfig, skillLv: number): number {
  return Math.round(veh.upgradeBaseCost * 1.35 * Math.pow(1.58, skillLv - 1));
}

export function getGunUpgradeCost(gun: GunConfig, level: number): number {
  return Math.round(gun.upgradeBaseCost * Math.pow(1.52, level - 1));
}

export function getGunSkillCost(gun: GunConfig, skillLv: number): number {
  return Math.round(gun.upgradeBaseCost * 1.38 * Math.pow(1.56, skillLv - 1));
}

export function getVehicleStarCost(veh: VehicleConfig, currentStars: number): number {
  const mults = [1.4, 2.8, 4.8];
  return Math.round(veh.upgradeBaseCost * (mults[currentStars] || 4.8));
}

export function getGunStarCost(gun: GunConfig, currentStars: number): number {
  const mults = [1.4, 2.8, 4.8];
  return Math.round(gun.upgradeBaseCost * (mults[currentStars] || 4.8));
}

export function getGunBulletVisualByStar(gun: GunConfig, stars: number): { color: string; glowColor: string } {
  if (stars >= 3) {
    const mythicColors: Partial<Record<GunId, { color: string; glowColor: string }>> = {
      pistol_silver: { color: '#fff9db', glowColor: '#fcc419' },
      shotgun_storm: { color: '#ffd8a8', glowColor: '#ff6b00' },
      smg_viper: { color: '#d8f5a2', glowColor: '#20c997' },
      flame_blaster: { color: '#fff3bf', glowColor: '#fa5252' },
      plasma_cannon: { color: '#e3fafc', glowColor: '#ae3ec9' },
      railgun_hyper: { color: '#ffffff', glowColor: '#22b8cf' },
      gatling_vulcan: { color: '#fff9db', glowColor: '#ff922b' },
      cryo_launcher: { color: '#ffffff', glowColor: '#339af0' },
      homing_missile: { color: '#ffe3e3', glowColor: '#f03e3e' },
      tesla_coil: { color: '#f3d9fa', glowColor: '#7950f2' },
      flamethrower_continuous: { color: '#fff3bf', glowColor: '#ff4d4f' },
      laser_cannon_super: { color: '#ffffff', glowColor: '#00f0ff' },
      abyss_reaper_cannon: { color: '#ff99aa', glowColor: '#ff1e3c' },
      shock_baton: { color: '#ffffff', glowColor: '#00f0ff' },
      cryo_laser_beam: { color: '#ffffff', glowColor: '#74c0fc' },
      void_katana: { color: '#f3d9fa', glowColor: '#cc5de8' },
    };
    return mythicColors[gun.id] || { color: '#fff9db', glowColor: '#ffd43b' };
  }
  if (stars === 2) {
    const tier2Colors: Partial<Record<GunId, { color: string; glowColor: string }>> = {
      pistol_silver: { color: '#ffe066', glowColor: '#f59f00' },
      shotgun_storm: { color: '#ffc078', glowColor: '#e8590c' },
      smg_viper: { color: '#63e6be', glowColor: '#12b886' },
      flame_blaster: { color: '#ffa94d', glowColor: '#e03131' },
      plasma_cannon: { color: '#99e9f2', glowColor: '#7950f2' },
      railgun_hyper: { color: '#a5f3fc', glowColor: '#1c7ed6' },
      gatling_vulcan: { color: '#ffe066', glowColor: '#f08c00' },
      cryo_launcher: { color: '#d0ebff', glowColor: '#22b8cf' },
      homing_missile: { color: '#ffa8a8', glowColor: '#e03131' },
      tesla_coil: { color: '#e599f7', glowColor: '#6741d9' },
      flamethrower_continuous: { color: '#ffa94d', glowColor: '#e03131' },
      laser_cannon_super: { color: '#99e9f2', glowColor: '#00f0ff' },
      abyss_reaper_cannon: { color: '#ff4d6d', glowColor: '#9c36b5' },
      shock_baton: { color: '#a5f3fc', glowColor: '#00f0ff' },
      cryo_laser_beam: { color: '#d0ebff', glowColor: '#339af0' },
      void_katana: { color: '#e599f7', glowColor: '#9c36b5' },
    };
    return tier2Colors[gun.id] || { color: '#ffe066', glowColor: '#f59f00' };
  }
  if (stars === 1) {
    return { color: '#e7f5ff', glowColor: gun.bulletColor };
  }
  return { color: gun.bulletColor, glowColor: gun.badgeColor };
}

export function getVehicleComputedStats(st: PersistentState, vehId: VehicleId) {
  const veh = getVehicleById(vehId);
  const lv = st.vehicleLevels?.[veh.id] || 1;
  const armorLv = st.vehicleArmorLevels?.[veh.id] || 1;
  const speedLv = st.vehicleSpeedLevels?.[veh.id] || 1;
  const skillLv = st.vehicleSkillLevels?.[veh.id] || 1;
  const stars = Math.min(3, Math.max(0, st.vehicleStars?.[veh.id] || 0));
  const forgeLv = st.forgedVehicles?.[veh.id] || 0;
  const forgeBonus = getForgeBonusStats(forgeLv);
  const skinCfg = getGearSkinById(st.equippedVehicleSkins?.[veh.id]);
  const starMeta = stars > 0 ? VEHICLE_STAR_TIERS[stars - 1] : null;
  const key = getRiskItemKey('vehicle', veh.id);
  const riskDelta = st.riskStatDeltas?.[key] || 0;
  const isHalfPower = !!st.halfPowerItems?.[key];
  const hasRiskSkill = !!st.riskBonusSkills?.[key];
  const halfMult = isHalfPower ? 0.5 : 1;
  const riskMult = Math.max(0.35, 1 + riskDelta * 0.12);

  const armorCap = veh.isTank ? 0.85 : 0.72;
  const armorPct = Math.max(
    0,
    Math.min(armorCap, ((veh.baseArmorPct || 0) + (starMeta?.armorPct || 0) + (armorLv - 1) * 0.035 + forgeBonus.armorAdd + (skinCfg?.armorBonus || 0) + riskDelta * 0.018) * halfMult)
  );
  const cdrMult = Math.max(0.42, 1 - (starMeta?.cdrPct || 0) - (skillLv - 1) * 0.045 - forgeLv * 0.025);
  return {
    veh,
    lv,
    armorLv,
    speedLv,
    skillLv,
    stars,
    forgeLv,
    skinId: skinCfg?.id || 'default',
    skinCfg,
    armorPct,
    cdrMult,
    skillMult: Number(((1 + (skillLv - 1) * 0.25 + forgeBonus.dmgMultAdd * 0.5 + (skinCfg?.dmgPctBonus || 0) * 0.5) * riskMult * halfMult).toFixed(2)),
    speedBonus: Math.max(
      6,
      Math.round((veh.speedBonus + (lv - 1) * 8 + (speedLv - 1) * 14 + (starMeta?.speedAdd || 0) + forgeBonus.speedAdd + (skinCfg?.speedBonus || 0) + riskDelta * 10) * halfMult)
    ),
    hpBonus: Math.max(
      10,
      Math.round((veh.hpBonus + (lv - 1) * 22 + (armorLv - 1) * 32 + (starMeta?.hpAdd || 0) + forgeBonus.hpAdd + (skinCfg?.hpBonus || 0) + riskDelta * 30) * halfMult)
    ),
    dmgMult: Number(((veh.dmgMult + (lv - 1) * 0.12 + (starMeta?.dmgAdd || 0) + forgeBonus.dmgMultAdd + (skinCfg?.dmgPctBonus || 0)) * riskMult * halfMult).toFixed(2)),
    riskDelta,
    isHalfPower,
    hasRiskSkill,
  };
}

export function getActiveVehicleWeaponFusion(st: PersistentState): VehicleWeaponFusion | null {
  const id = st.activeVehicleWeaponFusionId;
  if (!id || !st.vehicleWeaponFusions || st.vehicleWeaponFusions.length === 0) return null;
  const found = st.vehicleWeaponFusions.find((f) => f.id === id);
  if (!found) return null;
  if (found.vehicleId !== st.equippedVehicleId) return null;
  return found;
}

export function getEquippedVehicleStats(st: PersistentState) {
  const base = getVehicleComputedStats(st, st.equippedVehicleId);
  const hybrid = getActiveVehicleWeaponFusion(st);
  if (!hybrid || hybrid.vehicleId !== st.equippedVehicleId) return base;
  const armorCap = base.veh.isTank ? 0.88 : 0.78;
  return {
    ...base,
    armorPct: Math.min(armorCap, base.armorPct + hybrid.armorPct),
    speedBonus: base.speedBonus + hybrid.speedBonus,
    hpBonus: base.hpBonus + hybrid.hpBonus,
    dmgMult: Number((base.dmgMult * (1 + hybrid.dmgPct * 0.55)).toFixed(2)),
    hybrid,
  };
}

export function getGunComputedStats(st: PersistentState, gunId: GunId | 'none') {
  if (!gunId || gunId === 'none' || !st.unlockedGuns?.[gunId]) {
    return {
      gun: GUNS[0],
      lv: 1,
      skillLv: 1,
      stars: 0,
      forgeLv: 0,
      skinId: 'default',
      skinCfg: null,
      skillMult: 1,
      dmgMult: 0,
      fireRateMult: 0,
      pellets: 0,
      spread: 0,
      bulletColor: '#868e96',
      bulletGlowColor: '#495057',
      bulletRadius: 4,
      bulletSpeedMult: 1,
      critBonus: 0,
      cdrMult: 1,
      isFireball: false,
      aoeRadius: 0,
      pierce: 1,
      riskDelta: 0,
      isHalfPower: false,
      hasRiskSkill: false,
      isEmpty: true,
    };
  }
  const gun = getGunById(gunId);
  const vehStats = getEquippedVehicleStats(st);
  const lv = st.gunLevels?.[gun.id] || 1;
  const skillLv = st.gunSkillLevels?.[gun.id] || 1;
  const stars = Math.min(3, Math.max(0, st.gunStars?.[gun.id] || 0));
  const forgeLv = st.forgedGuns?.[gun.id] || 0;
  const forgeBonus = getForgeBonusStats(forgeLv);
  const skinCfg = getGearSkinById(st.equippedGunSkins?.[gun.id]);
  const starMeta = stars > 0 ? GUN_STAR_TIERS[stars - 1] : null;
  const key = getRiskItemKey('gun', gun.id);
  const riskDelta = st.riskStatDeltas?.[key] || 0;
  const isHalfPower = !!st.halfPowerItems?.[key];
  const hasRiskSkill = !!st.riskBonusSkills?.[key];
  const halfMult = isHalfPower ? 0.5 : 1;
  const riskMult = Math.max(0.35, 1 + riskDelta * 0.14);

  const lvDmgBonus = (1 + (lv - 1) * 0.24 + (starMeta?.dmgAdd || 0) + forgeBonus.dmgMultAdd + (skinCfg?.dmgPctBonus || 0)) * riskMult * halfMult;
  const lvRateBonus =
    (1 + (lv - 1) * 0.06 + (starMeta?.fireRateAdd || 0) + forgeLv * 0.05 + (skinCfg?.fireRatePctBonus || 0)) *
    (isHalfPower ? 0.8 : 1 + Math.max(-0.25, riskDelta * 0.04));
  const bulletVis = getGunBulletVisualByStar(gun, stars);
  return {
    gun,
    lv,
    skillLv,
    stars,
    forgeLv,
    skinId: skinCfg?.id || 'default',
    skinCfg,
    skillMult: (1 + (skillLv - 1) * 0.28 + forgeBonus.dmgMultAdd * 0.6 + (skinCfg?.dmgPctBonus || 0) * 0.6) * riskMult * halfMult,
    dmgMult: gun.dmgMult * lvDmgBonus * vehStats.dmgMult,
    fireRateMult: gun.fireRateMult * lvRateBonus,
    pellets: gun.pellets + (gun.id === 'shotgun_storm' && lv >= 4 ? 2 : 0) + (starMeta?.extraPellets || 0) + Math.floor(forgeLv / 3),
    spread: Math.max(gun.spread, (starMeta && starMeta.extraPellets > 0) || forgeLv >= 3 ? Math.max(gun.spread, 0.16) : gun.spread),
    bulletColor: forgeLv >= 3 ? '#ff2a4b' : skinCfg ? skinCfg.glowColor : bulletVis.color,
    bulletGlowColor: forgeLv >= 1 ? '#ffd43b' : skinCfg ? skinCfg.trimColor : bulletVis.glowColor,
    bulletRadius: gun.bulletRadius + (stars >= 2 ? 1 : 0) + (forgeLv >= 2 ? 1 : 0) + (skinCfg && skinCfg.tier >= 3 ? 1 : 0),
    bulletSpeedMult: (starMeta?.bulletSpeedMult || 1) + forgeLv * 0.04 + (skinCfg ? skinCfg.tier * 0.04 : 0),
    critBonus: (starMeta?.critAdd || 0) + forgeLv * 0.025 + (skinCfg?.critBonus || 0) + Math.max(0, riskDelta * 0.02),
    cdrMult: Math.max(0.42, 1 - (starMeta?.cdrPct || 0) - (skillLv - 1) * 0.05 - forgeLv * 0.02),
    isFireball: !!gun.isFireball,
    aoeRadius: (gun.aoeRadius || 0) + (lv - 1) * 4 + stars * 10 + (skillLv - 1) * 4 + forgeLv * 5,
    pierce: 1 + (gun.pierceBonus || 0) + Math.floor((lv - 1) / 3) + (starMeta?.pierceAdd || 0) + Math.floor(forgeLv / 2),
    riskDelta,
    isHalfPower,
    hasRiskSkill,
    isEmpty: false,
  };
}

export function getEquippedGunStats(st: PersistentState) {
  const base = getGunComputedStats(st, st.equippedGunId);
  const hybrid = getActiveVehicleWeaponFusion(st);
  const codexFireRate = getFusionCodexBonus(st).fireRateBonus;
  const withCodexRate =
    !base.isEmpty && codexFireRate > 0
      ? { ...base, fireRateMult: base.fireRateMult * (1 + codexFireRate) }
      : base;
  if (!hybrid || withCodexRate.isEmpty || hybrid.gunId !== st.equippedGunId) return withCodexRate;
  return {
    ...withCodexRate,
    dmgMult: withCodexRate.dmgMult * (1 + hybrid.dmgPct * 0.45),
    fireRateMult: withCodexRate.fireRateMult * (1 + hybrid.fireRatePct),
    critBonus: withCodexRate.critBonus + hybrid.critBonus,
    aoeRadius: Math.round(withCodexRate.aoeRadius * (1 + hybrid.aoePct)),
    bulletColor: hybrid.secondaryColor || withCodexRate.bulletColor,
    bulletGlowColor: hybrid.primaryColor || withCodexRate.bulletGlowColor,
    hybrid,
  };
}

export const MAX_VEHICLE_WEAPON_FUSIONS = 8;

export function getVehicleWeaponFusionCost(st: PersistentState, vehicleId: VehicleId, gunId: GunId): number {
  const vehStars = Math.min(3, Math.max(0, st.vehicleStars?.[vehicleId] || 0));
  const gunStars = Math.min(3, Math.max(0, st.gunStars?.[gunId] || 0));
  const existingCount = st.vehicleWeaponFusions?.length || 0;
  return Math.round(450 + (vehStars + gunStars) * 140 + existingCount * 160);
}

const HYBRID_PREFIX_BY_GUN: Record<string, { prefix: string; passiveName: string; passiveDesc: string; kind: VehicleWeaponFusion['passiveKind'] }> = {
  pistol_silver: { prefix: 'Bạc Ưng', passiveName: 'Phát Bắn Xuyên Tâm', passiveDesc: 'Tăng Chí Mạng & Tốc Chạy vượt trội', kind: 'crit_overcharge' },
  shotgun_storm: { prefix: 'Bão Đạn', passiveName: 'Nòng Pháo Tản Nhiệt', passiveDesc: 'Tăng mạnh Sát Thương nổ gần & Giáp', kind: 'shock_ram' },
  smg_viper: { prefix: 'Siêu Thanh', passiveName: 'Băng Đạn Liên Hoàn', passiveDesc: 'Tăng Tốc Bắn cực đại & cơ động cao', kind: 'rapid_barrage' },
  flame_blaster: { prefix: 'Hỏa Ngục', passiveName: 'Vệt Lửa Địa Ngục', passiveDesc: 'Đạn kép lửa + tăng AOE cháy lan', kind: 'ember_trail' },
  flamethrower_continuous: { prefix: 'Viêm Long', passiveName: 'Lò Phản Ứng Nhiệt', passiveDesc: 'Tăng Giáp nhiệt & thiêu đốt diện rộng', kind: 'ember_trail' },
  plasma_cannon: { prefix: 'Plasma', passiveName: 'Lõi Plasma Cộng Hưởng', passiveDesc: 'Tăng sát thương năng lượng & AOE', kind: 'plasma_bolt' },
  railgun_hyper: { prefix: 'Xuyên Không', passiveName: 'Nòng Điện Từ Hyper', passiveDesc: 'Xuyên giáp mạnh + tốc bắn tăng tốc', kind: 'crit_overcharge' },
  gatling_vulcan: { prefix: 'Vulcan', passiveName: 'Xích Đạn Vô Tận', passiveDesc: 'Mưa đạn liên thanh + tăng Giáp xe', kind: 'rapid_barrage' },
  cryo_launcher: { prefix: 'Băng Giá', passiveName: 'Vòng Băng Vĩnh Cửu', passiveDesc: 'Khí lạnh bảo vệ + làm chậm kẻ địch', kind: 'cryo_aura' },
  cryo_laser_beam: { prefix: 'Hàn Quang', passiveName: 'Tia Băng Phản Lực', passiveDesc: 'Đóng băng tức thời & tăng tốc độ', kind: 'cryo_aura' },
  homing_missile: { prefix: 'Thiên Pháo', passiveName: 'Hỏa Tiễn Tự Dẫn', passiveDesc: 'Tăng mạnh AOE nổ lan & máu xe', kind: 'shock_ram' },
  tesla_coil: { prefix: 'Lôi Điện', passiveName: 'Cầu Sét Cao Thế', passiveDesc: 'Phóng điện liên tục quanh thân xe', kind: 'plasma_bolt' },
  laser_cannon_super: { prefix: 'Quang Phổ', passiveName: 'Tụ Quang Thái Dương', passiveDesc: 'Tăng sát thương tia & chí mạng', kind: 'crit_overcharge' },
  abyss_reaper_cannon: { prefix: 'Hắc Ngục', passiveName: 'Huyết Ấn Hư Không', passiveDesc: 'Bùng nổ sát thương bóng tối & Giáp', kind: 'void_siphon' },
  shock_baton: { prefix: 'Chấn Động', passiveName: 'Xung Kích Lôi Đình', passiveDesc: 'Đẩy lùi quái & tăng độ cứng xe', kind: 'shock_ram' },
  void_katana: { prefix: 'Hư Kiếm', passiveName: 'Trảm Ảnh Hư Không', passiveDesc: 'Tốc chạy chớp nhoáng + chí mạng cao', kind: 'void_siphon' },
};

export function buildVehicleWeaponFusionPreview(
  st: PersistentState,
  vehicleId: VehicleId,
  gunId: GunId,
  customName?: string
): VehicleWeaponFusion {
  const veh = getVehicleById(vehicleId);
  const gun = getGunById(gunId);
  const vehLv = st.vehicleLevels?.[vehicleId] || 1;
  const gunLv = st.gunLevels?.[gunId] || 1;
  const vehStars = Math.min(3, Math.max(0, st.vehicleStars?.[vehicleId] || 0));
  const gunStars = Math.min(3, Math.max(0, st.gunStars?.[gunId] || 0));
  const powerScale = 1 + (vehLv + gunLv - 2) * 0.035 + (vehStars + gunStars) * 0.08;

  const meta = HYBRID_PREFIX_BY_GUN[gun.id] || {
    prefix: 'Cộng Hưởng',
    passiveName: 'Lõi Hợp Thể Kép',
    passiveDesc: 'Tăng đồng bộ hỏa lực, tốc độ & độ bền',
    kind: 'plasma_bolt' as const,
  };

  const vehShort = veh.isTank ? 'Thiết Giáp' : veh.name.split(' ')[0] || 'Chiến Xa';
  const generatedName = `${vehShort} ${meta.prefix}`.trim();
  const finalName = (customName || '').trim().slice(0, 34) || generatedName;

  return {
    id: `hyb_${vehicleId}_${gunId}_${Date.now()}`,
    name: finalName,
    vehicleId: veh.id,
    gunId: gun.id,
    primaryColor: veh.badgeColor || veh.trimColor || '#ffd43b',
    secondaryColor: gun.bulletColor || gun.badgeColor || '#38bdf8',
    passiveName: meta.passiveName,
    passiveDesc: meta.passiveDesc,
    passiveKind: meta.kind,
    dmgPct: Number(Math.min(0.55, 0.16 * powerScale).toFixed(2)),
    fireRatePct: Number(Math.min(0.42, 0.11 * powerScale).toFixed(2)),
    speedBonus: Math.min(50, Math.round(12 * powerScale)),
    hpBonus: Math.min(320, Math.round((veh.isTank ? 90 : 58) * powerScale)),
    armorPct: Number(Math.min(0.18, (veh.isTank ? 0.06 : 0.04) * powerScale).toFixed(2)),
    critBonus: Number(Math.min(0.16, 0.04 * powerScale).toFixed(2)),
    aoePct: Number(Math.min(0.42, 0.14 * powerScale).toFixed(2)),
    createdAt: Date.now(),
  };
}

export interface SuperVehicleBlueprint {
  id: string;
  name: string;
  tier: 'S' | 'SS' | 'SSS';
  vehicleId: VehicleId;
  gunId: GunId;
  primaryColor: string;
  secondaryColor: string;
  passiveName: string;
  passiveDesc: string;
  combinedSkillName: string;
  combinedSkillDesc: string;
  passiveKind: VehicleWeaponFusion['passiveKind'];
  coinCost: number;
  darkSteelCost: number;
  armorFragCost: number;
  dmgPct: number;
  fireRatePct: number;
  speedBonus: number;
  hpBonus: number;
  armorPct: number;
  critBonus: number;
  aoePct: number;
}

export const SUPER_VEHICLE_BLUEPRINTS: SuperVehicleBlueprint[] = [
  {
    id: 'bp_apocalypse_reaper',
    name: 'Chiến Xa Tận Thế Hắc Ngục',
    tier: 'SSS',
    vehicleId: 'tank_apocalypse_king',
    gunId: 'abyss_reaper_cannon',
    primaryColor: '#ff1e3c',
    secondaryColor: '#c084fc',
    passiveName: 'Huyết Ấn Hư Không',
    passiveDesc: 'Tự động phát sóng bóng tối hút máu hồi phục mỗi 2.8s',
    combinedSkillName: 'Thiên Phạt Hắc Ngục',
    combinedSkillDesc: '[SPACE] Gây nổ Hư Không 360° + phóng lưỡi hái bóng tối & hồi HP',
    passiveKind: 'void_siphon',
    coinCost: 3200,
    darkSteelCost: 8,
    armorFragCost: 6,
    dmgPct: 0.42,
    fireRatePct: 0.24,
    speedBonus: 26,
    hpBonus: 260,
    armorPct: 0.12,
    critBonus: 0.11,
    aoePct: 0.34,
  },
  {
    id: 'bp_omega_spectrum',
    name: 'Pháo Đài Omega Quang Phổ',
    tier: 'SSS',
    vehicleId: 'tank_omega_citadel',
    gunId: 'laser_cannon_super',
    primaryColor: '#ffd43b',
    secondaryColor: '#38bdf8',
    passiveName: 'Tụ Quang Thái Dương',
    passiveDesc: 'Tia sét chí mạng tự động quét mục tiêu mạnh nhất mỗi 2.2s',
    combinedSkillName: 'Cực Quang Hủy Diệt',
    combinedSkillDesc: '[SPACE] Kích hoạt 8 tia sáng quang phổ xuyên thủng toàn màn hình',
    passiveKind: 'crit_overcharge',
    coinCost: 3400,
    darkSteelCost: 9,
    armorFragCost: 6,
    dmgPct: 0.45,
    fireRatePct: 0.26,
    speedBonus: 24,
    hpBonus: 280,
    armorPct: 0.14,
    critBonus: 0.12,
    aoePct: 0.32,
  },
  {
    id: 'bp_plasma_hyperion',
    name: 'Thiết Giáp Plasma Xuyên Không',
    tier: 'SS',
    vehicleId: 'tank_plasma_aegis',
    gunId: 'railgun_hyper',
    primaryColor: '#22d3ee',
    secondaryColor: '#818cf8',
    passiveName: 'Lõi Điện Từ Cộng Hưởng',
    passiveDesc: 'Tự phóng cầu Plasma tự dẫn xuyên giáp mỗi 1.8s',
    combinedSkillName: 'Bão Xung Kích Railgun',
    combinedSkillDesc: '[SPACE] Vòng điện từ đẩy lùi + loạt tia xuyên giáp đa hướng',
    passiveKind: 'plasma_bolt',
    coinCost: 2200,
    darkSteelCost: 5,
    armorFragCost: 4,
    dmgPct: 0.34,
    fireRatePct: 0.22,
    speedBonus: 24,
    hpBonus: 190,
    armorPct: 0.1,
    critBonus: 0.09,
    aoePct: 0.26,
  },
  {
    id: 'bp_inferno_salvo',
    name: 'Hỏa Xa Thiên Pháo Địa Ngục',
    tier: 'SS',
    vehicleId: 'tank_inferno_siege',
    gunId: 'homing_missile',
    primaryColor: '#ff6b00',
    secondaryColor: '#ffe066',
    passiveName: 'Vệt Lửa Phản Lực',
    passiveDesc: 'Rải than hồng rực cháy sau đuôi xe thiêu đốt quái truy đuổi',
    combinedSkillName: 'Mưa Hỏa Tiễn Dung Nham',
    combinedSkillDesc: '[SPACE] Oanh tạc vòng lửa + 6 hỏa tiễn tự dẫn diện rộng',
    passiveKind: 'ember_trail',
    coinCost: 2000,
    darkSteelCost: 4,
    armorFragCost: 4,
    dmgPct: 0.32,
    fireRatePct: 0.19,
    speedBonus: 22,
    hpBonus: 175,
    armorPct: 0.09,
    critBonus: 0.08,
    aoePct: 0.3,
  },
  {
    id: 'bp_cryo_valkyrie',
    name: 'Băng Xa Hàn Quang Vĩnh Cửu',
    tier: 'SS',
    vehicleId: 'tank_cryo_glacier',
    gunId: 'cryo_laser_beam',
    primaryColor: '#38bdf8',
    secondaryColor: '#e0f2fe',
    passiveName: 'Vòng Băng Vĩnh Cửu',
    passiveDesc: 'Tỏa sóng hàn khí mỗi 2.6s làm chậm & đóng băng quái xung quanh',
    combinedSkillName: 'Bão Tuyết Tuyệt Đối',
    combinedSkillDesc: '[SPACE] Đóng băng 360° bán kính rộng + giáp băng phản đòn',
    passiveKind: 'cryo_aura',
    coinCost: 1900,
    darkSteelCost: 4,
    armorFragCost: 3,
    dmgPct: 0.29,
    fireRatePct: 0.2,
    speedBonus: 20,
    hpBonus: 180,
    armorPct: 0.11,
    critBonus: 0.07,
    aoePct: 0.28,
  },
  {
    id: 'bp_thunder_mecha',
    name: 'Chiến Giáp Lôi Thần Cao Thế',
    tier: 'S',
    vehicleId: 'mecha_thunder',
    gunId: 'tesla_coil',
    primaryColor: '#a78bfa',
    secondaryColor: '#22d3ee',
    passiveName: 'Cầu Sét Cao Thế',
    passiveDesc: 'Tự phóng tia điện giật lan qua tối đa 4 quái gần mỗi 1.6s',
    combinedSkillName: 'Lồng Sét Liên Hoàn',
    combinedSkillDesc: '[SPACE] Nổ xung sét + làm choáng toàn bộ kẻ thù lân cận',
    passiveKind: 'plasma_bolt',
    coinCost: 1350,
    darkSteelCost: 2,
    armorFragCost: 2,
    dmgPct: 0.25,
    fireRatePct: 0.18,
    speedBonus: 26,
    hpBonus: 130,
    armorPct: 0.07,
    critBonus: 0.07,
    aoePct: 0.22,
  },
  {
    id: 'bp_phantom_plasma',
    name: 'Phi Thuyền Bóng Ma Plasma',
    tier: 'S',
    vehicleId: 'phantom_hover',
    gunId: 'plasma_cannon',
    primaryColor: '#34d399',
    secondaryColor: '#60a5fa',
    passiveName: 'Bão Đạn Phản Lực',
    passiveDesc: 'Tự bắn thêm 2 đạn năng lượng nhỏ quanh xe mỗi 1.3s',
    combinedSkillName: 'Cơn Lốc Quang Tử',
    combinedSkillDesc: '[SPACE] Phóng loạt 10 cầu plasma xoáy + tăng tốc vượt trội',
    passiveKind: 'rapid_barrage',
    coinCost: 1200,
    darkSteelCost: 2,
    armorFragCost: 2,
    dmgPct: 0.24,
    fireRatePct: 0.22,
    speedBonus: 32,
    hpBonus: 115,
    armorPct: 0.06,
    critBonus: 0.08,
    aoePct: 0.2,
  },
  {
    id: 'bp_titan_vulcan',
    name: 'Siêu Tăng Titan Vulcan',
    tier: 'S',
    vehicleId: 'titan_tank',
    gunId: 'gatling_vulcan',
    primaryColor: '#f59e0b',
    secondaryColor: '#ff6b6b',
    passiveName: 'Xung Kích Thiết Giáp',
    passiveDesc: 'Phát sóng chấn động đẩy văng quái áp sát mỗi 2.5s',
    combinedSkillName: 'Mưa Đạn Chấn Động',
    combinedSkillDesc: '[SPACE] Sóng nổ phá vòng vây + 12 viên Vulcan quét 360°',
    passiveKind: 'shock_ram',
    coinCost: 1150,
    darkSteelCost: 2,
    armorFragCost: 2,
    dmgPct: 0.24,
    fireRatePct: 0.24,
    speedBonus: 18,
    hpBonus: 165,
    armorPct: 0.09,
    critBonus: 0.06,
    aoePct: 0.2,
  },
];

export function buildBlueprintFusion(bp: SuperVehicleBlueprint): VehicleWeaponFusion {
  return {
    id: `hyb_bp_${bp.id}_${Date.now()}`,
    name: bp.name,
    tier: bp.tier,
    blueprintId: bp.id,
    vehicleId: bp.vehicleId,
    gunId: bp.gunId,
    primaryColor: bp.primaryColor,
    secondaryColor: bp.secondaryColor,
    passiveName: bp.passiveName,
    passiveDesc: bp.passiveDesc,
    combinedSkillName: bp.combinedSkillName,
    combinedSkillDesc: bp.combinedSkillDesc,
    passiveKind: bp.passiveKind,
    dmgPct: bp.dmgPct,
    fireRatePct: bp.fireRatePct,
    speedBonus: bp.speedBonus,
    hpBonus: bp.hpBonus,
    armorPct: bp.armorPct,
    critBonus: bp.critBonus,
    aoePct: bp.aoePct,
    createdAt: Date.now(),
  };
}

export interface FusionCodexRewardStats {
  dmgPctBonus: number;
  hpBonus: number;
  speedBonus: number;
  critBonus: number;
  armorBonus: number;
  fireRateBonus: number;
}

export interface FusionCodexMilestone {
  count: number;
  title: string;
  color: string;
  desc: string;
  bonus: FusionCodexRewardStats;
}

export const FUSION_CODEX_MILESTONES: FusionCodexMilestone[] = [
  {
    count: 1,
    title: 'Tân Binh Hợp Thể',
    color: '#38bdf8',
    desc: '+4% Sát Thương · +40 HP',
    bonus: { dmgPctBonus: 0.04, hpBonus: 40, speedBonus: 0, critBonus: 0, armorBonus: 0, fireRateBonus: 0 },
  },
  {
    count: 3,
    title: 'Kỹ Sư Quang Phổ',
    color: '#a78bfa',
    desc: '+6% Tốc Bắn · +4% Chí Mạng · +2% Giáp',
    bonus: { dmgPctBonus: 0, hpBonus: 0, speedBonus: 0, critBonus: 0.04, armorBonus: 0.02, fireRateBonus: 0.06 },
  },
  {
    count: 5,
    title: 'Đại Sư Siêu Xe',
    color: '#f59e0b',
    desc: '+10% Sát Thương · +120 HP · +10 Tốc Độ',
    bonus: { dmgPctBonus: 0.1, hpBonus: 120, speedBonus: 10, critBonus: 0, armorBonus: 0, fireRateBonus: 0 },
  },
  {
    count: 8,
    title: 'Đế Vương Hợp Thể',
    color: '#ffd43b',
    desc: '+16% Sát Thương · +220 HP · +6% Chí Mạng · +5% Giáp · +15 Tốc Độ',
    bonus: { dmgPctBonus: 0.16, hpBonus: 220, speedBonus: 15, critBonus: 0.06, armorBonus: 0.05, fireRateBonus: 0 },
  },
];

export function getBlueprintCodexReward(tier: SuperVehicleBlueprint['tier']): FusionCodexRewardStats {
  if (tier === 'SSS') {
    return { dmgPctBonus: 0.04, hpBonus: 45, speedBonus: 2, critBonus: 0.02, armorBonus: 0.01, fireRateBonus: 0.02 };
  }
  if (tier === 'SS') {
    return { dmgPctBonus: 0.03, hpBonus: 30, speedBonus: 1, critBonus: 0.01, armorBonus: 0.01, fireRateBonus: 0.01 };
  }
  return { dmgPctBonus: 0.02, hpBonus: 20, speedBonus: 0, critBonus: 0, armorBonus: 0.01, fireRateBonus: 0 };
}

export function isFusionBlueprintUnlocked(st: PersistentState, bp: SuperVehicleBlueprint): boolean {
  if (st.unlockedFusionBlueprints?.[bp.id]) return true;
  return (st.vehicleWeaponFusions || []).some(
    (f) => f.blueprintId === bp.id || (f.vehicleId === bp.vehicleId && f.gunId === bp.gunId)
  );
}

export function getFusionCodexBonus(st: PersistentState): FusionCodexRewardStats & {
  unlockedCount: number;
  totalCount: number;
  reachedMilestones: number;
} {
  let unlockedCount = 0;
  let dmgPctBonus = 0;
  let hpBonus = 0;
  let speedBonus = 0;
  let critBonus = 0;
  let armorBonus = 0;
  let fireRateBonus = 0;

  for (const bp of SUPER_VEHICLE_BLUEPRINTS) {
    if (!isFusionBlueprintUnlocked(st, bp)) continue;
    unlockedCount += 1;
    const r = getBlueprintCodexReward(bp.tier);
    dmgPctBonus += r.dmgPctBonus;
    hpBonus += r.hpBonus;
    speedBonus += r.speedBonus;
    critBonus += r.critBonus;
    armorBonus += r.armorBonus;
    fireRateBonus += r.fireRateBonus;
  }

  let reachedMilestones = 0;
  for (const m of FUSION_CODEX_MILESTONES) {
    if (unlockedCount >= m.count) {
      reachedMilestones += 1;
      dmgPctBonus += m.bonus.dmgPctBonus;
      hpBonus += m.bonus.hpBonus;
      speedBonus += m.bonus.speedBonus;
      critBonus += m.bonus.critBonus;
      armorBonus += m.bonus.armorBonus;
      fireRateBonus += m.bonus.fireRateBonus;
    }
  }

  return {
    unlockedCount,
    totalCount: SUPER_VEHICLE_BLUEPRINTS.length,
    reachedMilestones,
    dmgPctBonus: Number(dmgPctBonus.toFixed(4)),
    hpBonus: Math.round(hpBonus),
    speedBonus: Math.round(speedBonus),
    critBonus: Number(critBonus.toFixed(4)),
    armorBonus: Number(armorBonus.toFixed(4)),
    fireRateBonus: Number(fireRateBonus.toFixed(4)),
  };
}

export function getHeroComputedStats(st: PersistentState, heroId: HeroId) {
  const base = getHeroById(heroId);
  const stars = st.heroStars[heroId] || 0;
  const vehStats = getEquippedVehicleStats(st);
  const gunStats = getEquippedGunStats(st);
  const shieldStats = getEquippedShieldStats(st);
  const armorCfg = getBossArmorById(st.equippedArmorId);
  const heroForgeLv = st.forgedHeroes?.[heroId] || 0;
  const heroForge = getForgeBonusStats(heroForgeLv);
  const skinCfg = getHeroSkinById(st.equippedSkins?.[heroId]);
  const heroArmorBonus = getHeroArmorPiecesBonus(st);
  const fusionCodexBonus = getFusionCodexBonus(st);

  const maxHp = Math.round(
    base.maxHp +
      stars * (heroId === 'abyss_sovereign' ? 240 : heroId === 'eclipse_valkyrie' ? 125 : heroId === 'celestial_god' ? 95 : heroId === 'paladin' ? 50 : heroId === 'warrior' ? 32 : 20) +
      vehStats.hpBonus +
      (shieldStats?.hpBonus || 0) +
      (armorCfg?.hpBonus || 0) +
      heroForge.hpAdd +
      (skinCfg?.hpBonus || 0) +
      heroArmorBonus.hpBonus +
      fusionCodexBonus.hpBonus
  );
  const speed = Math.round(
    base.speed +
      (heroId === 'ranger' || heroId === 'eclipse_valkyrie' ? stars * 8 : stars * 5) +
      vehStats.speedBonus +
      (armorCfg?.speedBonus || 0) +
      heroForge.speedAdd +
      (skinCfg?.speedBonus || 0) +
      heroArmorBonus.speedBonus +
      fusionCodexBonus.speedBonus
  );
  const baseDmg = Math.round(
    (base.baseDmg + stars * (heroId === 'abyss_sovereign' ? 28 : heroId === 'eclipse_valkyrie' ? 16 : heroId === 'celestial_god' ? 14 : heroId === 'warrior' ? 8 : 6)) *
      (1 + (armorCfg?.dmgMultBonus || 0) + heroForge.dmgMultAdd + (skinCfg?.dmgPctBonus || 0) + heroArmorBonus.dmgPctBonus + fusionCodexBonus.dmgPctBonus)
  );
  const critChance = Math.min(
    0.94,
    base.critChance +
      stars * (heroId === 'thief' || heroId === 'abyss_sovereign' || heroId === 'eclipse_valkyrie' ? 0.04 : 0.025) +
      gunStats.critBonus +
      heroForgeLv * 0.015 +
      (skinCfg?.critBonus || 0) +
      fusionCodexBonus.critBonus
  );
  const armorPct = Math.min(
    0.85,
    vehStats.armorPct +
      (shieldStats?.armorBonus || 0) +
      (armorCfg?.armorBonus || 0) +
      heroForge.armorAdd +
      (skinCfg?.armorBonus || 0) +
      heroArmorBonus.armorBonus +
      fusionCodexBonus.armorBonus
  );
  const perLevelDmgBonus = heroId === 'abyss_sovereign' ? 0.72 : heroId === 'wizard' ? 0.55 : 0.28;
  const expMult =
    (heroId === 'wizard' ? 1.5 : heroId === 'abyss_sovereign' ? 1.4 : 1.0) +
    (heroId === 'thief' ? stars * 0.08 : stars * 0.04);
  const luck = getHeroLuckBonus(heroId, stars, base.unlockCost);
  return {
    base,
    stars,
    forgeLv: heroForgeLv,
    skinCfg,
    maxHp,
    speed,
    baseDmg,
    critChance,
    armorPct,
    perLevelDmgBonus,
    expMult,
    luck,
  };
}

export function getGunThreeSkills(gun: GunConfig): UnlockableGearSkill[] {
  const isFire = gun.isFireball || gun.id === 'flamethrower_continuous' || gun.id === 'flame_blaster';
  const isCryo = gun.isCryoBeam || gun.id === 'cryo_launcher';
  const isElectric = gun.id === 'tesla_coil' || gun.id === 'shock_baton' || gun.id === 'railgun_hyper';
  const isMelee = !!gun.isMelee;
  const isAbyss = gun.id === 'abyss_reaper_cannon' || gun.id === 'void_katana';

  return [
    {
      tier: 1,
      requiredSkillLv: 2,
      name: isMelee
        ? `Xung Kích ${gun.name.split(' ')[0]}`
        : isCryo
        ? 'Tinh Thể Băng Nổ Kép'
        : isFire
        ? 'Mồi Lửa Bùng Cháy'
        : `Nòng Xoáy ${gun.name.split(' ')[0]}`,
      tag: 'CHIÊU 1 · CẤP 2',
      color: gun.badgeColor,
      summary: isMelee
        ? 'Mỗi 4 giây tự động phóng sóng xung kích cận chiến đẩy lùi quái & xóa đạn gần xe.'
        : 'Mỗi 4 phát bắn phóng thêm 3 tia đạn phân tán 36° theo hướng mục tiêu.',
    },
    {
      tier: 2,
      requiredSkillLv: 3,
      name: isAbyss
        ? 'Lưỡi Hái Hư Không Phụ'
        : isElectric
        ? 'Hồ Quang Chuỗi Nổ'
        : isCryo
        ? 'Vòng Sương Tuyết Đông Cứng'
        : 'Đạn Xuyên Phá Cao Áp',
      tag: 'CHIÊU 2 · CẤP 3',
      color: '#ffd43b',
      summary: isElectric
        ? 'Tự động giật 4 tia sét chuỗi vào quái gần nhất mỗi 3.2s kèm làm choáng.'
        : isCryo
        ? 'Đóng băng cứng mọi quái trong vòng 160px quanh xe mỗi 4.5s.'
        : 'Đạn được cường hóa +2 Xuyên, +20% Chí mạng & phóng tia Laser phụ mỗi 3.5s.',
    },
    {
      tier: 3,
      requiredSkillLv: 4,
      name: `${gun.name}: Quá Tải Tối Thượng`,
      tag: 'CHIÊU 3 · CẤP 4',
      color: '#ff4d4f',
      summary: 'Mỗi 6 giây tự động kích nổ 1 đợt mưa đạn 12 hướng quanh xe với 180% sát thương!',
    },
  ];
}

export function getVehicleThreeSkills(veh: VehicleConfig): UnlockableGearSkill[] {
  return [
    {
      tier: 1,
      requiredSkillLv: 2,
      name: `Động Cơ Phản Lực ${veh.name.split(' ')[0]}`,
      tag: 'CHIÊU 1 · CẤP 2',
      color: veh.badgeColor,
      summary: 'Mỗi 4 giây phóng sóng xung kích cản trước đẩy lùi & gây sát thương quái chắn đường.',
    },
    {
      tier: 2,
      requiredSkillLv: 3,
      name: 'Tháp Pháo Tự Hành Kép',
      tag: 'CHIÊU 2 · CẤP 3',
      color: '#00f0ff',
      summary: 'Mỗi 3.2 giây bắn 4 tia năng lượng khóa thẳng mục tiêu Boss/quái gần nhất.',
    },
    {
      tier: 3,
      requiredSkillLv: 4,
      name: `${veh.name}: Bùng Nổ Giáp Thép`,
      tag: 'CHIÊU 3 · CẤP 4',
      color: '#ffd43b',
      summary: 'Mỗi 7 giây bật giáp giảm 50% sát thương 2s & rải vòng cầu nổ 10 hướng quanh xe!',
    },
  ];
}

export function getVehicleGunSlots(st: PersistentState, vehId?: VehicleId): (GunId | 'none')[] {
  const targetVehId = vehId || st.equippedVehicleId;
  const veh = getVehicleById(targetVehId);
  const count = Math.max(1, veh.weaponSlotsCount);
  const saved = st.vehicleGunSlots?.[veh.id];
  const isActiveVeh = targetVehId === st.equippedVehicleId;
  const allocated: Record<string, number> = {};
  if (isActiveVeh) {
    if (st.equippedGunId && st.equippedGunId !== 'none') {
      allocated[st.equippedGunId] = (allocated[st.equippedGunId] || 0) + 1;
    }
    if (st.secondaryGunId && st.secondaryGunId !== 'none') {
      allocated[st.secondaryGunId] = (allocated[st.secondaryGunId] || 0) + 1;
    }
    const savedMelee = st.vehicleGunSlots?.['__hero_melee']?.[0];
    if (savedMelee && savedMelee !== 'none' && GUNS.some((g) => g.id === savedMelee && g.isMelee) && st.unlockedGuns?.[savedMelee]) {
      allocated[savedMelee] = (allocated[savedMelee] || 0) + 1;
    }
  }
  const result: (GunId | 'none')[] = [];
  for (let i = 0; i < count; i++) {
    const candidate = saved?.[i];
    if (!candidate || candidate === 'none') {
      result.push('none');
    } else if (st.unlockedGuns?.[candidate]) {
      const owned = getGunOwnedCount(st, candidate);
      const alreadyUsed = allocated[candidate] || 0;
      if (alreadyUsed < owned) {
        allocated[candidate] = alreadyUsed + 1;
        result.push(candidate);
      } else {
        result.push('none');
      }
    } else {
      result.push('none');
    }
  }
  return result;
}

export type HeroMeleeSelection = 'hero_blade' | GunId;

export function getEquippedMeleeId(st: PersistentState): HeroMeleeSelection {
  const saved = st.vehicleGunSlots?.['__hero_melee']?.[0] as HeroMeleeSelection | undefined;
  if (saved && saved !== 'hero_blade') {
    const gunCfg = GUNS.find((g) => g.id === saved && g.isMelee);
    if (gunCfg && st.unlockedGuns?.[gunCfg.id]) {
      return gunCfg.id;
    }
  }
  return 'hero_blade';
}

export function setEquippedMeleeInVehicleSlots(
  prevSlots: PersistentState['vehicleGunSlots'] | undefined,
  meleeId: HeroMeleeSelection
): PersistentState['vehicleGunSlots'] {
  return {
    ...(prevSlots || {}),
    __hero_melee: [meleeId as GunId],
  };
}

// ============================================================================
// PET SYSTEM (Mini-Vehicle & Flying Pets — Full Hero-Grade Gear & Upgrades)
// ============================================================================

export const PET_MAX_LEVEL = 20;

export const DEFAULT_PET_UPGRADES: PetUpgradeState = {
  level: 1,
  rangeLv: 1,
  speedLv: 1,
  dmgLv: 1,
  hpLv: 1,
  armorLv: 1,
  reflectLv: 0,
};

export const DEFAULT_PET_LOADOUT: PetLoadoutState = {
  equippedGunId: 'none',
  secondaryGunId: 'none',
  equippedShieldId: 'none',
  equippedVehicleId: 'none',
  equippedArmorId: 'none',
  equippedWingId: 'none',
  equippedAttachments: {
    chainsaw: false,
    barbed_wire: false,
    ram_spikes: false,
    tesla_grid: false,
    spinning_scythes: false,
  },
  equippedHeroArmorPieces: {
    helm: false,
    chest: false,
    pauldrons: false,
    gauntlets: false,
    greaves: false,
  },
};

export const PET_FORMATIONS: Array<{
  id: PetFormation;
  name: string;
  shortLabel: string;
  desc: string;
  icon: string;
  color: string;
}> = [
  {
    id: 'orbit',
    name: 'Quay Quanh',
    shortLabel: 'Quay',
    desc: 'Pet xoay đều quanh nhân vật, bao phủ 360° mọi hướng.',
    icon: '🔄',
    color: '#74c0fc',
  },
  {
    id: 'vanguard',
    name: 'Tiên Phong',
    shortLabel: 'Trước',
    desc: 'Pet dẫn đầu phía trước theo hướng ngắm, dọn quái mở đường.',
    icon: '⚔️',
    color: '#ff922b',
  },
  {
    id: 'flank',
    name: 'Hai Bên',
    shortLabel: 'Cánh',
    desc: 'Pet di chuyển sát cánh sườn, hỗ trợ hỏa lực chéo góc.',
    icon: '🪽',
    color: '#63e6be',
  },
  {
    id: 'guard',
    name: 'Hộ Vệ',
    shortLabel: 'Thủ',
    desc: 'Pet bám sát phía sau để chắn đòn & phản sát thương cận chiến.',
    icon: '🛡️',
    color: '#ffd43b',
  },
];

export function getPetFormationMeta(id?: PetFormation | null) {
  return PET_FORMATIONS.find((f) => f.id === id) || PET_FORMATIONS[0];
}

export const GUN_BIOME_AFFINITY: Record<GunId, BiomeId> = {
  pistol_silver: 'forest',
  shotgun_storm: 'desert',
  smg_viper: 'forest',
  flame_blaster: 'inferno',
  plasma_cannon: 'abyss_sanctum',
  railgun_hyper: 'desert',
  gatling_vulcan: 'forest',
  cryo_launcher: 'ice',
  homing_missile: 'desert',
  tesla_coil: 'ocean',
  flamethrower_continuous: 'inferno',
  laser_cannon_super: 'ocean',
  abyss_reaper_cannon: 'abyss_sanctum',
  shock_baton: 'ocean',
  cryo_laser_beam: 'ice',
  void_katana: 'abyss_sanctum',
};

export function getGunBiomeAffinity(gunId: GunId): BiomeId {
  return GUN_BIOME_AFFINITY[gunId] || 'inferno';
}

export const BIOME_ENEMY_TRAIT_META: Record<
  BiomeId,
  { label: string; color: string; auraColor: string; effectDesc: string }
> = {
  inferno: {
    label: 'Hỏa Ngục',
    color: '#ff6b35',
    auraColor: 'rgba(255, 107, 53, 0.35)',
    effectDesc: 'Quái bốc lửa gây bỏng ngắn & vũ khí Hỏa tăng +25% ST',
  },
  ice: {
    label: 'Hàn Băng',
    color: '#74c0fc',
    auraColor: 'rgba(116, 192, 252, 0.35)',
    effectDesc: 'Quái phát sương lạnh làm chậm nhẹ & vũ khí Băng tăng +25% ST',
  },
  ocean: {
    label: 'Lôi Triều',
    color: '#22d3ee',
    auraColor: 'rgba(34, 211, 238, 0.35)',
    effectDesc: 'Quái lướt sóng nhanh & vũ khí Điện/Laser tăng +25% ST',
  },
  desert: {
    label: 'Bão Cát',
    color: '#f59f00',
    auraColor: 'rgba(245, 159, 0, 0.35)',
    effectDesc: 'Quái tăng tốc theo gió cát & vũ khí Tầm Xa tăng +25% ST',
  },
  abyss_sanctum: {
    label: 'Huyết Vực',
    color: '#ff1e3c',
    auraColor: 'rgba(255, 30, 60, 0.38)',
    effectDesc: 'Quái phóng tia huyết lực & vũ khí Hắc Ám tăng +25% ST',
  },
  forest: {
    label: 'Cổ Lâm',
    color: '#51cf66',
    auraColor: 'rgba(81, 207, 102, 0.34)',
    effectDesc: 'Quái tự hồi nhẹ theo thời gian & vũ khí Liên Thanh tăng +25% ST',
  },
};

export const PETS: PetConfig[] = [
  {
    id: 'mini_buggy',
    name: 'Xe Buggy Mini',
    tag: 'XE MINI · CƠ ĐỘNG',
    kind: 'vehicle',
    unlockCostCoins: 18000,
    unlockCostDiamonds: 0,
    baseHp: 420,
    baseDmg: 28,
    baseSpeed: 285,
    baseRange: 290,
    baseArmor: 0.12,
    primaryColor: '#ff922b',
    secondaryColor: '#343a40',
    trimColor: '#ffd43b',
    glowColor: '#ffa94d',
    desc: 'Chiếc xe địa hình mini chạy theo bạn, có thể lắp súng từ kho, khiên, cưa, gai & toàn bộ giáp!',
    activeSkillName: 'Loạt Tên Lửa Mini',
    activeSkillKind: 'rocket_volley',
    activeSkillCooldown: 8.5,
    activeSkillDesc: 'Phóng 8 quả tên lửa mini đuổi mục tiêu gây nổ diện rộng quanh kẻ địch.',
  },
  {
    id: 'mini_tank',
    name: 'Xe Tăng Tí Hon',
    tag: 'XE MINI · HẠNG NẶNG',
    kind: 'vehicle',
    unlockCostCoins: 65000,
    unlockCostDiamonds: 0,
    baseHp: 920,
    baseDmg: 48,
    baseSpeed: 235,
    baseRange: 330,
    baseArmor: 0.28,
    primaryColor: '#495057',
    secondaryColor: '#212529',
    trimColor: '#74c0fc',
    glowColor: '#339af0',
    desc: 'Xe tăng mini siêu trâu với giáp thép dày, càn quét quái bằng cưa/gai & pháo chủ lực!',
    activeSkillName: 'Khiên Pháo Đài',
    activeSkillKind: 'armor_bastion',
    activeSkillCooldown: 11.0,
    activeSkillDesc: 'Kích hoạt khiên năng lượng cho cả Pet & Hero, hồi 20% HP Pet và đẩy lùi quái gần.',
  },
  {
    id: 'abyss_rover',
    name: 'Chiến Xa Vực Thẳm',
    tag: 'XE MINI · TỐI THƯỢNG',
    kind: 'vehicle',
    unlockCostCoins: 240000,
    unlockCostDiamonds: 0,
    baseHp: 1850,
    baseDmg: 95,
    baseSpeed: 310,
    baseRange: 400,
    baseArmor: 0.36,
    primaryColor: '#16070c',
    secondaryColor: '#050204',
    trimColor: '#ff1833',
    glowColor: '#ff1e3c',
    desc: 'Chiến xa bóng tối đen đỏ bọc thép gai, sát thương bạo phát và hồi sinh siêu nhanh!',
    activeSkillName: 'Hố Đen Huyết Vực',
    activeSkillKind: 'abyss_vortex',
    activeSkillCooldown: 12.0,
    activeSkillDesc: 'Tạo hố đen đỏ hút toàn bộ quái gần vào tâm & bùng nổ sát thương vực thẳm.',
  },
  {
    id: 'sky_drone',
    name: 'Drone Bầu Trời',
    tag: 'BAY · TRINH SÁT',
    kind: 'flying',
    unlockCostCoins: 25000,
    unlockCostDiamonds: 0,
    baseHp: 380,
    baseDmg: 34,
    baseSpeed: 335,
    baseRange: 345,
    baseArmor: 0.1,
    primaryColor: '#38bdf8',
    secondaryColor: '#0f172a',
    trimColor: '#e0f2fe',
    glowColor: '#7dd3fc',
    desc: 'Pet bay lơ lửng cực nhanh quanh bạn, tự khóa mục tiêu xa và bắn đạn từ kho súng!',
    activeSkillName: 'Xung Điện Từ EMP',
    activeSkillKind: 'emp_sweep',
    activeSkillCooldown: 9.0,
    activeSkillDesc: 'Bung sóng EMP xóa đạn địch quanh Pet, làm choáng ngắn & giật sét chuỗi quái.',
  },
  {
    id: 'frost_wisp',
    name: 'Tinh Linh Băng Bay',
    tag: 'BAY · BĂNG GIÁ',
    kind: 'flying',
    unlockCostCoins: 85000,
    unlockCostDiamonds: 0,
    baseHp: 740,
    baseDmg: 62,
    baseSpeed: 350,
    baseRange: 385,
    baseArmor: 0.2,
    primaryColor: '#74c0fc',
    secondaryColor: '#1864ab',
    trimColor: '#ffffff',
    glowColor: '#a5d8ff',
    desc: 'Tinh linh bay phát sáng với tầm bắn cực xa, lắp cánh/khiên/gai bay quét sạch quái!',
    activeSkillName: 'Bão Tuyết Băng Giá',
    activeSkillKind: 'frost_nova',
    activeSkillCooldown: 10.5,
    activeSkillDesc: 'Nổ vòng băng rộng đóng băng cứng quái vật trong 2.4s & phóng 10 mảnh băng.',
  },
  {
    id: 'solar_phoenix',
    name: 'Phượng Hoàng Cơ Giáp',
    tag: 'BAY · THẦN THOẠI',
    kind: 'flying',
    unlockCostCoins: 290000,
    unlockCostDiamonds: 0,
    baseHp: 1550,
    baseDmg: 120,
    baseSpeed: 390,
    baseRange: 440,
    baseArmor: 0.3,
    primaryColor: '#f59f00',
    secondaryColor: '#7c1a00',
    trimColor: '#fff3bf',
    glowColor: '#ffd43b',
    desc: 'Chiến cơ Phượng Hoàng thần thoại bay siêu tốc, mang được đủ bộ vũ khí VIP như nhân vật chính!',
    activeSkillName: 'Bùng Nổ Mặt Trời',
    activeSkillKind: 'solar_flare',
    activeSkillCooldown: 11.5,
    activeSkillDesc: 'Tỏa 16 tia lửa thần mặt trời 360°, thiêu đốt quái & buff tăng sát thương cho Pet.',
  },
];

export function getPetById(id?: string | null): PetConfig | null {
  if (!id || id === 'none') return null;
  return PETS.find((p) => p.id === id) || null;
}

export function getPetEvolutionTier(level: number): { tier: number; label: string; color: string } {
  const lv = Math.max(1, Math.min(PET_MAX_LEVEL, Math.floor(level || 1)));
  if (lv >= 20) return { tier: 5, label: 'Tối Thượng', color: '#e879f9' };
  if (lv >= 15) return { tier: 4, label: 'Bậc IV · Thần Thoại', color: '#fbbf24' };
  if (lv >= 10) return { tier: 3, label: 'Bậc III · Tinh Anh', color: '#38bdf8' };
  if (lv >= 5) return { tier: 2, label: 'Bậc II · Chiến Đấu', color: '#51cf66' };
  return { tier: 1, label: 'Bậc I · Đồng Hành', color: '#cbd5e1' };
}

export function getPetUpgradeState(st: PersistentState, petId: PetId): PetUpgradeState {
  const raw = st.petUpgrades?.[petId];
  return {
    level: Math.max(1, Math.min(PET_MAX_LEVEL, Math.floor(raw?.level || 1))),
    rangeLv: Math.max(1, raw?.rangeLv || 1),
    speedLv: Math.max(1, raw?.speedLv || 1),
    dmgLv: Math.max(1, raw?.dmgLv || 1),
    hpLv: Math.max(1, raw?.hpLv || 1),
    armorLv: Math.max(1, raw?.armorLv || 1),
    reflectLv: Math.max(0, raw?.reflectLv || 0),
  };
}

export function getPetLoadoutState(st: PersistentState): PetLoadoutState {
  const raw = st.petLoadout;
  return {
    equippedGunId:
      raw?.equippedGunId && raw.equippedGunId !== 'none' && st.unlockedGuns?.[raw.equippedGunId]
        ? raw.equippedGunId
        : 'none',
    secondaryGunId:
      raw?.secondaryGunId && raw.secondaryGunId !== 'none' && st.unlockedGuns?.[raw.secondaryGunId]
        ? raw.secondaryGunId
        : 'none',
    equippedShieldId:
      raw?.equippedShieldId && raw.equippedShieldId !== 'none' && st.unlockedShields?.[raw.equippedShieldId]
        ? raw.equippedShieldId
        : 'none',
    equippedVehicleId:
      raw?.equippedVehicleId && raw.equippedVehicleId !== 'none' && st.unlockedVehicles?.[raw.equippedVehicleId]
        ? raw.equippedVehicleId
        : 'none',
    equippedArmorId:
      raw?.equippedArmorId && raw.equippedArmorId !== 'none' && st.unlockedArmors?.[raw.equippedArmorId]
        ? raw.equippedArmorId
        : 'none',
    equippedWingId:
      raw?.equippedWingId && raw.equippedWingId !== 'none' && st.unlockedWings?.[raw.equippedWingId]
        ? raw.equippedWingId
        : 'none',
    equippedAttachments: {
      ...DEFAULT_PET_LOADOUT.equippedAttachments,
      ...(raw?.equippedAttachments || {}),
    },
    equippedHeroArmorPieces: {
      ...DEFAULT_PET_LOADOUT.equippedHeroArmorPieces,
      ...(raw?.equippedHeroArmorPieces || {}),
    },
  };
}

export type PetStatKey = Exclude<keyof PetUpgradeState, 'level'>;

export function getPetLevelUpgradeCost(pet: PetConfig, currentLevel: number): { coins: number; darkSteel: number } {
  const lv = Math.max(1, Math.floor(currentLevel || 1));
  const baseCoins = Math.max(2500, Math.round(pet.unlockCostCoins * 0.14));
  const coins = Math.round(baseCoins * Math.pow(1.36, lv - 1));
  const darkSteel = lv >= 5 ? Math.max(1, Math.floor((lv - 3) / 2)) : 0;
  return { coins, darkSteel };
}

export function getPetUpgradeCost(pet: PetConfig, key: PetStatKey, currentLv: number): number {
  const base = Math.max(1200, Math.round(pet.unlockCostCoins * 0.08));
  const mult = key === 'dmgLv' || key === 'hpLv' ? 1.38 : 1.32;
  return Math.round(base * Math.pow(mult, Math.max(0, currentLv)));
}

export function getPetComputedStats(st: PersistentState, petId: PetId) {
  const pet = getPetById(petId) || PETS[0];
  const up = getPetUpgradeState(st, pet.id);
  const lo = getPetLoadoutState(st);
  const petLevel = Math.max(1, Math.min(PET_MAX_LEVEL, Math.floor(up.level || 1)));
  const evo = getPetEvolutionTier(petLevel);
  const lvHpMult = 1 + (petLevel - 1) * 0.12;
  const lvDmgMult = 1 + (petLevel - 1) * 0.1;
  const activeSkillDmgMult = 1 + (petLevel - 1) * 0.08;
  const activeSkillCooldown = Math.max(
    pet.activeSkillCooldown * 0.55,
    Math.round(pet.activeSkillCooldown * (1 - (petLevel - 1) * 0.024) * 10) / 10
  );

  let maxHp = Math.round((pet.baseHp + (up.hpLv - 1) * Math.round(pet.baseHp * 0.24 + 55)) * lvHpMult);
  let dmg = Math.round((pet.baseDmg + (up.dmgLv - 1) * Math.round(pet.baseDmg * 0.2 + 8)) * lvDmgMult);
  let speed = pet.baseSpeed + (up.speedLv - 1) * 18 + (petLevel - 1) * 6;
  let range = pet.baseRange + (up.rangeLv - 1) * 28 + (petLevel - 1) * 8;
  let armorPct = pet.baseArmor + (up.armorLv - 1) * 0.025 + (petLevel - 1) * 0.01;
  let reflectMult = up.reflectLv * 0.2;

  // Equipped Shield
  const shieldCfg = lo.equippedShieldId !== 'none' ? getShieldById(lo.equippedShieldId) : null;
  if (shieldCfg) {
    const shLv = st.shieldLevels?.[shieldCfg.id] || 1;
    const shForge = st.forgedShields?.[shieldCfg.id] || 0;
    maxHp += Math.round((shieldCfg.hpBonus + (shLv - 1) * 35) * (1 + shForge * 0.14));
    armorPct += shieldCfg.armorBonus + shForge * 0.02;
    reflectMult += shieldCfg.reflectDmgMult * 0.7;
  }

  // Equipped Vehicle Chassis
  const vehCfg = lo.equippedVehicleId !== 'none' ? getVehicleById(lo.equippedVehicleId) : null;
  if (vehCfg) {
    const vLv = st.vehicleLevels?.[vehCfg.id] || 1;
    const vForge = st.forgedVehicles?.[vehCfg.id] || 0;
    maxHp += Math.round((vehCfg.hpBonus * 0.55 + (vLv - 1) * 28) * (1 + vForge * 0.14));
    speed += Math.round(vehCfg.speedBonus * 0.45);
    dmg = Math.round(dmg * (0.95 + (vehCfg.dmgMult - 0.85) * 0.65));
    armorPct += (vehCfg.baseArmorPct || 0) * 0.5;
  }

  // Equipped Boss Armor
  const armorCfg = lo.equippedArmorId !== 'none' ? getBossArmorById(lo.equippedArmorId) : null;
  if (armorCfg) {
    maxHp += Math.round(armorCfg.hpBonus * 0.75);
    armorPct += armorCfg.armorBonus * 0.8;
    speed += Math.round(armorCfg.speedBonus * 0.6);
    dmg = Math.round(dmg * (1 + armorCfg.dmgMultBonus * 0.75));
  }

  // Equipped Hero Armor Pieces (5 slots)
  let piecesCount = 0;
  for (const piece of HERO_ARMOR_PIECES) {
    if (st.unlockedHeroArmorPieces?.[piece.slot] && lo.equippedHeroArmorPieces?.[piece.slot]) {
      piecesCount++;
      maxHp += Math.round(piece.hpBonus * 0.85);
      armorPct += piece.armorBonus * 0.85;
      dmg = Math.round(dmg * (1 + piece.dmgPctBonus * 0.8));
      speed += Math.round(piece.speedBonus * 0.7);
    }
  }

  // Equipped Wing
  const wingCfg = lo.equippedWingId !== 'none' ? getWingById(lo.equippedWingId) : null;
  if (wingCfg) {
    maxHp += Math.round(wingCfg.hpBonus * 0.85);
    dmg = Math.round(dmg * (1 + wingCfg.dmgPctBonus * 0.8));
    speed += Math.round(wingCfg.speedBonus * 0.85);
    armorPct += wingCfg.armorBonus * 0.85;
  }

  // Primary & Secondary Guns info
  const primaryGun = lo.equippedGunId !== 'none' ? getGunById(lo.equippedGunId) : null;
  const secondaryGun = lo.secondaryGunId !== 'none' ? getGunById(lo.secondaryGunId) : null;

  // Attachments active list
  const activeAttachments = VEHICLE_ATTACHMENTS.filter(
    (a) => st.unlockedAttachments?.[a.id] && lo.equippedAttachments?.[a.id]
  );

  return {
    pet,
    level: petLevel,
    evolution: evo,
    activeSkillDmgMult,
    activeSkillCooldown,
    upgrades: up,
    loadout: lo,
    maxHp: Math.max(120, Math.round(maxHp)),
    dmg: Math.max(10, Math.round(dmg)),
    speed: Math.min(720, Math.round(speed)),
    range: Math.min(780, Math.round(range)),
    armorPct: Math.min(0.85, Math.max(0, armorPct)),
    reflectMult: Math.min(3.5, Math.max(0, reflectMult)),
    shieldCfg,
    vehCfg,
    armorCfg,
    wingCfg,
    primaryGun,
    secondaryGun,
    activeAttachments,
    piecesCount,
  };
}

// ============================================================================
// REMEMBER LOADOUT PER HERO (Saves Hero + Pet VIP Loadouts when switching)
// ============================================================================

export function snapshotHeroLoadout(st: PersistentState): HeroSavedLoadout {
  const curVehId = st.equippedVehicleId;
  return {
    equippedGunId: st.equippedGunId,
    secondaryGunId: st.secondaryGunId,
    equippedVehicleId: curVehId,
    mountedGunId: st.mountedGunId,
    vehicleAuxGunId: st.vehicleAuxGunId,
    equippedShieldId: st.equippedShieldId,
    equippedArmorId: st.equippedArmorId,
    equippedWingId: st.equippedWingId || 'none',
    equippedAttachments: { ...(st.equippedAttachments || {}) },
    equippedHeroArmorPieces: { ...(st.equippedHeroArmorPieces || {}) },
    equippedVehicleArmorPlates: { ...(st.equippedVehicleArmorPlates || {}) },
    vehicleGunSlots: st.vehicleGunSlots?.[curVehId] ? [...st.vehicleGunSlots[curVehId]] : undefined,
    equippedPetId: st.equippedPetId || 'none',
    petLoadout: {
      ...getPetLoadoutState(st),
      equippedAttachments: { ...(getPetLoadoutState(st).equippedAttachments || {}) },
      equippedHeroArmorPieces: { ...(getPetLoadoutState(st).equippedHeroArmorPieces || {}) },
    },
  };
}

export function syncCurrentHeroLoadout(st: PersistentState): PersistentState {
  if (!st.rememberLoadout) return st;
  const heroId = st.selectedHeroId;
  return {
    ...st,
    heroLoadouts: {
      ...(st.heroLoadouts || {}),
      [heroId]: snapshotHeroLoadout(st),
    },
  };
}

export function switchHeroWithRemember(prev: PersistentState, nextHeroId: HeroId): PersistentState {
  const prevHeroId = prev.selectedHeroId;
  const remember = !!prev.rememberLoadout;
  const nextLoadouts: Record<string, HeroSavedLoadout> = { ...(prev.heroLoadouts || {}) };

  if (remember && prevHeroId !== nextHeroId) {
    nextLoadouts[prevHeroId] = snapshotHeroLoadout(prev);
  }

  const saved = remember ? nextLoadouts[nextHeroId] : undefined;

  const isGunValid = (gid: GunId | 'none' | undefined): gid is GunId => {
    if (!gid || gid === 'none') return false;
    if (!prev.unlockedGuns?.[gid]) return false;
    const cfg = getGunById(gid);
    if (cfg.heroRestricted && cfg.heroRestricted !== nextHeroId) return false;
    return true;
  };

  const isVehValid = (vid: VehicleId | undefined): vid is VehicleId => {
    if (!vid) return false;
    if (!prev.unlockedVehicles?.[vid]) return false;
    const cfg = getVehicleById(vid);
    if (cfg.heroRestricted && cfg.heroRestricted !== nextHeroId) return false;
    return true;
  };

  if (saved) {
    const resolvedGun: GunId | 'none' =
      saved.equippedGunId === 'none'
        ? 'none'
        : isGunValid(saved.equippedGunId)
        ? saved.equippedGunId
        : prev.unlockedGuns?.pistol_silver
        ? 'pistol_silver'
        : 'none';
    const resolvedSecGun: GunId | 'none' = isGunValid(saved.secondaryGunId) ? saved.secondaryGunId : 'none';
    const resolvedVeh: VehicleId = isVehValid(saved.equippedVehicleId) ? saved.equippedVehicleId : 'buggy_scout';
    const resolvedMountedGun: GunId | 'none' =
      saved.mountedGunId === 'none' ? 'none' : isGunValid(saved.mountedGunId) ? saved.mountedGunId : resolvedGun;
    const resolvedShield: ShieldId | 'none' =
      saved.equippedShieldId === 'none'
        ? 'none'
        : prev.unlockedShields?.[saved.equippedShieldId]
        ? saved.equippedShieldId
        : 'none';
    const resolvedArmor: BossArmorId =
      saved.equippedArmorId && saved.equippedArmorId !== 'none' && prev.unlockedArmors?.[saved.equippedArmorId]
        ? saved.equippedArmorId
        : 'none';
    const resolvedAux: VehicleAuxGunId =
      saved.vehicleAuxGunId &&
      saved.vehicleAuxGunId !== 'none' &&
      prev.unlockedVehicleAuxGuns?.[saved.vehicleAuxGunId]
        ? saved.vehicleAuxGunId
        : 'none';
    const resolvedWing =
      saved.equippedWingId && saved.equippedWingId !== 'none' && prev.unlockedWings?.[saved.equippedWingId]
        ? saved.equippedWingId
        : 'none';
    const resolvedPet: PetId | 'none' =
      saved.equippedPetId && saved.equippedPetId !== 'none' && prev.unlockedPets?.[saved.equippedPetId]
        ? saved.equippedPetId
        : 'none';

    const nextVehSlots = { ...(prev.vehicleGunSlots || {}) };
    if (Array.isArray(saved.vehicleGunSlots)) {
      nextVehSlots[resolvedVeh] = [...saved.vehicleGunSlots];
    }

    return {
      ...prev,
      selectedHeroId: nextHeroId,
      equippedGunId: resolvedGun,
      secondaryGunId: resolvedSecGun,
      equippedVehicleId: resolvedVeh,
      mountedGunId: resolvedMountedGun,
      vehicleAuxGunId: resolvedAux,
      equippedShieldId: resolvedShield,
      equippedArmorId: resolvedArmor,
      equippedWingId: resolvedWing,
      equippedAttachments: { ...(saved.equippedAttachments || {}) },
      equippedHeroArmorPieces: { ...(saved.equippedHeroArmorPieces || {}) },
      equippedVehicleArmorPlates: { ...(saved.equippedVehicleArmorPlates || {}) },
      vehicleGunSlots: nextVehSlots,
      equippedPetId: resolvedPet,
      petLoadout: saved.petLoadout
        ? {
            ...DEFAULT_PET_LOADOUT,
            ...saved.petLoadout,
            equippedAttachments: {
              ...DEFAULT_PET_LOADOUT.equippedAttachments,
              ...(saved.petLoadout.equippedAttachments || {}),
            },
            equippedHeroArmorPieces: {
              ...DEFAULT_PET_LOADOUT.equippedHeroArmorPieces,
              ...(saved.petLoadout.equippedHeroArmorPieces || {}),
            },
          }
        : getPetLoadoutState(prev),
      heroLoadouts: nextLoadouts,
    };
  }

  // No saved loadout yet for nextHeroId — sanitize hero-restricted items only
  const curGun = prev.equippedGunId !== 'none' ? getGunById(prev.equippedGunId as GunId) : null;
  const secGun = prev.secondaryGunId && prev.secondaryGunId !== 'none' ? getGunById(prev.secondaryGunId as GunId) : null;
  const curVeh = getVehicleById(prev.equippedVehicleId);
  const resetGun: GunId | 'none' =
    curGun && curGun.heroRestricted && curGun.heroRestricted !== nextHeroId
      ? prev.unlockedGuns?.pistol_silver
        ? 'pistol_silver'
        : 'none'
      : prev.equippedGunId;
  const resetSecGun: GunId | 'none' =
    secGun && secGun.heroRestricted && secGun.heroRestricted !== nextHeroId ? 'none' : prev.secondaryGunId;
  const resetVeh: VehicleId =
    curVeh.heroRestricted && curVeh.heroRestricted !== nextHeroId ? 'buggy_scout' : prev.equippedVehicleId;

  const switched: PersistentState = {
    ...prev,
    selectedHeroId: nextHeroId,
    equippedGunId: resetGun,
    secondaryGunId: resetSecGun,
    mountedGunId: resetGun,
    equippedVehicleId: resetVeh,
    heroLoadouts: nextLoadouts,
  };
  return remember ? syncCurrentHeroLoadout(switched) : switched;
}

export function applyLoadoutPreset(
  prev: PersistentState,
  preset: { heroId: HeroId; biomeId?: BiomeId; loadout: HeroSavedLoadout }
): PersistentState {
  const nextHeroId = preset.heroId;
  const saved = preset.loadout;

  const isGunValid = (gid: GunId | 'none' | undefined): gid is GunId => {
    if (!gid || gid === 'none') return false;
    if (!prev.unlockedGuns?.[gid]) return false;
    const cfg = getGunById(gid);
    if (cfg.heroRestricted && cfg.heroRestricted !== nextHeroId) return false;
    return true;
  };

  const isVehValid = (vid: VehicleId | undefined): vid is VehicleId => {
    if (!vid) return false;
    if (!prev.unlockedVehicles?.[vid]) return false;
    const cfg = getVehicleById(vid);
    if (cfg.heroRestricted && cfg.heroRestricted !== nextHeroId) return false;
    return true;
  };

  const resolvedGun: GunId | 'none' =
    saved.equippedGunId === 'none'
      ? 'none'
      : isGunValid(saved.equippedGunId)
      ? saved.equippedGunId
      : prev.unlockedGuns?.pistol_silver
      ? 'pistol_silver'
      : 'none';
  const resolvedSecGun: GunId | 'none' = isGunValid(saved.secondaryGunId) ? saved.secondaryGunId : 'none';
  const resolvedVeh: VehicleId = isVehValid(saved.equippedVehicleId) ? saved.equippedVehicleId : 'buggy_scout';
  const resolvedMountedGun: GunId | 'none' =
    saved.mountedGunId === 'none' ? 'none' : isGunValid(saved.mountedGunId) ? saved.mountedGunId : resolvedGun;
  const resolvedShield: ShieldId | 'none' =
    saved.equippedShieldId === 'none'
      ? 'none'
      : prev.unlockedShields?.[saved.equippedShieldId]
      ? saved.equippedShieldId
      : 'none';
  const resolvedArmor: BossArmorId =
    saved.equippedArmorId && saved.equippedArmorId !== 'none' && prev.unlockedArmors?.[saved.equippedArmorId]
      ? saved.equippedArmorId
      : 'none';
  const resolvedAux: VehicleAuxGunId =
    saved.vehicleAuxGunId &&
    saved.vehicleAuxGunId !== 'none' &&
    prev.unlockedVehicleAuxGuns?.[saved.vehicleAuxGunId]
      ? saved.vehicleAuxGunId
      : 'none';
  const resolvedWing =
    saved.equippedWingId && saved.equippedWingId !== 'none' && prev.unlockedWings?.[saved.equippedWingId]
      ? saved.equippedWingId
      : 'none';
  const resolvedPet: PetId | 'none' =
    saved.equippedPetId && saved.equippedPetId !== 'none' && prev.unlockedPets?.[saved.equippedPetId]
      ? saved.equippedPetId
      : 'none';

  const nextVehSlots = { ...(prev.vehicleGunSlots || {}) };
  if (Array.isArray(saved.vehicleGunSlots)) {
    nextVehSlots[resolvedVeh] = [...saved.vehicleGunSlots];
  }

  const nextLoadouts: Record<string, HeroSavedLoadout> = { ...(prev.heroLoadouts || {}) };
  if (prev.rememberLoadout && prev.selectedHeroId !== nextHeroId) {
    nextLoadouts[prev.selectedHeroId] = snapshotHeroLoadout(prev);
  }

  return {
    ...prev,
    selectedHeroId: nextHeroId,
    selectedBiomeId: preset.biomeId || prev.selectedBiomeId,
    equippedGunId: resolvedGun,
    secondaryGunId: resolvedSecGun,
    equippedVehicleId: resolvedVeh,
    mountedGunId: resolvedMountedGun,
    vehicleAuxGunId: resolvedAux,
    equippedShieldId: resolvedShield,
    equippedArmorId: resolvedArmor,
    equippedWingId: resolvedWing,
    equippedAttachments: { ...(saved.equippedAttachments || {}) },
    equippedHeroArmorPieces: { ...(saved.equippedHeroArmorPieces || {}) },
    equippedVehicleArmorPlates: { ...(saved.equippedVehicleArmorPlates || {}) },
    vehicleGunSlots: nextVehSlots,
    equippedPetId: resolvedPet,
    petLoadout: saved.petLoadout
      ? {
          ...DEFAULT_PET_LOADOUT,
          ...saved.petLoadout,
          equippedAttachments: {
            ...DEFAULT_PET_LOADOUT.equippedAttachments,
            ...(saved.petLoadout.equippedAttachments || {}),
          },
          equippedHeroArmorPieces: {
            ...DEFAULT_PET_LOADOUT.equippedHeroArmorPieces,
            ...(saved.petLoadout.equippedHeroArmorPieces || {}),
          },
        }
      : getPetLoadoutState(prev),
    heroLoadouts: nextLoadouts,
  };
}




