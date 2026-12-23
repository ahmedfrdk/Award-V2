import React, { useState } from 'react';
import { RotateCcw, Smartphone, Vibrate } from 'lucide-react';
import { AppBar } from '../components/AppBar';
import { storageService } from '../services/storageService';
import { toArabicDigits } from '../utils/arabic';

interface TasbeehScreenProps {
  onBack: () => void;
}

const TARGET_PRESETS = [33, 99, 0] as const;

export const TasbeehScreen: React.FC<TasbeehScreenProps> = ({ onBack }) => {
  const [counter, setCounter] = useState(() => storageService.getTasbeehCount());
  const [target, setTarget] = useState<number>(33);
  const [isVibrationEnabled, setIsVibrationEnabled] = useState(() =>
    storageService.getTasbeehVib()
  );

  const vibrate = (ms: number) => {
    if (isVibrationEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(ms);
    }
  };

  const handleIncrement = () => {
    setCounter((prev) => {
      const next = prev + 1;
      storageService.saveTasbeehCount(next);
      if (target > 0 && next % target === 0) vibrate(70);
      else vibrate(20);
      return next;
    });
  };

  const handleReset = () => {
    setCounter(0);
    storageService.saveTasbeehCount(0);
    vibrate(45);
  };

  const handleToggleVib = () => {
    setIsVibrationEnabled((prev) => {
      const next = !prev;
      storageService.saveTasbeehVib(next);
      return next;
    });
  };

  const cycleCount = target > 0 ? counter % target : counter;
  const pct = target > 0 ? (cycleCount === 0 && counter > 0 ? 100 : (cycleCount / target) * 100) : 0;
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] pb-24 lg:pb-12 flex flex-col">
      <AppBar
        title="المسبحة الرقمية"
        onBack={onBack}
        actions={
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleToggleVib}
              aria-label="تشغيل أو إيقاف الاهتزاز"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              {isVibrationEnabled ? <Vibrate className="w-4 h-4" /> : <Smartphone className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="تصفير العداد"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        }
      />

      <main className="flex-1 max-w-md w-full mx-auto px-5 py-8 flex flex-col items-center justify-between gap-8">
        {/* Target selector */}
        <div className="flex items-center gap-2">
          {TARGET_PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setTarget(p)}
              className={`h-9 px-4 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                target === p
                  ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                  : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-muted)]'
              }`}
            >
              {p === 0 ? 'مفتوح' : `${toArabicDigits(p)}`}
            </button>
          ))}
        </div>

        {/* Circular Interactive Counter */}
        <button
          type="button"
          onClick={handleIncrement}
          aria-label="اضغط للتسبيح"
          className="relative w-64 h-64 rounded-full bg-[var(--surface)] border border-[var(--line)] shadow-sm flex flex-col items-center justify-center active:scale-[0.98] transition-transform cursor-pointer select-none"
        >
          <svg
            viewBox="0 0 240 240"
            className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
          >
            <circle
              cx="120"
              cy="120"
              r={radius}
              fill="none"
              stroke="var(--line)"
              strokeWidth="4"
            />
            {target > 0 && (
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke="var(--primary)"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-200"
              />
            )}
          </svg>

          <span className="font-tajawal font-bold text-6xl tabular-nums text-[var(--primary)]">
            {counter}
          </span>
          <span className="text-xs text-[var(--ink-muted)] mt-2">
            اضغط للتسبيح
          </span>
        </button>

        <div className="text-center space-y-1">
          <div className="font-amiri text-xl text-[var(--ink)]">
            سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ
          </div>
          {target > 0 && (
            <div className="text-xs text-[var(--ink-muted)] tabular-nums">
              الدورة الحالية: {cycleCount} / {target} · الإجمالي: {counter}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
