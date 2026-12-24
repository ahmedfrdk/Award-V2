import React from 'react';
import { TAJWEED_LEGEND_COLUMNS } from '../../utils/tajweed';

interface TajweedLegendStripProps {
  isDark: boolean;
  onOpenFullLegend: () => void;
}

/**
 * Strictly 2 horizontal rows × 4 columns separated by subtle vertical hairlines,
 * matching the exact bottom color legend strip in the Dar Al-Maarifah Tajweed Mushaf.
 */
export const TajweedLegendStrip: React.FC<TajweedLegendStripProps> = ({
  isDark,
  onOpenFullLegend,
}) => {
  const borderColor = isDark ? 'rgba(217,185,109,0.28)' : 'rgba(14,114,59,0.26)';
  const dividerColor = isDark ? 'rgba(217,185,109,0.24)' : 'rgba(14,114,59,0.22)';
  const bg = isDark ? 'rgba(14,59,37,0.32)' : 'rgba(14,114,59,0.04)';
  const textColor = isDark ? '#DCE4DF' : '#1E2421';

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpenFullLegend();
      }}
      title="اضغط لعرض شرح مفصّل لأحكام وألوان التجويد"
      className="w-full shrink-0 grid items-center py-1 px-1 text-right cursor-pointer hover:opacity-85 transition-opacity border-t"
      style={{
        gridTemplateColumns: TAJWEED_LEGEND_COLUMNS.map((c) => c.compactWidth).join(' '),
        backgroundColor: bg,
        borderColor,
        color: textColor,
      }}
    >
      {TAJWEED_LEGEND_COLUMNS.map((col, idx) => (
        <div
          key={col.id}
          className="flex flex-col justify-center gap-0.5 px-1 sm:px-2 min-w-0"
          style={{
            borderRight: idx > 0 ? `1px solid ${dividerColor}` : undefined,
          }}
        >
          {col.rows.map((item) => {
            const dotColor = isDark ? item.darkColor : item.lightColor;
            return (
              <span
                key={item.label}
                className="flex items-center gap-1 min-w-0 leading-[1.25] font-tajawal font-semibold"
              >
                <span
                  aria-hidden="true"
                  className="w-[7px] h-[7px] sm:w-2 sm:h-2 rounded-full shrink-0"
                  style={{ backgroundColor: dotColor }}
                />
                <span className="truncate text-[7.5px] sm:hidden">{item.shortMobile}</span>
                <span className="hidden sm:inline truncate text-[9.5px]">{item.label}</span>
              </span>
            );
          })}
        </div>
      ))}
    </button>
  );
};
