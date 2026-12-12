import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AudioManager } from '../audio/AudioManager';
import { GameSimulation } from '../core/simulation';
import { calculateMissionReward } from '../core/scoring';
import { KeyboardInputAdapter } from '../input/keyboard';
import { TouchInputAdapter } from '../input/touch';
import { getDictionary } from '../i18n';
import { getLevelById, LEVELS } from '../levels';
import { evaluateAchievements } from '../progression/achievements';
import { buildDailyChallenge, formatLocalDateKey } from '../progression/daily';
import { buildModifiersFromSave, purchaseUpgrade } from '../progression/upgrades';
import { applyMissionResultToSave } from '../progression/wallet';
import { getContinueLevelId } from '../progression/unlocks';
import type { HudSnapshot } from '../render/HudSnapshot';
import type { PlayScene } from '../render/scenes/PlayScene';
import { LocalStorageRepository } from '../save/LocalStorageRepository';
import type { SaveDataV1, SettingsState, UpgradeId } from '../save/schema';
import { FlowPuzzleModal } from '../ui/puzzles/FlowPuzzle';
import { KeypadModal } from '../ui/puzzles/Keypad';
import { RingPuzzleModal } from '../ui/puzzles/RingPuzzle';
import { SequencePuzzleModal } from '../ui/puzzles/SequencePuzzle';
import { WiringPuzzleModal } from '../ui/puzzles/WiringPuzzle';
import { HUD } from '../ui/hud/HUD';
import { TouchControls } from '../ui/hud/TouchControls';
import { Briefing } from '../ui/screens/Briefing';
import { LevelSelect } from '../ui/screens/LevelSelect';
import { MainMenu } from '../ui/screens/MainMenu';
import { MissionCompleteScreen } from '../ui/screens/MissionComplete';
import { MissionFailedScreen } from '../ui/screens/MissionFailed';
import { PauseScreen } from '../ui/screens/Pause';
import { RewardsScreen } from '../ui/screens/Rewards';
import { SettingsScreen } from '../ui/screens/Settings';
import { UpgradesScreen } from '../ui/screens/Upgrades';
import { GameCanvas } from './GameCanvas';
import { appReducer, createInitialAppState } from './appMachine';

export function App() {
  const [repository] = useState(() => new LocalStorageRepository());
  const [initialLoad] = useState(() => repository.load());
  const [save, setSave] = useState<SaveDataV1>(initialLoad.data);
  const [machine, dispatch] = useReducer(appReducer, 1001, createInitialAppState);

  const [audio] = useState(() => new AudioManager());
  const [keyboard] = useState(() => new KeyboardInputAdapter());
  const [touch] = useState(() => new TouchInputAdapter());

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [mapExpanded, setMapExpanded] = useState(false);
  const playSceneRef = useRef<PlayScene | null>(null);
  const handledOutcomeAttemptRef = useRef<number>(-1);
  const nextSeedCounterRef = useRef(2002);

  const nextSeed = useCallback(() => {
    nextSeedCounterRef.current += 7919;
    return nextSeedCounterRef.current;
  }, []);

  const persistSave = useCallback(
    (nextSave: SaveDataV1) => {
      setSave(nextSave);
      repository.save(nextSave);
    },
    [repository],
  );

  useEffect(() => {
    audio.setVolumes(save.settings.musicVolume, save.settings.sfxVolume);
  }, [audio, save.settings.musicVolume, save.settings.sfxVolume]);

  useEffect(() => {
    const unlockOnce = () => {
      audio.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce);
    window.addEventListener('keydown', unlockOnce);
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }, [audio]);

  useEffect(() => {
    return () => audio.dispose();
  }, [audio]);

  const dict = getDictionary(save.settings.language);
  const dir = save.settings.language === 'ar' ? 'rtl' : 'ltr';
  const dailySpec = useMemo(
    () => buildDailyChallenge(formatLocalDateKey(new Date()), save, LEVELS.map((l) => l.id)),
    [save],
  );
  const continueLevelId = getContinueLevelId(save, LEVELS.length);
  const currentLevel = getLevelById(machine.selectedLevelId) ?? LEVELS[0];
  const modifiers = useMemo(
    () => (machine.dailyChallenge ? machine.dailyChallenge.modifiers : buildModifiersFromSave(save)),
    [machine.dailyChallenge, save],
  );

  // Create fresh GameSimulation per active mission runSeed
  const activeRunKey =
    machine.screen === 'Gameplay' ||
    machine.screen === 'Pause' ||
    machine.screen === 'Complete' ||
    machine.screen === 'Failed' ||
    (machine.screen === 'Settings' && machine.settingsReturnTo === 'Pause')
      ? machine.runSeed
      : 0;

  const activeSim = useMemo(() => {
    if (activeRunKey === 0) return null;
    return new GameSimulation(currentLevel, machine.runSeed, modifiers);
  }, [activeRunKey, currentLevel, machine.runSeed, modifiers]);

  useEffect(() => {
    if (!activeSim) return;
    return () => activeSim.dispose();
  }, [activeSim]);

  // Synchronize Pause state cleanly to core simulation
  useEffect(() => {
    if (!activeSim) return;
    const suspended = machine.screen !== 'Gameplay';
    activeSim.setPaused(suspended);
  }, [activeSim, machine.screen]);

  // Start / stop adaptive stealth music when in gameplay
  useEffect(() => {
    if (machine.screen === 'Gameplay') {
      audio.startMusic();
    } else if (machine.screen === 'MainMenu' || machine.screen === 'LevelSelect') {
      audio.stopMusic();
    }
  }, [audio, machine.screen]);

  const handleHudUpdate = useCallback(
    (snapshot: HudSnapshot) => {
      setHud(snapshot);
      if (!activeSim || machine.screen !== 'Gameplay') return;
      if (snapshot.outcome === 'active') return;
      if (handledOutcomeAttemptRef.current === machine.runSeed) return;

      handledOutcomeAttemptRef.current = machine.runSeed;

      if (snapshot.outcome === 'victory') {
        const priorRec = save.levels[String(currentLevel.id)];
        const reward = calculateMissionReward(
          activeSim.world,
          priorRec
            ? {
                completed: priorRec.completed,
                stars: priorRec.stars,
                lootCollectedBefore: priorRec.lootCollectedAll,
              }
            : undefined,
          Boolean(machine.dailyChallenge),
        );
        const startTools = activeSim.world.modifiers.disableTools
          ? 0
          : (currentLevel.id >= 7 ? 3 + activeSim.world.modifiers.extraDecoys : 0) +
            (currentLevel.id >= 8 ? 1 : 0) +
            (currentLevel.id >= 9 ? 2 : 0);
        const remainTools =
          activeSim.world.inventory.tools.decoy +
          activeSim.world.inventory.tools.emp +
          activeSim.world.inventory.tools.scanner;

        let nextSave = applyMissionResultToSave(
          save,
          currentLevel.id,
          snapshot.elapsedSeconds,
          reward,
          machine.dailyChallenge?.dateKey,
        );
        const achRes = evaluateAchievements(nextSave, {
          levelId: currentLevel.id,
          reward,
          usedToolsCount: Math.max(0, startTools - remainTools),
        });
        nextSave = achRes.save;
        persistSave(nextSave);

        dispatch({
          type: 'MISSION_COMPLETE',
          reward,
          elapsedSeconds: snapshot.elapsedSeconds,
          achievements: achRes.newlyUnlocked,
        });
      } else {
        dispatch({ type: 'MISSION_FAILED' });
      }
    },
    [activeSim, currentLevel.id, machine.dailyChallenge, machine.runSeed, machine.screen, persistSave, save],
  );

  const handlePauseToggle = useCallback(() => {
    if (machine.screen === 'Gameplay') {
      dispatch({ type: 'PAUSE_GAME' });
    } else if (machine.screen === 'Pause') {
      dispatch({ type: 'RESUME_GAME' });
    }
  }, [machine.screen]);

  const handleUpdateSettings = (nextSettings: SettingsState) => {
    persistSave({ ...save, settings: nextSettings });
  };

  const handleUpgradePurchase = (id: UpgradeId) => {
    const res = purchaseUpgrade(save, id);
    if (res.ok) {
      audio.playUiConfirm();
      persistSave(res.save);
    }
  };

  const contrastClasses = save.settings.highContrast
    ? 'contrast-125 [&_*]:border-opacity-100'
    : '';

  return (
    <div dir={dir} className={`min-h-screen w-full bg-[#0B1220] text-[#E8EEF7] ${contrastClasses}`}>
      {/* Portrait Phone Rotation Guard */}
      <div className="fixed inset-0 z-50 hidden portrait:flex md:hidden bg-[#0B1220] text-[#E8EEF7] flex-col items-center justify-center p-8 text-center gap-3">
        <h2 className="text-xl font-bold text-[#35E0C2]">{dict.orientation.rotateTitle}</h2>
        <p className="text-sm text-[#A9BCD9] max-w-xs">{dict.orientation.rotateDesc}</p>
      </div>

      {machine.screen === 'MainMenu' && (
        <MainMenu
          save={save}
          dict={dict}
          daily={dailySpec}
          continueLevelId={continueLevelId}
          maxStars={LEVELS.length * 3}
          onContinue={() => {
            audio.playUiConfirm();
            dispatch({ type: 'OPEN_BRIEFING', levelId: continueLevelId, seed: nextSeed() });
          }}
          onLevelSelect={() => {
            audio.playUiConfirm();
            dispatch({ type: 'OPEN_LEVEL_SELECT' });
          }}
          onDailyChallenge={() => {
            audio.playUiConfirm();
            dispatch({
              type: 'OPEN_BRIEFING',
              levelId: dailySpec.levelId,
              seed: dailySpec.seed,
              daily: dailySpec,
            });
          }}
          onUpgrades={() => {
            audio.playUiConfirm();
            dispatch({ type: 'OPEN_UPGRADES' });
          }}
          onSettings={() => {
            audio.playUiConfirm();
            dispatch({ type: 'OPEN_SETTINGS', from: 'MainMenu' });
          }}
        />
      )}

      {machine.screen === 'LevelSelect' && (
        <LevelSelect
          levels={LEVELS}
          save={save}
          language={save.settings.language}
          dict={dict}
          onSelectLevel={(id) => {
            audio.playUiConfirm();
            dispatch({ type: 'OPEN_BRIEFING', levelId: id, seed: nextSeed() });
          }}
          onBack={() => {
            audio.playUiCancel();
            dispatch({ type: 'QUIT_TO_MENU' });
          }}
        />
      )}

      {machine.screen === 'Briefing' && (
        <Briefing
          level={currentLevel}
          seed={machine.runSeed}
          modifiers={modifiers}
          allowRecon={machine.dailyChallenge ? machine.dailyChallenge.allowRecon : true}
          language={save.settings.language}
          dict={dict}
          onStart={() => {
            audio.playUiConfirm();
            dispatch({ type: 'START_GAMEPLAY', seed: machine.runSeed });
          }}
          onBack={() => {
            audio.playUiCancel();
            dispatch({ type: 'OPEN_LEVEL_SELECT' });
          }}
        />
      )}

      {activeSim && (
        <div className="fixed inset-0">
          <GameCanvas
            sim={activeSim}
            keyboard={keyboard}
            touch={touch}
            audio={audio}
            reducedMotion={save.settings.reducedMotion}
            onHudUpdate={handleHudUpdate}
            onPauseToggle={handlePauseToggle}
            onMapToggle={() => setMapExpanded((v) => !v)}
            onSceneReady={(scene) => {
              playSceneRef.current = scene;
            }}
          />

          {hud && machine.screen === 'Gameplay' && (
            <>
              <HUD
                hud={hud}
                dict={dict}
                mapExpanded={mapExpanded}
                onPause={() => dispatch({ type: 'PAUSE_GAME' })}
                onToggleMap={() => setMapExpanded((v) => !v)}
              />
              {!hud.activePuzzle && (
                <TouchControls
                  touch={touch}
                  hud={hud}
                  dict={dict}
                  scale={save.settings.touchButtonScale}
                  swapHands={save.settings.swapHands}
                  toolsDisabled={modifiers.disableTools}
                  onDecoy={() => playSceneRef.current?.armDecoyAim()}
                />
              )}
            </>
          )}

          {hud && machine.screen === 'Gameplay' && hud.activePuzzle && (
            <>
              {hud.activePuzzle.kind === 'keypad' && (
                <KeypadModal
                  key={`keypad_${hud.activePuzzle.targetId}`}
                  targetId={hud.activePuzzle.targetId}
                  hud={hud}
                  dict={dict}
                  onSubmitCode={(doorId, code) => activeSim.submitKeypadCode(doorId, code)}
                  onClose={() => activeSim.closeActivePuzzle()}
                />
              )}
              {hud.activePuzzle.kind === 'flow' && (
                <FlowPuzzleModal
                  key={`flow_${hud.activePuzzle.targetId}`}
                  targetId={hud.activePuzzle.targetId}
                  seed={machine.runSeed}
                  extendedTimeout={save.settings.extendedPuzzleTimeout}
                  hud={hud}
                  dict={dict}
                  onSuccess={(termId) => activeSim.submitTerminalSuccess(termId)}
                  onFail={(termId) => activeSim.submitTerminalFail(termId)}
                  onClose={() => activeSim.closeActivePuzzle()}
                />
              )}
              {hud.activePuzzle.kind === 'ring' && (
                <RingPuzzleModal
                  key={`ring_${hud.activePuzzle.stageIndex ?? 0}`}
                  seed={machine.runSeed}
                  stageIndex={hud.activePuzzle.stageIndex ?? 0}
                  totalStages={hud.activePuzzle.totalStages ?? 1}
                  difficulty={currentLevel.difficulty}
                  ringArcMultiplier={modifiers.ringArcMultiplier}
                  extendedTimeout={save.settings.extendedPuzzleTimeout}
                  hud={hud}
                  dict={dict}
                  onSuccess={(stageIdx) => activeSim.submitVaultStageSuccess(stageIdx)}
                  onError={() => activeSim.submitVaultStageFail('ring')}
                  onClose={() => activeSim.closeActivePuzzle()}
                />
              )}
              {hud.activePuzzle.kind === 'sequence' && (
                <SequencePuzzleModal
                  key={`seq_${hud.activePuzzle.stageIndex ?? 0}`}
                  seed={machine.runSeed}
                  stageIndex={hud.activePuzzle.stageIndex ?? 0}
                  totalStages={hud.activePuzzle.totalStages ?? 1}
                  difficulty={currentLevel.difficulty}
                  extendedTimeout={save.settings.extendedPuzzleTimeout}
                  hud={hud}
                  dict={dict}
                  onSuccess={(stageIdx) => activeSim.submitVaultStageSuccess(stageIdx)}
                  onClose={() => activeSim.closeActivePuzzle()}
                />
              )}
              {hud.activePuzzle.kind === 'wiring' && (
                <WiringPuzzleModal
                  key={`wire_${hud.activePuzzle.stageIndex ?? 0}`}
                  seed={machine.runSeed}
                  stageIndex={hud.activePuzzle.stageIndex ?? 0}
                  totalStages={hud.activePuzzle.totalStages ?? 1}
                  difficulty={currentLevel.difficulty}
                  hud={hud}
                  dict={dict}
                  onSuccess={(stageIdx) => activeSim.submitVaultStageSuccess(stageIdx)}
                  onError={() => activeSim.submitVaultStageFail('wiring')}
                  onClose={() => activeSim.closeActivePuzzle()}
                />
              )}
            </>
          )}

          {machine.screen === 'Pause' && (
            <PauseScreen
              dict={dict}
              onResume={() => {
                audio.playUiConfirm();
                dispatch({ type: 'RESUME_GAME' });
              }}
              onRestart={() => {
                audio.playUiConfirm();
                dispatch({ type: 'RETRY_INSTANT', seed: nextSeed() });
              }}
              onSettings={() => dispatch({ type: 'OPEN_SETTINGS', from: 'Pause' })}
              onQuit={() => {
                audio.playUiCancel();
                dispatch({ type: 'QUIT_TO_LEVELS' });
              }}
            />
          )}

          {machine.screen === 'Complete' && machine.lastReward && hud && (
            <MissionCompleteScreen
              reward={machine.lastReward}
              elapsedSeconds={machine.lastElapsedSeconds}
              parSeconds={currentLevel.parSeconds}
              lootCollected={hud.lootCollected}
              lootTotal={hud.lootTotal}
              reducedMotion={save.settings.reducedMotion}
              dict={dict}
              audio={audio}
              onContinueToRewards={() => dispatch({ type: 'GO_REWARDS' })}
              onReplay={() => dispatch({ type: 'RETRY_INSTANT', seed: nextSeed() })}
            />
          )}

          {machine.screen === 'Failed' && hud && (
            <MissionFailedScreen
              hud={hud}
              dict={dict}
              onRetryInstant={() => {
                audio.playUiConfirm();
                dispatch({ type: 'RETRY_INSTANT', seed: nextSeed() });
              }}
              onRetryCheckpoint={() => {
                if (activeSim.restoreCheckpoint()) {
                  handledOutcomeAttemptRef.current = -1;
                  dispatch({ type: 'RETRY_CHECKPOINT' });
                }
              }}
              onQuitToLevels={() => {
                audio.playUiCancel();
                dispatch({ type: 'QUIT_TO_LEVELS' });
              }}
            />
          )}
        </div>
      )}

      {machine.screen === 'Settings' && (
        <SettingsScreen
          settings={save.settings}
          dict={dict}
          recoveredNotice={initialLoad.recoveredFromBackup}
          storageBlocked={initialLoad.storageBlocked}
          onUpdateSettings={handleUpdateSettings}
          onExportSave={() => repository.exportJson(save)}
          onImportSave={(jsonText) => {
            try {
              const imported = repository.importJson(jsonText);
              setSave(imported);
              return true;
            } catch {
              return false;
            }
          }}
          onResetSave={() => {
            const fresh = repository.reset();
            setSave(fresh);
          }}
          onBack={() => {
            audio.playUiCancel();
            dispatch({ type: 'BACK_FROM_SETTINGS' });
          }}
        />
      )}

      {machine.screen === 'Rewards' && machine.lastReward && (
        <RewardsScreen
          reward={machine.lastReward}
          achievements={machine.lastAchievements}
          isDaily={Boolean(machine.dailyChallenge)}
          hasNextLevel={Boolean(getLevelById(currentLevel.id + 1)) && !machine.dailyChallenge}
          dict={dict}
          onNextMission={() =>
            dispatch({ type: 'OPEN_BRIEFING', levelId: currentLevel.id + 1, seed: nextSeed() })
          }
          onOpenUpgrades={() => dispatch({ type: 'OPEN_UPGRADES' })}
          onBackToLevels={() => dispatch({ type: 'QUIT_TO_LEVELS' })}
        />
      )}

      {machine.screen === 'Upgrades' && (
        <UpgradesScreen
          save={save}
          dict={dict}
          onPurchase={handleUpgradePurchase}
          onBack={() => dispatch({ type: 'QUIT_TO_MENU' })}
        />
      )}
    </div>
  );
}
