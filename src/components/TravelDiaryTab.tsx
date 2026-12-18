import { useMemo, useState } from 'react';
import { BookPlus, Camera, Dice5, Edit3, Plus, Star, Trash2, X } from 'lucide-react';
import {
  CATALOG_BY_COUNTRY,
  CONTINENT_META,
  CONTINENT_ORDER,
  COUNTRY_KR_DICT,
  DIARY_MOODS,
  DIARY_WEATHERS,
  THEME_MAP,
  THEME_TYPES,
  resolveAssetUrl,
} from '../data/catalog';
import { formatDateRange, getMonthSpanCount } from '../lib/stats';
import { compressImageToDataUrl } from '../lib/imageCompress';
import type { DiaryDayEntry, JourneyRecord } from '../types/travel';

type LogMode = 'date' | 'country' | 'theme';
type LogLayout = 'journal' | 'gallery';

interface TravelDiaryTabProps {
  journeys: JourneyRecord[];
  filteredJourneys: JourneyRecord[];
  selectedJourneyId: string | null;
  mobilePreview: boolean;
  onSelectJourney: (id: string, openModal: boolean) => void;
  onEditJourney: (id: string) => void;
  onAddQuickPhotos: (journeyId: string, photos: string[]) => void;
  onAddDiaryEntry: (journeyId: string, entry: DiaryDayEntry) => void;
  onDeleteDiaryEntry: (journeyId: string, entryId: string) => void;
  onJumpToMapCountry: (country: string) => void;
  onOpenLightbox: (src: string) => void;
  onOpenNewComposer: () => void;
  onToast: (msg: string, type?: 'info' | 'success' | 'error' | 'living') => void;
}

interface LogSection {
  label: string;
  count: number;
  items: JourneyRecord[];
}

export function TravelDiaryTab({
  journeys,
  filteredJourneys,
  selectedJourneyId,
  mobilePreview,
  onSelectJourney,
  onEditJourney,
  onAddQuickPhotos,
  onAddDiaryEntry,
  onDeleteDiaryEntry,
  onJumpToMapCountry,
  onOpenLightbox,
  onOpenNewComposer,
  onToast,
}: TravelDiaryTabProps) {
  const [logMode, setLogMode] = useState<LogMode>('date');
  const [logLayout, setLogLayout] = useState<LogLayout>('journal');
  const [yearFilter, setYearFilter] = useState<string>('ALL');
  const [contFilter, setContFilter] = useState<string>('ALL');
  const [themeFilter, setThemeFilter] = useState<string>('ALL');
  const [sortDesc, setSortDesc] = useState<boolean>(true);
  const [mobileModalOpen, setMobileModalOpen] = useState<boolean>(false);

  // Quick inline diary composer state
  const [showInlineDiary, setShowInlineDiary] = useState(false);
  const [diaryDayLabel, setDiaryDayLabel] = useState('');
  const [diaryDate, setDiaryDate] = useState('');
  const [diaryLocation, setDiaryLocation] = useState('');
  const [diaryWeather, setDiaryWeather] = useState(DIARY_WEATHERS[0]);
  const [diaryMood, setDiaryMood] = useState(DIARY_MOODS[0]);
  const [diaryTitle, setDiaryTitle] = useState('');
  const [diaryContent, setDiaryContent] = useState('');

  const allYears = useMemo(
    () => Array.from(new Set(journeys.map((j) => j.year))).sort((a, b) => b - a),
    [journeys],
  );

  const { sections, flatOrder } = useMemo(() => {
    const secs: LogSection[] = [];
    const order: string[] = [];

    if (logMode === 'date') {
      const list = (
        yearFilter === 'ALL'
          ? filteredJourneys
          : filteredJourneys.filter((j) => String(j.year) === yearFilter)
      )
        .slice()
        .sort((a, b) =>
          sortDesc
            ? (b.startDate || '').localeCompare(a.startDate || '')
            : (a.startDate || '').localeCompare(b.startDate || ''),
        );

      const grouped: Record<number, JourneyRecord[]> = {};
      for (const j of list) {
        (grouped[j.year] = grouped[j.year] || []).push(j);
      }
      const yearsSorted = Object.keys(grouped)
        .map(Number)
        .sort((a, b) => (sortDesc ? b - a : a - b));

      for (const yr of yearsSorted) {
        secs.push({ label: `${yr}년`, count: grouped[yr].length, items: grouped[yr] });
        for (const item of grouped[yr]) order.push(item.id);
      }
    } else if (logMode === 'country') {
      const list =
        contFilter === 'ALL'
          ? filteredJourneys
          : filteredJourneys.filter((j) => (j.continents || []).includes(contFilter as never));

      const byCountry: Record<string, JourneyRecord[]> = {};
      for (const j of list) {
        for (const c of j.countries || []) {
          if (contFilter !== 'ALL' && CATALOG_BY_COUNTRY[c]?.continent !== contFilter) continue;
          (byCountry[c] = byCountry[c] || []).push(j);
        }
      }
      const countriesSorted = Object.keys(byCountry).sort(
        (a, b) => byCountry[b].length - byCountry[a].length,
      );
      for (const c of countriesSorted) {
        const items = byCountry[c]
          .slice()
          .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));
        secs.push({
          label: `${COUNTRY_KR_DICT[c] || c} (${c})`,
          count: items.length,
          items,
        });
        for (const x of items) {
          if (!order.includes(x.id)) order.push(x.id);
        }
      }
    } else {
      const list =
        themeFilter === 'ALL'
          ? filteredJourneys
          : filteredJourneys.filter((j) => j.tripType === themeFilter);
      const byTheme: Record<string, JourneyRecord[]> = {};
      for (const j of list) {
        const k = j.tripType || 'Leisure';
        (byTheme[k] = byTheme[k] || []).push(j);
      }
      const themesSorted = Object.keys(byTheme).sort(
        (a, b) => byTheme[b].length - byTheme[a].length,
      );
      for (const tk of themesSorted) {
        const tm = THEME_MAP[tk] || { emoji: '✈️', label: tk };
        const items = byTheme[tk]
          .slice()
          .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));
        secs.push({ label: `${tm.emoji} ${tm.label}`, count: items.length, items });
        for (const x of items) order.push(x.id);
      }
    }

    return { sections: secs, flatOrder: order };
  }, [filteredJourneys, logMode, yearFilter, contFilter, themeFilter, sortDesc]);

  const effectiveSelectedId = useMemo(() => {
    if (selectedJourneyId && flatOrder.includes(selectedJourneyId)) return selectedJourneyId;
    if (flatOrder.includes('TRP-058')) return 'TRP-058';
    return flatOrder[0] || null;
  }, [selectedJourneyId, flatOrder]);

  const activeJourney = useMemo(
    () => journeys.find((j) => j.id === effectiveSelectedId) || null,
    [journeys, effectiveSelectedId],
  );

  const useGallery = !mobilePreview && logLayout === 'gallery';

  const handleCardSelect = (id: string) => {
    setShowInlineDiary(false);
    const shouldOpenModal = mobilePreview || window.innerWidth < 1024 || logLayout === 'gallery';
    onSelectJourney(id, shouldOpenModal);
    if (shouldOpenModal) setMobileModalOpen(true);
  };

  const handleRandomMemory = () => {
    const pool = flatOrder.length ? flatOrder : journeys.map((j) => j.id);
    if (!pool.length) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    handleCardSelect(pick);
    const rec = journeys.find((j) => j.id === pick);
    if (rec) onToast(`🎲 ${rec.year}년 "${rec.title}" 추억을 꺼내왔어요!`);
  };

  const handleQuickPhotoUpload = async (journeyId: string, files: FileList | null) => {
    if (!files?.length) return;
    const compressed: string[] = [];
    for (const f of Array.from(files)) {
      compressed.push(await compressImageToDataUrl(f, 1100, 0.8));
    }
    onAddQuickPhotos(journeyId, compressed);
  };

  const handleSaveInlineDiary = (journey: JourneyRecord) => {
    if (!diaryContent.trim() && !diaryTitle.trim()) {
      onToast('일기 제목이나 본문을 입력해 주세요.', 'error');
      return;
    }
    const nextDayNum = (journey.diaryEntries?.length || 0) + 1;
    const entry: DiaryDayEntry = {
      id: `DIARY-${Date.now()}`,
      dayLabel: diaryDayLabel.trim() || `Day ${nextDayNum}`,
      date: diaryDate || undefined,
      location: diaryLocation.trim() || journey.cities[0] || journey.countriesKr[0] || '',
      weather: diaryWeather,
      mood: diaryMood,
      title: diaryTitle.trim() || `${diaryDayLabel.trim() || `Day ${nextDayNum}`}의 기록`,
      content: diaryContent.trim(),
    };
    onAddDiaryEntry(journey.id, entry);
    setDiaryDayLabel('');
    setDiaryDate('');
    setDiaryLocation('');
    setDiaryTitle('');
    setDiaryContent('');
    setShowInlineDiary(false);
  };

  const renderReaderBody = (j: JourneyRecord | null) => {
    if (!j) {
      return (
        <div className="p-12 text-center space-y-3 text-[#606F78]">
          <p className="text-4xl">📔</p>
          <p className="text-sm font-extrabold text-[#141C21]">목록에서 여행 일기를 선택해 보세요</p>
          <p className="text-xs">
            멀티 국가 루트, 사진 앨범, 일자별 여행 일기를 매거진 스타일로 감상할 수 있습니다.
          </p>
          <button
            type="button"
            onClick={onOpenNewComposer}
            className="mt-2 px-4 py-2 rounded-xl bg-[#0D6E7A] text-white text-xs font-extrabold hover:bg-[#09525B] transition"
          >
            + 첫 여행 일기 쓰기
          </button>
        </div>
      );
    }

    const tm = THEME_MAP[j.tripType] || { emoji: '✈️', label: j.tripType || '자유여행' };
    const hasUserPhotos = Array.isArray(j.photos) && j.photos.length > 0;
    const resolvedPhotos = hasUserPhotos ? j.photos.map(resolveAssetUrl) : [resolveAssetUrl(null)];
    const spanMonths = getMonthSpanCount(j);
    const stops = j.stops || [];
    const diaryEntries = j.diaryEntries || [];

    const idx = flatOrder.indexOf(j.id);
    const prevId = idx > 0 ? flatOrder[idx - 1] : null;
    const nextId = idx >= 0 && idx < flatOrder.length - 1 ? flatOrder[idx + 1] : null;

    const related = journeys
      .filter(
        (r) =>
          r.id !== j.id &&
          (r.tripType === j.tripType || (r.countries || []).some((c) => (j.countries || []).includes(c))),
      )
      .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''))
      .slice(0, 4);

    return (
      <div>
        {/* Cinematic Photo Hero */}
        <div className="relative aspect-[16/9] max-h-[340px] w-full bg-[#141C21] overflow-hidden group">
          <img
            src={resolvedPhotos[0]}
            alt={j.title}
            onClick={() => onOpenLightbox(resolvedPhotos[0])}
            className="w-full h-full object-cover cursor-pointer group-hover:scale-[1.02] transition duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/10 pointer-events-none" />

          {/* Floating Badges */}
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={`px-3 py-1 rounded-full text-white text-[11px] font-extrabold shadow-md ${
                  j.tripType === 'Living & Base' ? 'bg-[#4361EE]' : 'bg-[#0D6E7A]'
                }`}
              >
                {tm.emoji} {tm.label}
              </span>
              <span className="px-3 py-1 rounded-full bg-white/92 text-[#141C21] text-[11px] font-extrabold shadow-sm">
                {formatDateRange(j)}
                {spanMonths > 1 && !j.exactStartDate ? ` · ${spanMonths}개월` : ''}
              </span>
              {hasUserPhotos && (
                <span className="px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-sm text-white text-[11px] font-bold">
                  📷 {resolvedPhotos.length}
                </span>
              )}
            </div>
            <label className="px-3 py-1.5 rounded-full bg-white/95 hover:bg-white text-[#141C21] text-[11px] font-extrabold shadow-md cursor-pointer transition shrink-0 inline-flex items-center gap-1">
              <Camera className="w-3.5 h-3.5" />
              <span>사진 추가</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  void handleQuickPhotoUpload(j.id, e.target.files);
                  e.target.value = '';
                }}
              />
            </label>
          </div>

          {/* Magazine Headline */}
          <div className="absolute bottom-5 left-5 right-5 text-white space-y-1.5">
            <div className="flex items-center gap-2 text-[11px] font-bold text-white/85 flex-wrap">
              <span>JOURNEY #{j.tripNo || '-'}</span>
              <span>·</span>
              <span>
                {stops.length}개국 · {(j.cities || []).length}개 도시
              </span>
              {j.companion && (
                <>
                  <span>·</span>
                  <span>👥 {j.companion}</span>
                </>
              )}
              {j.rating ? (
                <>
                  <span>·</span>
                  <span className="text-amber-300">{'★'.repeat(j.rating)}</span>
                </>
              ) : null}
            </div>
            <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight leading-tight">
              {j.title}
            </h2>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {/* Mood & Highlight Pills */}
          {(j.mood || (j.highlights && j.highlights.length > 0)) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {j.mood && (
                <span className="px-2.5 py-1 rounded-full bg-[#FFF0EC] text-[#C9462C] text-xs font-bold">
                  {j.mood}
                </span>
              )}
              {(j.highlights || []).map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 rounded-full bg-[#E6F4F6] text-[#0D6E7A] text-xs font-bold"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* Photo Album Strip */}
          {resolvedPhotos.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {resolvedPhotos.map((p, i) => (
                <button
                  key={`${p}-${i}`}
                  type="button"
                  onClick={() => onOpenLightbox(p)}
                  className={`shrink-0 w-24 h-16 rounded-xl overflow-hidden border-2 hover:opacity-90 ${
                    i === 0 ? 'border-[#0D6E7A]' : 'border-transparent'
                  }`}
                >
                  <img src={p} alt={`앨범 사진 ${i + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Multi-Country Route Stepper */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-extrabold text-[#7D8C95] uppercase tracking-wider">
                Journey Route · 방문 루트
              </p>
              <span className="text-[11px] font-bold text-[#0D6E7A]">국가 클릭 시 지도로 이동</span>
            </div>
            <div className="space-y-2">
              {stops.map((st, sIdx) => (
                <div key={`${st.country}-${sIdx}`} className="flex items-start gap-3">
                  <div className="flex flex-col items-center shrink-0 pt-1">
                    <span className="w-6 h-6 rounded-full bg-[#141C21] text-white text-[11px] font-extrabold flex items-center justify-center">
                      {sIdx + 1}
                    </span>
                    {sIdx < stops.length - 1 && <div className="w-0.5 h-6 bg-[#E0DDD5] my-1" />}
                  </div>
                  <div className="flex-1 min-w-0 p-3 rounded-2xl bg-[#FAF9F6] border border-[#E8E5DE] flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setMobileModalOpen(false);
                            onJumpToMapCountry(st.country);
                          }}
                          className="text-sm font-extrabold text-[#141C21] hover:text-[#0D6E7A] transition"
                        >
                          {st.countryKr || st.country}
                        </button>
                        <span className="text-[11px] text-[#8E9BA4] font-medium">{st.country}</span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {(st.cities || []).map((ct) => (
                          <span
                            key={ct}
                            className="px-2 py-0.5 rounded-full bg-white border border-[#E8E5DE] text-[11px] font-semibold text-[#43525B]"
                          >
                            {ct}
                          </span>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileModalOpen(false);
                        onJumpToMapCountry(st.country);
                      }}
                      className="text-[11px] font-bold text-[#0D6E7A] hover:underline shrink-0"
                    >
                      지도 ↗
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Editorial Overview Memo */}
          <div className="space-y-2">
            <p className="text-[11px] font-extrabold text-[#7D8C95] uppercase tracking-wider">
              Travel Note · 여정 총평 &amp; 메모
            </p>
            <div className="p-5 rounded-2xl bg-[#FCFBF8] border border-[#EAE6DD] text-[14px] text-[#1E2930] leading-7 whitespace-pre-line">
              {j.memo ? (
                j.memo
              ) : (
                <span className="text-[#8E9BA4] italic">
                  아직 작성된 총평이 없습니다. 편집을 눌러 이 여정의 이야기를 남겨보세요.
                </span>
              )}
            </div>
          </div>

          {/* Day-by-Day Travel Diary Entries (일기처럼 남기는 공간!) */}
          <div className="space-y-3 pt-2 border-t border-[#EFECE6]">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-extrabold text-[#7D8C95] uppercase tracking-wider">
                  Travel Diary · 일자별 여행 일기 ({diaryEntries.length})
                </p>
                <p className="text-[11px] text-[#8E9BA4] mt-0.5">
                  하루의 기분·날씨·장소와 함께 일기처럼 추억을 차곡차곡 기록하세요.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowInlineDiary((v) => !v)}
                className="px-3 py-1.5 rounded-xl bg-[#E6F4F6] hover:bg-[#D5ECEF] text-[#0D6E7A] text-xs font-extrabold inline-flex items-center gap-1 shrink-0 transition"
              >
                <BookPlus className="w-3.5 h-3.5" />
                <span>{showInlineDiary ? '닫기' : '+ 일기 페이지 쓰기'}</span>
              </button>
            </div>

            {/* Inline Quick Diary Composer */}
            {showInlineDiary && (
              <div className="p-4 rounded-2xl bg-[#F3FAFB] border border-[#0D6E7A]/25 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={diaryDayLabel}
                    onChange={(e) => setDiaryDayLabel(e.target.value)}
                    placeholder={`Day ${diaryEntries.length + 1}`}
                    className="px-3 py-2 text-xs font-bold bg-white border border-[#DCD8CF] rounded-xl focus:border-[#0D6E7A] outline-none"
                  />
                  <input
                    type="date"
                    value={diaryDate}
                    onChange={(e) => setDiaryDate(e.target.value)}
                    className="px-3 py-2 text-xs bg-white border border-[#DCD8CF] rounded-xl focus:border-[#0D6E7A] outline-none"
                  />
                  <input
                    type="text"
                    value={diaryLocation}
                    onChange={(e) => setDiaryLocation(e.target.value)}
                    placeholder="도시 / 포인트 (예: 시파단 바라쿠다)"
                    className="col-span-2 sm:col-span-1 px-3 py-2 text-xs bg-white border border-[#DCD8CF] rounded-xl focus:border-[#0D6E7A] outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={diaryWeather}
                    onChange={(e) => setDiaryWeather(e.target.value)}
                    className="px-3 py-2 text-xs font-semibold bg-white border border-[#DCD8CF] rounded-xl outline-none"
                  >
                    {DIARY_WEATHERS.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                  <select
                    value={diaryMood}
                    onChange={(e) => setDiaryMood(e.target.value)}
                    className="px-3 py-2 text-xs font-semibold bg-white border border-[#DCD8CF] rounded-xl outline-none"
                  >
                    {DIARY_MOODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  value={diaryTitle}
                  onChange={(e) => setDiaryTitle(e.target.value)}
                  placeholder="오늘의 일기 한 줄 제목"
                  className="w-full px-3 py-2 text-xs font-bold bg-white border border-[#DCD8CF] rounded-xl focus:border-[#0D6E7A] outline-none"
                />
                <textarea
                  rows={4}
                  value={diaryContent}
                  onChange={(e) => setDiaryContent(e.target.value)}
                  placeholder="오늘 보고 느낀 풍경, 맛있었던 음식, 인상 깊었던 순간을 일기처럼 자유롭게 적어보세요..."
                  className="w-full px-3 py-2.5 text-xs leading-relaxed bg-white border border-[#DCD8CF] rounded-xl focus:border-[#0D6E7A] outline-none resize-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowInlineDiary(false)}
                    className="px-3 py-1.5 rounded-xl bg-white border border-[#E8E5DE] text-xs font-bold text-[#606F78]"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveInlineDiary(j)}
                    className="px-4 py-1.5 rounded-xl bg-[#0D6E7A] hover:bg-[#09525B] text-white text-xs font-extrabold"
                  >
                    일기 저장
                  </button>
                </div>
              </div>
            )}

            {/* Diary Entries List */}
            {diaryEntries.length > 0 ? (
              <div className="space-y-3">
                {diaryEntries.map((entry) => (
                  <article
                    key={entry.id}
                    className="p-4 rounded-2xl bg-[#FCFBF8] border border-[#E8E5DE] space-y-2 relative"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md bg-[#141C21] text-white text-[10px] font-extrabold">
                          {entry.dayLabel}
                        </span>
                        {entry.date && (
                          <span className="text-[11px] font-bold text-[#0D6E7A]">{entry.date}</span>
                        )}
                        {entry.location && (
                          <span className="text-[11px] font-semibold text-[#606F78]">
                            📍 {entry.location}
                          </span>
                        )}
                        {entry.weather && (
                          <span className="px-2 py-0.5 rounded-full bg-white border border-[#E8E5DE] text-[10px] font-semibold text-[#43525B]">
                            {entry.weather}
                          </span>
                        )}
                        {entry.mood && (
                          <span className="px-2 py-0.5 rounded-full bg-[#FFF0EC] text-[10px] font-bold text-[#C9462C]">
                            {entry.mood}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteDiaryEntry(j.id, entry.id)}
                        className="p-1 rounded-lg text-[#9AA6AE] hover:text-rose-600 hover:bg-rose-50 transition"
                        title="일기 페이지 삭제"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <h4 className="text-sm font-extrabold text-[#141C21]">{entry.title}</h4>
                    <p className="text-[13px] text-[#28353D] leading-7 whitespace-pre-line">
                      {entry.content}
                    </p>
                  </article>
                ))}
              </div>
            ) : (
              !showInlineDiary && (
                <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-dashed border-[#DCD8CF] text-center">
                  <p className="text-xs text-[#606F78]">
                    아직 일자별 여행 일기가 없습니다.{' '}
                    <button
                      type="button"
                      onClick={() => setShowInlineDiary(true)}
                      className="font-extrabold text-[#0D6E7A] underline hover:no-underline"
                    >
                      첫 일기 페이지 남기기
                    </button>
                  </p>
                </div>
              )
            )}
          </div>

          {/* Footer Navigation & Edit */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#EFECE6]">
            <button
              type="button"
              onClick={() => {
                setMobileModalOpen(false);
                onEditJourney(j.id);
              }}
              className="px-4 py-2 rounded-xl bg-[#141C21] hover:bg-[#0D6E7A] text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>여정 편집 / 사진 관리</span>
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!prevId}
                onClick={() => prevId && onSelectJourney(prevId, false)}
                className={`px-3.5 py-2 rounded-xl border border-[#E8E5DE] text-xs font-bold ${
                  prevId
                    ? 'bg-white hover:bg-[#F8F7F4] text-[#141C21]'
                    : 'bg-[#F5F3EE] text-[#B8C0C6] cursor-not-allowed'
                }`}
              >
                ← 이전 여정
              </button>
              <button
                type="button"
                disabled={!nextId}
                onClick={() => nextId && onSelectJourney(nextId, false)}
                className={`px-3.5 py-2 rounded-xl border border-[#E8E5DE] text-xs font-bold ${
                  nextId
                    ? 'bg-white hover:bg-[#F8F7F4] text-[#141C21]'
                    : 'bg-[#F5F3EE] text-[#B8C0C6] cursor-not-allowed'
                }`}
              >
                다음 여정 →
              </button>
            </div>
          </div>

          {/* Related Journeys */}
          {related.length > 0 && (
            <div className="pt-4 border-t border-[#EFECE6] space-y-2.5">
              <p className="text-xs font-extrabold text-[#606F78]">✨ 비슷한 테마 · 지역의 추억</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {related.map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onSelectJourney(rel.id, false)}
                    className="p-3 rounded-2xl bg-[#FAF9F6] hover:bg-[#E6F4F6]/60 border border-[#E8E5DE] text-left transition flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-[#0D6E7A]">
                        {formatDateRange(rel)} · {(rel.countriesKr || []).slice(0, 2).join(' · ')}
                      </p>
                      <p className="text-xs font-extrabold text-[#141C21] truncate mt-0.5">
                        {rel.title}
                      </p>
                    </div>
                    <span className="text-xs text-[#7D8C95]">→</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Sticky Control Header */}
      <div
        className={`sticky z-20 bg-white/95 backdrop-blur-md rounded-2xl border border-[#E8E5DE] p-3 sm:p-3.5 shadow-[0_4px_20px_rgba(0,0,0,0.04)] space-y-2.5 ${
          mobilePreview ? 'top-[96px]' : 'top-[96px] lg:top-[57px]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl bg-[#F4F2ED] p-1 gap-1">
            {(
              [
                ['date', '📅 날짜별'],
                ['country', '🌍 대륙·국가별'],
                ['theme', '🏷️ 테마별'],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => setLogMode(m)}
                className={`px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition ${
                  logMode === m
                    ? 'bg-[#141C21] text-white shadow-xs'
                    : 'text-[#606F78] hover:text-[#141C21]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {!mobilePreview && (
              <div className="hidden lg:inline-flex rounded-xl bg-[#F4F2ED] p-0.5 gap-0.5">
                <button
                  type="button"
                  onClick={() => setLogLayout('journal')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                    logLayout === 'journal'
                      ? 'bg-white text-[#141C21] shadow-xs'
                      : 'text-[#606F78] hover:text-[#141C21]'
                  }`}
                >
                  ◫ 저널
                </button>
                <button
                  type="button"
                  onClick={() => setLogLayout('gallery')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                    logLayout === 'gallery'
                      ? 'bg-white text-[#141C21] shadow-xs'
                      : 'text-[#606F78] hover:text-[#141C21]'
                  }`}
                >
                  ⊞ 갤러리
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleRandomMemory}
              className="px-3 py-1.5 rounded-xl bg-[#FFF0EC] hover:bg-[#FFE2DA] text-[#C9462C] text-xs font-extrabold inline-flex items-center gap-1 transition"
            >
              <Dice5 className="w-3.5 h-3.5" />
              <span>랜덤 추억</span>
            </button>

            {logMode === 'date' && (
              <button
                type="button"
                onClick={() => setSortDesc((v) => !v)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#E6F4F6] text-[#0D6E7A]"
              >
                {sortDesc ? '최신순 ↓' : '과거순 ↑'}
              </button>
            )}
          </div>
        </div>

        {/* Sub-Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {logMode === 'date' && (
            <>
              <button
                type="button"
                onClick={() => setYearFilter('ALL')}
                className={`px-2.5 py-1 rounded-full text-xs whitespace-nowrap transition ${
                  yearFilter === 'ALL'
                    ? 'bg-[#141C21] text-white font-bold'
                    : 'bg-[#F4F2ED] text-[#43525B] font-semibold'
                }`}
              >
                전체 연도
              </button>
              {allYears.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setYearFilter(String(yr))}
                  className={`px-2.5 py-1 rounded-full text-xs whitespace-nowrap transition ${
                    yearFilter === String(yr)
                      ? 'bg-[#141C21] text-white font-bold'
                      : 'bg-[#F4F2ED] text-[#43525B] font-semibold'
                  }`}
                >
                  {yr}
                </button>
              ))}
            </>
          )}

          {logMode === 'country' &&
            (['ALL', ...CONTINENT_ORDER] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setContFilter(c)}
                className={`px-2.5 py-1 rounded-full text-xs whitespace-nowrap transition ${
                  contFilter === c
                    ? 'bg-[#0D6E7A] text-white font-bold'
                    : 'bg-[#F4F2ED] text-[#43525B] font-semibold'
                }`}
              >
                {c === 'ALL' ? '전세계' : `${CONTINENT_META[c].emoji} ${CONTINENT_META[c].kr}`}
              </button>
            ))}

          {logMode === 'theme' && (
            <>
              <button
                type="button"
                onClick={() => setThemeFilter('ALL')}
                className={`px-2.5 py-1 rounded-full text-xs whitespace-nowrap transition ${
                  themeFilter === 'ALL'
                    ? 'bg-[#C9462C] text-white font-bold'
                    : 'bg-[#F4F2ED] text-[#43525B] font-semibold'
                }`}
              >
                전체 테마
              </button>
              {THEME_TYPES.map((t) => {
                const cnt = filteredJourneys.filter((j) => j.tripType === t.key).length;
                const active = themeFilter === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setThemeFilter(t.key)}
                    className={`px-2.5 py-1 rounded-full text-xs whitespace-nowrap transition ${
                      active
                        ? t.key === 'Living & Base'
                          ? 'bg-[#4361EE] text-white font-bold'
                          : 'bg-[#C9462C] text-white font-bold'
                        : 'bg-[#F4F2ED] text-[#43525B] font-semibold'
                    }`}
                  >
                    {t.emoji} {t.label} ({cnt})
                  </button>
                );
              })}
            </>
          )}
        </div>
      </div>

      {/* Empty State */}
      {sections.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E8E5DE] p-12 text-center space-y-3">
          <p className="text-4xl">✈️</p>
          <p className="text-sm font-extrabold text-[#141C21]">표시할 여행 일기가 없습니다.</p>
          <p className="text-xs text-[#606F78]">
            필터를 초기화하거나 첫 번째 세계여행 일기를 작성해 보세요.
          </p>
          <button
            type="button"
            onClick={onOpenNewComposer}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0D6E7A] text-white text-xs font-extrabold"
          >
            <Plus className="w-4 h-4" />
            <span>새 여행 일기 남기기</span>
          </button>
        </div>
      ) : useGallery ? (
        /* PC Magazine Gallery View */
        <div className="space-y-6">
          {sections.map((sec) => (
            <div key={sec.label} className="space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="px-3 py-1 rounded-full bg-[#141C21] text-white text-xs font-extrabold">
                  {sec.label}
                </span>
                <span className="text-xs font-semibold text-[#606F78]">{sec.count}회 여정</span>
                <div className="flex-1 h-px bg-[#E8E5DE]" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {sec.items.map((j) => {
                  const tm = THEME_MAP[j.tripType] || { emoji: '✈️', short: j.tripType || '여행' };
                  const thumb = resolveAssetUrl(j.photos?.[0]);
                  const diaryCnt = j.diaryEntries?.length || 0;
                  return (
                    <button
                      key={j.id}
                      type="button"
                      onClick={() => handleCardSelect(j.id)}
                      className="group text-left bg-white rounded-3xl border border-[#E8E5DE] hover:border-[#0D6E7A]/50 shadow-[0_3px_14px_rgba(0,0,0,0.04)] hover:shadow-[0_10px_28px_rgba(0,0,0,0.08)] overflow-hidden transition duration-300 flex flex-col"
                    >
                      <div className="relative aspect-[16/10] w-full bg-[#F2EFE9] overflow-hidden">
                        <img
                          src={thumb}
                          alt={j.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                        <div className="absolute top-3 left-3 flex items-center gap-1.5">
                          <span className="px-2.5 py-0.5 rounded-full bg-white/95 text-[#141C21] text-[10px] font-extrabold">
                            {formatDateRange(j)}
                          </span>
                          {(j.countries || []).length > 1 && (
                            <span className="px-2 py-0.5 rounded-full bg-[#E86A4A] text-white text-[10px] font-extrabold">
                              {j.countries.length}개국
                            </span>
                          )}
                        </div>
                        <span
                          className={`absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-white text-[10px] font-bold ${
                            j.tripType === 'Living & Base'
                              ? 'bg-[#4361EE]'
                              : 'bg-black/55 backdrop-blur-sm'
                          }`}
                        >
                          {tm.emoji} {tm.short}
                        </span>
                        <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                          <h4 className="text-base font-extrabold leading-snug line-clamp-1">
                            {j.title}
                          </h4>
                          <p className="text-[11px] text-white/85 truncate mt-0.5">
                            {(j.countriesKr || []).join(' → ')}
                          </p>
                        </div>
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                        <p className="text-xs text-[#606F78] line-clamp-2 leading-relaxed">
                          {j.memo || (j.cities || []).join(', ')}
                        </p>
                        <div className="flex items-center justify-between pt-2 border-t border-[#F3F1EC] text-[11px]">
                          <span className="font-semibold text-[#43525B] truncate">
                            {diaryCnt > 0
                              ? `📖 일기 ${diaryCnt}p`
                              : j.companion
                                ? `👥 ${j.companion}`
                                : `📍 ${(j.cities || []).length}개 도시`}
                          </span>
                          <span className="font-extrabold text-[#0D6E7A] shrink-0">추억 열기 →</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Journal Split Layout */
        <div
          className={`grid gap-5 items-start ${
            mobilePreview ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
          }`}
        >
          {/* Left Feed */}
          <div className={mobilePreview ? 'space-y-5' : 'lg:col-span-5 space-y-5'}>
            {sections.map((sec) => (
              <div key={sec.label} className="space-y-2.5">
                <div className="flex items-center gap-2 py-1">
                  <span className="px-3 py-1 rounded-full bg-[#141C21] text-white text-xs font-extrabold">
                    {sec.label}
                  </span>
                  <span className="text-xs font-semibold text-[#606F78]">{sec.count}회 여정</span>
                  <div className="flex-1 h-px bg-[#E8E5DE]" />
                </div>
                <div className="space-y-2.5">
                  {sec.items.map((j) => {
                    const tm = THEME_MAP[j.tripType] || { emoji: '✈️', short: j.tripType || '여행' };
                    const hasPhoto = Array.isArray(j.photos) && j.photos.length > 0;
                    const thumb = resolveAssetUrl(j.photos?.[0]);
                    const isSelected = j.id === effectiveSelectedId;
                    const diaryCnt = j.diaryEntries?.length || 0;

                    return (
                      <button
                        key={j.id}
                        type="button"
                        onClick={() => handleCardSelect(j.id)}
                        className={`w-full text-left rounded-2xl border transition overflow-hidden ${
                          isSelected
                            ? 'bg-white border-[#0D6E7A] ring-2 ring-[#0D6E7A]/20 shadow-md'
                            : 'bg-white border-[#E8E5DE] hover:border-[#0D6E7A]/45 shadow-[0_2px_10px_rgba(0,0,0,0.03)]'
                        }`}
                      >
                        {/* Mobile Full-Bleed Cover */}
                        <div
                          className={`${
                            mobilePreview ? 'block' : 'lg:hidden'
                          } relative aspect-[16/9] w-full bg-[#F2EFE9] overflow-hidden`}
                        >
                          <img src={thumb} alt={j.title} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/78 via-black/15 to-transparent" />
                          <div className="absolute top-3 left-3 flex items-center gap-1.5">
                            <span className="px-2.5 py-0.5 rounded-full bg-white/95 text-[#141C21] text-[10px] font-extrabold">
                              {formatDateRange(j)}
                            </span>
                            {(j.countries || []).length > 1 && (
                              <span className="px-2 py-0.5 rounded-full bg-[#E86A4A] text-white text-[10px] font-extrabold">
                                {j.countries.length}개국
                              </span>
                            )}
                          </div>
                          <span
                            className={`absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-white text-[10px] font-bold ${
                              j.tripType === 'Living & Base' ? 'bg-[#4361EE]' : 'bg-[#0D6E7A]/90'
                            }`}
                          >
                            {tm.emoji} {tm.short}
                          </span>
                          <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                            <h4 className="text-base font-extrabold leading-snug">{j.title}</h4>
                            <p className="text-[11px] text-white/85 truncate mt-0.5">
                              {(j.countriesKr || []).join(' → ')}
                            </p>
                          </div>
                        </div>

                        {/* PC Editorial Row / Mobile Footer */}
                        <div className="p-3.5 flex items-start gap-3.5">
                          {!mobilePreview && (
                            <div className="hidden lg:block relative w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-[#E8E5DE]">
                              <img src={thumb} alt={j.title} className="w-full h-full object-cover" />
                              {hasPhoto && (
                                <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-md bg-black/70 text-white text-[9px] font-bold">
                                  📷
                                </span>
                              )}
                            </div>
                          )}
                          <div className="min-w-0 flex-1 space-y-1.5">
                            {!mobilePreview && (
                              <div className="hidden lg:flex items-center justify-between gap-1.5">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[11px] font-extrabold text-[#0D6E7A]">
                                    {formatDateRange(j)}
                                  </span>
                                  {(j.countries || []).length > 1 && (
                                    <span className="px-2 py-0.5 rounded-full bg-[#FFF0EC] text-[#C9462C] text-[10px] font-extrabold">
                                      {j.countries.length}개국
                                    </span>
                                  )}
                                  {diaryCnt > 0 && (
                                    <span className="px-1.5 py-0.5 rounded-full bg-[#E6F4F6] text-[#0D6E7A] text-[10px] font-bold">
                                      📖 {diaryCnt}
                                    </span>
                                  )}
                                </div>
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold truncate ${
                                    j.tripType === 'Living & Base'
                                      ? 'bg-[#EEF2FF] text-[#4361EE]'
                                      : 'bg-[#F4F2ED] text-[#43525B]'
                                  }`}
                                >
                                  {tm.emoji} {tm.short}
                                </span>
                              </div>
                            )}
                            {!mobilePreview && (
                              <h4 className="hidden lg:block text-sm font-extrabold text-[#141C21] truncate">
                                {j.title}
                              </h4>
                            )}
                            <p className="text-xs font-bold text-[#0D6E7A] truncate">
                              {(j.countriesKr || []).join(' → ')}
                            </p>
                            <div className="flex items-center justify-between gap-2 text-[11px] text-[#606F78]">
                              <span className="truncate inline-flex items-center gap-1.5">
                                {j.rating ? (
                                  <span className="inline-flex items-center text-amber-500 font-bold">
                                    <Star className="w-3 h-3 fill-amber-400 mr-0.5" />
                                    {j.rating}
                                  </span>
                                ) : null}
                                {j.companion
                                  ? `👥 ${j.companion}`
                                  : (j.cities || []).slice(0, 3).join(', ')}
                              </span>
                              <span className="text-[#0D6E7A] font-extrabold shrink-0">보기 →</span>
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Right Sticky Diary Reader */}
          {!mobilePreview && (
            <aside className="hidden lg:flex lg:col-span-7 bg-white rounded-3xl border border-[#E8E5DE] shadow-[0_8px_30px_rgba(0,0,0,0.05)] flex-col overflow-hidden sticky top-[174px] max-h-[calc(100vh-11.8rem)]">
              <div className="flex-1 overflow-y-auto">{renderReaderBody(activeJourney)}</div>
            </aside>
          )}
        </div>
      )}

      {/* Mobile / Gallery Memory Sheet */}
      {mobileModalOpen && activeJourney && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-[3px]"
            onClick={() => setMobileModalOpen(false)}
          />
          <div className="relative w-full sm:max-w-2xl max-h-[93vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            <div className="flex sm:hidden items-center justify-center pt-2.5 pb-1">
              <div className="w-10 h-1.5 rounded-full bg-[#D6D3CC]" />
            </div>
            <div className="flex items-center justify-between px-5 py-2.5 border-b border-[#EFECE6]">
              <span className="text-xs font-extrabold text-[#0D6E7A]">📔 여행 추억 · 일기장</span>
              <button
                type="button"
                onClick={() => setMobileModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#F5F3EE] text-[#606F78]"
                aria-label="닫기"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderReaderBody(activeJourney)}</div>
          </div>
        </div>
      )}
    </div>
  );
}
