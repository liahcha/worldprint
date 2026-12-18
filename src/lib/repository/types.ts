import type { TravelWorkspaceState, WorkspaceSlot } from '../../types/travel';

export type StorageBackendKind = 'local-indexeddb' | 'firebase-firestore';

export interface BackendStatusInfo {
  kind: StorageBackendKind;
  label: string;
  detail: string;
  isCloudConnected: boolean;
  userEmail?: string | null;
  userId?: string | null;
}

export interface TravelRepository {
  readonly kind: StorageBackendKind;
  loadWorkspace(slot: WorkspaceSlot): Promise<TravelWorkspaceState>;
  saveWorkspace(slot: WorkspaceSlot, state: TravelWorkspaceState): Promise<void>;
  resetWorkspace(slot: WorkspaceSlot): Promise<TravelWorkspaceState>;
}
