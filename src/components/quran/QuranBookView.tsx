import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Palette,
  SlidersHorizontal,
  Square,
  X,
} from 'lucide-react';
import { HighlightModel, PageSegment, QuranAyah } from '../../types/models';
import { getSurahById } from '../../data/surahsData';
import { IslamicFrame } from '../IslamicFrame';
import { colorIntToHex, toArabicDigits } from '../../utils/arabic';
import { TajweedSegment } from '../../utils/tajweed';
import { AyahMarker } from './AyahMarker';
import { QuranTajweedText } from './QuranTajweedText';

const BASMALA = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

interface MushafSheetProps {
  pageNum: number;
  segments: PageSegment[];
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
  tajweedMap?: Map<string, TajweedSegment[]>;
  onSelectAyah: (ayah: QuranAyah) => void;
  spineSide?: 'left' | 'right' | null;
  isBookmarked?: boolean;
  onToggleToolbar?: () => void;
}

/**
 * Single printed Mushaf page sheet that automatically fits ALL content inside its viewport
 * box with zero vertical scrolling using a fast binary search on font size.
 */
const MushafSheet: React.FC<MushafSheetProps> = ({
  pageNum,
  segments,
  fontClassName,
  baseLineHeight,
  paper,
  selectedAyahKey,
  playingAyahKey,
  highlightsByAyah,
  tajweedEnabled,
  tajweedMap,
  onSelectAyah,
  spineSide = null,
  isBookmarked = false,
  onToggleToolbar,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [fitFontSize, setFitFontSize] = useState<number>(22);
  const [fitLineHeight, setFitLineHeight] = useState<number>(baseLineHeight);

  const firstAyah = segments[0]?.ayahs[0];
  const juzNum = firstAyah?.juz;
  const hizbQuarter = firstAyah?.hizbQuarter;
  const hizbNum = hizbQuarter ? Math.ceil(hizbQuarter / 4) : null;
  const primarySurah = segments[0] ? getSurahById(segments[0].surah) : null;
  const isFatihah = pageNum === 1;
  const isBaqarahStart = pageNum === 2;

  const computeFit = useCallback(() => {
    const container = containerRef.current;
    const content = contentRef.current;
    if (!container || !content || segments.length === 0) return;

    const maxH = container.clientHeight - 4;
    if (maxH <= 40) return;

    // Special centered pages (Al-Fatihah & opening of Al-Baqarah) allow larger calligraphic sizing
    const maxAllowed = isFatihah || isBaqarahStart ? 40 : 31;
    const minAllowed = 11.5;

    let lo = minAllowed;
    let hi = maxAllowed;
    let best = minAllowed;

    const applySize = (sz: number) => {
      const lh = sz < 16 ? Math.min(baseLineHeight, 1.82) : sz < 19 ? Math.min(baseLineHeight, 1.94) : Math.min(baseLineHeight, 2.08);
      content.style.fontSize = `${sz}px`;
      content.style.lineHeight = `${lh}`;
      const textBlocks = content.querySelectorAll<HTMLElement>('[data-mushaf-text="true"]');
      textBlocks.forEach((el) => {
        el.style.fontSize = `${sz}px`;
        el.style.lineHeight = `${lh}`;
      });
      return lh;
    };

    // Binary search 9 iterations for crisp sub-pixel accuracy without overflow
    let chosenLh = baseLineHeight;
    for (let i = 0; i < 9; i++) {
      const mid = (lo + hi) / 2;
      const lh = applySize(mid);
      const fits = content.scrollHeight <= maxH && content.scrollWidth <= container.clientWidth + 2;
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

  useLayoutEffect(() => {
    computeFit();
    const raf = requestAnimationFrame(() => computeFit());
    return () => cancelAnimationFrame(raf);
  }, [computeFit, fontClassName, pageNum, tajweedEnabled, tajweedMap]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const ro = new ResizeObserver(() => {
      computeFit();
    });
    ro.observe(container);

    // Recompute once web fonts finish loading so metrics match exact rendered glyphs
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => computeFit()).catch(() => {});
    }
    return () => ro.disconnect();
  }, [computeFit]);

  const frameColor = paper.frame;
  const softBorder = paper.isDark ? 'rgba(217,185,109,0.28)' : 'rgba(154,123,62,0.38)';
  const outerBorder = paper.isDark ? 'rgba(217,185,109,0.45)' : 'rgba(154,123,62,0.62)';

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

      {/* Subtle corner bookmark ribbon */}
      {isBookmarked && (
        <div
          className="pointer-events-none absolute top-0 left-6 z-20 w-4 h-7 rounded-b-sm shadow-sm opacity-90"
          style={{ backgroundColor: frameColor }}
          title="صفحة محفوظة"
        />
      )}

      {/* Outer ornate double-ruled printed Mushaf frame */}
      <div className="flex-1 min-h-0 flex flex-col px-2.5 sm:px-5 pt-2.5 sm:pt-4 pb-2 sm:pb-3.5">
        {/* Running Printed Header */}
        <div
          className="shrink-0 flex items-center justify-between text-[11px] sm:text-xs font-medium px-2 pb-1.5"
          style={{ color: paper.muted }}
        >
          <span className="truncate">{juzNum ? `الجزء ${toArabicDigits(juzNum)}` : ''}</span>
          <span className="font-bold truncate mx-2" style={{ color: paper.text }}>
            {primarySurah ? `سورة ${primarySurah.arabicName}` : ''}
          </span>
          <span className="tabular-nums truncate">
            {hizbNum ? `الحزب ${toArabicDigits(hizbNum)}` : ''}
          </span>
        </div>

        {/* Double-border printed frame */}
        <div
          className="flex-1 min-h-0 flex flex-col rounded-[6px] p-[3px]"
          style={{ border: `1.5px solid ${outerBorder}` }}
        >
          <div
            ref={containerRef}
            className="flex-1 min-h-0 flex flex-col justify-center overflow-hidden rounded-[3px] px-2.5 sm:px-5 py-1.5 sm:py-2.5"
            style={{ border: `1px solid ${softBorder}` }}
          >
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
                      <div className="my-1">
                        <IslamicFrame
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
                        const isSelected = selectedAyahKey === key;
                        const isPlaying = playingAyahKey === key;
                        const ayahHighlights = highlightsByAyah.get(key) ?? [];
                        const primaryHighlight = ayahHighlights[0];
                        const hasNote = ayahHighlights.some((h) => h.note && h.note.trim().length > 0);
                        const tjSegs = tajweedEnabled ? tajweedMap?.get(key) : undefined;

                        const bgStyle = isPlaying
                          ? paper.isDark
                            ? 'rgba(108, 199, 180, 0.24)'
                            : 'rgba(11, 79, 67, 0.14)'
                          : isSelected
                          ? paper.isDark
                            ? 'rgba(217, 185, 109, 0.26)'
                            : 'rgba(154, 123, 62, 0.18)'
                          : primaryHighlight
                          ? `${colorIntToHex(primaryHighlight.color)}${paper.isDark ? '33' : '2E'}`
                          : undefined;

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
          </div>
        </div>

        {/* Running Page Number Footer */}
        <div className="shrink-0 flex items-center justify-center pt-1.5">
          <span
            className="text-xs font-bold tabular-nums px-3 py-0.5 rounded-full border"
            style={{
              color: paper.text,
              borderColor: softBorder,
              backgroundColor: paper.isDark ? 'rgba(217,185,109,0.08)' : 'rgba(154,123,62,0.06)',
            }}
          >
            {toArabicDigits(pageNum)}
          </span>
        </div>
      </div>
    </div>
  );
};

interface QuranBookViewProps {
  pageNum: number;
  rightSegments: PageSegment[];
  leftSegments: PageSegment[] | null;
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
  rightTajweedMap?: Map<string, TajweedSegment[]>;
  leftTajweedMap?: Map<string, TajweedSegment[]>;
  onToggleTajweed: () => void;
  onOpenTajweedLegend: () => void;
  onOpenDisplay: () => void;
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
  rightTajweedMap,
  leftTajweedMap,
  onToggleTajweed,
  onOpenTajweedLegend,
  onOpenDisplay,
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

  // Subtle auto-hide for distraction-free printed Mushaf feel on mobile
  useEffect(() => {
    const id = window.setTimeout(() => setChromeVisible(false), 3200);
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
    // In Arabic RTL Mushaf: swipe right -> next page, swipe left -> previous page
    if (dx > 0) {
      onNextPage();
    } else {
      onPrevPage();
    }
  };

  const primarySurah = rightSegments[0] ? getSurahById(rightSegments[0].surah) : null;

  return (
    <div
      className="fixed inset-0 z-40 h-[100dvh] w-screen overflow-hidden flex flex-col"
      style={{
        backgroundColor: paper.isDark ? '#090D0B' : '#E7E1D3',
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Floating Minimal Top Bar (toggles on tap) */}
      <div
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-200 ${
          chromeVisible
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 -translate-y-2 pointer-events-none'
        }`}
      >
        <div
          className="mx-auto max-w-6xl px-3 sm:px-6 pt-2.5"
        >
          <div
            className="flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 shadow-lg backdrop-blur-md"
            style={{
              backgroundColor: paper.isDark
                ? 'rgba(16, 22, 20, 0.90)'
                : 'rgba(255, 252, 245, 0.92)',
              borderColor: paper.border,
              color: paper.text,
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={onExitBookMode}
                aria-label="العودة"
                className="h-9 w-9 rounded-xl flex items-center justify-center border hover:opacity-80 cursor-pointer shrink-0"
                style={{ borderColor: paper.border }}
              >
                <X className="w-4 h-4" />
              </button>
              <div className="min-w-0 leading-tight">
                <div className="text-xs sm:text-sm font-bold truncate">
                  {primarySurah ? `سورة ${primarySurah.arabicName}` : 'المصحف الشريف'}
                </div>
                <div className="text-[11px] tabular-nums truncate" style={{ color: paper.muted }}>
                  {isSpreadActive && leftPageNum
                    ? `صفحتان ${toArabicDigits(rightPageNum)}–${toArabicDigits(leftPageNum)}`
                    : `صفحة ${toArabicDigits(pageNum)}`}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onToggleTajweed}
                aria-label="تفعيل مصحف التجويد"
                title="مصحف التجويد"
                className={`h-9 px-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  tajweedEnabled ? 'bg-[var(--primary)] text-white dark:text-[#0D1311] border-[var(--primary)]' : ''
                }`}
                style={!tajweedEnabled ? { borderColor: paper.border, color: paper.text } : undefined}
              >
                <Palette className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {tajweedLoading ? 'جاري...' : 'التجويد'}
                </span>
              </button>

              {tajweedEnabled && (
                <button
                  type="button"
                  onClick={onOpenTajweedLegend}
                  aria-label="دليل ألوان التجويد"
                  className="h-9 px-2.5 rounded-xl border text-xs font-medium cursor-pointer"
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
                aria-label="حفظ علامة"
                className="h-9 w-9 rounded-xl border flex items-center justify-center cursor-pointer"
                style={{
                  borderColor: isBookmarked(pageNum) ? paper.frame : paper.border,
                  color: isBookmarked(pageNum) ? paper.frame : paper.text,
                }}
              >
                <Bookmark
                  className="w-4 h-4"
                  fill={isBookmarked(pageNum) ? 'currentColor' : 'none'}
                />
              </button>

              <button
                type="button"
                onClick={onOpenDisplay}
                aria-label="الخط والمظهر"
                className="h-9 px-2.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                style={{ borderColor: paper.border, color: paper.text }}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">الخط والمظهر</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Book Canvas (fills exact viewport height — zero vertical scroll) */}
      <div className="flex-1 min-h-0 w-full flex items-center justify-center p-0 sm:p-3 lg:p-4">
        <div
          className={`relative h-full w-full overflow-hidden sm:rounded-xl sm:shadow-2xl ${
            isSpreadActive
              ? 'max-w-[1380px] grid grid-cols-2 border'
              : 'max-w-[780px] border-0 sm:border'
          }`}
          style={{
            borderColor: paper.border,
            backgroundColor: paper.bg,
          }}
        >
          {/* Right Page in RTL (appears first in DOM on the right side!) */}
          <MushafSheet
            pageNum={rightPageNum}
            segments={rightSegments}
            fontClassName={fontClassName}
            baseLineHeight={baseLineHeight}
            paper={paper}
            selectedAyahKey={selectedAyahKey}
            playingAyahKey={playingAyahKey}
            highlightsByAyah={highlightsByAyah}
            tajweedEnabled={tajweedEnabled}
            tajweedMap={rightTajweedMap}
            onSelectAyah={onSelectAyah}
            spineSide={isSpreadActive ? 'right' : null}
            isBookmarked={isBookmarked(rightPageNum)}
            onToggleToolbar={() => setChromeVisible((v) => !v)}
          />

          {/* Left Facing Page (Two-Page Open Mushaf Spread on wide desktop) */}
          {isSpreadActive && leftPageNum && leftSegments && (
            <MushafSheet
              pageNum={leftPageNum}
              segments={leftSegments}
              fontClassName={fontClassName}
              baseLineHeight={baseLineHeight}
              paper={paper}
              selectedAyahKey={selectedAyahKey}
              playingAyahKey={playingAyahKey}
              highlightsByAyah={highlightsByAyah}
              tajweedEnabled={tajweedEnabled}
              tajweedMap={leftTajweedMap}
              onSelectAyah={onSelectAyah}
              spineSide="left"
              isBookmarked={isBookmarked(leftPageNum)}
              onToggleToolbar={() => setChromeVisible((v) => !v)}
            />
          )}

          {/* Discrete Edge Turn Buttons (Right = Prev Page, Left = Next Page in RTL) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPrevPage();
            }}
            disabled={pageNum <= 1}
            aria-label="الصفحة السابقة"
            className={`hidden sm:flex absolute right-1.5 top-1/2 -translate-y-1/2 z-30 h-11 w-9 items-center justify-center rounded-full border backdrop-blur-sm transition-opacity cursor-pointer disabled:opacity-20 ${
              chromeVisible ? 'opacity-85' : 'opacity-20 hover:opacity-85'
            }`}
            style={{
              backgroundColor: paper.isDark ? 'rgba(16,22,20,0.75)' : 'rgba(255,252,245,0.8)',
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
              chromeVisible ? 'opacity-85' : 'opacity-20 hover:opacity-85'
            }`}
            style={{
              backgroundColor: paper.isDark ? 'rgba(16,22,20,0.75)' : 'rgba(255,252,245,0.8)',
              borderColor: paper.border,
              color: paper.text,
            }}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Bottom Discrete Progress Bar + Quick Toggle Hint */}
      <div
        className={`fixed bottom-0 inset-x-0 z-50 transition-all duration-200 pointer-events-none ${
          chromeVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
        }`}
      >
        <div className="mx-auto max-w-md px-4 pb-3 flex justify-center">
          <div
            className="pointer-events-auto flex items-center gap-3 rounded-full border px-4 py-1.5 text-[11px] font-medium shadow-md backdrop-blur-md"
            style={{
              backgroundColor: paper.isDark
                ? 'rgba(16, 22, 20, 0.88)'
                : 'rgba(255, 252, 245, 0.92)',
              borderColor: paper.border,
              color: paper.muted,
            }}
          >
            <button
              type="button"
              onClick={onPrevPage}
              disabled={pageNum <= 1}
              className="hover:text-[var(--primary)] disabled:opacity-30 cursor-pointer"
            >
              السابقة
            </button>
            <span className="tabular-nums font-bold" style={{ color: paper.text }}>
              {toArabicDigits(pageNum)} / {toArabicDigits(604)}
            </span>
            <button
              type="button"
              onClick={onNextPage}
              disabled={pageNum >= 604}
              className="hover:text-[var(--primary)] disabled:opacity-30 cursor-pointer"
            >
              التالية
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
