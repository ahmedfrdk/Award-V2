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
  g: { code: 'g', label: 'غنة حركتان', lightColor: '#15803D', darkColor: '#4ADE80', group: 'ghunnah' },
  a: { code: 'a', label: 'إدغام بغنة', lightColor: '#0F766E', darkColor: '#2DD4BF', group: 'idgham' },
  w: { code: 'w', label: 'إدغام شفوي', lightColor: '#16A34A', darkColor: '#86EFAC', group: 'idgham' },
  u: { code: 'u', label: 'إدغام بلا غنة', lightColor: '#64748B', darkColor: '#94A3B8', group: 'idgham' },
  d: { code: 'd', label: 'إدغام متجانسين/متقاربين', lightColor: '#64748B', darkColor: '#94A3B8', group: 'idgham' },
  f: { code: 'f', label: 'إخفاء حقيقي', lightColor: '#9333EA', darkColor: '#D8B4FE', group: 'ikhfa' },
  c: { code: 'c', label: 'إخفاء شفوي', lightColor: '#BE185D', darkColor: '#F472B6', group: 'ikhfa' },
  i: { code: 'i', label: 'إقلاب', lightColor: '#0284C7', darkColor: '#38BDF8', group: 'iqlab' },
  q: { code: 'q', label: 'قلقلة', lightColor: '#C62828', darkColor: '#F87171', group: 'qalqalah' },
  m: { code: 'm', label: 'مد لازم (٦ حركات)', lightColor: '#1E3A8A', darkColor: '#93C5FD', group: 'madd' },
  o: { code: 'o', label: 'مد واجب متصل (٤-٥)', lightColor: '#1D4ED8', darkColor: '#60A5FA', group: 'madd' },
  p: { code: 'p', label: 'مد جائز/عارض للسكون', lightColor: '#3B82F6', darkColor: '#7DD3FC', group: 'madd' },
  n: { code: 'n', label: 'مد طبيعي (حركتان)', lightColor: '#5B7C99', darkColor: '#93B4CC', group: 'madd' },
  h: { code: 'h', label: 'همزة الوصل', lightColor: '#9CA3AF', darkColor: '#6B7280', group: 'silent' },
  l: { code: 'l', label: 'لام شمسية', lightColor: '#9CA3AF', darkColor: '#6B7280', group: 'silent' },
  s: { code: 's', label: 'حرف يُكتب ولا يُنطق', lightColor: '#9CA3AF', darkColor: '#6B7280', group: 'silent' },
};

export const TAJWEED_LEGEND_GROUPS: Array<{
  label: string;
  lightColor: string;
  darkColor: string;
  description: string;
}> = [
  { label: 'غنة وإدغام بغنة', lightColor: '#15803D', darkColor: '#4ADE80', description: 'النون والميم المشددتان وما يُدغم بغنة' },
  { label: 'إخفاء حقيقي وشفوي', lightColor: '#9333EA', darkColor: '#D8B4FE', description: 'النون أو الميم الساكنة عند حروف الإخفاء' },
  { label: 'إقلاب', lightColor: '#0284C7', darkColor: '#38BDF8', description: 'قلب النون الساكنة أو التنوين ميماً قبل الباء' },
  { label: 'قلقلة', lightColor: '#C62828', darkColor: '#F87171', description: 'حروف (قطب جد) الساكنة' },
  { label: 'مد لازم وواجب', lightColor: '#1E3A8A', darkColor: '#93C5FD', description: 'المدود الطويلة ٤ إلى ٦ حركات' },
  { label: 'مد طبيعي وجائز', lightColor: '#3B82F6', darkColor: '#7DD3FC', description: 'مد حركتين أو العارض للسكون' },
  { label: 'حرف صامت / إدغام بلا غنة', lightColor: '#9CA3AF', darkColor: '#6B7280', description: 'همزة الوصل واللام الشمسية والحروف غير المنطوقة' },
];

/**
 * Parses official Al-Quran Cloud `quran-tajweed` bracket markup such as:
 *   `ذ[n[َٲ]لِكَ [h:11[ٱ]لْكِتَ[n[ـٰ]بُ لَا رَيْبَ‌ۛ فِيهِ‌ۛ هُ[u:12[دًى ل]ِّلْمُتَّق[p[ِي]نَ`
 * Strictly preserves every single Arabic character while stripping only the markup brackets/ids.
 */
export function parseTajweedText(raw: string): TajweedSegment[] {
  const segments: TajweedSegment[] = [];
  let i = 0;
  let plain = '';

  const flushPlain = () => {
    if (plain.length > 0) {
      segments.push({ text: plain });
      plain = '';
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
          const closeIdx = raw.indexOf(']', j + 1);
          if (closeIdx !== -1) {
            flushPlain();
            const content = raw.slice(j + 1, closeIdx);
            const rule = codeChar in TAJWEED_RULES ? (codeChar as TajweedRuleCode) : undefined;
            if (content.length > 0) {
              segments.push({ text: content, rule });
            }
            i = closeIdx + 1;
            continue;
          }
        }
      }
    }
    plain += raw[i];
    i += 1;
  }

  flushPlain();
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
