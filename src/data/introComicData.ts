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
    subtitle: 'Ngày mà hòa bình tưởng chừng kéo dài mãi mãi — cho tới đêm bầu trời nứt vỡ',
    layout: 'manga-quad',
    accentColor: '#ffd43b',
    cueSound: 'divine',
    secretNote: {
      title: 'Ghi Chép Cổ · Năm Thứ 0',
      detail: 'Năm Thánh Ấn được tạo ra để khóa chặt năm tầng sâu Địa Ngục. Không ai ngờ thứ đầu tiên làm nứt ấn lại chính là bàn tay của người bảo vệ.',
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
            text: 'Bốn trăm ca trực trôi qua trong tĩnh lặng. Cầu mong Năm Thánh Ấn mãi vững bền để kinh đô không bao giờ chứng kiến chiến tranh.',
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
        sceneTag: 'SÂN TẬP HOÀNG GIA · CỘNG HƯỞNG BẤT THƯỜNG',
        caption: 'Trong buổi diễn tập trấn giữ kinh thành, pháp sư trẻ Wizard bất ngờ cảm nhận dòng ma lực cổ đại dao động dữ dội — ngọn lửa lam bùng lên nứt toác mặt đá cẩm thạch.',
        sfx: 'VÚTTT! ĐOÀNG!',
        sfxColor: '#ff922b',
        sfxSound: 'explosion',
        tilt: 'right',
        bubbles: [
          {
            speaker: 'Warrior',
            text: 'Wizard! Dừng lại ngay — trận pháp hộ thành đang mất kiểm soát!',
            position: 'top-right',
            tone: 'hero',
          },
          {
            speaker: 'Wizard',
            text: 'Không phải do ta... có thứ gì đó bên dưới lòng đất đang hút cạn ma lực!',
            position: 'bottom-left',
            tone: 'mystery',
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
        caption: 'Họ không biết rằng ngay dưới chân mình, Ma Vương Overlord đã mở đôi mắt đỏ rực sau hàng nghìn năm ngủ yên.',
        sfx: 'THÌNH THỊCH...',
        sfxColor: '#ff2a4b',
        sfxSound: 'roar',
        bubbles: [
          {
            speaker: 'Ma Vương Overlord',
            text: 'Tận hưởng chút ánh sáng cuối cùng đi, lũ phàm nhân... Giờ phán xét đã điểm.',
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
            text: 'Bầu trời của các ngươi đã vỡ rồi... Từ giờ vùng đất này sẽ thuộc về bóng tối!',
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
        caption: 'Chỉ vài giờ sau đêm định mệnh, cả quảng trường hoàng gia chìm trong biển tro tàn. Warrior siết chặt thanh kiếm gãy giữa màn mưa đen.',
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
    subtitle: 'Cuộc càn quét đầu tiên ngoài ngoại ô — khi bóng tối tràn ngập mọi ngả đường',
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
        sceneTag: 'MƯA BOM & ĐỢT CÔNG PHÁ ĐẦU TIÊN',
        caption: 'Giữa tiếng gầm xé đêm, bầy Goblin Bomber điên cuồng ném hàng loạt thùng thuốc nổ mở đường, ép đội tiên phong của lũ Khô Lâu lao xuyên qua làn lửa tiến thẳng về đoàn xe!',
        sfx: 'ĐÙNGGG!!',
        sfxColor: '#ffd43b',
        sfxSound: 'explosion',
        bubbles: [
          {
            speaker: 'Skeleton Knight',
            text: 'Khóa chặt tuyến rút lui của chúng! Không để kẻ nào thoát khỏi vòng vây!',
            position: 'top-left',
            tone: 'dark',
          },
          {
            speaker: 'Goblin Bomber',
            text: 'Tiêu diệt hết đội xe hộ tống! Nổ tung cánh cổng phía trước!',
            position: 'bottom-right',
            tone: 'dark',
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
        caption: 'Bóng đêm càng trở nên đặc quánh khi Cự Thần Đá và Băng Hồn Lãnh Nguyệt bước ra khỏi sương mù, ném tảng đá nghiền nát chiếc xe hộ tống số 2!',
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
        sfx: 'CHẶN LẠI!!',
        sfxColor: '#ff6b6b',
        sfxSound: 'roar',
        scene: {
          backdrop: 'citadel',
          accentColor: '#ff6b6b',
          rain: true,
          ashSnow: true,
          heroes: [{ id: 'warrior', xPct: 0.46, yPct: 0.64, dir: 'right', scale: 2.7 }],
          enemies: [
            { archetype: 'brute', xPct: 0.78, yPct: 0.64, facingX: -1 },
            { archetype: 'necromancer_mob', xPct: 0.22, yPct: 0.56, facingX: 1 },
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
    chapterLabel: 'Hồi II · Nước Mắt & Lời Thề Của Bảy Chiến Thần',
    title: 'Warrior · Bảy Ngày Đêm Ở Cổng Bắc',
    subtitle: 'Người chiến binh đứng vững khi áo giáp nứt toác — và thề không bao giờ để đồng đội ngã xuống vô ích',
    layout: 'manga-quad',
    accentColor: '#ff922b',
    cueSound: 'slash',
    panels: [
      {
        id: 'p4_1',
        sceneTag: 'NGÀY THỨ 4 · DƯỚI MƯA TÊN',
        caption: '10 phút kéo dài thành 7 ngày đêm sinh tử. Khi bầy quái vây kín chân tường, Warrior vẫn đứng mũi chịu sào để giữ vững tinh thần cho toàn bộ hàng phòng thủ.',
        sfx: 'KENGGGG!!',
        sfxColor: '#ffd43b',
        sfxSound: 'slash',
        bubbles: [
          {
            speaker: 'Warrior',
            text: 'Bước qua xác ta trước khi dám chạm vào một người dân nào sau cánh cổng này!',
            position: 'top-right',
            tone: 'hero',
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
        caption: 'Đến đêm thứ 7, tay trái Warrior tê dại và kiếm đã sứt mẻ. Đội phó Kael lao ra chắn ngay trước mặt anh trước đợt tấn công của quái khổng lồ!',
        sfx: 'CHẮN!!',
        sfxColor: '#74c0fc',
        sfxSound: 'slash',
        bubbles: [
          {
            speaker: 'Đội Phó Kael',
            text: 'Ta không để cậu đứng một mình đâu! Cùng giữ lấy cánh cổng này!',
            position: 'top-left',
            tone: 'hero',
          },
        ],
        scene: {
          backdrop: 'citadel',
          accentColor: '#74c0fc',
          embers: true,
          heroes: [{ id: 'warrior', xPct: 0.34, yPct: 0.64, dir: 'right', scale: 2.9, stars: 4 }],
          shields: [{ id: 'steel_tower', xPct: 0.56, yPct: 0.62, scale: 2.2 }],
          enemies: [{ archetype: 'brute', xPct: 0.8, yPct: 0.64, facingX: -1, scale: 0.95 }],
        },
      },
      {
        id: 'p4_3',
        sceneTag: 'KHOẢNH KHẮC VĨNH BIỆT',
        caption: 'Ngay trước khi quả cầu lửa của Overlord nổ tung, Kael đẩy Warrior vào sau cánh cửa sắt rồi khóa cổng từ bên ngoài để cứu bạn mình.',
        sfx: 'RẦMMMM... CẠCH!',
        sfxColor: '#ff4d6d',
        sfxSound: 'explosion',
        bubbles: [
          {
            speaker: 'Đội Phó Kael (Kiêu Hãnh)',
            text: 'Cánh cổng này ta giữ... Cậu phải sống tiếp để bảo vệ tất cả mọi người, chiến hữu.',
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
          energyBeam: true,
          heroes: [{ id: 'warrior', xPct: 0.24, yPct: 0.66, dir: 'right', scale: 2.7 }],
          enemies: [{ archetype: 'boss', bossVariant: 'overlord', xPct: 0.74, yPct: 0.56, facingX: -1, scale: 0.78 }],
        },
      },
      {
        id: 'p4_4',
        sceneTag: 'CUỒNG NỘ TRẢM [Q] THỨC TỈNH',
        caption: 'Tiếng hét đau đớn của Warrior đánh thức chiêu Cuồng Nộ Trảm. Anh lao vút ra, một nhát kiếm chẻ đôi cả bầy quái đang chặn trước cổng!',
        sfx: 'XOẸTTTTTTTT!!',
        sfxColor: '#ffd43b',
        sfxSound: 'slash',
        bubbles: [
          {
            speaker: 'Warrior',
            text: 'KHÔNG MỘT AI ĐƯỢC PHÉP NGÃ XUỐNG TRƯỚC MẶT TA NỮA!!',
            position: 'top-left',
            tone: 'hero',
          },
        ],
        scene: {
          backdrop: 'citadel',
          accentColor: '#ffd43b',
          slashArcs: true,
          speedLines: true,
          heroes: [{ id: 'warrior', xPct: 0.36, yPct: 0.62, dir: 'right', scale: 3.2, stars: 5 }],
          enemies: [
            { archetype: 'skeleton_knight', xPct: 0.66, yPct: 0.62, facingX: -1 },
            { archetype: 'zombie', xPct: 0.84, yPct: 0.66, facingX: -1 },
          ],
        },
      },
    ],
  },

  // === TRANG 05 ===
  {
    pageNumber: 5,
    chapterLabel: 'Hồi II · Nước Mắt & Lời Thề Của Bảy Chiến Thần',
    title: 'Ranger · Mầm Xanh Giữa Rừng Tro Tàn',
    subtitle: 'Từ đống tro tàn quê hương, mũi tên phong linh tìm thấy người đồng hành đầu tiên',
    layout: 'story-five',
    accentColor: '#51cf66',
    cueSound: 'slash',
    panels: [
      {
        id: 'p5_1',
        sceneTag: 'TÀN TÍCH RỪNG EMERALD',
        caption: 'Rời Pháo Đài Bắc để tìm thêm người giúp, Warrior đi vào khu rừng Emerald cháy đen — nơi Ranger đang quỳ bên chiếc khăn cũ của em gái.',
        sfx: 'XÀO XẠC...',
        sfxColor: '#8ce99a',
        scene: {
          backdrop: 'emerald_forest',
          accentColor: '#51cf66',
          rain: true,
          ashSnow: true,
          heroes: [
            { id: 'warrior', xPct: 0.28, yPct: 0.64, dir: 'right', scale: 2.7 },
            { id: 'ranger', xPct: 0.64, yPct: 0.66, dir: 'down', scale: 2.9 },
          ],
        },
      },
      {
        id: 'p5_2',
        sceneTag: 'MẦM NON CUỐI CÙNG',
        caption: 'Giữa lớp tro lạnh, cả hai thấy một chồi cây xanh đang mọc lên xuyên qua khe nứt của chiếc Rương Rêu cổ đang rung nhẹ.',
        sfx: 'LẤP LÁNH...',
        sfxColor: '#69db7c',
        sfxSound: 'mystery',
        bubbles: [
          {
            speaker: 'Ranger',
            text: 'Chừng nào còn một mầm xanh... khu rừng này chưa chết. Và ta cũng vậy.',
            position: 'top-left',
            tone: 'hero',
          },
        ],
        scene: {
          backdrop: 'mystery_chest',
          biomeId: 'ocean',
          accentColor: '#69db7c',
          magicRunes: true,
          heroes: [
            { id: 'warrior', xPct: 0.16, yPct: 0.66, dir: 'right', scale: 2.4 },
            { id: 'ranger', xPct: 0.3, yPct: 0.66, dir: 'right', scale: 2.6 },
          ],
        },
      },
      {
        id: 'p5_3',
        sceneTag: 'MŨI TÊN TRONG BÓNG TỐI',
        caption: 'Warrior chưa kịp lên tiếng thì một con Blood Bat lao thẳng từ sau lưng anh. VÚT! Mũi tên ngọc của Ranger xuyên thủng nó cách vai Warrior chỉ một gang tay.',
        sfx: 'PHẬPPP!!',
        sfxColor: '#51cf66',
        sfxSound: 'slash',
        bubbles: [
          {
            speaker: 'Ranger (Ánh Mắt Sắc Lạnh)',
            text: 'Trong khu rừng này, mất tập trung một giây là đổi bằng cả mạng sống.',
            position: 'top-right',
            tone: 'hero',
          },
          {
            speaker: 'Warrior (Gật Đầu Kính Trọng)',
            text: 'Cảm ơn cậu, Xạ Thủ. Chúng ta cùng đi tiếp thôi.',
            position: 'bottom-left',
            tone: 'hero',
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
        caption: 'Với đôi mắt tinh tường bách phát bách trúng, Ranger bắn ra cơn mưa tên ngọc xanh dọn sạch bầy quái phục kích trên đường tới Hẻm Twilight.',
        sfx: 'VÚT! VÚT! VÚT!',
        sfxColor: '#8ce99a',
        sfxSound: 'slash',
        scene: {
          backdrop: 'emerald_forest',
          accentColor: '#40c057',
          speedLines: true,
          energyBeam: true,
          heroes: [{ id: 'ranger', xPct: 0.28, yPct: 0.64, dir: 'right', scale: 3.0, stars: 5 }],
          enemies: [
            { archetype: 'blood_bat', xPct: 0.68, yPct: 0.36, facingX: -1 },
            { archetype: 'thrower_kunai', xPct: 0.78, yPct: 0.64, facingX: -1 },
          ],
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
    chapterLabel: 'Hồi II · Nước Mắt & Lời Thề Của Bảy Chiến Thần',
    title: 'Thief · Lưỡi Dao Giữa Hẻm Tối',
    subtitle: 'Ẩn mình dưới lớp sương tím là kẻ săn mồi thầm lặng bảo vệ những đứa trẻ mồ côi cuối cùng',
    layout: 'action-five',
    accentColor: '#da77f2',
    cueSound: 'slash',
    panels: [
      {
        id: 'p6_1',
        sceneTag: 'HẺM ĐEN TWILIGHT · BÓNG MA TRONG SƯƠNG',
        caption: 'Vừa đặt chân vào hẻm tối, một lưỡi dao tím lạnh ngắt đã kề sát tầm mắt Warrior — bóng dáng Thief xuất hiện lặng lẽ trên ống khói đá.',
        sfx: 'VỤT!!',
        sfxColor: '#da77f2',
        bubbles: [
          {
            speaker: 'Thief',
            text: 'Đứng yên. Kẻ nào dám mang vũ khí vào Hẻm Twilight đều phải chứng minh mình không phải tay sai của lũ quỷ.',
            position: 'top-left',
            tone: 'hero',
          },
          {
            speaker: 'Warrior',
            text: 'Hạ dao xuống — chúng ta tới tìm con đường lên Tháp Arcana để kết liễu ác mộng này!',
            position: 'bottom-right',
            tone: 'hero',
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
        caption: 'Đúng lúc cả ba sắp giao chiến, một toán sát thủ phi tiêu từ mái nhà lao xuống tấn công những đứa trẻ đang trốn trong tầng hầm!',
        sfx: 'XOẸT! XOẸT!',
        sfxColor: '#ff4d6d',
        sfxSound: 'slash',
        scene: {
          backdrop: 'twilight_alley',
          accentColor: '#ff4d6d',
          speedLines: true,
          heroes: [{ id: 'thief', xPct: 0.5, yPct: 0.66, dir: 'right', scale: 2.6, stars: 4 }],
          enemies: [
            { archetype: 'thrower_kunai', xPct: 0.24, yPct: 0.58, facingX: 1 },
            { archetype: 'thrower_kunai', xPct: 0.76, yPct: 0.58, facingX: -1 },
          ],
        },
      },
      {
        id: 'p6_3',
        sceneTag: 'VŨ ĐIỆU ÁM ẢNH [Q]',
        caption: 'Ánh mắt Thief lạnh đi tức khắc. Lao nhanh như chớp trong làn khói tím, anh tung hàng loạt phi tiêu hạ gục toàn bộ toán sát thủ chỉ trong nháy mắt!',
        sfx: 'XOẸTTT!!',
        sfxColor: '#f783ac',
        sfxSound: 'slash',
        bubbles: [
          {
            speaker: 'Thief (Giọng Lạnh Băng)',
            text: 'Chuyện của người lớn thì mặc kệ... nhưng động vào lũ nhỏ trong hẻm này là ÁN TỬ.',
            position: 'top-right',
            tone: 'hero',
          },
        ],
        scene: {
          backdrop: 'twilight_alley',
          accentColor: '#f783ac',
          slashArcs: true,
          heroes: [{ id: 'thief', xPct: 0.34, yPct: 0.62, dir: 'right', scale: 3.1, stars: 5 }],
          enemies: [
            { archetype: 'thrower_kunai', xPct: 0.68, yPct: 0.58, facingX: -1 },
            { archetype: 'thrower_kunai', xPct: 0.82, yPct: 0.66, facingX: -1 },
          ],
        },
      },
      {
        id: 'p6_4',
        sceneTag: 'LỜI THỀ DƯỚI MÁI HẦM',
        caption: 'Ranger lặng lẽ chứng kiến Thief để lại toàn bộ số vàng kiếm được vào hộp gỗ cứu trợ những đứa trẻ mồ côi trước khi quay lại khoác áo choàng.',
        bubbles: [
          {
            speaker: 'Thief',
            text: 'Ta sẽ dẫn hai người lên Tháp Arcana. Trận chiến này phải kết thúc để lũ nhỏ không còn phải trốn trong bóng tối nữa.',
            position: 'bottom-left',
            tone: 'hero',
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
    chapterLabel: 'Hồi II · Nước Mắt & Lời Thề Của Bảy Chiến Thần',
    title: 'Wizard · Trang Giấy Xé Trong Cổ Thư',
    subtitle: 'Trận mưa thiên thạch cứu cả đội — và phát hiện khiến Đại Pháp Sư chết lặng',
    layout: 'story-five',
    accentColor: '#9775fa',
    cueSound: 'magic',
    panels: [
      {
        id: 'p7_1',
        sceneTag: 'CHÂN THÁP ARCANA BỊ BAO VÂY',
        caption: 'Khi bộ ba tới nơi, hàng trăm Khô Lâu và Zombie đang phá cổng tháp. Trên đỉnh tháp, Wizard phá vỡ khóa xích mở cuốn sách phép cổ!',
        sfx: 'ĐÙNGGGGGG!!',
        sfxColor: '#74c0fc',
        sfxSound: 'thunder',
        bubbles: [
          {
            speaker: 'Wizard',
            text: 'Lũ quái kia! Hãy xem sức mạnh thật sự của trận mưa thiên thạch này đi!',
            position: 'bottom-left',
            tone: 'hero',
          },
        ],
        scene: {
          backdrop: 'arcana_tower',
          accentColor: '#9775fa',
          lightning: true,
          magicRunes: true,
          heroes: [{ id: 'wizard', xPct: 0.5, yPct: 0.44, dir: 'down', scale: 3.0, stars: 4 }],
          enemies: [
            { archetype: 'skeleton_knight', xPct: 0.22, yPct: 0.72, facingX: 1 },
            { archetype: 'zombie', xPct: 0.78, yPct: 0.72, facingX: -1 },
          ],
        },
      },
      {
        id: 'p7_2',
        sceneTag: 'THIÊN THẠCH CỔ ĐẠI [Q] · TRẬN MƯA HỦY DIỆT',
        caption: 'Năm khối thiên thạch tím cùng tia sét lớn giáng thẳng từ mây đen, thiêu rụi toàn bộ bầy Khô Lâu và Zombie dưới chân tháp.',
        sfx: 'ZAPPPPP!! BÙM!!',
        sfxColor: '#b197fc',
        sfxSound: 'explosion',
        bubbles: [
          {
            speaker: 'Thief (Kinh Ngạc)',
            text: 'Sức tàn phá thật đáng sợ... toàn bộ vòng vây đã hóa thành tro bụi!',
            position: 'top-right',
            tone: 'hero',
          },
        ],
        scene: {
          backdrop: 'arcana_tower',
          accentColor: '#b197fc',
          lightning: true,
          embers: true,
          heroes: [{ id: 'wizard', xPct: 0.5, yPct: 0.38, dir: 'down', scale: 2.5, stars: 4 }],
          enemies: [
            { archetype: 'skeleton_knight', xPct: 0.28, yPct: 0.68, facingX: 1 },
            { archetype: 'zombie', xPct: 0.72, yPct: 0.68, facingX: -1 },
          ],
        },
      },
      {
        id: 'p7_3',
        sceneTag: 'TẦNG THƯỢNG · CỔ THƯ RƠI XUỐNG',
        caption: 'Cơn thịnh nộ lắng xuống. Gió thổi lật trang cuối cùng của quyển Cổ Thư — sắc mặt Wizard bỗng tái nhợt hoàn toàn.',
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
    chapterLabel: 'Hồi II · Nước Mắt & Lời Thề Của Bảy Chiến Thần',
    title: 'Paladin · Trái Tim Phàm Nhân Dưới Giáp Thép',
    subtitle: 'Không bất tử, đầy vết sẹo — nhưng không một cơn mưa đạn nào xuyên qua được tấm khiên anh giơ',
    layout: 'manga-quad',
    accentColor: '#3b82f6',
    cueSound: 'divine',
    panels: [
      {
        id: 'p8_1',
        sceneTag: 'ĐẠI THÁNH ĐIỆN ĐỔ NÁT',
        caption: 'Bên trong giáo đường thủng mái, cả đội bắt gặp Paladin đang cắm thanh búa xuống nền đá nứt, lặng lẽ đứng gác trước cánh cửa hầm trú ẩn của dân thường.',
        sfx: 'VỮNG CHÃI...',
        sfxColor: '#60a5fa',
        bubbles: [
          {
            speaker: 'Thief',
            text: 'Hiệp sĩ! Một mình anh định cản cả quân đoàn quỷ ngoài kia sao?',
            position: 'top-left',
            tone: 'hero',
          },
          {
            speaker: 'Paladin',
            text: 'Sau lưng ta là những sinh mạng cuối cùng của thánh điện. Dù chỉ còn một hơi thở, ta cũng không lùi bước.',
            position: 'bottom-right',
            tone: 'divine',
          },
        ],
        scene: {
          backdrop: 'holy_cathedral',
          accentColor: '#3b82f6',
          heroes: [
            { id: 'paladin', xPct: 0.24, yPct: 0.64, dir: 'right', scale: 2.9, stars: 4 },
            { id: 'warrior', xPct: 0.5, yPct: 0.66, dir: 'left', scale: 2.4 },
            { id: 'ranger', xPct: 0.64, yPct: 0.66, dir: 'left', scale: 2.35 },
            { id: 'thief', xPct: 0.77, yPct: 0.66, dir: 'left', scale: 2.35 },
            { id: 'wizard', xPct: 0.89, yPct: 0.66, dir: 'left', scale: 2.35 },
          ],
        },
      },
      {
        id: 'p8_2',
        sceneTag: 'CHỐNG ĐỠ THAY ĐỒNG ĐỘI',
        caption: 'Khi lũ quái ném cả chục quả bom về phía nhóm người dân đang chạy vào thánh điện, Paladin không né — anh quỳ xuống giơ Khiên Tháp che kín tất cả!',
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
          heroes: [{ id: 'paladin', xPct: 0.3, yPct: 0.64, dir: 'right', scale: 3.0, stars: 4 }],
          shields: [{ id: 'steel_tower', xPct: 0.52, yPct: 0.62, scale: 2.4 }],
          enemies: [
            { archetype: 'bomber_mob', xPct: 0.78, yPct: 0.6, facingX: -1 },
            { archetype: 'bomber_mob', xPct: 0.86, yPct: 0.7, facingX: -1 },
          ],
        },
      },
      {
        id: 'p8_3',
        sceneTag: 'THÁNH QUANG PHÁN QUYẾT [Q]',
        caption: 'Chiếc mũ sắt nứt vỡ nhưng Paladin vẫn vung búa gọi ánh sáng thánh: đánh bay đạn địch và hồi máu ngay cho cả đội!',
        sfx: 'CHÓI LÒA!!',
        sfxColor: '#ffd43b',
        sfxSound: 'divine',
        scene: {
          backdrop: 'holy_cathedral',
          accentColor: '#ffd43b',
          energyBeam: true,
          magicRunes: true,
          heroes: [
            { id: 'warrior', xPct: 0.18, yPct: 0.66, dir: 'right', scale: 2.4 },
            { id: 'paladin', xPct: 0.38, yPct: 0.64, dir: 'right', scale: 3.0, stars: 5 },
          ],
          enemies: [
            { archetype: 'bomber_mob', xPct: 0.72, yPct: 0.62, facingX: -1 },
            { archetype: 'skeleton_knight', xPct: 0.86, yPct: 0.66, facingX: -1 },
          ],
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
    chapterLabel: 'Hồi II · Nước Mắt & Lời Thề Của Bảy Chiến Thần',
    title: 'Celestial God · Vị Thần Bước Xuống Từ Mặt Trời',
    subtitle: 'Uy nghiêm tối thượng của Thần Vương Thái Dương giữa khoảnh khắc tuyệt vọng nhất',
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
        sceneTag: 'SỨC MẠNH Ý CHÍ PHÀM NHÂN',
        caption: 'Nhìn cỗ chiến xa bằng thép nứt nẻ vẫn hiên ngang đứng vững giữa biển lửa, ánh mắt Thần Vương thoáng vẻ khâm phục sâu sắc.',
        bubbles: [
          {
            speaker: 'Celestial God',
            text: 'Bằng sắt thép phàm trần mà các ngươi vẫn dám nghênh chiến với đội quân Địa Ngục... ý chí đó xứng đáng nhận thánh ân.',
            position: 'top-left',
            tone: 'divine',
          },
          {
            speaker: 'Thief',
            text: 'Hãy ban sức mạnh cho cỗ xe này đi Thần Vương — chúng tôi sẽ mở đường máu xé toạc phòng tuyến địch!',
            position: 'bottom-right',
            tone: 'hero',
          },
        ],
        scene: {
          backdrop: 'celestial_sun',
          accentColor: '#ffd43b',
          heroes: [
            { id: 'celestial_god', xPct: 0.24, yPct: 0.62, dir: 'right', scale: 2.8, stars: 5 },
            { id: 'warrior', xPct: 0.8, yPct: 0.66, dir: 'left', scale: 2.5 },
          ],
          vehicles: [{ id: 'tank_iron_bastion', xPct: 0.54, yPct: 0.7, scale: 2.1, dir: 'right' }],
        },
      },
      {
        id: 'p9_3',
        sceneTag: 'KIẾM TRẬN THÁI DƯƠNG · QUÉT SẠCH QUÁI',
        caption: 'Một cái vung tay của Celestial God triệu hồi hàng chục thanh kiếm ánh sáng bay quanh đội hình, quét sạch cả đợt quái tiếp viện trong chớp mắt.',
        sfx: 'XOẸT! BÙM!!',
        sfxColor: '#38bdf8',
        sfxSound: 'slash',
        scene: {
          backdrop: 'celestial_sun',
          accentColor: '#38bdf8',
          energyBeam: true,
          slashArcs: true,
          heroes: [{ id: 'celestial_god', xPct: 0.28, yPct: 0.6, dir: 'right', scale: 3.0, stars: 5 }],
          enemies: [
            { archetype: 'brute', xPct: 0.68, yPct: 0.64, facingX: -1 },
            { archetype: 'blood_bat', xPct: 0.78, yPct: 0.36, facingX: -1 },
            { archetype: 'zombie', xPct: 0.86, yPct: 0.68, facingX: -1 },
          ],
        },
      },
      {
        id: 'p9_4',
        sceneTag: 'ÁNH MẮT CẢNH GIÁC HƯỚNG VỀ VỰC THẲM',
        caption: 'Nhưng khi nhìn xuống hẻm núi đen phía trước, ánh mắt Thần Vương bỗng nghiêm lại. Ngài cảm thấy một nguồn sức mạnh hắc ám rất lạ không thuộc về Thiên Giới.',
        bubbles: [
          {
            speaker: 'Celestial God (Cảnh Giác)',
            text: '...Nguồn sức mạnh hắc ám đó không phải của Demon King. Ai đang thống trị dưới đáy vực vậy?',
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
        caption: 'Ngay dưới đáy hẻm núi trước mặt, hàng loạt con quỷ mạnh bỗng gục ngã — bởi có kẻ đang thẳng tay tiêu diệt cả đồng loại của chúng!',
        sfx: 'XOẸT!! RẦM!!',
        sfxColor: '#ff1e3c',
        sfxSound: 'roar',
        scene: {
          backdrop: 'abyss_throne',
          accentColor: '#ff1e3c',
          embers: true,
          lightning: true,
          heroes: [{ id: 'abyss_sovereign', xPct: 0.42, yPct: 0.58, dir: 'right', scale: 2.7, darkWings: true, darkAura: true }],
          enemies: [
            { archetype: 'brute', xPct: 0.72, yPct: 0.64, facingX: -1 },
            { archetype: 'skeleton_knight', xPct: 0.84, yPct: 0.68, facingX: -1 },
          ],
        },
      },
    ],
  },

  // === TRANG 10 ===
  {
    pageNumber: 10,
    chapterLabel: 'Hồi II · Nước Mắt & Lời Thề Của Bảy Chiến Thần',
    title: 'Abyss Sovereign · Kẻ Độc Hành Trong Bóng Đêm',
    subtitle: 'Sở hữu bộ giáp đá đen đáng sợ nhất vực sâu — nhưng lại lặng lẽ bảo vệ những người vô tội',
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
          slashArcs: true,
          heroes: [
            { id: 'abyss_sovereign', xPct: 0.48, yPct: 0.58, dir: 'down', scale: 3.1, stars: 5, darkWings: true, darkAura: true },
          ],
          enemies: [
            { archetype: 'brute', xPct: 0.2, yPct: 0.66, facingX: 1, scale: 0.85 },
            { archetype: 'brute', xPct: 0.8, yPct: 0.66, facingX: -1, scale: 0.85 },
          ],
        },
      },
      {
        id: 'p10_2',
        sceneTag: 'HỐ ĐEN TẬN THẾ [Q]',
        caption: 'Ngài mở một Hố Đen khổng lồ hút chặt và nghiền nát cả đoàn quân quỷ xung quanh để thu thập Đầu Lâu đổi vũ khí bóng tối.',
        sfx: 'HÚTTTTTTTT!!',
        sfxColor: '#a855f7',
        sfxSound: 'magic',
        scene: {
          backdrop: 'abyss_throne',
          accentColor: '#a855f7',
          speedLines: true,
          magicRunes: true,
          heroes: [
            { id: 'abyss_sovereign', xPct: 0.3, yPct: 0.6, dir: 'right', scale: 2.9, stars: 5, darkWings: true, darkAura: true },
          ],
          enemies: [
            { archetype: 'skeleton_knight', xPct: 0.66, yPct: 0.62, facingX: -1 },
            { archetype: 'zombie', xPct: 0.82, yPct: 0.68, facingX: -1 },
          ],
        },
      },
      {
        id: 'p10_3',
        sceneTag: 'TRẬN ĐỐI ĐẦU KHÔNG NGỜ',
        caption: 'Warrior rút kiếm định lao vào đối đầu — nhưng bất ngờ thấy Chúa Tể Hắc Ám đứng lặng giữa mưa, che chở cho một bé gái lạc đường.',
        sfx: 'LẶNG YÊN...',
        sfxColor: '#94a3b8',
        scene: {
          backdrop: 'blight_wasteland',
          accentColor: '#ff4d6d',
          rain: true,
          heroes: [
            { id: 'warrior', xPct: 0.28, yPct: 0.64, dir: 'right', scale: 2.7 },
            { id: 'abyss_sovereign', xPct: 0.66, yPct: 0.6, dir: 'left', scale: 2.9, darkWings: true },
          ],
        },
      },
      {
        id: 'p10_4',
        sceneTag: 'MỘT CỬ CHỈ THẦM LẶNG',
        caption: 'Ác thần không ra tay với người vô tội. Ngài quay lưng về phía nhóm Warrior và đồng ý cùng tiến đánh kẻ thù chung.',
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
        caption: 'Lần đầu tiên, cả đội Ánh Sáng lẫn Bóng Tối cùng bước vào xưởng chiến xa để trang bị vũ khí mạnh nhất chuẩn bị tổng tấn công!',
        scene: {
          backdrop: 'garage_arsenal',
          accentColor: '#339af0',
          heroes: [
            { id: 'warrior', xPct: 0.14, yPct: 0.66, dir: 'right', scale: 2.15 },
            { id: 'ranger', xPct: 0.29, yPct: 0.66, dir: 'right', scale: 2.15 },
            { id: 'thief', xPct: 0.44, yPct: 0.66, dir: 'right', scale: 2.15 },
            { id: 'wizard', xPct: 0.58, yPct: 0.66, dir: 'right', scale: 2.15 },
            { id: 'paladin', xPct: 0.72, yPct: 0.64, dir: 'left', scale: 2.2 },
            { id: 'celestial_god', xPct: 0.86, yPct: 0.62, dir: 'left', scale: 2.15 },
          ],
        },
      },
    ],
  },

  // === TRANG 11 ===
  {
    pageNumber: 11,
    chapterLabel: 'Hồi III · Cơ Khí Điên Cuồng & Lò Rèn Hủy Diệt',
    title: 'Binh Xưởng Chiến Xa · Lò Thép Kháng Chiến',
    subtitle: 'Mỗi tấm thép và mỗi nòng súng đều được đúc để xuyên thủng phòng tuyến Địa Ngục',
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
        sceneTag: 'VŨ TRANG TỐI ĐA · HỎA LỰC TỔNG LỰC',
        caption: 'Đội kỹ sư lắp đặt đồng thời cặp Gatling Vulcan lên tháp pháo, bổ sung Tên Lửa Dẫn Đường và Shotgun Bão Tố hai bên sườn xe để xuyên phá đội hình dày đặc.',
        sfx: 'BRRRRRRRT!!',
        sfxColor: '#ffd43b',
        sfxSound: 'gunfire',
        bubbles: [
          {
            speaker: 'Ranger',
            text: 'Lực giật của cả ba cụm hỏa lực này cực lớn — khung gầm phải được gia cố tuyệt đối.',
            position: 'top-left',
            tone: 'hero',
          },
          {
            speaker: 'Thief',
            text: 'Cứ để ta lo cân bằng. Trước phòng tuyến của Ma Vương, chỉ có hỏa lực áp đảo mới mở được lối sống!',
            position: 'bottom-right',
            tone: 'hero',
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
        caption: 'Giữa lúc lò lửa sắp tắt vì thiếu mồi lửa cuối, Warrior đặt chiếc huy hiệu nứt đôi của người bạn Kael lên mặt đe để truyền ý chí vào bộ giáp.',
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
        caption: 'Warrior nắm chặt chuôi kiếm, Ranger kéo căng dây cung hướng thẳng về phía Wizard — không khí căng thẳng tới nghẹt thở.',
        bubbles: [
          {
            speaker: 'Warrior (Giọng Run Vì Giận)',
            text: 'Nói đi... Kael đã mất vì vết nứt đó... Chuyện này là thật sao?!',
            position: 'top-left',
            tone: 'hero',
          },
        ],
        scene: {
          backdrop: 'citadel',
          accentColor: '#ff4d6d',
          heroes: [
            { id: 'ranger', xPct: 0.16, yPct: 0.64, dir: 'right', scale: 2.55 },
            { id: 'warrior', xPct: 0.36, yPct: 0.64, dir: 'right', scale: 2.7 },
            { id: 'wizard', xPct: 0.74, yPct: 0.64, dir: 'left', scale: 2.75 },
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
    subtitle: 'Từ nỗi nghi ngờ trong khu rừng cổ tới khoảnh khắc lặng người trước ý chí bất diệt',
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
        caption: 'Khi áp tai xuống bề mặt chiếc Rương Rêu phủ kín dấu thời gian, Thief sững người lùi lại: bên trong lớp gỗ cổ đang vang lên nhịp đập trầm ấm như một trái tim còn sống.',
        sfx: 'THÌNH... THỊCH...',
        sfxColor: '#69db7c',
        sfxSound: 'mystery',
        bubbles: [
          {
            speaker: 'Thief',
            text: 'Cẩn thận... thứ bên trong chiếc rương này không phải cạm bẫy thông thường. Nó có nhịp đập của sự sống.',
            position: 'top-left',
            tone: 'mystery',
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
    subtitle: 'Bí mật kinh hoàng sau tấm màn tím — và giao kèo đẫm máu của Thần Chết Cổ Đại',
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
        sceneTag: 'RANH GIỚI CỦA KẺ BUÔN LINH HỒN',
        caption: 'Thief định tiến lại do thám nguồn năng lượng dưới lớp áo choàng tím, nhưng một bàn tay xương lạnh lẽo lập tức khóa chặt cổ tay anh trong luồng hắc khí nghẹt thở.',
        sfx: 'TÓM!!',
        sfxColor: '#ff4d6d',
        bubbles: [
          {
            speaker: 'Chủ Shop Vô Diện',
            text: 'Chạm vào thứ vượt quá sức chịu đựng của phàm nhân... ngươi không sợ linh hồn mình tan vỡ sao?',
            position: 'top-left',
            tone: 'dark',
          },
          {
            speaker: 'Thief (Lùi Bước Cảnh Giác)',
            text: 'Một uy áp lạnh đến thấu xương... Kẻ này tuyệt đối không phải người phàm!',
            position: 'bottom-right',
            tone: 'mystery',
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
        caption: 'Abyss Sovereign đặt túi Đầu Lâu Quỷ lên bệ đá. Bầu không khí chợt đông đặc: chỉ Ngài mới nhìn thấu lồng ngực trống rỗng không tim ẩn dưới lớp áo choàng tím.',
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
        caption: 'Hào Quang Đỏ Đen và Sóng Xung Kích Khai Hỏa bùng lên quanh người Abyss Sovereign — khiến Celestial God đứng ở cửa lập tức siết chặt thanh kiếm cảnh giác.',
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
        caption: 'Trên bước đường ra khỏi chợ đen, cả đội chạm trán tấm bia đá cổ xưa nhất thế giới — nơi cất giữ Bí Ẩn #4 về hai thế lực đối lập trong nhóm.',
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
    title: 'Bí Ẩn IV: Lời Thề Đình Chiến Của Hai Kẻ Xa Lạ Tối Thượng',
    subtitle: 'Vì sao Thần Vương Ánh Sáng và Chúa Tể Hắc Ám — hai thế lực hoàn toàn không liên quan — lại cùng chiến đấu?',
    layout: 'manga-quad',
    accentColor: '#22d3ee',
    cueSound: 'mystery',
    isMysteryPage: 4,
    secretNote: {
      title: 'Giải Mã Bí Ẩn #4 · Giao Ước Ánh Sáng & Vực Thẳm',
      detail: 'Celestial God và Abyss Sovereign là HAI THỰC THỂ ĐỘC LẬP từ hai cõi hoàn toàn khác nhau — không hề có huyết thống hay quan hệ họ hàng. Vì cả Thiên Giới lẫn Vực Thẳm đều bị Demon King xâm chiếm, họ buộc phải lập giao ước đình chiến tạm thời để cùng tiêu diệt kẻ thù chung.',
    },
    panels: [
      {
        id: 'p16_1',
        sceneTag: 'HỒ SƠ MẬT #04 · BIA ĐÁ THƯỢNG CỔ',
        caption: 'Wizard lau lớp bụi ngàn năm trên tấm bia cổ: một nửa khắc ấn Thái Dương của Thiên Giới, nửa kia khắc ấn Vực Thẳm Độc Lập. Hai thế giới riêng biệt đã từng ký kết đình chiến một lần duy nhất!',
        sfx: 'CHẤN ĐỘNG!!',
        sfxColor: '#22d3ee',
        sfxSound: 'thunder',
        bubbles: [
          {
            speaker: 'Ranger (Sửng Sốt)',
            text: 'Khoan đã... Họ chẳng hề là người một nhà hay chung nguồn gốc — họ chỉ tạm đình chiến vì Demon King?!',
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
        sceneTag: 'HAI THẾ GIỚI KHÔNG CHUNG LỐI',
        caption: 'Trong quá khứ xa xôi, Thần Vương cai quản bầu trời cao bằng Thánh Quang; còn Chúa Tể Hắc Ám thống lĩnh Vực Thẳm bằng Hắc Hỏa và sừng quỷ. Hai kẻ chưa từng chạm mặt trước ngày đại họa giáng xuống.',
        bubbles: [
          {
            speaker: 'Celestial God (Lạnh Lùng)',
            text: 'Đừng hiểu lầm. Ta không tin ngươi — nhưng ta cần hỏa lực của ngươi để nghiền nát Demon King!',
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
        sceneTag: 'QUY TẮC CỦA KẺ ĐỘC HÀNH',
        caption: 'Ngàn năm độc hành giữa Vực Thẳm, Abyss Sovereign chẳng phục tùng ai — kẻ nào dám đặt chân vào lãnh địa của Ngài, kể cả quỷ dữ hay thần linh, đều phải trả giá.',
        bubbles: [
          {
            speaker: 'Abyss Sovereign (Khẽ Quay Đi)',
            text: 'Ta không cần liên minh. Giết xong Demon King, ngươi đi đường ngươi — ta về lại ngai vàng của ta.',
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
        sceneTag: 'VA CHẠM THÁI DƯƠNG & HẮC HỎA',
        caption: 'Ngay trước mắt cả đội, hai đối thủ không chung dòng máu cùng vung tay: tia sáng Thái Dương và Hắc Hỏa va chạm nổ tung cánh cổng tiến tới phòng Gacha Lượng Tử!',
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
    subtitle: 'Quy luật công bằng ẩn sâu bên trong cỗ máy 3 ô ánh sáng',
    layout: 'story-five',
    accentColor: '#ffd43b',
    cueSound: 'jackpot',
    isMysteryPage: 5,
    secretNote: {
      title: 'Giải Mã Bí Ẩn #5 · Cái Giá Công Bằng',
      detail: 'Cỗ Máy Gacha thu đúng 1–2% số Xu hiện có: dù bạn mới bắt đầu hay đã có rất nhiều tiền, mọi người đều mở cánh cổng với cùng một mức công bằng.',
    },
    panels: [
      {
        id: 'p17_1',
        sceneTag: 'HỒ SƠ MẬT #05 · ĐỒNG HỒ THỜI GIAN',
        caption: 'Giữa căn phòng đầy bánh răng vàng, cỗ máy 3 ô đang tỏa sáng bí ẩn — mở ra cánh cửa gọi vũ khí mạnh từ những thế giới khác.',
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
        sceneTag: 'QUY LUẬT CÔNG BẰNG',
        caption: 'Nhìn dòng chữ cổ khắc trên thân máy: "Trả đúng 1–2% số xu đang có", Thief trầm ngâm quay sang hỏi Wizard.',
        bubbles: [
          {
            speaker: 'Thief',
            text: 'Tại sao cỗ máy này không đặt một mức giá cố định, mà lại thu theo từng người?',
            position: 'top-left',
            tone: 'mystery',
          },
          {
            speaker: 'Wizard (Đọc Chữ Cổ)',
            text: 'Vì nó mở cổng theo số tài sản mà mỗi người có. Dù ít hay nhiều, ai cũng có cơ hội như nhau.',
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
          heroes: [{ id: 'thief', xPct: 0.2, yPct: 0.66, dir: 'right', scale: 2.4 }],
        },
      },
      {
        id: 'p17_4',
        sceneTag: 'BÁU VẬT TỪ DÒNG THỜI GIAN KHÁC',
        caption: 'Khẩu Abyss Reaper Cannon cùng chiến xa Tank Apocalypse King giáng xuống giữa luồng ánh sáng vàng rực! Cả đội sững sờ trước uy thế của bảo vật thời không.',
        bubbles: [
          {
            speaker: 'Warrior',
            text: 'Sức mạnh của dòng thời gian khác... Với vũ khí này, chúng ta thực sự có cơ hội đánh bại Demon King!',
            position: 'top-right',
            tone: 'hero',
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
        caption: 'Overlord tung mưa cầu lửa đen, còn Shadow Blade chém lưỡi kiếm tím — Warrior và Thief chia hai hướng xông thẳng vào trận!',
        sfx: 'XOẸTTT!!',
        sfxColor: '#b197fc',
        sfxSound: 'slash',
        scene: {
          backdrop: 'boss_gate',
          accentColor: '#ff4d4f',
          slashArcs: true,
          heroes: [
            { id: 'warrior', xPct: 0.16, yPct: 0.66, dir: 'right', scale: 2.3 },
            { id: 'thief', xPct: 0.84, yPct: 0.66, dir: 'left', scale: 2.3 },
          ],
          enemies: [
            { archetype: 'boss', bossVariant: 'overlord', xPct: 0.36, yPct: 0.54, facingX: 1, scale: 0.66 },
            { archetype: 'boss', bossVariant: 'shadow_blade', xPct: 0.64, yPct: 0.54, facingX: -1, scale: 0.66 },
          ],
        },
      },
      {
        id: 'p18_2',
        sceneTag: 'CỬA ẢI II · BĂNG HÀ & THIÊN HỎA',
        caption: 'Giữa trời lửa nóng rực, Rồng Lửa phun bão lửa đối đầu Ranger, còn Lich King dựng tường băng chặn đường chiến xa.',
        sfx: 'GẦMMMM!!',
        sfxColor: '#ff6b00',
        sfxSound: 'roar',
        scene: {
          backdrop: 'boss_gate',
          biomeId: 'inferno',
          accentColor: '#ff6b00',
          embers: true,
          heroes: [{ id: 'ranger', xPct: 0.5, yPct: 0.72, dir: 'up', scale: 2.25 }],
          enemies: [
            { archetype: 'boss', bossVariant: 'sky_fire_dragon', xPct: 0.3, yPct: 0.44, facingX: 1, scale: 0.65 },
            { archetype: 'boss', bossVariant: 'lich_king', xPct: 0.74, yPct: 0.56, facingX: -1, scale: 0.65 },
          ],
        },
      },
      {
        id: 'p18_3',
        sceneTag: 'CỬA ẢI III · HIỆP SĨ SA NGÃ & HƯ KHÔNG',
        caption: 'Đại Hiệp Sĩ vung kiếm vàng đánh bật Paladin, trong khi Hoàng Đế Hư Không bóp méo bầu trời bằng tia sét tím!',
        sfx: 'ĐOÀNGGGGG!!',
        sfxColor: '#ffd43b',
        sfxSound: 'thunder',
        scene: {
          backdrop: 'boss_gate',
          accentColor: '#e599f7',
          lightning: true,
          heroes: [{ id: 'paladin', xPct: 0.16, yPct: 0.66, dir: 'right', scale: 2.35, stars: 5 }],
          enemies: [
            { archetype: 'boss', bossVariant: 'boss_grand_knight', xPct: 0.4, yPct: 0.58, facingX: -1, scale: 0.65 },
            { archetype: 'boss', bossVariant: 'void_emperor', xPct: 0.74, yPct: 0.54, facingX: -1, scale: 0.65 },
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
    subtitle: 'Khoảnh khắc tưởng chừng kết thúc — cho tới khi uy áp thực sự thức tỉnh',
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
            text: 'Vượt qua bảy hung thần của ta rồi sao? Tốt... hãy để ta đích thân kết thúc hy vọng của các ngươi!',
            position: 'top-right',
            tone: 'dark',
          },
        ],
        scene: {
          backdrop: 'demon_rebirth',
          accentColor: '#ff1e3c',
          lightning: true,
          embers: true,
          heroes: [
            { id: 'warrior', xPct: 0.16, yPct: 0.66, dir: 'right', scale: 2.3 },
            { id: 'paladin', xPct: 0.3, yPct: 0.64, dir: 'right', scale: 2.35, stars: 5 },
          ],
          enemies: [{ archetype: 'boss', bossVariant: 'demon_king', xPct: 0.66, yPct: 0.55, facingX: -1, scale: 0.85 }],
        },
      },
      {
        id: 'p19_2',
        sceneTag: 'THANH MÁU ĐẦU TIÊN CHẠM 0',
        caption: 'Sau loạt hỏa lực dồn dập từ cả bảy chiến thần, Demon King quỵ xuống giữa làn khói đỏ. Thế nhưng bầu không khí không hề dịu lại — mặt đất bỗng nứt toác rung chuyển dữ dội hơn trước!',
        sfx: 'CHẤN ĐỘNG!!',
        sfxColor: '#ffd43b',
        bubbles: [
          {
            speaker: 'Thief',
            text: 'Cảnh giác! Hắn chưa gục hẳn... luồng hắc khí đang tụ ngược về ngai vàng!',
            position: 'bottom-left',
            tone: 'mystery',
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
          energyBeam: true,
          vehicles: [{ id: 'tank_plasma_aegis', xPct: 0.24, yPct: 0.68, scale: 1.9, dir: 'right', stars: 5 }],
          enemies: [{ archetype: 'boss', bossVariant: 'demon_king', xPct: 0.66, yPct: 0.54, facingX: -1, scale: 0.9 }],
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
        caption: 'Warrior siết chặt chuôi kiếm, Ranger kéo căng dây cung, Thief rút cặp dao găm tím sắc lạnh, Wizard lật sang trang mới của Cổ Thư.',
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
