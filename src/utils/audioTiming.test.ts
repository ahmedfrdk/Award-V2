import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { findAyahSlice, isAtSliceEnd, parseQdcTimestamps } from './audioTiming';

describe('audioTiming helpers', () => {
  const sample = [
    { ayah: 1, fromMs: 0, toMs: 4200 },
    { ayah: 2, fromMs: 4200, toMs: 9100 },
    { ayah: 3, fromMs: 9100, toMs: 12000 },
  ];

  it('finds a valid ayah slice', () => {
    const slice = findAyahSlice(sample, 2);
    assert.deepEqual(slice, { ayah: 2, fromMs: 4200, toMs: 9100 });
  });

  it('returns null for missing or invalid ayah slice', () => {
    assert.equal(findAyahSlice(sample, 99), null);
    assert.equal(findAyahSlice(null, 1), null);
    assert.equal(findAyahSlice([{ ayah: 1, fromMs: 5000, toMs: 5000 }], 1), null);
  });

  it('detects slice end accurately with tolerance', () => {
    assert.equal(isAtSliceEnd(4.1, 4200), false);
    assert.equal(isAtSliceEnd(4.17, 4200), true);
    assert.equal(isAtSliceEnd(4.25, 4200), true);
  });

  it('parses QDC v4 timestamps and filters to requested surah', () => {
    const parsed = parseQdcTimestamps(
      [
        { verse_key: '1:2', timestamp_from: 4200, timestamp_to: 9100 },
        { verse_key: '2:1', timestamp_from: 0, timestamp_to: 3000 },
        { verse_key: '1:1', timestamp_from: 0, timestamp_to: 4200 },
        { verse_key: '1:3', timestamp_from: 9100, timestamp_to: 9000 },
      ],
      1
    );
    assert.deepEqual(parsed, [
      { ayah: 1, fromMs: 0, toMs: 4200 },
      { ayah: 2, fromMs: 4200, toMs: 9100 },
    ]);
  });
});
