export interface Surah {
  id: number;
  arabicName: string;
  englishName: string;
  type: 'مكية' | 'مدنية';
  verseCount: number;
  startPage: number;
}

export interface QuranAyah {
  number: number; // global ayah number
  numberInSurah: number;
  surahNumber: number;
  surahName: string;
  text: string;
  rawText?: string; // verbatim stored text including basmala if ayah 1
  page: number;
  juz: number;
  hizbQuarter?: number;
  isSajda?: boolean;
  revelationType: string;
}

export interface QuranBookmark {
  page: number;
  surahNumber: number;
  surahName: string;
  juz: number;
  label?: string;
  createdAt: string;
}

export type QuranPaperMode = 'parchment' | 'crisp' | 'sepia' | 'night';
export type QuranReadingMode = 'mushaf' | 'book' | 'verses';
export type QuranFontId = 'amiri-quran' | 'scheherazade' | 'noto-naskh' | 'amiri' | 'uthman';
export type ReciterStyle = 'مرتل' | 'مجود' | 'معلم';
export type ThemeMode = 'light' | 'dark' | 'system';

export interface PageSegment {
  surah: number;
  start: number;
  end: number;
  ayahs: QuranAyah[];
}

export interface HighlightModel {
  id: string;
  surahId: number;
  ayahId: number;
  page?: number;
  wordIndices: number[];
  note: string;
  color: number; // e.g. 0xFFD9B96D
  selectedText?: string;
  createdAt?: string;
}

export interface AlertItem {
  id: string;
  title: string;
  timeDisplay: string;
  hour: number;
  minute: number;
  days: number[];
  isActive: boolean;
  isPrayerBased: boolean;
  isAlarm: boolean;
  triggerDateTime: string | null;
  relativePrayer?: string | null;
  offsetMinutes: number;
  payload: string;
}

export interface Hadith {
  id: number;
  number: number;
  chapterId: number;
  bookId: number;
  text: string;
  narrator?: string | null;
}

export interface HadithChapter {
  id: number;
  title: string;
  hadiths: Hadith[];
}

export interface HadithBook {
  id: number;
  title: string;
  coverImage?: string;
  chapters: HadithChapter[];
}

export interface BookMeta {
  id: string;
  title: string;
  filename: string;
  downloadUrl: string;
  isAsset: boolean;
}

export interface FavoriteHadith {
  text: string;
  narrator?: string | null;
  number?: number;
  source: string;
}

export interface AzkarItem {
  text: string;
  count: number;
  fadl?: string;
  hideCounter?: boolean;
}

export interface AzkarCategory {
  category: string;
  isTasbeeh?: boolean;
  isCustom?: boolean;
  array: AzkarItem[];
}

export interface Reciter {
  name: string;
  id: string;
  style?: ReciterStyle;
  baseUrl?: string;
  fullSurahBaseUrl?: string;
  qdcId?: number;
}

export interface SavedLocation {
  lat: number;
  long: number;
  city: string;
  country: string;
  isoCode: string;
}

export type AppRoute =
  | { name: 'home' }
  | { name: 'quran' }
  | { name: 'quran-read'; initialPage: number; isWirdMode?: boolean; focusAyah?: { surah: number; ayah: number } }
  | { name: 'tafsir'; surahNumber: number; surahName: string; filterPageNumber?: number }
  | { name: 'downloaded-surahs'; reciter: Reciter }
  | { name: 'hadith' }
  | { name: 'hadith-chapters'; book: HadithBook; bookId: string }
  | { name: 'hadith-list'; chapter: HadithChapter; bookTitle?: string }
  | { name: 'hadith-favorites' }
  | { name: 'azkar' }
  | { name: 'azkar-detail'; title: string; azkarList: AzkarItem[] }
  | { name: 'tasbeeh' }
  | { name: 'alerts' }
  | { name: 'qibla' }
  | { name: 'settings' }
  | { name: 'alarm'; prayerName: string; notificationId: string };
