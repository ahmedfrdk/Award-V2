import React from 'react';
import { toArabicDigits } from '../../utils/arabic';

interface AyahMarkerProps {
  number: number;
  color: string;
  hasNote?: boolean;
  noteColor?: string;
}

export const AyahMarker: React.FC<AyahMarkerProps> = ({
  number,
  color,
  hasNote = false,
  noteColor,
}) => {
  const stroke = hasNote && noteColor ? noteColor : color;
  const digits = toArabicDigits(number);
  const fontSize = digits.length >= 3 ? 8.5 : digits.length === 2 ? 10 : 11.5;

  return (
    <span
      className="inline-flex items-center justify-center align-middle mx-1 select-none"
      style={{ width: '1.15em', height: '1.15em' }}
      aria-label={`آية ${number}`}
    >
      <svg viewBox="0 0 36 36" className="w-full h-full overflow-visible">
        <path
          d="M18 2 L22 7 L28.5 7.5 L29 14 L34 18 L29 22 L28.5 28.5 L22 29 L18 34 L14 29 L7.5 28.5 L7 22 L2 18 L7 14 L7.5 7.5 L14 7 Z"
          fill="none"
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="18" r="10.5" fill="none" stroke={stroke} strokeWidth="0.9" opacity="0.65" />
        <text
          x="18"
          y="18.6"
          textAnchor="middle"
          dominantBaseline="central"
          fill={stroke}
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
