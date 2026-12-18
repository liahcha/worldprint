export type ContinentKey =
  | 'Asia'
  | 'Europe'
  | 'North America'
  | 'South America'
  | 'Africa'
  | 'Oceania and Pacific';

export type TripThemeKey =
  | 'Diving & Ocean'
  | 'Climbing & Trekking'
  | 'Living & Base'
  | 'Family'
  | 'Leisure'
  | 'Biz Trip'
  | 'Volunteer'
  | 'Press / Reporter'
  | 'Stopover';

export interface CatalogCountry {
  continent: ContinentKey;
  country: string;
  countryKr: string;
  iso: string;
  cities: string[];
}

export interface JourneyStop {
  continent: ContinentKey;
  country: string;
  countryKr: string;
  cities: string[];
  note?: string;
}

export interface DiaryDayEntry {
  id: string;
  dayLabel: string; // e.g. "Day 1", "2026.09.20"
  date?: string; // optional YYYY-MM-DD
  location?: string;
  weather?: string; // e.g. "☀️ 맑음"
  mood?: string; // e.g. "🥰 행복"
  title: string;
  content: string;
}

export interface JourneyRecord {
  id: string;
  tripNo: number;
  title: string;
  startDate: string; // YYYY-MM
  endDate: string; // YYYY-MM
  exactStartDate?: string; // optional YYYY-MM-DD
  exactEndDate?: string; // optional YYYY-MM-DD
  year: number;
  continents: ContinentKey[];
  countries: string[];
  countriesKr: string[];
  stops: JourneyStop[];
  cities: string[];
  tripType: TripThemeKey | string;
  companion: string;
  memo: string;
  photos: string[];
  rating?: number; // 1..5
  mood?: string;
  highlights?: string[];
  diaryEntries?: DiaryDayEntry[];
  visitedCountry?: boolean;
  visitedCity?: boolean;
  isPublic?: boolean;
  lastUpdated: string;
}

export interface ManualChecks {
  countries: Record<string, boolean>;
  cities: Record<string, Record<string, boolean>>;
}

export interface LivingPlaces {
  countries: Record<string, boolean>;
  cities: Record<string, Record<string, boolean>>;
}

export interface TravelerProfile {
  displayName: string;
  handle: string;
  passportTitle: string;
  bio: string;
  homeCountry: string;
  avatarEmoji: string;
  isPublicPassport: boolean;
}

export type WorkspaceSlot = 'personal' | 'sandbox';

export interface TravelWorkspaceState {
  version: string;
  profile: TravelerProfile;
  journeys: JourneyRecord[];
  manualChecks: ManualChecks;
  livingPlaces: LivingPlaces;
  customCities: Record<string, string[]>;
  lastUpdated: string;
}

export interface CountryFootprintItem {
  country: string;
  countryKr: string;
  continent: ContinentKey;
  visited: boolean;
  living: boolean;
  tripCount: number;
  visitedCities: string[];
  livingCities: string[];
  totalCatalogCities: number;
  lastVisitDate: string;
}

export interface FootprintStats {
  countryCount: number;
  unCountryCount: number;
  worldPct: number;
  cityCount: number;
  livingCountryCount: number;
  livingCityCount: number;
  tripCount: number;
  diaryEntryCount: number;
  multiCountryCount: number;
  continentCount: number;
  continentCountries: Record<string, Set<string>>;
  continentCities: Record<string, Set<string>>;
  countryTripCounts: Record<string, number>;
  visitedCountrySet: Set<string>;
  livingCountrySet: Set<string>;
  countrySummaries: CountryFootprintItem[];
  minYear: number;
  maxYear: number;
}
