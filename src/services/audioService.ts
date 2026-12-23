import { Reciter } from '../types/models';
import {
  getAyahAudioUrl,
  getFullSurahUrl,
  getReciterById,
  UNIFIED_RECITERS,
} from '../data/reciters';
import {
  AyahTimingEntry,
  findAyahSlice,
  isAtSliceEnd,
  parseQdcTimestamps,
} from '../utils/audioTiming';
import { idbDelete, idbGet, idbGetAllKeys, idbSet, STORES, storageService } from './storageService';
import { getSurahById } from '../data/surahsData';

/**
 * Both exports intentionally point to the EXACT SAME 29 verified reciters so that
 * every reciter available for individual ayah playback is also available for full surahs.
 */
export const AYAH_RECITERS: Reciter[] = UNIFIED_RECITERS;
export const SURAH_RECITERS: Reciter[] = UNIFIED_RECITERS;
export { UNIFIED_RECITERS, getReciterById };

export function getSurahAudioUrl(reciter: Reciter, surahNumber: number): string {
  return getFullSurahUrl(reciter, surahNumber);
}

function getSurahBlobKey(reciterId: string, surahNumber: number): string {
  return `surah_${surahNumber}_reciter_${reciterId}`;
}

function getTimingsKey(reciterId: string, surahNumber: number): string {
  return `timings_${surahNumber}_reciter_${reciterId}`;
}

function getAyahBlobKey(reciterId: string, surahNumber: number, ayahNumber: number): string {
  return `ayah_${surahNumber}_${ayahNumber}_reciter_${reciterId}`;
}

const downloadListeners = new Set<() => void>();
function notifyDownloadListeners() {
  downloadListeners.forEach((cb) => cb());
}

async function fetchStreamWithProgress(
  url: string,
  onProgress?: (p: number) => void
): Promise<Blob> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('تعذر تحميل الملف الصوتي');
  }
  const contentLength = parseInt(res.headers.get('content-length') || '0', 10);
  if (!res.body) {
    const blob = await res.blob();
    onProgress?.(1);
    return blob;
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    if (contentLength > 0) {
      onProgress?.(Math.min(0.99, received / contentLength));
    }
  }
  return new Blob(chunks as BlobPart[], { type: 'audio/mpeg' });
}

export const downloadService = {
  subscribe(listener: () => void): () => void {
    downloadListeners.add(listener);
    return () => downloadListeners.delete(listener);
  },

  async isSurahDownloaded(reciterId: string, surahNumber: number): Promise<boolean> {
    try {
      const blob = await idbGet<Blob>(STORES.AUDIO_BLOBS, getSurahBlobKey(reciterId, surahNumber));
      return Boolean(blob);
    } catch {
      return false;
    }
  },

  async hasSurahTimings(reciterId: string, surahNumber: number): Promise<boolean> {
    try {
      const timings = await idbGet<AyahTimingEntry[]>(
        STORES.QURAN_CACHE,
        getTimingsKey(reciterId, surahNumber)
      );
      return Array.isArray(timings) && timings.length > 0;
    } catch {
      return false;
    }
  },

  async getAyahTimings(reciterId: string, surahNumber: number): Promise<AyahTimingEntry[] | null> {
    try {
      const timings = await idbGet<AyahTimingEntry[]>(
        STORES.QURAN_CACHE,
        getTimingsKey(reciterId, surahNumber)
      );
      return Array.isArray(timings) && timings.length > 0 ? timings : null;
    } catch {
      return null;
    }
  },

  async isAyahCached(reciterId: string, surahNumber: number, ayahNumber: number): Promise<boolean> {
    try {
      const blob = await idbGet<Blob>(
        STORES.AUDIO_BLOBS,
        getAyahBlobKey(reciterId, surahNumber, ayahNumber)
      );
      return Boolean(blob);
    } catch {
      return false;
    }
  },

  async getCachedAyahCount(reciterId: string, surahNumber: number): Promise<number> {
    try {
      const keys = await idbGetAllKeys(STORES.AUDIO_BLOBS);
      const prefix = `ayah_${surahNumber}_`;
      const suffix = `_reciter_${reciterId}`;
      return keys.filter((k) => k.startsWith(prefix) && k.endsWith(suffix)).length;
    } catch {
      return 0;
    }
  },

  async isOfflineAyahReady(
    reciterId: string,
    surahNumber: number,
    ayahNumber: number
  ): Promise<'surah-slice' | 'ayah-clip' | null> {
    const [hasSurah, hasTimings] = await Promise.all([
      this.isSurahDownloaded(reciterId, surahNumber),
      this.hasSurahTimings(reciterId, surahNumber),
    ]);
    if (hasSurah && hasTimings) return 'surah-slice';
    const hasClip = await this.isAyahCached(reciterId, surahNumber, ayahNumber);
    if (hasClip) return 'ayah-clip';
    return null;
  },

  async getDownloadedSurahsForReciter(reciterId: string): Promise<number[]> {
    try {
      const keys = await idbGetAllKeys(STORES.AUDIO_BLOBS);
      const suffix = `_reciter_${reciterId}`;
      const ids: number[] = [];
      for (const k of keys) {
        if (k.startsWith('surah_') && k.endsWith(suffix)) {
          const match = k.match(/^surah_(\d+)_reciter_/);
          if (match) ids.push(parseInt(match[1], 10));
        }
      }
      return ids.sort((a, b) => a - b);
    } catch {
      return [];
    }
  },

  async getDownloadedSurahCount(reciterId: string): Promise<number> {
    const list = await this.getDownloadedSurahsForReciter(reciterId);
    return list.length;
  },

  /**
   * Downloads a full Surah for offline listening.
   * - If the reciter has a verified QDC v4 ID, fetches the matching QDC audio + exact
   *   millisecond ayah timestamps so individual ayahs play offline from this exact download!
   * - Falls back cleanly to MP3Quran if QDC audio fails or is unavailable.
   * - If `ayahCount` is provided for a non-QDC reciter, callers can also invoke
   *   `downloadSurahAyahsOffline()` to cache per-ayah clips genuinely.
   */
  async downloadSurah(
    reciter: Reciter,
    surahNumber: number,
    onProgress?: (p: number) => void
  ): Promise<{ hasExactTimings: boolean }> {
    let audioUrl = getFullSurahUrl(reciter, surahNumber);
    let timings: AyahTimingEntry[] = [];

    if (reciter.qdcId) {
      try {
        const metaRes = await fetch(
          `https://api.quran.com/api/v4/chapter_recitations/${reciter.qdcId}/${surahNumber}?segments=true`
        );
        if (metaRes.ok) {
          const metaJson = (await metaRes.json()) as {
            audio_file?: {
              audio_url?: string;
              timestamps?: Array<{
                verse_key?: string;
                timestamp_from?: number;
                timestamp_to?: number;
              }>;
            };
          };
          const parsed = parseQdcTimestamps(metaJson?.audio_file?.timestamps, surahNumber);
          if (parsed.length > 0 && metaJson?.audio_file?.audio_url) {
            timings = parsed;
            audioUrl = metaJson.audio_file.audio_url;
          }
        }
      } catch {
        // Fallback to mp3quran full surah URL without fake timestamps
      }
    }

    let blob: Blob;
    try {
      blob = await fetchStreamWithProgress(audioUrl, onProgress);
    } catch {
      // If QDC audio URL failed due to CORS/network, retry with mp3quran server (no mismatched timings)
      if (audioUrl !== getFullSurahUrl(reciter, surahNumber)) {
        timings = [];
        blob = await fetchStreamWithProgress(getFullSurahUrl(reciter, surahNumber), onProgress);
      } else {
        throw new Error('تعذر تحميل السورة');
      }
    }

    await idbSet(STORES.AUDIO_BLOBS, getSurahBlobKey(reciter.id, surahNumber), blob);
    if (timings.length > 0) {
      await idbSet(STORES.QURAN_CACHE, getTimingsKey(reciter.id, surahNumber), timings);
    }
    onProgress?.(1);
    notifyDownloadListeners();
    return { hasExactTimings: timings.length > 0 };
  },

  /**
   * Downloads individual ayah MP3 clips into IndexedDB for reciters without QDC timestamps
   * so users can genuinely listen to any ayah offline inside that surah.
   */
  async downloadSurahAyahsOffline(
    reciter: Reciter,
    surahNumber: number,
    ayahCount: number,
    onProgress?: (p: number) => void
  ): Promise<void> {
    const concurrency = 4;
    let completed = 0;

    const queue: number[] = [];
    for (let a = 1; a <= ayahCount; a++) queue.push(a);

    const worker = async () => {
      while (queue.length > 0) {
        const ayah = queue.shift();
        if (!ayah) break;
        const key = getAyahBlobKey(reciter.id, surahNumber, ayah);
        const existing = await idbGet<Blob>(STORES.AUDIO_BLOBS, key);
        if (!existing) {
          const url = getAyahAudioUrl(reciter, surahNumber, ayah);
          const res = await fetch(url);
          if (!res.ok) throw new Error(`تعذر تحميل الآية ${ayah}`);
          const blob = await res.blob();
          await idbSet(STORES.AUDIO_BLOBS, key, blob);
        }
        completed += 1;
        onProgress?.(completed / ayahCount);
      }
    };

    const workers = Array.from({ length: Math.min(concurrency, ayahCount) }, () => worker());
    await Promise.all(workers);
    notifyDownloadListeners();
  },

  async getSurahBlobUrl(reciterId: string, surahNumber: number): Promise<string | null> {
    try {
      const blob = await idbGet<Blob>(STORES.AUDIO_BLOBS, getSurahBlobKey(reciterId, surahNumber));
      if (!blob) return null;
      return URL.createObjectURL(blob);
    } catch {
      return null;
    }
  },

  async getAyahBlobUrl(
    reciterId: string,
    surahNumber: number,
    ayahNumber: number
  ): Promise<string | null> {
    try {
      const blob = await idbGet<Blob>(
        STORES.AUDIO_BLOBS,
        getAyahBlobKey(reciterId, surahNumber, ayahNumber)
      );
      if (!blob) return null;
      return URL.createObjectURL(blob);
    } catch {
      return null;
    }
  },

  async deleteSurah(reciterId: string, surahNumber: number): Promise<void> {
    await idbDelete(STORES.AUDIO_BLOBS, getSurahBlobKey(reciterId, surahNumber));
    await idbDelete(STORES.QURAN_CACHE, getTimingsKey(reciterId, surahNumber));
    try {
      const keys = await idbGetAllKeys(STORES.AUDIO_BLOBS);
      const prefix = `ayah_${surahNumber}_`;
      const suffix = `_reciter_${reciterId}`;
      await Promise.all(
        keys
          .filter((k) => k.startsWith(prefix) && k.endsWith(suffix))
          .map((k) => idbDelete(STORES.AUDIO_BLOBS, k))
      );
    } catch {
      // ignore cleanup errors
    }
    notifyDownloadListeners();
  },
};

export interface AudioStateSnapshot {
  currentReciter: Reciter;
  currentSurah: number | null;
  currentAyah: number | null;
  isAyahPlayback: boolean;
  isPlaying: boolean;
  isLoading: boolean;
  isOfflineSource: boolean;
  offlineSourceKind: 'surah-slice' | 'ayah-clip' | 'surah-full' | null;
  position: number;
  duration: number;
  playbackRate: number;
  repeatTarget: number;
  repeatRemaining: number;
  showPlayer: boolean;
  error: string | null;
}

class AudioService {
  private audio: HTMLAudioElement;
  private listeners = new Set<() => void>();
  private currentObjectUrl: string | null = null;
  private playlist: number[] = [];
  private currentIndex = -1;
  private sliceStartMs: number | null = null;
  private sliceEndMs: number | null = null;
  private sliceIntervalId: number | null = null;

  public currentReciter: Reciter;
  public currentSurah: number | null = null;
  public currentAyah: number | null = null;
  public isAyahPlayback = false;
  public isPlaying = false;
  public isLoading = false;
  public isOfflineSource = false;
  public offlineSourceKind: 'surah-slice' | 'ayah-clip' | 'surah-full' | null = null;
  public position = 0;
  public duration = 0;
  public playbackRate = 1;
  public repeatTarget = 1;
  public repeatRemaining = 0;
  public showPlayer = false;
  public error: string | null = null;

  constructor() {
    this.audio = new Audio();
    const savedId = storageService.getLastReciterId();
    this.currentReciter = getReciterById(savedId);

    this.audio.addEventListener('timeupdate', () => {
      if (this.sliceEndMs !== null && this.sliceStartMs !== null) {
        this.checkSliceBoundary();
        this.position = Math.max(0, (this.audio.currentTime || 0) - this.sliceStartMs / 1000);
        this.duration = Math.max(0, (this.sliceEndMs - this.sliceStartMs) / 1000);
      } else {
        this.position = this.audio.currentTime || 0;
      }
      this.notify();
    });
    this.audio.addEventListener('durationchange', () => {
      if (this.sliceEndMs === null) {
        this.duration = Number.isFinite(this.audio.duration) ? this.audio.duration : 0;
        this.notify();
      }
    });
    this.audio.addEventListener('play', () => {
      this.isPlaying = true;
      this.isLoading = false;
      if (this.sliceEndMs !== null) {
        this.startSliceMonitor();
      }
      this.notify();
    });
    this.audio.addEventListener('pause', () => {
      this.clearSliceMonitor();
      this.isPlaying = false;
      this.notify();
    });
    this.audio.addEventListener('waiting', () => {
      this.isLoading = true;
      this.notify();
    });
    this.audio.addEventListener('canplay', () => {
      this.isLoading = false;
      this.notify();
    });
    this.audio.addEventListener('ended', () => {
      this.clearSliceMonitor();
      this.isPlaying = false;
      if (this.isAyahPlayback && this.repeatRemaining > 0) {
        this.repeatRemaining -= 1;
        this.audio.currentTime = this.sliceStartMs !== null ? this.sliceStartMs / 1000 : 0;
        this.audio.play().catch(() => {
          this.error = 'تعذر إعادة تشغيل الآية.';
          this.notify();
        });
        this.notify();
        return;
      }
      if (!this.isAyahPlayback && this.playlist.length > 0 && this.currentIndex !== -1) {
        this.playNext();
      } else {
        this.notify();
      }
    });
    this.audio.addEventListener('error', () => {
      this.clearSliceMonitor();
      this.isPlaying = false;
      this.isLoading = false;
      this.error = 'تعذر تشغيل الملف الصوتي';
      this.notify();
    });
  }

  private clearSliceMonitor() {
    if (this.sliceIntervalId !== null) {
      window.clearInterval(this.sliceIntervalId);
      this.sliceIntervalId = null;
    }
  }

  private clearSliceBounds() {
    this.clearSliceMonitor();
    this.sliceStartMs = null;
    this.sliceEndMs = null;
  }

  private startSliceMonitor() {
    this.clearSliceMonitor();
    this.sliceIntervalId = window.setInterval(() => this.checkSliceBoundary(), 55);
  }

  private checkSliceBoundary() {
    if (this.sliceEndMs === null || this.sliceStartMs === null) return;
    if (!isAtSliceEnd(this.audio.currentTime, this.sliceEndMs)) return;

    if (this.repeatRemaining > 0) {
      this.repeatRemaining -= 1;
      this.audio.currentTime = this.sliceStartMs / 1000;
      this.notify();
    } else {
      this.clearSliceMonitor();
      this.audio.pause();
      this.audio.currentTime = this.sliceStartMs / 1000;
      this.isPlaying = false;
      this.position = 0;
      this.notify();
    }
  }

  private notify() {
    this.listeners.forEach((cb) => cb());
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  getSnapshot(): AudioStateSnapshot {
    return {
      currentReciter: this.currentReciter,
      currentSurah: this.currentSurah,
      currentAyah: this.currentAyah,
      isAyahPlayback: this.isAyahPlayback,
      isPlaying: this.isPlaying,
      isLoading: this.isLoading,
      isOfflineSource: this.isOfflineSource,
      offlineSourceKind: this.offlineSourceKind,
      position: this.position,
      duration: this.duration,
      playbackRate: this.playbackRate,
      repeatTarget: this.repeatTarget,
      repeatRemaining: this.repeatRemaining,
      showPlayer: this.showPlayer,
      error: this.error,
    };
  }

  private revokeObjectUrl() {
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = null;
    }
  }

  changeReciter(reciter: Reciter) {
    this.currentReciter = reciter;
    storageService.saveLastReciterId(reciter.id);
    this.notify();
  }

  setPlaybackRate(rate: number) {
    const safe = Math.max(0.75, Math.min(1.75, rate));
    this.playbackRate = safe;
    this.audio.playbackRate = safe;
    this.notify();
  }

  /**
   * Plays a single ayah with offline-first priority:
   * 1. Exact millisecond slice from the downloaded full-surah MP3 (when QDC timings exist)
   * 2. Locally cached individual ayah MP3 blob (downloaded or auto-cached on previous listen)
   * 3. Online EveryAyah stream (with best-effort background caching for offline replay)
   */
  async playAyah(surah: number, ayah: number, repeatCount = 1): Promise<void> {
    this.clearSliceBounds();
    this.revokeObjectUrl();

    this.currentSurah = surah;
    this.currentAyah = ayah;
    this.isAyahPlayback = true;
    this.showPlayer = true;
    this.isLoading = true;
    this.isOfflineSource = false;
    this.offlineSourceKind = null;
    this.error = null;
    this.position = 0;
    this.duration = 0;
    this.repeatTarget = Math.max(1, Math.min(10, repeatCount));
    this.repeatRemaining = this.repeatTarget - 1;
    this.notify();

    const reciter = this.currentReciter;

    // Priority 1: Full-surah local download with verified QDC ayah timestamps
    const [surahBlobUrl, timings] = await Promise.all([
      downloadService.getSurahBlobUrl(reciter.id, surah),
      downloadService.getAyahTimings(reciter.id, surah),
    ]);
    const slice = findAyahSlice(timings, ayah);

    if (surahBlobUrl && slice) {
      this.currentObjectUrl = surahBlobUrl;
      this.sliceStartMs = slice.fromMs;
      this.sliceEndMs = slice.toMs;
      this.duration = Math.max(0, (slice.toMs - slice.fromMs) / 1000);
      this.isOfflineSource = true;
      this.offlineSourceKind = 'surah-slice';
      this.audio.src = surahBlobUrl;
      this.audio.playbackRate = this.playbackRate;

      await new Promise<void>((resolve) => {
        const onReady = () => {
          this.audio.removeEventListener('loadedmetadata', onReady);
          this.audio.removeEventListener('error', onReady);
          resolve();
        };
        if (this.audio.readyState >= 1) resolve();
        else {
          this.audio.addEventListener('loadedmetadata', onReady, { once: true });
          this.audio.addEventListener('error', onReady, { once: true });
        }
      });

      try {
        this.audio.currentTime = slice.fromMs / 1000;
        this.startSliceMonitor();
        await this.audio.play();
        this.notify();
        return;
      } catch {
        this.clearSliceBounds();
        this.revokeObjectUrl();
      }
    } else if (surahBlobUrl) {
      // No exact timings for this surah blob; revoke unused object URL
      URL.revokeObjectURL(surahBlobUrl);
    }

    // Priority 2: Individual cached ayah MP3 clip in IndexedDB
    const ayahBlobUrl = await downloadService.getAyahBlobUrl(reciter.id, surah, ayah);
    if (ayahBlobUrl) {
      this.currentObjectUrl = ayahBlobUrl;
      this.isOfflineSource = true;
      this.offlineSourceKind = 'ayah-clip';
      this.audio.src = ayahBlobUrl;
      this.audio.playbackRate = this.playbackRate;
      this.notify();
      try {
        await this.audio.play();
        return;
      } catch {
        this.revokeObjectUrl();
        this.isOfflineSource = false;
        this.offlineSourceKind = null;
      }
    }

    // Priority 3: Stream online from EveryAyah using the exact same unified reciter
    const url = getAyahAudioUrl(reciter, surah, ayah);
    this.isOfflineSource = false;
    this.offlineSourceKind = null;
    this.audio.src = url;
    this.audio.playbackRate = this.playbackRate;
    this.notify();
    try {
      await this.audio.play();
      // Best-effort silent cache of this ayah for future offline replay
      void this.cacheAyahInBackground(reciter.id, surah, ayah, url);
    } catch {
      this.isLoading = false;
      this.error =
        'تعذر تشغيل الآية. إذا كنت غير متصل بالإنترنت فقم بتحميل السورة أو مقاطع آياتها مسبقاً.';
      this.notify();
      throw new Error(this.error);
    }
  }

  private async cacheAyahInBackground(
    reciterId: string,
    surah: number,
    ayah: number,
    url: string
  ): Promise<void> {
    try {
      const key = getAyahBlobKey(reciterId, surah, ayah);
      const exists = await idbGet<Blob>(STORES.AUDIO_BLOBS, key);
      if (exists) return;
      const res = await fetch(url);
      if (!res.ok) return;
      const blob = await res.blob();
      await idbSet(STORES.AUDIO_BLOBS, key, blob);
    } catch {
      // Non-fatal background caching failure
    }
  }

  async playSurah(surahNumber: number, isPlaylist = false): Promise<void> {
    if (!isPlaylist) {
      this.playlist = [];
      this.currentIndex = -1;
    }
    this.clearSliceBounds();
    this.revokeObjectUrl();
    this.isAyahPlayback = false;
    this.currentSurah = surahNumber;
    this.currentAyah = null;
    this.showPlayer = true;
    this.isLoading = true;
    this.isOfflineSource = false;
    this.offlineSourceKind = null;
    this.error = null;
    this.position = 0;
    this.duration = 0;
    this.notify();

    const localBlobUrl = await downloadService.getSurahBlobUrl(
      this.currentReciter.id,
      surahNumber
    );
    if (localBlobUrl) {
      this.currentObjectUrl = localBlobUrl;
      this.isOfflineSource = true;
      this.offlineSourceKind = 'surah-full';
      this.audio.src = localBlobUrl;
    } else {
      this.audio.src = getSurahAudioUrl(this.currentReciter, surahNumber);
    }
    this.audio.playbackRate = this.playbackRate;

    try {
      await this.audio.play();
    } catch {
      this.isLoading = false;
      this.error = 'تعذر تشغيل الملف الصوتي. تحقق من الاتصال بالإنترنت.';
      this.notify();
      throw new Error(this.error);
    }
  }

  async playDownloadedPlaylist(reciter: Reciter, surahIds: number[], initialIndex: number) {
    this.playlist = [...surahIds];
    this.currentIndex = initialIndex;
    this.changeReciter(reciter);
    await this.playSurah(this.playlist[this.currentIndex], true);
  }

  async playNext() {
    if (this.isAyahPlayback && this.currentSurah !== null && this.currentAyah !== null) {
      const surahMeta = getSurahById(this.currentSurah);
      if (this.currentAyah < surahMeta.verseCount) {
        await this.playAyah(this.currentSurah, this.currentAyah + 1, this.repeatTarget);
      } else {
        const nextSurah = this.currentSurah >= 114 ? 1 : this.currentSurah + 1;
        await this.playAyah(nextSurah, 1, this.repeatTarget);
      }
      return;
    }
    if (this.playlist.length > 0) {
      this.currentIndex = (this.currentIndex + 1) % this.playlist.length;
      await this.playSurah(this.playlist[this.currentIndex], true);
    } else if (this.currentSurah !== null) {
      const nextId = this.currentSurah >= 114 ? 1 : this.currentSurah + 1;
      await this.playSurah(nextId);
    }
  }

  async playPrevious() {
    if (this.isAyahPlayback && this.currentSurah !== null && this.currentAyah !== null) {
      if (this.currentAyah > 1) {
        await this.playAyah(this.currentSurah, this.currentAyah - 1, this.repeatTarget);
      } else {
        const prevSurah = this.currentSurah <= 1 ? 114 : this.currentSurah - 1;
        const prevMeta = getSurahById(prevSurah);
        await this.playAyah(prevSurah, prevMeta.verseCount, this.repeatTarget);
      }
      return;
    }
    if (this.playlist.length > 0) {
      this.currentIndex = (this.currentIndex - 1 + this.playlist.length) % this.playlist.length;
      await this.playSurah(this.playlist[this.currentIndex], true);
    } else if (this.currentSurah !== null) {
      const prevId = this.currentSurah <= 1 ? 114 : this.currentSurah - 1;
      await this.playSurah(prevId);
    }
  }

  pause() {
    this.clearSliceMonitor();
    this.audio.pause();
  }

  async resume() {
    try {
      if (this.sliceEndMs !== null && this.sliceStartMs !== null) {
        if (isAtSliceEnd(this.audio.currentTime, this.sliceEndMs)) {
          this.audio.currentTime = this.sliceStartMs / 1000;
        }
        this.startSliceMonitor();
      }
      await this.audio.play();
    } catch {
      // ignore
    }
  }

  seek(seconds: number) {
    if (!Number.isFinite(seconds)) return;
    if (this.sliceStartMs !== null && this.sliceEndMs !== null) {
      const base = this.sliceStartMs / 1000;
      const maxOffset = Math.max(0, (this.sliceEndMs - this.sliceStartMs) / 1000);
      this.audio.currentTime = base + Math.max(0, Math.min(seconds, maxOffset));
    } else {
      this.audio.currentTime = Math.max(0, Math.min(seconds, this.duration || seconds));
    }
  }

  stop() {
    this.clearSliceBounds();
    this.audio.pause();
    this.audio.currentTime = 0;
    this.revokeObjectUrl();
    this.currentSurah = null;
    this.currentAyah = null;
    this.isAyahPlayback = false;
    this.isOfflineSource = false;
    this.offlineSourceKind = null;
    this.showPlayer = false;
    this.isPlaying = false;
    this.isLoading = false;
    this.position = 0;
    this.duration = 0;
    this.notify();
  }
}

export const audioService = new AudioService();
