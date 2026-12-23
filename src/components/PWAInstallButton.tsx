import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (!isInstallable && !isIOS) {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'card' ? (
        <button
          type="button"
          onClick={handleClick}
          className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-right hover:bg-[var(--surface-muted)]/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="text-[var(--primary)] shrink-0">
              <Smartphone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="font-medium text-sm">تثبيت تطبيق أوراد على الهاتف</div>
              <div className="text-xs text-[var(--ink-muted)] mt-0.5">
                {isInstallable
                  ? 'أضف التطبيق إلى الشاشة الرئيسية ليعمل بسرعة ودون إنترنت'
                  : 'خطوات إضافة التطبيق إلى شاشة آيفون الرئيسية'}
              </div>
            </div>
          </div>
          <Download className="w-4 h-4 text-[var(--primary)] shrink-0" />
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          title="تثبيت التطبيق"
          aria-label="تثبيت التطبيق"
          className="h-9 px-3 rounded-full border border-[var(--primary)]/40 bg-[var(--primary-soft)] text-[var(--primary)] text-xs font-bold inline-flex items-center gap-1.5 hover:opacity-90 transition cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>تثبيت</span>
        </button>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4 backdrop-blur-[2px]"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-t-3xl sm:rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--ink)]">تثبيت أوراد على آيفون</h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="text-sm text-[var(--ink-muted)] space-y-2 leading-relaxed list-decimal pr-5">
              <li>اضغط على زر <strong>المشاركة (Share)</strong> أسفل متصفح Safari.</li>
              <li>مرّر للأسفل واختر <strong>إضافة إلى الشاشة الرئيسية</strong>.</li>
              <li>اضغط <strong>إضافة</strong> ليظهر تطبيق أوراد بأيقونته الكاملة.</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full h-10 rounded-xl bg-[var(--primary)] text-white dark:text-[#0D1311] text-sm font-bold cursor-pointer"
            >
              فهمت
            </button>
          </div>
        </div>
      )}
    </>
  );
};
