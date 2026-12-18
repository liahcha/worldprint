import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const legacyHtmlPath = path.join(rootDir, 'Liah Travel Log v0.12.html');

if (!fs.existsSync(legacyHtmlPath)) {
  console.error(`Legacy HTML not found at: ${legacyHtmlPath}`);
  process.exit(1);
}

const html = fs.readFileSync(legacyHtmlPath, 'utf-8');

// 1. Extract DEFAULT_COVER_IMG -> public/images/default-cover.jpg
const coverMatch = html.match(/const DEFAULT_COVER_IMG = "(data:image\/([^;]+);base64,([^"]+))";/);
if (!coverMatch) {
  throw new Error('Could not locate DEFAULT_COVER_IMG in legacy HTML');
}
const publicImagesDir = path.join(rootDir, 'public', 'images');
const seedImagesDir = path.join(publicImagesDir, 'seed');
fs.mkdirSync(seedImagesDir, { recursive: true });

const defaultCoverBuf = Buffer.from(coverMatch[3], 'base64');
fs.writeFileSync(path.join(publicImagesDir, 'default-cover.jpg'), defaultCoverBuf);
console.log(`Extracted default-cover.jpg (${(defaultCoverBuf.length / 1024).toFixed(1)} KB)`);

// 2. Extract INITIAL_JOURNEYS
const journeysMatch = html.match(/const INITIAL_JOURNEYS = (\[[\s\S]*?\]);\s*const WORLD_CATALOG/);
if (!journeysMatch) {
  throw new Error('Could not locate INITIAL_JOURNEYS in legacy HTML');
}
const rawJourneys = JSON.parse(journeysMatch[1]);

let extractedPhotoCount = 0;
const normalizedJourneys = rawJourneys.map((j) => {
  const photos = (Array.isArray(j.photos) ? j.photos : []).map((p, idx) => {
    const dataUrlMatch = String(p).match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
    if (dataUrlMatch) {
      const ext = dataUrlMatch[1] === 'jpeg' ? 'jpg' : dataUrlMatch[1];
      const fileName = `${j.id.toLowerCase()}-${idx + 1}.${ext}`;
      const outPath = path.join(seedImagesDir, fileName);
      fs.writeFileSync(outPath, Buffer.from(dataUrlMatch[2], 'base64'));
      extractedPhotoCount++;
      return `images/seed/${fileName}`;
    }
    return p;
  });

  return {
    id: j.id,
    tripNo: Number(j.tripNo) || 0,
    title: String(j.title || ''),
    startDate: String(j.startDate || ''),
    endDate: String(j.endDate || j.startDate || ''),
    year: Number(j.year) || Number(String(j.startDate || '2026').slice(0, 4)) || 2026,
    continents: Array.isArray(j.continents) ? j.continents : [],
    countries: Array.isArray(j.countries) ? j.countries : [],
    countriesKr: Array.isArray(j.countriesKr) ? j.countriesKr : [],
    stops: Array.isArray(j.stops) ? j.stops : [],
    cities: Array.isArray(j.cities) ? j.cities : [],
    tripType: String(j.tripType || 'Leisure'),
    companion: String(j.companion || ''),
    memo: String(j.memo || ''),
    photos,
    diaryEntries: [],
    highlights: [],
    visitedCountry: j.visitedCountry !== false,
    visitedCity: j.visitedCity !== false,
    lastUpdated: String(j.lastUpdated || '2026-11-19'),
  };
});

console.log(`Extracted ${normalizedJourneys.length} journeys and ${extractedPhotoCount} embedded seed photos`);

// 3. Extract WORLD_CATALOG
const catalogMatch = html.match(/const WORLD_CATALOG = (\[[\s\S]*?\]);\s*const CATALOG_BY_COUNTRY/);
if (!catalogMatch) {
  throw new Error('Could not locate WORLD_CATALOG in legacy HTML');
}
const worldCatalog = JSON.parse(catalogMatch[1]);
const totalCities = worldCatalog.reduce((acc, c) => acc + (c.cities?.length || 0), 0);
console.log(`Extracted WORLD_CATALOG: ${worldCatalog.length} countries/territories, ${totalCities} cities`);

// 4. Write clean JSON & typed TS wrappers in src/data/
const srcDataDir = path.join(rootDir, 'src', 'data');
fs.mkdirSync(srcDataDir, { recursive: true });

fs.writeFileSync(
  path.join(srcDataDir, 'worldCatalog.json'),
  JSON.stringify(worldCatalog, null, 2) + '\n',
  'utf-8',
);

fs.writeFileSync(
  path.join(srcDataDir, 'liahSeedJourneys.json'),
  JSON.stringify(normalizedJourneys, null, 2) + '\n',
  'utf-8',
);

console.log('Done writing src/data/worldCatalog.json and src/data/liahSeedJourneys.json');
