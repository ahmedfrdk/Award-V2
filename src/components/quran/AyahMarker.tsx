import React from 'react';
import { toArabicDigits } from '../../utils/arabic';

interface AyahMarkerProps {
  number: number;
  color: string;
  hasNote?: boolean;
  noteColor?: string;
}

/**
 * Ornate octagonal Islamic star rosette modeled on printed Dar Al-Maarifah
 * & Madinah Mushaf verse markers.
 */
export const AyahMarker: React.FC<AyahMarkerProps> = ({
  number,
  color,
  hasNote = false,
  noteColor,
}) => {
  const outerStroke = hasNote && noteColor ? noteColor : color;
  const digits = toArabicDigits(number);
  const fontSize = digits.length >= 3 ? 9 : digits.length === 2 ? 10.5 : 12;

  return (
    <span
      className="inline-flex items-center justify-center align-middle ms-[0.12em] me-[0.06em] select-none"
      style={{ width: '1.18em', height: '1.18em' }}
      aria-label={`آية ${number}`}
    >
      <svg viewBox="0 0 36 36" className="w-full h-full overflow-visible">
        {/* Outer pointed 8-lobe medallion */}
        <path
          d="M18 1.5 L21.8 6.8 L28.4 5.8 L29.2 12.2 L34.5 18 L29.2 23.8 L28.4 30.2 L21.8 29.2 L18 34.5 L14.2 29.2 L7.6 30.2 L6.8 23.8 L1.5 18 L6.8 12.2 L7.6 5.8 L14.2 6.8 Z"
          fill="none"
          stroke={outerStroke}
          strokeWidth="1.65"
          strokeLinejoin="round"
        />
        {/* Inner fine octagonal ring */}
        <circle
          cx="18"
          cy="18"
          r="9.8"
          fill="none"
          stroke={outerStroke}
          strokeWidth="0.95"
          opacity="0.72"
        />
        <text
          x="18"
          y="18.7"
          textAnchor="middle"
          dominantBaseline="central"
          fill={hasNote && noteColor ? noteColor : 'currentColor'}
          fontFamily="Amiri, serif"
          fontWeight="700"
          fontSize={fontSize}
        >
          {digits}
        </text>
      </svg>
    </span>
  );
};
