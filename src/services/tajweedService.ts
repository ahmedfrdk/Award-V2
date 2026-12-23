import { idbGet, idbSet, STORES } from './storageService';
import { parseTajweedText, TajweedSegment } from '../utils/tajweed';

const memoryPageCache = new Map<number, Map<string, TajweedSegment[]>>();

interface RawTajweedPageResponse {
  data?: {
    ayahs?: Array<{
      surah: { number: number };
      numberInSurah: number;
      text: string;
    }>;
  };
}

function buildMapFromAyahs(
  ayahs: Array<{ surah: number; ayah: number; text: string }>
): Map<string, TajweedSegment[]> {
  const map = new Map<string, TajweedSegment[]>();
  for (const a of ayahs) {
    // Strip leading basmala if repeated in ayah 1 of surahs other than 1 & 9?
    // Keep verbatim text; clean display slicing happens via prefix match in caller.
    map.set(`${a.surah}_${a.ayah}`, parseTajweedText(a.text));
  }
  return map;
}

export const tajweedService = {
  async loadPageTajweed(pageNum: number): Promise<Map<string, TajweedSegment[]>> {
    const safePage = Math.max(1, Math.min(604, pageNum));
    const cached = memoryPageCache.get(safePage);
    if (cached) return cached;

    const cacheKey = `tajweed_page_${safePage}`;
    try {
      const stored = await idbGet<Array<{ surah: number; ayah: number; text: string }>>(
        STORES.QURAN_CACHE,
        cacheKey
      );
      if (stored && stored.length > 0) {
        const map = buildMapFromAyahs(stored);
        memoryPageCache.set(safePage, map);
        return map;
      }
    } catch {
      // IndexedDB unavailable, continue to network
    }

    const res = await fetch(`https://api.alquran.cloud/v1/page/${safePage}/quran-tajweed`);
    if (!res.ok) {
      throw new Error('تعذر تحميل ألوان التجويد لهذه الصفحة. تحقق من الاتصال بالإنترنت.');
    }
    const json = (await res.json()) as RawTajweedPageResponse;
    const rawAyahs = (json.data?.ayahs ?? []).map((a) => ({
      surah: a.surah.number,
      ayah: a.numberInSurah,
      text: a.text,
    }));

    if (rawAyahs.length > 0) {
      idbSet(STORES.QURAN_CACHE, cacheKey, rawAyahs).catch(() => undefined);
    }

    const map = buildMapFromAyahs(rawAyahs);
    memoryPageCache.set(safePage, map);
    return map;
  },
};
