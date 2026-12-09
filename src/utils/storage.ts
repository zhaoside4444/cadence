import { DEFAULT_APP_DATA } from '../data/defaultProgram';
import { AppStateData, EquipmentColor } from '../types/workout';

const STORAGE_KEY = 'cadence_workout_state_v2';
const SCHEMA_VERSION = 2;

type StoredPayload = AppStateData & { schemaVersion?: number };

function isValidAppData(value: unknown): value is AppStateData {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<AppStateData>;
  return (
    Array.isArray(v.equipment) &&
    Array.isArray(v.exercises) &&
    Array.isArray(v.programs) &&
    v.programs.length > 0
  );
}

function normalizeAppData(data: AppStateData): AppStateData {
  const activeProgramId =
    data.activeProgramId && data.programs.some((p) => p.id === data.activeProgramId)
      ? data.activeProgramId
      : data.programs[0].id;
  return {
    equipment: data.equipment,
    exercises: data.exercises,
    programs: data.programs,
    activeProgramId,
  };
}

export function loadAppData(): AppStateData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APP_DATA;
    const parsed = JSON.parse(raw) as Partial<StoredPayload>;
    if (!isValidAppData(parsed)) return DEFAULT_APP_DATA;
    // schemaVersion reserved for future migrations
    return normalizeAppData(parsed);
  } catch {
    return DEFAULT_APP_DATA;
  }
}

export function saveAppData(data: AppStateData): void {
  try {
    const payload: StoredPayload = { ...normalizeAppData(data), schemaVersion: SCHEMA_VERSION };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetAppData(): AppStateData {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return DEFAULT_APP_DATA;
}

export function exportAppData(data: AppStateData): string {
  const payload = {
    app: 'cadence',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: normalizeAppData(data),
  };
  return JSON.stringify(payload, null, 2);
}

export function parseImportedAppData(raw: string): AppStateData {
  const parsed = JSON.parse(raw) as unknown;
  if (isValidAppData(parsed)) return normalizeAppData(parsed);
  if (parsed && typeof parsed === 'object') {
    const wrapped = parsed as { data?: unknown };
    if (isValidAppData(wrapped.data)) return normalizeAppData(wrapped.data);
  }
  throw new Error('INVALID_BACKUP');
}

export function getEquipmentBadgeClasses(color: EquipmentColor): string {
  switch (color) {
    case 'amber':
      return 'bg-amber-400 text-zinc-950';
    case 'cyan':
      return 'bg-cyan-400 text-zinc-950';
    case 'rose':
      return 'bg-rose-400 text-zinc-950';
    case 'violet':
      return 'bg-violet-400 text-zinc-950';
    case 'emerald':
      return 'bg-emerald-400 text-zinc-950';
  }
}

export function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
