import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Prayer, PrayerTimes } from 'adhan';
import {
  AlarmClock,
  Bell,
  BellRing,
  BookOpen,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  Cloud,
  LocateFixed,
  MapPin,
  MapPinOff,
  MinusCircle,
  Moon,
  Music,
  PlayCircle,
  Plus,
  PlusCircle,
  Search,
  Settings,
  StopCircle,
  Sun,
  Sunrise,
  Sunset,
  Trash2,
  X,
} from 'lucide-react';
import { AppBar } from '../components/AppBar';
import { Modal } from '../components/Modal';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { WorldCity } from '../data/worldCities';
import { prayerService } from '../services/prayerService';
import { storageService } from '../services/storageService';
import { AlertItem, AppRoute } from '../types/models';
import { formatTime12Ar } from '../utils/arabic';
import { Compass } from 'lucide-react';

interface NotificationsScreenProps {
  onBack: () => void;
  onNavigate?: (route: AppRoute) => void;
}

const ALERT_CONTENTS = [
  'القرآن',
  'ورد القرآن',
  'أذكار الصباح',
  'أذكار المساء',
  'أذكار',
  'أحاديث',
] as const;

const ADHAN_SOUNDS = [
  { name: 'أذان 1 (افتراضي)', id: 'adhan_1' },
  { name: 'أذان 2', id: 'adhan_2' },
  { name: 'أذان 3', id: 'adhan_3' },
  { name: 'أذان 4', id: 'adhan_4' },
  { name: 'أذان 5', id: 'adhan_5' },
] as const;

const DAY_MAP = [6, 7, 1, 2, 3, 4, 5];

function findNearestCity(lat: number, long: number): WorldCity | null {
  const cities = prayerService.getAllCities();
  if (cities.length === 0) return null;
  let nearest = cities[0];
  let bestDist = Number.POSITIVE_INFINITY;
  for (const c of cities) {
    const dLat = c.lat - lat;
    const dLng = c.long - long;
    const dist = dLat * dLat + dLng * dLng;
    if (dist < bestDist) {
      bestDist = dist;
      nearest = c;
    }
  }
  return nearest;
}

function getAlertIcon(alert: AlertItem) {
  if (alert.isAlarm) return <AlarmClock className="w-5 h-5" />;
  if (alert.title.includes('الصباح')) return <Sun className="w-5 h-5" />;
  if (alert.title.includes('المساء')) return <Moon className="w-5 h-5" />;
  if (
    alert.title.includes('القرآن') ||
    alert.title.includes('سورة') ||
    alert.title.includes('ورد')
  ) {
    return <BookOpen className="w-5 h-5" />;
  }
  return <BellRing className="w-5 h-5" />;
}

async function requestBrowserNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return true;
  }
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  try {
    const result = await Notification.requestPermission();
    return result !== 'denied';
  } catch {
    return true;
  }
}

function getCurrentTimeInputValue(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export const NotificationsScreen: React.FC<NotificationsScreenProps> = ({ onBack, onNavigate }) => {
  const { notificationsEnabled } = useSettings();
  const { showToast, showNoInternetToast } = useToast();

  const [city, setCity] = useState<string | null>(null);
  const [prayerTimes, setPrayerTimes] = useState<PrayerTimes | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [hijriOffset, setHijriOffset] = useState(0);
  const [, setTick] = useState(0);

  // Dialog / Sheet states
  const [showLocationSheet, setShowLocationSheet] = useState(false);
  const [showCitySearch, setShowCitySearch] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [showSettingsDialog, setShowSettingsDialog] = useState(false);
  const [showHijriDialog, setShowHijriDialog] = useState(false);
  const [showSoundDialog, setShowSoundDialog] = useState(false);
  const [showAddAlertDialog, setShowAddAlertDialog] = useState(false);
  const [editingAlert, setEditingAlert] = useState<AlertItem | null>(null);

  // Sound selection state
  const [selectedSound, setSelectedSound] = useState(() =>
    storageService.getSelectedAdhanSound()
  );
  const [playingSound, setPlayingSound] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  // Add/Edit alert form state
  const [alertContentIdx, setAlertContentIdx] = useState(0);
  const [alertTimeValue, setAlertTimeValue] = useState(getCurrentTimeInputValue);
  const [alertRepeat, setAlertRepeat] = useState(true);

  const stopPreviewAudio = useCallback(() => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current.currentTime = 0;
      previewAudioRef.current = null;
    }
    setPlayingSound(null);
  }, []);

  useEffect(() => {
    return () => stopPreviewAudio();
  }, [stopPreviewAudio]);

  // Refresh countdown and active prayer highlight every 15 seconds
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const loadedAlerts = storageService.loadAlerts();
    const savedOffset = storageService.getHijriOffset();
    const now = new Date();
    let changed = false;

    for (const a of loadedAlerts) {
      if (a.isActive && a.triggerDateTime) {
        const dt = new Date(a.triggerDateTime);
        if (!Number.isNaN(dt.getTime()) && dt < now) {
          a.isActive = false;
          a.triggerDateTime = null;
          changed = true;
        }
      }
    }
    if (changed) storageService.saveAlerts(loadedAlerts);

    setAlerts(loadedAlerts);
    setHijriOffset(savedOffset);

    const savedLoc = storageService.getLocation();
    if (savedLoc) {
      const times = prayerService.getTimes(savedLoc.lat, savedLoc.long, savedLoc.isoCode);
      setCity(savedLoc.city);
      setPrayerTimes(times);
      setIsLoading(false);
    } else {
      const fallbackTimes = prayerService.getTimes(21.4225, 39.8262, 'SA');
      setCity('مكة المكرمة، السعودية');
      setPrayerTimes(fallbackTimes);
      setIsLoading(false);
    }
  }, []);

  const persistAlerts = (next: AlertItem[]) => {
    setAlerts(next);
    storageService.saveAlerts(next);
  };

  const checkMasterSwitch = (): boolean => {
    if (!notificationsEnabled) {
      showToast('تم إيقاف التنبيهات من داخل إعدادات التطبيق. يرجى تفعيلها أولاً.', true);
      return false;
    }
    return true;
  };

  const handleUseCurrentLocation = async () => {
    setShowLocationSheet(false);
    setIsLoading(true);

    if (!navigator.geolocation) {
      setIsLoading(false);
      showToast('المتصفح لا يدعم تحديد الموقع الجغرافي', true);
      setShowLocationSheet(true);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const long = pos.coords.longitude;
        let displayName = 'موقعي الحالي';
        let country = '';
        let isoCode = '';

        try {
          if (!navigator.onLine) {
            throw new Error('NO_INTERNET');
          }
          const controller = new AbortController();
          const timeoutId = window.setTimeout(() => controller.abort(), 8000);
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${long}&accept-language=ar`,
            { signal: controller.signal }
          );
          window.clearTimeout(timeoutId);
          if (res.ok) {
            const data = (await res.json()) as {
              address?: {
                city?: string;
                town?: string;
                village?: string;
                state?: string;
                country?: string;
                country_code?: string;
              };
            };
            const addr = data.address;
            if (addr) {
              const cityPart = addr.city || addr.town || addr.village || addr.state || '';
              country = addr.country || '';
              isoCode = (addr.country_code || '').toUpperCase();
              displayName = [cityPart, country].filter(Boolean).join('، ') || 'موقع غير معروف';
            }
          } else {
            throw new Error('GEOCODE_FAILED');
          }
        } catch {
          const nearest = findNearestCity(lat, long);
          if (nearest) {
            displayName = `${nearest.city}، ${nearest.country}`;
            country = nearest.countryEn;
            isoCode = nearest.isoCode;
          } else if (!navigator.onLine) {
            setIsLoading(false);
            showNoInternetToast();
            setShowLocationSheet(true);
            return;
          }
        }

        storageService.saveLocation({ lat, long, city: displayName, country, isoCode });
        const times = prayerService.getTimes(lat, long, isoCode);
        setCity(displayName);
        setPrayerTimes(times);
        setIsLoading(false);
        showToast(`تم تحديد موقعك: ${displayName}`);
      },
      (err) => {
        setIsLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          showToast('تم رفض إذن تحديد الموقع. يمكنك البحث عن مدينتك يدوياً.', true);
        } else {
          showToast('تعذر تحديد موقعك الحالي. يرجى المحاولة مرة أخرى.', true);
        }
        setShowLocationSheet(true);
      },
      { enableHighAccuracy: false, timeout: 15000 }
    );
  };

  const handleSelectCity = (selected: WorldCity) => {
    setShowCitySearch(false);
    setCityQuery('');
    const displayName = `${selected.city}، ${selected.country}`;
    storageService.saveLocation({
      lat: selected.lat,
      long: selected.long,
      city: displayName,
      country: selected.countryEn,
      isoCode: selected.isoCode,
    });
    const times = prayerService.getTimes(selected.lat, selected.long, selected.isoCode);
    setCity(displayName);
    setPrayerTimes(times);
    showToast(`تم اختيار: ${selected.city}`);
  };

  const handleUpdateHijriOffset = (delta: number) => {
    setHijriOffset((prev) => {
      const next = prev + delta;
      storageService.saveHijriOffset(next);
      return next;
    });
  };

  const hasPrayerAlert = (prayerKey: string) =>
    alerts.some((a) => a.relativePrayer === prayerKey && a.isActive);

  const handleTogglePrayerAlert = async (
    prayerKey: string,
    prayerName: string,
    prayerDateTime: Date
  ) => {
    if (!checkMasterSwitch()) return;

    const existingIdx = alerts.findIndex((a) => a.relativePrayer === prayerKey);
    if (existingIdx !== -1) {
      const next = alerts.filter((_, idx) => idx !== existingIdx);
      persistAlerts(next);
      showToast(`تم إلغاء تنبيه ${prayerName}`);
      return;
    }

    const granted = await requestBrowserNotificationPermission();
    if (!granted) {
      showToast('يرجى تفعيل الإشعارات للتطبيق من إعدادات المتصفح', true);
      return;
    }

    const notificationId = Math.floor(Date.now() / 1000);
    let triggerDt = new Date(prayerDateTime.getTime());
    if (triggerDt < new Date()) {
      triggerDt = new Date(triggerDt.getTime() + 86400000);
    }

    const newAlert: AlertItem = {
      id: String(notificationId),
      title: prayerName,
      timeDisplay: `مع أذان ${prayerName}`,
      hour: triggerDt.getHours(),
      minute: triggerDt.getMinutes(),
      days: [],
      isActive: true,
      isPrayerBased: true,
      isAlarm: true,
      triggerDateTime: triggerDt.toISOString(),
      relativePrayer: prayerKey,
      offsetMinutes: 0,
      payload: `حان الآن موعد صلاة ${prayerName}`,
    };

    persistAlerts([...alerts, newAlert]);
    showToast(`تم تفعيل منبه ${prayerName}`);
  };

  const openAddAlertModal = (existing?: AlertItem) => {
    if (!checkMasterSwitch()) return;
    if (existing) {
      setEditingAlert(existing);
      const idx = ALERT_CONTENTS.indexOf(existing.title as (typeof ALERT_CONTENTS)[number]);
      setAlertContentIdx(idx >= 0 ? idx : 0);
      setAlertTimeValue(
        `${String(existing.hour).padStart(2, '0')}:${String(existing.minute).padStart(2, '0')}`
      );
      setAlertRepeat(existing.days.length > 0);
    } else {
      setEditingAlert(null);
      setAlertContentIdx(0);
      setAlertTimeValue(getCurrentTimeInputValue());
      setAlertRepeat(true);
    }
    setShowAddAlertDialog(true);
  };

  const handleSaveAlert = async () => {
    const granted = await requestBrowserNotificationPermission();
    if (!granted) {
      showToast('يرجى تفعيل الإشعارات للتطبيق من إعدادات المتصفح', true);
      return;
    }

    const [hourStr, minuteStr] = alertTimeValue.split(':');
    const hour = Math.min(23, Math.max(0, parseInt(hourStr || '0', 10) || 0));
    const minute = Math.min(59, Math.max(0, parseInt(minuteStr || '0', 10) || 0));
    const formattedTime = formatTime12Ar(hour, minute);

    const isAdhanAlert =
      editingAlert !== null &&
      !ALERT_CONTENTS.includes(editingAlert.title as (typeof ALERT_CONTENTS)[number]);

    const title = isAdhanAlert ? editingAlert!.title : ALERT_CONTENTS[alertContentIdx];
    const payload = isAdhanAlert
      ? editingAlert!.payload || `حان الآن موعد صلاة ${title}`
      : ALERT_CONTENTS[alertContentIdx];

    const id = editingAlert ? editingAlert.id : String(Date.now() % 2147483647);

    let newAlert: AlertItem;
    if (alertRepeat) {
      newAlert = {
        id,
        title,
        timeDisplay: formattedTime,
        hour,
        minute,
        days: [...DAY_MAP],
        isActive: true,
        isPrayerBased: isAdhanAlert,
        isAlarm: isAdhanAlert,
        triggerDateTime: null,
        relativePrayer: editingAlert?.relativePrayer ?? null,
        offsetMinutes: 0,
        payload,
      };
    } else {
      const now = new Date();
      const triggerDt = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute);
      if (triggerDt < now) {
        triggerDt.setDate(triggerDt.getDate() + 1);
      }
      newAlert = {
        id,
        title,
        timeDisplay: `${formattedTime} (مرة واحدة)`,
        hour,
        minute,
        days: [],
        isActive: true,
        isPrayerBased: isAdhanAlert,
        isAlarm: isAdhanAlert,
        triggerDateTime: triggerDt.toISOString(),
        relativePrayer: editingAlert?.relativePrayer ?? null,
        offsetMinutes: 0,
        payload,
      };
    }

    const next = editingAlert
      ? alerts.map((a) => (a.id === editingAlert.id ? newAlert : a))
      : [...alerts, newAlert];

    persistAlerts(next);
    setShowAddAlertDialog(false);
    setEditingAlert(null);
    showToast('تم حفظ التنبيه');
  };

  const handleDeleteAlert = (id: string) => {
    persistAlerts(alerts.filter((a) => a.id !== id));
    showToast('تم حذف التنبيه');
  };

  const handleToggleAlert = async (alert: AlertItem, isActive: boolean) => {
    if (isActive && !checkMasterSwitch()) return;
    if (isActive) {
      const granted = await requestBrowserNotificationPermission();
      if (!granted) {
        showToast('يرجى تفعيل الإشعارات للتطبيق من إعدادات المتصفح', true);
        return;
      }
    }
    const next = alerts.map((a) => (a.id === alert.id ? { ...a, isActive } : a));
    persistAlerts(next);
  };

  const handlePreviewSound = (soundId: string) => {
    if (playingSound === soundId) {
      stopPreviewAudio();
      return;
    }
    stopPreviewAudio();
    const audio = new Audio(`/alert_sounds/${soundId}.mp3`);
    audio.onended = () => {
      setPlayingSound(null);
      previewAudioRef.current = null;
    };
    previewAudioRef.current = audio;
    setPlayingSound(soundId);
    audio.play().catch(() => {
      setPlayingSound(null);
      showToast('تعذر تشغيل ملف الصوت', true);
    });
  };

  const handleSaveSound = () => {
    storageService.saveSelectedAdhanSound(selectedSound);
    stopPreviewAudio();
    setShowSoundDialog(false);
    showToast('تم حفظ صوت الأذان');
  };

  const filteredCities = useMemo(() => prayerService.searchCities(cityQuery), [cityQuery]);

  const prayers = prayerTimes
    ? [
        {
          name: 'الفجر',
          key: 'Fajr',
          time: prayerService.formatPrayerTime(prayerTimes.fajr),
          dateTime: prayerTimes.fajr,
          icon: <Moon className="w-6 h-6" />,
          type: Prayer.Fajr,
        },
        {
          name: 'الشروق',
          key: 'Sunrise',
          time: prayerService.formatPrayerTime(prayerTimes.sunrise),
          dateTime: prayerTimes.sunrise,
          icon: <Sunrise className="w-6 h-6" />,
          type: Prayer.Sunrise,
        },
        {
          name: 'الظهر',
          key: 'Dhuhr',
          time: prayerService.formatPrayerTime(prayerTimes.dhuhr),
          dateTime: prayerTimes.dhuhr,
          icon: <Sun className="w-6 h-6" />,
          type: Prayer.Dhuhr,
        },
        {
          name: 'العصر',
          key: 'Asr',
          time: prayerService.formatPrayerTime(prayerTimes.asr),
          dateTime: prayerTimes.asr,
          icon: <Cloud className="w-6 h-6" />,
          type: Prayer.Asr,
        },
        {
          name: 'المغرب',
          key: 'Maghrib',
          time: prayerService.formatPrayerTime(prayerTimes.maghrib),
          dateTime: prayerTimes.maghrib,
          icon: <Sunset className="w-6 h-6" />,
          type: Prayer.Maghrib,
        },
        {
          name: 'العشاء',
          key: 'Isha',
          time: prayerService.formatPrayerTime(prayerTimes.isha),
          dateTime: prayerTimes.isha,
          icon: <Moon className="w-6 h-6 fill-current" />,
          type: Prayer.Isha,
        },
      ]
    : [];

  const nextPrayer = prayerTimes ? prayerTimes.nextPrayer(new Date()) : Prayer.None;
  const isEditingAdhanAlert =
    editingAlert !== null &&
    !ALERT_CONTENTS.includes(editingAlert.title as (typeof ALERT_CONTENTS)[number]);

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] flex flex-col pb-24 lg:pb-14">
      <div className="lg:hidden">
        <AppBar
          title="التنبيهات والمواقيت"
          onBack={onBack}
          actions={
            city ? (
              <button
                type="button"
                onClick={() => setShowSettingsDialog(true)}
                aria-label="الإعدادات"
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <Settings className="w-5 h-5" />
              </button>
            ) : null
          }
        />
      </div>

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center py-24">
          <div className="w-9 h-9 border-2 border-[var(--line)] border-t-[var(--primary)] rounded-full animate-spin" />
        </div>
      ) : (
        <div className="flex-1 flex flex-col max-w-5xl w-full mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-6">
          <div className="hidden lg:flex items-end justify-between gap-4">
            <div>
              <h1 className="font-amiri font-bold text-4xl">مواقيت الصلاة والتنبيهات</h1>
              <p className="text-sm text-[var(--ink-muted)] mt-1">
                اختر مدينتك، فعّل منبه الأذان لكل صلاة، أو أضف تذكيرات يومية مخصصة.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'qibla' })}
                  className="h-10 px-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-sm font-medium inline-flex items-center gap-1.5 hover:bg-[var(--surface-muted)] cursor-pointer whitespace-nowrap"
                >
                  <Compass className="w-4 h-4 text-[var(--brass)]" />
                  <span>اتجاه القبلة</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowSettingsDialog(true)}
                className="h-10 px-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-sm font-medium inline-flex items-center gap-1.5 hover:bg-[var(--surface-muted)] cursor-pointer whitespace-nowrap"
              >
                <Settings className="w-4 h-4" />
                <span>الموقع والأذان</span>
              </button>
              <button
                type="button"
                onClick={() => openAddAlertModal()}
                className="h-10 px-4 rounded-xl bg-[var(--primary)] text-white dark:text-[#0B1210] text-sm font-bold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>تنبيه جديد</span>
              </button>
            </div>
          </div>

          {/* Prayer Dashboard */}
          <div>
            <div className="rounded-2xl bg-[#0B3F35] border border-[var(--line)] p-5 sm:p-7 text-white shadow-sm">
              {!prayerTimes ? (
                <div className="py-8 text-center">
                  <p className="font-tajawal text-base text-white/95 mb-4">
                    الرجاء تحديد الموقع لعرض مواقيت الصلاة
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowLocationSheet(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#004D40] font-tajawal font-bold text-sm hover:bg-white/90 transition-colors cursor-pointer"
                  >
                    <MapPin className="w-4 h-4" />
                    تحديد الموقع
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-tajawal font-bold text-base sm:text-lg text-white">
                        {prayerService.getHijriDate(hijriOffset)}
                      </div>
                      <div className="font-tajawal text-xs sm:text-sm text-white/75 mt-0.5">
                        {prayerService.getGregorianDate()}
                      </div>
                      <div className="font-tajawal text-xs text-white/80 mt-1 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{city ?? 'لم يتم تحديد الموقع'}</span>
                      </div>
                    </div>
                    <div className="shrink-0 bg-white/20 px-3 py-1.5 rounded-full font-tajawal font-bold text-xs text-white">
                      {prayerService.getTimeUntilNextPrayer(prayerTimes)}
                    </div>
                  </div>

                  <div className="mt-5 flex overflow-x-auto gap-2 pb-1 sm:grid sm:grid-cols-6 sm:overflow-visible">
                    {prayers.map((p) => {
                      const isActive = p.type === nextPrayer;
                      const alertOn = hasPrayerAlert(p.key);
                      return (
                        <div
                          key={p.key}
                          className={`min-w-[82px] sm:min-w-0 flex flex-col items-center py-2.5 px-2 rounded-[15px] transition-colors ${
                            isActive ? 'bg-white text-teal-700 shadow-sm' : 'text-white'
                          }`}
                        >
                          <div className={isActive ? 'text-teal-700' : 'text-white/80'}>
                            {p.icon}
                          </div>
                          <div
                            className={`font-tajawal font-bold text-sm mt-2 ${
                              isActive ? 'text-teal-700' : 'text-white'
                            }`}
                          >
                            {p.name}
                          </div>
                          <div
                            className={`font-tajawal text-xs mt-1 tabular-nums ${
                              isActive ? 'text-teal-700' : 'text-white/80'
                            }`}
                          >
                            {p.time}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleTogglePrayerAlert(p.key, p.name, p.dateTime)}
                            aria-label={alertOn ? `إلغاء تنبيه ${p.name}` : `تفعيل تنبيه ${p.name}`}
                            className="mt-2 p-1 rounded-full hover:bg-black/10 transition-colors cursor-pointer"
                          >
                            {alertOn ? (
                              <BellRing
                                className={`w-5 h-5 ${
                                  isActive ? 'text-teal-700' : 'text-amber-300'
                                }`}
                              />
                            ) : (
                              <Bell
                                className={`w-5 h-5 ${
                                  isActive ? 'text-teal-700/50' : 'text-white/55'
                                }`}
                              />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Mobile Quick Actions Row */}
          <div className="flex lg:hidden items-center gap-2">
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate({ name: 'qibla' })}
                className="flex-1 h-10 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Compass className="w-4 h-4 text-[var(--brass)]" />
                <span>اتجاه القبلة</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => openAddAlertModal()}
              className="flex-1 h-10 rounded-xl bg-[var(--primary)] text-white dark:text-[#0B1210] text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>تنبيه جديد</span>
            </button>
          </div>

          {/* Alerts List Panel */}
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 flex flex-col">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--line)]">
              <h2 className="font-bold text-base">تنبيهاتي</h2>
              <span className="text-xs text-[var(--ink-muted)] tabular-nums">
                {alerts.length} تنبيه
              </span>
            </div>

            {alerts.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-12 text-[var(--ink-muted)]">
                <Bell className="w-10 h-10 mb-3 opacity-40" />
                <p className="text-sm">لا توجد تنبيهات محفوظة حالياً</p>
              </div>
            ) : (
              <div className="space-y-3">
                {alerts.map((alert) => {
                  const canEdit = !alert.relativePrayer;
                  return (
                    <div
                      key={alert.id}
                      onClick={() => {
                        if (canEdit) openAddAlertModal(alert);
                      }}
                      className={`flex items-center gap-3 p-3.5 rounded-xl bg-[var(--canvas)] border border-[var(--line)] transition-colors ${
                        canEdit ? 'cursor-pointer hover:border-[var(--primary)]/40' : ''
                      }`}
                    >
                      <div className="w-10 h-10 rounded-lg bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center shrink-0">
                        {getAlertIcon(alert)}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-sm text-[var(--ink)] truncate">
                          {alert.title}
                        </div>
                        <div className="text-xs text-[var(--ink-muted)] truncate">
                          {alert.timeDisplay}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteAlert(alert.id);
                        }}
                        aria-label={`حذف ${alert.title}`}
                        className="p-2 rounded-full text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={alert.isActive}
                        aria-label={`تبديل ${alert.title}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleAlert(alert, !alert.isActive);
                        }}
                        className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                          alert.isActive ? 'bg-[#004D40]' : 'bg-gray-300'
                        }`}
                      >
                        <span
                          className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-all ${
                            alert.isActive ? 'left-1' : 'right-1'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Desktop/Mobile add handled inside header and mobile action row */}

      {/* Settings Dialog */}
      <Modal open={showSettingsDialog} onClose={() => setShowSettingsDialog(false)}>
        <div className="bg-white p-6">
          <h3 className="font-tajawal font-bold text-xl text-center text-gray-900 mb-5">
            الإعدادات
          </h3>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                setShowSettingsDialog(false);
                setShowLocationSheet(true);
              }}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer text-right"
            >
              <MapPin className="w-5 h-5 text-[#004D40]" />
              <span className="font-tajawal font-medium text-gray-800">
                تغيير إعدادات الموقع
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowSettingsDialog(false);
                setShowHijriDialog(true);
              }}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer text-right"
            >
              <CalendarDays className="w-5 h-5 text-[#004D40]" />
              <span className="font-tajawal font-medium text-gray-800">
                تأكيد التاريخ الهجري
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowSettingsDialog(false);
                setSelectedSound(storageService.getSelectedAdhanSound());
                setShowSoundDialog(true);
              }}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer text-right"
            >
              <Music className="w-5 h-5 text-[#004D40]" />
              <span className="font-tajawal font-medium text-gray-800">
                تغيير صوت الأذان
              </span>
            </button>
          </div>
          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={() => setShowSettingsDialog(false)}
              className="px-6 py-2 font-tajawal font-bold text-[#004D40] hover:bg-[#004D40]/10 rounded-xl transition-colors cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        </div>
      </Modal>

      {/* Location Setup Sheet */}
      <Modal
        open={showLocationSheet}
        onClose={() => {
          if (city) setShowLocationSheet(false);
        }}
        alignBottom
        disableBackdropClose={!city}
      >
        <div className="bg-[#F5F7F9] p-6 text-center">
          <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mb-6" />
          <div className="w-20 h-20 rounded-full bg-[#004D40]/10 text-[#004D40] flex items-center justify-center mx-auto mb-4">
            <MapPin className="w-10 h-10" />
          </div>
          <h3 className="font-tajawal font-bold text-2xl text-gray-900">تحديد الموقع</h3>
          <p className="font-tajawal text-sm text-gray-500 mt-1.5 mb-7">
            لمعرفة مواقيت الصلاة بدقة
          </p>

          <button
            type="button"
            onClick={handleUseCurrentLocation}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-[#004D40] hover:bg-[#00695C] text-white font-tajawal font-bold transition-colors cursor-pointer mb-3"
          >
            <LocateFixed className="w-5 h-5" />
            استخدم موقعي الحالي
          </button>

          <button
            type="button"
            onClick={() => {
              setShowLocationSheet(false);
              setShowCitySearch(true);
            }}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl border border-[#004D40] text-[#004D40] hover:bg-[#004D40]/5 font-tajawal font-bold transition-colors cursor-pointer"
          >
            <Search className="w-5 h-5" />
            بحث عن مدينة
          </button>
        </div>
      </Modal>

      {/* City Search Sheet */}
      <Modal
        open={showCitySearch}
        onClose={() => {
          setShowCitySearch(false);
          setCityQuery('');
        }}
        alignBottom
        maxWidthClass="max-w-lg"
      >
        <div className="bg-[#F5F7F9] flex flex-col max-h-[85vh]">
          <div className="p-4 pb-3 border-b border-gray-200 bg-white">
            <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mb-3" />
            <div className="flex items-center justify-between mb-3">
              <div className="w-8" />
              <h3 className="font-tajawal font-bold text-xl text-gray-900">بحث عن مدينة</h3>
              <button
                type="button"
                onClick={() => {
                  setShowCitySearch(false);
                  setCityQuery('');
                }}
                aria-label="إغلاق"
                className="p-1.5 rounded-full text-gray-500 hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="relative">
              <Search className="w-5 h-5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder="اكتب اسم المدينة..."
                className="w-full bg-gray-100 rounded-xl pr-10 pl-9 py-3 font-tajawal text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#004D40]/40"
              />
              {cityQuery && (
                <button
                  type="button"
                  onClick={() => setCityQuery('')}
                  aria-label="مسح"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto bg-white">
            {filteredCities.length === 0 ? (
              <div className="py-16 text-center text-gray-400">
                <MapPinOff className="w-14 h-14 mx-auto mb-3 opacity-60" />
                <p className="font-tajawal text-base text-gray-500">لم يتم العثور على نتائج</p>
              </div>
            ) : (
              <ul className="divide-y divide-gray-100 px-3">
                {filteredCities.map((c, idx) => (
                  <li key={`${c.isoCode}-${c.cityEn}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => handleSelectCity(c)}
                      className="w-full flex items-center gap-3 py-3 px-2 hover:bg-gray-50 transition-colors cursor-pointer text-right"
                    >
                      <div className="w-9 h-9 rounded-full bg-[#004D40]/10 text-[#004D40] flex items-center justify-center shrink-0">
                        <Building2 className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-tajawal font-semibold text-gray-900 truncate">
                          {c.city}
                        </div>
                        <div className="font-tajawal text-xs text-gray-500 truncate">
                          {c.country} - {c.cityEn}
                        </div>
                      </div>
                      <ChevronLeft className="w-4 h-4 text-gray-400 shrink-0" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </Modal>

      {/* Hijri Adjustment Dialog */}
      <Modal open={showHijriDialog} onClose={() => setShowHijriDialog(false)}>
        <div className="bg-white p-6 text-center">
          <h3 className="font-tajawal font-bold text-xl text-gray-900">تعديل التاريخ الهجري</h3>
          <p className="font-tajawal text-sm text-gray-500 mt-2 mb-5">
            قم بزيادة أو إنقاص الأيام للمطابقة مع الرؤية الشرعية
          </p>

          <div className="flex items-center justify-center gap-5 mb-5">
            <button
              type="button"
              onClick={() => handleUpdateHijriOffset(-1)}
              aria-label="إنقاص يوم"
              className="p-1 text-[#004D40] hover:bg-[#004D40]/10 rounded-full transition-colors cursor-pointer"
            >
              <MinusCircle className="w-9 h-9" />
            </button>
            <span className="font-tajawal text-2xl font-bold text-gray-900 min-w-[48px] tabular-nums" dir="ltr">
              {hijriOffset > 0 ? `+${hijriOffset}` : hijriOffset}
            </span>
            <button
              type="button"
              onClick={() => handleUpdateHijriOffset(1)}
              aria-label="زيادة يوم"
              className="p-1 text-[#004D40] hover:bg-[#004D40]/10 rounded-full transition-colors cursor-pointer"
            >
              <PlusCircle className="w-9 h-9" />
            </button>
          </div>

          <div className="bg-[#004D40]/10 rounded-xl p-3 mb-5">
            <div className="font-tajawal text-xs font-bold text-gray-600 mb-1">
              التاريخ الهجري المعدل:
            </div>
            <div className="font-tajawal text-base font-bold text-[#004D40]">
              {prayerService.getHijriDate(hijriOffset)}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowHijriDialog(false)}
            className="px-8 py-2.5 rounded-xl bg-[#004D40] hover:bg-[#00695C] text-white font-tajawal font-bold transition-colors cursor-pointer"
          >
            حفظ
          </button>
        </div>
      </Modal>

      {/* Sound Selection Dialog */}
      <Modal
        open={showSoundDialog}
        onClose={() => {
          stopPreviewAudio();
          setShowSoundDialog(false);
        }}
      >
        <div className="bg-white p-6">
          <h3 className="font-tajawal font-bold text-xl text-center text-gray-900 mb-4">
            اختر صوت الأذان
          </h3>
          <div className="space-y-1.5">
            {ADHAN_SOUNDS.map((sound) => {
              const isSelected = selectedSound === sound.id;
              const isPlaying = playingSound === sound.id;
              return (
                <div
                  key={sound.id}
                  onClick={() => setSelectedSound(sound.id)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                    isSelected ? 'bg-[#004D40]/10' : 'hover:bg-gray-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePreviewSound(sound.id);
                    }}
                    aria-label={isPlaying ? 'إيقاف المعاينة' : 'معاينة الصوت'}
                    className="text-[#004D40] hover:scale-105 transition-transform cursor-pointer"
                  >
                    {isPlaying ? (
                      <StopCircle className="w-7 h-7" />
                    ) : (
                      <PlayCircle className="w-7 h-7" />
                    )}
                  </button>
                  <span className="font-tajawal font-medium text-gray-900 flex-1">
                    {sound.name}
                  </span>
                  {isSelected && <CheckCircle2 className="w-5 h-5 text-green-600" />}
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-3 mt-6">
            <button
              type="button"
              onClick={() => {
                stopPreviewAudio();
                setShowSoundDialog(false);
              }}
              className="flex-1 py-2.5 rounded-xl font-tajawal font-bold text-gray-500 hover:bg-gray-100 transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={handleSaveSound}
              className="flex-1 py-2.5 rounded-xl bg-[#004D40] hover:bg-[#00695C] text-white font-tajawal font-bold transition-colors cursor-pointer"
            >
              حفظ
            </button>
          </div>
        </div>
      </Modal>

      {/* Add / Edit Alert Dialog */}
      <Modal
        open={showAddAlertDialog}
        onClose={() => {
          setShowAddAlertDialog(false);
          setEditingAlert(null);
        }}
      >
        <div className="bg-white p-6 overflow-y-auto">
          <h3 className="font-tajawal font-bold text-xl text-center text-gray-900 mb-5">
            {editingAlert ? 'تعديل التنبيه' : 'إضافة إشعار جديد'}
          </h3>

          {!isEditingAdhanAlert && (
            <div className="mb-5">
              <p className="font-tajawal font-bold text-sm text-gray-800 mb-2.5">
                اختر الصفحة التي سيفتح التطبيق عليها:
              </p>
              <div className="flex flex-wrap gap-2">
                {ALERT_CONTENTS.map((label, idx) => {
                  const active = alertContentIdx === idx;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setAlertContentIdx(idx)}
                      className={`px-3.5 py-2 rounded-xl font-tajawal text-sm font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#004D40] text-white'
                          : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mb-5">
            <label
              htmlFor="alert-time-input"
              className="block font-tajawal font-bold text-sm text-gray-800 mb-2"
            >
              اختر الوقت:
            </label>
            <input
              id="alert-time-input"
              type="time"
              value={alertTimeValue}
              onChange={(e) => setAlertTimeValue(e.target.value)}
              dir="ltr"
              className="w-full py-3.5 px-4 rounded-xl bg-gray-100 text-center font-tajawal text-2xl font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#004D40]/40"
            />
          </div>

          <div className="flex items-center justify-between px-3.5 py-3 rounded-xl bg-gray-100 mb-6">
            <span className="font-tajawal font-bold text-sm text-gray-900">
              تكرار التنبيه
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={alertRepeat}
              onClick={() => setAlertRepeat((v) => !v)}
              className={`relative w-12 h-7 rounded-full transition-colors cursor-pointer ${
                alertRepeat ? 'bg-[#004D40]' : 'bg-gray-300'
              }`}
            >
              <span
                className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-all ${
                  alertRepeat ? 'left-1' : 'right-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setShowAddAlertDialog(false);
                setEditingAlert(null);
              }}
              className="flex-1 py-2.5 rounded-xl font-tajawal font-bold text-gray-500 hover:bg-gray-100 transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={handleSaveAlert}
              className="flex-1 py-2.5 rounded-xl bg-[#004D40] hover:bg-[#00695C] text-white font-tajawal font-bold transition-colors cursor-pointer"
            >
              حفظ التنبيه
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
