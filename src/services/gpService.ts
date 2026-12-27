import polyclinicsData from '@/data/polyclinics.json';
import type { GPClinic, GPClinicWithDistance } from '@/types/models';

const polyclinics: GPClinic[] = polyclinicsData.map((clinic) => ({
  ...clinic,
  cluster: clinic.name.includes('NHG') ? 'NHG' : 'SingHealth',
}));

let postalIndexCache: Record<string, [number, number]> | null = null;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function getAllPolyclinics(): GPClinic[] {
  return polyclinics;
}

export function findNearestPolyclinics(
  latitude: number,
  longitude: number,
  limit = 18
): GPClinicWithDistance[] {
  return polyclinics
    .map((clinic) => ({
      ...clinic,
      distanceKm: calculateDistanceKm(
        latitude,
        longitude,
        clinic.latitude,
        clinic.longitude
      ),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}

// 3.7MB 邮编索引按需加载并缓存，不打入首屏 JS bundle
export async function lookupPostalCode(
  postal: string
): Promise<{ latitude: number; longitude: number } | null> {
  const normalized = postal.trim();
  if (!/^\d{6}$/.test(normalized)) {
    throw new Error('Please enter a valid 6-digit Singapore postal code.');
  }

  if (!postalIndexCache) {
    const response = await fetch(`${import.meta.env.BASE_URL}data/postal-index.json`);
    if (!response.ok) {
      throw new Error('Unable to load Singapore postal index.');
    }
    const parsed: unknown = await response.json();
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Invalid postal index data.');
    }
    postalIndexCache = parsed as Record<string, [number, number]>;
  }

  const entry = postalIndexCache[normalized];
  if (!entry || entry.length !== 2) {
    return null;
  }

  return { latitude: entry[0], longitude: entry[1] };
}
