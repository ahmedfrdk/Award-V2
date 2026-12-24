export interface QdcRawWord {
  char_type_name?: string;
  code_v1?: string;
  code_v2?: string;
  line_number?: number;
  position?: number;
}

export interface QdcRawVerse {
  verse_key: string;
  words?: QdcRawWord[];
}

export interface MadinahWordToken {
  verseKey: string;
  surah: number;
  ayah: number;
  code: string;
  isEnd: boolean;
}

export type MadinahRow =
  | { type: 'surah-header'; surah: number; lineNumber: number }
  | { type: 'basmala'; surah: number; lineNumber: number }
  | { type: 'text'; lineNumber: number; tokens: MadinahWordToken[] };

export interface MadinahPageLayout {
  pageNum: number;
  fontFamily: string;
  rows: MadinahRow[];
  isSpecialOpening: boolean;
  totalLines: number;
}

export type MadinahEdition = 'v1' | 'v2' | 'v4';

export function getQcfFontFamily(pageNum: number): string {
  return `QCF_P${String(pageNum).padStart(3, '0')}`;
}

export function getQcfFontUrl(pageNum: number): string {
  return `https://verses.quran.foundation/fonts/quran/hafs/v1/woff2/p${pageNum}.woff2`;
}

export function getQcfV2FontFamily(pageNum: number): string {
  return `QCF2_P${String(pageNum).padStart(3, '0')}`;
}

export function getQcfV2FontUrl(pageNum: number): string {
  return `https://verses.quran.foundation/fonts/quran/hafs/v2/woff2/p${pageNum}.woff2`;
}

export function getQcfTajweedFontFamily(pageNum: number): string {
  return `QCF4_P${String(pageNum).padStart(3, '0')}`;
}

export function getQcfTajweedFontUrl(pageNum: number): string {
  return `https://verses.quran.foundation/fonts/quran/hafs/v4/colrv1/woff2/p${pageNum}.woff2`;
}

export function getQcfTajweedPaletteName(pageNum: number, isDark: boolean): string {
  const pad = String(pageNum).padStart(3, '0');
  return isDark ? `--qcf4-d-${pad}` : `--qcf4-l-${pad}`;
}

/**
 * Converts Quran.com v4 `verses/by_page/{n}` into an ordered array of exact Madinah
 * 15-line printed page rows including Surah header cartouche slots and Basmala slots
 * (properly omitting Basmala for Surah 1 and Surah 9).
 * - edition `'v1'`: Legacy KFGQPC QCF v1 Mushaf (1405H, `code_v1`)
 * - edition `'v2'`: Refined KFGQPC QCF v2 Mushaf (1421H/1423H, `mushaf=1`, `code_v2`)
 * - edition `'v4'`: Official Quran Foundation / KFGQPC QCF v4 COLRv1 Tajweed Mushaf (`mushaf=19`, `code_v2`)
 */
export function buildMadinahPageLayout(
  pageNum: number,
  verses: QdcRawVerse[],
  edition: MadinahEdition = 'v1'
): MadinahPageLayout | null {
  if (!Array.isArray(verses) || verses.length === 0) return null;

  const fontFamily =
    edition === 'v4'
      ? getQcfTajweedFontFamily(pageNum)
      : edition === 'v2'
      ? getQcfV2FontFamily(pageNum)
      : getQcfFontFamily(pageNum);
  const lineTokens = new Map<number, MadinahWordToken[]>();
  const surahStarts: Array<{ surah: number; firstLine: number }> = [];
  const seenSurahStart = new Set<number>();

  for (const verse of verses) {
    const parts = String(verse.verse_key || '').split(':');
    if (parts.length !== 2) continue;
    const surah = parseInt(parts[0], 10);
    const ayah = parseInt(parts[1], 10);
    if (!Number.isFinite(surah) || !Number.isFinite(ayah)) continue;
    if (!Array.isArray(verse.words) || verse.words.length === 0) continue;

    for (const w of verse.words) {
      const code = edition === 'v1' ? w.code_v1 || w.code_v2 : w.code_v2 || w.code_v1;
      const lineNum = Number(w.line_number);
      if (!code || !Number.isFinite(lineNum) || lineNum <= 0) continue;

      if (ayah === 1 && !seenSurahStart.has(surah)) {
        seenSurahStart.add(surah);
        surahStarts.push({ surah, firstLine: lineNum });
      }

      const token: MadinahWordToken = {
        verseKey: `${surah}_${ayah}`,
        surah,
        ayah,
        code,
        isEnd: w.char_type_name === 'end',
      };

      const existing = lineTokens.get(lineNum);
      if (existing) {
        existing.push(token);
      } else {
        lineTokens.set(lineNum, [token]);
      }
    }
  }

  if (lineTokens.size === 0) return null;

  const isSpecialOpening = pageNum === 1 || pageNum === 2;
  const rows: MadinahRow[] = [];

  if (isSpecialOpening) {
    // Pages 1 (Al-Fatihah) & 2 (Opening of Al-Baqarah) are illuminated centered spreads
    const startSurah = surahStarts[0]?.surah ?? (pageNum === 1 ? 1 : 2);
    rows.push({ type: 'surah-header', surah: startSurah, lineNumber: 1 });
    if (startSurah !== 1 && startSurah !== 9) {
      rows.push({ type: 'basmala', surah: startSurah, lineNumber: 2 });
    }
    const sortedLines = Array.from(lineTokens.keys()).sort((a, b) => a - b);
    for (const ln of sortedLines) {
      const tokens = lineTokens.get(ln);
      if (tokens && tokens.length > 0) {
        rows.push({ type: 'text', lineNumber: ln, tokens });
      }
    }
    return {
      pageNum,
      fontFamily,
      rows,
      isSpecialOpening: true,
      totalLines: rows.length,
    };
  }

  // Standard 15-line Madinah Mushaf page (pages 3..604)
  const headerByLine = new Map<number, number>();
  const basmalaByLine = new Map<number, number>();
  const floatingHeaders: Array<{ beforeLine: number; surah: number; needsBasmala: boolean }> = [];

  for (const st of surahStarts) {
    const needsBasmala = st.surah !== 1 && st.surah !== 9;
    const hLine = needsBasmala ? st.firstLine - 2 : st.firstLine - 1;
    const bLine = st.firstLine - 1;

    if (needsBasmala && hLine >= 1 && !lineTokens.has(hLine) && !lineTokens.has(bLine)) {
      headerByLine.set(hLine, st.surah);
      basmalaByLine.set(bLine, st.surah);
    } else if (!needsBasmala && hLine >= 1 && !lineTokens.has(hLine)) {
      headerByLine.set(hLine, st.surah);
    } else {
      floatingHeaders.push({ beforeLine: st.firstLine, surah: st.surah, needsBasmala });
    }
  }

  const maxLine = Math.max(15, ...Array.from(lineTokens.keys()));

  for (let ln = 1; ln <= maxLine; ln++) {
    const floatHere = floatingHeaders.filter((f) => f.beforeLine === ln);
    for (const f of floatHere) {
      rows.push({ type: 'surah-header', surah: f.surah, lineNumber: ln });
      if (f.needsBasmala) {
        rows.push({ type: 'basmala', surah: f.surah, lineNumber: ln });
      }
    }

    if (headerByLine.has(ln)) {
      rows.push({ type: 'surah-header', surah: headerByLine.get(ln)!, lineNumber: ln });
    } else if (basmalaByLine.has(ln)) {
      rows.push({ type: 'basmala', surah: basmalaByLine.get(ln)!, lineNumber: ln });
    } else if (lineTokens.has(ln)) {
      rows.push({ type: 'text', lineNumber: ln, tokens: lineTokens.get(ln)! });
    }
  }

  return {
    pageNum,
    fontFamily,
    rows,
    isSpecialOpening: false,
    totalLines: rows.length,
  };
}
