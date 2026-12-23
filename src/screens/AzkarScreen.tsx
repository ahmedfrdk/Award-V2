import React, { useEffect, useState } from 'react';
import {
  BedDouble,
  Car,
  Check,
  ChevronLeft,
  Disc3,
  Droplets,
  HandHeart,
  Heart,
  Home,
  Landmark,
  Loader2,
  MinusCircle,
  MoonStar,
  Plus,
  PlusCircle,
  Star,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { AppBar } from '../components/AppBar';
import { Modal } from '../components/Modal';
import { azkarService } from '../services/azkarService';
import { AppRoute, AzkarCategory, AzkarItem } from '../types/models';
import { useToast } from '../context/ToastContext';
import { detectAzkarPeriod } from '../utils/quranLogic';

interface AzkarScreenProps {
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}

function getCategoryIcon(title: string): React.ReactNode {
  if (title === 'مسبحة') return <Disc3 className="w-5 h-5" />;
  if (title.includes('الصباح')) return <Sun className="w-5 h-5" />;
  if (title.includes('المساء')) return <MoonStar className="w-5 h-5" />;
  if (title.includes('نوم') || title.includes('الاستيقاظ')) return <BedDouble className="w-5 h-5" />;
  if (title.includes('مسجد')) return <Landmark className="w-5 h-5" />;
  if (title.includes('وضوء')) return <Droplets className="w-5 h-5" />;
  if (title.includes('المنزل')) return <Home className="w-5 h-5" />;
  if (title.includes('سفر')) return <Car className="w-5 h-5" />;
  if (title.includes('الهم') || title.includes('كرب') || title.includes('حزن'))
    return <Heart className="w-5 h-5" />;
  if (title.includes('صلاة') || title.includes('الاستخارة'))
    return <HandHeart className="w-5 h-5" />;
  return <Star className="w-5 h-5" />;
}

export const AzkarScreen: React.FC<AzkarScreenProps> = ({ onBack, onNavigate }) => {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<AzkarCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [showAddSheet, setShowAddSheet] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newItems, setNewItems] = useState<AzkarItem[]>([]);
  const [currentText, setCurrentText] = useState('');
  const [currentCount, setCurrentCount] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const period = detectAzkarPeriod(new Date().getHours());

  const loadData = async () => {
    setIsLoading(true);
    const staticData = await azkarService.getAzkarCategories();
    const customData = azkarService.getCustomAzkar();
    setCategories([...staticData, ...customData]);
    setIsLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddItem = () => {
    const trimmed = currentText.trim();
    if (!trimmed) return;
    setNewItems((prev) => [
      ...prev,
      {
        text: trimmed,
        count: currentCount === 0 ? 1 : currentCount,
        hideCounter: currentCount === 0,
        fadl: '',
      },
    ]);
    setCurrentText('');
    setCurrentCount(1);
  };

  const handleSaveCategory = () => {
    if (!newTitle.trim() || newItems.length === 0) return;
    azkarService.saveCustomCategory({ category: newTitle.trim(), array: newItems });
    setShowAddSheet(false);
    setNewTitle('');
    setNewItems([]);
    setCurrentText('');
    setCurrentCount(1);
    showToast('تمت إضافة المجموعة بنجاح');
    loadData();
  };

  const handleDeleteCategory = () => {
    if (!deleteTarget) return;
    azkarService.removeCustomCategory(deleteTarget);
    setDeleteTarget(null);
    showToast('تم الحذف');
    loadData();
  };

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] pb-28 lg:pb-16">
      <div className="lg:hidden">
        <AppBar title="الأذكار" onBack={onBack} />
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="hidden lg:block font-amiri font-bold text-4xl">الأذكار وحصن المسلم</h1>
            <p className="text-sm text-[var(--ink-muted)] mt-1">
              الأنسب الآن: {period.title} · {period.subtitle}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'tasbeeh' })}
              className="h-10 px-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-sm font-medium hover:bg-[var(--surface-muted)] cursor-pointer whitespace-nowrap"
            >
              المسبحة الرقمية
            </button>
            <button
              type="button"
              onClick={() => setShowAddSheet(true)}
              className="h-10 px-4 rounded-xl bg-[var(--primary)] text-white dark:text-[#0B1210] text-sm font-bold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>ذكر مخصص</span>
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-24">
            <Loader2 className="w-7 h-7 animate-spin text-[var(--primary)]" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {categories.map((cat, idx) => {
              const isSuggested =
                (period.key === 'sabah' && cat.category.includes('الصباح')) ||
                (period.key === 'massa' && cat.category.includes('المساء')) ||
                (period.key === 'sleep' && cat.category.includes('النوم'));

              return (
                <div
                  key={`${cat.category}_${idx}`}
                  onClick={() => {
                    if (cat.isTasbeeh || cat.category === 'مسبحة') {
                      onNavigate({ name: 'tasbeeh' });
                    } else {
                      onNavigate({
                        name: 'azkar-detail',
                        title: cat.category,
                        azkarList: cat.array,
                      });
                    }
                  }}
                  className={`rounded-xl border p-5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isSuggested
                      ? 'border-[var(--brass)]/50 bg-[var(--brass-soft)]/60'
                      : 'border-[var(--line)] bg-[var(--surface)] hover:border-[var(--primary)]/45'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center shrink-0">
                      {getCategoryIcon(cat.category)}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-base truncate">{cat.category}</div>
                      <div className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums">
                        {cat.isTasbeeh
                          ? 'عداد تسبيح رقمي'
                          : `${cat.array.length} ${cat.array.length === 1 ? 'دعاء' : 'أذكار'}`}
                        {isSuggested ? ' · موصى بها الآن' : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {cat.isCustom && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget(cat.category);
                        }}
                        aria-label={`حذف ${cat.category}`}
                        className="p-2 rounded-full text-[var(--ink-muted)] hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                    <ChevronLeft className="w-4 h-4 text-[var(--ink-muted)]" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Add Custom Category Sheet */}
      <Modal
        open={showAddSheet}
        onClose={() => setShowAddSheet(false)}
        alignBottom
        maxWidthClass="max-w-lg"
      >
        <div className="flex flex-col max-h-[85vh]">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--line)]">
            <h3 className="font-bold text-base">مجموعة أذكار جديدة</h3>
            <button
              type="button"
              onClick={() => setShowAddSheet(false)}
              className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 overflow-y-auto space-y-4">
            <div>
              <label className="block font-bold text-xs text-[var(--ink-muted)] mb-1.5">
                عنوان المجموعة
              </label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="مثال: أدعية قرآنية"
                className="w-full h-11 px-4 rounded-xl border border-[var(--line)] bg-[var(--canvas)] text-sm focus:outline-none focus:border-[var(--primary)]"
              />
            </div>

            <div className="p-3.5 bg-[var(--canvas)] rounded-xl border border-[var(--line)] space-y-3">
              <textarea
                value={currentText}
                onChange={(e) => setCurrentText(e.target.value)}
                rows={2}
                placeholder="اكتب نص الذكر هنا..."
                className="w-full bg-transparent text-sm focus:outline-none resize-none"
              />
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-[var(--ink-muted)]">التكرار:</span>
                <button
                  type="button"
                  onClick={() => setCurrentCount((c) => Math.max(0, c - 1))}
                  className="text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  <MinusCircle className="w-5 h-5" />
                </button>
                <span className="font-bold text-xs min-w-[60px] text-center tabular-nums">
                  {currentCount === 0 ? 'قراءة فقط' : currentCount}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentCount((c) => c + 1)}
                  className="text-[var(--primary)] cursor-pointer"
                >
                  <PlusCircle className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={handleAddItem}
                  className="mr-auto h-8 px-3 rounded-lg border border-[var(--primary)] text-[var(--primary)] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  إضافة
                </button>
              </div>
            </div>

            {newItems.length > 0 && (
              <div className="space-y-2">
                {newItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-[var(--canvas)] border border-[var(--line)]"
                  >
                    <span className="text-xs font-bold tabular-nums text-[var(--primary)] w-6 text-center">
                      {idx + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm truncate">{item.text}</div>
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        {item.hideCounter ? 'قراءة فقط' : `العدد: ${item.count}`}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNewItems((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1.5 text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              disabled={!newTitle.trim() || newItems.length === 0}
              onClick={handleSaveCategory}
              className="w-full h-11 rounded-xl bg-[var(--primary)] text-white dark:text-[#0B1210] font-bold text-sm disabled:opacity-40 cursor-pointer"
            >
              {newItems.length === 0 ? 'أضف ذكراً واحداً على الأقل' : `حفظ المجموعة (${newItems.length})`}
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={deleteTarget !== null} onClose={() => setDeleteTarget(null)} maxWidthClass="max-w-sm">
        <div className="p-6 space-y-4">
          <h3 className="font-bold text-lg">حذف المجموعة</h3>
          <p className="text-sm text-[var(--ink-muted)]">
            هل أنت متأكد من حذف &quot;{deleteTarget}&quot;؟
          </p>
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
              onClick={handleDeleteCategory}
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
