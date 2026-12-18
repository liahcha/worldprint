import { Globe2, MapPin, Plane } from 'lucide-react';
import { CONTINENT_META, UN_TOTAL_COUNTRIES } from '../data/catalog';
import type { ContinentKey, FootprintStats } from '../types/travel';

interface KpiStripProps {
  stats: FootprintStats;
  mobilePreview: boolean;
  onJumpToStats: () => void;
}

export function KpiStrip({ stats, mobilePreview, onJumpToStats }: KpiStripProps) {
  const circ = 2 * Math.PI * 18;
  const dashOffset = circ * (1 - stats.worldPct / 100);

  let topCont = '';
  let topCnt = 0;
  for (const [cont, set] of Object.entries(stats.continentCountries)) {
    if (set.size > topCnt) {
      topCnt = set.size;
      topCont = cont;
    }
  }
  const topContKr = topCont ? CONTINENT_META[topCont as ContinentKey]?.kr || topCont : '';

  return (
    <section
      className={`grid gap-2.5 sm:gap-3.5 ${
        mobilePreview ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-4'
      }`}
    >
      {/* 1. Visited Countries + Ring */}
      <button
        type="button"
        onClick={onJumpToStats}
        className="text-left bg-white rounded-2xl p-3.5 sm:p-4 border border-[#E8E5DE] hover:border-[#0D6E7A]/40 shadow-[0_2px_10px_rgba(0,0,0,0.03)] flex items-center justify-between gap-3 transition"
      >
        <div className="min-w-0 flex-1">
          <p className="text-[11px] sm:text-xs font-semibold text-[#606F78]">
            여행한 국가 (UN {UN_TOTAL_COUNTRIES})
          </p>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-xl sm:text-2xl font-extrabold text-[#141C21]">
              {stats.countryCount}
            </span>
            <span className="text-xs font-semibold text-[#606F78]">개국</span>
          </div>
          <div className="w-full h-1.5 bg-[#EFECE6] rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#E86A4A] to-[#0D6E7A] rounded-full transition-all duration-500"
              style={{ width: `${stats.worldPct.toFixed(1)}%` }}
            />
          </div>
        </div>
        <div className="relative w-12 h-12 sm:w-14 sm:h-14 shrink-0 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 44 44">
            <circle cx="22" cy="22" r="18" fill="none" stroke="#EFECE6" strokeWidth="4.5" />
            <circle
              cx="22"
              cy="22"
              r="18"
              fill="none"
              stroke="#E86A4A"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={circ.toFixed(2)}
              strokeDashoffset={dashOffset.toFixed(2)}
            />
          </svg>
          <span className="absolute text-[10px] sm:text-xs font-extrabold text-[#C9462C]">
            {stats.worldPct.toFixed(1)}%
          </span>
        </div>
      </button>

      {/* 2. Visited Cities */}
      <button
        type="button"
        onClick={onJumpToStats}
        className="text-left bg-white rounded-2xl p-3.5 sm:p-4 border border-[#E8E5DE] hover:border-[#0D6E7A]/40 shadow-[0_2px_10px_rgba(0,0,0,0.03)] flex flex-col justify-between transition"
      >
        <div className="flex items-center justify-between">
          <p className="text-[11px] sm:text-xs font-semibold text-[#606F78]">다녀온 도시 · 스팟</p>
          <span className="w-7 h-7 rounded-lg bg-[#FFF0EC] text-[#E86A4A] flex items-center justify-center">
            <MapPin className="w-4 h-4" />
          </span>
        </div>
        <div className="flex items-baseline gap-1.5 mt-1.5">
          <span className="text-xl sm:text-2xl font-extrabold text-[#141C21]">
            {stats.cityCount}
          </span>
          <span className="text-xs font-semibold text-[#606F78]">개 도시</span>
        </div>
        <p className="text-[11px] text-[#4361EE] font-semibold mt-1 truncate">
          {stats.livingCountryCount || stats.livingCityCount
            ? `🏠 거주 ${stats.livingCountryCount}개국 · ${stats.livingCityCount}도시 포함`
            : '🏠 거주 지역·도시 표시 가능'}
        </p>
      </button>

      {/* 3. Total Journeys & Diary Entries */}
      <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#E8E5DE] shadow-[0_2px_10px_rgba(0,0,0,0.03)] flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <p className="text-[11px] sm:text-xs font-semibold text-[#606F78]">누적 여정 · 일기</p>
          <span className="w-7 h-7 rounded-lg bg-[#E6F4F6] text-[#0D6E7A] flex items-center justify-center">
            <Plane className="w-4 h-4" />
          </span>
        </div>
        <div className="flex items-baseline gap-1.5 mt-1.5 flex-wrap">
          <span className="text-xl sm:text-2xl font-extrabold text-[#141C21]">
            {stats.tripCount}
          </span>
          <span className="text-xs font-semibold text-[#606F78]">회 여정</span>
          <span className="text-[11px] font-bold text-[#0D6E7A]">
            · 다국가 {stats.multiCountryCount}회
          </span>
        </div>
        <p className="text-[11px] text-[#7D8C95] mt-1">
          {stats.tripCount > 0 ? `${stats.minYear} ~ ${stats.maxYear}` : '첫 여행을 기록해 보세요'}
          {stats.diaryEntryCount > 0 ? ` · 일기 ${stats.diaryEntryCount}페이지` : ''}
        </p>
      </div>

      {/* 4. Continents */}
      <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#E8E5DE] shadow-[0_2px_10px_rgba(0,0,0,0.03)] flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <p className="text-[11px] sm:text-xs font-semibold text-[#606F78]">대륙 정복 현황</p>
          <span className="w-7 h-7 rounded-lg bg-[#F2EFE9] text-[#6B5B45] flex items-center justify-center">
            <Globe2 className="w-4 h-4" />
          </span>
        </div>
        <div className="flex items-baseline gap-1.5 mt-1.5">
          <span className="text-xl sm:text-2xl font-extrabold text-[#141C21]">
            {stats.continentCount}
          </span>
          <span className="text-xs font-semibold text-[#606F78]">/ 6 대륙</span>
        </div>
        <p className="text-[11px] text-[#7D8C95] mt-1 truncate">
          {topContKr ? `${topContKr} 최다 (${topCnt}개국)` : '여행 기록을 추가해 보세요'}
        </p>
      </div>
    </section>
  );
}
