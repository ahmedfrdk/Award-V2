import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Columns2,
  List,
  Palette,
  Plus,
  SlidersHorizontal,
  Square,
} from 'lucide-react';
import { HighlightModel, PageSegment, QuranAyah } from '../../types/models';
import { getSurahById } from '../../data/surahsData';
import { IslamicFrame } from '../IslamicFrame';
import { colorIntToHex, getJuzArabicName, toArabicDigits } from '../../utils/arabic';
import { TajweedSegment } from '../../utils/tajweed';
import { getQcfTajweedPaletteName, MadinahPageLayout } from '../../utils/madinahLayout';
import { buildTajweedMadinahRows } from '../../utils/tajweedLayout';
import { AyahMarker } from './AyahMarker';
import { QuranTajweedText } from './QuranTajweedText';
import { TajweedLegendStrip } from './TajweedLegendStrip';

const BASMALA = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

/** Builds a crisp offline-safe repeating emerald & gold geometric diamond border for the Tajweed edition */
function buildOrnateBorderBg(isDark: boolean): string {
  const bg = isDark ? '%230F3A25' : '%230E723B';
  const gold = isDark ? '%23D9B96D' : '%23D4AF37';
  const teal = isDark ? '%23236B58' : '%23269984';
  const cream = isDark ? '%2318231D' : '%23FFFDF6';
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'><rect width='16' height='16' fill='${bg}'/><path d='M8 1 L15 8 L8 15 L1 8 Z' fill='${gold}'/><path d='M8 3.2 L12.8 8 L8 12.8 L3.2 8 Z' fill='${teal}'/><path d='M8 5.6 L10.4 8 L8 10.4 L5.6 8 Z' fill='${cream}'/><circle cx='0' cy='0' r='1.6' fill='${gold}'/><circle cx='16' cy='0' r='1.6' fill='${gold}'/><circle cx='0' cy='16' r='1.6' fill='${gold}'/><circle cx='16' cy='16' r='1.6' fill='${gold}'/></svg>`;
  return `url("data:image/svg+xml,${svg}")`;
}

/** Builds a serene heirloom royal lapis-blue & antique gold braided border for the classic Madinah Mushaf */
function buildClassicBorderBg(isDark: boolean): string {
  const lapis = isDark ? '%230E2438' : '%231B3B5A';
  const gold = isDark ? '%23D9B96D' : '%23B89242';
  const slate = isDark ? '%231A3E5E' : '%232A557D';
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 14 14'><rect width='14' height='14' fill='${lapis}'/><rect x='0.5' y='0.5' width='13' height='13' fill='none' stroke='${gold}' stroke-width='0.55' opacity='0.55'/><path d='M7 1.4 L12.6 7 L7 12.6 L1.4 7 Z' fill='none' stroke='${gold}' stroke-width='1.05'/><path d='M7 3.6 L10.4 7 L7 10.4 L3.6 7 Z' fill='${slate}' stroke='${gold}' stroke-width='0.5'/><circle cx='7' cy='7' r='1.2' fill='${gold}'/></svg>`;
  return `url("data:image/svg+xml,${svg}")`;
}

/** Delicate symmetrical corner arabesque clasp for the classic Madinah Mushaf inner jadwāl */
const ClassicCornerClasp: React.FC<{
  position: 'tr' | 'tl' | 'br' | 'bl';
  color: string;
  accent: string;
}> = ({ position, color, accent }) => {
  const posClass =
    position === 'tr'
      ? 'top-0 right-0'
      : position === 'tl'
      ? 'top-0 left-0 -scale-x-100'
      : position === 'br'
      ? 'bottom-0 right-0 -scale-y-100'
      : 'bottom-0 left-0 -scale-x-100 -scale-y-100';

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 28 28"
      className={`pointer-events-none absolute w-4 h-4 sm:w-6 sm:h-6 ${posClass}`}
    >
      <path d="M27 1 L1 1 L1 27" fill="none" stroke={color} strokeWidth="1.2" opacity="0.65" />
      <path d="M27 4.5 L4.5 4.5 L4.5 27" fill="none" stroke={accent} strokeWidth="0.9" opacity="0.7" />
      <path d="M1 1 L11 1 Q7 7 1 11 Z" fill={color} opacity="0.22" />
      <circle cx="5.5" cy="5.5" r="1.8" fill={accent} />
    </svg>
  );
};

interface MushafSheetProps {
  pageNum: number;
  segments: PageSegment[];
  madinahLayout: MadinahPageLayout | null;
  fontClassName: string;
  baseLineHeight: number;
  paper: {
    bg: string;
    text: string;
    muted: string;
    border: string;
    frame: string;
    isDark: boolean;
  };
  selectedAyahKey: string | null;
  playingAyahKey: string | null;
  highlightsByAyah: Map<string, HighlightModel[]>;
  tajweedEnabled: boolean;
  tajweedLayout?: MadinahPageLayout | null;
  tajweedMap?: Map<string, TajweedSegment[]>;
  onSelectAyah: (ayah: QuranAyah) => void;
  spineSide?: 'left' | 'right' | null;
  isBookmarked?: boolean;
  onOpenTajweedLegend?: () => void;
  onToggleToolbar?: () => void;
}

/**
 * Single printed Madinah Mushaf page sheet.
 * - Primary mode (Tajweed OFF & KFGQPC QCF v1 loaded): renders the EXACT official
 *   King Fahd Complex 15-line printed page with per-page vector calligraphy & baked rosettes.
 * - Tajweed ON or uncached offline fallback: seamlessly fits bundled offline text inside
 *   the exact same ornate double-ruled parchment frame with zero vertical scrolling.
 */
const MushafSheet: React.FC<MushafSheetProps> = ({
  pageNum,
  segments,
  madinahLayout,
  fontClassName,
  baseLineHeight,
  paper,
  selectedAyahKey,
  playingAyahKey,
  highlightsByAyah,
  tajweedEnabled,
  tajweedLayout = null,
  tajweedMap,
  onSelectAyah,
  spineSide = null,
  isBookmarked = false,
  onOpenTajweedLegend,
  onToggleToolbar,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [fitFontSize, setFitFontSize] = useState<number>(22);
  const [fitLineHeight, setFitLineHeight] = useState<number>(baseLineHeight);
  const [qcfFontSize, setQcfFontSize] = useState<number>(22);

  // Fast lookup map so tapping any QCF glyph selects the exact QuranAyah object
  const ayahLookup = useMemo(() => {
    const map = new Map<string, QuranAyah>();
    for (const seg of segments) {
      for (const a of seg.ayahs) {
        map.set(`${a.surahNumber}_${a.numberInSurah}`, a);
      }
    }
    return map;
  }, [segments]);

  const useQcfExact = !tajweedEnabled && madinahLayout !== null;
  const useQcfTajweedExact = tajweedEnabled && tajweedLayout !== null;
  const activeQcfLayout = useQcfTajweedExact ? tajweedLayout : madinahLayout;

  const tajweedRows = useMemo(() => {
    if (!tajweedEnabled || useQcfTajweedExact || !madinahLayout || !tajweedMap || tajweedMap.size === 0) {
      return null;
    }
    return buildTajweedMadinahRows(madinahLayout, tajweedMap);
  }, [tajweedEnabled, useQcfTajweedExact, madinahLayout, tajweedMap]);

  const useTajweedExactLines =
    tajweedEnabled && !useQcfTajweedExact && tajweedRows !== null && tajweedRows.length > 0;

  const firstAyah = segments[0]?.ayahs[0];
  const juzNum = firstAyah?.juz;
  const hizbQuarter = firstAyah?.hizbQuarter;
  const hizbNum = hizbQuarter ? Math.ceil(hizbQuarter / 4) : null;
  const primarySurah = segments[0] ? getSurahById(segments[0].surah) : null;
  const isFatihah = pageNum === 1;
  const isBaqarahStart = pageNum === 2;

  const computeFitQcf = useCallback(() => {
    const container = containerRef.current;
    const content = contentRef.current;
    if (!container || !content || !activeQcfLayout) return;

    const cs = getComputedStyle(container);
    const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    // Reserve minimal side margin matching a real printed Mushaf frame
    const sideSafety = container.clientWidth < 500 ? 4 : 6;
    const availW = container.clientWidth - padX - sideSafety;
    const availH = container.clientHeight - padY - 6;
    if (availW <= 40 || availH <= 40) return;

    const textRows = content.querySelectorAll<HTMLElement>('[data-qcf-line="true"]');
    const basmalaRows = content.querySelectorAll<HTMLElement>('[data-qcf-basmala="true"]');
    const rowCount = Math.max(activeQcfLayout.rows.length, activeQcfLayout.isSpecialOpening ? 10 : 15);
    const hasSpecialRows = activeQcfLayout.rows.some(
      (r) => r.type === 'surah-header' || r.type === 'basmala'
    );
    const heightFactor = activeQcfLayout.isSpecialOpening
      ? 1.62
      : hasSpecialRows
      ? 1.66
      : 1.44;
    const maxByHeight = availH / (rowCount * heightFactor);

    let lo = 10;
    let hi = Math.min(44, Math.max(14, maxByHeight * 1.15));
    let best = lo;

    const applyQcfSize = (sz: number) => {
      content.style.fontSize = `${sz}px`;
      const basmalaPx = Math.max(12.5, sz * 0.62);
      basmalaRows.forEach((b) => {
        b.style.fontSize = `${basmalaPx}px`;
      });
    };

    // Measure intrinsic content height and token widths (ignoring justify-between stretching)
    const prevHeight = content.style.height;
    content.style.height = 'auto';
    textRows.forEach((row) => {
      row.style.width = 'fit-content';
      row.style.justifyContent = 'center';
    });

    for (let i = 0; i < 12; i++) {
      const mid = (lo + hi) / 2;
      applyQcfSize(mid);
      let widest = 0;
      textRows.forEach((row) => {
        const tokens = row.querySelectorAll<HTMLElement>(':scope > span');
        let lineW = row.scrollWidth;
        if (tokens.length > 0) {
          let minL = Infinity;
          let maxR = -Infinity;
          tokens.forEach((t) => {
            const r = t.getBoundingClientRect();
            if (r.width > 0) {
              if (r.left < minL) minL = r.left;
              if (r.right > maxR) maxR = r.right;
            }
          });
          if (maxR > minL) {
            lineW = Math.max(lineW, maxR - minL);
          }
        }
        if (lineW > widest) widest = lineW;
      });
      const fitsWidth = widest <= availW;
      const fitsHeight = content.scrollHeight <= availH;
      if (fitsWidth && fitsHeight) {
        best = mid;
        lo = mid;
      } else {
        hi = mid;
      }
    }

    let finalSize = Math.floor(best * 10) / 10;
    applyQcfSize(finalSize);
    while (content.scrollHeight > availH && finalSize > 10) {
      finalSize = Math.round((finalSize - 0.3) * 10) / 10;
      applyQcfSize(finalSize);
    }
    content.style.height = prevHeight;

    // On real printed Madinah Mushaf pages (both Classic QCF v1 and Tajweed QCF v4),
    // full 15-line rows justify flush edge-to-edge while shorter closing/opening lines stay centered.
    textRows.forEach((row) => {
      if (activeQcfLayout.isSpecialOpening) {
        row.style.width = 'fit-content';
        row.style.justifyContent = 'center';
        return;
      }
      const tokens = row.querySelectorAll<HTMLElement>(':scope > span');
      let naturalW = row.scrollWidth;
      if (tokens.length > 0) {
        let minL = Infinity;
        let maxR = -Infinity;
        tokens.forEach((t) => {
          const r = t.getBoundingClientRect();
          if (r.width > 0) {
            if (r.left < minL) minL = r.left;
            if (r.right > maxR) maxR = r.right;
          }
        });
        if (maxR > minL) naturalW = Math.max(naturalW, maxR - minL);
      }
      if (tokens.length >= 2 && naturalW >= availW * 0.8) {
        row.style.width = '100%';
        row.style.justifyContent = 'space-between';
      } else {
        row.style.width = 'fit-content';
        row.style.justifyContent = 'center';
      }
    });

    setQcfFontSize(finalSize);
  }, [activeQcfLayout]);

  const computeFitFallback = useCallback(() => {
    const container = containerRef.current;
    const content = contentRef.current;
    if (!container || !content || segments.length === 0) return;

    const cs = getComputedStyle(container);
    const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    const innerW = container.clientWidth - padX;
    const maxH = container.clientHeight - padY - 6;
    if (innerW <= 40 || maxH <= 40) return;

    const maxAllowed = isFatihah || isBaqarahStart ? 40 : 31;
    const minAllowed = 11;

    let lo = minAllowed;
    let hi = maxAllowed;
    let best = minAllowed;

    const applySize = (sz: number) => {
      const lh =
        sz < 15.5
          ? Math.min(baseLineHeight, 1.98)
          : sz < 18.5
          ? Math.min(baseLineHeight, 2.08)
          : Math.min(baseLineHeight, 2.2);
      content.style.fontSize = `${sz}px`;
      content.style.lineHeight = `${lh}`;
      const textBlocks = content.querySelectorAll<HTMLElement>('[data-mushaf-text="true"]');
      textBlocks.forEach((el) => {
        el.style.fontSize = `${sz}px`;
        el.style.lineHeight = `${lh}`;
      });
      return lh;
    };

    let chosenLh = baseLineHeight;
    for (let i = 0; i < 11; i++) {
      const mid = (lo + hi) / 2;
      const lh = applySize(mid);
      const textBlocks = content.querySelectorAll<HTMLElement>('[data-mushaf-text="true"]');
      let hasHorizontalOverflow = content.scrollWidth > innerW + 1;
      if (!hasHorizontalOverflow) {
        textBlocks.forEach((el) => {
          if (el.scrollWidth > el.clientWidth + 1) hasHorizontalOverflow = true;
        });
      }
      const fits = content.scrollHeight <= maxH && !hasHorizontalOverflow;
      if (fits) {
        best = mid;
        chosenLh = lh;
        lo = mid;
      } else {
        hi = mid;
      }
    }

    const finalSize = Math.floor(best * 10) / 10;
    applySize(finalSize);
    setFitFontSize(finalSize);
    setFitLineHeight(chosenLh);
  }, [baseLineHeight, isBaqarahStart, isFatihah, segments]);

  const computeFitTajweedLines = useCallback(() => {
    const container = containerRef.current;
    const content = contentRef.current;
    if (!container || !content || !tajweedRows || tajweedRows.length === 0) return;

    const cs = getComputedStyle(container);
    const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    const sideSafety = container.clientWidth < 500 ? 6 : 8;
    const availW = container.clientWidth - padX - sideSafety;
    const availH = container.clientHeight - padY - 6;
    if (availW <= 40 || availH <= 40) return;

    const lineEls = content.querySelectorAll<HTMLElement>('[data-tajweed-line="true"]');
    const isSpecialOpening = isFatihah || isBaqarahStart;
    const maxAllowed = isSpecialOpening ? 38 : 30;
    const minAllowed = 10;
    // Keep crisp diacritic clearance without inflating lines past phone height
    const lineLh = Math.min(Math.max(baseLineHeight * 0.72, 1.44), 1.62);

    const prevHeight = content.style.height;
    content.style.height = 'auto';

    let lo = minAllowed;
    let hi = maxAllowed;
    let best = minAllowed;

    for (let i = 0; i < 12; i += 1) {
      const mid = (lo + hi) / 2;
      content.style.fontSize = `${mid}px`;
      content.style.lineHeight = `${lineLh}`;
      const minGapPx = Math.max(3.5, mid * 0.22);

      let widest = 0;
      lineEls.forEach((lineEl) => {
        const toks = lineEl.querySelectorAll<HTMLElement>(':scope > [data-tj-tok="true"]');
        let total = 0;
        toks.forEach((t) => {
          total += t.getBoundingClientRect().width;
        });
        if (toks.length > 1) {
          const isCentered = lineEl.dataset.tjCenter === 'true';
          total += (toks.length - 1) * (isCentered ? Math.max(5, mid * 0.36) : minGapPx);
        }
        if (total > widest) widest = total;
      });

      const fitsWidth = widest <= availW;
      const fitsHeight = content.scrollHeight <= availH;
      if (fitsWidth && fitsHeight) {
        best = mid;
        lo = mid;
      } else {
        hi = mid;
      }
    }

    content.style.height = prevHeight;
    const finalSize = Math.floor(best * 10) / 10;
    content.style.fontSize = `${finalSize}px`;
    content.style.lineHeight = `${lineLh}`;
    setFitFontSize(finalSize);
    setFitLineHeight(lineLh);
  }, [baseLineHeight, isBaqarahStart, isFatihah, tajweedRows]);

  const computeFit = useCallback(() => {
    if (useQcfExact || useQcfTajweedExact) computeFitQcf();
    else if (useTajweedExactLines) computeFitTajweedLines();
    else computeFitFallback();
  }, [
    useQcfExact,
    useQcfTajweedExact,
    useTajweedExactLines,
    computeFitQcf,
    computeFitTajweedLines,
    computeFitFallback,
  ]);

  useLayoutEffect(() => {
    computeFit();
    const raf = requestAnimationFrame(() => computeFit());
    return () => cancelAnimationFrame(raf);
  }, [
    computeFit,
    fontClassName,
    pageNum,
    tajweedEnabled,
    tajweedLayout,
    tajweedMap,
    madinahLayout,
    tajweedRows,
  ]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const ro = new ResizeObserver(() => {
      computeFit();
    });
    ro.observe(container);

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => computeFit()).catch(() => {});
    }
    const handleFontsDone = () => computeFit();
    document.fonts?.addEventListener?.('loadingdone', handleFontsDone);
    return () => {
      ro.disconnect();
      document.fonts?.removeEventListener?.('loadingdone', handleFontsDone);
    };
  }, [computeFit]);

  const frameColor = paper.frame;
  const classicGold = paper.isDark ? '#D9B96D' : '#B58E3E';
  const classicLapis = paper.isDark ? '#2B5B84' : '#1B3B5A';
  const classicSoftBorder = paper.isDark ? 'rgba(217,185,109,0.34)' : 'rgba(181,142,62,0.48)';
  const classicOuterLine = paper.isDark ? 'rgba(43,91,132,0.72)' : '#10263B';

  const getHighlightBg = (key: string): string | undefined => {
    const isPlaying = playingAyahKey === key;
    const isSelected = selectedAyahKey === key;
    const ayahHighlights = highlightsByAyah.get(key) ?? [];
    const primaryHighlight = ayahHighlights[0];

    if (isPlaying) {
      return paper.isDark ? 'rgba(108, 199, 180, 0.25)' : 'rgba(11, 79, 67, 0.14)';
    }
    if (isSelected) {
      return paper.isDark ? 'rgba(217, 185, 109, 0.28)' : 'rgba(154, 123, 62, 0.18)';
    }
    if (primaryHighlight) {
      return `${colorIntToHex(primaryHighlight.color)}${paper.isDark ? '33' : '2E'}`;
    }
    return undefined;
  };

  return (
    <div
      className="relative flex flex-col h-full w-full select-none overflow-hidden"
      style={{
        backgroundColor: paper.bg,
        color: paper.text,
      }}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('[data-ayah-btn="true"]')) return;
        onToggleToolbar?.();
      }}
    >
      {/* Book spine shading in two-page spread */}
      {spineSide === 'right' && (
        <div className="pointer-events-none absolute inset-y-0 left-0 w-10 mushaf-spine-left z-10" />
      )}
      {spineSide === 'left' && (
        <div className="pointer-events-none absolute inset-y-0 right-0 w-10 mushaf-spine-right z-10" />
      )}

      {/* Ribbon Bookmark */}
      {isBookmarked && (
        <div
          className="pointer-events-none absolute top-0 left-7 z-20 w-4 h-7 rounded-b-sm shadow-sm opacity-95"
          style={{ backgroundColor: frameColor }}
          title="صفحة محفوظة"
        />
      )}

      {/* Outer Frame: classic brass Madinah Mushaf (default) vs ornate emerald-gold Tajweed Mushaf */}
      {tajweedEnabled ? (
        <div className="flex-1 min-h-0 flex flex-col px-1 sm:px-2.5 lg:px-3 pt-2 sm:pt-3 pb-1.5 sm:pb-2">
          {/* Top Overlapping Header Cartouches (الجزء العشرون | سورة ... #) */}
          <div className="relative z-10 shrink-0 flex items-end justify-between px-3 sm:px-5 -mb-[9px]">
            <div
              className="px-2.5 sm:px-3.5 py-0.5 rounded-t-[4px] rounded-b-[2px] text-[10px] sm:text-[11px] font-amiri font-bold leading-tight whitespace-nowrap shadow-xs"
              style={{
                backgroundColor: paper.bg,
                color: paper.isDark ? '#E9EEEB' : '#142019',
                border: `1.5px solid ${paper.isDark ? '#D9B96D' : '#0E723B'}`,
                boxShadow: `inset 0 0 0 1px ${paper.isDark ? 'rgba(217,185,109,0.28)' : 'rgba(201,162,61,0.55)'}`,
              }}
            >
              {getJuzArabicName(juzNum) || (juzNum ? `الجزء ${toArabicDigits(juzNum)}` : '')}
              {hizbNum ? (
                <span className="hidden sm:inline opacity-65 font-tajawal text-[9.5px] font-medium mr-1.5">
                  · الحزب {toArabicDigits(hizbNum)}
                </span>
              ) : null}
            </div>

            <div
              className="px-2.5 sm:px-3.5 py-0.5 rounded-t-[4px] rounded-b-[2px] text-[10px] sm:text-[11px] font-amiri font-bold leading-tight whitespace-nowrap shadow-xs"
              style={{
                backgroundColor: paper.bg,
                color: paper.isDark ? '#E9EEEB' : '#142019',
                border: `1.5px solid ${paper.isDark ? '#D9B96D' : '#0E723B'}`,
                boxShadow: `inset 0 0 0 1px ${paper.isDark ? 'rgba(217,185,109,0.28)' : 'rgba(201,162,61,0.55)'}`,
              }}
            >
              {primarySurah
                ? `سورة ${primarySurah.arabicName} ${toArabicDigits(primarySurah.id)}`
                : ''}
            </div>
          </div>

          <div
            className="flex-1 min-h-0 flex flex-col p-[5px] sm:p-[8px] rounded-[4px]"
            style={{
              backgroundImage: buildOrnateBorderBg(paper.isDark),
              backgroundSize: '16px 16px',
              border: `1.5px solid ${paper.isDark ? '#1E4632' : '#084C26'}`,
              boxShadow: `inset 0 0 0 1px ${paper.isDark ? '#D9B96D' : '#D4AF37'}`,
            }}
          >
            <div
              className="flex-1 min-h-0 flex flex-col overflow-hidden rounded-[2px]"
              style={{
                backgroundColor: paper.bg,
                border: `1.5px solid ${paper.isDark ? '#D9B96D' : '#C9A23D'}`,
              }}
            >
              <div
                ref={containerRef}
                data-mushaf-frame="true"
                className={`relative flex-1 min-h-0 flex flex-col justify-center overflow-hidden px-1.5 sm:px-2.5 ${
                  isFatihah || isBaqarahStart ? 'py-4 sm:py-6' : 'pt-3 sm:pt-3.5 pb-2 sm:pb-2.5'
                }`}
                style={{
                  borderBottom: `1px solid ${paper.isDark ? 'rgba(217,185,109,0.2)' : 'rgba(14,114,59,0.16)'}`,
                }}
              >
                {useQcfTajweedExact && tajweedLayout ? (
                  /* Official Quran Foundation / KFGQPC QCF V4 COLRv1 Verified Tajweed Mushaf */
                  <div
                    ref={contentRef}
                    className={`w-full h-full flex flex-col ${
                      tajweedLayout.isSpecialOpening
                        ? 'justify-center gap-2 sm:gap-2.5'
                        : 'justify-between'
                    }`}
                    style={{ fontSize: `${qcfFontSize}px` }}
                  >
                    {tajweedLayout.rows.map((row, idx) => {
                      if (row.type === 'surah-header') {
                        const surahMeta = getSurahById(row.surah);
                        return (
                          <div
                            key={`qcf4-h-${row.surah}-${idx}`}
                            className={`shrink-0 flex items-center justify-center ${
                              tajweedLayout.isSpecialOpening
                                ? 'mb-1'
                                : idx > 0
                                ? 'pt-1.5 pb-0.5'
                                : 'pb-0.5'
                            }`}
                          >
                            <div className="w-full max-w-[98%]">
                              <IslamicFrame
                                variant="tajweed"
                                title={`سُورَةُ ${surahMeta.arabicName}`}
                                surahNumber={surahMeta.id}
                                verseCount={surahMeta.verseCount}
                                isDark={paper.isDark}
                                textColor={paper.text}
                                compact
                              />
                            </div>
                          </div>
                        );
                      }

                      if (row.type === 'basmala') {
                        return (
                          <div
                            key={`qcf4-b-${row.surah}-${idx}`}
                            data-qcf-basmala="true"
                            className="font-amiri font-bold text-center shrink-0 flex items-center justify-center pt-0.5 pb-1"
                            style={{
                              fontSize: `${Math.max(12.5, qcfFontSize * 0.62)}px`,
                              lineHeight: 1.48,
                              color: paper.text,
                            }}
                          >
                            {BASMALA}
                          </div>
                        );
                      }

                      const paletteName = getQcfTajweedPaletteName(pageNum, paper.isDark);
                      return (
                        <div
                          key={`qcf4-l-${row.lineNumber}-${idx}`}
                          data-qcf-line="true"
                          data-qcf4-line="true"
                          className="w-fit mx-auto flex items-center justify-center whitespace-nowrap leading-[1.3]"
                          style={{
                            fontFamily: `'${tajweedLayout.fontFamily}', 'Amiri Quran', serif`,
                            fontPalette: paletteName,
                            color: paper.text,
                            letterSpacing: 0,
                          }}
                        >
                          {row.tokens.map((tok, tIdx) => {
                            const bg = getHighlightBg(tok.verseKey);
                            const ayahObj = ayahLookup.get(tok.verseKey);
                            return (
                              <span
                                key={`${tok.verseKey}-${tIdx}`}
                                data-ayah-btn="true"
                                role="button"
                                tabIndex={-1}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (ayahObj) onSelectAyah(ayahObj);
                                }}
                                className="inline-block cursor-pointer transition-colors hover:opacity-80 rounded-[3px]"
                                style={{
                                  backgroundColor: bg,
                                  paddingInline: '0.015em',
                                }}
                              >
                                {tok.code}
                              </span>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                ) : useTajweedExactLines && tajweedRows ? (
                  <div
                    ref={contentRef}
                    className={`w-full h-full flex flex-col ${
                      isFatihah || isBaqarahStart
                        ? 'justify-center gap-2 sm:gap-2.5'
                        : 'justify-between'
                    }`}
                    style={{ fontSize: `${fitFontSize}px`, lineHeight: fitLineHeight }}
                  >
                    {tajweedRows.map((row, idx) => {
                      if (row.type === 'surah-header') {
                        const surahMeta = getSurahById(row.surah);
                        return (
                          <div
                            key={`tj-h-${row.surah}-${idx}`}
                            className={`shrink-0 flex items-center justify-center ${
                              isFatihah || isBaqarahStart
                                ? 'mb-1'
                                : idx > 0
                                ? 'pt-1.5 pb-0.5'
                                : 'pb-0.5'
                            }`}
                          >
                            <div className="w-full max-w-[98%]">
                              <IslamicFrame
                                variant="tajweed"
                                title={`سُورَةُ ${surahMeta.arabicName}`}
                                surahNumber={surahMeta.id}
                                verseCount={surahMeta.verseCount}
                                isDark={paper.isDark}
                                textColor={paper.text}
                                compact
                              />
                            </div>
                          </div>
                        );
                      }

                      if (row.type === 'basmala') {
                        return (
                          <div
                            key={`tj-b-${row.surah}-${idx}`}
                            className={`${fontClassName} text-center shrink-0 flex items-center justify-center pt-0.5 pb-1 select-text`}
                            style={{
                              fontSize: `${Math.max(13, fitFontSize * 0.94)}px`,
                              lineHeight: 1.48,
                              color: paper.text,
                            }}
                          >
                            {BASMALA}
                          </div>
                        );
                      }

                      return (
                        <div
                          key={`tj-l-${row.lineNumber}-${idx}`}
                          data-tajweed-line="true"
                          data-tj-center={row.shouldCenter ? 'true' : 'false'}
                          className={`${fontClassName} w-full flex items-center whitespace-nowrap ${
                            row.shouldCenter ? 'justify-center' : 'justify-between'
                          }`}
                          style={{
                            color: paper.text,
                            gap: row.shouldCenter ? '0.38em' : undefined,
                          }}
                        >
                          {row.tokens.map((tok, tIdx) => {
                            const bgStyle = getHighlightBg(tok.verseKey);
                            const ayahObj = ayahLookup.get(tok.verseKey);
                            const ayahHighlights = highlightsByAyah.get(tok.verseKey) ?? [];
                            const hasNote = ayahHighlights.some(
                              (h) => h.note && h.note.trim().length > 0
                            );

                            if (tok.type === 'end') {
                              return (
                                <span
                                  key={`tj-e-${tok.verseKey}-${tIdx}`}
                                  data-tj-tok="true"
                                  data-ayah-btn="true"
                                  role="button"
                                  tabIndex={-1}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (ayahObj) onSelectAyah(ayahObj);
                                  }}
                                  className="inline-flex items-center shrink-0 cursor-pointer hover:opacity-85 rounded"
                                  style={{ backgroundColor: bgStyle }}
                                >
                                  <AyahMarker
                                    number={tok.ayah}
                                    color={paper.isDark ? '#D9B96D' : '#1E3A2F'}
                                    hasNote={hasNote}
                                    noteColor={paper.isDark ? '#6CC7B4' : '#0B4F43'}
                                  />
                                </span>
                              );
                            }

                            return (
                              <span
                                key={`tj-w-${tok.verseKey}-${tIdx}`}
                                data-tj-tok="true"
                                data-ayah-btn="true"
                                role="button"
                                tabIndex={-1}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (ayahObj) onSelectAyah(ayahObj);
                                }}
                                className="inline-block shrink-0 cursor-pointer transition-colors hover:opacity-85 rounded-[2px]"
                                style={{ backgroundColor: bgStyle }}
                              >
                                <QuranTajweedText
                                  segments={tok.segments}
                                  fallbackText=""
                                  isDark={paper.isDark}
                                />
                              </span>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div
                    ref={contentRef}
                    className={`w-full ${isFatihah || isBaqarahStart ? 'max-w-[92%] mx-auto' : ''}`}
                    style={{ fontSize: `${fitFontSize}px`, lineHeight: fitLineHeight }}
                  >
                    {segments.map((seg) => {
                      const surahMeta = getSurahById(seg.surah);
                      const showSurahHeader = seg.start === 1;
                      const showBasmala = showSurahHeader && seg.surah !== 1 && seg.surah !== 9;

                      return (
                        <div key={`${seg.surah}-${seg.start}`} className="mb-1 last:mb-0">
                          {showSurahHeader && (
                            <div className="my-1.5">
                              <IslamicFrame
                                variant="tajweed"
                                title={`سُورَةُ ${surahMeta.arabicName}`}
                                surahNumber={surahMeta.id}
                                verseCount={surahMeta.verseCount}
                                isDark={paper.isDark}
                                textColor={paper.text}
                                compact
                              />
                            </div>
                          )}

                          {showBasmala && (
                            <div
                              data-mushaf-text="true"
                              className={`${fontClassName} text-center mb-1 select-text`}
                              style={{
                                fontSize: `${Math.max(13, fitFontSize * 0.94)}px`,
                                lineHeight: Math.min(fitLineHeight, 1.85),
                                color: paper.text,
                              }}
                            >
                              {BASMALA}
                            </div>
                          )}

                          <p
                            data-mushaf-text="true"
                            className={`${fontClassName} ${
                              isFatihah ? 'text-center' : 'text-justify [text-align-last:center]'
                            }`}
                            style={{
                              fontSize: `${fitFontSize}px`,
                              lineHeight: fitLineHeight,
                              color: paper.text,
                            }}
                          >
                            {seg.ayahs.map((ayah) => {
                              const key = `${ayah.surahNumber}_${ayah.numberInSurah}`;
                              const ayahHighlights = highlightsByAyah.get(key) ?? [];
                              const hasNote = ayahHighlights.some(
                                (h) => h.note && h.note.trim().length > 0
                              );
                              const tjSegs = tajweedMap?.get(key);
                              const bgStyle = getHighlightBg(key);

                              return (
                                <span
                                  key={key}
                                  data-ayah-btn="true"
                                  role="button"
                                  tabIndex={0}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onSelectAyah(ayah);
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.preventDefault();
                                      onSelectAyah(ayah);
                                    }
                                  }}
                                  className="rounded transition-colors cursor-pointer hover:opacity-85"
                                  style={{
                                    backgroundColor: bgStyle,
                                    boxDecorationBreak: 'clone',
                                    WebkitBoxDecorationBreak: 'clone',
                                  }}
                                >
                                  {tjSegs ? (
                                    <QuranTajweedText
                                      segments={tjSegs}
                                      fallbackText={ayah.text}
                                      isDark={paper.isDark}
                                    />
                                  ) : (
                                    ayah.text
                                  )}
                                  {ayah.isSajda && (
                                    <span
                                      className="whitespace-nowrap font-normal"
                                      style={{ color: '#0E723B', fontSize: '0.82em' }}
                                      title="موضع سجدة تلاوة"
                                    >
                                      {'\u2060\u2009۩'}
                                    </span>
                                  )}
                                  <span className="whitespace-nowrap">
                                    {'\u2060\u2009'}
                                    <AyahMarker
                                      number={ayah.numberInSurah}
                                      color={paper.isDark ? '#D9B96D' : '#1E3A2F'}
                                      hasNote={hasNote}
                                      noteColor={paper.isDark ? '#6CC7B4' : '#0B4F43'}
                                    />
                                  </span>{' '}
                                </span>
                              );
                            })}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {onOpenTajweedLegend && (
                <TajweedLegendStrip
                  isDark={paper.isDark}
                  onOpenFullLegend={onOpenTajweedLegend}
                />
              )}
            </div>
          </div>

          <div className="shrink-0 flex items-center justify-center pt-1">
            <span
              className="text-sm sm:text-[15px] font-amiri font-bold tabular-nums leading-none px-3"
              style={{ color: paper.text }}
            >
              {toArabicDigits(pageNum)}
            </span>
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col px-1 sm:px-2.5 lg:px-3 pt-2 sm:pt-3 pb-1 sm:pb-2.5">
          {/* Heirloom Royal Lapis & Gold Madinah Mushaf Running Header */}
          <div className="shrink-0 flex items-center justify-between gap-1.5 sm:gap-2 px-1.5 sm:px-2 pb-1 sm:pb-1.5">
            <span
              className="text-[10.5px] sm:text-xs font-amiri font-bold whitespace-nowrap truncate"
              style={{ color: classicLapis }}
            >
              {getJuzArabicName(juzNum) || (juzNum ? `الجزء ${toArabicDigits(juzNum)}` : '')}
            </span>

            <div className="flex items-center gap-2 min-w-0">
              <span
                aria-hidden="true"
                className="hidden sm:inline-block w-7 h-px opacity-45"
                style={{ backgroundColor: classicGold }}
              />
              <span
                aria-hidden="true"
                className="hidden sm:inline-block w-1.5 h-1.5 rotate-45 shrink-0"
                style={{ backgroundColor: classicGold }}
              />
              <span
                className="font-amiri font-bold text-[13px] sm:text-[16px] truncate"
                style={{ color: paper.text }}
              >
                {primarySurah ? `سُورَةُ ${primarySurah.arabicName}` : ''}
              </span>
              <span
                aria-hidden="true"
                className="hidden sm:inline-block w-1.5 h-1.5 rotate-45 shrink-0"
                style={{ backgroundColor: classicGold }}
              />
              <span
                aria-hidden="true"
                className="hidden sm:inline-block w-7 h-px opacity-45"
                style={{ backgroundColor: classicGold }}
              />
            </div>

            <span
              className="text-[10.5px] sm:text-xs font-amiri font-bold tabular-nums whitespace-nowrap truncate"
              style={{ color: classicLapis }}
            >
              {hizbNum ? `الحزب ${toArabicDigits(hizbNum)}` : ''}
            </span>
          </div>

          {/* Layered Royal Lapis-Blue & Antique Gold Tazhib Frame */}
          <div
            className="flex-1 min-h-0 flex flex-col rounded-[5px] p-[4px] sm:p-[6px]"
            style={{
              backgroundImage: buildClassicBorderBg(paper.isDark),
              backgroundSize: '14px 14px',
              border: `1.5px solid ${classicOuterLine}`,
              boxShadow: `inset 0 0 0 1px ${classicGold}`,
            }}
          >
            <div
              className="flex-1 min-h-0 flex flex-col rounded-[3px] p-[2px] sm:p-[3px]"
              style={{
                backgroundColor: paper.bg,
                border: `1.25px solid ${classicGold}`,
              }}
            >
              <div
                ref={containerRef}
                data-mushaf-frame="true"
                className={`relative flex-1 min-h-0 flex flex-col justify-center overflow-hidden rounded-[2px] px-1.5 sm:px-2.5 ${
                  isFatihah || isBaqarahStart ? 'py-4 sm:py-7' : 'pt-2.5 sm:pt-3 pb-2 sm:pb-2.5'
                }`}
                style={{
                  border: `1px solid ${classicSoftBorder}`,
                  backgroundImage:
                    isFatihah || isBaqarahStart
                      ? paper.isDark
                        ? 'radial-gradient(circle at 50% 50%, rgba(217,185,109,0.08), transparent 72%)'
                        : 'radial-gradient(circle at 50% 50%, rgba(27,59,90,0.045), transparent 70%)'
                      : paper.isDark
                      ? undefined
                      : 'radial-gradient(circle at 50% 0%, rgba(181,142,62,0.04), transparent 55%)',
                }}
              >
                {/* Symmetrical Corner Arabesque Clasps */}
                <ClassicCornerClasp position="tr" color={classicLapis} accent={classicGold} />
                <ClassicCornerClasp position="tl" color={classicLapis} accent={classicGold} />
                <ClassicCornerClasp position="br" color={classicLapis} accent={classicGold} />
                <ClassicCornerClasp position="bl" color={classicLapis} accent={classicGold} />

            {useQcfExact && madinahLayout ? (
              <div
                ref={contentRef}
                className={`w-full h-full flex flex-col ${
                  madinahLayout.isSpecialOpening
                    ? 'justify-center gap-2 sm:gap-2.5'
                    : 'justify-between'
                }`}
                style={{ fontSize: `${qcfFontSize}px` }}
              >
                {madinahLayout.rows.map((row, idx) => {
                  if (row.type === 'surah-header') {
                    const surahMeta = getSurahById(row.surah);
                    return (
                      <div
                        key={`h-${row.surah}-${idx}`}
                        className={`shrink-0 flex items-center justify-center ${
                          madinahLayout.isSpecialOpening
                            ? 'mb-1'
                            : idx > 0
                            ? 'pt-2 pb-0.5'
                            : 'pb-0.5'
                        }`}
                      >
                        <div className="w-full max-w-[98%]">
                          <IslamicFrame
                            variant="classic"
                            title={`سُورَةُ ${surahMeta.arabicName}`}
                            rightText={surahMeta.type}
                            leftText={`${toArabicDigits(surahMeta.verseCount)} آية`}
                            isDark={paper.isDark}
                            frameColor={classicGold}
                            bgColor={paper.isDark ? '#131E27' : '#FCF8EE'}
                            textColor={paper.text}
                            compact
                          />
                        </div>
                      </div>
                    );
                  }

                  if (row.type === 'basmala') {
                    return (
                      <div
                        key={`b-${row.surah}-${idx}`}
                        data-qcf-basmala="true"
                        className="font-amiri font-bold text-center shrink-0 flex items-center justify-center pt-0.5 pb-1"
                        style={{
                          fontSize: `${Math.max(12.5, qcfFontSize * 0.62)}px`,
                          lineHeight: 1.48,
                          color: paper.text,
                        }}
                      >
                        {BASMALA}
                      </div>
                    );
                  }

                  return (
                    <div
                      key={`l-${row.lineNumber}-${idx}`}
                      data-qcf-line="true"
                      className="w-fit mx-auto flex items-center justify-center whitespace-nowrap leading-[1.3]"
                      style={{
                        fontFamily: `'${madinahLayout.fontFamily}', 'Amiri Quran', serif`,
                        color: paper.text,
                        letterSpacing: 0,
                      }}
                    >
                      {row.tokens.map((tok, tIdx) => {
                        const bg = getHighlightBg(tok.verseKey);
                        const ayahObj = ayahLookup.get(tok.verseKey);
                        return (
                          <span
                            key={`${tok.verseKey}-${tIdx}`}
                            data-ayah-btn="true"
                            role="button"
                            tabIndex={-1}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (ayahObj) onSelectAyah(ayahObj);
                            }}
                            className="inline-block cursor-pointer transition-colors hover:opacity-80 rounded-[3px]"
                            style={{
                              backgroundColor: bg,
                              color: tok.isEnd ? frameColor : paper.text,
                            }}
                          >
                            {tok.code}
                          </span>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Seamless Unified Frame for Color-Coded Tajweed OR Offline Uncached Fallback */
              <div
                ref={contentRef}
                className={`w-full ${isFatihah || isBaqarahStart ? 'max-w-[92%] mx-auto' : ''}`}
                style={{ fontSize: `${fitFontSize}px`, lineHeight: fitLineHeight }}
              >
                {segments.map((seg) => {
                  const surahMeta = getSurahById(seg.surah);
                  const showSurahHeader = seg.start === 1;
                  const showBasmala = showSurahHeader && seg.surah !== 1 && seg.surah !== 9;

                  return (
                    <div key={`${seg.surah}-${seg.start}`} className="mb-1 last:mb-0">
                      {showSurahHeader && (
                        <div className="my-1.5">
                          <IslamicFrame
                            variant="classic"
                            title={`سُورَةُ ${surahMeta.arabicName}`}
                            rightText={surahMeta.type}
                            leftText={`${toArabicDigits(surahMeta.verseCount)} آية`}
                            isDark={paper.isDark}
                            frameColor={frameColor}
                            bgColor={paper.isDark ? '#151D1A' : 'rgba(154,123,62,0.08)'}
                            textColor={paper.text}
                            compact
                          />
                        </div>
                      )}

                      {showBasmala && (
                        <div
                          data-mushaf-text="true"
                          className={`${fontClassName} text-center mb-1 select-text`}
                          style={{
                            fontSize: `${Math.max(13, fitFontSize * 0.94)}px`,
                            lineHeight: Math.min(fitLineHeight, 1.85),
                            color: paper.text,
                          }}
                        >
                          {BASMALA}
                        </div>
                      )}

                      <p
                        data-mushaf-text="true"
                        className={`${fontClassName} ${
                          isFatihah ? 'text-center' : 'text-justify [text-align-last:center]'
                        }`}
                        style={{
                          fontSize: `${fitFontSize}px`,
                          lineHeight: fitLineHeight,
                          color: paper.text,
                        }}
                      >
                        {seg.ayahs.map((ayah) => {
                          const key = `${ayah.surahNumber}_${ayah.numberInSurah}`;
                          const ayahHighlights = highlightsByAyah.get(key) ?? [];
                          const hasNote = ayahHighlights.some(
                            (h) => h.note && h.note.trim().length > 0
                          );
                          const tjSegs = tajweedEnabled ? tajweedMap?.get(key) : undefined;
                          const bgStyle = getHighlightBg(key);

                          return (
                            <span
                              key={key}
                              data-ayah-btn="true"
                              role="button"
                              tabIndex={0}
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectAyah(ayah);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  onSelectAyah(ayah);
                                }
                              }}
                              className="rounded px-[1px] transition-colors cursor-pointer hover:opacity-85"
                              style={{
                                backgroundColor: bgStyle,
                                boxDecorationBreak: 'clone',
                                WebkitBoxDecorationBreak: 'clone',
                              }}
                            >
                              {tajweedEnabled && tjSegs ? (
                                <QuranTajweedText
                                  segments={tjSegs}
                                  fallbackText={ayah.text}
                                  isDark={paper.isDark}
                                />
                              ) : (
                                ayah.text
                              )}
                              {ayah.isSajda && (
                                <span
                                  className="whitespace-nowrap font-normal"
                                  style={{ color: frameColor, fontSize: '0.82em' }}
                                  title="موضع سجدة تلاوة"
                                >
                                  {'\u2060\u00A0۩'}
                                </span>
                              )}
                              <span className="whitespace-nowrap">
                                {'\u2060\u00A0'}
                                <AyahMarker
                                  number={ayah.numberInSurah}
                                  color={frameColor}
                                  hasNote={hasNote}
                                  noteColor={paper.isDark ? '#6CC7B4' : '#0B4F43'}
                                />
                              </span>{' '}
                            </span>
                          );
                        })}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
              </div>
            </div>
          </div>

          {/* Heirloom Lapis & Gold Octagonal Page Number Medallion Footer */}
          <div className="shrink-0 flex items-center justify-center gap-2 sm:gap-2.5 pt-1 sm:pt-1.5">
            <span
              aria-hidden="true"
              className="w-8 sm:w-14 h-px opacity-45"
              style={{ backgroundColor: classicGold }}
            />
            <span
              className="inline-flex items-center justify-center text-[11.5px] sm:text-[13px] font-amiri font-bold tabular-nums px-3 sm:px-3.5 py-0.5 rounded-[4px] leading-tight"
              style={{
                color: '#F7F1E1',
                backgroundColor: paper.isDark ? '#10283D' : '#1B3B5A',
                border: `1.25px solid ${classicGold}`,
                boxShadow: `inset 0 0 0 1px ${paper.isDark ? 'rgba(217,185,109,0.28)' : 'rgba(247,241,225,0.25)'}`,
              }}
            >
              {toArabicDigits(pageNum)}
            </span>
            <span
              aria-hidden="true"
              className="w-8 sm:w-14 h-px opacity-45"
              style={{ backgroundColor: classicGold }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

interface QuranBookViewProps {
  pageNum: number;
  rightSegments: PageSegment[];
  leftSegments: PageSegment[] | null;
  rightMadinahLayout: MadinahPageLayout | null;
  leftMadinahLayout: MadinahPageLayout | null;
  rightPageNum: number;
  leftPageNum: number | null;
  isSpreadActive: boolean;
  twoPageSpreadPref: boolean;
  onToggleTwoPageSpread: () => void;
  fontClassName: string;
  baseLineHeight: number;
  paper: {
    name: string;
    bg: string;
    text: string;
    muted: string;
    border: string;
    frame: string;
    isDark: boolean;
  };
  selectedAyahKey: string | null;
  playingAyahKey: string | null;
  highlightsByAyah: Map<string, HighlightModel[]>;
  tajweedEnabled: boolean;
  tajweedLoading: boolean;
  rightTajweedLayout?: MadinahPageLayout | null;
  leftTajweedLayout?: MadinahPageLayout | null;
  rightTajweedMap?: Map<string, TajweedSegment[]>;
  leftTajweedMap?: Map<string, TajweedSegment[]>;
  onToggleTajweed: () => void;
  onOpenTajweedLegend: () => void;
  onOpenJump: () => void;
  onOpenDisplay: () => void;
  onLogWirdPage: () => void;
  onSelectAyah: (ayah: QuranAyah) => void;
  onPrevPage: () => void;
  onNextPage: () => void;
  onExitBookMode: () => void;
  isBookmarked: (p: number) => boolean;
  onToggleBookmark: () => void;
}

export const QuranBookView: React.FC<QuranBookViewProps> = ({
  pageNum,
  rightSegments,
  leftSegments,
  rightMadinahLayout,
  leftMadinahLayout,
  rightPageNum,
  leftPageNum,
  isSpreadActive,
  twoPageSpreadPref,
  onToggleTwoPageSpread,
  fontClassName,
  baseLineHeight,
  paper,
  selectedAyahKey,
  playingAyahKey,
  highlightsByAyah,
  tajweedEnabled,
  tajweedLoading,
  rightTajweedLayout = null,
  leftTajweedLayout = null,
  rightTajweedMap,
  leftTajweedMap,
  onToggleTajweed,
  onOpenTajweedLegend,
  onOpenJump,
  onOpenDisplay,
  onLogWirdPage,
  onSelectAyah,
  onPrevPage,
  onNextPage,
  onExitBookMode,
  isBookmarked,
  onToggleBookmark,
}) => {
  const [chromeVisible, setChromeVisible] = useState(true);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  // Gently auto-hide after opening so users see the controls first, then enjoy pure Mushaf
  useEffect(() => {
    const id = window.setTimeout(() => setChromeVisible(false), 3800);
    return () => window.clearTimeout(id);
  }, []);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;

    if (Math.abs(dx) < 55 || Math.abs(dy) > Math.abs(dx) * 0.7) return;
    // Arabic RTL Mushaf page turn: swipe right -> next page, swipe left -> previous page
    if (dx > 0) {
      onNextPage();
    } else {
      onPrevPage();
    }
  };

  const primarySurah = rightSegments[0] ? getSurahById(rightSegments[0].surah) : null;
  const activeBookmarked =
    isBookmarked(rightPageNum) || (isSpreadActive && leftPageNum ? isBookmarked(leftPageNum) : false);

  return (
    <div
      className="fixed inset-0 z-40 h-[100dvh] w-full overflow-hidden flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
      style={{
        backgroundColor: paper.isDark ? '#090D0B' : '#E5DFD0',
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Floating Minimal Top Bar */}
      <div
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-200 ${
          chromeVisible
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 -translate-y-2 pointer-events-none'
        }`}
      >
        <div className="mx-auto max-w-6xl px-2 sm:px-6 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <div
            className="flex items-center justify-between gap-1.5 sm:gap-2 rounded-2xl border px-2 sm:px-3 py-1.5 sm:py-2 shadow-lg backdrop-blur-md"
            style={{
              backgroundColor: paper.isDark
                ? 'rgba(16, 22, 20, 0.92)'
                : 'rgba(255, 252, 245, 0.94)',
              borderColor: paper.border,
              color: paper.text,
            }}
          >
            {/* Right cluster: Back + Index */}
            <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
              <button
                type="button"
                onClick={onExitBookMode}
                aria-label="العودة للقرآن"
                className="h-9 w-9 rounded-xl flex items-center justify-center border hover:opacity-80 cursor-pointer shrink-0"
                style={{ borderColor: paper.border }}
              >
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOpenJump}
                aria-label="الفهرس والانتقال السريع"
                className="h-9 px-2 sm:px-2.5 rounded-xl border flex items-center gap-1 sm:gap-1.5 hover:opacity-85 cursor-pointer min-w-0"
                style={{ borderColor: paper.border }}
              >
                <List className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" style={{ color: paper.frame }} />
                <div className="text-right min-w-0 leading-tight">
                  <div className="text-[11px] sm:text-xs font-bold truncate">
                    {primarySurah ? `سورة ${primarySurah.arabicName}` : 'الفهرس'}
                  </div>
                  <div className="text-[10px] tabular-nums truncate" style={{ color: paper.muted }}>
                    {isSpreadActive && leftPageNum
                      ? `ص ${toArabicDigits(rightPageNum)}–${toArabicDigits(leftPageNum)}`
                      : `ص ${toArabicDigits(pageNum)}`}
                  </div>
                </div>
              </button>
            </div>

            {/* Left cluster: Two-Mushaf Switcher (عادي | مجوّد), Spread, Bookmark, Display */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <div
                className="inline-flex h-9 rounded-xl border p-0.5 text-[11px] sm:text-xs font-bold"
                style={{ borderColor: paper.border }}
                role="group"
                aria-label="اختيار المصحف"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (tajweedEnabled) onToggleTajweed();
                  }}
                  aria-pressed={!tajweedEnabled}
                  aria-label="المصحف العادي غير المجود"
                  className={`px-2 sm:px-2.5 rounded-[9px] transition-colors cursor-pointer whitespace-nowrap ${
                    !tajweedEnabled
                      ? 'bg-[var(--primary)] text-white dark:text-[#0D1311]'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  عادي
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!tajweedEnabled) onToggleTajweed();
                  }}
                  aria-pressed={tajweedEnabled}
                  aria-label="مصحف التجويد الملوّن"
                  className={`px-2 sm:px-2.5 rounded-[9px] transition-colors inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    tajweedEnabled
                      ? 'bg-[#0E723B] text-white'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  <Palette className="w-3 h-3" />
                  <span className={tajweedLoading ? 'animate-pulse' : ''}>مجوّد</span>
                </button>
              </div>

              {tajweedEnabled && (
                <button
                  type="button"
                  onClick={onOpenTajweedLegend}
                  aria-label="دليل ألوان التجويد"
                  className="hidden sm:inline-flex h-9 px-2.5 rounded-xl border text-xs font-medium items-center cursor-pointer"
                  style={{ borderColor: paper.border, color: paper.text }}
                >
                  الألوان
                </button>
              )}

              <button
                type="button"
                onClick={onToggleTwoPageSpread}
                aria-label={twoPageSpreadPref ? 'صفحة واحدة' : 'صفحتان متقابلتان'}
                title={twoPageSpreadPref ? 'عرض صفحة واحدة' : 'عرض صفحتين'}
                className="hidden lg:inline-flex h-9 px-2.5 rounded-xl border text-xs font-medium items-center gap-1.5 cursor-pointer"
                style={{ borderColor: paper.border, color: paper.text }}
              >
                {twoPageSpreadPref ? (
                  <>
                    <Square className="w-3.5 h-3.5" />
                    <span>صفحة</span>
                  </>
                ) : (
                  <>
                    <Columns2 className="w-3.5 h-3.5" />
                    <span>صفحتان</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onToggleBookmark}
                aria-label="حفظ علامة مرجعية"
                title={activeBookmarked ? 'إزالة العلامة' : 'حفظ علامة'}
                className="h-9 w-9 rounded-xl border flex items-center justify-center cursor-pointer"
                style={{
                  borderColor: activeBookmarked ? paper.frame : paper.border,
                  color: activeBookmarked ? paper.frame : paper.text,
                }}
              >
                <Bookmark className="w-4 h-4" fill={activeBookmarked ? 'currentColor' : 'none'} />
              </button>

              <button
                type="button"
                onClick={onOpenDisplay}
                aria-label="مظهر المصحف"
                title="مظهر المصحف"
                className="h-9 px-2.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                style={{ borderColor: paper.border, color: paper.text }}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">المظهر</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Book Canvas (exact viewport height — zero vertical scroll) */}
      <div className="flex-1 min-h-0 w-full flex items-center justify-center p-0 sm:p-3 lg:p-4">
        <div
          className={`relative h-full w-full overflow-hidden sm:rounded-xl sm:shadow-2xl ${
            isSpreadActive
              ? 'max-w-[1380px] grid grid-cols-2 border'
              : 'max-w-[720px] border-0 sm:border'
          }`}
          style={{
            borderColor: paper.border,
            backgroundColor: paper.bg,
          }}
        >
          {/* Right Page in RTL */}
          <MushafSheet
            pageNum={rightPageNum}
            segments={rightSegments}
            madinahLayout={rightMadinahLayout}
            fontClassName={fontClassName}
            baseLineHeight={baseLineHeight}
            paper={paper}
            selectedAyahKey={selectedAyahKey}
            playingAyahKey={playingAyahKey}
            highlightsByAyah={highlightsByAyah}
            tajweedEnabled={tajweedEnabled}
            tajweedLayout={rightTajweedLayout}
            tajweedMap={rightTajweedMap}
            onSelectAyah={onSelectAyah}
            spineSide={isSpreadActive ? 'right' : null}
            isBookmarked={isBookmarked(rightPageNum)}
            onOpenTajweedLegend={onOpenTajweedLegend}
            onToggleToolbar={() => setChromeVisible((v) => !v)}
          />

          {/* Left Facing Page */}
          {isSpreadActive && leftPageNum && leftSegments && (
            <MushafSheet
              pageNum={leftPageNum}
              segments={leftSegments}
              madinahLayout={leftMadinahLayout}
              fontClassName={fontClassName}
              baseLineHeight={baseLineHeight}
              paper={paper}
              selectedAyahKey={selectedAyahKey}
              playingAyahKey={playingAyahKey}
              highlightsByAyah={highlightsByAyah}
              tajweedEnabled={tajweedEnabled}
              tajweedLayout={leftTajweedLayout}
              tajweedMap={leftTajweedMap}
              onSelectAyah={onSelectAyah}
              spineSide="left"
              isBookmarked={isBookmarked(leftPageNum)}
              onOpenTajweedLegend={onOpenTajweedLegend}
              onToggleToolbar={() => setChromeVisible((v) => !v)}
            />
          )}

          {/* Discrete Edge Turn Buttons (Right = Prev, Left = Next in RTL) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPrevPage();
            }}
            disabled={pageNum <= 1}
            aria-label="الصفحة السابقة"
            className={`hidden sm:flex absolute right-1.5 top-1/2 -translate-y-1/2 z-30 h-11 w-9 items-center justify-center rounded-full border backdrop-blur-sm transition-opacity cursor-pointer disabled:opacity-20 ${
              chromeVisible ? 'opacity-90' : 'opacity-20 hover:opacity-85'
            }`}
            style={{
              backgroundColor: paper.isDark ? 'rgba(16,22,20,0.78)' : 'rgba(255,252,245,0.86)',
              borderColor: paper.border,
              color: paper.text,
            }}
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNextPage();
            }}
            disabled={isSpreadActive && leftPageNum ? leftPageNum >= 604 : pageNum >= 604}
            aria-label="الصفحة التالية"
            className={`hidden sm:flex absolute left-1.5 top-1/2 -translate-y-1/2 z-30 h-11 w-9 items-center justify-center rounded-full border backdrop-blur-sm transition-opacity cursor-pointer disabled:opacity-20 ${
              chromeVisible ? 'opacity-90' : 'opacity-20 hover:opacity-85'
            }`}
            style={{
              backgroundColor: paper.isDark ? 'rgba(16,22,20,0.78)' : 'rgba(255,252,245,0.86)',
              borderColor: paper.border,
              color: paper.text,
            }}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Floating Minimal Bottom Bar */}
      <div
        className={`fixed bottom-0 inset-x-0 z-50 transition-all duration-200 pointer-events-none ${
          chromeVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
        }`}
      >
        <div className="mx-auto max-w-lg px-3 pb-[max(0.65rem,env(safe-area-inset-bottom))] flex justify-center">
          <div
            className="pointer-events-auto flex items-center gap-2.5 sm:gap-3 rounded-full border px-3.5 sm:px-4 py-1 text-xs font-medium shadow-lg backdrop-blur-md"
            style={{
              backgroundColor: paper.isDark
                ? 'rgba(16, 22, 20, 0.90)'
                : 'rgba(255, 252, 245, 0.94)',
              borderColor: paper.border,
              color: paper.muted,
            }}
          >
            <button
              type="button"
              onClick={onPrevPage}
              disabled={pageNum <= 1}
              className="min-h-[34px] px-1 hover:text-[var(--primary)] disabled:opacity-30 cursor-pointer whitespace-nowrap"
            >
              السابقة
            </button>
            <button
              type="button"
              onClick={onOpenJump}
              className="min-h-[34px] px-1 tabular-nums font-bold hover:opacity-80 cursor-pointer whitespace-nowrap"
              style={{ color: paper.text }}
            >
              {toArabicDigits(pageNum)} / {toArabicDigits(604)}
            </button>
            <button
              type="button"
              onClick={onNextPage}
              disabled={isSpreadActive && leftPageNum ? leftPageNum >= 604 : pageNum >= 604}
              className="min-h-[34px] px-1 hover:text-[var(--primary)] disabled:opacity-30 cursor-pointer whitespace-nowrap"
            >
              التالية
            </button>
            <span className="h-3.5 w-px opacity-40" style={{ backgroundColor: paper.border }} />
            <button
              type="button"
              onClick={onLogWirdPage}
              className="min-h-[34px] px-1 inline-flex items-center gap-1 font-bold hover:opacity-85 cursor-pointer whitespace-nowrap"
              style={{ color: paper.isDark ? '#6CC7B4' : '#0B4F43' }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ورد</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
