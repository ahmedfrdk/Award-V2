import React from 'react';
import { BookOpen, Check, Copy, Highlighter, Pause, Play, Share2 } from 'lucide-react';
import { HighlightModel, PageSegment, QuranAyah } from '../../types/models';
import { getSurahById } from '../../data/surahsData';
import { IslamicFrame } from '../IslamicFrame';
import { colorIntToHex, toArabicDigits } from '../../utils/arabic';
import { TajweedSegment } from '../../utils/tajweed';
import { AyahMarker } from './AyahMarker';
import { QuranTajweedText } from './QuranTajweedText';

interface QuranVerseListViewProps {
  segments: PageSegment[];
  fontSize: number;
  fontClassName?: string;
  lineHeight?: number;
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
  isAudioPlaying: boolean;
  highlightsByAyah: Map<string, HighlightModel[]>;
  tajweedEnabled?: boolean;
  tajweedMap?: Map<string, TajweedSegment[]>;
  getTafsir: (surah: number, ayah: number) => string;
  tafsirReady: boolean;
  copiedKey: string | null;
  onSelectAyah: (ayah: QuranAyah) => void;
  onPlayAyah: (ayah: QuranAyah) => void;
  onCopyAyah: (ayah: QuranAyah) => void;
  onShareAyah: (ayah: QuranAyah) => void;
}

const BASMALA = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

export const QuranVerseListView: React.FC<QuranVerseListViewProps> = ({
  segments,
  fontSize,
  fontClassName = 'font-uthmanic',
  lineHeight = 2.1,
  paper,
  selectedAyahKey,
  playingAyahKey,
  isAudioPlaying,
  highlightsByAyah,
  tajweedEnabled = false,
  tajweedMap,
  getTafsir,
  tafsirReady,
  copiedKey,
  onSelectAyah,
  onPlayAyah,
  onCopyAyah,
  onShareAyah,
}) => {
  return (
    <div
      className="rounded-2xl border overflow-hidden divide-y"
      style={{
        backgroundColor: paper.bg,
        borderColor: paper.border,
        color: paper.text,
      }}
    >
      {segments.map((seg) => {
        const surahMeta = getSurahById(seg.surah);
        const showHeader = seg.start === 1;
        const showBasmala = showHeader && seg.surah !== 1 && seg.surah !== 9;

        return (
          <div key={`${seg.surah}-${seg.start}`} style={{ borderColor: paper.border }}>
            {showHeader && (
              <div className="px-5 sm:px-8 pt-4">
                <IslamicFrame
                  title={`سُورَةُ ${surahMeta.arabicName}`}
                  rightText={surahMeta.type}
                  leftText={`${toArabicDigits(surahMeta.verseCount)} آية`}
                  isDark={paper.isDark}
                  frameColor={paper.frame}
                  bgColor={paper.isDark ? '#151D1A' : 'rgba(154,123,62,0.08)'}
                  textColor={paper.text}
                />
                {showBasmala && (
                  <div
                    className={`${fontClassName} text-center pb-4`}
                    style={{ fontSize: `${Math.max(22, Math.round(fontSize * 0.88))}px` }}
                  >
                    {BASMALA}
                  </div>
                )}
              </div>
            )}

            <div className="divide-y" style={{ borderColor: paper.border }}>
              {seg.ayahs.map((ayah) => {
                const key = `${ayah.surahNumber}_${ayah.numberInSurah}`;
                const isSelected = selectedAyahKey === key;
                const isThisPlaying = playingAyahKey === key && isAudioPlaying;
                const ayahHighlights = highlightsByAyah.get(key) ?? [];
                const primaryHl = ayahHighlights[0];
                const tafsirText = tafsirReady ? getTafsir(ayah.surahNumber, ayah.numberInSurah) : '';
                const tjSegs = tajweedEnabled ? tajweedMap?.get(key) : undefined;

                return (
                  <article
                    key={key}
                    className="px-5 sm:px-8 py-5 transition-colors"
                    style={{
                      borderColor: paper.border,
                      backgroundColor: isSelected
                        ? paper.isDark
                          ? 'rgba(217, 185, 109, 0.09)'
                          : 'rgba(154, 123, 62, 0.07)'
                        : undefined,
                    }}
                  >
                    {/* Ayah Header Meta & Action Toolbar */}
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <div className="flex items-center gap-2 text-xs tabular-nums" style={{ color: paper.muted }}>
                        <span className="font-bold" style={{ color: paper.frame }}>
                          {ayah.surahNumber}:{ayah.numberInSurah}
                        </span>
                        {ayah.isSajda && <span>· سجدة تلاوة ۩</span>}
                        {primaryHl && (
                          <span className="inline-flex items-center gap-1">
                            ·
                            <span
                              className="inline-block w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: colorIntToHex(primaryHl.color) }}
                            />
                            مميزة
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onPlayAyah(ayah)}
                          aria-label={isThisPlaying ? 'إيقاف الآية' : 'تشغيل الآية'}
                          className="w-9 h-9 rounded-full flex items-center justify-center transition-colors hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                          style={{ color: isThisPlaying ? paper.frame : paper.muted }}
                        >
                          {isThisPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectAyah(ayah)}
                          aria-label="التفسير والملاحظات"
                          className="w-9 h-9 rounded-full flex items-center justify-center transition-colors hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                          style={{ color: isSelected ? paper.frame : paper.muted }}
                        >
                          {ayahHighlights.length > 0 ? (
                            <Highlighter className="w-4 h-4" />
                          ) : (
                            <BookOpen className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onCopyAyah(ayah)}
                          aria-label="نسخ الآية"
                          className="w-9 h-9 rounded-full flex items-center justify-center transition-colors hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                          style={{ color: paper.muted }}
                        >
                          {copiedKey === key ? (
                            <Check className="w-4 h-4 text-[var(--primary)]" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onShareAyah(ayah)}
                          aria-label="مشاركة الآية"
                          className="w-9 h-9 rounded-full flex items-center justify-center transition-colors hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                          style={{ color: paper.muted }}
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Ayah Uthmanic Text */}
                    <p
                      className={`${fontClassName} text-right cursor-pointer`}
                      onClick={() => onSelectAyah(ayah)}
                      style={{
                        fontSize: `${fontSize}px`,
                        lineHeight,
                        color: paper.text,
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
                      )}{' '}
                      <AyahMarker number={ayah.numberInSurah} color={paper.frame} />
                    </p>

                    {/* Inline Verbatim Tafsir al-Muyassar */}
                    {tafsirText && (
                      <div
                        className="mt-3.5 pt-3 border-t text-sm leading-[1.9]"
                        style={{
                          borderColor: paper.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                          color: paper.muted,
                        }}
                      >
                        <span className="font-bold text-xs ml-2" style={{ color: paper.frame }}>
                          التفسير الميسر:
                        </span>
                        {tafsirText}
                      </div>
                    )}

                    {/* Saved Note Preview */}
                    {ayahHighlights.some((h) => h.note?.trim()) && (
                      <div
                        className="mt-2.5 text-xs px-3 py-2 rounded-lg"
                        style={{
                          backgroundColor: paper.isDark
                            ? 'rgba(108,199,180,0.12)'
                            : 'rgba(11,79,67,0.07)',
                          color: paper.text,
                        }}
                      >
                        ملاحظة: {ayahHighlights.find((h) => h.note?.trim())?.note}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};
