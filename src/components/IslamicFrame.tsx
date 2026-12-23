import React from 'react';

interface IslamicFrameProps {
  title: string;
  rightText?: string;
  leftText?: string;
  isDark?: boolean;
  frameColor?: string;
  bgColor?: string;
  textColor?: string;
  compact?: boolean;
}

export const IslamicFrame: React.FC<IslamicFrameProps> = ({
  title,
  rightText,
  leftText,
  isDark = false,
  frameColor,
  bgColor,
  textColor,
  compact = false,
}) => {
  const accent = frameColor ?? (isDark ? '#D9B96D' : '#9A7B3E');
  const ink = textColor ?? (isDark ? '#E9EEEB' : '#171410');
  const plateBg = bgColor ?? (isDark ? '#151D1A' : '#F4EEE1');
  const hairline = isDark ? 'rgba(217,185,109,0.28)' : 'rgba(154,123,62,0.32)';

  return (
    <div
      className={`relative flex items-center justify-between gap-2 rounded-lg ${
        compact ? 'my-1 px-2.5 py-1.5' : 'my-5 sm:my-7 px-3 sm:px-5 py-3'
      }`}
      style={{
        backgroundColor: plateBg,
        border: `1px solid ${hairline}`,
      }}
    >
      <div
        className="pointer-events-none absolute inset-[3px] rounded-md"
        style={{ border: `1px solid ${hairline}` }}
      />

      {/* Right ornamental corner metadata */}
      <div className="relative z-10 flex-1 flex justify-start min-w-0">
        {rightText && (
          <span
            className={`${
              compact ? 'text-[10px]' : 'text-[11px]'
            } font-medium font-tajawal whitespace-nowrap tracking-wide`}
            style={{ color: accent }}
          >
            {rightText}
          </span>
        )}
      </div>

      {/* Centered Surah calligraphy title */}
      <div className="relative z-10 flex items-center justify-center gap-2 shrink-0 px-1.5">
        <span
          aria-hidden="true"
          className={`inline-block ${compact ? 'w-1 h-1' : 'w-1.5 h-1.5'} rotate-45 shrink-0`}
          style={{ backgroundColor: accent }}
        />
        <span
          className={`font-amiri font-bold leading-none ${
            compact ? 'text-base sm:text-lg' : 'text-xl sm:text-2xl'
          }`}
          style={{ color: ink }}
        >
          {title}
        </span>
        <span
          aria-hidden="true"
          className={`inline-block ${compact ? 'w-1 h-1' : 'w-1.5 h-1.5'} rotate-45 shrink-0`}
          style={{ backgroundColor: accent }}
        />
      </div>

      {/* Left ornamental corner metadata */}
      <div className="relative z-10 flex-1 flex justify-end min-w-0">
        {leftText && (
          <span
            className={`${
              compact ? 'text-[10px]' : 'text-[11px]'
            } font-medium font-tajawal whitespace-nowrap tabular-nums`}
            style={{ color: accent }}
          >
            {leftText}
          </span>
        )}
      </div>
    </div>
  );
};
