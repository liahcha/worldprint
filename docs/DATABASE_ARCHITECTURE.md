# WorldPrint — 무료 DB 및 서비스 확장 아키텍처 가이드

> **개인 사용(Local IndexedDB) → 멀티유저 클라우드 서비스(Firebase Spark Free / Supabase Free)** 까지 코드 구조 변경 없이 전환할 수 있도록 `TravelRepository` 어댑터 패턴으로 설계되어 있습니다.

---

## 1. 무료 DB 옵션 비교 (왜 Firebase Spark가 1순위인가?)

| 항목 | **Firebase Spark Free (1순위 추천)** | Supabase Free (대안 SQL 제공) |
|---|---|---|
| **비용 / 카드 등록** | **\$0 / 월 (신용카드 불필요)** | \$0 / 월 (신용카드 불필요) |
| **비활성 자동 일시중지** | **없음 (영구 유지)** | 7일 미접속 시 프로젝트 Pause |
| **무료 저장 용량** | Cloud Firestore 1 GiB (여정 수만 건 이상) | PostgreSQL 500 MB |
| **일일/월간 무료 한도** | 50,000 읽기 / 20,000 쓰기 / 일 · 50,000 MAU | 50,000 MAU · 월 5GB 대역폭 |
| **오프라인 우선 캐시** | Firestore `persistentLocalCache` 내장 | 별도 동기화 큐 필요 |
| **이미 적용된 파일** | `src/lib/firebase.ts`, `firebaseRepository.ts`, `firebase/firestore.rules` | `supabase/migrations/20261218000000_init_worldprint.sql` |

---

## 2. 현재 저장소 동작 방식 (`src/lib/repository/`)

1. **기본 모드 (환경변수 미설정 시)**: `LocalIndexedDbRepository` (Dexie IndexedDB + LocalStorage 미러)로 즉시 동작합니다.
   - 최초 접속 시 Liah의 59개 여정(41개국 · 186도시)이 자동 시드됩니다.
   - 앱 우측 상단/사이드바의 **프로필 & 서비스 모드**에서 `@guest (빈 여권)`으로 전환해 신규 사용자 온보딩 흐름도 즉시 체험할 수 있습니다.
2. **클라우드 모드 (`VITE_FIREBASE_*` 설정 + 로그인 시)**: `FirebaseFirestoreRepository`가 자동 활성화됩니다.
   - `users/{uid}` (여권 프로필)
   - `users/{uid}/checklists/main` (201개국 방문·거주 체크리스트 & 커스텀 도시)
   - `users/{uid}/journeys/{journeyId}` (개별 여정 + 일자별 여행 일기)
   - **DB & 동기화 센터** 모달에서 **로컬 59개 여정 → 내 클라우드 DB 1클릭 업로드**를 지원합니다.

---

## 3. 3분 만에 내 Firebase Spark 무료 DB 연결하기

1. [Firebase Console](https://console.firebase.google.com)에서 새 프로젝트(`worldprint`) 생성 (Spark 무료 플랜 유지).
2. **Build → Authentication** 활성화 → 로그인 제공업체에서 **Google** 켜기.
   - GitHub Pages 배포 시 **Authentication → Settings → Authorized domains**에 `liahcha.github.io` 추가.
3. **Build → Firestore Database** 생성 (위치: `asia-northeast3 (Seoul)` 추천, 프로덕션 모드).
4. **Firestore → Rules** 탭에 `firebase/firestore.rules` 내용을 붙여넣고 게시.
5. **프로젝트 설정 → 내 앱 → 웹 앱(`</>`) 추가** 후 발급된 6개 값을:
   - 로컬 개발용: `.env.local`에 저장 (`.env.example` 참고)
   - GitHub Pages 배포용: GitHub 저장소 **Settings → Secrets and variables → Actions**에 `VITE_FIREBASE_*` 6개 등록.
