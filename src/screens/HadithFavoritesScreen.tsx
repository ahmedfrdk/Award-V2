import React, { useState } from 'react';
import { Copy, Heart, Share2, Trash2 } from 'lucide-react';
import { AppBar } from '../components/AppBar';
import { favoriteHadithStorage } from '../services/hadithService';
import { FavoriteHadith } from '../types/models';
import { useToast } from '../context/ToastContext';

interface HadithFavoritesScreenProps {
  onBack: () => void;
}

export const HadithFavoritesScreen: React.FC<HadithFavoritesScreenProps> = ({ onBack }) => {
  const { showToast } = useToast();
  const [favorites, setFavorites] = useState<FavoriteHadith[]>(() =>
    [...favoriteHadithStorage.getFavorites()].reverse()
  );

  const handleDelete = (item: FavoriteHadith) => {
    favoriteHadithStorage.toggleFavorite(item);
    setFavorites([...favoriteHadithStorage.getFavorites()].reverse());
    showToast('تم الحذف من المفضلة');
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast('تم نسخ النص');
    } catch {
      showToast('تعذر النسخ', true);
    }
  };

  const handleShare = async (text: string) => {
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch {
        // fallback copy
      }
    }
    handleCopy(text);
  };

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] pb-24 lg:pb-14">
      <AppBar title="الأحاديث المفضلة" onBack={onBack} />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-5">
        {favorites.length === 0 ? (
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] py-16 text-center space-y-3">
            <Heart className="w-10 h-10 mx-auto text-[var(--ink-muted)] opacity-50" />
            <p className="text-sm text-[var(--ink-muted)]">لا توجد أحاديث مفضلة بعد</p>
          </div>
        ) : (
          <div className="space-y-4">
            {favorites.map((item, idx) => (
              <article
                key={`${item.number ?? idx}_${idx}`}
                className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-3.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs border-b border-[var(--line)] pb-3">
                  <span className="font-bold text-[var(--primary)] truncate">{item.source}</span>
                  {item.number !== undefined && (
                    <span className="font-bold text-[var(--brass)] tabular-nums shrink-0">
                      #{item.number}
                    </span>
                  )}
                </div>
                <p className="font-amiri text-[21px] leading-[1.95] text-justify select-text">
                  {item.text}
                </p>
                <div className="flex items-center justify-end gap-1 pt-2 border-t border-[var(--line)]">
                  <button
                    type="button"
                    onClick={() => handleCopy(item.text)}
                    aria-label="نسخ"
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShare(item.text)}
                    aria-label="مشاركة"
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    aria-label="حذف"
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:text-red-500 hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
