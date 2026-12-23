import { HighlightModel, QuranBookmark } from '../types/models';
import { getLocalDateIso } from '../utils/quranLogic';
import { storageService } from './storageService';

const KEY_BOOKMARKS = 'awrad_quran_bookmarks';
const KEY_WIRD_READ_TODAY = 'awrad_wird_pages_today';
const KEY_WIRD_READ_DATE = 'awrad_wird_read_date';
const KEY_WIRD_STREAK = 'awrad_wird_streak';

export const HIGHLIGHT_SWATCHES = [
  { name: 'ذهبي', value: 0xd9b96d },
  { name: 'زمردي', value: 0x3b9d86 },
  { name: 'سماوي', value: 0x5b9bd5 },
  { name: 'وردي هادئ', value: 0xc97b84 },
] as const;

export const wirdService = {
  getLastPage(): number | null {
    const raw = localStorage.getItem(storageService.keys.WIRD_LAST_PAGE);
    if (!raw) return null;
    const num = parseInt(raw, 10);
    return Number.isFinite(num) && num >= 1 && num <= 604 ? num : null;
  },

  savePage(page: number): void {
    const safe = Math.max(1, Math.min(604, page));
    localStorage.setItem(storageService.keys.WIRD_LAST_PAGE, String(safe));
  },

  getPagesReadToday(): number {
    const today = getLocalDateIso();
    const savedDate = localStorage.getItem(KEY_WIRD_READ_DATE);
    if (savedDate !== today) return 0;
    const n = parseInt(localStorage.getItem(KEY_WIRD_READ_TODAY) || '0', 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  },

  getStreakDays(): number {
    const n = parseInt(localStorage.getItem(KEY_WIRD_STREAK) || '0', 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  },

  logPageRead(page?: number): number {
    const today = getLocalDateIso();
    const savedDate = localStorage.getItem(KEY_WIRD_READ_DATE);
    let count = savedDate === today ? this.getPagesReadToday() : 0;
    if (savedDate !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yIso = getLocalDateIso(yesterday);
      const prevStreak = this.getStreakDays();
      const nextStreak = savedDate === yIso ? prevStreak + 1 : 1;
      localStorage.setItem(KEY_WIRD_STREAK, String(nextStreak));
      localStorage.setItem(KEY_WIRD_READ_DATE, today);
    }
    count += 1;
    localStorage.setItem(KEY_WIRD_READ_TODAY, String(count));
    if (page !== undefined) {
      this.savePage(page);
    }
    return count;
  },

  resetTodayWird(): void {
    localStorage.setItem(KEY_WIRD_READ_TODAY, '0');
    localStorage.setItem(KEY_WIRD_READ_DATE, getLocalDateIso());
  },

  resetWird(): void {
    localStorage.removeItem(storageService.keys.WIRD_LAST_PAGE);
    this.resetTodayWird();
  },

  getBookmarks(): QuranBookmark[] {
    try {
      const raw = localStorage.getItem(KEY_BOOKMARKS);
      if (!raw) return [];
      return JSON.parse(raw) as QuranBookmark[];
    } catch {
      return [];
    }
  },

  isBookmarked(page: number): boolean {
    return this.getBookmarks().some((b) => b.page === page);
  },

  toggleBookmark(bm: Omit<QuranBookmark, 'createdAt'>): boolean {
    const list = this.getBookmarks();
    const idx = list.findIndex((b) => b.page === bm.page);
    if (idx >= 0) {
      list.splice(idx, 1);
      localStorage.setItem(KEY_BOOKMARKS, JSON.stringify(list));
      return false;
    }
    list.unshift({ ...bm, createdAt: new Date().toISOString() });
    localStorage.setItem(KEY_BOOKMARKS, JSON.stringify(list));
    return true;
  },

  removeBookmark(page: number): void {
    const list = this.getBookmarks().filter((b) => b.page !== page);
    localStorage.setItem(KEY_BOOKMARKS, JSON.stringify(list));
  },

  getAllHighlights(): HighlightModel[] {
    try {
      const raw = localStorage.getItem(storageService.keys.WIRD_HIGHLIGHTS);
      if (!raw) return [];
      return JSON.parse(raw) as HighlightModel[];
    } catch {
      return [];
    }
  },

  saveHighlight(highlight: HighlightModel): void {
    const list = this.getAllHighlights().filter((h) => h.id !== highlight.id);
    list.unshift(highlight);
    localStorage.setItem(storageService.keys.WIRD_HIGHLIGHTS, JSON.stringify(list));
  },

  getHighlights(surahId: number, ayahId: number): HighlightModel[] {
    return this.getAllHighlights().filter(
      (h) => h.surahId === surahId && h.ayahId === ayahId
    );
  },

  removeHighlight(id: string): void {
    const list = this.getAllHighlights().filter((h) => h.id !== id);
    localStorage.setItem(storageService.keys.WIRD_HIGHLIGHTS, JSON.stringify(list));
  },
};
