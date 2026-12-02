import { APP_DEFAULT_SETTINGS, type AppSettings } from '../config/appDefaults';
import type {
  BookId,
  BookSramData,
  GbcButton,
  MinigameDifficulty,
  SaveSlotData,
} from '../wizarding-rpg-engine/types';

const memoryStore = new Map<string, string>();

export function safeGetItem(key: string): string | null {
  try {
    const val = window.localStorage.getItem(key);
    if (val !== null) return val;
  } catch {
    // Fallback for sandboxed iframe environments
  }
  return memoryStore.get(key) ?? null;
}

export function safeSetItem(key: string, value: string): void {
  memoryStore.set(key, value);
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota / sandbox restrictions
  }
}

export function safeRemoveItem(key: string): void {
  memoryStore.delete(key);
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore sandbox restrictions
  }
}

export const SETTINGS_STORAGE_KEY = 'hp_gbc_settings_v1';
export const CONTROLS_STORAGE_KEY = 'hp_gbc_controls_v1';
export const FEEDBACK_STORAGE_KEY = 'hp_gbc_feedback_v1';

export function getBookSramKey(bookId: BookId): string {
  return `hp_gbc_sram_v1.${bookId}`;
}

export function loadSettings(): AppSettings {
  const raw = safeGetItem(SETTINGS_STORAGE_KEY);
  if (!raw) return { ...APP_DEFAULT_SETTINGS };
  try {
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...APP_DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return { ...APP_DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): void {
  safeSetItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

export function createEmptyBookSram(bookId: BookId): BookSramData {
  return {
    bookId,
    slots: [null, null, null],
    unlockedMinigames: [],
    highScores: {},
  };
}

export function loadBookSram(bookId: BookId): BookSramData {
  const raw = safeGetItem(getBookSramKey(bookId));
  if (!raw) return createEmptyBookSram(bookId);
  try {
    const parsed = JSON.parse(raw) as Partial<BookSramData>;
    const slots: [SaveSlotData | null, SaveSlotData | null, SaveSlotData | null] = [
      parsed.slots?.[0] ?? null,
      parsed.slots?.[1] ?? null,
      parsed.slots?.[2] ?? null,
    ];
    return {
      bookId,
      slots,
      unlockedMinigames: Array.isArray(parsed.unlockedMinigames) ? parsed.unlockedMinigames : [],
      highScores: parsed.highScores && typeof parsed.highScores === 'object' ? parsed.highScores : {},
    };
  } catch {
    return createEmptyBookSram(bookId);
  }
}

export function saveBookSram(bookId: BookId, data: BookSramData): void {
  safeSetItem(getBookSramKey(bookId), JSON.stringify(data));
}

export function writeSaveSlot(bookId: BookId, slotIndex: 0 | 1 | 2, save: SaveSlotData): BookSramData {
  const current = loadBookSram(bookId);
  current.slots[slotIndex] = save;
  for (const mg of save.unlockedMinigames) {
    if (!current.unlockedMinigames.includes(mg)) {
      current.unlockedMinigames.push(mg);
    }
  }
  saveBookSram(bookId, current);
  return current;
}

export function deleteSaveSlot(bookId: BookId, slotIndex: 0 | 1 | 2): BookSramData {
  const current = loadBookSram(bookId);
  current.slots[slotIndex] = null;
  saveBookSram(bookId, current);
  return current;
}

export function recordMinigameHighScore(
  bookId: BookId,
  minigameId: string,
  difficulty: MinigameDifficulty,
  score: number
): { isNewBest: boolean; best: number } {
  const current = loadBookSram(bookId);
  if (!current.unlockedMinigames.includes(minigameId)) {
    current.unlockedMinigames.push(minigameId);
  }
  const prev = current.highScores[minigameId]?.[difficulty] ?? 0;
  const best = Math.max(prev, score);
  current.highScores[minigameId] = {
    ...(current.highScores[minigameId] ?? {}),
    [difficulty]: best,
  };
  saveBookSram(bookId, current);
  return { isNewBest: score > prev, best };
}

/**
 * Cross-Book Carryover: Collects the union/highest counts of Famous Witches & Wizards
 * cards earned across Book 1 SRAM save slots so Book 2 can import them into Folio Magi!
 */
export function getCarryoverCardsFromBook1(): Record<string, number> {
  const b1 = loadBookSram('book_01');
  const merged: Record<string, number> = {};
  for (const slot of b1.slots) {
    if (!slot) continue;
    for (const [cardId, count] of Object.entries(slot.folioMagiCounts)) {
      if (count > 0) {
        merged[cardId] = Math.max(merged[cardId] ?? 0, Math.min(count, 3));
      }
    }
  }
  return merged;
}

export type ControlWidgetId = 'dpad' | 'a' | 'b' | 'start' | 'select';

export interface ControlWidgetPose {
  /** Percentage X (0..100) within handheld lower control deck */
  xPct: number;
  /** Percentage Y (0..100) within handheld lower control deck */
  yPct: number;
  /** Scale multiplier (0.7 .. 1.45) */
  scale: number;
}

export interface CustomControlLayout {
  widgets: Record<ControlWidgetId, ControlWidgetPose>;
  keyBindings: Record<GbcButton, string>;
}

export const DEFAULT_CONTROL_LAYOUT: CustomControlLayout = {
  widgets: {
    dpad: { xPct: 23, yPct: 42, scale: 1.0 },
    b: { xPct: 68, yPct: 48, scale: 1.0 },
    a: { xPct: 84, yPct: 35, scale: 1.0 },
    select: { xPct: 41, yPct: 84, scale: 1.0 },
    start: { xPct: 59, yPct: 84, scale: 1.0 },
  },
  keyBindings: {
    UP: 'ArrowUp',
    DOWN: 'ArrowDown',
    LEFT: 'ArrowLeft',
    RIGHT: 'ArrowRight',
    A: 'KeyZ',
    B: 'KeyX',
    START: 'Enter',
    SELECT: 'ShiftRight',
  },
};

export function loadControlLayout(): CustomControlLayout {
  const raw = safeGetItem(CONTROLS_STORAGE_KEY);
  if (!raw) {
    return structuredCloneLayout(DEFAULT_CONTROL_LAYOUT);
  }
  try {
    const parsed = JSON.parse(raw) as Partial<CustomControlLayout>;
    return {
      widgets: {
        dpad: { ...DEFAULT_CONTROL_LAYOUT.widgets.dpad, ...(parsed.widgets?.dpad ?? {}) },
        a: { ...DEFAULT_CONTROL_LAYOUT.widgets.a, ...(parsed.widgets?.a ?? {}) },
        b: { ...DEFAULT_CONTROL_LAYOUT.widgets.b, ...(parsed.widgets?.b ?? {}) },
        start: { ...DEFAULT_CONTROL_LAYOUT.widgets.start, ...(parsed.widgets?.start ?? {}) },
        select: { ...DEFAULT_CONTROL_LAYOUT.widgets.select, ...(parsed.widgets?.select ?? {}) },
      },
      keyBindings: {
        ...DEFAULT_CONTROL_LAYOUT.keyBindings,
        ...(parsed.keyBindings ?? {}),
      },
    };
  } catch {
    return structuredCloneLayout(DEFAULT_CONTROL_LAYOUT);
  }
}

function structuredCloneLayout(src: CustomControlLayout): CustomControlLayout {
  return JSON.parse(JSON.stringify(src)) as CustomControlLayout;
}

export function saveControlLayout(layout: CustomControlLayout): void {
  safeSetItem(CONTROLS_STORAGE_KEY, JSON.stringify(layout));
}

export interface FeedbackReport {
  id: string;
  kind: 'bug' | 'idea';
  category: string;
  activity: string;
  note: string;
  createdAt: string;
}

export function loadFeedbackReports(): FeedbackReport[] {
  const raw = safeGetItem(FEEDBACK_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FeedbackReport[]) : [];
  } catch {
    return [];
  }
}

export function saveFeedbackReport(report: FeedbackReport): FeedbackReport[] {
  const existing = loadFeedbackReports();
  const next = [report, ...existing].slice(0, 50);
  safeSetItem(FEEDBACK_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function clearFeedbackReports(): void {
  safeSetItem(FEEDBACK_STORAGE_KEY, JSON.stringify([]));
}

export interface FullBackupBundle {
  version: 1;
  settings: AppSettings;
  controls: CustomControlLayout;
  book01: BookSramData;
  book02: BookSramData;
}

export function exportFullBackupCode(): string {
  const payload: FullBackupBundle = {
    version: 1,
    settings: loadSettings(),
    controls: loadControlLayout(),
    book01: loadBookSram('book_01'),
    book02: loadBookSram('book_02'),
  };
  const json = JSON.stringify(payload);
  return btoa(encodeURIComponent(json));
}

export function importFullBackupCode(code: string): boolean {
  try {
    const clean = code.trim();
    const json = decodeURIComponent(atob(clean));
    const parsed = JSON.parse(json) as Partial<FullBackupBundle>;
    if (!parsed || parsed.version !== 1) return false;
    if (parsed.settings) saveSettings({ ...APP_DEFAULT_SETTINGS, ...parsed.settings });
    if (parsed.controls) saveControlLayout(parsed.controls);
    if (parsed.book01) saveBookSram('book_01', parsed.book01);
    if (parsed.book02) saveBookSram('book_02', parsed.book02);
    return true;
  } catch {
    return false;
  }
}

export function resetAllGameProgress(): void {
  safeRemoveItem(getBookSramKey('book_01'));
  safeRemoveItem(getBookSramKey('book_02'));
  safeRemoveItem(CONTROLS_STORAGE_KEY);
}
