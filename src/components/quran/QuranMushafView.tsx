import React from 'react';
import { IslamicFrame } from '../IslamicFrame';
import { HighlightModel, PageSegment, QuranAyah } from '../../types/models';
import { getSurahById } from '../../data/surahsData';
import { colorIntToHex, toArabicDigits } from '../../utils/arabic';
import { TajweedSegment } from '../../utils/tajweed';
import { AyahMarker } from './AyahMarker';
import { QuranTajweedText } from './QuranTajweedText';

interface QuranMushafViewProps {
  pageNum: number;
  segments: PageSegment[];
  fontSize: number;
  fontClassName?: string;
  lineHeight?: number;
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
  tajweedEnabled?: boolean;
  tajweedMap?: Map<string, TajweedSegment[]>;
  onSelectAyah: (ayah: QuranAyah) => void;
}

const BASMALA = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

export const QuranMushafView: React.FC<QuranMushafViewProps> = ({
  pageNum,
  segments,
  fontSize,
  fontClassName = 'font-uthmanic',
  lineHeight = 2.2,
  paper,
  selectedAyahKey,
  playingAyahKey,
  highlightsByAyah,
  tajweedEnabled = false,
  tajweedMap,
  onSelectAyah,
}) => {
  const firstAyah = segments[0]?.ayahs[0];
  const juzNum = firstAyah?.juz;
  const hizbQuarter = firstAyah?.hizbQuarter;
  const hizbNum = hizbQuarter ? Math.ceil(hizbQuarter / 4) : null;
  const isFatihah = pageNum === 1;
  const isBaqarahStart = pageNum === 2;

  return (
    <article
      className="rounded-2xl border shadow-sm transition-colors duration-200 overflow-hidden"
      style={{
        backgroundColor: paper.bg,
        borderColor: paper.border,
        color: paper.text,
      }}
    >
      {/* Subtle running header */}
      <div
        className="px-5 sm:px-8 pt-4 pb-2.5 flex items-center justify-between text-xs border-b"
        style={{ borderColor: paper.border, color: paper.muted }}
      >
        <span>{juzNum ? `الجزء ${toArabicDigits(juzNum)}` : ''}</span>
        <span className="font-medium" style={{ color: paper.text }}>
          {segments[0] ? `سورة ${getSurahById(segments[0].surah).arabicName}` : ''}
        </span>
        <span className="tabular-nums">
          {hizbNum ? `الحزب ${toArabicDigits(hizbNum)}` : `ص ${toArabicDigits(pageNum)}`}
        </span>
      </div>

      {/* Main Mushaf body */}
      <div
        className={`px-5 sm:px-10 md:px-12 py-6 sm:py-9 ${
          isFatihah || isBaqarahStart ? 'max-w-2xl mx-auto' : ''
        }`}
      >
        <div
          className="relative rounded-xl p-[3px]"
          style={{
            border: `1.5px solid ${paper.isDark ? 'rgba(217,185,109,0.34)' : 'rgba(154,123,62,0.42)'}`,
          }}
        >
          <div
            className="rounded-lg px-4 sm:px-7 py-5 sm:py-7"
            style={{
              border: `1px solid ${paper.isDark ? 'rgba(217,185,109,0.2)' : 'rgba(154,123,62,0.25)'}`,
            }}
          >
            {segments.map((seg) => {
              const surahMeta = getSurahById(seg.surah);
              const showSurahHeader = seg.start === 1;
              const showBasmala = showSurahHeader && seg.surah !== 1 && seg.surah !== 9;

              return (
                <div key={`${seg.surah}-${seg.start}`} className="mb-3 last:mb-0">
                  {showSurahHeader && (
                    <IslamicFrame
                      title={`سُورَةُ ${surahMeta.arabicName}`}
                      rightText={surahMeta.type}
                      leftText={`${toArabicDigits(surahMeta.verseCount)} آية`}
                      isDark={paper.isDark}
                      frameColor={paper.frame}
                      bgColor={paper.isDark ? '#151D1A' : 'rgba(154,123,62,0.08)'}
                      textColor={paper.text}
                    />
                  )}

                  {showBasmala && (
                    <div
                      className={`${fontClassName} text-center mb-5 mt-1 select-text`}
                      style={{
                        fontSize: `${Math.max(22, Math.round(fontSize * 0.92))}px`,
                        lineHeight: 1.9,
                        color: paper.text,
                      }}
                    >
                      {BASMALA}
                    </div>
                  )}

                  <p
                    className={`${fontClassName} ${
                      isFatihah ? 'text-center' : 'text-justify [text-align-last:center]'
                    }`}
                    style={{
                      fontSize: `${fontSize}px`,
                      lineHeight,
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
                          ? 'rgba(108, 199, 180, 0.20)'
                          : 'rgba(11, 79, 67, 0.12)'
                        : isSelected
                        ? paper.isDark
                          ? 'rgba(217, 185, 109, 0.22)'
                          : 'rgba(154, 123, 62, 0.16)'
                        : primaryHighlight
                        ? `${colorIntToHex(primaryHighlight.color)}${paper.isDark ? '33' : '2E'}`
                        : undefined;

                      return (
                        <span
                          key={key}
                          role="button"
                          tabIndex={0}
                          onClick={() => onSelectAyah(ayah)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectAyah(ayah);
                            }
                          }}
                          title={`آية ${ayah.numberInSurah} — اضغط للتفسير والاستماع والتظليل`}
                          className="rounded-md px-0.5 transition-colors cursor-pointer hover:opacity-85"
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
                              style={{ color: paper.frame, fontSize: '0.82em' }}
                              title="موضع سجدة تلاوة"
                            >
                              {'\u2060\u00A0۩'}
                            </span>
                          )}
                          <span className="whitespace-nowrap">
                            {'\u2060\u00A0'}
                            <AyahMarker
                              number={ayah.numberInSurah}
                              color={paper.frame}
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

      {/* Page footer */}
      <div
        className="px-5 sm:px-8 py-3 border-t flex items-center justify-between text-xs tabular-nums"
        style={{ borderColor: paper.border, color: paper.muted }}
      >
        <span>اضغط على أي آية للتفسير أو الاستماع</span>
        <span className="font-bold text-sm" style={{ color: paper.text }}>
          {toArabicDigits(pageNum)}
        </span>
      </div>
    </article>
  );
};
