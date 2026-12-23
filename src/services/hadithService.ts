import {
  BookMeta,
  FavoriteHadith,
  Hadith,
  HadithBook,
  HadithChapter,
} from '../types/models';
import { normalizeArabic } from '../utils/arabic';
import { idbDelete, idbGet, idbSet, STORES, storageService } from './storageService';

export const HADITH_BOOKS: BookMeta[] = [
  {
    id: 'bukhari',
    title: 'صحيح البخاري',
    filename: 'bukhari.json',
    downloadUrl:
      'https://raw.githubusercontent.com/AhmedBaset/hadith-json/refs/heads/main/db/by_book/the_9_books/bukhari.json',
    isAsset: false,
  },
  {
    id: 'muslim',
    title: 'صحيح مسلم',
    filename: 'muslim.json',
    downloadUrl:
      'https://raw.githubusercontent.com/AhmedBaset/hadith-json/refs/heads/main/db/by_book/the_9_books/muslim.json',
    isAsset: false,
  },
  {
    id: 'abudawud',
    title: 'سنن أبي داود',
    filename: 'abudawud.json',
    downloadUrl:
      'https://raw.githubusercontent.com/AhmedBaset/hadith-json/refs/heads/main/db/by_book/the_9_books/abudawud.json',
    isAsset: false,
  },
  {
    id: 'ahmed',
    title: 'مسند أحمد',
    filename: 'ahmed.json',
    downloadUrl:
      'https://raw.githubusercontent.com/AhmedBaset/hadith-json/refs/heads/main/db/by_book/the_9_books/ahmed.json',
    isAsset: false,
  },
  {
    id: 'darimi',
    title: 'سنن الدارمي',
    filename: 'darimi.json',
    downloadUrl:
      'https://raw.githubusercontent.com/AhmedBaset/hadith-json/refs/heads/main/db/by_book/the_9_books/darimi.json',
    isAsset: false,
  },
  {
    id: 'ibnmajah',
    title: 'سنن ابن ماجه',
    filename: 'ibnmajah.json',
    downloadUrl:
      'https://raw.githubusercontent.com/AhmedBaset/hadith-json/refs/heads/main/db/by_book/the_9_books/ibnmajah.json',
    isAsset: false,
  },
  {
    id: 'malik',
    title: 'موطأ مالك',
    filename: 'malik.json',
    downloadUrl:
      'https://raw.githubusercontent.com/AhmedBaset/hadith-json/refs/heads/main/db/by_book/the_9_books/malik.json',
    isAsset: false,
  },
  {
    id: 'nasai',
    title: 'سنن النسائي',
    filename: 'nasai.json',
    downloadUrl:
      'https://raw.githubusercontent.com/AhmedBaset/hadith-json/refs/heads/main/db/by_book/the_9_books/nasai.json',
    isAsset: false,
  },
  {
    id: 'tirmidhi',
    title: 'جامع الترمذي',
    filename: 'tirmidhi.json',
    downloadUrl:
      'https://raw.githubusercontent.com/AhmedBaset/hadith-json/refs/heads/main/db/by_book/the_9_books/tirmidhi.json',
    isAsset: false,
  },
  {
    id: 'nawawi40',
    title: 'الأربعون النووية',
    filename: 'nawawi40.json',
    downloadUrl:
      'https://raw.githubusercontent.com/AhmedBaset/hadith-json/refs/heads/main/db/by_book/forties/nawawi40.json',
    isAsset: false,
  },
];

interface RawHadithJson {
  metadata?: { arabic?: { title?: string } };
  chapters?: Array<{ id: number; arabic: string }>;
  hadiths?: Array<{
    id?: number;
    idInBook?: number;
    chapterId?: number;
    bookId?: number;
    arabic: string;
  }>;
}

export function parseHadithBook(jsonString: string, bookId: number, fallbackTitle = 'كتاب'): HadithBook {
  const rootMap = JSON.parse(jsonString) as RawHadithJson;
  const bookTitle = rootMap.metadata?.arabic?.title ?? fallbackTitle;

  const chapterMap = new Map<number, HadithChapter>();
  if (rootMap.chapters) {
    for (const ch of rootMap.chapters) {
      chapterMap.set(ch.id, {
        id: ch.id ?? 0,
        title: ch.arabic,
        hadiths: [],
      });
    }
  }

  if (rootMap.hadiths) {
    for (const h of rootMap.hadiths) {
      const hadith: Hadith = {
        id: h.id ?? 0,
        number: h.idInBook ?? h.id ?? 0,
        chapterId: h.chapterId ?? 0,
        bookId: h.bookId ?? 0,
        text: h.arabic,
        narrator: null,
      };
      let chapter = chapterMap.get(hadith.chapterId);
      if (!chapter) {
        chapter = { id: hadith.chapterId, title: 'أحاديث الكتاب', hadiths: [] };
        chapterMap.set(hadith.chapterId, chapter);
      }
      chapter.hadiths.push(hadith);
    }
  }

  const sortedChapters = Array.from(chapterMap.values()).sort((a, b) => a.id - b.id);
  return { id: bookId, title: bookTitle, chapters: sortedChapters };
}

export const hadithDownloadManager = {
  books: HADITH_BOOKS,

  async isBookAvailable(book: BookMeta): Promise<boolean> {
    const content = await idbGet<string>(STORES.HADITH_BOOKS, book.id);
    return Boolean(content);
  },

  async getActiveBooks(): Promise<BookMeta[]> {
    const active: BookMeta[] = [];
    for (const book of HADITH_BOOKS) {
      if (await this.isBookAvailable(book)) {
        active.push(book);
      }
    }
    return active;
  },

  async getBookContent(book: BookMeta): Promise<string> {
    const content = await idbGet<string>(STORES.HADITH_BOOKS, book.id);
    if (!content) {
      throw new Error('الكتاب غير محمل. يرجى تحميله أولاً.');
    }
    return content;
  },

  async deleteBook(bookId: string): Promise<void> {
    await idbDelete(STORES.HADITH_BOOKS, bookId);
  },

  async getFileSize(url: string): Promise<string> {
    try {
      const res = await fetch(url, { method: 'HEAD' });
      const len = res.headers.get('content-length');
      if (len) {
        const bytes = parseInt(len, 10);
        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
      }
      return '';
    } catch {
      return '';
    }
  },

  async downloadBookWithProgress(
    book: BookMeta,
    onProgress: (progress: number) => void
  ): Promise<void> {
    const res = await fetch(book.downloadUrl);
    if (!res.ok) {
      throw new Error(`فشل التحميل: الخادم لا يستجيب (كود ${res.status})`);
    }
    const contentLength = parseInt(res.headers.get('content-length') || '0', 10);
    if (!res.body) {
      const text = await res.text();
      await idbSet(STORES.HADITH_BOOKS, book.id, text);
      onProgress(1);
      return;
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
        onProgress(received / contentLength);
      }
    }

    const blob = new Blob(chunks as BlobPart[], { type: 'application/json' });
    const text = await blob.text();
    await idbSet(STORES.HADITH_BOOKS, book.id, text);
    onProgress(1);
  },

  async searchDownloadedBooks(
    query: string
  ): Promise<Array<{ hadith: Hadith; bookTitle: string; chapterTitle: string }>> {
    const q = normalizeArabic(query);
    if (!q) return [];
    const results: Array<{ hadith: Hadith; bookTitle: string; chapterTitle: string }> = [];
    const active = await this.getActiveBooks();

    for (const meta of active) {
      try {
        const raw = await this.getBookContent(meta);
        const book = parseHadithBook(raw, meta.id === 'bukhari' ? 1 : 2, meta.title);
        for (const ch of book.chapters) {
          for (const h of ch.hadiths) {
            if (normalizeArabic(h.text).includes(q)) {
              results.push({ hadith: h, bookTitle: book.title, chapterTitle: ch.title });
              if (results.length >= 100) return results;
            }
          }
        }
      } catch {
        // skip corrupted entry
      }
    }
    return results;
  },
};

export const favoriteHadithStorage = {
  getFavorites(): FavoriteHadith[] {
    try {
      const raw = localStorage.getItem(storageService.keys.FAVORITE_HADITHS);
      if (!raw) return [];
      return JSON.parse(raw) as FavoriteHadith[];
    } catch {
      return [];
    }
  },

  isFavorite(text: string): boolean {
    return this.getFavorites().some((item) => item.text === text);
  },

  toggleFavorite(item: FavoriteHadith): boolean {
    const list = this.getFavorites();
    const index = list.findIndex((i) => i.text === item.text);
    let added = false;
    if (index >= 0) {
      list.splice(index, 1);
    } else {
      list.push(item);
      added = true;
    }
    localStorage.setItem(storageService.keys.FAVORITE_HADITHS, JSON.stringify(list));
    return added;
  },
};
