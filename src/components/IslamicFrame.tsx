import React from 'react';
import { toArabicDigits } from '../utils/arabic';

interface IslamicFrameProps {
  title: string;
  rightText?: string;
  leftText?: string;
  /** Optional explicit surah order number for the right circular medallion ("ترتيبها") */
  surahNumber?: number;
  /** Optional explicit verse count for the left circular medallion ("آياتها") */
  verseCount?: number;
  /** 'classic' = calm brass Madinah Mushaf banner; 'tajweed' = ornate emerald & gold Dar Al-Maarifah banner */
  variant?: 'classic' | 'tajweed';
  isDark?: boolean;
  frameColor?: string;
  bgColor?: string;
  textColor?: string;
  compact?: boolean;
}

/**
 * Dual-edition Surah header cartouche:
 * - variant="classic": timeless double-ruled warm brass & parchment banner for the standard Madinah Mushaf.
 * - variant="tajweed": rich emerald-green & gold arabesque banner with ترتيبها / آياتها medallions.
 */
export const IslamicFrame: React.FC<IslamicFrameProps> = ({
  title,
  rightText,
  leftText,
  surahNumber,
  verseCount,
  variant = 'classic',
  isDark = false,
  frameColor,
  bgColor,
  textColor,
  compact = false,
}) => {
  if (variant === 'classic') {
    const gold = frameColor ?? (isDark ? '#D9B96D' : '#B58E3E');
    const goldSoft = isDark ? 'rgba(217,185,109,0.42)' : 'rgba(181,142,62,0.52)';
    const lapis = isDark ? '#10283D' : '#1B3B5A';
    const lapisDeep = isDark ? '#091A29' : '#10263B';
    const lapisMid = isDark ? '#1B4366' : '#26537C';
    const plateBg = bgColor ?? (isDark ? '#121B22' : '#FCF8EE');
    const ink = textColor ?? (isDark ? '#F1EDE2' : '#13181E');

    const displayRight =
      rightText ??
      (typeof surahNumber === 'number' ? `ترتيبها ${toArabicDigits(surahNumber)}` : undefined);
    const displayLeft =
      leftText ??
      (typeof verseCount === 'number' ? `${toArabicDigits(verseCount)} آية` : undefined);

    const heightCls = compact ? 'h-[34px] sm:h-[40px]' : 'h-[48px] sm:h-[54px]';

    return (
      <div
        className={`relative w-full overflow-hidden rounded-[4px] ${heightCls} ${
          compact ? 'my-0' : 'my-5 sm:my-7'
        } flex items-center justify-center`}
        style={{
          backgroundColor: lapis,
          border: `1.5px solid ${lapisDeep}`,
          boxShadow: `inset 0 0 0 1px ${gold}`,
        }}
      >
        {/* Subtle Ottoman / King Fahd Complex Tazhib background filigree */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full"
          preserveAspectRatio="none"
          viewBox="0 0 600 60"
        >
          <rect
            x="2.5"
            y="2.5"
            width="595"
            height="55"
            fill="none"
            stroke={gold}
            strokeWidth="0.9"
            opacity="0.82"
          />
          <line x1="0" y1="6.5" x2="600" y2="6.5" stroke={gold} strokeWidth="0.6" opacity="0.5" />
          <line x1="0" y1="53.5" x2="600" y2="53.5" stroke={gold} strokeWidth="0.6" opacity="0.5" />

          {/* Symmetrical geometric Shamsah & braided medallion motif on wings */}
          {[14, 64, 114, 164, 436, 486, 536, 586].map((cx) => (
            <g key={cx}>
              <path
                d={`M${cx} 9 L${cx + 12} 30 L${cx} 51 L${cx - 12} 30 Z`}
                fill={lapisMid}
                stroke={gold}
                strokeWidth="0.85"
                opacity="0.9"
              />
              <path
                d={`M${cx} 16 L${cx + 6.5} 30 L${cx} 44 L${cx - 6.5} 30 Z`}
                fill="none"
                stroke={gold}
                strokeWidth="0.6"
                opacity="0.65"
              />
              <circle cx={cx} cy="30" r="2.6" fill={gold} opacity="0.9" />
            </g>
          ))}

          {/* Connecting gold arabesque scrollwork dots */}
          {[39, 89, 139, 461, 511, 561].map((x) => (
            <g key={`dot-${x}`}>
              <circle cx={x} cy="15" r="1.4" fill={gold} opacity="0.7" />
              <circle cx={x} cy="30" r="2" fill={gold} opacity="0.55" />
              <circle cx={x} cy="45" r="1.4" fill={gold} opacity="0.7" />
            </g>
          ))}
        </svg>

        <div className="relative z-10 w-full h-full flex items-center justify-between px-2.5 sm:px-4">
          {/* Right Metadata Medallion */}
          <div className="flex items-center justify-start min-w-0 shrink-0">
            {displayRight && (
              <span
                className="px-2 sm:px-2.5 py-0.5 rounded-[3px] text-[9px] sm:text-[10px] font-bold font-tajawal whitespace-nowrap tabular-nums"
                style={{
                  backgroundColor: lapisDeep,
                  border: `1px solid ${goldSoft}`,
                  color: '#F7F1E1',
                }}
              >
                {displayRight}
              </span>
            )}
          </div>

          {/* Central Cream Illuminated Cartouche with Pointed Finials */}
          <div className="relative flex items-center justify-center px-5 sm:px-7 h-[84%] shrink-0">
            <svg
              aria-hidden="true"
              className="absolute inset-0 w-full h-full"
              preserveAspectRatio="none"
              viewBox="0 0 240 48"
            >
              <path
                d="M22 2 L218 2 C222 12, 229 19, 238 24 C229 29, 222 36, 218 46 L22 46 C18 36, 11 29, 2 24 C11 19, 18 12, 22 2 Z"
                fill={plateBg}
                stroke={lapisDeep}
                strokeWidth="2.2"
              />
              <path
                d="M25 5.5 L215 5.5 C218.5 13.5, 224 19.5, 231.5 24 C224 28.5, 218.5 34.5, 215 42.5 L25 42.5 C21.5 34.5, 16 28.5, 8.5 24 C16 19.5, 21.5 13.5, 25 5.5 Z"
                fill="none"
                stroke={gold}
                strokeWidth="1.2"
              />
              <circle cx="15" cy="24" r="2.2" fill={gold} />
              <circle cx="225" cy="24" r="2.2" fill={gold} />
            </svg>
            <span
              className={`relative z-10 font-amiri font-bold leading-none whitespace-nowrap px-2 ${
                compact ? 'text-[16px] sm:text-[19px]' : 'text-[21px] sm:text-[26px]'
              }`}
              style={{ color: ink }}
            >
              {title}
            </span>
          </div>

          {/* Left Metadata Medallion */}
          <div className="flex items-center justify-end min-w-0 shrink-0">
            {displayLeft && (
              <span
                className="px-2 sm:px-2.5 py-0.5 rounded-[3px] text-[9px] sm:text-[10px] font-bold font-tajawal whitespace-nowrap tabular-nums"
                style={{
                  backgroundColor: lapisDeep,
                  border: `1px solid ${goldSoft}`,
                  color: '#F7F1E1',
                }}
              >
                {displayLeft}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Ornate emerald-green & gold Tajweed Mushaf banner
  const gold = isDark ? '#D9B96D' : '#C9A23D';
  const emeraldBase = isDark ? '#0E3B25' : '#0E723B';
  const emeraldDeep = isDark ? '#082416' : '#084C26';
  const emeraldHighlight = isDark ? '#1A5E3B' : '#1E9552';
  const cartoucheBg = isDark ? '#141D19' : '#FFFDF8';
  const ink = textColor ?? (isDark ? '#F1EDE2' : '#131614');

  const showMedallions = typeof surahNumber === 'number' && typeof verseCount === 'number';
  const heightCls = compact ? 'h-[34px] sm:h-[40px]' : 'h-[48px] sm:h-[54px]';

  return (
    <div
      className={`relative w-full overflow-hidden rounded-[4px] ${heightCls} ${
        compact ? 'my-0' : 'my-5 sm:my-7'
      } flex items-center justify-center`}
      style={{
        backgroundColor: emeraldBase,
        border: `1.5px solid ${emeraldDeep}`,
        boxShadow: `inset 0 0 0 1px ${gold}`,
      }}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full"
        preserveAspectRatio="none"
        viewBox="0 0 600 60"
      >
        <rect
          x="2"
          y="2"
          width="596"
          height="56"
          fill="none"
          stroke={gold}
          strokeWidth="1"
          opacity="0.85"
        />
        {[0, 48, 96, 144, 412, 460, 508, 556].map((x) => (
          <g key={x} transform={`translate(${x}, 0)`}>
            <path
              d="M24 6 C14 14, 14 26, 24 30 C34 26, 34 14, 24 6 Z"
              fill={emeraldHighlight}
              stroke={gold}
              strokeWidth="0.9"
              opacity="0.9"
            />
            <path
              d="M24 54 C14 46, 14 34, 24 30 C34 34, 34 46, 24 54 Z"
              fill={emeraldHighlight}
              stroke={gold}
              strokeWidth="0.9"
              opacity="0.9"
            />
            <circle cx="24" cy="30" r="3.4" fill={gold} opacity="0.85" />
            <path
              d="M4 16 Q14 24 4 30 Q14 36 4 44"
              fill="none"
              stroke={emeraldDeep}
              strokeWidth="1.2"
              opacity="0.7"
            />
            <path
              d="M44 16 Q34 24 44 30 Q34 36 44 44"
              fill="none"
              stroke={emeraldDeep}
              strokeWidth="1.2"
              opacity="0.7"
            />
            <circle cx="8" cy="10" r="1.4" fill={gold} opacity="0.8" />
            <circle cx="40" cy="50" r="1.4" fill={gold} opacity="0.8" />
          </g>
        ))}
        <line x1="0" y1="6" x2="600" y2="6" stroke={gold} strokeWidth="0.7" opacity="0.55" />
        <line x1="0" y1="54" x2="600" y2="54" stroke={gold} strokeWidth="0.7" opacity="0.55" />
      </svg>

      <div className="relative z-10 w-full h-full flex items-center justify-between px-2.5 sm:px-5">
        <div className="flex items-center justify-start min-w-0 shrink-0">
          {showMedallions ? (
            <div
              className="flex flex-col items-center justify-center rounded-full text-center leading-none shrink-0"
              style={{
                width: compact ? 30 : 40,
                height: compact ? 30 : 40,
                backgroundColor: emeraldDeep,
                border: `1.5px solid ${gold}`,
                boxShadow: `0 0 0 1.5px ${emeraldBase}`,
                color: '#FBF8EF',
              }}
            >
              <span
                className="font-tajawal font-medium"
                style={{ fontSize: compact ? '6.5px' : '8px', lineHeight: 1 }}
              >
                ترتيبها
              </span>
              <span
                className="font-amiri font-bold tabular-nums"
                style={{ fontSize: compact ? '10px' : '12.5px', lineHeight: 1.05, color: gold }}
              >
                {toArabicDigits(surahNumber!)}
              </span>
            </div>
          ) : rightText ? (
            <span
              className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold font-tajawal whitespace-nowrap"
              style={{
                backgroundColor: emeraldDeep,
                border: `1px solid ${gold}`,
                color: '#FBF8EF',
              }}
            >
              {rightText}
            </span>
          ) : null}
        </div>

        <div className="relative flex items-center justify-center px-3 sm:px-5 h-[84%] shrink-0">
          <svg
            aria-hidden="true"
            className="absolute inset-0 w-full h-full"
            preserveAspectRatio="none"
            viewBox="0 0 220 48"
          >
            <path
              d="M20 2 L200 2 Q204 12 218 24 Q204 36 200 46 L20 46 Q16 36 2 24 Q16 12 20 2 Z"
              fill={cartoucheBg}
              stroke={emeraldDeep}
              strokeWidth="2.2"
            />
            <path
              d="M23 5.5 L197 5.5 Q200 13.5 212 24 Q200 34.5 197 42.5 L23 42.5 Q20 34.5 8 24 Q20 13.5 23 5.5 Z"
              fill="none"
              stroke={gold}
              strokeWidth="1.2"
            />
          </svg>
          <span
            className={`relative z-10 font-amiri font-bold leading-none whitespace-nowrap px-3 ${
              compact ? 'text-[16px] sm:text-[20px]' : 'text-[22px] sm:text-[27px]'
            }`}
            style={{ color: ink }}
          >
            {title}
          </span>
        </div>

        <div className="flex items-center justify-end min-w-0 shrink-0">
          {showMedallions ? (
            <div
              className="flex flex-col items-center justify-center rounded-full text-center leading-none shrink-0"
              style={{
                width: compact ? 30 : 40,
                height: compact ? 30 : 40,
                backgroundColor: emeraldDeep,
                border: `1.5px solid ${gold}`,
                boxShadow: `0 0 0 1.5px ${emeraldBase}`,
                color: '#FBF8EF',
              }}
            >
              <span
                className="font-tajawal font-medium"
                style={{ fontSize: compact ? '6.5px' : '8px', lineHeight: 1 }}
              >
                آياتها
              </span>
              <span
                className="font-amiri font-bold tabular-nums"
                style={{ fontSize: compact ? '10px' : '12.5px', lineHeight: 1.05, color: gold }}
              >
                {toArabicDigits(verseCount!)}
              </span>
            </div>
          ) : leftText ? (
            <span
              className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold font-tajawal whitespace-nowrap tabular-nums"
              style={{
                backgroundColor: emeraldDeep,
                border: `1px solid ${gold}`,
                color: '#FBF8EF',
              }}
            >
              {leftText}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
};
