import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  Heart,
  Loader2,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { AppBar } from '../components/AppBar';
import { Modal } from '../components/Modal';
import { hadithDownloadManager, parseHadithBook } from '../services/hadithService';
import { AppRoute, BookMeta, Hadith } from '../types/models';
import { useToast } from '../context/ToastContext';

interface HadithLibraryScreenProps {
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}

export const HadithLibraryScreen: React.FC<HadithLibraryScreenProps> = ({
  onBack,
  onNavigate,
}) => {
  const { showToast, showNoInternetToast } = useToast();
  const [books, setBooks] = useState<BookMeta[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isOpening, setIsOpening] = useState(false);

  const [showDownloadSheet, setShowDownloadSheet] = useState(false);
  const [availableIds, setAvailableIds] = useState<Set<string>>(new Set());
  const [downloadProgress, setDownloadProgress] = useState<Record<string, number>>({});
  const [fileSizes, setFileSizes] = useState<Record<string, string>>({});

  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<
    Array<{ hadith: Hadith; bookTitle: string; chapterTitle: string }>
  >([]);
  const [isSearching, setIsSearching] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<BookMeta | null>(null);

  const refreshBooks = async () => {
    setIsLoading(true);
    const active = await hadithDownloadManager.getActiveBooks();
    setBooks(active);
    setAvailableIds(new Set(active.map((b) => b.id)));
    setIsLoading(false);
  };

  useEffect(() => {
    refreshBooks();
  }, []);

  useEffect(() => {
    if (!showDownloadSheet) return;
    hadithDownloadManager.books.forEach(async (book) => {
      if (!fileSizes[book.id] && book.downloadUrl) {
        const size = await hadithDownloadManager.getFileSize(book.downloadUrl);
        if (size) {
          setFileSizes((prev) => ({ ...prev, [book.id]: size }));
        }
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showDownloadSheet]);

  useEffect(() => {
    if (!showSearch || searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      const res = await hadithDownloadManager.searchDownloadedBooks(searchQuery);
      setSearchResults(res);
      setIsSearching(false);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchQuery, showSearch]);

  const handleOpenBook = async (meta: BookMeta) => {
    setIsOpening(true);
    try {
      const jsonString = await hadithDownloadManager.getBookContent(meta);
      const bookId = meta.id === 'bukhari' ? 1 : meta.id === 'muslim' ? 2 : 3;
      const hadithBook = parseHadithBook(jsonString, bookId, meta.title);
      onNavigate({ name: 'hadith-chapters', book: hadithBook, bookId: meta.id });
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'خطأ في فتح الكتاب', true);
    } finally {
      setIsOpening(false);
    }
  };

  const handleDownloadBook = async (book: BookMeta) => {
    setDownloadProgress((p) => ({ ...p, [book.id]: 0.01 }));
    try {
      await hadithDownloadManager.downloadBookWithProgress(book, (prog) => {
        setDownloadProgress((p) => ({ ...p, [book.id]: prog }));
      });
      showToast(`تم تحميل ${book.title} بنجاح`);
      await refreshBooks();
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
        showNoInternetToast();
      } else {
        showToast(msg || 'فشل التحميل', true);
      }
    } finally {
      setDownloadProgress((p) => {
        const next = { ...p };
        delete next[book.id];
        return next;
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await hadithDownloadManager.deleteBook(deleteTarget.id);
    setDeleteTarget(null);
    showToast('تم حذف الكتاب');
    await refreshBooks();
  };

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] pb-28 lg:pb-16">
      <div className="lg:hidden">
        <AppBar title="المكتبة الحديثية" onBack={onBack} />
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="hidden lg:block font-amiri font-bold text-4xl">المكتبة الحديثية</h1>
            <p className="text-sm text-[var(--ink-muted)] mt-1">
              دواوين السنة النبوية مع التحميل المحلي والبحث داخل النصوص المحملة.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'hadith-favorites' })}
              className="h-10 px-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-sm font-medium inline-flex items-center gap-1.5 hover:bg-[var(--surface-muted)] cursor-pointer whitespace-nowrap"
            >
              <Heart className="w-4 h-4 text-[var(--brass)]" />
              <span>المفضلة</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSearch(true)}
              className="h-10 px-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-sm font-medium inline-flex items-center gap-1.5 hover:bg-[var(--surface-muted)] cursor-pointer whitespace-nowrap"
            >
              <Search className="w-4 h-4" />
              <span>بحث</span>
            </button>
            <button
              type="button"
              onClick={() => setShowDownloadSheet(true)}
              className="h-10 px-4 rounded-xl bg-[var(--primary)] text-white dark:text-[#0B1210] text-sm font-bold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>تحميل كتب</span>
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-24">
            <Loader2 className="w-7 h-7 animate-spin text-[var(--primary)]" />
          </div>
        ) : books.length === 0 ? (
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] py-16 px-6 text-center space-y-4">
            <BookOpen className="w-12 h-12 mx-auto text-[var(--ink-muted)] opacity-60" />
            <div className="space-y-1">
              <p className="font-bold text-base">المكتبة المحلية فارغة</p>
              <p className="text-sm text-[var(--ink-muted)]">
                اختر كتاباً من كتب السنة لتحميله وتصفحه والبحث فيه بدون إنترنت.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowDownloadSheet(true)}
              className="h-10 px-5 rounded-xl bg-[var(--primary)] text-white dark:text-[#0B1210] text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>استعراض الكتب المتاحة</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {books.map((book) => (
              <div
                key={book.id}
                onClick={() => handleOpenBook(book)}
                className="group rounded-2xl border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--primary)]/50 p-6 flex flex-col justify-between gap-6 transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteTarget(book);
                    }}
                    aria-label={`حذف ${book.title}`}
                    className="p-2 rounded-full text-[var(--ink-muted)] hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div>
                  <h2 className="font-amiri font-bold text-2xl text-[var(--ink)]">{book.title}</h2>
                  <p className="text-xs text-[var(--ink-muted)] mt-1">متاح للقراءة بدون إنترنت</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {isOpening && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center">
          <div className="bg-[var(--surface)] border border-[var(--line)] rounded-2xl px-6 py-5 flex items-center gap-3 shadow-xl">
            <Loader2 className="w-5 h-5 animate-spin text-[var(--primary)]" />
            <span className="font-bold text-sm">جاري فتح الكتاب...</span>
          </div>
        </div>
      )}

      {/* Download Sheet */}
      <Modal
        open={showDownloadSheet}
        onClose={() => setShowDownloadSheet(false)}
        alignBottom
        maxWidthClass="max-w-lg"
      >
        <div className="flex flex-col max-h-[78vh]">
          <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between">
            <h3 className="font-bold text-base">تحميل كتب الحديث</h3>
            <button
              type="button"
              onClick={() => setShowDownloadSheet(false)}
              className="p-1 text-[var(--ink-muted)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="overflow-y-auto divide-y divide-[var(--line)]">
            {hadithDownloadManager.books.map((book) => {
              const isAvailable = availableIds.has(book.id);
              const progress = downloadProgress[book.id];
              const isDownloading = progress !== undefined;
              const sizeLabel = fileSizes[book.id] || '...';
              return (
                <div key={book.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-sm">{book.title}</div>
                    <div className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums">
                      {isAvailable ? 'تم التحميل' : `الحجم: ${sizeLabel}`}
                    </div>
                  </div>
                  {isAvailable ? (
                    <CheckCircle2 className="w-5 h-5 text-[var(--primary)] shrink-0" />
                  ) : isDownloading ? (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--primary)] tabular-nums">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{Math.round(progress * 100)}%</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleDownloadBook(book)}
                      aria-label={`تحميل ${book.title}`}
                      className="w-9 h-9 rounded-full bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center hover:opacity-90 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </Modal>

      {/* Delete Confirm */}
      <Modal open={deleteTarget !== null} onClose={() => setDeleteTarget(null)} maxWidthClass="max-w-sm">
        <div className="p-6 space-y-4">
          <h3 className="font-bold text-lg">حذف الكتاب</h3>
          <p className="text-sm text-[var(--ink-muted)]">هل أنت متأكد من حذف {deleteTarget?.title}؟</p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="h-9 px-4 rounded-lg text-sm text-[var(--ink-muted)] cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              className="h-9 px-4 rounded-lg text-sm font-bold text-red-600 hover:bg-red-500/10 cursor-pointer"
            >
              حذف
            </button>
          </div>
        </div>
      </Modal>

      {/* Global Search */}
      <Modal
        open={showSearch}
        onClose={() => {
          setShowSearch(false);
          setSearchQuery('');
        }}
        maxWidthClass="max-w-lg"
      >
        <div className="p-5 flex flex-col max-h-[82vh] space-y-4">
          <div className="flex items-center gap-2 border border-[var(--line)] rounded-xl px-3.5 h-11 bg-[var(--canvas)]">
            <Search className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث في الكتب المحملة..."
              autoFocus
              className="flex-1 bg-transparent text-sm focus:outline-none"
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery('')} className="cursor-pointer">
                <X className="w-4 h-4 text-[var(--ink-muted)]" />
              </button>
            )}
          </div>

          <div className="overflow-y-auto space-y-3">
            {isSearching ? (
              <div className="flex justify-center py-10">
                <Loader2 className="w-5 h-5 animate-spin text-[var(--primary)]" />
              </div>
            ) : books.length === 0 ? (
              <p className="text-center text-sm text-[var(--ink-muted)] py-8">
                قم بتحميل كتاب حديث أولاً لتتمكن من البحث فيه.
              </p>
            ) : searchQuery.trim().length >= 2 && searchResults.length === 0 ? (
              <p className="text-center text-sm text-[var(--ink-muted)] py-8">
                لا توجد نتائج مطابقة
              </p>
            ) : (
              searchResults.map((res, idx) => (
                <div key={idx} className="rounded-xl border border-[var(--line)] bg-[var(--canvas)] p-4">
                  <div className="flex items-center justify-between gap-2 mb-2 text-xs">
                    <span className="font-bold text-[var(--primary)]">
                      {res.bookTitle} · {res.chapterTitle}
                    </span>
                    <span className="tabular-nums text-[var(--brass)] font-bold">
                      #{res.hadith.number}
                    </span>
                  </div>
                  <p className="font-amiri text-lg leading-[1.9] text-justify">{res.hadith.text}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};
