import { BossVariant, GunId, HeroId, VehicleId } from '../types/game';

export interface HeroCodexEntry {
  id: HeroId;
  name: string;
  title: string;
  role: string;
  origin: string;
  lore: string;
  tactics: string;
  unlockRequirement: string;
  primaryStatHighlights: Array<{ label: string; value: string; color?: string }>;
  signatureSkillName: string;
  signatureSkillDesc: string;
}

export interface GunCodexEntry {
  id: GunId;
  name: string;
  category: string;
  manufacturer: string;
  lore: string;
  caliber: string;
  fireMechanism: string;
  stats: {
    damagePerBullet: string;
    fireRate: string;
    dpsGrade: string;
    range: string;
    spread: string;
    pierce: string;
  };
  specialTrait: string;
  dropRates: {
    shopCost: string;
    diamondGachaRate: string;
    mossyChestRate: string;
    bossChestRate: string;
  };
}

export interface VehicleCodexEntry {
  id: VehicleId;
  name: string;
  category: string;
  manufacturer: string;
  lore: string;
  engineSpecs: string;
  stats: {
    armorReduction: string;
    ramDamage: string;
    topSpeed: string;
    durabilityGrade: string;
  };
  specialSkillName: string;
  specialSkillDesc: string;
  dropRates: {
    unlockMethod: string;
    evolutionStars: string;
  };
}

export interface BossCodexEntry {
  variant: BossVariant;
  name: string;
  title: string;
  dangerRating: number; // 1-5
  domain: string;
  lore: string;
  tactics: string;
  baseStats: {
    healthTier: string;
    damageRating: string;
    speedClass: string;
    bulletHellDensity: string;
  };
  combatMechanics: Array<{
    name: string;
    desc: string;
    phase: 'Phase 1' | 'Phase 2 (<50% HP)' | 'Mạng 2 (Life 2 Lv30+)';
  }>;
  guaranteedDropTable: Array<{
    item: string;
    rate: string;
    amount: string;
    note: string;
    color: string;
  }>;
}

export const HERO_CODEX_ENTRIES: Record<HeroId, HeroCodexEntry> = {
  warrior: {
    id: 'warrior',
    name: 'WARRIOR',
    title: 'Chiến Binh Giáp Thép (Đại Kiếm Sĩ)',
    role: 'Đấu Sĩ Tiên Phong · Chịu Đòn & Càn Quét',
    origin: 'Pháo Đài Thép Obsidian - Cự Cực Giới',
    lore: 'Từng là đại tướng quân thống lĩnh quân đoàn giáp nặng tiên phong bảo vệ biên giới phía Bắc trước ngày tận thế. Với bộ giáp luyện từ thép thiên thạch đen và thanh cự kiếm có thể chém đứt nham thạch, Chiến Binh dấn thân vào Lands of Blight để tiêu diệt mầm mống quỷ dữ.',
    tactics: 'Tận dụng lượng máu dồi dào và kỹ năng Cuồng Nộ Trảm xoay kiếm để càn quét bầy quái bu bám xe. Lên sao tăng mạnh máu (+32 HP/sao) giúp sống sót cực tốt ở wave đầu.',
    unlockRequirement: 'Có sẵn miễn phí từ đầu trận',
    primaryStatHighlights: [
      { label: 'Máu Cơ Bản', value: '220 HP', color: '#ff6b6b' },
      { label: 'Sát Thương', value: '36 Cận Chiến', color: '#ffd43b' },
      { label: 'Tốc Độ', value: '184 px/s', color: '#51cf66' },
      { label: 'Chí Mạng', value: '14%', color: '#cc5de8' },
    ],
    signatureSkillName: 'Cuồng Nộ Trảm [Q]',
    signatureSkillDesc: 'Tạo lốc xoáy đại kiếm xoay tròn quanh xe trong 2.4s, chém tan mọi quái áp sát và lập tức hồi 15% HP tối đa.',
  },
  ranger: {
    id: 'ranger',
    name: 'RANGER',
    title: 'Thống Soái Cung Thủ (Thần Xạ Thủ)',
    role: 'Xạ Thủ Tầm Xa · Tốc Biến & Xuyên Giáp',
    origin: 'Rừng Rậm Vĩnh Cửu Emerald Woods',
    lore: 'Thợ săn bóng ma của khu rừng cổ tích đã bị thiêu rụi bởi hơi thở rồng lửa. Được ban phước bởi linh hồn gió bão, mỗi mũi tên ngọc bích của Ranger đều có khả năng xé rách không gian và xuyên thủng mọi lớp vảy quái vật.',
    tactics: 'Giữ cự ly tầm trung-xa, di chuyển ziczac để kích hoạt tỉ lệ chí mạng 24%. Chiêu Bão Tên Xuyên Phá quét sạch những hàng quái vật dài trước khi chúng tiếp cận.',
    unlockRequirement: 'Mở khóa với 48,000 Vàng trong Cửa Hàng',
    primaryStatHighlights: [
      { label: 'Máu Cơ Bản', value: '175 HP', color: '#ff6b6b' },
      { label: 'Sát Thương', value: '34 Xuyên Thấu', color: '#ffd43b' },
      { label: 'Tốc Độ', value: '220 px/s (Nhanh)', color: '#51cf66' },
      { label: 'Chí Mạng', value: '24%', color: '#cc5de8' },
    ],
    signatureSkillName: 'Bão Tên Xuyên Phá [Q]',
    signatureSkillDesc: 'Bắn 18 mũi tên ngọc lục bảo tốc độ cực nhanh tỏa quạt 120°, đục xuyên qua mọi mục tiêu trên đường bay.',
  },
  thief: {
    id: 'thief',
    name: 'THIEF',
    title: 'Ảnh Tướng Bóng Đêm (Nhẫn Giả)',
    role: 'Sát Thủ Siêu Tốc · Hút EXP & Chí Mạng Tuyệt Đối',
    origin: 'Hẻm Núi Đen Twilight Rift',
    lore: 'Bậc thầy thuật ẩn thân từng tung hoành khắp các khu chợ đen ngầm. Trong Lands of Blight, Thief di chuyển như một bóng ma vô hình, phóng mưa phi tiêu chết người và thu thập mọi tài nguyên, ngọc kinh nghiệm trước khi kẻ địch kịp nhận biết.',
    tactics: 'Tốc độ di chuyển 238 px/s cao bậc nhất giúp dễ dàng lách qua khe hẹp đạn. Tận dụng nội tại gom EXP siêu nhanh để tăng cấp vượt trội trước khi boss xuất hiện.',
    unlockRequirement: 'Mở khóa với 68,000 Vàng trong Cửa Hàng',
    primaryStatHighlights: [
      { label: 'Máu Cơ Bản', value: '165 HP', color: '#ff6b6b' },
      { label: 'Sát Thương', value: '32 Phi Tiêu', color: '#ffd43b' },
      { label: 'Tốc Độ', value: '238 px/s (Cực Nhanh)', color: '#51cf66' },
      { label: 'Chí Mạng', value: '32% (Cao nhất)', color: '#cc5de8' },
    ],
    signatureSkillName: 'Vũ Điệu Ám Ảnh [Q]',
    signatureSkillDesc: 'Bung 16 phi tiêu bóng đêm chí mạng 100% tỏa 360°, kèm sóng tàng hình miễn nhiễm sát thương hoàn toàn trong 1.5 giây.',
  },
  wizard: {
    id: 'wizard',
    name: 'WIZARD',
    title: 'Đại Pháp Sư Cổ Đại (Nguyên Tố Sư)',
    role: 'Pháp Sư Diện Rộng · Sét Lan & Thiên Thạch',
    origin: 'Tháp Ma Thuật Tối Cao High Arcana',
    lore: 'Học giả cổ xưa sống qua ba kỷ nguyên, người nắm giữ cuốn sách cấm về ma thuật nguyên tố. Bằng cách kết hợp lõi sét hồ quang và năng lượng thiên thạch tím, Wizard có thể xóa sổ hàng trăm sinh vật hắc ám chỉ bằng một thần chú.',
    tactics: 'Lên cấp cực nhanh nhờ nội tại +50% EXP. Mỗi cấp tăng +55% sát thương ma pháp, biến Wizard thành cỗ máy hủy diệt diện rộng ở giai đoạn giữa và cuối trận.',
    unlockRequirement: 'Mở khóa với 36,000 Vàng trong Cửa Hàng',
    primaryStatHighlights: [
      { label: 'Máu Cơ Bản', value: '160 HP', color: '#ff6b6b' },
      { label: 'Sát Thương', value: '38 Ma Pháp (+55%/lv)', color: '#ffd43b' },
      { label: 'Tốc Độ', value: '190 px/s', color: '#51cf66' },
      { label: 'Tăng Trưởng EXP', value: '+50% Toàn Trận', color: '#74c0fc' },
    ],
    signatureSkillName: 'Thiên Thạch Cổ Đại [Q]',
    signatureSkillDesc: 'Triệu hồi 5 thiên thạch tím giáng xuống cụm quái đông nhất, gây chấn động nổ lan và phóng tia sét chuỗi giật tê liệt.',
  },
  paladin: {
    id: 'paladin',
    name: 'PALADIN',
    title: 'Thánh Hiệp Sĩ Hoàng Kim (Hộ Pháp)',
    role: 'Đỡ Đòn Bất Tử · Thanh Tẩy Đạn & Hồi Phục',
    origin: 'Điện Thờ Ánh Sáng Aethelgard',
    lore: 'Người bảo hộ cuối cùng của vương triều thần thánh. Mang trên mình bộ hoàng kim giáp dày đặc nặng hàng tấn và chiếc Búa Phán Quyết ngập tràn thánh quang, Paladin có khả năng hóa giải mọi đạn ma thuật và hồi sinh sinh lực chiến trường.',
    tactics: 'Lượng máu ban đầu 290 HP (+50 HP mỗi sao). Khi bị dồn vào chân tường, bấm Q kích hoạt Thánh Quang Phán Quyết để xóa sạch toàn bộ đạn bay trên màn hình và hồi 32% HP.',
    unlockRequirement: 'Mở khóa với 120,000 Vàng trong Cửa Hàng',
    primaryStatHighlights: [
      { label: 'Máu Cơ Bản', value: '290 HP (Rất Trâu)', color: '#ff6b6b' },
      { label: 'Sát Thương', value: '35 Thánh Quang', color: '#ffd43b' },
      { label: 'Tốc Độ', value: '180 px/s', color: '#51cf66' },
      { label: 'Nội Tại', value: 'Hồi Máu Khi Lên Cấp', color: '#ffd43b' },
    ],
    signatureSkillName: 'Thánh Quang Phán Quyết [Q]',
    signatureSkillDesc: 'Thanh tẩy xóa sổ toàn bộ đạn quái vật trên màn hình, phát nổ sóng thánh rực rỡ và lập tức hồi 32% HP tối đa.',
  },
  celestial_god: {
    id: 'celestial_god',
    name: 'CELESTIAL GOD',
    title: 'Thần Vương Thánh Quang (Vị Thần Cứu Thế)',
    role: 'Bá Chủ Thần Thánh · Bom Nguyên Tử & Kiếm Trận',
    origin: 'Thánh Điện Vĩnh Hằng Cõi Trời Cao',
    lore: 'Hiện thân của ánh sáng vĩnh cửu giáng trần khi thế giới đứng trước họa diệt vong. Nắm trong tay quyền năng điều khiển hạt nhân nguyên thủy và kiếm trận bay lượn quanh người, Thần Vương dễ dàng quét sạch cả quân đoàn boss.',
    tactics: 'Chỉ số khủng 560 HP cơ bản và 75 Sát Thương. Chiêu Q thả Bom Nguyên Tử Tối Thượng phát sóng xung kích đẩy văng và nổ tung cả bản đồ.',
    unlockRequirement: 'Mở khóa với 380,000 Vàng trong Cửa Hàng',
    primaryStatHighlights: [
      { label: 'Máu Cơ Bản', value: '560 HP (Cực Khủng)', color: '#ff6b6b' },
      { label: 'Sát Thương', value: '75 Thánh Kiếm', color: '#ffd43b' },
      { label: 'Tốc Độ', value: '212 px/s', color: '#51cf66' },
      { label: 'Tăng Trưởng', value: '+95 HP / Sao', color: '#ffd43b' },
    ],
    signatureSkillName: 'Thả Bom Nguyên Tử Tối Thượng [Q]',
    signatureSkillDesc: 'Thả Siêu Bom Nguyên Tử chói lòa, tạo sóng chấn động đẩy lùi quái rồi phát nổ tuyệt đối diệt sạch chiến trường!',
  },
  abyss_sovereign: {
    id: 'abyss_sovereign',
    name: 'ABYSS SOVEREIGN',
    title: 'Chúa Tể Hắc Ám (Hoàng Đế Vực Thẳm · 2000 HP)',
    role: 'Tối Thượng Tận Thế · Máu Bất Tử & Hắc Ma Pháp',
    origin: 'Tận Cùng Vực Thẳm Hư Vô The Great Abyss',
    lore: 'Thực thể cổ xưa quyền năng nhất trong vũ trụ Lands of Blight, đã đánh bại vô số thần linh và phong ấn hàng triệu linh hồn vào đôi cánh bóng tối. Với 2000 HP khởi điểm và hào quang hủy diệt, sự xuất hiện của Ngài khiến mọi quái vật run sợ.',
    tactics: 'Lượng máu bất khả xâm phạm 2000 HP. Kỹ năng độc quyền cấp 5★-10★ Chúa Tể Hắc Ám triệu hồi Hố Đen Tử Thần nuốt chửng boss và sạc năng lượng bóng tối vô tận.',
    unlockRequirement: 'Mở khóa với 950,000 Vàng trong Cửa Hàng (hoặc Shop Bóng Tối)',
    primaryStatHighlights: [
      { label: 'Máu Cơ Bản', value: '2,000 HP (Bất Tử)', color: '#ff1e3c' },
      { label: 'Sát Thương', value: '95 Hắc Ma', color: '#ffd43b' },
      { label: 'Tốc Độ', value: '205 px/s', color: '#51cf66' },
      { label: 'Đặc Quyền', value: '20 Kỹ Năng Chúa Tể', color: '#a855f7' },
    ],
    signatureSkillName: 'Hố Đen Hư Vô Tận Thế [Q]',
    signatureSkillDesc: 'Mở cánh cổng hắc ám khổng lồ hút toàn bộ quái vật và boss vào trung tâm, gây sát thương nghiền nát liên tục trong 5 giây.',
  },
};

export const GUN_CODEX_ENTRIES: Record<GunId, GunCodexEntry> = {
  pistol_silver: {
    id: 'pistol_silver',
    name: 'Súng Lục Bạc',
    category: 'Vũ Khí Bán Tự Động',
    manufacturer: 'Xưởng Đúc Thép Bạc Tiền Tuyến',
    lore: 'Khẩu súng ngắn tiêu chuẩn của các sĩ quan tuần tra biên giới, chế tác từ bạc nguyên chất giúp chống lại sự ăn mòn của máu quỷ. Bắn chuẩn xác và ổn định tuyệt đối.',
    caliber: '9x19mm Parabellum Silver',
    fireMechanism: 'Khóa nòng trượt ngắn, nạp đạn cơ học',
    stats: {
      damagePerBullet: '18 - 42 Dmg',
      fireRate: '2.5 phát/giây',
      dpsGrade: 'B+',
      range: 'Tầm trung (420px)',
      spread: 'Độ giật cực thấp (±2°)',
      pierce: '1 mục tiêu',
    },
    specialTrait: 'Nạp đạn nhanh, độ chuẩn xác cao, tiêu hao đạn tối thiểu.',
    dropRates: {
      shopCost: 'Mặc định có sẵn',
      diamondGachaRate: '35% (Rương Thường)',
      mossyChestRate: '30% Mảnh vũ khí',
      bossChestRate: '100% Cường hóa sau khi hạ Boss Wave 1',
    },
  },
  shotgun_storm: {
    id: 'shotgun_storm',
    name: 'Shotgun Bão Tố',
    category: 'Súng Bắn Đạn Chùm Cận Chiến',
    manufacturer: 'Quân Xưởng Heavy Vanguard',
    lore: 'Súng săn nòng đôi cỡ lớn chuyên dùng phá cổng thành và càn quét bầy xác sống bu bám. Bắn ra hàng chục viên bi chì tạo bức tường kim loại hủy diệt ở cự ly gần.',
    caliber: 'Gauge 12 Khói Đỏ',
    fireMechanism: 'Thoi trượt bơm tay tăng áp',
    stats: {
      damagePerBullet: '14 x 8 viên (112 Dmg)',
      fireRate: '1.2 phát/giây',
      dpsGrade: 'A',
      range: 'Tầm gần (280px)',
      spread: 'Hình nón tỏa rộng (±28°)',
      pierce: 'Đẩy lùi cực mạnh',
    },
    specialTrait: 'Gây choáng nhẹ và thổi bay đàn quái nhỏ áp sát xe.',
    dropRates: {
      shopCost: '18,000 Vàng',
      diamondGachaRate: '28% (Rương Bạc/Vàng)',
      mossyChestRate: '22% Tỉ lệ rớt mảnh',
      bossChestRate: 'Rơi từ Boss Overlord',
    },
  },
  smg_viper: {
    id: 'smg_viper',
    name: 'Tiểu Liên Viper',
    category: 'Súng Tiểu Liên Siêu Tốc',
    manufacturer: 'Tổ Hợp Vũ Khí Độc Lập K-9',
    lore: 'Nhỏ gọn nhưng sở hữu tốc độ xả đạn khủng khiếp. Tên gọi Viper xuất phát từ tiếng rít chói tai như rắn lục khi bắn hàng trăm viên đạn trong chớp mắt.',
    caliber: '.45 ACP Lõi Thép',
    fireMechanism: 'Bộ lùi tự do blowback tuần hoàn kín',
    stats: {
      damagePerBullet: '12 - 28 Dmg',
      fireRate: '8.5 phát/giây (Siêu Nhanh)',
      dpsGrade: 'A+',
      range: 'Tầm trung (360px)',
      spread: 'Độ tản đạn vừa (±8°)',
      pierce: 'Xuyên 1 mục tiêu khi lên sao',
    },
    specialTrait: 'Bắn liên hoàn tạo mưa đạn khiến quái vật khó tiến lại gần.',
    dropRates: {
      shopCost: '25,000 Vàng',
      diamondGachaRate: '24% (Gacha Máy Vàng)',
      mossyChestRate: '18% Tỉ lệ rớt rương rêu',
      bossChestRate: 'Rơi từ Boss Shadow Blade',
    },
  },
  flame_blaster: {
    id: 'flame_blaster',
    name: 'Súng Phóng Lửa Địa Ngục',
    category: 'Vũ Khí Nhiệt Năng Thiêu Đốt',
    manufacturer: 'Lò Luyện Thép Dung Nham Magma Core',
    lore: 'Phun ra luồng lửa lỏng bám dính lấy cảm hứng từ dung nham núi lửa. Kẻ địch trúng đòn sẽ bốc cháy dữ dội và chịu sát thương đốt cháy theo thời gian.',
    caliber: 'Napalm Nhiệt Áp Hóa Lỏng',
    fireMechanism: 'Van nén áp suất cao kết hợp bugi hồ quang',
    stats: {
      damagePerBullet: '22 Dmg + Đốt 18 Dmg/s',
      fireRate: '5.0 luồng/giây',
      dpsGrade: 'A+',
      range: 'Tầm ngắn-trung (320px)',
      spread: 'Luồng lửa hình quạt',
      pierce: 'Xuyên thấu không giới hạn',
    },
    specialTrait: 'Đốt cháy diện rộng, gây sát thương liên tục cho cả bầy quái.',
    dropRates: {
      shopCost: '35,000 Vàng',
      diamondGachaRate: '20% (Rương Kim Cương)',
      mossyChestRate: '15% Rương Rêu Phong',
      bossChestRate: 'Rơi từ Boss Inferno Titan',
    },
  },
  plasma_cannon: {
    id: 'plasma_cannon',
    name: 'Đại Bác Plasma',
    category: 'Vũ Khí Năng Lượng Tương Lai',
    manufacturer: 'Viện Công Nghệ Cyber Lab 01',
    lore: 'Tích tụ khí ion hóa ở nhiệt độ hàng triệu độ C rồi bắn thành quả cầu plasma phát sáng màu xanh lam rực rỡ, phát nổ xung kích khi chạm mục tiêu.',
    caliber: 'Cầu Plasma Ion Dương 40mm',
    fireMechanism: 'Cuộn gia tốc điện từ siêu dẫn',
    stats: {
      damagePerBullet: '85 Dmg nổ lan',
      fireRate: '1.4 phát/giây',
      dpsGrade: 'S',
      range: 'Tầm xa (550px)',
      spread: 'Đường đạn thẳng tắp',
      pierce: 'Nổ lan bán kính 90px',
    },
    specialTrait: 'Phát nổ xung kích điện từ, phá vỡ giáp của quái vật nặng.',
    dropRates: {
      shopCost: '52,000 Vàng',
      diamondGachaRate: '18% (Vòng Quay Kim Cương)',
      mossyChestRate: '14% Rương Rêu Phong',
      bossChestRate: 'Rơi từ Boss Void Emperor',
    },
  },
  railgun_hyper: {
    id: 'railgun_hyper',
    name: 'Súng Điện Từ Hyper Railgun',
    category: 'Pháo Động Năng Xuyên Thấu',
    manufacturer: 'Tập Đoàn Quốc Phòng Hyperion',
    lore: 'Sử dụng lực từ trường Lorentz để bắn thanh vonfram với vận tốc Mach 7. Đường đạn để lại vệt sáng chói lòa và xuyên thủng mọi hàng ngũ quân địch.',
    caliber: 'Thanh Vonfram Gia Nhiệt 15x180mm',
    fireMechanism: 'Đường ray điện từ 100kV song song',
    stats: {
      damagePerBullet: '160 - 240 Dmg',
      fireRate: '0.9 phát/giây',
      dpsGrade: 'S+',
      range: 'Xuyên suốt toàn màn hình (850px)',
      spread: 'Tuyệt đối 0°',
      pierce: 'Xuyên qua TẤT CẢ mục tiêu',
    },
    specialTrait: 'Xuyên qua mọi quái vật trên đường thẳng, tiêu diệt cả hàng dọc.',
    dropRates: {
      shopCost: '75,000 Vàng',
      diamondGachaRate: '15% (Rương Huyền Thoại)',
      mossyChestRate: '12% Rương Rêu Phong',
      bossChestRate: 'Rơi từ Boss Grand Knight',
    },
  },
  gatling_vulcan: {
    id: 'gatling_vulcan',
    name: 'Sáu Nòng Vulcan',
    category: 'Pháo Bắn Nhanh Đa Nòng',
    manufacturer: 'General Arsenal Titan',
    lore: 'Khối 6 nòng xoay bằng mô-tơ điện công suất lớn, nạp đạn bằng dây đai thép. Khi đã đạt tốc độ quay tối đa, không sinh vật nào có thể sống sót trước cơn bão kim loại.',
    caliber: '7.62x51mm NATO Lõi Chì Đặc',
    fireMechanism: '6 nòng xoay chu kỳ Gatling liên hoàn',
    stats: {
      damagePerBullet: '16 Dmg / viên',
      fireRate: '12.0 phát/giây (Tối Thượng)',
      dpsGrade: 'S',
      range: 'Tầm trung-xa (480px)',
      spread: 'Tản đạn nhẹ (±6°)',
      pierce: 'Xuyên 1 mục tiêu ở Sao 3',
    },
    specialTrait: 'Bắn cực nhanh, hạ gục boss đơn lẻ với lượng DPS áp đảo.',
    dropRates: {
      shopCost: '85,000 Vàng',
      diamondGachaRate: '14% (Gacha Thần Bí)',
      mossyChestRate: '10% Rương Rêu Phong',
      bossChestRate: 'Rơi từ Boss Fire Dragon',
    },
  },
  cryo_launcher: {
    id: 'cryo_launcher',
    name: 'Pháo Băng Giá Cryo',
    category: 'Vũ Khí Băng Hàn Kiểm Soát',
    manufacturer: 'Căn Cứ Băng Cực Glacier Station',
    lore: 'Nén khí nitơ lỏng vào các khối thủy tinh pha lê. Khi va chạm, khối băng vỡ vụn giải phóng luồng sương lạnh âm 180°C làm đóng băng và giảm tốc độ quái vật.',
    caliber: 'Đạn Pha Lê Nitơ Lỏng 50mm',
    fireMechanism: 'Piston đẩy áp lực lạnh',
    stats: {
      damagePerBullet: '45 Dmg + Làm Chậm 60%',
      fireRate: '2.0 phát/giây',
      dpsGrade: 'A+',
      range: 'Tầm trung (400px)',
      spread: 'Nổ chùm băng tỏa',
      pierce: 'Làm chậm toàn bộ vùng trúng đòn',
    },
    specialTrait: 'Đóng băng kẻ địch, kéo dài thời gian để xe di chuyển thoát hiểm.',
    dropRates: {
      shopCost: '42,000 Vàng',
      diamondGachaRate: '18% (Vòng Quay Kim Cương)',
      mossyChestRate: '16% Rương Rêu Phong',
      bossChestRate: 'Rơi từ Boss Lich King',
    },
  },
  homing_missile: {
    id: 'homing_missile',
    name: 'Tên Lửa Tầm Nhiệt',
    category: 'Vũ Khí Tự Động Định Hướng',
    manufacturer: 'Tập Đoàn Hàng Không Vũ Trụ Astra',
    lore: 'Trang bị cảm biến hồng ngoại thông minh gắn trên đầu đạn. Dù người lái xe rẽ hướng nào, tên lửa vẫn tự động bám theo mục tiêu nguy hiểm nhất cho đến khi phát nổ.',
    caliber: 'Tên Lửa Tầm Nhiệt Vi Mô Mk-IV',
    fireMechanism: 'Phóng ống đa nòng có khóa mục tiêu',
    stats: {
      damagePerBullet: '120 Dmg nổ cực mạnh',
      fireRate: '1.2 loạt/giây (2 quả)',
      dpsGrade: 'S',
      range: 'Tự tìm mục tiêu toàn bản đồ',
      spread: 'Tự bẻ góc lượn theo quái',
      pierce: 'Nổ lan khi chạm đích',
    },
    specialTrait: 'Không bao giờ bắn trượt, tự động săn tìm boss và quái tinh anh.',
    dropRates: {
      shopCost: '95,000 Vàng',
      diamondGachaRate: '12% (Rương Huyền Thoại)',
      mossyChestRate: '10% Rương Rêu Phong',
      bossChestRate: 'Rơi từ Boss Sky Fire Dragon',
    },
  },
  tesla_coil: {
    id: 'tesla_coil',
    name: 'Súng Sét Tesla Cannon',
    category: 'Vũ Khí Hồ Quang Điện Chuỗi',
    manufacturer: 'Phòng Thí Nghiệm Sấm Sét Volt Labs',
    lore: 'Phát ra tia sét cao thế hàng triệu Volt nhảy liên tục từ mục tiêu này sang mục tiêu khác, làm tê liệt cơ bắp quái vật và phá hủy mạch năng lượng.',
    caliber: 'Hồ Quang Điện Cao Tần 500kW',
    fireMechanism: 'Bộ dao động cộng hưởng Tesla cao thế',
    stats: {
      damagePerBullet: '55 Dmg x 5 mục tiêu giật',
      fireRate: '2.8 phát/giây',
      dpsGrade: 'S+',
      range: 'Tầm trung (420px) + Nhảy 180px',
      spread: 'Tự động bắt nhánh sét',
      pierce: 'Giật chuỗi 5-8 quái',
    },
    specialTrait: 'Tia sét nhảy chuỗi dọn sạch bầy quái nhện, dơi bu đông đúc.',
    dropRates: {
      shopCost: '110,000 Vàng',
      diamondGachaRate: '11% (Rương Vàng Kim Cương)',
      mossyChestRate: '8% Rương Rêu Phong',
      bossChestRate: 'Rơi từ Boss Venom Hydra',
    },
  },
  flamethrower_continuous: {
    id: 'flamethrower_continuous',
    name: 'Hỏa Thần Long Tức',
    category: 'Súng Phun Lửa Liên Tục Tối Thượng',
    manufacturer: 'Thánh Luyện Long Tộc Dragon Forge',
    lore: 'Được đúc từ xương sọ của rồng lửa cổ xưa, phun ra dòng lửa trắng liên tục không ngắt quãng có thể làm tan chảy cả thép và kim cương trong tích tắc.',
    caliber: 'Tinh Chất Lửa Trắng Thần Long',
    fireMechanism: 'Ống dẫn nhiệt trực tiếp từ bình nén magma',
    stats: {
      damagePerBullet: '28 Dmg/tick (18 tick/s)',
      fireRate: 'Liên tục không dừng',
      dpsGrade: 'S+',
      range: 'Tầm quét rộng (350px)',
      spread: 'Chùm lửa quét liên hoàn',
      pierce: 'Thiêu rụi toàn bộ trong luồng',
    },
    specialTrait: 'Dòng lửa liên tục không có thời gian hồi giữa các phát bắn.',
    dropRates: {
      shopCost: '140,000 Vàng',
      diamondGachaRate: '9% (Rương Siêu Cấp)',
      mossyChestRate: '7% Rương Rêu Phong',
      bossChestRate: 'Rơi từ Boss Sky Fire Dragon',
    },
  },
  laser_cannon_super: {
    id: 'laser_cannon_super',
    name: 'Pháo Laser Quang Tử',
    category: 'Chùm Sáng Năng Lượng Cao',
    manufacturer: 'Trạm Quỹ Đạo Orbital Laser Defense',
    lore: 'Bộ khuếch đại photon lượng tử hội tụ hàng triệu hạt ánh sáng thành một chùm tia xanh ngọc lục bảo đặc quánh, cắt đứt đôi thân thể kẻ thù chỉ trong một phần nghìn giây.',
    caliber: 'Chùm Tia Photon Gamma Coherent',
    fireMechanism: 'Thấu kính hồng ngọc phát xạ kích thích',
    stats: {
      damagePerBullet: '75 Dmg x 4 tia / giây',
      fireRate: 'Chùm tia quét tức thời',
      dpsGrade: 'S+',
      range: 'Tầm xa (600px)',
      spread: 'Tia song song siêu chuẩn',
      pierce: 'Cắt ngọt mọi hàng rào quái',
    },
    specialTrait: 'Đường đạn tức thời không có độ trễ bay (Instant Hit).',
    dropRates: {
      shopCost: '180,000 Vàng',
      diamondGachaRate: '8% (Rương Cực Hiếm)',
      mossyChestRate: '6% Rương Rêu Phong',
      bossChestRate: 'Rơi từ Boss Void Emperor',
    },
  },
  abyss_reaper_cannon: {
    id: 'abyss_reaper_cannon',
    name: 'Đại Bác Tử Thần Hắc Ám',
    category: 'Vũ Khí Ma Quỷ Tối Thượng',
    manufacturer: 'Bí Thuật Luyện Linh Hồn Hắc Ám',
    lore: 'Khẩu pháo ma quái khắc đầy cổ ngữ quỷ dị. Bắn ra những đầu lâu bóng tối hú hét xé toạc không gian, hút sinh lực của kẻ địch chuyển thành năng lượng cho người sở hữu.',
    caliber: 'Đầu Lâu Hắc Ám Nén Linh Hồn',
    fireMechanism: 'Trận pháp phong ấn quỷ hồn cổ đại',
    stats: {
      damagePerBullet: '220 - 350 Dmg',
      fireRate: '1.6 phát/giây',
      dpsGrade: 'SSS',
      range: 'Tầm xa (650px)',
      spread: 'Đầu lâu hắc ám tự uốn lượn',
      pierce: 'Hút 5% sát thương chuyển thành HP',
    },
    specialTrait: 'Hút máu kẻ thù, bắn ra linh hồn tự động phát nổ diện rộng.',
    dropRates: {
      shopCost: 'Mở tại Shop Bóng Tối bằng Đầu Lâu',
      diamondGachaRate: '5% (Tỉ Lệ Thần Thoại)',
      mossyChestRate: '4% Rương Thần Rêu Phong',
      bossChestRate: 'Rơi từ Boss Demon King',
    },
  },
  shock_baton: {
    id: 'shock_baton',
    name: 'Dùi Cùi Sốc Điện Hộ Thân',
    category: 'Vũ Khí Cận Chiến Chống Bạo Động',
    manufacturer: 'Cảnh Vệ Thành Phố Cyber City',
    lore: 'Vũ khí cận chiến đặc chủng trang bị đầu phóng xung điện cực tím. Vung dùi cùi tạo ra vòng tròn điện giật bảo vệ tuyệt đối xung quanh thân xe.',
    caliber: 'Điện Cực Vonfram Phóng Tia Tím',
    fireMechanism: 'Kích hoạt xung điện cảm ứng tự động',
    stats: {
      damagePerBullet: '65 Dmg quét tròn',
      fireRate: '3.2 lần quét/giây',
      dpsGrade: 'A+',
      range: 'Vòng tròn quanh xe (160px)',
      spread: '360 độ bảo hộ',
      pierce: 'Đẩy văng mọi quái cận chiến',
    },
    specialTrait: 'Bảo vệ xe không bị quái vật cắn trộm từ phía sau hoặc hai bên sườn.',
    dropRates: {
      shopCost: '22,000 Vàng',
      diamondGachaRate: '25% (Rương Bạc/Vàng)',
      mossyChestRate: '20% Rương Rêu Phong',
      bossChestRate: 'Rơi từ Boss Overlord',
    },
  },
  cryo_laser_beam: {
    id: 'cryo_laser_beam',
    name: 'Súng Băng Laser Cực Hàn',
    category: 'Vũ Khí Băng Laser Xuyên Phá',
    manufacturer: 'Phòng Thí Nghiệm Bắc Cực Polar Core',
    lore: 'Khai hỏa chùm tia laser siêu lạnh kép ở nhiệt độ âm 240°C, đóng băng tức thời lõi tế bào của bầy quái vật và phát nổ mảnh pha lê khi xuyên qua đội hình.',
    caliber: 'Chùm Laser Lạnh Kép Pha Lê',
    fireMechanism: 'Hội tụ quang học làm lạnh siêu dẫn',
    stats: {
      damagePerBullet: '265% Sát thương cơ bản x2 tia',
      fireRate: '1.55x tốc độ bắn',
      dpsGrade: 'SS',
      range: 'Tầm xa xuyên thấu (620px)',
      spread: 'Tập trung song song (0.08 rad)',
      pierce: 'Xuyên +12 quái & nổ AOE 56px',
    },
    specialTrait: 'Bắn chùm tia băng đóng băng diện rộng và xuyên qua tới 12 mục tiêu liên tiếp.',
    dropRates: {
      shopCost: '235,000 Vàng',
      diamondGachaRate: '6% (Rương Huyền Thoại)',
      mossyChestRate: '5% Rương Rêu Phong',
      bossChestRate: 'Rơi từ Boss Lich King',
    },
  },
  void_katana: {
    id: 'void_katana',
    name: 'Hư Không Kiếm (Thần Kiếm Quỷ)',
    category: 'Vũ Khí Cận Chiến Thần Thoại',
    manufacturer: 'Kiếm Sư Hư Không Kage-Ryu',
    lore: 'Thanh katana huyền thoại được rèn từ mảnh vỡ của chiều không gian thứ 4. Mỗi nhát chém để lại vết rách không-thời gian màu tím cắt đứt vật chất ở cấp độ nguyên tử.',
    caliber: 'Lưỡi Kiếm Hư Không Dài 1.4m',
    fireMechanism: 'Nhát chém đao khí bán nguyệt',
    stats: {
      damagePerBullet: '140 Dmg đao khí',
      fireRate: '2.4 nhát chém/giây',
      dpsGrade: 'SS',
      range: 'Tầm quét hình bán nguyệt (260px)',
      spread: 'Đao khí quét góc 180°',
      pierce: 'Chém đứt đạn quái vật',
    },
    specialTrait: 'Có thể chém rách và làm biến mất các viên đạn quái vật bắn tới.',
    dropRates: {
      shopCost: '160,000 Vàng',
      diamondGachaRate: '7% (Rương Thần Thoại)',
      mossyChestRate: '5% Rương Rêu Phong',
      bossChestRate: 'Rơi từ Boss Shadow Blade',
    },
  },
};

export const VEHICLE_CODEX_ENTRIES: Record<VehicleId, VehicleCodexEntry> = {
  buggy_scout: {
    id: 'buggy_scout',
    name: 'Xe Trinh Sát Buggy',
    category: 'Xe Địa Hình Hạng Nhẹ',
    manufacturer: 'Scout Motors Tiền Đồn',
    lore: 'Mẫu xe địa hình khung ống thép nhẹ, trang bị lốp gai vượt mọi hố bùn và đầm lầy. Độ linh hoạt cao giúp tài xế luồn lách qua khe hẹp đạn dễ dàng.',
    engineSpecs: 'Động cơ Turbo Twin 4 xi-lanh 450HP',
    stats: {
      armorReduction: '15% Giảm Sát Thương',
      ramDamage: 'Trung Bình (45 Dmg)',
      topSpeed: '220 px/s (Rất Nhanh)',
      durabilityGrade: 'B',
    },
    specialSkillName: 'Tăng Tốc Đột Phá [Space]',
    specialSkillDesc: 'Tăng 45% tốc độ trong 3 giây và miễn nhiễm va chạm quái vật.',
    dropRates: {
      unlockMethod: 'Có sẵn miễn phí từ đầu',
      evolutionStars: 'Nâng cấp sao tăng tốc chạy và giảm hồi chiêu lướt',
    },
  },
  muscle_drift: {
    id: 'muscle_drift',
    name: 'Xe Cơ Bắp Drift',
    category: 'Xe Cơ Bắp Đua Đường Phố',
    manufacturer: 'Detroit Rust & Chrome',
    lore: 'Chiếc coupe cơ bắp cổ điển được gia cố khung cản trước bằng thép chữ I. Mỗi pha drift ngoạn mục quét đuôi xe đều nghiền nát hàng chục quái vật dưới bánh xe.',
    engineSpecs: 'Động cơ V8 Supercharged 8.2L 850HP',
    stats: {
      armorReduction: '22% Giảm Sát Thương',
      ramDamage: 'Mạnh (75 Dmg)',
      topSpeed: '245 px/s (Cực Nhanh)',
      durabilityGrade: 'A',
    },
    specialSkillName: 'Cú Drift Thiêu Đốt [Space]',
    specialSkillDesc: 'Xoay đuôi xe quét 360 độ để lại vệt lửa bốc cháy thiêu rụi quái vật bám đuôi.',
    dropRates: {
      unlockMethod: 'Mở khóa với 35,000 Vàng trong Gara',
      evolutionStars: 'Mỗi sao tăng +12% tốc độ drift và độ rộng vệt lửa',
    },
  },
  cyber_racer: {
    id: 'cyber_racer',
    name: 'Siêu Xe Cyberpunk',
    category: 'Siêu Xe Khí Động Học Công Nghệ Cao',
    manufacturer: 'Neo Tokyo Dynamics',
    lore: 'Vỏ xe đúc từ sợi carbon phủ hợp kim titan nano siêu bóng, trang bị dải đèn neon xanh cyan và cảm biến né vật cản tức thì.',
    engineSpecs: 'Động cơ Lượng Tử Không Chổi Than 1200HP',
    stats: {
      armorReduction: '25% Giảm Sát Thương',
      ramDamage: 'Nhanh (60 Dmg)',
      topSpeed: '260 px/s (Nhanh Nhất)',
      durabilityGrade: 'A+',
    },
    specialSkillName: 'Sóng Xung Kích EMP [Space]',
    specialSkillDesc: 'Giải phóng xung điện cực mạnh làm tê liệt và đẩy văng mọi quái xung quanh xe.',
    dropRates: {
      unlockMethod: 'Mở khóa với 65,000 Vàng trong Gara',
      evolutionStars: 'Mỗi sao tăng phạm vi EMP và thời gian làm choáng quái',
    },
  },
  titan_tank: {
    id: 'titan_tank',
    name: 'Xe Tăng Titan',
    category: 'Xe Tăng Chiến Đấu Hạng Nặng',
    manufacturer: 'Pháo Đài Công Nghiệp Ironworks',
    lore: 'Quái vật xích sắt bọc giáp phản ứng nổ dày cộp. Chậm chạp nhưng kiên cố như một ngọn núi di động, có thể ủi thẳng qua cả bầy quái vật khổng lồ.',
    engineSpecs: 'Động cơ Tua-bin Khí Đa Nhiên Liệu 1500HP',
    stats: {
      armorReduction: '45% Giảm Sát Thương (Rất Cao)',
      ramDamage: 'Nghiền Nát (140 Dmg)',
      topSpeed: '175 px/s (Chậm Chạp)',
      durabilityGrade: 'S',
    },
    specialSkillName: 'Pháo Nổ Hạng Nặng [Space]',
    specialSkillDesc: 'Bắn một phát đại bác hạng nặng nổ tung diện rộng gây 300 sát thương tức thì.',
    dropRates: {
      unlockMethod: 'Mở khóa với 120,000 Vàng trong Gara',
      evolutionStars: 'Mỗi sao tăng thêm +5% kháng giáp và bán kính nổ đại bác',
    },
  },
  phantom_hover: {
    id: 'phantom_hover',
    name: 'Thuyền Bay Siêu Tốc Phantom',
    category: 'Khí Tài Đệm Khí Phản Trọng Lực',
    manufacturer: 'Viện Nghiên Cứu Không Gian Void Tech',
    lore: 'Lướt trên mặt đất nhờ đệm từ trường phản trọng lực, hoàn toàn không bị ảnh hưởng bởi đầm lầy, vũng axit hay dung nham nóng chảy.',
    engineSpecs: 'Động cơ Phản Lực Đẩy Đa Hướng MagLev',
    stats: {
      armorReduction: '28% Giảm Sát Thương',
      ramDamage: 'Lướt (70 Dmg)',
      topSpeed: '250 px/s',
      durabilityGrade: 'A',
    },
    specialSkillName: 'Lướt Hư Không [Space]',
    specialSkillDesc: 'Vọt lên không trung thoát khỏi vòng vây trong 2 giây, miễn nhiễm mọi bẫy mặt đất.',
    dropRates: {
      unlockMethod: 'Mở khóa với 95,000 Vàng trong Gara',
      evolutionStars: 'Mỗi sao tăng thời gian lướt và giảm hồi chiêu',
    },
  },
  inferno_drill: {
    id: 'inferno_drill',
    name: 'Xe Khoan Địa Ngục Drill Rig',
    category: 'Cỗ Máy Khai Thác Bọc Thép',
    manufacturer: 'Tập Đoàn Khoáng Sản Magma Drill',
    lore: 'Được trang bị mũi khoan kim cương khổng lồ phía trước đầu xe xoay với tốc độ 4000 vòng/phút, nghiền nát mọi chướng ngại vật và quái vật cản đường.',
    engineSpecs: 'Động cơ Dầu Thô Áp Lực Lửa 1100HP',
    stats: {
      armorReduction: '35% Giảm Sát Thương',
      ramDamage: 'Cực Đại (160 Dmg)',
      topSpeed: '195 px/s',
      durabilityGrade: 'S',
    },
    specialSkillName: 'Mũi Khoan Cuồng Nộ [Space]',
    specialSkillDesc: 'Tăng tốc đột ngột xoay mũi khoan nghiền nát và xé vụn mọi quái vật trước đầu xe.',
    dropRates: {
      unlockMethod: 'Mở khóa với 145,000 Vàng trong Gara',
      evolutionStars: 'Tăng sát thương ủi và bắn ra mảnh đá lửa xung quanh',
    },
  },
  frost_walker: {
    id: 'frost_walker',
    name: 'Chiến Xa Băng Cực Frost Walker',
    category: 'Xe Bọc Thép Chống Bão Tuyết',
    manufacturer: 'Căn Cứ Tuyết Bắc Cực Kryo-Base',
    lore: 'Bánh xe bọc dây xích hợp kim chịu lạnh âm độ, liên tục tỏa ra làn sương băng lạnh giá làm đông cứng những kẻ thù có ý định tiếp cận xe.',
    engineSpecs: 'Động cơ Nitơ Áp Suất Siêu Lạnh',
    stats: {
      armorReduction: '32% Giảm Sát Thương',
      ramDamage: 'Làm Chậm (85 Dmg)',
      topSpeed: '205 px/s',
      durabilityGrade: 'A+',
    },
    specialSkillName: 'Bão Tuyết Đóng Băng [Space]',
    specialSkillDesc: 'Tạo vùng bão tuyết quanh xe đóng băng toàn bộ quái vật trong 2.5 giây.',
    dropRates: {
      unlockMethod: 'Mở khóa với 80,000 Vàng trong Gara',
      evolutionStars: 'Mỗi sao tăng bán kính bão tuyết và thời gian đông cứng',
    },
  },
  mecha_thunder: {
    id: 'mecha_thunder',
    name: 'Robot Mecha Thunder',
    category: 'Chiến Giáp Cơ Khí Đi Bộ',
    manufacturer: 'Tập Đoàn Robot Quân Sự MechaCorp',
    lore: 'Khung robot chiến đấu hai chân cơ động vượt chướng ngại vật, trang bị cuộn cảm sét trên lưng phóng tia điện liên tục vào mục tiêu gần nhất.',
    engineSpecs: 'Lõi Lò Phản Ứng Hồ Quang Mini 2000kW',
    stats: {
      armorReduction: '38% Giảm Sát Thương',
      ramDamage: 'Sét Giật (110 Dmg)',
      topSpeed: '200 px/s',
      durabilityGrade: 'S',
    },
    specialSkillName: 'Bão Điện Phóng Xạ [Space]',
    specialSkillDesc: 'Phóng hàng loạt tia sét giật chuỗi tiêu diệt 12 quái vật gần nhất cùng lúc.',
    dropRates: {
      unlockMethod: 'Mở khóa với 190,000 Vàng trong Gara',
      evolutionStars: 'Mỗi sao tăng số lượng tia sét và sát thương giật chuỗi',
    },
  },
  dragon_chariot: {
    id: 'dragon_chariot',
    name: 'Chiến Xa Rồng Lửa',
    category: 'Cỗ Xe Chiến Thần Thoại',
    manufacturer: 'Hoàng Gia Long Tộc Dragon Slayers',
    lore: 'Mặt trước xe được chạm khắc đầu rồng vàng há miệng phun lửa, hai bên sườn lắp cánh thép sắc nhọn chém đứt quái vật khi xe lướt qua.',
    engineSpecs: 'Lõi Năng Lượng Hơi Thở Rồng Vĩnh Cửu',
    stats: {
      armorReduction: '40% Giảm Sát Thương',
      ramDamage: 'Rực Lửa (135 Dmg)',
      topSpeed: '225 px/s',
      durabilityGrade: 'S+',
    },
    specialSkillName: 'Hơi Thở Thần Long [Space]',
    specialSkillDesc: 'Đầu rồng trước xe phun luồng hỏa diệm cực lớn thiêu rụi toàn bộ quái phía trước.',
    dropRates: {
      unlockMethod: 'Mở khóa với 260,000 Vàng trong Gara',
      evolutionStars: 'Mỗi sao tăng chiều dài luồng lửa và độ sát thương đốt cháy',
    },
  },
  obsidian_dreadnought: {
    id: 'obsidian_dreadnought',
    name: 'Thiết Hạm Hắc Diện Obsidian',
    category: 'Pháo Đài Di Động Bất Khả Xâm Phạm',
    manufacturer: 'Lò Luyện Hắc Thạch Tận Thế',
    lore: 'Cỗ máy chiến tranh khổng lồ bọc đá obsidian đen tuyền hấp thụ 50% mọi sát thương, được trang bị 2 tháp pháo phụ tự động bắn tỉa kẻ địch.',
    engineSpecs: 'Lõi Nhiệt Hạch Hắc Ám Dark Fusion Core',
    stats: {
      armorReduction: '50% Giảm Sát Thương (Cao Nhất)',
      ramDamage: 'Kinh Hoàng (190 Dmg)',
      topSpeed: '185 px/s',
      durabilityGrade: 'SSS',
    },
    specialSkillName: 'Tường Thành Hắc Thạch [Space]',
    specialSkillDesc: 'Kích hoạt lá chắn hắc thạch phản lại 100% sát thương và tăng gấp đôi giáp trong 4s.',
    dropRates: {
      unlockMethod: 'Mở khóa với 380,000 Vàng trong Gara',
      evolutionStars: 'Nâng sao tăng sát thương phản đòn và thời gian bật khiên',
    },
  },
  tank_iron_bastion: {
    id: 'tank_iron_bastion',
    name: 'Thiết Giáp Pháo Đài Bastion',
    category: 'Xe Tăng Hạng Nặng Chuyên Dụng',
    manufacturer: 'Quân Đoàn Vệ Binh Hoàng Gia',
    lore: 'Được thiết kế để đứng vững trước những đợt công kích tàn bạo nhất của trùm quỷ. Bánh xích bọc thép 3 lớp không thể bị phá hủy.',
    engineSpecs: 'Động cơ Turbo Diesel Kép 1400HP',
    stats: {
      armorReduction: '44% Giảm Sát Thương',
      ramDamage: '120 Dmg',
      topSpeed: '180 px/s',
      durabilityGrade: 'S',
    },
    specialSkillName: 'Ủi Phá Rào Cản [Space]',
    specialSkillDesc: 'Húc bay toàn bộ vật cản và quái vật với lực chấn động cực mạnh.',
    dropRates: {
      unlockMethod: 'Mở khóa với 110,000 Vàng',
      evolutionStars: 'Mỗi sao tăng thêm 4% giảm sát thương',
    },
  },
  tank_inferno_siege: {
    id: 'tank_inferno_siege',
    name: 'Xe Tăng Công Thành Hỏa Diệm',
    category: 'Pháo Tự Hành Hỏa Lực Hạng Nặng',
    manufacturer: 'Công Binh Nham Thạch Magma Siege',
    lore: 'Mang trên mình khẩu pháo công thành nòng dài bắn ra những khối đá lửa dung nham có thể thổi bay cả một góc chiến trường.',
    engineSpecs: 'Lò Đốt Dầu Hỏa Nhiệt Độ Cao',
    stats: {
      armorReduction: '36% Giảm Sát Thương',
      ramDamage: '130 Dmg',
      topSpeed: '190 px/s',
      durabilityGrade: 'S',
    },
    specialSkillName: 'Mưa Pháo Dung Nham [Space]',
    specialSkillDesc: 'Bắn 3 loạt pháo dung nham nổ tung mặt đất để lại các vũng lửa thiêu đốt.',
    dropRates: {
      unlockMethod: 'Mở khóa với 150,000 Vàng',
      evolutionStars: 'Tăng bán kính nổ và sát thương đốt cháy',
    },
  },
  tank_cryo_glacier: {
    id: 'tank_cryo_glacier',
    name: 'Chiến Xa Băng Sơn Glacier',
    category: 'Xe Bọc Thép Khắc Tinh Quái Lửa',
    manufacturer: 'Cực Địa Băng Tuyết',
    lore: 'Khối băng ngàn năm bọc lấy thân xe tạo thành lớp giáp tự hồi phục khi di chuyển qua các vùng băng giá.',
    engineSpecs: 'Tua-bin Lạnh Tuần Hoàn Kín',
    stats: {
      armorReduction: '38% Giảm Sát Thương',
      ramDamage: '105 Dmg',
      topSpeed: '195 px/s',
      durabilityGrade: 'A+',
    },
    specialSkillName: 'Lao Băng Cực [Space]',
    specialSkillDesc: 'Lao vút về phía trước để lại vệt băng làm đóng băng mọi kẻ địch chạm phải.',
    dropRates: {
      unlockMethod: 'Mở khóa với 130,000 Vàng',
      evolutionStars: 'Tăng tốc độ lướt và thời gian đóng băng',
    },
  },
  tank_plasma_aegis: {
    id: 'tank_plasma_aegis',
    name: 'Xe Tăng Khiên Plasma',
    category: 'Xe Tác Chiến Điện Tử Tương Lai',
    manufacturer: 'Tập Đoàn Công Nghệ Plasma Aegis',
    lore: 'Hệ thống máy phát trường lực plasma tạo nên bong bóng năng lượng bao bọc xung quanh xe, hấp thụ toàn bộ đạn từ xa của quái vật.',
    engineSpecs: 'Máy Phát Trường Lực Plasma Lượng Tử',
    stats: {
      armorReduction: '42% Giảm Sát Thương',
      ramDamage: '115 Dmg',
      topSpeed: '210 px/s',
      durabilityGrade: 'S',
    },
    specialSkillName: 'Kích Hoạt Bong Bóng Khiên [Space]',
    specialSkillDesc: 'Bật khiên năng lượng hấp thụ 100% đạn trong 3.5 giây và sạc lại máu xe.',
    dropRates: {
      unlockMethod: 'Mở khóa với 220,000 Vàng',
      evolutionStars: 'Tăng dung lượng hấp thụ đạn của khiên',
    },
  },
  tank_apocalypse_king: {
    id: 'tank_apocalypse_king',
    name: 'Chiến Xa Vua Tận Thế',
    category: 'Cỗ Máy Hủy Diệt Tối Thượng',
    manufacturer: 'Lò Rèn Cấm Thuật Hư Không',
    lore: 'Chiến xa tối cao được phong ấn dưới lòng đất sâu. Sự kết hợp hoàn mỹ giữa thép vũ trụ, pháo năng lượng hắc ám và động cơ phản vật chất vô tận.',
    engineSpecs: 'Lõi Năng Lượng Hạt Phản Vật Chất Tận Thế',
    stats: {
      armorReduction: '48% Giảm Sát Thương',
      ramDamage: 'Hủy Diệt (220 Dmg)',
      topSpeed: '235 px/s (Rất Nhanh Cho Xe Nặng)',
      durabilityGrade: 'SSS',
    },
    specialSkillName: 'Hủy Diệt Toàn Năng [Space]',
    specialSkillDesc: 'Phóng ra 8 luồng laser tử thần xoay vòng quét sạch 100% quái vật trong tầm nhìn!',
    dropRates: {
      unlockMethod: 'Mở khóa với 550,000 Vàng trong Gara',
      evolutionStars: 'Đạt 5★ tăng gấp đôi sát thương ủi và kích hoạt hào quang đen',
    },
  },
};

export const BOSS_CODEX_ENTRIES: Record<BossVariant, BossCodexEntry> = {
  demon_king: {
    variant: 'demon_king',
    name: 'CHÚA TỂ ĐỊA NGỤC (DEMON KING)',
    title: 'Trùm Cuối Vực Thẳm · Đệ Nhất Bá Chủ',
    dangerRating: 5,
    domain: 'Tầng Sâu Nhất Địa Ngục · The Nether Core',
    lore: 'Vua của muôn loài quỷ dữ, thực thể hắc ám thượng cổ ngủ say hàng vạn năm nay đã thức tỉnh. Mang trên mình 4 cánh quỷ khổng lồ, vương miện rực lửa và 3 lưỡi hái bóng tối xoay quanh người. Khi cạn máu lần đầu, Ngài sẽ thức tỉnh Mạng 2 (Life 2) với hào quang đen đỏ hủy diệt và đôi mắt rực máu.',
    tactics: 'Luôn giữ khoảng cách xa ngoài tầm quay của 3 Lưỡi Hái Hư Không. Khi thấy vòng tròn cảnh báo đỏ (Telegraph) bung ra, lập tức nhấn Space tăng tốc né sang hai bên sườn. Cần chuẩn bị sẵn các kỹ năng dồn sát thương lớn cho Phase 2.',
    baseStats: {
      healthTier: '12,000 - 45,000+ HP (Nhân đôi ở Mạng 2)',
      damageRating: 'Cực Kỳ Chết Người (65 - 120 Dmg/hit)',
      speedClass: 'Trung bình · Lướt nhanh khi cuồng nộ',
      bulletHellDensity: 'Mật độ đạn dày đặc bao phủ toàn màn hình',
    },
    combatMechanics: [
      {
        name: 'Trận Pháp 3 Lưỡi Hái Quỷ (Orbiting Scythes)',
        desc: '3 lưỡi hái tử thần bay xoay vòng liên tục quanh thân boss, chém nát bất kỳ ai áp sát.',
        phase: 'Phase 1',
      },
      {
        name: 'Vòng Tròn 10 Sao Tận Thế (10-Star Apocalypse)',
        desc: 'Triệu hồi vòng sáng ma thuật 10 cánh sao phóng đạn đỏ liên tục về phía người chơi.',
        phase: 'Phase 2 (<50% HP)',
      },
      {
        name: 'Thức Tỉnh Mạng 2 (Life 2 Rebirth)',
        desc: 'Hồi đầy thanh máu, mọc thêm đôi cánh thứ 2, mắt đỏ rực và phóng ra các tia sét bóng tối bao quanh.',
        phase: 'Mạng 2 (Life 2 Lv30+)',
      },
    ],
    guaranteedDropTable: [
      { item: 'Giáp Trùm Void Overlord (Huyền Thoại)', rate: '100% (Lần đầu)', amount: '1 Bộ', note: 'Bộ giáp mạnh nhất trò chơi', color: '#a855f7' },
      { item: 'Chìa Khóa Vàng Gacha', rate: '100%', amount: '1 - 2 Khóa', note: 'Mở rương quay trang bị VIP', color: '#ffd43b' },
      { item: 'Kim Cương Quý (Diamonds)', rate: '100%', amount: '35 - 50 💎', note: 'Dùng mua đồ hiếm và nâng cấp sao', color: '#22d3ee' },
      { item: 'Mảnh Giáp Cổ Đại (Armor Fragment)', rate: '100%', amount: '2 - 3 Mảnh', note: 'Nguyên liệu rèn Lò Rèn', color: '#ff6b6b' },
      { item: 'Đầu Lâu Quỷ Hắc Ám (Skulls)', rate: '100%', amount: '8 - 12 💀', note: 'Dùng mua tại Shop Bóng Tối', color: '#f06595' },
      { item: 'Rương Thần Kỹ Năng Hoàng Kim', rate: '100%', amount: '1 Rương', note: 'Mở nâng cấp kỹ năng 1★-10★ tức thì', color: '#ffd43b' },
      { item: 'Kho Tiền Vàng', rate: '100%', amount: '2,500 - 5,000 Xu', note: 'Cộng dồn vào phần thưởng trận đấu', color: '#ffd43b' },
    ],
  },
  sky_fire_dragon: {
    variant: 'sky_fire_dragon',
    name: 'THIÊN HỎA CỰ LONG (SKY FIRE DRAGON)',
    title: 'Thần Long Bay Lượn Bầu Trời Dung Nham',
    dangerRating: 5,
    domain: 'Bầu Trời Dung Nham Inferno Sky',
    lore: 'Con rồng thần bay trên không trung với sải cánh rực lửa khổng lồ trải dài hơn 20 mét. Đuôi rồng quét tạo sóng nhiệt, miệng phun biển lửa thiêu đốt mặt đất từ trên cao. Là nỗi khiếp sợ của mọi cỗ xe thiết giáp trên thảo nguyên lửa.',
    tactics: 'Rồng bay trên không nên bóng đổ của nó phản ánh vị trí thực trên mặt đất. Di chuyển vòng tròn quanh bóng đổ để tránh các vệt lửa quét thẳng hàng và tinh cầu lửa xoay quanh người nó.',
    baseStats: {
      healthTier: '10,500 - 38,000+ HP',
      damageRating: 'Rất Nặng (55 - 95 Dmg/hit)',
      speedClass: 'Bay Lượn Tự Do · Đảo Cánh Cực Nhanh',
      bulletHellDensity: 'Bão lửa quét vệt dài và mưa thiên thạch',
    },
    combatMechanics: [
      {
        name: 'Đuôi Lửa Quét Hậu (Fiery Dragon Tail)',
        desc: 'Đuôi rồng đập mạnh tạo sóng lửa quét ngang phía sau thân xe người chơi.',
        phase: 'Phase 1',
      },
      {
        name: 'Cặp Cầu Lửa Mặt Trời (Solar Fire Spheres)',
        desc: 'Triệu hồi 3 quả cầu lửa xoay quanh người, liên tục phóng tia nhiệt áp về phía xe.',
        phase: 'Phase 1',
      },
      {
        name: 'Thiên Hỏa Cuồng Nộ (Sky Fire Tempest)',
        desc: 'Bay lên cao và dội cơn mưa thiên thạch dung nham dày đặc xuống toàn bộ màn hình.',
        phase: 'Phase 2 (<50% HP)',
      },
    ],
    guaranteedDropTable: [
      { item: 'Giáp Rồng Dragon Mail (Huyền Thoại)', rate: '100% (Lần đầu)', amount: '1 Bộ', note: 'Kháng 40% lửa và tăng sát thương', color: '#ff6b00' },
      { item: 'Chìa Khóa Vàng Gacha', rate: '100%', amount: '1 Khóa', note: 'Quay vũ khí hoặc xe mới', color: '#ffd43b' },
      { item: 'Kim Cương Quý (Diamonds)', rate: '100%', amount: '28 - 40 💎', note: 'Thưởng chiến thắng trùm bay', color: '#22d3ee' },
      { item: 'Mảnh Giáp Cổ Đại', rate: '100%', amount: '1 - 2 Mảnh', note: 'Nguyên liệu rèn quý hiếm', color: '#ff6b6b' },
      { item: 'Đầu Lâu Quỷ (Skulls)', rate: '100%', amount: '6 - 8 💀', note: 'Tiền tệ hắc ám', color: '#f06595' },
      { item: 'Rương Thần Kỹ Năng', rate: '100%', amount: '1 Rương', note: 'Nâng cấp kỹ năng tức thì', color: '#ffd43b' },
      { item: 'Tiền Vàng', rate: '100%', amount: '1,800 - 3,500 Xu', note: 'Thưởng dồi dào', color: '#ffd43b' },
    ],
  },
  boss_fire_dragon: {
    variant: 'boss_fire_dragon',
    name: 'HỎA LONG HOÀNG ĐẾ (FIRE DRAGON EMPEROR)',
    title: 'Chúa Tể Lòng Núi Lửa Magma',
    dangerRating: 4,
    domain: 'Hồ Dung Nham Núi Lửa Magma Chasm',
    lore: 'Được sinh ra từ magma nóng chảy ở độ sâu nghìn trượng dưới vỏ trái đất. Thân phủ lớp vảy đá đỏ rực rỡ, móng vuốt vàng óng có thể xé tan vỏ thép xe tăng chỉ trong một cú tát.',
    tactics: 'Cẩn thận với những đốm tàn nham thạch bay lên từ dưới đất. Khi boss gầm lên chuẩn bị phun lửa, hãy rẽ gấp sang hướng vuông góc với hướng nhìn của nó.',
    baseStats: {
      healthTier: '8,500 - 30,000+ HP',
      damageRating: 'Nặng (48 - 85 Dmg/hit)',
      speedClass: 'Trung bình · Húc càn quét',
      bulletHellDensity: 'Đạn lửa tỏa quạt và vũng nham thạch',
    },
    combatMechanics: [
      {
        name: 'Hỏa Cầu Kép (Twin Flame Salvo)',
        desc: 'Bắn 2 luồng hỏa cầu lớn nổ bung thành các tia lửa nhỏ khi bay hết tầm.',
        phase: 'Phase 1',
      },
      {
        name: 'Vảy Rồng Nham Thạch (Lava Embers)',
        desc: 'Liên tục giải phóng tàn lửa bay lơ lửng gây sát thương khi chạm vào.',
        phase: 'Phase 1',
      },
      {
        name: 'Gầm Rú Địa Chấn (Volcanic Eruption)',
        desc: 'Đập mạnh xuống đất kích hoạt 4 mạch phun dung nham từ dưới lòng đất.',
        phase: 'Phase 2 (<50% HP)',
      },
    ],
    guaranteedDropTable: [
      { item: 'Giáp Rồng Dragon Mail', rate: '100% (Lần đầu)', amount: '1 Bộ', note: 'Tăng HP và giáp kiên cố', color: '#ff6b00' },
      { item: 'Chìa Khóa Vàng Gacha', rate: '100%', amount: '1 Khóa', note: 'Chìa khóa quay may mắn', color: '#ffd43b' },
      { item: 'Kim Cương (Diamonds)', rate: '100%', amount: '22 - 32 💎', note: 'Kim cương nâng cấp', color: '#22d3ee' },
      { item: 'Mảnh Giáp Cổ Đại', rate: '100%', amount: '1 Mảnh', note: 'Dùng đúc đồ', color: '#ff6b6b' },
      { item: 'Đầu Lâu Quỷ', rate: '100%', amount: '5 - 7 💀', note: 'Đầu lâu hắc ám', color: '#f06595' },
      { item: 'Rương Thần Kỹ Năng', rate: '100%', amount: '1 Rương', note: 'Mở kỹ năng siêu cấp', color: '#ffd43b' },
      { item: 'Tiền Vàng', rate: '100%', amount: '1,500 - 2,800 Xu', note: 'Túi tiền vàng lớn', color: '#ffd43b' },
    ],
  },
  boss_grand_knight: {
    variant: 'boss_grand_knight',
    name: 'ĐẠI THÁNH HIỆP SĨ (GOLDEN GRAND KNIGHT)',
    title: 'Hộ Vệ Cổ Đại Hoàng Kim Kiếm Trận',
    dangerRating: 4,
    domain: 'Thánh Điện Cổ Phế Tích Holy Sanctuary',
    lore: 'Vị thủ lĩnh hiệp sĩ cổ đại bị hắc ám tha hóa nhưng vẫn giữ nguyên hoàng kim chiến giáp sáng lóa và kiếm pháp thánh điện tối thượng. Hai thanh đại kiếm thánh thần bay quanh người như những vệ tinh hủy diệt.',
    tactics: 'Tránh xa quỹ đạo bay của hai thanh Thánh Kiếm Hoàng Kim. Kiếm quét ngang màn hình có độ trễ 0.6s hiển thị vệt đỏ, hãy tận dụng thời gian này để lùi xe ra xa.',
    baseStats: {
      healthTier: '9,000 - 32,000+ HP',
      damageRating: 'Nặng (50 - 90 Dmg/hit)',
      speedClass: 'Chậm rãi nhưng lướt kiếm chớp nhoáng',
      bulletHellDensity: 'Kiếm khí thánh quang và đao trận xoay',
    },
    combatMechanics: [
      {
        name: 'Trận Pháp Song Kiếm (Twin Holy Swords)',
        desc: 'Hai thanh đại kiếm thần thánh bay lượn độc lập chém vào đường di chuyển của xe.',
        phase: 'Phase 1',
      },
      {
        name: 'Thánh Kiếm Phán Quyết (Divine Blade Sweep)',
        desc: 'Vung đại kiếm chém một vệt sáng khổng lồ quét ngang nửa màn hình.',
        phase: 'Phase 1',
      },
      {
        name: 'Khiên Thánh Bất Hoại (Holy Shielding)',
        desc: 'Tạo lớp giáp hoàng kim giảm 70% sát thương nhận vào trong 3 giây.',
        phase: 'Phase 2 (<50% HP)',
      },
    ],
    guaranteedDropTable: [
      { item: 'Giáp Rồng Dragon Mail (Hoàng Kim)', rate: '100% (Lần đầu)', amount: '1 Bộ', note: 'Chiến giáp phòng thủ cao', color: '#ffd43b' },
      { item: 'Chìa Khóa Vàng Gacha', rate: '100%', amount: '1 Khóa', note: 'Quay trang bị', color: '#ffd43b' },
      { item: 'Kim Cương (Diamonds)', rate: '100%', amount: '25 - 35 💎', note: 'Kim cương quý', color: '#22d3ee' },
      { item: 'Mảnh Giáp Cổ Đại', rate: '100%', amount: '1 Mảnh', note: 'Rèn trang bị', color: '#ff6b6b' },
      { item: 'Đầu Lâu Quỷ', rate: '100%', amount: '6 - 7 💀', note: 'Đầu lâu', color: '#f06595' },
      { item: 'Rương Thần Kỹ Năng', rate: '100%', amount: '1 Rương', note: 'Nâng cấp kỹ năng', color: '#ffd43b' },
      { item: 'Tiền Vàng', rate: '100%', amount: '1,600 - 3,000 Xu', note: 'Tiền thưởng lớn', color: '#ffd43b' },
    ],
  },
  void_emperor: {
    variant: 'void_emperor',
    name: 'HOÀNG ĐẾ HƯ KHÔNG (VOID EMPEROR)',
    title: 'Kẻ Cai Quản Hư Vô & Bẻ Cong Trọng Lực',
    dangerRating: 5,
    domain: 'Cõi Không Gian Vỡ Vụn The Void Expanse',
    lore: 'Thực thể bí ẩn không có hình dạng cố định, ẩn mình trong bộ áo choàng tím hư ảo. Bốn thiên cầu năng lượng xoay quanh đầu Ngài có thể bẻ cong không-thời gian và bắn ra những mũi giáo hư không xuyên thấu mọi loại giáp.',
    tactics: 'Cẩn thận với 4 quả cầu vệ tinh tím xoay quanh boss. Khi thấy các vệ tinh hội tụ vào giữa, boss sắp phóng đại bác hư không xuyên tâm.',
    baseStats: {
      healthTier: '10,000 - 36,000+ HP',
      damageRating: 'Rất Nặng (55 - 95 Dmg/hit)',
      speedClass: 'Trôi Lơ Lửng · Dịch Chuyển Tức Thời',
      bulletHellDensity: 'Mưa giáo hư không và sóng trọng lực',
    },
    combatMechanics: [
      {
        name: 'Tứ Vệ Tinh Hư Vô (Quad Void Spheres)',
        desc: 'Bốn thiên cầu màu tím bay quanh boss bắn tia năng lượng liên tục.',
        phase: 'Phase 1',
      },
      {
        name: 'Mũi Giáo Không Gian (Void Lances)',
        desc: 'Phóng ra 6 mũi giáo năng lượng tím bay chéo cắt ngang đường di chuyển.',
        phase: 'Phase 1',
      },
      {
        name: 'Vòng Xoáy Hút Hư Vô (Void Singularity)',
        desc: 'Tạo vùng lực hút chân không kéo giật xe người chơi về phía trung tâm boss.',
        phase: 'Phase 2 (<50% HP)',
      },
    ],
    guaranteedDropTable: [
      { item: 'Giáp Void Overlord (Hư Không)', rate: '100% (Lần đầu)', amount: '1 Bộ', note: 'Giáp tối thượng huyền thoại', color: '#a855f7' },
      { item: 'Chìa Khóa Vàng Gacha', rate: '100%', amount: '1 Khóa', note: 'Quay gacha máy vàng', color: '#ffd43b' },
      { item: 'Kim Cương (Diamonds)', rate: '100%', amount: '30 - 45 💎', note: 'Kim cương giá trị cao', color: '#22d3ee' },
      { item: 'Mảnh Giáp Cổ Đại', rate: '100%', amount: '1 - 2 Mảnh', note: 'Mảnh đúc giáp', color: '#ff6b6b' },
      { item: 'Đầu Lâu Quỷ', rate: '100%', amount: '7 - 10 💀', note: 'Đầu lâu hắc ám', color: '#f06595' },
      { item: 'Rương Thần Kỹ Năng', rate: '100%', amount: '1 Rương', note: 'Rương thần hoàng kim', color: '#ffd43b' },
      { item: 'Tiền Vàng', rate: '100%', amount: '2,000 - 4,000 Xu', note: 'Túi vàng khổng lồ', color: '#ffd43b' },
    ],
  },
  inferno_titan: {
    variant: 'inferno_titan',
    name: 'BẠO CHÚA NHAM THẠCH (INFERNO TITAN)',
    title: 'Khổng Lồ Lõi Núi Lửa Dung Nham',
    dangerRating: 4,
    domain: 'Hẻm Núi Nứt Toác Magma Gorge',
    lore: 'Khối nham thạch sống khổng lồ với hai cánh tay hộ pháp bằng đá basalt đen. Mỗi bước chân của Titan làm rung chuyển cả bản đồ và giải phóng những cột lửa cuộn từ lòng đất.',
    tactics: 'Khoảng cách an toàn nhất là giữ cự ly tầm xa. Khi Titan giơ hai tay lên trời, hãy chuẩn bị né cơn mưa sao băng lửa rơi xuống theo vị trí xe.',
    baseStats: {
      healthTier: '9,500 - 34,000+ HP',
      damageRating: 'Rất Nặng (52 - 88 Dmg/hit)',
      speedClass: 'Chậm Chạp · Chấn Động Rung Chuyển',
      bulletHellDensity: 'Mưa thiên thạch lửa và sóng chấn động',
    },
    combatMechanics: [
      {
        name: 'Đập Đất Địa Chấn (Earthquake Slam)',
        desc: 'Đập mạnh hai tay xuống đất tạo sóng xung kích đá lửa tỏa 360 độ.',
        phase: 'Phase 1',
      },
      {
        name: 'Mưa Sao Băng Lửa (Meteor Rain)',
        desc: 'Gọi 8 khối thiên thạch lửa rơi thẳng xuống các vị trí dự đoán xe di chuyển.',
        phase: 'Phase 1',
      },
      {
        name: 'Khiên Magma Nung Chảy (Molten Carapace)',
        desc: 'Kích hoạt lớp nham thạch bao phủ cơ thể đốt cháy quái và phản sát thương cận chiến.',
        phase: 'Phase 2 (<50% HP)',
      },
    ],
    guaranteedDropTable: [
      { item: 'Giáp Magma Carapace', rate: '100% (Lần đầu)', amount: '1 Bộ', note: 'Giáp nham thạch phản sát thương', color: '#ff6b00' },
      { item: 'Chìa Khóa Vàng Gacha', rate: '100%', amount: '1 Khóa', note: 'Chìa khóa gacha', color: '#ffd43b' },
      { item: 'Kim Cương (Diamonds)', rate: '100%', amount: '20 - 30 💎', note: 'Kim cương thưởng', color: '#22d3ee' },
      { item: 'Mảnh Giáp Cổ Đại', rate: '100%', amount: '1 Mảnh', note: 'Mảnh luyện kim', color: '#ff6b6b' },
      { item: 'Đầu Lâu Quỷ', rate: '100%', amount: '5 - 7 💀', note: 'Đầu lâu quỷ', color: '#f06595' },
      { item: 'Rương Thần Kỹ Năng', rate: '100%', amount: '1 Rương', note: 'Rương thần', color: '#ffd43b' },
      { item: 'Tiền Vàng', rate: '100%', amount: '1,400 - 2,600 Xu', note: 'Xu vàng dồi dào', color: '#ffd43b' },
    ],
  },
  shadow_blade: {
    variant: 'shadow_blade',
    name: 'ẢNH ĐAO TƯỚNG QUÂN (SHADOW BLADE)',
    title: 'Kiếm Hào Bóng Đêm Siêu Thanh',
    dangerRating: 4,
    domain: 'Khu Rừng Bóng Ma Twilight Forest',
    lore: 'Sát thủ kiếm đạo nguy hiểm nhất của thế giới ngầm, cầm trên tay cặp song kiếm tím ma mị. Di chuyển với vận tốc mắt thường khó theo kịp, chém ra những nhát đao khí bán nguyệt bay lượn lắt léo.',
    tactics: 'Không bao giờ được dừng xe một chỗ khi đối đầu với Shadow Blade. Giữ xe di chuyển theo đường tròn để tránh đòn lướt kiếm chém xuyên màn hình của nó.',
    baseStats: {
      healthTier: '7,800 - 26,000+ HP',
      damageRating: 'Chí Mạng Cao (45 - 82 Dmg/hit)',
      speedClass: 'Cực Nhanh · Lướt Kiếm Bóng Ma',
      bulletHellDensity: 'Sóng đao tím hình bán nguyệt quét liên hồi',
    },
    combatMechanics: [
      {
        name: 'Song Đao Bán Nguyệt (Crescent Slashes)',
        desc: 'Vung song đao phóng 4 luồng đao khí tím hình bán nguyệt lượn vòng cung.',
        phase: 'Phase 1',
      },
      {
        name: 'Lướt Kiếm Ám Ảnh (Phantom Dash)',
        desc: 'Lướt thẳng tắp về phía người chơi với tốc độ siêu thanh để lại bóng mờ.',
        phase: 'Phase 1',
      },
      {
        name: 'Ảo Ảnh Tứ Đao (Shadow Mirage Storm)',
        desc: 'Tạo ảo ảnh phóng 12 đao khí tím tỏa tròn 360 độ từ mọi hướng.',
        phase: 'Phase 2 (<50% HP)',
      },
    ],
    guaranteedDropTable: [
      { item: 'Áo Choàng Shadow Cloak', rate: '100% (Lần đầu)', amount: '1 Chiếc', note: 'Tăng tốc độ chạy và né đòn', color: '#b197fc' },
      { item: 'Chìa Khóa Vàng Gacha', rate: '100%', amount: '1 Khóa', note: 'Chìa khóa gacha', color: '#ffd43b' },
      { item: 'Kim Cương (Diamonds)', rate: '100%', amount: '18 - 28 💎', note: 'Kim cương thưởng', color: '#22d3ee' },
      { item: 'Mảnh Giáp Cổ Đại', rate: '100%', amount: '1 Mảnh', note: 'Mảnh rèn', color: '#ff6b6b' },
      { item: 'Đầu Lâu Quỷ', rate: '100%', amount: '5 - 6 💀', note: 'Đầu lâu', color: '#f06595' },
      { item: 'Rương Thần Kỹ Năng', rate: '100%', amount: '1 Rương', note: 'Rương thần', color: '#ffd43b' },
      { item: 'Tiền Vàng', rate: '100%', amount: '1,300 - 2,400 Xu', note: 'Tiền vàng', color: '#ffd43b' },
    ],
  },
  lich_king: {
    variant: 'lich_king',
    name: 'VU YÊU BẤT TỬ (IMMORTAL LICH KING)',
    title: 'Pháp Sư Băng Giá Bất Tử Cổ Đại',
    dangerRating: 4,
    domain: 'Lăng Mộ Băng Giá Cryo Tomb',
    lore: 'Pháp sư bất tử ngự trị trong lăng mộ băng giá vĩnh hằng. Ba viên bảo ngọc băng xanh xoay quanh đầu bảo vệ Ngài khỏi sát thương, đồng thời liên tục triệu hồi bão tuyết và vòng tròn sương giá băng hà.',
    tactics: 'Bắn phá từ xa để tránh vòng tròn bảo ngọc xoay quanh boss. Khi thấy boss giơ trượng tích tụ năng lượng xanh lam, hãy chuẩn bị né cụm gai băng phóng tỏa xoắn ốc.',
    baseStats: {
      healthTier: '8,200 - 28,000+ HP',
      damageRating: 'Băng Hàn (42 - 78 Dmg/hit)',
      speedClass: 'Trôi Chậm Rãi · Phòng Thủ Phép Thuật',
      bulletHellDensity: 'Gai băng xoắn ốc và vòng bảo hộ tinh thể',
    },
    combatMechanics: [
      {
        name: 'Tam Ngọc Hộ Mệnh (Orbiting Frost Crystals)',
        desc: '3 khối tinh thể băng xoay quanh chắn đạn và gây sát thương khi chạm phải.',
        phase: 'Phase 1',
      },
      {
        name: 'Gai Băng Xoắn Ốc (Spiral Ice Shards)',
        desc: 'Phóng hàng chục mảnh băng xoay tròn theo đường xoắn ốc tỏa rộng ra ngoài.',
        phase: 'Phase 1',
      },
      {
        name: 'Vòng Tròn Sương Giá (Frost Nova Ring)',
        desc: 'Bung sóng băng giá làm đông cứng và giảm 50% tốc độ di chuyển của xe.',
        phase: 'Phase 2 (<50% HP)',
      },
    ],
    guaranteedDropTable: [
      { item: 'Khiên Băng Frost Aegis', rate: '100% (Lần đầu)', amount: '1 Bộ', note: 'Kháng băng và tạo lá chắn sương giá', color: '#74c0fc' },
      { item: 'Chìa Khóa Vàng Gacha', rate: '100%', amount: '1 Khóa', note: 'Mở rương gacha', color: '#ffd43b' },
      { item: 'Kim Cương (Diamonds)', rate: '100%', amount: '18 - 26 💎', note: 'Kim cương', color: '#22d3ee' },
      { item: 'Mảnh Giáp Cổ Đại', rate: '100%', amount: '1 Mảnh', note: 'Mảnh giáp', color: '#ff6b6b' },
      { item: 'Đầu Lâu Quỷ', rate: '100%', amount: '5 - 6 💀', note: 'Đầu lâu', color: '#f06595' },
      { item: 'Rương Thần Kỹ Năng', rate: '100%', amount: '1 Rương', note: 'Nâng cấp chiêu thức', color: '#ffd43b' },
      { item: 'Tiền Vàng', rate: '100%', amount: '1,200 - 2,200 Xu', note: 'Tiền thưởng', color: '#ffd43b' },
    ],
  },
  venom_hydra: {
    variant: 'venom_hydra',
    name: 'CỬU ĐẦU ĐỘC XÀ (VENOM HYDRA)',
    title: 'Mãng Xà Ngàn Năm Đầm Lầy Chết Chóc',
    dangerRating: 4,
    domain: 'Đầm Lầy Độc Tố Toxic Swamps',
    lore: 'Mãng xà nhiều đầu khổng lồ ngâm mình trong vũng bùn axit ăn mòn. Hai đầu rắn phụ ở hai bên sườn liên tục phun nọc độc tím, tạo ra các bãi độc nhầy nhụa làm ăn mòn lớp giáp kim loại của xe.',
    tactics: 'Tránh đi vào các vũng độc tím trên mặt đất vì chúng gây sát thương độc liên tục. Giữ xe di chuyển vòng ngoài để né đòn phun nọc độc chùm của các đầu phụ.',
    baseStats: {
      healthTier: '8,800 - 31,000+ HP',
      damageRating: 'Độc Tố Ăn Mòn (44 - 76 Dmg + Độc)',
      speedClass: 'Trườn Nhanh Trong Đầm Lầy',
      bulletHellDensity: 'Bãi độc lỏng và gai độc tím bay tỏa',
    },
    combatMechanics: [
      {
        name: 'Đầu Rắn Phụ Phun Độc (Flanking Serpent Heads)',
        desc: 'Hai đầu rắn phụ lắc lư hai bên liên tục bắn đạn độc tím về phía người chơi.',
        phase: 'Phase 1',
      },
      {
        name: 'Vũng Đầm Lầy Axit (Acid Swamp Pools)',
        desc: 'Nhổ ra các bãi dịch độc bám trên mặt đường gây sát thương ăn mòn theo giây.',
        phase: 'Phase 1',
      },
      {
        name: 'Mưa Gai Độc Tím (Toxic Spike Burst)',
        desc: 'Bung toàn bộ vảy rắn bắn ra 24 gai độc màu tím bay rợp trời.',
        phase: 'Phase 2 (<50% HP)',
      },
    ],
    guaranteedDropTable: [
      { item: 'Khiên Băng Frost Aegis (Kháng Độc)', rate: '100% (Lần đầu)', amount: '1 Bộ', note: 'Giáp kháng độc tố và sương lạnh', color: '#69db7c' },
      { item: 'Chìa Khóa Vàng Gacha', rate: '100%', amount: '1 Khóa', note: 'Chìa khóa gacha', color: '#ffd43b' },
      { item: 'Kim Cương (Diamonds)', rate: '100%', amount: '19 - 28 💎', note: 'Kim cương', color: '#22d3ee' },
      { item: 'Mảnh Giáp Cổ Đại', rate: '100%', amount: '1 Mảnh', note: 'Mảnh giáp', color: '#ff6b6b' },
      { item: 'Đầu Lâu Quỷ', rate: '100%', amount: '5 - 7 💀', note: 'Đầu lâu', color: '#f06595' },
      { item: 'Rương Thần Kỹ Năng', rate: '100%', amount: '1 Rương', note: 'Rương thần', color: '#ffd43b' },
      { item: 'Tiền Vàng', rate: '100%', amount: '1,350 - 2,500 Xu', note: 'Tiền vàng', color: '#ffd43b' },
    ],
  },
  overlord: {
    variant: 'overlord',
    name: 'MA VƯƠNG THỐNG TRỊ (ARCH DEMON OVERLORD)',
    title: 'Thủ Lĩnh Quân Đoàn Quỷ Tiên Phong',
    dangerRating: 3,
    domain: 'Cánh Cổng Địa Ngục Đầu Tiên The Gate of Agony',
    lore: 'Vị tướng quỷ đầu tiên dẫn đầu cuộc xâm lăng vào vùng đất Lands of Blight. Sở hữu đôi sừng quỷ cong vút và đôi cánh đỏ thẫm đập nhịp nhàng, Ngài có thể bắn ra 8 đến 12 quả hỏa cầu bóng tối xoay hướng liên tục.',
    tactics: 'Boss có xu hướng lao húc thẳng sau khi bắn xong loạt đạn 12 hướng. Khi thấy boss khựng lại nhấp nháy đỏ, hãy bẻ lái gấp sang trái hoặc phải để né đòn húc trực diện.',
    baseStats: {
      healthTier: '6,500 - 22,000+ HP (Xuất hiện sớm từ Wave 3-5)',
      damageRating: 'Trung bình-Nặng (38 - 68 Dmg/hit)',
      speedClass: 'Trung bình · Lao húc càn quét',
      bulletHellDensity: '8-12 hướng hỏa cầu bóng tối tỏa quạt',
    },
    combatMechanics: [
      {
        name: 'Hỏa Cầu 12 Hướng (12-Way Dark Fireballs)',
        desc: 'Bắn 12 quả cầu lửa bóng tối tỏa đều 360 độ quanh người.',
        phase: 'Phase 1',
      },
      {
        name: 'Lao Húc Ma Quỷ (Demon Charge)',
        desc: 'Tăng tốc lao húc trực diện về phía trước nghiền nát mọi thứ cản đường.',
        phase: 'Phase 1',
      },
      {
        name: 'Cuồng Nộ Huyết Tế (Blood Frenzy)',
        desc: 'Tăng 35% tốc độ bắn và tốc độ di chuyển khi máu giảm xuống dưới 50%.',
        phase: 'Phase 2 (<50% HP)',
      },
    ],
    guaranteedDropTable: [
      { item: 'Giáp Demon Plate (Ma Vương)', rate: '100% (Lần đầu)', amount: '1 Bộ', note: 'Giáp tấm quỷ tăng máu và giáp cứng', color: '#e03131' },
      { item: 'Chìa Khóa Vàng Gacha', rate: '100%', amount: '1 Khóa', note: 'Chìa khóa quay may mắn', color: '#ffd43b' },
      { item: 'Kim Cương (Diamonds)', rate: '100%', amount: '15 - 25 💎', note: 'Kim cương thưởng', color: '#22d3ee' },
      { item: 'Mảnh Giáp Cổ Đại', rate: '100%', amount: '1 Mảnh', note: 'Mảnh rèn lò rèn', color: '#ff6b6b' },
      { item: 'Đầu Lâu Quỷ', rate: '100%', amount: '5 💀', note: 'Đầu lâu quỷ', color: '#f06595' },
      { item: 'Rương Thần Kỹ Năng', rate: '100%', amount: '1 Rương', note: 'Mở kỹ năng tức thì', color: '#ffd43b' },
      { item: 'Tiền Vàng', rate: '100%', amount: '1,000 - 1,800 Xu', note: 'Tiền vàng thưởng', color: '#ffd43b' },
    ],
  },
};
