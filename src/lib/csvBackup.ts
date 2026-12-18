import { APP_VERSION, CATALOG_BY_COUNTRY, COUNTRY_KR_DICT } from '../data/catalog';
import type { ContinentKey, JourneyRecord, TravelWorkspaceState } from '../types/travel';

export const CSV_HEADERS = [
  'Trip_ID',
  'Trip_No',
  'Title',
  'Start_Date',
  'End_Date',
  'Continents',
  'Countries',
  'Countries_KR',
  'Visited_Cities',
  'Country_Count',
  'Trip_Type',
  'Companion',
  'Memo',
  'Photo_URLs',
  'Last_Updated',
];

function csvEscape(v: unknown): string {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function buildJourneysCsv(journeys: JourneyRecord[], lastUpdated: string): string {
  const lines = [CSV_HEADERS.join(',')];
  for (const j of journeys) {
    const row = [
      j.id,
      j.tripNo || '',
      j.title,
      j.startDate,
      j.endDate,
      (j.continents || []).join(' | '),
      (j.countries || []).join(' | '),
      (j.countriesKr || []).join(' | '),
      (j.cities || []).join(', '),
      (j.countries || []).length,
      j.tripType || '',
      j.companion || '',
      (j.memo || '').replace(/\n/g, ' / '),
      (j.photos || []).filter((p) => String(p).startsWith('http')).join(' | '),
      `${lastUpdated} (${APP_VERSION})`,
    ];
    lines.push(row.map(csvEscape).join(','));
  }
  return '\uFEFF' + lines.join('\n');
}

export function parseCsvText(text: string): string[][] {
  const rows: string[][] = [];
  let cur = '';
  let inQ = false;
  let row: string[] = [];

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQ) {
      if (ch === '"' && text[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQ = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQ = true;
    } else if (ch === ',') {
      row.push(cur);
      cur = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cur);
      cur = '';
      if (row.some((c) => c.trim())) rows.push(row);
      row = [];
    } else {
      cur += ch;
    }
  }
  if (cur || row.length) {
    row.push(cur);
    if (row.some((c) => c.trim())) rows.push(row);
  }
  return rows;
}

export function parseJourneysFromCsv(text: string, fallbackUpdated: string): JourneyRecord[] {
  const rows = parseCsvText(text);
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim().replace(/^\uFEFF/, ''));

  return rows.slice(1).map((cols, idx) => {
    const obj = Object.fromEntries(headers.map((h, i) => [h, (cols[i] || '').trim()]));
    const countries = (obj.Countries || '')
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);
    const countriesKr = (obj.Countries_KR || '')
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);
    const cities = (obj.Visited_Cities || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const stops = countries.map((c, ci) => ({
      continent: (CATALOG_BY_COUNTRY[c]?.continent || 'Asia') as ContinentKey,
      country: c,
      countryKr: countriesKr[ci] || COUNTRY_KR_DICT[c] || c,
      cities: ci === 0 ? cities : [],
      note: '',
    }));

    const continents = (obj.Continents || '')
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean) as ContinentKey[];

    return {
      id: obj.Trip_ID || `TRP-IMP-${idx + 1}`,
      tripNo: Number(obj.Trip_No) || idx + 1,
      title: obj.Title || '여행 여정',
      startDate: obj.Start_Date || '2026-01',
      endDate: obj.End_Date || obj.Start_Date || '2026-01',
      year: Number((obj.Start_Date || '2026').slice(0, 4)) || 2026,
      continents: continents.length ? continents : Array.from(new Set(stops.map((s) => s.continent))),
      countries,
      countriesKr: countriesKr.length ? countriesKr : stops.map((s) => s.countryKr),
      stops,
      cities,
      tripType: obj.Trip_Type || 'Leisure',
      companion: obj.Companion || '',
      memo: obj.Memo || '',
      photos: obj.Photo_URLs
        ? obj.Photo_URLs.split('|')
            .map((u) => u.trim())
            .filter(Boolean)
        : [],
      diaryEntries: [],
      highlights: [],
      visitedCountry: true,
      visitedCity: true,
      lastUpdated: obj.Last_Updated || fallbackUpdated,
    };
  });
}

export function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportWorkspaceJson(state: TravelWorkspaceState): void {
  const payload = JSON.stringify(state, null, 2);
  triggerDownload(
    payload,
    `WorldPrint_${state.profile.handle.replace('@', '')}_${state.lastUpdated}.json`,
    'application/json;charset=utf-8;',
  );
}

export const GAS_SCRIPT_TEMPLATE = `function doGet() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Trip_Journeys');
  const rows = sheet.getDataRange().getValues();
  const headers = rows.shift();
  const data = rows.map(r => Object.fromEntries(headers.map((h, i) => [h, r[i]])));
  return ContentService.createTextOutput(JSON.stringify({ version: 'v1.0', journeys: data })).setMimeType(ContentService.MimeType.JSON);
}
function doPost(e) {
  const payload = JSON.parse(e.postData.contents);
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Trip_Journeys');
  const headers = ['Trip_ID','Trip_No','Title','Start_Date','End_Date','Continents','Countries','Countries_KR','Visited_Cities','Country_Count','Trip_Type','Companion','Memo','Photo_URLs','Last_Updated'];
  sheet.clearContents(); sheet.appendRow(headers);
  payload.journeys.forEach(j => sheet.appendRow([
    j.id, j.tripNo||'', j.title||'', j.startDate||'', j.endDate||'', (j.continents||[]).join(' | '),
    (j.countries||[]).join(' | '), (j.countriesKr||[]).join(' | '), (j.cities||[]).join(', '),
    (j.countries||[]).length, j.tripType||'', j.companion||'', (j.memo||'').replace(/\\n/g,' / '),
    (j.photos||[]).filter(u => String(u).startsWith('http')).join(' | '), j.lastUpdated||''
  ]));
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}`;
