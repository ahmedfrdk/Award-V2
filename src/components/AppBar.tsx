import React from 'react';
import { ArrowRight } from 'lucide-react';

interface AppBarProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  leading?: React.ReactNode;
  actions?: React.ReactNode;
  backgroundColor?: string;
  titleColor?: string;
  iconColor?: string;
  bottom?: React.ReactNode;
  maxWidthClass?: string;
}

export const AppBar: React.FC<AppBarProps> = ({
  title,
  subtitle,
  onBack,
  leading,
  actions,
  backgroundColor,
  titleColor,
  iconColor,
  bottom,
  maxWidthClass = 'max-w-5xl',
}) => {
  const customStyle = backgroundColor ? { backgroundColor } : undefined;

  return (
    <header
      className="sticky top-0 lg:top-16 z-20 border-b border-[var(--line)] bg-[var(--canvas)]/95 backdrop-blur-md transition-colors"
      style={customStyle}
    >
      <div className={`${maxWidthClass} mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3`}>
        <div className="flex items-center gap-2 min-w-[44px]">
          {leading ??
            (onBack ? (
              <button
                type="button"
                onClick={onBack}
                aria-label="رجوع"
                className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-[var(--ink)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                style={iconColor ? { color: iconColor } : undefined}
              >
                <ArrowRight className="w-5 h-5" />
              </button>
            ) : null)}
        </div>

        <div className="flex-1 min-w-0 text-center">
          <h1
            className="font-tajawal font-bold text-lg sm:text-xl text-[var(--ink)] truncate leading-tight"
            style={titleColor ? { color: titleColor } : undefined}
          >
            {title}
          </h1>
          {subtitle && (
            <p className="text-[11px] text-[var(--ink-muted)] truncate mt-0.5">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center justify-end gap-1.5 min-w-[44px] shrink-0">
          {actions}
        </div>
      </div>
      {bottom && <div className={`${maxWidthClass} mx-auto`}>{bottom}</div>}
    </header>
  );
};
