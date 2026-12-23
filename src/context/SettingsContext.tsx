import React, { createContext, useContext, useEffect, useState } from 'react';
import { QuranFontId, QuranPaperMode, QuranReadingMode, ThemeMode } from '../types/models';
import { storageService } from '../services/storageService';

// eslint-disable-next-line react-refresh/only-export-components
export const QURAN_FONTS: Array<{
  id: QuranFontId;
  name: string;
  shortName: string;
  description: string;
  className: string;
  fontFamily: string;
  defaultLineHeight: number;
}> = [
  {
    id: 'amiri-quran',
    name: 'أميري قرآن',
    shortName: 'أميري قرآن',
    description: 'رسم مصحفي كلاسيكي فائق الوضوح',
    className: 'font-quran-amiri-quran',
    fontFamily: "'Amiri Quran', 'Amiri', serif",
    defaultLineHeight: 2.35,
  },
  {
    id: 'scheherazade',
    name: 'شهرزاد الجديدة',
    shortName: 'شهرزاد',
    description: 'خط نسخ تقليدي مستوحى من المصاحف القديمة',
    className: 'font-quran-scheherazade',
    fontFamily: "'Scheherazade New', 'Amiri', serif",
    defaultLineHeight: 2.15,
  },
  {
    id: 'noto-naskh',
    name: 'نوتو نسخ عربي',
    shortName: 'نوتو نسخ',
    description: 'نسخ عصري متوازن وسهل القراءة على الشاشات',
    className: 'font-quran-noto-naskh',
    fontFamily: "'Noto Naskh Arabic', 'Amiri', serif",
    defaultLineHeight: 2.15,
  },
  {
    id: 'amiri',
    name: 'أميري (محلي)',
    shortName: 'أميري',
    description: 'مضمّن محلياً — يعمل دون إنترنت فوراً',
    className: 'font-quran-amiri',
    fontFamily: "'Amiri', serif",
    defaultLineHeight: 2.25,
  },
  {
    id: 'uthman',
    name: 'العثماني حفص',
    shortName: 'حفص',
    description: 'خط مجمع الملك فهد (محلي)',
    className: 'font-quran-uthman',
    fontFamily: "'UthmanTaha', 'Amiri', serif",
    defaultLineHeight: 2.25,
  },
];

// eslint-disable-next-line react-refresh/only-export-components
export function getQuranFontMeta(fontId: QuranFontId) {
  return QURAN_FONTS.find((f) => f.id === fontId) || QURAN_FONTS[0];
}

// eslint-disable-next-line react-refresh/only-export-components
export const QURAN_PAPER_THEMES: Record<
  QuranPaperMode,
  { name: string; bg: string; text: string; muted: string; border: string; frame: string; isDark: boolean }
> = {
  parchment: {
    name: 'مصحف دافئ',
    bg: '#FAF6EE',
    text: '#171410',
    muted: '#6E6456',
    border: '#E2D8C4',
    frame: '#9A7B3E',
    isDark: false,
  },
  crisp: {
    name: 'أبيض ناصع',
    bg: '#FFFFFF',
    text: '#121615',
    muted: '#5D6663',
    border: '#E5E7EB',
    frame: '#0B4F43',
    isDark: false,
  },
  sepia: {
    name: 'قديم هادئ',
    bg: '#EFE5CE',
    text: '#2B2216',
    muted: '#6C5D49',
    border: '#D7C7A8',
    frame: '#8B6832',
    isDark: false,
  },
  night: {
    name: 'ليلي مريح',
    bg: '#101614',
    text: '#E9EEEB',
    muted: '#93A39D',
    border: '#24312C',
    frame: '#D9B96D',
    isDark: true,
  },
};

export const QURAN_BACKGROUNDS = ['#FAF6EE', '#FFFFFF', '#101614'] as const;
export const QURAN_BG_NAMES = ['مصحف دافئ', 'أبيض ناصع', 'ليلي مريح'] as const;

interface SettingsContextValue {
  themeMode: ThemeMode;
  resolvedDark: boolean;
  notificationsEnabled: boolean;
  quranFontSize: number;
  quranFontId: QuranFontId;
  quranBgIndex: number;
  quranPaperMode: QuranPaperMode;
  quranReadingMode: QuranReadingMode;
  tajweedEnabled: boolean;
  twoPageSpread: boolean;
  wirdDailyGoal: number;
  currentQuranBgColor: string;
  setThemeMode: (mode: ThemeMode) => void;
  toggleDarkQuick: () => void;
  toggleNotifications: (value: boolean) => void;
  setQuranFontSize: (size: number) => void;
  setQuranFontId: (fontId: QuranFontId) => void;
  setQuranBgIndex: (index: number) => void;
  setQuranPaperMode: (mode: QuranPaperMode) => void;
  setQuranReadingMode: (mode: QuranReadingMode) => void;
  setTajweedEnabled: (enabled: boolean) => void;
  setTwoPageSpread: (enabled: boolean) => void;
  setWirdDailyGoal: (pages: number) => void;
  resetQuranSettings: () => void;
}

const KEY_THEME_MODE = 'awrad_theme_mode';
const KEY_PAPER_MODE = 'awrad_quran_paper_mode';
const KEY_READING_MODE = 'awrad_quran_reading_mode';
const KEY_FONT_ID = 'awrad_quran_font_id';
const KEY_TAJWEED = 'awrad_quran_tajweed_enabled';
const KEY_TWO_PAGE = 'awrad_quran_two_page_spread';
const KEY_WIRD_GOAL = 'awrad_wird_daily_goal';

const SettingsContext = createContext<SettingsContextValue | null>(null);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    const raw = localStorage.getItem(KEY_THEME_MODE);
    return raw === 'dark' || raw === 'light' || raw === 'system' ? raw : 'light';
  });

  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedDark = themeMode === 'system' ? systemDark : themeMode === 'dark';

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [resolvedDark]);

  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(() => {
    const raw = localStorage.getItem(storageService.keys.NOTIFICATIONS_ENABLED);
    return raw === null ? true : raw === 'true';
  });

  const [quranFontSize, setQuranFontSizeState] = useState<number>(() => {
    const raw = localStorage.getItem(storageService.keys.QURAN_FONT_SIZE);
    const val = raw ? parseFloat(raw) : 28;
    return Number.isFinite(val) ? Math.min(42, Math.max(20, val)) : 28;
  });

  const [quranFontId, setQuranFontIdState] = useState<QuranFontId>(() => {
    const raw = localStorage.getItem(KEY_FONT_ID);
    if (
      raw === 'amiri-quran' ||
      raw === 'scheherazade' ||
      raw === 'noto-naskh' ||
      raw === 'amiri' ||
      raw === 'uthman'
    ) {
      return raw;
    }
    return 'amiri-quran';
  });

  const [quranPaperMode, setQuranPaperModeState] = useState<QuranPaperMode>(() => {
    const raw = localStorage.getItem(KEY_PAPER_MODE);
    if (raw === 'parchment' || raw === 'crisp' || raw === 'sepia' || raw === 'night') {
      return raw;
    }
    return 'parchment';
  });

  const [quranReadingMode, setQuranReadingModeState] = useState<QuranReadingMode>(() => {
    const raw = localStorage.getItem(KEY_READING_MODE);
    if (raw === 'verses' || raw === 'book' || raw === 'mushaf') {
      return raw;
    }
    return 'book';
  });

  const [tajweedEnabled, setTajweedEnabledState] = useState<boolean>(() => {
    return localStorage.getItem(KEY_TAJWEED) === 'true';
  });

  const [twoPageSpread, setTwoPageSpreadState] = useState<boolean>(() => {
    const raw = localStorage.getItem(KEY_TWO_PAGE);
    return raw === null ? true : raw === 'true';
  });

  const [wirdDailyGoal, setWirdDailyGoalState] = useState<number>(() => {
    const raw = localStorage.getItem(KEY_WIRD_GOAL);
    const n = raw ? parseInt(raw, 10) : 4;
    return Number.isFinite(n) ? Math.max(1, Math.min(40, n)) : 4;
  });

  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode);
    localStorage.setItem(KEY_THEME_MODE, mode);
  };

  const toggleDarkQuick = () => {
    setThemeMode(resolvedDark ? 'light' : 'dark');
  };

  const toggleNotifications = (value: boolean) => {
    setNotificationsEnabled(value);
    localStorage.setItem(storageService.keys.NOTIFICATIONS_ENABLED, String(value));
  };

  const setQuranFontSize = (size: number) => {
    const clamped = Math.max(20, Math.min(42, size));
    setQuranFontSizeState(clamped);
    localStorage.setItem(storageService.keys.QURAN_FONT_SIZE, String(clamped));
  };

  const setQuranFontId = (fontId: QuranFontId) => {
    setQuranFontIdState(fontId);
    localStorage.setItem(KEY_FONT_ID, fontId);
  };

  const setQuranPaperMode = (mode: QuranPaperMode) => {
    setQuranPaperModeState(mode);
    localStorage.setItem(KEY_PAPER_MODE, mode);
  };

  const setQuranReadingMode = (mode: QuranReadingMode) => {
    setQuranReadingModeState(mode);
    localStorage.setItem(KEY_READING_MODE, mode);
  };

  const setTajweedEnabled = (enabled: boolean) => {
    setTajweedEnabledState(enabled);
    localStorage.setItem(KEY_TAJWEED, String(enabled));
  };

  const setTwoPageSpread = (enabled: boolean) => {
    setTwoPageSpreadState(enabled);
    localStorage.setItem(KEY_TWO_PAGE, String(enabled));
  };

  const setWirdDailyGoal = (pages: number) => {
    const clamped = Math.max(1, Math.min(40, Math.round(pages)));
    setWirdDailyGoalState(clamped);
    localStorage.setItem(KEY_WIRD_GOAL, String(clamped));
  };

  const quranBgIndex = quranPaperMode === 'night' ? 2 : quranPaperMode === 'crisp' ? 1 : 0;
  const setQuranBgIndex = (index: number) => {
    if (index === 2) setQuranPaperMode('night');
    else if (index === 1) setQuranPaperMode('crisp');
    else setQuranPaperMode('parchment');
  };

  const resetQuranSettings = () => {
    setQuranFontSize(28);
    setQuranFontId('amiri-quran');
    setQuranPaperMode('parchment');
    setQuranReadingMode('book');
    setTajweedEnabled(false);
    setTwoPageSpread(true);
  };

  return (
    <SettingsContext.Provider
      value={{
        themeMode,
        resolvedDark,
        notificationsEnabled,
        quranFontSize,
        quranFontId,
        quranBgIndex,
        quranPaperMode,
        quranReadingMode,
        tajweedEnabled,
        twoPageSpread,
        wirdDailyGoal,
        currentQuranBgColor: QURAN_PAPER_THEMES[quranPaperMode].bg,
        setThemeMode,
        toggleDarkQuick,
        toggleNotifications,
        setQuranFontSize,
        setQuranFontId,
        setQuranBgIndex,
        setQuranPaperMode,
        setQuranReadingMode,
        setTajweedEnabled,
        setTwoPageSpread,
        setWirdDailyGoal,
        resetQuranSettings,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
