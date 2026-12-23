interface RawTafsirEntry {
  number: string | number;
  aya: string | number;
  text: string;
}

class TafsirService {
  private tafsirMap: Map<string, string> = new Map();
  private loadPromise: Promise<void> | null = null;
  private isLoaded = false;

  async loadTafsir(): Promise<void> {
    if (this.isLoaded) return;
    if (this.loadPromise) return this.loadPromise;

    this.loadPromise = (async () => {
      const res = await fetch('/tafser/tafseer.json');
      if (!res.ok) {
        throw new Error('تعذر تحميل ملف التفسير');
      }
      const list = (await res.json()) as RawTafsirEntry[];
      const map = new Map<string, string>();
      for (const item of list) {
        map.set(`${item.number}_${item.aya}`, String(item.text));
      }
      this.tafsirMap = map;
      this.isLoaded = true;
    })();

    try {
      await this.loadPromise;
    } finally {
      if (!this.isLoaded) {
        this.loadPromise = null;
      }
    }
  }

  getTafsir(surah: number, ayah: number): string {
    return (
      this.tafsirMap.get(`${surah}_${ayah}`) ??
      'لا يتوفر تفسير لهذه الآية حالياً.'
    );
  }
}

export const tafsirService = new TafsirService();
