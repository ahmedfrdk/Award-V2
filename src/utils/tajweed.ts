export type TajweedRuleCode =
  | 'h'
  | 's'
  | 'l'
  | 'n'
  | 'p'
  | 'o'
  | 'm'
  | 'q'
  | 'g'
  | 'a'
  | 'u'
  | 'w'
  | 'c'
  | 'f'
  | 'i'
  | 'd';

export interface TajweedSegment {
  text: string;
  rule?: TajweedRuleCode;
}

export interface TajweedRuleMeta {
  code: TajweedRuleCode;
  label: string;
  lightColor: string;
  darkColor: string;
  group: 'ghunnah' | 'madd' | 'qalqalah' | 'ikhfa' | 'idgham' | 'iqlab' | 'silent';
}

export const TAJWEED_RULES: Record<TajweedRuleCode, TajweedRuleMeta> = {
  // Ghunnah & Ikhfa & Idgham with Ghunnah — authentic emerald green
  g: { code: 'g', label: 'غنّة حركتان', lightColor: '#0E7C3A', darkColor: '#4ADE80', group: 'ghunnah' },
  a: { code: 'a', label: 'إدغام بغنّة', lightColor: '#0E7C3A', darkColor: '#4ADE80', group: 'idgham' },
  w: { code: 'w', label: 'إدغام شفوي بغنّة', lightColor: '#0E7C3A', darkColor: '#4ADE80', group: 'idgham' },
  f: { code: 'f', label: 'إخفاء حقيقي', lightColor: '#0E7C3A', darkColor: '#4ADE80', group: 'ikhfa' },
  c: { code: 'c', label: 'إخفاء شفوي', lightColor: '#0E7C3A', darkColor: '#4ADE80', group: 'ikhfa' },
  // Madd rules — crimson (6), magenta (4-5), orange (2/4/6), warm ochre (2)
  m: { code: 'm', label: 'مدّ ٦ حركات لزوماً', lightColor: '#B81D3A', darkColor: '#FB7185', group: 'madd' },
  o: { code: 'o', label: 'مدّ واجب ٤ أو ٥ حركات', lightColor: '#D61F69', darkColor: '#F472B6', group: 'madd' },
  p: { code: 'p', label: 'مدّ ٢ أو ٤ أو ٦ جوازاً', lightColor: '#E07A12', darkColor: '#FBBF24', group: 'madd' },
  n: { code: 'n', label: 'مدّ حركتان', lightColor: '#C49A2E', darkColor: '#FCD34D', group: 'madd' },
  // Qalqalah & Iqlab — vibrant sky blue / deep teal blue
  q: { code: 'q', label: 'قلقلة', lightColor: '#0284C7', darkColor: '#38BDF8', group: 'qalqalah' },
  i: { code: 'i', label: 'إقلاب', lightColor: '#0369A1', darkColor: '#7DD3FC', group: 'iqlab' },
  // Idgham without ghunnah & silent letters — muted gray
  u: { code: 'u', label: 'إدغام بلا غنّة', lightColor: '#9CA3AF', darkColor: '#6B7280', group: 'idgham' },
  d: { code: 'd', label: 'إدغام متجانسين/متقاربين', lightColor: '#9CA3AF', darkColor: '#6B7280', group: 'idgham' },
  h: { code: 'h', label: 'همزة الوصل', lightColor: '#9CA3AF', darkColor: '#6B7280', group: 'silent' },
  l: { code: 'l', label: 'لام شمسية', lightColor: '#9CA3AF', darkColor: '#6B7280', group: 'silent' },
  s: { code: 's', label: 'حرف يُكتب ولا يُلفظ', lightColor: '#9CA3AF', darkColor: '#6B7280', group: 'silent' },
};

export const TAJWEED_LEGEND_GROUPS: Array<{
  label: string;
  shortLabel: string;
  lightColor: string;
  darkColor: string;
  description: string;
}> = [
  { label: 'مدّ ٦ حركات لزوماً', shortLabel: 'مدّ ٦ حركات لزوماً', lightColor: '#B81D3A', darkColor: '#FB7185', description: 'المد اللازم الكلمي والحرفي ست حركات' },
  { label: 'مدّ ٢ أو ٤ أو ٦ جوازاً', shortLabel: 'مدّ ٢ أو ٤ أو ٦ جوازاً', lightColor: '#E07A12', darkColor: '#FBBF24', description: 'المد المنفصل والعارض للسكون' },
  { label: 'إخفاء، ومواقع الغنّة (حركتان)', shortLabel: 'إخفاء، ومواقع الغنّة (حركتان)', lightColor: '#0E7C3A', darkColor: '#4ADE80', description: 'النون والميم المشددتان والإخفاء والإدغام بغنّة' },
  { label: 'إقلاب', shortLabel: 'إقلاب', lightColor: '#0369A1', darkColor: '#7DD3FC', description: 'قلب النون الساكنة أو التنوين ميماً قبل الباء' },
  { label: 'مدّ واجب ٤ أو ٥ حركات', shortLabel: 'مدّ واجب ٤ أو ٥ حركات', lightColor: '#D61F69', darkColor: '#F472B6', description: 'المد المتصل الواجب عند التقاء المد بالهمز' },
  { label: 'مدّ حركتان', shortLabel: 'مدّ حركتان', lightColor: '#C49A2E', darkColor: '#FCD34D', description: 'المد الطبيعي ومد الصلة الصغرى' },
  { label: 'إدغام، وما لا يُلفظ', shortLabel: 'إدغام، وما لا يُلفظ', lightColor: '#9CA3AF', darkColor: '#6B7280', description: 'همزة الوصل واللام الشمسية والإدغام بلا غنّة' },
  { label: 'قلقلة', shortLabel: 'قلقلة', lightColor: '#0284C7', darkColor: '#38BDF8', description: 'حروف (قطب جد) الساكنة' },
];

/** Exact 4-column × 2-row horizontal strip grouping matching the reference Tajweed Mushaf photo */
export const TAJWEED_LEGEND_COLUMNS: Array<{
  id: string;
  compactWidth: string;
  rows: Array<{ label: string; shortMobile: string; lightColor: string; darkColor: string }>;
}> = [
  {
    id: 'madd-long',
    compactWidth: '1.08fr',
    rows: [
      { label: 'مدّ ٦ حركات لزوماً', shortMobile: 'مدّ ٦ لزوماً', lightColor: '#B81D3A', darkColor: '#FB7185' },
      { label: 'مدّ واجب ٤ أو ٥ حركات', shortMobile: 'مدّ واجب ٤-٥', lightColor: '#D61F69', darkColor: '#F472B6' },
    ],
  },
  {
    id: 'madd-short',
    compactWidth: '1.04fr',
    rows: [
      { label: 'مدّ ٢ أو ٤ أو ٦ جوازاً', shortMobile: 'مدّ ٢/٤/٦ جوازاً', lightColor: '#E07A12', darkColor: '#FBBF24' },
      { label: 'مدّ حركتان', shortMobile: 'مدّ حركتان', lightColor: '#C49A2E', darkColor: '#FCD34D' },
    ],
  },
  {
    id: 'ghunnah-idgham',
    compactWidth: '1.36fr',
    rows: [
      { label: 'إخفاء، ومواقع الغنّة (حركتان)', shortMobile: 'إخفاء وغنّة (حركتان)', lightColor: '#0E7C3A', darkColor: '#4ADE80' },
      { label: 'إدغام، وما لا يُلفظ', shortMobile: 'إدغام وما لا يُلفظ', lightColor: '#9CA3AF', darkColor: '#6B7280' },
    ],
  },
  {
    id: 'iqlab-qalqalah',
    compactWidth: '0.62fr',
    rows: [
      { label: 'إقلاب', shortMobile: 'إقلاب', lightColor: '#0369A1', darkColor: '#7DD3FC' },
      { label: 'قلقلة', shortMobile: 'قلقلة', lightColor: '#0284C7', darkColor: '#38BDF8' },
    ],
  },
];

function isLeadingVowelMark(code: number): boolean {
  return (code >= 0x064b && code <= 0x0652) || (code >= 0x0654 && code <= 0x0658);
}

function endsWithArabicChar(text: string): boolean {
  if (!text) return false;
  const code = text.charCodeAt(text.length - 1);
  return (
    (code >= 0x0621 && code <= 0x064a) ||
    (code >= 0x064b && code <= 0x065f) ||
    code === 0x0670 ||
    (code >= 0x066e && code <= 0x06d5) ||
    (code >= 0x06fa && code <= 0x06fc) ||
    code === 0x06ff
  );
}

/** Strips stray invisible ZWNJ characters and collapses accidental double spaces from API text */
function normalizeTajweedChunk(text: string): string {
  return text.replace(/\u200C/g, '').replace(/[ \u00A0]{2,}/g, ' ');
}

function isPauseMark(code: number): boolean {
  return code >= 0x06d6 && code <= 0x06dc;
}

function appendSegment(
  segments: TajweedSegment[],
  rawText: string,
  rule?: TajweedRuleCode
): void {
  let text = normalizeTajweedChunk(rawText);
  if (!text) return;

  // Render Quranic pause/stop marks (ۖ ۗ ۘ ۙ ۚ ۛ ۜ) in plain ink rather than colored rule ink
  if (rule) {
    let chunk = '';
    for (let k = 0; k < text.length; k += 1) {
      const ch = text[k];
      if (isPauseMark(ch.charCodeAt(0))) {
        if (chunk) {
          appendPlainOrRuled(segments, chunk, rule);
          chunk = '';
        }
        appendPlainOrRuled(segments, ch, undefined);
      } else {
        chunk += ch;
      }
    }
    if (chunk) {
      appendPlainOrRuled(segments, chunk, rule);
    }
    return;
  }

  appendPlainOrRuled(segments, text, undefined);
}

function appendPlainOrRuled(
  segments: TajweedSegment[],
  rawText: string,
  rule?: TajweedRuleCode
): void {
  let text = rawText;
  if (!text) return;

  // If a colored segment begins with combining vowel marks (e.g. رَّح[p[ِي]مِ or وَم[a[َن ي])
  // move those marks back onto the preceding Arabic consonant so HarfBuzz/CoreText never
  // detaches diacritics or disrupts cursive Arabic joining across <span> boundaries.
  if (segments.length > 0 && rule !== segments[segments.length - 1].rule) {
    const prev = segments[segments.length - 1];
    let split = 0;
    while (split < text.length && isLeadingVowelMark(text.charCodeAt(split))) {
      split += 1;
    }
    if (split > 0 && endsWithArabicChar(prev.text)) {
      prev.text += text.slice(0, split);
      text = text.slice(split);
      if (!text) return;
    }
  }

  // Coalesce adjacent segments sharing the same rule (or plain uncolored text)
  const last = segments[segments.length - 1];
  if (last && last.rule === rule) {
    last.text += text;
  } else {
    segments.push(rule ? { text, rule } : { text });
  }
}

/**
 * Parses official Al-Quran Cloud `quran-tajweed` bracket markup including nested rules such as:
 *   `وَلْيَصْفَح[o[ُوٓ[s[اْ]‌ۗ]`
 *   `ذ[n[َٲ]لِكَ [h:11[ٱ]لْكِتَ[n[ـٰ]بُ لَا رَيْبَ‌ۛ فِيهِ‌ۛ هُ[u:12[دًى ل]ِّلْمُتَّق[p[ِي]نَ`
 * Strictly preserves every single Arabic character while stripping only markup brackets/ids and stray ZWNJs.
 */
export function parseTajweedText(raw: string): TajweedSegment[] {
  const segments: TajweedSegment[] = [];
  const ruleStack: Array<TajweedRuleCode | undefined> = [];
  let i = 0;
  let buffer = '';

  const flushBuffer = () => {
    if (buffer.length > 0) {
      const activeRule = ruleStack.length > 0 ? ruleStack[ruleStack.length - 1] : undefined;
      appendSegment(segments, buffer, activeRule);
      buffer = '';
    }
  };

  while (i < raw.length) {
    if (raw[i] === '[' && i + 1 < raw.length) {
      const codeChar = raw[i + 1];
      if (/[a-z]/.test(codeChar)) {
        // Skip optional `:digits` id before inner `[`
        let j = i + 2;
        if (raw[j] === ':') {
          j += 1;
          while (j < raw.length && /[0-9]/.test(raw[j])) j += 1;
        }
        if (raw[j] === '[') {
          flushBuffer();
          const rule = codeChar in TAJWEED_RULES ? (codeChar as TajweedRuleCode) : undefined;
          ruleStack.push(rule);
          i = j + 1;
          continue;
        }
      }
    }

    if (raw[i] === ']' && ruleStack.length > 0) {
      flushBuffer();
      ruleStack.pop();
      i += 1;
      continue;
    }

    buffer += raw[i];
    i += 1;
  }

  flushBuffer();
  return segments;
}

export function getTajweedColor(rule: TajweedRuleCode | undefined, isDark: boolean): string | undefined {
  if (!rule) return undefined;
  const meta = TAJWEED_RULES[rule];
  return isDark ? meta.darkColor : meta.lightColor;
}

export function stripTajweedMarkup(raw: string): string {
  return parseTajweedText(raw)
    .map((s) => s.text)
    .join('');
}
