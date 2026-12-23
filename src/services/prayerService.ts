import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  Prayer,
  PrayerTimes,
} from 'adhan';
import { worldCities, WorldCity } from '../data/worldCities';

function getFallbackMethod(lat: number, long: number): CalculationParameters {
  if (lat > 22 && lat < 32 && long > 25 && long < 37) {
    return CalculationMethod.Egyptian();
  }
  if (lat > 16 && lat < 32 && long > 34 && long < 56) {
    return CalculationMethod.UmmAlQura();
  }
  if (lat > 5 && lat < 40 && long > 60 && long < 100) {
    return CalculationMethod.Karachi();
  }
  if (lat > -10 && lat < 20 && long > 95 && long < 145) {
    return CalculationMethod.Singapore();
  }
  if (lat > 25 && lat < 75 && long > -170 && long < -50) {
    return CalculationMethod.NorthAmerica();
  }
  if (lat > 35 && lat < 72 && long > -10 && long < 60) {
    return CalculationMethod.MuslimWorldLeague();
  }
  return CalculationMethod.MuslimWorldLeague();
}

function getMethodParameters(
  countryCode: string | undefined,
  lat: number,
  long: number
): CalculationParameters {
  if (!countryCode) return getFallbackMethod(lat, long);

  switch (countryCode.toUpperCase()) {
    case 'EG':
    case 'LY':
    case 'SD':
    case 'TN':
    case 'DZ':
    case 'MA':
    case 'JO':
    case 'LB':
    case 'SY':
    case 'PS':
    case 'IQ':
      return CalculationMethod.Egyptian();
    case 'SA':
    case 'BH':
    case 'OM':
    case 'YE':
      return CalculationMethod.UmmAlQura();
    case 'KW':
      return CalculationMethod.Kuwait();
    case 'QA':
      return CalculationMethod.Qatar();
    case 'AE':
      return CalculationMethod.Dubai();
    case 'TR':
    case 'RU':
      return CalculationMethod.Turkey();
    case 'IR':
      return CalculationMethod.Tehran();
    case 'US':
    case 'CA':
      return CalculationMethod.NorthAmerica();
    case 'FR': {
      const p = CalculationMethod.MuslimWorldLeague();
      p.fajrAngle = 12;
      p.ishaAngle = 12;
      return p;
    }
    case 'GB':
    case 'UK':
      return CalculationMethod.MoonsightingCommittee();
    case 'PK':
    case 'IN':
    case 'BD':
    case 'AF':
      return CalculationMethod.Karachi();
    case 'SG':
    case 'MY':
    case 'ID':
    case 'BN':
      return CalculationMethod.Singapore();
    default:
      return getFallbackMethod(lat, long);
  }
}

export const prayerService = {
  getTimes(lat: number, long: number, countryCode?: string, date = new Date()): PrayerTimes {
    const coordinates = new Coordinates(lat, long);
    const params = getMethodParameters(countryCode, lat, long);

    if (Math.abs(lat) > 45) {
      params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
    }

    const hanafiCountries = ['PK', 'IN', 'BD', 'AF', 'TR'];
    if (countryCode && hanafiCountries.includes(countryCode.toUpperCase())) {
      params.madhab = Madhab.Hanafi;
    } else {
      params.madhab = Madhab.Shafi;
    }

    return new PrayerTimes(coordinates, date, params);
  },

  getPrayerName(prayer: (typeof Prayer)[keyof typeof Prayer]): string {
    switch (prayer) {
      case Prayer.Fajr:
        return 'الفجر';
      case Prayer.Sunrise:
        return 'الشروق';
      case Prayer.Dhuhr:
        return 'الظهر';
      case Prayer.Asr:
        return 'العصر';
      case Prayer.Maghrib:
        return 'المغرب';
      case Prayer.Isha:
        return 'العشاء';
      default:
        return '';
    }
  },

  getTimeUntilNextPrayer(times: PrayerTimes): string {
    const now = new Date();
    const nextPrayer = times.nextPrayer(now);
    if (nextPrayer === Prayer.None) {
      return 'لا توجد صلاة قادمة اليوم';
    }
    const nextTime = times.timeForPrayer(nextPrayer);
    if (!nextTime) return '';

    const diffMs = nextTime.getTime() - now.getTime();
    const totalMinutes = Math.max(0, Math.floor(diffMs / 60000));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    const prayerName = this.getPrayerName(nextPrayer);

    if (hours > 0) {
      return `${prayerName} بعد ${hours} س ${minutes} د`;
    }
    if (minutes > 0) {
      return `${prayerName} بعد ${minutes} د`;
    }
    return `${prayerName} الآن`;
  },

  formatPrayerTime(date: Date): string {
    return new Intl.DateTimeFormat('ar-EG', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  },

  getHijriDate(offsetDays = 0): string {
    const adjusted = new Date(Date.now() + offsetDays * 86400000);
    try {
      return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(adjusted);
    } catch {
      return adjusted.toLocaleDateString('ar-EG');
    }
  },

  getGregorianDate(): string {
    const now = new Date();
    return new Intl.DateTimeFormat('ar-EG', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(now);
  },

  searchCities(query: string): WorldCity[] {
    const q = query.trim();
    if (!q) return worldCities;
    const lower = q.toLowerCase();
    return worldCities.filter(
      (c) =>
        c.cityEn.toLowerCase().includes(lower) ||
        c.city.includes(q) ||
        c.countryEn.toLowerCase().includes(lower) ||
        c.country.includes(q)
    );
  },

  getAllCities(): WorldCity[] {
    return worldCities;
  },
};
