import React, { useState } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';
import { AppBar } from '../components/AppBar';
import { AzkarItem } from '../types/models';
import { getArabicCount } from '../utils/arabic';
import { useToast } from '../context/ToastContext';

interface AzkarDetailScreenProps {
  title: string;
  azkarList: AzkarItem[];
  onBack: () => void;
}

function parseZikrSegments(rawText: string): Array<{ type: 'body' | 'header'; text: string }> {
  const regex = /\{([\s\S]*?)\}/g;
  const parts: Array<{ type: 'body' | 'header'; text: string }> = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(rawText)) !== null) {
    if (match.index > lastIndex) {
      const body = rawText.slice(lastIndex, match.index).trim();
      if (body) parts.push({ type: 'body', text: body });
    }
    const header = (match[1] ?? '').trim();
    if (header) parts.push({ type: 'header', text: header });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < rawText.length) {
    const rest = rawText.slice(lastIndex).trim();
    if (rest) parts.push({ type: 'body', text: rest });
  }

  return parts;
}

export const AzkarDetailScreen: React.FC<AzkarDetailScreenProps> = ({
  title,
  azkarList,
  onBack,
}) => {
  const { showToast } = useToast();
  const [counts, setCounts] = useState<Record<number, number>>(() => {
    const map: Record<number, number> = {};
    azkarList.forEach((item, idx) => {
      map[idx] = item.count || 1;
    });
    return map;
  });

  const countableIndices = azkarList
    .map((item, idx) => (item.hideCounter ? -1 : idx))
    .filter((i) => i >= 0);
  const completedCount = countableIndices.filter((i) => (counts[i] ?? 1) === 0).length;

  const decrement = (idx: number) => {
    setCounts((prev) => {
      const current = prev[idx] ?? 1;
      if (current <= 0) return prev;
      const next = current - 1;
      if (next === 0 && typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(35);
      }
      return { ...prev, [idx]: next };
    });
  };

  const resetAll = () => {
    const map: Record<number, number> = {};
    azkarList.forEach((item, idx) => {
      map[idx] = item.count || 1;
    });
    setCounts(map);
    showToast('تمت إعادة ضبط العدادات');
  };

  const handleCopy = async (e: React.MouseEvent, text: string) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      showToast('تم نسخ الذكر');
    } catch {
      showToast('تعذر النسخ');
    }
  };

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] pb-24 lg:pb-14">
      <AppBar
        title={title}
        subtitle={
          countableIndices.length > 0
            ? `${completedCount} من ${countableIndices.length} مكتمل`
            : undefined
        }
        onBack={onBack}
        actions={
          countableIndices.length > 0 ? (
            <button
              type="button"
              onClick={resetAll}
              aria-label="إعادة الضبط"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          ) : null
        }
      />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 space-y-4">
        {azkarList.map((azkar, idx) => {
          const originalCount = azkar.count || 1;
          const currentCount = counts[idx] ?? originalCount;
          const isCompleted = currentCount === 0;
          const segments = parseZikrSegments(azkar.text || '');

          return (
            <article
              key={idx}
              onClick={azkar.hideCounter ? undefined : () => decrement(idx)}
              className={`rounded-2xl border p-6 transition-colors ${
                azkar.hideCounter ? '' : 'cursor-pointer select-none active:scale-[0.998]'
              } ${
                isCompleted
                  ? 'border-[var(--primary)]/45 bg-[var(--primary-soft)]/50'
                  : 'border-[var(--line)] bg-[var(--surface)] hover:border-[var(--primary)]/30'
              }`}
            >
              <div className="flex items-center justify-between mb-3 text-xs text-[var(--ink-muted)]">
                <span className="tabular-nums">ذكر {idx + 1}</span>
                <button
                  type="button"
                  onClick={(e) => handleCopy(e, azkar.text)}
                  aria-label="نسخ الذكر"
                  className="p-1.5 rounded-full hover:bg-[var(--surface-muted)] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-3">
                {segments.map((seg, sIdx) =>
                  seg.type === 'header' ? (
                    <div
                      key={sIdx}
                      className="font-tajawal font-bold text-base text-[var(--brass)] text-center my-1"
                    >
                      {seg.text}
                    </div>
                  ) : (
                    <p
                      key={sIdx}
                      className="font-amiri text-2xl sm:text-[26px] leading-[2.15] text-center text-[var(--ink)]"
                    >
                      {seg.text}
                    </p>
                  )
                )}
              </div>

              {azkar.fadl && (
                <p className="text-xs sm:text-sm text-[var(--ink-muted)] text-center mt-4 leading-7">
                  {azkar.fadl}
                </p>
              )}

              {!azkar.hideCounter && (
                <div className="mt-5 pt-4 border-t border-[var(--line)] flex items-center justify-between">
                  <span className="text-xs text-[var(--ink-muted)]">
                    {isCompleted ? 'اكتمل الذكر' : 'اضغط في أي مكان بالبطاقة للعد'}
                  </span>
                  <div
                    className={`h-10 px-5 rounded-xl font-bold text-sm inline-flex items-center gap-1.5 tabular-nums transition-colors ${
                      isCompleted
                        ? 'bg-[var(--primary)] text-white dark:text-[#0B1210]'
                        : 'bg-[var(--primary-soft)] text-[var(--primary)]'
                    }`}
                  >
                    {isCompleted ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>تم بحمد الله</span>
                      </>
                    ) : currentCount === originalCount ? (
                      getArabicCount(currentCount)
                    ) : (
                      `متبقي ${currentCount}`
                    )}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </main>
    </div>
  );
};
