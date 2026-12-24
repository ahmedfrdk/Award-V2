import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMadinahPageLayout, QdcRawVerse } from './madinahLayout';

test('Page 1 (Al-Fatihah) places Surah header without separate duplicate Basmala', () => {
  const sample: QdcRawVerse[] = [
    {
      verse_key: '1:1',
      words: [
        { char_type_name: 'word', code_v1: 'A', line_number: 2 },
        { char_type_name: 'end', code_v1: 'B', line_number: 2 },
      ],
    },
    {
      verse_key: '1:2',
      words: [{ char_type_name: 'word', code_v1: 'C', line_number: 3 }],
    },
  ];
  const layout = buildMadinahPageLayout(1, sample);
  assert.ok(layout);
  assert.equal(layout.isSpecialOpening, true);
  assert.equal(layout.fontFamily, 'QCF_P001');
  assert.equal(layout.rows[0].type, 'surah-header');
  assert.equal(layout.rows[0].surah, 1);
  assert.equal(layout.rows.some((r) => r.type === 'basmala'), false);
  assert.equal(layout.rows.filter((r) => r.type === 'text').length, 2);
});

test('Page 187 (Surah At-Tawbah) includes Surah header and omits Basmala', () => {
  const sample: QdcRawVerse[] = [
    {
      verse_key: '8:75',
      words: [{ char_type_name: 'word', code_v1: 'X', line_number: 1 }],
    },
    {
      verse_key: '9:1',
      words: [
        { char_type_name: 'word', code_v1: 'Y', line_number: 3 },
        { char_type_name: 'end', code_v1: 'Z', line_number: 3 },
      ],
    },
  ];
  const layout = buildMadinahPageLayout(187, sample);
  assert.ok(layout);
  const header = layout.rows.find((r) => r.type === 'surah-header');
  assert.ok(header);
  assert.equal(header.surah, 9);
  assert.equal(header.lineNumber, 2);
  assert.equal(layout.rows.some((r) => r.type === 'basmala'), false);
});

test('Page 604 (3 surahs) assigns exact header and Basmala slots for 112, 113, 114', () => {
  const sample: QdcRawVerse[] = [
    { verse_key: '112:1', words: [{ char_type_name: 'word', code_v1: '1', line_number: 3 }] },
    { verse_key: '112:4', words: [{ char_type_name: 'end', code_v1: '2', line_number: 4 }] },
    { verse_key: '113:1', words: [{ char_type_name: 'word', code_v1: '3', line_number: 7 }] },
    { verse_key: '113:3', words: [{ char_type_name: 'word', code_v1: '4', line_number: 8 }] },
    { verse_key: '113:5', words: [{ char_type_name: 'end', code_v1: '5', line_number: 9 }] },
    { verse_key: '114:1', words: [{ char_type_name: 'word', code_v1: '6', line_number: 12 }] },
    { verse_key: '114:3', words: [{ char_type_name: 'word', code_v1: '7', line_number: 13 }] },
    { verse_key: '114:5', words: [{ char_type_name: 'word', code_v1: '8', line_number: 14 }] },
    { verse_key: '114:6', words: [{ char_type_name: 'end', code_v1: '9', line_number: 15 }] },
  ];
  const layout = buildMadinahPageLayout(604, sample);
  assert.ok(layout);
  assert.equal(layout.totalLines, 15);
  assert.deepEqual(
    layout.rows.map((r) => r.type),
    [
      'surah-header',
      'basmala',
      'text',
      'text',
      'surah-header',
      'basmala',
      'text',
      'text',
      'text',
      'surah-header',
      'basmala',
      'text',
      'text',
      'text',
      'text',
    ]
  );
  const headers = layout.rows.filter((r) => r.type === 'surah-header');
  assert.deepEqual(
    headers.map((h) => h.surah),
    [112, 113, 114]
  );
});

test('Returns null on empty verse list', () => {
  assert.equal(buildMadinahPageLayout(1, []), null);
});

test('Edition v2 uses QCF2 font family and prefers code_v2 tokens', () => {
  const sample: QdcRawVerse[] = [
    {
      verse_key: '4:24',
      words: [
        { char_type_name: 'word', code_v1: 'OLD', code_v2: 'NEW_V2', line_number: 1 },
        { char_type_name: 'end', code_v1: 'OLD_E', code_v2: 'END_V2', line_number: 1 },
      ],
    },
  ];
  const layout = buildMadinahPageLayout(82, sample, 'v2');
  assert.ok(layout);
  assert.equal(layout.fontFamily, 'QCF2_P082');
  const firstRow = layout.rows[0];
  assert.equal(firstRow.type, 'text');
  if (firstRow.type === 'text') {
    assert.equal(firstRow.tokens[0].code, 'NEW_V2');
    assert.equal(firstRow.tokens[1].code, 'END_V2');
  }
});
