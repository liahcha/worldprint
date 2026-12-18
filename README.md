# WorldPrint — 세계여행 발자국 체크리스트 & 여행 일기 웹앱

> **세계지도 체크리스트 · 국가/도시 발자국 총정리 · 일기형 여행 로그**  
> React 19 + TypeScript + Vite PWA · Local IndexedDB(Dexie) 우선 + Firebase Spark 무료 클라우드 DB(및 Supabase SQL 스키마) 확장 구조

---

## 주요 기능

1. **인터랙티브 세계지도 & 201개국 · 1,945도시 체크리스트**
   - `world-atlas` 오프라인 번들 기반 D3 Natural Earth 세계지도 (줌·팬·대륙 퀵줌·방문 횟수별 히트맵·거주 지역 인디고 표시)
   - 국가 클릭 시 우측 인스펙터(모바일 바텀시트)에서 방문/거주 체크, 도시 칩 토글, 커스텀 도시/다이빙 스팟 직접 추가
2. **일기형 여행 로그 · 매거진 저널 (`여행 일기 · 로그`)**
   - `Liah Travel Log v0.12`의 **최초 59개 통합 여정(2006~2027, 41개국·186개 도시·시파단 사진 포함)** 기본 내장
   - 여정 총평 외에도 **일자별 여행 일기장 (`Day 1`, 날짜, 장소, 날씨, 기분, 본문)**, 별점(`★1~5`), 하이라이트 태그, 다국가 루트 스테퍼, 멀티 사진 앨범, 매거진 갤러리 뷰, `🎲 랜덤 추억` 지원
3. **전세계 방문 국가 · 도시 발자국 총정리 & 통계 (`국가·도시 총정리 & 통계`)**
   - UN 195개국 기준 세계 정복률, 대륙별 국가·도시 달성률, 방문한 모든 국가와 도시 태그 일람표, **1클릭 발자국 요약 복사(노션·SNS용)**
   - 연도별 여정 추이, 최다 방문 국가 TOP 10, 여행 테마별 비중 차트
4. **개인 사용 → 멀티유저 서비스 확장 구조**
   - **여권 프로필 & 서비스 체험 모드**: 내 실제 여권(`@liah`)과 신규 유저 체험용 빈 여권(`@guest`)을 데이터 충돌 없이 즉시 전환
   - **Repository 어댑터 패턴 (`src/lib/repository/`)**: 기본은 로컬 IndexedDB 즉시 동작, `.env.local` 또는 GitHub Secrets에 Firebase 키를 연결하면 **Firebase Spark 무료 플랜(\$0/월, 비활성 중지 없음)** 멀티유저 클라우드 DB & Google 로그인으로 즉시 전환 (Supabase SQL 마이그레이션 스키마도 `supabase/migrations/`에 함께 제공)

---

## 로컬 실행 & 검증

```bash
pnpm install
pnpm dev         # 로컬 개발 서버 (http://localhost:5173)
pnpm typecheck   # TypeScript 정적 검사
pnpm test        # Vitest 단위 테스트
pnpm build       # 프로덕션 빌드 (dist/)
```

---

## GitHub Pages 웹앱 배포

- `main` 브랜치에 푸시되면 `.github/workflows/deploy-pages.yml`이 자동으로 빌드 및 GitHub Pages에 배포합니다.
- GitHub 저장소 **Settings → Pages → Source**가 **GitHub Actions**로 설정되어 있으면 아래 주소에서 바로 웹앱으로 열 수 있습니다:
  - `https://liahcha.github.io/worldprint/`

## 무료 클라우드 DB 연결 (선택)

자세한 단계는 [docs/DATABASE_ARCHITECTURE.md](docs/DATABASE_ARCHITECTURE.md)를 참고하세요.
