import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bug,
  ChevronDown,
  ChevronUp,
  Cloud,
  Copy,
  Eye,
  EyeOff,
  Gamepad2,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Swords,
  User as UserIcon,
} from 'lucide-react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { loadPersistentState } from '../data/gameData';
import {
  auth,
  ensureUserProfileAndLoadSave,
  formatGoogleAuthError,
  getGoogleAuthDiagnostics,
  GoogleAuthDiagnostics,
  loadCustomAccountFromCloud,
  normalizeAccountId,
  saveCustomAccountToCloud,
  signInWithGoogle,
  signOutAccount,
} from '../firebase';
import { HeroId, PersistentState } from '../types/game';
import {
  ActiveSessionAccountRef,
  getLocalCustomAccountsMap,
  saveLocalCustomAccountsMap,
  upsertAccountInRegistry,
} from '../utils/adminAccounts';
import { audioEngine } from '../utils/audio';
import { hashPasswordPBKDF2, sanitizeAvatarUrl, verifyPasswordPBKDF2 } from '../utils/passwordCrypto';
import { HeroPreviewCanvas } from './SpritePreview';

const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_LOCKOUT_MS = 30_000;
let loginFailedAttempts = 0;
let loginLockoutUntil = 0;

interface AuthGateProps {
  children: (ctx: {
    user: User | null;
    cloudState: PersistentState;
    isGuest: boolean;
    accountSession: ActiveSessionAccountRef;
  }) => React.ReactNode;
}

type AuthTabMode = 'google' | 'password' | 'guest';

const SHOWCASE_HEROES: Array<{ id: HeroId; label: string; title: string; accent: string }> = [
  { id: 'abyss_sovereign', label: 'Chúa Tể Hắc Ám', title: 'Sát Thương & Triệu Hồi Đầu Lâu', accent: '#ff4d6d' },
  { id: 'celestial_god', label: 'Thần Vương Thiên Giới', title: 'Phán Quyết Thiên Lôi Tối Thượng', accent: '#38bdf8' },
  { id: 'paladin', label: 'Thánh Hiệp Sĩ', title: 'Ánh Dương Hoàng Kim Bất Bại', accent: '#ffd43b' },
];

export const AuthGate: React.FC<AuthGateProps> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [cloudState, setCloudState] = useState<PersistentState | null>(null);
  const [guestMode, setGuestMode] = useState(false);
  const [accountSession, setAccountSession] = useState<ActiveSessionAccountRef | null>(null);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [errorInfo, setErrorInfo] = useState<{ code?: string; message: string; hint?: string } | null>(null);
  const [showDebugDrawer, setShowDebugDrawer] = useState(false);
  const [copiedDiag, setCopiedDiag] = useState(false);
  const [diag, setDiag] = useState<GoogleAuthDiagnostics>(() => getGoogleAuthDiagnostics());

  const [authTab, setAuthTab] = useState<AuthTabMode>('google');
  const [showcaseIdx, setShowcaseIdx] = useState(0);

  // Custom password account states
  const [passUser, setPassUser] = useState('');
  const [passWord, setPassWord] = useState('');
  const [showPassWord, setShowPassWord] = useState(false);
  const [isRegisterPass, setIsRegisterPass] = useState(false);
  const [passLoading, setPassLoading] = useState(false);
  const [localAccounts, setLocalAccounts] = useState<string[]>([]);

  const hydrateGoogleUser = useCallback(async (targetUser: User) => {
    setGuestMode(false);
    setLoadingCloud(true);
    setErrorInfo(null);
    try {
      const loaded = await ensureUserProfileAndLoadSave(targetUser);
      const email = targetUser.email || `${targetUser.uid}@user.local`;
      const displayName = targetUser.displayName || email.split('@')[0] || 'Chiến Thần';
      const sessionRef: ActiveSessionAccountRef = {
        registryId: `google:${targetUser.uid}`,
        accountType: 'google',
        displayName,
        emailOrUsername: email,
        uid: targetUser.uid,
      };
      upsertAccountInRegistry({
        registryId: sessionRef.registryId,
        accountType: 'google',
        displayName,
        emailOrUsername: email,
        uid: targetUser.uid,
        photoURL: sanitizeAvatarUrl(targetUser.photoURL),
        state: loaded,
        bumpLoginCount: true,
      });
      setAccountSession(sessionRef);
      setCloudState(loaded);
      setDiag(getGoogleAuthDiagnostics());
    } catch (err) {
      const formatted = formatGoogleAuthError(err);
      setErrorInfo(formatted);
      setShowDebugDrawer(true);
      setDiag(getGoogleAuthDiagnostics());
    } finally {
      setLoadingCloud(false);
    }
  }, []);

  useEffect(() => {
    try {
      const map = getLocalCustomAccountsMap();
      setLocalAccounts(Object.keys(map));
    } catch {
      // ignore
    }

    let active = true;
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      setAuthReady(true);
      setDiag(getGoogleAuthDiagnostics());

      if (!nextUser) {
        setCloudState(null);
        setLoadingCloud(false);
        return;
      }

      await hydrateGoogleUser(nextUser);
    });

    return () => {
      active = false;
      unsub();
    };
  }, [hydrateGoogleUser]);

  const handleSignIn = async () => {
    audioEngine.uiClick();
    setSigningIn(true);
    setErrorInfo(null);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const formatted = formatGoogleAuthError(err);
      setErrorInfo(formatted);
      setDiag(getGoogleAuthDiagnostics());
      if (
        formatted.code === 'auth/unauthorized-domain' ||
        formatted.code === 'auth/web-storage-unsupported' ||
        formatted.code === 'auth/operation-not-allowed'
      ) {
        setShowDebugDrawer(true);
      }
      audioEngine.uiError();
    } finally {
      setSigningIn(false);
    }
  };

  const handlePlayGuest = () => {
    audioEngine.uiClick();
    const localState = loadPersistentState();
    const sessionRef: ActiveSessionAccountRef = {
      registryId: 'guest:local',
      accountType: 'guest',
      displayName: 'Tài Khoản Máy (Guest)',
      emailOrUsername: 'local_device',
    };
    upsertAccountInRegistry({
      registryId: sessionRef.registryId,
      accountType: 'guest',
      displayName: sessionRef.displayName,
      emailOrUsername: sessionRef.emailOrUsername,
      state: localState,
      bumpLoginCount: true,
    });
    setAccountSession(sessionRef);
    setCloudState(localState);
    setGuestMode(true);
  };

  const handleCopyDiag = async () => {
    audioEngine.uiClick();
    const fresh = getGoogleAuthDiagnostics();
    setDiag(fresh);
    const payload = JSON.stringify({ ...fresh, lastError: errorInfo }, null, 2);
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedDiag(true);
      window.setTimeout(() => setCopiedDiag(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCustomAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = Date.now();
    if (!isRegisterPass && now < loginLockoutUntil) {
      const remSec = Math.ceil((loginLockoutUntil - now) / 1000);
      setErrorInfo({ message: `Nhập sai mật khẩu quá nhiều lần. Vui lòng thử lại sau ${remSec} giây.` });
      audioEngine.uiError();
      return;
    }

    const trimmedUser = passUser.trim();
    const trimmedPass = passWord.trim();
    if (!trimmedUser || !trimmedPass) {
      setErrorInfo({ message: 'Vui lòng nhập đầy đủ tên tài khoản và mật khẩu.' });
      audioEngine.uiError();
      return;
    }
    if (!/^[a-zA-Z0-9_.-]{2,40}$/.test(trimmedUser)) {
      setErrorInfo({ message: 'Tên tài khoản phải dài 2-40 ký tự, chỉ gồm chữ, số và (_ . -).' });
      audioEngine.uiError();
      return;
    }
    if (trimmedPass.length > 120) {
      setErrorInfo({ message: 'Mật khẩu tối đa 120 ký tự.' });
      audioEngine.uiError();
      return;
    }
    if (isRegisterPass && trimmedPass.length < 6) {
      setErrorInfo({ message: 'Mật khẩu tạo mới phải dài ít nhất 6 ký tự.' });
      audioEngine.uiError();
      return;
    }

    setPassLoading(true);
    setErrorInfo(null);

    const usernameKey = trimmedUser.toLowerCase();
    const accountId = normalizeAccountId(trimmedUser);
    try {
      const accountsMap = getLocalCustomAccountsMap();

      if (isRegisterPass) {
        if (accountsMap[usernameKey]) {
          throw new Error('Tài khoản này đã tồn tại trên máy! Vui lòng đăng nhập hoặc chọn tên khác.');
        }
        const hashedPass = await hashPasswordPBKDF2(trimmedPass);
        const currentState = loadPersistentState();
        accountsMap[usernameKey] = {
          pass: hashedPass,
          state: currentState,
        };
        saveLocalCustomAccountsMap(accountsMap);
        setLocalAccounts(Object.keys(accountsMap));
        await saveCustomAccountToCloud(trimmedUser, hashedPass, currentState);

        const sessionRef: ActiveSessionAccountRef = {
          registryId: `pw:${accountId}`,
          accountType: 'password',
          displayName: trimmedUser,
          emailOrUsername: trimmedUser,
          customUsernameKey: usernameKey,
        };
        upsertAccountInRegistry({
          registryId: sessionRef.registryId,
          accountType: 'password',
          displayName: trimmedUser,
          emailOrUsername: trimmedUser,
          customAccountId: accountId,
          hasPassword: true,
          state: currentState,
          bumpLoginCount: true,
        });
        setAccountSession(sessionRef);
        setCloudState(currentState);
        setGuestMode(true);
        audioEngine.equip();
      } else {
        let foundState: PersistentState | null = null;
        if (accountsMap[usernameKey]) {
          const check = await verifyPasswordPBKDF2(trimmedPass, accountsMap[usernameKey].pass);
          if (!check.ok) {
            loginFailedAttempts += 1;
            if (loginFailedAttempts >= LOGIN_MAX_ATTEMPTS) {
              loginLockoutUntil = Date.now() + LOGIN_LOCKOUT_MS;
              loginFailedAttempts = 0;
            }
            throw new Error('Sai mật khẩu tài khoản lưu trên máy!');
          }
          loginFailedAttempts = 0;
          loginLockoutUntil = 0;
          foundState = accountsMap[usernameKey].state;
          if (check.needsRehash) {
            const upgradedHash = await hashPasswordPBKDF2(trimmedPass);
            accountsMap[usernameKey] = { pass: upgradedHash, state: foundState };
            saveLocalCustomAccountsMap(accountsMap);
            void saveCustomAccountToCloud(trimmedUser, upgradedHash, foundState).catch(() => {});
          }
        } else {
          foundState = await loadCustomAccountFromCloud(trimmedUser, trimmedPass);
          if (!foundState) {
            loginFailedAttempts += 1;
            if (loginFailedAttempts >= LOGIN_MAX_ATTEMPTS) {
              loginLockoutUntil = Date.now() + LOGIN_LOCKOUT_MS;
              loginFailedAttempts = 0;
            }
            throw new Error('Không tìm thấy tài khoản này trên máy hoặc trên Cloud!');
          }
          loginFailedAttempts = 0;
          loginLockoutUntil = 0;
          const hashedPass = await hashPasswordPBKDF2(trimmedPass);
          accountsMap[usernameKey] = {
            pass: hashedPass,
            state: foundState,
          };
          saveLocalCustomAccountsMap(accountsMap);
          setLocalAccounts(Object.keys(accountsMap));
        }

        const sessionRef: ActiveSessionAccountRef = {
          registryId: `pw:${accountId}`,
          accountType: 'password',
          displayName: trimmedUser,
          emailOrUsername: trimmedUser,
          customUsernameKey: usernameKey,
        };
        upsertAccountInRegistry({
          registryId: sessionRef.registryId,
          accountType: 'password',
          displayName: trimmedUser,
          emailOrUsername: trimmedUser,
          customAccountId: accountId,
          hasPassword: true,
          state: foundState,
          bumpLoginCount: true,
        });
        setAccountSession(sessionRef);
        setCloudState(foundState);
        setGuestMode(true);
        audioEngine.equip();
      }
    } catch (err: unknown) {
      setErrorInfo({ message: err instanceof Error ? err.message : 'Đăng nhập tài khoản thất bại.' });
      audioEngine.uiError();
    } finally {
      setPassLoading(false);
    }
  };

  if (!authReady || (user && loadingCloud)) {
    return (
      <div className="w-full h-full min-h-screen lobby-aurora-bg flex items-center justify-center p-4">
        <div className="vip-glass-card px-8 py-7 text-center space-y-3.5 max-w-sm w-full">
          <div className="w-11 h-11 mx-auto rounded-full border-[3px] border-[#ffd43b] border-t-transparent animate-spin" />
          <div className="font-arcade text-base font-bold text-[#ffd43b] tracking-wide">
            {user ? 'ĐANG ĐỒNG BỘ DỮ LIỆU...' : 'ĐANG KẾT NỐI MÁY CHỦ...'}
          </div>
          <p className="text-xs text-[#9cb09e] leading-relaxed">
            Đang tải hồ sơ Chiến Thần, Kho Súng, Chiến Xa &amp; thành tích chiến đấu của bạn
          </p>
        </div>
      </div>
    );
  }

  if (guestMode && cloudState && accountSession) {
    return <>{children({ user: null, cloudState, isGuest: true, accountSession })}</>;
  }

  if (!user || !cloudState) {
    const activeHero = SHOWCASE_HEROES[showcaseIdx];
    return (
      <div className="w-full h-full min-h-screen lobby-aurora-bg relative flex items-center justify-center p-3 sm:p-6 overflow-y-auto custom-scroll">
        <div className="pointer-events-none fixed inset-0 lobby-grid-overlay opacity-75" />
        <div className="pointer-events-none fixed -top-28 left-1/5 w-[28rem] h-[28rem] rounded-full bg-[#ffd43b]/10 blur-3xl" />
        <div className="pointer-events-none fixed -bottom-28 right-1/5 w-[28rem] h-[28rem] rounded-full bg-[#ff2a4b]/12 blur-3xl" />

        <div className="relative z-10 w-full max-w-4xl vip-glass-card overflow-hidden grid grid-cols-1 md:grid-cols-12 shadow-[0_28px_72px_rgba(0,0,0,0.82)]">
          {/* Left Atmospheric Hero Showcase */}
          <div className="md:col-span-5 bg-gradient-to-b from-[#131e22]/95 via-[#0d1417]/95 to-[#160d18]/95 border-b md:border-b-0 md:border-r border-white/10 p-6 flex flex-col justify-between gap-5 relative overflow-hidden">
            <div
              className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full blur-3xl opacity-30 transition-colors duration-300"
              style={{ backgroundColor: activeHero.accent }}
            />

            <div className="relative space-y-2">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-[#ffd43b]/90">
                <Swords className="w-3.5 h-3.5" />
                <span>Action Pixel Survivor</span>
              </div>
              <h1 className="font-arcade text-3xl sm:text-4xl font-bold text-white tracking-wide leading-none">
                LANDS OF <span className="text-[#ffd43b]">BLIGHT</span>
              </h1>
              <p className="text-xs text-[#a9bdb2] leading-relaxed">
                Điều khiển Chiến Thần Nam VIP, lắp giáp xe tăng đa nòng &amp; càn quét Boss Quỷ Vương qua 4 vùng đất khắc nghiệt.
              </p>
            </div>

            {/* Interactive Pedestal Sprite Showcase */}
            <div className="relative pixel-panel-soft p-4 flex flex-col items-center gap-3">
              <div className="relative w-32 h-28 flex items-center justify-center">
                <div
                  className="absolute bottom-2 w-24 h-5 rounded-full blur-md opacity-45"
                  style={{ backgroundColor: activeHero.accent }}
                />
                <HeroPreviewCanvas
                  heroId={activeHero.id}
                  stars={5}
                  darkWings={activeHero.id === 'abyss_sovereign'}
                  darkAura={activeHero.id === 'abyss_sovereign'}
                  width={120}
                  height={104}
                  scale={3.0}
                />
              </div>

              <div className="text-center">
                <div className="font-arcade text-sm font-bold" style={{ color: activeHero.accent }}>
                  {activeHero.label}
                </div>
                <div className="text-[11px] text-[#9cb09e] mt-0.5">{activeHero.title}</div>
              </div>

              <div className="flex items-center gap-1.5">
                {SHOWCASE_HEROES.map((h, i) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      audioEngine.uiClick();
                      setShowcaseIdx(i);
                    }}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      showcaseIdx === i ? 'w-6 bg-[#ffd43b]' : 'w-2 bg-white/20 hover:bg-white/40'
                    }`}
                    aria-label={`Xem ${h.label}`}
                  />
                ))}
              </div>
            </div>

            {/* Feature Highlights */}
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="pixel-panel-soft px-3 py-2">
                <div className="font-bold text-[#ffd43b]">7 Chiến Thần</div>
                <div className="text-[#9cb09e]">Tiến hóa 1★–5★ &amp; Skin VIP</div>
              </div>
              <div className="pixel-panel-soft px-3 py-2">
                <div className="font-bold text-[#66d9e8]">5 Chiến Xa</div>
                <div className="text-[#9cb09e]">Xe Tăng nhiều nòng + 5 chiêu</div>
              </div>
            </div>
          </div>

          {/* Right Command Authentication Portal */}
          <div className="md:col-span-7 p-5 sm:p-7 flex flex-col justify-between gap-5 bg-[#0c1215]/88">
            <div className="space-y-4">
              <div>
                <h2 className="font-arcade text-lg sm:text-xl font-bold text-white">CỔNG ĐĂNG NHẬP CHIẾN TRƯỜNG</h2>
                <p className="text-xs text-[#9eb2a7] mt-0.5">
                  Chọn phương thức lưu tiến trình Xu, Kho Súng, Chiến Xa và Skin của bạn
                </p>
              </div>

              {/* Clean Segmented Mode Tabs */}
              <div
                role="tablist"
                aria-label="Phương thức đăng nhập"
                className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#070b0d] border border-white/10"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authTab === 'google'}
                  onClick={() => {
                    audioEngine.uiClick();
                    setAuthTab('google');
                    setErrorInfo(null);
                  }}
                  className={`min-h-[40px] py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                    authTab === 'google'
                      ? 'bg-[#ffd43b] text-[#111412] shadow'
                      : 'text-[#a5b8ae] hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Cloud className="w-3.5 h-3.5 shrink-0" />
                  <span>Google Cloud</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authTab === 'password'}
                  onClick={() => {
                    audioEngine.uiClick();
                    setAuthTab('password');
                    setErrorInfo(null);
                  }}
                  className={`min-h-[40px] py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                    authTab === 'password'
                      ? 'bg-[#ffd43b] text-[#111412] shadow'
                      : 'text-[#a5b8ae] hover:text-white hover:bg-white/5'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5 shrink-0" />
                  <span>Mật Khẩu</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authTab === 'guest'}
                  onClick={() => {
                    audioEngine.uiClick();
                    setAuthTab('guest');
                    setErrorInfo(null);
                  }}
                  className={`min-h-[40px] py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                    authTab === 'guest'
                      ? 'bg-[#ffd43b] text-[#111412] shadow'
                      : 'text-[#a5b8ae] hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Gamepad2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Trên Máy</span>
                </button>
              </div>

              {errorInfo && (
                <div className="bg-[#2c0e14] border border-[#ff6b6b]/70 rounded-xl px-3.5 py-3 text-xs text-[#ffd8d8] space-y-2">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#ff8787] shrink-0 mt-0.5" />
                    <div className="space-y-0.5 flex-1">
                      <div className="font-bold text-[#ffa8a8]">
                        {errorInfo.code ? `[${errorInfo.code}] ` : ''}
                        {errorInfo.message}
                      </div>
                      {errorInfo.hint && <div className="text-[11px] text-[#ffc9c9]/85">{errorInfo.hint}</div>}
                    </div>
                  </div>
                  {user && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void hydrateGoogleUser(user)}
                        className="px-3 py-1.5 rounded-lg bg-[#ffd43b] text-[#111412] font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                        <span>Thử Đồng Bộ Lại</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setErrorInfo(null);
                          void signOutAccount();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Đổi Tài Khoản Google</span>
                      </button>
                      <button
                        type="button"
                        onClick={handlePlayGuest}
                        className="px-3 py-1.5 rounded-lg bg-[#2b8a3e] hover:bg-[#379c4c] text-white font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
                      >
                        <Gamepad2 className="w-3.5 h-3.5" />
                        <span>Chơi Trên Máy Tạm Thời</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {authTab === 'google' && (
                <div className="pixel-panel-soft p-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#112a38] border border-[#38bdf8]/40 flex items-center justify-center shrink-0">
                      <Cloud className="w-5 h-5 text-[#74c0fc]" />
                    </div>
                    <div className="space-y-1">
                      <div className="font-arcade text-sm font-bold text-white">Đồng Bộ Đám Mây Google</div>
                      <p className="text-xs text-[#a5b8ae] leading-relaxed">
                        Bảo toàn vĩnh viễn nhân vật, cấp sao, súng hiếm và kỷ lục trên mọi thiết bị chỉ với 1 lần chạm.
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={handleSignIn}
                    disabled={signingIn}
                    className="pixel-btn play-cta w-full min-h-[46px] py-3 px-5 font-arcade font-bold text-base flex items-center justify-center gap-2.5"
                  >
                    {signingIn ? (
                      <>
                        <div className="w-4 h-4 border-2 border-[#111412] border-t-transparent rounded-full animate-spin" />
                        <span>ĐANG MỞ CỬA SỔ GOOGLE...</span>
                      </>
                    ) : (
                      <>
                        <LogIn className="w-5 h-5" />
                        <span>ĐĂNG NHẬP BẰNG GOOGLE</span>
                      </>
                    )}
                  </button>

                  {/* Collapsible Google Auth Debug Diagnostics */}
                  <div className="pt-1 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.uiClick();
                        setDiag(getGoogleAuthDiagnostics());
                        setShowDebugDrawer((v) => !v);
                      }}
                      className="w-full flex items-center justify-between text-[11px] font-semibold text-[#8fa89d] hover:text-[#ffd43b] py-1 cursor-pointer transition-colors"
                    >
                      <span className="flex items-center gap-1.5">
                        <Bug className="w-3.5 h-3.5" />
                        <span>Kiểm tra &amp; Debug kết nối Google Cloud</span>
                      </span>
                      {showDebugDrawer ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    {showDebugDrawer && (
                      <div className="mt-2 rounded-xl bg-[#070b0d] border border-white/10 p-3 space-y-2 text-[11px] font-mono-num text-[#b8cac1]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#8ea398]">Domain hiện tại:</span>
                          <span className="text-[#74c0fc] truncate max-w-[230px]" title={diag.currentOrigin}>
                            {diag.currentHostname || 'unknown'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#8ea398]">Firebase Project:</span>
                          <span className="text-white truncate max-w-[230px]">{diag.projectId}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#8ea398]">Ngữ cảnh chạy:</span>
                          <span className={diag.storageAvailable ? 'text-[#69db7c]' : 'text-[#ffa8a8]'}>
                            {diag.inIframe ? 'Iframe Preview' : 'Tab Trực Tiếp'} · Storage:{' '}
                            {diag.storageAvailable ? 'OK' : 'Bị Chặn'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#8ea398]">Phiên Google:</span>
                          <span className={diag.signedInEmail ? 'text-[#69db7c]' : 'text-[#a5b8ae]'}>
                            {diag.signedInEmail
                              ? `${diag.signedInEmail} (${diag.emailVerified ? 'Verified' : 'Unverified'})`
                              : 'Chưa đăng nhập'}
                          </span>
                        </div>
                        <div className="flex items-center justify-end gap-2 pt-1 border-t border-white/10">
                          <button
                            type="button"
                            onClick={() => void handleCopyDiag()}
                            className="px-2.5 py-1 rounded-md bg-white/[0.07] hover:bg-white/15 text-[#ffd43b] font-sans font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                            <span>{copiedDiag ? 'Đã chép chẩn đoán!' : 'Chép thông số Debug'}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {authTab === 'password' && (
                <form onSubmit={handleCustomAccountSubmit} className="pixel-panel-soft p-4 sm:p-5 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-arcade text-xs font-bold text-[#ffd43b] flex items-center gap-1.5">
                      <KeyRound className="w-4 h-4" />
                      <span>{isRegisterPass ? 'TẠO TÀI KHOẢN MỚI' : 'ĐĂNG NHẬP BẰNG MẬT KHẨU'}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.uiClick();
                        setIsRegisterPass((v) => !v);
                        setErrorInfo(null);
                      }}
                      className="text-[11px] font-bold text-[#74c0fc] hover:text-white underline cursor-pointer"
                    >
                      {isRegisterPass ? 'Đã có tài khoản? Đăng nhập' : '+ Tạo tài khoản mới'}
                    </button>
                  </div>

                  {localAccounts.length > 0 && !isRegisterPass && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] text-[#9cb09e]">Tài khoản đã lưu trên máy:</div>
                      <div className="flex flex-wrap gap-1.5">
                        {localAccounts.map((acc) => (
                          <button
                            key={acc}
                            type="button"
                            onClick={() => {
                              audioEngine.uiClick();
                              setPassUser(acc);
                            }}
                            className={`px-2.5 py-1 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                              passUser === acc
                                ? 'bg-[#ffd43b] text-[#111412] border-[#ffd43b]'
                                : 'bg-[#172124] border-white/15 text-[#ffd43b] hover:border-[#ffd43b]/60'
                            }`}
                          >
                            {acc}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <label htmlFor="auth-username" className="text-[11px] font-semibold text-[#c8d8ca]">
                      Tên tài khoản (Username)
                    </label>
                    <div className="relative">
                      <UserIcon className="absolute left-3 top-2.5 w-4 h-4 text-[#8ea398]" />
                      <input
                        id="auth-username"
                        type="text"
                        value={passUser}
                        onChange={(e) => setPassUser(e.target.value)}
                        placeholder="VD: hungpro99"
                        className="w-full bg-[#0a0f11] border border-white/15 rounded-lg py-2.5 pl-9 pr-3 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#ffd43b]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="auth-password" className="text-[11px] font-semibold text-[#c8d8ca]">
                      Mật khẩu
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-2.5 w-4 h-4 text-[#8ea398]" />
                      <input
                        id="auth-password"
                        type={showPassWord ? 'text' : 'password'}
                        value={passWord}
                        onChange={(e) => setPassWord(e.target.value)}
                        placeholder="Nhập mật khẩu..."
                        className="w-full bg-[#0a0f11] border border-white/15 rounded-lg py-2.5 pl-9 pr-9 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#ffd43b]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassWord((s) => !s)}
                        className="absolute right-2.5 top-2 text-[#8ea398] hover:text-white p-0.5 cursor-pointer"
                        aria-label={showPassWord ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      >
                        {showPassWord ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={passLoading}
                    className="pixel-btn w-full min-h-[44px] py-2.5 px-4 bg-[#ffd43b] text-[#111412] font-arcade font-bold text-sm flex items-center justify-center gap-2"
                  >
                    {passLoading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-[#111412] border-t-transparent rounded-full animate-spin" />
                        <span>ĐANG XỬ LÝ...</span>
                      </>
                    ) : (
                      <span>{isRegisterPass ? 'TẠO & ĐĂNG NHẬP TÀI KHOẢN' : 'ĐĂNG NHẬP VÀO GAME'}</span>
                    )}
                  </button>
                </form>
              )}

              {authTab === 'guest' && (
                <div className="pixel-panel-soft p-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#102d1d] border border-[#51cf66]/45 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-5 h-5 text-[#69db7c]" />
                    </div>
                    <div className="space-y-1">
                      <div className="font-arcade text-sm font-bold text-white">Chế Độ Chơi Nhanh Trên Máy</div>
                      <p className="text-xs text-[#a5b8ae] leading-relaxed">
                        Vào trận ngay lập tức mà không cần tài khoản. Dữ liệu được lưu tự động trong trình duyệt hiện tại.
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={handlePlayGuest}
                    className="pixel-btn w-full min-h-[46px] py-3 px-5 bg-[#2b8a3e] hover:bg-[#379c4c] text-white font-arcade font-bold text-sm flex items-center justify-center gap-2"
                  >
                    <Gamepad2 className="w-5 h-5" />
                    <span>VÀO GAME NGAY (CHƠI TRÊN MÁY)</span>
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10 text-[11px] text-[#8fa499]">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#ffd43b] shrink-0" />
                <span>Mỗi tài khoản lưu trữ kho đồ &amp; 3 ô Slot riêng biệt</span>
              </span>
              <span className="hidden sm:inline font-mono-num text-[#74c0fc]">v2.5 VIP PRO</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const activeSession: ActiveSessionAccountRef = accountSession || {
    registryId: `google:${user.uid}`,
    accountType: 'google',
    displayName: user.displayName || user.email?.split('@')[0] || 'Chiến Thần',
    emailOrUsername: user.email || `${user.uid}@user.local`,
    uid: user.uid,
  };

  return <>{children({ user, cloudState, isGuest: false, accountSession: activeSession })}</>;
};
