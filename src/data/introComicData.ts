import {
  BiomeId,
  BossVariant,
  EnemyArchetype,
  FacingDir,
  GunId,
  HeroId,
  ShieldId,
  VehicleId,
} from '../types/game';

export type ComicLayoutVariant =
  | 'manga-quad'
  | 'action-five'
  | 'story-five'
  | 'climax-five'
  | 'duo-split'
  | 'hero-top'
  | 'cinema-trio'
  | 'climax-spread';

export type ComicBackdropType =
  | 'peaceful_kingdom'
  | 'sky_rift'
  | 'blight_wasteland'
  | 'citadel'
  | 'emerald_forest'
  | 'twilight_alley'
  | 'arcana_tower'
  | 'holy_cathedral'
  | 'celestial_sun'
  | 'abyss_throne'
  | 'garage_arsenal'
  | 'ancient_forge'
  | 'mystery_core'
  | 'mystery_chest'
  | 'mystery_shop'
  | 'mystery_twins'
  | 'mystery_gacha'
  | 'boss_gate'
  | 'demon_rebirth'
  | 'portal_finale';

export interface ComicBubble {
  speaker: string;
  text: string;
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  tone?: 'hero' | 'dark' | 'divine' | 'mystery' | 'comedy';
}

export interface ComicSceneConfig {
  backdrop: ComicBackdropType;
  biomeId?: BiomeId;
  accentColor: string;
  heroes?: Array<{
    id: HeroId;
    xPct: number;
    yPct: number;
    dir?: FacingDir;
    scale?: number;
    stars?: number;
    darkWings?: boolean;
    darkAura?: boolean;
  }>;
  enemies?: Array<{
    archetype: EnemyArchetype;
    bossVariant?: BossVariant;
    xPct: number;
    yPct: number;
    facingX?: 1 | -1;
    scale?: number;
  }>;
  vehicles?: Array<{
    id: VehicleId;
    xPct: number;
    yPct: number;
    scale?: number;
    dir?: FacingDir;
    stars?: number;
  }>;
  guns?: Array<{
    id: GunId;
    xPct: number;
    yPct: number;
    scale?: number;
    rot?: number;
  }>;
  shields?: Array<{
    id: ShieldId;
    xPct: number;
    yPct: number;
    scale?: number;
  }>;
  attachments?: Record<string, boolean>;
  mysteryNumber?: 1 | 2 | 3 | 4 | 5;
  isPortalFinale?: boolean;
  speedLines?: boolean;
  lightning?: boolean;
  embers?: boolean;
  ashSnow?: boolean;
  rain?: boolean;
  slashArcs?: boolean;
  energyBeam?: boolean;
  magicRunes?: boolean;
}

export type ComicCueSound =
  | 'thunder'
  | 'slash'
  | 'explosion'
  | 'magic'
  | 'roar'
  | 'mystery'
  | 'divine'
  | 'gunfire'
  | 'forge'
  | 'jackpot';

export interface ComicPanelSpec {
  id: string;
  sceneTag?: string;
  caption: string;
  sfx?: string;
  sfxColor?: string;
  sfxSound?: ComicCueSound;
  bubbles?: ComicBubble[];
  isPortalFinale?: boolean;
  tilt?: 'left' | 'right' | 'none';
  scene: ComicSceneConfig;
}

export interface IntroComicPage {
  pageNumber: number;
  chapterLabel: string;
  title: string;
  subtitle: string;
  layout: ComicLayoutVariant;
  accentColor: string;
  cueSound?: ComicCueSound;
  secretNote?: {
    title: string;
    detail: string;
  };
  isMysteryPage?: 1 | 2 | 3 | 4 | 5;
  panels: ComicPanelSpec[];
}

export const INTRO_COMIC_PAGES: IntroComicPage[] = [
  // === TRANG 01 ===
  {
    pageNumber: 1,
    chapterLabel: 'Hồi I · Bình Minh Cuối Trước Cơn Bão',
    title: 'Lời Thề Dưới Năm Thánh Ấn',
    subtitle: 'Ngày mà hòa bình tưởng chừng kéo dài mãi mãi... cho tới khoảnh khắc đồng hồ ngừng quay',
    layout: 'manga-quad',
    accentColor: '#ffd43b',
    cueSound: 'divine',
    secretNote: {
      title: 'Bút Ký Cổ Đại · Năm Thứ 0',
      detail: 'Năm Thánh Ấn được rèn từ năm giọt máu của các vị thần khai thiên — mỗi ấn giam giữ một tầng sâu Địa Ngục. Không ai ngờ thứ đầu tiên làm rạn ấn lại là bàn tay của chính người bảo vệ.',
    },
    panels: [
      {
        id: 'p1_1',
        sceneTag: 'KINH ĐÔ AETHEL · BUỔI SÁNG BÌNH YÊN',
        caption: 'Suốt một ngàn năm, bầu trời Aethel lấp lánh dưới Năm Thánh Ấn Vàng. Người dân tin Địa Ngục chỉ là chuyện cổ tích dọa trẻ con.',
        sfx: 'VĨNH HẰNG...',
        sfxColor: '#ffd43b',
        tilt: 'left',
        bubbles: [
          {
            speaker: 'Paladin (Lính Gác Trẻ)',
            text: 'Chà, ca trực thứ 400 không có nổi một con slime! Chắc kiếp này bọn mình thất nghiệp mất.',
            position: 'top-left',
            tone: 'hero',
          },
        ],
        scene: {
          backdrop: 'peaceful_kingdom',
          biomeId: 'ocean',
          accentColor: '#ffd43b',
          magicRunes: true,
          heroes: [
            { id: 'paladin', xPct: 0.34, yPct: 0.64, dir: 'right', scale: 2.8, stars: 2 },
            { id: 'warrior', xPct: 0.66, yPct: 0.64, dir: 'left', scale: 2.8, stars: 2 },
          ],
        },
      },
      {
        id: 'p1_2',
        sceneTag: 'SÂN TẬP HOÀNG GIA · SỰ CỐ NHO NHỎ',
        caption: 'Để chứng minh "phép thuật cổ đại vẫn bén lắm", chàng pháp sư tập sự Wizard vung trượng... đốt trụi luôn nồi cháo sáng của Warrior.',
        sfx: 'PHỤT! XÈO!',
        sfxColor: '#ff922b',
        sfxSound: 'explosion',
        tilt: 'right',
        bubbles: [
          {
            speaker: 'Warrior',
            text: 'Ê WIZARD! Bữa sáng của ta mới hầm 3 tiếng đó!!',
            position: 'top-right',
            tone: 'comedy',
          },
          {
            speaker: 'Wizard',
            text: 'Khụ... tại gió thổi lệch tọa độ phép thuật thôi mà!',
            position: 'bottom-left',
            tone: 'comedy',
          },
        ],
        scene: {
          backdrop: 'peaceful_kingdom',
          accentColor: '#ff922b',
          embers: true,
          heroes: [
            { id: 'warrior', xPct: 0.32, yPct: 0.66, dir: 'right', scale: 2.8 },
            { id: 'wizard', xPct: 0.68, yPct: 0.66, dir: 'left', scale: 2.8 },
          ],
        },
      },
      {
        id: 'p1_3',
        sceneTag: 'TẦNG SÂU THE NETHER CORE',
        caption: 'Họ không biết rằng, mười vạn dặm dưới chân họ, Ma Vương Overlord vừa mở trừng đôi mắt đỏ rực sau một thiên niên kỷ im lìm.',
        sfx: 'THÌNH THỊCH...',
        sfxColor: '#ff2a4b',
        sfxSound: 'roar',
        bubbles: [
          {
            speaker: 'Ma Vương Overlord',
            text: 'Cứ cười nốt hôm nay đi lũ phàm nhân... Chỉ còn 3 giây nữa thôi.',
            position: 'bottom-right',
            tone: 'dark',
          },
        ],
        scene: {
          backdrop: 'abyss_throne',
          accentColor: '#ff2a4b',
          embers: true,
          enemies: [
            { archetype: 'boss', bossVariant: 'overlord', xPct: 0.52, yPct: 0.56, facingX: -1, scale: 0.86 },
          ],
        },
      },
      {
        id: 'p1_4',
        sceneTag: 'ĐÊM ĐÓ · TIẾNG NỨT ĐẦU TIÊN',
        caption: 'Đúng khoảnh khắc tiếng chuông nửa đêm vừa dứt, không một tiếng sấm báo trước — Thánh Ấn thứ nhất tự nứt làm đôi từ lõi!',
        sfx: 'RẮC...!!',
        sfxColor: '#e599f7',
        sfxSound: 'mystery',
        bubbles: [
          {
            speaker: 'Wizard (Linh Cảm Lạnh Gáy)',
            text: 'Khoan đã... vết nứt này... không phải bị đánh từ dưới lên?!',
            position: 'top-left',
            tone: 'mystery',
          },
        ],
        scene: {
          backdrop: 'sky_rift',
          accentColor: '#cc5de8',
          magicRunes: true,
          lightning: true,
          heroes: [{ id: 'wizard', xPct: 0.28, yPct: 0.68, dir: 'up', scale: 2.5 }],
        },
      },
    ],
  },

  // === TRANG 02 ===
  {
    pageNumber: 2,
    chapterLabel: 'Hồi I · Bình Minh Cuối Trước Cơn Bão',
    title: 'Đêm Nguyệt Thực Xé Toạc Bầu Trời',
    subtitle: 'Từ vết rách tím-đỏ trên tầng mây, vùng đất chết Lands of Blight chính thức khai sinh',
    layout: 'action-five',
    accentColor: '#ff2a4b',
    cueSound: 'thunder',
    panels: [
      {
        id: 'p2_1',
        sceneTag: '00:01 · VẾT RÁCH VẠN DẶM',
        caption: 'Vết nứt bùng nổ thành cơn bão nguyệt thực đỏ máu! Hoàng Đế Hư Không thò bàn tay khổng lồ xé toang vòm trời Aethel.',
        sfx: 'KRAKKKKKK!!',
        sfxColor: '#ff2a4b',
        sfxSound: 'thunder',
        bubbles: [
          {
            speaker: 'Hoàng Đế Hư Không',
            text: 'Hít hà đi lũ sâu bọ... Đây là mùi vị của sự tuyệt chủng!',
            position: 'top-right',
            tone: 'dark',
          },
        ],
        scene: {
          backdrop: 'sky_rift',
          accentColor: '#ff2a4b',
          speedLines: true,
          lightning: true,
          embers: true,
          enemies: [
            { archetype: 'boss', bossVariant: 'void_emperor', xPct: 0.54, yPct: 0.52, facingX: -1, scale: 0.9 },
          ],
        },
      },
      {
        id: 'p2_2',
        sceneTag: 'MƯA TRO & DỊCH BLIGHT',
        caption: 'Mưa axit đen kịt trút xuống: đồng cỏ xanh hóa sa mạc khô khốc, biển lớn đóng băng trong tiếng gào thét của hàng vạn sinh linh.',
        sfx: 'XÈOOOO!!',
        sfxColor: '#cc5de8',
        scene: {
          backdrop: 'blight_wasteland',
          biomeId: 'inferno',
          accentColor: '#cc5de8',
          rain: true,
          embers: true,
          enemies: [
            { archetype: 'zombie', xPct: 0.3, yPct: 0.68, facingX: 1 },
            { archetype: 'blood_bat', xPct: 0.72, yPct: 0.38, facingX: -1 },
          ],
        },
      },
      {
        id: 'p2_3',
        sceneTag: 'RỪNG EMERALD · KHÓI LỬA',
        caption: 'Ở phía Nam, Ranger phóng ngựa quay về chỉ kịp thấy ngôi làng yên bình của mình chìm trong biển lửa rồng.',
        sfx: 'RẦM!!',
        sfxColor: '#ff922b',
        bubbles: [
          {
            speaker: 'Ranger (Hét Khản Giọng)',
            text: 'Mẹ ơi! Em gái ơi!! Cầm cự đi — anh về rồi đây!!',
            position: 'bottom-left',
            tone: 'hero',
          },
        ],
        scene: {
          backdrop: 'emerald_forest',
          accentColor: '#ff922b',
          embers: true,
          ashSnow: true,
          heroes: [{ id: 'ranger', xPct: 0.36, yPct: 0.64, dir: 'right', scale: 2.9 }],
        },
      },
      {
        id: 'p2_4',
        sceneTag: 'TÀN TÍCH HOÀNG THÀNH',
        caption: 'Nồi cháo sáng nay vừa đổ, chỉ vài giờ sau cả quảng trường đã biến thành nghĩa địa. Warrior nhặt thanh kiếm gãy lên giữa màn mưa tro.',
        sfx: 'TÍCH... TÍCH...',
        sfxColor: '#94a3b8',
        scene: {
          backdrop: 'citadel',
          accentColor: '#94a3b8',
          rain: true,
          ashSnow: true,
          heroes: [{ id: 'warrior', xPct: 0.5, yPct: 0.66, dir: 'down', scale: 2.9 }],
        },
      },
      {
        id: 'p2_5',
        sceneTag: 'QUYẾT ĐỊNH SINH TỬ',
        caption: 'Chân trần chạy không kịp bầy quái! Warrior cùng những kẻ sống sót hàn thép lên khung xe tuần tra cũ — Chiến Xa đầu tiên nổ máy!',
        sfx: 'BRỪMMMMMM!!',
        sfxColor: '#ffd43b',
        sfxSound: 'roar',
        bubbles: [
          {
            speaker: 'Warrior',
            text: 'Ai còn thở thì leo lên xe! Đêm nay chúng ta phá vòng vây!',
            position: 'top-left',
            tone: 'hero',
          },
        ],
        scene: {
          backdrop: 'citadel',
          accentColor: '#ffd43b',
          speedLines: true,
          heroes: [{ id: 'warrior', xPct: 0.32, yPct: 0.62, dir: 'right', scale: 2.7 }],
          vehicles: [{ id: 'buggy_scout', xPct: 0.68, yPct: 0.66, scale: 2.35, dir: 'right' }],
        },
      },
    ],
  },

  // === TRANG 03 ===
  {
    pageNumber: 3,
    chapterLabel: 'Hồi I · Bình Minh Cuối Trước Cơn Bão',
    title: 'Thủy Triều Mười Hai Chủng Tộc Quỷ',
    subtitle: 'Trận càn quét đầu tiên ngoài ngoại ô — vừa kinh hoàng vừa... rối loạn đội hình',
    layout: 'story-five',
    accentColor: '#a9e34b',
    cueSound: 'roar',
    panels: [
      {
        id: 'p3_1',
        sceneTag: 'TUYẾN ĐƯỜNG QUỐC LỘ VỠ NÁT',
        caption: 'Chưa đi nổi hai dặm, mặt đường nứt toác! Zombie Bệnh Dịch, Khô Lâu Khiên Thép và Slime Axit trồi lên như nấm sau mưa.',
        sfx: 'GRÀOOOO!!',
        sfxColor: '#a9e34b',
        sfxSound: 'roar',
        scene: {
          backdrop: 'blight_wasteland',
          biomeId: 'desert',
          accentColor: '#a9e34b',
          enemies: [
            { archetype: 'zombie', xPct: 0.25, yPct: 0.64, facingX: 1 },
            { archetype: 'skeleton_knight', xPct: 0.54, yPct: 0.64, facingX: -1 },
            { archetype: 'slime_venom', xPct: 0.8, yPct: 0.68, facingX: -1 },
          ],
        },
      },
      {
        id: 'p3_2',
        sceneTag: 'TAI NẠN NGHỀ NGHIỆP CỦA LŨ QUÁI',
        caption: 'Trong lúc bầy quái gầm rú đầy uy nghiêm, tên Goblin Bomber mắt cận lại ném nhầm thùng thuốc nổ trúng ngay đầu... đội bạn Khô Lâu.',
        sfx: 'BỤP!! Á Á Á!!',
        sfxColor: '#ffd43b',
        sfxSound: 'explosion',
        bubbles: [
          {
            speaker: 'Skeleton Knight',
            text: 'ĐỒ MÙ MẮT! Xe người ta ở bên TRÁI cơ mà!!',
            position: 'top-left',
            tone: 'comedy',
          },
          {
            speaker: 'Goblin Bomber',
            text: 'Ớ... xin lỗi đại ca, thùng này trơn quá!!',
            position: 'bottom-right',
            tone: 'comedy',
          },
        ],
        scene: {
          backdrop: 'blight_wasteland',
          accentColor: '#ffd43b',
          embers: true,
          enemies: [
            { archetype: 'bomber_mob', xPct: 0.34, yPct: 0.66, facingX: 1 },
            { archetype: 'skeleton_knight', xPct: 0.68, yPct: 0.64, facingX: -1 },
          ],
        },
      },
      {
        id: 'p3_3',
        sceneTag: 'HIỂM HỌA THỰC SỰ XUẤT HIỆN',
        caption: 'Tiếng cười tắt ngấm ngay tức khắc khi Cự Thần Đá và Băng Hồn Lãnh Nguyệt bước ra khỏi sương mù, ném tảng đá nghiền nát chiếc xe hộ tống số 2!',
        sfx: 'RẦMMMMMM!!',
        sfxColor: '#74c0fc',
        sfxSound: 'thunder',
        scene: {
          backdrop: 'blight_wasteland',
          biomeId: 'ice',
          accentColor: '#74c0fc',
          ashSnow: true,
          speedLines: true,
          enemies: [
            { archetype: 'golem_stone', xPct: 0.36, yPct: 0.62, facingX: 1 },
            { archetype: 'frost_wraith', xPct: 0.72, yPct: 0.48, facingX: -1 },
          ],
        },
      },
      {
        id: 'p3_4',
        sceneTag: 'PHÁO ĐÀI BẮC · ĐOÀN TỊ NẠN',
        caption: 'Dòng người tị nạn kẹt cứng trước cổng Pháo Đài Bắc. Nếu không có ai đứng lại chặn đường mười phút, toàn bộ trẻ em và người già sẽ bị xé xác.',
        sfx: 'HÃY CHẠY ĐI!!',
        sfxColor: '#ff6b6b',
        scene: {
          backdrop: 'citadel',
          accentColor: '#ff6b6b',
          rain: true,
          ashSnow: true,
          enemies: [
            { archetype: 'brute', xPct: 0.74, yPct: 0.64, facingX: -1 },
            { archetype: 'necromancer_mob', xPct: 0.28, yPct: 0.56, facingX: 1 },
          ],
        },
      },
      {
        id: 'p3_5',
        sceneTag: 'BƯỚC CHÂN RA KHỎI XE',
        caption: 'Warrior tháo dây an toàn, vỗ vai người bạn thân kiêm Đội Phó Kael rồi nhảy xuống khỏi xe giữa tiếng còi báo tử.',
        bubbles: [
          {
            speaker: 'Warrior',
            text: 'Kael, đưa đoàn dân vào thành trước! Ta giữ cửa 10 phút rồi chạy vào sau!',
            position: 'top-right',
            tone: 'hero',
          },
        ],
        scene: {
          backdrop: 'citadel',
          accentColor: '#ff922b',
          heroes: [{ id: 'warrior', xPct: 0.52, yPct: 0.64, dir: 'right', scale: 3.1, stars: 3 }],
          shields: [{ id: 'iron_kite', xPct: 0.74, yPct: 0.64, scale: 2.2 }],
        },
      },
    ],
  },

  // === TRANG 04 ===
  {
    pageNumber: 4,
    chapterLabel: 'Hồi II · Nước Mắt & Tiếng Cười Của Bảy Chiến Thần',
    title: 'Warrior · Bảy Ngày Đêm Ở Cổng Bắc',
    subtitle: 'Người đàn ông cười khi áo giáp nứt toác — và khóc lần duy nhất khi cánh cổng sập xuống',
    layout: 'manga-quad',
    accentColor: '#ff922b',
    cueSound: 'slash',
    panels: [
      {
        id: 'p4_1',
        sceneTag: 'NGÀY THỨ 4 · DƯỚI MƯA TÊN',
        caption: '10 phút kéo dài thành 7 ngày đêm. Khi bầy quái vây kín chân tường, Warrior vẫn cố pha trò để đám lính trẻ khỏi run sợ.',
        sfx: 'KENGGGG!!',
        sfxColor: '#ffd43b',
        sfxSound: 'slash',
        bubbles: [
          {
            speaker: 'Warrior',
            text: 'Này lũ quỷ! Đánh nhẹ tay thôi — tiền sửa bộ giáp này đắt hơn lương cả năm của ta đó!',
            position: 'top-right',
            tone: 'comedy',
          },
        ],
        scene: {
          backdrop: 'citadel',
          accentColor: '#ff922b',
          speedLines: true,
          slashArcs: true,
          heroes: [{ id: 'warrior', xPct: 0.36, yPct: 0.64, dir: 'right', scale: 3.2, stars: 4 }],
          enemies: [{ archetype: 'brute', xPct: 0.72, yPct: 0.64, facingX: -1 }],
        },
      },
      {
        id: 'p4_2',
        sceneTag: 'NGÀY THỨ 7 · KHI KHIÊN VỠ VỤN',
        caption: 'Đến đêm thứ 7, cánh tay trái của Warrior tê dại, thanh kiếm sứt mẻ. Đội Phó Kael bất ngờ lao ngược từ cổng thành ra giữa vòng vây!',
        sfx: 'CHẮN!!',
        sfxColor: '#74c0fc',
        bubbles: [
          {
            speaker: 'Đội Phó Kael',
            text: 'Đồ ngốc! Cậu tưởng cậu có quyền làm anh hùng một mình sao?!',
            position: 'top-left',
            tone: 'hero',
          },
        ],
        scene: {
          backdrop: 'citadel',
          accentColor: '#74c0fc',
          embers: true,
          heroes: [{ id: 'warrior', xPct: 0.48, yPct: 0.64, dir: 'left', scale: 3.0, stars: 4 }],
          shields: [{ id: 'steel_tower', xPct: 0.72, yPct: 0.62, scale: 2.3 }],
        },
      },
      {
        id: 'p4_3',
        sceneTag: 'KHOẢNH KHẮC VĨNH BIỆT',
        caption: 'Trước khi quả cầu lửa của Overlord kịp nổ, Kael đẩy mạnh Warrior lùi vào bên trong khe cửa sắt — rồi tự tay giật đứt cần gạt khóa cổng từ BÊN NGOÀI.',
        sfx: 'RẦMMMM... CẠCH!',
        sfxColor: '#ff4d6d',
        sfxSound: 'explosion',
        bubbles: [
          {
            speaker: 'Đội Phó Kael (Mỉm Cười)',
            text: 'Bữa cháo sáng... nợ cậu lần sau nhé, chiến hữu. Sống tiếp thay phần tớ...',
            position: 'bottom-left',
            tone: 'dark',
          },
        ],
        scene: {
          backdrop: 'abyss_throne',
          accentColor: '#ff4d6d',
          rain: true,
          embers: true,
          ashSnow: true,
          heroes: [{ id: 'warrior', xPct: 0.28, yPct: 0.66, dir: 'right', scale: 2.7 }],
        },
      },
      {
        id: 'p4_4',
        sceneTag: 'CUỒNG NỘ TRẢM [Q] THỨC TỈNH',
        caption: 'Tiếng gầm xé trời của Warrior đánh thức huyết mạch Cuồng Nộ Trảm. Anh lao qua bức tường, một nhát kiếm chẻ đôi cả sư đoàn quái trước cổng!',
        sfx: 'XOẸTTTTTTTT!!',
        sfxColor: '#ffd43b',
        sfxSound: 'slash',
        bubbles: [
          {
            speaker: 'Warrior',
            text: 'KHÔNG MỘT AI ĐƯỢC PHÉP CHẾT TRƯỚC MẶT TA NỮA!!',
            position: 'top-left',
            tone: 'hero',
          },
        ],
        scene: {
          backdrop: 'citadel',
          accentColor: '#ffd43b',
          slashArcs: true,
          speedLines: true,
          heroes: [{ id: 'warrior', xPct: 0.45, yPct: 0.62, dir: 'right', scale: 3.4, stars: 5 }],
          guns: [{ id: 'pistol_silver', xPct: 0.78, yPct: 0.6, scale: 2.2 }],
        },
      },
    ],
  },

  // === TRANG 05 ===
  {
    pageNumber: 5,
    chapterLabel: 'Hồi II · Nước Mắt & Tiếng Cười Của Bảy Chiến Thần',
    title: 'Ranger · Mầm Xanh Giữa Rừng Tro Tàn',
    subtitle: 'Từ đống tro tàn quê hương, mũi tên phong linh tìm thấy người đồng hành đầu tiên',
    layout: 'story-five',
    accentColor: '#51cf66',
    cueSound: 'slash',
    panels: [
      {
        id: 'p5_1',
        sceneTag: 'TÀN TÍCH RỪNG EMERALD',
        caption: 'Rời Pháo Đài Bắc đi tìm viện binh, Warrior bước vào khu rừng Emerald cháy đen — nơi Ranger đang quỳ lặng lẽ bên chiếc khăn choàng rách của em gái.',
        sfx: 'XÀO XẠC...',
        sfxColor: '#8ce99a',
        scene: {
          backdrop: 'emerald_forest',
          accentColor: '#51cf66',
          rain: true,
          ashSnow: true,
          heroes: [{ id: 'ranger', xPct: 0.5, yPct: 0.66, dir: 'down', scale: 3.0 }],
        },
      },
      {
        id: 'p5_2',
        sceneTag: 'MẦM NON CUỐI CÙNG',
        caption: 'Giữa lớp tro lạnh, cả hai chợt thấy một chồi non xanh biếc đang đâm lên xuyên qua khe nứt của một chiếc Rương Rêu cổ đang... rung nhẹ.',
        sfx: 'LẤP LÁNH...',
        sfxColor: '#69db7c',
        sfxSound: 'mystery',
        bubbles: [
          {
            speaker: 'Ranger',
            text: 'Chừng nào còn một mầm xanh... rừng này chưa chết. Và ta cũng vậy.',
            position: 'top-left',
            tone: 'hero',
          },
        ],
        scene: {
          backdrop: 'mystery_chest',
          biomeId: 'ocean',
          accentColor: '#69db7c',
          magicRunes: true,
          heroes: [{ id: 'ranger', xPct: 0.24, yPct: 0.66, dir: 'right', scale: 2.6 }],
        },
      },
      {
        id: 'p5_3',
        sceneTag: 'CUỘC GẶP GỠ KHÔNG CẦN BẮT TAY',
        caption: 'Warrior định nói lời chia buồn đầy trang trọng — bỗng một con Blood Bat lao tới sau lưng anh. PHẬP! Mũi tên của Ranger ghim nó vào gốc cây cách tai Warrior 1cm.',
        sfx: 'PHẬPPP!!',
        sfxColor: '#51cf66',
        sfxSound: 'slash',
        bubbles: [
          {
            speaker: 'Ranger (Mặt Lạnh Tanh)',
            text: 'Áo giáp anh nặng 40 cân mà phản xạ chậm như rùa thế à?',
            position: 'top-right',
            tone: 'comedy',
          },
          {
            speaker: 'Warrior (Nuốt Nước Bọt)',
            text: '...Ừ, rất vui được làm quen với cậu, Xạ Thủ.',
            position: 'bottom-left',
            tone: 'comedy',
          },
        ],
        scene: {
          backdrop: 'emerald_forest',
          accentColor: '#51cf66',
          heroes: [
            { id: 'warrior', xPct: 0.3, yPct: 0.66, dir: 'right', scale: 2.8 },
            { id: 'ranger', xPct: 0.64, yPct: 0.64, dir: 'left', scale: 2.8 },
          ],
          enemies: [{ archetype: 'blood_bat', xPct: 0.48, yPct: 0.34, facingX: -1 }],
        },
      },
      {
        id: 'p5_4',
        sceneTag: 'BÃO TÊN XUYÊN PHÁ [Q]',
        caption: 'Với 24% tỉ lệ chí mạng bẩm sinh và 18 mũi tên ngọc xuyên giáp, Ranger dọn sạch phục kích trên đường tiến vào Hẻm Chợ Ngầm Twilight.',
        sfx: 'CHÍU! CHÍU! CHÍU!',
        sfxColor: '#8ce99a',
        sfxSound: 'gunfire',
        scene: {
          backdrop: 'emerald_forest',
          accentColor: '#40c057',
          speedLines: true,
          energyBeam: true,
          heroes: [{ id: 'ranger', xPct: 0.32, yPct: 0.64, dir: 'right', scale: 3.1, stars: 5 }],
          guns: [{ id: 'laser_cannon_super', xPct: 0.72, yPct: 0.56, scale: 2.3 }],
        },
      },
      {
        id: 'p5_5',
        sceneTag: 'CHẶNG TIẾP THEO: CHỢ ĐEN',
        caption: 'Ranger giơ mảnh bản đồ bị rách một nửa: "Kẻ duy nhất biết đường lên Tháp Arcana là một tên trộm khét tiếng ở Hẻm Twilight."',
        scene: {
          backdrop: 'twilight_alley',
          accentColor: '#da77f2',
          heroes: [
            { id: 'warrior', xPct: 0.36, yPct: 0.66, dir: 'right', scale: 2.7 },
            { id: 'ranger', xPct: 0.62, yPct: 0.66, dir: 'right', scale: 2.7 },
          ],
        },
      },
    ],
  },

  // === TRANG 06 ===
  {
    pageNumber: 6,
    chapterLabel: 'Hồi II · Nước Mắt & Tiếng Cười Của Bảy Chiến Thần',
    title: 'Thief · Tên Trộm Nợ Một Lời Hứa',
    subtitle: 'Ngoài miệng chỉ đòi Vàng với EXP — nhưng túi đồ luôn đầy bánh mì phát cho trẻ mồ côi',
    layout: 'action-five',
    accentColor: '#da77f2',
    cueSound: 'slash',
    panels: [
      {
        id: 'p6_1',
        sceneTag: 'HẺM ĐEN TWILIGHT · MẤT VÍ TRONG 0.2 GIÂY',
        caption: 'Vừa bước vào hẻm tối, Warrior thấy thắt lưng mình nhẹ bẫng. Một bóng tím vắt vẻo trên ống khói đang nhai ngấu nghiến túi lương khô của anh!',
        sfx: 'VỤT!!',
        sfxColor: '#da77f2',
        bubbles: [
          {
            speaker: 'Thief',
            text: 'Chào hai ông chú nhà quê! Vé vào cửa Hẻm Twilight là 500 Xu... mà tui tự lấy rồi nhé!',
            position: 'top-left',
            tone: 'comedy',
          },
          {
            speaker: 'Warrior',
            text: 'TRẢ TÚI TIỀN LẠI ĐÂY THẰNG NHÃI KIA!!',
            position: 'bottom-right',
            tone: 'comedy',
          },
        ],
        scene: {
          backdrop: 'twilight_alley',
          accentColor: '#da77f2',
          heroes: [
            { id: 'thief', xPct: 0.34, yPct: 0.58, dir: 'right', scale: 3.1, stars: 4 },
            { id: 'warrior', xPct: 0.72, yPct: 0.68, dir: 'left', scale: 2.8 },
          ],
        },
      },
      {
        id: 'p6_2',
        sceneTag: 'SÁT THỦ KUNAI TẬP KÍCH',
        caption: 'Đúng lúc cả ba sắp choảng nhau, một toán Kunai Assassin từ mái nhà phóng xuống ám sát những đứa trẻ trốn trong tầng hầm!',
        sfx: 'XOẸT! XOẸT!',
        sfxColor: '#ff4d6d',
        sfxSound: 'slash',
        scene: {
          backdrop: 'twilight_alley',
          accentColor: '#ff4d6d',
          speedLines: true,
          enemies: [
            { archetype: 'thrower_kunai', xPct: 0.32, yPct: 0.6, facingX: 1 },
            { archetype: 'thrower_kunai', xPct: 0.68, yPct: 0.6, facingX: -1 },
          ],
        },
      },
      {
        id: 'p6_3',
        sceneTag: 'VŨ ĐIỆU ÁM ẢNH [Q]',
        caption: 'Nụ cười cợt nhả trên mặt Thief vụt tắt. Với vận tốc 238 px/s và 32% chí mạng, gã tan thành làn khói tím tung 16 phi tiêu quét sạch cả đội sát thủ trong nháy mắt!',
        sfx: 'BIẾN MẤT!!',
        sfxColor: '#f783ac',
        sfxSound: 'slash',
        bubbles: [
          {
            speaker: 'Thief (Giọng Lạnh Băng)',
            text: 'Chôm đồ của người lớn thì được... nhưng động vào lũ nhỏ trong hẻm này là ÁN TỬ.',
            position: 'top-right',
            tone: 'hero',
          },
        ],
        scene: {
          backdrop: 'twilight_alley',
          accentColor: '#f783ac',
          slashArcs: true,
          heroes: [{ id: 'thief', xPct: 0.52, yPct: 0.62, dir: 'left', scale: 3.3, stars: 5 }],
          guns: [{ id: 'smg_viper', xPct: 0.24, yPct: 0.6, scale: 2.2 }],
        },
      },
      {
        id: 'p6_4',
        sceneTag: 'TÚI TIỀN ĐƯỢC TRẢ LẠI... MỘT NỬA',
        caption: 'Ranger nhìn thấy Thief lén nhét toàn bộ số vàng vừa lấy được vào hộp gỗ của bọn trẻ mồ côi trước khi quay ra cười nhăn nhở.',
        bubbles: [
          {
            speaker: 'Thief',
            text: 'Thôi được rồi! Coi như tui dẫn đường miễn phí lên Tháp Arcana... nhưng EXP dọc đường là của TUI!',
            position: 'bottom-left',
            tone: 'comedy',
          },
        ],
        scene: {
          backdrop: 'twilight_alley',
          accentColor: '#ffd43b',
          heroes: [
            { id: 'thief', xPct: 0.34, yPct: 0.66, dir: 'right', scale: 2.8 },
            { id: 'ranger', xPct: 0.68, yPct: 0.66, dir: 'left', scale: 2.8 },
          ],
        },
      },
      {
        id: 'p6_5',
        sceneTag: 'HƯỚNG VỀ NGỌN THÁP SÉT TÍM',
        caption: 'Phía chân trời, những cột sét tím cao hàng nghìn mét đang xé toạc màn đêm từ Tháp Arcana — nơi Wizard đang một mình cầm cự.',
        sfx: 'ẦMMMMMM...',
        sfxColor: '#9775fa',
        sfxSound: 'thunder',
        scene: {
          backdrop: 'arcana_tower',
          accentColor: '#9775fa',
          lightning: true,
          magicRunes: true,
        },
      },
    ],
  },

  // === TRANG 07 ===
  {
    pageNumber: 7,
    chapterLabel: 'Hồi II · Nước Mắt & Tiếng Cười Của Bảy Chiến Thần',
    title: 'Wizard · Trang Giấy Xé Trong Cổ Thư',
    subtitle: 'Trận mưa thiên thạch cứu cả đội — và phát hiện khiến Đại Pháp Sư chết lặng',
    layout: 'story-five',
    accentColor: '#9775fa',
    cueSound: 'magic',
    panels: [
      {
        id: 'p7_1',
        sceneTag: 'CHÂN THÁP ARCANA BỊ BAO VÂY',
        caption: 'Khi bộ ba tới nơi, hàng trăm Khô Lâu và Zombie đang phá nát cổng tháp. Trên đỉnh tháp, Wizard phá vỡ xiềng xích trên Cổ Thư Bị Cấm!',
        sfx: 'ĐÙNGGGGGG!!',
        sfxColor: '#74c0fc',
        sfxSound: 'thunder',
        bubbles: [
          {
            speaker: 'Wizard',
            text: 'Lũ ngu xuẩn! Để xem đầu chúng mày cứng hơn hay Thiên Thạch của ta cứng hơn!!',
            position: 'bottom-left',
            tone: 'hero',
          },
        ],
        scene: {
          backdrop: 'arcana_tower',
          accentColor: '#9775fa',
          lightning: true,
          magicRunes: true,
          heroes: [{ id: 'wizard', xPct: 0.5, yPct: 0.62, dir: 'down', scale: 3.3, stars: 4 }],
        },
      },
      {
        id: 'p7_2',
        sceneTag: 'THIÊN THẠCH CỔ ĐẠI [Q] · HƠI QUÁ TAY',
        caption: 'Năm khối thiên thạch tím kèm sét chuỗi giáng thẳng xuống thổi bay toàn bộ bầy quái — tiện thể làm bay luôn đống rương báu trước mắt Thief.',
        sfx: 'ZAPPPPP!! BÙM!!',
        sfxColor: '#b197fc',
        sfxSound: 'magic',
        bubbles: [
          {
            speaker: 'Thief (Kêu Trời)',
            text: 'ÔNG GIÀ KIA!! CHÁY HẾT ĐỐNG VÀNG CỦA TUI RỒI!!',
            position: 'top-right',
            tone: 'comedy',
          },
        ],
        scene: {
          backdrop: 'arcana_tower',
          accentColor: '#b197fc',
          lightning: true,
          embers: true,
          enemies: [
            { archetype: 'skeleton_knight', xPct: 0.34, yPct: 0.64, facingX: 1 },
            { archetype: 'zombie', xPct: 0.68, yPct: 0.66, facingX: -1 },
          ],
        },
      },
      {
        id: 'p7_3',
        sceneTag: 'TẦNG THƯỢNG · CỔ THƯ RƠI XUỐNG',
        caption: 'Cơn thịnh nộ lắng xuống. Gió thổi lật trang cuối cùng của quyển Cổ Thư — nụ cười tự đắc của Wizard bỗng đông cứng hoàn toàn.',
        sfx: 'LẬT... XOẠT...',
        sfxColor: '#ffd43b',
        sfxSound: 'mystery',
        scene: {
          backdrop: 'mystery_core',
          accentColor: '#ffd43b',
          magicRunes: true,
          heroes: [{ id: 'wizard', xPct: 0.5, yPct: 0.64, dir: 'down', scale: 3.0 }],
        },
      },
      {
        id: 'p7_4',
        sceneTag: 'SỰ THẬT ĐÁNG SỢ TRÊN MỰC ĐEN',
        caption: 'Dấu ấn Ma Pháp Thời Gian khắc trên vết rách bầu trời giống hệt... chữ ký trong nhật ký riêng của chính Wizard, nhưng được viết bằng nét tay già nua hơn 20 năm!',
        bubbles: [
          {
            speaker: 'Wizard (Run Rẩy)',
            text: 'Chữ ký này là của... TA?! Sao ta ở tương lai lại tự tay phá vỡ Thánh Ấn?!',
            position: 'top-left',
            tone: 'mystery',
          },
        ],
        scene: {
          backdrop: 'sky_rift',
          accentColor: '#f06595',
          magicRunes: true,
          heroes: [{ id: 'wizard', xPct: 0.34, yPct: 0.64, dir: 'right', scale: 2.9 }],
        },
      },
      {
        id: 'p7_5',
        sceneTag: 'ĐOÀN TỤ TẠI THÁNH ĐIỆN',
        caption: 'Giấu vội trang giấy vào ngực áo, Wizard gật đầu gia nhập đội: "Muốn tìm câu trả lời, chúng ta cần sức mạnh của Thánh Kỵ Sĩ Paladin tại Đại Thánh Điện."',
        scene: {
          backdrop: 'holy_cathedral',
          accentColor: '#3b82f6',
          heroes: [
            { id: 'warrior', xPct: 0.24, yPct: 0.66, dir: 'right', scale: 2.5 },
            { id: 'ranger', xPct: 0.44, yPct: 0.66, dir: 'right', scale: 2.5 },
            { id: 'thief', xPct: 0.62, yPct: 0.66, dir: 'right', scale: 2.5 },
            { id: 'wizard', xPct: 0.8, yPct: 0.66, dir: 'right', scale: 2.5 },
          ],
        },
      },
    ],
  },

  // === TRANG 08 ===
  {
    pageNumber: 8,
    chapterLabel: 'Hồi II · Nước Mắt & Tiếng Cười Của Bảy Chiến Thần',
    title: 'Paladin · Trái Tim Phàm Nhân Dưới Giáp Thép',
    subtitle: 'Không bất tử, đầy vết sẹo — nhưng không một cơn mưa đạn nào xuyên qua được tấm khiên anh giơ',
    layout: 'manga-quad',
    accentColor: '#3b82f6',
    cueSound: 'divine',
    panels: [
      {
        id: 'p8_1',
        sceneTag: 'ĐẠI THÁNH ĐIỆN ĐỔ NÁT',
        caption: 'Bên trong giáo đường thủng mái, cả đội bắt gặp Paladin đang ngồi bình thản... húp nốt bát súp nguội giữa vòng vây của lũ quái.',
        sfx: 'XÌ XỤP...',
        sfxColor: '#60a5fa',
        bubbles: [
          {
            speaker: 'Thief',
            text: 'Này hiệp sĩ! Đánh nhau tới nơi rồi mà anh còn ngồi ăn súp à?!',
            position: 'top-left',
            tone: 'comedy',
          },
          {
            speaker: 'Paladin',
            text: 'Đói bụng sao vác nổi chiếc khiên 80 cân này! Còn chạm vào bánh mì của ta là ăn búa đó!',
            position: 'bottom-right',
            tone: 'comedy',
          },
        ],
        scene: {
          backdrop: 'holy_cathedral',
          accentColor: '#3b82f6',
          heroes: [
            { id: 'paladin', xPct: 0.42, yPct: 0.64, dir: 'right', scale: 3.1, stars: 4 },
            { id: 'thief', xPct: 0.72, yPct: 0.66, dir: 'left', scale: 2.7 },
          ],
        },
      },
      {
        id: 'p8_2',
        sceneTag: 'CHỐNG ĐỠ THAY ĐỒNG ĐỘI',
        caption: 'Khi lũ Goblin Bomber ném cả chục quả bom vào nhóm người dân vừa chạy vào giáo đường, Paladin không né — anh quỳ rạp xuống lấy thân và Khiên Tháp che kín tất cả!',
        sfx: 'BOOOOOOM!!',
        sfxColor: '#ff922b',
        sfxSound: 'explosion',
        bubbles: [
          {
            speaker: 'Paladin (Cắn Răng Chịu Đòn)',
            text: 'Đừng sợ! Khiên của ta chưa gãy... thì các ngươi vẫn còn đường sống!',
            position: 'top-right',
            tone: 'divine',
          },
        ],
        scene: {
          backdrop: 'holy_cathedral',
          accentColor: '#ff922b',
          embers: true,
          heroes: [{ id: 'paladin', xPct: 0.46, yPct: 0.64, dir: 'right', scale: 3.2, stars: 4 }],
          shields: [{ id: 'steel_tower', xPct: 0.74, yPct: 0.62, scale: 2.6 }],
        },
      },
      {
        id: 'p8_3',
        sceneTag: 'THÁNH QUANG PHÁN QUYẾT [Q]',
        caption: 'Chiếc mũ trụ lam nứt toác lộ ra vầng trán đầy máu. Paladin vung búa gọi Thánh Quang: toàn bộ đạn quái tan biến, hồi ngay 32% HP cho cả năm chiến hữu!',
        sfx: 'OÀAAAAAAA!!',
        sfxColor: '#ffd43b',
        sfxSound: 'divine',
        scene: {
          backdrop: 'holy_cathedral',
          accentColor: '#ffd43b',
          energyBeam: true,
          magicRunes: true,
          heroes: [{ id: 'paladin', xPct: 0.34, yPct: 0.64, dir: 'right', scale: 3.1, stars: 5 }],
          vehicles: [{ id: 'tank_iron_bastion', xPct: 0.7, yPct: 0.66, scale: 2.4, dir: 'right' }],
        },
      },
      {
        id: 'p8_4',
        sceneTag: 'BẦU TRỜI NỨT SÁNG LẦN THỨ HAI',
        caption: 'Thánh Quang vừa dội lên tầng mây đen thì bất ngờ có một luồng sáng Trắng-Lam rực rỡ GẤP MƯỜI LẦN đáp trả lại từ trên chín tầng trời!',
        sfx: 'RỌI SÁNG!!',
        sfxColor: '#38bdf8',
        sfxSound: 'divine',
        scene: {
          backdrop: 'celestial_sun',
          accentColor: '#38bdf8',
          speedLines: true,
          heroes: [
            { id: 'paladin', xPct: 0.32, yPct: 0.66, dir: 'up', scale: 2.7, stars: 5 },
            { id: 'warrior', xPct: 0.66, yPct: 0.66, dir: 'up', scale: 2.7, stars: 4 },
          ],
        },
      },
    ],
  },

  // === TRANG 09 ===
  {
    pageNumber: 9,
    chapterLabel: 'Hồi II · Nước Mắt & Tiếng Cười Của Bảy Chiến Thần',
    title: 'Celestial God · Vị Thần Bước Xuống Từ Mặt Trời',
    subtitle: 'Uy nghiêm tối thượng của Thần Vương — nhưng lại cực kỳ bỡ ngỡ trước xe tăng của phàm nhân',
    layout: 'story-five',
    accentColor: '#38bdf8',
    cueSound: 'divine',
    panels: [
      {
        id: 'p9_1',
        sceneTag: 'TẦNG MÂY THÁI DƯƠNG CHẺ ĐÔI',
        caption: 'Tia sáng vạn trượng xé toạc bóng đêm nguyệt thực: Thần Vương Celestial God trong bộ thần giáp Trắng-Lam thuần khiết giáng lâm trước năm chiến binh!',
        sfx: 'CHÓI LÒA!!',
        sfxColor: '#fde047',
        sfxSound: 'divine',
        bubbles: [
          {
            speaker: 'Celestial God',
            text: 'Lời cầu nguyện của phàm nhân đã vang tới điện Thái Dương. Ta mang tới Bom Nguyên Tử Thánh Quang.',
            position: 'bottom-right',
            tone: 'divine',
          },
        ],
        scene: {
          backdrop: 'celestial_sun',
          accentColor: '#38bdf8',
          speedLines: true,
          magicRunes: true,
          heroes: [{ id: 'celestial_god', xPct: 0.5, yPct: 0.58, dir: 'down', scale: 3.4, stars: 5 }],
        },
      },
      {
        id: 'p9_2',
        sceneTag: 'KHOẢNH KHẮC KHÓ ĐỠ CỦA THẦN LINH',
        caption: 'Trong khi Paladin quỳ xuống kính cẩn thì vị Thần Vương lại nheo mắt nhìn chằm chằm vào chiếc xe tuần tra nhả khói đen xì của Warrior.',
        bubbles: [
          {
            speaker: 'Celestial God',
            text: 'Cái hộp sắt phun khói hôi rình này... là chiến mã của các ngươi sao?',
            position: 'top-left',
            tone: 'comedy',
          },
          {
            speaker: 'Thief',
            text: 'Ồ, ngồi thử đi Thần Vương! Chạy nhanh hơn cưỡi mây luôn đó!',
            position: 'bottom-right',
            tone: 'comedy',
          },
        ],
        scene: {
          backdrop: 'celestial_sun',
          accentColor: '#ffd43b',
          heroes: [
            { id: 'celestial_god', xPct: 0.34, yPct: 0.62, dir: 'right', scale: 2.9, stars: 5 },
            { id: 'thief', xPct: 0.72, yPct: 0.66, dir: 'left', scale: 2.7 },
          ],
          vehicles: [{ id: 'cyber_racer', xPct: 0.54, yPct: 0.72, scale: 2.0, dir: 'right' }],
        },
      },
      {
        id: 'p9_3',
        sceneTag: 'KIẾM TRẬN THÁI DƯƠNG · 560 HP',
        caption: 'Một cái vung tay của Celestial God triệu hồi hàng chục Thánh Kiếm bay xoay quanh đội hình, quét sạch cả đợt quái tiếp viện trong 2 giây.',
        sfx: 'OẠCHHHHH!!',
        sfxColor: '#38bdf8',
        sfxSound: 'explosion',
        scene: {
          backdrop: 'celestial_sun',
          accentColor: '#38bdf8',
          energyBeam: true,
          slashArcs: true,
          heroes: [{ id: 'celestial_god', xPct: 0.34, yPct: 0.62, dir: 'right', scale: 3.1, stars: 5 }],
          guns: [{ id: 'railgun_hyper', xPct: 0.72, yPct: 0.56, scale: 2.3 }],
        },
      },
      {
        id: 'p9_4',
        sceneTag: 'ÁNH MẮT BUỒN HƯỚNG VỀ VỰC THẲM',
        caption: 'Nhưng khi nhìn xuống hẻm núi đen thẳm phía trước, nụ cười trên môi Thần Vương bỗng tắt lịm. Ngài thì thầm một cái tên đã bị xóa khỏi sử sách.',
        bubbles: [
          {
            speaker: 'Celestial God (Khẽ Thở Dài)',
            text: '...Thì ra đệ vẫn luôn ở dưới đó một mình suốt ngàn năm qua sao?',
            position: 'top-right',
            tone: 'mystery',
          },
        ],
        scene: {
          backdrop: 'mystery_twins',
          accentColor: '#22d3ee',
          ashSnow: true,
          heroes: [{ id: 'celestial_god', xPct: 0.38, yPct: 0.62, dir: 'right', scale: 2.9, stars: 5 }],
        },
      },
      {
        id: 'p9_5',
        sceneTag: 'TIẾNG GẦM TỪ NGAI VÀNG BÓNG TỐI',
        caption: 'Ngay dưới đáy hẻm núi trước mặt, hàng trăm con quỷ tinh nhuệ bỗng đồng loạt bay đầu lên trời... bởi có ai đó đang tàn sát CHÍNH ĐỒNG LOẠI của chúng!',
        sfx: 'XOẸT!! RẦM!!',
        sfxColor: '#ff1e3c',
        sfxSound: 'roar',
        scene: {
          backdrop: 'abyss_throne',
          accentColor: '#ff1e3c',
          embers: true,
          lightning: true,
        },
      },
    ],
  },

  // === TRANG 10 ===
  {
    pageNumber: 10,
    chapterLabel: 'Hồi II · Nước Mắt & Tiếng Cười Của Bảy Chiến Thần',
    title: 'Abyss Sovereign · Kẻ Độc Hành Trong Bóng Đêm',
    subtitle: '2,000 HP, đôi cánh đỏ-đen đáng sợ nhất Địa Ngục — nhưng lại quay lưng che chở một món đồ chơi gỗ',
    layout: 'action-five',
    accentColor: '#ff1e3c',
    cueSound: 'roar',
    panels: [
      {
        id: 'p10_1',
        sceneTag: 'NGAI VÀNG HƯ VÔ · ĐỈNH ĐIỂM KINH HOÀNG',
        caption: 'Sáu người sững sờ khi thấy một quái vật mang giáp Đen-Đỏ giơ lưỡi hái chẻ đôi cả hai con Quỷ Khổng Lồ như chẻ củi: Chúa Tể Hắc Ám Abyss Sovereign!',
        sfx: 'RÙNG MÌNH...',
        sfxColor: '#ff1e3c',
        sfxSound: 'roar',
        bubbles: [
          {
            speaker: 'Abyss Sovereign',
            text: 'Lũ sâu bọ Địa Ngục dám làm ồn trong lãnh địa của ta? Nộp Đầu Lâu lại!',
            position: 'top-left',
            tone: 'dark',
          },
        ],
        scene: {
          backdrop: 'abyss_throne',
          accentColor: '#ff1e3c',
          embers: true,
          lightning: true,
          heroes: [
            { id: 'abyss_sovereign', xPct: 0.5, yPct: 0.58, dir: 'down', scale: 3.4, stars: 5, darkWings: true, darkAura: true },
          ],
        },
      },
      {
        id: 'p10_2',
        sceneTag: 'HỐ ĐEN TẬN THẾ [Q]',
        caption: 'Với 2,000 HP và 20 tuyệt kỹ Chúa Tể, Ngài mở Hố Đen nghiền nát cả đoàn quân quỷ chỉ để thu thập Đầu Lâu đổi Tiền Bóng Tối.',
        sfx: 'HÚTTTTTTTT!!',
        sfxColor: '#a855f7',
        sfxSound: 'magic',
        scene: {
          backdrop: 'abyss_throne',
          accentColor: '#a855f7',
          speedLines: true,
          magicRunes: true,
          heroes: [
            { id: 'abyss_sovereign', xPct: 0.34, yPct: 0.6, dir: 'right', scale: 3.1, stars: 5, darkWings: true, darkAura: true },
          ],
          shields: [{ id: 'ass_dark', xPct: 0.72, yPct: 0.58, scale: 2.5 }],
        },
      },
      {
        id: 'p10_3',
        sceneTag: 'TRẬN ĐỐI ĐẦU KHÔNG NGỜ',
        caption: 'Warrior rút kiếm định lao vào liều mạng — nhưng thấy một bé gái lạc đường run rẩy làm rơi con ngựa gỗ ngay dưới chân Chúa Tể Hắc Ám...',
        sfx: 'LỌC CỌC...',
        sfxColor: '#94a3b8',
        scene: {
          backdrop: 'blight_wasteland',
          accentColor: '#ff4d6d',
          rain: true,
          heroes: [{ id: 'abyss_sovereign', xPct: 0.54, yPct: 0.6, dir: 'left', scale: 3.0, darkWings: true }],
        },
      },
      {
        id: 'p10_4',
        sceneTag: 'MỘT CỬ CHỈ THẦM LẶNG',
        caption: 'Ác thần khát máu không ra tay. Ngài lặng lẽ dùng mũi lưỡi hái gạt món đồ chơi về lại tay cô bé rồi quay lưng về phía nhóm Warrior.',
        bubbles: [
          {
            speaker: 'Abyss Sovereign',
            text: 'Đừng đứng chắn đường ta. Muốn giết Demon King... thì bám sát phía sau đi.',
            position: 'bottom-right',
            tone: 'dark',
          },
        ],
        scene: {
          backdrop: 'abyss_throne',
          accentColor: '#ff4d6d',
          heroes: [
            { id: 'abyss_sovereign', xPct: 0.34, yPct: 0.62, dir: 'right', scale: 2.9, darkWings: true },
            { id: 'celestial_god', xPct: 0.7, yPct: 0.62, dir: 'left', scale: 2.9 },
          ],
        },
      },
      {
        id: 'p10_5',
        sceneTag: 'BẢY CHIẾN THẦN HỘI TỤ',
        caption: 'Lần đầu tiên trong lịch sử, Bảy Chiến Thần Ánh Sáng và Bóng Tối cùng bước vào Căn Cứ Garage Thép để nâng cấp hỏa lực tổng lực!',
        scene: {
          backdrop: 'garage_arsenal',
          accentColor: '#339af0',
          heroes: [
            { id: 'warrior', xPct: 0.22, yPct: 0.64, dir: 'right', scale: 2.5 },
            { id: 'paladin', xPct: 0.48, yPct: 0.64, dir: 'right', scale: 2.5 },
            { id: 'celestial_god', xPct: 0.76, yPct: 0.64, dir: 'left', scale: 2.5 },
          ],
        },
      },
    ],
  },

  // === TRANG 11 ===
  {
    pageNumber: 11,
    chapterLabel: 'Hồi III · Cơ Khí Điên Cuồng & Lò Rèn Hủy Diệt',
    title: 'Binh Xưởng Chiến Xa · Khi Cưa Gai Lên Ngôi',
    subtitle: 'Không có chiến xa nào là "quá lố" — chỉ có chiến xa chưa gắn đủ nòng súng',
    layout: 'story-five',
    accentColor: '#339af0',
    cueSound: 'gunfire',
    panels: [
      {
        id: 'p11_1',
        sceneTag: 'GARAGE THIẾT GIÁP · CUỘC TRANH CÃI NẢY LỬA',
        caption: 'Kỹ Sư Trưởng mở cửa kho: hai con quái vật thép Tank Plasma Aegis và Apocalypse King sừng sững giữa ánh đèn hàn.',
        sfx: 'RỒOOOOOO!!',
        sfxColor: '#74c0fc',
        sfxSound: 'roar',
        scene: {
          backdrop: 'garage_arsenal',
          accentColor: '#339af0',
          speedLines: true,
          vehicles: [
            { id: 'tank_plasma_aegis', xPct: 0.3, yPct: 0.64, scale: 2.25, dir: 'right', stars: 4 },
            { id: 'tank_apocalypse_king', xPct: 0.7, yPct: 0.64, scale: 2.25, dir: 'left', stars: 5 },
          ],
        },
      },
      {
        id: 'p11_2',
        sceneTag: 'ĐỘ XE KIỂU THIEF & KỸ SƯ',
        caption: 'Thief đòi gắn CẢ HAI khẩu Gatling Vulcan cùng lúc lên nóc xe tăng, cộng thêm Tên Lửa Dẫn Đường và Shotgun Bão Tố ở hai bên sườn!',
        sfx: 'BRRRRRRRT!!',
        sfxColor: '#ffd43b',
        sfxSound: 'gunfire',
        bubbles: [
          {
            speaker: 'Ranger',
            text: 'Lắp lắm thế xe có lật ngửa ra sau lúc bắn không vậy?!',
            position: 'top-left',
            tone: 'comedy',
          },
          {
            speaker: 'Thief',
            text: 'Lật thì lấy làm máy bay! Súng càng to càng đẹp trai!!',
            position: 'bottom-right',
            tone: 'comedy',
          },
        ],
        scene: {
          backdrop: 'garage_arsenal',
          accentColor: '#ffd43b',
          embers: true,
          guns: [
            { id: 'gatling_vulcan', xPct: 0.28, yPct: 0.5, scale: 2.35 },
            { id: 'shotgun_storm', xPct: 0.54, yPct: 0.66, scale: 2.35 },
            { id: 'homing_missile', xPct: 0.76, yPct: 0.48, scale: 2.35 },
          ],
        },
      },
      {
        id: 'p11_3',
        sceneTag: 'MÁY CƯA HÔNG & GAI HÚC TITAN',
        caption: 'Để chống bị vây kín, kỹ sư hàn thẳng 5 mũi Gai Húc cản trước, Dây Thép Gai, Lưới Điện Tesla và Cặp Máy Cưa Xoay Tốc Độ Cao hai bên sườn xe!',
        sfx: 'RÈEEEEEEE!!',
        sfxColor: '#ff6b6b',
        sfxSound: 'slash',
        scene: {
          backdrop: 'garage_arsenal',
          accentColor: '#ff6b6b',
          speedLines: true,
          vehicles: [{ id: 'inferno_drill', xPct: 0.52, yPct: 0.62, scale: 2.35, dir: 'right', stars: 4 }],
          attachments: { chainsaw: true, ram_spikes: true, barbed_wire: true, tesla_grid: true },
        },
      },
      {
        id: 'p11_4',
        sceneTag: 'KHIÊN PHẢN LỰC CELESTIAL',
        caption: 'Mỗi xe còn được trang bị Khiên Chiến Đấu xoay 360°: từ Khiên Aegis Đỏ rực tới Khiên Celestial miễn nhiễm sát thương chí tử.',
        sfx: 'KENG!!',
        sfxColor: '#20c997',
        scene: {
          backdrop: 'garage_arsenal',
          accentColor: '#20c997',
          slashArcs: true,
          shields: [
            { id: 'crimson_aegis', xPct: 0.34, yPct: 0.58, scale: 2.45 },
            { id: 'celestial_bulwark', xPct: 0.68, yPct: 0.58, scale: 2.45 },
          ],
        },
      },
      {
        id: 'p11_5',
        sceneTag: 'SẴN SÀNG TỚI LÒ RÈN BỊ CẤM',
        caption: 'Xe và súng đã đủ — nhưng muốn xuyên thủng lớp vảy bất tử của các Đại Boss, tất cả phải đi qua Lò Rèn Hư Không.',
        scene: {
          backdrop: 'ancient_forge',
          accentColor: '#ff922b',
          embers: true,
          heroes: [{ id: 'warrior', xPct: 0.32, yPct: 0.64, dir: 'right', scale: 2.6 }],
          vehicles: [{ id: 'tank_plasma_aegis', xPct: 0.68, yPct: 0.66, scale: 2.2, dir: 'right', stars: 4 }],
        },
      },
    ],
  },

  // === TRANG 12 ===
  {
    pageNumber: 12,
    chapterLabel: 'Hồi III · Cơ Khí Điên Cuồng & Lò Rèn Hủy Diệt',
    title: 'Lò Rèn Hư Không · Đúc Kỷ Vật Thành Thần Binh',
    subtitle: 'Ngọn lửa 3.000°C không chỉ đốt Thép Bóng Tối — nó đốt cả nỗi đau của những người ở lại',
    layout: 'manga-quad',
    accentColor: '#ffa94d',
    cueSound: 'forge',
    panels: [
      {
        id: 'p12_1',
        sceneTag: 'LÒ LỬA ĐEN · NHIỆT ĐỘ 3.000°C',
        caption: 'Thợ Rèn Vô Danh gõ búa vang rền cả tầng hầm. Từng mảnh Thép Bóng Tối và Mảnh Giáp Boss nóng chảy cuộn xoáy quanh nòng Plasma Cannon.',
        sfx: 'CHOANGGGGG!!',
        sfxColor: '#ffa94d',
        sfxSound: 'forge',
        bubbles: [
          {
            speaker: 'Thợ Rèn Vô Danh',
            text: 'Nung tới +10 rất dễ vỡ! Nhưng nếu vượt qua giới hạn, khẩu pháo này sẽ nuốt chửng cả thần linh!',
            position: 'top-right',
            tone: 'hero',
          },
        ],
        scene: {
          backdrop: 'ancient_forge',
          accentColor: '#ff922b',
          embers: true,
          speedLines: true,
          guns: [{ id: 'plasma_cannon', xPct: 0.5, yPct: 0.56, scale: 2.9 }],
        },
      },
      {
        id: 'p12_2',
        sceneTag: 'MỘT KỶ VẬT TRÊN ĐE SẮT',
        caption: 'Giữa lúc lò lửa sắp tắt vì thiếu tinh chất liên kết, Warrior lặng lẽ rút từ túi áo ngực ra chiếc huy hiệu nứt đôi nhuốm máu của Đội Phó Kael — đặt lên đe rèn.',
        sfx: 'TỊCH... MỊCH...',
        sfxColor: '#ffd43b',
        bubbles: [
          {
            speaker: 'Warrior (Khẽ Nói)',
            text: 'Đi cùng bọn tớ tới tận cổng Địa Ngục nhé... Kael.',
            position: 'bottom-left',
            tone: 'dark',
          },
        ],
        scene: {
          backdrop: 'ancient_forge',
          accentColor: '#ffd43b',
          rain: true,
          embers: true,
          heroes: [{ id: 'warrior', xPct: 0.42, yPct: 0.64, dir: 'right', scale: 2.9 }],
        },
      },
      {
        id: 'p12_3',
        sceneTag: 'RÈN THÀNH CÔNG · GIÁP VOID OVERLORD',
        caption: 'Ngọn lửa tím-vàng bùng cao chọc thủng mái vòm! Bộ Giáp Trùm Void Overlord cùng Khiên Ass Dark hoàn mỹ bước ra từ ánh hào quang chói lọi!',
        sfx: 'RỰC CHÁY!!',
        sfxColor: '#e599f7',
        sfxSound: 'magic',
        scene: {
          backdrop: 'ancient_forge',
          accentColor: '#b197fc',
          embers: true,
          magicRunes: true,
          heroes: [{ id: 'warrior', xPct: 0.34, yPct: 0.64, dir: 'right', scale: 3.1, stars: 5 }],
          shields: [{ id: 'ass_dark', xPct: 0.72, yPct: 0.6, scale: 2.55 }],
        },
      },
      {
        id: 'p12_4',
        sceneTag: 'TÚI TÀI LIỆU MẬT BỊ PHÁT HIỆN',
        caption: 'Trong lúc tìm thêm nguyên liệu ở góc lò rèn, Thief vô tình đá bật một hộp sắt khóa kín — bên trong là 5 CUỘN HỒ SƠ MẬT về nguồn gốc thế giới!',
        sfx: 'LỌC XỌC...',
        sfxColor: '#f06595',
        sfxSound: 'mystery',
        bubbles: [
          {
            speaker: 'Thief',
            text: 'Ê mọi người lại đây xem! Tại sao hồ sơ mật số 1 lại ghi tên... WIZARD?!',
            position: 'top-left',
            tone: 'mystery',
          },
        ],
        scene: {
          backdrop: 'mystery_core',
          accentColor: '#f06595',
          magicRunes: true,
          heroes: [{ id: 'thief', xPct: 0.34, yPct: 0.64, dir: 'right', scale: 2.7 }],
        },
      },
    ],
  },

  // === TRANG 13 — BÍ ẨN 1 ===
  {
    pageNumber: 13,
    chapterLabel: 'Hồi IV · Bóc Trần Năm Bí Ẩn Chấn Động',
    title: 'Bí Ẩn I: Kẻ Phản Bội Từ... Tương Lai',
    subtitle: 'Vì sao người tự tay phá nát Thánh Ấn lại chính là Wizard?',
    layout: 'story-five',
    accentColor: '#f06595',
    cueSound: 'mystery',
    isMysteryPage: 1,
    secretNote: {
      title: 'Giải Mã Bí Ẩn #1 · Nghịch Lý Thời Gian',
      detail: 'Nếu Năm Thánh Ấn nguyên vẹn mãi mãi, nhân loại sẽ ngủ quên trong hòa bình — để rồi 20 năm sau bị Hư Không Vô Cực nuốt chửng chỉ trong 1 giây. Wizard tương lai buộc phải quay về phá Ấn sớm, ép Bảy Chiến Thần thức tỉnh kịp lúc!',
    },
    panels: [
      {
        id: 'p13_1',
        sceneTag: 'HỒ SƠ MẬT #01 · TRANG GHI CHÉP CẤM',
        caption: 'Cả nhóm vây quanh cuộn giấy. Đội điều tra chứng minh: vết nứt đầu tiên trên Thánh Ấn hướng TỪ TRONG RA NGOÀI bằng Ma Pháp Thời Gian của Wizard!',
        sfx: 'TÍCH... TẮC...',
        sfxColor: '#f06595',
        sfxSound: 'mystery',
        scene: {
          backdrop: 'mystery_core',
          accentColor: '#f06595',
          mysteryNumber: 1,
          magicRunes: true,
          lightning: true,
        },
      },
      {
        id: 'p13_2',
        sceneTag: 'CẢ ĐỘI CHẾT LẶNG',
        caption: 'Warrior siết chặt chuôi kiếm, Ranger kéo căng dây cung chĩa thẳng vào Wizard — không khí căng như dây đàn sắp đứt.',
        bubbles: [
          {
            speaker: 'Warrior (Giọng Run Vì Giận)',
            text: 'Nói đi... Kael chết vì vết nứt đó... Chuyện này là thật sao?!',
            position: 'top-left',
            tone: 'hero',
          },
        ],
        scene: {
          backdrop: 'citadel',
          accentColor: '#ff4d6d',
          heroes: [
            { id: 'warrior', xPct: 0.3, yPct: 0.64, dir: 'right', scale: 2.8 },
            { id: 'wizard', xPct: 0.72, yPct: 0.64, dir: 'left', scale: 2.8 },
          ],
        },
      },
      {
        id: 'p13_3',
        sceneTag: 'LỜI THÚ NHẬN ĐAU ĐỚN',
        caption: 'Wizard quỳ xuống, rút nốt nửa trang giấy xé từ Tháp Arcana: "Nếu tương lai đó là thật... phiên bản già của ta đã chọn trở thành tội đồ để cứu tất cả."',
        bubbles: [
          {
            speaker: 'Paladin (Đặt Tay Lên Vai Bạn)',
            text: 'Nếu muốn cứu thế giới, chúng ta phải sửa sai cho hiện tại — không phải giết đồng đội.',
            position: 'bottom-right',
            tone: 'divine',
          },
        ],
        scene: {
          backdrop: 'arcana_tower',
          accentColor: '#9775fa',
          rain: true,
          heroes: [
            { id: 'paladin', xPct: 0.34, yPct: 0.64, dir: 'right', scale: 2.8 },
            { id: 'wizard', xPct: 0.68, yPct: 0.66, dir: 'down', scale: 2.8 },
          ],
        },
      },
      {
        id: 'p13_4',
        sceneTag: 'PHÍA SAU BỨC MÀN SƯƠNG',
        caption: 'Đúng khoảnh khắc ấy, bóng đen của Hoàng Đế Hư Không lướt qua tầng mây: "Tốt lắm... Bức màn đầu tiên đã mở, hãy đi tiếp tới Rương Rêu đi."',
        sfx: 'SUỴT...',
        sfxColor: '#cc5de8',
        scene: {
          backdrop: 'sky_rift',
          accentColor: '#cc5de8',
          enemies: [{ archetype: 'boss', bossVariant: 'void_emperor', xPct: 0.56, yPct: 0.54, facingX: -1, scale: 0.8 }],
        },
      },
      {
        id: 'p13_5',
        sceneTag: 'LỜI HỨA TIẾP TỤC',
        caption: 'Chưa kịp nghỉ ngơi, cả nhóm tiến vào tàn tích rừng sâu để mở Hồ Sơ #02 — nơi hàng chục chiếc Rương Rêu xanh đang phát nhịp tim kỳ lạ.',
        scene: {
          backdrop: 'emerald_forest',
          accentColor: '#69db7c',
          heroes: [{ id: 'ranger', xPct: 0.5, yPct: 0.64, dir: 'right', scale: 2.7 }],
        },
      },
    ],
  },

  // === TRANG 14 — BÍ ẨN 2 ===
  {
    pageNumber: 14,
    chapterLabel: 'Hồi IV · Bóc Trần Năm Bí Ẩn Chấn Động',
    title: 'Bí Ẩn II: Nhịp Tim Bên Trong Chiếc Rương Rêu',
    subtitle: 'Từ tiếng cười "chắc là quái giả trang!" tới khoảnh khắc nước mắt rơi ướt mặt rêu',
    layout: 'manga-quad',
    accentColor: '#69db7c',
    cueSound: 'mystery',
    isMysteryPage: 2,
    secretNote: {
      title: 'Giải Mã Bí Ẩn #2 · Ý Chí Đội Tiên Phong #0',
      detail: 'Mỗi chiếc Rương Rêu giữ một tia linh hồn cuối của những người lính ngã xuống trước bạn. Đó là lý do Rương Rêu không lấy 1 xu Vàng — nó chỉ trao vũ khí tốt nhất để bạn đi hết con đường họ còn dang dở.',
    },
    panels: [
      {
        id: 'p14_1',
        sceneTag: 'HỒ SƠ MẬT #02 · TÀN TÍCH RỪNG CỔ',
        caption: 'Áp tai vào chiếc Rương Rêu đang rung bần bật, Thief nhảy dựng lùi lại cả mét: "Trời ơi, cái rương này có TIM ĐẬP! Khéo nó cắn đứt tay đó!!"',
        sfx: 'THÌNH... THỊCH...',
        sfxColor: '#69db7c',
        sfxSound: 'mystery',
        bubbles: [
          {
            speaker: 'Thief',
            text: 'Chắc chắn là Mimic ăn thịt người!! Warrior mở trước đi!',
            position: 'top-left',
            tone: 'comedy',
          },
        ],
        scene: {
          backdrop: 'mystery_chest',
          biomeId: 'ocean',
          accentColor: '#69db7c',
          mysteryNumber: 2,
          heroes: [{ id: 'thief', xPct: 0.2, yPct: 0.68, dir: 'right', scale: 2.5 }],
        },
      },
      {
        id: 'p14_2',
        sceneTag: 'NẮP RƯƠNG TỰ HÉ MỞ',
        caption: 'Nắp rương bật mở trong luồng sáng ấm áp. Không có răng nanh — bên trong chỉ có một khẩu Plasma Cannon sáng loáng... và một mảnh phù hiệu cũ của Đội Tiên Phong #0.',
        sfx: 'TỎA SÁNG!',
        sfxColor: '#ffd43b',
        sfxSound: 'divine',
        scene: {
          backdrop: 'mystery_chest',
          accentColor: '#ffd43b',
          energyBeam: true,
          guns: [{ id: 'plasma_cannon', xPct: 0.64, yPct: 0.54, scale: 2.5 }],
        },
      },
      {
        id: 'p14_3',
        sceneTag: 'TIẾNG THÌ THẦM TRONG GIÓ',
        caption: 'Warrior nhận ra phù hiệu đó thuộc về người đội trưởng khóa trước. Một giọng nói ấm áp vang nhẹ bên tai họ rồi tan vào ánh rêu xanh.',
        bubbles: [
          {
            speaker: 'Giọng Hồn Chiến Hữu Cổ',
            text: 'Đừng trả tiền... Hãy cầm lấy trang bị của chúng tôi... và bước tiếp hộ chúng tôi nhé.',
            position: 'bottom-right',
            tone: 'mystery',
          },
        ],
        scene: {
          backdrop: 'emerald_forest',
          accentColor: '#51cf66',
          rain: true,
          ashSnow: true,
          heroes: [
            { id: 'warrior', xPct: 0.36, yPct: 0.64, dir: 'right', scale: 2.8 },
            { id: 'ranger', xPct: 0.66, yPct: 0.64, dir: 'left', scale: 2.8 },
          ],
        },
      },
      {
        id: 'p14_4',
        sceneTag: 'KHOẢNG LẶNG TRƯỚC CÁNH CỬA TÍM',
        caption: 'Cúi đầu chào chiếc rương một lần cuối, cả đội bước tới góc tối nơi một cánh cửa tím kỳ dị vừa mở ra — lối dẫn vào Shop Bóng Tối.',
        scene: {
          backdrop: 'mystery_shop',
          accentColor: '#cc5de8',
          heroes: [{ id: 'abyss_sovereign', xPct: 0.24, yPct: 0.64, dir: 'right', scale: 2.6, darkWings: true }],
        },
      },
    ],
  },

  // === TRANG 15 — BÍ ẨN 3 ===
  {
    pageNumber: 15,
    chapterLabel: 'Hồi IV · Bóc Trần Năm Bí Ẩn Chấn Động',
    title: 'Bí Ẩn III: Kẻ Lái Buôn Không Mặt Trong Shop Bóng Tối',
    subtitle: 'Pha "móc túi hụt" kinh điển nhất cuộc đời Thief — và giao kèo đẫm máu của Thần Chết',
    layout: 'story-five',
    accentColor: '#cc5de8',
    cueSound: 'mystery',
    isMysteryPage: 3,
    secretNote: {
      title: 'Giải Mã Bí Ẩn #3 · Thần Chết Mất Trái Tim',
      detail: 'Chủ Shop Bóng Tối chính là Thần Chết Cổ Đại bị Demon King xé mất nửa linh hồn. Đôi Cánh Bóng Tối bán trong Shop vốn là một mảnh cơ thể Ngài — Ngài thuê Abyss Sovereign đi thu Đầu Lâu để một ngày đòi lại ngai vàng.',
    },
    panels: [
      {
        id: 'p15_1',
        sceneTag: 'HỒ SƠ MẬT #03 · CHỢ ĐEN LINH HỒN',
        caption: 'Người thường chỉ thấy một bức tường đá trống rỗng. Chỉ khi Abyss Sovereign chạm tay vào, cánh cửa Shop Bóng Tối mới hiện hình với kẻ buôn trùm mũ tím.',
        sfx: 'XÀO XẠC...',
        sfxColor: '#cc5de8',
        sfxSound: 'mystery',
        scene: {
          backdrop: 'mystery_shop',
          accentColor: '#cc5de8',
          mysteryNumber: 3,
          embers: true,
        },
      },
      {
        id: 'p15_2',
        sceneTag: 'TẬT XẤU KHÓ BỎ CỦA THIEF',
        caption: 'Không tin có thứ gì "chỉ bán cho Abyss", Thief rón rén vòng ra sau lưng định chôm xem dưới áo choàng có gì... và bị một bàn tay XƯƠNG LẠNH NGẮT tóm gọn cổ tay!',
        sfx: 'TÓM!!',
        sfxColor: '#ff4d6d',
        bubbles: [
          {
            speaker: 'Chủ Shop Vô Diện',
            text: 'Ngón tay của ngươi ấm quá nhỉ... Muốn để lại đây làm tiền cọc không?',
            position: 'top-left',
            tone: 'dark',
          },
          {
            speaker: 'Thief (Hồn Bay Lên Mây)',
            text: 'ỐI DỒI ÔI THA MẠNG!! TUI CHỈ HỎI GIÁ THÔI MÀ!!',
            position: 'bottom-right',
            tone: 'comedy',
          },
        ],
        scene: {
          backdrop: 'mystery_shop',
          accentColor: '#ff4d6d',
          heroes: [{ id: 'thief', xPct: 0.72, yPct: 0.66, dir: 'left', scale: 2.7 }],
        },
      },
      {
        id: 'p15_3',
        sceneTag: 'CUỘC ĐỐI THOẠI CỦA NHỮNG BÓNG MA',
        caption: 'Abyss Sovereign ném túi Đầu Lâu Quỷ lên quầy. Chủ Shop bật cười rợn gáy: chỉ Ngài mới thấy được lồng ngực trống rỗng không tim bên dưới lớp áo tím.',
        bubbles: [
          {
            speaker: 'Chủ Shop Bóng Tối',
            text: 'Vàng phàm nhân quá ồn ào. Đưa ta Đầu Lâu của lũ Boss — ta trả ngươi lại Đôi Cánh Tử Thần.',
            position: 'top-right',
            tone: 'dark',
          },
        ],
        scene: {
          backdrop: 'abyss_throne',
          accentColor: '#ff1e3c',
          magicRunes: true,
          heroes: [
            { id: 'abyss_sovereign', xPct: 0.48, yPct: 0.6, dir: 'down', scale: 3.1, darkWings: true, darkAura: true },
          ],
        },
      },
      {
        id: 'p15_4',
        sceneTag: 'SỨC MẠNH MỚI ĐƯỢC GIẢI PHÓNG',
        caption: 'Hào Quang Đỏ Đen và Sóng Xung Kích Khai Hỏa bùng lên quanh người Abyss Sovereign — nhưng ánh mắt Celestial God đứng ở cửa lại thoáng nét u sầu.',
        sfx: 'BÙNG NỔ!!',
        sfxColor: '#ff1e3c',
        sfxSound: 'roar',
        scene: {
          backdrop: 'abyss_throne',
          accentColor: '#ff1e3c',
          speedLines: true,
          heroes: [
            { id: 'abyss_sovereign', xPct: 0.36, yPct: 0.6, dir: 'right', scale: 3.0, stars: 5, darkWings: true, darkAura: true },
            { id: 'celestial_god', xPct: 0.72, yPct: 0.62, dir: 'left', scale: 2.8, stars: 5 },
          ],
        },
      },
      {
        id: 'p15_5',
        sceneTag: 'TẤM BIA ĐÁ VỠ ĐÔI DƯỚI ĐÁY VỰC',
        caption: 'Trên bước đường ra khỏi chợ đen, cả đội chạm trán tấm bia đá cổ xưa nhất thế giới — nơi cất giữ Bí Ẩn #4 về hai vị thần của nhóm.',
        scene: {
          backdrop: 'mystery_twins',
          accentColor: '#22d3ee',
          magicRunes: true,
        },
      },
    ],
  },

  // === TRANG 16 — BÍ ẨN 4 ===
  {
    pageNumber: 16,
    chapterLabel: 'Hồi IV · Bóc Trần Năm Bí Ẩn Chấn Động',
    title: 'Bí Ẩn IV: Lời Thề Đau Đớn Của Ngôi Sao Sinh Đôi',
    subtitle: 'Vì sao Thần Vương Ánh Sáng và Chúa Tể Hắc Ám chưa từng nhìn thẳng vào mắt nhau?',
    layout: 'manga-quad',
    accentColor: '#22d3ee',
    cueSound: 'mystery',
    isMysteryPage: 4,
    secretNote: {
      title: 'Giải Mã Bí Ẩn #4 · Nhật Thực Song Sinh',
      detail: 'Celestial God và Abyss Sovereign vốn là HAI ANH EM RUỘT sinh ra từ cùng một ngôi sao. Khi độc tố Bóng Tối tràn lên đe dọa nuốt chửng cả hai, người em đã lặng lẽ uống cạn toàn bộ chất độc đó để anh trai được thuần khiết.',
    },
    panels: [
      {
        id: 'p16_1',
        sceneTag: 'HỒ SƠ MẬT #04 · BIA ĐÁ THƯỢNG CỔ',
        caption: 'Wizard lau lớp bụi ngàn năm trên tấm bia đôi: một nửa rực lam thái dương, nửa kia nhuốm đỏ vực thẳm. Cả hai nửa ghép lại thành MỘT ngôi sao duy nhất!',
        sfx: 'CHẤN ĐỘNG!!',
        sfxColor: '#22d3ee',
        sfxSound: 'thunder',
        bubbles: [
          {
            speaker: 'Ranger (Sửng Sốt)',
            text: 'Khoan đã... Tức là Thần Vương và Chúa Tể Hắc Ám vốn là HAI ANH EM SONG SINH?!',
            position: 'top-left',
            tone: 'mystery',
          },
        ],
        scene: {
          backdrop: 'mystery_twins',
          accentColor: '#22d3ee',
          mysteryNumber: 4,
          magicRunes: true,
        },
      },
      {
        id: 'p16_2',
        sceneTag: 'HỒI ỨC NGÀN NĂM TRƯỚC',
        caption: 'Trong ký ức xa xưa, khi lời nguyền Bóng Đêm trỗi dậy, chỉ một người có thể giữ lại hình hài Ánh Sáng để bảo vệ thế gian. Người em đã không chút do dự đưa tay đón lấy bóng tối.',
        bubbles: [
          {
            speaker: 'Celestial God (Trong Ký Ức)',
            text: 'Đừng! Chia cho huynh một nửa đi — đệ sẽ mãi bị cả thế giới ghét bỏ đó!!',
            position: 'top-left',
            tone: 'divine',
          },
        ],
        scene: {
          backdrop: 'mystery_twins',
          accentColor: '#38bdf8',
          rain: true,
          ashSnow: true,
          heroes: [
            { id: 'celestial_god', xPct: 0.3, yPct: 0.62, dir: 'right', scale: 2.9, stars: 5 },
            { id: 'abyss_sovereign', xPct: 0.7, yPct: 0.62, dir: 'left', scale: 2.9, stars: 5, darkWings: true },
          ],
        },
      },
      {
        id: 'p16_3',
        sceneTag: 'NỖI ĐAU CHÔN GIẤU NGÀN NĂM',
        caption: 'Một ngàn năm qua, người anh đứng trên trời cao nghe lời ca tụng; người em lủi thủi dưới đáy vực gánh hết tiếng nguyền rủa... nhưng chưa một ngày ngừng bảo vệ nhau.',
        bubbles: [
          {
            speaker: 'Abyss Sovereign (Khẽ Quay Đi)',
            text: 'Ánh sáng là phần của huynh. Lũ sâu bọ dơ bẩn kia... cứ để đệ dọn sạch trong bóng tối.',
            position: 'bottom-right',
            tone: 'dark',
          },
        ],
        scene: {
          backdrop: 'abyss_throne',
          accentColor: '#ff4d6d',
          embers: true,
          heroes: [
            { id: 'abyss_sovereign', xPct: 0.5, yPct: 0.6, dir: 'down', scale: 3.1, stars: 5, darkWings: true, darkAura: true },
          ],
        },
      },
      {
        id: 'p16_4',
        sceneTag: 'CỘNG HƯỞNG NHẬT THỰC SONG SINH',
        caption: 'Ngay trước mắt cả đội, bàn tay Trắng-Lam và bàn tay Đỏ-Đen cùng vung lên: tia sáng Thái Dương và Hắc Hỏa hòa quyện thổi tung cánh cổng tiến tới phòng Gacha Lượng Tử!',
        sfx: 'CỘNG HƯỞNG!!',
        sfxColor: '#ffd43b',
        sfxSound: 'divine',
        scene: {
          backdrop: 'celestial_sun',
          accentColor: '#ffd43b',
          energyBeam: true,
          lightning: true,
          heroes: [
            { id: 'celestial_god', xPct: 0.34, yPct: 0.62, dir: 'right', scale: 2.9, stars: 5 },
            { id: 'abyss_sovereign', xPct: 0.66, yPct: 0.62, dir: 'left', scale: 2.9, stars: 5, darkWings: true },
          ],
        },
      },
    ],
  },

  // === TRANG 17 — BÍ ẨN 5 ===
  {
    pageNumber: 17,
    chapterLabel: 'Hồi IV · Bóc Trần Năm Bí Ẩn Chấn Động',
    title: 'Bí Ẩn V: Cỗ Máy Gacha & Cái Giá 1–2% Thời Không',
    subtitle: 'Sau giây phút nghẹn ngào là màn tranh luận cười ra nước mắt quanh chiếc máy 3 Ô',
    layout: 'story-five',
    accentColor: '#ffd43b',
    cueSound: 'jackpot',
    isMysteryPage: 5,
    secretNote: {
      title: 'Giải Mã Bí Ẩn #5 · Neo Tỷ Lệ Vũ Trụ',
      detail: 'Cỗ Máy Gacha thu đúng 1–2% số Xu hiện có làm "mỏ neo lượng tử": dù Chỉ Huy mới khởi đầu hay đã là tỷ phú, cánh cổng vẫn luôn mở công bằng theo đúng trọng lượng vận mệnh của bạn.',
    },
    panels: [
      {
        id: 'p17_1',
        sceneTag: 'HỒ SƠ MẬT #05 · ĐỒNG HỒ LƯỢNG TỬ',
        caption: 'Giữa căn phòng đầy bánh răng vàng, chiếc Máy Gacha 3 Ô đang nhấp nháy rực rỡ — và Thief lập tức rút Chìa Khóa ra đòi quay thử ngay lập tức!',
        sfx: 'CẠCH... XOAY!!',
        sfxColor: '#ffd43b',
        sfxSound: 'forge',
        scene: {
          backdrop: 'mystery_gacha',
          accentColor: '#ffd43b',
          mysteryNumber: 5,
          magicRunes: true,
        },
      },
      {
        id: 'p17_2',
        sceneTag: 'THẮC MẮC TRIẾT HỌC CỦA THIEF',
        caption: 'Khi thấy bảng giá ghi "Tốn 1–2% Xu hiện có", Thief tròn mắt tính toán rồi gãi đầu quay sang chất vấn Kỹ Sư Trưởng.',
        bubbles: [
          {
            speaker: 'Thief',
            text: 'Khoan!! Tức là người có 100 xu thì tốn 1 xu, còn đại gia 1 triệu xu lại tốn 20 ngàn xu để quay CÙNG MỘT CÁI MÁY À?!',
            position: 'top-left',
            tone: 'comedy',
          },
          {
            speaker: 'Wizard (Đeo Kính Đọc Hồ Sơ)',
            text: 'Bởi nó xé rách không-thời gian dựa trên khối lượng gia tài làm mỏ neo! Công bằng tuyệt đối!',
            position: 'bottom-right',
            tone: 'mystery',
          },
        ],
        scene: {
          backdrop: 'mystery_gacha',
          accentColor: '#ffd43b',
          heroes: [
            { id: 'thief', xPct: 0.3, yPct: 0.66, dir: 'right', scale: 2.7 },
            { id: 'wizard', xPct: 0.72, yPct: 0.66, dir: 'left', scale: 2.7 },
          ],
        },
      },
      {
        id: 'p17_3',
        sceneTag: 'BẢY-BẢY-SAO · NỔ HŨ THỜI GIAN',
        caption: 'Thief giật cần gạt! Ba ô vàng-lam quay tít rồi khóa chặt: 7 - ★ - 7! Một luồng sáng chói lọi bắn ra giữa phòng!',
        sfx: 'JACKPOTTTTT!!',
        sfxColor: '#3bc9db',
        sfxSound: 'jackpot',
        scene: {
          backdrop: 'mystery_gacha',
          accentColor: '#3bc9db',
          speedLines: true,
          energyBeam: true,
        },
      },
      {
        id: 'p17_4',
        sceneTag: 'BÁU VẬT TỪ DÒNG THỜI GIAN KHÁC',
        caption: 'Khẩu Abyss Reaper Cannon cùng chiến xa Tank Apocalypse King rơi thẳng xuống sàn! Toàn đội há hốc mồm không tin vào mắt mình.',
        bubbles: [
          {
            speaker: 'Warrior',
            text: 'Quay một phát ra nguyên chiếc xe tăng hạng nặng luôn hả trời?!',
            position: 'top-right',
            tone: 'comedy',
          },
        ],
        scene: {
          backdrop: 'mystery_gacha',
          accentColor: '#ffd43b',
          guns: [{ id: 'abyss_reaper_cannon', xPct: 0.28, yPct: 0.56, scale: 2.3 }],
          vehicles: [{ id: 'tank_apocalypse_king', xPct: 0.7, yPct: 0.64, scale: 2.2, dir: 'left', stars: 5 }],
        },
      },
      {
        id: 'p17_5',
        sceneTag: 'NĂM MẢNH GHÉP ĐÃ ĐỦ — TIẾN QUÂN!',
        caption: 'Năm Bí Ẩn đã được giải mã. Phía trước họ là bảy cánh cổng lửa dẫn thẳng xuống phòng ngai vàng của Chúa Tể Địa Ngục Demon King.',
        scene: {
          backdrop: 'boss_gate',
          accentColor: '#ff6b00',
          embers: true,
        },
      },
    ],
  },

  // === TRANG 18 ===
  {
    pageNumber: 18,
    chapterLabel: 'Hồi V · Tổng Tiến Công Tầng Sâu Địa Ngục',
    title: 'Đập Tan Cổng Gác Của Bảy Đại Hung Thần',
    subtitle: 'Trận đại chiến bốn vùng đất — nơi cả đội không một bước lùi',
    layout: 'action-five',
    accentColor: '#ff6b00',
    cueSound: 'roar',
    panels: [
      {
        id: 'p18_1',
        sceneTag: 'CỬA ẢI I · ĐAO PHỦ & MA VƯƠNG',
        caption: 'Overlord giăng mưa 12 cầu lửa bóng đêm, còn Shadow Blade lướt xuyên không gian chém đao khí tím — Warrior & Thief chia đôi cánh đánh thẳng vào trung tâm!',
        sfx: 'XOẸTTT!!',
        sfxColor: '#b197fc',
        sfxSound: 'slash',
        scene: {
          backdrop: 'boss_gate',
          accentColor: '#ff4d4f',
          slashArcs: true,
          enemies: [
            { archetype: 'boss', bossVariant: 'overlord', xPct: 0.34, yPct: 0.56, facingX: 1, scale: 0.72 },
            { archetype: 'boss', bossVariant: 'shadow_blade', xPct: 0.68, yPct: 0.56, facingX: -1, scale: 0.72 },
          ],
        },
      },
      {
        id: 'p18_2',
        sceneTag: 'CỬA ẢI II · BĂNG HÀ & THIÊN HỎA',
        caption: 'Trên bầu trời dung nham, Thiên Hỏa Cự Long phun bão lửa đối đầu Ranger, còn Lich King dựng tường tinh thể băng ngăn bước chiến xa.',
        sfx: 'GẦMMMM!!',
        sfxColor: '#ff6b00',
        sfxSound: 'roar',
        scene: {
          backdrop: 'boss_gate',
          biomeId: 'inferno',
          accentColor: '#ff6b00',
          embers: true,
          enemies: [
            { archetype: 'boss', bossVariant: 'sky_fire_dragon', xPct: 0.36, yPct: 0.5, facingX: 1, scale: 0.72 },
            { archetype: 'boss', bossVariant: 'lich_king', xPct: 0.7, yPct: 0.58, facingX: -1, scale: 0.72 },
          ],
        },
      },
      {
        id: 'p18_3',
        sceneTag: 'CỬA ẢI III · HIỆP SĨ SA NGÃ & HƯ KHÔNG',
        caption: 'Đại Thánh Hiệp Sĩ sa ngã vung cự kiếm vàng đánh bật lại Paladin, trong khi Hoàng Đế Hư Không bẻ cong trọng lực nuốt chửng mọi phát bắn!',
        sfx: 'CẢNH BÁO ĐỎ!',
        sfxColor: '#ffd43b',
        sfxSound: 'thunder',
        scene: {
          backdrop: 'boss_gate',
          accentColor: '#e599f7',
          lightning: true,
          enemies: [
            { archetype: 'boss', bossVariant: 'boss_grand_knight', xPct: 0.34, yPct: 0.58, facingX: 1, scale: 0.72 },
            { archetype: 'boss', bossVariant: 'void_emperor', xPct: 0.68, yPct: 0.56, facingX: -1, scale: 0.72 },
          ],
        },
      },
      {
        id: 'p18_4',
        sceneTag: 'PHÁ VỠ VÒNG VÂY BẰNG XE CƠ GIỚI',
        caption: 'Chiến xa Tank Plasma Aegis lao lên trước với cặp lưỡi cưa xoay đỏ rực, nghiền nát lá chắn băng và mở toang đại lộ dẫn vào Đại Điện!',
        sfx: 'NÁT VỤN!!',
        sfxColor: '#38bdf8',
        sfxSound: 'explosion',
        scene: {
          backdrop: 'citadel',
          accentColor: '#38bdf8',
          speedLines: true,
          vehicles: [{ id: 'tank_plasma_aegis', xPct: 0.52, yPct: 0.64, scale: 2.35, dir: 'right', stars: 5 }],
          attachments: { chainsaw: true, ram_spikes: true, spinning_scythes: true },
        },
      },
      {
        id: 'p18_5',
        sceneTag: 'TRƯỚC CÁNH CỬA ĐẠI ĐIỆN MÁU',
        caption: 'Cả bảy vị hung thần gục ngã. Trước mặt Bảy Chiến Thần chỉ còn lại duy nhất một ngai xương trắng — và kẻ đang ngồi đợi sẵn.',
        bubbles: [
          {
            speaker: 'Celestial God',
            text: 'Tất cả giơ khiên lên! Hắn khác hoàn toàn với lũ thuộc hạ vừa rồi...',
            position: 'top-left',
            tone: 'divine',
          },
        ],
        scene: {
          backdrop: 'demon_rebirth',
          accentColor: '#ff1e3c',
          embers: true,
        },
      },
    ],
  },

  // === TRANG 19 ===
  {
    pageNumber: 19,
    chapterLabel: 'Hồi V · Tổng Tiến Công Tầng Sâu Địa Ngục',
    title: 'Demon King · Mạng Thứ Hai Kinh Hoàng',
    subtitle: 'Từ tiếng cười ăn mừng hụt tới khoảnh khắc dồn toàn bộ sinh mệnh vào đòn phản công cuối',
    layout: 'story-five',
    accentColor: '#ff1e3c',
    cueSound: 'explosion',
    panels: [
      {
        id: 'p19_1',
        sceneTag: 'ĐẠI ĐIỆN CUỐI CÙNG · LIFE 1',
        caption: 'Trên ngai xương trắng, Chúa Tể Địa Ngục Demon King đội vương miện lửa bất diệt, xoay 3 lưỡi hái tử thần gầm vang rung chuyển đại điện!',
        sfx: 'ÁP ĐẢO!!',
        sfxColor: '#ff1e3c',
        sfxSound: 'roar',
        bubbles: [
          {
            speaker: 'Demon King',
            text: 'Ồ? Vượt qua 7 tên rác rưởi đó rồi à? Tốt! Khởi động xong rồi đấy!',
            position: 'top-right',
            tone: 'dark',
          },
        ],
        scene: {
          backdrop: 'demon_rebirth',
          accentColor: '#ff1e3c',
          lightning: true,
          embers: true,
          enemies: [{ archetype: 'boss', bossVariant: 'demon_king', xPct: 0.52, yPct: 0.56, facingX: -1, scale: 0.9 }],
        },
      },
      {
        id: 'p19_2',
        sceneTag: 'THANH MÁU ĐẦU TIÊN CHẠM 0 — ĂN MỪNG HỤT!',
        caption: 'Sau loạt hỏa lực dồn dập từ cả bảy người, Demon King quỵ xuống! Thief nhảy lên nóc xe tăng hò reo sớm: "THẮNG RỒI!! CHIA XU THÔI ANH EM ƠI!!"',
        sfx: 'HÚ HỒN?!',
        sfxColor: '#ffd43b',
        bubbles: [
          {
            speaker: 'Thief',
            text: 'Ê khoan... sao mặt đất lại rung mạnh hơn nữa vậy?!',
            position: 'bottom-left',
            tone: 'comedy',
          },
        ],
        scene: {
          backdrop: 'citadel',
          accentColor: '#ffd43b',
          heroes: [
            { id: 'thief', xPct: 0.34, yPct: 0.64, dir: 'right', scale: 2.7 },
            { id: 'ranger', xPct: 0.68, yPct: 0.64, dir: 'left', scale: 2.7 },
          ],
        },
      },
      {
        id: 'p19_3',
        sceneTag: 'THỨC TỈNH LIFE 2 · ĐÔI CÁNH HỦY DIỆT',
        caption: 'Màn hình đỏ rực! Demon King bẻ gãy xiềng tim, mọc đôi cánh quỷ thứ hai, hồi ĐẦY CÂY MÁU và mở Vòng 10 Sao Tận Thế quét bay cả chiếc xe dẫn đầu!',
        sfx: 'TÁI SINH!!',
        sfxColor: '#ff1e3c',
        sfxSound: 'explosion',
        bubbles: [
          {
            speaker: 'Demon King (Cuồng Loạn)',
            text: 'HÁ HÁ HÁ!! Mạng đầu tiên chỉ là để kiểm tra độ bền xương của các ngươi thôi!!',
            position: 'top-left',
            tone: 'dark',
          },
        ],
        scene: {
          backdrop: 'demon_rebirth',
          accentColor: '#ff1e3c',
          speedLines: true,
          lightning: true,
          embers: true,
          enemies: [{ archetype: 'boss', bossVariant: 'demon_king', xPct: 0.56, yPct: 0.54, facingX: -1, scale: 0.94 }],
        },
      },
      {
        id: 'p19_4',
        sceneTag: 'TUYỆT VỌNG & TIẾNG HÉT GIỮ VỮNG ĐỘI HÌNH',
        caption: 'Khiên của Warrior nứt đôi, máu chảy ướt vai Paladin. Ngay lúc Vòng 10 Sao giáng xuống, cả bảy người đồng loạt dồn sát lưng lại bên nhau.',
        bubbles: [
          {
            speaker: 'Paladin',
            text: 'ĐỪNG DỪNG XE! Bật Khiên và giữ chân ga hết cỡ!! Chúng ta chỉ thiếu MỘT người nữa thôi!',
            position: 'bottom-left',
            tone: 'hero',
          },
        ],
        scene: {
          backdrop: 'demon_rebirth',
          accentColor: '#ff922b',
          slashArcs: true,
          vehicles: [{ id: 'tank_plasma_aegis', xPct: 0.28, yPct: 0.66, scale: 2.15, dir: 'right', stars: 5 }],
          heroes: [{ id: 'paladin', xPct: 0.26, yPct: 0.48, scale: 2.55, dir: 'right', stars: 5 }],
          enemies: [{ archetype: 'boss', bossVariant: 'demon_king', xPct: 0.74, yPct: 0.56, facingX: -1, scale: 0.88 }],
        },
      },
      {
        id: 'p19_5',
        sceneTag: 'NGƯỜI THỨ TÁM ĐƯỢC TRIỆU HỒI',
        caption: 'Giữa lằn ranh sinh tử, Cánh Cổng Bình Minh thứ tám bỗng mở sáng lòa sau lưng họ — kết nối thẳng tới đôi tay của... CHỈ HUY (BẠN)!',
        sfx: 'TRIỆU HỒI!!',
        sfxColor: '#ffd43b',
        sfxSound: 'divine',
        scene: {
          backdrop: 'portal_finale',
          accentColor: '#ffd43b',
          magicRunes: true,
        },
      },
    ],
  },

  // === TRANG 20 ===
  {
    pageNumber: 20,
    chapterLabel: 'Hồi Kết · Bạn Là Mảnh Ghép Thứ Tám',
    title: 'Bước Qua Cánh Cổng Bình Minh',
    subtitle: 'Bảy Chiến Thần, chiến xa bọc gai cưa và Năm Bí Ẩn đều đã sẵn sàng nghe lệnh Chỉ Huy!',
    layout: 'climax-five',
    accentColor: '#ffd43b',
    cueSound: 'divine',
    secretNote: {
      title: 'Lời Thề Cuối Cùng · Chiến Thần Thứ 8',
      detail: 'Cánh cổng ánh sáng đã khóa chặt tọa độ của bạn. Từ khoảnh khắc bước vào sảnh chỉ huy, mọi chiến thắng, mọi chiến xa và mọi trang Bách Khoa Toàn Thư đều mang tên của riêng Chỉ Huy.',
    },
    panels: [
      {
        id: 'p20_1',
        sceneTag: 'ĐỘI TIÊN PHONG ĐÃ SẴN SÀNG',
        caption: 'Warrior siết lại chuôi kiếm, Ranger kéo căng dây cung, Thief mỉm cười tung đồng xu vàng, Wizard lật sang trang mới trắng tinh của Cổ Thư.',
        sfx: 'LÊN NÒNG!!',
        sfxColor: '#ffd43b',
        scene: {
          backdrop: 'citadel',
          accentColor: '#ffd43b',
          embers: true,
          heroes: [
            { id: 'warrior', xPct: 0.24, yPct: 0.64, dir: 'right', scale: 2.6, stars: 5 },
            { id: 'ranger', xPct: 0.5, yPct: 0.64, dir: 'right', scale: 2.6, stars: 5 },
            { id: 'thief', xPct: 0.76, yPct: 0.64, dir: 'left', scale: 2.6, stars: 5 },
          ],
        },
      },
      {
        id: 'p20_2',
        sceneTag: 'HẬU VỆ THÉP & MA THUẬT',
        caption: 'Paladin gõ búa vào tấm khiên lành lặn, Wizard giơ cao Quyền Trượng Sét Tím — mọi mất mát hôm qua hóa thành ngọn lửa hôm nay.',
        scene: {
          backdrop: 'holy_cathedral',
          accentColor: '#60a5fa',
          magicRunes: true,
          heroes: [
            { id: 'wizard', xPct: 0.34, yPct: 0.64, dir: 'right', scale: 2.7, stars: 5 },
            { id: 'paladin', xPct: 0.68, yPct: 0.64, dir: 'left', scale: 2.7, stars: 5 },
          ],
          shields: [{ id: 'celestial_bulwark', xPct: 0.5, yPct: 0.62, scale: 2.1 }],
        },
      },
      {
        id: 'p20_3',
        sceneTag: 'CHIẾN XA ĐƯỢC BỌC GAI CƯA TOÀN PHẦN',
        caption: 'Động cơ Tank Apocalypse King gầm vang với cưa xích, gai húc và cặp pháo hạng nặng hướng thẳng ra chiến trường!',
        sfx: 'BRỪMMMM!!',
        sfxColor: '#ff922b',
        sfxSound: 'roar',
        scene: {
          backdrop: 'garage_arsenal',
          accentColor: '#ff922b',
          speedLines: true,
          vehicles: [{ id: 'tank_apocalypse_king', xPct: 0.5, yPct: 0.64, scale: 2.3, dir: 'right', stars: 5 }],
          attachments: { chainsaw: true, ram_spikes: true, spinning_scythes: true },
        },
      },
      {
        id: 'p20_4',
        sceneTag: 'LỜI KÊU GỌI TỪ BẢY CHIẾN THẦN',
        caption: 'Tất cả cùng ngoái lại phía ánh sáng nơi BẠN đang đứng: "Không có Chỉ Huy, chúng tôi chỉ là những mảnh vỡ rời rạc!"',
        bubbles: [
          {
            speaker: 'Warrior & Cả Đội',
            text: 'Chỉ Huy! Cầm lấy vô lăng và viết tiếp chương cuối cùng cho Lands of Blight đi!',
            position: 'top-left',
            tone: 'hero',
          },
        ],
        scene: {
          backdrop: 'citadel',
          accentColor: '#ffd43b',
          speedLines: true,
          heroes: [
            { id: 'warrior', xPct: 0.16, yPct: 0.64, dir: 'right', scale: 2.55, stars: 5 },
            { id: 'ranger', xPct: 0.34, yPct: 0.62, dir: 'right', scale: 2.55, stars: 5 },
            { id: 'thief', xPct: 0.52, yPct: 0.64, dir: 'right', scale: 2.55, stars: 5 },
            { id: 'wizard', xPct: 0.68, yPct: 0.62, dir: 'left', scale: 2.55, stars: 5 },
            { id: 'paladin', xPct: 0.84, yPct: 0.62, dir: 'left', scale: 2.65, stars: 5 },
          ],
        },
      },
      {
        id: 'p20_5',
        sceneTag: 'CÁNH CỔNG BÌNH MINH · BƯỚC VÀO TRẬN CHIẾN',
        caption: 'Ánh sáng trắng-vàng đang bùng nở kéo bạn xuyên qua bức màn truyện tranh... Nhấn "Bước Vào Chiến Trường" ngay bây giờ!',
        sfx: 'CHÓI LÒA!!',
        sfxColor: '#ffffff',
        sfxSound: 'divine',
        isPortalFinale: true,
        bubbles: [
          {
            speaker: 'Thần Vương & Chúa Tể Vực Thẳm',
            text: 'Ánh Sáng hay Bóng Tối — vận mệnh thế giới nằm trọn trong tay NGƯƠI, Chỉ Huy!',
            position: 'top-right',
            tone: 'divine',
          },
        ],
        scene: {
          backdrop: 'portal_finale',
          accentColor: '#ffd43b',
          isPortalFinale: true,
          speedLines: true,
          magicRunes: true,
          heroes: [
            { id: 'celestial_god', xPct: 0.28, yPct: 0.62, dir: 'right', scale: 2.95, stars: 5 },
            { id: 'abyss_sovereign', xPct: 0.72, yPct: 0.62, dir: 'left', scale: 2.95, stars: 5, darkWings: true },
          ],
        },
      },
    ],
  },
];
