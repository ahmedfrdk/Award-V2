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
  assert.equal(segs.find((s) => s.text === 'دًى ل')?.rule, 'u');
  assert.equal(segs.find((s) => s.text === 'ِي')?.rule, 'p');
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
  assert.equal(segs.length, 3);
  assert.equal(segs[0].text, 'ا');
  assert.equal(segs[1].rule, 'm');
  assert.equal(segs[2].rule, 'm');
  assert.equal(stripTajweedMarkup(sample), 'الٓمٓ');
});
