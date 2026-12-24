import {
  buildMadinahPageLayout,
  getQcfFontFamily,
  getQcfFontUrl,
  getQcfTajweedFontFamily,
  getQcfTajweedFontUrl,
  getQcfTajweedPaletteName,
  getQcfV2FontFamily,
  getQcfV2FontUrl,
  MadinahEdition,
  MadinahPageLayout,
  QdcRawVerse,
} from '../utils/madinahLayout';
import { idbGet, idbSet, STORES } from './storageService';

const layoutMemoryCache = new Map<string, MadinahPageLayout>();
const inFlightLoads = new Map<string, Promise<MadinahPageLayout | null>>();
const loadedFontFamilies = new Set<string>();
const registeredPalettes = new Set<string>();
const failedPages = new Set<string>();

let paletteStyleEl: HTMLStyleElement | null = null;

function cacheKey(pageNum: number, edition: MadinahEdition): string {
  return `${edition}_p${pageNum}`;
}

function getIdbKey(pageNum: number, edition: MadinahEdition): string {
  if (edition === 'v4') return `madinah_qcf_v4_p${pageNum}`;
  if (edition === 'v2') return `madinah_qcf_v2_p${pageNum}`;
  return `madinah_qcf_v1_p${pageNum}`;
}

function ensureTajweedPalettes(pageNum: number, family: string): void {
  if (typeof document === 'undefined' || registeredPalettes.has(family)) return;
  if (!paletteStyleEl) {
    paletteStyleEl = document.createElement('style');
    paletteStyleEl.id = 'qcf-v4-tajweed-palettes';
    document.head.appendChild(paletteStyleEl);
  }
  const lightName = getQcfTajweedPaletteName(pageNum, false);
  const darkName = getQcfTajweedPaletteName(pageNum, true);
  // Apply the exact previous calm Dar Al-Ma'rifah Tajweed shades directly onto the
  // scholarly-verified QCF V4 CPAL slots while keeping ayah rosette slots (10–13) intact.
  const lightOverrides =
    '1 #8F969E,2 #8F969E,3 #B81D3A,4 #E07A12,5 #C49A2E,6 #0E7C3A,7 #15538C,8 #0EA5E9,9 #D61F69,15 #8F969E';
  const darkOverrides =
    '1 #7D8590,2 #7D8590,3 #FB7185,4 #FBBF24,5 #FCD34D,6 #4ADE80,7 #60A5FA,8 #38BDF8,9 #F472B6,15 #7D8590';
  paletteStyleEl.appendChild(
    document.createTextNode(
      `@font-palette-values ${lightName}{font-family:'${family}';base-palette:2;override-colors:${lightOverrides};}` +
        `@font-palette-values ${darkName}{font-family:'${family}';base-palette:1;override-colors:${darkOverrides};}`
    )
  );
  registeredPalettes.add(family);
}

async function ensureFontLoaded(pageNum: number, edition: MadinahEdition): Promise<boolean> {
  const family =
    edition === 'v4'
      ? getQcfTajweedFontFamily(pageNum)
      : edition === 'v2'
      ? getQcfV2FontFamily(pageNum)
      : getQcfFontFamily(pageNum);
  if (loadedFontFamilies.has(family)) {
    if (edition === 'v4') ensureTajweedPalettes(pageNum, family);
    return true;
  }

  if (typeof document === 'undefined' || typeof FontFace === 'undefined') {
    return false;
  }

  try {
    for (const ff of document.fonts) {
      if (ff.family.replace(/['"]/g, '') === family && ff.status === 'loaded') {
        loadedFontFamilies.add(family);
        if (edition === 'v4') ensureTajweedPalettes(pageNum, family);
        return true;
      }
    }

    const url =
      edition === 'v4'
        ? getQcfTajweedFontUrl(pageNum)
        : edition === 'v2'
        ? getQcfV2FontUrl(pageNum)
        : getQcfFontUrl(pageNum);
    const fontFace = new FontFace(family, `url("${url}") format("woff2")`, {
      display: 'block',
    });
    const loaded = await fontFace.load();
    document.fonts.add(loaded);
    loadedFontFamilies.add(family);
    if (edition === 'v4') ensureTajweedPalettes(pageNum, family);
    return true;
  } catch {
    return false;
  }
}

async function loadEditionPage(
  pageNum: number,
  edition: MadinahEdition
): Promise<MadinahPageLayout | null> {
  if (pageNum < 1 || pageNum > 604) return null;

  const key = cacheKey(pageNum, edition);
  const mem = layoutMemoryCache.get(key);
  if (mem && loadedFontFamilies.has(mem.fontFamily)) {
    if (edition === 'v4') ensureTajweedPalettes(pageNum, mem.fontFamily);
    return mem;
  }

  if (failedPages.has(key) && typeof navigator !== 'undefined' && !navigator.onLine) {
    return null;
  }

  const existing = inFlightLoads.get(key);
  if (existing) return existing;

  const task = (async (): Promise<MadinahPageLayout | null> => {
    try {
      let layout = mem ?? null;

      if (!layout) {
        try {
          const cached = await idbGet<MadinahPageLayout>(
            STORES.QURAN_CACHE,
            getIdbKey(pageNum, edition)
          );
          if (cached && Array.isArray(cached.rows) && cached.rows.length > 0) {
            layout = cached;
            layoutMemoryCache.set(key, cached);
          }
        } catch {
          // Non-fatal IDB read error
        }
      }

      if (!layout) {
        const apiUrl =
          edition === 'v4'
            ? `https://api.quran.com/api/v4/verses/by_page/${pageNum}?mushaf=19&words=true&word_fields=code_v2,line_number&per_page=50`
            : edition === 'v2'
            ? `https://api.quran.com/api/v4/verses/by_page/${pageNum}?mushaf=1&words=true&word_fields=code_v2,line_number&per_page=50`
            : `https://api.quran.com/api/v4/verses/by_page/${pageNum}?words=true&word_fields=code_v1,line_number&per_page=50`;
        const res = await fetch(apiUrl);
        if (!res.ok) {
          failedPages.add(key);
          return null;
        }
        const json = (await res.json()) as { verses?: QdcRawVerse[] };
        const built = buildMadinahPageLayout(pageNum, json.verses ?? [], edition);
        if (!built) {
          failedPages.add(key);
          return null;
        }
        layout = built;
        layoutMemoryCache.set(key, built);
        void idbSet(STORES.QURAN_CACHE, getIdbKey(pageNum, edition), built).catch(() => undefined);
      }

      const fontOk = await ensureFontLoaded(pageNum, edition);
      if (!fontOk) {
        failedPages.add(key);
        return null;
      }

      failedPages.delete(key);
      return layout;
    } catch {
      failedPages.add(key);
      return null;
    } finally {
      inFlightLoads.delete(key);
    }
  })();

  inFlightLoads.set(key, task);
  return task;
}

/**
 * Loads official King Fahd Complex (KFGQPC) / Quran Foundation 15-line Madinah Mushaf
 * page layouts and matching per-page vector calligraphy fonts (cached permanently in
 * IndexedDB + Service Worker CacheFirst so they work offline after first open):
 * - Standard Mushaf: QCF v2 (`mushaf=1`, `code_v2` — refined 1421H/1423H edition)
 * - Verified Tajweed Mushaf: QCF v4 COLRv1 (`mushaf=19`, `code_v2`, scholarly-verified baked colors)
 */
export const madinahPageService = {
  getCached(pageNum: number): MadinahPageLayout | null {
    const layout = layoutMemoryCache.get(cacheKey(pageNum, 'v2'));
    if (!layout) return null;
    return loadedFontFamilies.has(layout.fontFamily) ? layout : null;
  },

  loadPage(pageNum: number): Promise<MadinahPageLayout | null> {
    return loadEditionPage(pageNum, 'v2');
  },

  getCachedTajweed(pageNum: number): MadinahPageLayout | null {
    const layout = layoutMemoryCache.get(cacheKey(pageNum, 'v4'));
    if (!layout) return null;
    if (loadedFontFamilies.has(layout.fontFamily)) {
      ensureTajweedPalettes(pageNum, layout.fontFamily);
      return layout;
    }
    return null;
  },

  loadTajweedPage(pageNum: number): Promise<MadinahPageLayout | null> {
    return loadEditionPage(pageNum, 'v4');
  },

  getCachedLayout(pageNum: number): MadinahPageLayout | null {
    return layoutMemoryCache.get(cacheKey(pageNum, 'v2')) ?? null;
  },

  async loadLayoutOnly(pageNum: number): Promise<MadinahPageLayout | null> {
    if (pageNum < 1 || pageNum > 604) return null;

    const key = cacheKey(pageNum, 'v2');
    const mem = layoutMemoryCache.get(key);
    if (mem) return mem;

    try {
      const cached = await idbGet<MadinahPageLayout>(STORES.QURAN_CACHE, getIdbKey(pageNum, 'v2'));
      if (cached && Array.isArray(cached.rows) && cached.rows.length > 0) {
        layoutMemoryCache.set(key, cached);
        return cached;
      }
    } catch {
      // Non-fatal IDB read error
    }

    try {
      const res = await fetch(
        `https://api.quran.com/api/v4/verses/by_page/${pageNum}?mushaf=1&words=true&word_fields=code_v2,line_number&per_page=50`
      );
      if (!res.ok) return null;
      const json = (await res.json()) as { verses?: QdcRawVerse[] };
      const built = buildMadinahPageLayout(pageNum, json.verses ?? [], 'v2');
      if (!built) return null;
      layoutMemoryCache.set(key, built);
      void idbSet(STORES.QURAN_CACHE, getIdbKey(pageNum, 'v2'), built).catch(() => undefined);
      return built;
    } catch {
      return null;
    }
  },

  prefetch(pages: number[]): void {
    for (const p of pages) {
      if (p < 1 || p > 604) continue;
      if (this.getCached(p)) continue;
      void this.loadPage(p);
    }
  },

  prefetchTajweed(pages: number[]): void {
    for (const p of pages) {
      if (p < 1 || p > 604) continue;
      if (this.getCachedTajweed(p)) continue;
      void this.loadTajweedPage(p);
    }
  },
};
