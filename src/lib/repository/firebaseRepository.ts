import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import { APP_VERSION, createBlankSandboxState, createInitialLiahState } from '../../data/catalog';
import type { JourneyRecord, TravelWorkspaceState, WorkspaceSlot } from '../../types/travel';
import type { TravelRepository } from './types';

/**
 * Firebase Spark Free Tier (Cloud Firestore) Multi-User Repository
 *
 * Document hierarchy:
 *   users/{uid}                           -> profile & passport summary
 *   users/{uid}/checklists/main           -> manualChecks, livingPlaces, customCities, lastUpdated
 *   users/{uid}/journeys/{journeyId}      -> individual journey & diary entries (idempotent doc ID)
 */
export class FirebaseFirestoreRepository implements TravelRepository {
  readonly kind = 'firebase-firestore' as const;

  constructor(
    private readonly db: Firestore,
    private readonly uid: string,
  ) {}

  async loadWorkspace(slot: WorkspaceSlot): Promise<TravelWorkspaceState> {
    const fallback = slot === 'personal' ? createInitialLiahState() : createBlankSandboxState();
    const userDocRef = doc(this.db, 'users', this.uid);
    const checklistDocRef = doc(this.db, 'users', this.uid, 'checklists', 'main');
    const journeysColRef = collection(this.db, 'users', this.uid, 'journeys');

    const [userSnap, checklistSnap, journeysSnap] = await Promise.all([
      getDoc(userDocRef),
      getDoc(checklistDocRef),
      getDocs(journeysColRef),
    ]);

    // If cloud account has no data yet, return null-safe fallback so caller can offer 1-click migration
    if (!userSnap.exists() && journeysSnap.empty) {
      return fallback;
    }

    const userData = userSnap.exists() ? userSnap.data() : {};
    const checklistData = checklistSnap.exists() ? checklistSnap.data() : {};

    const journeys: JourneyRecord[] = journeysSnap.docs
      .map((d) => d.data() as JourneyRecord)
      .sort((a, b) => (a.tripNo || 0) - (b.tripNo || 0));

    return {
      version: APP_VERSION,
      profile: {
        ...fallback.profile,
        ...(userData.profile || {}),
      },
      journeys,
      manualChecks: checklistData.manualChecks || { countries: {}, cities: {} },
      livingPlaces: checklistData.livingPlaces || { countries: {}, cities: {} },
      customCities: checklistData.customCities || {},
      lastUpdated: String(checklistData.lastUpdated || fallback.lastUpdated),
    };
  }

  async saveWorkspace(_slot: WorkspaceSlot, state: TravelWorkspaceState): Promise<void> {
    const userDocRef = doc(this.db, 'users', this.uid);
    const checklistDocRef = doc(this.db, 'users', this.uid, 'checklists', 'main');

    await Promise.all([
      setDoc(
        userDocRef,
        {
          profile: state.profile,
          version: state.version,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      ),
      setDoc(
        checklistDocRef,
        {
          manualChecks: state.manualChecks,
          livingPlaces: state.livingPlaces,
          customCities: state.customCities,
          lastUpdated: state.lastUpdated,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      ),
    ]);

    // Sync journeys in chunked Firestore batches (max 500 ops per batch)
    const journeysColRef = collection(this.db, 'users', this.uid, 'journeys');
    const existingSnap = await getDocs(journeysColRef);
    const nextIds = new Set(state.journeys.map((j) => j.id));

    const ops: Array<() => void> = [];
    let batch = writeBatch(this.db);
    let count = 0;

    const flushIfNeeded = async () => {
      if (count >= 400) {
        await batch.commit();
        batch = writeBatch(this.db);
        count = 0;
      }
    };

    for (const docSnap of existingSnap.docs) {
      if (!nextIds.has(docSnap.id)) {
        batch.delete(docSnap.ref);
        count++;
        await flushIfNeeded();
      }
    }

    for (const journey of state.journeys) {
      const ref = doc(this.db, 'users', this.uid, 'journeys', journey.id);
      // Avoid storing huge inline base64 strings directly inside Firestore 1MB doc limit
      const sanitizedPhotos = (journey.photos || []).filter(
        (p) => !p.startsWith('data:') || p.length < 250_000,
      );
      batch.set(ref, {
        ...journey,
        photos: sanitizedPhotos,
        updatedAt: serverTimestamp(),
      });
      count++;
      await flushIfNeeded();
    }

    if (count > 0 || ops.length > 0) {
      await batch.commit();
    }
  }

  async resetWorkspace(slot: WorkspaceSlot): Promise<TravelWorkspaceState> {
    const fresh = slot === 'personal' ? createInitialLiahState() : createBlankSandboxState();
    await this.saveWorkspace(slot, fresh);
    return fresh;
  }
}
