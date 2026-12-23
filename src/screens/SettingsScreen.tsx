import React, { useState } from 'react';
import {
  Bell,
  BellOff,
  BookOpen,
  Check,
  ChevronLeft,
  HandHeart,
  Info,
  Library,
  Mail,
  Monitor,
  Moon,
  Palette,
  Quote,
  RefreshCw,
  Share2,
  Sun,
} from 'lucide-react';
import { AppBar } from '../components/AppBar';
import { Modal } from '../components/Modal';
import {
  getQuranFontMeta,
  QURAN_FONTS,
  QURAN_PAPER_THEMES,
  useSettings,
} from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { QuranPaperMode, ThemeMode } from '../types/models';
import { wirdService } from '../services/wirdService';

interface SettingsScreenProps {
  onBack: () => void;
}

const PAPER_MODES: QuranPaperMode[] = ['parchment', 'crisp', 'sepia', 'night'];

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onBack }) => {
  const {
    themeMode,
    setThemeMode,
    notificationsEnabled,
    toggleNotifications,
    quranFontSize,
    setQuranFontSize,
    quranFontId,
    setQuranFontId,
    quranPaperMode,
    setQuranPaperMode,
    quranReadingMode,
    setQuranReadingMode,
    tajweedEnabled,
    setTajweedEnabled,
    wirdDailyGoal,
    setWirdDailyGoal,
    resetQuranSettings,
  } = useSettings();
  const { showToast } = useToast();
  const activeFont = getQuranFontMeta(quranFontId);

  const [showAbout, setShowAbout] = useState(false);
  const [showSources, setShowSources] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [message, setMessage] = useState('');

  const handleShare = async () => {
    const text = 'تطبيق أوراد — رفيقك اليومي للقرآن الكريم، الحديث الشريف، الأذكار، ومواقيت الصلاة.';
    if (navigator.share) {
      try {
        await navigator.share({ title: 'أوراد', text });
        return;
      } catch {
        // user cancelled
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast('تم نسخ رسالة المشاركة');
    } catch {
      showToast('تعذر مشاركة التطبيق', true);
    }
  };

  const handleSendContact = () => {
    const trimmed = message.trim();
    if (!trimmed) return;
    window.location.href = `mailto:xrsahm464@gmail.com?subject=${encodeURIComponent(
      'رسالة تواصل من تطبيق أوراد'
    )}&body=${encodeURIComponent(trimmed)}`;
    setMessage('');
    setShowContact(false);
  };

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] pb-24 lg:pb-14">
      <div className="lg:hidden">
        <AppBar title="الإعدادات" onBack={onBack} />
      </div>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-6">
        <div className="hidden lg:block">
          <h1 className="font-amiri font-bold text-4xl">الإعدادات</h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            خصص المظهر، تجربة قراءة المصحف، هدف الورد اليومي، والتنبيهات.
          </p>
        </div>

        {/* Theme Mode */}
        <section className="space-y-2.5">
          <h2 className="text-xs font-bold text-[var(--primary)] pr-1">المظهر العام</h2>
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4">
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'light', label: 'نهاري', icon: Sun },
                  { id: 'dark', label: 'ليلي', icon: Moon },
                  { id: 'system', label: 'النظام', icon: Monitor },
                ] as Array<{ id: ThemeMode; label: string; icon: React.FC<{ className?: string }> }>
              ).map((item) => {
                const Icon = item.icon;
                const active = themeMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setThemeMode(item.id)}
                    className={`h-11 rounded-xl border text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)] font-bold'
                        : 'border-[var(--line)] text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Quran Settings */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold text-[var(--primary)]">إعدادات المصحف</h2>
            <button
              type="button"
              onClick={resetQuranSettings}
              className="text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              الافتراضي
            </button>
          </div>

          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] divide-y divide-[var(--line)]">
            <div className="p-4 sm:p-5 space-y-3">
              <div className="text-sm font-bold">لون ورق المصحف</div>
              <div className="grid grid-cols-4 gap-2.5">
                {PAPER_MODES.map((mode) => {
                  const t = QURAN_PAPER_THEMES[mode];
                  const active = quranPaperMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setQuranPaperMode(mode)}
                      className={`flex flex-col items-center gap-2 p-2.5 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'border-[var(--primary)] ring-1 ring-[var(--primary)]'
                          : 'border-[var(--line)] hover:bg-[var(--surface-muted)]'
                      }`}
                    >
                      <span
                        className="w-9 h-9 rounded-full border flex items-center justify-center"
                        style={{ backgroundColor: t.bg, borderColor: t.border }}
                      >
                        {active && (
                          <Check className={`w-4 h-4 ${t.isDark ? 'text-white' : 'text-[#0B4F43]'}`} />
                        )}
                      </span>
                      <span className="text-xs font-medium whitespace-nowrap">{t.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-3">
              <div className="text-sm font-bold">طريقة القراءة الافتراضية</div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setQuranReadingMode('book')}
                  className={`h-10 rounded-xl border text-xs sm:text-sm font-medium cursor-pointer ${
                    quranReadingMode === 'book'
                      ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)] font-bold'
                      : 'border-[var(--line)] text-[var(--ink-muted)]'
                  }`}
                >
                  مصحف حقيقي
                </button>
                <button
                  type="button"
                  onClick={() => setQuranReadingMode('mushaf')}
                  className={`h-10 rounded-xl border text-xs sm:text-sm font-medium cursor-pointer ${
                    quranReadingMode === 'mushaf'
                      ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)] font-bold'
                      : 'border-[var(--line)] text-[var(--ink-muted)]'
                  }`}
                >
                  صفحة متصلة
                </button>
                <button
                  type="button"
                  onClick={() => setQuranReadingMode('verses')}
                  className={`h-10 rounded-xl border text-xs sm:text-sm font-medium cursor-pointer ${
                    quranReadingMode === 'verses'
                      ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)] font-bold'
                      : 'border-[var(--line)] text-[var(--ink-muted)]'
                  }`}
                >
                  آية وتفسير
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Palette className="w-4 h-4 text-[var(--brass)] shrink-0" />
                  <div>
                    <div className="text-sm font-bold">مصحف التجويد الملوّن</div>
                    <div className="text-xs text-[var(--ink-muted)]">
                      إظهار ألوان أحكام التجويد (غنة، مد، إخفاء، قلقلة)
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={tajweedEnabled}
                  onClick={() => setTajweedEnabled(!tajweedEnabled)}
                  className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                    tajweedEnabled ? 'bg-[var(--primary)]' : 'bg-[var(--line)]'
                  }`}
                >
                  <span
                    className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-all ${
                      tajweedEnabled ? 'left-1' : 'right-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-3">
              <div className="text-sm font-bold">خط المصحف الشريف</div>
              <div className="space-y-2">
                {QURAN_FONTS.map((font) => {
                  const active = quranFontId === font.id;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() => setQuranFontId(font.id)}
                      className={`w-full flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-right transition-colors cursor-pointer ${
                        active
                          ? 'border-[var(--primary)] bg-[var(--primary-soft)]'
                          : 'border-[var(--line)] hover:bg-[var(--surface-muted)]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className={`text-sm font-bold ${active ? 'text-[var(--primary)]' : ''}`}>
                          {font.name}
                        </div>
                        <div className="text-xs text-[var(--ink-muted)] truncate">{font.description}</div>
                      </div>
                      <span className={`${font.className} text-xl shrink-0`}>بِسْمِ ٱللَّهِ</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-bold">حجم الخط</span>
                <span className="font-bold tabular-nums text-[var(--primary)]">
                  {Math.round(quranFontSize)}px
                </span>
              </div>
              <input
                type="range"
                min={20}
                max={42}
                step={1}
                value={quranFontSize}
                onChange={(e) => setQuranFontSize(Number(e.target.value))}
                className="w-full accent-[var(--primary)] cursor-pointer"
              />
              <div
                className={`${activeFont.className} text-center py-4 px-4 rounded-xl border border-[var(--line)]`}
                style={{
                  backgroundColor: QURAN_PAPER_THEMES[quranPaperMode].bg,
                  color: QURAN_PAPER_THEMES[quranPaperMode].text,
                  fontSize: `${quranFontSize}px`,
                }}
              >
                بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
              </div>
            </div>
          </div>
        </section>

        {/* Daily Wird Goal */}
        <section className="space-y-2.5">
          <h2 className="text-xs font-bold text-[var(--primary)] pr-1">الورد اليومي</h2>
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-bold">الهدف اليومي (صفحات)</span>
              <span className="font-bold tabular-nums text-[var(--primary)]">
                {wirdDailyGoal} صفحات · ختمة كل {Math.ceil(604 / Math.max(1, wirdDailyGoal))} يوم
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={40}
              value={wirdDailyGoal}
              onChange={(e) => setWirdDailyGoal(Number(e.target.value))}
              className="w-full accent-[var(--primary)] cursor-pointer"
            />
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => {
                  wirdService.resetTodayWird();
                  showToast('تم تصفير عداد صفحات اليوم');
                }}
                className="text-xs text-[var(--ink-muted)] hover:text-red-500 cursor-pointer"
              >
                تصفير عداد اليوم
              </button>
            </div>
          </div>
        </section>

        {/* Notifications */}
        <section className="space-y-2.5">
          <h2 className="text-xs font-bold text-[var(--primary)] pr-1">التنبيهات والإشعارات</h2>
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className={notificationsEnabled ? 'text-[var(--primary)]' : 'text-[var(--ink-muted)]'}>
                {notificationsEnabled ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
              </div>
              <div>
                <div className="font-bold text-sm">تفعيل التنبيهات والأذان</div>
                <div className="text-xs text-[var(--ink-muted)] mt-0.5">
                  إيقاف الإشعارات مؤقتاً مع الاحتفاظ بمواعيدك المحفوظة
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={notificationsEnabled}
              onClick={() => toggleNotifications(!notificationsEnabled)}
              className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                notificationsEnabled ? 'bg-[var(--primary)]' : 'bg-[var(--line)]'
              }`}
            >
              <span
                className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-all ${
                  notificationsEnabled ? 'left-1' : 'right-1'
                }`}
              />
            </button>
          </div>
        </section>

        {/* Support & Info */}
        <section className="space-y-2.5">
          <h2 className="text-xs font-bold text-[var(--primary)] pr-1">الدعم والمصادر</h2>
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden divide-y divide-[var(--line)]">
            <SettingsRow
              icon={<Library className="w-4 h-4" />}
              title="مصادر المحتوى المعتمدة"
              subtitle="القرآن، التفسير الميسر، الحديث، الأذكار، والصوتيات"
              onClick={() => setShowSources(true)}
            />
            <SettingsRow
              icon={<Share2 className="w-4 h-4" />}
              title="مشاركة التطبيق"
              subtitle="شارك الأجر مع من تحب"
              onClick={handleShare}
            />
            <SettingsRow
              icon={<Mail className="w-4 h-4" />}
              title="تواصل معنا"
              subtitle="للاقتراحات والملاحظات"
              onClick={() => setShowContact(true)}
            />
            <SettingsRow
              icon={<Info className="w-4 h-4" />}
              title="عن تطبيق أوراد"
              subtitle="رفيق يومي هادئ خالٍ من الإعلانات"
              onClick={() => setShowAbout(true)}
            />
          </div>
        </section>
      </main>

      {/* About Dialog */}
      <Modal open={showAbout} onClose={() => setShowAbout(false)} maxWidthClass="max-w-sm">
        <div className="p-6 text-center space-y-4">
          <h3 className="font-amiri font-bold text-4xl text-[var(--primary)]">أوراد</h3>
          <p className="text-sm text-[var(--ink-muted)] leading-7">
            رفيقك اليومي للقرآن الكريم، التفسير الميسر، الحديث الشريف، الأذكار، ومواقيت الصلاة.
            مصمم بهدوء ودون إعلانات.
          </p>
          <button
            type="button"
            onClick={() => setShowAbout(false)}
            className="w-full h-10 rounded-xl bg-[var(--primary)] text-white dark:text-[#0B1210] font-bold text-sm cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </Modal>

      {/* Content Sources Dialog */}
      <Modal open={showSources} onClose={() => setShowSources(false)} maxWidthClass="max-w-md">
        <div className="p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <Library className="w-5 h-5 text-[var(--primary)]" />
            <h3 className="font-bold text-lg">مصادر المحتوى المعتمدة</h3>
          </div>
          <div className="space-y-4 text-sm">
            <SourceRow
              icon={<BookOpen className="w-4 h-4" />}
              title="القرآن الكريم"
              subtitle="نص المصحف العثماني برواية حفص عن عاصم عبر مشروع Tanzil.net (رخصة CC BY 3.0)."
            />
            <SourceRow
              icon={<BookOpen className="w-4 h-4" />}
              title="التفسير الميسر"
              subtitle="إصدار مجمع الملك فهد لطباعة المصحف الشريف."
            />
            <SourceRow
              icon={<HandHeart className="w-4 h-4" />}
              title="الأذكار"
              subtitle="حصن المسلم للشيخ سعيد بن علي بن وهف القحطاني."
            />
            <SourceRow
              icon={<Quote className="w-4 h-4" />}
              title="الحديث الشريف"
              subtitle="أرشيف AhmedBaset/hadith-json وموسوعة Sunnah.com."
            />
            <SourceRow
              icon={<Info className="w-4 h-4" />}
              title="التجويد والصوتيات والمواقيت"
              subtitle="بيانات التجويد من api.alquran.cloud · تلاوات mp3quran.net و everyayah.com · توقيت الآيات من Quran.com v4 API · حساب المواقيت عبر batoulapps/adhan."
            />
          </div>
          <button
            type="button"
            onClick={() => setShowSources(false)}
            className="w-full h-10 rounded-xl bg-[var(--primary)] text-white dark:text-[#0B1210] font-bold text-sm cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </Modal>

      {/* Contact Dialog */}
      <Modal open={showContact} onClose={() => setShowContact(false)} maxWidthClass="max-w-md">
        <div className="p-6 space-y-4">
          <h3 className="font-bold text-lg">تواصل معنا</h3>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={4}
            placeholder="اكتب اقتراحك أو ملاحظتك هنا..."
            className="w-full p-3.5 rounded-xl border border-[var(--line)] bg-[var(--canvas)] text-sm focus:outline-none focus:border-[var(--primary)] resize-none"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowContact(false)}
              className="h-9 px-4 rounded-lg text-sm text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={handleSendContact}
              disabled={!message.trim()}
              className="h-9 px-5 rounded-lg bg-[var(--primary)] text-white dark:text-[#0B1210] text-sm font-bold disabled:opacity-40 cursor-pointer"
            >
              إرسال
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

const SettingsRow: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onClick: () => void;
}> = ({ icon, title, subtitle, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-right hover:bg-[var(--surface-muted)]/60 transition-colors cursor-pointer"
  >
    <div className="flex items-center gap-3.5 min-w-0">
      <div className="text-[var(--primary)] shrink-0">{icon}</div>
      <div className="min-w-0">
        <div className="font-medium text-sm">{title}</div>
        <div className="text-xs text-[var(--ink-muted)] truncate mt-0.5">{subtitle}</div>
      </div>
    </div>
    <ChevronLeft className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
  </button>
);

const SourceRow: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}> = ({ icon, title, subtitle }) => (
  <div className="flex items-start gap-3">
    <div className="text-[var(--primary)] mt-0.5 shrink-0">{icon}</div>
    <div>
      <div className="font-bold">{title}</div>
      <div className="text-xs text-[var(--ink-muted)] leading-6 mt-0.5">{subtitle}</div>
    </div>
  </div>
);
