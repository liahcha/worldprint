import { useEffect, useMemo, useState } from 'react';
import { BookPlus, Star, Trash2, Upload, X } from 'lucide-react';
import {
  APP_VERSION,
  CATALOG_BY_COUNTRY,
  CONTINENT_META,
  CONTINENT_ORDER,
  COUNTRY_KR_DICT,
  DIARY_MOODS,
  DIARY_WEATHERS,
  THEME_MAP,
  THEME_TYPES,
  WORLD_CATALOG,
  resolveAssetUrl,
} from '../data/catalog';
import { compressImageToDataUrl } from '../lib/imageCompress';
import { getCitiesForCountry, isCountryVisited } from '../lib/stats';
import type {
  ContinentKey,
  DiaryDayEntry,
  JourneyRecord,
  JourneyStop,
  TravelWorkspaceState,
} from '../types/travel';

interface JourneyComposerModalProps {
  open: boolean;
  editingJourney: JourneyRecord | null;
  presetCountry: string | null;
  workspace: TravelWorkspaceState;
  onClose: () => void;
  onSave: (record: JourneyRecord, isEdit: boolean) => void;
  onDelete: (id: string) => void;
  onToast: (msg: string, type?: 'info' | 'success' | 'error' | 'living') => void;
}

export function JourneyComposerModal({
  open,
  editingJourney,
  presetCountry,
  workspace,
  onClose,
  onSave,
  onDelete,
  onToast,
}: JourneyComposerModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Date & Multi-country route
  const [startDate, setStartDate] = useState('2026-12');
  const [endDate, setEndDate] = useState('2026-12');
  const [multiMonth, setMultiMonth] = useState(false);
  const [exactStartDate, setExactStartDate] = useState('');
  const [exactEndDate, setExactEndDate] = useState('');
  const [stops, setStops] = useState<JourneyStop[]>([]);
  const [contTab, setContTab] = useState<ContinentKey>('Asia');
  const [countryQuery, setCountryQuery] = useState('');
  const [draftCountry, setDraftCountry] = useState('Malaysia');
  const [draftCities, setDraftCities] = useState<string[]>([]);
  const [cityQuery, setCityQuery] = useState('');
  const [customCity, setCustomCity] = useState('');

  // Step 2: Theme, Title, Companion, Mood, Rating, Highlights
  const [theme, setTheme] = useState<string>('Diving & Ocean');
  const [title, setTitle] = useState('');
  const [companion, setCompanion] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [mood, setMood] = useState<string>('');
  const [highlightsInput, setHighlightsInput] = useState('');

  // Step 3: Photos, Memo, Day-by-Day Diary entries
  const [photos, setPhotos] = useState<string[]>([]);
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [memo, setMemo] = useState('');
  const [diaryEntries, setDiaryEntries] = useState<DiaryDayEntry[]>([]);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setCountryQuery('');
    setCityQuery('');
    setCustomCity('');
    setPhotoUrlInput('');

    if (editingJourney) {
      setStartDate(editingJourney.startDate || '2026-12');
      setEndDate(editingJourney.endDate || editingJourney.startDate || '2026-12');
      setMultiMonth(Boolean(editingJourney.endDate && editingJourney.endDate !== editingJourney.startDate));
      setExactStartDate(editingJourney.exactStartDate || '');
      setExactEndDate(editingJourney.exactEndDate || '');
      setStops(JSON.parse(JSON.stringify(editingJourney.stops || [])));
      const firstCountry = editingJourney.countries?.[0] || 'Malaysia';
      setDraftCountry(firstCountry);
      setContTab(CATALOG_BY_COUNTRY[firstCountry]?.continent || 'Asia');
      setDraftCities([]);
      setTheme(editingJourney.tripType || 'Leisure');
      setTitle(editingJourney.title || '');
      setCompanion(editingJourney.companion || '');
      setRating(editingJourney.rating || 5);
      setMood(editingJourney.mood || '');
      setHighlightsInput((editingJourney.highlights || []).join(', '));
      setPhotos(Array.isArray(editingJourney.photos) ? [...editingJourney.photos] : []);
      setMemo(editingJourney.memo || '');
      setDiaryEntries(
        Array.isArray(editingJourney.diaryEntries)
          ? JSON.parse(JSON.stringify(editingJourney.diaryEntries))
          : [],
      );
    } else {
      const now = new Date();
      const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const c = presetCountry || 'Japan';
      setStartDate(ym);
      setEndDate(ym);
      setMultiMonth(false);
      setExactStartDate('');
      setExactEndDate('');
      setStops([]);
      setDraftCountry(c);
      setContTab(CATALOG_BY_COUNTRY[c]?.continent || 'Asia');
      setDraftCities([]);
      setTheme('Leisure');
      setTitle('');
      setCompanion('');
      setRating(5);
      setMood('');
      setHighlightsInput('');
      setPhotos([]);
      setMemo('');
      setDiaryEntries([]);
    }
  }, [open, editingJourney, presetCountry]);

  const filteredCountries = useMemo(() => {
    const q = countryQuery.trim().toLowerCase();
    const base = q ? WORLD_CATALOG : WORLD_CATALOG.filter((c) => c.continent === contTab);
    return base
      .filter((c) => !q || c.country.toLowerCase().includes(q) || c.countryKr.toLowerCase().includes(q))
      .slice()
      .sort((a, b) => a.countryKr.localeCompare(b.countryKr, 'ko'));
  }, [countryQuery, contTab]);

  const draftCityOptions = useMemo(() => {
    const base = getCitiesForCountry(workspace, draftCountry);
    const seen = new Set(base.map((x) => x.toLowerCase()));
    for (const c of draftCities) {
      if (!seen.has(c.toLowerCase())) {
        base.push(c);
        seen.add(c.toLowerCase());
      }
    }
    const q = cityQuery.trim().toLowerCase();
    return q ? base.filter((x) => x.toLowerCase().includes(q)) : base;
  }, [workspace, draftCountry, draftCities, cityQuery]);

  const topCompanions = useMemo(() => {
    const freq: Record<string, number> = {};
    for (const j of workspace.journeys) {
      if (j.companion) {
        for (const p of j.companion.split(',')) {
          const t = p.trim();
          if (t) freq[t] = (freq[t] || 0) + 1;
        }
      }
    }
    return [
      'Solo',
      'Family',
      'Mom',
      'TW',
      'JAE',
      ...Object.keys(freq).sort((a, b) => freq[b] - freq[a]),
    ]
      .filter((v, i, arr) => arr.indexOf(v) === i)
      .slice(0, 10);
  }, [workspace.journeys]);

  if (!open) return null;

  const commitDraftStop = (silent = false): JourneyStop[] => {
    const c = draftCountry;
    if (!c) return stops;
    const cat = CATALOG_BY_COUNTRY[c];
    const stopObj: JourneyStop = {
      continent: cat?.continent || contTab || 'Asia',
      country: c,
      countryKr: cat?.countryKr || COUNTRY_KR_DICT[c] || c,
      cities: draftCities.length ? [...draftCities] : [cat?.countryKr || c],
      note: '',
    };
    const next = [...stops];
    const existingIdx = next.findIndex((s) => s.country === c);
    if (existingIdx >= 0) {
      next[existingIdx] = {
        ...next[existingIdx],
        cities: Array.from(new Set([...next[existingIdx].cities, ...stopObj.cities])),
      };
    } else {
      next.push(stopObj);
    }
    setStops(next);
    setDraftCities([]);
    if (!silent) onToast(`${stopObj.countryKr} 루트에 추가되었습니다.`, 'success');
    return next;
  };

  const toggleDraftCity = (city: string) => {
    setDraftCities((prev) => {
      const exists = prev.some((c) => c.toLowerCase() === city.toLowerCase());
      return exists ? prev.filter((c) => c.toLowerCase() !== city.toLowerCase()) : [...prev, city];
    });
  };

  const handleAddCustomCity = () => {
    const clean = customCity.trim();
    if (!clean) return;
    if (!draftCities.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      setDraftCities((prev) => [...prev, clean]);
    }
    setCustomCity('');
  };

  const toggleCompanionChip = (person: string) => {
    const arr = companion
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);
    const idx = arr.findIndex((x) => x.toLowerCase() === person.toLowerCase());
    if (idx >= 0) arr.splice(idx, 1);
    else arr.push(person);
    setCompanion(arr.join(', '));
  };

  const handlePhotoFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const next: string[] = [];
    for (const f of Array.from(files)) {
      next.push(await compressImageToDataUrl(f, 1100, 0.8));
    }
    setPhotos((prev) => [...prev, ...next]);
  };

  const handleAddPhotoUrl = () => {
    const val = photoUrlInput.trim();
    if (val && /^https?:\/\//i.test(val)) {
      setPhotos((prev) => [...prev, val]);
      setPhotoUrlInput('');
    } else {
      onToast('올바른 이미지 URL(https://...)을 입력해 주세요.', 'error');
    }
  };

  const addBlankDiaryPage = () => {
    const n = diaryEntries.length + 1;
    setDiaryEntries((prev) => [
      ...prev,
      {
        id: `DIARY-${Date.now()}-${n}`,
        dayLabel: `Day ${n}`,
        date: exactStartDate || '',
        location: stops[0]?.cities[0] || COUNTRY_KR_DICT[draftCountry] || '',
        weather: DIARY_WEATHERS[0],
        mood: DIARY_MOODS[0],
        title: '',
        content: '',
      },
    ]);
  };

  const updateDiaryField = (id: string, patch: Partial<DiaryDayEntry>) => {
    setDiaryEntries((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  };

  const handleSave = () => {
    let finalStops = stops;
    if (!finalStops.length || draftCities.length) {
      finalStops = commitDraftStop(true);
    }
    if (!finalStops.length) {
      onToast('최소 1개 국가를 루트에 담아 주세요.', 'error');
      setStep(1);
      return;
    }

    const sDate = exactStartDate ? exactStartDate.slice(0, 7) : startDate || '2026-12';
    let eDate = exactEndDate
      ? exactEndDate.slice(0, 7)
      : multiMonth
        ? endDate || sDate
        : sDate;
    if (eDate < sDate) eDate = sDate;

    const countries = finalStops.map((s) => s.country);
    const countriesKr = finalStops.map((s) => s.countryKr);
    const continents = Array.from(new Set(finalStops.map((s) => s.continent)));
    const cities = Array.from(new Set(finalStops.flatMap((s) => s.cities || [])));
    const tm = THEME_MAP[theme] || { short: '여행' };
    const defaultTitle =
      countriesKr.length > 1
        ? `${countriesKr[0]} 등 ${countriesKr.length}개국 ${tm.short}`
        : `${cities[0] || countriesKr[0]} ${tm.short}`;

    const cleanHighlights = highlightsInput
      .split(',')
      .map((s) => s.trim().replace(/^#/, ''))
      .filter(Boolean);

    const cleanDiaryEntries = diaryEntries.filter(
      (d) => d.title.trim() || d.content.trim(),
    );

    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    const record: JourneyRecord = {
      id:
        editingJourney?.id ||
        `TRP-${String(workspace.journeys.length + 1).padStart(3, '0')}-${Date.now().toString().slice(-3)}`,
      tripNo:
        editingJourney?.tripNo ||
        Math.max(0, ...workspace.journeys.map((j) => j.tripNo || 0)) + 1,
      title: title.trim() || defaultTitle,
      startDate: sDate,
      endDate: eDate,
      exactStartDate: exactStartDate || undefined,
      exactEndDate: exactEndDate || undefined,
      year: Number(sDate.slice(0, 4)) || now.getFullYear(),
      continents,
      countries,
      countriesKr,
      stops: finalStops,
      cities,
      tripType: theme,
      companion: companion.trim(),
      memo: memo.trim(),
      photos,
      rating,
      mood: mood || undefined,
      highlights: cleanHighlights,
      diaryEntries: cleanDiaryEntries,
      visitedCountry: true,
      visitedCity: true,
      lastUpdated: `${todayStr} (${APP_VERSION})`,
    };

    onSave(record, Boolean(editingJourney));
  };

  const previewCountries = stops.length
    ? stops.map((s) => s.countryKr).join(' → ')
    : COUNTRY_KR_DICT[draftCountry] || '국가 선택';
  const previewTheme = THEME_MAP[theme] || { emoji: '✈️', short: '여행' };
  const previewDate =
    exactStartDate
      ? exactEndDate && exactEndDate !== exactStartDate
        ? `${exactStartDate} ~ ${exactEndDate}`
        : exactStartDate
      : multiMonth && endDate !== startDate
        ? `${startDate.replace('-', '.')} — ${endDate.replace('-', '.')}`
        : startDate.replace('-', '.');

  const titleSuggestions = (() => {
    const activeStops = stops.length
      ? stops
      : [{ countryKr: COUNTRY_KR_DICT[draftCountry] || draftCountry, cities: draftCities }];
    return activeStops.length > 1
      ? [
          `${activeStops[0].countryKr} 등 ${activeStops.length}개국 ${previewTheme.short}`,
          `${activeStops
            .map((s) => s.countryKr)
            .slice(0, 2)
            .join(' · ')} ${previewTheme.short}`,
        ]
      : [
          `${activeStops[0].cities?.[0] || activeStops[0].countryKr} ${previewTheme.short}`,
          `${activeStops[0].countryKr} ${previewTheme.short}`,
        ];
  })();

  const currentCompanions = companion
    .split(',')
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
      <div className="absolute inset-0 bg-black/55 backdrop-blur-[3px]" onClick={onClose} />
      <div className="relative w-full sm:max-w-2xl max-h-[94vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-[#E8E5DE] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 pt-4 pb-3 border-b border-[#EFECE6] bg-[#FAF9F6] space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-[#141C21]">
              {editingJourney ? '✏️ 여행 일기 · 여정 편집' : '✈️ 새 여행 일기 · 여정 기록'}
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-[#EFECE6] text-[#606F78]"
              aria-label="닫기"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Live Preview Strip */}
          <div className="px-3.5 py-2.5 rounded-2xl bg-white border border-[#0D6E7A]/20 text-xs text-[#141C21] leading-relaxed">
            <span className="font-extrabold">
              {title.trim() || `${previewCountries} ${previewTheme.short}`}
            </span>
            <span className="text-[#C5CCD1] mx-1.5">·</span>
            <span className="font-bold text-[#0D6E7A]">{previewDate}</span>
            <span className="text-[#C5CCD1] mx-1.5">·</span>
            <span className="font-semibold text-[#43525B]">{previewCountries}</span>
            <span className="text-[#C5CCD1] mx-1.5">·</span>
            <span
              className={`font-bold ${
                theme === 'Living & Base' ? 'text-[#4361EE]' : 'text-[#C9462C]'
              }`}
            >
              {previewTheme.emoji} {previewTheme.short}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                [1, '1. 기간·루트 (다국가)'],
                [2, '2. 테마·제목·무드'],
                [3, '3. 사진·여행 일기'],
              ] as const
            ).map(([s, label]) => (
              <button
                key={s}
                type="button"
                onClick={() => setStep(s)}
                className={`py-2 rounded-xl text-xs font-extrabold transition ${
                  step === s
                    ? 'bg-[#141C21] text-white shadow-xs'
                    : s < step
                      ? 'bg-[#E6F4F6] text-[#0D6E7A]'
                      : 'bg-white border border-[#E8E5DE] text-[#606F78]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Form Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {step === 1 && (
            <div className="space-y-4">
              {/* Dates */}
              <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E8E5DE] space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold text-[#141C21]">📅 여행 기간 (월 또는 정확한 일자)</p>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0D6E7A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={multiMonth}
                      onChange={(e) => {
                        setMultiMonth(e.target.checked);
                        if (!e.target.checked) setEndDate(startDate);
                      }}
                      className="w-3.5 h-3.5 accent-[#0D6E7A]"
                    />
                    <span>여러 달 연속 일정</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold text-[#606F78] mb-1">시작 월 *</label>
                    <input
                      type="month"
                      value={startDate}
                      onChange={(e) => {
                        setStartDate(e.target.value);
                        if (!multiMonth) setEndDate(e.target.value);
                      }}
                      className="w-full px-3 py-2 text-xs font-bold bg-white border border-[#DCD8CF] rounded-xl focus:border-[#0D6E7A] outline-none"
                    />
                  </div>
                  <div className={multiMonth ? '' : 'opacity-50'}>
                    <label className="block text-[10px] font-bold text-[#606F78] mb-1">종료 월</label>
                    <input
                      type="month"
                      disabled={!multiMonth}
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-bold bg-white border border-[#DCD8CF] rounded-xl focus:border-[#0D6E7A] outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1 border-t border-[#EFECE6]">
                  <div>
                    <label className="block text-[10px] font-bold text-[#606F78] mb-1">
                      상세 출발일 (선택)
                    </label>
                    <input
                      type="date"
                      value={exactStartDate}
                      onChange={(e) => {
                        setExactStartDate(e.target.value);
                        if (e.target.value) setStartDate(e.target.value.slice(0, 7));
                      }}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-[#DCD8CF] rounded-xl focus:border-[#0D6E7A] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#606F78] mb-1">
                      상세 귀국일 (선택)
                    </label>
                    <input
                      type="date"
                      value={exactEndDate}
                      onChange={(e) => {
                        setExactEndDate(e.target.value);
                        if (e.target.value) {
                          const ym = e.target.value.slice(0, 7);
                          setEndDate(ym);
                          if (ym !== startDate) setMultiMonth(true);
                        }
                      }}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-[#DCD8CF] rounded-xl focus:border-[#0D6E7A] outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Added Stops */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold text-[#141C21]">📍 이 여행의 방문 국가 · 도시 루트</p>
                  <span className="text-[11px] font-bold text-[#0D6E7A]">{stops.length}개국 담김</span>
                </div>
                {stops.length > 0 ? (
                  <div className="space-y-1.5">
                    {stops.map((st, idx) => (
                      <div
                        key={`${st.country}-${idx}`}
                        className="px-3 py-2 rounded-xl bg-[#F3FAFB] border border-[#0D6E7A]/25 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <span className="text-xs font-extrabold text-[#0D6E7A]">
                            {idx + 1}. {st.countryKr}
                          </span>
                          <span className="text-[11px] text-[#43525B] ml-1.5">
                            {(st.cities || []).join(', ')}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStops((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-xs font-bold text-rose-500 hover:text-rose-700 px-1.5"
                        >
                          삭제
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-[#FAF9F6] border border-dashed border-[#D6D3CC] text-xs text-[#7D8C95] text-center">
                    아래에서 국가와 도시를 선택하고 <strong>루트에 담기 ✓</strong>를 누르세요 (다국가 추가 가능)
                  </div>
                )}
              </div>

              {/* Country & City Picker */}
              <div className="p-3.5 rounded-2xl border border-[#E8E5DE] bg-white space-y-3">
                <p className="text-xs font-extrabold text-[#0D6E7A]">+ 국가 및 도시 선택하여 루트에 담기</p>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {CONTINENT_ORDER.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setContTab(c)}
                      className={`px-2.5 py-1 rounded-full text-xs whitespace-nowrap transition ${
                        contTab === c
                          ? 'bg-[#0D6E7A] text-white font-bold'
                          : 'bg-[#F4F2ED] text-[#43525B] font-semibold'
                      }`}
                    >
                      {CONTINENT_META[c].emoji} {CONTINENT_META[c].kr}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={countryQuery}
                  onChange={(e) => setCountryQuery(e.target.value)}
                  placeholder="국가 검색 (예: 말레이시아, 스페인, 일본)"
                  className="w-full px-3 py-2 text-xs bg-[#F5F3EE] border border-transparent focus:border-[#0D6E7A] focus:bg-white rounded-xl outline-none"
                />

                <div className="max-h-28 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-1.5 p-1 bg-[#FAF9F6] rounded-xl border border-[#EFECE6]">
                  {filteredCountries.map((c) => {
                    const active = c.country === draftCountry;
                    const vis = isCountryVisited(workspace, c.country);
                    return (
                      <button
                        key={c.country}
                        type="button"
                        onClick={() => {
                          setDraftCountry(c.country);
                          setDraftCities([]);
                          setCityQuery('');
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-left text-xs transition flex items-center justify-between gap-1 ${
                          active
                            ? 'bg-[#141C21] text-white font-extrabold'
                            : 'bg-white hover:bg-[#E6F4F6] text-[#141C21] font-semibold border border-[#EFECE6]'
                        }`}
                      >
                        <span className="truncate">{c.countryKr}</span>
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            vis ? 'bg-[#E86A4A]' : 'bg-[#D5DBE0]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#141C21]">
                      {COUNTRY_KR_DICT[draftCountry] || draftCountry} 도시 선택
                    </span>
                    <span className="text-[11px] font-semibold text-[#C9462C]">
                      {draftCities.length}개 선택
                    </span>
                  </div>
                  <input
                    type="text"
                    value={cityQuery}
                    onChange={(e) => setCityQuery(e.target.value)}
                    placeholder="도시 빠른 필터..."
                    className="w-full px-3 py-1.5 text-xs bg-white border border-[#E8E5DE] focus:border-[#0D6E7A] rounded-xl outline-none"
                  />
                  <div className="max-h-32 overflow-y-auto flex flex-wrap gap-1.5 p-2 rounded-xl bg-[#FAF9F6] border border-[#EFECE6] min-h-[46px]">
                    {draftCityOptions.map((city) => {
                      const selected = draftCities.some((c) => c.toLowerCase() === city.toLowerCase());
                      return (
                        <button
                          key={city}
                          type="button"
                          onClick={() => toggleDraftCity(city)}
                          className={`px-2.5 py-1 rounded-full text-xs font-bold transition border ${
                            selected
                              ? 'bg-[#E86A4A] text-white border-[#E86A4A]'
                              : 'bg-white text-[#43525B] border-[#DCD8CF] hover:border-[#0D6E7A]'
                          }`}
                        >
                          {selected ? '✓ ' : '+ '}
                          {city}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={customCity}
                      onChange={(e) => setCustomCity(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomCity();
                        }
                      }}
                      placeholder="직접 도시/포인트 입력"
                      className="flex-1 px-3 py-1.5 text-xs border border-[#DCD8CF] rounded-xl focus:border-[#0D6E7A] outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomCity}
                      className="px-3 py-1.5 rounded-xl bg-[#F5F3EE] text-[#141C21] text-xs font-bold hover:bg-[#EAE6DD]"
                    >
                      도시 추가
                    </button>
                    <button
                      type="button"
                      onClick={() => commitDraftStop(false)}
                      className="px-3.5 py-1.5 rounded-xl bg-[#0D6E7A] text-white text-xs font-extrabold hover:bg-[#09525B] shrink-0"
                    >
                      루트에 담기 ✓
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-extrabold text-[#43525B] mb-2">여행 / 거주 테마 선택</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {THEME_TYPES.map((t) => {
                    const active = theme === t.key;
                    const activeCls =
                      t.key === 'Living & Base'
                        ? 'bg-[#4361EE] text-white border-[#4361EE]'
                        : 'bg-[#0D6E7A] text-white border-[#0D6E7A]';
                    return (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => setTheme(t.key)}
                        className={`p-2.5 rounded-xl text-left text-xs font-bold border transition flex items-center gap-1.5 ${
                          active
                            ? `${activeCls} shadow-xs`
                            : 'bg-[#FAF9F6] text-[#38464E] border-[#E8E5DE] hover:border-[#0D6E7A]'
                        }`}
                      >
                        <span>{t.emoji}</span>
                        <span className="truncate">{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-[#43525B]">여정 제목 *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="예: 시파단 다이빙 여행, 스페인 연말 자유여행"
                  className="w-full px-3.5 py-2.5 text-sm font-semibold border border-[#DCD8CF] rounded-xl focus:border-[#0D6E7A] outline-none"
                />
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {titleSuggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setTitle(s)}
                      className="px-2.5 py-1 rounded-full bg-[#E6F4F6] text-[#0D6E7A] text-[11px] font-bold hover:bg-[#D5ECEF]"
                    >
                      💡 {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-extrabold text-[#43525B]">
                  함께한 사람 (원탭 선택 또는 직접 입력)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {topCompanions.map((person) => {
                    const active = currentCompanions.includes(person.toLowerCase());
                    return (
                      <button
                        key={person}
                        type="button"
                        onClick={() => toggleCompanionChip(person)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                          active
                            ? 'bg-[#141C21] text-white border-[#141C21]'
                            : 'bg-white text-[#43525B] border-[#DCD8CF] hover:border-[#0D6E7A]'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {person}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={companion}
                  onChange={(e) => setCompanion(e.target.value)}
                  placeholder="직접 입력 (쉼표로 구분)"
                  className="w-full px-3 py-2 text-xs border border-[#DCD8CF] rounded-xl focus:border-[#0D6E7A] outline-none"
                />
              </div>

              {/* Rating & Mood & Highlights */}
              <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E8E5DE] space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs font-extrabold text-[#43525B]">만족도 별점</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-1"
                        aria-label={`${star}점`}
                      >
                        <Star
                          className={`w-5 h-5 transition ${
                            star <= rating
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-[#D6D3CC]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-extrabold text-[#43525B] mb-1.5">이번 여행의 기분 · 무드</p>
                  <div className="flex flex-wrap gap-1.5">
                    {DIARY_MOODS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMood(mood === m ? '' : m)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                          mood === m
                            ? 'bg-[#C9462C] text-white border-[#C9462C]'
                            : 'bg-white text-[#43525B] border-[#DCD8CF]'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-[#43525B] mb-1">
                    하이라이트 태그 (쉼표로 구분)
                  </label>
                  <input
                    type="text"
                    value={highlightsInput}
                    onChange={(e) => setHighlightsInput(e.target.value)}
                    placeholder="예: 잭피쉬 토네이도, 가우디 투어, 미슐랭 타파스"
                    className="w-full px-3 py-2 text-xs bg-white border border-[#DCD8CF] rounded-xl focus:border-[#0D6E7A] outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              {/* Photos */}
              <div className="space-y-2">
                <label className="block text-xs font-extrabold text-[#43525B]">
                  대표 사진 앨범 (첫 번째 사진이 커버로 표시됩니다 · 자동 경량 압축)
                </label>
                <label className="flex flex-col items-center justify-center gap-1.5 p-5 rounded-2xl border-2 border-dashed border-[#0D6E7A]/35 bg-[#F3FAFB] hover:bg-[#E6F4F6] cursor-pointer transition text-center">
                  <Upload className="w-6 h-6 text-[#0D6E7A]" />
                  <span className="text-xs font-extrabold text-[#09525B]">
                    사진첩에서 여행 사진 선택하기
                  </span>
                  <span className="text-[11px] text-[#606F78]">여러 장 동시 선택 지원</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      void handlePhotoFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="url"
                    value={photoUrlInput}
                    onChange={(e) => setPhotoUrlInput(e.target.value)}
                    placeholder="또는 사진 URL 붙여넣기 (https://...)"
                    className="flex-1 px-3 py-2 text-xs border border-[#DCD8CF] rounded-xl focus:border-[#0D6E7A] outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddPhotoUrl}
                    className="px-3 py-2 rounded-xl bg-[#F5F3EE] hover:bg-[#EAE6DD] text-xs font-bold text-[#43525B]"
                  >
                    추가
                  </button>
                </div>
                {photos.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {photos.map((src, idx) => (
                      <div
                        key={`${src.slice(0, 30)}-${idx}`}
                        className="relative w-16 h-16 rounded-xl overflow-hidden border border-[#E8E5DE]"
                      >
                        <img
                          src={resolveAssetUrl(src)}
                          alt={`첨부 사진 ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/75 text-white text-[10px] font-bold flex items-center justify-center"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Overall Travel Note */}
              <div>
                <label className="block text-xs font-extrabold text-[#43525B] mb-1.5">
                  여정 총평 · 저널 메모
                </label>
                <textarea
                  rows={3}
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  placeholder="이 여정에서 가장 기억에 남는 순간, 다이빙 포인트, 동행인과의 추억을 남겨보세요."
                  className="w-full px-3.5 py-2.5 text-sm border border-[#DCD8CF] rounded-xl focus:border-[#0D6E7A] outline-none resize-none"
                />
              </div>

              {/* Day-by-day Diary Builder */}
              <div className="space-y-2.5 pt-2 border-t border-[#EFECE6]">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold text-[#141C21]">
                    📖 일자별 여행 일기 ({diaryEntries.length}페이지)
                  </p>
                  <button
                    type="button"
                    onClick={addBlankDiaryPage}
                    className="px-3 py-1.5 rounded-xl bg-[#E6F4F6] hover:bg-[#D5ECEF] text-[#0D6E7A] text-xs font-extrabold inline-flex items-center gap-1"
                  >
                    <BookPlus className="w-3.5 h-3.5" />
                    <span>일기 페이지 추가</span>
                  </button>
                </div>

                {diaryEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E8E5DE] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="grid grid-cols-3 gap-1.5 flex-1">
                        <input
                          type="text"
                          value={entry.dayLabel}
                          onChange={(e) => updateDiaryField(entry.id, { dayLabel: e.target.value })}
                          placeholder="Day 1"
                          className="px-2.5 py-1.5 text-xs font-bold bg-white border border-[#DCD8CF] rounded-lg outline-none"
                        />
                        <input
                          type="date"
                          value={entry.date || ''}
                          onChange={(e) => updateDiaryField(entry.id, { date: e.target.value })}
                          className="px-2.5 py-1.5 text-xs bg-white border border-[#DCD8CF] rounded-lg outline-none"
                        />
                        <input
                          type="text"
                          value={entry.location || ''}
                          onChange={(e) => updateDiaryField(entry.id, { location: e.target.value })}
                          placeholder="장소"
                          className="px-2.5 py-1.5 text-xs bg-white border border-[#DCD8CF] rounded-lg outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDiaryEntries((prev) => prev.filter((item) => item.id !== entry.id))
                        }
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={entry.weather || DIARY_WEATHERS[0]}
                        onChange={(e) => updateDiaryField(entry.id, { weather: e.target.value })}
                        className="px-2.5 py-1.5 text-xs bg-white border border-[#DCD8CF] rounded-lg outline-none"
                      >
                        {DIARY_WEATHERS.map((w) => (
                          <option key={w} value={w}>
                            {w}
                          </option>
                        ))}
                      </select>
                      <select
                        value={entry.mood || DIARY_MOODS[0]}
                        onChange={(e) => updateDiaryField(entry.id, { mood: e.target.value })}
                        className="px-2.5 py-1.5 text-xs bg-white border border-[#DCD8CF] rounded-lg outline-none"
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
                      value={entry.title}
                      onChange={(e) => updateDiaryField(entry.id, { title: e.target.value })}
                      placeholder="그날의 일기 제목"
                      className="w-full px-3 py-1.5 text-xs font-bold bg-white border border-[#DCD8CF] rounded-lg outline-none"
                    />
                    <textarea
                      rows={3}
                      value={entry.content}
                      onChange={(e) => updateDiaryField(entry.id, { content: e.target.value })}
                      placeholder="그날의 기억을 일기처럼 기록해 보세요..."
                      className="w-full px-3 py-2 text-xs bg-white border border-[#DCD8CF] rounded-lg outline-none resize-none"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3 border-t border-[#EFECE6] bg-[#FAF9F6] flex items-center justify-between gap-2 pb-safe">
          {editingJourney ? (
            <button
              type="button"
              onClick={() => onDelete(editingJourney.id)}
              className="px-3 py-2 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 transition"
            >
              여정 삭제
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-[#606F78] bg-[#EAE6DD] hover:bg-[#DFDAD0] transition"
              >
                이전
              </button>
            )}
            {step < 3 && (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                className="px-4 py-2 rounded-xl text-xs font-extrabold text-[#0D6E7A] bg-[#E6F4F6] hover:bg-[#D5ECEF] transition"
              >
                다음 →
              </button>
            )}
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 rounded-xl text-xs font-extrabold text-white bg-[#141C21] hover:bg-[#0D6E7A] shadow-xs transition"
            >
              저장하기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
