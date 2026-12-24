import React from 'react';
import {
  AlignJustify,
  BookOpenText,
  Columns2,
  Eye,
  EyeOff,
  Palette,
  RotateCcw,
} from 'lucide-react';
import {
  getQuranFontMeta,
  QURAN_FONTS,
  QURAN_PAPER_THEMES,
  useSettings,
} from '../../context/SettingsContext';
import { QuranPaperMode } from '../../types/models';

interface QuranDisplayPopoverProps {
  open: boolean;
  focusMode: boolean;
  onToggleFocus: () => void;
  onOpenTajweedLegend?: () => void;
  onClose: () => void;
}

const PAPER_ORDER: QuranPaperMode[] = ['parchment', 'crisp', 'sepia', 'night'];

export const QuranDisplayPopover: React.FC<QuranDisplayPopoverProps> = ({
  open,
  focusMode,
  onToggleFocus,
  onOpenTajweedLegend,
  onClose,
}) => {
  const {
    quranPaperMode,
    setQuranPaperMode,
    quranReadingMode,
    setQuranReadingMode,
    quranFontSize,
    setQuranFontSize,
    quranFontId,
    setQuranFontId,
    tajweedEnabled,
    setTajweedEnabled,
    twoPageSpread,
    setTwoPageSpread,
    resetQuranSettings,
  } = useSettings();

  if (!open) return null;

  const activeFont = getQuranFontMeta(quranFontId);

  return (
    <div
      className="fixed inset-0 z-[65] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] shadow-2xl p-5 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-tajawal font-bold text-base">مظهر المصحف</h2>
          <button
            type="button"
            onClick={resetQuranSettings}
            className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            افتراضي
          </button>
        </div>

        {/* Clean 2-option reading view switch */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-[var(--ink-muted)]">طريقة العرض</div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setQuranReadingMode('book')}
              className={`h-14 rounded-xl border text-xs font-medium flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                quranReadingMode !== 'verses'
                  ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)] font-bold'
                  : 'border-[var(--line)] text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              <BookOpenText className="w-4 h-4" />
              <span>مصحف المدينة (15 سطراً)</span>
            </button>
            <button
              type="button"
              onClick={() => setQuranReadingMode('verses')}
              className={`h-14 rounded-xl border text-xs font-medium flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                quranReadingMode === 'verses'
                  ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)] font-bold'
                  : 'border-[var(--line)] text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              <AlignJustify className="w-4 h-4" />
              <span>آية وتفسير</span>
            </button>
          </div>
        </div>

        {/* Two-Page Spread (desktop book mode) */}
        {quranReadingMode !== 'verses' && (
          <div className="hidden lg:flex items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--ink)]">
              <Columns2 className="w-4 h-4 text-[var(--brass)]" />
              <span>عرض صفحتين متقابلتين</span>
            </div>
            <button
              type="button"
              onClick={() => setTwoPageSpread(!twoPageSpread)}
              className={`h-7 px-3 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                twoPageSpread
                  ? 'bg-[var(--primary)] text-white dark:text-[#0D1311]'
                  : 'border border-[var(--line)] text-[var(--ink-muted)]'
              }`}
            >
              {twoPageSpread ? 'مفعّل' : 'متوقف'}
            </button>
          </div>
        )}

        {/* Two Mushaf Editions Picker */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-[var(--ink-muted)]">نوع المصحف</div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTajweedEnabled(false)}
              className={`h-14 rounded-xl border text-xs font-medium flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                !tajweedEnabled
                  ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)] font-bold'
                  : 'border-[var(--line)] text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              <span className="font-bold">المصحف العادي</span>
              <span className="text-[10px] opacity-80">غير مجوّد · افتراضي</span>
            </button>
            <button
              type="button"
              onClick={() => setTajweedEnabled(true)}
              className={`h-14 rounded-xl border text-xs font-medium flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                tajweedEnabled
                  ? 'border-[#0E723B] bg-[#0E723B]/12 text-[#0E723B] dark:border-[#4ADE80]/60 dark:text-[#7CEAA4] font-bold'
                  : 'border-[var(--line)] text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              <span className="font-bold inline-flex items-center gap-1">
                <Palette className="w-3.5 h-3.5" />
                <span>مصحف التجويد</span>
              </span>
              <span className="text-[10px] opacity-80">ملوّن بالإطار الأخضر</span>
            </button>
          </div>
          {onOpenTajweedLegend && tajweedEnabled && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenTajweedLegend();
              }}
              className="text-[11px] font-bold text-[var(--primary)] hover:underline cursor-pointer"
            >
              عرض دليل ألوان التجويد ←
            </button>
          )}
        </div>

        {/* Paper Themes */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-[var(--ink-muted)]">لون ورق المصحف</div>
          <div className="grid grid-cols-4 gap-2">
            {PAPER_ORDER.map((mode) => {
              const t = QURAN_PAPER_THEMES[mode];
              const active = quranPaperMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setQuranPaperMode(mode)}
                  className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border transition-all cursor-pointer ${
                    active ? 'border-[var(--primary)] ring-1 ring-[var(--primary)]' : 'border-[var(--line)]'
                  }`}
                >
                  <span
                    className="w-8 h-8 rounded-full border"
                    style={{ backgroundColor: t.bg, borderColor: t.border }}
                  />
                  <span className="text-[10px] font-medium whitespace-nowrap">{t.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Font Picker (applies to Ayah & Tafsir list view; book modes use official KFGQPC fonts) */}
        {quranReadingMode === 'verses' && (
          <div className="space-y-2">
            <div className="text-xs font-medium text-[var(--ink-muted)]">خط الآيات</div>
            <div className="space-y-1.5">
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
                      <div
                        className={`text-xs font-bold ${
                          active ? 'text-[var(--primary)]' : 'text-[var(--ink)]'
                        }`}
                      >
                        {font.name}
                      </div>
                      <div className="text-[10px] text-[var(--ink-muted)] truncate">
                        {font.description}
                      </div>
                    </div>
                    <span
                      className={`${font.className} text-base sm:text-lg shrink-0 text-[var(--ink)]`}
                    >
                      بِسْمِ ٱللَّهِ
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Font Size (only in Ayah & Tafsir list view) */}
        {quranReadingMode === 'verses' && (
          <>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--ink-muted)]">حجم الخط</span>
                <span className="font-bold tabular-nums">{quranFontSize}px</span>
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
                className={`${activeFont.className} text-center py-2 px-3 rounded-xl border border-[var(--line)]`}
                style={{
                  backgroundColor: QURAN_PAPER_THEMES[quranPaperMode].bg,
                  color: QURAN_PAPER_THEMES[quranPaperMode].text,
                  fontSize: `${Math.min(34, quranFontSize)}px`,
                }}
              >
                ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onToggleFocus();
                onClose();
              }}
              className="w-full h-10 rounded-xl border border-[var(--line)] bg-[var(--canvas)] hover:bg-[var(--surface-muted)] text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {focusMode ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              <span>{focusMode ? 'إظهار أشرطة التطبيق' : 'وضع التركيز (ملء الصفحة)'}</span>
            </button>
          </>
        )}

        {quranReadingMode !== 'verses' && (
          <p className="text-[11px] text-[var(--ink-muted)] bg-[var(--canvas)] rounded-xl px-3.5 py-2.5 border border-[var(--line)] leading-relaxed">
            يعرض <strong>مصحف المدينة المنورة</strong> النسخة الرسمية المعتمدة من{' '}
            <strong>مجمع الملك فهد ومؤسسة القرآن الكريم</strong> بترتيب <strong>15 سطراً</strong>:{' '}
            الإصدار المحدّث <strong>QCF V2</strong> (طبعة ١٤٢١/١٤٢٣ هـ) للمصحف العادي، والإصدار{' '}
            <strong>QCF V4</strong> لمصحف التجويد بألوانه المدمجة والمراجعة داخل الخط نفسه.
          </p>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full h-10 rounded-xl bg-[var(--primary)] text-white dark:text-[#0B1210] font-bold text-sm cursor-pointer"
        >
          تم
        </button>
      </div>
    </div>
  );
};
