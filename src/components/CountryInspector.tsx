import { useState } from 'react';
import {
  CATALOG_BY_COUNTRY,
  CONTINENT_META,
  COUNTRY_KR_DICT,
  THEME_MAP,
  resolveAssetUrl,
} from '../data/catalog';
import {
  formatDateRange,
  getCitiesForCountry,
  getLivingCitiesSet,
  getVisitedCitiesSet,
  isCountryLiving,
  isCountryVisited,
} from '../lib/stats';
import type { JourneyRecord, TravelWorkspaceState } from '../types/travel';

interface CountryInspectorProps {
  countryName: string;
  workspace: TravelWorkspaceState;
  filteredJourneys: JourneyRecord[];
  searchQuery: string;
  cityPickMode: 'visited' | 'living';
  onChangeCityPickMode: (mode: 'visited' | 'living') => void;
  onToggleCountryVisited: (country: string, checked: boolean) => void;
  onToggleCountryLiving: (country: string, checked: boolean) => void;
  onToggleCityStatus: (country: string, city: string) => void;
  onAddCustomCity: (country: string, city: string) => void;
  onAddJourneyForCountry: (country: string) => void;
  onOpenJourneyInDiary: (journeyId: string) => void;
  onOpenLightbox: (src: string) => void;
}

export function CountryInspector({
  countryName,
  workspace,
  filteredJourneys,
  searchQuery,
  cityPickMode,
  onChangeCityPickMode,
  onToggleCountryVisited,
  onToggleCountryLiving,
  onToggleCityStatus,
  onAddCustomCity,
  onAddJourneyForCountry,
  onOpenJourneyInDiary,
  onOpenLightbox,
}: CountryInspectorProps) {
  const [newCity, setNewCity] = useState('');

  const cat = CATALOG_BY_COUNTRY[countryName];
  const krName = cat?.countryKr || COUNTRY_KR_DICT[countryName] || countryName;
  const continent = cat?.continent || 'Asia';
  const contKr = CONTINENT_META[continent]?.kr || continent;

  const isVisited = isCountryVisited(workspace, countryName);
  const isLiving = isCountryLiving(workspace, countryName);
  const allCities = getCitiesForCountry(workspace, countryName);
  const visitedCitiesSet = getVisitedCitiesSet(workspace, countryName);
  const livingCitiesSet = getLivingCitiesSet(workspace, countryName);

  const countryJourneys = (searchQuery.trim() ? filteredJourneys : workspace.journeys)
    .filter((j) => (j.countries || []).includes(countryName))
    .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));

  const allPhotos: string[] = [];
  for (const j of workspace.journeys) {
    if ((j.countries || []).includes(countryName)) {
      for (const p of j.photos || []) {
        if (p) allPhotos.push(p);
      }
    }
  }
  const heroImg = resolveAssetUrl(allPhotos[0]);

  const handleAddCity = () => {
    if (!newCity.trim()) return;
    onAddCustomCity(countryName, newCity.trim());
    setNewCity('');
  };

  return (
    <div>
      {/* Hero Banner */}
      <div className="relative h-36 bg-[#F2EFE9] overflow-hidden">
        <img
          src={heroImg}
          alt={`${krName} 대표 사진`}
          onClick={() => onOpenLightbox(heroImg)}
          className="w-full h-full object-cover cursor-pointer hover:scale-[1.02] transition duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent pointer-events-none" />
        <div className="absolute bottom-3 left-4 right-4 text-white">
          <div className="flex items-center gap-1.5 mb-1">
            <span className="px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-sm text-[10px] font-bold">
              {contKr}
            </span>
            {isLiving && (
              <span className="px-2 py-0.5 rounded-full bg-[#4361EE] text-white text-[10px] font-extrabold">
                🏠 거주 지역
              </span>
            )}
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-lg font-extrabold leading-tight">{krName}</h3>
            <span className="text-xs font-semibold text-white/85">{countryName}</span>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Visited / Living toggles + Quick Add */}
        <div className="p-3 rounded-2xl bg-[#FAF9F6] border border-[#E8E5DE] space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label
              className={`inline-flex items-center gap-2 text-xs font-extrabold cursor-pointer ${
                isVisited ? 'text-[#C9462C]' : 'text-[#43525B]'
              }`}
            >
              <input
                type="checkbox"
                checked={isVisited}
                onChange={(e) => onToggleCountryVisited(countryName, e.target.checked)}
                className="w-4 h-4 accent-[#E86A4A]"
              />
              <span>다녀온 국가</span>
            </label>

            <label
              className={`inline-flex items-center gap-2 text-xs font-extrabold cursor-pointer ${
                isLiving ? 'text-[#4361EE]' : 'text-[#43525B]'
              }`}
            >
              <input
                type="checkbox"
                checked={isLiving}
                onChange={(e) => onToggleCountryLiving(countryName, e.target.checked)}
                className="w-4 h-4 accent-[#4361EE]"
              />
              <span>🏠 거주 지역</span>
            </label>
          </div>

          <button
            type="button"
            onClick={() => onAddJourneyForCountry(countryName)}
            className="w-full py-2 rounded-xl bg-[#141C21] hover:bg-[#0D6E7A] text-white text-xs font-extrabold transition"
          >
            + {krName} 새 여행 일기 기록
          </button>
        </div>

        {/* City Checklist Chips */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="text-xs font-extrabold text-[#43525B]">
              도시 체크 ({visitedCitiesSet.size}/{allCities.length})
            </p>
            <div className="inline-flex rounded-lg bg-[#F4F2ED] p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => onChangeCityPickMode('visited')}
                className={`px-2 py-0.5 rounded-md transition ${
                  cityPickMode === 'visited' ? 'bg-[#0D6E7A] text-white' : 'text-[#606F78]'
                }`}
              >
                ✓ 방문
              </button>
              <button
                type="button"
                onClick={() => onChangeCityPickMode('living')}
                className={`px-2 py-0.5 rounded-md transition ${
                  cityPickMode === 'living' ? 'bg-[#4361EE] text-white' : 'text-[#606F78]'
                }`}
              >
                🏠 거주
              </button>
            </div>
          </div>

          <div className="max-h-48 overflow-y-auto flex flex-wrap gap-1.5 p-2.5 rounded-2xl bg-[#FAF9F6] border border-[#EFECE6]">
            {allCities.map((city) => {
              const isLiv = livingCitiesSet.has(city.toLowerCase());
              const checked = visitedCitiesSet.has(city.toLowerCase());
              const cls = isLiv
                ? 'bg-[#4361EE] text-white border-[#4361EE] shadow-xs'
                : checked
                  ? 'bg-[#0D6E7A] text-white border-[#0D6E7A] shadow-xs'
                  : 'bg-white text-[#606F78] border-[#DCD8CF] hover:border-[#0D6E7A]';

              return (
                <button
                  key={city}
                  type="button"
                  onClick={() => onToggleCityStatus(countryName, city)}
                  className={`px-2.5 py-1 rounded-full text-xs font-bold transition border ${cls}`}
                >
                  {isLiv ? '🏠 ' : checked ? '✓ ' : '+ '}
                  {city}
                </button>
              );
            })}
          </div>

          <div className="flex gap-1.5">
            <input
              type="text"
              value={newCity}
              onChange={(e) => setNewCity(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCity();
                }
              }}
              placeholder="새 도시·스팟 직접 추가..."
              className="flex-1 px-3 py-2 text-xs bg-white border border-[#E8E5DE] rounded-xl focus:border-[#0D6E7A] outline-none"
            />
            <button
              type="button"
              onClick={handleAddCity}
              className="px-3 py-2 rounded-xl bg-[#E6F4F6] hover:bg-[#D5ECEF] text-[#0D6E7A] text-xs font-bold"
            >
              추가
            </button>
          </div>
        </div>

        {/* Related Journeys */}
        <div className="space-y-2.5 pt-2 border-t border-[#EFECE6]">
          <p className="text-xs font-extrabold text-[#141C21]">관련 여행 일기 ({countryJourneys.length}건)</p>
          {countryJourneys.length > 0 ? (
            countryJourneys.map((j) => {
              const tm = THEME_MAP[j.tripType] || { emoji: '✈️', label: j.tripType || '자유여행' };
              const stop = (j.stops || []).find((s) => s.country === countryName);
              return (
                <div
                  key={j.id}
                  className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E8E5DE] space-y-2 hover:border-[#0D6E7A]/45 transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md bg-[#141C21] text-white text-[10px] font-bold">
                          {formatDateRange(j)}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            j.tripType === 'Living & Base'
                              ? 'bg-[#EEF2FF] text-[#4361EE]'
                              : 'bg-[#E6F4F6] text-[#0D6E7A]'
                          }`}
                        >
                          {tm.emoji} {tm.label}
                        </span>
                        {(j.countries || []).length > 1 && (
                          <span className="px-1.5 py-0.5 rounded-md bg-[#FFF0EC] text-[#C9462C] text-[10px] font-bold">
                            {j.countries.length}개국
                          </span>
                        )}
                      </div>
                      <h4 className="text-xs font-extrabold text-[#141C21] mt-1.5">{j.title}</h4>
                      <p className="text-[11px] font-semibold text-[#606F78] mt-0.5">
                        {(stop?.cities || j.cities || []).join(', ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenJourneyInDiary(j.id)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-[#E8E5DE] hover:border-[#0D6E7A] text-[11px] font-bold text-[#0D6E7A] shrink-0"
                    >
                      일기 보기
                    </button>
                  </div>
                  {j.companion && (
                    <div className="text-[11px] text-[#0D6E7A] font-semibold">👥 {j.companion}</div>
                  )}
                  {j.memo && (
                    <p className="text-xs text-[#38464E] line-clamp-2 leading-relaxed bg-white p-2.5 rounded-xl border border-[#EFECE6]">
                      {j.memo}
                    </p>
                  )}
                </div>
              );
            })
          ) : (
            <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-dashed border-[#D6D3CC] text-center space-y-2">
              <p className="text-xs font-semibold text-[#606F78]">
                아직 {krName}의 여행 일기가 없습니다.
              </p>
              <button
                type="button"
                onClick={() => onAddJourneyForCountry(countryName)}
                className="px-3.5 py-2 rounded-xl bg-[#0D6E7A] text-white text-xs font-bold hover:bg-[#09525B] transition"
              >
                + {krName} 첫 일기 쓰기
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
