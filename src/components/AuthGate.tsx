import React, { useEffect, useState } from 'react';
import { Cloud, Gamepad2, LogIn, ShieldCheck, Skull, Sparkles } from 'lucide-react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { loadPersistentState } from '../data/gameData';
import { auth, ensureUserProfileAndLoadSave, signInWithGoogle } from '../firebase';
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

  if (fatalError) {
    throw fatalError;
  }

  useEffect(() => {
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
              <span>TÀI KHOẢN ĐÁM MÂY HOẶC CHƠI NGAY</span>
            </div>
            <h1 className="font-arcade text-2xl sm:text-3xl font-bold text-[#ffd43b] tracking-wide drop-shadow-[0_2px_10px_rgba(255,212,59,0.45)]">
              LANDS OF BLIGHT
            </h1>
            <p className="text-xs sm:text-sm text-[#c8d8ca] leading-relaxed">
              Đăng nhập để đồng bộ vĩnh viễn <strong className="text-[#ffd43b]">Xu · Tướng · 2 Súng · 10 Khiên · Giáp Boss</strong> lên mây, hoặc chọn <strong className="text-[#69db7c]">Play không cần đăng nhập</strong> để vào chiến ngay!
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="bg-[#111814] border border-white/10 rounded p-3 flex items-start gap-2.5">
              <Cloud className="w-4 h-4 text-[#74c0fc] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-white">Lưu Tự Động Đám Mây</div>
                <div className="text-[#9cb09e] mt-0.5">Đồng bộ Xu, Đầu Lâu, Thép Bóng Tối &amp; Giáp mọi thiết bị.</div>
              </div>
            </div>
            <div className="bg-[#111814] border border-white/10 rounded p-3 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#69db7c] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-white">Chơi Ngay Không Cần Mật Khẩu</div>
                <div className="text-[#9cb09e] mt-0.5">Tiến trình vẫn lưu tại máy và có thể liên kết Google bất cứ lúc nào.</div>
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="bg-[#3b1219] border border-[#ff6b6b] rounded p-3 text-xs text-[#ffc9c9]">
              {errorMsg}
            </div>
          )}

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
                  <span>ĐĂNG KÝ / ĐĂNG NHẬP GOOGLE</span>
                </>
              )}
            </button>

            <button
              onClick={handlePlayGuest}
              className="pixel-btn w-full py-3 px-5 bg-[#24382c] hover:bg-[#2d4738] border-[#69db7c]/70 text-[#d8f5a2] font-arcade font-bold text-sm flex items-center justify-center gap-2.5 shadow-lg"
            >
              <Gamepad2 className="w-5 h-5 text-[#69db7c]" />
              <span>PLAY KHÔNG ĐĂNG NHẬP (LƯU TRÊN MÁY)</span>
            </button>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#8fa492]">
            <Sparkles className="w-3.5 h-3.5 text-[#ffd43b]" />
            <span>Dữ liệu máy tự động đồng bộ lên Cloud ngay khi bạn đăng nhập sau này</span>
          </div>
        </div>
      </div>
    );
  }

  return <>{children({ user, cloudState, isGuest: false })}</>;
};
