import Dexie, { type Table } from 'dexie';
import {
  APP_VERSION,
  createBlankSandboxState,
  createInitialLiahState,
} from '../../data/catalog';
import type { TravelWorkspaceState, WorkspaceSlot } from '../../types/travel';
import type { TravelRepository } from './types';

interface WorkspaceRow {
  slot: WorkspaceSlot;
  payload: TravelWorkspaceState;
  updatedAt: number;
}

const LEGACY_LOCALSTORAGE_KEY = 'liah_travel_log_state_v012';
const MIRROR_STORAGE_PREFIX = 'worldprint_workspace_v1_';

class WorldPrintDexie extends Dexie {
  workspaces!: Table<WorkspaceRow, WorkspaceSlot>;

  constructor() {
    super('worldprint_local_db');
    this.version(1).stores({
      workspaces: 'slot, updatedAt',
    });
  }
}

const db = new WorldPrintDexie();

function normalizeState(
  raw: Partial<TravelWorkspaceState> | null | undefined,
  slot: WorkspaceSlot,
): TravelWorkspaceState {
  const base = slot === 'personal' ? createInitialLiahState() : createBlankSandboxState();
  if (!raw) return base;

  const hasJourneys = Array.isArray(raw.journeys);
  return {
    version: APP_VERSION,
    profile: { ...base.profile, ...(raw.profile || {}) },
    journeys: hasJourneys
      ? raw.journeys!.map((j) => ({
          ...j,
          diaryEntries: Array.isArray(j.diaryEntries) ? j.diaryEntries : [],
          highlights: Array.isArray(j.highlights) ? j.highlights : [],
          photos: Array.isArray(j.photos) ? j.photos : [],
        }))
      : base.journeys,
    manualChecks: {
      countries: raw.manualChecks?.countries || base.manualChecks.countries,
      cities: raw.manualChecks?.cities || base.manualChecks.cities,
    },
    livingPlaces: {
      countries: raw.livingPlaces?.countries || base.livingPlaces.countries,
      cities: raw.livingPlaces?.cities || base.livingPlaces.cities,
    },
    customCities: raw.customCities || base.customCities,
    lastUpdated: raw.lastUpdated || base.lastUpdated,
  };
}

export class LocalIndexedDbRepository implements TravelRepository {
  readonly kind = 'local-indexeddb' as const;

  async loadWorkspace(slot: WorkspaceSlot): Promise<TravelWorkspaceState> {
    // 1. Try Dexie IndexedDB first (supports large photo albums cleanly)
    try {
      const row = await db.workspaces.get(slot);
      if (row?.payload) {
        return normalizeState(row.payload, slot);
      }
    } catch {
      // Fallback to localStorage below
    }

    // 2. Try localStorage mirror
    try {
      const mirror = localStorage.getItem(`${MIRROR_STORAGE_PREFIX}${slot}`);
      if (mirror) {
        const parsed = JSON.parse(mirror) as Partial<TravelWorkspaceState>;
        const normalized = normalizeState(parsed, slot);
        await this.saveWorkspace(slot, normalized);
        return normalized;
      }
    } catch {
      // ignore storage errors
    }

    // 3. Migrate from legacy v0.12 HTML localStorage if present (personal slot only)
    if (slot === 'personal') {
      try {
        const legacy = localStorage.getItem(LEGACY_LOCALSTORAGE_KEY);
        if (legacy) {
          const parsed = JSON.parse(legacy) as Partial<TravelWorkspaceState>;
          if (Array.isArray(parsed.journeys) && parsed.journeys.length > 0) {
            const migrated = normalizeState(parsed, 'personal');
            await this.saveWorkspace('personal', migrated);
            return migrated;
          }
        }
      } catch {
        // ignore migration failure and fall back to fresh seed
      }
    }

    // 4. First boot: initialize seed data and persist
    const fresh = slot === 'personal' ? createInitialLiahState() : createBlankSandboxState();
    await this.saveWorkspace(slot, fresh);
    return fresh;
  }

  async saveWorkspace(slot: WorkspaceSlot, state: TravelWorkspaceState): Promise<void> {
    try {
      await db.workspaces.put({
        slot,
        payload: state,
        updatedAt: Date.now(),
      });
    } catch {
      // IndexedDB unavailable in private browsing; localStorage mirror handles fallback
    }

    try {
      localStorage.setItem(`${MIRROR_STORAGE_PREFIX}${slot}`, JSON.stringify(state));
    } catch {
      // Quota exceeded when many large base64 photos exist; Dexie still persists safely
    }
  }

  async resetWorkspace(slot: WorkspaceSlot): Promise<TravelWorkspaceState> {
    const fresh = slot === 'personal' ? createInitialLiahState() : createBlankSandboxState();
    await this.saveWorkspace(slot, fresh);
    return fresh;
  }
}
