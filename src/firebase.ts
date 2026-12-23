import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  GoogleAuthProvider,
  inMemoryPersistence,
  setPersistence,
  signInWithPopup,
  signOut as firebaseSignOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  DEFAULT_PERSISTENT_STATE,
  DEFAULT_PET_LOADOUT,
  getBiomeById,
  getBossArmorById,
  getDifficultyById,
  getGunById,
  getHeroById,
  getShieldById,
  getVehicleAuxGunById,
  getVehicleById,
  getWingById,
  loadPersistentState,
  PETS,
  savePersistentState,
} from './data/gameData';
import {
  BiomeId,
  BossArmorId,
  DifficultyId,
  GameMode,
  GunId,
  HeroId,
  LeaderboardEntry,
  MatchHistoryEntry,
  PersistentState,
  PetId,
  PetLoadoutState,
  PetUpgradeState,
  HeroSavedLoadout,
  RunMatchSummary,
  ShieldId,
  VehicleAuxGunId,
  VehicleId,
} from './types/game';
import {
  hashPasswordPBKDF2,
  isHashedPassword,
  sanitizeAvatarUrl,
  sanitizePlainObject,
  verifyPasswordPBKDF2,
} from './utils/passwordCrypto';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
auth.languageCode = 'vi';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

let authPersistenceReady: Promise<void> | null = null;
function ensureAuthPersistence(): Promise<void> {
  if (!authPersistenceReady) {
    authPersistenceReady = setPersistence(auth, browserLocalPersistence)
      .catch(() => setPersistence(auth, browserSessionPersistence))
      .catch(() => setPersistence(auth, inMemoryPersistence))
      .catch(() => undefined);
  }
  return authPersistenceReady;
}
void ensureAuthPersistence();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export interface GoogleAuthDiagnostics {
  projectId: string;
  authDomain: string;
  databaseId: string;
  currentOrigin: string;
  currentHostname: string;
  inIframe: boolean;
  storageAvailable: boolean;
  signedInEmail: string | null;
  signedInUid: string | null;
  emailVerified: boolean | null;
}

export function getGoogleAuthDiagnostics(): GoogleAuthDiagnostics {
  let inIframe = false;
  let storageAvailable = false;
  let currentOrigin = '';
  let currentHostname = '';
  try {
    currentOrigin = window.location.origin;
    currentHostname = window.location.hostname;
    inIframe = window.self !== window.top;
  } catch {
    inIframe = true;
  }
  try {
    const k = '__lob_storage_probe__';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }
  return {
    projectId: firebaseConfig.projectId,
    authDomain: firebaseConfig.authDomain,
    databaseId: firebaseConfig.firestoreDatabaseId,
    currentOrigin,
    currentHostname,
    inIframe,
    storageAvailable,
    signedInEmail: auth.currentUser?.email || null,
    signedInUid: auth.currentUser?.uid || null,
    emailVerified: auth.currentUser ? auth.currentUser.emailVerified : null,
  };
}

export function formatGoogleAuthError(err: unknown): { code: string; message: string; hint?: string } {
  const code =
    typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: string }).code || '') : '';
  const rawMessage = err instanceof Error ? err.message : String(err || '');

  // Check serialized FirestoreErrorInfo
  if (rawMessage.startsWith('{') && rawMessage.includes('"operationType"')) {
    try {
      const parsed = JSON.parse(rawMessage) as FirestoreErrorInfo;
      const errText = parsed.error || '';
      if (errText.toLowerCase().includes('permission') || errText.includes('PERMISSION_DENIED')) {
        return {
          code: 'firestore/permission-denied',
          message: `Lỗi quyền đồng bộ Cloud (${parsed.operationType} ${parsed.path || ''}).`,
          hint: 'Hãy kiểm tra lại email Google đã xác minh hoặc nhấn Thử Lại / Chơi Trên Máy.',
        };
      }
      if (errText.toLowerCase().includes('quota')) {
        return {
          code: 'firestore/quota-exceeded',
          message: 'Máy chủ dữ liệu đang tạm quá tải (Quota exceeded).',
          hint: 'Bạn vẫn có thể chơi ở chế độ Trên Máy và thử đồng bộ lại sau.',
        };
      }
      return {
        code: `firestore/${parsed.operationType}`,
        message: `Lỗi đồng bộ dữ liệu (${parsed.operationType}): ${errText}`,
      };
    } catch {
      // fall through
    }
  }

  switch (code) {
    case 'auth/popup-closed-by-user':
      return {
        code,
        message: 'Bạn đã đóng cửa sổ đăng nhập Google trước khi hoàn tất.',
        hint: 'Nhấn lại nút Đăng Nhập Bằng Google và chọn tài khoản của bạn.',
      };
    case 'auth/cancelled-popup-request':
      return {
        code,
        message: 'Yêu cầu đăng nhập trước đó đã bị hủy do mở cửa sổ trùng lặp.',
        hint: 'Vui lòng chờ 1 giây rồi nhấn Đăng Nhập Bằng Google lại một lần.',
      };
    case 'auth/popup-blocked':
      return {
        code,
        message: 'Trình duyệt đã chặn cửa sổ Popup đăng nhập Google.',
        hint: 'Hãy cho phép Popup trên thanh địa chỉ trình duyệt hoặc mở game ở tab mới.',
      };
    case 'auth/unauthorized-domain': {
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      return {
        code,
        message: `Tên miền "${host}" chưa được cấp quyền trong Firebase Authentication.`,
        hint: 'Cần thêm tên miền này vào Authorized Domains trong Firebase Console, hoặc chọn tab Mật Khẩu / Trên Máy.',
      };
    }
    case 'auth/operation-not-allowed':
      return {
        code,
        message: 'Phương thức đăng nhập Google chưa được bật trong dự án Firebase.',
        hint: 'Bật Google Provider trong Firebase Console -> Authentication -> Sign-in method.',
      };
    case 'auth/network-request-failed':
      return {
        code,
        message: 'Lỗi kết nối mạng tới Google/Firebase. Hãy kiểm tra Wi-Fi hoặc VPN/chặn quảng cáo.',
      };
    case 'auth/web-storage-unsupported':
      return {
        code,
        message: 'Trình duyệt đang chặn Cookie/Web Storage của bên thứ ba.',
        hint: 'Hãy mở game ra tab mới hoặc bật Cookie bên thứ ba trong cài đặt trình duyệt.',
      };
    case 'auth/account-exists-with-different-credential':
      return {
        code,
        message: 'Email này đã tồn tại với phương thức đăng nhập khác.',
      };
    default:
      return {
        code: code || 'auth/unknown',
        message: rawMessage || 'Không thể đăng nhập tài khoản Google.',
      };
  }
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

function sanitizeSingleState(raw: unknown, includeAccountSlots: boolean): PersistentState {
  const base = structuredClone(DEFAULT_PERSISTENT_STATE);
  const safeRaw = sanitizePlainObject<unknown>(raw);
  if (!safeRaw || typeof safeRaw !== 'object' || Array.isArray(safeRaw)) {
    return { ...base, lastGiftClaimAt: 0, accountSlots: {} };
  }
  const parsed = safeRaw as Partial<PersistentState>;
  const objOrEmpty = <T extends object>(val: unknown): Partial<T> =>
    val && typeof val === 'object' && !Array.isArray(val) ? (val as Partial<T>) : {};

  const clampNum = (val: unknown, max: number, fallback = 0) =>
    typeof val === 'number' && Number.isFinite(val) ? Math.min(max, Math.max(0, val)) : fallback;

  const clampIntRange = (val: unknown, min: number, max: number, fallback: number) =>
    typeof val === 'number' && Number.isFinite(val) ? Math.min(max, Math.max(min, Math.floor(val))) : fallback;

  const smokeColors = Array.isArray(parsed.darkCosmetics?.unlockedSmokeColors)
    ? parsed.darkCosmetics.unlockedSmokeColors
        .filter((x): x is PersistentState['darkCosmetics']['exhaustColor'] => typeof x === 'string' && x.length <= 30)
        .slice(0, 10)
    : base.darkCosmetics.unlockedSmokeColors;

  const clampForgeMap = (val: unknown, maxKeys: number): Record<string, number> => {
    const rawMap = objOrEmpty<Record<string, unknown>>(val);
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(rawMap).slice(0, maxKeys)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        out[k.slice(0, 40)] = Math.min(20, Math.floor(v));
      }
    }
    return out;
  };

  const clampIntMap = (
    baseMap: Record<string, number>,
    val: unknown,
    maxKeys: number,
    maxVal = 9999
  ): Record<string, number> => {
    const merged: Record<string, unknown> = { ...baseMap, ...objOrEmpty<Record<string, unknown>>(val) };
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(merged).slice(0, maxKeys)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        out[k.slice(0, 40)] = Math.min(maxVal, Math.floor(v));
      }
    }
    return out;
  };

  const clampMergedBoolMap = (
    baseMap: Record<string, boolean>,
    val: unknown,
    maxKeys: number
  ): Record<string, boolean> => {
    const merged: Record<string, unknown> = { ...baseMap, ...objOrEmpty<Record<string, unknown>>(val) };
    const out: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(merged).slice(0, maxKeys)) {
      if (typeof v === 'boolean') {
        out[k.slice(0, 60)] = v;
      }
    }
    return out;
  };

  const clampSignedMap = (val: unknown, maxKeys: number): Record<string, number> => {
    const rawMap = objOrEmpty<Record<string, unknown>>(val);
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(rawMap).slice(0, maxKeys)) {
      if (typeof v === 'number' && Number.isFinite(v)) {
        out[k.slice(0, 60)] = Math.max(-20, Math.min(50, Math.floor(v)));
      }
    }
    return out;
  };

  const clampBoolMap = (val: unknown, maxKeys: number): Record<string, boolean> => {
    const rawMap = objOrEmpty<Record<string, unknown>>(val);
    const out: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(rawMap).slice(0, maxKeys)) {
      if (typeof v === 'boolean') {
        out[k.slice(0, 60)] = v;
      }
    }
    return out;
  };

  const clampStrMap = (val: unknown, maxKeys: number): Record<string, string> => {
    const rawMap = objOrEmpty<Record<string, unknown>>(val);
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(rawMap).slice(0, maxKeys)) {
      if (typeof v === 'string' && v.length <= 60) {
        out[k.slice(0, 40)] = v;
      }
    }
    return out;
  };

  const sanitizeGunSlots = (val: unknown): Record<string, GunId[]> => {
    const rawMap = objOrEmpty<Record<string, unknown>>(val);
    const out: Record<string, GunId[]> = {};
    for (const [k, v] of Object.entries(rawMap).slice(0, 30)) {
      if (Array.isArray(v)) {
        out[k.slice(0, 40)] = v
          .filter((id): id is GunId => typeof id === 'string' && id.length <= 40)
          .slice(0, 10);
      }
    }
    return out;
  };

  const cleanEquippedGunId: GunId | 'none' =
    parsed.equippedGunId === 'none'
      ? 'none'
      : getGunById((parsed.equippedGunId || 'pistol_silver') as GunId).id;
  const cleanMountedGunId: GunId | 'none' =
    parsed.mountedGunId === 'none' || (!parsed.mountedGunId && cleanEquippedGunId === 'none')
      ? 'none'
      : getGunById((parsed.mountedGunId || cleanEquippedGunId || 'pistol_silver') as GunId).id;

  const cleanAccountSlots: Record<number, PersistentState> = {};
  if (includeAccountSlots && parsed.accountSlots && typeof parsed.accountSlots === 'object') {
    for (const [slotKey, slotVal] of Object.entries(parsed.accountSlots).slice(0, 10)) {
      const numKey = Number(slotKey);
      if (Number.isInteger(numKey) && numKey >= 1 && numKey <= 10 && slotVal && typeof slotVal === 'object') {
        // Strip nested accountSlots inside saved slots to avoid exponential size blowup
        const sanitizedSlot = sanitizeSingleState(slotVal, false);
        sanitizedSlot.activeSaveSlot = numKey;
        cleanAccountSlots[numKey] = sanitizedSlot;
      }
    }
  }

  return {
    coins: clampNum(parsed.coins, 1_000_000_000_000, 0),
    diamonds: clampNum(parsed.diamonds, 1_000_000_000, 0),
    gachaKeys: clampNum(parsed.gachaKeys, 1_000_000_000, 0),
    gachaDailyDate: typeof parsed.gachaDailyDate === 'string' ? parsed.gachaDailyDate.slice(0, 20) : '',
    gachaDailyCount: clampNum(parsed.gachaDailyCount, 1000, 0),
    skulls: clampNum(parsed.skulls, 1_000_000_000, 0),
    darkCoins: clampNum(parsed.darkCoins, 1_000_000_000, 0),
    bestTimeSec: clampNum(parsed.bestTimeSec, 10_000_000, 0),
    bestKills: clampNum(parsed.bestKills, 100_000_000, 0),
    selectedHeroId: getHeroById((parsed.selectedHeroId || 'warrior') as HeroId).id,
    equippedGunId: cleanEquippedGunId,
    secondaryGunId:
      parsed.secondaryGunId && parsed.secondaryGunId !== 'none'
        ? getGunById(parsed.secondaryGunId as GunId).id
        : 'none',
    equippedVehicleId: getVehicleById((parsed.equippedVehicleId || 'buggy_scout') as VehicleId).id,
    mountedGunId: cleanMountedGunId,
    vehicleAuxGunId: getVehicleAuxGunById((parsed.vehicleAuxGunId || 'none') as VehicleAuxGunId)?.id || 'none',
    equippedShieldId:
      parsed.equippedShieldId === 'none'
        ? 'none'
        : getShieldById(parsed.equippedShieldId as ShieldId)?.id || 'wood_buckler',
    equippedArmorId: getBossArmorById(parsed.equippedArmorId as BossArmorId)?.id || 'none',
    armorFragments: clampNum(parsed.armorFragments, 1_000_000_000, 0),
    darkSteel: clampNum(parsed.darkSteel, 1_000_000_000, 0),
    attackPotions: clampNum(parsed.attackPotions, 1_000_000, 0),
    gunCounts: clampIntMap(base.gunCounts, parsed.gunCounts, 30, 99),
    unlockedGuns: clampMergedBoolMap(base.unlockedGuns, parsed.unlockedGuns, 30),
    gunLevels: clampIntMap(base.gunLevels, parsed.gunLevels, 30, 999),
    gunStars: clampIntMap(base.gunStars, parsed.gunStars, 30, 20),
    gunSkillLevels: clampIntMap(base.gunSkillLevels, parsed.gunSkillLevels, 30, 99),
    unlockedVehicles: clampMergedBoolMap(base.unlockedVehicles, parsed.unlockedVehicles, 30),
    vehicleLevels: clampIntMap(base.vehicleLevels, parsed.vehicleLevels, 30, 999),
    vehicleStars: clampIntMap(base.vehicleStars, parsed.vehicleStars, 30, 20),
    vehicleArmorLevels: clampIntMap(base.vehicleArmorLevels, parsed.vehicleArmorLevels, 30, 999),
    vehicleSpeedLevels: clampIntMap(base.vehicleSpeedLevels, parsed.vehicleSpeedLevels, 30, 999),
    vehicleSkillLevels: clampIntMap(base.vehicleSkillLevels, parsed.vehicleSkillLevels, 30, 99),
    unlockedVehicleAuxGuns: clampMergedBoolMap(base.unlockedVehicleAuxGuns, parsed.unlockedVehicleAuxGuns, 20),
    vehicleAuxGunLevels: clampIntMap(base.vehicleAuxGunLevels, parsed.vehicleAuxGunLevels, 20, 999),
    unlockedShields: clampMergedBoolMap(base.unlockedShields, parsed.unlockedShields, 20),
    shieldLevels: clampIntMap(base.shieldLevels, parsed.shieldLevels, 20, 999),
    shieldArmorLevels: clampIntMap(base.shieldArmorLevels, parsed.shieldArmorLevels, 20, 999),
    shieldHpLevels: clampIntMap(base.shieldHpLevels, parsed.shieldHpLevels, 20, 999),
    shieldReflectLevels: clampIntMap(base.shieldReflectLevels, parsed.shieldReflectLevels, 20, 999),
    unlockedArmors: clampMergedBoolMap(base.unlockedArmors, parsed.unlockedArmors, 20),
    forgedGuns: clampForgeMap(parsed.forgedGuns, 30),
    forgedVehicles: clampForgeMap(parsed.forgedVehicles, 30),
    forgedShields: clampForgeMap(parsed.forgedShields, 20),
    forgedHeroes: clampForgeMap(parsed.forgedHeroes, 20),
    unlockedHeroes: clampMergedBoolMap(base.unlockedHeroes, parsed.unlockedHeroes, 20),
    heroStars: clampIntMap(base.heroStars, parsed.heroStars, 20, 20),
    selectedBiomeId: getBiomeById(parsed.selectedBiomeId as BiomeId).id,
    biomeMasteryLevels: clampIntMap(base.biomeMasteryLevels, parsed.biomeMasteryLevels, 10, 999),
    lastGiftClaimAt: clampNum(parsed.lastGiftClaimAt, 9_999_999_999_999, 0),
    darkCosmetics: {
      exhaustColor:
        typeof parsed.darkCosmetics?.exhaustColor === 'string' && parsed.darkCosmetics.exhaustColor.length > 0 && parsed.darkCosmetics.exhaustColor.length <= 30
          ? parsed.darkCosmetics.exhaustColor
          : base.darkCosmetics.exhaustColor,
      unlockedSmokeColors: smokeColors.length > 0 ? smokeColors : ['none', 'crimson'],
      shadowWingsUnlocked: Boolean(parsed.darkCosmetics?.shadowWingsUnlocked),
      shadowWingsEnabled:
        typeof parsed.darkCosmetics?.shadowWingsEnabled === 'boolean'
          ? parsed.darkCosmetics.shadowWingsEnabled
          : true,
      gunShockwaveUnlocked: Boolean(parsed.darkCosmetics?.gunShockwaveUnlocked),
      gunShockwaveEnabled:
        typeof parsed.darkCosmetics?.gunShockwaveEnabled === 'boolean'
          ? parsed.darkCosmetics.gunShockwaveEnabled
          : true,
      darkAuraUnlocked: Boolean(parsed.darkCosmetics?.darkAuraUnlocked),
      darkAuraEnabled:
        typeof parsed.darkCosmetics?.darkAuraEnabled === 'boolean'
          ? parsed.darkCosmetics.darkAuraEnabled
          : true,
    },
    soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
    activeSaveSlot: clampIntRange(parsed.activeSaveSlot, 1, 10, 1),
    accountSlots: cleanAccountSlots,
    vehicleGunSlots: sanitizeGunSlots(parsed.vehicleGunSlots),
    unlockedAttachments: clampMergedBoolMap(base.unlockedAttachments, parsed.unlockedAttachments, 20),
    equippedAttachments: clampMergedBoolMap(base.equippedAttachments, parsed.equippedAttachments, 20),
    attachmentLevels: clampForgeMap(parsed.attachmentLevels, 20),
    mossyChestsOpened: clampNum(parsed.mossyChestsOpened, 1_000_000_000, 0),
    defeatedBosses: clampIntMap({}, parsed.defeatedBosses, 30, 99999),
    unlockedSkins: clampBoolMap(parsed.unlockedSkins, 60),
    equippedSkins: { ...base.equippedSkins, ...clampStrMap(parsed.equippedSkins, 20) },
    unlockedGearSkins: clampBoolMap(parsed.unlockedGearSkins, 200),
    equippedVehicleSkins: { ...base.equippedVehicleSkins, ...clampStrMap(parsed.equippedVehicleSkins, 30) },
    equippedShieldSkins: { ...base.equippedShieldSkins, ...clampStrMap(parsed.equippedShieldSkins, 30) },
    equippedGunSkins: { ...base.equippedGunSkins, ...clampStrMap(parsed.equippedGunSkins, 40) },
    riskStatDeltas: clampSignedMap(parsed.riskStatDeltas, 120),
    riskBonusSkills: clampBoolMap(parsed.riskBonusSkills, 120),
    halfPowerItems: clampBoolMap(parsed.halfPowerItems, 120),
    dailyQuests: (() => {
      const dqRaw = objOrEmpty<{ date?: unknown; progress?: unknown; claimed?: unknown }>(parsed.dailyQuests);
      return {
        date: typeof dqRaw.date === 'string' ? dqRaw.date.slice(0, 20) : '',
        progress: clampIntMap({}, dqRaw.progress, 20, 999999),
        claimed: clampBoolMap(dqRaw.claimed, 30),
      };
    })(),
    totalKills: clampNum(parsed.totalKills, 1_000_000_000, 0),
    totalGachaPulls: clampNum(parsed.totalGachaPulls, 1_000_000_000, 0),
    claimedAchievements: clampBoolMap(parsed.claimedAchievements, 60),
    difficulty: getDifficultyById(parsed.difficulty as DifficultyId).id,
    unlockedVehicleArmorPlates: clampMergedBoolMap(
      base.unlockedVehicleArmorPlates || {},
      parsed.unlockedVehicleArmorPlates,
      15
    ),
    equippedVehicleArmorPlates: clampMergedBoolMap(
      base.equippedVehicleArmorPlates || {},
      parsed.equippedVehicleArmorPlates,
      15
    ),
    vehicleArmorPlateLevels: clampIntMap(
      base.vehicleArmorPlateLevels || {},
      parsed.vehicleArmorPlateLevels,
      15,
      999
    ),
    unlockedHeroArmorPieces: clampMergedBoolMap(
      base.unlockedHeroArmorPieces || {},
      parsed.unlockedHeroArmorPieces,
      15
    ),
    equippedHeroArmorPieces: clampMergedBoolMap(
      base.equippedHeroArmorPieces || {},
      parsed.equippedHeroArmorPieces,
      15
    ),
    unlockedWings: clampBoolMap(parsed.unlockedWings, 40),
    equippedWingId:
      typeof parsed.equippedWingId === 'string' && parsed.equippedWingId !== 'none'
        ? getWingById(parsed.equippedWingId.slice(0, 40))?.id || 'none'
        : 'none',
    unlockedHeroPhase2: clampBoolMap(parsed.unlockedHeroPhase2, 20),
    rememberLoadout: typeof parsed.rememberLoadout === 'boolean' ? parsed.rememberLoadout : true,
    heroLoadouts: (() => {
      const rawMap = objOrEmpty<Record<string, unknown>>(parsed.heroLoadouts);
      const out: Record<string, HeroSavedLoadout> = {};
      for (const [heroKey, v] of Object.entries(rawMap).slice(0, 20)) {
        const hl = objOrEmpty<Partial<HeroSavedLoadout>>(v);
        const rawPetL = objOrEmpty<Partial<PetLoadoutState>>(hl.petLoadout);
        out[heroKey.slice(0, 40)] = {
          equippedGunId: hl.equippedGunId === 'none' ? 'none' : getGunById((hl.equippedGunId || 'pistol_silver') as GunId).id,
          secondaryGunId: hl.secondaryGunId && hl.secondaryGunId !== 'none' ? getGunById(hl.secondaryGunId as GunId).id : 'none',
          equippedVehicleId: getVehicleById((hl.equippedVehicleId || 'buggy_scout') as VehicleId).id,
          mountedGunId: hl.mountedGunId === 'none' ? 'none' : getGunById((hl.mountedGunId || 'pistol_silver') as GunId).id,
          vehicleAuxGunId: getVehicleAuxGunById((hl.vehicleAuxGunId || 'none') as VehicleAuxGunId)?.id || 'none',
          equippedShieldId: hl.equippedShieldId === 'none' ? 'none' : getShieldById(hl.equippedShieldId as ShieldId)?.id || 'wood_buckler',
          equippedArmorId: getBossArmorById(hl.equippedArmorId as BossArmorId)?.id || 'none',
          equippedWingId: hl.equippedWingId && hl.equippedWingId !== 'none' ? getWingById(String(hl.equippedWingId).slice(0, 40))?.id || 'none' : 'none',
          equippedAttachments: clampBoolMap(hl.equippedAttachments, 20),
          equippedHeroArmorPieces: clampBoolMap(hl.equippedHeroArmorPieces, 15),
          equippedVehicleArmorPlates: clampBoolMap(hl.equippedVehicleArmorPlates, 15),
          vehicleGunSlots: Array.isArray(hl.vehicleGunSlots)
            ? hl.vehicleGunSlots
                .slice(0, 10)
                .map((gid) => (gid === 'none' || !gid ? 'none' : getGunById(gid as GunId).id))
            : undefined,
          equippedPetId:
            typeof hl.equippedPetId === 'string' && hl.equippedPetId !== 'none' && PETS.some((p) => p.id === hl.equippedPetId)
              ? (hl.equippedPetId as PetId)
              : 'none',
          petLoadout: {
            equippedGunId: rawPetL.equippedGunId && rawPetL.equippedGunId !== 'none' ? getGunById(rawPetL.equippedGunId as GunId).id : 'none',
            secondaryGunId: rawPetL.secondaryGunId && rawPetL.secondaryGunId !== 'none' ? getGunById(rawPetL.secondaryGunId as GunId).id : 'none',
            equippedShieldId: rawPetL.equippedShieldId && rawPetL.equippedShieldId !== 'none' ? getShieldById(rawPetL.equippedShieldId as ShieldId)?.id || 'none' : 'none',
            equippedVehicleId: rawPetL.equippedVehicleId && rawPetL.equippedVehicleId !== 'none' ? getVehicleById(rawPetL.equippedVehicleId as VehicleId).id : 'none',
            equippedArmorId: getBossArmorById(rawPetL.equippedArmorId as BossArmorId)?.id || 'none',
            equippedWingId: rawPetL.equippedWingId && rawPetL.equippedWingId !== 'none' ? getWingById(String(rawPetL.equippedWingId).slice(0, 40))?.id || 'none' : 'none',
            equippedAttachments: clampMergedBoolMap(DEFAULT_PET_LOADOUT.equippedAttachments, rawPetL.equippedAttachments, 20),
            equippedHeroArmorPieces: clampMergedBoolMap(DEFAULT_PET_LOADOUT.equippedHeroArmorPieces, rawPetL.equippedHeroArmorPieces, 15),
          },
        };
      }
      return out;
    })(),
    unlockedPets: clampMergedBoolMap(base.unlockedPets || {}, parsed.unlockedPets, 20),
    equippedPetId:
      typeof parsed.equippedPetId === 'string' && parsed.equippedPetId !== 'none' && PETS.some((p) => p.id === parsed.equippedPetId)
        ? (parsed.equippedPetId as PetId)
        : 'none',
    petFormation:
      typeof parsed.petFormation === 'string' && ['orbit', 'vanguard', 'flank', 'guard'].includes(parsed.petFormation)
        ? (parsed.petFormation as 'orbit' | 'vanguard' | 'flank' | 'guard')
        : 'orbit',
    petUpgrades: (() => {
      const rawMap = objOrEmpty<Record<string, unknown>>(parsed.petUpgrades);
      const out: Record<string, PetUpgradeState> = {};
      for (const [petKey, v] of Object.entries(rawMap).slice(0, 20)) {
        const up = objOrEmpty<Partial<PetUpgradeState>>(v);
        out[petKey.slice(0, 40)] = {
          level: clampIntRange(up.level, 1, 20, 1),
          rangeLv: clampIntRange(up.rangeLv, 0, 99, 0),
          speedLv: clampIntRange(up.speedLv, 0, 99, 0),
          dmgLv: clampIntRange(up.dmgLv, 0, 99, 0),
          hpLv: clampIntRange(up.hpLv, 0, 99, 0),
          armorLv: clampIntRange(up.armorLv, 0, 99, 0),
          reflectLv: clampIntRange(up.reflectLv, 0, 99, 0),
        };
      }
      return out;
    })(),
    petLoadout: (() => {
      const rawPetL = objOrEmpty<Partial<PetLoadoutState>>(parsed.petLoadout);
      return {
        equippedGunId: rawPetL.equippedGunId && rawPetL.equippedGunId !== 'none' ? getGunById(rawPetL.equippedGunId as GunId).id : 'none',
        secondaryGunId: rawPetL.secondaryGunId && rawPetL.secondaryGunId !== 'none' ? getGunById(rawPetL.secondaryGunId as GunId).id : 'none',
        equippedShieldId: rawPetL.equippedShieldId && rawPetL.equippedShieldId !== 'none' ? getShieldById(rawPetL.equippedShieldId as ShieldId)?.id || 'none' : 'none',
        equippedVehicleId: rawPetL.equippedVehicleId && rawPetL.equippedVehicleId !== 'none' ? getVehicleById(rawPetL.equippedVehicleId as VehicleId).id : 'none',
        equippedArmorId: getBossArmorById(rawPetL.equippedArmorId as BossArmorId)?.id || 'none',
        equippedWingId: rawPetL.equippedWingId && rawPetL.equippedWingId !== 'none' ? getWingById(String(rawPetL.equippedWingId).slice(0, 40))?.id || 'none' : 'none',
        equippedAttachments: clampMergedBoolMap(DEFAULT_PET_LOADOUT.equippedAttachments, rawPetL.equippedAttachments, 20),
        equippedHeroArmorPieces: clampMergedBoolMap(DEFAULT_PET_LOADOUT.equippedHeroArmorPieces, rawPetL.equippedHeroArmorPieces, 15),
      };
    })(),
    bestTowerFloor: clampNum(parsed.bestTowerFloor, 10000, 0),
    bestBossRushTimeSec: clampNum(parsed.bestBossRushTimeSec, 1000000, 0),
    bossRushClears: clampNum(parsed.bossRushClears, 100000, 0),
    totalPerfectDodges: clampNum(parsed.totalPerfectDodges, 1000000, 0),
    claimedTowerMilestones: clampBoolMap(parsed.claimedTowerMilestones, 30),
    unlockedTitles: clampBoolMap(parsed.unlockedTitles, 40),
    equippedTitleId:
      typeof parsed.equippedTitleId === 'string' && /^[a-zA-Z0-9_-]{0,40}$/.test(parsed.equippedTitleId)
        ? parsed.equippedTitleId
        : '',
  };
}

export function sanitizePersistentState(raw: unknown): PersistentState {
  return sanitizeSingleState(raw, true);
}

let activeGoogleSignInPromise: Promise<User> | null = null;
export async function signInWithGoogle(): Promise<User> {
  if (activeGoogleSignInPromise) {
    return activeGoogleSignInPromise;
  }
  activeGoogleSignInPromise = (async () => {
    await ensureAuthPersistence();
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  })();
  try {
    return await activeGoogleSignInPromise;
  } finally {
    activeGoogleSignInPromise = null;
  }
}

export async function signOutAccount(): Promise<void> {
  await firebaseSignOut(auth);
}

async function ensureUserDocExists(user: User): Promise<void> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const rawEmail = (user.email || `${user.uid}@user.local`).trim();
  const email = (rawEmail.length >= 3 ? rawEmail : `${user.uid}@user.local`).slice(0, 254);
  const rawName = (user.displayName || email.split('@')[0] || 'Chiến Thần').trim();
  const displayName = (rawName.length >= 1 ? rawName : 'Chiến Thần').slice(0, 100);
  const photoURL = sanitizeAvatarUrl(user.photoURL);

  try {
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        email,
        displayName,
        photoURL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = userSnap.data();
      if (
        existingData.email !== email ||
        existingData.displayName !== displayName ||
        existingData.photoURL !== photoURL
      ) {
        await updateDoc(userRef, {
          email,
          displayName,
          photoURL,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function ensureUserProfileAndLoadSave(user: User): Promise<PersistentState> {
  await ensureUserDocExists(user);

  const savePath = `users/${user.uid}/saves/main`;
  const saveRef = doc(db, 'users', user.uid, 'saves', 'main');
  try {
    const saveSnap = await getDoc(saveRef);
    if (saveSnap.exists()) {
      const hydrated = sanitizePersistentState(saveSnap.data());
      savePersistentState(hydrated);
      return hydrated;
    }

    // First-time cloud save: preserve existing local progress so coins/heroes aren't lost
    const localSeed = sanitizePersistentState(loadPersistentState());
    await setDoc(saveRef, {
      ownerId: user.uid,
      ...localSeed,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    savePersistentState(localSeed);
    return localSeed;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, savePath);
  }
}

export async function savePlayerCloudState(uid: string, state: PersistentState): Promise<void> {
  const savePath = `users/${uid}/saves/main`;
  if (!auth.currentUser || !auth.currentUser.emailVerified || auth.currentUser.uid !== uid) {
    handleFirestoreError(new Error('PERMISSION_DENIED: Unverified or mismatched account.'), OperationType.UPDATE, savePath);
  }
  const saveRef = doc(db, 'users', uid, 'saves', 'main');
  const clean = sanitizePersistentState(state);

  const mutableFields = {
    coins: clean.coins,
    diamonds: clean.diamonds,
    gachaKeys: clean.gachaKeys,
    gachaDailyDate: clean.gachaDailyDate,
    gachaDailyCount: clean.gachaDailyCount,
    skulls: clean.skulls,
    darkCoins: clean.darkCoins,
    bestTimeSec: clean.bestTimeSec,
    bestKills: clean.bestKills,
    selectedHeroId: clean.selectedHeroId,
    equippedGunId: clean.equippedGunId,
    secondaryGunId: clean.secondaryGunId,
    equippedVehicleId: clean.equippedVehicleId,
    mountedGunId: clean.mountedGunId,
    vehicleAuxGunId: clean.vehicleAuxGunId,
    equippedShieldId: clean.equippedShieldId,
    equippedArmorId: clean.equippedArmorId,
    armorFragments: clean.armorFragments,
    darkSteel: clean.darkSteel,
    attackPotions: clean.attackPotions,
    gunCounts: clean.gunCounts,
    unlockedGuns: clean.unlockedGuns,
    gunLevels: clean.gunLevels,
    gunStars: clean.gunStars,
    gunSkillLevels: clean.gunSkillLevels,
    unlockedVehicles: clean.unlockedVehicles,
    vehicleLevels: clean.vehicleLevels,
    vehicleStars: clean.vehicleStars,
    vehicleArmorLevels: clean.vehicleArmorLevels,
    vehicleSpeedLevels: clean.vehicleSpeedLevels,
    vehicleSkillLevels: clean.vehicleSkillLevels,
    unlockedVehicleAuxGuns: clean.unlockedVehicleAuxGuns,
    vehicleAuxGunLevels: clean.vehicleAuxGunLevels,
    unlockedShields: clean.unlockedShields,
    shieldLevels: clean.shieldLevels,
    shieldArmorLevels: clean.shieldArmorLevels,
    shieldHpLevels: clean.shieldHpLevels,
    shieldReflectLevels: clean.shieldReflectLevels,
    unlockedArmors: clean.unlockedArmors,
    forgedGuns: clean.forgedGuns,
    forgedVehicles: clean.forgedVehicles,
    forgedShields: clean.forgedShields,
    forgedHeroes: clean.forgedHeroes,
    unlockedHeroes: clean.unlockedHeroes,
    heroStars: clean.heroStars,
    selectedBiomeId: clean.selectedBiomeId,
    biomeMasteryLevels: clean.biomeMasteryLevels,
    lastGiftClaimAt: clean.lastGiftClaimAt ?? 0,
    darkCosmetics: clean.darkCosmetics,
    soundEnabled: clean.soundEnabled,
    activeSaveSlot: clean.activeSaveSlot,
    accountSlots: clean.accountSlots,
    vehicleGunSlots: clean.vehicleGunSlots,
    unlockedAttachments: clean.unlockedAttachments,
    equippedAttachments: clean.equippedAttachments,
    attachmentLevels: clean.attachmentLevels,
    mossyChestsOpened: clean.mossyChestsOpened,
    defeatedBosses: clean.defeatedBosses || {},
    unlockedSkins: clean.unlockedSkins,
    equippedSkins: clean.equippedSkins,
    unlockedGearSkins: clean.unlockedGearSkins,
    equippedVehicleSkins: clean.equippedVehicleSkins,
    equippedShieldSkins: clean.equippedShieldSkins,
    equippedGunSkins: clean.equippedGunSkins,
    riskStatDeltas: clean.riskStatDeltas,
    riskBonusSkills: clean.riskBonusSkills,
    halfPowerItems: clean.halfPowerItems,
    dailyQuests: clean.dailyQuests || { date: '', progress: {}, claimed: {} },
    totalKills: clean.totalKills ?? 0,
    totalGachaPulls: clean.totalGachaPulls ?? 0,
    claimedAchievements: clean.claimedAchievements || {},
    difficulty: clean.difficulty || 'normal',
    unlockedVehicleArmorPlates: clean.unlockedVehicleArmorPlates || {},
    equippedVehicleArmorPlates: clean.equippedVehicleArmorPlates || {},
    vehicleArmorPlateLevels: clean.vehicleArmorPlateLevels || {},
    unlockedHeroArmorPieces: clean.unlockedHeroArmorPieces || {},
    equippedHeroArmorPieces: clean.equippedHeroArmorPieces || {},
    unlockedWings: clean.unlockedWings || {},
    equippedWingId: clean.equippedWingId || 'none',
    unlockedHeroPhase2: clean.unlockedHeroPhase2 || {},
    rememberLoadout: clean.rememberLoadout !== false,
    heroLoadouts: clean.heroLoadouts || {},
    unlockedPets: clean.unlockedPets || {},
    equippedPetId: clean.equippedPetId || 'none',
    petFormation: clean.petFormation || 'orbit',
    petUpgrades: clean.petUpgrades || {},
    petLoadout: clean.petLoadout || {},
    bestTowerFloor: clean.bestTowerFloor ?? 0,
    bestBossRushTimeSec: clean.bestBossRushTimeSec ?? 0,
    bossRushClears: clean.bossRushClears ?? 0,
    totalPerfectDodges: clean.totalPerfectDodges ?? 0,
    claimedTowerMilestones: clean.claimedTowerMilestones || {},
    unlockedTitles: clean.unlockedTitles || {},
    equippedTitleId: clean.equippedTitleId || '',
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(saveRef, mutableFields);
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: string }).code || '')
        : '';
    const msg = error instanceof Error ? error.message : '';
    if (code === 'not-found' || msg.includes('No document to update')) {
      try {
        if (auth.currentUser && auth.currentUser.uid === uid) {
          await ensureUserDocExists(auth.currentUser);
        }
        await setDoc(saveRef, {
          ownerId: uid,
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return;
      } catch (createErr) {
        handleFirestoreError(createErr, OperationType.CREATE, savePath);
      }
    }
    handleFirestoreError(error, OperationType.UPDATE, savePath);
  }
}

export function normalizeAccountId(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .replace(/^_+|_+$/g, '');
  return (cleaned || 'player_acc').slice(0, 128);
}

export async function saveCustomAccountToCloud(
  username: string,
  passwordOrHash: string,
  state: PersistentState,
  saleMeta?: { soldTo?: string; salePrice?: string; saleNote?: string }
) {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    // Cloud custom_accounts requires verified Firebase Auth; local device store remains active
    return;
  }
  const accountId = normalizeAccountId(username);
  const path = `custom_accounts/${accountId}`;
  try {
    const clean = sanitizePersistentState(state);
    const docRef = doc(db, 'custom_accounts', accountId);
    const existingSnap = await getDoc(docRef);
    const hashedCredential = passwordOrHash
      ? isHashedPassword(passwordOrHash)
        ? passwordOrHash
        : await hashPasswordPBKDF2(passwordOrHash)
      : '';
    if (!existingSnap.exists()) {
      if (!hashedCredential) return;
      await setDoc(docRef, {
        accountId,
        username: username.trim().slice(0, 60),
        password: hashedCredential.slice(0, 120),
        ownerUid: currentUser.uid,
        state: clean,
        ...(saleMeta?.soldTo ? { soldTo: saleMeta.soldTo.slice(0, 100) } : {}),
        ...(saleMeta?.salePrice ? { salePrice: saleMeta.salePrice.slice(0, 60) } : {}),
        ...(saleMeta?.saleNote ? { saleNote: saleMeta.saleNote.slice(0, 300) } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        username: username.trim().slice(0, 60),
        ...(hashedCredential ? { password: hashedCredential.slice(0, 120) } : {}),
        state: clean,
        ...(saleMeta?.soldTo !== undefined ? { soldTo: saleMeta.soldTo.slice(0, 100) } : {}),
        ...(saleMeta?.salePrice !== undefined ? { salePrice: saleMeta.salePrice.slice(0, 60) } : {}),
        ...(saleMeta?.saleNote !== undefined ? { saleNote: saleMeta.saleNote.slice(0, 300) } : {}),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    console.warn('Cloud custom account sync skipped/denied:', path, err);
  }
}

export async function loadCustomAccountFromCloud(username: string, password: string): Promise<PersistentState | null> {
  if (!auth.currentUser || !auth.currentUser.emailVerified) {
    return null;
  }
  const accountId = normalizeAccountId(username);
  try {
    const docRef = doc(db, 'custom_accounts', accountId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    const data = snap.data();
    const check = await verifyPasswordPBKDF2(password, String(data.password || ''));
    if (!check.ok) {
      throw new Error('Sai mật khẩu tài khoản! Vui lòng kiểm tra lại mật khẩu do chủ tài khoản đặt.');
    }
    const rawState = typeof data.state === 'string' ? JSON.parse(data.state) : data.state;
    const sanitized = sanitizePersistentState(rawState);
    if (check.needsRehash) {
      const upgraded = await hashPasswordPBKDF2(password);
      void updateDoc(docRef, { password: upgraded.slice(0, 120), updatedAt: serverTimestamp() }).catch(() => {});
    }
    return sanitized;
  } catch (err) {
    if (err instanceof Error && err.message.includes('Sai mật khẩu')) {
      throw err;
    }
    return null;
  }
}

export interface CloudUserBundle {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  updatedAtMs: number;
  state: PersistentState;
}

export interface CloudCustomAccountBundle {
  accountId: string;
  username: string;
  password: string;
  ownerUid: string;
  soldTo?: string;
  salePrice?: string;
  saleNote?: string;
  updatedAtMs: number;
  state: PersistentState;
}

export interface CloudAccountSaleBundle {
  saleId: string;
  targetAccountId: string;
  targetAccountType: 'google' | 'password' | 'guest';
  targetDisplayName: string;
  buyerName: string;
  salePrice: string;
  handedUsername: string;
  note: string;
  soldByUid: string;
  createdAtMs: number;
}

function toMillisSafe(ts: unknown): number {
  if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

export async function fetchAllCloudAccountsForAdmin(): Promise<{
  googleUsers: CloudUserBundle[];
  customAccounts: CloudCustomAccountBundle[];
  sales: CloudAccountSaleBundle[];
  cloudAuthorized: boolean;
}> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    return { googleUsers: [], customAccounts: [], sales: [], cloudAuthorized: false };
  }

  const googleUsers: CloudUserBundle[] = [];
  const customAccounts: CloudCustomAccountBundle[] = [];
  const sales: CloudAccountSaleBundle[] = [];

  try {
    const usersSnap = await getDocs(query(collection(db, 'users'), limit(100)));
    const savePromises = usersSnap.docs.map(async (uDoc) => {
      const uData = uDoc.data();
      let st = sanitizePersistentState(null);
      try {
        const saveSnap = await getDoc(doc(db, 'users', uDoc.id, 'saves', 'main'));
        if (saveSnap.exists()) {
          st = sanitizePersistentState(saveSnap.data());
        }
      } catch {
        // ignore missing/unreadable save
      }
      googleUsers.push({
        uid: uDoc.id,
        email: String(uData.email || ''),
        displayName: String(uData.displayName || 'Chiến Thần'),
        photoURL: sanitizeAvatarUrl(uData.photoURL),
        updatedAtMs: toMillisSafe(uData.updatedAt),
        state: st,
      });
    });
    await Promise.all(savePromises);

    const customSnap = await getDocs(query(collection(db, 'custom_accounts'), limit(100)));
    for (const cDoc of customSnap.docs) {
      const cData = cDoc.data();
      let rawState: unknown = cData.state;
      if (typeof cData.state === 'string') {
        try {
          rawState = JSON.parse(cData.state);
        } catch {
          rawState = null;
        }
      }
      customAccounts.push({
        accountId: cDoc.id,
        username: String(cData.username || cDoc.id),
        password: String(cData.password || ''),
        ownerUid: String(cData.ownerUid || ''),
        soldTo: cData.soldTo ? String(cData.soldTo) : undefined,
        salePrice: cData.salePrice ? String(cData.salePrice) : undefined,
        saleNote: cData.saleNote ? String(cData.saleNote) : undefined,
        updatedAtMs: toMillisSafe(cData.updatedAt),
        state: sanitizePersistentState(rawState),
      });
    }

    const salesSnap = await getDocs(query(collection(db, 'account_sales'), limit(100)));
    for (const sDoc of salesSnap.docs) {
      const sData = sDoc.data();
      sales.push({
        saleId: sDoc.id,
        targetAccountId: String(sData.targetAccountId || ''),
        targetAccountType: (sData.targetAccountType as 'google' | 'password' | 'guest') || 'password',
        targetDisplayName: String(sData.targetDisplayName || ''),
        buyerName: String(sData.buyerName || ''),
        salePrice: String(sData.salePrice || ''),
        handedUsername: String(sData.handedUsername || ''),
        note: String(sData.note || ''),
        soldByUid: String(sData.soldByUid || ''),
        createdAtMs: toMillisSafe(sData.createdAt),
      });
    }

    return { googleUsers, customAccounts, sales, cloudAuthorized: true };
  } catch (err) {
    console.warn('Admin Firestore list failed (likely not signed in as verified Admin email):', err);
    return { googleUsers: [], customAccounts: [], sales: [], cloudAuthorized: false };
  }
}

export async function adminUpdateCloudUserSave(targetUid: string, nextState: PersistentState): Promise<boolean> {
  if (!auth.currentUser || !auth.currentUser.emailVerified) return false;
  const savePath = `users/${targetUid}/saves/main`;
  const saveRef = doc(db, 'users', targetUid, 'saves', 'main');
  const clean = sanitizePersistentState(nextState);
  try {
    await updateDoc(saveRef, {
      coins: clean.coins,
      diamonds: clean.diamonds,
      gachaKeys: clean.gachaKeys,
      gachaDailyDate: clean.gachaDailyDate,
      gachaDailyCount: clean.gachaDailyCount,
      skulls: clean.skulls,
      darkCoins: clean.darkCoins,
      bestTimeSec: clean.bestTimeSec,
      bestKills: clean.bestKills,
      selectedHeroId: clean.selectedHeroId,
      equippedGunId: clean.equippedGunId,
      secondaryGunId: clean.secondaryGunId,
      equippedVehicleId: clean.equippedVehicleId,
      mountedGunId: clean.mountedGunId,
      vehicleAuxGunId: clean.vehicleAuxGunId,
      equippedShieldId: clean.equippedShieldId,
      equippedArmorId: clean.equippedArmorId,
      armorFragments: clean.armorFragments,
      darkSteel: clean.darkSteel,
      attackPotions: clean.attackPotions,
      gunCounts: clean.gunCounts,
      unlockedGuns: clean.unlockedGuns,
      gunLevels: clean.gunLevels,
      gunStars: clean.gunStars,
      gunSkillLevels: clean.gunSkillLevels,
      unlockedVehicles: clean.unlockedVehicles,
      vehicleLevels: clean.vehicleLevels,
      vehicleStars: clean.vehicleStars,
      vehicleArmorLevels: clean.vehicleArmorLevels,
      vehicleSpeedLevels: clean.vehicleSpeedLevels,
      vehicleSkillLevels: clean.vehicleSkillLevels,
      unlockedVehicleAuxGuns: clean.unlockedVehicleAuxGuns,
      vehicleAuxGunLevels: clean.vehicleAuxGunLevels,
      unlockedShields: clean.unlockedShields,
      shieldLevels: clean.shieldLevels,
      shieldArmorLevels: clean.shieldArmorLevels,
      shieldHpLevels: clean.shieldHpLevels,
      shieldReflectLevels: clean.shieldReflectLevels,
      unlockedArmors: clean.unlockedArmors,
      forgedGuns: clean.forgedGuns,
      forgedVehicles: clean.forgedVehicles,
      forgedShields: clean.forgedShields,
      forgedHeroes: clean.forgedHeroes,
      unlockedHeroes: clean.unlockedHeroes,
      heroStars: clean.heroStars,
      selectedBiomeId: clean.selectedBiomeId,
      biomeMasteryLevels: clean.biomeMasteryLevels,
      lastGiftClaimAt: clean.lastGiftClaimAt ?? 0,
      darkCosmetics: clean.darkCosmetics,
      soundEnabled: clean.soundEnabled,
      activeSaveSlot: clean.activeSaveSlot,
      accountSlots: clean.accountSlots,
      vehicleGunSlots: clean.vehicleGunSlots,
      unlockedAttachments: clean.unlockedAttachments,
      equippedAttachments: clean.equippedAttachments,
      attachmentLevels: clean.attachmentLevels,
      mossyChestsOpened: clean.mossyChestsOpened,
      defeatedBosses: clean.defeatedBosses || {},
      unlockedSkins: clean.unlockedSkins,
      equippedSkins: clean.equippedSkins,
      unlockedGearSkins: clean.unlockedGearSkins,
      equippedVehicleSkins: clean.equippedVehicleSkins,
      equippedShieldSkins: clean.equippedShieldSkins,
      equippedGunSkins: clean.equippedGunSkins,
      riskStatDeltas: clean.riskStatDeltas,
      riskBonusSkills: clean.riskBonusSkills,
      halfPowerItems: clean.halfPowerItems,
      dailyQuests: clean.dailyQuests || { date: '', progress: {}, claimed: {} },
      totalKills: clean.totalKills ?? 0,
      totalGachaPulls: clean.totalGachaPulls ?? 0,
      claimedAchievements: clean.claimedAchievements || {},
      difficulty: clean.difficulty || 'normal',
      unlockedVehicleArmorPlates: clean.unlockedVehicleArmorPlates || {},
      equippedVehicleArmorPlates: clean.equippedVehicleArmorPlates || {},
      vehicleArmorPlateLevels: clean.vehicleArmorPlateLevels || {},
      unlockedHeroArmorPieces: clean.unlockedHeroArmorPieces || {},
      equippedHeroArmorPieces: clean.equippedHeroArmorPieces || {},
      unlockedWings: clean.unlockedWings || {},
      equippedWingId: clean.equippedWingId || 'none',
      unlockedHeroPhase2: clean.unlockedHeroPhase2 || {},
      rememberLoadout: clean.rememberLoadout !== false,
      heroLoadouts: clean.heroLoadouts || {},
      unlockedPets: clean.unlockedPets || {},
      equippedPetId: clean.equippedPetId || 'none',
      petFormation: clean.petFormation || 'orbit',
      petUpgrades: clean.petUpgrades || {},
      petLoadout: clean.petLoadout || {},
      bestTowerFloor: clean.bestTowerFloor ?? 0,
      bestBossRushTimeSec: clean.bestBossRushTimeSec ?? 0,
      bossRushClears: clean.bossRushClears ?? 0,
      totalPerfectDodges: clean.totalPerfectDodges ?? 0,
      claimedTowerMilestones: clean.claimedTowerMilestones || {},
      unlockedTitles: clean.unlockedTitles || {},
      equippedTitleId: clean.equippedTitleId || '',
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    console.warn('Admin update cloud save failed:', savePath, err);
    return false;
  }
}

export async function adminRecordAccountSaleCloud(sale: {
  targetAccountId: string;
  targetAccountType: 'google' | 'password' | 'guest';
  targetDisplayName: string;
  buyerName: string;
  salePrice: string;
  handedUsername: string;
  note: string;
}): Promise<boolean> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) return false;
  const saleId = `sale_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  try {
    await setDoc(doc(db, 'account_sales', saleId), {
      saleId,
      targetAccountId: sale.targetAccountId.slice(0, 128),
      targetAccountType: sale.targetAccountType,
      targetDisplayName: sale.targetDisplayName.slice(0, 120) || 'Account',
      buyerName: sale.buyerName.slice(0, 120) || 'Khách hàng',
      salePrice: sale.salePrice.slice(0, 80),
      handedUsername: sale.handedUsername.slice(0, 60),
      note: sale.note.slice(0, 400),
      soldByUid: currentUser.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    console.warn('Admin record account sale failed:', err);
    return false;
  }
}

const MATCH_HISTORY_LOCAL_KEY = 'lob_match_history_v1';
const MAX_LOCAL_HISTORY = 30;
const VALID_RULE_DIFFICULTIES = new Set<DifficultyId>(['easy', 'normal', 'hard', 'super_hard']);

function clampFinite(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

function normalizeRunSummary(raw: Omit<RunMatchSummary, 'createdAtMs'>): RunMatchSummary {
  const heroId = String(raw.heroId || 'warrior').slice(0, 40) as HeroId;
  const biomeId = String(raw.biomeId || 'inferno').slice(0, 30) as BiomeId;
  const mode: GameMode =
    raw.mode === 'boss_rush'
      ? 'boss_rush'
      : raw.mode === 'endless_tower'
      ? 'endless_tower'
      : 'survival';
  const difficulty: DifficultyId = VALID_RULE_DIFFICULTIES.has(raw.difficulty) ? raw.difficulty : 'normal';
  const topLabelClean = String(raw.topWeaponLabel || 'Vũ khí chính').trim().slice(0, 80) || 'Vũ khí chính';
  const titleLabelClean = String(raw.titleLabel || '').trim().slice(0, 40);
  return {
    heroId,
    biomeId,
    mode,
    difficulty,
    wave: Math.floor(clampFinite(raw.wave, 1, 10000)),
    elapsedSec: Math.round(clampFinite(raw.elapsedSec, 0, 1000000)),
    kills: Math.floor(clampFinite(raw.kills, 0, 10000000)),
    bossKills: Math.floor(clampFinite(raw.bossKills, 0, 100000)),
    totalDmg: Math.round(clampFinite(raw.totalDmg, 0, 1000000000000)),
    overallDps: Math.round(clampFinite(raw.overallDps, 0, 1000000000)),
    topWeaponLabel: topLabelClean,
    perfectDodges: Math.floor(clampFinite(raw.perfectDodges, 0, 100000)),
    towerFloor: Math.floor(clampFinite(raw.towerFloor ?? 0, 0, 10000)),
    titleLabel: titleLabelClean,
    createdAtMs: Date.now(),
  };
}

export function loadLocalMatchHistory(): MatchHistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(MATCH_HISTORY_LOCAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x): x is MatchHistoryEntry => x && typeof x === 'object' && typeof x.id === 'string')
      .slice(0, MAX_LOCAL_HISTORY);
  } catch {
    return [];
  }
}

function saveLocalMatchHistory(items: MatchHistoryEntry[]) {
  try {
    window.localStorage.setItem(MATCH_HISTORY_LOCAL_KEY, JSON.stringify(items.slice(0, MAX_LOCAL_HISTORY)));
  } catch {
    // ignore storage quota errors
  }
}

export async function recordMatchAndLeaderboard(
  rawSummary: Omit<RunMatchSummary, 'createdAtMs'>,
  fallbackDisplayName?: string
): Promise<MatchHistoryEntry | null> {
  const clean = normalizeRunSummary(rawSummary);
  if (clean.elapsedSec < 5 && clean.kills === 0 && clean.totalDmg === 0) {
    return null;
  }

  const runId = `run_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const localEntry: MatchHistoryEntry = {
    id: runId,
    ownerUid: auth.currentUser?.uid,
    ...clean,
  };
  const existing = loadLocalMatchHistory();
  saveLocalMatchHistory([localEntry, ...existing].slice(0, MAX_LOCAL_HISTORY));

  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    return localEntry;
  }
  if (clean.elapsedSec < 5 || (clean.totalDmg <= 0 && clean.kills <= 0)) {
    return localEntry;
  }

  const runStatsPayload = {
    heroId: clean.heroId,
    biomeId: clean.biomeId,
    mode: clean.mode,
    difficulty: clean.difficulty,
    wave: clean.wave,
    elapsedSec: clean.elapsedSec,
    kills: clean.kills,
    bossKills: clean.bossKills,
    totalDmg: clean.totalDmg,
    overallDps: clean.overallDps,
    topWeaponLabel: clean.topWeaponLabel,
    perfectDodges: clean.perfectDodges,
    towerFloor: clean.towerFloor,
    createdAt: serverTimestamp(),
  };

  try {
    await ensureUserDocExists(user);
    const historyPath = `users/${user.uid}/match_history/${runId}`;
    try {
      await setDoc(doc(db, 'users', user.uid, 'match_history', runId), {
        matchId: runId,
        ownerUid: user.uid,
        ...runStatsPayload,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, historyPath);
    }

    const rawName = (user.displayName || fallbackDisplayName || 'Chiến Thần').trim();
    const displayName = (rawName.length >= 1 ? rawName : 'Chiến Thần').slice(0, 60);
    const lbPath = `leaderboard/${runId}`;
    try {
      await setDoc(doc(db, 'leaderboard', runId), {
        entryId: runId,
        ownerUid: user.uid,
        displayName,
        titleLabel: clean.titleLabel || '',
        ...runStatsPayload,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, lbPath);
    }
  } catch (err) {
    console.warn('Cloud match/leaderboard sync degraded to local:', err);
  }

  return localEntry;
}

export type LeaderboardSortKey = 'dps' | 'survival' | 'tower';

export async function fetchLeaderboardEntries(
  modeFilter: 'all' | GameMode = 'all',
  sortBy: LeaderboardSortKey = 'dps'
): Promise<{
  entries: LeaderboardEntry[];
  cloudAvailable: boolean;
}> {
  if (!auth.currentUser) {
    return { entries: [], cloudAvailable: false };
  }
  try {
    const lbRef = collection(db, 'leaderboard');
    const orderField =
      sortBy === 'survival' ? 'elapsedSec' : sortBy === 'tower' ? 'towerFloor' : 'overallDps';
    const snap = await getDocs(query(lbRef, orderBy(orderField, 'desc'), limit(80)));
    const all: LeaderboardEntry[] = [];
    for (const d of snap.docs) {
      const data = d.data();
      const mode: GameMode =
        data.mode === 'boss_rush'
          ? 'boss_rush'
          : data.mode === 'endless_tower'
          ? 'endless_tower'
          : 'survival';
      if (modeFilter !== 'all' && mode !== modeFilter) continue;
      const towerFloor = Number(data.towerFloor || 0);
      if (sortBy === 'tower' && towerFloor <= 0 && mode !== 'endless_tower') continue;
      all.push({
        id: d.id,
        ownerUid: String(data.ownerUid || ''),
        displayName: String(data.displayName || 'Chiến Thần'),
        titleLabel: String(data.titleLabel || '').slice(0, 40),
        heroId: String(data.heroId || 'warrior') as HeroId,
        biomeId: String(data.biomeId || 'inferno') as BiomeId,
        mode,
        difficulty: String(data.difficulty || 'normal') as DifficultyId,
        wave: Number(data.wave || 1),
        elapsedSec: Number(data.elapsedSec || 0),
        kills: Number(data.kills || 0),
        bossKills: Number(data.bossKills || 0),
        totalDmg: Number(data.totalDmg || 0),
        overallDps: Number(data.overallDps || 0),
        topWeaponLabel: String(data.topWeaponLabel || 'Vũ khí chính'),
        perfectDodges: Number(data.perfectDodges || 0),
        towerFloor,
        createdAtMs: toMillisSafe(data.createdAt),
      });
    }
    return { entries: all.slice(0, 40), cloudAvailable: true };
  } catch (err) {
    console.warn('Fetch leaderboard failed:', err);
    return { entries: [], cloudAvailable: false };
  }
}

export async function fetchUserMatchHistory(): Promise<{
  entries: MatchHistoryEntry[];
  fromCloud: boolean;
}> {
  const local = loadLocalMatchHistory();
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    return { entries: local, fromCloud: false };
  }
  try {
    const histRef = collection(db, 'users', user.uid, 'match_history');
    const snap = await getDocs(query(histRef, where('ownerUid', '==', user.uid), limit(30)));
    const cloud: MatchHistoryEntry[] = [];
    for (const d of snap.docs) {
      const data = d.data();
      cloud.push({
        id: d.id,
        ownerUid: String(data.ownerUid || user.uid),
        heroId: String(data.heroId || 'warrior') as HeroId,
        biomeId: String(data.biomeId || 'inferno') as BiomeId,
        mode:
          data.mode === 'boss_rush'
            ? 'boss_rush'
            : data.mode === 'endless_tower'
            ? 'endless_tower'
            : 'survival',
        difficulty: String(data.difficulty || 'normal') as DifficultyId,
        wave: Number(data.wave || 1),
        elapsedSec: Number(data.elapsedSec || 0),
        kills: Number(data.kills || 0),
        bossKills: Number(data.bossKills || 0),
        totalDmg: Number(data.totalDmg || 0),
        overallDps: Number(data.overallDps || 0),
        topWeaponLabel: String(data.topWeaponLabel || 'Vũ khí chính'),
        perfectDodges: Number(data.perfectDodges || 0),
        towerFloor: Number(data.towerFloor || 0),
        createdAtMs: toMillisSafe(data.createdAt),
      });
    }
    cloud.sort((a, b) => b.createdAtMs - a.createdAtMs);
    const mergedMap = new Map<string, MatchHistoryEntry>();
    for (const item of [...cloud, ...local]) {
      if (!mergedMap.has(item.id)) mergedMap.set(item.id, item);
    }
    const merged = Array.from(mergedMap.values())
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .slice(0, MAX_LOCAL_HISTORY);
    return { entries: merged, fromCloud: true };
  } catch (err) {
    console.warn('Fetch cloud match history failed, falling back to local:', err);
    return { entries: local, fromCloud: false };
  }
}


