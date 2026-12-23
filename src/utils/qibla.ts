export const KAABA_LATITUDE = 21.422487;
export const KAABA_LONGITUDE = 39.826206;
const EARTH_RADIUS_KM = 6371.0088;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDegrees(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function normalizeDegrees(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

export function calculateQiblaBearing(lat: number, lng: number): number {
  if (calculateDistanceToKaabaKm(lat, lng) < 0.05) return 0;
  const lat1 = toRadians(lat);
  const lat2 = toRadians(KAABA_LATITUDE);
  const dLng = toRadians(KAABA_LONGITUDE - lng);
  const y = Math.sin(dLng);
  const x = Math.cos(lat1) * Math.tan(lat2) - Math.sin(lat1) * Math.cos(dLng);
  return normalizeDegrees(toDegrees(Math.atan2(y, x)));
}

export function calculateDistanceToKaabaKm(lat: number, lng: number): number {
  const dLat = toRadians(KAABA_LATITUDE - lat);
  const dLng = toRadians(KAABA_LONGITUDE - lng);
  const lat1 = toRadians(lat);
  const lat2 = toRadians(KAABA_LATITUDE);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  return EARTH_RADIUS_KM * c;
}

export function cardinalDirectionArabic(deg: number): string {
  const n = normalizeDegrees(deg);
  if (n < 22.5 || n >= 337.5) return 'شمال';
  if (n < 67.5) return 'شمال شرق';
  if (n < 112.5) return 'شرق';
  if (n < 157.5) return 'جنوب شرق';
  if (n < 202.5) return 'جنوب';
  if (n < 247.5) return 'جنوب غرب';
  if (n < 292.5) return 'غرب';
  return 'شمال غرب';
}

export function formatDistanceKm(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} م`;
  if (km < 100) return `${km.toFixed(1)} كم`;
  return `${Math.round(km)} كم`;
}
