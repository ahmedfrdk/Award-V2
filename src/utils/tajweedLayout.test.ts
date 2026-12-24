import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTajweedText } from './tajweed';
import { buildTajweedMadinahRows, splitTajweedSegmentsIntoWords } from './tajweedLayout';
import { MadinahPageLayout } from './madinahLayout';

test('splitTajweedSegmentsIntoWords preserves rules and glues Rub-el-Hizb + pause marks', () => {
  const segs = parseTajweedText('۞ يَ[n[ـٰٓ]أَيُّهَا [h[ٱ]لَّذِينَ ءَامَنُو[s[اْ] ۚ فَلَا');
  const words = splitTajweedSegmentsIntoWords(segs);
  const plainWords = words.map((w) => w.map((s) => s.text).join(''));

  assert.equal(plainWords.length, 4);
  assert.ok(plainWords[0].startsWith('۞'), 'Rub-el-Hizb should attach to following word');
  assert.ok(plainWords[2].includes('ۚ'), 'Pause mark should attach to preceding word');
  assert.equal(plainWords[3], 'فَلَا');
});

test('buildTajweedMadinahRows aligns words onto exact Madinah line numbers and end markers', () => {
  const layout: MadinahPageLayout = {
    pageNum: 81,
    fontFamily: 'QCF_P081',
    isSpecialOpening: false,
    totalLines: 2,
    rows: [
      {
        type: 'text',
        lineNumber: 1,
        tokens: [
          { verseKey: '4_20', surah: 4, ayah: 20, code: 'a', isEnd: false },
          { verseKey: '4_20', surah: 4, ayah: 20, code: 'b', isEnd: false },
          { verseKey: '4_20', surah: 4, ayah: 20, code: 'c', isEnd: false },
          { verseKey: '4_20', surah: 4, ayah: 20, code: 'd', isEnd: false },
          { verseKey: '4_20', surah: 4, ayah: 20, code: 'e', isEnd: false },
        ],
      },
      {
        type: 'text',
        lineNumber: 2,
        tokens: [
          { verseKey: '4_20', surah: 4, ayah: 20, code: 'f', isEnd: false },
          { verseKey: '4_20', surah: 4, ayah: 20, code: 'end', isEnd: true },
        ],
      },
    ],
  };

  const map = new Map([
    ['4_20', parseTajweedText('وَإِنْ أَرَ[d:1[د]تُّمُ [h:2[ٱ]سْتِ[q:3[بْ]دَالَ زَوْجٍ مَّكَانَ زَوْجٍ')],
  ]);

  const rows = buildTajweedMadinahRows(layout, map);
  assert.ok(rows);
  assert.equal(rows.length, 2);

  const r1 = rows[0];
  const r2 = rows[1];
  assert.equal(r1.type, 'text');
  assert.equal(r2.type, 'text');
  if (r1.type === 'text' && r2.type === 'text') {
    assert.equal(r1.tokens.length, 5);
    assert.equal(r1.shouldCenter, false);
    assert.equal(r2.tokens.length, 2);
    assert.equal(r2.tokens[1].type, 'end');
    assert.equal(r2.shouldCenter, true);
  }
});

test('buildTajweedMadinahRows preserves leftover words if word counts ever differ', () => {
  const layout: MadinahPageLayout = {
    pageNum: 1,
    fontFamily: 'QCF_P001',
    isSpecialOpening: true,
    totalLines: 1,
    rows: [
      {
        type: 'text',
        lineNumber: 1,
        tokens: [
          { verseKey: '1_1', surah: 1, ayah: 1, code: 'a', isEnd: false },
          { verseKey: '1_1', surah: 1, ayah: 1, code: 'b', isEnd: false },
          { verseKey: '1_1', surah: 1, ayah: 1, code: 'end', isEnd: true },
        ],
      },
    ],
  };

  const map = new Map([['1_1', parseTajweedText('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ')]]);
  const rows = buildTajweedMadinahRows(layout, map);
  assert.ok(rows && rows[0].type === 'text');
  if (rows && rows[0].type === 'text') {
    const joined = rows[0].tokens
      .filter((t) => t.type === 'word')
      .map((t) => (t.type === 'word' ? t.segments.map((s) => s.text).join('') : ''))
      .join(' ');
    assert.ok(joined.includes('ٱلرَّحْمَٰنِ'));
    assert.ok(joined.includes('ٱلرَّحِيمِ'));
  }
});
