import rawCatalog from './worldCatalog.json';
import rawSeedJourneys from './liahSeedJourneys.json';
import type {
  CatalogCountry,
  ContinentKey,
  JourneyRecord,
  TravelerProfile,
  TravelWorkspaceState,
  TripThemeKey,
} from '../types/travel';

export const APP_VERSION = 'v1.0';
export const UN_TOTAL_COUNTRIES = 195;

export const WORLD_CATALOG: CatalogCountry[] = rawCatalog as CatalogCountry[];
export const LIAH_SEED_JOURNEYS: JourneyRecord[] = rawSeedJourneys as JourneyRecord[];

export const CATALOG_BY_COUNTRY: Record<string, CatalogCountry> = {};
export const ISO_TO_COUNTRY: Record<string, string> = {};
export const COUNTRY_KR_DICT: Record<string, string> = {};

for (const item of WORLD_CATALOG) {
  CATALOG_BY_COUNTRY[item.country] = item;
  if (item.iso) ISO_TO_COUNTRY[item.iso] = item.country;
  COUNTRY_KR_DICT[item.country] = item.countryKr;
}

export const CONTINENT_ORDER: ContinentKey[] = [
  'Asia',
  'Europe',
  'North America',
  'South America',
  'Africa',
  'Oceania and Pacific',
];

export const CONTINENT_META: Record<ContinentKey, { kr: string; emoji: string; color: string }> = {
  Asia: { kr: '아시아', emoji: '🌏', color: '#0D6E7A' },
  Europe: { kr: '유럽', emoji: '🏰', color: '#E86A4A' },
  'North America': { kr: '북미', emoji: '🗽', color: '#3B8EA5' },
  'South America': { kr: '남미', emoji: '🦙', color: '#D97706' },
  Africa: { kr: '아프리카', emoji: '🦁', color: '#C9462C' },
  'Oceania and Pacific': { kr: '오세아니아·태평양', emoji: '🏝️', color: '#4361EE' },
};

export interface ThemeMeta {
  key: TripThemeKey;
  label: string;
  emoji: string;
  short: string;
}

export const THEME_TYPES: ThemeMeta[] = [
  { key: 'Diving & Ocean', label: '스쿠버다이빙·바다', emoji: '🤿', short: '다이빙 여행' },
  { key: 'Climbing & Trekking', label: '클라이밍·트레킹', emoji: '🧗', short: '클라이밍·등산' },
  { key: 'Living & Base', label: '거주·살아보기', emoji: '🏠', short: '거주 기록' },
  { key: 'Family', label: '가족여행', emoji: '👨‍👩‍👧', short: '가족여행' },
  { key: 'Leisure', label: '자유·휴양여행', emoji: '✈️', short: '자유여행' },
  { key: 'Biz Trip', label: '출장·컨퍼런스', emoji: '💼', short: '해외 출장' },
  { key: 'Volunteer', label: '봉사활동', emoji: '🤝', short: '봉사 여행' },
  { key: 'Press / Reporter', label: '취재·리포터', emoji: '📸', short: '취재 여행' },
  { key: 'Stopover', label: '경유·스탑오버', emoji: '🛫', short: '스탑오버' },
];

export const THEME_MAP: Record<string, ThemeMeta> = Object.fromEntries(
  THEME_TYPES.map((t) => [t.key, t]),
);

export const DIARY_MOODS = [
  '🥰 최고였어',
  '🤩 설렘 가득',
  '🤿 바다와 하나',
  '🌿 힐링·여유',
  '🧗 도전·성취',
  '🍷 미식·낭만',
  '🌧️ 비와 해프닝',
  '📝 조용한 사색',
];

export const DIARY_WEATHERS = [
  '☀️ 맑음',
  '⛅ 구름 조금',
  '🌧️ 비',
  '🌊 파도·바다 맑음',
  '❄️ 눈',
  '🌌 오로라·별밤',
];

export const FALLBACK_COORDS: Record<string, [number, number]> = {
  'Vatican City': [12.45, 41.9],
  'Hong Kong': [114.17, 22.25],
  Macau: [113.54, 22.19],
  Singapore: [103.844, 1.311],
  Maldives: [73.5, 4.17],
  'French Polynesia': [-149.55, -17.65],
};

export const REGION_VIEW: Record<
  'ALL' | ContinentKey,
  { scale: number; lon?: number; lat?: number }
> = {
  ALL: { scale: 1 },
  Asia: { scale: 2.3, lon: 105, lat: 24 },
  Europe: { scale: 3.4, lon: 12, lat: 48 },
  'North America': { scale: 2.2, lon: -100, lat: 42 },
  'South America': { scale: 2.4, lon: -65, lat: -18 },
  Africa: { scale: 2.3, lon: 22, lat: -2 },
  'Oceania and Pacific': { scale: 2.4, lon: 160, lat: -18 },
};

export const DEFAULT_LIAH_PROFILE: TravelerProfile = {
  displayName: 'L!ah',
  handle: '@liah',
  passportTitle: 'L!ah의 일하면서 빨간날 세계여행',
  bio: '일하면서 빨간날 떠나는 6대륙 세계여행 발자국 & 다이빙·클라이밍 여행 일기',
  homeCountry: 'South Korea',
  avatarEmoji: '🌍',
  isPublicPassport: false,
};

export const DEFAULT_SANDBOX_PROFILE: TravelerProfile = {
  displayName: 'New Traveler',
  handle: '@guest',
  passportTitle: '나만의 WorldPrint 세계여행 여권',
  bio: '지도를 클릭해 방문한 나라·도시를 체크하고 첫 번째 여행 일기를 남겨보세요.',
  homeCountry: 'South Korea',
  avatarEmoji: '✈️',
  isPublicPassport: false,
};

export function createInitialLiahState(): TravelWorkspaceState {
  return {
    version: APP_VERSION,
    profile: { ...DEFAULT_LIAH_PROFILE },
    journeys: JSON.parse(JSON.stringify(LIAH_SEED_JOURNEYS)) as JourneyRecord[],
    manualChecks: { countries: {}, cities: {} },
    livingPlaces: { countries: {}, cities: {} },
    customCities: {},
    lastUpdated: '2026-11-19',
  };
}

export function createBlankSandboxState(): TravelWorkspaceState {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return {
    version: APP_VERSION,
    profile: { ...DEFAULT_SANDBOX_PROFILE },
    journeys: [],
    manualChecks: { countries: {}, cities: {} },
    livingPlaces: { countries: { 'South Korea': true }, cities: { 'South Korea': { seoul: true } } },
    customCities: {},
    lastUpdated: today,
  };
}

export function resolveAssetUrl(src: string | undefined | null): string {
  const fallback = `${import.meta.env.BASE_URL}images/default-cover.jpg`;
  if (!src) return fallback;
  if (src.startsWith('data:') || /^https?:\/\//i.test(src) || src.startsWith('blob:')) {
    return src;
  }
  const clean = src.replace(/^\/+/, '');
  return `${import.meta.env.BASE_URL}${clean}`;
}
