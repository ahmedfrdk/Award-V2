import React, { useMemo, useState } from 'react';
import { ChevronLeft, Search, Trash2, X } from 'lucide-react';
import { AppBar } from '../components/AppBar';
import { Modal } from '../components/Modal';
import { hadithDownloadManager } from '../services/hadithService';
import { normalizeArabic } from '../utils/arabic';
import { AppRoute, HadithBook } from '../types/models';
import { useToast } from '../context/ToastContext';

interface HadithChaptersScreenProps {
  book: HadithBook;
  bookId: string;
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}

export const HadithChaptersScreen: React.FC<HadithChaptersScreenProps> = ({
  book,
  bookId,
  onBack,
  onNavigate,
}) => {
  const { showToast } = useToast();
  const [showSearch, setShowSearch] = useState(false);
  const [query, setQuery] = useState('');
  const [showDelete, setShowDelete] = useState(false);

  const searchResults = useMemo(() => {
    const q = normalizeArabic(query);
    if (!q || q.length < 2) return [];
    const matches: Array<{ chapterTitle: string; text: string; number: number }> = [];
    for (const ch of book.chapters) {
      for (const h of ch.hadiths) {
        if (normalizeArabic(h.text).includes(q)) {
          matches.push({ chapterTitle: ch.title, text: h.text, number: h.number });
          if (matches.length >= 60) return matches;
        }
      }
    }
    return matches;
  }, [book, query]);

  const handleDelete = async () => {
    await hadithDownloadManager.deleteBook(bookId);
    showToast('تم حذف الكتاب');
    setShowDelete(false);
    onBack();
  };

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] pb-24 lg:pb-14">
      <AppBar
        title={book.title}
        onBack={onBack}
        actions={
          <>
            <button
              type="button"
              onClick={() => setShowSearch(true)}
              aria-label="بحث في الكتاب"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowDelete(true)}
              aria-label="حذف الكتاب"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:text-red-500 hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </>
        }
      />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 space-y-2.5">
        {book.chapters.map((chapter, index) => (
          <button
            key={chapter.id}
            type="button"
            onClick={() =>
              onNavigate({ name: 'hadith-list', chapter, bookTitle: book.title })
            }
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--primary)]/45 p-4 flex items-center gap-4 text-right transition-colors cursor-pointer"
          >
            <span className="w-9 h-9 rounded-lg bg-[var(--canvas)] border border-[var(--line)] text-[var(--brass)] font-bold text-sm flex items-center justify-center shrink-0 tabular-nums">
              {index + 1}
            </span>
            <div className="flex-1 min-w-0">
              <div className="font-amiri font-bold text-xl leading-snug">{chapter.title}</div>
              <div className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums">
                {chapter.hadiths.length} حديث
              </div>
            </div>
            <ChevronLeft className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
          </button>
        ))}
      </main>

      <Modal
        open={showSearch}
        onClose={() => {
          setShowSearch(false);
          setQuery('');
        }}
        maxWidthClass="max-w-lg"
      >
        <div className="p-5 flex flex-col max-h-[82vh] space-y-4">
          <div className="flex items-center gap-2 border border-[var(--line)] rounded-xl px-3.5 h-11 bg-[var(--canvas)]">
            <Search className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`ابحث في ${book.title}...`}
              autoFocus
              className="flex-1 bg-transparent text-sm focus:outline-none"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} className="cursor-pointer">
                <X className="w-4 h-4 text-[var(--ink-muted)]" />
              </button>
            )}
          </div>
          <div className="overflow-y-auto space-y-3">
            {query.trim().length >= 2 && searchResults.length === 0 ? (
              <p className="text-center text-sm text-[var(--ink-muted)] py-8">
                لا توجد نتائج مطابقة
              </p>
            ) : (
              searchResults.map((res, idx) => (
                <div key={idx} className="rounded-xl border border-[var(--line)] bg-[var(--canvas)] p-4">
                  <div className="flex items-center justify-between gap-2 mb-2 text-xs">
                    <span className="font-bold text-[var(--primary)]">{res.chapterTitle}</span>
                    <span className="font-bold text-[var(--brass)] tabular-nums">#{res.number}</span>
                  </div>
                  <p className="font-amiri text-lg leading-[1.9] text-justify">{res.text}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </Modal>

      <Modal open={showDelete} onClose={() => setShowDelete(false)} maxWidthClass="max-w-sm">
        <div className="p-6 space-y-4">
          <h3 className="font-bold text-lg">حذف الكتاب</h3>
          <p className="text-sm text-[var(--ink-muted)]">هل أنت متأكد من حذف {book.title}؟</p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowDelete(false)}
              className="h-9 px-4 rounded-lg text-sm text-[var(--ink-muted)] cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="h-9 px-4 rounded-lg text-sm font-bold text-red-600 hover:bg-red-500/10 cursor-pointer"
            >
              حذف
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
