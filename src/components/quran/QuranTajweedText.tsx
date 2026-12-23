import React from 'react';
import { getTajweedColor, TajweedSegment } from '../../utils/tajweed';

interface QuranTajweedTextProps {
  segments?: TajweedSegment[];
  fallbackText: string;
  isDark: boolean;
}

export const QuranTajweedText: React.FC<QuranTajweedTextProps> = ({
  segments,
  fallbackText,
  isDark,
}) => {
  if (!segments || segments.length === 0) {
    return <>{fallbackText}</>;
  }

  return (
    <>
      {segments.map((seg, idx) => {
        const color = getTajweedColor(seg.rule, isDark);
        if (!color) {
          return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
        }
        return (
          <span key={idx} style={{ color }}>
            {seg.text}
          </span>
        );
      })}
    </>
  );
};
