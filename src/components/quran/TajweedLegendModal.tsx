import React from 'react';
import { X } from 'lucide-react';
import { TAJWEED_LEGEND_GROUPS } from '../../utils/tajweed';
import { useSettings } from '../../context/SettingsContext';

interface TajweedLegendModalProps {
  open: boolean;
  onClose: () => void;
  paperIsDark?: boolean;
}

export const TajweedLegendModal: React.FC<TajweedLegendModalProps> = ({
  open,
  onClose,
  paperIsDark,
}) => {
  const { resolvedDark } = useSettings();
  if (!open) return null;

  const useDarkSwatches = paperIsDark ?? resolvedDark;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-t-3xl border border-[var(--line)] bg-[var(--surface)] shadow-2xl sm:rounded-3xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-[var(--ink)]">دليل ألوان مصحف التجويد</h3>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              بيانات التجويد معتمدة من api.alquran.cloud (رواية حفص عن عاصم)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--line)] text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[68vh] overflow-y-auto px-5 py-4 space-y-3">
          {TAJWEED_LEGEND_GROUPS.map((group) => {
            const swatch = useDarkSwatches ? group.darkColor : group.lightColor;
            return (
              <div
                key={group.label}
                className="flex items-start gap-3.5 rounded-2xl border border-[var(--line)] bg-[var(--surface-muted)]/60 p-3.5"
              >
                <span
                  className="mt-0.5 h-5 w-5 shrink-0 rounded-full ring-2 ring-black/10 dark:ring-white/15"
                  style={{ backgroundColor: swatch }}
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[var(--ink)]">{group.label}</div>
                  <div className="text-xs text-[var(--ink-muted)] mt-0.5 leading-relaxed">
                    {group.description}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="border-t border-[var(--line)] px-5 py-3 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[var(--primary)] px-5 py-2 text-xs font-bold text-white dark:text-[#0D1311]"
          >
            فهمت
          </button>
        </div>
      </div>
    </div>
  );
};
