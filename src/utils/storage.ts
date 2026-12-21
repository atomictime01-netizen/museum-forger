import { DifficultyLevel, ForgeryHistoryItem } from '../types';

const HISTORY_KEY = 'museum_forger_history_v1';
const DAILY_DONE_KEY = 'museum_forger_daily_done_v1';
const STREAK_KEY = 'museum_forger_streak_v1';
const CLEARED_LEVELS_KEY = 'museum_forger_cleared_levels_v1';

interface DailyCompletionRecord {
  dateKey: string;
  overall: number;
  tier: string;
  appraisalText: string;
}

interface StreakRecord {
  current: number;
  best: number;
  lastDateKey: string;
}

export function loadHistory(): ForgeryHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistoryItem(item: ForgeryHistoryItem): ForgeryHistoryItem[] {
  const existing = loadHistory();
  const next = [item, ...existing].slice(0, 18);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next.slice(0, 6)));
    } catch {
      // ignore
    }
  }
  return next;
}

export function loadClearedLevels(): Record<DifficultyLevel, number> {
  const base: Record<DifficultyLevel, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  try {
    const raw = localStorage.getItem(CLEARED_LEVELS_KEY);
    if (!raw) return base;
    return { ...base, ...(JSON.parse(raw) as Partial<Record<DifficultyLevel, number>>) };
  } catch {
    return base;
  }
}

export function recordLevelCleared(
  level: DifficultyLevel,
  score: number
): Record<DifficultyLevel, number> {
  const current = loadClearedLevels();
  const next = { ...current, [level]: Math.max(current[level] || 0, score) };
  try {
    localStorage.setItem(CLEARED_LEVELS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function getDailyCompletion(dateKey: string): DailyCompletionRecord | null {
  try {
    const raw = localStorage.getItem(DAILY_DONE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, DailyCompletionRecord>;
    return map[dateKey] ?? null;
  } catch {
    return null;
  }
}

export function recordDailyCompletion(record: DailyCompletionRecord): StreakRecord {
  try {
    const raw = localStorage.getItem(DAILY_DONE_KEY);
    const map: Record<string, DailyCompletionRecord> = raw ? JSON.parse(raw) : {};
    map[record.dateKey] = record;
    localStorage.setItem(DAILY_DONE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }

  const streak = loadStreak();
  if (streak.lastDateKey === record.dateKey) {
    return streak;
  }

  const prevDate = new Date(`${record.dateKey}T00:00:00Z`);
  prevDate.setUTCDate(prevDate.getUTCDate() - 1);
  const yesterdayKey = prevDate.toISOString().slice(0, 10);

  const nextCurrent = streak.lastDateKey === yesterdayKey ? streak.current + 1 : 1;
  const updated: StreakRecord = {
    current: nextCurrent,
    best: Math.max(streak.best, nextCurrent),
    lastDateKey: record.dateKey,
  };
  try {
    localStorage.setItem(STREAK_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

export function loadStreak(): StreakRecord {
  try {
    const raw = localStorage.getItem(STREAK_KEY);
    if (!raw) return { current: 0, best: 0, lastDateKey: '' };
    return JSON.parse(raw) as StreakRecord;
  } catch {
    return { current: 0, best: 0, lastDateKey: '' };
  }
}
