import { PageSegment, QuranAyah } from '../types/models';
import { getSurahById, getSurahNameArabic, SURAHS_DATA } from '../data/surahsData';
import { normalizeArabic } from '../utils/arabic';
import {
  buildJuzIndex,
  extractDisplayAyahBody,
  JuzStartEntry,
  RawQuranAyah,
} from '../utils/quranLogic';

let loadPromise: Promise<RawQuranAyah[]> | null = null;
let allAyahsCache: RawQuranAyah[] | null = null;
let byPageCache: Map<number, PageSegment[]> | null = null;
let bySurahCache: Map<number, QuranAyah[]> | null = null;
let juzIndexCache: JuzStartEntry[] | null = null;
let normalizedTextsCache: string[] | null = null;

function mapRawToAyah(raw: RawQuranAyah): QuranAyah {
  const meta = getSurahById(raw.s);
  return {
    number: raw.g,
    numberInSurah: raw.a,
    surahNumber: raw.s,
    surahName: getSurahNameArabic(raw.s),
    text: extractDisplayAyahBody(raw.u, raw.b),
    rawText: raw.u,
    page: raw.p,
    juz: raw.j,
    hizbQuarter: raw.h,
    isSajda: raw.sj,
    revelationType: meta.type === 'مدنية' ? 'Medinan' : 'Meccan',
  };
}

async function ensureOfflineQuranLoaded(): Promise<RawQuranAyah[]> {
  if (allAyahsCache) return allAyahsCache;
  if (!loadPromise) {
    loadPromise = fetch('/data/quran_uthmani.json')
      .then((res) => {
        if (!res.ok) throw new Error('تعذر تحميل بيانات المصحف المحلية.');
        return res.json();
      })
      .then((json: { ayahs: RawQuranAyah[] }) => {
        const ayahs = json.ayahs ?? [];
        allAyahsCache = ayahs;
        byPageCache = new Map();
        bySurahCache = new Map();
        normalizedTextsCache = new Array(ayahs.length);

        for (let i = 0; i < ayahs.length; i++) {
          const raw = ayahs[i];
          const ayah = mapRawToAyah(raw);
          normalizedTextsCache[i] = normalizeArabic(raw.c || raw.u);

          let pageSegs = byPageCache.get(raw.p);
          if (!pageSegs) {
            pageSegs = [];
            byPageCache.set(raw.p, pageSegs);
          }
          const last = pageSegs[pageSegs.length - 1];
          if (last && last.surah === raw.s) {
            last.end = raw.a;
            last.ayahs.push(ayah);
          } else {
            pageSegs.push({
              surah: raw.s,
              start: raw.a,
              end: raw.a,
              ayahs: [ayah],
            });
          }

          let surahList = bySurahCache.get(raw.s);
          if (!surahList) {
            surahList = [];
            bySurahCache.set(raw.s, surahList);
          }
          surahList.push(ayah);
        }

        juzIndexCache = buildJuzIndex(ayahs);
        return ayahs;
      })
      .catch((err) => {
        loadPromise = null;
        throw err;
      });
  }
  return loadPromise;
}

export const quranService = {
  surahs: SURAHS_DATA,

  preload(): void {
    ensureOfflineQuranLoaded().catch(() => undefined);
  },

  async getPageSegments(pageNum: number): Promise<PageSegment[]> {
    const safePage = Math.max(1, Math.min(604, pageNum));
    await ensureOfflineQuranLoaded();
    return byPageCache?.get(safePage) ?? [];
  },

  async getSurahAyahs(surahNum: number): Promise<QuranAyah[]> {
    await ensureOfflineQuranLoaded();
    return bySurahCache?.get(surahNum) ?? [];
  },

  async getJuzIndex(): Promise<JuzStartEntry[]> {
    await ensureOfflineQuranLoaded();
    return juzIndexCache ?? [];
  },

  async getSajdaAyahs(): Promise<Array<{ surah: number; ayah: number; page: number; surahName: string; text: string }>> {
    const ayahs = await ensureOfflineQuranLoaded();
    return ayahs
      .filter((a) => a.sj)
      .map((a) => ({
        surah: a.s,
        ayah: a.a,
        page: a.p,
        surahName: getSurahNameArabic(a.s),
        text: a.u,
      }));
  },

  searchSurahs(query: string) {
    const q = normalizeArabic(query);
    if (!q) return SURAHS_DATA;
    return SURAHS_DATA.filter(
      (s) =>
        normalizeArabic(s.arabicName).includes(q) ||
        s.englishName.toLowerCase().includes(query.trim().toLowerCase()) ||
        String(s.id) === query.trim()
    );
  },

  async searchVerses(
    query: string
  ): Promise<Array<{ surah: number; ayah: number; text: string; page: number; surahName: string; juz: number }>> {
    const q = normalizeArabic(query);
    if (q.length < 2) return [];
    const ayahs = await ensureOfflineQuranLoaded();
    const norm = normalizedTextsCache ?? [];
    const results: Array<{ surah: number; ayah: number; text: string; page: number; surahName: string; juz: number }> = [];

    for (let i = 0; i < ayahs.length; i++) {
      if (norm[i]?.includes(q)) {
        const a = ayahs[i];
        results.push({
          surah: a.s,
          ayah: a.a,
          text: a.u,
          page: a.p,
          juz: a.j,
          surahName: getSurahNameArabic(a.s),
        });
        if (results.length >= 60) break;
      }
    }
    return results;
  },
};
