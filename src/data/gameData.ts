import {
  GunConfig,
  GunId,
  HeroConfig,
  HeroId,
  LevelSkillConfig,
  PersistentState,
  SkillStarTier,
  SkillStarTierMeta,
  VehicleConfig,
  VehicleId,
} from '../types/game';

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
    bonusTitle: 'Hiệu lực chuẩn',
    bonusDesc: '+4% Sát thương cơ bản toàn thân.',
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
    glowShadow: '0 0 16px rgba(32, 201, 151, 0.25)',
    bonusTitle: 'Bonus Tinh Anh 2★',
    bonusDesc: '+18% Uy lực kỹ năng · +5% Hồi chiêu · +2% Chí mạng.',
  },
  3: {
    tier: 3,
    name: '3 SAO · SỬ THI',
    dmgBonusMult: 1.38,
    extraStacks: 0,
    cdrBonus: 0.1,
    critBonus: 0.04,
    aoeMult: 1.18,
    borderColor: '#339af0',
    accentColor: '#74c0fc',
    bgGradient: 'linear-gradient(160deg, #1a2f4b 0%, #141d2b 100%)',
    glowShadow: '0 0 20px rgba(51, 154, 240, 0.35)',
    bonusTitle: 'Bonus Sử Thi 3★',
    bonusDesc: '+38% Uy lực · +18% Phạm vi · Giảm 10% Hồi chiêu · Giật 3 tia sét phụ!',
  },
  4: {
    tier: 4,
    name: '4 SAO · TRUYỀN THUYẾT',
    dmgBonusMult: 1.65,
    extraStacks: 1,
    cdrBonus: 0.14,
    critBonus: 0.07,
    aoeMult: 1.3,
    borderColor: '#ae3ec9',
    accentColor: '#e599f7',
    bgGradient: 'linear-gradient(160deg, #3b1c4a 0%, #1f1329 100%)',
    glowShadow: '0 0 24px rgba(174, 62, 201, 0.45)',
    bonusTitle: 'Bonus Truyền Thuyết 4★',
    bonusDesc: '+65% Uy lực · +2 Cấp kỹ năng · +7% Chí mạng · Nổ sóng chấn động!',
  },
  5: {
    tier: 5,
    name: '5 SAO · THẦN THOẠI',
    dmgBonusMult: 2.1,
    extraStacks: 2,
    cdrBonus: 0.2,
    critBonus: 0.12,
    aoeMult: 1.45,
    borderColor: '#ffd43b',
    accentColor: '#fff3bf',
    bgGradient: 'linear-gradient(155deg, #4f3812 0%, #3a1f28 55%, #22172b 100%)',
    glowShadow: '0 0 30px rgba(255, 212, 59, 0.55)',
    bonusTitle: 'Bonus Thần Thoại 5★ Vượt Trội',
    bonusDesc: '+110% Uy lực tối thượng · +3 Cấp ngay · +12% Chí mạng · Hồi 20% HP & Quét Sạch Đạn Quái!',
  },
};

export const VEHICLES: VehicleConfig[] = [
  {
    id: 'buggy_scout',
    name: 'XE BUGGY ĐỊA HÌNH',
    tag: 'LINH HOẠT',
    badgeColor: '#69db7c',
    unlockCost: 0,
    upgradeBaseCost: 6500,
    speedBonus: 24,
    hpBonus: 30,
    dmgMult: 1.05,
    bodyColor: '#37b24d',
    trimColor: '#ffd43b',
    desc: 'Xe địa hình khung ống siêu nhẹ, đèn pha kép và gắn súng chắc chắn.',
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
    unlockCost: 14000,
    upgradeBaseCost: 9000,
    speedBonus: 48,
    hpBonus: 50,
    dmgMult: 1.18,
    bodyColor: '#e8590c',
    trimColor: '#ffe066',
    desc: 'Động cơ V8 hút gió nhô cao, lướt nhanh và tăng sát thương súng gắn trên xe.',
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
    unlockCost: 22000,
    upgradeBaseCost: 11500,
    speedBonus: 72,
    hpBonus: 70,
    dmgMult: 1.34,
    bodyColor: '#1c7ed6',
    trimColor: '#99e9f2',
    desc: 'Khung gầm khí động học phát sáng neon, tăng tốc vượt trội & nâng tầm súng.',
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
    unlockCost: 30000,
    upgradeBaseCost: 14000,
    speedBonus: 36,
    hpBonus: 145,
    dmgMult: 1.54,
    bodyColor: '#5c665d',
    trimColor: '#ffd43b',
    desc: 'Cỗ xe bọc thép siêu trâu bò với bánh xích hạng nặng và tháp giáp vàng.',
    specialSkill: {
      name: 'Pháo Đài Bất Tử',
      keyLabel: 'SPACE',
      cooldownSec: 11.0,
      badgeColor: '#ffd43b',
      summary: 'Bật khiên vàng bất tử trong 3.5s đồng thời khai hỏa 12 quả pháo cối nổ tung tứ phía.',
    },
  },
  // ===== 5 XE MỚI =====
  {
    id: 'phantom_hover',
    name: 'PHI THUYỀN BÓNG MA',
    tag: 'XE MỚI · HƯ KHÔNG',
    badgeColor: '#cc5de8',
    unlockCost: 26000,
    upgradeBaseCost: 12000,
    speedBonus: 80,
    hpBonus: 85,
    dmgMult: 1.4,
    bodyColor: '#6741d9',
    trimColor: '#e599f7',
    isNew: true,
    desc: 'Phi thuyền phản lực từ trường bay là mặt đất, cơ động tuyệt đối & điều khiển hư không.',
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
    unlockCost: 29000,
    upgradeBaseCost: 13000,
    speedBonus: 54,
    hpBonus: 125,
    dmgMult: 1.48,
    bodyColor: '#c92a2a',
    trimColor: '#ffa94d',
    isNew: true,
    desc: 'Chiến xa gắn mũi khoan hợp kim dung nham phá vỡ mặt đất, chuyên trị đội hình dày đặc.',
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
    unlockCost: 33000,
    upgradeBaseCost: 14500,
    speedBonus: 60,
    hpBonus: 135,
    dmgMult: 1.52,
    bodyColor: '#1971c2',
    trimColor: '#a5f3fc',
    isNew: true,
    desc: 'Xe trượt tuyết bọc tinh thể băng vĩnh cửu, tỏa hàn khí làm chậm kẻ địch.',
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
    unlockCost: 38000,
    upgradeBaseCost: 16000,
    speedBonus: 68,
    hpBonus: 140,
    dmgMult: 1.65,
    bodyColor: '#2b3035',
    trimColor: '#ffd43b',
    isNew: true,
    desc: 'Chiến giáp cơ khí tích hợp cuộn cao áp Tesla, khuếch đại hỏa lực sấm sét cực mạnh.',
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
    unlockCost: 45000,
    upgradeBaseCost: 18500,
    speedBonus: 78,
    hpBonus: 180,
    dmgMult: 1.8,
    bodyColor: '#b83227',
    trimColor: '#ffd43b',
    isNew: true,
    desc: 'Chiến xa đầu rồng vàng tối thượng với đôi cánh hỏa long rực cháy uy nghi.',
    specialSkill: {
      name: 'Hỏa Long Cuồng Nộ',
      keyLabel: 'SPACE',
      cooldownSec: 10.5,
      badgeColor: '#fcc419',
      summary: 'Bật Long Thuẫn 3.0s, phun 16 quả cầu Hỏa Long xoay tròn quanh xe thiêu rụi toàn bộ chiến trường!',
    },
  },
];

export const GUNS: GunConfig[] = [
  {
    id: 'pistol_silver',
    name: 'SÚNG LỤC BẠC',
    tag: 'CÂN BẰNG',
    badgeColor: '#dee2e6',
    unlockCost: 0,
    upgradeBaseCost: 600,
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
    unlockCost: 1200,
    upgradeBaseCost: 850,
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
    unlockCost: 1800,
    upgradeBaseCost: 950,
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
    unlockCost: 2400,
    upgradeBaseCost: 1100,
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
    unlockCost: 3200,
    upgradeBaseCost: 1350,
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
  // ===== 5 SÚNG MỚI =====
  {
    id: 'railgun_hyper',
    name: 'ĐIỆN TỪ RAILGUN',
    tag: 'SÚNG MỚI · XUYÊN TÂM',
    badgeColor: '#3bc9db',
    unlockCost: 2600,
    upgradeBaseCost: 1200,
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
    unlockCost: 2900,
    upgradeBaseCost: 1300,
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
    unlockCost: 3300,
    upgradeBaseCost: 1450,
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
    unlockCost: 3700,
    upgradeBaseCost: 1600,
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
    unlockCost: 4200,
    upgradeBaseCost: 1750,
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
    unlockCost: 46000,
    upgradeBaseCost: 19000,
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
    unlockCost: 55000,
    upgradeBaseCost: 22000,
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
];

export const HEROES: HeroConfig[] = [
  {
    id: 'warrior',
    name: 'WARRIOR',
    title: 'Chiến Binh Giáp Thép',
    stars: 0,
    unlockCost: 0,
    upgradeCost: 1000,
    maxHp: 145,
    speed: 178,
    baseDmg: 22,
    critChance: 0.12,
    weapon: 'Kiếm Xoay Thép',
    bonusText: '+25% SÁT THƯƠNG CẬN CHIẾN\n+20 MÁU MỖI SAO',
    desc: 'Chiến binh giáp nặng, chém quét tầm gần và chịu đòn bền bỉ.',
    specialSkill: {
      name: 'Cuồng Nộ Trảm',
      keyLabel: 'Q',
      cooldownSec: 9.0,
      badgeColor: '#ff6b6b',
      summary: 'Tạo lốc xoáy đại kiếm quay liên tục quanh xe trong 2.4s, chém tan mọi quái áp sát và hồi 12% HP.',
    },
    palette: { helmet: '#8d9296', visor: '#c7a47c', tunic: '#6f7375', cape: '#b83227', skin: '#e8be96' },
  },
  {
    id: 'ranger',
    name: 'RANGER',
    title: 'Thiện Xạ Rừng Sâu',
    stars: 0,
    unlockCost: 1500,
    upgradeCost: 1200,
    maxHp: 110,
    speed: 215,
    baseDmg: 20,
    critChance: 0.22,
    weapon: 'Cung Tiễn Xuyên Phá',
    bonusText: '+18% TỐC ĐỘ DI CHUYỂN\n+12% TỶ LỆ CHÍ MẠNG',
    desc: 'Thiện xạ nhanh nhẹn, bắn mũi tên xuyên nhiều mục tiêu trên đường.',
    specialSkill: {
      name: 'Bão Tên Xuyên Phá',
      keyLabel: 'Q',
      cooldownSec: 8.5,
      badgeColor: '#69db7c',
      summary: 'Phóng 18 mũi tên ngọc lục bảo tỏa quạt cực nhanh, xuyên thủng hàng dài quái vật và chí mạng cao.',
    },
    palette: { helmet: '#2f9e44', visor: '#e8be96', tunic: '#37b24d', cape: '#f8f9fa', skin: '#e8be96' },
  },
  {
    id: 'thief',
    name: 'THIEF',
    title: 'Sát Thủ Bóng Đêm',
    stars: 0,
    unlockCost: 2000,
    upgradeCost: 1400,
    maxHp: 100,
    speed: 232,
    baseDmg: 19,
    critChance: 0.30,
    weapon: 'Phi Tiêu Bóng Đêm',
    bonusText: '+25% TỶ LỆ CHÍ MẠNG\n+25% TỐC ĐỘ NHẶT EXP',
    desc: 'Sát thủ tốc độ cao, phóng phi tiêu liên hoàn và gom kinh nghiệm nhanh.',
    specialSkill: {
      name: 'Vũ Điệu Ám Ảnh',
      keyLabel: 'Q',
      cooldownSec: 7.5,
      badgeColor: '#da77f2',
      summary: 'Bung 16 phi tiêu bóng đêm chí mạng 100% tỏa 360° kèm sóng tàng hình miễn sát thương 1.2s.',
    },
    palette: { helmet: '#6c757d', visor: '#ffd43b', tunic: '#495057', cape: '#212529', skin: '#e8be96' },
  },
  {
    id: 'wizard',
    name: 'WIZARD',
    title: 'Đại Pháp Sư Cổ Đại',
    stars: 0,
    unlockCost: 0,
    upgradeCost: 1000,
    maxHp: 95,
    speed: 185,
    baseDmg: 24,
    critChance: 0.15,
    weapon: 'Cầu Lửa Ma Thuật',
    bonusText: '+50% DAMAGE EVERY LEVEL\n+50% EXP GAIN',
    desc: 'Pháp sư cổ đại, cầu lửa nổ lan rộng và thăng cấp cực nhanh.',
    specialSkill: {
      name: 'Thiên Thạch Cổ Đại',
      keyLabel: 'Q',
      cooldownSec: 9.5,
      badgeColor: '#9775fa',
      summary: 'Triệu hồi 5 thiên thạch tím giáng xuống bầy quái đông nhất, gây nổ diện rộng & giật sét chuỗi.',
    },
    palette: { helmet: '#6741d9', visor: '#e9ecef', tunic: '#5f3dc4', cape: '#868e96', skin: '#e8be96' },
  },
  {
    id: 'paladin',
    name: 'PALADIN',
    title: 'Thánh Hiệp Sĩ Hoàng Kim',
    stars: 0,
    unlockCost: 3000,
    upgradeCost: 1800,
    maxHp: 175,
    speed: 172,
    baseDmg: 21,
    critChance: 0.14,
    weapon: 'Búa Thánh Quang',
    bonusText: '+35 MÁU TỐI ĐA MỖI SAO\nHỒI MÁU KHI LÊN CẤP',
    desc: 'Hiệp sĩ thánh chiến hoàng kim, càn quét bầy quái với Búa Thánh.',
    specialSkill: {
      name: 'Thánh Quang Phán Quyết',
      keyLabel: 'Q',
      cooldownSec: 10.5,
      badgeColor: '#ffd43b',
      summary: 'Thanh tẩy toàn bộ đạn quái trên màn hình, tạo vùng Thánh Quang nổ lan & hồi ngay 28% HP tối đa.',
    },
    palette: { helmet: '#e6b84c', visor: '#e8be96', tunic: '#d99b26', cape: '#c92a2a', skin: '#e8be96' },
  },
  {
    id: 'celestial_god',
    name: 'CELESTIAL GOD',
    title: 'Thần Vương Thánh Quang',
    stars: 0,
    unlockCost: 75000,
    upgradeCost: 20000,
    maxHp: 260,
    speed: 198,
    baseDmg: 38,
    critChance: 0.25,
    weapon: 'Thiên Giới Kiếm Trận',
    bonusText: '+60% SÁT THƯƠNG TỐI THƯỢNG\n+60 MÁU TỐI ĐA MỖI SAO',
    desc: 'Vị thần tối cao từ thiên giới, mạnh mẽ vượt trội hoàn toàn so với Paladin và sở hữu kiếm trận thánh quang.',
    specialSkill: {
      name: 'Thần Trừng Thiên Khung',
      keyLabel: 'Q',
      cooldownSec: 11.5,
      badgeColor: '#ffd43b',
      summary: 'Giáng Thiên Giới Kiếm Trận hủy diệt toàn bộ kẻ địch trên màn hình, tạo khiên bất tử 4.8s & hồi 55% HP.',
    },
    palette: { helmet: '#ffd43b', visor: '#ffffff', tunic: '#f59f00', cape: '#ffffff', skin: '#e8be96' },
  },
];

export const HERO_DEFAULT_WEAPONS: Record<
  HeroId,
  { name: string; color: string; desc: string; autoSummary: string }
> = {
  warrior: {
    name: 'Kiếm Xoay Thép',
    color: '#ff8787',
    desc: 'Vũ khí mặc định tự động quay Đại Kiếm thép quanh xe & phóng kiếm khí chém tan quái áp sát. Lên cấp tăng số kiếm, kích thước & sát thương!',
    autoSummary: 'Tự quay Đại Kiếm quanh xe & quét kiếm khí liên tục; nâng cấp khi lên Level!',
  },
  ranger: {
    name: 'Cung Tiễn Xuyên Phá',
    color: '#69db7c',
    desc: 'Vũ khí mặc định tự động bắn chùm Cung Tiễn lục bảo xuyên thủng hàng dài quái. Lên cấp tăng số mũi tên, độ xuyên & tốc độ bắn!',
    autoSummary: 'Tự động bắn loạt Cung Tiễn xuyên thấu mục tiêu; nâng cấp khi lên Level!',
  },
  thief: {
    name: 'Phi Tiêu Bóng Đêm',
    color: '#da77f2',
    desc: 'Vũ khí mặc định tự động ném Phi Tiêu Bóng Đêm tốc độ cao chí mạng liên hoàn. Lên cấp tăng số phi tiêu, xuyên phá & sát thương!',
    autoSummary: 'Tự động phóng chùm Phi Tiêu chí mạng liên tục; nâng cấp khi lên Level!',
  },
  wizard: {
    name: 'Cầu Lửa Ma Thuật',
    color: '#ff922b',
    desc: 'Vũ khí mặc định tự động phóng Cầu Lửa Ma Thuật nổ lan diện rộng & đốt cháy mặt đất. Lên cấp tăng số cầu lửa, bán kính nổ & uy lực!',
    autoSummary: 'Tự động phóng Cầu Lửa nổ lan thiêu đốt quái; nâng cấp khi lên Level!',
  },
  paladin: {
    name: 'Búa Thánh Quang',
    color: '#ffd43b',
    desc: 'Vũ khí mặc định tự động ném Búa Thánh Hoàng Kim xoay tròn gây nổ Thánh Quang & đẩy lùi quái. Lên cấp tăng số búa, AOE & sát thương!',
    autoSummary: 'Tự động ném Búa Thánh Quang gây nổ lan & đẩy lùi; nâng cấp khi lên Level!',
  },
  celestial_god: {
    name: 'Thiên Giới Kiếm Trận',
    color: '#ffd43b',
    desc: 'Vũ khí mặc định tự động phóng các Thanh Kiếm Thánh Quang xoay tròn và chém xuyên thủng mọi mục tiêu.',
    autoSummary: 'Tự động phóng Kiếm Thánh Quang quét sạch quái; nâng cấp khi lên Level!',
  },
};

export const SKILL_POOL: LevelSkillConfig[] = [
  // Vũ khí mặc định của từng tướng (tự đánh từ Lv.1 và có thể nâng cấp khi lên cấp!)
  {
    id: 'hero_default_weapon',
    name: 'Vũ Khí Mặc Định',
    tag: 'VŨ KHÍ GỐC',
    color: '#ffd43b',
    desc: 'Tự động kích hoạt tấn công không cần thao tác! Nâng cấp để tăng số lượng đòn đánh, tốc độ & sát thương bùng nổ.',
    maxStacks: 6,
  },
  // Kỹ năng mới: Triệu hồi bức tường gai từ dưới đất lên liên tục!
  {
    id: 'earth_spike_wall',
    name: 'Tường Gai Địa Ngục',
    tag: 'TRIỆU HỒI GAI',
    color: '#ff922b',
    desc: 'Liên tục triệu hồi hàng Tường Gai nhọn trồi lên từ mặt đất gây sát thương lớn, hất văng & chặn quái.',
    maxStacks: 6,
  },
  // Kỹ năng mới: Chùm Laser Siêu Quang (Tối đa 10 tia, mỗi tia 10 viên đạn laser liên thanh)
  {
    id: 'laser_stream_salvo',
    name: 'Chùm Laser Siêu Quang',
    tag: 'SIÊU LASER',
    color: '#00f0ff',
    desc: 'Bắn chùm tia đạn laser siêu tốc bay thẳng theo hướng ngắm! Càng lên cấp càng thêm nhiều tia (tối đa 10 tia), mỗi tia phóng liên thanh 10 viên đạn laser xuyên phá cực mạnh!',
    maxStacks: 10,
  },
  // Kỹ năng mới: Vòng Đại Chùy Chiến Thần xoay quanh xe bảo vệ và đập nát quái
  {
    id: 'orbital_hammer_shield',
    name: 'Vòng Chùy Chiến Thần',
    tag: 'ĐẠI CHÙY XOAY',
    color: '#ffa94d',
    desc: 'Triệu hồi các Đại Chùy Hoàng Kim xoay vòng quanh xe với tốc độ cao, đập nát bầy quái áp sát và phá hủy mọi đạn địch!',
    maxStacks: 6,
  },
  // Kỹ năng mới: Vòng Khiên Lửa Thiêu Rụi mọi quái bước vào
  {
    id: 'flame_shield_barrier',
    name: 'Vòng Khiên Lửa Thiêu Rụi',
    tag: 'KHIÊN LỬA',
    color: '#ff6b6b',
    desc: 'Dựng kết giới lửa rực cháy quanh xe, bất kỳ quái vật nào bước vào phạm vi lập tức bị thiêu rụi và nổ tung!',
    maxStacks: 6,
  },
  // Kỹ năng mới: Triệu hồi Thần Long Lửa bay quanh phun bão lửa và thả cầu lửa dung nham
  {
    id: 'summon_fire_dragon',
    name: 'Triệu Hồi Hỏa Long Thần',
    tag: 'HỎA LONG',
    color: '#ff4d4f',
    desc: 'Triệu hồi Hỏa Long Thần bay lượn hộ tống xe, liên tục phun luồng bão lửa thiêu rụi bầy quái và thả cầu dung nham phát nổ!',
    maxStacks: 5,
  },
  // 13 Kỹ năng chung
  { id: 'fireball', name: 'Cầu Lửa Hủy Diệt', tag: 'TẤN CÔNG', color: '#ff922b', desc: 'Đạn chính phát nổ diện rộng gây sát thương lan.', maxStacks: 5 },
  { id: 'orbit_blade', name: 'Lưỡi Kiếm Xoay', tag: 'PHÒNG THỦ', color: '#74c0fc', desc: 'Tạo thêm lưỡi kiếm xoay quanh xe chém quái áp sát.', maxStacks: 5 },
  { id: 'chain_bolt', name: 'Sét Giật Chuỗi', tag: 'SẤM SÉT', color: '#ffe066', desc: 'Phóng tia sét giật liên hoàn vào nhiều quái gần nhau.', maxStacks: 5 },
  { id: 'rapid_volley', name: 'Bắn Hình Tròn', tag: 'VÒNG TRÒN', color: '#69db7c', desc: 'Tăng tốc bắn và tỏa đạn vòng tròn quanh xe.', maxStacks: 5 },
  { id: 'vital_heal', name: 'Giáp Hồn & Hồi Máu', tag: 'SINH TỒN', color: '#51cf66', desc: 'Tăng +35 Máu tối đa và hồi ngay 45% HP hiện tại.', maxStacks: 6 },
  { id: 'magnet_exp', name: 'Nam Châm Hút EXP', tag: 'THĂNG CẤP', color: '#38d9a9', desc: 'Tăng tầm hút hạt kinh nghiệm và +20% EXP nhận được.', maxStacks: 5 },
  { id: 'dash_nova', name: 'Lướt Sấm Sét [E]', tag: 'KỸ NĂNG E', color: '#74c0fc', desc: 'Giảm hồi chiêu Lướt [E] và phóng tia sét khi lướt.', maxStacks: 5 },
  { id: 'twin_nova', name: 'Bão Đạn Chùm', tag: 'CHÙM ĐẠN', color: '#da77f2', desc: 'Tăng thêm đạn tỏa xung quanh và tăng sát thương.', maxStacks: 5 },
  { id: 'hammer_throw', name: 'Ném Chùy Sấm', tag: 'NÉM CHÙY', color: '#ffa94d', desc: 'Ném chùy xoay nặng nề gây sát thương lan và hất lùi.', maxStacks: 5 },
  { id: 'kunai_volley', name: 'Ném Phi Tiêu', tag: 'PHI TIÊU', color: '#63e6be', desc: 'Phóng loạt phi tiêu sắc bén tốc độ cao xuyên nhiều quái.', maxStacks: 5 },
  { id: 'bow_arrow', name: 'Bắn Cung Xuyên', tag: 'BẮN CUNG', color: '#a9e34b', desc: 'Bắn mũi tên năng lượng tầm xa xuyên thủng hàng quái.', maxStacks: 5 },
  { id: 'bomb_toss', name: 'Ném Bom Nổ', tag: 'NÉM BOM', color: '#ff6b6b', desc: 'Ném bom hẹn giờ phát nổ diện rộng thiêu rụi bầy quái.', maxStacks: 5 },
  { id: 'cute_chick', name: 'Gà Con Quạt Bay', tag: 'GÀ CUTE', color: '#ffdeeb', desc: 'Triệu hồi gà con siêu cute vỗ cánh quạt bay quái vật!', maxStacks: 5 },

  // ===== 20 KỸ NĂNG ĐỘC QUYỀN CHO TỪNG NHÂN VẬT =====
  {
    id: 'war_earthshaker',
    name: 'Chấn Địa Phá',
    tag: 'WARRIOR',
    color: '#ff6b6b',
    desc: 'Mỗi 2.8s dậm đất tạo sóng xung kích đỏ gây sát thương lớn và đẩy văng quái.',
    maxStacks: 5,
    heroExclusive: 'warrior',
  },
  {
    id: 'war_bloodthirst',
    name: 'Huyết Chiến Cuồng Nộ',
    tag: 'WARRIOR',
    color: '#fa5252',
    desc: 'Hạ quái hồi +3 HP mỗi tầng và tăng +15% sát thương khi máu dưới 70%.',
    maxStacks: 5,
    heroExclusive: 'warrior',
  },
  {
    id: 'war_iron_spikes',
    name: 'Giáp Gai Phản Kích',
    tag: 'WARRIOR',
    color: '#adb5bd',
    desc: 'Tăng +25 Máu tối đa và phóng 8 mảnh gai thép tỏa tròn mỗi khi chịu đòn hoặc lướt.',
    maxStacks: 5,
    heroExclusive: 'warrior',
  },
  {
    id: 'war_titan_cleave',
    name: 'Kiếm Khí Xung Thiên',
    tag: 'WARRIOR',
    color: '#ff922b',
    desc: 'Định kỳ chém vệt kiếm khí khổng lồ xuyên thủng hàng dài quái phía trước.',
    maxStacks: 5,
    heroExclusive: 'warrior',
  },
  {
    id: 'rng_split_arrow',
    name: 'Tiễn Phân Tán',
    tag: 'RANGER',
    color: '#69db7c',
    desc: 'Đạn bắn trúng quái sẽ tách thêm 2 mũi tên phụ bật sang các mục tiêu lân cận.',
    maxStacks: 5,
    heroExclusive: 'ranger',
  },
  {
    id: 'rng_frost_trap',
    name: 'Bẫy Băng Rừng Sâu',
    tag: 'RANGER',
    color: '#74c0fc',
    desc: 'Định kỳ đặt bẫy băng trên mặt đường; quái giẫm phải bị nổ đóng băng 1.8s.',
    maxStacks: 5,
    heroExclusive: 'ranger',
  },
  {
    id: 'rng_hawk_companion',
    name: 'Chim Ưng Săn Mồi',
    tag: 'RANGER',
    color: '#ffe066',
    desc: 'Triệu hồi Chim Ưng bay lượn tự động lao xuống cắn xé chí mạng quái tầm xa.',
    maxStacks: 5,
    heroExclusive: 'ranger',
  },
  {
    id: 'rng_tailwind',
    name: 'Phong Hành Tốc Độ',
    tag: 'RANGER',
    color: '#a9e34b',
    desc: 'Tăng +12% tốc chạy, +8% chí mạng và thổi luồng gió đẩy lùi quái phía trước.',
    maxStacks: 5,
    heroExclusive: 'ranger',
  },
  {
    id: 'thf_poison_mist',
    name: 'Sương Độc Bóng Đêm',
    tag: 'THIEF',
    color: '#38d9a9',
    desc: 'Để lại các đám sương độc khi di chuyển làm chậm & rút máu quái liên tục.',
    maxStacks: 5,
    heroExclusive: 'thief',
  },
  {
    id: 'thf_shadow_clone',
    name: 'Phân Thân Bóng Ảnh',
    tag: 'THIEF',
    color: '#da77f2',
    desc: 'Tạo phân thân bóng tối chạy quanh xe tự động ném phi tiêu chí mạng.',
    maxStacks: 5,
    heroExclusive: 'thief',
  },
  {
    id: 'thf_execute_mark',
    name: 'Ám Sát Kết Liễu',
    tag: 'THIEF',
    color: '#ff8787',
    desc: 'Gây x2 sát thương lên quái dưới 38% HP và nhận thêm +2 Xu mỗi lần kết liễu.',
    maxStacks: 5,
    heroExclusive: 'thief',
  },
  {
    id: 'thf_smoke_bomb',
    name: 'Bom Khói Chớp Nhoáng',
    tag: 'THIEF',
    color: '#b197fc',
    desc: 'Mỗi 3.2s tung bom khói làm choáng quái gần và giảm 10% hồi chiêu [E] & [Q].',
    maxStacks: 5,
    heroExclusive: 'thief',
  },
  {
    id: 'wiz_arcane_orb',
    name: 'Cầu Ma Thuật Xoáy',
    tag: 'WIZARD',
    color: '#9775fa',
    desc: 'Tạo các quả cầu tím bay vòng rộng quanh xe gây sát thương phép xuyên thấu.',
    maxStacks: 5,
    heroExclusive: 'wizard',
  },
  {
    id: 'wiz_frost_nova',
    name: 'Bão Tuyết Đóng Băng',
    tag: 'WIZARD',
    color: '#66d9e8',
    desc: 'Mỗi 4s tung vòng sóng băng đóng băng toàn bộ quái xung quanh trong 1.6s.',
    maxStacks: 5,
    heroExclusive: 'wizard',
  },
  {
    id: 'wiz_laser_beam',
    name: 'Tia Hủy Diệt Cổ Đại',
    tag: 'WIZARD',
    color: '#e599f7',
    desc: 'Định kỳ bắn chùm tia laser ma thuật xuyên thẳng toàn bộ kẻ địch trên đường.',
    maxStacks: 5,
    heroExclusive: 'wizard',
  },
  {
    id: 'wiz_mana_surge',
    name: 'Triều Cường Ma Lực',
    tag: 'WIZARD',
    color: '#748ffc',
    desc: 'Tăng +18% EXP nhận được, +16% sát thương phép và hồi nhanh Tuyệt Chiêu [Q].',
    maxStacks: 5,
    heroExclusive: 'wizard',
  },
  {
    id: 'pal_consecration',
    name: 'Thánh Địa Thiêng Liêng',
    tag: 'PALADIN',
    color: '#ffd43b',
    desc: 'Tạo vùng Thánh Quang vàng rực quanh xe liên tục thiêu đốt mọi quái áp sát.',
    maxStacks: 5,
    heroExclusive: 'paladin',
  },
  {
    id: 'pal_guardian_angel',
    name: 'Khiên Thiên Thần',
    tag: 'PALADIN',
    color: '#fff3bf',
    desc: 'Triệu hồi Khiên Thánh xoay quanh xe tự động tiêu hủy đạn quái & đẩy lùi địch.',
    maxStacks: 5,
    heroExclusive: 'paladin',
  },
  {
    id: 'pal_smite_pillar',
    name: 'Cột Sáng Trừng Phạt',
    tag: 'PALADIN',
    color: '#fcc419',
    desc: 'Giáng cột sáng từ trời xuống thẳng đầu Boss hoặc quái mạnh nhất gần xe.',
    maxStacks: 5,
    heroExclusive: 'paladin',
  },
  {
    id: 'pal_divine_grace',
    name: 'Ân Sủng Thánh Chiến',
    tag: 'PALADIN',
    color: '#8ce99a',
    desc: 'Hồi 2.5 HP/giây mỗi tầng, tăng +25 Máu tối đa và +14% sát thương khi HP > 50%.',
    maxStacks: 5,
    heroExclusive: 'paladin',
  },
  {
    id: 'spread_shot_barrage',
    name: 'Spread Laser Barrage',
    tag: 'SPREAD BARRAGE',
    color: '#00f0ff',
    desc: 'Fires a massive fan of spread laser bullet streams in all directions simultaneously, increasing bullet count with every level!',
    maxStacks: 8,
  },
];

export const DEFAULT_PERSISTENT_STATE: PersistentState = {
  coins: 0,
  bestTimeSec: 0,
  bestKills: 0,
  selectedHeroId: 'warrior',
  equippedGunId: 'pistol_silver',
  equippedVehicleId: 'buggy_scout',
  mountedGunId: 'pistol_silver',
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
  },
  unlockedHeroes: {
    warrior: true,
    ranger: false,
    thief: false,
    wizard: false,
    paladin: false,
    celestial_god: false,
  },
  heroStars: {
    warrior: 0,
    ranger: 0,
    thief: 0,
    wizard: 0,
    paladin: 0,
    celestial_god: 0,
  },
  soundEnabled: true,
};

const STORAGE_KEY = 'lands_of_blight_save_v2';
const WARRIOR_FIX_KEY = 'lands_of_blight_warrior_fix_v1';

export function loadPersistentState(): PersistentState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(WARRIOR_FIX_KEY, '1');
      return structuredClone(DEFAULT_PERSISTENT_STATE);
    }
    const parsedRaw = JSON.parse(raw);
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
      bestTimeSec: typeof parsed.bestTimeSec === 'number' && Number.isFinite(parsed.bestTimeSec) ? Math.max(0, parsed.bestTimeSec) : 0,
      bestKills: typeof parsed.bestKills === 'number' && Number.isFinite(parsed.bestKills) ? Math.max(0, parsed.bestKills) : 0,
      selectedHeroId: getHeroById((parsed.selectedHeroId || 'wizard') as HeroId).id,
      equippedGunId: getGunById((parsed.equippedGunId || 'pistol_silver') as GunId).id,
      equippedVehicleId: getVehicleById((parsed.equippedVehicleId || 'buggy_scout') as VehicleId).id,
      mountedGunId: getGunById((parsed.mountedGunId || parsed.equippedGunId || 'pistol_silver') as GunId).id,
      unlockedGuns: { ...DEFAULT_PERSISTENT_STATE.unlockedGuns, ...objOrEmpty(parsed.unlockedGuns) },
      gunLevels: { ...DEFAULT_PERSISTENT_STATE.gunLevels, ...objOrEmpty(parsed.gunLevels) },
      gunStars: { ...DEFAULT_PERSISTENT_STATE.gunStars, ...objOrEmpty(parsed.gunStars) },
      unlockedVehicles: { ...DEFAULT_PERSISTENT_STATE.unlockedVehicles, ...objOrEmpty(parsed.unlockedVehicles) },
      vehicleLevels: { ...DEFAULT_PERSISTENT_STATE.vehicleLevels, ...objOrEmpty(parsed.vehicleLevels) },
      vehicleStars: { ...DEFAULT_PERSISTENT_STATE.vehicleStars, ...objOrEmpty(parsed.vehicleStars) },
      unlockedHeroes: { ...DEFAULT_PERSISTENT_STATE.unlockedHeroes, ...objOrEmpty(parsed.unlockedHeroes) },
      heroStars: { ...DEFAULT_PERSISTENT_STATE.heroStars, ...objOrEmpty(parsed.heroStars) },
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
    };

    if (!localStorage.getItem(WARRIOR_FIX_KEY)) {
      if (merged.heroStars.warrior === 5) {
        merged.heroStars.warrior = 0;
        savePersistentState(merged);
      }
      localStorage.setItem(WARRIOR_FIX_KEY, '1');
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
  return HEROES.find((h) => h.id === id) || HEROES[3];
}

export function getVehicleById(id: VehicleId): VehicleConfig {
  return VEHICLES.find((v) => v.id === id) || VEHICLES[0];
}

export function getGunById(id: GunId): GunConfig {
  return GUNS.find((g) => g.id === id) || GUNS[0];
}

export function getSkillForHero(skill: LevelSkillConfig, heroId: HeroId): LevelSkillConfig {
  if (skill.id !== 'hero_default_weapon') return skill;
  const def = HERO_DEFAULT_WEAPONS[heroId] || HERO_DEFAULT_WEAPONS.wizard;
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
  return Math.round(veh.upgradeBaseCost * Math.pow(1.42, level - 1));
}

export function getGunUpgradeCost(gun: GunConfig, level: number): number {
  return Math.round(gun.upgradeBaseCost * Math.pow(1.42, level - 1));
}

export function getVehicleStarCost(veh: VehicleConfig, currentStars: number): number {
  const mults = [0.95, 1.7, 2.75];
  return Math.round(veh.upgradeBaseCost * (mults[currentStars] || 2.75));
}

export function getGunStarCost(gun: GunConfig, currentStars: number): number {
  const mults = [0.95, 1.7, 2.75];
  return Math.round(gun.upgradeBaseCost * (mults[currentStars] || 2.75));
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
  const stars = Math.min(3, Math.max(0, st.vehicleStars?.[veh.id] || 0));
  const starMeta = stars > 0 ? VEHICLE_STAR_TIERS[stars - 1] : null;
  const armorPct = starMeta?.armorPct || 0;
  const cdrMult = 1 - (starMeta?.cdrPct || 0);
  return {
    veh,
    lv,
    stars,
    armorPct,
    cdrMult,
    speedBonus: veh.speedBonus + (lv - 1) * 8 + (starMeta?.speedAdd || 0),
    hpBonus: veh.hpBonus + (lv - 1) * 22 + (starMeta?.hpAdd || 0),
    dmgMult: veh.dmgMult + (lv - 1) * 0.12 + (starMeta?.dmgAdd || 0),
  };
}

export function getEquippedVehicleStats(st: PersistentState) {
  return getVehicleComputedStats(st, st.equippedVehicleId);
}

export function getGunComputedStats(st: PersistentState, gunId: GunId) {
  const gun = getGunById(gunId);
  const vehStats = getEquippedVehicleStats(st);
  const lv = st.gunLevels?.[gun.id] || 1;
  const stars = Math.min(3, Math.max(0, st.gunStars?.[gun.id] || 0));
  const starMeta = stars > 0 ? GUN_STAR_TIERS[stars - 1] : null;
  const lvDmgBonus = 1 + (lv - 1) * 0.24 + (starMeta?.dmgAdd || 0);
  const lvRateBonus = 1 + (lv - 1) * 0.06 + (starMeta?.fireRateAdd || 0);
  const bulletVis = getGunBulletVisualByStar(gun, stars);
  return {
    gun,
    lv,
    stars,
    dmgMult: gun.dmgMult * lvDmgBonus * vehStats.dmgMult,
    fireRateMult: gun.fireRateMult * lvRateBonus,
    pellets: gun.pellets + (gun.id === 'shotgun_storm' && lv >= 4 ? 2 : 0) + (starMeta?.extraPellets || 0),
    spread: Math.max(gun.spread, starMeta && starMeta.extraPellets > 0 && gun.spread === 0 ? 0.16 : gun.spread),
    bulletColor: bulletVis.color,
    bulletGlowColor: bulletVis.glowColor,
    bulletRadius: gun.bulletRadius + (stars >= 2 ? 1 : 0),
    bulletSpeedMult: starMeta?.bulletSpeedMult || 1,
    critBonus: starMeta?.critAdd || 0,
    cdrMult: 1 - (starMeta?.cdrPct || 0),
    isFireball: !!gun.isFireball,
    aoeRadius: (gun.aoeRadius || 0) + (lv - 1) * 4 + stars * 10,
    pierce: 1 + (gun.pierceBonus || 0) + Math.floor((lv - 1) / 3) + (starMeta?.pierceAdd || 0),
  };
}

export function getEquippedGunStats(st: PersistentState) {
  return getGunComputedStats(st, st.equippedGunId);
}

export function getHeroComputedStats(st: PersistentState, heroId: HeroId) {
  const base = getHeroById(heroId);
  const stars = st.heroStars[heroId] || 0;
  const vehStats = getEquippedVehicleStats(st);
  const gunStats = getEquippedGunStats(st);
  const maxHp =
    base.maxHp +
    stars * (heroId === 'paladin' ? 35 : heroId === 'warrior' ? 20 : 12) +
    vehStats.hpBonus;
  const speed = base.speed + (heroId === 'ranger' ? stars * 8 : stars * 4) + vehStats.speedBonus;
  const baseDmg = base.baseDmg + stars * (heroId === 'warrior' ? 6 : 4);
  const critChance = Math.min(
    0.92,
    base.critChance + stars * (heroId === 'thief' ? 0.04 : 0.02) + gunStats.critBonus
  );
  const perLevelDmgBonus = heroId === 'wizard' ? 0.5 : 0.22;
  const expMult = (heroId === 'wizard' ? 1.5 : 1.0) + (heroId === 'thief' ? stars * 0.08 : stars * 0.04);
  return {
    base,
    stars,
    maxHp,
    speed,
    baseDmg,
    critChance,
    armorPct: vehStats.armorPct,
    perLevelDmgBonus,
    expMult,
  };
}
