import {
  DEFAULT_PERSISTENT_STATE,
  GUNS,
  HEROES,
  SHIELDS,
  VEHICLES,
  savePersistentState,
} from '../data/gameData';
import {
  adminRecordAccountSaleCloud,
  adminUpdateCloudUserSave,
  fetchAllCloudAccountsForAdmin,
  normalizeAccountId,
  sanitizePersistentState,
  saveCustomAccountToCloud,
} from '../firebase';
import { GunId, HeroId, PersistentState, ShieldId, VehicleId } from '../types/game';
import { hashPasswordPBKDF2, isHashedPassword, sanitizeAvatarUrl, timingSafeEqualStr } from './passwordCrypto';

export const ACCOUNT_REGISTRY_KEY = 'lands_blight_account_registry';
export const CUSTOM_ACCOUNTS_KEY = 'lands_blight_custom_accounts';
export const ADMIN_SALES_KEY = 'lands_blight_admin_sales';

// SHA-256 digest of the required admin code
const ADMIN_PASSCODE_SHA256 = 'cd8c0f9428a353c280c3d8096ad422e3db365a01cc94fe6f2e0b727cdede8462';

const ADMIN_MAX_ATTEMPTS = 5;
const ADMIN_LOCKOUT_MS = 60_000;
let adminFailedAttempts = 0;
let adminLockoutUntil = 0;

export function sha256Hex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);

  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const W = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      W[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }

    let a = H[0];
    let b = H[1];
    let c = H[2];
    let d = H[3];
    let e = H[4];
    let f = H[5];
    let g = H[6];
    let h = H[7];

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H)
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('');
}

export function getAdminPasscodeLockoutRemainingSec(): number {
  const rem = adminLockoutUntil - Date.now();
  return rem > 0 ? Math.ceil(rem / 1000) : 0;
}

export function verifyAdminPasscode(input: string): boolean {
  const now = Date.now();
  if (now < adminLockoutUntil) {
    return false;
  }
  const normalized = input.trim();
  if (!normalized) return false;
  const candidate = sha256Hex(normalized);
  if (timingSafeEqualStr(candidate, ADMIN_PASSCODE_SHA256)) {
    adminFailedAttempts = 0;
    adminLockoutUntil = 0;
    return true;
  }
  adminFailedAttempts += 1;
  if (adminFailedAttempts >= ADMIN_MAX_ATTEMPTS) {
    adminLockoutUntil = now + ADMIN_LOCKOUT_MS;
    adminFailedAttempts = 0;
  }
  return false;
}

export type GameAccountType = 'google' | 'password' | 'guest';

export interface ActiveSessionAccountRef {
  registryId: string;
  accountType: GameAccountType;
  displayName: string;
  emailOrUsername: string;
  uid?: string;
  customUsernameKey?: string;
}

export interface GameAccountRecord {
  registryId: string;
  accountType: GameAccountType;
  displayName: string;
  emailOrUsername: string;
  uid?: string;
  customAccountId?: string;
  hasPassword?: boolean;
  passwordHash?: string;
  photoURL?: string;
  lastLoginAt: number;
  updatedAtMs: number;
  loginCount: number;
  source: 'cloud' | 'local' | 'both';
  soldTo?: string;
  salePrice?: string;
  saleNote?: string;
  soldAtMs?: number;
  state: PersistentState;
}

export interface LocalSaleRecord {
  saleId: string;
  targetAccountId: string;
  targetAccountType: GameAccountType;
  targetDisplayName: string;
  buyerName: string;
  salePrice: string;
  handedUsername: string;
  note: string;
  createdAtMs: number;
  source: 'cloud' | 'local';
}

export function getLocalCustomAccountsMap(): Record<string, { pass: string; state: PersistentState }> {
  try {
    const raw = localStorage.getItem(CUSTOM_ACCOUNTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveLocalCustomAccountsMap(map: Record<string, { pass: string; state: PersistentState }>): void {
  try {
    localStorage.setItem(CUSTOM_ACCOUNTS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function getLocalAccountRegistry(): Record<string, GameAccountRecord> {
  try {
    const raw = localStorage.getItem(ACCOUNT_REGISTRY_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveLocalAccountRegistry(reg: Record<string, GameAccountRecord>): void {
  try {
    localStorage.setItem(ACCOUNT_REGISTRY_KEY, JSON.stringify(reg));
  } catch {
    // ignore storage quota errors
  }
}

export function getLocalAdminSales(): LocalSaleRecord[] {
  try {
    const raw = localStorage.getItem(ADMIN_SALES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalAdminSales(sales: LocalSaleRecord[]): void {
  try {
    localStorage.setItem(ADMIN_SALES_KEY, JSON.stringify(sales.slice(0, 200)));
  } catch {
    // ignore
  }
}

export function upsertAccountInRegistry(input: {
  registryId: string;
  accountType: GameAccountType;
  displayName: string;
  emailOrUsername: string;
  uid?: string;
  customAccountId?: string;
  hasPassword?: boolean;
  photoURL?: string;
  state: PersistentState;
  bumpLoginCount?: boolean;
  soldTo?: string;
  salePrice?: string;
  saleNote?: string;
  soldAtMs?: number;
}): void {
  const reg = getLocalAccountRegistry();
  const prev = reg[input.registryId];
  const now = Date.now();
  // Strip any legacy plaintext password from registry entries
  const sanitizedPrev = prev ? { ...prev } : undefined;
  if (sanitizedPrev && 'password' in sanitizedPrev) {
    delete (sanitizedPrev as { password?: string }).password;
  }
  reg[input.registryId] = {
    registryId: input.registryId,
    accountType: input.accountType,
    displayName: input.displayName || sanitizedPrev?.displayName || 'Chiến Thần',
    emailOrUsername: input.emailOrUsername || sanitizedPrev?.emailOrUsername || input.registryId,
    uid: input.uid ?? sanitizedPrev?.uid,
    customAccountId: input.customAccountId ?? sanitizedPrev?.customAccountId,
    hasPassword: input.hasPassword ?? sanitizedPrev?.hasPassword ?? input.accountType === 'password',
    photoURL: sanitizeAvatarUrl(input.photoURL ?? sanitizedPrev?.photoURL ?? ''),
    lastLoginAt: input.bumpLoginCount ? now : sanitizedPrev?.lastLoginAt || now,
    updatedAtMs: now,
    loginCount: (sanitizedPrev?.loginCount || 0) + (input.bumpLoginCount ? 1 : sanitizedPrev ? 0 : 1),
    source: sanitizedPrev?.source === 'cloud' ? 'both' : 'local',
    soldTo: input.soldTo ?? sanitizedPrev?.soldTo,
    salePrice: input.salePrice ?? sanitizedPrev?.salePrice,
    saleNote: input.saleNote ?? sanitizedPrev?.saleNote,
    soldAtMs: input.soldAtMs ?? sanitizedPrev?.soldAtMs,
    state: sanitizePersistentState(input.state),
  };
  saveLocalAccountRegistry(reg);
}

export async function getMergedAdminAccounts(): Promise<{
  accounts: GameAccountRecord[];
  sales: LocalSaleRecord[];
  cloudAuthorized: boolean;
}> {
  const localReg = getLocalAccountRegistry();
  const localCustom = getLocalCustomAccountsMap();
  const localSales = getLocalAdminSales();

  const mergedMap = new Map<string, GameAccountRecord>();

  // 1. Seed from local registry (scrub any legacy plaintext password fields)
  for (const [id, rec] of Object.entries(localReg)) {
    const cleanRec: GameAccountRecord = {
      ...rec,
      photoURL: sanitizeAvatarUrl(rec.photoURL),
      hasPassword: rec.hasPassword ?? rec.accountType === 'password',
      state: sanitizePersistentState(rec.state),
    };
    if ('password' in cleanRec) {
      delete (cleanRec as { password?: string }).password;
    }
    mergedMap.set(id, cleanRec);
  }

  // 2. Ensure all local custom password accounts appear even if registered prior to registry
  for (const [unameKey, entry] of Object.entries(localCustom)) {
    const regId = `pw:${normalizeAccountId(unameKey)}`;
    const existing = mergedMap.get(regId);
    const storedHash = isHashedPassword(entry.pass) ? entry.pass : undefined;
    if (!existing) {
      mergedMap.set(regId, {
        registryId: regId,
        accountType: 'password',
        displayName: unameKey,
        emailOrUsername: unameKey,
        customAccountId: normalizeAccountId(unameKey),
        hasPassword: true,
        passwordHash: storedHash,
        lastLoginAt: Date.now(),
        updatedAtMs: Date.now(),
        loginCount: 1,
        source: 'local',
        state: sanitizePersistentState(entry.state),
      });
    } else {
      existing.hasPassword = true;
      if (!existing.passwordHash && storedHash) {
        existing.passwordHash = storedHash;
      }
    }
  }

  // 3. Merge cloud Google users, custom_accounts, and sales if signed in as verified admin
  const cloud = await fetchAllCloudAccountsForAdmin();
  if (cloud.cloudAuthorized) {
    for (const u of cloud.googleUsers) {
      const regId = `google:${u.uid}`;
      const existing = mergedMap.get(regId);
      mergedMap.set(regId, {
        registryId: regId,
        accountType: 'google',
        displayName: u.displayName || existing?.displayName || 'Google User',
        emailOrUsername: u.email || existing?.emailOrUsername || u.uid,
        uid: u.uid,
        photoURL: sanitizeAvatarUrl(u.photoURL || existing?.photoURL || ''),
        lastLoginAt: Math.max(u.updatedAtMs, existing?.lastLoginAt || 0),
        updatedAtMs: Math.max(u.updatedAtMs, existing?.updatedAtMs || 0),
        loginCount: existing?.loginCount || 1,
        source: existing ? 'both' : 'cloud',
        soldTo: existing?.soldTo,
        salePrice: existing?.salePrice,
        saleNote: existing?.saleNote,
        soldAtMs: existing?.soldAtMs,
        state: sanitizePersistentState(u.state),
      });
    }

    for (const c of cloud.customAccounts) {
      const regId = `pw:${normalizeAccountId(c.accountId)}`;
      const existing = mergedMap.get(regId);
      const cloudHash = c.password && isHashedPassword(c.password) ? c.password : existing?.passwordHash;
      mergedMap.set(regId, {
        registryId: regId,
        accountType: 'password',
        displayName: c.username || existing?.displayName || c.accountId,
        emailOrUsername: c.username || existing?.emailOrUsername || c.accountId,
        customAccountId: c.accountId,
        hasPassword: true,
        passwordHash: cloudHash,
        lastLoginAt: Math.max(c.updatedAtMs, existing?.lastLoginAt || 0),
        updatedAtMs: Math.max(c.updatedAtMs, existing?.updatedAtMs || 0),
        loginCount: existing?.loginCount || 1,
        source: existing ? 'both' : 'cloud',
        soldTo: c.soldTo || existing?.soldTo,
        salePrice: c.salePrice || existing?.salePrice,
        saleNote: c.saleNote || existing?.saleNote,
        soldAtMs: existing?.soldAtMs,
        state: sanitizePersistentState(c.state),
      });
    }
  }

  // Merge sales ledger
  const salesMap = new Map<string, LocalSaleRecord>();
  for (const s of localSales) {
    salesMap.set(s.saleId, s);
  }
  for (const cs of cloud.sales) {
    salesMap.set(cs.saleId, {
      saleId: cs.saleId,
      targetAccountId: cs.targetAccountId,
      targetAccountType: cs.targetAccountType,
      targetDisplayName: cs.targetDisplayName,
      buyerName: cs.buyerName,
      salePrice: cs.salePrice,
      handedUsername: cs.handedUsername,
      note: cs.note,
      createdAtMs: cs.createdAtMs,
      source: 'cloud',
    });
  }

  const accounts = Array.from(mergedMap.values()).sort((a, b) => b.lastLoginAt - a.lastLoginAt);
  const sales = Array.from(salesMap.values()).sort((a, b) => b.createdAtMs - a.createdAtMs);

  return {
    accounts,
    sales,
    cloudAuthorized: cloud.cloudAuthorized,
  };
}

export async function saveAdminAccountChanges(
  target: GameAccountRecord,
  nextState: PersistentState,
  activeSession: ActiveSessionAccountRef | null,
  onUpdateActiveState?: (updater: (prev: PersistentState) => PersistentState) => void
): Promise<{ cloudSaved: boolean }> {
  const clean = sanitizePersistentState(nextState);
  let cloudSaved = false;

  // Update registry locally
  upsertAccountInRegistry({
    ...target,
    state: clean,
    bumpLoginCount: false,
  });

  // Update custom account local + cloud if password account
  if (target.accountType === 'password') {
    const unameKey = target.emailOrUsername.trim().toLowerCase();
    const map = getLocalCustomAccountsMap();
    const existingCred = target.passwordHash || map[unameKey]?.pass || '';
    if (existingCred) {
      const storedCred = isHashedPassword(existingCred) ? existingCred : await hashPasswordPBKDF2(existingCred);
      map[unameKey] = { pass: storedCred, state: clean };
      saveLocalCustomAccountsMap(map);
      await saveCustomAccountToCloud(target.emailOrUsername, storedCred, clean, {
        soldTo: target.soldTo,
        salePrice: target.salePrice,
        saleNote: target.saleNote,
      });
      cloudSaved = true;
    } else {
      // Cloud-only state update without altering existing password credential
      await saveCustomAccountToCloud(target.emailOrUsername, '', clean, {
        soldTo: target.soldTo,
        salePrice: target.salePrice,
        saleNote: target.saleNote,
      });
      cloudSaved = true;
    }
  }

  // Update Google cloud user save if Google account
  if (target.accountType === 'google' && target.uid) {
    cloudSaved = await adminUpdateCloudUserSave(target.uid, clean);
  }

  // Update guest local storage if guest
  if (target.accountType === 'guest') {
    savePersistentState(clean);
  }

  // If Admin is editing the currently signed-in account, reflect immediately in React state
  if (activeSession && activeSession.registryId === target.registryId && onUpdateActiveState) {
    onUpdateActiveState(() => clean);
  }

  return { cloudSaved };
}

export async function executeAccountSale(params: {
  target: GameAccountRecord;
  buyerName: string;
  salePrice: string;
  handedUsername: string;
  handedPassword: string;
  note: string;
}): Promise<{ ok: boolean; cloudRecorded: boolean; message: string }> {
  const { target, buyerName, salePrice, handedUsername, handedPassword, note } = params;
  const cleanUser = handedUsername.trim();
  const cleanPass = handedPassword.trim();
  if (!cleanUser || !cleanPass) {
    return {
      ok: false,
      cloudRecorded: false,
      message: 'Vui lòng nhập Tên đăng nhập & Mật khẩu bàn giao cho khách!',
    };
  }
  if (!/^[a-zA-Z0-9_.-]{2,40}$/.test(cleanUser)) {
    return {
      ok: false,
      cloudRecorded: false,
      message: 'Username bàn giao phải dài 2-40 ký tự, chỉ gồm chữ, số và (_ . -).',
    };
  }
  if (cleanPass.length < 6 || cleanPass.length > 120) {
    return {
      ok: false,
      cloudRecorded: false,
      message: 'Mật khẩu bàn giao phải dài từ 6 đến 120 ký tự để đảm bảo bảo mật.',
    };
  }

  const now = Date.now();
  const clonedState = sanitizePersistentState(target.state);
  const unameKey = cleanUser.toLowerCase();
  const accountId = normalizeAccountId(cleanUser);
  const hashedPass = await hashPasswordPBKDF2(cleanPass);

  // 1. Provision buyer's playable Password Account locally + cloud using PBKDF2 hash
  const map = getLocalCustomAccountsMap();
  map[unameKey] = { pass: hashedPass, state: clonedState };
  saveLocalCustomAccountsMap(map);

  await saveCustomAccountToCloud(cleanUser, hashedPass, clonedState, {
    soldTo: buyerName.trim() || 'Khách VIP',
    salePrice: salePrice.trim() || 'Thỏa thuận',
    saleNote: note.trim(),
  });

  // 2. Record buyer's account in local registry (without storing password)
  upsertAccountInRegistry({
    registryId: `pw:${accountId}`,
    accountType: 'password',
    displayName: `${cleanUser} (${buyerName.trim() || 'Khách mua'})`,
    emailOrUsername: cleanUser,
    customAccountId: accountId,
    hasPassword: true,
    state: clonedState,
    bumpLoginCount: false,
    soldTo: buyerName.trim() || 'Khách mua',
    salePrice: salePrice.trim(),
    saleNote: note.trim(),
    soldAtMs: now,
  });

  // 3. Mark source account as sold in registry
  upsertAccountInRegistry({
    ...target,
    soldTo: buyerName.trim() || 'Khách mua',
    salePrice: salePrice.trim(),
    saleNote: note.trim(),
    soldAtMs: now,
    bumpLoginCount: false,
  });

  // 4. Append to local sales ledger & Firestore account_sales
  const saleId = `sale_${now}_${Math.random().toString(36).slice(2, 7)}`;
  const localSales = getLocalAdminSales();
  const newSale: LocalSaleRecord = {
    saleId,
    targetAccountId: target.registryId,
    targetAccountType: target.accountType,
    targetDisplayName: target.displayName,
    buyerName: buyerName.trim() || 'Khách mua',
    salePrice: salePrice.trim() || '0',
    handedUsername: cleanUser,
    note: note.trim(),
    createdAtMs: now,
    source: 'local',
  };
  saveLocalAdminSales([newSale, ...localSales]);

  const cloudRecorded = await adminRecordAccountSaleCloud({
    targetAccountId: target.registryId,
    targetAccountType: target.accountType,
    targetDisplayName: target.displayName,
    buyerName: buyerName.trim() || 'Khách mua',
    salePrice: salePrice.trim() || '0',
    handedUsername: cleanUser,
    note: note.trim(),
  });

  return {
    ok: true,
    cloudRecorded,
    message: `Đã bán & bàn giao tài khoản "${target.displayName}" cho "${buyerName.trim() || 'Khách'}"! Tài khoản đăng nhập mới: ${cleanUser} / Mật khẩu đã lưu.`,
  };
}

export function applyAdminCurrencyGift(
  state: PersistentState,
  deltas: {
    coins?: number;
    diamonds?: number;
    gachaKeys?: number;
    darkCoins?: number;
    skulls?: number;
    armorFragments?: number;
    darkSteel?: number;
  }
): PersistentState {
  return sanitizePersistentState({
    ...state,
    coins: Math.max(0, (state.coins || 0) + (deltas.coins || 0)),
    diamonds: Math.max(0, (state.diamonds || 0) + (deltas.diamonds || 0)),
    gachaKeys: Math.max(0, (state.gachaKeys || 0) + (deltas.gachaKeys || 0)),
    darkCoins: Math.max(0, (state.darkCoins || 0) + (deltas.darkCoins || 0)),
    skulls: Math.max(0, (state.skulls || 0) + (deltas.skulls || 0)),
    armorFragments: Math.max(0, (state.armorFragments || 0) + (deltas.armorFragments || 0)),
    darkSteel: Math.max(0, (state.darkSteel || 0) + (deltas.darkSteel || 0)),
  });
}

export function applyAdminHeroGift(state: PersistentState, heroId: HeroId, targetStars?: number): PersistentState {
  const curStars = state.heroStars?.[heroId] || 0;
  return sanitizePersistentState({
    ...state,
    selectedHeroId: heroId,
    unlockedHeroes: { ...(state.unlockedHeroes || {}), [heroId]: true },
    heroStars: {
      ...(state.heroStars || {}),
      [heroId]: targetStars !== undefined ? Math.max(curStars, targetStars) : curStars,
    },
  });
}

export function applyAdminGunGift(state: PersistentState, gunId: GunId, addCopies = 1, equipSlot: 'none' | 'primary' | 'secondary' = 'primary'): PersistentState {
  const curCount = state.gunCounts?.[gunId] || (state.unlockedGuns?.[gunId] ? 1 : 0);
  const nextCount = curCount + Math.max(1, addCopies);
  return sanitizePersistentState({
    ...state,
    unlockedGuns: { ...(state.unlockedGuns || {}), [gunId]: true },
    gunCounts: { ...(state.gunCounts || {}), [gunId]: nextCount },
    equippedGunId: equipSlot === 'primary' ? gunId : state.equippedGunId,
    mountedGunId: equipSlot === 'primary' ? gunId : state.mountedGunId,
    secondaryGunId: equipSlot === 'secondary' ? gunId : state.secondaryGunId,
  });
}

export function applyAdminVehicleGift(state: PersistentState, vehicleId: VehicleId, equipNow = true): PersistentState {
  return sanitizePersistentState({
    ...state,
    unlockedVehicles: { ...(state.unlockedVehicles || {}), [vehicleId]: true },
    equippedVehicleId: equipNow ? vehicleId : state.equippedVehicleId,
  });
}

export function applyAdminShieldGift(state: PersistentState, shieldId: ShieldId, equipNow = true): PersistentState {
  return sanitizePersistentState({
    ...state,
    unlockedShields: { ...(state.unlockedShields || {}), [shieldId]: true },
    equippedShieldId: equipNow ? shieldId : state.equippedShieldId,
  });
}

export function applyAdminFullVipBundle(state: PersistentState): PersistentState {
  const nextHeroes = { ...state.unlockedHeroes };
  const nextHeroStars = { ...state.heroStars };
  for (const h of HEROES) {
    nextHeroes[h.id] = true;
    nextHeroStars[h.id] = 5;
  }

  const nextGuns = { ...state.unlockedGuns };
  const nextGunCounts = { ...(state.gunCounts || {}) };
  for (const g of GUNS) {
    nextGuns[g.id] = true;
    nextGunCounts[g.id] = Math.max(nextGunCounts[g.id] || 0, 5);
  }

  const nextVehicles = { ...state.unlockedVehicles };
  for (const v of VEHICLES) {
    nextVehicles[v.id] = true;
  }

  const nextShields = { ...state.unlockedShields };
  for (const s of SHIELDS) {
    nextShields[s.id] = true;
  }

  return sanitizePersistentState({
    ...DEFAULT_PERSISTENT_STATE,
    ...state,
    coins: Math.max(state.coins || 0, 50_000_000),
    diamonds: Math.max(state.diamonds || 0, 50_000),
    gachaKeys: Math.max(state.gachaKeys || 0, 500),
    darkCoins: Math.max(state.darkCoins || 0, 5000),
    skulls: Math.max(state.skulls || 0, 5000),
    unlockedHeroes: nextHeroes,
    heroStars: nextHeroStars,
    unlockedGuns: nextGuns,
    gunCounts: nextGunCounts,
    unlockedVehicles: nextVehicles,
    unlockedShields: nextShields,
  });
}
