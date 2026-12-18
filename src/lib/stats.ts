import {
  CATALOG_BY_COUNTRY,
  CONTINENT_META,
  CONTINENT_ORDER,
  COUNTRY_KR_DICT,
  UN_TOTAL_COUNTRIES,
  WORLD_CATALOG,
} from '../data/catalog';
import type {
  ContinentKey,
  CountryFootprintItem,
  FootprintStats,
  JourneyRecord,
  TravelWorkspaceState,
} from '../types/travel';

export function formatDateRange(j: Pick<JourneyRecord, 'startDate' | 'endDate' | 'exactStartDate' | 'exactEndDate' | 'year'>): string {
  if (j.exactStartDate) {
    const s = j.exactStartDate.replaceAll('-', '.');
    const e = (j.exactEndDate || j.exactStartDate).replaceAll('-', '.');
    if (s === e) return s;
    const [sy, sm, sd] = s.split('.');
    const [ey, em, ed] = e.split('.');
    if (sy === ey && sm === em) return `${sy}.${sm}.${sd} — ${ed}`;
    if (sy === ey) return `${sy}.${sm}.${sd} — ${em}.${ed}`;
    return `${s} — ${e}`;
  }
  const s = (j.startDate || '').replace('-', '.');
  const e = (j.endDate || j.startDate || '').replace('-', '.');
  if (!s) return String(j.year || '');
  if (s === e) return s;
  const [sy, sm] = s.split('.');
  const [ey, em] = e.split('.');
  return sy === ey ? `${sy}.${sm} — ${em}` : `${s} — ${e}`;
}

export function getMonthSpanCount(j: Pick<JourneyRecord, 'startDate' | 'endDate'>): number {
  if (!j.startDate || !j.endDate || j.startDate === j.endDate) return 1;
  const [sy, sm] = j.startDate.split('-').map(Number);
  const [ey, em] = j.endDate.split('-').map(Number);
  if (!sy || !sm || !ey || !em) return 1;
  return Math.max(1, (ey - sy) * 12 + (em - sm) + 1);
}

export function isCountryLiving(state: TravelWorkspaceState, country: string): boolean {
  if (state.livingPlaces.countries[country] === true) return true;
  if (state.livingPlaces.countries[country] === false) return false;
  return state.journeys.some(
    (j) => j.tripType === 'Living & Base' && (j.countries || []).includes(country),
  );
}

export function getLivingCitiesSet(state: TravelWorkspaceState, country: string): Set<string> {
  const set = new Set<string>();
  for (const j of state.journeys) {
    if (j.tripType === 'Living & Base') {
      for (const st of j.stops || []) {
        if (st.country === country) {
          for (const c of st.cities || []) {
            if (c.trim()) set.add(c.trim().toLowerCase());
          }
        }
      }
    }
  }
  const manual = state.livingPlaces.cities[country] || {};
  for (const [k, v] of Object.entries(manual)) {
    if (v) set.add(k.toLowerCase());
    else set.delete(k.toLowerCase());
  }
  return set;
}

export function isCountryVisited(state: TravelWorkspaceState, country: string): boolean {
  if (isCountryLiving(state, country)) return true;
  if (state.manualChecks.countries[country] === false) return false;
  if (state.manualChecks.countries[country] === true) return true;
  return state.journeys.some(
    (j) => j.visitedCountry !== false && (j.countries || []).includes(country),
  );
}

export function getVisitedCitiesSet(state: TravelWorkspaceState, country: string): Set<string> {
  const set = new Set<string>();
  for (const j of state.journeys) {
    if (j.visitedCity !== false) {
      for (const st of j.stops || []) {
        if (st.country === country) {
          for (const c of st.cities || []) {
            if (c.trim()) set.add(c.trim().toLowerCase());
          }
        }
      }
    }
  }
  const manual = state.manualChecks.cities[country] || {};
  for (const [k, v] of Object.entries(manual)) {
    if (v) set.add(k.toLowerCase());
    else set.delete(k.toLowerCase());
  }
  for (const c of getLivingCitiesSet(state, country)) {
    set.add(c);
  }
  return set;
}

export function getCitiesForCountry(state: TravelWorkspaceState, country: string): string[] {
  const base = CATALOG_BY_COUNTRY[country]?.cities ? [...CATALOG_BY_COUNTRY[country].cities] : [];
  const seen = new Set(base.map((c) => c.toLowerCase()));

  for (const c of state.customCities[country] || []) {
    const t = c.trim();
    if (t && !seen.has(t.toLowerCase())) {
      base.push(t);
      seen.add(t.toLowerCase());
    }
  }

  for (const j of state.journeys) {
    for (const st of j.stops || []) {
      if (st.country === country) {
        for (const c of st.cities || []) {
          const t = c.trim();
          if (t && !seen.has(t.toLowerCase())) {
            base.push(t);
            seen.add(t.toLowerCase());
          }
        }
      }
    }
  }

  return base;
}

export function filterJourneys(
  journeys: JourneyRecord[],
  query: string,
  themeLabels: Record<string, string>,
): JourneyRecord[] {
  const q = query.trim().toLowerCase();
  if (!q) return journeys;
  return journeys.filter((j) => {
    const themeLabel = themeLabels[j.tripType] || '';
    const diaryText = (j.diaryEntries || [])
      .map((d) => `${d.dayLabel} ${d.location || ''} ${d.title} ${d.content}`)
      .join(' ');
    const hay = [
      j.title,
      (j.countries || []).join(' '),
      (j.countriesKr || []).join(' '),
      (j.continents || []).join(' '),
      (j.cities || []).join(' '),
      j.companion,
      j.tripType,
      themeLabel,
      j.memo,
      (j.highlights || []).join(' '),
      diaryText,
      j.startDate,
      j.endDate,
      j.exactStartDate || '',
    ]
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });
}

export function computeFootprintStats(state: TravelWorkspaceState): FootprintStats {
  const visitedCountrySet = new Set<string>();
  const livingCountrySet = new Set<string>();
  const citySet = new Set<string>();
  const livingCitySet = new Set<string>();
  const continentCountries: Record<string, Set<string>> = {};
  const continentCities: Record<string, Set<string>> = {};
  const countryTripCounts: Record<string, number> = {};
  const countryLastDate: Record<string, string> = {};

  const allCountries = new Set<string>(WORLD_CATALOG.map((c) => c.country));
  for (const j of state.journeys) {
    for (const c of j.countries || []) allCountries.add(c);
  }

  let multiCountryCount = 0;
  let diaryEntryCount = 0;

  for (const j of state.journeys) {
    if ((j.countries || []).length > 1) multiCountryCount++;
    diaryEntryCount += (j.diaryEntries || []).length;
    for (const c of j.countries || []) {
      countryTripCounts[c] = (countryTripCounts[c] || 0) + 1;
      const dateStr = j.exactStartDate || j.startDate || '';
      if (!countryLastDate[c] || dateStr > countryLastDate[c]) {
        countryLastDate[c] = dateStr;
      }
    }
  }

  const countrySummaries: CountryFootprintItem[] = [];

  for (const country of allCountries) {
    const cat = CATALOG_BY_COUNTRY[country];
    const cont: ContinentKey = cat?.continent || 'Asia';
    const living = isCountryLiving(state, country);
    const visited = isCountryVisited(state, country);
    const vSet = getVisitedCitiesSet(state, country);
    const lSet = getLivingCitiesSet(state, country);
    const allCountryCities = getCitiesForCountry(state, country);

    const visitedCities = allCountryCities.filter((ct) => vSet.has(ct.toLowerCase()));
    const livingCities = allCountryCities.filter((ct) => lSet.has(ct.toLowerCase()));

    if (living) livingCountrySet.add(country);
    if (visited) {
      visitedCountrySet.add(country);
      if (!continentCountries[cont]) continentCountries[cont] = new Set();
      continentCountries[cont].add(country);
    }
    for (const c of vSet) {
      citySet.add(`${country}::${c}`);
      if (!continentCities[cont]) continentCities[cont] = new Set();
      continentCities[cont].add(`${country}::${c}`);
    }
    for (const c of lSet) {
      livingCitySet.add(`${country}::${c}`);
    }

    if (visited || living || visitedCities.length > 0) {
      countrySummaries.push({
        country,
        countryKr: cat?.countryKr || COUNTRY_KR_DICT[country] || country,
        continent: cont,
        visited,
        living,
        tripCount: countryTripCounts[country] || 0,
        visitedCities,
        livingCities,
        totalCatalogCities: allCountryCities.length,
        lastVisitDate: countryLastDate[country] || '',
      });
    }
  }

  countrySummaries.sort((a, b) => {
    if (b.tripCount !== a.tripCount) return b.tripCount - a.tripCount;
    if (b.visitedCities.length !== a.visitedCities.length) {
      return b.visitedCities.length - a.visitedCities.length;
    }
    return a.countryKr.localeCompare(b.countryKr, 'ko');
  });

  const years = state.journeys.map((j) => Number(j.year)).filter((y) => Number.isFinite(y) && y > 0);
  const countryCount = visitedCountrySet.size;
  const worldPct = Math.min(100, (countryCount / UN_TOTAL_COUNTRIES) * 100);

  return {
    countryCount,
    unCountryCount: Math.min(UN_TOTAL_COUNTRIES, countryCount),
    worldPct,
    cityCount: citySet.size,
    livingCountryCount: livingCountrySet.size,
    livingCityCount: livingCitySet.size,
    tripCount: state.journeys.length,
    diaryEntryCount,
    multiCountryCount,
    continentCount: Object.keys(continentCountries).length,
    continentCountries,
    continentCities,
    countryTripCounts,
    visitedCountrySet,
    livingCountrySet,
    countrySummaries,
    minYear: years.length ? Math.min(...years) : new Date().getFullYear(),
    maxYear: years.length ? Math.max(...years) : new Date().getFullYear(),
  };
}

export function buildShareableFootprintSummary(
  state: TravelWorkspaceState,
  stats: FootprintStats,
): string {
  const lines: string[] = [
    `🌍 ${state.profile.passportTitle} (${state.profile.handle})`,
    `━━━━━━━━━━━━━━━━━━━━━━`,
    `• 방문 국가: ${stats.countryCount}개국 (UN 195개국 기준 ${stats.worldPct.toFixed(1)}%)`,
    `• 방문 도시·스팟: ${stats.cityCount}개 도시`,
    `• 완주 대륙: ${stats.continentCount} / 6 대륙`,
    `• 누적 여정: ${stats.tripCount}회 (${stats.minYear}~${stats.maxYear}, 다국가 ${stats.multiCountryCount}회)`,
    '',
  ];

  for (const cont of CONTINENT_ORDER) {
    const items = stats.countrySummaries.filter((c) => c.continent === cont && c.visited);
    if (!items.length) continue;
    const meta = CONTINENT_META[cont];
    const contCityCnt = stats.continentCities[cont]?.size || 0;
    lines.push(`${meta.emoji} ${meta.kr} — ${items.length}개국 · ${contCityCnt}개 도시`);
    for (const item of items) {
      const citiesStr = item.visitedCities.length ? `: ${item.visitedCities.join(', ')}` : '';
      const livTag = item.living ? ' [🏠거주]' : '';
      const tripTag = item.tripCount ? ` (${item.tripCount}회)` : '';
      lines.push(`  - ${item.countryKr}${livTag}${tripTag}${citiesStr}`);
    }
    lines.push('');
  }

  lines.push(`Generated by WorldPrint · ${state.lastUpdated}`);
  return lines.join('\n');
}
