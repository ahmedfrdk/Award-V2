import { Surah } from '../types/models';

export const SURAHS_DATA: Surah[] = [
  { id: 1, arabicName: 'الفاتحة', englishName: 'Al-Fatihah', type: 'مكية', verseCount: 7, startPage: 1 },
  { id: 2, arabicName: 'البقرة', englishName: 'Al-Baqarah', type: 'مدنية', verseCount: 286, startPage: 2 },
  { id: 3, arabicName: 'آل عمران', englishName: 'Ali \'Imran', type: 'مدنية', verseCount: 200, startPage: 50 },
  { id: 4, arabicName: 'النساء', englishName: 'An-Nisa', type: 'مدنية', verseCount: 176, startPage: 77 },
  { id: 5, arabicName: 'المائدة', englishName: 'Al-Ma\'idah', type: 'مدنية', verseCount: 120, startPage: 106 },
  { id: 6, arabicName: 'الأنعام', englishName: 'Al-An\'am', type: 'مكية', verseCount: 165, startPage: 128 },
  { id: 7, arabicName: 'الأعراف', englishName: 'Al-A\'raf', type: 'مكية', verseCount: 206, startPage: 151 },
  { id: 8, arabicName: 'الأنفال', englishName: 'Al-Anfal', type: 'مدنية', verseCount: 75, startPage: 177 },
  { id: 9, arabicName: 'التوبة', englishName: 'At-Tawbah', type: 'مدنية', verseCount: 129, startPage: 187 },
  { id: 10, arabicName: 'يونس', englishName: 'Yunus', type: 'مكية', verseCount: 109, startPage: 208 },
  { id: 11, arabicName: 'هود', englishName: 'Hud', type: 'مكية', verseCount: 123, startPage: 221 },
  { id: 12, arabicName: 'يوسف', englishName: 'Yusuf', type: 'مكية', verseCount: 111, startPage: 235 },
  { id: 13, arabicName: 'الرعد', englishName: 'Ar-Ra\'d', type: 'مدنية', verseCount: 43, startPage: 249 },
  { id: 14, arabicName: 'إبراهيم', englishName: 'Ibrahim', type: 'مكية', verseCount: 52, startPage: 255 },
  { id: 15, arabicName: 'الحجر', englishName: 'Al-Hijr', type: 'مكية', verseCount: 99, startPage: 262 },
  { id: 16, arabicName: 'النحل', englishName: 'An-Nahl', type: 'مكية', verseCount: 128, startPage: 267 },
  { id: 17, arabicName: 'الإسراء', englishName: 'Al-Isra', type: 'مكية', verseCount: 111, startPage: 282 },
  { id: 18, arabicName: 'الكهف', englishName: 'Al-Kahf', type: 'مكية', verseCount: 110, startPage: 293 },
  { id: 19, arabicName: 'مريم', englishName: 'Maryam', type: 'مكية', verseCount: 98, startPage: 305 },
  { id: 20, arabicName: 'طه', englishName: 'Ta-Ha', type: 'مكية', verseCount: 135, startPage: 312 },
  { id: 21, arabicName: 'الأنبياء', englishName: 'Al-Anbya', type: 'مكية', verseCount: 112, startPage: 322 },
  { id: 22, arabicName: 'الحج', englishName: 'Al-Hajj', type: 'مدنية', verseCount: 78, startPage: 332 },
  { id: 23, arabicName: 'المؤمنون', englishName: 'Al-Mu\'minun', type: 'مكية', verseCount: 118, startPage: 342 },
  { id: 24, arabicName: 'النور', englishName: 'An-Nur', type: 'مدنية', verseCount: 64, startPage: 350 },
  { id: 25, arabicName: 'الفرقان', englishName: 'Al-Furqan', type: 'مكية', verseCount: 77, startPage: 359 },
  { id: 26, arabicName: 'الشعراء', englishName: 'Ash-Shu\'ara', type: 'مكية', verseCount: 227, startPage: 367 },
  { id: 27, arabicName: 'النمل', englishName: 'An-Naml', type: 'مكية', verseCount: 93, startPage: 377 },
  { id: 28, arabicName: 'القصص', englishName: 'Al-Qasas', type: 'مكية', verseCount: 88, startPage: 385 },
  { id: 29, arabicName: 'العنكبوت', englishName: 'Al-\'Ankabut', type: 'مكية', verseCount: 69, startPage: 396 },
  { id: 30, arabicName: 'الروم', englishName: 'Ar-Rum', type: 'مكية', verseCount: 60, startPage: 404 },
  { id: 31, arabicName: 'لقمان', englishName: 'Luqman', type: 'مكية', verseCount: 34, startPage: 411 },
  { id: 32, arabicName: 'السجدة', englishName: 'As-Sajdah', type: 'مكية', verseCount: 30, startPage: 415 },
  { id: 33, arabicName: 'الأحزاب', englishName: 'Al-Ahzab', type: 'مدنية', verseCount: 73, startPage: 418 },
  { id: 34, arabicName: 'سبأ', englishName: 'Saba', type: 'مكية', verseCount: 54, startPage: 428 },
  { id: 35, arabicName: 'فاطر', englishName: 'Fatir', type: 'مكية', verseCount: 45, startPage: 434 },
  { id: 36, arabicName: 'يس', englishName: 'Ya-Sin', type: 'مكية', verseCount: 83, startPage: 440 },
  { id: 37, arabicName: 'الصافات', englishName: 'As-Saffat', type: 'مكية', verseCount: 182, startPage: 446 },
  { id: 38, arabicName: 'ص', englishName: 'Sad', type: 'مكية', verseCount: 88, startPage: 453 },
  { id: 39, arabicName: 'الزمر', englishName: 'Az-Zumar', type: 'مكية', verseCount: 75, startPage: 458 },
  { id: 40, arabicName: 'غافر', englishName: 'Ghafir', type: 'مكية', verseCount: 85, startPage: 467 },
  { id: 41, arabicName: 'فصلت', englishName: 'Fussilat', type: 'مكية', verseCount: 54, startPage: 477 },
  { id: 42, arabicName: 'الشورى', englishName: 'Ash-Shuraa', type: 'مكية', verseCount: 53, startPage: 483 },
  { id: 43, arabicName: 'الزخرف', englishName: 'Az-Zukhruf', type: 'مكية', verseCount: 89, startPage: 489 },
  { id: 44, arabicName: 'الدخان', englishName: 'Ad-Dukhan', type: 'مكية', verseCount: 59, startPage: 496 },
  { id: 45, arabicName: 'الجاثية', englishName: 'Al-Jathiyah', type: 'مكية', verseCount: 37, startPage: 499 },
  { id: 46, arabicName: 'الأحقاف', englishName: 'Al-Ahqaf', type: 'مكية', verseCount: 35, startPage: 502 },
  { id: 47, arabicName: 'محمد', englishName: 'Muhammad', type: 'مدنية', verseCount: 38, startPage: 507 },
  { id: 48, arabicName: 'الفتح', englishName: 'Al-Fath', type: 'مدنية', verseCount: 29, startPage: 511 },
  { id: 49, arabicName: 'الحجرات', englishName: 'Al-Hujurat', type: 'مدنية', verseCount: 18, startPage: 515 },
  { id: 50, arabicName: 'ق', englishName: 'Qaf', type: 'مكية', verseCount: 45, startPage: 518 },
  { id: 51, arabicName: 'الذاريات', englishName: 'Adh-Dhariyat', type: 'مكية', verseCount: 60, startPage: 520 },
  { id: 52, arabicName: 'الطور', englishName: 'At-Tur', type: 'مكية', verseCount: 49, startPage: 523 },
  { id: 53, arabicName: 'النجم', englishName: 'An-Najm', type: 'مكية', verseCount: 62, startPage: 526 },
  { id: 54, arabicName: 'القمر', englishName: 'Al-Qamar', type: 'مكية', verseCount: 55, startPage: 528 },
  { id: 55, arabicName: 'الرحمن', englishName: 'Ar-Rahman', type: 'مدنية', verseCount: 78, startPage: 531 },
  { id: 56, arabicName: 'الواقعة', englishName: 'Al-Waqi\'ah', type: 'مكية', verseCount: 96, startPage: 534 },
  { id: 57, arabicName: 'الحديد', englishName: 'Al-Hadid', type: 'مدنية', verseCount: 29, startPage: 537 },
  { id: 58, arabicName: 'المجادلة', englishName: 'Al-Mujadila', type: 'مدنية', verseCount: 22, startPage: 542 },
  { id: 59, arabicName: 'الحشر', englishName: 'Al-Hashr', type: 'مدنية', verseCount: 24, startPage: 545 },
  { id: 60, arabicName: 'الممتحنة', englishName: 'Al-Mumtahanah', type: 'مدنية', verseCount: 13, startPage: 549 },
  { id: 61, arabicName: 'الصف', englishName: 'As-Saf', type: 'مدنية', verseCount: 14, startPage: 551 },
  { id: 62, arabicName: 'الجمعة', englishName: 'Al-Jumu\'ah', type: 'مدنية', verseCount: 11, startPage: 553 },
  { id: 63, arabicName: 'المنافقون', englishName: 'Al-Munafiqun', type: 'مدنية', verseCount: 11, startPage: 554 },
  { id: 64, arabicName: 'التغابن', englishName: 'At-Taghabun', type: 'مدنية', verseCount: 18, startPage: 556 },
  { id: 65, arabicName: 'الطلاق', englishName: 'At-Talaq', type: 'مدنية', verseCount: 12, startPage: 558 },
  { id: 66, arabicName: 'التحريم', englishName: 'At-Tahrim', type: 'مدنية', verseCount: 12, startPage: 560 },
  { id: 67, arabicName: 'الملك', englishName: 'Al-Mulk', type: 'مكية', verseCount: 30, startPage: 562 },
  { id: 68, arabicName: 'القلم', englishName: 'Al-Qalam', type: 'مكية', verseCount: 52, startPage: 564 },
  { id: 69, arabicName: 'الحاقة', englishName: 'Al-Haqqah', type: 'مكية', verseCount: 52, startPage: 566 },
  { id: 70, arabicName: 'المعارج', englishName: 'Al-Ma\'arij', type: 'مكية', verseCount: 44, startPage: 568 },
  { id: 71, arabicName: 'نوح', englishName: 'Nuh', type: 'مكية', verseCount: 28, startPage: 570 },
  { id: 72, arabicName: 'الجن', englishName: 'Al-Jinn', type: 'مكية', verseCount: 28, startPage: 572 },
  { id: 73, arabicName: 'المزمل', englishName: 'Al-Muzzammil', type: 'مكية', verseCount: 20, startPage: 574 },
  { id: 74, arabicName: 'المدثر', englishName: 'Al-Muddaththir', type: 'مكية', verseCount: 56, startPage: 575 },
  { id: 75, arabicName: 'القيامة', englishName: 'Al-Qiyamah', type: 'مكية', verseCount: 40, startPage: 577 },
  { id: 76, arabicName: 'الإنسان', englishName: 'Al-Insan', type: 'مدنية', verseCount: 31, startPage: 578 },
  { id: 77, arabicName: 'المرسلات', englishName: 'Al-Mursalat', type: 'مكية', verseCount: 50, startPage: 580 },
  { id: 78, arabicName: 'النبأ', englishName: 'An-Naba', type: 'مكية', verseCount: 40, startPage: 582 },
  { id: 79, arabicName: 'النازعات', englishName: 'An-Nazi\'at', type: 'مكية', verseCount: 46, startPage: 583 },
  { id: 80, arabicName: 'عبس', englishName: '\'Abasa', type: 'مكية', verseCount: 42, startPage: 585 },
  { id: 81, arabicName: 'التكوير', englishName: 'At-Takwir', type: 'مكية', verseCount: 29, startPage: 586 },
  { id: 82, arabicName: 'الانفطار', englishName: 'Al-Infitar', type: 'مكية', verseCount: 19, startPage: 587 },
  { id: 83, arabicName: 'المطففين', englishName: 'Al-Mutaffifin', type: 'مكية', verseCount: 36, startPage: 587 },
  { id: 84, arabicName: 'الانشقاق', englishName: 'Al-Inshiqaq', type: 'مكية', verseCount: 25, startPage: 589 },
  { id: 85, arabicName: 'البروج', englishName: 'Al-Buruj', type: 'مكية', verseCount: 22, startPage: 590 },
  { id: 86, arabicName: 'الطارق', englishName: 'At-Tariq', type: 'مكية', verseCount: 17, startPage: 591 },
  { id: 87, arabicName: 'الأعلى', englishName: 'Al-A\'la', type: 'مكية', verseCount: 19, startPage: 591 },
  { id: 88, arabicName: 'الغاشية', englishName: 'Al-Ghashiyah', type: 'مكية', verseCount: 26, startPage: 592 },
  { id: 89, arabicName: 'الفجر', englishName: 'Al-Fajr', type: 'مكية', verseCount: 30, startPage: 593 },
  { id: 90, arabicName: 'البلد', englishName: 'Al-Balad', type: 'مكية', verseCount: 20, startPage: 594 },
  { id: 91, arabicName: 'الشمس', englishName: 'Ash-Shams', type: 'مكية', verseCount: 15, startPage: 595 },
  { id: 92, arabicName: 'الليل', englishName: 'Al-Layl', type: 'مكية', verseCount: 21, startPage: 595 },
  { id: 93, arabicName: 'الضحى', englishName: 'Ad-Duhaa', type: 'مكية', verseCount: 11, startPage: 596 },
  { id: 94, arabicName: 'الشرح', englishName: 'Ash-Sharh', type: 'مكية', verseCount: 8, startPage: 596 },
  { id: 95, arabicName: 'التين', englishName: 'At-Tin', type: 'مكية', verseCount: 8, startPage: 597 },
  { id: 96, arabicName: 'العلق', englishName: 'Al-\'Alaq', type: 'مكية', verseCount: 19, startPage: 597 },
  { id: 97, arabicName: 'القدر', englishName: 'Al-Qadr', type: 'مكية', verseCount: 5, startPage: 598 },
  { id: 98, arabicName: 'البينة', englishName: 'Al-Bayyinah', type: 'مدنية', verseCount: 8, startPage: 598 },
  { id: 99, arabicName: 'الزلزلة', englishName: 'Az-Zalzalah', type: 'مدنية', verseCount: 8, startPage: 599 },
  { id: 100, arabicName: 'العاديات', englishName: 'Al-\'Adiyat', type: 'مكية', verseCount: 11, startPage: 599 },
  { id: 101, arabicName: 'القارعة', englishName: 'Al-Qari\'ah', type: 'مكية', verseCount: 11, startPage: 600 },
  { id: 102, arabicName: 'التكاثر', englishName: 'At-Takathur', type: 'مكية', verseCount: 8, startPage: 600 },
  { id: 103, arabicName: 'العصر', englishName: 'Al-\'Asr', type: 'مكية', verseCount: 3, startPage: 601 },
  { id: 104, arabicName: 'الهمزة', englishName: 'Al-Humazah', type: 'مكية', verseCount: 9, startPage: 601 },
  { id: 105, arabicName: 'الفيل', englishName: 'Al-Fil', type: 'مكية', verseCount: 5, startPage: 601 },
  { id: 106, arabicName: 'قريش', englishName: 'Quraysh', type: 'مكية', verseCount: 4, startPage: 602 },
  { id: 107, arabicName: 'الماعون', englishName: 'Al-Ma\'un', type: 'مكية', verseCount: 7, startPage: 602 },
  { id: 108, arabicName: 'الكوثر', englishName: 'Al-Kawthar', type: 'مكية', verseCount: 3, startPage: 602 },
  { id: 109, arabicName: 'الكافرون', englishName: 'Al-Kafirun', type: 'مكية', verseCount: 6, startPage: 603 },
  { id: 110, arabicName: 'النصر', englishName: 'An-Nasr', type: 'مدنية', verseCount: 3, startPage: 603 },
  { id: 111, arabicName: 'المسد', englishName: 'Al-Masad', type: 'مكية', verseCount: 5, startPage: 603 },
  { id: 112, arabicName: 'الإخلاص', englishName: 'Al-Ikhlas', type: 'مكية', verseCount: 4, startPage: 604 },
  { id: 113, arabicName: 'الفلق', englishName: 'Al-Falaq', type: 'مكية', verseCount: 5, startPage: 604 },
  { id: 114, arabicName: 'الناس', englishName: 'An-Nas', type: 'مكية', verseCount: 6, startPage: 604 },
];

export function getSurahById(id: number): Surah {
  return SURAHS_DATA.find((s) => s.id === id) ?? SURAHS_DATA[0];
}

export function getSurahNameArabic(id: number): string {
  return getSurahById(id).arabicName;
}

export function getPrimarySurahForPage(pageNum: number): Surah {
  let matched = SURAHS_DATA[0];
  for (const s of SURAHS_DATA) {
    if (s.startPage <= pageNum) {
      matched = s;
    } else {
      break;
    }
  }
  return matched;
}

export function getSurahsOnPageRange(surahId: number): { startPage: number; endPage: number } {
  const idx = SURAHS_DATA.findIndex((s) => s.id === surahId);
  if (idx === -1) return { startPage: 1, endPage: 1 };
  const startPage = SURAHS_DATA[idx].startPage;
  const nextSurah = SURAHS_DATA[idx + 1];
  const endPage = nextSurah ? Math.max(startPage, nextSurah.startPage - 1) : 604;
  return { startPage, endPage };
}
