import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { Equipment, Exercise, WorkoutBlock } from '../types/workout';
import { formatClock } from '../utils/storage';
import { EquipmentBadge } from './EquipmentBadge';

interface ActiveBlockTileProps {
  block: WorkoutBlock;
  blockIndex: number;
  totalBlocks: number;
  allBlocks: WorkoutBlock[];
  exercisesMap: Map<string, Exercise>;
  equipmentMap: Map<string, Equipment>;
  isFocusMode: boolean;
  isTimerRunning: boolean;
  hasStarted: boolean;
  currentRound: number;
  onSelectBlock: (index: number) => void;
  onToggleVariant: (blockId: string, itemId: string) => void;
}

export const ActiveBlockTile: React.FC<ActiveBlockTileProps> = ({
  block,
  blockIndex,
  totalBlocks,
  allBlocks,
  exercisesMap,
  equipmentMap,
  isFocusMode,
  isTimerRunning,
  hasStarted,
  currentRound,
  onSelectBlock,
  onToggleVariant,
}) => {
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [activePoolId, setActivePoolId] = useState<string | null>(null);
  const prevRoundRef = useRef(currentRound);

  // Reset per-round checkmarks when user validates a round (AMRAP/FREE).
  useEffect(() => {
    if ((block.timerType === 'AMRAP' || block.timerType === 'FREE') && currentRound > prevRoundRef.current) {
      setCheckedItems({});
      setActivePoolId(null);
    }
    prevRoundRef.current = currentRound;
  }, [currentRound, block.timerType]);

  // Reset local UI state when switching block.
  useEffect(() => {
    setCheckedItems({});
    setActivePoolId(null);
    prevRoundRef.current = currentRound;
  }, [block.id]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (isFocusMode) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (isFocusMode || touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;

    // Horizontal swipe threshold (60px) and predominantly horizontal
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0 && blockIndex < totalBlocks - 1) {
        onSelectBlock(blockIndex + 1);
      } else if (dx > 0 && blockIndex > 0) {
        onSelectBlock(blockIndex - 1);
      }
    }
  };

  const toggleChecked = (itemId: string) => {
    setCheckedItems((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  return (
    <section
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="flex flex-col justify-between rounded-3xl border border-white/10 bg-[#14181F] p-5 sm:p-7 landscape:p-3 landscape:sm:p-4 min-h-0 overflow-hidden"
    >
      {/* Top Block Header + Switcher */}
      <div className="shrink-0">
        <div className="flex items-start justify-between gap-4 landscape:gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-zinc-400">
              <span>{block.moment}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{formatClock(block.durationSeconds)}</span>
              {block.rpeTarget && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-zinc-300">{block.rpeTarget}</span>
                </>
              )}
            </div>
            <h2 className={`font-display mt-1 landscape:mt-0.5 text-2xl sm:text-3xl landscape:text-xl font-bold tracking-tight text-white truncate ${isFocusMode ? 'landscape:text-lg' : ''}`}>
              {block.title}
            </h2>
          </div>

          {/* Discreet block switcher when NOT in active Focus Mode */}
          {!isFocusMode && totalBlocks > 1 && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                aria-label="Bloc précédent"
                disabled={blockIndex === 0}
                onClick={() => onSelectBlock(blockIndex - 1)}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-25 disabled:pointer-events-none flex items-center justify-center text-zinc-200 transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Bloc suivant"
                disabled={blockIndex === totalBlocks - 1}
                onClick={() => onSelectBlock(blockIndex + 1)}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-25 disabled:pointer-events-none flex items-center justify-center text-zinc-200 transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>

        {/* Segmented block selector tabs (hidden during Focus Mode!) */}
        {!isFocusMode && totalBlocks > 1 && (
          <div
            role="tablist"
            aria-label="Blocs de la séance"
            className={`mt-4 landscape:mt-2 flex items-center gap-1.5 overflow-x-auto pb-1 shrink-0 ${isFocusMode ? 'landscape:hidden' : ''}`}
          >
            {allBlocks.map((b, idx) => {
              const active = idx === blockIndex;
              return (
                <button
                  key={b.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectBlock(idx)}
                  className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-zinc-100 text-zinc-950'
                      : 'bg-white/5 text-zinc-400 hover:text-zinc-100 hover:bg-white/10'
                  }`}
                >
                  {b.code ? `${b.code} · ` : ''}
                  {b.moment === 'Séance' ? b.timerType : b.moment}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Exercise Content Area */}
      <div className="mt-5 landscape:mt-2 flex-1 flex flex-col justify-start min-h-0 overflow-y-auto pr-1">
        {block.items.length === 0 ? (
          <div className="py-10 text-center text-zinc-400 text-sm">
            Aucun exercice dans ce bloc. Ouvrez l’Atelier pour ajouter des exercices.
          </div>
        ) : block.displayMode === 'sequence' ? (
          /* SEQUENCE MODE: Clean XXL list separated by hairlines */
          <ul className="divide-y divide-white/8">
            {block.items.map((item, idx) => {
              const ex = exercisesMap.get(item.exerciseId);
              if (!ex) return null;
              const eqList = ex.equipmentIds
                .map((id) => equipmentMap.get(id))
                .filter((e): e is Equipment => Boolean(e));
              const hasAlt = Boolean(ex.alternative && ex.alternative.trim().length > 0);
              const primaryLabel = ex.name;
              const altLabel = ex.alternative || '';
              const isAltActive = hasAlt && item.activeVariant === 'alternative';
              const isChecked = Boolean(checkedItems[item.id]);
              const isCurrent = hasStarted && block.items.length > 0 && (currentRound - 1) % block.items.length === idx;
              const isUpcoming = hasStarted && !isCurrent && isTimerRunning;

              return (
                <li
                  key={item.id}
                  className={`py-3.5 sm:py-4 landscape:py-2 px-2 -mx-2 rounded-xl flex items-center justify-between gap-3 transition-all ${
                    isCurrent
                      ? 'bg-emerald-500/15 ring-1 ring-emerald-400/50 opacity-100'
                      : isChecked
                        ? 'opacity-40'
                        : isUpcoming
                          ? 'opacity-55'
                          : 'opacity-100'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <button
                      type="button"
                      aria-label={`Valider ${primaryLabel}`}
                      onClick={() => toggleChecked(item.id)}
                      className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center font-mono-tabular text-sm font-bold shrink-0 transition-colors ${
                        isChecked
                          ? 'bg-emerald-500 text-zinc-950'
                          : 'bg-white/6 text-zinc-300 hover:bg-white/12'
                      }`}
                    >
                      {isChecked ? <Check className="w-5 h-5" /> : idx + 1}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`font-display text-xl sm:text-2xl lg:text-[26px] landscape:text-lg font-bold tracking-tight leading-tight ${isCurrent ? 'text-emerald-200' : 'text-white'}`}>
                          {isAltActive ? altLabel : primaryLabel}
                        </span>
                        {isCurrent && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-400/20 text-emerald-300 text-[10px] font-bold tracking-wide uppercase shrink-0">
                            En cours
                          </span>
                        )}
                        {eqList.map((eq) => (
                          <EquipmentBadge key={eq.id} equipment={eq} size="md" />
                        ))}
                      </div>

                      {hasAlt && (
                        <button
                          type="button"
                          onClick={() => onToggleVariant(block.id, item.id)}
                          className="mt-0.5 inline-flex items-center gap-1.5 text-xs sm:text-sm text-zinc-400 hover:text-zinc-200 transition-colors py-1"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Variante : {isAltActive ? primaryLabel : altLabel}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* XXL Prescription */}
                  {item.prescription && (
                    <div className="font-mono-tabular text-xl sm:text-2xl lg:text-3xl landscape:text-xl font-extrabold text-emerald-400 whitespace-nowrap shrink-0 pl-2">
                      {item.prescription}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          /* POOL / PIOCHE MODE: Column Bento Cards for AMRAP */
          <div className="grid grid-cols-2 lg:grid-cols-3 landscape:grid-cols-3 gap-3 sm:gap-3.5 landscape:gap-2">
            {(() => {
              const firstUndoneIdx = block.items.findIndex((it) => !checkedItems[it.id]);
              return block.items.map((item, idx) => {
              const ex = exercisesMap.get(item.exerciseId);
              if (!ex) return null;
              const eqList = ex.equipmentIds
                .map((id) => equipmentMap.get(id))
                .filter((e): e is Equipment => Boolean(e));
              const hasAlt = Boolean(ex.alternative && ex.alternative.trim().length > 0);
              const isAltActive = hasAlt && item.activeVariant === 'alternative';
              const isDonePool = Boolean(checkedItems[item.id]);
              const isCurrentPool = hasStarted && !isDonePool && idx === firstUndoneIdx;
              const isHighlighted = activePoolId === item.id || isCurrentPool;

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    toggleChecked(item.id);
                    setActivePoolId(item.id);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleChecked(item.id);
                      setActivePoolId(item.id);
                    }
                  }}
                  className={`rounded-2xl border p-3.5 sm:p-4 landscape:p-2.5 flex flex-col justify-between gap-3 landscape:gap-1.5 cursor-pointer transition-all select-none min-h-[104px] landscape:min-h-[84px] ${
                    isCurrentPool
                      ? 'bg-emerald-950/70 border-emerald-400/80 ring-1 ring-emerald-400/40'
                      : isDonePool
                        ? 'bg-emerald-950/25 border-emerald-500/25 opacity-60'
                        : activePoolId === item.id
                          ? 'bg-emerald-950/60 border-emerald-400/70'
                          : 'bg-[#1B2029] border-white/8 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono-tabular text-base sm:text-lg font-extrabold text-emerald-400 whitespace-nowrap">
                      {item.prescription || '★'}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {eqList.map((eq) => (
                        <EquipmentBadge key={eq.id} equipment={eq} size="sm" />
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
                      {isAltActive ? ex.alternative : ex.name}
                    </div>
                    {hasAlt && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleVariant(block.id, item.id);
                        }}
                        className="mt-1 inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-200 py-0.5"
                      >
                        <ArrowLeftRight className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          {isAltActive ? ex.name : ex.alternative}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            });
            })()}
          </div>
        )}
      </div>

      {/* Subtle footer hint when idle */}
      {!isFocusMode && totalBlocks > 1 && (
        <div className="mt-4 landscape:mt-1 pt-3 landscape:pt-1 border-t border-white/6 flex items-center justify-between text-xs text-zinc-500 shrink-0 landscape:hidden sm:landscape:flex">
          <span>
            {block.displayMode === 'pool'
              ? 'Mode Pioche · Touchez un exercice pour le repérer'
              : 'Séquence · Touchez le numéro pour cocher'}
          </span>
          <span className="hidden sm:inline">Glisser ou flèches pour changer de bloc</span>
          <span className="sm:hidden">Glisser ↔ pour changer</span>
        </div>
      )}
    </section>
  );
};
