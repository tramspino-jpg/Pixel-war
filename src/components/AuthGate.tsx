import React, { useEffect, useState } from 'react';
import { Cloud, Gamepad2, KeyRound, Lock, LogIn, ShieldCheck, Skull, Sparkles, User as UserIcon } from 'lucide-react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { loadPersistentState } from '../data/gameData';
import { auth, ensureUserProfileAndLoadSave, loadCustomAccountFromCloud, saveCustomAccountToCloud, signInWithGoogle } from '../firebase';
import { PersistentState } from '../types/game';

interface AuthGateProps {
  children: (ctx: { user: User | null; cloudState: PersistentState; isGuest: boolean }) => React.ReactNode;
}

export const AuthGate: React.FC<AuthGateProps> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [cloudState, setCloudState] = useState<PersistentState | null>(null);
  const [guestMode, setGuestMode] = useState(false);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  // Custom password account states
  const [showPassModal, setShowPassModal] = useState(false);
  const [passUser, setPassUser] = useState('');
  const [passWord, setPassWord] = useState('');
  const [isRegisterPass, setIsRegisterPass] = useState(false);
  const [passLoading, setPassLoading] = useState(false);
  const [localAccounts, setLocalAccounts] = useState<string[]>([]);

  if (fatalError) {
    throw fatalError;
  }

  useEffect(() => {
    try {
      const raw = localStorage.getItem('lands_blight_custom_accounts');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed === 'object' && parsed !== null) {
          setLocalAccounts(Object.keys(parsed));
        }
      }
    } catch {
      // ignore
    }

    let active = true;
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setCloudState(null);
        setLoadingCloud(false);
        return;
      }

      setGuestMode(false);
      setLoadingCloud(true);
      setErrorMsg(null);
      try {
        const loaded = await ensureUserProfileAndLoadSave(nextUser);
        if (active) {
          setCloudState(loaded);
        }
      } catch (err) {
        if (active) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      } finally {
        if (active) {
          setLoadingCloud(false);
        }
      }
    });

    return () => {
      active = false;
      unsub();
    };
  }, []);

  const handleSignIn = async () => {
    setSigningIn(true);
    setErrorMsg(null);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: string }).code) : '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('Bạn đã đóng cửa sổ đăng nhập. Bạn có thể đăng nhập lại hoặc chọn Play không đăng nhập bên dưới.');
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg('Trình duyệt đã chặn popup đăng nhập. Hãy cho phép popup hoặc chọn Play không đăng nhập.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Không thể đăng nhập tài khoản Google.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handlePlayGuest = () => {
    const localState = loadPersistentState();
    setCloudState(localState);
    setGuestMode(true);
  };

  const handleCustomAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passUser.trim() || !passWord.trim()) {
      setErrorMsg('Vui lòng nhập tên tài khoản và mật khẩu!');
      return;
    }
    setPassLoading(true);
    setErrorMsg(null);

    const usernameKey = passUser.trim().toLowerCase();
    try {
      let accountsMap: Record<string, { pass: string; state: PersistentState }> = {};
      try {
        const raw = localStorage.getItem('lands_blight_custom_accounts');
        if (raw) accountsMap = JSON.parse(raw);
      } catch {
        // ignore
      }

      if (isRegisterPass) {
        const currentState = loadPersistentState();
        accountsMap[usernameKey] = {
          pass: passWord.trim(),
          state: currentState,
        };
        localStorage.setItem('lands_blight_custom_accounts', JSON.stringify(accountsMap));
        await saveCustomAccountToCloud(passUser.trim(), passWord.trim(), currentState);
        setCloudState(currentState);
        setGuestMode(true);
      } else {
        let foundState: PersistentState | null = null;
        if (accountsMap[usernameKey]) {
          if (accountsMap[usernameKey].pass !== passWord.trim()) {
            throw new Error('Sai mật khẩu tài khoản lưu trên máy!');
          }
          foundState = accountsMap[usernameKey].state;
        } else {
          foundState = await loadCustomAccountFromCloud(passUser.trim(), passWord.trim());
          if (!foundState) {
            throw new Error('Không tìm thấy tài khoản này trên máy hoặc trên mây!');
          }
          accountsMap[usernameKey] = {
            pass: passWord.trim(),
            state: foundState,
          };
          localStorage.setItem('lands_blight_custom_accounts', JSON.stringify(accountsMap));
        }

        setCloudState(foundState);
        setGuestMode(true);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Đăng nhập tài khoản thất bại.');
    } finally {
      setPassLoading(false);
    }
  };

  if (!authReady || (user && loadingCloud)) {
    return (
      <div className="w-full h-full min-h-screen lobby-aurora-bg flex items-center justify-center p-4">
        <div className="pixel-panel px-8 py-6 bg-[#17201b]/95 text-center space-y-3">
          <div className="w-10 h-10 mx-auto rounded-full border-4 border-[#ffd43b] border-t-transparent animate-spin" />
          <div className="font-arcade text-base font-bold text-[#ffd43b]">
            {user ? 'ĐANG ĐỒNG BỘ DỮ LIỆU TÀI KHOẢN...' : 'ĐANG KẾT NỐI MÁY CHỦ...'}
          </div>
          <div className="text-xs text-[#9cb09e]">
            Đang tải Xu, Nhân Vật, Kho Súng &amp; Kỷ lục vĩnh viễn của bạn
          </div>
        </div>
      </div>
    );
  }

  if (guestMode && cloudState && !user) {
    return <>{children({ user: null, cloudState, isGuest: true })}</>;
  }

  if (!user || !cloudState) {
    return (
      <div className="w-full h-full min-h-screen lobby-aurora-bg relative flex items-center justify-center p-4 overflow-y-auto">
        <div className="pointer-events-none fixed inset-0 lobby-grid-overlay opacity-80" />
        <div className="pointer-events-none fixed -top-24 left-1/4 w-96 h-96 rounded-full bg-[#ffd43b]/15 blur-3xl" />
        <div className="pointer-events-none fixed -bottom-24 right-1/4 w-96 h-96 rounded-full bg-[#ff2a4b]/15 blur-3xl" />

        <div className="relative z-10 w-full max-w-lg pixel-panel bg-[#171f1a]/95 border-[#ffd43b]/70 p-6 sm:p-8 space-y-5 shadow-2xl">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-[#271521] border border-[#ff4d6d]/60 text-[11px] font-bold text-[#ff8787]">
              <Skull className="w-3.5 h-3.5" />
              <span>HỆ THỐNG TÀI KHOẢN &amp; MẬT KHẨU</span>
            </div>
            <h1 className="font-arcade text-2xl sm:text-3xl font-bold text-[#ffd43b] tracking-wide drop-shadow-[0_2px_10px_rgba(255,212,59,0.45)]">
              LANDS OF BLIGHT
            </h1>
            <p className="text-xs sm:text-sm text-[#c8d8ca] leading-relaxed">
              Đăng nhập Google, chơi tài khoản lưu trên máy, hoặc dùng <strong className="text-[#ffd43b]">mật khẩu</strong> để chơi tài khoản của người khác hoặc tài khoản bạn đã đặt!
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <div className="bg-[#111814] border border-white/10 rounded p-2.5 flex items-start gap-2">
              <Cloud className="w-4 h-4 text-[#74c0fc] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-white">Google Cloud</div>
                <div className="text-[#9cb09e] text-[10px]">Đồng bộ vĩnh viễn</div>
              </div>
            </div>
            <div className="bg-[#111814] border border-white/10 rounded p-2.5 flex items-start gap-2">
              <KeyRound className="w-4 h-4 text-[#ffd43b] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-white">Tài Khoản Mật Khẩu</div>
                <div className="text-[#9cb09e] text-[10px]">Chơi acc người khác</div>
              </div>
            </div>
            <div className="bg-[#111814] border border-white/10 rounded p-2.5 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#69db7c] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-white">Lưu Trên Máy</div>
                <div className="text-[#9cb09e] text-[10px]">Chơi ngay lập tức</div>
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="bg-[#3b1219] border border-[#ff6b6b] rounded p-3 text-xs text-[#ffc9c9]">
              {errorMsg}
            </div>
          )}

          {!showPassModal ? (
            <div className="space-y-2.5">
              <button
                onClick={handleSignIn}
                disabled={signingIn}
                className="pixel-btn w-full py-3.5 px-5 bg-gradient-to-r from-[#ffd43b] via-[#fab005] to-[#ff922b] text-[#111412] font-arcade font-bold text-base flex items-center justify-center gap-2.5 shadow-xl disabled:opacity-60"
              >
                {signingIn ? (
                  <>
                    <div className="w-4 h-4 border-2 border-[#111412] border-t-transparent rounded-full animate-spin" />
                    <span>ĐANG ĐĂNG NHẬP...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-5 h-5" />
                    <span>ĐĂNG NHẬP BẰNG GOOGLE</span>
                  </>
                )}
              </button>

              <button
                onClick={() => setShowPassModal(true)}
                className="pixel-btn w-full py-3 px-5 bg-[#3b2717] hover:bg-[#4a321d] border-[#ffd43b]/70 text-[#ffe066] font-arcade font-bold text-sm flex items-center justify-center gap-2.5 shadow-lg"
              >
                <KeyRound className="w-5 h-5 text-[#ffd43b]" />
                <span>CHƠI TÀI KHOẢN KHÁC (BẰNG MẬT KHẨU)</span>
              </button>

              <button
                onClick={handlePlayGuest}
                className="pixel-btn w-full py-2.5 px-5 bg-[#24382c] hover:bg-[#2d4738] border-[#69db7c]/70 text-[#d8f5a2] font-arcade font-bold text-xs flex items-center justify-center gap-2 shadow"
              >
                <Gamepad2 className="w-4 h-4 text-[#69db7c]" />
                <span>CHƠI TÀI KHOẢN LƯU TRÊN MÁY (GUEST)</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleCustomAccountSubmit} className="space-y-3.5 bg-[#121915] border border-[#ffd43b]/40 p-4 rounded">
              <div className="flex items-center justify-between">
                <div className="text-xs font-arcade font-bold text-[#ffd43b] flex items-center gap-2">
                  <KeyRound className="w-4 h-4" />
                  <span>ĐĂNG NHẬP / TẠO ACC BẰNG MẬT KHẨU</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPassModal(false)}
                  className="text-xs text-[#9cb09e] hover:text-white"
                >
                  ✕ Quay lại
                </button>
              </div>

              {localAccounts.length > 0 && !isRegisterPass && (
                <div>
                  <div className="text-[11px] text-[#9cb09e] mb-1">Tài khoản đã lưu trên máy gần đây:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {localAccounts.map((acc) => (
                      <button
                        key={acc}
                        type="button"
                        onClick={() => setPassUser(acc)}
                        className="px-2 py-1 rounded bg-[#1f2b23] border border-white/10 text-xs text-[#ffd43b] hover:bg-[#28382e]"
                      >
                        {acc}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[11px] text-[#c8d8ca]">Tên tài khoản (Username)</label>
                <div className="relative">
                  <UserIcon className="absolute left-3 top-2.5 w-4 h-4 text-[#9cb09e]" />
                  <input
                    type="text"
                    value={passUser}
                    onChange={(e) => setPassUser(e.target.value)}
                    placeholder="VD: hungpro99"
                    className="w-full bg-[#18241d] border border-white/20 rounded py-2 pl-9 pr-3 text-xs text-white focus:outline-none focus:border-[#ffd43b]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] text-[#c8d8ca]">Mật khẩu do bạn hoặc chủ acc đặt</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 w-4 h-4 text-[#9cb09e]" />
                  <input
                    type="password"
                    value={passWord}
                    onChange={(e) => setPassWord(e.target.value)}
                    placeholder="Nhập mật khẩu..."
                    className="w-full bg-[#18241d] border border-white/20 rounded py-2 pl-9 pr-3 text-xs text-white focus:outline-none focus:border-[#ffd43b]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="regCheckbox"
                  checked={isRegisterPass}
                  onChange={(e) => setIsRegisterPass(e.target.checked)}
                  className="rounded bg-[#18241d] border-white/20 text-[#ffd43b]"
                />
                <label htmlFor="regCheckbox" className="text-[11px] text-[#ffd43b] cursor-pointer">
                  Tạo tài khoản mới với mật khẩu này (hoặc đăng ký acc mới)
                </label>
              </div>

              <button
                type="submit"
                disabled={passLoading}
                className="pixel-btn w-full py-3 bg-[#ffd43b] text-[#111412] font-arcade font-bold text-sm flex items-center justify-center gap-2 shadow-md disabled:opacity-60"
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

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#8fa492]">
            <Sparkles className="w-3.5 h-3.5 text-[#ffd43b]" />
            <span>Mỗi tài khoản lưu giữ toàn bộ tiến trình, súng và cấp độ riêng biệt</span>
          </div>
        </div>
      </div>
    );
  }

  return <>{children({ user, cloudState, isGuest: false })}</>;
};
