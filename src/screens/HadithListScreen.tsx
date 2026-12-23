import React, { useState } from 'react';
import { Copy, Heart, Share2 } from 'lucide-react';
import { AppBar } from '../components/AppBar';
import { favoriteHadithStorage } from '../services/hadithService';
import { Hadith, HadithChapter } from '../types/models';
import { useToast } from '../context/ToastContext';

interface HadithListScreenProps {
  chapter: HadithChapter;
  bookTitle?: string;
  onBack: () => void;
}

export const HadithListScreen: React.FC<HadithListScreenProps> = ({
  chapter,
  bookTitle,
  onBack,
}) => {
  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] pb-24 lg:pb-14">
      <AppBar title={chapter.title} subtitle={bookTitle} onBack={onBack} />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 space-y-4">
        {chapter.hadiths.map((hadith) => (
          <HadithCard
            key={`${hadith.id}_${hadith.number}`}
            hadith={hadith}
            chapterTitle={chapter.title}
            bookTitle={bookTitle}
          />
        ))}
      </main>
    </div>
  );
};

const HadithCard: React.FC<{
  hadith: Hadith;
  chapterTitle: string;
  bookTitle?: string;
}> = ({ hadith, chapterTitle, bookTitle }) => {
  const { showToast } = useToast();
  const [isFavorite, setIsFavorite] = useState(() =>
    favoriteHadithStorage.isFavorite(hadith.text)
  );

  const source = bookTitle ? `${bookTitle} · ${chapterTitle}` : chapterTitle;

  const formatForShare = () =>
    `${hadith.narrator ? `${hadith.narrator}\n\n` : ''}${hadith.text}\n\n(رقم: ${hadith.number} - المصدر: ${source})`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatForShare());
      showToast('تم نسخ الحديث');
    } catch {
      showToast('تعذر النسخ', true);
    }
  };

  const handleShare = async () => {
    const text = formatForShare();
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch {
        // fallback copy
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast('تم نسخ الحديث للمشاركة');
    } catch {
      showToast('تعذر المشاركة', true);
    }
  };

  const handleToggleFavorite = () => {
    const added = favoriteHadithStorage.toggleFavorite({
      text: hadith.text,
      narrator: hadith.narrator,
      number: hadith.number,
      source,
    });
    setIsFavorite(added);
    showToast(added ? 'تمت الإضافة للمفضلة' : 'تم الحذف من المفضلة');
  };

  return (
    <article className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] pb-3 text-xs">
        <span className="font-bold text-[var(--primary)] truncate">
          {hadith.narrator || source}
        </span>
        <span className="font-bold text-[var(--brass)] tabular-nums shrink-0">
          #{hadith.number}
        </span>
      </div>

      <p className="font-amiri text-[21px] sm:text-[23px] leading-[2] text-justify select-text text-[var(--ink)]">
        {hadith.text}
      </p>

      <div className="flex items-center justify-end gap-1 pt-2 border-t border-[var(--line)]">
        <button
          type="button"
          onClick={handleCopy}
          aria-label="نسخ"
          className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] cursor-pointer"
        >
          <Copy className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleShare}
          aria-label="مشاركة"
          className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] cursor-pointer"
        >
          <Share2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleToggleFavorite}
          aria-label={isFavorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
          className={`w-9 h-9 rounded-full flex items-center justify-center hover:bg-[var(--surface-muted)] cursor-pointer ${
            isFavorite ? 'text-[var(--brass)]' : 'text-[var(--ink-muted)]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
      </div>
    </article>
  );
};
