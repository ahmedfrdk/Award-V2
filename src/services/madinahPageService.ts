import {
  buildMadinahPageLayout,
  getQcfFontFamily,
  getQcfFontUrl,
  MadinahPageLayout,
  QdcRawVerse,
} from '../utils/madinahLayout';
import { idbGet, idbSet, STORES } from './storageService';

const layoutMemoryCache = new Map<number, MadinahPageLayout>();
const inFlightLoads = new Map<number, Promise<MadinahPageLayout | null>>();
const loadedFontFamilies = new Set<string>();
const failedPages = new Set<number>();

function getIdbKey(pageNum: number): string {
  return `madinah_qcf_v1_p${pageNum}`;
}

async function ensureFontLoaded(pageNum: number): Promise<boolean> {
  const family = getQcfFontFamily(pageNum);
  if (loadedFontFamilies.has(family)) return true;

  if (typeof document === 'undefined' || typeof FontFace === 'undefined') {
    return false;
  }

  try {
    for (const ff of document.fonts) {
      if (ff.family.replace(/['"]/g, '') === family && ff.status === 'loaded') {
        loadedFontFamilies.add(family);
        return true;
      }
    }

    const url = getQcfFontUrl(pageNum);
    const fontFace = new FontFace(family, `url("${url}") format("woff2")`, {
      display: 'block',
    });
    const loaded = await fontFace.load();
    document.fonts.add(loaded);
    loadedFontFamilies.add(family);
    return true;
  } catch {
    return false;
  }
}

/**
 * Loads the official King Fahd Complex (KFGQPC) 15-line Madinah Mushaf page layout
 * and its matching per-page QCF v1 vector calligraphy font (cached permanently in
 * IndexedDB + Service Worker CacheFirst so it works offline after first open).
 */
export const madinahPageService = {
  getCached(pageNum: number): MadinahPageLayout | null {
    const layout = layoutMemoryCache.get(pageNum);
    if (!layout) return null;
    return loadedFontFamilies.has(layout.fontFamily) ? layout : null;
  },

  async loadPage(pageNum: number): Promise<MadinahPageLayout | null> {
    if (pageNum < 1 || pageNum > 604) return null;

    const mem = layoutMemoryCache.get(pageNum);
    if (mem && loadedFontFamilies.has(mem.fontFamily)) {
      return mem;
    }

    if (failedPages.has(pageNum) && typeof navigator !== 'undefined' && !navigator.onLine) {
      return null;
    }

    const existing = inFlightLoads.get(pageNum);
    if (existing) return existing;

    const task = (async (): Promise<MadinahPageLayout | null> => {
      try {
        let layout = mem ?? null;

        if (!layout) {
          try {
            const cached = await idbGet<MadinahPageLayout>(STORES.QURAN_CACHE, getIdbKey(pageNum));
            if (cached && Array.isArray(cached.rows) && cached.rows.length > 0) {
              layout = cached;
              layoutMemoryCache.set(pageNum, cached);
            }
          } catch {
            // Non-fatal IDB read error
          }
        }

        if (!layout) {
          const res = await fetch(
            `https://api.quran.com/api/v4/verses/by_page/${pageNum}?words=true&word_fields=code_v1,line_number&per_page=50`
          );
          if (!res.ok) {
            failedPages.add(pageNum);
            return null;
          }
          const json = (await res.json()) as { verses?: QdcRawVerse[] };
          const built = buildMadinahPageLayout(pageNum, json.verses ?? []);
          if (!built) {
            failedPages.add(pageNum);
            return null;
          }
          layout = built;
          layoutMemoryCache.set(pageNum, built);
          void idbSet(STORES.QURAN_CACHE, getIdbKey(pageNum), built).catch(() => undefined);
        }

        const fontOk = await ensureFontLoaded(pageNum);
        if (!fontOk) {
          failedPages.add(pageNum);
          return null;
        }

        failedPages.delete(pageNum);
        return layout;
      } catch {
        failedPages.add(pageNum);
        return null;
      } finally {
        inFlightLoads.delete(pageNum);
      }
    })();

    inFlightLoads.set(pageNum, task);
    return task;
  },

  prefetch(pages: number[]): void {
    for (const p of pages) {
      if (p < 1 || p > 604) continue;
      if (this.getCached(p)) continue;
      void this.loadPage(p);
    }
  },
};
