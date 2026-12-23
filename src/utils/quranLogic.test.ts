import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildJuzIndex,
  calculateKhatmProgress,
  detectAzkarPeriod,
  extractDisplayAyahBody,
  formatCountdownArabic,
} from './quranLogic';

test('extractDisplayAyahBody uses pre-verified offset without modifying stored text', () => {
  const raw = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ الٓمٓ';
  assert.equal(extractDisplayAyahBody(raw, 39), 'الٓمٓ');
  assert.equal(extractDisplayAyahBody(raw, 0), raw);
});

test('buildJuzIndex finds first page of each juz cleanly', () => {
  const index = buildJuzIndex([
    { g: 1, s: 1, a: 1, p: 1, j: 1, h: 1, sj: false, u: 'a', c: 'a', b: 0 },
    { g: 149, s: 2, a: 142, p: 22, j: 2, h: 9, sj: false, u: 'b', c: 'b', b: 0 },
    { g: 150, s: 2, a: 143, p: 22, j: 2, h: 9, sj: false, u: 'c', c: 'c', b: 0 },
  ]);
  assert.equal(index.length, 2);
  assert.equal(index[1].juz, 2);
  assert.equal(index[1].startPage, 22);
});

test('calculateKhatmProgress clamps page and computes days left', () => {
  const res = calculateKhatmProgress(302, 4);
  assert.equal(res.percent, 50);
  assert.equal(res.remainingPages, 302);
  assert.equal(res.estimatedDaysLeft, 76);

  const clamped = calculateKhatmProgress(999, 10);
  assert.equal(clamped.clampedPage, 604);
  assert.equal(clamped.remainingPages, 0);
  assert.equal(clamped.estimatedDaysLeft, 0);
});

test('detectAzkarPeriod selects right period for time of day', () => {
  assert.equal(detectAzkarPeriod(6).key, 'sabah');
  assert.equal(detectAzkarPeriod(17).key, 'massa');
  assert.equal(detectAzkarPeriod(22).key, 'sleep');
  assert.equal(detectAzkarPeriod(13).key, 'general');
});

test('formatCountdownArabic renders concise Arabic countdown', () => {
  const now = new Date('2026-12-23T12:00:00Z');
  assert.equal(formatCountdownArabic(new Date('2026-12-23T12:00:30Z'), now), 'الآن');
  assert.equal(formatCountdownArabic(new Date('2026-12-23T12:18:00Z'), now), 'بعد 18 د');
  assert.equal(formatCountdownArabic(new Date('2026-12-23T14:25:00Z'), now), 'بعد 2 س و 25 د');
});
