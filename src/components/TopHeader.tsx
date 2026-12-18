import { Database, Search, UserCircle2, X } from 'lucide-react';
import type { FootprintStats, TravelerProfile, WorkspaceSlot } from '../types/travel';
import type { ActiveTab } from './Sidebar';

interface TopHeaderProps {
  activeTab: ActiveTab;
  mobilePreview: boolean;
  profile: TravelerProfile;
  workspaceSlot: WorkspaceSlot;
  lastUpdated: string;
  stats: FootprintStats;
  searchQuery: string;
  filteredCount: number;
  onSearchChange: (value: string) => void;
  onOpenDbModal: () => void;
  onOpenProfileModal: () => void;
}

const TAB_HINTS: Record<ActiveTab, string> = {
  map: '세계지도 & 201개국 · 1,945도시 체크리스트',
  logs: '여행 일기장 · 매거진 저널 & 사진 앨범',
  stats: '전세계 방문 국가·도시 총정리 & 통계',
};

export function TopHeader({
  activeTab,
  mobilePreview,
  profile,
  workspaceSlot,
  lastUpdated,
  stats,
  searchQuery,
  filteredCount,
  onSearchChange,
  onOpenDbModal,
  onOpenProfileModal,
}: TopHeaderProps) {
  return (
    <>
      {/* Mobile Compact Header */}
      <header
        className={`${
          mobilePreview ? 'block' : 'lg:hidden'
        } sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E8E5DE]`}
      >
        <div className="px-3.5 py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={onOpenProfileModal}
                className="w-9 h-9 rounded-xl overflow-hidden shrink-0 shadow-xs border border-[#0D6E7A]/20"
                aria-label="프로필 설정"
              >
                <img
                  src={`${import.meta.env.BASE_URL}icons/icon-128.png`}
                  alt="WorldPrint"
                  className="w-full h-full object-cover"
                />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-sm font-extrabold text-[#141C21] truncate">
                    {profile.passportTitle}
                  </h1>
                  <span className="px-1.5 py-0.5 rounded bg-[#E6F4F6] text-[#0D6E7A] text-[9px] font-extrabold shrink-0">
                    {workspaceSlot === 'personal' ? 'WP' : '체험'}
                  </span>
                </div>
                <p className="text-[10px] text-[#606F78] font-medium truncate">
                  업데이트 <strong className="text-[#0D6E7A]">{lastUpdated}</strong> ·{' '}
                  <span>
                    {stats.countryCount}개국 ({stats.worldPct.toFixed(1)}%) · {stats.cityCount}도시
                  </span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onOpenProfileModal}
                className="p-2 rounded-xl bg-[#F5F3EE] text-[#43525B]"
                aria-label="여권 프로필"
              >
                <UserCircle2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenDbModal}
                className="p-2 rounded-xl bg-[#E6F4F6] text-[#0D6E7A]"
                aria-label="DB 및 백업 설정"
              >
                <Database className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#7D8C95] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="국가, 도시, 테마, 동행인, 일기 내용 검색..."
              className="w-full pl-9 pr-8 py-2 text-xs bg-[#F5F3EE] border border-transparent focus:border-[#0D6E7A] focus:bg-white rounded-xl outline-none transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#7D8C95]"
                aria-label="검색어 지우기"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Desktop Sticky Search Bar */}
      {!mobilePreview && (
        <div className="hidden lg:flex items-center justify-between gap-4 sticky top-0 z-20 bg-[#F8F7F4]/92 backdrop-blur-md border-b border-[#E8E5DE] px-6 py-2.5">
          <div className="flex-1 max-w-lg relative">
            <Search className="w-4 h-4 text-[#7D8C95] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="여정 제목, 국가, 도시, 테마, 동행인, 일기 본문, 연도 검색..."
              className="w-full pl-10 pr-9 py-2 text-sm bg-white border border-[#E8E5DE] focus:border-[#0D6E7A] rounded-xl outline-none shadow-xs transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7D8C95] hover:text-[#141C21]"
                aria-label="검색어 지우기"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            {searchQuery.trim() && (
              <div className="inline-flex items-center gap-2 text-xs text-[#0D6E7A] bg-[#E6F4F6] px-3 py-1.5 rounded-full font-semibold">
                <span>
                  &ldquo;{searchQuery}&rdquo; 검색 {filteredCount}건
                </span>
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="underline hover:no-underline"
                >
                  초기화
                </button>
              </div>
            )}
            <span className="text-xs font-semibold text-[#606F78]">{TAB_HINTS[activeTab]}</span>
          </div>
        </div>
      )}
    </>
  );
}
