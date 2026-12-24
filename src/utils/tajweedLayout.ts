import { MadinahPageLayout } from './madinahLayout';
import { TajweedSegment } from './tajweed';

export type TajweedLineToken =
  | {
      type: 'word';
      verseKey: string;
      surah: number;
      ayah: number;
      segments: TajweedSegment[];
    }
  | {
      type: 'end';
      verseKey: string;
      surah: number;
      ayah: number;
    };

export type TajweedPageRow =
  | { type: 'surah-header'; surah: number; lineNumber: number }
  | { type: 'basmala'; surah: number; lineNumber: number }
  | {
      type: 'text';
      lineNumber: number;
      tokens: TajweedLineToken[];
      shouldCenter: boolean;
    };

const STANDALONE_PAUSE_RE = /^[\u06D6-\u06DC\u06E9]+$/;
const RUB_EL_HIZB_RE = /^[\u06DE]+$/;

function plainWordText(word: TajweedSegment[]): string {
  return word.map((s) => s.text).join('').trim();
}

function appendWordSegments(target: TajweedSegment[], extra: TajweedSegment[], spacer = '\u00A0'): void {
  if (spacer) {
    target.push({ text: spacer });
  }
  for (const seg of extra) {
    const last = target[target.length - 1];
    if (last && last.rule === seg.rule) {
      last.text += seg.text;
    } else {
      target.push(seg.rule ? { text: seg.text, rule: seg.rule } : { text: seg.text });
    }
  }
}

/**
 * Splits a verse's TajweedSegment[] into individual whitespace-delimited words
 * while preserving every color rule across boundaries.
 * - Standalone Quranic stop/pause signs (ۖ ۗ ۘ ۙ ۚ ۛ ۜ ۩) stay glued to the preceding word.
 * - Leading Rub-el-Hizb markers (۞) stay glued to the following word (matching KFGQPC word indices).
 */
export function splitTajweedSegmentsIntoWords(segments: TajweedSegment[]): TajweedSegment[][] {
  const rawWords: TajweedSegment[][] = [];
  let current: TajweedSegment[] = [];

  const flush = () => {
    if (current.length > 0) {
      rawWords.push(current);
      current = [];
    }
  };

  for (const seg of segments) {
    const clean = seg.text.replace(/\u200C/g, '');
    if (!clean) continue;

    const parts = clean.split(/(\s+)/);
    for (const part of parts) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        flush();
      } else {
        const last = current[current.length - 1];
        if (last && last.rule === seg.rule) {
          last.text += part;
        } else {
          current.push(seg.rule ? { text: part, rule: seg.rule } : { text: part });
        }
      }
    }
  }
  flush();

  // Re-attach standalone pause marks to previous word and Rub-el-Hizb (۞) to next word
  const merged: TajweedSegment[][] = [];
  let pendingPrefix: TajweedSegment[] | null = null;

  for (const word of rawWords) {
    const plain = plainWordText(word);
    if (!plain) continue;

    if (RUB_EL_HIZB_RE.test(plain)) {
      if (pendingPrefix) {
        appendWordSegments(pendingPrefix, word, '');
      } else {
        pendingPrefix = [...word];
      }
      continue;
    }

    if (STANDALONE_PAUSE_RE.test(plain) && merged.length > 0) {
      appendWordSegments(merged[merged.length - 1], word, '\u00A0');
      continue;
    }

    if (pendingPrefix) {
      const combined = [...pendingPrefix];
      appendWordSegments(combined, word, '\u00A0');
      merged.push(combined);
      pendingPrefix = null;
    } else {
      merged.push(word);
    }
  }

  if (pendingPrefix) {
    if (merged.length > 0) {
      appendWordSegments(merged[merged.length - 1], pendingPrefix, '\u00A0');
    } else {
      merged.push(pendingPrefix);
    }
  }

  return merged;
}

/**
 * Aligns Al-Quran Cloud Tajweed verses onto the exact 15-line King Fahd Complex
 * Madinah Mushaf page layout (`MadinahPageLayout`), guaranteeing authentic printed
 * line breaks, full right-to-left justification, and zero ragged edges regardless
 * of which Unicode Arabic font the user selects (Amiri Quran, Scheherazade New, Noto Naskh).
 */
export function buildTajweedMadinahRows(
  layout: MadinahPageLayout,
  tajweedMap: Map<string, TajweedSegment[]>
): TajweedPageRow[] | null {
  if (!layout || !tajweedMap || tajweedMap.size === 0) return null;

  // Pre-split every verse on the page into Tajweed words
  const wordsByVerse = new Map<string, TajweedSegment[][]>();
  const cursorByVerse = new Map<string, number>();

  for (const [verseKey, segs] of tajweedMap.entries()) {
    wordsByVerse.set(verseKey, splitTajweedSegmentsIntoWords(segs));
    cursorByVerse.set(verseKey, 0);
  }

  // Count how many non-end slots each verse has on this page so leftovers are never dropped
  const totalSlotsByVerse = new Map<string, number>();
  const seenSlotsByVerse = new Map<string, number>();

  for (const row of layout.rows) {
    if (row.type !== 'text') continue;
    for (const tok of row.tokens) {
      if (!tok.isEnd) {
        totalSlotsByVerse.set(tok.verseKey, (totalSlotsByVerse.get(tok.verseKey) ?? 0) + 1);
      }
    }
  }

  const outRows: TajweedPageRow[] = [];
  let matchedWords = 0;

  for (let rIdx = 0; rIdx < layout.rows.length; rIdx += 1) {
    const row = layout.rows[rIdx];
    if (row.type === 'surah-header') {
      outRows.push({ type: 'surah-header', surah: row.surah, lineNumber: row.lineNumber });
      continue;
    }
    if (row.type === 'basmala') {
      outRows.push({ type: 'basmala', surah: row.surah, lineNumber: row.lineNumber });
      continue;
    }

    const lineTokens: TajweedLineToken[] = [];
    for (const tok of row.tokens) {
      if (tok.isEnd) {
        lineTokens.push({
          type: 'end',
          verseKey: tok.verseKey,
          surah: tok.surah,
          ayah: tok.ayah,
        });
        continue;
      }

      const words = wordsByVerse.get(tok.verseKey);
      if (!words || words.length === 0) continue;

      const cursor = cursorByVerse.get(tok.verseKey) ?? 0;
      const seen = (seenSlotsByVerse.get(tok.verseKey) ?? 0) + 1;
      seenSlotsByVerse.set(tok.verseKey, seen);
      const totalSlots = totalSlotsByVerse.get(tok.verseKey) ?? seen;

      if (cursor >= words.length) continue;

      // Clone word segments; if this is the final slot for the verse and extra words remain,
      // attach them safely so zero Quranic words can ever be dropped.
      const wordSegs: TajweedSegment[] = words[cursor].map((s) =>
        s.rule ? { text: s.text, rule: s.rule } : { text: s.text }
      );
      let nextCursor = cursor + 1;

      if (seen === totalSlots && nextCursor < words.length) {
        while (nextCursor < words.length) {
          appendWordSegments(wordSegs, words[nextCursor], ' ');
          nextCursor += 1;
        }
      }

      cursorByVerse.set(tok.verseKey, nextCursor);
      matchedWords += 1;
      lineTokens.push({
        type: 'word',
        verseKey: tok.verseKey,
        surah: tok.surah,
        ayah: tok.ayah,
        segments: wordSegs,
      });
    }

    if (lineTokens.length > 0) {
      const nextRow = layout.rows[rIdx + 1];
      const isLastBeforeHeaderOrEnd = !nextRow || nextRow.type === 'surah-header';
      const wordCount = lineTokens.filter((t) => t.type === 'word').length;
      const shouldCenter =
        layout.isSpecialOpening || (isLastBeforeHeaderOrEnd && wordCount <= 4);

      outRows.push({
        type: 'text',
        lineNumber: row.lineNumber,
        tokens: lineTokens,
        shouldCenter,
      });
    }
  }

  return matchedWords > 0 ? outRows : null;
}
