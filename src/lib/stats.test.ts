import { describe, expect, it } from 'vitest';
import { WORLD_CATALOG, createInitialLiahState } from '../data/catalog';
import { buildJourneysCsv, parseJourneysFromCsv } from './csvBackup';
import { buildShareableFootprintSummary, computeFootprintStats } from './stats';

describe('WorldPrint domain stats & Liah initial seed integrity', () => {
  it('loads the complete 201-country, 1,945-city catalog', () => {
    expect(WORLD_CATALOG.length).toBe(201);
    const totalCities = WORLD_CATALOG.reduce((sum, c) => sum + c.cities.length, 0);
    expect(totalCities).toBe(1945);
  });

  it('computes exact baseline metrics for Liah 59 journeys', () => {
    const state = createInitialLiahState();
    const stats = computeFootprintStats(state);

    expect(stats.tripCount).toBe(59);
    expect(stats.countryCount).toBe(41);
    expect(stats.cityCount).toBe(186);
    expect(stats.continentCount).toBe(6);
    expect(stats.multiCountryCount).toBe(11);
    expect(stats.minYear).toBe(2006);
    expect(stats.maxYear).toBe(2026);
    expect(stats.worldPct).toBeCloseTo((41 / 195) * 100, 2);
  });

  it('counts manual living & visited toggles accurately', () => {
    const state = createInitialLiahState();
    state.livingPlaces.countries['South Korea'] = true;
    state.livingPlaces.cities['South Korea'] = { seoul: true };

    const stats = computeFootprintStats(state);
    expect(stats.livingCountryCount).toBe(1);
    expect(stats.livingCityCount).toBe(1);
    expect(stats.visitedCountrySet.has('South Korea')).toBe(true);
  });

  it('generates shareable footprint summary & supports CSV round-trip', () => {
    const state = createInitialLiahState();
    const stats = computeFootprintStats(state);
    const summary = buildShareableFootprintSummary(state, stats);

    expect(summary).toContain('41개국');
    expect(summary).toContain('186개 도시');

    const csv = buildJourneysCsv(state.journeys, state.lastUpdated);
    const parsed = parseJourneysFromCsv(csv, state.lastUpdated);
    expect(parsed.length).toBe(59);
    expect(parsed[0].id).toBe('TRP-001');
  });
});
