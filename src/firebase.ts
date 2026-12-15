import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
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
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  DEFAULT_PERSISTENT_STATE,
  getBiomeById,
  getBossArmorById,
  getGunById,
  getHeroById,
  getShieldById,
  getVehicleAuxGunById,
  getVehicleById,
  loadPersistentState,
  savePersistentState,
} from './data/gameData';
import { BiomeId, BossArmorId, GunId, HeroId, PersistentState, ShieldId, VehicleAuxGunId, VehicleId } from './types/game';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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

export function sanitizePersistentState(raw: unknown): PersistentState {
  const base = structuredClone(DEFAULT_PERSISTENT_STATE);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...base, lastGiftClaimAt: 0 };
  }
  const parsed = raw as Partial<PersistentState>;
  const objOrEmpty = <T extends object>(val: unknown): Partial<T> =>
    val && typeof val === 'object' && !Array.isArray(val) ? (val as Partial<T>) : {};

  const clampNum = (val: unknown, max: number, fallback = 0) =>
    typeof val === 'number' && Number.isFinite(val) ? Math.min(max, Math.max(0, val)) : fallback;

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

  const cleanEquippedGunId: GunId | 'none' =
    parsed.equippedGunId === 'none'
      ? 'none'
      : getGunById((parsed.equippedGunId || 'pistol_silver') as GunId).id;
  const cleanMountedGunId: GunId | 'none' =
    parsed.mountedGunId === 'none' || (!parsed.mountedGunId && cleanEquippedGunId === 'none')
      ? 'none'
      : getGunById((parsed.mountedGunId || cleanEquippedGunId || 'pistol_silver') as GunId).id;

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
    gunCounts: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.gunCounts)).reduce<Record<string, number>>(
      (acc, [k, v]) => {
        if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
          acc[k.slice(0, 40)] = Math.min(99, Math.floor(v));
        }
        return acc;
      },
      { ...base.gunCounts }
    ),
    unlockedGuns: { ...base.unlockedGuns, ...objOrEmpty(parsed.unlockedGuns) },
    gunLevels: { ...base.gunLevels, ...objOrEmpty(parsed.gunLevels) },
    gunStars: { ...base.gunStars, ...objOrEmpty(parsed.gunStars) },
    gunSkillLevels: { ...base.gunSkillLevels, ...objOrEmpty(parsed.gunSkillLevels) },
    unlockedVehicles: { ...base.unlockedVehicles, ...objOrEmpty(parsed.unlockedVehicles) },
    vehicleLevels: { ...base.vehicleLevels, ...objOrEmpty(parsed.vehicleLevels) },
    vehicleStars: { ...base.vehicleStars, ...objOrEmpty(parsed.vehicleStars) },
    vehicleArmorLevels: { ...base.vehicleArmorLevels, ...objOrEmpty(parsed.vehicleArmorLevels) },
    vehicleSpeedLevels: { ...base.vehicleSpeedLevels, ...objOrEmpty(parsed.vehicleSpeedLevels) },
    vehicleSkillLevels: { ...base.vehicleSkillLevels, ...objOrEmpty(parsed.vehicleSkillLevels) },
    unlockedVehicleAuxGuns: { ...base.unlockedVehicleAuxGuns, ...objOrEmpty(parsed.unlockedVehicleAuxGuns) },
    vehicleAuxGunLevels: { ...base.vehicleAuxGunLevels, ...objOrEmpty(parsed.vehicleAuxGunLevels) },
    unlockedShields: { ...base.unlockedShields, ...objOrEmpty(parsed.unlockedShields) },
    shieldLevels: { ...base.shieldLevels, ...objOrEmpty(parsed.shieldLevels) },
    shieldArmorLevels: { ...base.shieldArmorLevels, ...objOrEmpty(parsed.shieldArmorLevels) },
    shieldHpLevels: { ...base.shieldHpLevels, ...objOrEmpty(parsed.shieldHpLevels) },
    shieldReflectLevels: { ...base.shieldReflectLevels, ...objOrEmpty(parsed.shieldReflectLevels) },
    unlockedArmors: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.unlockedArmors)).reduce<Record<string, boolean>>(
      (acc, [k, v]) => {
        if (typeof v === 'boolean') acc[k] = v;
        return acc;
      },
      { ...base.unlockedArmors }
    ),
    forgedGuns: clampForgeMap(parsed.forgedGuns, 30),
    forgedVehicles: clampForgeMap(parsed.forgedVehicles, 30),
    forgedShields: clampForgeMap(parsed.forgedShields, 20),
    forgedHeroes: clampForgeMap(parsed.forgedHeroes, 20),
    unlockedHeroes: { ...base.unlockedHeroes, ...objOrEmpty(parsed.unlockedHeroes) },
    heroStars: { ...base.heroStars, ...objOrEmpty(parsed.heroStars) },
    selectedBiomeId: getBiomeById(parsed.selectedBiomeId as BiomeId).id,
    biomeMasteryLevels: { ...base.biomeMasteryLevels, ...objOrEmpty(parsed.biomeMasteryLevels) },
    lastGiftClaimAt: clampNum(parsed.lastGiftClaimAt, 9_999_999_999_999, 0),
    darkCosmetics: {
      exhaustColor:
        typeof parsed.darkCosmetics?.exhaustColor === 'string' && parsed.darkCosmetics.exhaustColor.length <= 30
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
    activeSaveSlot: clampNum(parsed.activeSaveSlot, 10, 1),
    accountSlots: (parsed.accountSlots && typeof parsed.accountSlots === 'object' ? parsed.accountSlots : {}) as Record<number, PersistentState>,
    vehicleGunSlots: (parsed.vehicleGunSlots && typeof parsed.vehicleGunSlots === 'object' ? parsed.vehicleGunSlots : {}) as Record<string, GunId[]>,
    unlockedAttachments: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.unlockedAttachments)).reduce<Record<string, boolean>>(
      (acc, [k, v]) => {
        if (typeof v === 'boolean') acc[k] = v;
        return acc;
      },
      { ...base.unlockedAttachments }
    ),
    equippedAttachments: Object.entries(objOrEmpty<Record<string, unknown>>(parsed.equippedAttachments)).reduce<Record<string, boolean>>(
      (acc, [k, v]) => {
        if (typeof v === 'boolean') acc[k] = v;
        return acc;
      },
      { ...base.equippedAttachments }
    ),
    attachmentLevels: clampForgeMap(parsed.attachmentLevels, 30),
    mossyChestsOpened: clampNum(parsed.mossyChestsOpened, 1_000_000_000, 0),
    unlockedSkins: clampBoolMap(parsed.unlockedSkins, 60),
    equippedSkins: { ...base.equippedSkins, ...clampStrMap(parsed.equippedSkins, 20) },
    unlockedGearSkins: clampBoolMap(parsed.unlockedGearSkins, 160),
    equippedVehicleSkins: { ...base.equippedVehicleSkins, ...clampStrMap(parsed.equippedVehicleSkins, 30) },
    equippedShieldSkins: { ...base.equippedShieldSkins, ...clampStrMap(parsed.equippedShieldSkins, 30) },
    equippedGunSkins: { ...base.equippedGunSkins, ...clampStrMap(parsed.equippedGunSkins, 40) },
    riskStatDeltas: clampSignedMap(parsed.riskStatDeltas, 120),
    riskBonusSkills: clampBoolMap(parsed.riskBonusSkills, 120),
    halfPowerItems: clampBoolMap(parsed.halfPowerItems, 120),
  };
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutAccount(): Promise<void> {
  await firebaseSignOut(auth);
}

export async function ensureUserProfileAndLoadSave(user: User): Promise<PersistentState> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const email = (user.email || `${user.uid}@user.local`).slice(0, 254);
  const displayName = (user.displayName || email.split('@')[0] || 'Chiến Thần').slice(0, 100);
  const photoURL = (user.photoURL || '').slice(0, 512);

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
  const saveRef = doc(db, 'users', uid, 'saves', 'main');
  const clean = sanitizePersistentState(state);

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
      unlockedSkins: clean.unlockedSkins,
      equippedSkins: clean.equippedSkins,
      unlockedGearSkins: clean.unlockedGearSkins,
      equippedVehicleSkins: clean.equippedVehicleSkins,
      equippedShieldSkins: clean.equippedShieldSkins,
      equippedGunSkins: clean.equippedGunSkins,
      riskStatDeltas: clean.riskStatDeltas,
      riskBonusSkills: clean.riskBonusSkills,
      halfPowerItems: clean.halfPowerItems,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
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
  password: string,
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
    if (!existingSnap.exists()) {
      await setDoc(docRef, {
        accountId,
        username: username.trim().slice(0, 60),
        password: password.slice(0, 120),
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
        password: password.slice(0, 120),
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
    if (data.password !== password) {
      throw new Error('Sai mật khẩu tài khoản! Vui lòng kiểm tra lại mật khẩu do chủ tài khoản đặt.');
    }
    const rawState = typeof data.state === 'string' ? JSON.parse(data.state) : data.state;
    return sanitizePersistentState(rawState);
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
        photoURL: String(uData.photoURL || ''),
        updatedAtMs: toMillisSafe(uData.updatedAt),
        state: st,
      });
    });
    await Promise.all(savePromises);

    const customSnap = await getDocs(query(collection(db, 'custom_accounts'), limit(100)));
    for (const cDoc of customSnap.docs) {
      const cData = cDoc.data();
      const rawState = typeof cData.state === 'string' ? JSON.parse(cData.state) : cData.state;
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
      unlockedSkins: clean.unlockedSkins,
      equippedSkins: clean.equippedSkins,
      unlockedGearSkins: clean.unlockedGearSkins,
      equippedVehicleSkins: clean.equippedVehicleSkins,
      equippedShieldSkins: clean.equippedShieldSkins,
      equippedGunSkins: clean.equippedGunSkins,
      riskStatDeltas: clean.riskStatDeltas,
      riskBonusSkills: clean.riskBonusSkills,
      halfPowerItems: clean.halfPowerItems,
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

