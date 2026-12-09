export type EquipmentColor = 'amber' | 'cyan' | 'rose' | 'violet' | 'emerald';

export interface Equipment {
  id: string;
  badge: string;
  name: string;
  load: string;
  color: EquipmentColor;
}

export type MeasureType = 'reps' | 'time' | 'distance';

export interface Exercise {
  id: string;
  name: string;
  alternative?: string;
  equipmentIds: string[];
  measureType: MeasureType;
  defaultPrescription: string;
  notes?: string;
}

export type BlockTimerType = 'EMOM' | 'AMRAP' | 'TABATA' | 'FREE';

export type BlockDisplayMode = 'sequence' | 'pool';

export type BlockMoment = 'Matin' | 'Soir' | 'Séance' | 'Libre';

export interface BlockExerciseEntry {
  id: string;
  exerciseId: string;
  prescription: string;
  activeVariant: 'primary' | 'alternative';
}

export interface WorkoutBlock {
  id: string;
  code: string;
  title: string;
  moment: BlockMoment;
  timerType: BlockTimerType;
  durationSeconds: number;
  intervalSeconds: number;
  workSeconds: number;
  restSeconds: number;
  rpeTarget: string;
  displayMode: BlockDisplayMode;
  items: BlockExerciseEntry[];
}

export interface WorkoutProgram {
  id: string;
  name: string;
  blocks: WorkoutBlock[];
}

export interface AppStateData {
  equipment: Equipment[];
  exercises: Exercise[];
  programs: WorkoutProgram[];
  activeProgramId: string;
}
