import React, { useEffect, useMemo, useState } from 'react';
import { Compass, MapPin, Navigation, RotateCcw } from 'lucide-react';
import { AppBar } from '../components/AppBar';
import { AppRoute, SavedLocation } from '../types/models';
import { storageService } from '../services/storageService';
import {
  calculateDistanceToKaabaKm,
  calculateQiblaBearing,
  cardinalDirectionArabic,
  formatDistanceKm,
  normalizeDegrees,
} from '../utils/qibla';
import { toArabicDigits } from '../utils/arabic';

interface QiblaScreenProps {
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}

const DEFAULT_MAKKAH: SavedLocation = {
  city: 'مكة المكرمة',
  country: 'السعودية',
  isoCode: 'SA',
  lat: 21.4225,
  long: 39.8262,
};

export const QiblaScreen: React.FC<QiblaScreenProps> = ({ onBack, onNavigate }) => {
  const [location] = useState<SavedLocation>(() => storageService.getLocation() ?? DEFAULT_MAKKAH);
  const [heading, setHeading] = useState<number | null>(null);
  const [sensorStatus, setSensorStatus] = useState<'idle' | 'active' | 'unsupported'>('idle');
  const [manualOffset, setManualOffset] = useState(0);

  const qiblaBearing = useMemo(
    () => calculateQiblaBearing(location.lat, location.long),
    [location.lat, location.long]
  );

  const distanceKm = useMemo(
    () => calculateDistanceToKaabaKm(location.lat, location.long),
    [location.lat, location.long]
  );

  const cardinal = useMemo(() => cardinalDirectionArabic(qiblaBearing), [qiblaBearing]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setSensorStatus('unsupported');
      return;
    }

    const handleOrientation = (e: DeviceOrientationEvent) => {
      const webkitHeading = (e as unknown as { webkitCompassHeading?: number }).webkitCompassHeading;
      if (typeof webkitHeading === 'number' && Number.isFinite(webkitHeading)) {
        setHeading(normalizeDegrees(webkitHeading));
        setSensorStatus('active');
      } else if (typeof e.alpha === 'number' && Number.isFinite(e.alpha)) {
        setHeading(normalizeDegrees(360 - e.alpha));
        setSensorStatus('active');
      }
    };

    const devEvt = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof devEvt.requestPermission !== 'function') {
      window.addEventListener('deviceorientation', handleOrientation, true);
      return () => window.removeEventListener('deviceorientation', handleOrientation, true);
    }
    return undefined;
  }, []);

  const requestCompassPermission = async () => {
    const devEvt = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof devEvt.requestPermission === 'function') {
      try {
        const res = await devEvt.requestPermission();
        if (res === 'granted') {
          window.addEventListener(
            'deviceorientation',
            (e: DeviceOrientationEvent) => {
              const wk = (e as unknown as { webkitCompassHeading?: number }).webkitCompassHeading;
              if (typeof wk === 'number') setHeading(normalizeDegrees(wk));
              else if (typeof e.alpha === 'number') setHeading(normalizeDegrees(360 - e.alpha));
              setSensorStatus('active');
            },
            true
          );
        }
      } catch {
        setSensorStatus('unsupported');
      }
    }
  };

  const activeHeading = heading !== null ? heading : manualOffset;
  const dialRotation = -activeHeading;
  const needleRotation = qiblaBearing - activeHeading;
  const isAligned = heading !== null && Math.abs(normalizeDegrees(needleRotation + 180) - 180) <= 6;

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] pb-24 lg:pb-12">
      <div className="lg:hidden">
        <AppBar title="اتجاه القبلة" onBack={onBack} />
      </div>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6">
        <div className="hidden lg:block text-center">
          <h1 className="font-amiri font-bold text-4xl">اتجاه القبلة</h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            حساب دقيق لزاوية القبلة والمسافة إلى الكعبة المشرفة
          </p>
        </div>

        {/* Location Summary */}
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <MapPin className="w-5 h-5 text-[var(--primary)] shrink-0" />
            <div className="min-w-0">
              <div className="font-bold text-sm truncate">{location.city}</div>
              <div className="text-xs text-[var(--ink-muted)] tabular-nums">
                {formatDistanceKm(distanceKm)} عن المسجد الحرام
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'alerts' })}
            className="h-9 px-3.5 rounded-lg border border-[var(--line)] text-xs font-medium hover:bg-[var(--surface-muted)] cursor-pointer whitespace-nowrap"
          >
            تغيير المدينة
          </button>
        </div>

        {/* Compass Dial */}
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-10 flex flex-col items-center gap-6">
          <div className="relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center">
            {/* Rotating Dial */}
            <svg
              viewBox="0 0 280 280"
              className="w-full h-full transition-transform duration-150"
              style={{ transform: `rotate(${dialRotation}deg)` }}
            >
              <circle
                cx="140"
                cy="140"
                r="130"
                fill="none"
                stroke="var(--line)"
                strokeWidth="1.5"
              />
              <circle
                cx="140"
                cy="140"
                r="116"
                fill="none"
                stroke="var(--line)"
                strokeWidth="1"
                strokeDasharray="2 6"
              />
              {Array.from({ length: 36 }).map((_, i) => {
                const angle = (i * 10 * Math.PI) / 180;
                const major = i % 9 === 0;
                const r1 = major ? 116 : 123;
                const r2 = 130;
                return (
                  <line
                    key={i}
                    x1={140 + r1 * Math.sin(angle)}
                    y1={140 - r1 * Math.cos(angle)}
                    x2={140 + r2 * Math.sin(angle)}
                    y2={140 - r2 * Math.cos(angle)}
                    stroke={major ? 'var(--ink)' : 'var(--ink-muted)'}
                    strokeWidth={major ? 2 : 1}
                    opacity={major ? 0.9 : 0.45}
                  />
                );
              })}
              <text x="140" y="34" textAnchor="middle" fill="var(--primary)" fontSize="14" fontWeight="700">
                ش
              </text>
              <text x="248" y="145" textAnchor="middle" fill="var(--ink-muted)" fontSize="13">
                ق
              </text>
              <text x="140" y="256" textAnchor="middle" fill="var(--ink-muted)" fontSize="13">
                ج
              </text>
              <text x="32" y="145" textAnchor="middle" fill="var(--ink-muted)" fontSize="13">
                غ
              </text>
            </svg>

            {/* Qibla Bearing Pointer */}
            <div
              className="pointer-events-none absolute inset-0 flex items-center justify-center transition-transform duration-150"
              style={{ transform: `rotate(${needleRotation}deg)` }}
            >
              <div className="relative h-full w-10 flex flex-col items-center pt-5">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shadow-sm transition-colors ${
                    isAligned
                      ? 'bg-[var(--primary)] text-white'
                      : 'bg-[var(--brass)] text-white'
                  }`}
                >
                  <Navigation className="w-4 h-4 fill-current" />
                </div>
                <div
                  className="w-[2.5px] flex-1 max-h-[96px]"
                  style={{
                    backgroundColor: isAligned ? 'var(--primary)' : 'var(--brass)',
                  }}
                />
              </div>
            </div>

            {/* Center Kaaba Mark */}
            <div className="pointer-events-none absolute inset-0 m-auto w-12 h-12 rounded-xl bg-[var(--canvas)] border border-[var(--line)] shadow-sm flex items-center justify-center">
              <div className="w-5 h-5 rounded-sm bg-[#1A1A1A] border-t-2 border-[#D9B96D]" />
            </div>
          </div>

          {/* Numeric Readout */}
          <div className="grid grid-cols-2 gap-6 w-full max-w-sm border-t border-[var(--line)] pt-5 text-center">
            <div>
              <div className="text-xs text-[var(--ink-muted)]">زاوية القبلة</div>
              <div className="font-tajawal font-bold text-2xl tabular-nums mt-1 text-[var(--primary)]">
                {toArabicDigits(Math.round(qiblaBearing))}°
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--ink-muted)]">الاتجاه</div>
              <div className="font-tajawal font-bold text-2xl mt-1">{cardinal}</div>
            </div>
          </div>

          {sensorStatus !== 'active' && (
            <div className="w-full max-w-sm space-y-2.5 pt-2 border-t border-[var(--line)]">
              <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5" />
                  معايرة يدوية لاتجاه الجهاز
                </span>
                <button
                  type="button"
                  onClick={() => setManualOffset(0)}
                  className="inline-flex items-center gap-1 hover:text-[var(--ink)] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  إعادة ضبط
                </button>
              </div>
              <input
                type="range"
                min={0}
                max={359}
                value={manualOffset}
                onChange={(e) => setManualOffset(Number(e.target.value))}
                className="w-full accent-[var(--primary)] cursor-pointer"
              />
              {typeof DeviceOrientationEvent !== 'undefined' &&
                typeof (DeviceOrientationEvent as unknown as { requestPermission?: unknown })
                  .requestPermission === 'function' && (
                  <button
                    type="button"
                    onClick={requestCompassPermission}
                    className="w-full h-10 rounded-xl bg-[var(--primary)] text-white dark:text-[#0B1210] text-sm font-bold cursor-pointer"
                  >
                    تفعيل بوصلة الهاتف
                  </button>
                )}
              <p className="text-xs text-[var(--ink-muted)] text-center leading-relaxed">
                وجّه أعلى الهاتف نحو الشمال الجغرافي (٠°)؛ يشير السهم الذهبي إلى الكعبة المشرفة.
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
