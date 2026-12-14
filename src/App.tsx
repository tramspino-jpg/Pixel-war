import React, { useCallback, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { AuthGate } from './components/AuthGate';
import { GameView } from './components/GameView';
import { Lobby } from './components/Lobby';
import { savePersistentState } from './data/gameData';
import { savePlayerCloudState, signInWithGoogle, signOutAccount } from './firebase';
import { BossArmorId, PersistentState } from './types/game';
import { audioEngine } from './utils/audio';

interface AuthenticatedAppProps {
  user: User | null;
  initialCloudState: PersistentState;
}

const AuthenticatedApp: React.FC<AuthenticatedAppProps> = ({ user, initialCloudState }) => {
  const [persistState, setPersistState] = useState<PersistentState>(() => {
    audioEngine.enabled = initialCloudState.soundEnabled;
    return initialCloudState;
  });
  const [screen, setScreen] = useState<'lobby' | 'game'>('lobby');
  const [syncingCloud, setSyncingCloud] = useState(false);

  const latestStateRef = useRef<PersistentState>(persistState);
  latestStateRef.current = persistState;

  const syncTimerRef = useRef<number | null>(null);
  const lastSavedJsonRef = useRef<string>(JSON.stringify(initialCloudState));
  const [cloudError, setCloudError] = useState<Error | null>(null);

  if (cloudError) {
    throw cloudError;
  }

  const userKey = user?.uid || 'guest';

  // Re-sync if user switches accounts or logs in from guest mode
  useEffect(() => {
    setPersistState(initialCloudState);
    lastSavedJsonRef.current = JSON.stringify(initialCloudState);
    audioEngine.enabled = initialCloudState.soundEnabled;
    setScreen('lobby');
  }, [userKey, initialCloudState]);

  const flushCloudSave = useCallback(
    async (stateToSave: PersistentState) => {
      if (!user) return;
      const nextJson = JSON.stringify(stateToSave);
      if (nextJson === lastSavedJsonRef.current) return;
      setSyncingCloud(true);
      try {
        await savePlayerCloudState(user.uid, stateToSave);
        lastSavedJsonRef.current = nextJson;
      } catch (err) {
        setCloudError(err instanceof Error ? err : new Error(String(err)));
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
    [user, flushCloudSave, scheduleCloudSave]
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
      audioEngine.enabled = next;
      if (!next) audioEngine.stopBgm();
      else audioEngine.uiClick();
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
    try {
      await signInWithGoogle();
    } catch {
      // User closed popup or blocked; stay in guest mode seamlessly
    }
  }, []);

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
          syncingCloud={syncingCloud}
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
      {({ user, cloudState }) => (
        <AuthenticatedApp user={user} initialCloudState={cloudState} />
      )}
    </AuthGate>
  );
}
