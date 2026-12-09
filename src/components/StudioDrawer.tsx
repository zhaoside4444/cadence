import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Dumbbell,
  Layers,
  ListChecks,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AppStateData,
  BlockDisplayMode,
  BlockMoment,
  BlockTimerType,
  Equipment,
  EquipmentColor,
  Exercise,
  MeasureType,
  WorkoutBlock,
  WorkoutProgram,
} from '../types/workout';
import { createId } from '../utils/storage';
import { EquipmentBadge } from './EquipmentBadge';
import { PWAInstallButton } from './PWAInstallButton';

interface StudioDrawerProps {
  isOpen: boolean;
  data: AppStateData;
  activeProgram: WorkoutProgram;
  onClose: () => void;
  onUpdateData: (updater: (prev: AppStateData) => AppStateData) => void;
  onResetToDefault: () => void;
  onExportData: () => void;
  onImportData: (file: File) => void;
  onJumpToBlock: (index: number) => void;
}

type StudioTab = 'blocks' | 'exercises' | 'equipment';

const COLOR_OPTIONS: { value: EquipmentColor; label: string; dot: string }[] = [
  { value: 'amber', label: 'Ambre', dot: 'bg-amber-400' },
  { value: 'cyan', label: 'Cyan', dot: 'bg-cyan-400' },
  { value: 'rose', label: 'Corail', dot: 'bg-rose-400' },
  { value: 'violet', label: 'Violet', dot: 'bg-violet-400' },
  { value: 'emerald', label: 'Émeraude', dot: 'bg-emerald-400' },
];

export const StudioDrawer: React.FC<StudioDrawerProps> = ({
  isOpen,
  data,
  activeProgram,
  onClose,
  onUpdateData,
  onResetToDefault,
  onExportData,
  onImportData,
  onJumpToBlock,
}) => {
  const [tab, setTab] = useState<StudioTab>('blocks');
  const [editingBlockId, setEditingBlockId] = useState<string | null>(
    activeProgram.blocks[0]?.id ?? null
  );
  const [addingExerciseToBlock, setAddingExerciseToBlock] = useState<string | null>(null);

  // New Equipment form
  const [eqBadge, setEqBadge] = useState('');
  const [eqName, setEqName] = useState('');
  const [eqLoad, setEqLoad] = useState('');
  const [eqColor, setEqColor] = useState<EquipmentColor>('emerald');

  // New Exercise form
  const [exName, setExName] = useState('');
  const [exAlt, setExAlt] = useState('');
  const [exMeasure, setExMeasure] = useState<MeasureType>('reps');
  const [exPresc, setExPresc] = useState('x12');
  const [exEqIds, setExEqIds] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const equipmentMap = new Map(data.equipment.map((e) => [e.id, e]));
  const exercisesMap = new Map(data.exercises.map((e) => [e.id, e]));

  const updateProgram = (updater: (prog: WorkoutProgram) => WorkoutProgram) => {
    onUpdateData((prev) => ({
      ...prev,
      programs: prev.programs.map((p) => (p.id === activeProgram.id ? updater(p) : p)),
    }));
  };

  const handleCreateProgram = () => {
    const newProg: WorkoutProgram = {
      id: createId('prog'),
      name: `Séance ${data.programs.length + 1}`,
      blocks: [
        {
          id: createId('blk'),
          code: 'A',
          title: 'Bloc A · Principal',
          moment: 'Séance',
          timerType: 'EMOM',
          durationSeconds: 10 * 60,
          intervalSeconds: 60,
          workSeconds: 30,
          restSeconds: 30,
          rpeTarget: 'RPE 7-8',
          displayMode: 'sequence',
          items: [],
        },
      ],
    };
    onUpdateData((prev) => ({
      ...prev,
      programs: [...prev.programs, newProg],
      activeProgramId: newProg.id,
    }));
    setEditingBlockId(newProg.blocks[0].id);
    onJumpToBlock(0);
  };

  const handleDeleteProgram = () => {
    if (data.programs.length <= 1) return;
    const remaining = data.programs.filter((p) => p.id !== activeProgram.id);
    onUpdateData((prev) => ({
      ...prev,
      programs: remaining,
      activeProgramId: remaining[0].id,
    }));
    setEditingBlockId(remaining[0].blocks[0]?.id ?? null);
    onJumpToBlock(0);
  };

  const handleAddBlock = () => {
    const code = String.fromCharCode(65 + activeProgram.blocks.length);
    const newBlock: WorkoutBlock = {
      id: createId('blk'),
      code,
      title: `Bloc ${code}`,
      moment: 'Séance',
      timerType: 'AMRAP',
      durationSeconds: 12 * 60,
      intervalSeconds: 60,
      workSeconds: 20,
      restSeconds: 40,
      rpeTarget: 'RPE 7-9',
      displayMode: 'pool',
      items: [],
    };
    updateProgram((prog) => ({
      ...prog,
      blocks: [...prog.blocks, newBlock],
    }));
    setEditingBlockId(newBlock.id);
  };

  const handleUpdateBlock = (blockId: string, patch: Partial<WorkoutBlock>) => {
    updateProgram((prog) => ({
      ...prog,
      blocks: prog.blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
    }));
  };

  const handleDeleteBlock = (blockId: string) => {
    if (activeProgram.blocks.length <= 1) return;
    updateProgram((prog) => ({
      ...prog,
      blocks: prog.blocks.filter((b) => b.id !== blockId),
    }));
    onJumpToBlock(0);
  };

  const handleMoveBlock = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= activeProgram.blocks.length) return;
    updateProgram((prog) => {
      const next = [...prog.blocks];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prog, blocks: next };
    });
  };

  const handleAddExerciseToBlock = (blockId: string, exercise: Exercise) => {
    updateProgram((prog) => ({
      ...prog,
      blocks: prog.blocks.map((b) =>
        b.id === blockId
          ? {
              ...b,
              items: [
                ...b.items,
                {
                  id: createId('item'),
                  exerciseId: exercise.id,
                  prescription: exercise.defaultPrescription || 'x10',
                  activeVariant: 'primary',
                },
              ],
            }
          : b
      ),
    }));
    setAddingExerciseToBlock(null);
  };

  const handleUpdateBlockItemPrescription = (
    blockId: string,
    itemId: string,
    prescription: string
  ) => {
    updateProgram((prog) => ({
      ...prog,
      blocks: prog.blocks.map((b) =>
        b.id === blockId
          ? {
              ...b,
              items: b.items.map((it) => (it.id === itemId ? { ...it, prescription } : it)),
            }
          : b
      ),
    }));
  };

  const handleMoveBlockItem = (blockId: string, itemIdx: number, dir: -1 | 1) => {
    updateProgram((prog) => ({
      ...prog,
      blocks: prog.blocks.map((b) => {
        if (b.id !== blockId) return b;
        const target = itemIdx + dir;
        if (target < 0 || target >= b.items.length) return b;
        const next = [...b.items];
        const [moved] = next.splice(itemIdx, 1);
        next.splice(target, 0, moved);
        return { ...b, items: next };
      }),
    }));
  };

  const handleRemoveBlockItem = (blockId: string, itemId: string) => {
    updateProgram((prog) => ({
      ...prog,
      blocks: prog.blocks.map((b) =>
        b.id === blockId ? { ...b, items: b.items.filter((it) => it.id !== itemId) } : b
      ),
    }));
  };

  const handleAddEquipment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eqName.trim()) return;
    const badge = eqBadge.trim() || String(data.equipment.length + 1);
    const newEq: Equipment = {
      id: createId('eq'),
      badge,
      name: eqName.trim(),
      load: eqLoad.trim(),
      color: eqColor,
    };
    onUpdateData((prev) => ({ ...prev, equipment: [...prev.equipment, newEq] }));
    setEqBadge('');
    setEqName('');
    setEqLoad('');
  };

  const handleDeleteEquipment = (id: string) => {
    onUpdateData((prev) => ({
      ...prev,
      equipment: prev.equipment.filter((e) => e.id !== id),
      exercises: prev.exercises.map((ex) => ({
        ...ex,
        equipmentIds: ex.equipmentIds.filter((eid) => eid !== id),
      })),
    }));
  };

  const handleAddExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exName.trim()) return;
    const newEx: Exercise = {
      id: createId('ex'),
      name: exName.trim(),
      alternative: exAlt.trim() || undefined,
      measureType: exMeasure,
      defaultPrescription: exPresc.trim() || 'x10',
      equipmentIds: exEqIds,
    };
    onUpdateData((prev) => ({ ...prev, exercises: [newEx, ...prev.exercises] }));
    setExName('');
    setExAlt('');
    setExPresc('x12');
    setExEqIds([]);
  };

  const handleDeleteExercise = (id: string) => {
    onUpdateData((prev) => ({
      ...prev,
      exercises: prev.exercises.filter((ex) => ex.id !== id),
      programs: prev.programs.map((p) => ({
        ...p,
        blocks: p.blocks.map((b) => ({
          ...b,
          items: b.items.filter((it) => it.exerciseId !== id),
        })),
      })),
    }));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Atelier de création de séance"
      className="fixed inset-0 z-50 flex flex-col bg-[#0B0D10]"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
      }}
    >
      {/* Top Studio Header */}
      <header className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3 border-b border-white/10 bg-[#14181F] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <h2 className="font-display text-lg sm:text-xl font-bold text-white truncate">
            Atelier &amp; Bibliothèque
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportData(file);
              e.currentTarget.value = '';
            }}
          />
          <button
            type="button"
            onClick={onExportData}
            title="Exporter une sauvegarde JSON"
            className="min-h-[44px] px-3 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Exporter</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Importer une sauvegarde JSON"
            className="min-h-[44px] px-3 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            <span className="hidden sm:inline">Importer</span>
          </button>
          <button
            type="button"
            onClick={onResetToDefault}
            title="Restaurer la séance Tableau Blanc"
            className="min-h-[44px] px-3 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="hidden sm:inline">Exemple tableau</span>
          </button>
          <button
            type="button"
            aria-label="Fermer l'Atelier"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 font-bold inline-flex items-center justify-center px-3 gap-1.5"
          >
            <X className="w-5 h-5" />
            <span className="hidden sm:inline text-sm">Fermer</span>
          </button>
        </div>
      </header>

      {/* Studio Navigation Tabs */}
      <div className="px-4 sm:px-6 pt-3 pb-2 border-b border-white/8 bg-[#0B0D10] shrink-0">
        <div className="max-w-5xl mx-auto grid grid-cols-3 gap-2 p-1 rounded-2xl bg-[#14181F] border border-white/8">
          <button
            type="button"
            onClick={() => setTab('blocks')}
            className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              tab === 'blocks' ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Layers className="w-4 h-4 shrink-0" />
            <span>Séance &amp; Blocs</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('exercises')}
            className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              tab === 'exercises' ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <ListChecks className="w-4 h-4 shrink-0" />
            <span>Exercices ({data.exercises.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('equipment')}
            className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              tab === 'equipment' ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Dumbbell className="w-4 h-4 shrink-0" />
            <span>Matériel ({data.equipment.length})</span>
          </button>
        </div>
      </div>

      {/* Scrollable Studio Body */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5">
        <div className="max-w-5xl mx-auto space-y-6 pb-12">
          {/* TAB 1: SÉANCE & BLOCS */}
          {tab === 'blocks' && (
            <>
              {/* Program selector + rename */}
              <div className="rounded-2xl border border-white/10 bg-[#14181F] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    {data.programs.map((prog) => (
                      <button
                        key={prog.id}
                        type="button"
                        onClick={() => {
                          onUpdateData((prev) => ({ ...prev, activeProgramId: prog.id }));
                          setEditingBlockId(prog.blocks[0]?.id ?? null);
                          onJumpToBlock(0);
                        }}
                        className={`min-h-[40px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                          prog.id === activeProgram.id
                            ? 'bg-emerald-500 text-zinc-950'
                            : 'bg-white/6 text-zinc-300 hover:bg-white/12'
                        }`}
                      >
                        {prog.name}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={handleCreateProgram}
                      className="min-h-[40px] px-3 rounded-xl border border-dashed border-white/20 text-zinc-300 hover:text-white hover:border-white/40 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      Nouvelle séance
                    </button>
                  </div>

                  {data.programs.length > 1 && (
                    <button
                      type="button"
                      onClick={handleDeleteProgram}
                      className="min-h-[40px] px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Trash2 className="w-4 h-4" />
                      Supprimer séance
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Nom de la séance</label>
                  <input
                    type="text"
                    value={activeProgram.name}
                    onChange={(e) =>
                      updateProgram((prog) => ({ ...prog, name: e.target.value }))
                    }
                    className="w-full min-h-[44px] rounded-xl bg-[#0B0D10] border border-white/10 px-3.5 text-sm text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              {/* Blocks List */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold text-white">
                    Blocs d’entraînement ({activeProgram.blocks.length})
                  </h3>
                  <button
                    type="button"
                    onClick={handleAddBlock}
                    className="min-h-[44px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-sm font-bold inline-flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Ajouter un bloc
                  </button>
                </div>

                {activeProgram.blocks.map((block, bIdx) => {
                  const isExpanded = editingBlockId === block.id;
                  return (
                    <div
                      key={block.id}
                      className="rounded-2xl border border-white/10 bg-[#14181F] overflow-hidden"
                    >
                      {/* Block summary header */}
                      <div className="p-4 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingBlockId(isExpanded ? null : block.id)
                          }
                          className="flex-1 text-left min-w-0 py-1"
                        >
                          <div className="font-display text-base sm:text-lg font-bold text-white truncate">
                            {block.title}
                          </div>
                          <div className="text-xs text-zinc-400 mt-0.5 font-mono-tabular">
                            {block.moment} · {block.timerType} ·{' '}
                            {Math.round(block.durationSeconds / 60)} min ·{' '}
                            {block.displayMode === 'pool' ? 'Pioche / Colonnes' : 'Séquence'} ·{' '}
                            {block.items.length} ex.
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label="Monter le bloc"
                            disabled={bIdx === 0}
                            onClick={() => handleMoveBlock(bIdx, -1)}
                            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-25 flex items-center justify-center text-zinc-300"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label="Descendre le bloc"
                            disabled={bIdx === activeProgram.blocks.length - 1}
                            onClick={() => handleMoveBlock(bIdx, 1)}
                            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-25 flex items-center justify-center text-zinc-300"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onJumpToBlock(bIdx);
                              onClose();
                            }}
                            className="min-h-[44px] px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-bold"
                          >
                            Lancer
                          </button>
                        </div>
                      </div>

                      {/* Expanded block editor */}
                      {isExpanded && (
                        <div className="border-t border-white/8 p-4 sm:p-5 space-y-5 bg-[#0F1218]">
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                            <div>
                              <label className="block text-xs text-zinc-400 mb-1">Titre du bloc</label>
                              <input
                                type="text"
                                value={block.title}
                                onChange={(e) =>
                                  handleUpdateBlock(block.id, { title: e.target.value })
                                }
                                className="w-full min-h-[44px] rounded-xl bg-[#14181F] border border-white/10 px-3 text-sm text-white"
                              />
                            </div>
                            <div>
                              <label className="block text-xs text-zinc-400 mb-1">Code court</label>
                              <input
                                type="text"
                                maxLength={6}
                                value={block.code}
                                onChange={(e) =>
                                  handleUpdateBlock(block.id, { code: e.target.value })
                                }
                                className="w-full min-h-[44px] rounded-xl bg-[#14181F] border border-white/10 px-3 text-sm text-white font-mono-tabular"
                              />
                            </div>
                            <div>
                              <label className="block text-xs text-zinc-400 mb-1">Moment</label>
                              <select
                                value={block.moment}
                                onChange={(e) =>
                                  handleUpdateBlock(block.id, {
                                    moment: e.target.value as BlockMoment,
                                  })
                                }
                                className="w-full min-h-[44px] rounded-xl bg-[#14181F] border border-white/10 px-3 text-sm text-white"
                              >
                                <option value="Matin">Matin</option>
                                <option value="Soir">Soir</option>
                                <option value="Séance">Séance</option>
                                <option value="Libre">Libre</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs text-zinc-400 mb-1">Intensité (RPE)</label>
                              <input
                                type="text"
                                placeholder="ex: RPE 7-9"
                                value={block.rpeTarget}
                                onChange={(e) =>
                                  handleUpdateBlock(block.id, { rpeTarget: e.target.value })
                                }
                                className="w-full min-h-[44px] rounded-xl bg-[#14181F] border border-white/10 px-3 text-sm text-white"
                              />
                            </div>
                          </div>

                          {/* Timer & Display settings */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div>
                              <label className="block text-xs text-zinc-400 mb-1">Type de chrono</label>
                              <select
                                value={block.timerType}
                                onChange={(e) =>
                                  handleUpdateBlock(block.id, {
                                    timerType: e.target.value as BlockTimerType,
                                  })
                                }
                                className="w-full min-h-[44px] rounded-xl bg-[#14181F] border border-white/10 px-3 text-sm text-white"
                              >
                                <option value="EMOM">EMOM</option>
                                <option value="AMRAP">AMRAP</option>
                                <option value="TABATA">Tabata / Fractionné</option>
                                <option value="FREE">Libre</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-xs text-zinc-400 mb-1">Durée (min)</label>
                              <input
                                type="number"
                                min={1}
                                max={120}
                                value={Math.max(1, Math.round(block.durationSeconds / 60))}
                                onChange={(e) =>
                                  handleUpdateBlock(block.id, {
                                    durationSeconds: Math.max(1, Number(e.target.value) || 1) * 60,
                                  })
                                }
                                className="w-full min-h-[44px] rounded-xl bg-[#14181F] border border-white/10 px-3 text-sm text-white font-mono-tabular"
                              />
                            </div>

                            {block.timerType === 'EMOM' && (
                              <div>
                                <label className="block text-xs text-zinc-400 mb-1">Intervalle (sec)</label>
                                <input
                                  type="number"
                                  min={10}
                                  max={300}
                                  step={5}
                                  value={block.intervalSeconds}
                                  onChange={(e) =>
                                    handleUpdateBlock(block.id, {
                                      intervalSeconds: Math.max(10, Number(e.target.value) || 60),
                                    })
                                  }
                                  className="w-full min-h-[44px] rounded-xl bg-[#14181F] border border-white/10 px-3 text-sm text-white font-mono-tabular"
                                />
                              </div>
                            )}

                            {block.timerType === 'TABATA' && (
                              <>
                                <div>
                                  <label className="block text-xs text-zinc-400 mb-1">Effort (sec)</label>
                                  <input
                                    type="number"
                                    min={5}
                                    max={180}
                                    value={block.workSeconds}
                                    onChange={(e) =>
                                      handleUpdateBlock(block.id, {
                                        workSeconds: Math.max(5, Number(e.target.value) || 20),
                                      })
                                    }
                                    className="w-full min-h-[44px] rounded-xl bg-[#14181F] border border-white/10 px-3 text-sm text-white font-mono-tabular"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs text-zinc-400 mb-1">Récup (sec)</label>
                                  <input
                                    type="number"
                                    min={5}
                                    max={180}
                                    value={block.restSeconds}
                                    onChange={(e) =>
                                      handleUpdateBlock(block.id, {
                                        restSeconds: Math.max(5, Number(e.target.value) || 40),
                                      })
                                    }
                                    className="w-full min-h-[44px] rounded-xl bg-[#14181F] border border-white/10 px-3 text-sm text-white font-mono-tabular"
                                  />
                                </div>
                              </>
                            )}

                            <div>
                              <label className="block text-xs text-zinc-400 mb-1">Affichage</label>
                              <select
                                value={block.displayMode}
                                onChange={(e) =>
                                  handleUpdateBlock(block.id, {
                                    displayMode: e.target.value as BlockDisplayMode,
                                  })
                                }
                                className="w-full min-h-[44px] rounded-xl bg-[#14181F] border border-white/10 px-3 text-sm text-white"
                              >
                                <option value="sequence">Séquence fixe</option>
                                <option value="pool">Pioche (Colonnes)</option>
                              </select>
                            </div>
                          </div>

                          {/* Block Exercises */}
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-zinc-300">
                                Exercices du bloc
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setAddingExerciseToBlock(
                                    addingExerciseToBlock === block.id ? null : block.id
                                  )
                                }
                                className="min-h-[40px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                              >
                                <Plus className="w-4 h-4" />
                                Piocher dans la bibliothèque
                              </button>
                            </div>

                            {addingExerciseToBlock === block.id && (
                              <div className="rounded-xl border border-emerald-500/40 bg-[#14181F] p-3 space-y-2">
                                <div className="text-xs text-emerald-300 font-semibold">
                                  Touchez un exercice pour l’ajouter au bloc :
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto">
                                  {data.exercises.map((ex) => (
                                    <button
                                      key={ex.id}
                                      type="button"
                                      onClick={() => handleAddExerciseToBlock(block.id, ex)}
                                      className="min-h-[44px] px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-left flex items-center justify-between gap-2"
                                    >
                                      <span className="text-sm text-white font-medium truncate">
                                        {ex.name}
                                        {ex.alternative ? ` / ${ex.alternative}` : ''}
                                      </span>
                                      <span className="font-mono-tabular text-xs text-emerald-400 shrink-0">
                                        {ex.defaultPrescription}
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            <div className="divide-y divide-white/8">
                              {block.items.map((item, iIdx) => {
                                const ex = exercisesMap.get(item.exerciseId);
                                if (!ex) return null;
                                return (
                                  <div
                                    key={item.id}
                                    className="py-2.5 flex items-center justify-between gap-2"
                                  >
                                    <div className="flex items-center gap-2 min-w-0 flex-1">
                                      <span className="text-sm font-medium text-white truncate">
                                        {ex.name}
                                        {ex.alternative ? ` / ${ex.alternative}` : ''}
                                      </span>
                                      {ex.equipmentIds.map((eid) => {
                                        const eq = equipmentMap.get(eid);
                                        return eq ? (
                                          <EquipmentBadge key={eid} equipment={eq} size="sm" />
                                        ) : null;
                                      })}
                                    </div>

                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <input
                                        type="text"
                                        aria-label="Consigne"
                                        value={item.prescription}
                                        onChange={(e) =>
                                          handleUpdateBlockItemPrescription(
                                            block.id,
                                            item.id,
                                            e.target.value
                                          )
                                        }
                                        className="w-24 min-h-[40px] rounded-lg bg-[#14181F] border border-white/10 px-2.5 text-xs font-mono-tabular text-emerald-300 text-center"
                                      />
                                      <button
                                        type="button"
                                        aria-label="Monter"
                                        disabled={iIdx === 0}
                                        onClick={() => handleMoveBlockItem(block.id, iIdx, -1)}
                                        className="min-h-[40px] min-w-[40px] rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-25 flex items-center justify-center text-zinc-300"
                                      >
                                        <ArrowUp className="w-4 h-4" />
                                      </button>
                                      <button
                                        type="button"
                                        aria-label="Descendre"
                                        disabled={iIdx === block.items.length - 1}
                                        onClick={() => handleMoveBlockItem(block.id, iIdx, 1)}
                                        className="min-h-[40px] min-w-[40px] rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-25 flex items-center justify-center text-zinc-300"
                                      >
                                        <ArrowDown className="w-4 h-4" />
                                      </button>
                                      <button
                                        type="button"
                                        aria-label="Retirer du bloc"
                                        onClick={() => handleRemoveBlockItem(block.id, item.id)}
                                        className="min-h-[40px] min-w-[40px] rounded-lg bg-rose-500/15 hover:bg-rose-500/25 flex items-center justify-center text-rose-300"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {activeProgram.blocks.length > 1 && (
                            <div className="pt-2 flex justify-end">
                              <button
                                type="button"
                                onClick={() => handleDeleteBlock(block.id)}
                                className="min-h-[40px] px-3.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5"
                              >
                                <Trash2 className="w-4 h-4" />
                                Supprimer ce bloc
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* TAB 2: BIBLIOTHÈQUE D'EXERCICES */}
          {tab === 'exercises' && (
            <div className="space-y-6">
              <form
                onSubmit={handleAddExercise}
                className="rounded-2xl border border-white/10 bg-[#14181F] p-4 sm:p-5 space-y-4"
              >
                <h3 className="font-display text-base sm:text-lg font-bold text-white">
                  Nouvel exercice dans la bibliothèque
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Nom principal</label>
                    <input
                      type="text"
                      required
                      placeholder="ex: Monster Walk"
                      value={exName}
                      onChange={(e) => setExName(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl bg-[#0B0D10] border border-white/10 px-3 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">
                      Variante / Alternative (optionnel)
                    </label>
                    <input
                      type="text"
                      placeholder="ex: Gainage étoile"
                      value={exAlt}
                      onChange={(e) => setExAlt(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl bg-[#0B0D10] border border-white/10 px-3 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Type de mesure</label>
                    <select
                      value={exMeasure}
                      onChange={(e) => setExMeasure(e.target.value as MeasureType)}
                      className="w-full min-h-[44px] rounded-xl bg-[#0B0D10] border border-white/10 px-3 text-sm text-white"
                    >
                      <option value="reps">Répétitions</option>
                      <option value="time">Temps sous tension</option>
                      <option value="distance">Distance</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Consigne par défaut</label>
                    <input
                      type="text"
                      placeholder="ex: x12 ou 20/40s"
                      value={exPresc}
                      onChange={(e) => setExPresc(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl bg-[#0B0D10] border border-white/10 px-3 text-sm text-white font-mono-tabular"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs text-zinc-400 mr-1">Matériel associé :</span>
                    {data.equipment.map((eq) => {
                      const selected = exEqIds.includes(eq.id);
                      return (
                        <button
                          key={eq.id}
                          type="button"
                          onClick={() =>
                            setExEqIds((prev) =>
                              selected ? prev.filter((id) => id !== eq.id) : [...prev, eq.id]
                            )
                          }
                          className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
                            selected
                              ? 'border-emerald-400 bg-emerald-500/15 text-white'
                              : 'border-white/10 bg-white/5 text-zinc-400'
                          }`}
                        >
                          <EquipmentBadge equipment={eq} size="sm" />
                          <span>{eq.name}</span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="submit"
                    className="min-h-[44px] px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-sm font-bold inline-flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Ajouter l’exercice
                  </button>
                </div>
              </form>

              <div className="rounded-2xl border border-white/10 bg-[#14181F] divide-y divide-white/8">
                {data.exercises.map((ex) => (
                  <div
                    key={ex.id}
                    className="p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display text-base sm:text-lg font-bold text-white">
                          {ex.name}
                          {ex.alternative ? ` / ${ex.alternative}` : ''}
                        </span>
                        {ex.equipmentIds.map((eid) => {
                          const eq = equipmentMap.get(eid);
                          return eq ? <EquipmentBadge key={eid} equipment={eq} size="sm" /> : null;
                        })}
                      </div>
                      <div className="text-xs text-zinc-400 mt-0.5">
                        {ex.measureType === 'reps'
                          ? 'Répétitions'
                          : ex.measureType === 'time'
                            ? 'Temps sous tension'
                            : 'Distance'}{' '}
                        · Consigne : <span className="font-mono-tabular text-emerald-400">{ex.defaultPrescription}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`Supprimer ${ex.name}`}
                      onClick={() => handleDeleteExercise(ex.id)}
                      className="min-h-[44px] min-w-[44px] rounded-xl bg-rose-500/15 hover:bg-rose-500/25 flex items-center justify-center text-rose-300 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: MATÉRIEL & LÉGENDE */}
          {tab === 'equipment' && (
            <div className="space-y-6">
              <form
                onSubmit={handleAddEquipment}
                className="rounded-2xl border border-white/10 bg-[#14181F] p-4 sm:p-5 space-y-4"
              >
                <h3 className="font-display text-base sm:text-lg font-bold text-white">
                  Ajouter un équipement numéroté
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Badge court (1, 2, KB...)</label>
                    <input
                      type="text"
                      maxLength={3}
                      placeholder={String(data.equipment.length + 1)}
                      value={eqBadge}
                      onChange={(e) => setEqBadge(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl bg-[#0B0D10] border border-white/10 px-3 text-sm text-white font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Nom du matériel</label>
                    <input
                      type="text"
                      required
                      placeholder="ex: Haltères"
                      value={eqName}
                      onChange={(e) => setEqName(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl bg-[#0B0D10] border border-white/10 px-3 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Charge / Résistance</label>
                    <input
                      type="text"
                      placeholder="ex: 2 x 10 kg"
                      value={eqLoad}
                      onChange={(e) => setEqLoad(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl bg-[#0B0D10] border border-white/10 px-3 text-sm text-white font-mono-tabular"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs text-zinc-400 mr-1">Couleur pastille :</span>
                    {COLOR_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setEqColor(opt.value)}
                        className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 ${
                          eqColor === opt.value
                            ? 'border-white bg-white/10 text-white'
                            : 'border-white/10 bg-white/5 text-zinc-400'
                        }`}
                      >
                        <span className={`w-3 h-3 rounded-full ${opt.dot}`} />
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>

                  <button
                    type="submit"
                    className="min-h-[44px] px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-sm font-bold inline-flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Ajouter le matériel
                  </button>
                </div>
              </form>

              <div className="rounded-2xl border border-white/10 bg-[#14181F] divide-y divide-white/8">
                {data.equipment.map((eq) => (
                  <div
                    key={eq.id}
                    className="p-4 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <EquipmentBadge equipment={eq} size="lg" />
                      <div className="min-w-0">
                        <div className="font-display text-base sm:text-lg font-bold text-white truncate">
                          {eq.name}
                        </div>
                        <div className="text-xs text-zinc-400 font-mono-tabular">
                          {eq.load || 'Poids libre'}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-label={`Supprimer ${eq.name}`}
                      onClick={() => handleDeleteEquipment(eq.id)}
                      className="min-h-[44px] min-w-[44px] rounded-xl bg-rose-500/15 hover:bg-rose-500/25 flex items-center justify-center text-rose-300 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
