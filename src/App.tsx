import React, { useCallback, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { AuthGate } from './components/AuthGate';
import { GameView } from './components/GameView';
import { Lobby } from './components/Lobby';
import { savePersistentState, WIZARD_LOCK_FIX_KEY } from './data/gameData';
import {
  formatGoogleAuthError,
  saveCustomAccountToCloud,
  savePlayerCloudState,
  signInWithGoogle,
  signOutAccount,
} from './firebase';
import { BossArmorId, PersistentState } from './types/game';
import {
  ActiveSessionAccountRef,
  ADMIN_UNLOCKED_SESSION_KEY,
  getLocalCustomAccountsMap,
  saveLocalCustomAccountsMap,
  upsertAccountInRegistry,
} from './utils/adminAccounts';
import { audioEngine } from './utils/audio';

interface AuthenticatedAppProps {
  user: User | null;
  initialCloudState: PersistentState;
  accountSession: ActiveSessionAccountRef;
}

const AuthenticatedApp: React.FC<AuthenticatedAppProps> = ({ user, initialCloudState, accountSession }) => {
  const [persistState, setPersistState] = useState<PersistentState>(() => {
    audioEngine.enabled = initialCloudState.soundEnabled;
    return initialCloudState;
  });
  const [screen, setScreen] = useState<'lobby' | 'game'>('lobby');
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(ADMIN_UNLOCKED_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });

  const handleSetAdminUnlocked = useCallback((unlocked: boolean) => {
    setIsAdminUnlocked(unlocked);
    try {
      if (unlocked) {
        sessionStorage.setItem(ADMIN_UNLOCKED_SESSION_KEY, '1');
      } else {
        sessionStorage.removeItem(ADMIN_UNLOCKED_SESSION_KEY);
      }
    } catch {
      // ignore
    }
  }, []);

  const latestStateRef = useRef<PersistentState>(persistState);
  latestStateRef.current = persistState;

  const syncTimerRef = useRef<number | null>(null);
  const lastSavedJsonRef = useRef<string>(JSON.stringify(initialCloudState));

  const userKey = user?.uid || accountSession.registryId;

  // One-time lock migration for Wizard on existing accounts where Wizard was auto-unlocked at 0★
  const normalizeWizardLock = useCallback((st: PersistentState, acctKey: string): PersistentState => {
    try {
      const flagKey = `${WIZARD_LOCK_FIX_KEY}:${acctKey}`;
      if (localStorage.getItem(flagKey)) return st;
      localStorage.setItem(flagKey, '1');
      if (st.unlockedHeroes?.wizard && (st.heroStars?.wizard || 0) === 0) {
        const next: PersistentState = {
          ...st,
          unlockedHeroes: { ...st.unlockedHeroes, wizard: false },
          selectedHeroId: st.selectedHeroId === 'wizard' ? 'warrior' : st.selectedHeroId,
        };
        savePersistentState(next);
        return next;
      }
    } catch {
      // ignore storage errors
    }
    return st;
  }, []);

  // Re-sync if user switches accounts or logs in from guest mode
  useEffect(() => {
    const normalized = normalizeWizardLock(initialCloudState, userKey);
    setPersistState(normalized);
    lastSavedJsonRef.current = JSON.stringify(normalized);
    setCloudSyncError(null);
    audioEngine.enabled = normalized.soundEnabled;
    setScreen('lobby');
    if (normalized !== initialCloudState) {
      upsertAccountInRegistry({
        registryId: accountSession.registryId,
        accountType: accountSession.accountType,
        displayName: accountSession.displayName,
        emailOrUsername: accountSession.emailOrUsername,
        uid: accountSession.uid,
        password: accountSession.password,
        state: normalized,
        bumpLoginCount: false,
      });
      if (accountSession.accountType === 'password' && accountSession.customUsernameKey) {
        const map = getLocalCustomAccountsMap();
        const pass = accountSession.password || map[accountSession.customUsernameKey]?.pass || '';
        if (pass) {
          map[accountSession.customUsernameKey] = { pass, state: normalized };
          saveLocalCustomAccountsMap(map);
        }
        void saveCustomAccountToCloud(accountSession.customUsernameKey, pass, normalized).catch(() => {});
      } else if (user) {
        void savePlayerCloudState(user.uid, normalized).catch(() => {});
      }
    }
  }, [userKey, initialCloudState, normalizeWizardLock, accountSession, user]);

  const flushCloudSave = useCallback(
    async (stateToSave: PersistentState, force = false) => {
      if (!user) return;
      const nextJson = JSON.stringify(stateToSave);
      if (!force && nextJson === lastSavedJsonRef.current) return;
      setSyncingCloud(true);
      try {
        await savePlayerCloudState(user.uid, stateToSave);
        lastSavedJsonRef.current = nextJson;
        setCloudSyncError(null);
      } catch (err) {
        const formatted = formatGoogleAuthError(err);
        setCloudSyncError(formatted.message);
      } finally {
        setSyncingCloud(false);
      }
    },
    [user]
  );

  const scheduleCloudSave = useCallback(
    (nextState: PersistentState) => {
      if (!user) return;
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = window.setTimeout(() => {
        void flushCloudSave(nextState);
      }, 1100);
    },
    [user, flushCloudSave]
  );

  useEffect(() => {
    return () => {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, []);

  const updatePersistState = useCallback(
    (updater: (prev: PersistentState) => PersistentState, immediateCloud = false) => {
      setPersistState((prev) => {
        const next = updater(prev);
        savePersistentState(next);

        upsertAccountInRegistry({
          registryId: accountSession.registryId,
          accountType: accountSession.accountType,
          displayName: accountSession.displayName,
          emailOrUsername: accountSession.emailOrUsername,
          uid: accountSession.uid,
          password: accountSession.password,
          state: next,
          bumpLoginCount: false,
        });

        if (accountSession.accountType === 'password' && accountSession.customUsernameKey) {
          const map = getLocalCustomAccountsMap();
          const pass = accountSession.password || map[accountSession.customUsernameKey]?.pass || '';
          if (pass) {
            map[accountSession.customUsernameKey] = { pass, state: next };
            saveLocalCustomAccountsMap(map);
            void saveCustomAccountToCloud(accountSession.emailOrUsername, pass, next);
          }
        }

        if (user) {
          if (immediateCloud) {
            if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
            void flushCloudSave(next);
          } else {
            scheduleCloudSave(next);
          }
        }
        return next;
      });
    },
    [user, accountSession, flushCloudSave, scheduleCloudSave]
  );

  useEffect(() => {
    audioEngine.enabled = persistState.soundEnabled;
  }, [persistState.soundEnabled]);

  const handleToggleFullscreen = useCallback(() => {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    } catch {
      // ignore fullscreen errors inside iframe
    }
  }, []);

  const applyRunRewards = useCallback(
    (
      runCoins: number,
      elapsedSec: number,
      kills: number,
      runSkulls = 0,
      runArmorFragments = 0,
      lootedArmors: BossArmorId[] = [],
      runDiamonds = 0,
      runGachaKeys = 0
    ) => {
      updatePersistState((prev) => {
        const nextArmors = { ...prev.unlockedArmors };
        for (const aid of lootedArmors) {
          if (aid && aid !== 'none') nextArmors[aid] = true;
        }
        return {
          ...prev,
          coins: prev.coins + runCoins,
          diamonds: (prev.diamonds || 0) + runDiamonds,
          gachaKeys: (prev.gachaKeys || 0) + runGachaKeys,
          skulls: prev.skulls + runSkulls,
          armorFragments: (prev.armorFragments || 0) + runArmorFragments,
          unlockedArmors: nextArmors,
          bestTimeSec: Math.max(prev.bestTimeSec, Math.floor(elapsedSec)),
          bestKills: Math.max(prev.bestKills, kills),
        };
      }, true);
    },
    [updatePersistState]
  );

  const handleFinishRun = useCallback(
    (
      runCoins: number,
      elapsedSec: number,
      kills: number,
      runSkulls = 0,
      runArmorFragments = 0,
      lootedArmors: BossArmorId[] = [],
      runDiamonds = 0,
      runGachaKeys = 0
    ) => {
      applyRunRewards(runCoins, elapsedSec, kills, runSkulls, runArmorFragments, lootedArmors, runDiamonds, runGachaKeys);
    },
    [applyRunRewards]
  );

  const handleExitLobby = useCallback(
    (
      runCoins: number,
      elapsedSec: number,
      kills: number,
      runSkulls = 0,
      runArmorFragments = 0,
      lootedArmors: BossArmorId[] = [],
      runDiamonds = 0,
      runGachaKeys = 0
    ) => {
      if (
        runCoins > 0 ||
        runDiamonds > 0 ||
        runGachaKeys > 0 ||
        runSkulls > 0 ||
        runArmorFragments > 0 ||
        lootedArmors.length > 0 ||
        elapsedSec > 0 ||
        kills > 0
      ) {
        applyRunRewards(runCoins, elapsedSec, kills, runSkulls, runArmorFragments, lootedArmors, runDiamonds, runGachaKeys);
      }
      setScreen('lobby');
    },
    [applyRunRewards]
  );

  const handleToggleSound = useCallback(() => {
    updatePersistState((prev) => {
      const next = !prev.soundEnabled;
      audioEngine.setEnabled(next);
      if (next) audioEngine.uiClick();
      return { ...prev, soundEnabled: next };
    });
  }, [updatePersistState]);

  const handleSignOut = useCallback(async () => {
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    await flushCloudSave(latestStateRef.current);
    audioEngine.stopBgm();
    await signOutAccount();
  }, [flushCloudSave]);

  const handleLinkCloudSignIn = useCallback(async () => {
    savePersistentState(latestStateRef.current);
    setCloudSyncError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const formatted = formatGoogleAuthError(err);
      setCloudSyncError(`${formatted.message}${formatted.hint ? ` (${formatted.hint})` : ''}`);
    }
  }, []);

  const handleRetryCloudSync = useCallback(() => {
    if (!user) return;
    void flushCloudSave(latestStateRef.current, true);
  }, [user, flushCloudSave]);

  return (
    <div className="w-full h-full">
      {screen === 'lobby' ? (
        <Lobby
          state={persistState}
          onUpdateState={(u) => updatePersistState(u, false)}
          onStartGame={() => setScreen('game')}
          onToggleFullscreen={handleToggleFullscreen}
          accountUser={
            user
              ? {
                  displayName: user.displayName || user.email?.split('@')[0] || 'Chiến Thần',
                  email: user.email || '',
                  photoURL: user.photoURL || '',
                }
              : undefined
          }
          activeAccountSession={accountSession}
          isAdminUnlocked={isAdminUnlocked}
          onSetAdminUnlocked={handleSetAdminUnlocked}
          syncingCloud={syncingCloud}
          cloudSyncError={cloudSyncError}
          onRetryCloudSync={user ? handleRetryCloudSync : undefined}
          onDismissCloudError={() => setCloudSyncError(null)}
          onSignOut={user ? handleSignOut : undefined}
          onLinkCloudSignIn={!user ? handleLinkCloudSignIn : undefined}
        />
      ) : (
        <GameView
          persistState={persistState}
          onUpdateState={(u) => updatePersistState(u, false)}
          onFinishRun={handleFinishRun}
          onExitLobby={handleExitLobby}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleSound={handleToggleSound}
        />
      )}
    </div>
  );
};

export default function App() {
  return (
    <AuthGate>
      {({ user, cloudState, accountSession }) => (
        <AuthenticatedApp user={user} initialCloudState={cloudState} accountSession={accountSession} />
      )}
    </AuthGate>
  );
}
