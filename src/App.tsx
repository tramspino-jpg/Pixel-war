import React, { useCallback, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { AuthGate } from './components/AuthGate';
import { GameView } from './components/GameView';
import { IntroComicModal } from './components/IntroComicModal';
import { Lobby } from './components/Lobby';
import { bumpDailyQuestMetric } from './data/dailyQuestsData';
import { savePersistentState, syncCurrentHeroLoadout, WIZARD_LOCK_FIX_KEY } from './data/gameData';
import { getTitleById } from './data/progressionData';
import {
  formatGoogleAuthError,
  recordMatchAndLeaderboard,
  saveCustomAccountToCloud,
  savePlayerCloudState,
  signInWithGoogle,
  signOutAccount,
} from './firebase';
import { BossArmorId, GameMode, PersistentState, RunMatchSummary, VehicleArmorPlateSlot } from './types/game';
import {
  ActiveSessionAccountRef,
  getLocalCustomAccountsMap,
  saveLocalCustomAccountsMap,
  upsertAccountInRegistry,
} from './utils/adminAccounts';
import { audioEngine } from './utils/audio';

const INTRO_COMIC_SEEN_KEY = 'lob_intro_comic_seen_v1';

const hasSeenIntroComic = (): boolean => {
  try {
    return localStorage.getItem(INTRO_COMIC_SEEN_KEY) === '1';
  } catch {
    return false;
  }
};

const markIntroComicSeenStorage = () => {
  try {
    localStorage.setItem(INTRO_COMIC_SEEN_KEY, '1');
  } catch {
    // ignore storage errors
  }
};

interface AuthenticatedAppProps {
  user: User | null;
  initialCloudState: PersistentState;
  accountSession: ActiveSessionAccountRef;
  onOpenIntroComic: () => void;
}

const AuthenticatedApp: React.FC<AuthenticatedAppProps> = ({
  user,
  initialCloudState,
  accountSession,
  onOpenIntroComic,
}) => {
  const [persistState, setPersistState] = useState<PersistentState>(() => {
    audioEngine.enabled = initialCloudState.soundEnabled;
    return initialCloudState;
  });
  const [screen, setScreen] = useState<'lobby' | 'game'>('lobby');
  const [gameMode, setGameMode] = useState<GameMode>('survival');
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(false);

  const handleSetAdminUnlocked = useCallback((unlocked: boolean) => {
    setIsAdminUnlocked(unlocked);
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
        state: normalized,
        bumpLoginCount: false,
      });
      if (accountSession.accountType === 'password' && accountSession.customUsernameKey) {
        const map = getLocalCustomAccountsMap();
        const storedCred = map[accountSession.customUsernameKey]?.pass || '';
        if (storedCred) {
          map[accountSession.customUsernameKey] = { pass: storedCred, state: normalized };
          saveLocalCustomAccountsMap(map);
          void saveCustomAccountToCloud(accountSession.customUsernameKey, storedCred, normalized).catch(() => {});
        }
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
        let next = updater(prev);
        if ((prev.activeSaveSlot || 1) === (next.activeSaveSlot || 1)) {
          const chestsDelta = Math.max(0, (next.mossyChestsOpened || 0) - (prev.mossyChestsOpened || 0));
          const gachaDelta =
            next.gachaDailyDate && next.gachaDailyDate === prev.gachaDailyDate
              ? Math.max(0, (next.gachaDailyCount || 0) - (prev.gachaDailyCount || 0))
              : next.gachaDailyDate && next.gachaDailyDate !== prev.gachaDailyDate && (next.gachaDailyCount || 0) > 0
              ? next.gachaDailyCount || 0
              : 0;
          const sumMap = (m?: Record<string, number>) =>
            m ? Object.values(m).reduce((acc, v) => acc + (typeof v === 'number' ? v : 0), 0) : 0;
          const prevUpgradeSum =
            sumMap(prev.gunLevels) +
            sumMap(prev.gunStars) +
            sumMap(prev.gunSkillLevels) +
            sumMap(prev.vehicleLevels) +
            sumMap(prev.vehicleStars) +
            sumMap(prev.vehicleArmorLevels) +
            sumMap(prev.vehicleSpeedLevels) +
            sumMap(prev.vehicleSkillLevels) +
            sumMap(prev.shieldLevels) +
            sumMap(prev.shieldArmorLevels) +
            sumMap(prev.shieldHpLevels) +
            sumMap(prev.shieldReflectLevels) +
            sumMap(prev.heroStars) +
            sumMap(prev.biomeMasteryLevels) +
            sumMap(prev.forgedGuns) +
            sumMap(prev.forgedVehicles) +
            sumMap(prev.forgedShields) +
            sumMap(prev.forgedHeroes) +
            sumMap(prev.attachmentLevels) +
            sumMap(prev.vehicleAuxGunLevels);
          const nextUpgradeSum =
            sumMap(next.gunLevels) +
            sumMap(next.gunStars) +
            sumMap(next.gunSkillLevels) +
            sumMap(next.vehicleLevels) +
            sumMap(next.vehicleStars) +
            sumMap(next.vehicleArmorLevels) +
            sumMap(next.vehicleSpeedLevels) +
            sumMap(next.vehicleSkillLevels) +
            sumMap(next.shieldLevels) +
            sumMap(next.shieldArmorLevels) +
            sumMap(next.shieldHpLevels) +
            sumMap(next.shieldReflectLevels) +
            sumMap(next.heroStars) +
            sumMap(next.biomeMasteryLevels) +
            sumMap(next.forgedGuns) +
            sumMap(next.forgedVehicles) +
            sumMap(next.forgedShields) +
            sumMap(next.forgedHeroes) +
            sumMap(next.attachmentLevels) +
            sumMap(next.vehicleAuxGunLevels);
          const upgradesDelta =
            nextUpgradeSum > prevUpgradeSum &&
            (next.coins <= prev.coins || (next.darkSteel || 0) < (prev.darkSteel || 0) || (next.armorFragments || 0) < (prev.armorFragments || 0))
              ? 1
              : 0;
          if (chestsDelta > 0 || gachaDelta > 0 || upgradesDelta > 0) {
            next = {
              ...next,
              dailyQuests: bumpDailyQuestMetric(next, {
                chests: chestsDelta,
                gachaSpins: gachaDelta,
                upgrades: upgradesDelta,
              }),
            };
          }
        }
        if (next.rememberLoadout && prev.selectedHeroId === next.selectedHeroId) {
          next = syncCurrentHeroLoadout(next);
        }
        savePersistentState(next);

        upsertAccountInRegistry({
          registryId: accountSession.registryId,
          accountType: accountSession.accountType,
          displayName: accountSession.displayName,
          emailOrUsername: accountSession.emailOrUsername,
          uid: accountSession.uid,
          state: next,
          bumpLoginCount: false,
        });

        if (accountSession.accountType === 'password' && accountSession.customUsernameKey) {
          const map = getLocalCustomAccountsMap();
          const storedCred = map[accountSession.customUsernameKey]?.pass || '';
          if (storedCred) {
            map[accountSession.customUsernameKey] = { pass: storedCred, state: next };
            saveLocalCustomAccountsMap(map);
            void saveCustomAccountToCloud(accountSession.emailOrUsername, storedCred, next);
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
      runGachaKeys = 0,
      runDefeatedBosses?: Record<string, number>,
      lootedVehiclePlates: VehicleArmorPlateSlot[] = [],
      runDarkSteel = 0,
      towerFloorReached = 0,
      perfectDodgesDelta = 0,
      bossRushCleared = false
    ) => {
      updatePersistState((prev) => {
        const nextArmors = { ...prev.unlockedArmors };
        for (const aid of lootedArmors) {
          if (aid && aid !== 'none') nextArmors[aid] = true;
        }
        const nextUnlockedPlates = { ...(prev.unlockedVehicleArmorPlates || {}) };
        const nextEquippedPlates = { ...(prev.equippedVehicleArmorPlates || {}) };
        for (const pSlot of lootedVehiclePlates) {
          if (pSlot) {
            if (!nextUnlockedPlates[pSlot]) {
              nextUnlockedPlates[pSlot] = true;
              if (nextEquippedPlates[pSlot] === undefined) {
                nextEquippedPlates[pSlot] = true;
              }
            }
          }
        }
        const nextDefeatedBosses = { ...(prev.defeatedBosses || {}) };
        if (runDefeatedBosses) {
          for (const [bossVariant, count] of Object.entries(runDefeatedBosses)) {
            if (typeof count === 'number' && count > 0) {
              nextDefeatedBosses[bossVariant] = (nextDefeatedBosses[bossVariant] || 0) + Math.floor(count);
            }
          }
        }
        const bossKillsDelta = runDefeatedBosses
          ? Object.values(runDefeatedBosses).reduce((acc, c) => acc + (typeof c === 'number' && c > 0 ? Math.floor(c) : 0), 0)
          : 0;
        const runsDelta = elapsedSec >= 3 || kills > 0 ? 1 : 0;
        return {
          ...prev,
          coins: prev.coins + runCoins,
          diamonds: (prev.diamonds || 0) + runDiamonds,
          gachaKeys: (prev.gachaKeys || 0) + runGachaKeys,
          darkSteel: (prev.darkSteel || 0) + Math.max(0, Math.floor(runDarkSteel)),
          skulls: prev.skulls + runSkulls,
          armorFragments: (prev.armorFragments || 0) + runArmorFragments,
          unlockedArmors: nextArmors,
          unlockedVehicleArmorPlates: nextUnlockedPlates,
          equippedVehicleArmorPlates: nextEquippedPlates,
          defeatedBosses: nextDefeatedBosses,
          totalKills: (prev.totalKills || 0) + Math.max(0, Math.floor(kills)),
          totalPerfectDodges: (prev.totalPerfectDodges || 0) + Math.max(0, Math.floor(perfectDodgesDelta)),
          bestTowerFloor: Math.max(prev.bestTowerFloor || 0, Math.max(0, Math.floor(towerFloorReached))),
          bestBossRushTimeSec: bossRushCleared
            ? (prev.bestBossRushTimeSec || 0) > 0
              ? Math.min(prev.bestBossRushTimeSec || 0, Math.max(1, Math.floor(elapsedSec)))
              : Math.max(1, Math.floor(elapsedSec))
            : prev.bestBossRushTimeSec || 0,
          bossRushClears: (prev.bossRushClears || 0) + (bossRushCleared ? 1 : 0),
          bestTimeSec: Math.max(prev.bestTimeSec, Math.floor(elapsedSec)),
          bestKills: Math.max(prev.bestKills, kills),
          dailyQuests: bumpDailyQuestMetric(prev, {
            runs: runsDelta,
            kills: Math.max(0, Math.floor(kills)),
            bossKills: bossKillsDelta,
          }),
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
      runGachaKeys = 0,
      runDefeatedBosses?: Record<string, number>,
      lootedVehiclePlates: VehicleArmorPlateSlot[] = [],
      runSummary?: Omit<RunMatchSummary, 'createdAtMs'>,
      runDarkSteel = 0,
      bossRushCleared = false
    ) => {
      applyRunRewards(
        runCoins,
        elapsedSec,
        kills,
        runSkulls,
        runArmorFragments,
        lootedArmors,
        runDiamonds,
        runGachaKeys,
        runDefeatedBosses,
        lootedVehiclePlates,
        runDarkSteel,
        runSummary?.towerFloor || 0,
        runSummary?.perfectDodges || 0,
        bossRushCleared
      );
      if (runSummary) {
        const equippedLabel = getTitleById(latestStateRef.current.equippedTitleId)?.label || '';
        void recordMatchAndLeaderboard(
          { ...runSummary, titleLabel: runSummary.titleLabel || equippedLabel },
          user?.displayName || accountSession.displayName
        );
      }
    },
    [applyRunRewards, user, accountSession.displayName]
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
      runGachaKeys = 0,
      runDefeatedBosses?: Record<string, number>,
      lootedVehiclePlates: VehicleArmorPlateSlot[] = [],
      runSummary?: Omit<RunMatchSummary, 'createdAtMs'>,
      runDarkSteel = 0
    ) => {
      if (
        runCoins > 0 ||
        runDiamonds > 0 ||
        runGachaKeys > 0 ||
        runDarkSteel > 0 ||
        runSkulls > 0 ||
        runArmorFragments > 0 ||
        lootedArmors.length > 0 ||
        lootedVehiclePlates.length > 0 ||
        elapsedSec > 0 ||
        kills > 0 ||
        (runSummary?.towerFloor || 0) > 0 ||
        (runSummary?.perfectDodges || 0) > 0 ||
        (runDefeatedBosses && Object.keys(runDefeatedBosses).length > 0)
      ) {
        applyRunRewards(
          runCoins,
          elapsedSec,
          kills,
          runSkulls,
          runArmorFragments,
          lootedArmors,
          runDiamonds,
          runGachaKeys,
          runDefeatedBosses,
          lootedVehiclePlates,
          runDarkSteel,
          runSummary?.towerFloor || 0,
          runSummary?.perfectDodges || 0
        );
      }
      if (runSummary) {
        const equippedLabel = getTitleById(latestStateRef.current.equippedTitleId)?.label || '';
        void recordMatchAndLeaderboard(
          { ...runSummary, titleLabel: runSummary.titleLabel || equippedLabel },
          user?.displayName || accountSession.displayName
        );
      }
      setScreen('lobby');
    },
    [applyRunRewards, user, accountSession.displayName]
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
    setIsAdminUnlocked(false);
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
          gameMode={gameMode}
          onChangeGameMode={setGameMode}
          currentUid={user?.uid || null}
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
          onOpenIntroComic={onOpenIntroComic}
        />
      ) : (
        <GameView
          persistState={persistState}
          gameMode={gameMode}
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
  const [showIntroComic, setShowIntroComic] = useState<boolean>(() => !hasSeenIntroComic());

  return (
    <>
      <AuthGate>
        {({ user, cloudState, accountSession }) => (
          <AuthenticatedApp
            user={user}
            initialCloudState={cloudState}
            accountSession={accountSession}
            onOpenIntroComic={() => setShowIntroComic(true)}
          />
        )}
      </AuthGate>

      {showIntroComic && (
        <IntroComicModal
          onSkip={() => {
            markIntroComicSeenStorage();
            setShowIntroComic(false);
          }}
          onRevealLobby={() => {
            markIntroComicSeenStorage();
          }}
          onComplete={() => {
            markIntroComicSeenStorage();
            setShowIntroComic(false);
          }}
        />
      )}
    </>
  );
}
