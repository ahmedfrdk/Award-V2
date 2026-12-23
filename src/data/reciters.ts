import { Reciter } from '../types/models';

/**
 * Unified list of 29 verified reciters where EVERY reciter works for:
 * - Individual Ayah playback via EveryAyah: https://everyayah.com/data/{id}/{SSS}{AAA}.mp3
 * - Full Surah playback & download via MP3Quran: {fullSurahBaseUrl}{SSS}.mp3
 *
 * Reciters with `qdcId` additionally provide verified millisecond ayah timestamps from
 * Quran.com v4 chapter_recitations API, enabling exact offline ayah playback sliced directly
 * from the downloaded full-surah MP3 blob!
 *
 * Non-QDC reciters support full-surah offline playback AND optional per-ayah clip caching
 * for exact offline ayah playback without fabricating timestamps.
 */
export const UNIFIED_RECITERS: Reciter[] = [
  {
    id: 'Alafasy_128kbps',
    name: 'مشاري راشد العفاسي',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server8.mp3quran.net/afs/',
    qdcId: 7,
  },
  {
    id: 'Husary_128kbps',
    name: 'محمود خليل الحصري',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server13.mp3quran.net/husr/',
    qdcId: 6,
  },
  {
    id: 'Husary_128kbps_Mujawwad',
    name: 'محمود خليل الحصري (مجود)',
    style: 'مجود',
    fullSurahBaseUrl: 'https://server13.mp3quran.net/husr/Almusshaf-Al-Mojawwad/',
  },
  {
    id: 'Minshawy_Murattal_128kbps',
    name: 'محمد صديق المنشاوي',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server10.mp3quran.net/minsh/',
    qdcId: 9,
  },
  {
    id: 'Minshawy_Mujawwad_192kbps',
    name: 'محمد صديق المنشاوي (مجود)',
    style: 'مجود',
    fullSurahBaseUrl: 'https://server10.mp3quran.net/minsh/Almusshaf-Al-Mojawwad/',
  },
  {
    id: 'Abdul_Basit_Murattal_192kbps',
    name: 'عبد الباسط عبد الصمد',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server7.mp3quran.net/basit/',
    qdcId: 2,
  },
  {
    id: 'Abdul_Basit_Mujawwad_128kbps',
    name: 'عبد الباسط عبد الصمد (مجود)',
    style: 'مجود',
    fullSurahBaseUrl: 'https://server7.mp3quran.net/basit/Almusshaf-Al-Mojawwad/',
    qdcId: 1,
  },
  {
    id: 'Abdurrahmaan_As-Sudais_192kbps',
    name: 'عبد الرحمن السديس',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server11.mp3quran.net/sds/',
    qdcId: 3,
  },
  {
    id: 'Saood_ash-Shuraym_128kbps',
    name: 'سعود الشريم',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server7.mp3quran.net/shur/',
    qdcId: 10,
  },
  {
    id: 'Abu_Bakr_Ash-Shaatree_128kbps',
    name: 'أبو بكر الشاطري',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server11.mp3quran.net/shatri/',
    qdcId: 4,
  },
  {
    id: 'Hani_Rifai_192kbps',
    name: 'هاني الرفاعي',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server8.mp3quran.net/hani/',
    qdcId: 5,
  },
  {
    id: 'Yasser_Ad-Dussary_128kbps',
    name: 'ياسر الدوسري',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server11.mp3quran.net/yasser/',
    qdcId: 97,
  },
  {
    id: 'MaherAlMuaiqly128kbps',
    name: 'ماهر المعيقلي',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server12.mp3quran.net/maher/',
  },
  {
    id: 'Ghamadi_40kbps',
    name: 'سعد الغامدي',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server7.mp3quran.net/s_gmd/',
  },
  {
    id: 'ahmed_ibn_ali_al_ajamy_128kbps',
    name: 'أحمد بن علي العجمي',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server10.mp3quran.net/ajm/',
  },
  {
    id: 'Hudhaify_128kbps',
    name: 'علي بن عبد الرحمن الحذيفي',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server9.mp3quran.net/hthfi/',
  },
  {
    id: 'Muhammad_Ayyoub_128kbps',
    name: 'محمد أيوب',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server8.mp3quran.net/ayyub/',
  },
  {
    id: 'Muhammad_Jibreel_128kbps',
    name: 'محمد جبريل',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server8.mp3quran.net/jbrl/',
  },
  {
    id: 'Nasser_Alqatami_128kbps',
    name: 'ناصر القطامي',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server6.mp3quran.net/qtm/',
  },
  {
    id: 'Fares_Abbad_64kbps',
    name: 'فارس عباد',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server8.mp3quran.net/frs_a/',
  },
  {
    id: 'Salah_Al_Budair_128kbps',
    name: 'صلاح البدير',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server6.mp3quran.net/s_bud/',
  },
  {
    id: 'Abdullaah_3awwaad_Al-Juhaynee_128kbps',
    name: 'عبد الله عواد الجهني',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server13.mp3quran.net/jhn/',
  },
  {
    id: 'Abdullah_Basfar_192kbps',
    name: 'عبد الله بصفر',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server6.mp3quran.net/bsfr/',
  },
  {
    id: 'Mahmoud_Ali_al_Banna_32kbps',
    name: 'محمود علي البنا',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server8.mp3quran.net/bna/',
  },
  {
    id: 'Mustafa_Ismail_48kbps',
    name: 'مصطفى إسماعيل',
    style: 'مجود',
    fullSurahBaseUrl: 'https://server8.mp3quran.net/mustafa/',
  },
  {
    id: 'Ali_Jaber_64kbps',
    name: 'علي جابر',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server11.mp3quran.net/a_jbr/',
  },
  {
    id: 'Khaalid_Abdullaah_al-Qahtaanee_192kbps',
    name: 'خالد القحطاني',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server10.mp3quran.net/qht/',
  },
  {
    id: 'Ibrahim_Akhdar_32kbps',
    name: 'إبراهيم الأخضر',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server6.mp3quran.net/akdr/',
  },
  {
    id: 'Salaah_AbdulRahman_Bukhatir_128kbps',
    name: 'صلاح بو خاطر',
    style: 'مرتل',
    fullSurahBaseUrl: 'https://server8.mp3quran.net/bu_khtr/',
  },
];

export function getReciterById(id: string | null | undefined): Reciter {
  if (!id) return UNIFIED_RECITERS[0];
  return UNIFIED_RECITERS.find((r) => r.id === id) || UNIFIED_RECITERS[0];
}

export function getFullSurahUrl(reciter: Reciter, surahNumber: number): string {
  const padded = String(surahNumber).padStart(3, '0');
  const base = reciter.fullSurahBaseUrl || reciter.baseUrl || '';
  return `${base}${padded}.mp3`;
}

export function getAyahAudioUrl(reciter: Reciter, surahNumber: number, ayahNumber: number): string {
  const s = String(surahNumber).padStart(3, '0');
  const a = String(ayahNumber).padStart(3, '0');
  return `https://everyayah.com/data/${reciter.id}/${s}${a}.mp3`;
}
