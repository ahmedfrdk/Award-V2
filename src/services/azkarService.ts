import { AzkarCategory, AzkarItem } from '../types/models';
import { storageService } from './storageService';

async function loadAzkarStandard(filename: string): Promise<AzkarCategory | null> {
  try {
    const res = await fetch(`/azkar_data/${encodeURIComponent(filename)}`);
    if (!res.ok) return null;
    const data = await res.json();
    const content = (data.content ?? []) as Array<{
      zekr: string;
      repeat: number;
      bless?: string;
    }>;
    return {
      category: data.title ?? 'أذكار',
      array: content.map((item) => ({
        text: item.zekr,
        count: item.repeat ?? 1,
        fadl: item.bless ?? '',
      })),
    };
  } catch {
    return null;
  }
}

async function loadAzkarItems(filename: string, fallbackTitle: string): Promise<AzkarCategory | null> {
  try {
    const res = await fetch(`/azkar_data/${encodeURIComponent(filename)}`);
    if (!res.ok) return null;
    const data = await res.json();
    const items = (data.items ?? []) as Array<{
      text: string;
      repeat: number;
      note?: string;
    }>;
    return {
      category: data.category ?? fallbackTitle,
      array: items.map((item) => ({
        text: item.text,
        count: item.repeat ?? 1,
        fadl: item.note ?? '',
      })),
    };
  } catch {
    return null;
  }
}

async function loadWorryAzkar(): Promise<AzkarCategory | null> {
  try {
    const res = await fetch('/azkar_data/dua_alkarb-hazan.json');
    if (!res.ok) return null;
    const data = await res.json();
    const items = (data.items ?? []) as Array<{
      content: string;
      note?: string;
    }>;
    return {
      category: data.name ?? 'دعاء الهم و الكرب',
      array: items.map((item) => ({
        text: item.content,
        count: 1,
        fadl: item.note ?? '',
        hideCounter: true,
      })),
    };
  } catch {
    return null;
  }
}

async function loadSingleDua(filename: string, fallbackTitle: string): Promise<AzkarCategory | null> {
  try {
    const res = await fetch(`/azkar_data/${encodeURIComponent(filename)}`);
    if (!res.ok) return null;
    const data = await res.json();
    return {
      category: data.name ?? fallbackTitle,
      array: [
        {
          text: data.content ?? '',
          count: 1,
          fadl: data.note ?? '',
          hideCounter: true,
        },
      ],
    };
  } catch {
    return null;
  }
}

export const azkarService = {
  async getAzkarCategories(): Promise<AzkarCategory[]> {
    const list: AzkarCategory[] = [];

    const sabah = await loadAzkarStandard('azkar_sabah.json');
    if (sabah) list.push(sabah);

    const massa = await loadAzkarStandard('azkar_massa.json');
    if (massa) list.push(massa);

    // Masbaha card injected right after Evening Azkar
    list.push({
      category: 'مسبحة',
      isTasbeeh: true,
      array: [],
    });

    const postPrayer = await loadAzkarItems('azkar_after-prayer.json', 'أذكار بعد الصلاة');
    if (postPrayer) list.push(postPrayer);

    const mosque = await loadAzkarItems('azkar_masjed.json', 'أذكار المسجد');
    if (mosque) list.push(mosque);

    const home = await loadAzkarItems('azkar_go&out-home.json', 'أذكار دخول وخروج المنزل');
    if (home) list.push(home);

    const sleep = await loadAzkarItems('azkar_before-sleep.json', 'أذكار النوم');
    if (sleep) list.push(sleep);

    const waking = await loadAzkarItems('azkar_istquaz.json', 'أذكار الاستيقاظ');
    if (waking) list.push(waking);

    const worry = await loadWorryAzkar();
    if (worry) list.push(worry);

    const travel = await loadSingleDua('dua_safar.json', 'دعاء السفر');
    if (travel) list.push(travel);

    const istikhara = await loadSingleDua('dua_al-astkhara.json', 'دعاء الاستخارة');
    if (istikhara) list.push(istikhara);

    return list;
  },

  getCustomAzkar(): AzkarCategory[] {
    try {
      const raw = localStorage.getItem(storageService.keys.CUSTOM_AZKAR);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as AzkarCategory[];
      return parsed.map((c) => ({ ...c, isCustom: true }));
    } catch {
      return [];
    }
  },

  saveCustomCategory(category: { category: string; array: AzkarItem[] }): void {
    const current = this.getCustomAzkar();
    current.push({ ...category, isCustom: true });
    localStorage.setItem(storageService.keys.CUSTOM_AZKAR, JSON.stringify(current));
  },

  removeCustomCategory(titleToDelete: string): void {
    const current = this.getCustomAzkar().filter(
      (item) => item.category !== titleToDelete
    );
    localStorage.setItem(storageService.keys.CUSTOM_AZKAR, JSON.stringify(current));
  },
};
