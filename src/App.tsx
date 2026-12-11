import React, { useCallback, useEffect, useState } from 'react';
import { GameView } from './components/GameView';
import { Lobby } from './components/Lobby';
import { loadPersistentState, savePersistentState } from './data/gameData';
import { PersistentState } from './types/game';
import { audioEngine } from './utils/audio';

export default function App() {
  const [persistState, setPersistState] = useState<PersistentState>(() => {
    const loaded = loadPersistentState();
    audioEngine.enabled = loaded.soundEnabled;
    return loaded;
  });
  const [screen, setScreen] = useState<'lobby' | 'game'>('lobby');

  const updatePersistState = useCallback((updater: (prev: PersistentState) => PersistentState) => {
    setPersistState((prev) => {
      const next = updater(prev);
      savePersistentState(next);
      return next;
    });
  }, []);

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

  const handleFinishRun = useCallback(
    (runCoins: number, elapsedSec: number, kills: number) => {
      updatePersistState((prev) => ({
        ...prev,
        coins: prev.coins + runCoins,
        bestTimeSec: Math.max(prev.bestTimeSec, Math.floor(elapsedSec)),
        bestKills: Math.max(prev.bestKills, kills),
      }));
    },
    [updatePersistState]
  );

  const handleExitLobby = useCallback(
    (runCoins: number, elapsedSec: number, kills: number) => {
      if (runCoins > 0 || elapsedSec > 0 || kills > 0) {
        updatePersistState((prev) => ({
          ...prev,
          coins: prev.coins + runCoins,
          bestTimeSec: Math.max(prev.bestTimeSec, Math.floor(elapsedSec)),
          bestKills: Math.max(prev.bestKills, kills),
        }));
      }
      setScreen('lobby');
    },
    [updatePersistState]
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

  return (
    <div className="w-full h-full">
      {screen === 'lobby' ? (
        <Lobby
          state={persistState}
          onUpdateState={updatePersistState}
          onStartGame={() => setScreen('game')}
          onToggleFullscreen={handleToggleFullscreen}
        />
      ) : (
        <GameView
          persistState={persistState}
          onFinishRun={handleFinishRun}
          onExitLobby={handleExitLobby}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleSound={handleToggleSound}
        />
      )}
    </div>
  );
}
