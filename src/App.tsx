import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AudioPlayerWidget } from './components/AudioPlayerWidget';
import { DesktopTopBar, MobileBottomNav } from './components/NavChrome';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SettingsProvider, useSettings } from './context/SettingsContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { AzkarDetailScreen } from './screens/AzkarDetailScreen';
import { AzkarScreen } from './screens/AzkarScreen';
import { DownloadedSurahsScreen } from './screens/DownloadedSurahsScreen';
import { HadithChaptersScreen } from './screens/HadithChaptersScreen';
import { HadithFavoritesScreen } from './screens/HadithFavoritesScreen';
import { HadithLibraryScreen } from './screens/HadithLibraryScreen';
import { HadithListScreen } from './screens/HadithListScreen';
import { HomeScreen } from './screens/HomeScreen';
import { NotificationsScreen } from './screens/NotificationsScreen';
import { PrayerAlarmScreen } from './screens/PrayerAlarmScreen';
import { QiblaScreen } from './screens/QiblaScreen';
import { QuranReadingScreen } from './screens/QuranReadingScreen';
import { QuranScreen } from './screens/QuranScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { TafsirScreen } from './screens/TafsirScreen';
import { TasbeehScreen } from './screens/TasbeehScreen';
import { quranService } from './services/quranService';
import { storageService } from './services/storageService';
import { wirdService } from './services/wirdService';
import { AppRoute } from './types/models';

function routeFromPayload(payload: string): AppRoute {
  if (payload === 'ورد القرآن') {
    const lastPage = wirdService.getLastPage() ?? 1;
    return { name: 'quran-read', initialPage: lastPage, isWirdMode: true };
  }
  if (payload === 'القرآن') return { name: 'quran' };
  if (payload === 'أذكار الصباح' || payload === 'أذكار المساء' || payload === 'أذكار') {
    return { name: 'azkar' };
  }
  if (payload === 'أحاديث') return { name: 'hadith' };
  return { name: 'home' };
}

const AppShell: React.FC = () => {
  const [stack, setStack] = useState<AppRoute[]>([{ name: 'home' }]);
  const [focusModeActive, setFocusModeActive] = useState(false);
  const { notificationsEnabled } = useSettings();
  const { showToast } = useToast();
  const triggeredKeysRef = useRef<Set<string>>(new Set());

  const currentRoute = stack[stack.length - 1];

  // Preload offline Uthmanic Quran JSON quietly for instant navigation and search
  useEffect(() => {
    quranService.preload();
  }, []);

  const navigate = useCallback((route: AppRoute) => {
    setFocusModeActive(false);
    setStack((prev) => {
      const top = prev[prev.length - 1];
      if (top.name === route.name && (route.name === 'home' || route.name === 'quran' || route.name === 'azkar' || route.name === 'hadith' || route.name === 'alerts')) {
        return prev;
      }
      return [...prev, route];
    });
    window.scrollTo({ top: 0 });
  }, []);

  const goBack = useCallback(() => {
    setFocusModeActive(false);
    setStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : [{ name: 'home' }]));
    window.scrollTo({ top: 0 });
  }, []);

  // In-app alert scheduler checking active alerts every 15 seconds while open
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!notificationsEnabled) return;
      const now = new Date();
      const hour = now.getHours();
      const minute = now.getMinutes();
      const dateStamp = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}-${hour}:${minute}`;
      const alerts = storageService.loadAlerts();
      let changed = false;

      for (const alert of alerts) {
        if (!alert.isActive) continue;
        if (alert.hour !== hour || alert.minute !== minute) continue;

        const key = `${alert.id}:${dateStamp}`;
        if (triggeredKeysRef.current.has(key)) continue;
        triggeredKeysRef.current.add(key);

        if (alert.days.length === 0 && !alert.relativePrayer) {
          alert.isActive = false;
          alert.triggerDateTime = null;
          changed = true;
        }

        if (alert.isAlarm && alert.relativePrayer) {
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            try {
              const n = new Notification(alert.title, {
                body: `حان الآن موعد صلاة ${alert.title}`,
                icon: '/icon.png',
              });
              n.onclick = () => {
                window.focus();
                navigate({
                  name: 'alarm',
                  prayerName: alert.title,
                  notificationId: alert.id,
                });
              };
            } catch {
              // ignore browser notification failure
            }
          }
          navigate({
            name: 'alarm',
            prayerName: alert.title,
            notificationId: alert.id,
          });
        } else {
          showToast(`حان الآن موعد ${alert.title}`);
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            try {
              const n = new Notification(alert.title, {
                body: `حان الآن موعد ${alert.title}`,
                icon: '/icon.png',
              });
              n.onclick = () => {
                window.focus();
                navigate(routeFromPayload(alert.payload));
              };
            } catch {
              // ignore browser notification failure
            }
          }
        }
      }

      if (changed) {
        storageService.saveAlerts(alerts);
      }
    }, 15000);

    return () => window.clearInterval(timer);
  }, [notificationsEnabled, navigate, showToast]);

  const hideChrome = currentRoute.name === 'alarm' || (currentRoute.name === 'quran-read' && focusModeActive);

  const renderScreen = () => {
    switch (currentRoute.name) {
      case 'home':
        return <HomeScreen onNavigate={navigate} />;
      case 'quran':
        return <QuranScreen onBack={goBack} onNavigate={navigate} />;
      case 'quran-read':
        return (
          <QuranReadingScreen
            initialPage={currentRoute.initialPage}
            isWirdMode={currentRoute.isWirdMode}
            focusAyah={currentRoute.focusAyah}
            onBack={goBack}
            onFocusModeChange={setFocusModeActive}
          />
        );
      case 'tafsir':
        return (
          <TafsirScreen
            surahNumber={currentRoute.surahNumber}
            surahName={currentRoute.surahName}
            filterPageNumber={currentRoute.filterPageNumber}
            onBack={goBack}
          />
        );
      case 'downloaded-surahs':
        return <DownloadedSurahsScreen reciter={currentRoute.reciter} onBack={goBack} />;
      case 'hadith':
        return <HadithLibraryScreen onBack={goBack} onNavigate={navigate} />;
      case 'hadith-chapters':
        return (
          <HadithChaptersScreen
            book={currentRoute.book}
            bookId={currentRoute.bookId}
            onBack={goBack}
            onNavigate={navigate}
          />
        );
      case 'hadith-list':
        return (
          <HadithListScreen
            chapter={currentRoute.chapter}
            bookTitle={currentRoute.bookTitle}
            onBack={goBack}
          />
        );
      case 'hadith-favorites':
        return <HadithFavoritesScreen onBack={goBack} />;
      case 'azkar':
        return <AzkarScreen onBack={goBack} onNavigate={navigate} />;
      case 'azkar-detail':
        return (
          <AzkarDetailScreen
            title={currentRoute.title}
            azkarList={currentRoute.azkarList}
            onBack={goBack}
          />
        );
      case 'tasbeeh':
        return <TasbeehScreen onBack={goBack} />;
      case 'alerts':
        return <NotificationsScreen onBack={goBack} onNavigate={navigate} />;
      case 'qibla':
        return <QiblaScreen onBack={goBack} onNavigate={navigate} />;
      case 'settings':
        return <SettingsScreen onBack={goBack} />;
      case 'alarm':
        return <PrayerAlarmScreen prayerName={currentRoute.prayerName} onStop={goBack} />;
    }
  };

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] font-tajawal transition-colors">
      <DesktopTopBar currentRoute={currentRoute} onNavigate={navigate} hidden={hideChrome} />
      {renderScreen()}
      <AudioPlayerWidget />
      <OfflineIndicator />
      <MobileBottomNav currentRoute={currentRoute} onNavigate={navigate} hidden={hideChrome} />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <SettingsProvider>
      <ToastProvider>
        <AppShell />
      </ToastProvider>
    </SettingsProvider>
  );
};

export default App;
