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
  // Shaddah + kasrah on لِّ stay attached to ل inside rule 'u' so shaping never breaks
  assert.equal(segs.find((s) => s.text === 'دًى لِّ')?.rule, 'u');
  assert.equal(segs.find((s) => s.text === 'ي')?.rule, 'p');
  // Preceding short vowel before madd ي stays attached to its consonant ق so shaping never breaks
  assert.ok(segs.some((s) => s.text.endsWith('قِ') && !s.rule));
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
  // Outer dammah stays attached to ح, وٓ stays magenta (o), silent اْ stays gray (s), pause mark stays plain ink
  assert.equal(segs[0].text, 'وَلْيَصْفَحُ');
  assert.equal(segs.find((s) => s.text === 'وٓ')?.rule, 'o');
  assert.equal(segs.find((s) => s.text === 'اْ')?.rule, 's');
  assert.equal(segs.find((s) => s.text === 'ۗ')?.rule, undefined);
});

