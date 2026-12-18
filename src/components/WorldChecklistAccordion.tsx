import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { CONTINENT_META, CONTINENT_ORDER, WORLD_CATALOG } from '../data/catalog';
import {
  getCitiesForCountry,
  getLivingCitiesSet,
  getVisitedCitiesSet,
  isCountryLiving,
  isCountryVisited,
} from '../lib/stats';
import type { ContinentKey, TravelWorkspaceState } from '../types/travel';

type ChecklistFilter = 'ALL' | 'VISITED' | 'LIVING' | 'UNVISITED';

interface WorldChecklistAccordionProps {
  workspace: TravelWorkspaceState;
  globalSearch: string;
  mobilePreview: boolean;
  cityPickMode: 'visited' | 'living';
  onChangeCityPickMode: (mode: 'visited' | 'living') => void;
  onToggleCountryVisited: (country: string, checked: boolean) => void;
  onToggleCountryLiving: (country: string, checked: boolean) => void;
  onToggleCityStatus: (country: string, city: string) => void;
  onAddCustomCity: (country: string, city: string) => void;
  onSelectCountryOnMap: (country: string, openMobileSheet: boolean) => void;
  onAddJourneyForCountry: (country: string) => void;
}

export function WorldChecklistAccordion({
  workspace,
  globalSearch,
  mobilePreview,
  cityPickMode,
  onChangeCityPickMode,
  onToggleCountryVisited,
  onToggleCountryLiving,
  onToggleCityStatus,
  onAddCustomCity,
  onSelectCountryOnMap,
  onAddJourneyForCountry,
}: WorldChecklistAccordionProps) {
  const [filter, setFilter] = useState<ChecklistFilter>('ALL');
  const [localSearch, setLocalSearch] = useState('');
  const [expandedContinents, setExpandedContinents] = useState<Record<string, boolean>>({
    Asia: true,
  });
  const [expandedCountries, setExpandedCountries] = useState<Record<string, boolean>>({});
  const [countryCityFilter, setCountryCityFilter] = useState<Record<string, string>>({});
  const [inlineCityDraft, setInlineCityDraft] = useState<Record<string, string>>({});

  const q = (localSearch || globalSearch).trim().toLowerCase();

  const toggleContinent = (cont: ContinentKey) => {
    setExpandedContinents((prev) => ({ ...prev, [cont]: !prev[cont] }));
  };

  const toggleCountryExpand = (country: string) => {
    setExpandedCountries((prev) => ({ ...prev, [country]: !prev[country] }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    for (const c of CONTINENT_ORDER) next[c] = true;
    setExpandedContinents(next);
  };

  const collapseAll = () => {
    setExpandedContinents({});
    setExpandedCountries({});
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E8E5DE] shadow-[0_2px_12px_rgba(0,0,0,0.03)] overflow-hidden">
      {/* Header Controls */}
      <div className="p-4 border-b border-[#EFECE6] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-[#141C21]">
              전세계 국가 · 도시 체크리스트
            </h2>
            <p className="text-xs text-[#606F78] mt-0.5">
              201개 국가/지역 · 1,945개 도시 — 도시를 연속 클릭해 발자국을 바로 체크하세요.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={expandAll}
              className="px-2.5 py-1.5 rounded-lg bg-[#F5F3EE] hover:bg-[#EAE6DD] text-[11px] font-bold text-[#43525B]"
            >
              모두 펼치기
            </button>
            <button
              type="button"
              onClick={collapseAll}
              className="px-2.5 py-1.5 rounded-lg bg-[#F5F3EE] hover:bg-[#EAE6DD] text-[11px] font-bold text-[#43525B]"
            >
              모두 접기
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-[#F5F3EE] p-0.5">
            {(
              [
                ['ALL', '전체'],
                ['VISITED', '방문'],
                ['LIVING', '🏠 거주'],
                ['UNVISITED', '미방문'],
              ] as const
            ).map(([key, label]) => {
              const active = filter === key;
              const activeCls =
                key === 'LIVING' ? 'bg-[#4361EE] text-white shadow-xs' : 'bg-[#0D6E7A] text-white shadow-xs';
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                    active ? activeCls : 'text-[#606F78] hover:text-[#141C21]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex-1 min-w-[150px]">
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="나라·도시 빠른 찾기..."
              className="w-full px-3 py-1.5 text-xs bg-[#FAF9F6] border border-[#E8E5DE] focus:border-[#0D6E7A] rounded-xl outline-none"
            />
          </div>
        </div>
      </div>

      {/* Continent Accordions */}
      <div className="divide-y divide-[#EFECE6]">
        {CONTINENT_ORDER.map((cont) => {
          const meta = CONTINENT_META[cont];
          const allInCont = WORLD_CATALOG.filter((c) => c.continent === cont);
          const visitedInCont = allInCont.filter((c) => isCountryVisited(workspace, c.country)).length;
          const pct = allInCont.length ? Math.round((visitedInCont / allInCont.length) * 100) : 0;

          const filteredCountries = allInCont
            .filter((c) => {
              const vis = isCountryVisited(workspace, c.country);
              const liv = isCountryLiving(workspace, c.country);
              if (filter === 'VISITED' && !vis) return false;
              if (filter === 'UNVISITED' && vis) return false;
              if (filter === 'LIVING' && !liv) return false;
              if (q) {
                const citiesStr = getCitiesForCountry(workspace, c.country).join(' ').toLowerCase();
                return (
                  c.country.toLowerCase().includes(q) ||
                  c.countryKr.toLowerCase().includes(q) ||
                  citiesStr.includes(q)
                );
              }
              return true;
            })
            .sort((a, b) => {
              const la = isCountryLiving(workspace, a.country)
                ? 0
                : isCountryVisited(workspace, a.country)
                  ? 1
                  : 2;
              const lb = isCountryLiving(workspace, b.country)
                ? 0
                : isCountryVisited(workspace, b.country)
                  ? 1
                  : 2;
              if (la !== lb) return la - lb;
              return a.countryKr.localeCompare(b.countryKr, 'ko');
            });

          const isOpen = Boolean(expandedContinents[cont]) || Boolean(q && filteredCountries.length > 0);

          return (
            <div key={cont}>
              <button
                type="button"
                onClick={() => toggleContinent(cont)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAF9F6] transition text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-lg">{meta.emoji}</span>
                  <span className="text-sm font-extrabold text-[#141C21]">{meta.kr}</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                      visitedInCont ? 'bg-[#FFF0EC] text-[#C9462C]' : 'bg-[#F0EFEA] text-[#7D8C95]'
                    }`}
                  >
                    {visitedInCont} / {allInCont.length}
                  </span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="hidden sm:flex items-center gap-2">
                    <div className="w-20 h-1.5 bg-[#EFECE6] rounded-full overflow-hidden">
                      <div className="h-full bg-[#E86A4A] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-xs font-bold text-[#606F78] w-8 text-right">{pct}%</span>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-[#606F78] transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  />
                </div>
              </button>

              {isOpen && (
                filteredCountries.length > 0 ? (
                  <div
                    className={`px-3 sm:px-4 pb-3.5 pt-2 grid gap-2.5 bg-[#FAF9F6] ${
                      mobilePreview ? 'grid-cols-1' : 'grid-cols-1 xl:grid-cols-2'
                    }`}
                  >
                    {filteredCountries.map((c) => {
                      const vis = isCountryVisited(workspace, c.country);
                      const liv = isCountryLiving(workspace, c.country);
                      const vCities = getVisitedCitiesSet(workspace, c.country);
                      const lCities = getLivingCitiesSet(workspace, c.country);
                      const allCities = getCitiesForCountry(workspace, c.country);
                      const cityQ = (countryCityFilter[c.country] || '').trim().toLowerCase();
                      const shownCities = cityQ
                        ? allCities.filter((ct) => ct.toLowerCase().includes(cityQ))
                        : allCities;
                      const tripCnt = workspace.journeys.filter((j) =>
                        (j.countries || []).includes(c.country),
                      ).length;
                      const cOpen =
                        Boolean(expandedCountries[c.country]) ||
                        Boolean(q && allCities.some((ct) => ct.toLowerCase().includes(q)));

                      return (
                        <div
                          key={c.country}
                          className={`rounded-2xl border bg-white overflow-hidden transition ${
                            liv
                              ? 'border-[#4361EE]/60 shadow-xs'
                              : vis
                                ? 'border-[#F29B7E]/65 shadow-xs'
                                : 'border-[#E8E5DE]'
                          }`}
                        >
                          <div className="px-3.5 py-3 flex items-center justify-between gap-2.5">
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <input
                                type="checkbox"
                                checked={vis}
                                onChange={(e) => onToggleCountryVisited(c.country, e.target.checked)}
                                className="w-4 h-4 accent-[#E86A4A] shrink-0 cursor-pointer"
                              />
                              <button
                                type="button"
                                onClick={() => toggleCountryExpand(c.country)}
                                className="text-left min-w-0 flex-1 group"
                              >
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`text-sm font-extrabold truncate group-hover:text-[#0D6E7A] ${
                                      vis ? 'text-[#141C21]' : 'text-[#43525B]'
                                    }`}
                                  >
                                    {c.countryKr}
                                  </span>
                                  {liv && (
                                    <span className="px-1.5 py-0.5 rounded bg-[#EEF2FF] text-[#4361EE] text-[10px] font-extrabold shrink-0">
                                      🏠 거주
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-[#8E9BA4] truncate">
                                  {c.country} · 도시 {allCities.length}개
                                </div>
                              </button>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {vCities.size > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-[#E6F4F6] text-[#0D6E7A] text-[11px] font-bold">
                                  {vCities.size}도시
                                </span>
                              )}
                              {tripCnt > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-[#FFF0EC] text-[#C9462C] text-[11px] font-bold">
                                  {tripCnt}여정
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => toggleCountryExpand(c.country)}
                                className="p-1.5 rounded-xl bg-[#F7F5F0] hover:bg-[#EAE6DD] text-[#606F78]"
                                aria-label="도시 목록 펼치기"
                              >
                                <ChevronDown
                                  className={`w-4 h-4 transition-transform ${cOpen ? 'rotate-180' : ''}`}
                                />
                              </button>
                            </div>
                          </div>

                          {cOpen && (
                            <div className="px-3.5 pb-3.5 pt-2.5 border-t border-[#F0EDE7] bg-[#FCFBF9] space-y-2.5">
                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4361EE] cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={liv}
                                    onChange={(e) => onToggleCountryLiving(c.country, e.target.checked)}
                                    className="w-3.5 h-3.5 accent-[#4361EE]"
                                  />
                                  <span>🏠 거주 지역</span>
                                </label>
                                <div className="inline-flex rounded-lg bg-[#F0EDE7] p-0.5 text-[10px] font-bold">
                                  <button
                                    type="button"
                                    onClick={() => onChangeCityPickMode('visited')}
                                    className={`px-2 py-0.5 rounded ${
                                      cityPickMode === 'visited'
                                        ? 'bg-[#0D6E7A] text-white'
                                        : 'text-[#606F78]'
                                    }`}
                                  >
                                    ✓ 방문
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onChangeCityPickMode('living')}
                                    className={`px-2 py-0.5 rounded ${
                                      cityPickMode === 'living'
                                        ? 'bg-[#4361EE] text-white'
                                        : 'text-[#606F78]'
                                    }`}
                                  >
                                    🏠 거주
                                  </button>
                                </div>
                              </div>

                              {allCities.length > 14 && (
                                <input
                                  type="text"
                                  value={countryCityFilter[c.country] || ''}
                                  onChange={(e) =>
                                    setCountryCityFilter((prev) => ({
                                      ...prev,
                                      [c.country]: e.target.value,
                                    }))
                                  }
                                  placeholder={`${c.countryKr} 내 도시 검색 (${allCities.length}개)...`}
                                  className="w-full px-3 py-1.5 text-xs bg-white border border-[#E8E5DE] rounded-xl focus:border-[#0D6E7A] outline-none"
                                />
                              )}

                              <div className="max-h-48 overflow-y-auto flex flex-wrap gap-1.5 py-0.5">
                                {shownCities.map((city) => {
                                  const isLivC = lCities.has(city.toLowerCase());
                                  const cChk = vCities.has(city.toLowerCase());
                                  const cls = isLivC
                                    ? 'bg-[#4361EE] text-white border-[#4361EE] shadow-xs'
                                    : cChk
                                      ? 'bg-[#0D6E7A] text-white border-[#0D6E7A] shadow-xs'
                                      : 'bg-white text-[#43525B] border-[#DCD8CF] hover:border-[#0D6E7A]';
                                  return (
                                    <button
                                      key={city}
                                      type="button"
                                      onClick={() => onToggleCityStatus(c.country, city)}
                                      className={`px-2.5 py-1 rounded-full text-xs font-bold border transition ${cls}`}
                                    >
                                      {isLivC ? '🏠 ' : cChk ? '✓ ' : '+ '}
                                      {city}
                                    </button>
                                  );
                                })}
                              </div>

                              <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-[#F0EDE7]">
                                <input
                                  type="text"
                                  value={inlineCityDraft[c.country] || ''}
                                  onChange={(e) =>
                                    setInlineCityDraft((prev) => ({
                                      ...prev,
                                      [c.country]: e.target.value,
                                    }))
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      const val = (inlineCityDraft[c.country] || '').trim();
                                      if (val) {
                                        onAddCustomCity(c.country, val);
                                        setInlineCityDraft((prev) => ({ ...prev, [c.country]: '' }));
                                      }
                                    }
                                  }}
                                  placeholder="새 도시 직접 추가..."
                                  className="flex-1 min-w-[120px] px-3 py-1.5 text-xs bg-white border border-[#E8E5DE] rounded-xl focus:border-[#0D6E7A] outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const val = (inlineCityDraft[c.country] || '').trim();
                                    if (val) {
                                      onAddCustomCity(c.country, val);
                                      setInlineCityDraft((prev) => ({ ...prev, [c.country]: '' }));
                                    }
                                  }}
                                  className="px-3 py-1.5 rounded-xl bg-[#E6F4F6] text-[#0D6E7A] text-xs font-bold"
                                >
                                  추가
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onSelectCountryOnMap(c.country, true)}
                                  className="px-3 py-1.5 rounded-xl bg-[#F5F3EE] text-[#43525B] text-xs font-bold"
                                >
                                  지도 보기
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onAddJourneyForCountry(c.country)}
                                  className="px-3 py-1.5 rounded-xl bg-[#141C21] text-white text-xs font-bold"
                                >
                                  + 일기 쓰기
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="px-4 py-3 text-xs text-[#7D8C95] bg-[#FAF9F6]">
                    조건에 맞는 국가가 없습니다.
                  </div>
                )
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
