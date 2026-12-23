import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Check,
  ChevronLeft,
  Compass,
  Copy,
  Headphones,
  Library,
  MapPin,
  Moon,
  Plus,
  Settings,
  Share2,
  Sun,
} from 'lucide-react';
import { Prayer } from 'adhan';
import courtyardHero from '../assets/images/awrad_courtyard_hero_1798024258388.jpg';
import { AppRoute, SavedLocation } from '../types/models';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { prayerService } from '../services/prayerService';
import { wirdService } from '../services/wirdService';
import { getPrimarySurahForPage } from '../data/surahsData';
import {
  calculateKhatmProgress,
  detectAzkarPeriod,
  formatCountdownArabic,
  formatGregorianDateArabic,
  formatHijriDateArabic,
  TOTAL_QURAN_PAGES,
} from '../utils/quranLogic';

interface HomeScreenProps {
  onNavigate: (route: AppRoute) => void;
}

const DEFAULT_MAKKAH: SavedLocation = {
  city: 'مكة المكرمة',
  country: 'السعودية',
  isoCode: 'SA',
  lat: 21.4225,
  long: 39.8262,
};

interface DailyDhikrItem {
  categoryTitle: string;
  text: string;
  reference?: string;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigate }) => {
  const { resolvedDark, toggleDarkQuick, wirdDailyGoal } = useSettings();
  const { showToast } = useToast();

  const [now, setNow] = useState<Date>(() => new Date());
  const [lastPage, setLastPage] = useState<number>(() => wirdService.getLastPage() ?? 1);
  const [pagesToday, setPagesToday] = useState<number>(() => wirdService.getPagesReadToday());
  const [streakDays, setStreakDays] = useState<number>(() => wirdService.getStreakDays());
  const [dailyDhikr, setDailyDhikr] = useState<DailyDhikrItem | null>(null);
  const [copiedDhikr, setCopiedDhikr] = useState(false);

  const location = useMemo<SavedLocation>(
    () => prayerService.getAllCities().length ? (loadSavedLocation() ?? DEFAULT_MAKKAH) : DEFAULT_MAKKAH,
    []
  );

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/data/azkar_hisn.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { categories?: Array<{ title: string; items: Array<{ text: string; reference?: string }> }> } | null) => {
        if (!active || !json?.categories?.length) return;
        const pool: DailyDhikrItem[] = [];
        for (const cat of json.categories) {
          for (const item of cat.items) {
            if (item.text && item.text.length <= 260) {
              pool.push({
                categoryTitle: cat.title,
                text: item.text,
                reference: item.reference,
              });
            }
          }
        }
        if (pool.length === 0) return;
        const dayIndex = Math.floor(Date.now() / 86400000) % pool.length;
        setDailyDhikr(pool[dayIndex]);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const prayerTimes = useMemo(
    () => prayerService.getTimes(location.lat, location.long, location.isoCode, now),
    [location.lat, location.long, location.isoCode, now]
  );

  const nextPrayerInfo = useMemo(() => {
    const p = prayerTimes.nextPrayer(now);
    if (p !== Prayer.None) {
      const time = prayerTimes.timeForPrayer(p);
      if (time) {
        return {
          key: p,
          name: prayerService.getPrayerName(p),
          time,
          countdown: formatCountdownArabic(time, now),
        };
      }
    }
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowTimes = prayerService.getTimes(
      location.lat,
      location.long,
      location.isoCode,
      tomorrow
    );
    return {
      key: Prayer.Fajr,
      name: prayerService.getPrayerName(Prayer.Fajr),
      time: tomorrowTimes.fajr,
      countdown: formatCountdownArabic(tomorrowTimes.fajr, now),
    };
  }, [prayerTimes, location, now]);

  const fivePrayers = useMemo(
    () => [
      { key: Prayer.Fajr, label: 'الفجر', time: prayerTimes.fajr },
      { key: Prayer.Dhuhr, label: 'الظهر', time: prayerTimes.dhuhr },
      { key: Prayer.Asr, label: 'العصر', time: prayerTimes.asr },
      { key: Prayer.Maghrib, label: 'المغرب', time: prayerTimes.maghrib },
      { key: Prayer.Isha, label: 'العشاء', time: prayerTimes.isha },
    ],
    [prayerTimes]
  );

  const primarySurah = useMemo(() => getPrimarySurahForPage(lastPage), [lastPage]);
  const khatm = useMemo(
    () => calculateKhatmProgress(lastPage, wirdDailyGoal),
    [lastPage, wirdDailyGoal]
  );
  const dailyGoalPct = Math.min(100, Math.round((pagesToday / Math.max(1, wirdDailyGoal)) * 100));
  const azkarPeriod = useMemo(() => detectAzkarPeriod(now.getHours()), [now]);
  const isFriday = now.getDay() === 5;
  const hijriStr = useMemo(() => formatHijriDateArabic(now), [now]);
  const gregorianStr = useMemo(() => formatGregorianDateArabic(now), [now]);

  const handleLogPage = () => {
    const nextCount = wirdService.logPageRead(lastPage);
    setPagesToday(nextCount);
    setStreakDays(wirdService.getStreakDays());
    showToast(`تم تسجيل صفحة من ورد اليوم (${nextCount} / ${wirdDailyGoal})`);
  };

  const handleOpenWird = () => {
    const page = wirdService.getLastPage() ?? 1;
    setLastPage(page);
    onNavigate({ name: 'quran-read', initialPage: page, isWirdMode: true });
  };

  const handleCopyDhikr = async () => {
    if (!dailyDhikr) return;
    const text = dailyDhikr.reference
      ? `${dailyDhikr.text}\n— ${dailyDhikr.reference}`
      : dailyDhikr.text;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedDhikr(true);
      showToast('تم نسخ الذكر');
      window.setTimeout(() => setCopiedDhikr(false), 1800);
    } catch {
      showToast('تعذر النسخ');
    }
  };

  const handleShareDhikr = async () => {
    if (!dailyDhikr) return;
    const text = `${dailyDhikr.text}${dailyDhikr.reference ? `\n— ${dailyDhikr.reference}` : ''}\n(تطبيق أوراد)`;
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch {
        // ignore cancel
      }
    }
    await handleCopyDhikr();
  };

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] pb-24 lg:pb-14">
      {/* Compact mobile top bar */}
      <div className="lg:hidden sticky top-0 z-20 h-14 px-4 flex items-center justify-between border-b border-[var(--line)] bg-[var(--canvas)]/95 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="text-[var(--primary)]"
          >
            <rect x="5" y="5" width="14" height="14" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
            <rect
              x="5"
              y="5"
              width="14"
              height="14"
              rx="1.5"
              transform="rotate(45 12 12)"
              stroke="var(--brass)"
              strokeWidth="1.6"
            />
          </svg>
          <span className="font-amiri font-bold text-xl leading-none">أوراد</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleDarkQuick}
            aria-label={resolvedDark ? 'الوضع النهاري' : 'الوضع الليلي'}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
          >
            {resolvedDark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'settings' })}
            aria-label="الإعدادات"
            className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
          >
            <Settings className="w-[18px] h-[18px]" />
          </button>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-6">
        {/* Architectural Hero */}
        <section className="relative rounded-2xl overflow-hidden border border-[var(--line)] bg-[#0E2621] min-h-[250px] sm:min-h-[290px] flex flex-col justify-between">
          <img
            src={courtyardHero}
            alt="فناء معماري إسلامي هادئ"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-75"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-l from-[#07241E]/95 via-[#07241E]/80 to-[#07241E]/45"
          />

          <div className="relative z-10 p-6 sm:p-9 flex flex-col md:flex-row md:items-end justify-between gap-6 flex-1">
            <div className="space-y-2.5 max-w-xl">
              <div className="text-xs sm:text-sm text-[#E9E2D0]/90 font-medium tracking-wide">
                <span>{hijriStr}</span>
                <span className="mx-2 opacity-60">·</span>
                <span>{gregorianStr}</span>
              </div>
              <h1 className="font-amiri font-bold text-3xl sm:text-5xl text-[#FAF8F2] leading-[1.2]">
                سكينة اليوم تبدأ بالقرآن والذكر
              </h1>
              <p className="text-sm sm:text-base text-[#E3ECE8]/85 leading-relaxed">
                أكمل وردك اليومي من سورة {primarySurah.arabicName}، صفحة {lastPage} من {TOTAL_QURAN_PAGES}.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={handleOpenWird}
                  className="h-11 px-6 rounded-xl bg-[#FAF6EE] text-[#0B4F43] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>أكمل الورد اليومي</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'quran' })}
                  className="h-11 px-5 rounded-xl border border-white/30 bg-white/10 text-[#FAF8F2] font-medium text-sm inline-flex items-center justify-center gap-2 hover:bg-white/20 transition-colors cursor-pointer whitespace-nowrap backdrop-blur-sm"
                >
                  <span>تصفح المصحف</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Next Prayer Highlight */}
            <button
              type="button"
              onClick={() => onNavigate({ name: 'alerts' })}
              className="text-right w-full md:w-auto self-start md:self-end rounded-xl bg-[#071D19]/75 backdrop-blur-md border border-white/15 px-5 py-4 min-w-[230px] hover:bg-[#071D19]/90 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-3 text-[11px] text-[#D9B96D] font-medium">
                <span>الصلاة القادمة</span>
                <span className="inline-flex items-center gap-1 text-[#DCE6E2]/80">
                  <MapPin className="w-3 h-3" />
                  {location.city}
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-4">
                <span className="font-tajawal font-bold text-2xl text-white">
                  {nextPrayerInfo.name}
                </span>
                <span className="font-tajawal font-bold text-xl text-[#FAF6EE] tabular-nums">
                  {prayerService.formatPrayerTime(nextPrayerInfo.time)}
                </span>
              </div>
              <div className="mt-1 text-xs text-[#DCE6E2]/80 tabular-nums">
                {nextPrayerInfo.countdown}
              </div>
            </button>
          </div>

          {/* Hairline 5-Prayer Strip */}
          <div className="relative z-10 border-t border-white/15 bg-[#061A16]/75 backdrop-blur-sm">
            <div className="grid grid-cols-5 divide-x divide-x-reverse divide-white/10">
              {fivePrayers.map((p) => {
                const isNext = nextPrayerInfo.key === p.key;
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => onNavigate({ name: 'alerts' })}
                    className={`py-2.5 sm:py-3 px-2 text-center transition-colors cursor-pointer ${
                      isNext ? 'bg-[#D9B96D]/18' : 'hover:bg-white/5'
                    }`}
                  >
                    <div
                      className={`text-[11px] sm:text-xs ${
                        isNext ? 'text-[#D9B96D] font-bold' : 'text-[#DCE6E2]/80'
                      }`}
                    >
                      {p.label}
                    </div>
                    <div
                      className={`mt-0.5 text-[11px] sm:text-sm tabular-nums ${
                        isNext ? 'text-white font-bold' : 'text-[#FAF8F2]/90 font-medium'
                      }`}
                    >
                      {prayerService.formatPrayerTime(p.time)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Friday Surah Al-Kahf quiet reminder */}
        {isFriday && (
          <button
            type="button"
            onClick={() => onNavigate({ name: 'quran-read', initialPage: 293, isWirdMode: false })}
            className="w-full rounded-xl border border-[var(--brass)]/40 bg-[var(--brass-soft)] px-5 py-3.5 flex items-center justify-between gap-4 text-right hover:opacity-90 transition-opacity cursor-pointer"
          >
            <div>
              <div className="text-sm font-bold text-[var(--ink)]">سنن يوم الجمعة · سورة الكهف</div>
              <div className="text-xs text-[var(--ink-muted)] mt-0.5">
                افتح سورة الكهف مباشرة عند الصفحة 293.
              </div>
            </div>
            <ChevronLeft className="w-5 h-5 text-[var(--brass)] shrink-0" />
          </button>
        )}

        {/* Main 2-Column Editorial Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
          {/* Card 1: Daily Wird & Khatm Progress */}
          <div className="lg:col-span-7 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 flex flex-col justify-between gap-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-[var(--primary)]">الورد اليومي والختمة</div>
                <h2 className="font-tajawal font-bold text-xl sm:text-2xl mt-1">
                  سورة {primarySurah.arabicName}
                </h2>
                <p className="text-sm text-[var(--ink-muted)] mt-1 tabular-nums">
                  صفحة {lastPage} من {TOTAL_QURAN_PAGES} · {khatm.percent}% مكتمل · متبقي نحو {khatm.estimatedDaysLeft} يوم
                </p>
              </div>
              {streakDays > 0 && (
                <div className="text-left shrink-0">
                  <div className="text-2xl font-bold tabular-nums text-[var(--brass)]">
                    {streakDays}
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)]">يوم متواصل</div>
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                <span>هدف اليوم</span>
                <span className="tabular-nums font-semibold text-[var(--ink)]">
                  {pagesToday} / {wirdDailyGoal} صفحات
                </span>
              </div>
              <div className="h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
                  style={{ width: `${dailyGoalPct}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleOpenWird}
                className="h-10 px-5 rounded-xl bg-[var(--primary)] text-white dark:text-[#0B1210] text-sm font-bold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
              >
                متابعة التلاوة
              </button>
              <button
                type="button"
                onClick={handleLogPage}
                className="h-10 px-4 rounded-xl border border-[var(--line)] text-sm font-medium text-[var(--ink)] hover:bg-[var(--surface-muted)] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>تسجيل صفحة</span>
              </button>
            </div>
          </div>

          {/* Card 2: Time-Aware Azkar & Tasbeeh */}
          <div className="lg:col-span-5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 flex flex-col justify-between gap-5">
            <div>
              <div className="text-xs font-medium text-[var(--brass)]">مناسبة للوقت الحالي</div>
              <h2 className="font-tajawal font-bold text-xl sm:text-2xl mt-1">
                {azkarPeriod.title}
              </h2>
              <p className="text-sm text-[var(--ink-muted)] mt-1 leading-relaxed">
                {azkarPeriod.subtitle}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate({ name: 'azkar' })}
                className="h-11 rounded-xl border border-[var(--line)] bg-[var(--canvas)] hover:bg-[var(--surface-muted)] transition-colors text-sm font-bold text-[var(--ink)] cursor-pointer whitespace-nowrap"
              >
                فتح الأذكار
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'tasbeeh' })}
                className="h-11 rounded-xl border border-[var(--line)] bg-[var(--canvas)] hover:bg-[var(--surface-muted)] transition-colors text-sm font-medium text-[var(--ink)] cursor-pointer whitespace-nowrap"
              >
                المسبحة الرقمية
              </button>
            </div>
          </div>

          {/* Card 3: Verbatim Daily Dhikr */}
          <div className="lg:col-span-7 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-[var(--primary)]">ذكر اليوم المأثور</div>
                <div className="text-xs text-[var(--ink-muted)] mt-0.5">
                  {dailyDhikr?.categoryTitle ?? 'من كتاب حصن المسلم'}
                </div>
              </div>
              {dailyDhikr && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleCopyDhikr}
                    aria-label="نسخ الذكر"
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    {copiedDhikr ? <Check className="w-4 h-4 text-[var(--primary)]" /> : <Copy className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={handleShareDhikr}
                    aria-label="مشاركة الذكر"
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <blockquote className="font-amiri text-xl sm:text-2xl leading-[2] text-[var(--ink)]">
              {dailyDhikr ? dailyDhikr.text : 'جاري تحميل ذكر اليوم...'}
            </blockquote>

            {dailyDhikr?.reference && (
              <div className="text-xs text-[var(--ink-muted)] border-t border-[var(--line)] pt-3">
                {dailyDhikr.reference}
              </div>
            )}
          </div>

          {/* Card 4: Hairline Quick Access List */}
          <div className="lg:col-span-5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
            <div className="px-6 py-4 border-b border-[var(--line)]">
              <h2 className="font-tajawal font-bold text-base">وصول سريع</h2>
            </div>
            <div className="divide-y divide-[var(--line)]">
              {[
                {
                  title: 'اتجاه القبلة',
                  subtitle: 'بوصلة القبلة والمسافة إلى الكعبة',
                  icon: Compass,
                  route: { name: 'qibla' } as AppRoute,
                },
                {
                  title: 'المكتبة الحديثية',
                  subtitle: 'الكتب الستة وموطأ مالك والبحث السريع',
                  icon: Library,
                  route: { name: 'hadith' } as AppRoute,
                },
                {
                  title: 'القراء والتلاوات',
                  subtitle: 'استماع وتحميل السور بدون إنترنت',
                  icon: Headphones,
                  route: { name: 'quran' } as AppRoute,
                },
                {
                  title: 'مواقيت الصلاة والتنبيهات',
                  subtitle: 'الأذان والتذكيرات المخصصة',
                  icon: Bell,
                  route: { name: 'alerts' } as AppRoute,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => onNavigate(item.route)}
                    className="w-full px-6 py-3.5 flex items-center justify-between gap-3 text-right hover:bg-[var(--surface-muted)]/60 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <Icon className="w-5 h-5 text-[var(--primary)] shrink-0" />
                      <div className="min-w-0">
                        <div className="font-medium text-sm text-[var(--ink)]">{item.title}</div>
                        <div className="text-xs text-[var(--ink-muted)] truncate">{item.subtitle}</div>
                      </div>
                    </div>
                    <ChevronLeft className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

function loadSavedLocation(): SavedLocation | null {
  try {
    const raw = localStorage.getItem('awrad_prayer_location');
    if (!raw) return null;
    return JSON.parse(raw) as SavedLocation;
  } catch {
    return null;
  }
}
