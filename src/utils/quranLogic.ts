export const TOTAL_QURAN_PAGES = 604;

export interface RawQuranAyah {
  g: number; // global number 1..6236
  s: number; // surah 1..114
  a: number; // ayah in surah
  p: number; // page 1..604
  j: number; // juz 1..30
  h: number; // hizb quarter
  sj: boolean; // sajda
  u: string; // verbatim uthmani text
  c: string; // clean searchable text
  b: number; // pre-verified basmala prefix char offset
}

export interface JuzStartEntry {
  juz: number;
  startPage: number;
  startSurah: number;
  startAyah: number;
}

export type AzkarPeriodKey = 'sabah' | 'massa' | 'sleep' | 'general';

export interface AzkarPeriodMeta {
  key: AzkarPeriodKey;
  title: string;
  subtitle: string;
}

export function extractDisplayAyahBody(uthmaniText: string, basmalaPrefixLen: number): string {
  if (basmalaPrefixLen > 0 && basmalaPrefixLen < uthmaniText.length) {
    return uthmaniText.slice(basmalaPrefixLen).trimStart();
  }
  return uthmaniText;
}

export function buildJuzIndex(ayahs: RawQuranAyah[]): JuzStartEntry[] {
  const seen = new Set<number>();
  const list: JuzStartEntry[] = [];
  for (const a of ayahs) {
    if (!seen.has(a.j)) {
      seen.add(a.j);
      list.push({
        juz: a.j,
        startPage: a.p,
        startSurah: a.s,
        startAyah: a.a,
      });
    }
  }
  return list.sort((x, y) => x.juz - y.juz);
}

export function calculateKhatmProgress(lastPage: number, dailyGoalPages: number): {
  clampedPage: number;
  percent: number;
  remainingPages: number;
  estimatedDaysLeft: number;
} {
  const clampedPage = Math.max(1, Math.min(TOTAL_QURAN_PAGES, Math.floor(lastPage || 1)));
  const safeGoal = Math.max(1, Math.min(60, Math.floor(dailyGoalPages || 4)));
  const percent = Math.round((clampedPage / TOTAL_QURAN_PAGES) * 100);
  const remainingPages = Math.max(0, TOTAL_QURAN_PAGES - clampedPage);
  const estimatedDaysLeft = Math.ceil(remainingPages / safeGoal);
  return { clampedPage, percent, remainingPages, estimatedDaysLeft };
}

export function getLocalDateIso(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function detectAzkarPeriod(hour24: number): AzkarPeriodMeta {
  if (hour24 >= 4 && hour24 < 12) {
    return {
      key: 'sabah',
      title: 'أذكار الصباح',
      subtitle: 'بداية يومك بذكر الله والسكينة',
    };
  }
  if (hour24 >= 15 && hour24 < 20) {
    return {
      key: 'massa',
      title: 'أذكار المساء',
      subtitle: 'حصن المساء بعد العصر وحتى المغرب',
    };
  }
  if (hour24 >= 20 || hour24 < 4) {
    return {
      key: 'sleep',
      title: 'أذكار النوم',
      subtitle: 'ختام اليوم بالاستغفار والاطمئنان',
    };
  }
  return {
    key: 'general',
    title: 'الأذكار اليومية',
    subtitle: 'حصن المسلم والتسبيح الإلكتروني',
  };
}

export function formatHijriDateArabic(date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat('ar', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  }
}

export function formatGregorianDateArabic(date = new Date()): string {
  return new Intl.DateTimeFormat('ar-EG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatCountdownArabic(targetDate: Date, now = new Date()): string {
  const diffSec = Math.max(0, Math.floor((targetDate.getTime() - now.getTime()) / 1000));
  if (diffSec < 60) return 'الآن';
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  if (hrs > 0 && mins > 0) return `بعد ${hrs} س و ${mins} د`;
  if (hrs > 0) return `بعد ${hrs} س`;
  return `بعد ${mins} د`;
}
