import { useMemo, useState } from 'react';
import { Check, Copy, MapPin, Search } from 'lucide-react';
import {
  CONTINENT_META,
  CONTINENT_ORDER,
  COUNTRY_KR_DICT,
  THEME_MAP,
  UN_TOTAL_COUNTRIES,
  WORLD_CATALOG,
} from '../data/catalog';
import { buildShareableFootprintSummary } from '../lib/stats';
import type { ContinentKey, FootprintStats, TravelWorkspaceState } from '../types/travel';

interface FootprintStatsTabProps {
  workspace: TravelWorkspaceState;
  stats: FootprintStats;
  mobilePreview: boolean;
  onJumpToCountryOnMap: (country: string) => void;
  onToast: (msg: string, type?: 'info' | 'success' | 'error' | 'living') => void;
}

export function FootprintStatsTab({
  workspace,
  stats,
  mobilePreview,
  onJumpToCountryOnMap,
  onToast,
}: FootprintStatsTabProps) {
  const [selectedCont, setSelectedCont] = useState<'ALL' | ContinentKey>('ALL');
  const [dirSearch, setDirSearch] = useState('');
  const [sortBy, setSortBy] = useState<'trips' | 'cities' | 'alpha'>('trips');
  const [copied, setCopied] = useState(false);

  // Yearly trips bar data
  const yearlyData = useMemo(() => {
    const map: Record<number, number> = {};
    for (const j of workspace.journeys) {
      if (j.year) map[j.year] = (map[j.year] || 0) + 1;
    }
    const entries = Object.entries(map)
      .map(([y, count]) => ({ year: Number(y), count }))
      .sort((a, b) => a.year - b.year);
    const maxVal = entries.reduce((m, e) => Math.max(m, e.count), 1);
    return { entries, maxVal };
  }, [workspace.journeys]);

  // Top countries
  const topCountries = useMemo(() => {
    const list = Object.entries(stats.countryTripCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
    const maxC = list[0]?.[1] || 1;
    return { list, maxC };
  }, [stats.countryTripCounts]);

  // Theme breakdown
  const themeBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    for (const j of workspace.journeys) {
      const k = j.tripType || 'Leisure';
      map[k] = (map[k] || 0) + 1;
    }
    const total = Math.max(1, workspace.journeys.length);
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .map(([key, count]) => ({
        key,
        count,
        pct: (count / total) * 100,
        meta: THEME_MAP[key] || { emoji: '✈️', label: key },
      }));
  }, [workspace.journeys]);

  // Footprint directory filtered list
  const directoryItems = useMemo(() => {
    const q = dirSearch.trim().toLowerCase();
    const list = stats.countrySummaries.filter((item) => {
      if (!item.visited) return false;
      if (selectedCont !== 'ALL' && item.continent !== selectedCont) return false;
      if (q) {
        const hay = `${item.countryKr} ${item.country} ${item.visitedCities.join(' ')}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'cities') {
        if (b.visitedCities.length !== a.visitedCities.length) {
          return b.visitedCities.length - a.visitedCities.length;
        }
        return b.tripCount - a.tripCount;
      }
      if (sortBy === 'alpha') {
        return a.countryKr.localeCompare(b.countryKr, 'ko');
      }
      if (b.tripCount !== a.tripCount) return b.tripCount - a.tripCount;
      return b.visitedCities.length - a.visitedCities.length;
    });
  }, [stats.countrySummaries, selectedCont, dirSearch, sortBy]);

  const handleCopySummary = async () => {
    const summary = buildShareableFootprintSummary(workspace, stats);
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      onToast('전세계 국가·도시 발자국 요약이 클립보드에 복사되었습니다!', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast('복사에 실패했습니다. 브라우저 권한을 확인해 주세요.', 'error');
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. WorldPrint Passport Summary Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-[#141C21] via-[#0F3942] to-[#0D6E7A] text-white p-5 sm:p-6 shadow-md relative overflow-hidden">
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-sm text-[11px] font-bold">
              <span>{workspace.profile.avatarEmoji}</span>
              <span>WORLDPRINT PASSPORT SUMMARY</span>
              <span className="text-[#F29B7E]">{workspace.profile.handle}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              {workspace.profile.passportTitle}
            </h2>
            <p className="text-xs text-white/75 leading-relaxed">{workspace.profile.bio}</p>
          </div>

          <button
            type="button"
            onClick={handleCopySummary}
            className="px-3.5 py-2 rounded-xl bg-white text-[#141C21] hover:bg-[#F8F7F4] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? '복사 완료!' : '발자국 요약 복사'}</span>
          </button>
        </div>

        <div
          className={`relative z-10 grid gap-3 mt-5 pt-4 border-t border-white/15 ${
            mobilePreview ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'
          }`}
        >
          <div>
            <p className="text-[11px] text-white/65 font-semibold">방문 국가 (UN {UN_TOTAL_COUNTRIES})</p>
            <p className="text-2xl font-extrabold mt-0.5">
              {stats.countryCount}
              <span className="text-xs font-bold text-[#F29B7E] ml-1.5">
                {stats.worldPct.toFixed(1)}%
              </span>
            </p>
          </div>
          <div>
            <p className="text-[11px] text-white/65 font-semibold">다녀온 도시 · 스팟</p>
            <p className="text-2xl font-extrabold mt-0.5">
              {stats.cityCount}
              <span className="text-xs font-semibold text-white/75 ml-1">개 도시</span>
            </p>
          </div>
          <div>
            <p className="text-[11px] text-white/65 font-semibold">정복 대륙</p>
            <p className="text-2xl font-extrabold mt-0.5">
              {stats.continentCount}
              <span className="text-xs font-semibold text-white/75 ml-1">/ 6 대륙</span>
            </p>
          </div>
          <div>
            <p className="text-[11px] text-white/65 font-semibold">누적 통합 여정</p>
            <p className="text-2xl font-extrabold mt-0.5">
              {stats.tripCount}
              <span className="text-xs font-semibold text-white/75 ml-1">
                회 ({stats.minYear}~{stats.maxYear})
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* 2. Continent-by-Continent Breakdown Cards */}
      <div className="bg-white rounded-2xl border border-[#E8E5DE] p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#141C21]">대륙별 국가 · 도시 정복 현황</h3>
          <span className="text-xs font-semibold text-[#606F78]">대륙 클릭 시 아래 목록 필터</span>
        </div>
        <div
          className={`grid gap-2.5 ${
            mobilePreview ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
          }`}
        >
          {CONTINENT_ORDER.map((cont) => {
            const meta = CONTINENT_META[cont];
            const totalInCont = WORLD_CATALOG.filter((c) => c.continent === cont).length;
            const visitedCountries = stats.continentCountries[cont]?.size || 0;
            const visitedCities = stats.continentCities[cont]?.size || 0;
            const pct = totalInCont ? Math.round((visitedCountries / totalInCont) * 100) : 0;
            const active = selectedCont === cont;

            return (
              <button
                key={cont}
                type="button"
                onClick={() => setSelectedCont(active ? 'ALL' : cont)}
                className={`p-3 rounded-2xl border text-left transition space-y-2 ${
                  active
                    ? 'bg-[#E6F4F6] border-[#0D6E7A] ring-2 ring-[#0D6E7A]/20'
                    : 'bg-[#FAF9F6] border-[#E8E5DE] hover:border-[#0D6E7A]/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-lg">{meta.emoji}</span>
                  <span className="text-[11px] font-extrabold text-[#0D6E7A]">{pct}%</span>
                </div>
                <div>
                  <p className="text-xs font-extrabold text-[#141C21] truncate">{meta.kr}</p>
                  <p className="text-[11px] text-[#606F78] mt-0.5">
                    <strong className="text-[#C9462C]">{visitedCountries}</strong>/{totalInCont}국 ·{' '}
                    <strong className="text-[#141C21]">{visitedCities}</strong>도시
                  </p>
                </div>
                <div className="h-1.5 bg-[#E8E5DE] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: meta.color }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Complete Country & City Footprint Directory */}
      <div className="bg-white rounded-2xl border border-[#E8E5DE] shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#EFECE6] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#141C21]">
                다녀온 국가 · 도시 한눈에 총정리 ({directoryItems.length}개국)
              </h3>
              <p className="text-xs text-[#606F78] mt-0.5">
                각 국가를 클릭하면 세계지도 상세 인스펙터로 바로 이동합니다.
              </p>
            </div>
            <div className="inline-flex rounded-xl bg-[#F4F2ED] p-0.5 text-[11px] font-bold">
              {(
                [
                  ['trips', '방문 많은 순'],
                  ['cities', '도시 많은 순'],
                  ['alpha', '가나다순'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSortBy(k)}
                  className={`px-2.5 py-1 rounded-lg transition ${
                    sortBy === k ? 'bg-white text-[#141C21] shadow-xs' : 'text-[#606F78]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setSelectedCont('ALL')}
                className={`px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap transition ${
                  selectedCont === 'ALL'
                    ? 'bg-[#141C21] text-white'
                    : 'bg-[#F4F2ED] text-[#43525B]'
                }`}
              >
                전세계 ({stats.countryCount})
              </button>
              {CONTINENT_ORDER.map((cont) => {
                const cnt = stats.continentCountries[cont]?.size || 0;
                if (!cnt) return null;
                return (
                  <button
                    key={cont}
                    type="button"
                    onClick={() => setSelectedCont(cont)}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap transition ${
                      selectedCont === cont
                        ? 'bg-[#0D6E7A] text-white'
                        : 'bg-[#F4F2ED] text-[#43525B]'
                    }`}
                  >
                    {CONTINENT_META[cont].emoji} {CONTINENT_META[cont].kr} ({cnt})
                  </button>
                );
              })}
            </div>

            <div className="relative flex-1 min-w-[160px]">
              <Search className="w-3.5 h-3.5 text-[#7D8C95] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={dirSearch}
                onChange={(e) => setDirSearch(e.target.value)}
                placeholder="방문 국가 또는 도시 검색..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FAF9F6] border border-[#E8E5DE] focus:border-[#0D6E7A] rounded-xl outline-none"
              />
            </div>
          </div>
        </div>

        <div
          className={`p-4 grid gap-3 bg-[#FAF9F6] ${
            mobilePreview ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
          }`}
        >
          {directoryItems.length > 0 ? (
            directoryItems.map((item) => (
              <div
                key={item.country}
                className="bg-white rounded-2xl border border-[#E8E5DE] hover:border-[#0D6E7A]/45 p-3.5 space-y-2.5 transition flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onJumpToCountryOnMap(item.country)}
                      className="text-left group min-w-0"
                    >
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-extrabold text-[#141C21] group-hover:text-[#0D6E7A] transition">
                          {item.countryKr}
                        </span>
                        {item.living && (
                          <span className="px-1.5 py-0.5 rounded bg-[#EEF2FF] text-[#4361EE] text-[10px] font-extrabold">
                            🏠 거주
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#8E9BA4]">
                        {item.country} · {CONTINENT_META[item.continent]?.kr}
                      </p>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <span className="px-2 py-0.5 rounded-full bg-[#E6F4F6] text-[#0D6E7A] text-[11px] font-extrabold">
                        {item.visitedCities.length}도시
                      </span>
                      {item.tripCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#FFF0EC] text-[#C9462C] text-[11px] font-extrabold">
                          {item.tripCount}회
                        </span>
                      )}
                    </div>
                  </div>

                  {item.visitedCities.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {item.visitedCities.map((city) => {
                        const isLiv = item.livingCities.includes(city);
                        return (
                          <span
                            key={city}
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                              isLiv
                                ? 'bg-[#EEF2FF] text-[#4361EE] border-[#4361EE]/25'
                                : 'bg-[#FAF9F6] text-[#38464E] border-[#E8E5DE]'
                            }`}
                          >
                            {isLiv ? '🏠 ' : ''}
                            {city}
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-[11px] text-[#8E9BA4] italic">
                      방문 국가 체크됨 (도시 미선택)
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#F3F1EC] text-[11px]">
                  <span className="text-[#8E9BA4]">
                    {item.lastVisitDate ? `최근 ${item.lastVisitDate}` : '체크리스트 기록'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onJumpToCountryOnMap(item.country)}
                    className="inline-flex items-center gap-1 font-bold text-[#0D6E7A] hover:underline"
                  >
                    <MapPin className="w-3 h-3" />
                    지도에서 보기
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full py-10 text-center text-xs text-[#606F78]">
              조건에 맞는 방문 국가 기록이 없습니다.
            </div>
          )}
        </div>
      </div>

      {/* 4. Yearly & Rankings Charts */}
      <div className={`grid gap-4 ${mobilePreview ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'}`}>
        {/* Yearly Bar Chart */}
        <div className="bg-white rounded-2xl border border-[#E8E5DE] p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#141C21]">연도별 통합 여정 추이</h3>
            <span className="text-xs font-semibold text-[#606F78]">
              {stats.minYear} ~ {stats.maxYear}
            </span>
          </div>
          {yearlyData.entries.length > 0 ? (
            <div className="h-56 flex items-end gap-1.5 pt-6 pb-2 overflow-x-auto">
              {yearlyData.entries.map((d) => {
                const hPct = Math.max(8, (d.count / yearlyData.maxVal) * 100);
                return (
                  <div
                    key={d.year}
                    className="flex-1 min-w-[24px] h-full flex flex-col items-center justify-end gap-1 group"
                  >
                    <span className="text-[10px] font-extrabold text-[#0D6E7A] opacity-85 group-hover:opacity-100">
                      {d.count}
                    </span>
                    <div
                      className="w-full max-w-[28px] rounded-t-lg bg-gradient-to-t from-[#0D6E7A] to-[#1A9AAA] group-hover:from-[#C9462C] group-hover:to-[#E86A4A] transition-all duration-300"
                      style={{ height: `${hPct}%` }}
                      title={`${d.year}년: ${d.count}회 여정`}
                    />
                    <span className="text-[10px] font-semibold text-[#606F78] -rotate-45 origin-center mt-1">
                      {String(d.year).slice(-2)}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="h-56 flex items-center justify-center text-xs text-[#8E9BA4]">
              아직 연도별 여정 데이터가 없습니다.
            </div>
          )}
        </div>

        {/* Top 10 Most Visited Countries */}
        <div className="bg-white rounded-2xl border border-[#E8E5DE] p-4 shadow-xs space-y-3">
          <h3 className="text-sm font-extrabold text-[#141C21]">최다 방문 국가 TOP 10</h3>
          {topCountries.list.length > 0 ? (
            <div className="space-y-2.5">
              {topCountries.list.map(([country, cnt], idx) => (
                <button
                  key={country}
                  type="button"
                  onClick={() => onJumpToCountryOnMap(country)}
                  className="w-full text-left space-y-1 group"
                >
                  <div className="flex justify-between text-xs font-bold">
                    <span className="group-hover:text-[#0D6E7A] transition">
                      <span className="text-[#8E9BA4] mr-1.5">{idx + 1}.</span>
                      {COUNTRY_KR_DICT[country] || country}{' '}
                      <span className="text-[#8E9BA4] font-normal">{country}</span>
                    </span>
                    <span className="text-[#0D6E7A]">{cnt}회 여정</span>
                  </div>
                  <div className="h-2 bg-[#F2EFE9] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0D6E7A] group-hover:bg-[#E86A4A] rounded-full transition-all"
                      style={{ width: `${(cnt / topCountries.maxC) * 100}%` }}
                    />
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#8E9BA4] py-8 text-center">방문 기록이 없습니다.</p>
          )}
        </div>
      </div>

      {/* 5. Travel Themes Breakdown */}
      <div className="bg-white rounded-2xl border border-[#E8E5DE] p-4 shadow-xs space-y-3">
        <h3 className="text-sm font-extrabold text-[#141C21]">여행 테마별 비중 (통합 여정 기준)</h3>
        {themeBreakdown.length > 0 ? (
          <div className={`grid gap-3 ${mobilePreview ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
            {themeBreakdown.map((item) => (
              <div key={item.key} className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>
                    {item.meta.emoji} {item.meta.label}
                  </span>
                  <span
                    className={
                      item.key === 'Living & Base' ? 'text-[#4361EE]' : 'text-[#C9462C]'
                    }
                  >
                    {item.count}회 ({item.pct.toFixed(1)}%)
                  </span>
                </div>
                <div className="h-2 bg-[#F2EFE9] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      item.key === 'Living & Base' ? 'bg-[#4361EE]' : 'bg-[#E86A4A]'
                    }`}
                    style={{ width: `${item.pct.toFixed(1)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#8E9BA4] py-6 text-center">테마 데이터가 없습니다.</p>
        )}
      </div>
    </div>
  );
}
