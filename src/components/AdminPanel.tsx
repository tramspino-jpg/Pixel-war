import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Coins,
  Crown,
  Diamond,
  Gift,
  KeyRound,
  Lock,
  RefreshCw,
  Search,
  Shield,
  ShoppingBag,
  Sparkles,
  Unlock,
  UserCheck,
  Users,
} from 'lucide-react';
import { GUNS, HEROES, SHIELDS, VEHICLES } from '../data/gameData';
import { GunId, HeroId, PersistentState, ShieldId, VehicleId } from '../types/game';
import {
  ActiveSessionAccountRef,
  applyAdminCurrencyGift,
  applyAdminFullVipBundle,
  applyAdminGunGift,
  applyAdminHeroGift,
  applyAdminShieldGift,
  applyAdminVehicleGift,
  executeAccountSale,
  GameAccountRecord,
  GameAccountType,
  getAdminPasscodeLockoutRemainingSec,
  getMergedAdminAccounts,
  LocalSaleRecord,
  saveAdminAccountChanges,
  verifyAdminPasscode,
} from '../utils/adminAccounts';
import { audioEngine } from '../utils/audio';

interface AdminPanelProps {
  isAdminUnlocked: boolean;
  onSetAdminUnlocked: (unlocked: boolean) => void;
  activeAccountSession: ActiveSessionAccountRef | null;
  onUpdateActiveState: (updater: (prev: PersistentState) => PersistentState) => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  isAdminUnlocked,
  onSetAdminUnlocked,
  activeAccountSession,
  onUpdateActiveState,
}) => {
  const [passInput, setPassInput] = useState('');
  const [passError, setPassError] = useState<string | null>(null);

  const [accounts, setAccounts] = useState<GameAccountRecord[]>([]);
  const [sales, setSales] = useState<LocalSaleRecord[]>([]);
  const [cloudAuthorized, setCloudAuthorized] = useState(false);
  const [loading, setLoading] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | GameAccountType | 'sold'>('all');
  const [selectedRegId, setSelectedRegId] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  // Currency gifting inputs
  const [giftCoins, setGiftCoins] = useState('100000');
  const [giftDiamonds, setGiftDiamonds] = useState('500');
  const [giftKeys, setGiftKeys] = useState('20');
  const [giftDarkCoins, setGiftDarkCoins] = useState('100');
  const [giftSkulls, setGiftSkulls] = useState('500');

  // Gift Hero / Gun / Vehicle / Shield inputs
  const [selectedHeroGift, setSelectedHeroGift] = useState<HeroId>('abyss_sovereign');
  const [giftHero5Star, setGiftHero5Star] = useState(true);
  const [selectedGunGift, setSelectedGunGift] = useState<GunId>('abyss_reaper_cannon');
  const [giftGunCopies, setGiftGunCopies] = useState(1);
  const [selectedVehicleGift, setSelectedVehicleGift] = useState<VehicleId>('tank_apocalypse_king');
  const [selectedShieldGift, setSelectedShieldGift] = useState<ShieldId>('ass_dark');

  // Account sale / transfer form
  const [buyerName, setBuyerName] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [handedUsername, setHandedUsername] = useState('');
  const [handedPassword, setHandedPassword] = useState('');
  const [saleNote, setSaleNote] = useState('');

  const refreshAccounts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getMergedAdminAccounts();
      setAccounts(res.accounts);
      setSales(res.sales);
      setCloudAuthorized(res.cloudAuthorized);
      setSelectedRegId((cur) => {
        if (cur && res.accounts.some((a) => a.registryId === cur)) return cur;
        if (activeAccountSession && res.accounts.some((a) => a.registryId === activeAccountSession.registryId)) {
          return activeAccountSession.registryId;
        }
        return res.accounts[0]?.registryId || null;
      });
    } finally {
      setLoading(false);
    }
  }, [activeAccountSession]);

  useEffect(() => {
    if (isAdminUnlocked) {
      void refreshAccounts();
    }
  }, [isAdminUnlocked, refreshAccounts]);

  const filteredAccounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (typeFilter === 'sold') {
        if (!acc.soldTo) return false;
      } else if (typeFilter !== 'all') {
        if (acc.accountType !== typeFilter) return false;
      }
      if (!q) return true;
      return (
        acc.displayName.toLowerCase().includes(q) ||
        acc.emailOrUsername.toLowerCase().includes(q) ||
        acc.registryId.toLowerCase().includes(q) ||
        (acc.soldTo || '').toLowerCase().includes(q)
      );
    });
  }, [accounts, searchQuery, typeFilter]);

  const selectedAccount = useMemo(
    () => accounts.find((a) => a.registryId === selectedRegId) || filteredAccounts[0] || null,
    [accounts, selectedRegId, filteredAccounts]
  );

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lockSec = getAdminPasscodeLockoutRemainingSec();
    if (lockSec > 0) {
      audioEngine.playerHurt();
      setPassError(`Nhập sai mã Admin quá nhiều lần. Vui lòng thử lại sau ${lockSec} giây.`);
      return;
    }
    if (verifyAdminPasscode(passInput)) {
      audioEngine.levelUp();
      setPassError(null);
      setPassInput('');
      onSetAdminUnlocked(true);
    } else {
      audioEngine.playerHurt();
      const postLock = getAdminPasscodeLockoutRemainingSec();
      setPassError(
        postLock > 0
          ? `Nhập sai 5 lần! Tạm khóa xác thực Admin trong ${postLock} giây.`
          : 'Mã Admin không chính xác! Vui lòng nhập đúng mã bí mật để chuyển sang quyền Admin.'
      );
    }
  };

  const applyAndSaveToSelected = async (
    label: string,
    mutator: (prev: PersistentState) => PersistentState
  ) => {
    if (!selectedAccount || saving) return;
    setSaving(true);
    try {
      const nextState = mutator(selectedAccount.state);
      const res = await saveAdminAccountChanges(
        selectedAccount,
        nextState,
        activeAccountSession,
        onUpdateActiveState
      );
      audioEngine.upgrade();
      setActionMsg({
        ok: true,
        text: `${label} cho tài khoản "${selectedAccount.displayName}" thành công!${
          selectedAccount.accountType === 'google' && !res.cloudSaved
            ? ' (Đã lưu cục bộ; đăng nhập Google Admin để ghi trực tiếp lên Cloud người chơi đó)'
            : ''
        }`,
      });
      await refreshAccounts();
    } catch (err) {
      audioEngine.playerHurt();
      setActionMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Lỗi khi cập nhật tài khoản.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSellSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccount || saving) return;
    setSaving(true);
    try {
      const res = await executeAccountSale({
        target: selectedAccount,
        buyerName,
        salePrice,
        handedUsername,
        handedPassword,
        note: saleNote,
      });
      if (!res.ok) {
        audioEngine.playerHurt();
        setActionMsg({ ok: false, text: res.message });
      } else {
        audioEngine.levelUp();
        setActionMsg({ ok: true, text: res.message });
        setBuyerName('');
        setSalePrice('');
        setHandedUsername('');
        setHandedPassword('');
        setSaleNote('');
        await refreshAccounts();
      }
    } finally {
      setSaving(false);
    }
  };

  if (!isAdminUnlocked) {
    return (
      <div className="col-span-full flex items-center justify-center py-8 px-3">
        <form
          onSubmit={handleUnlockSubmit}
          className="w-full max-w-md pixel-panel bg-[#161c1a] border-2 border-[#ff4d6d]/70 p-6 space-y-4 shadow-2xl"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-lg bg-[#3b1523] border border-[#ff4d6d]/60 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 text-[#ff8787]" />
            </div>
            <div>
              <h3 className="font-arcade text-lg font-bold text-[#ffd43b]">XÁC THỰC QUYỀN ADMIN SHOP</h3>
              <p className="text-xs text-[#c8d8ca]">
                Nhập đúng Mã Admin bí mật để mở bảng quản lý tất cả tài khoản, tặng tiền, tặng tướng/súng/xe tăng và bán tài khoản.
              </p>
            </div>
          </div>

          {passError && (
            <div className="bg-[#3d171c] border border-[#ff6b6b] text-[#ffc9c9] rounded px-3 py-2 text-xs font-semibold">
              {passError}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#ffe066]">Mã Admin</label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-[#ffd43b] absolute left-3 top-2.5" />
              <input
                type="password"
                value={passInput}
                onChange={(e) => setPassInput(e.target.value)}
                placeholder="Nhập mã Admin..."
                autoFocus
                className="w-full bg-[#101613] border-2 border-[#2f6b47] focus:border-[#ffd43b] rounded py-2 pl-9 pr-3 text-sm text-white focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="pixel-btn w-full py-3 bg-gradient-to-r from-[#ff4d6d] to-[#f59f00] text-white font-arcade font-bold text-sm flex items-center justify-center gap-2"
          >
            <Unlock className="w-4 h-4" />
            <span>CHUYỂN SANG QUYỀN ADMIN</span>
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="col-span-full space-y-4">
      {/* Top Admin Status Bar */}
      <div className="pixel-panel bg-[#1f131b] border-2 border-[#ff4d6d]/60 p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded bg-[#ff2a4b]/20 border border-[#ff4d6d] flex items-center justify-center">
            <Crown className="w-5 h-5 text-[#ffd43b]" />
          </div>
          <div>
            <div className="font-arcade text-sm sm:text-base font-bold text-[#ffd43b] flex items-center gap-2">
              <span>BẢNG ĐIỀU KHIỂN ADMIN</span>
              <span className="px-2 py-0.5 rounded bg-[#2b8a3e] text-[#d8f5a2] text-[10px] font-mono-num">
                ĐÃ MỞ KHÓA
              </span>
            </div>
            <div className="text-[11px] text-[#d6c2cc] flex items-center gap-2 mt-0.5">
              <Cloud className="w-3.5 h-3.5 text-[#74c0fc]" />
              <span>
                {cloudAuthorized
                  ? 'Đã kết nối Cloud Firestore Admin (Hiển thị toàn bộ tài khoản Google & Mật khẩu trên máy chủ)'
                  : 'Đang đọc tài khoản trên máy & Mật khẩu (Đăng nhập Google Admin để xem thêm tất cả acc Google từ thiết bị khác)'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              audioEngine.uiClick();
              void refreshAccounts();
            }}
            disabled={loading}
            className="pixel-btn px-3 py-1.5 bg-[#1971c2] text-white text-xs font-bold flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Làm mới ({accounts.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              audioEngine.uiClick();
              onSetAdminUnlocked(false);
            }}
            className="pixel-btn px-3 py-1.5 bg-[#3b1523] text-[#ffa8a8] text-xs font-bold flex items-center gap-1.5"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Khóa Admin</span>
          </button>
        </div>
      </div>

      {actionMsg && (
        <div
          className={`rounded border px-3 py-2.5 text-xs font-bold flex items-center justify-between gap-2 ${
            actionMsg.ok
              ? 'bg-[#14301f] border-[#51cf66] text-[#d8f5a2]'
              : 'bg-[#3b1518] border-[#ff6b6b] text-[#ffc9c9]'
          }`}
        >
          <span>{actionMsg.ok ? '✅ ' : '⚠️ '}{actionMsg.text}</span>
          <button type="button" onClick={() => setActionMsg(null)} className="underline text-[11px] cursor-pointer">
            Đóng
          </button>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: All Logged-in Accounts Directory */}
        <div className="lg:col-span-5 pixel-panel bg-[#161e1a] border border-white/15 p-3 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-arcade text-sm font-bold text-[#ffe066] flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#74c0fc]" />
              <span>TÀI KHOẢN ĐÃ ĐĂNG NHẬP ({filteredAccounts.length})</span>
            </h3>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#9cb09e] absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên, email, username..."
              className="w-full bg-[#101613] border border-white/15 rounded py-1.5 pl-8 pr-2.5 text-xs text-white focus:outline-none focus:border-[#ffd43b]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'Tất cả' },
                { id: 'google', label: 'Google' },
                { id: 'password', label: 'Mật khẩu' },
                { id: 'guest', label: 'Guest' },
                { id: 'sold', label: 'Đã bán' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTypeFilter(f.id)}
                className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
                  typeFilter === f.id ? 'bg-[#ffd43b] text-[#111412]' : 'bg-[#222d26] text-[#c7d6c8]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="space-y-2 max-h-[520px] overflow-y-auto custom-scroll pr-1">
            {filteredAccounts.length === 0 ? (
              <div className="text-xs text-[#9cb09e] text-center py-6">
                Không tìm thấy tài khoản nào phù hợp.
              </div>
            ) : (
              filteredAccounts.map((acc) => {
                const isSelected = selectedAccount?.registryId === acc.registryId;
                const isCurrent = activeAccountSession?.registryId === acc.registryId;
                const heroCount = Object.values(acc.state.unlockedHeroes || {}).filter(Boolean).length;
                const gunCount = Object.values(acc.state.unlockedGuns || {}).filter(Boolean).length;
                const tankCount = VEHICLES.filter((v) => v.isTank && acc.state.unlockedVehicles?.[v.id]).length;

                return (
                  <button
                    key={acc.registryId}
                    type="button"
                    onClick={() => {
                      audioEngine.uiClick();
                      setSelectedRegId(acc.registryId);
                    }}
                    className={`w-full text-left rounded border p-2.5 space-y-1 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#25362c] border-[#ffd43b] ring-1 ring-[#ffd43b]'
                        : 'bg-[#121915] border-white/10 hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-bold text-xs text-white truncate">{acc.displayName}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        {isCurrent && (
                          <span className="px-1.5 py-0.5 rounded bg-[#2b8a3e] text-[#d8f5a2] text-[9px] font-bold">
                            ĐANG CHƠI
                          </span>
                        )}
                        {acc.soldTo && (
                          <span className="px-1.5 py-0.5 rounded bg-[#e67700] text-white text-[9px] font-bold">
                            ĐÃ BÁN
                          </span>
                        )}
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                            acc.accountType === 'google'
                              ? 'bg-[#1971c2] text-white'
                              : acc.accountType === 'password'
                              ? 'bg-[#7048e8] text-white'
                              : 'bg-[#37414e] text-[#ced4da]'
                          }`}
                        >
                          {acc.accountType === 'google' ? 'Google' : acc.accountType === 'password' ? 'Mật khẩu' : 'Guest'}
                        </span>
                      </div>
                    </div>

                    <div className="text-[10px] text-[#9cb09e] truncate">{acc.emailOrUsername}</div>

                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] font-mono-num">
                      <span className="text-[#ffd43b]">{(acc.state.coins || 0).toLocaleString()} Xu</span>
                      <span className="text-[#66d9e8]">{(acc.state.diamonds || 0).toLocaleString()} 💎</span>
                      <span className="text-[#8ce99a]">{heroCount} Tướng · {gunCount} Súng · {tankCount} Tăng</span>
                    </div>

                    <div className="flex items-center justify-between text-[9px] text-[#7c8e80]">
                      <span>Đăng nhập: {acc.loginCount} lần</span>
                      <span>{new Date(acc.lastLoginAt).toLocaleString('vi-VN')}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Inspector, Currency Gift, Hero/Gun/Tank Gift, and Account Sale */}
        <div className="lg:col-span-7 space-y-3.5">
          {!selectedAccount ? (
            <div className="pixel-panel bg-[#161e1a] p-6 text-center text-xs text-[#9cb09e]">
              Chọn một tài khoản bên trái để xem chi tiết, tặng tiền, tặng nhân vật/súng/xe tăng hoặc bán tài khoản.
            </div>
          ) : (
            <>
              {/* Account Overview */}
              <div className="pixel-panel bg-[#161f1b] border border-[#ffd43b]/45 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                  <div>
                    <div className="text-[11px] text-[#9cb09e]">
                      ID: <span className="font-mono-num text-[#c7d6c8]">{selectedAccount.registryId}</span>
                    </div>
                    <h4 className="font-arcade text-base font-bold text-white flex items-center gap-2">
                      <span>{selectedAccount.displayName}</span>
                      {selectedAccount.soldTo && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-[#e67700] text-white">
                          Đã bán cho: {selectedAccount.soldTo} ({selectedAccount.salePrice || 'N/A'})
                        </span>
                      )}
                    </h4>
                  </div>
                  <div className="text-right text-[11px] font-mono-num">
                    <div className="text-[#74c0fc]">{selectedAccount.emailOrUsername}</div>
                    {selectedAccount.hasPassword && (
                      <div className="text-[#69db7c]">Mật khẩu: Đã bảo vệ PBKDF2</div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs font-mono-num">
                  <div className="bg-[#111814] border border-white/10 rounded p-2">
                    <div className="text-[10px] text-[#9cb09e]">Xu</div>
                    <div className="font-bold text-[#ffd43b] truncate">{(selectedAccount.state.coins || 0).toLocaleString()}</div>
                  </div>
                  <div className="bg-[#111814] border border-white/10 rounded p-2">
                    <div className="text-[10px] text-[#9cb09e]">Kim Cương</div>
                    <div className="font-bold text-[#66d9e8]">{(selectedAccount.state.diamonds || 0).toLocaleString()}</div>
                  </div>
                  <div className="bg-[#111814] border border-white/10 rounded p-2">
                    <div className="text-[10px] text-[#9cb09e]">Chìa Gacha</div>
                    <div className="font-bold text-[#ffe066]">{selectedAccount.state.gachaKeys || 0}</div>
                  </div>
                  <div className="bg-[#111814] border border-white/10 rounded p-2">
                    <div className="text-[10px] text-[#9cb09e]">Tiền Bóng Tối</div>
                    <div className="font-bold text-[#e599f7]">{selectedAccount.state.darkCoins || 0}</div>
                  </div>
                  <div className="bg-[#111814] border border-white/10 rounded p-2">
                    <div className="text-[10px] text-[#9cb09e]">Đầu Lâu</div>
                    <div className="font-bold text-[#ff8787]">{selectedAccount.state.skulls || 0}</div>
                  </div>
                </div>
              </div>

              {/* 1. Give Currency */}
              <div className="pixel-panel bg-[#17211c] border border-[#51cf66]/45 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-arcade text-sm font-bold text-[#8ce99a] flex items-center gap-1.5">
                    <Coins className="w-4 h-4 text-[#ffd43b]" />
                    <span>1. TẶNG TIỀN &amp; TÀI NGUYÊN CHO TÀI KHOẢN</span>
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        void applyAndSaveToSelected('Tặng +1.000.000 Xu', (s) =>
                          applyAdminCurrencyGift(s, { coins: 1_000_000 })
                        )
                      }
                      className="px-2 py-1 rounded bg-[#fab005] text-[#111412] text-[10px] font-bold cursor-pointer"
                    >
                      +1M Xu
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        void applyAndSaveToSelected('Tặng +5.000 Kim Cương', (s) =>
                          applyAdminCurrencyGift(s, { diamonds: 5000 })
                        )
                      }
                      className="px-2 py-1 rounded bg-[#22b8cf] text-[#111412] text-[10px] font-bold cursor-pointer"
                    >
                      +5K 💎
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        void applyAndSaveToSelected('Tặng +100 Chìa Gacha', (s) =>
                          applyAdminCurrencyGift(s, { gachaKeys: 100 })
                        )
                      }
                      className="px-2 py-1 rounded bg-[#ffd43b] text-[#111412] text-[10px] font-bold cursor-pointer"
                    >
                      +100 Chìa
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                  <div>
                    <label className="text-[10px] text-[#ffd43b]">+ Xu</label>
                    <input
                      type="number"
                      value={giftCoins}
                      onChange={(e) => setGiftCoins(e.target.value)}
                      className="w-full bg-[#101613] border border-white/15 rounded px-2 py-1 text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#66d9e8]">+ Kim Cương</label>
                    <input
                      type="number"
                      value={giftDiamonds}
                      onChange={(e) => setGiftDiamonds(e.target.value)}
                      className="w-full bg-[#101613] border border-white/15 rounded px-2 py-1 text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#ffe066]">+ Chìa Gacha</label>
                    <input
                      type="number"
                      value={giftKeys}
                      onChange={(e) => setGiftKeys(e.target.value)}
                      className="w-full bg-[#101613] border border-white/15 rounded px-2 py-1 text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#e599f7]">+ Tiền Bóng Tối</label>
                    <input
                      type="number"
                      value={giftDarkCoins}
                      onChange={(e) => setGiftDarkCoins(e.target.value)}
                      className="w-full bg-[#101613] border border-white/15 rounded px-2 py-1 text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#ff8787]">+ Đầu Lâu</label>
                    <input
                      type="number"
                      value={giftSkulls}
                      onChange={(e) => setGiftSkulls(e.target.value)}
                      className="w-full bg-[#101613] border border-white/15 rounded px-2 py-1 text-white font-mono-num"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    void applyAndSaveToSelected('Tặng gói tiền tùy chỉnh', (s) =>
                      applyAdminCurrencyGift(s, {
                        coins: Math.max(0, Number(giftCoins) || 0),
                        diamonds: Math.max(0, Number(giftDiamonds) || 0),
                        gachaKeys: Math.max(0, Number(giftKeys) || 0),
                        darkCoins: Math.max(0, Number(giftDarkCoins) || 0),
                        skulls: Math.max(0, Number(giftSkulls) || 0),
                      })
                    )
                  }
                  className="pixel-btn w-full py-2 bg-[#2b8a3e] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Diamond className="w-3.5 h-3.5" />
                  <span>CỘNG TẤT CẢ TIỀN ĐÃ NHẬP VÀO TÀI KHOẢN NÀY</span>
                </button>
              </div>

              {/* 2. Gift Hero / Gun / Vehicle / Tank / Shield */}
              <div className="pixel-panel bg-[#171f28] border border-[#74c0fc]/45 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-arcade text-sm font-bold text-[#74c0fc] flex items-center gap-1.5">
                    <Gift className="w-4 h-4 text-[#ffd43b]" />
                    <span>2. MUA TẶNG NHÂN VẬT · SÚNG · XE TĂNG · KHIÊN</span>
                  </h4>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      void applyAndSaveToSelected('Tặng Gói Full VIP (All Tướng 5★, Súng, 5 Xe Tăng & Tiền)', (s) =>
                        applyAdminFullVipBundle(s)
                      )
                    }
                    className="pixel-btn px-2.5 py-1 bg-gradient-to-r from-[#ffd43b] to-[#ff922b] text-[#111412] text-[10px] font-bold flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>TẶNG FULL VIP TẤT CẢ</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  {/* Gift Hero */}
                  <div className="bg-[#11171f] border border-white/10 rounded p-2.5 space-y-2">
                    <div className="font-bold text-[#ffd43b] flex items-center justify-between">
                      <span>Tặng Nhân Vật (Nam)</span>
                      <label className="text-[10px] text-[#8ce99a] flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={giftHero5Star}
                          onChange={(e) => setGiftHero5Star(e.target.checked)}
                        />
                        <span>Nâng sẵn 5★</span>
                      </label>
                    </div>
                    <select
                      value={selectedHeroGift}
                      onChange={(e) => setSelectedHeroGift(e.target.value as HeroId)}
                      className="w-full bg-[#0b1016] border border-white/20 rounded px-2 py-1.5 text-white text-xs"
                    >
                      {HEROES.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name} ({h.title})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        void applyAndSaveToSelected(
                          `Tặng nhân vật ${HEROES.find((x) => x.id === selectedHeroGift)?.name || selectedHeroGift}`,
                          (s) => applyAdminHeroGift(s, selectedHeroGift, giftHero5Star ? 5 : undefined)
                        )
                      }
                      className="pixel-btn w-full py-1.5 bg-[#f59f00] text-[#111412] font-bold text-xs"
                    >
                      🎁 TẶNG NHÂN VẬT NÀY
                    </button>
                  </div>

                  {/* Gift Gun */}
                  <div className="bg-[#11171f] border border-white/10 rounded p-2.5 space-y-2">
                    <div className="font-bold text-[#ffa94d] flex items-center justify-between gap-2">
                      <span>Tặng Súng (+ Bản sao)</span>
                      <div className="flex items-center gap-1 text-[10px]">
                        <span>SL:</span>
                        {[1, 5, 10].map((qty) => (
                          <button
                            key={qty}
                            type="button"
                            onClick={() => setGiftGunCopies(qty)}
                            className={`px-1.5 py-0.5 rounded font-mono-num ${
                              giftGunCopies === qty ? 'bg-[#ffa94d] text-[#111412]' : 'bg-[#1c2633] text-white'
                            }`}
                          >
                            +{qty}
                          </button>
                        ))}
                      </div>
                    </div>
                    <select
                      value={selectedGunGift}
                      onChange={(e) => setSelectedGunGift(e.target.value as GunId)}
                      className="w-full bg-[#0b1016] border border-white/20 rounded px-2 py-1.5 text-white text-xs"
                    >
                      {GUNS.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name} ({g.tag})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        void applyAndSaveToSelected(
                          `Tặng +${giftGunCopies} khẩu ${GUNS.find((x) => x.id === selectedGunGift)?.name || selectedGunGift}`,
                          (s) => applyAdminGunGift(s, selectedGunGift, giftGunCopies, 'primary')
                        )
                      }
                      className="pixel-btn w-full py-1.5 bg-[#e67700] text-white font-bold text-xs"
                    >
                      🔫 TẶNG SÚNG (+{giftGunCopies} KHẨU)
                    </button>
                  </div>

                  {/* Gift Vehicle / Tank */}
                  <div className="bg-[#11171f] border border-white/10 rounded p-2.5 space-y-2">
                    <div className="font-bold text-[#74c0fc]">Tặng Xe / 5 Xe Tăng VIP</div>
                    <select
                      value={selectedVehicleGift}
                      onChange={(e) => setSelectedVehicleGift(e.target.value as VehicleId)}
                      className="w-full bg-[#0b1016] border border-white/20 rounded px-2 py-1.5 text-white text-xs"
                    >
                      {VEHICLES.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.isTank ? '🛡️ [XE TĂNG] ' : ''}
                          {v.name} ({v.weaponSlotsCount} ô súng)
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        void applyAndSaveToSelected(
                          `Tặng xe ${VEHICLES.find((x) => x.id === selectedVehicleGift)?.name || selectedVehicleGift}`,
                          (s) => applyAdminVehicleGift(s, selectedVehicleGift, true)
                        )
                      }
                      className="pixel-btn w-full py-1.5 bg-[#1971c2] text-white font-bold text-xs"
                    >
                      🛡️ TẶNG XE / XE TĂNG
                    </button>
                  </div>

                  {/* Gift Shield */}
                  <div className="bg-[#11171f] border border-white/10 rounded p-2.5 space-y-2">
                    <div className="font-bold text-[#38d9a9] flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5" />
                      <span>Tặng Khiên Phòng Thủ</span>
                    </div>
                    <select
                      value={selectedShieldGift}
                      onChange={(e) => setSelectedShieldGift(e.target.value as ShieldId)}
                      className="w-full bg-[#0b1016] border border-white/20 rounded px-2 py-1.5 text-white text-xs"
                    >
                      {SHIELDS.map((sh) => (
                        <option key={sh.id} value={sh.id}>
                          {sh.name} ({sh.tag})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        void applyAndSaveToSelected(
                          `Tặng khiên ${SHIELDS.find((x) => x.id === selectedShieldGift)?.name || selectedShieldGift}`,
                          (s) => applyAdminShieldGift(s, selectedShieldGift, true)
                        )
                      }
                      className="pixel-btn w-full py-1.5 bg-[#0ca678] text-white font-bold text-xs"
                    >
                      🛡️ TẶNG KHIÊN NÀY
                    </button>
                  </div>
                </div>
              </div>

              {/* 3. Sell / Transfer Account */}
              <form
                onSubmit={handleSellSubmit}
                className="pixel-panel bg-[#22171b] border border-[#ff922b]/55 p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-arcade text-sm font-bold text-[#ffa94d] flex items-center gap-1.5">
                    <ShoppingBag className="w-4 h-4 text-[#ffd43b]" />
                    <span>3. BÁN / CHUYỂN NHƯỢNG TÀI KHOẢN NÀY CHO NGƯỜI MUA</span>
                  </h4>
                </div>
                <p className="text-[11px] text-[#e0c8d0]">
                  Tạo ngay tài khoản đăng nhập bằng Mật khẩu mang toàn bộ Xu, Nhân vật, Súng và Xe Tăng của tài khoản đang chọn để bàn giao cho người mua.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="text-[10px] text-[#ffd43b]">Tên người mua</label>
                    <input
                      type="text"
                      required
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      placeholder="VD: Minh Quân"
                      className="w-full bg-[#130d10] border border-white/20 rounded px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#ffd43b]">Giá bán (VNĐ / Thỏa thuận)</label>
                    <input
                      type="text"
                      value={salePrice}
                      onChange={(e) => setSalePrice(e.target.value)}
                      placeholder="VD: 500.000đ"
                      className="w-full bg-[#130d10] border border-white/20 rounded px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#8ce99a]">Username bàn giao cho khách</label>
                    <input
                      type="text"
                      required
                      value={handedUsername}
                      onChange={(e) => setHandedUsername(e.target.value)}
                      placeholder="VD: minhquan_vip"
                      className="w-full bg-[#130d10] border border-white/20 rounded px-2.5 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-[#8ce99a]">Mật khẩu bàn giao</label>
                    <input
                      type="text"
                      required
                      value={handedPassword}
                      onChange={(e) => setHandedPassword(e.target.value)}
                      placeholder="Đặt mật khẩu cho người mua..."
                      className="w-full bg-[#130d10] border border-white/20 rounded px-2.5 py-1.5 text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] text-[#c8d8ca]">Ghi chú giao dịch (tùy chọn)</label>
                  <input
                    type="text"
                    value={saleNote}
                    onChange={(e) => setSaleNote(e.target.value)}
                    placeholder="VD: Full 5 xe tăng + Abyss 5 sao..."
                    className="w-full bg-[#130d10] border border-white/20 rounded px-2.5 py-1.5 text-xs text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="pixel-btn w-full py-2.5 bg-gradient-to-r from-[#ff922b] to-[#ffd43b] text-[#111412] font-arcade font-bold text-xs flex items-center justify-center gap-2"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>XÁC NHẬN BÁN &amp; BÀN GIAO TÀI KHOẢN</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      {/* Sales History Ledger */}
      <div className="pixel-panel bg-[#141a18] border border-white/15 p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="font-arcade text-xs sm:text-sm font-bold text-[#ffe066] flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-[#69db7c]" />
            <span>LỊCH SỬ BÁN &amp; BÀN GIAO TÀI KHOẢN ({sales.length})</span>
          </h4>
        </div>
        {sales.length === 0 ? (
          <div className="text-xs text-[#8f9f92]">Chưa có giao dịch bán tài khoản nào.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto custom-scroll pr-1">
            {sales.map((sl) => (
              <div key={sl.saleId} className="bg-[#101513] border border-white/10 rounded p-2 text-[11px] space-y-0.5">
                <div className="flex items-center justify-between font-bold text-white">
                  <span className="truncate">{sl.buyerName}</span>
                  <span className="text-[#ffd43b] shrink-0">{sl.salePrice || 'N/A'}</span>
                </div>
                <div className="text-[#8ce99a] truncate">Acc gốc: {sl.targetDisplayName}</div>
                <div className="text-[#74c0fc] font-mono-num truncate">Bàn giao: {sl.handedUsername}</div>
                {sl.note && <div className="text-[#c7d6c8] truncate">{sl.note}</div>}
                <div className="text-[9px] text-[#7c8e80]">{new Date(sl.createdAtMs).toLocaleString('vi-VN')}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
