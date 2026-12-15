# COMEBACK ROOM - Frontend

<div align="center">

<img width="3840" height="2160" alt="COMEBACK ROOM" src="https://github.com/user-attachments/assets/2ea42555-6e98-4764-b0a9-9f9283a05c87" />

[![Service](https://img.shields.io/badge/Service-comebackroom.vercel.app-FF376F?style=for-the-badge&logo=vercel&logoColor=white)](https://comebackroom.vercel.app)

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)

</div>

<br />

## 📌 프로젝트 소개

> THE COMEBACK STARTS TOGETHER  
> 같이 보는 순간, 컴백은 더 커진다.

**COMEBACK ROOM**은 좋아하는 아티스트의 영상과 컴백의 순간을 팬들이 함께 시청하고 소통할 수 있는 실시간 공동 시청 웹 서비스입니다.

YouTube 영상을 기반으로 시청방을 생성하고, 같은 영상을 보면서 채팅과 리액션, 투표를 통해 감상을 공유할 수 있습니다. 라이브 종료 후에도 다시보기와 활동 리포트를 통해 함께했던 순간을 돌아볼 수 있습니다.

| 항목 | 내용 |
| --- | --- |
| 개발 기간 | 2026.09.01 ~ 진행 중 |
| 팀 구성 | 프론트엔드 3명, 백엔드 3명, 디자인 1명 |
| 서비스 | [comebackroom.vercel.app](https://comebackroom.vercel.app) |
| Backend | [comeback-room-backend](https://github.com/B-YTE/comeback-room-backend) |

<br />

## ✨ 주요 기능

### 1. 시청방 탐색 및 생성

<img width="3840" height="2160" alt="COMEBACK ROOM 홈 화면" src="https://github.com/user-attachments/assets/82b5ff2e-173f-4468-8e61-df671627f621" />

- **인기 영상 및 시청방 탐색**: 이번 주 인기 영상을 확인하고 진행 중이거나 예정된 시청방을 탐색할 수 있습니다.
- **검색 및 필터**: 아티스트, 영상, 시청방 제목을 검색하고 진행 상태, 공개 범위, 정렬 조건을 선택할 수 있습니다.
- **시청방 생성**: YouTube 영상 URL, 시청방 제목, 태그, 공개 범위, 참여 인원, 시작 일시를 설정할 수 있습니다.
- **공개 및 비공개 시청방**: 비공개 시청방은 입장 코드를 통해 접근할 수 있습니다.

### 2. 실시간 공동 시청

<img width="1920" height="1080" alt="실시간 시청방" src="https://github.com/user-attachments/assets/08def2d2-fa85-438f-b5f5-006367af478c" />

- **YouTube 동시 시청**: YouTube IFrame Player API를 이용하여 시청방 진행 시간에 맞춰 영상을 재생합니다.
- **실시간 채팅**: STOMP over WebSocket을 통해 다른 참여자와 메시지를 주고받을 수 있습니다.
- **실시간 리액션**: 하트, 웃음, 놀람, 불꽃, 박수 등의 리액션으로 감정을 표현할 수 있습니다.
- **실시간 투표**: 방장이 투표를 생성하고 참여자는 선택지에 투표할 수 있습니다.
- **참여자 정보**: 시청방의 현재 참여 인원과 참여자 목록을 확인할 수 있습니다.

### 3. 다시보기 및 활동 리포트

<img width="1920" height="1080" alt="다시보기 및 활동 리포트" src="https://github.com/user-attachments/assets/1acd251f-f0bd-46a6-bc25-20a0f80cebb3" />

- **시청방 다시보기**: 종료된 시청방의 영상을 다시 시청할 수 있습니다.
- **채팅 다시보기**: 영상 재생 시점에 맞춰 당시 채팅 기록을 확인하고, 채팅을 선택해 해당 시점으로 이동할 수 있습니다.
- **리액션 분석**: 리액션 타임라인과 리액션 유형별 통계를 확인할 수 있습니다.
- **인기 장면 확인**: 참여자들의 반응이 집중된 장면을 확인하고 해당 시점으로 이동할 수 있습니다.
- **투표 결과 확인**: 시청방에서 진행했던 투표 결과를 다시 볼 수 있습니다.
- **공유하기**: 카카오톡 피드형 공유 카드, 링크 복사, 기기 공유를 지원합니다.

### 4. 마이페이지 및 시청 기록

<img width="3840" height="2160" alt="COMEBACK ROOM 마이페이지 및 시청 목록" src="https://github.com/user-attachments/assets/c928109c-5fe6-4117-b7f3-0ba3a17e5d47" />

- **프로필 관리**: 닉네임과 프로필 이미지를 수정할 수 있습니다.
- **내 시청 목록**: 참여했던 시청방을 확인하고 여러 태그를 AND 조건으로 검색할 수 있습니다.
- **내가 만든 시청방**: 생성한 시청방을 조회하고 조건에 따라 삭제할 수 있습니다.
- **알림**: 시청방 관련 알림을 조회하고 읽음 상태를 관리할 수 있습니다.
- **계정 관리**: 일반 로그인, Google 로그인, 로그아웃 및 회원탈퇴를 지원합니다.

<br />

## 🔨 기술 스택

| 분류 | 기술 |
| --- | --- |
| Language, Framework | ![TypeScript](https://img.shields.io/badge/TypeScript%206-3178C6?style=for-the-badge&logo=typescript&logoColor=white) ![React](https://img.shields.io/badge/React%2019-61DAFB?style=for-the-badge&logo=react&logoColor=black) ![Vite](https://img.shields.io/badge/Vite%208-646CFF?style=for-the-badge&logo=vite&logoColor=white) |
| Styling | ![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS%204-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white) |
| Routing, State | ![React Router](https://img.shields.io/badge/React%20Router%207-CA4245?style=for-the-badge&logo=reactrouter&logoColor=white) ![TanStack Query](https://img.shields.io/badge/TanStack%20Query%205-FF4154?style=for-the-badge&logo=reactquery&logoColor=white) ![Zustand](https://img.shields.io/badge/Zustand%205-443E38?style=for-the-badge) |
| API, Realtime | ![Axios](https://img.shields.io/badge/Axios-5A29E4?style=for-the-badge&logo=axios&logoColor=white) ![STOMP](https://img.shields.io/badge/STOMP%20over%20WebSocket-010101?style=for-the-badge) |
| Form, Validation | ![React Hook Form](https://img.shields.io/badge/React%20Hook%20Form-EC5990?style=for-the-badge&logo=reacthookform&logoColor=white) ![Zod](https://img.shields.io/badge/Zod-3E67B1?style=for-the-badge&logo=zod&logoColor=white) |
| Visualization | ![Recharts](https://img.shields.io/badge/Recharts-8884D8?style=for-the-badge) |
| Test, Code Quality | ![MSW](https://img.shields.io/badge/MSW%203-FF6A33?style=for-the-badge) ![Playwright](https://img.shields.io/badge/Playwright-2EAD33?style=for-the-badge&logo=playwright&logoColor=white) ![ESLint](https://img.shields.io/badge/ESLint-4B32C3?style=for-the-badge&logo=eslint&logoColor=white) ![Prettier](https://img.shields.io/badge/Prettier-F7B93E?style=for-the-badge&logo=prettier&logoColor=black) |
| Infra, Deployment | ![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white) ![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white) |
| External Services | ![YouTube](https://img.shields.io/badge/YouTube%20IFrame%20API-FF0000?style=for-the-badge&logo=youtube&logoColor=white) ![KakaoTalk](https://img.shields.io/badge/KakaoTalk%20Share-FEE500?style=for-the-badge&logo=kakaotalk&logoColor=191919) |

<br />

## 🧱 시스템 아키텍처

```mermaid
flowchart TB
    User["사용자 브라우저"] --> FE["COMEBACK ROOM Frontend<br/>React + TypeScript · Vercel"]

    subgraph Frontend["Frontend Application"]
        Router["React Router<br/>페이지 라우팅"]
        Query["TanStack Query<br/>서버 상태 및 캐싱"]
        Store["Zustand<br/>인증 상태 관리"]
        UI["Feature Components<br/>시청방 · 채팅 · 투표 · 리포트"]
        Socket["STOMP Client<br/>WebSocket 연결"]
    end

    FE --> Router
    Router --> UI
    UI --> Query
    UI --> Store
    UI --> Socket

    Query <-->|"REST API · Axios"| BE["Spring Boot Backend"]
    Socket <-->|"STOMP over WebSocket"| BE

    UI --> YouTube["YouTube IFrame Player API"]
    UI --> Kakao["KakaoTalk Share SDK"]
```

- **React Router**로 홈, 인증, 시청방, 다시보기, 마이페이지 등의 화면을 구성합니다.
- **TanStack Query**로 REST API 데이터 조회, 캐싱, 페이지네이션 및 무한 스크롤을 관리합니다.
- **Zustand**로 로그인 상태와 Access Token을 메모리에서 관리하며, 새로고침 후에는 Refresh Token 쿠키를 이용한 세션 복구를 시도합니다.
- **Axios**로 Spring Boot 백엔드의 REST API와 통신합니다.
- **STOMP over WebSocket**으로 시청방 이벤트, 채팅 및 리액션을 처리합니다.
- **YouTube IFrame Player API**를 이용해 영상 재생과 시청방 시간 기준 동기화를 처리합니다.
- **Vercel**을 이용해 프론트엔드 정적 리소스를 배포합니다.

백엔드의 인프라 구성과 데이터 처리 구조는 [Backend README](https://github.com/B-YTE/comeback-room-backend#readme)를 참고해 주세요.

<br />

## 📂 프로젝트 구조

```text
src/
├── app/                  # 공통 레이아웃, 라우트 가드, 테마
├── assets/               # 이미지, 아이콘, SVG
├── features/             # 기능별 컴포넌트, API, Hooks
│   ├── auth/             # 로그인, 회원가입, 인증
│   ├── mypage/           # 프로필 및 마이페이지
│   ├── notification/     # 알림 조회 및 읽음 처리
│   ├── report/           # 다시보기 활동 리포트
│   ├── room/             # 시청방 생성, 탐색, 입장, 채팅, 리액션
│   └── vote/             # 투표 생성 및 참여
├── mocks/                # MSW Mock API
├── pages/                # 페이지 단위 컴포넌트
├── shared/               # 공통 API, Socket, UI, Hooks, Utils
├── stores/               # Zustand 전역 상태
└── types/                # 공통 타입

tests/                     # Node 및 Playwright 기반 테스트
public/                    # 정적 리소스 및 MSW Service Worker
```

### 폴더 구성 원칙

| 디렉터리 | 역할 |
| --- | --- |
| `pages` | 페이지 단위로 기능 컴포넌트를 조합합니다. |
| `features` | 기능별 UI, API 호출, Hooks, 타입을 관리합니다. |
| `shared` | 여러 기능에서 사용하는 공통 모듈을 관리합니다. |
| `stores` | Zustand 기반 전역 상태를 관리합니다. |
| `mocks` | MSW 기반 개발 및 테스트 데이터를 관리합니다. |
| `tests` | 비즈니스 로직과 브라우저 동작을 검증합니다. |

<br />

## 👥 팀원

<table>
  <tr>
    <td align="center"><img src="https://github.com/sunny6312.png" width="100" /></td>
    <td align="center"><img src="https://github.com/otwaylee.png" width="100" /></td>
    <td align="center"><img src="https://github.com/seooyuun.png" width="100" /></td>
  </tr>
  <tr>
    <td align="center"><a href="https://github.com/sunny6312"><strong>@sunny6312</strong></a></td>
    <td align="center"><a href="https://github.com/otwaylee"><strong>@otwaylee</strong></a></td>
    <td align="center"><a href="https://github.com/seooyuun"><strong>@seooyuun</strong></a></td>
  </tr>
  <tr>
    <td align="center">최수연</td>
    <td align="center">이아영</td>
    <td align="center">최서윤</td>
  </tr>
  <tr>
    <td align="center">
      프론트엔드 초기 환경 설정 및 프로젝트 구성,<br>
      홈·시청방 검색·필터·생성 화면 UI 구현,<br>
      라이브 대기·투표 화면 UI 구현,<br>
      시청방 다시보기 화면 UI 구현
    </td>
    <td align="center">
      Figma 디자인 시스템 및 공통 UI 구축,<br>
      로그인·회원가입·계정 찾기 및 인증 API 연동,<br>
      시청방 생성·STOMP 연결 및 알림 API 연동,<br>
      다시보기 채팅 재생 시점 동기화
    </td>
    <td align="center">
      마이페이지·시청 기록·프로필 관리 및 API 연동,<br>
      시청방 입장·채팅·투표·리액션 기능 통합,<br>
      YouTube 재생 동기화 및 다시보기 리포트 구현,<br>
      소셜 로그인·카카오톡 공유 및 반응형 UI 개선
    </td>
  </tr>
</table>

<br />

## 🚀 로컬 실행

### 준비물

- **Node.js**: 프로젝트 의존성을 설치할 수 있는 호환 버전
- **npm**
- **Backend API 서버**: 실제 데이터 연동 시 필요

### 1. 프로젝트 클론

```bash
git clone https://github.com/B-YTE/comeback-room-frontend.git
cd comeback-room-frontend
```

### 2. 의존성 설치

```bash
npm ci
```

`package-lock.json`을 기준으로 의존성을 설치합니다.

### 3. 환경 변수 설정

```bash
cp .env.example .env.local
```

`.env.local`에서 실행 환경에 맞게 값을 설정합니다.

```env
VITE_API_BASE_URL=http://localhost:8080
VITE_ENABLE_MY_ROOMS_API=false

VITE_KAKAO_JAVASCRIPT_KEY=
VITE_PUBLIC_SITE_URL=https://comebackroom.vercel.app
```

| 환경 변수 | 설명 |
| --- | --- |
| `VITE_API_BASE_URL` | 백엔드 REST API 및 WebSocket 연결에 사용하는 기본 주소 |
| `VITE_ENABLE_MY_ROOMS_API` | `true`일 때 내 시청 목록 및 내가 만든 시청방 조회를 백엔드 API로 처리 |
| `VITE_KAKAO_JAVASCRIPT_KEY` | 카카오톡 공유용 JavaScript 키 |
| `VITE_PUBLIC_SITE_URL` | 공유 링크에 사용하는 운영 서비스 주소 |

- `.env.local`은 Git에 업로드하지 않습니다.
- 개발 환경에서는 MSW가 활성화되어 일부 요청에 Mock 데이터를 사용할 수 있습니다.
- `VITE_ENABLE_MY_ROOMS_API=false`인 경우 내 시청 목록 및 내가 만든 시청방은 개발용 Mock 데이터 소스를 사용합니다.
- 카카오톡 공유 기능은 유효한 JavaScript 키와 등록된 서비스 도메인이 필요합니다.
- Vite의 `VITE_` 접두사 환경변수는 클라이언트 번들에 포함될 수 있으므로 서버 전용 비밀키를 저장하지 않습니다.

### 4. 개발 서버 실행

```bash
npm run dev
```

기본 Vite 개발 서버 주소:

```text
http://localhost:5173
```

실제 백엔드 API와 연결하는 경우 백엔드 서버를 실행하고 프론트엔드의 API 주소 및 백엔드 CORS 설정이 일치하는지 확인해야 합니다.

<br />

## 🧪 테스트와 빌드

### 정적 코드 검사

```bash
npm run lint
```

ESLint를 이용하여 코드 품질을 검사합니다.

### 코드 포맷팅

```bash
npm run format
```

Prettier로 코드 형식을 정리합니다. 이 명령은 실제 파일을 변경하므로 검사만 필요한 경우 별도의 `prettier --check` 명령을 사용합니다.

### 단위 테스트

```bash
node --test tests/*.test.mjs
```

Node.js 내장 테스트 러너로 주요 로직을 검증합니다.

### 브라우저 테스트

`tests/` 디렉터리에는 Playwright를 활용한 브라우저 테스트가 있습니다.

시청방 목록, 인증, 프로필, 공유, 투표, 리액션 및 리포트 등 주요 사용자 흐름을 검증합니다.

브라우저 테스트는 별도 Playwright 및 Chrome 실행 환경과 테스트별 개발 서버 설정이 필요하며, 실행 조건은 각 테스트 파일 상단의 안내를 참고합니다.

### 프로덕션 빌드

```bash
npm run build
```

TypeScript 빌드 검증 및 Vite 프로덕션 번들을 생성합니다.

### 빌드 미리보기

```bash
npm run preview
```

빌드된 애플리케이션을 로컬에서 미리 확인할 수 있습니다.

<br />

## 🤝 협업 규칙

### Branch Convention

| 브랜치 | 설명 |
| --- | --- |
| `main` | 배포용 브랜치 |
| `develop` | 개발 통합 브랜치 |
| `feat/...` | 새로운 기능 개발 |
| `fix/...` | 버그 수정 |
| `refactor/...` | 리팩터링 |
| `chore/...` | 설정 및 유지보수 |

### Commit Convention

```text
타입: 작업 내용 (#이슈번호)
```

주요 타입은 `Feat`, `Fix`, `Design`, `Refactor`, `Docs`, `Test`, `Chore` 등을 사용합니다.

### Pull Request

- 기능별 브랜치에서 작업한 후 `develop` 대상으로 PR을 생성합니다.
- PR에는 변경 내용, 관련 이슈, 스크린샷 및 검증 결과를 작성합니다.
- 프론트엔드 팀원 1명 이상의 리뷰 후 병합합니다.
- 병합 방식은 Squash Merge를 사용합니다.

<br />

<div align="center">

**THE COMEBACK STARTS TOGETHER**

같이 보는 순간, 컴백은 더 커진다.

[COMEBACK ROOM 바로가기](https://comebackroom.vercel.app)

</div>
