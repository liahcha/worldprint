import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import * as topojson from 'topojson-client';
import worldAtlasTopo from 'world-atlas/countries-50m.json';
import {
  CONTINENT_META,
  CONTINENT_ORDER,
  COUNTRY_KR_DICT,
  FALLBACK_COORDS,
  ISO_TO_COUNTRY,
  REGION_VIEW,
} from '../data/catalog';
import { getVisitedCitiesSet, isCountryLiving, isCountryVisited } from '../lib/stats';
import type { ContinentKey, FootprintStats, JourneyRecord, TravelWorkspaceState } from '../types/travel';

interface WorldMapPanelProps {
  workspace: TravelWorkspaceState;
  stats: FootprintStats;
  filteredJourneys: JourneyRecord[];
  searchQuery: string;
  selectedCountry: string;
  onSelectCountry: (country: string, openMobileSheet: boolean) => void;
}

interface CountryFeature {
  type: 'Feature';
  id?: string | number;
  properties?: { name?: string };
  geometry: d3.GeoGeometryObjects;
}

interface CountryShape {
  key: string;
  name: string;
  d: string;
}

interface HoverTip {
  country: string;
  countryKr: string;
  living: boolean;
  visited: boolean;
  tripCount: number;
  cityCount: number;
  x: number;
  y: number;
}

const MAP_WIDTH = 960;
const MAP_HEIGHT = 520;

export function WorldMapPanel({
  workspace,
  stats,
  filteredJourneys,
  searchQuery,
  selectedCountry,
  onSelectCountry,
}: WorldMapPanelProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const gRef = useRef<SVGGElement | null>(null);

  const [activeRegion, setActiveRegion] = useState<'ALL' | ContinentKey>('ALL');
  const [zoomK, setZoomK] = useState(1);
  const [hoverTip, setHoverTip] = useState<HoverTip | null>(null);

  const projection = useMemo(
    () => d3.geoNaturalEarth1().scale(172).translate([MAP_WIDTH / 2, MAP_HEIGHT / 2 + 18]),
    [],
  );

  const pathGenerator = useMemo(() => d3.geoPath().projection(projection), [projection]);

  const { features, graticulePath, centroidByCountry } = useMemo(() => {
    const topo = worldAtlasTopo as unknown as Parameters<typeof topojson.feature>[0] & {
      objects: { countries: Parameters<typeof topojson.feature>[1] };
    };
    const fc = topojson.feature(topo, topo.objects.countries) as unknown as {
      features: CountryFeature[];
    };
    const centroids: Record<string, [number, number]> = {};

    for (const f of fc.features) {
      const id = String(f.id ?? '').padStart(3, '0');
      const mapped = ISO_TO_COUNTRY[id] || f.properties?.name || '';
      if (mapped) {
        const c = d3.geoCentroid(f as unknown as d3.GeoPermissibleObjects);
        if (Array.isArray(c) && !Number.isNaN(c[0]) && !Number.isNaN(c[1])) {
          centroids[mapped] = c;
        }
      }
    }

    return {
      features: fc.features,
      graticulePath: pathGenerator(d3.geoGraticule10()) || '',
      centroidByCountry: centroids,
    };
  }, [pathGenerator]);

  // Precompute SVG paths once
  const countryShapes: CountryShape[] = useMemo(() => {
    return features.map((f, idx) => {
      const id = String(f.id ?? '').padStart(3, '0');
      const name = ISO_TO_COUNTRY[id] || f.properties?.name || `country-${idx}`;
      return {
        key: `${id}-${idx}`,
        name,
        d: pathGenerator(f as unknown as d3.GeoPermissibleObjects) || '',
      };
    });
  }, [features, pathGenerator]);

  // Wire d3 zoom behavior
  useEffect(() => {
    if (!svgRef.current || !gRef.current) return;
    const svg = d3.select(svgRef.current);
    const g = d3.select(gRef.current);

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 8])
      .on('zoom', (event: d3.D3ZoomEvent<SVGSVGElement, unknown>) => {
        g.attr('transform', event.transform.toString());
        setZoomK(event.transform.k);
      });

    zoomRef.current = zoom;
    svg.call(zoom);

    return () => {
      svg.on('.zoom', null);
    };
  }, []);

  const zoomToRegion = (region: 'ALL' | ContinentKey) => {
    setActiveRegion(region);
    if (!svgRef.current || !zoomRef.current) return;
    const svg = d3.select(svgRef.current);
    const cfg = REGION_VIEW[region] || REGION_VIEW.ALL;
    if (region === 'ALL' || cfg.lon === undefined || cfg.lat === undefined) {
      svg.transition().duration(480).call(zoomRef.current.transform, d3.zoomIdentity);
    } else {
      const pt = projection([cfg.lon, cfg.lat]);
      if (pt) {
        svg
          .transition()
          .duration(520)
          .call(
            zoomRef.current.transform,
            d3.zoomIdentity
              .translate(MAP_WIDTH / 2, MAP_HEIGHT / 2)
              .scale(cfg.scale)
              .translate(-pt[0], -pt[1]),
          );
      }
    }
  };

  const handleZoomStep = (factor: number) => {
    if (!svgRef.current || !zoomRef.current) return;
    d3.select(svgRef.current).transition().duration(220).call(zoomRef.current.scaleBy, factor);
  };

  const hasSearch = Boolean(searchQuery.trim());
  const filteredCountries = useMemo(() => {
    const set = new Set<string>();
    for (const j of filteredJourneys) {
      for (const c of j.countries || []) set.add(c);
    }
    return set;
  }, [filteredJourneys]);

  const pins = useMemo(() => {
    const list: Array<{
      country: string;
      living: boolean;
      x: number;
      y: number;
      dimmed: boolean;
    }> = [];
    for (const country of stats.visitedCountrySet) {
      const coords = centroidByCountry[country] || FALLBACK_COORDS[country];
      if (!coords) continue;
      const pt = projection(coords);
      if (!pt) continue;
      list.push({
        country,
        living: isCountryLiving(workspace, country),
        x: pt[0],
        y: pt[1],
        dimmed: hasSearch && !filteredCountries.has(country),
      });
    }
    return list;
  }, [stats.visitedCountrySet, centroidByCountry, projection, workspace, hasSearch, filteredCountries]);

  const pinScale = 1 / Math.sqrt(Math.max(1, zoomK));

  return (
    <div className="bg-white rounded-2xl border border-[#E8E5DE] shadow-[0_2px_12px_rgba(0,0,0,0.03)] overflow-hidden flex flex-col">
      {/* Map Controls Toolbar */}
      <div className="px-3.5 py-2.5 border-b border-[#EFECE6] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => zoomToRegion('ALL')}
            className={`px-2.5 py-1 rounded-full text-xs transition whitespace-nowrap ${
              activeRegion === 'ALL'
                ? 'bg-[#0D6E7A] text-white font-bold shadow-xs'
                : 'bg-[#F5F3EE] text-[#43525B] font-semibold hover:bg-[#EAE6DD]'
            }`}
          >
            전세계
          </button>
          {CONTINENT_ORDER.map((cont) => (
            <button
              key={cont}
              type="button"
              onClick={() => zoomToRegion(cont)}
              className={`px-2.5 py-1 rounded-full text-xs transition whitespace-nowrap ${
                activeRegion === cont
                  ? 'bg-[#0D6E7A] text-white font-bold shadow-xs'
                  : 'bg-[#F5F3EE] text-[#43525B] font-semibold hover:bg-[#EAE6DD]'
              }`}
            >
              {CONTINENT_META[cont].kr}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => handleZoomStep(1.45)}
            className="w-7 h-7 rounded-lg border border-[#E8E5DE] bg-white hover:bg-[#F8F7F4] text-sm font-bold text-[#43525B]"
            title="확대"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => handleZoomStep(0.68)}
            className="w-7 h-7 rounded-lg border border-[#E8E5DE] bg-white hover:bg-[#F8F7F4] text-sm font-bold text-[#43525B]"
            title="축소"
          >
            −
          </button>
          <button
            type="button"
            onClick={() => zoomToRegion('ALL')}
            className="px-2 h-7 rounded-lg border border-[#E8E5DE] bg-white hover:bg-[#F8F7F4] text-[11px] font-semibold text-[#43525B]"
            title="초기화"
          >
            초기화
          </button>
        </div>
      </div>

      {/* Interactive SVG Canvas */}
      <div className="relative w-full h-[320px] sm:h-[410px] lg:h-[460px] bg-[#EBF4F7]">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          className="world-map-svg"
          role="img"
          aria-label="세계 여행 지도"
          onMouseLeave={() => setHoverTip(null)}
        >
          <g ref={gRef}>
            <path d={graticulePath} fill="none" stroke="#D5E6EC" strokeWidth={0.5} />
            <g>
              {countryShapes.map((shape) => {
                const living = isCountryLiving(workspace, shape.name);
                const visited = isCountryVisited(workspace, shape.name);
                const tripCount = stats.countryTripCounts[shape.name] || 0;
                const isSelected = shape.name === selectedCountry;

                let fill = '#DDE3E8';
                if (living) fill = '#4361EE';
                else if (visited) {
                  if (hasSearch && !filteredCountries.has(shape.name)) fill = '#E9C5B9';
                  else if (tripCount >= 4) fill = '#C9462C';
                  else if (tripCount >= 2) fill = '#E86A4A';
                  else fill = '#F29B7E';
                }

                return (
                  <path
                    key={shape.key}
                    d={shape.d}
                    fill={fill}
                    stroke="#FFFFFF"
                    strokeWidth={0.55}
                    className={`country-path ${isSelected ? 'selected-country' : ''}`}
                    onMouseEnter={(e) => {
                      const rect = svgRef.current?.getBoundingClientRect();
                      if (!rect) return;
                      setHoverTip({
                        country: shape.name,
                        countryKr: COUNTRY_KR_DICT[shape.name] || shape.name,
                        living,
                        visited,
                        tripCount,
                        cityCount: getVisitedCitiesSet(workspace, shape.name).size,
                        x: Math.min(rect.width - 205, Math.max(10, e.clientX - rect.left + 14)),
                        y: Math.min(rect.height - 64, Math.max(10, e.clientY - rect.top - 12)),
                      });
                    }}
                    onMouseMove={(e) => {
                      const rect = svgRef.current?.getBoundingClientRect();
                      if (!rect) return;
                      setHoverTip((prev) =>
                        prev
                          ? {
                              ...prev,
                              x: Math.min(rect.width - 205, Math.max(10, e.clientX - rect.left + 14)),
                              y: Math.min(rect.height - 64, Math.max(10, e.clientY - rect.top - 12)),
                            }
                          : null,
                      );
                    }}
                    onClick={() => onSelectCountry(shape.name, true)}
                  />
                );
              })}
            </g>

            {/* Visited Country Pins */}
            <g>
              {pins.map((pin) => {
                const isSelected = pin.country === selectedCountry;
                return (
                  <g
                    key={pin.country}
                    className="map-pin"
                    transform={`translate(${pin.x}, ${pin.y})`}
                    opacity={pin.dimmed ? 0.35 : 1}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectCountry(pin.country, true);
                    }}
                  >
                    {isSelected && (
                      <circle
                        className="map-pin-pulse"
                        r={7.5 * pinScale}
                        fill={pin.living ? '#4361EE' : '#0D6E7A'}
                      />
                    )}
                    <circle
                      r={(isSelected ? 5.4 : 3.7) * pinScale}
                      fill={pin.living ? '#4361EE' : isSelected ? '#0D6E7A' : '#FFFFFF'}
                      stroke={isSelected || pin.living ? '#FFFFFF' : '#0D6E7A'}
                      strokeWidth={1.6 * pinScale}
                    />
                  </g>
                );
              })}
            </g>
          </g>
        </svg>

        {/* Hover Tooltip */}
        {hoverTip && (
          <div
            className="pointer-events-none absolute z-20 px-3 py-2 rounded-xl bg-[#141C21]/95 text-white text-xs shadow-lg max-w-[230px]"
            style={{ left: hoverTip.x, top: hoverTip.y }}
          >
            <div className="font-bold">
              {hoverTip.countryKr}{' '}
              <span className="text-white/60 font-normal">{hoverTip.country}</span>
            </div>
            <div
              className={`text-[11px] mt-0.5 ${
                hoverTip.living
                  ? 'text-[#A5B4FC]'
                  : hoverTip.visited
                    ? 'text-[#F29B7E]'
                    : 'text-slate-300'
              }`}
            >
              {hoverTip.living
                ? `🏠 거주 지역 · ${hoverTip.tripCount}여정 · ${hoverTip.cityCount}도시`
                : hoverTip.visited
                  ? `방문 완료 · ${hoverTip.tripCount}여정 · ${hoverTip.cityCount}도시`
                  : '미방문 (클릭하여 체크/일기 쓰기)'}
            </div>
          </div>
        )}

        {/* Legend */}
        <div className="absolute bottom-3 left-3 bg-white/92 backdrop-blur-sm border border-[#E8E5DE] rounded-xl px-3 py-1.5 shadow-xs flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-[#43525B]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#4361EE]" />🏠 거주
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#F29B7E]" />
            1회
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#E86A4A]" />
            2~3회
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#C9462C]" />
            4회+
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#DDE3E8]" />
            미방문
          </span>
        </div>
      </div>
    </div>
  );
}
