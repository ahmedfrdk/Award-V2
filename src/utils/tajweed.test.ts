import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTajweedText, stripTajweedMarkup } from './tajweed.ts';

test('parseTajweedText preserves every Arabic character with zero leaked brackets', () => {
  const sample = 'ذ[n[َٲ]لِكَ [h:11[ٱ]لْكِتَ[n[ـٰ]بُ لَا رَيْبَ‌ۛ فِيهِ‌ۛ هُ[u:12[دًى ل]ِّلْمُتَّق[p[ِي]نَ';
  const segs = parseTajweedText(sample);
  assert.ok(segs.length >= 6);
  const plain = stripTajweedMarkup(sample);
  assert.equal(plain.includes('['), false);
  assert.equal(plain.includes(']'), false);
  assert.equal(plain.includes(':11'), false);
  assert.equal(plain.includes(':12'), false);
  assert.ok(plain.includes('لَا رَيْبَ'));
  assert.ok(plain.includes('دًى ل'));
  assert.equal(segs.find((s) => s.text === 'ٱ')?.rule, 'h');
  // In idgham without ghunnah (`دًى لِّ`), tanween carrier `دًى` is gray (`u`) and `لِّ` is plain ink
  assert.equal(segs.find((s) => s.text === 'دًى ')?.rule, 'u');
  assert.ok(segs.some((s) => s.text.startsWith('لِّ') && !s.rule));
  assert.equal(segs.find((s) => s.text === 'ي')?.rule, 'p');
  // Preceding emphatic letter ق receives deep navy Tafkhim (`t`) while its vowel stays attached
  assert.ok(segs.some((s) => s.text === 'قِ' && s.rule === 't'));
});

test('parseTajweedText handles plain text and unknown codes safely', () => {
  const plain = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
  const segs = parseTajweedText(plain);
  assert.equal(segs.length, 1);
  assert.equal(segs[0].text, plain);
  assert.equal(segs[0].rule, undefined);
});

test('parseTajweedText parses consecutive rules (Alif Lam Meem)', () => {
  const sample = 'ا[m[لٓ][m[مٓ]';
  const segs = parseTajweedText(sample);
  // Consecutive same-rule 'm' segments coalesce cleanly to minimize span splits
  assert.equal(segs.length, 2);
  assert.equal(segs[0].text, 'ا');
  assert.equal(segs[1].rule, 'm');
  assert.equal(segs[1].text, 'لٓمٓ');
  assert.equal(stripTajweedMarkup(sample), 'الٓمٓ');
});

test('parseTajweedText parses nested brackets without leaking [s[a] markup (24:22)', () => {
  const sample = 'وَلْيَصْفَح[o[ُوٓ[s[اْ]‌ۗ] أَلَا تُحِبُّونَ';
  const segs = parseTajweedText(sample);
  const plain = stripTajweedMarkup(sample);
  assert.equal(plain.includes('['), false);
  assert.equal(plain.includes(']'), false);
  assert.equal(plain.includes('\u200C'), false);
  assert.equal(plain, 'وَلْيَصْفَحُوٓاْۗ أَلَا تُحِبُّونَ');
  // Emphatic صْ in وَلْيَصْفَحُوٓاْ receives deep navy Tafkhim (`t`)
  assert.equal(segs.find((s) => s.text === 'صْ')?.rule, 't');
  assert.equal(segs.find((s) => s.text === 'وٓ')?.rule, 'o');
  assert.equal(segs.find((s) => s.text === 'اْ')?.rule, 's');
  assert.equal(segs.find((s) => s.text === 'ۗ')?.rule, undefined);
});

test('parseTajweedText normalizes U+0672 and prevents orphaned combining-mark spans (4:20-23)', () => {
  const sample = 'إِحْدَ[n[ٮٰ]هُ[g[نّ]َ وَأَخَو[n[َٲ]تُكُمْ ءَاب[o[َا]ٓؤُك';
  const segs = parseTajweedText(sample);
  const plain = stripTajweedMarkup(sample);

  assert.equal(plain.includes('\u0672'), false, 'Legacy U+0672 should normalize to U+0670');
  assert.equal(plain.includes('\u066E'), false, 'U+066E+U+0670 should normalize to U+0649+U+0670');
  assert.ok(plain.includes('إِحْدَىٰهُنَّ'));
  assert.ok(plain.includes('وَأَخَوَٰتُكُمْ'));
  assert.ok(plain.includes('ءَابَآؤُك'));

  // Dagger-alif madd keeps consonant و in plain ink and colors ONLY the combining dagger-alif run gold
  assert.ok(segs.some((s) => s.text.endsWith('و') && !s.rule));
  assert.equal(segs.find((s) => s.text === '\u064E\u0670')?.rule, 'n');
  // Maddah ٓ stays inside the pink span with ا
  assert.equal(segs.find((s) => s.text === 'آ')?.rule, 'o');
});

test('parseTajweedText matches Dar Al-Maarifah rules on Page 82 (Iqlab, Ikhfa, Idgham, Tafkhim, Qalqalah)', () => {
  const sample = 'م[i:146[ِنۢ ب]َعْدِ مِ[f:85[ن ق]َ[q:86[بْ]لِكُمْ فَم[a:2712[ِن م]َّا';
  const segs = parseTajweedText(sample);
  // Iqlab: silent noon gray, small meem green, following ب plain
  assert.equal(segs.find((s) => s.text === 'ن')?.rule, 's');
  assert.equal(segs.find((s) => s.text === '\u06E2')?.rule, 'g');
  // Ikhfa before ق: noon green (`f`), قَ navy Tafkhim (`t`), بْ sky-blue Qalqalah (`q`)
  assert.equal(segs.find((s) => s.text === 'ن ')?.rule, 'f');
  assert.equal(segs.find((s) => s.text === 'قَ')?.rule, 't');
  assert.equal(segs.find((s) => s.text === 'بْ')?.rule, 'q');
  // Idgham with ghunnah (`فَمِن مَّا`): noon gray (`u`), مّ green (`a`)
  assert.ok(segs.some((s) => s.text === 'ن ' && s.rule === 'u'));
  assert.ok(segs.some((s) => s.text.startsWith('مّ') && s.rule === 'a'));
});

test('parseTajweedText does not bleed rule color past pause marks onto trigger letters (4:24-25)', () => {
  const sample = 'فَرِيضَ[a:2705[ةً‌ۚ و]َلَا بِإِيمَ[n[ـٰ]نِك[c:2716[ُم‌ۚ ب]َعْضُكُم بَعْ[f:2717[ضٍ‌ۚ ف]َإِذَا';
  const segs = parseTajweedText(sample);
  // `فَرِيضَةًۚ وَلَا`: ةً gray (`u`), ۚ plain, وَ green (`a`)
  assert.ok(segs.some((s) => s.text === 'ةً' && s.rule === 'u'));
  assert.ok(segs.some((s) => s.text === 'ۚ' && !s.rule));
  assert.ok(segs.some((s) => s.text === 'وَ' && s.rule === 'a'));
  // `بِإِيمَٰنِكُمۚ بَعْضُكُم`: م green (`c`), ۚ plain, بَ plain
  assert.ok(segs.some((s) => s.text === 'م' && s.rule === 'c'));
  assert.ok(segs.some((s) => s.text.includes('بَعْضُ') === false && s.text.startsWith('ب') && !s.rule));
  // `بَعْضٍۚ فَإِذَا`: ضٍ green (`f`), ۚ plain, فَ plain
  assert.ok(segs.some((s) => s.text === 'ضٍ' && s.rule === 'f'));
  assert.ok(segs.some((s) => s.text.includes('فَإِذَا') && !s.rule));
});

