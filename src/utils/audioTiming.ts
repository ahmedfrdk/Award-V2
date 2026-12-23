export interface AyahTimingEntry {
  ayah: number;
  fromMs: number;
  toMs: number;
}

/**
 * Finds the exact millisecond slice for a given ayah inside a full-surah timing array.
 * Returns null if timings are missing or the ayah entry is invalid.
 */
export function findAyahSlice(
  timings: AyahTimingEntry[] | null | undefined,
  ayahNumber: number
): AyahTimingEntry | null {
  if (!timings || timings.length === 0) return null;
  const entry = timings.find((t) => t.ayah === ayahNumber);
  if (!entry) return null;
  if (!Number.isFinite(entry.fromMs) || !Number.isFinite(entry.toMs)) return null;
  if (entry.toMs <= entry.fromMs) return null;
  return entry;
}

/**
 * Determines whether the current playback position (in seconds) has reached
 * the end of an ayah millisecond slice, with a small configurable tolerance
 * to stop crisply without clipping into the next ayah.
 */
export function isAtSliceEnd(currentSeconds: number, endMs: number, toleranceMs = 40): boolean {
  if (!Number.isFinite(currentSeconds) || !Number.isFinite(endMs)) return false;
  return currentSeconds * 1000 >= endMs - toleranceMs;
}

/**
 * Parses Quran.com v4 chapter_recitations timestamps array into AyahTimingEntry[].
 */
export function parseQdcTimestamps(
  rawTimestamps: Array<{ verse_key?: string; timestamp_from?: number; timestamp_to?: number }> | undefined,
  surahNumber: number
): AyahTimingEntry[] {
  if (!Array.isArray(rawTimestamps)) return [];
  const prefix = `${surahNumber}:`;
  const result: AyahTimingEntry[] = [];
  for (const item of rawTimestamps) {
    if (!item.verse_key || !item.verse_key.startsWith(prefix)) continue;
    const ayah = parseInt(item.verse_key.slice(prefix.length), 10);
    const fromMs = Number(item.timestamp_from);
    const toMs = Number(item.timestamp_to);
    if (Number.isFinite(ayah) && ayah > 0 && Number.isFinite(fromMs) && Number.isFinite(toMs) && toMs > fromMs) {
      result.push({ ayah, fromMs, toMs });
    }
  }
  return result.sort((a, b) => a.ayah - b.ayah);
}
