import React from 'react';
import { getTajweedColor, TajweedSegment } from '../../utils/tajweed';

interface QuranTajweedTextProps {
  segments?: TajweedSegment[];
  fallbackText: string;
  isDark: boolean;
}

/**
 * Renders color-coded Tajweed runs while coalescing adjacent segments that resolve
 * to the exact same color (e.g. a/w/f/c/g all share emerald green) so the browser
 * creates the fewest possible inline span boundaries for smooth Arabic shaping.
 */
export const QuranTajweedText: React.FC<QuranTajweedTextProps> = ({
  segments,
  fallbackText,
  isDark,
}) => {
  if (!segments || segments.length === 0) {
    return <>{fallbackText.replace(/\u200C/g, '')}</>;
  }

  const runs: Array<{ text: string; color?: string }> = [];
  for (const seg of segments) {
    const clean = seg.text.replace(/\u200C/g, '');
    if (!clean) continue;
    const color = getTajweedColor(seg.rule, isDark);
    const prev = runs[runs.length - 1];
    if (prev && prev.color === color) {
      prev.text += clean;
    } else {
      runs.push({ text: clean, color });
    }
  }

  return (
    <>
      {runs.map((run, idx) =>
        run.color ? (
          <span key={idx} style={{ color: run.color }}>
            {run.text}
          </span>
        ) : (
          <React.Fragment key={idx}>{run.text}</React.Fragment>
        )
      )}
    </>
  );
};
