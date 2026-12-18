import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { BarChart3, BookOpen, Map, Monitor, Plus, X } from 'lucide-react';
import {
  COUNTRY_KR_DICT,
  THEME_TYPES,
  createInitialLiahState,
} from './data/catalog';
import { CountryInspector } from './components/CountryInspector';
import { DbSyncModal } from './components/DbSyncModal';
import { FootprintStatsTab } from './components/FootprintStatsTab';
import { JourneyComposerModal } from './components/JourneyComposerModal';
import { KpiStrip } from './components/KpiStrip';
import { ProfileServiceModal } from './components/ProfileServiceModal';
import { Sidebar, type ActiveTab } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { TravelDiaryTab } from './components/TravelDiaryTab';
import { WorldChecklistAccordion } from './components/WorldChecklistAccordion';
import { WorldMapPanel } from './components/WorldMapPanel';
import { subscribeAuthState } from './lib/firebase';
import { getActiveRepository, getBackendStatus } from './lib/repository';
import {
  computeFootprintStats,
  filterJourneys,
  getLivingCitiesSet,
  getVisitedCitiesSet,
  isCountryVisited,
} from './lib/stats';
import type {
  DiaryDayEntry,
  JourneyRecord,
  TravelerProfile,
  TravelWorkspaceState,
  WorkspaceSlot,
} from './types/travel';

interface ToastItem {
  id: number;
  msg: string;
  type: 'info' | 'success' | 'error' | 'living';
}

function getTodayIsoDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export default function App() {
  const [workspaceSlot, setWorkspaceSlot] = useState<WorkspaceSlot>('personal');
  const [workspace, setWorkspace] = useState<TravelWorkspaceState>(() => createInitialLiahState());
  const [hydrated, setHydrated] = useState(false);
  const [cloudUser, setCloudUser] = useState<User | null>(null);

  // UI Navigation & Filters
  const [activeTab, setActiveTab] = useState<ActiveTab>('map');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobilePreview, setMobilePreview] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('Malaysia');
  const [selectedJourneyId, setSelectedJourneyId] = useState<string | null>('TRP-058');
  const [cityPickMode, setCityPickMode] = useState<'visited' | 'living'>('visited');

  // Sheets & Modals
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingJourneyId, setEditingJourneyId] = useState<string | null>(null);
  const [composerPresetCountry, setComposerPresetCountry] = useState<string | null>(null);
  const [dbModalOpen, setDbModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const mainScrollRef = useRef<HTMLDivElement | null>(null);

  const showToast = useCallback(
    (msg: string, type: 'info' | 'success' | 'error' | 'living' = 'info') => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, msg, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2500);
    },
    [],
  );

  // Subscribe Firebase Auth state (no-op when local-only)
  useEffect(() => {
    return subscribeAuthState((user) => {
      setCloudUser(user);
    });
  }, []);

  // Load workspace from active repository (Local IndexedDB or Firebase Firestore)
  useEffect(() => {
    let cancelled = false;
    const repo = getActiveRepository(cloudUser);
    repo
      .loadWorkspace(workspaceSlot)
      .then((loaded) => {
        if (cancelled) return;
        setWorkspace(loaded);
        setHydrated(true);
      })
      .catch(() => {
        if (!cancelled) setHydrated(true);
      });
    return () => {
      cancelled = true;
    };
  }, [workspaceSlot, cloudUser]);

  // Mobile preview class on body
  useEffect(() => {
    document.body.classList.toggle('mobile-preview-mode', mobilePreview);
    return () => document.body.classList.remove('mobile-preview-mode');
  }, [mobilePreview]);

  const commitWorkspace = useCallback(
    (updater: (prev: TravelWorkspaceState) => TravelWorkspaceState, updateDate = true) => {
      setWorkspace((prev) => {
        const nextBase = updater(prev);
        const next: TravelWorkspaceState = {
          ...nextBase,
          lastUpdated: updateDate ? getTodayIsoDate() : nextBase.lastUpdated,
        };
        const repo = getActiveRepository(cloudUser);
        void repo.saveWorkspace(workspaceSlot, next);
        return next;
      });
    },
    [cloudUser, workspaceSlot],
  );

  const themeLabels = useMemo(
    () => Object.fromEntries(THEME_TYPES.map((t) => [t.key, t.label])),
    [],
  );

  const filteredJourneys = useMemo(
    () => filterJourneys(workspace.journeys, searchQuery, themeLabels),
    [workspace.journeys, searchQuery, themeLabels],
  );

  const stats = useMemo(() => computeFootprintStats(workspace), [workspace]);
  const backendStatus = useMemo(() => getBackendStatus(cloudUser), [cloudUser]);

  const editingJourney = useMemo(
    () =>
      editingJourneyId
        ? workspace.journeys.find((j) => j.id === editingJourneyId) || null
        : null,
    [editingJourneyId, workspace.journeys],
  );

  const handleSwitchTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    if (mainScrollRef.current) mainScrollRef.current.scrollTop = 0;
  };

  // Country & City Checklist Mutations
  const handleToggleCountryVisited = (country: string, checked: boolean) => {
    commitWorkspace((prev) => ({
      ...prev,
      manualChecks: {
        ...prev.manualChecks,
        countries: { ...prev.manualChecks.countries, [country]: checked },
      },
      livingPlaces: checked
        ? prev.livingPlaces
        : {
            ...prev.livingPlaces,
            countries: { ...prev.livingPlaces.countries, [country]: false },
          },
    }));
    showToast(
      `${COUNTRY_KR_DICT[country] || country} ${checked ? '방문 완료 ✓' : '미방문 변경'}`,
      checked ? 'success' : 'info',
    );
  };

  const handleToggleCountryLiving = (country: string, checked: boolean) => {
    commitWorkspace((prev) => ({
      ...prev,
      livingPlaces: {
        ...prev.livingPlaces,
        countries: { ...prev.livingPlaces.countries, [country]: checked },
      },
      manualChecks: checked
        ? {
            ...prev.manualChecks,
            countries: { ...prev.manualChecks.countries, [country]: true },
          }
        : prev.manualChecks,
    }));
    showToast(
      `${COUNTRY_KR_DICT[country] || country} ${checked ? '🏠 거주 지역 표시' : '거주 지역 해제'}`,
      checked ? 'living' : 'info',
    );
  };

  const handleToggleCityStatus = (country: string, cityName: string) => {
    const key = cityName.toLowerCase();
    if (cityPickMode === 'living') {
      const next = !getLivingCitiesSet(workspace, country).has(key);
      commitWorkspace((prev) => ({
        ...prev,
        livingPlaces: {
          countries: next
            ? { ...prev.livingPlaces.countries, [country]: true }
            : prev.livingPlaces.countries,
          cities: {
            ...prev.livingPlaces.cities,
            [country]: { ...(prev.livingPlaces.cities[country] || {}), [key]: next },
          },
        },
        manualChecks: next
          ? {
              ...prev.manualChecks,
              countries: { ...prev.manualChecks.countries, [country]: true },
            }
          : prev.manualChecks,
      }));
      showToast(`${cityName} ${next ? '🏠 거주 도시 지정' : '거주 도시 해제'}`, next ? 'living' : 'info');
    } else {
      const next = !getVisitedCitiesSet(workspace, country).has(key);
      const alreadyVisitedCountry = isCountryVisited(workspace, country);
      commitWorkspace((prev) => ({
        ...prev,
        manualChecks: {
          countries:
            next && !alreadyVisitedCountry
              ? { ...prev.manualChecks.countries, [country]: true }
              : prev.manualChecks.countries,
          cities: {
            ...prev.manualChecks.cities,
            [country]: { ...(prev.manualChecks.cities[country] || {}), [key]: next },
          },
        },
      }));
      showToast(`${cityName} ${next ? '방문 체크 ✓' : '체크 해제'}`, next ? 'success' : 'info');
    }
  };

  const handleAddCustomCity = (country: string, cityName: string) => {
    const clean = cityName.trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    const alreadyVisitedCountry = isCountryVisited(workspace, country);

    commitWorkspace((prev) => {
      const existing = prev.customCities[country] || [];
      const nextCustom = existing.some((c) => c.toLowerCase() === key)
        ? existing
        : [...existing, clean];

      return {
        ...prev,
        customCities: { ...prev.customCities, [country]: nextCustom },
        manualChecks: {
          countries: !alreadyVisitedCountry
            ? { ...prev.manualChecks.countries, [country]: true }
            : prev.manualChecks.countries,
          cities: {
            ...prev.manualChecks.cities,
            [country]: { ...(prev.manualChecks.cities[country] || {}), [key]: true },
          },
        },
      };
    });
    showToast(`${COUNTRY_KR_DICT[country] || country}에 "${clean}" 추가됨`, 'success');
  };

  // Journey CRUD & Diary Entries
  const handleOpenNewComposer = (presetCountry: string | null = null) => {
    setEditingJourneyId(null);
    setComposerPresetCountry(presetCountry);
    setComposerOpen(true);
  };

  const handleOpenEditComposer = (journeyId: string) => {
    setEditingJourneyId(journeyId);
    setComposerPresetCountry(null);
    setComposerOpen(true);
  };

  const handleSaveJourney = (record: JourneyRecord, isEdit: boolean) => {
    commitWorkspace((prev) => {
      const nextJourneys = isEdit
        ? prev.journeys.map((j) => (j.id === record.id ? record : j))
        : [...prev.journeys, record];

      const nextManualCountries = { ...prev.manualChecks.countries };
      const nextLivingCountries = { ...prev.livingPlaces.countries };
      const nextLivingCities = { ...prev.livingPlaces.cities };

      for (const c of record.countries) {
        nextManualCountries[c] = true;
      }
      if (record.tripType === 'Living & Base') {
        for (const st of record.stops) {
          nextLivingCountries[st.country] = true;
          const cityMap = { ...(nextLivingCities[st.country] || {}) };
          for (const ct of st.cities) cityMap[ct.toLowerCase()] = true;
          nextLivingCities[st.country] = cityMap;
        }
      }

      return {
        ...prev,
        journeys: nextJourneys,
        manualChecks: { ...prev.manualChecks, countries: nextManualCountries },
        livingPlaces: { countries: nextLivingCountries, cities: nextLivingCities },
      };
    });

    if (record.countries[0]) setSelectedCountry(record.countries[0]);
    setSelectedJourneyId(record.id);
    setComposerOpen(false);
    showToast(
      isEdit ? '여정과 일기가 수정되었습니다.' : `"${record.title}" 여정이 저장되었습니다!`,
      record.tripType === 'Living & Base' ? 'living' : 'success',
    );
  };

  const handleDeleteJourney = (id: string) => {
    commitWorkspace((prev) => ({
      ...prev,
      journeys: prev.journeys.filter((j) => j.id !== id),
    }));
    if (selectedJourneyId === id) setSelectedJourneyId(null);
    setComposerOpen(false);
    showToast('여정이 삭제되었습니다.');
  };

  const handleAddQuickPhotos = (journeyId: string, newPhotos: string[]) => {
    commitWorkspace((prev) => ({
      ...prev,
      journeys: prev.journeys.map((j) =>
        j.id === journeyId ? { ...j, photos: [...newPhotos, ...(j.photos || [])] } : j,
      ),
    }));
    showToast('사진이 추억 앨범에 바로 추가되었습니다!', 'success');
  };

  const handleAddDiaryEntry = (journeyId: string, entry: DiaryDayEntry) => {
    commitWorkspace((prev) => ({
      ...prev,
      journeys: prev.journeys.map((j) =>
        j.id === journeyId
          ? { ...j, diaryEntries: [...(j.diaryEntries || []), entry] }
          : j,
      ),
    }));
    showToast('여행 일기 한 페이지가 저장되었습니다!', 'success');
  };

  const handleDeleteDiaryEntry = (journeyId: string, entryId: string) => {
    commitWorkspace((prev) => ({
      ...prev,
      journeys: prev.journeys.map((j) =>
        j.id === journeyId
          ? { ...j, diaryEntries: (j.diaryEntries || []).filter((e) => e.id !== entryId) }
          : j,
      ),
    }));
    showToast('일기 페이지가 삭제되었습니다.');
  };

  const handleSelectCountryOnMap = (country: string, openMobileSheet: boolean) => {
    setSelectedCountry(country);
    if (openMobileSheet && (mobilePreview || window.innerWidth < 1024)) {
      setMobileDetailOpen(true);
    }
  };

  const handleJumpToCountryOnMap = (country: string) => {
    setSelectedCountry(country);
    handleSwitchTab('map');
    if (mobilePreview || window.innerWidth < 1024) setMobileDetailOpen(true);
  };

  const handleOpenJourneyInDiary = (journeyId: string) => {
    setMobileDetailOpen(false);
    setSelectedJourneyId(journeyId);
    handleSwitchTab('logs');
  };

  const handleSaveProfile = (nextProfile: TravelerProfile) => {
    commitWorkspace((prev) => ({ ...prev, profile: nextProfile }));
    showToast('여권 프로필이 업데이트되었습니다.', 'success');
  };

  const handleSwitchWorkspaceSlot = (slot: WorkspaceSlot) => {
    setWorkspaceSlot(slot);
    setSelectedJourneyId(slot === 'personal' ? 'TRP-058' : null);
    setSelectedCountry(slot === 'personal' ? 'Malaysia' : 'South Korea');
    setProfileModalOpen(false);
    showToast(
      slot === 'personal'
        ? '내 여권(@liah) 워크스페이스로 전환했습니다.'
        : '신규 유저 체험 모드(@guest)로 전환했습니다. 자유롭게 테스트해 보세요!',
      'info',
    );
  };

  const handleResetToSeed = async () => {
    const repo = getActiveRepository(cloudUser);
    const fresh = await repo.resetWorkspace(workspaceSlot);
    setWorkspace(fresh);
    showToast(
      workspaceSlot === 'personal'
        ? '초기 59개 통합 여정(Liah 데이터)으로 복원되었습니다.'
        : '체험용 빈 여권이 초기화되었습니다.',
    );
  };

  return (
    <>
      {/* Exit Mobile Preview Floating Button */}
      {mobilePreview && (
        <button
          type="button"
          onClick={() => setMobilePreview(false)}
          className="fixed top-5 right-5 z-50 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#141C21] text-xs font-extrabold shadow-xl border border-[#E8E5DE] hover:bg-[#F8F7F4] transition"
        >
          <Monitor className="w-4 h-4" />
          <span>PC 뷰로 복귀</span>
        </button>
      )}

      <div id="appShell" className="min-h-screen lg:flex">
        {/* PC Collapsible Sidebar */}
        <Sidebar
          activeTab={activeTab}
          onSwitchTab={handleSwitchTab}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => {
            setSidebarCollapsed((v) => !v);
            showToast(sidebarCollapsed ? '좌측 메뉴바를 펼쳤습니다.' : '좌측 메뉴바를 접었습니다.');
          }}
          mobilePreview={mobilePreview}
          onToggleMobilePreview={() => {
            setMobilePreview(true);
            showToast('모바일 앱 뷰 미리보기 모드');
          }}
          profile={workspace.profile}
          workspaceSlot={workspaceSlot}
          lastUpdated={workspace.lastUpdated}
          stats={stats}
          backendStatus={backendStatus}
          onOpenComposer={() => handleOpenNewComposer(null)}
          onOpenDbModal={() => setDbModalOpen(true)}
          onOpenProfileModal={() => setProfileModalOpen(true)}
        />

        {/* Right Scroll Column */}
        <div ref={mainScrollRef} id="mainScrollColumn" className="flex-1 min-w-0 flex flex-col">
          <TopHeader
            activeTab={activeTab}
            mobilePreview={mobilePreview}
            profile={workspace.profile}
            workspaceSlot={workspaceSlot}
            lastUpdated={workspace.lastUpdated}
            stats={stats}
            searchQuery={searchQuery}
            filteredCount={filteredJourneys.length}
            onSearchChange={setSearchQuery}
            onOpenDbModal={() => setDbModalOpen(true)}
            onOpenProfileModal={() => setProfileModalOpen(true)}
          />

          {/* Sandbox Service Preview Banner */}
          {workspaceSlot === 'sandbox' && (
            <div className="bg-[#EEF2FF] border-b border-[#4361EE]/20 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#2D44B8]">
                ✨ 서비스 신규 유저 체험 모드 (@guest) — 내 실제 데이터(@liah)와 완전히 분리되어 있습니다.
              </span>
              <button
                type="button"
                onClick={() => handleSwitchWorkspaceSlot('personal')}
                className="px-2.5 py-1 rounded-lg bg-[#4361EE] text-white font-extrabold text-[11px]"
              >
                내 여권(@liah)으로 돌아가기
              </button>
            </div>
          )}

          {/* Main Workspace */}
          <main className="flex-1 w-full max-w-[1380px] mx-auto px-3 sm:px-5 lg:px-6 py-4 pb-24 lg:pb-10 space-y-4">
            {!hydrated ? (
              <div className="py-20 text-center text-xs font-bold text-[#0D6E7A]">
                여행 발자국 데이터를 불러오는 중...
              </div>
            ) : (
              <>
                <KpiStrip
                  stats={stats}
                  mobilePreview={mobilePreview}
                  onJumpToStats={() => handleSwitchTab('stats')}
                />

                {activeTab === 'map' && (
                  <section
                    className={`grid gap-4 items-start ${
                      mobilePreview ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
                    }`}
                  >
                    <div className={mobilePreview ? 'space-y-4' : 'lg:col-span-8 space-y-4'}>
                      <WorldMapPanel
                        workspace={workspace}
                        stats={stats}
                        filteredJourneys={filteredJourneys}
                        searchQuery={searchQuery}
                        selectedCountry={selectedCountry}
                        onSelectCountry={handleSelectCountryOnMap}
                      />

                      <WorldChecklistAccordion
                        workspace={workspace}
                        globalSearch={searchQuery}
                        mobilePreview={mobilePreview}
                        cityPickMode={cityPickMode}
                        onChangeCityPickMode={setCityPickMode}
                        onToggleCountryVisited={handleToggleCountryVisited}
                        onToggleCountryLiving={handleToggleCountryLiving}
                        onToggleCityStatus={handleToggleCityStatus}
                        onAddCustomCity={handleAddCustomCity}
                        onSelectCountryOnMap={handleSelectCountryOnMap}
                        onAddJourneyForCountry={(country) => handleOpenNewComposer(country)}
                      />
                    </div>

                    {!mobilePreview && (
                      <aside className="hidden lg:flex lg:col-span-4 bg-white rounded-2xl border border-[#E8E5DE] shadow-[0_2px_12px_rgba(0,0,0,0.03)] flex-col overflow-hidden sticky top-16 max-h-[calc(100vh-5.2rem)]">
                        <div className="flex-1 overflow-y-auto">
                          <CountryInspector
                            countryName={selectedCountry}
                            workspace={workspace}
                            filteredJourneys={filteredJourneys}
                            searchQuery={searchQuery}
                            cityPickMode={cityPickMode}
                            onChangeCityPickMode={setCityPickMode}
                            onToggleCountryVisited={handleToggleCountryVisited}
                            onToggleCountryLiving={handleToggleCountryLiving}
                            onToggleCityStatus={handleToggleCityStatus}
                            onAddCustomCity={handleAddCustomCity}
                            onAddJourneyForCountry={(country) => handleOpenNewComposer(country)}
                            onOpenJourneyInDiary={handleOpenJourneyInDiary}
                            onOpenLightbox={setLightboxSrc}
                          />
                        </div>
                      </aside>
                    )}
                  </section>
                )}

                {activeTab === 'logs' && (
                  <TravelDiaryTab
                    journeys={workspace.journeys}
                    filteredJourneys={filteredJourneys}
                    selectedJourneyId={selectedJourneyId}
                    mobilePreview={mobilePreview}
                    onSelectJourney={(id) => setSelectedJourneyId(id)}
                    onEditJourney={handleOpenEditComposer}
                    onAddQuickPhotos={handleAddQuickPhotos}
                    onAddDiaryEntry={handleAddDiaryEntry}
                    onDeleteDiaryEntry={handleDeleteDiaryEntry}
                    onJumpToMapCountry={handleJumpToCountryOnMap}
                    onOpenLightbox={setLightboxSrc}
                    onOpenNewComposer={() => handleOpenNewComposer(null)}
                    onToast={showToast}
                  />
                )}

                {activeTab === 'stats' && (
                  <FootprintStatsTab
                    workspace={workspace}
                    stats={stats}
                    mobilePreview={mobilePreview}
                    onJumpToCountryOnMap={handleJumpToCountryOnMap}
                    onToast={showToast}
                  />
                )}
              </>
            )}
          </main>

          {/* Mobile Bottom Navigation */}
          <nav
            className={`${
              mobilePreview ? 'flex sticky bottom-0' : 'lg:hidden fixed bottom-0 left-0 right-0 flex'
            } z-30 bg-white/95 backdrop-blur-md border-t border-[#E8E5DE] px-3 pt-1.5 pb-safe items-center justify-around shadow-[0_-4px_20px_rgba(0,0,0,0.06)]`}
            aria-label="모바일 하단 메뉴"
          >
            <button
              type="button"
              onClick={() => handleSwitchTab('map')}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold transition ${
                activeTab === 'map' ? 'text-[#0D6E7A] bg-[#E6F4F6]' : 'text-[#7D8C95]'
              }`}
            >
              <Map className="w-5 h-5" />
              <span>지도·체크</span>
            </button>

            <button
              type="button"
              onClick={() => handleSwitchTab('logs')}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold transition ${
                activeTab === 'logs' ? 'text-[#0D6E7A] bg-[#E6F4F6]' : 'text-[#7D8C95]'
              }`}
            >
              <BookOpen className="w-5 h-5" />
              <span>여행 일기</span>
            </button>

            <button
              type="button"
              onClick={() => handleSwitchTab('stats')}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold transition ${
                activeTab === 'stats' ? 'text-[#0D6E7A] bg-[#E6F4F6]' : 'text-[#7D8C95]'
              }`}
            >
              <BarChart3 className="w-5 h-5" />
              <span>총정리</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenNewComposer(null)}
              className="flex items-center gap-1 px-3.5 py-2 rounded-2xl bg-[#141C21] text-white text-xs font-extrabold shadow-md active:scale-95 transition"
            >
              <Plus className="w-4 h-4" />
              <span>일기</span>
            </button>
          </nav>
        </div>
      </div>

      {/* Mobile Bottom Sheet: Country Inspector */}
      {mobileDetailOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <div
            className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setMobileDetailOpen(false)}
          />
          <div className="relative w-full max-w-lg max-h-[88vh] bg-white rounded-t-3xl shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-center pt-2.5 pb-1">
              <div className="w-10 h-1.5 rounded-full bg-[#D6D3CC]" />
            </div>
            <div className="flex items-center justify-between px-4 pb-2 border-b border-[#EFECE6]">
              <span className="text-xs font-bold text-[#0D6E7A]">국가 · 도시 상세 및 여행 일기</span>
              <button
                type="button"
                onClick={() => setMobileDetailOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#F5F3EE] text-[#606F78]"
                aria-label="닫기"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <CountryInspector
                countryName={selectedCountry}
                workspace={workspace}
                filteredJourneys={filteredJourneys}
                searchQuery={searchQuery}
                cityPickMode={cityPickMode}
                onChangeCityPickMode={setCityPickMode}
                onToggleCountryVisited={handleToggleCountryVisited}
                onToggleCountryLiving={handleToggleCountryLiving}
                onToggleCityStatus={handleToggleCityStatus}
                onAddCustomCity={handleAddCustomCity}
                onAddJourneyForCountry={(country) => {
                  setMobileDetailOpen(false);
                  handleOpenNewComposer(country);
                }}
                onOpenJourneyInDiary={handleOpenJourneyInDiary}
                onOpenLightbox={setLightboxSrc}
              />
            </div>
          </div>
        </div>
      )}

      {/* 3-Step Multi-Country Journey & Diary Composer Modal */}
      <JourneyComposerModal
        open={composerOpen}
        editingJourney={editingJourney}
        presetCountry={composerPresetCountry}
        workspace={workspace}
        onClose={() => setComposerOpen(false)}
        onSave={handleSaveJourney}
        onDelete={handleDeleteJourney}
        onToast={showToast}
      />

      {/* DB & Sync Center Modal */}
      <DbSyncModal
        open={dbModalOpen}
        workspace={workspace}
        workspaceSlot={workspaceSlot}
        cloudUser={cloudUser}
        backendStatus={backendStatus}
        onClose={() => setDbModalOpen(false)}
        onImportWorkspace={(next) => commitWorkspace(() => next, true)}
        onImportJourneys={(journeys) =>
          commitWorkspace((prev) => ({ ...prev, journeys }), true)
        }
        onResetToSeed={() => void handleResetToSeed()}
        onToast={showToast}
      />

      {/* Profile & Service Preview Modal */}
      <ProfileServiceModal
        open={profileModalOpen}
        profile={workspace.profile}
        workspaceSlot={workspaceSlot}
        onClose={() => setProfileModalOpen(false)}
        onSaveProfile={handleSaveProfile}
        onSwitchWorkspaceSlot={handleSwitchWorkspaceSlot}
      />

      {/* Photo Lightbox */}
      {lightboxSrc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/88"
          onClick={() => setLightboxSrc(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxSrc(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white"
            aria-label="사진 닫기"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxSrc}
            alt="여행 대표 사진 확대"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[86vh] rounded-2xl shadow-2xl object-contain"
          />
        </div>
      )}

      {/* Toast Container */}
      <div className="pointer-events-none fixed bottom-20 lg:bottom-6 right-4 z-50 flex flex-col gap-2">
        {toasts.map((t) => {
          const bg =
            t.type === 'error'
              ? 'bg-rose-600'
              : t.type === 'success'
                ? 'bg-[#0D6E7A]'
                : t.type === 'living'
                  ? 'bg-[#4361EE]'
                  : 'bg-[#141C21]';
          return (
            <div
              key={t.id}
              className={`toast-item ${bg} text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg`}
            >
              {t.msg}
            </div>
          );
        })}
      </div>
    </>
  );
}
