import React from 'react';
import { ChevronLeft } from 'lucide-react';

interface SectionCardProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  gradientColors: [string, string];
  onTap: () => void;
}

export const SectionCard: React.FC<SectionCardProps> = ({
  title,
  subtitle,
  icon,
  gradientColors,
  onTap,
}) => {
  return (
    <button
      type="button"
      onClick={onTap}
      className="w-full text-right rounded-[20px] px-5 py-6 flex items-center gap-5 transition-transform duration-150 active:scale-[0.985] hover:brightness-[1.03] cursor-pointer"
      style={{
        background: `linear-gradient(135deg, ${gradientColors[0]}, ${gradientColors[1]})`,
        boxShadow: `0 6px 14px ${gradientColors[1]}66`,
      }}
    >
      <div className="w-15 h-15 rounded-full bg-white/20 flex items-center justify-center shrink-0 text-white">
        {icon}
      </div>

      <div className="flex-1 min-w-0">
        <div className="font-tajawal font-bold text-xl text-white leading-snug">
          {title}
        </div>
        <div className="font-tajawal text-[13px] text-white/85 mt-1.5">
          {subtitle}
        </div>
      </div>

      <ChevronLeft className="w-5 h-5 text-white/60 shrink-0" />
    </button>
  );
};
