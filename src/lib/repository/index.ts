import type { User } from 'firebase/auth';
import { firestoreDb, isFirebaseConfigured } from '../firebase';
import type { TravelWorkspaceState, WorkspaceSlot } from '../../types/travel';
import { FirebaseFirestoreRepository } from './firebaseRepository';
import { LocalIndexedDbRepository } from './localRepository';
import type { BackendStatusInfo, TravelRepository } from './types';

export const localRepository = new LocalIndexedDbRepository();

export function getActiveRepository(cloudUser: User | null): TravelRepository {
  if (isFirebaseConfigured && firestoreDb && cloudUser) {
    return new FirebaseFirestoreRepository(firestoreDb, cloudUser.uid);
  }
  return localRepository;
}

export function getBackendStatus(cloudUser: User | null): BackendStatusInfo {
  if (isFirebaseConfigured && firestoreDb && cloudUser) {
    return {
      kind: 'firebase-firestore',
      label: 'Firebase Cloud DB 동기화 중',
      detail: `${cloudUser.email || cloudUser.uid} 계정의 Firestore에 실시간 저장됩니다.`,
      isCloudConnected: true,
      userEmail: cloudUser.email,
      userId: cloudUser.uid,
    };
  }
  if (isFirebaseConfigured) {
    return {
      kind: 'local-indexeddb',
      label: '로컬 IndexedDB (클라우드 로그인 대기)',
      detail: 'Firebase 설정이 완료되었습니다. Google 로그인 시 내 데이터를 클라우드 DB로 동기화할 수 있습니다.',
      isCloudConnected: false,
    };
  }
  return {
    kind: 'local-indexeddb',
    label: '로컬 IndexedDB (오프라인 우선)',
    detail: '현재 브라우저에 안전하게 저장됩니다. 추후 .env에 Firebase 키만 넣으면 무료 클라우드 DB로 즉시 전환됩니다.',
    isCloudConnected: false,
  };
}

export async function migrateLocalToCloud(
  cloudUser: User,
  localState: TravelWorkspaceState,
  slot: WorkspaceSlot = 'personal',
): Promise<void> {
  if (!firestoreDb) {
    throw new Error('Firebase Firestore가 초기화되지 않았습니다.');
  }
  const cloudRepo = new FirebaseFirestoreRepository(firestoreDb, cloudUser.uid);
  await cloudRepo.saveWorkspace(slot, localState);
}
