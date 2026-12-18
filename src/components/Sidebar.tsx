import {
  BarChart3,
  BookOpen,
  ChevronLeft,
  Cloud,
  Database,
  Map,
  Plus,
  Smartphone,
  UserCircle2,
} from 'lucide-react';
import { APP_VERSION, UN_TOTAL_COUNTRIES } from '../data/catalog';
import type { BackendStatusInfo } from '../lib/repository/types';
import type { FootprintStats, TravelerProfile, WorkspaceSlot } from '../types/travel';

export type ActiveTab = 'map' | 'logs' | 'stats';

interface SidebarProps {
  activeTab: ActiveTab;
  onSwitchTab: (tab: ActiveTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobilePreview: boolean;
  onToggleMobilePreview: () => void;
  profile: TravelerProfile;
  workspaceSlot: WorkspaceSlot;
  lastUpdated: string;
  stats: FootprintStats;
  backendStatus: BackendStatusInfo;
  onOpenComposer: () => void;
  onOpenDbModal: () => void;
  onOpenProfileModal: () => void;
}

export function Sidebar({
  activeTab,
  onSwitchTab,
  collapsed,
  onToggleCollapse,
  mobilePreview,
  onToggleMobilePreview,
  profile,
  workspaceSlot,
  lastUpdated,
  stats,
  backendStatus,
  onOpenComposer,
  onOpenDbModal,
  onOpenProfileModal,
}: SidebarProps) {
  if (mobilePreview) return null;

  return (
    <aside
      id="desktopSidebar"
      className={`hidden lg:flex lg:flex-col shrink-0 bg-white border-r border-[#E8E5DE] z-30 transition-[width] duration-200 ${
        collapsed ? 'w-[74px]' : 'w-64 xl:w-72'
      }`}
    >
      {/* Top Brand & Profile Header */}
      <div className="p-4 border-b border-[#F1EFEA] space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onOpenProfileModal}
              title="프로필 & 서비스 모드 설정"
              className="w-10 h-10 rounded-xl overflow-hidden shrink-0 shadow-sm border border-[#0D6E7A]/20 hover:scale-[1.03] transition"
            >
              <img
                src={`${import.meta.env.BASE_URL}icons/icon-128.png`}
                alt="WorldPrint 마스코트 아이콘"
                className="w-full h-full object-cover"
              />
            </button>
            {!collapsed && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-1.5 py-0.5 rounded-md bg-[#E6F4F6] text-[#0D6E7A] text-[10px] font-extrabold tracking-wide">
                    WorldPrint
                  </span>
                  <span className="text-[10px] font-semibold text-emerald-600 inline-flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    {workspaceSlot === 'personal' ? profile.handle : '체험모드'}
                  </span>
                </div>
                <h1 className="text-sm font-extrabold tracking-tight text-[#141C21] leading-snug mt-1 line-clamp-2">
                  {profile.passportTitle}
                </h1>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleCollapse}
            title="사이드바 접기/펼치기"
            className="p-1.5 rounded-lg border border-[#E8E5DE] bg-[#FAF9F6] hover:bg-[#EFECE6] text-[#606F78] shrink-0 transition"
          >
            <ChevronLeft
              className={`w-4 h-4 transition-transform duration-200 ${collapsed ? 'rotate-180' : ''}`}
            />
          </button>
        </div>

        {!collapsed && (
          <p className="text-[11px] text-[#606F78] font-medium flex items-center justify-between">
            <span>
              업데이트: <strong className="text-[#0D6E7A] font-bold">{lastUpdated}</strong>
            </span>
            <button
              type="button"
              onClick={onOpenProfileModal}
              className="text-[11px] font-bold text-[#0D6E7A] hover:underline"
            >
              프로필
            </button>
          </p>
        )}

        <button
          type="button"
          onClick={onOpenComposer}
          title="새 여행 일기 · 여정 기록"
          className={`w-full py-2.5 rounded-xl bg-[#141C21] hover:bg-[#0D6E7A] text-white text-xs font-extrabold shadow-sm flex items-center justify-center gap-1.5 transition active:scale-[0.98] ${
            collapsed ? 'px-2' : 'px-3'
          }`}
        >
          <Plus className="w-4 h-4 shrink-0" />
          {!collapsed && <span>새 여행 일기 남기기</span>}
        </button>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="PC 좌측 메뉴">
        {!collapsed && (
          <p className="px-2.5 pb-1 text-[10px] font-bold text-[#8E9BA4] uppercase tracking-wider">
            메뉴
          </p>
        )}
        <button
          type="button"
          onClick={() => onSwitchTab('map')}
          title="세계지도 & 체크리스트"
          className={`w-full flex items-center rounded-xl text-xs font-bold transition py-2.5 ${
            collapsed ? 'justify-center px-2' : 'justify-between px-3'
          } ${
            activeTab === 'map'
              ? 'bg-[#E6F4F6] text-[#0D6E7A]'
              : 'text-[#606F78] hover:bg-[#F8F7F4] hover:text-[#141C21]'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <Map className="w-4 h-4 shrink-0" />
            {!collapsed && <span>세계지도 &amp; 체크리스트</span>}
          </span>
          {!collapsed && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#FFF0EC] text-[#C9462C]">
              {stats.countryCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onSwitchTab('logs')}
          title="여행 일기 · 로그"
          className={`w-full flex items-center rounded-xl text-xs font-bold transition py-2.5 ${
            collapsed ? 'justify-center px-2' : 'justify-between px-3'
          } ${
            activeTab === 'logs'
              ? 'bg-[#E6F4F6] text-[#0D6E7A]'
              : 'text-[#606F78] hover:bg-[#F8F7F4] hover:text-[#141C21]'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 shrink-0" />
            {!collapsed && <span>여행 일기 · 로그</span>}
          </span>
          {!collapsed && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E6F4F6] text-[#0D6E7A]">
              {stats.tripCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onSwitchTab('stats')}
          title="국가·도시 총정리 & 통계"
          className={`w-full flex items-center rounded-xl text-xs font-bold transition py-2.5 ${
            collapsed ? 'justify-center px-2' : 'justify-between px-3'
          } ${
            activeTab === 'stats'
              ? 'bg-[#E6F4F6] text-[#0D6E7A]'
              : 'text-[#606F78] hover:bg-[#F8F7F4] hover:text-[#141C21]'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <BarChart3 className="w-4 h-4 shrink-0" />
            {!collapsed && <span>국가·도시 총정리 &amp; 통계</span>}
          </span>
          {!collapsed && (
            <span className="text-[10px] font-bold text-[#8E9BA4]">{stats.cityCount}도시</span>
          )}
        </button>

        {/* Mini World Progress Card */}
        {!collapsed ? (
          <div className="mt-5 p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E8E5DE] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#43525B]">세계 정복률</span>
              <span className="font-extrabold text-[#C9462C]">{stats.worldPct.toFixed(1)}%</span>
            </div>
            <div className="w-full h-2 bg-[#E8E5DE] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#E86A4A] to-[#0D6E7A] rounded-full transition-all duration-500"
                style={{ width: `${stats.worldPct.toFixed(1)}%` }}
              />
            </div>
            <p className="text-[11px] text-[#606F78] font-medium">
              {stats.countryCount} / {UN_TOTAL_COUNTRIES}개국 · {stats.cityCount}도시
            </p>
            {stats.livingCountryCount > 0 && (
              <p className="text-[10px] font-bold text-[#4361EE]">
                🏠 거주 {stats.livingCountryCount}개국 · {stats.livingCityCount}도시 포함
              </p>
            )}
          </div>
        ) : (
          <div className="mt-4 flex flex-col items-center justify-center p-2 rounded-xl bg-[#FAF9F6] border border-[#E8E5DE]">
            <span className="text-[11px] font-extrabold text-[#C9462C]">
              {Math.round(stats.worldPct)}%
            </span>
          </div>
        )}
      </nav>

      {/* Footer Actions: Profile / DB Sync / Mobile Preview */}
      <div className="p-3 border-t border-[#F1EFEA] space-y-1.5 bg-[#FCFBF9]">
        <button
          type="button"
          onClick={onOpenProfileModal}
          title="여권 프로필 · 서비스 체험 모드"
          className={`w-full py-2 rounded-xl border border-[#E8E5DE] bg-white hover:bg-[#F8F7F4] text-[#43525B] text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            collapsed ? 'px-2' : 'px-3'
          }`}
        >
          <UserCircle2 className="w-4 h-4 shrink-0 text-[#0D6E7A]" />
          {!collapsed && (
            <span className="truncate">
              {workspaceSlot === 'personal' ? '여권 프로필 · 서비스 모드' : '내 여권(@liah)으로 복귀'}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenDbModal}
          title="DB & 동기화 센터"
          className={`w-full py-2 rounded-xl border border-[#0D6E7A]/25 bg-[#E6F4F6] hover:bg-[#D5ECEF] text-[#0D6E7A] text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            collapsed ? 'px-2' : 'px-3'
          }`}
        >
          {backendStatus.isCloudConnected ? (
            <Cloud className="w-4 h-4 shrink-0" />
          ) : (
            <Database className="w-4 h-4 shrink-0" />
          )}
          {!collapsed && (
            <span className="truncate">
              {backendStatus.isCloudConnected ? 'Firebase DB 동기화됨' : 'DB · 백업 동기화'}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleMobilePreview}
          title="모바일 앱 뷰 미리보기"
          className={`w-full py-2 rounded-xl border border-[#E8E5DE] bg-white hover:bg-[#F8F7F4] text-[#43525B] text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            collapsed ? 'px-2' : 'px-3'
          }`}
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          {!collapsed && <span>모바일 앱 뷰 미리보기</span>}
        </button>

        {!collapsed && (
          <div className="flex items-center justify-between pt-1 px-1 text-[10px] text-[#8E9BA4] font-medium">
            <span>WorldPrint PWA</span>
            <span className="font-bold text-[#606F78]">{APP_VERSION}</span>
          </div>
        )}
      </div>
    </aside>
  );
}
