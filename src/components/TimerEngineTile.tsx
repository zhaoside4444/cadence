import React from 'react';
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  SunDim,
} from 'lucide-react';
import { WorkoutBlock } from '../types/workout';
import { formatClock } from '../utils/storage';

export type TimerPhase = 'idle' | 'work' | 'warning' | 'rest' | 'paused' | 'done';
export type DimLevel = 'normal' | 'eco' | 'night';

interface TimerEngineTileProps {
  block: WorkoutBlock;
  phase: TimerPhase;
  isRunning: boolean;
  hasStarted: boolean;
  displaySeconds: number;
  totalRemainingSeconds: number;
  currentRound: number;
  totalRounds: number;
  amrapRounds: number;
  progressRatio: number;
  isExpandedTimer: boolean;
  dimLevel: DimLevel;
  onToggleRun: () => void;
  onReset: () => void;
  onIncrementRound: () => void;
  onSkipInterval: () => void;
  onToggleExpandTimer: () => void;
  onCycleDimLevel: () => void;
}

export const TimerEngineTile: React.FC<TimerEngineTileProps> = ({
  block,
  phase,
  isRunning,
  hasStarted,
  displaySeconds,
  totalRemainingSeconds,
  currentRound,
  totalRounds,
  amrapRounds,
  progressRatio,
  isExpandedTimer,
  dimLevel,
  onToggleRun,
  onReset,
  onIncrementRound,
  onSkipInterval,
  onToggleExpandTimer,
  onCycleDimLevel,
}) => {
  const isOledDim = dimLevel !== 'normal';

  const phaseVisuals: Record<
    TimerPhase,
    { bg: string; border: string; badgeBg: string; label: string; bar: string }
  > = {
    idle: {
      bg: isOledDim ? 'bg-black' : 'bg-[#14181F]',
      border: 'border-white/10',
      badgeBg: 'text-zinc-300',
      label: 'PRÊT · TAPER POUR DÉMARRER',
      bar: 'bg-zinc-500',
    },
    work: {
      bg: isOledDim ? 'bg-black' : 'bg-emerald-950/90',
      border: isOledDim ? 'border-emerald-500/45' : 'border-emerald-500/60',
      badgeBg: 'text-emerald-300',
      label: 'EFFORT · TAPER POUR PAUSE',
      bar: 'bg-emerald-400',
    },
    warning: {
      bg: isOledDim ? 'bg-black' : 'bg-amber-950/90',
      border: isOledDim ? 'border-amber-400/60' : 'border-amber-400/80',
      badgeBg: 'text-amber-300',
      label: '5 DERNIÈRES SECONDES',
      bar: 'bg-amber-400',
    },
    rest: {
      bg: isOledDim ? 'bg-black' : 'bg-sky-950/90',
      border: isOledDim ? 'border-sky-400/50' : 'border-sky-400/70',
      badgeBg: 'text-sky-300',
      label: 'RÉCUPÉRATION',
      bar: 'bg-sky-400',
    },
    paused: {
      bg: isOledDim ? 'bg-black' : 'bg-[#171C24]',
      border: 'border-zinc-500/45',
      badgeBg: 'text-amber-300',
      label: 'EN PAUSE · TAPER POUR REPRENDRE',
      bar: 'bg-zinc-400',
    },
    done: {
      bg: isOledDim ? 'bg-black' : 'bg-emerald-950/80',
      border: 'border-emerald-400',
      badgeBg: 'text-emerald-300',
      label: 'BLOC TERMINÉ',
      bar: 'bg-emerald-400',
    },
  };

  const theme = phaseVisuals[phase];

  const handleTileKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      onToggleRun();
    }
  };

  const dimLabel =
    dimLevel === 'night' ? 'Éco 35%' : dimLevel === 'eco' ? 'Éco 60%' : '100%';

  return (
    <section
      role="button"
      tabIndex={0}
      aria-label={isRunning ? 'Mettre le chrono en pause' : 'Démarrer le chrono'}
      onClick={onToggleRun}
      onKeyDown={handleTileKeyDown}
      className={`relative flex flex-col justify-between rounded-3xl border p-5 sm:p-6 landscape:p-3 landscape:sm:p-3 cursor-pointer select-none transition-colors duration-200 active:scale-[0.995] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
        isExpandedTimer ? 'flex-1 min-h-[72dvh] landscape:min-h-0' : 'landscape:flex-1 landscape:min-h-0'
      } ${theme.bg} ${theme.border}`}
    >
      {/* Top phase bar + block format + quick Dim / Fullscreen buttons */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {isRunning ? (
            <Pause className={`w-4 h-4 shrink-0 ${theme.badgeBg}`} />
          ) : (
            <Play className={`w-4 h-4 shrink-0 ${theme.badgeBg}`} />
          )}
          <span className={`text-xs sm:text-sm font-bold tracking-wide truncate ${theme.badgeBg}`}>
            {theme.label}
          </span>
        </div>

        <div
          className="flex items-center gap-1.5 shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="hidden sm:inline font-mono-tabular text-xs font-semibold text-zinc-400 whitespace-nowrap mr-1">
            {block.timerType}
            {block.rpeTarget ? ` · ${block.rpeTarget}` : ''}
          </span>

          <button
            type="button"
            aria-label="Régler la luminosité d’économie batterie"
            title="Luminosité Éco OLED"
            onClick={onCycleDimLevel}
            className={`min-h-[44px] px-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
              isOledDim
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : 'bg-white/8 text-zinc-300 hover:bg-white/15'
            }`}
          >
            <SunDim className="w-4 h-4 shrink-0" />
            <span className="font-mono-tabular">{dimLabel}</span>
          </button>

          <button
            type="button"
            aria-label={
              isExpandedTimer
                ? 'Réduire le minuteur plein écran'
                : 'Afficher le minuteur en plein écran'
            }
            title={isExpandedTimer ? 'Vue duo' : 'Minuteur plein écran'}
            onClick={onToggleExpandTimer}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/8 hover:bg-white/15 text-zinc-200 inline-flex items-center justify-center transition-colors"
          >
            {isExpandedTimer ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Giant Timer Display */}
      <div className="my-4 sm:my-6 landscape:my-1 flex flex-col items-center justify-center text-center min-h-0">
        <div
          className="font-mono-tabular font-extrabold tracking-tight leading-none text-white"
          style={{
            fontSize: isExpandedTimer
              ? 'clamp(4.5rem, min(24vw, 34vh), 11rem)'
              : 'clamp(3.4rem, min(16vw, 28vh), 7.25rem)',
          }}
        >
          {formatClock(displaySeconds)}
        </div>

        {/* Sub-metrics row */}
        <div className="mt-3 landscape:mt-1.5 flex items-center justify-center gap-5 landscape:gap-3 text-sm sm:text-base landscape:text-sm font-medium text-zinc-300">
          {block.timerType === 'EMOM' && (
            <>
              <span className="font-mono-tabular">
                Tour <strong className="text-white">{currentRound}</strong> / {totalRounds}
              </span>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span className="font-mono-tabular">
                Reste {formatClock(totalRemainingSeconds)}
              </span>
            </>
          )}
          {block.timerType === 'TABATA' && (
            <>
              <span className="font-mono-tabular">
                Série <strong className="text-white">{currentRound}</strong> / {totalRounds}
              </span>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span className="font-mono-tabular">
                {block.workSeconds}s / {block.restSeconds}s
              </span>
            </>
          )}
          {block.timerType === 'AMRAP' && (
            <>
              <span className="font-mono-tabular">
                Tours validés : <strong className="text-white text-lg">{amrapRounds}</strong>
              </span>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span className="font-mono-tabular">
                Cible {formatClock(block.durationSeconds)}
              </span>
            </>
          )}
          {block.timerType === 'FREE' && (
            <>
              <span className="font-mono-tabular">
                Tours : <strong className="text-white text-lg">{amrapRounds}</strong>
              </span>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span>Chrono libre</span>
            </>
          )}
        </div>
      </div>

      {/* Progress bar + Secondary tactile buttons */}
      <div className="space-y-3 landscape:space-y-1.5">
        <div className="h-2 w-full overflow-hidden rounded-full bg-black/35">
          <div
            className={`h-full transition-all duration-200 ${theme.bar}`}
            style={{ width: `${Math.min(100, Math.max(0, progressRatio * 100))}%` }}
          />
        </div>

        <div
          className="flex items-center justify-between gap-2 pt-1 landscape:pt-0"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onReset}
            disabled={!hasStarted && amrapRounds === 0}
            className="min-h-[44px] landscape:min-h-[38px] px-4 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-35 disabled:pointer-events-none text-zinc-100 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            Réinitialiser
          </button>

          {(block.timerType === 'AMRAP' || block.timerType === 'FREE') ? (
            <button
              type="button"
              onClick={onIncrementRound}
              className="min-h-[44px] landscape:min-h-[38px] px-5 rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              +1 Tour ({amrapRounds})
            </button>
          ) : (
            <button
              type="button"
              onClick={onSkipInterval}
              disabled={!hasStarted || phase === 'done'}
              className="min-h-[44px] landscape:min-h-[38px] px-4 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-35 disabled:pointer-events-none text-zinc-100 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <SkipForward className="w-4 h-4" />
              Suivant
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
