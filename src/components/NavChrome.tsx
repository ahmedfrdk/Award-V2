import React from 'react';
import {
  BookOpen,
  Clock,
  HandHeart,
  Home,
  Library,
  Moon,
  Settings,
  Sun,
} from 'lucide-react';
import { AppRoute } from '../types/models';
import { useSettings } from '../context/SettingsContext';
import { PWAInstallButton } from './PWAInstallButton';

interface NavChromeProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  hidden?: boolean;
}

type NavTabId = 'home' | 'quran' | 'azkar' | 'hadith' | 'alerts';

const NAV_ITEMS: Array<{
  id: NavTabId;
  label: string;
  route: AppRoute;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'home', label: 'الرئيسية', route: { name: 'home' }, icon: Home },
  { id: 'quran', label: 'القرآن', route: { name: 'quran' }, icon: BookOpen },
  { id: 'azkar', label: 'الأذكار', route: { name: 'azkar' }, icon: HandHeart },
  { id: 'hadith', label: 'الحديث', route: { name: 'hadith' }, icon: Library },
  { id: 'alerts', label: 'المواقيت', route: { name: 'alerts' }, icon: Clock },
];

function getActiveTab(route: AppRoute): NavTabId | null {
  switch (route.name) {
    case 'home':
      return 'home';
    case 'quran':
    case 'quran-read':
    case 'tafsir':
    case 'downloaded-surahs':
      return 'quran';
    case 'azkar':
    case 'azkar-detail':
    case 'tasbeeh':
      return 'azkar';
    case 'hadith':
    case 'hadith-chapters':
    case 'hadith-list':
    case 'hadith-favorites':
      return 'hadith';
    case 'alerts':
    case 'qibla':
      return 'alerts';
    default:
      return null;
  }
}

export const DesktopTopBar: React.FC<NavChromeProps> = ({
  currentRoute,
  onNavigate,
  hidden = false,
}) => {
  const { resolvedDark, toggleDarkQuick } = useSettings();
  if (hidden) return null;

  const activeTab = getActiveTab(currentRoute);

  return (
    <header className="hidden lg:block sticky top-0 z-30 h-16 border-b border-[var(--line)] bg-[var(--canvas)]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto h-full px-6 grid grid-cols-3 items-center">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center justify-start">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'home' })}
            className="flex items-center gap-2.5 text-[var(--ink)] hover:opacity-80 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="text-[var(--primary)] shrink-0"
            >
              <rect
                x="5"
                y="5"
                width="14"
                height="14"
                rx="1.5"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <rect
                x="5"
                y="5"
                width="14"
                height="14"
                rx="1.5"
                transform="rotate(45 12 12)"
                stroke="var(--brass)"
                strokeWidth="1.5"
              />
              <circle cx="12" cy="12" r="2.2" fill="currentColor" />
            </svg>
            <span className="font-amiri font-bold text-2xl leading-none tracking-tight">
              أوراد
            </span>
          </button>
        </div>

        {/* Zone 2: Single-line Center Navigation */}
        <nav
          aria-label="التنقل الرئيسي"
          className="flex items-center justify-center gap-1 h-full"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.route)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative h-full px-4 flex items-center text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[var(--primary)] font-bold'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute bottom-0 right-3 left-3 h-[2px] bg-[var(--primary)] rounded-t-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Install, Theme & Settings Utilities */}
        <div className="flex items-center justify-end gap-1.5">
          <PWAInstallButton variant="compact" />
          <button
            type="button"
            onClick={toggleDarkQuick}
            aria-label={resolvedDark ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
            title={resolvedDark ? 'الوضع النهاري' : 'الوضع الليلي'}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer shrink-0"
          >
            {resolvedDark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'settings' })}
            aria-label="الإعدادات"
            title="الإعدادات"
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              currentRoute.name === 'settings'
                ? 'bg-[var(--primary-soft)] text-[var(--primary)]'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)]'
            }`}
          >
            <Settings className="w-[18px] h-[18px]" />
          </button>
        </div>
      </div>
    </header>
  );
};

export const MobileBottomNav: React.FC<NavChromeProps> = ({
  currentRoute,
  onNavigate,
  hidden = false,
}) => {
  if (hidden) return null;

  const activeTab = getActiveTab(currentRoute);

  return (
    <nav
      aria-label="التنقل السفلي"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 border-t border-[var(--line)] bg-[var(--surface)]/95 backdrop-blur-md"
    >
      <div className="h-full max-w-lg mx-auto grid grid-cols-5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.route)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors cursor-pointer ${
                isActive ? 'text-[var(--primary)]' : 'text-[var(--ink-muted)]'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 right-4 left-4 h-[2px] bg-[var(--primary)] rounded-b-full" />
              )}
              <Icon className="w-5 h-5" />
              <span className={`text-[11px] leading-none whitespace-nowrap ${isActive ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
