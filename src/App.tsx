import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Maximize, Minimize, SlidersHorizontal, Sun, Volume2, VolumeX } from 'lucide-react';
import { ActiveBlockTile } from './components/ActiveBlockTile';
import { EquipmentLegendBar } from './components/EquipmentBadge';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { StudioDrawer } from './components/StudioDrawer';
import { DimLevel, TimerEngineTile, TimerPhase } from './components/TimerEngineTile';
import { useFullscreen } from './hooks/useFullscreen';
import { useWakeLock } from './hooks/useWakeLock';
import { AppStateData } from './types/workout';
import { audioEngine } from './utils/audio';
import {
  exportAppData,
  loadAppData,
  parseImportedAppData,
  resetAppData,
  saveAppData,
} from './utils/storage';

export default function App() {
  const [data, setData] = useState<AppStateData>(() => loadAppData());
  const [activeBlockIdx, setActiveBlockIdx] = useState(0);
  const [studioOpen, setStudioOpen] = useState(false);

  // Preferences
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [wakeLockEnabled, setWakeLockEnabled] = useState(true);
  const [dimOnActive, setDimOnActive] = useState<DimLevel>('eco');
  const [isExpandedTimer, setIsExpandedTimer] = useState(false);
  const studioOpenRef = useRef(false);
  const expandedRef = useRef(false);

  useEffect(() => { studioOpenRef.current = studioOpen; }, [studioOpen]);
  useEffect(() => { expandedRef.current = isExpandedTimer; }, [isExpandedTimer]);

  // Handle Android/browser back button: close overlays instead of exiting.
  useEffect(() => {
    const onPopState = () => {
      if (studioOpenRef.current) {
        studioOpenRef.current = false;
        setStudioOpen(false);
        return;
      }
      if (expandedRef.current) {
        expandedRef.current = false;
        setIsExpandedTimer(false);
        return;
      }
      // At home: default behavior (exit app / leave page).
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Timer engine state
  const [isRunning, setIsRunning] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [accumulatedMs, setAccumulatedMs] = useState(0);
  const [runStartEpoch, setRunStartEpoch] = useState<number | null>(null);
  const [nowEpoch, setNowEpoch] = useState<number>(() => Date.now());
  const [amrapRounds, setAmrapRounds] = useState(0);

  // Previous tick markers for audio triggers
  const lastCueKeyRef = useRef<string>('');

  // Persist modular data locally
  useEffect(() => {
    saveAppData(data);
  }, [data]);

  // Sync audio toggle
  useEffect(() => {
    audioEngine.enabled = soundEnabled;
  }, [soundEnabled]);

  // Screen Wake Lock (active when user enables it, especially while running)
  const wakeLock = useWakeLock(wakeLockEnabled);
  const fullscreen = useFullscreen();

  const activeProgram = useMemo(
    () => data.programs.find((p) => p.id === data.activeProgramId) || data.programs[0],
    [data.programs, data.activeProgramId]
  );

  const safeBlockIndex = Math.min(
    Math.max(0, activeBlockIdx),
    Math.max(0, activeProgram.blocks.length - 1)
  );
  const activeBlock = activeProgram.blocks[safeBlockIndex] || activeProgram.blocks[0];

  const equipmentMap = useMemo(
    () => new Map(data.equipment.map((e) => [e.id, e])),
    [data.equipment]
  );

  const exercisesMap = useMemo(
    () => new Map(data.exercises.map((e) => [e.id, e])),
    [data.exercises]
  );

  // Highlighted equipment IDs used by the current active block
  const activeEquipmentIds = useMemo(() => {
    const ids = new Set<string>();
    if (!activeBlock) return ids;
    for (const item of activeBlock.items) {
      const ex = exercisesMap.get(item.exerciseId);
      if (ex) {
        ex.equipmentIds.forEach((id) => ids.add(id));
      }
    }
    return ids;
  }, [activeBlock, exercisesMap]);

  // High-precision 100ms ticker
  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setNowEpoch(Date.now());
    }, 100);
    return () => window.clearInterval(id);
  }, [isRunning]);

  const elapsedMs =
    accumulatedMs + (isRunning && runStartEpoch !== null ? Math.max(0, nowEpoch - runStartEpoch) : 0);

  // Derived Timer Values
  const timerSnapshot = useMemo(() => {
    if (!activeBlock) {
      return {
        phase: 'idle' as TimerPhase,
        displaySeconds: 0,
        totalRemainingSeconds: 0,
        currentRound: 1,
        totalRounds: 1,
        progressRatio: 0,
        isComplete: false,
        cueSubPhase: 'idle',
      };
    }

    const totalMs = Math.max(1000, activeBlock.durationSeconds * 1000);

    if (activeBlock.timerType === 'EMOM') {
      const intervalMs = Math.max(5000, (activeBlock.intervalSeconds || 60) * 1000);
      const totalRounds = Math.max(1, Math.ceil(totalMs / intervalMs));
      const effectiveTotalMs = totalRounds * intervalMs;

      if (hasStarted && elapsedMs >= effectiveTotalMs) {
        return {
          phase: 'done' as TimerPhase,
          displaySeconds: 0,
          totalRemainingSeconds: 0,
          currentRound: totalRounds,
          totalRounds,
          progressRatio: 1,
          isComplete: true,
          cueSubPhase: 'done',
        };
      }

      const currentRound = Math.min(totalRounds, Math.floor(elapsedMs / intervalMs) + 1);
      const intervalElapsed = elapsedMs % intervalMs;
      const intervalRemainingSec = Math.ceil((intervalMs - intervalElapsed) / 1000);
      const totalRemainingSec = Math.ceil((effectiveTotalMs - elapsedMs) / 1000);

      let phase: TimerPhase = 'idle';
      if (hasStarted) {
        if (!isRunning) phase = 'paused';
        else if (intervalRemainingSec <= 5) phase = 'warning';
        else phase = 'work';
      }

      return {
        phase,
        displaySeconds: hasStarted ? intervalRemainingSec : Math.ceil(intervalMs / 1000),
        totalRemainingSeconds: hasStarted ? totalRemainingSec : Math.ceil(effectiveTotalMs / 1000),
        currentRound,
        totalRounds,
        progressRatio: hasStarted ? intervalElapsed / intervalMs : 0,
        isComplete: false,
        cueSubPhase: `emom-${currentRound}-${intervalRemainingSec}`,
      };
    }

    if (activeBlock.timerType === 'TABATA') {
      const workMs = Math.max(5000, (activeBlock.workSeconds || 20) * 1000);
      const restMs = Math.max(5000, (activeBlock.restSeconds || 40) * 1000);
      const cycleMs = workMs + restMs;
      const totalRounds = Math.max(1, Math.round(totalMs / cycleMs));
      const effectiveTotalMs = totalRounds * cycleMs;

      if (hasStarted && elapsedMs >= effectiveTotalMs) {
        return {
          phase: 'done' as TimerPhase,
          displaySeconds: 0,
          totalRemainingSeconds: 0,
          currentRound: totalRounds,
          totalRounds,
          progressRatio: 1,
          isComplete: true,
          cueSubPhase: 'done',
        };
      }

      const currentRound = Math.min(totalRounds, Math.floor(elapsedMs / cycleMs) + 1);
      const pos = elapsedMs % cycleMs;
      const inWork = pos < workMs;
      const segRemainingSec = inWork
        ? Math.ceil((workMs - pos) / 1000)
        : Math.ceil((cycleMs - pos) / 1000);
      const segProgress = inWork ? pos / workMs : (pos - workMs) / restMs;

      let phase: TimerPhase = 'idle';
      if (hasStarted) {
        if (!isRunning) phase = 'paused';
        else if (!inWork) phase = 'rest';
        else if (segRemainingSec <= 5) phase = 'warning';
        else phase = 'work';
      }

      return {
        phase,
        displaySeconds: hasStarted ? segRemainingSec : Math.ceil(workMs / 1000),
        totalRemainingSeconds: Math.ceil((effectiveTotalMs - elapsedMs) / 1000),
        currentRound,
        totalRounds,
        progressRatio: hasStarted ? segProgress : 0,
        isComplete: false,
        cueSubPhase: `tabata-${currentRound}-${inWork ? 'w' : 'r'}-${segRemainingSec}`,
      };
    }

    if (activeBlock.timerType === 'AMRAP') {
      if (hasStarted && elapsedMs >= totalMs) {
        return {
          phase: 'done' as TimerPhase,
          displaySeconds: 0,
          totalRemainingSeconds: 0,
          currentRound: amrapRounds,
          totalRounds: 1,
          progressRatio: 1,
          isComplete: true,
          cueSubPhase: 'done',
        };
      }

      const remainingSec = Math.ceil((totalMs - elapsedMs) / 1000);
      let phase: TimerPhase = 'idle';
      if (hasStarted) {
        if (!isRunning) phase = 'paused';
        else if (remainingSec <= 5) phase = 'warning';
        else phase = 'work';
      }

      return {
        phase,
        displaySeconds: remainingSec,
        totalRemainingSeconds: remainingSec,
        currentRound: amrapRounds,
        totalRounds: 1,
        progressRatio: hasStarted ? elapsedMs / totalMs : 0,
        isComplete: false,
        cueSubPhase: `amrap-${remainingSec}`,
      };
    }

    // FREE stopwatch
    const elapsedSec = Math.floor(elapsedMs / 1000);
    return {
      phase: (hasStarted ? (isRunning ? 'work' : 'paused') : 'idle') as TimerPhase,
      displaySeconds: elapsedSec,
      totalRemainingSeconds: elapsedSec,
      currentRound: amrapRounds,
      totalRounds: 1,
      progressRatio: (elapsedSec % 60) / 60,
      isComplete: false,
      cueSubPhase: `free-${elapsedSec}`,
    };
  }, [activeBlock, amrapRounds, elapsedMs, hasStarted, isRunning]);

  // Stop timer cleanly upon completion + trigger audio cues
  useEffect(() => {
    if (!isRunning || !activeBlock) return;

    if (timerSnapshot.isComplete) {
      setIsRunning(false);
      setRunStartEpoch(null);
      if (lastCueKeyRef.current !== 'done') {
        lastCueKeyRef.current = 'done';
        audioEngine.completeFanfare();
      }
      return;
    }

    const cueKey = timerSnapshot.cueSubPhase;
    if (cueKey === lastCueKeyRef.current) return;
    const prevKey = lastCueKeyRef.current;
    lastCueKeyRef.current = cueKey;

    if (activeBlock.timerType === 'EMOM') {
      const parts = cueKey.split('-');
      const sec = Number(parts[2]);
      const prevRound = prevKey.startsWith('emom-') ? Number(prevKey.split('-')[1]) : 1;
      const curRound = Number(parts[1]);
      if (curRound > prevRound) {
        audioEngine.intervalBeep();
      } else if (sec >= 1 && sec <= 3) {
        audioEngine.countdownTick();
      }
    } else if (activeBlock.timerType === 'TABATA') {
      const parts = cueKey.split('-');
      const mode = parts[2];
      const sec = Number(parts[3]);
      const prevMode = prevKey.startsWith('tabata-') ? prevKey.split('-')[2] : 'w';
      const prevRound = prevKey.startsWith('tabata-') ? Number(prevKey.split('-')[1]) : 1;
      const curRound = Number(parts[1]);
      if (curRound > prevRound || (mode === 'w' && prevMode === 'r')) {
        audioEngine.workStart();
      } else if (mode === 'r' && prevMode === 'w') {
        audioEngine.restStart();
      } else if (sec >= 1 && sec <= 3) {
        audioEngine.countdownTick();
      }
    } else if (activeBlock.timerType === 'AMRAP') {
      const sec = Number(cueKey.split('-')[1]);
      if (sec >= 1 && sec <= 3) {
        audioEngine.countdownTick();
      }
    }
  }, [isRunning, activeBlock, timerSnapshot]);

  const handleReset = useCallback(() => {
    setIsRunning(false);
    setHasStarted(false);
    setAccumulatedMs(0);
    setRunStartEpoch(null);
    setAmrapRounds(0);
    lastCueKeyRef.current = '';
  }, []);

  const handleToggleRun = useCallback(() => {
    audioEngine.unlock();

    if (timerSnapshot.isComplete) {
      handleReset();
      return;
    }

    if (isRunning) {
      // Pause
      const now = Date.now();
      setAccumulatedMs((prev) => prev + (runStartEpoch !== null ? Math.max(0, now - runStartEpoch) : 0));
      setRunStartEpoch(null);
      setIsRunning(false);
    } else {
      // Start or Resume — request fullscreen automatically on smartphone viewports
      if (
        typeof window !== 'undefined' &&
        window.matchMedia('(max-width: 1023px)').matches &&
        !fullscreen.isFullscreen
      ) {
        fullscreen.enterFullscreen();
      }
      const now = Date.now();
      if (!hasStarted) {
        audioEngine.workStart();
      }
      setHasStarted(true);
      setNowEpoch(now);
      setRunStartEpoch(now);
      setIsRunning(true);
    }
  }, [fullscreen, handleReset, hasStarted, isRunning, runStartEpoch, timerSnapshot.isComplete]);

  const handleSkipInterval = useCallback(() => {
    if (!activeBlock || !hasStarted) return;
    const now = Date.now();
    const currentElapsed =
      accumulatedMs + (isRunning && runStartEpoch !== null ? Math.max(0, now - runStartEpoch) : 0);

    if (activeBlock.timerType === 'EMOM') {
      const intervalMs = Math.max(5000, (activeBlock.intervalSeconds || 60) * 1000);
      const nextBoundary = (Math.floor(currentElapsed / intervalMs) + 1) * intervalMs;
      setAccumulatedMs(nextBoundary);
      setRunStartEpoch(isRunning ? now : null);
      setNowEpoch(now);
      audioEngine.intervalBeep();
    } else if (activeBlock.timerType === 'TABATA') {
      const workMs = Math.max(5000, (activeBlock.workSeconds || 20) * 1000);
      const restMs = Math.max(5000, (activeBlock.restSeconds || 40) * 1000);
      const cycleMs = workMs + restMs;
      const cycleIdx = Math.floor(currentElapsed / cycleMs);
      const pos = currentElapsed % cycleMs;
      const nextBoundary =
        pos < workMs ? cycleIdx * cycleMs + workMs : (cycleIdx + 1) * cycleMs;
      setAccumulatedMs(nextBoundary);
      setRunStartEpoch(isRunning ? now : null);
      setNowEpoch(now);
      if (pos < workMs) audioEngine.restStart();
      else audioEngine.workStart();
    }
  }, [accumulatedMs, activeBlock, hasStarted, isRunning, runStartEpoch]);

  const handleSelectBlock = useCallback(
    (index: number) => {
      if (isRunning) return;
      handleReset();
      setActiveBlockIdx(index);
    },
    [handleReset, isRunning]
  );

  const handleToggleVariant = useCallback(
    (blockId: string, itemId: string) => {
      setData((prev) => ({
        ...prev,
        programs: prev.programs.map((prog) =>
          prog.id === activeProgram.id
            ? {
                ...prog,
                blocks: prog.blocks.map((b) =>
                  b.id === blockId
                    ? {
                        ...b,
                        items: b.items.map((it) =>
                          it.id === itemId
                            ? {
                                ...it,
                                activeVariant:
                                  it.activeVariant === 'primary' ? 'alternative' : 'primary',
                              }
                            : it
                        ),
                      }
                    : b
                ),
              }
            : prog
        ),
      }));
    },
    [activeProgram.id]
  );

  const handleResetToDefault = useCallback(() => {
    if (!window.confirm('Restaurer le programme par défaut ? Vos modifications locales seront remplacées.')) {
      return;
    }
    handleReset();
    const fresh = resetAppData();
    setData(fresh);
    setActiveBlockIdx(0);
  }, [handleReset]);

  const handleExportData = useCallback(() => {
    try {
      const json = exportAppData(data);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `cadence-backup-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      window.alert("Export impossible sur cet appareil.");
    }
  }, [data]);

  const handleImportData = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const imported = parseImportedAppData(text);
        if (!window.confirm('Importer cette sauvegarde ? Elle remplacera vos données actuelles sur cet appareil.')) {
          return;
        }
        handleReset();
        setData(imported);
        setActiveBlockIdx(0);
        if (window.history.state?.screen === 'studio') window.history.back();
        else setStudioOpen(false);
      } catch {
        window.alert('Fichier de sauvegarde invalide.');
      }
    },
    [handleReset]
  );

  // Focus Mode engages automatically while the timer is actively running
  const isFocusMode = isRunning;

  // Apply OLED battery-saver dim automatically while running or in 100% fullscreen timer
  const effectiveDimLevel: DimLevel =
    isRunning || isExpandedTimer ? dimOnActive : 'normal';

  const cycleDimLevel = useCallback(() => {
    setDimOnActive((prev) =>
      prev === 'eco' ? 'night' : prev === 'night' ? 'normal' : 'eco'
    );
  }, []);

  const handleToggleExpandTimer = useCallback(() => {
    setIsExpandedTimer((prev) => {
      const next = !prev;
      if (next) {
        window.history.pushState({ __cadence: true, screen: 'expanded' }, '');
        if (!fullscreen.isFullscreen) {
          fullscreen.enterFullscreen();
        }
      } else {
        if (window.history.state?.screen === 'expanded') window.history.back();
      }
      return next;
    });
  }, [fullscreen]);

  const brightnessClass =
    effectiveDimLevel === 'night'
      ? 'brightness-[0.38] bg-black'
      : effectiveDimLevel === 'eco'
        ? 'brightness-[0.62] bg-black'
        : 'brightness-100 bg-[#0B0D10]';

  return (
    <div
      className={`min-h-dvh w-full text-zinc-100 flex flex-col transition-[filter,background-color] duration-300 landscape:h-dvh landscape:overflow-hidden ${brightnessClass}`}
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
      }}
    >
      {/* Compact Top Utility & Equipment Legend Strip */}
      <header className={`px-4 sm:px-6 pt-3 pb-2 landscape:px-3 shrink-0 max-w-7xl w-full mx-auto ${isFocusMode ? 'landscape:pt-0 landscape:pb-0 landscape:h-0 landscape:overflow-hidden' : 'landscape:pt-1 landscape:pb-1'}`}>
        {!isFocusMode && !isExpandedTimer && (
          <div className="flex items-center justify-between gap-4 pb-2.5 landscape:pb-1 landscape:gap-2 border-b border-white/8">
            <div className="flex items-baseline gap-3 min-w-0">
              <span className="font-display text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0">
                CADENCE
              </span>
              <span className="hidden sm:inline text-xs text-zinc-400 truncate">
                {activeProgram.name}
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <PWAInstallButton />

              {fullscreen.isSupported && (
                <button
                  type="button"
                  aria-label={fullscreen.isFullscreen ? 'Quitter le plein écran' : 'Plein écran'}
                  title={fullscreen.isFullscreen ? 'Quitter plein écran' : 'Plein écran'}
                  onClick={fullscreen.toggleFullscreen}
                  className={`min-h-[44px] min-w-[44px] px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 ${
                    fullscreen.isFullscreen
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      : 'bg-white/6 text-zinc-300 hover:text-white'
                  }`}
                >
                  {fullscreen.isFullscreen ? (
                    <Minimize className="w-4 h-4 shrink-0" />
                  ) : (
                    <Maximize className="w-4 h-4 shrink-0" />
                  )}
                  <span className="hidden xl:inline">Plein écran</span>
                </button>
              )}

              <button
                type="button"
                aria-label={wakeLockEnabled ? 'Désactiver écran allumé' : 'Maintenir l’écran allumé'}
                title={
                  wakeLock.isSupported
                    ? wakeLockEnabled
                      ? 'Écran maintenu allumé'
                      : 'Mise en veille normale'
                    : 'Écran allumé (non supporté sur ce navigateur)'
                }
                onClick={() => setWakeLockEnabled((v) => !v)}
                className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  wakeLockEnabled
                    ? 'bg-amber-400/15 text-amber-300 border border-amber-400/30'
                    : 'bg-white/6 text-zinc-400 border border-transparent hover:text-white'
                }`}
              >
                <Sun className="w-4 h-4 shrink-0" />
                <span className="hidden md:inline">Écran allumé</span>
              </button>

              <button
                type="button"
                aria-label={soundEnabled ? 'Couper les bips' : 'Activer les bips'}
                onClick={() => {
                  audioEngine.unlock();
                  setSoundEnabled((v) => !v);
                }}
                className={`min-h-[44px] min-w-[44px] px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 ${
                  soundEnabled
                    ? 'bg-white/8 text-zinc-100 hover:bg-white/15'
                    : 'bg-white/4 text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 shrink-0" />
                ) : (
                  <VolumeX className="w-4 h-4 shrink-0" />
                )}
                <span className="hidden md:inline">{soundEnabled ? 'Bips' : 'Muet'}</span>
              </button>

              <button
                type="button"
                onClick={() => { window.history.pushState({ __cadence: true, screen: 'studio' }, ''); setStudioOpen(true); }}
                className="min-h-[44px] px-3.5 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="w-4 h-4 shrink-0" />
                <span>Atelier</span>
              </button>
            </div>
          </div>
        )}

        {/* Ultra-compact top equipment legend (always visible, highlights active block gear) */}
        <div className={isFocusMode ? 'pt-0.5 pb-1 landscape:hidden' : isExpandedTimer ? 'pt-0.5 pb-1 landscape:py-0.5' : 'pt-2 landscape:pt-1'}>
          <EquipmentLegendBar
            equipmentList={data.equipment}
            highlightedIds={activeEquipmentIds}
          />
        </div>
      </header>

      {/* Fullscreen Bento Grid Dashboard: Tile 1 (Chrono) + Tile 2 (Action en cours) */}
      <main className="flex-1 px-4 sm:px-6 pb-4 sm:pb-6 pt-1 landscape:px-3 landscape:py-1.5 max-w-7xl w-full mx-auto flex flex-col landscape:grid landscape:grid-cols-12 lg:grid lg:grid-cols-12 gap-3.5 sm:gap-5 landscape:gap-2 min-h-0 overflow-hidden">
        {activeBlock ? (
          <>
            <div className={`${isExpandedTimer ? 'landscape:col-span-12 lg:col-span-12 flex-1' : 'landscape:col-span-5 lg:col-span-5'} flex flex-col min-h-0`}>
              <TimerEngineTile
                block={activeBlock}
                phase={timerSnapshot.phase}
                isRunning={isRunning}
                hasStarted={hasStarted}
                displaySeconds={timerSnapshot.displaySeconds}
                totalRemainingSeconds={timerSnapshot.totalRemainingSeconds}
                currentRound={timerSnapshot.currentRound}
                totalRounds={timerSnapshot.totalRounds}
                amrapRounds={amrapRounds}
                progressRatio={timerSnapshot.progressRatio}
                isExpandedTimer={isExpandedTimer}
                dimLevel={effectiveDimLevel}
                onToggleRun={handleToggleRun}
                onReset={handleReset}
                onIncrementRound={() => setAmrapRounds((r) => r + 1)}
                onSkipInterval={handleSkipInterval}
                onToggleExpandTimer={handleToggleExpandTimer}
                onCycleDimLevel={cycleDimLevel}
              />
            </div>

            {!isExpandedTimer ? (
              <div className="landscape:col-span-7 lg:col-span-7 flex-1 flex flex-col min-h-0">
                <ActiveBlockTile
                  block={activeBlock}
                  blockIndex={safeBlockIndex}
                  totalBlocks={activeProgram.blocks.length}
                  allBlocks={activeProgram.blocks}
                  exercisesMap={exercisesMap}
                  equipmentMap={equipmentMap}
                  isFocusMode={isFocusMode}
                  isTimerRunning={isRunning}
                  hasStarted={hasStarted}
                  currentRound={timerSnapshot.currentRound}
                  onSelectBlock={handleSelectBlock}
                  onToggleVariant={handleToggleVariant}
                />
              </div>
            ) : (
              <div className="landscape:col-span-12 lg:col-span-12 px-2 py-1 flex items-center justify-between gap-3 text-xs sm:text-sm text-zinc-400">
                <span className="font-display font-bold text-zinc-200 truncate">
                  {activeBlock.title}
                </span>
                <span className="truncate">
                  {activeBlock.items
                    .map((it) => {
                      const ex = exercisesMap.get(it.exerciseId);
                      if (!ex) return '';
                      const label =
                        ex.alternative && it.activeVariant === 'alternative'
                          ? ex.alternative
                          : ex.name;
                      return it.prescription ? `${label} (${it.prescription})` : label;
                    })
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </div>
            )}
          </>
        ) : (
          <div className="col-span-12 rounded-3xl border border-white/10 bg-[#14181F] p-8 text-center">
            <p className="text-zinc-300">Aucun bloc configuré dans cette séance.</p>
            <button
              type="button"
              onClick={() => setStudioOpen(true)}
              className="mt-4 min-h-[44px] px-5 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-sm"
            >
              Ouvrir l’Atelier
            </button>
          </div>
        )}
      </main>

      <StudioDrawer
        isOpen={studioOpen}
        data={data}
        activeProgram={activeProgram}
        onClose={() => {
          if (window.history.state?.screen === 'studio') window.history.back();
          else setStudioOpen(false);
        }}
        onUpdateData={setData}
        onResetToDefault={handleResetToDefault}
        onExportData={handleExportData}
        onImportData={handleImportData}
        onJumpToBlock={(idx) => {
          handleReset();
          setActiveBlockIdx(idx);
        }}
      />

      <OfflineIndicator />
    </div>
  );
}
