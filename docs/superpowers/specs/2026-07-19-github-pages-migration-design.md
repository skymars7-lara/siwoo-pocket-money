# 임시우 용돈관리 GitHub Pages 전환 설계

- 작성일: 2026-07-19
- 상태: 사용자 설계 승인 완료, 문서 검토 대기

## 1. 목표

미성년자 Google 계정에서 Apps Script 웹앱이 열리지 않는 문제를 피하기 위해 사용자 화면을 GitHub Pages로 이전한다. 기존 Google Spreadsheet는 데이터의 단일 소스로 유지하고 Apps Script는 공개 JSONP API 역할만 담당한다.

## 2. 확정된 범위

- 새 공개 GitHub 저장소 이름: `siwoo-pocket-money`
- GitHub Pages에서 정적 웹 화면 제공
- 기존 B형 캐릭터 중심 디자인과 가족 캐릭터 유지
- 홈, 수입·지출 등록, 내역 검색·필터, 수정·삭제 유지
- 지출 입력은 날짜, 금액, 내용, 메모만 사용
- 기존 Spreadsheet 및 거래 데이터 유지
- 로그인과 가족 PIN은 적용하지 않음
- 별도 Vercel, Cloudflare, 유료 서버는 사용하지 않음

## 3. 공개 접근 위험

GitHub 저장소와 Pages 소스는 공개된다. 소스에 Apps Script API 주소가 노출되며, 별도 PIN을 적용하지 않으므로 주소를 아는 누구나 거래를 조회·추가·수정·삭제할 수 있다. 사용자가 이 위험을 확인하고 PIN 없는 구성을 선택했다.

Spreadsheet ID와 Apps Script 프로젝트 ID는 인증 비밀이 아니지만 소스에는 Spreadsheet ID를 직접 넣지 않는다. Spreadsheet ID는 Apps Script 서버에만 유지한다.

## 4. 시스템 구조

### GitHub Pages

- `index.html`: 3개 화면의 접근 가능한 마크업
- `2026-07-19-styles.css`: 파스텔 게임 UI와 반응형 스타일
- `2026-07-19-app.js`: 화면 상태, 렌더링, 폼, JSONP API 클라이언트
- `assets/2026-07-17-family-characters.webp`: 기존 최적화 캐릭터 자산

GitHub Pages는 정적 파일만 제공하며 Google API 자격 증명을 보관하지 않는다.

### Apps Script API

기존 `doGet(e)`가 요청 파라미터에 따라 두 역할을 수행한다.

- `action`이 없으면 이전 Apps Script HTML 화면을 반환한다.
- `action`이 있으면 JSONP JavaScript 응답을 반환한다.

지원 명령:

| action | 입력 | 결과 |
|---|---|---|
| `list` | `callback` | 최신 `summary`, `transactions` |
| `create` | `callback`, `payload` | 생성 후 최신 전체 상태 |
| `update` | `callback`, `id`, `payload` | 수정 후 최신 전체 상태 |
| `delete` | `callback`, `id` | 삭제 후 최신 전체 상태 |

`payload`는 URL-safe JSON 문자열이며 날짜, 종류, 금액, 내용, 메모, 수입 제공자만 포함한다. 지출 카테고리는 서버에서 `지출`로 고정한다.

## 5. JSONP 통신 규칙

GitHub Pages와 Apps Script는 서로 다른 출처이며 Apps Script 리디렉션과 CORS 제약이 있다. 브라우저는 요청마다 `<script src="...">` 요소를 생성하고 Apps Script가 다음 형태로 응답한다.

```javascript
window.__siwooCallbacks.request_123({ ok: true, data: { summary, transactions } });
```

클라이언트 규칙:

- 요청마다 영문·숫자·밑줄만 사용하는 고유 콜백 이름 생성
- 15초 제한시간 적용
- 성공, 실패, 제한시간 종료 시 콜백과 `<script>` 요소 제거
- 저장 버튼 중복 클릭 방지
- 서버 성공 응답 후에만 화면 상태 교체
- 실패하면 폼 입력값 유지 및 재시도 안내

서버 규칙:

- 콜백 이름 정규식 검증
- 허용된 `action`만 실행
- `payload` 크기와 필드 길이 제한
- 기존 거래 검증 함수를 재사용
- 예외를 `{ ok:false, error:"사용자 메시지" }`로 반환
- `ContentService.MimeType.JAVASCRIPT`로 응답
- 거래 ID 기반 수정·삭제와 `LockService` 유지

JSONP 특성상 데이터 변경이 GET 요청으로 수행된다. 이는 일반 REST 원칙과 다르지만 별도 서버 없이 GitHub Pages와 Apps Script를 연결하기 위한 의도적인 절충이다.

## 6. UI 변경

- 시각 디자인, 가족 캐릭터, 잔액 카드, 월 수입·지출 카드는 유지한다.
- Apps Script 템플릿 구문과 `google.script.run`을 제거한다.
- 캐릭터는 상대 경로 WebP 파일로 로드한다.
- 로딩 중 상태와 네트워크 오류 메시지를 명확히 표시한다.
- API 주소는 JavaScript 상수 한 곳에서 관리한다.
- 지출 화면과 내역 필터에는 카테고리를 표시하지 않는다.
- 기존 데이터의 Category 열은 내부 호환값으로만 유지한다.
- 사용자가 제공한 사진을 참고해 아빠와 엄마의 독자적인 16비트 픽셀 캐리커처를 제작한다.
- 메인 화면에는 아빠·엄마 캐리커처만 표시하고 아이 캐릭터는 추후 추가한다.
- 아빠 캐리커처 선택 시 수입 폼을 열고 `준 사람`을 `아빠`로 자동 선택한다.
- 엄마 캐리커처 선택 시 수입 폼을 열고 `준 사람`을 `엄마`로 자동 선택한다.

## 7. 데이터 호환

기존 `Transactions` 시트와 10개 헤더는 변경하지 않는다. Spreadsheet에서 날짜가 `Date` 객체로 반환되는 경우 `Asia/Seoul` 기준 `yyyy-MM-dd`로 변환한다. 기존 카테고리 값은 읽을 수 있지만 새 지출은 `지출`로 저장한다.

기존에 저장된 10,000원 수입은 마이그레이션 없이 그대로 잔액에 포함되어야 한다.

## 8. 오류 처리

- 초기 조회 실패: 전체 화면을 빈 잔액으로 오인하지 않고 다시 시도 버튼 표시
- 저장 실패: 입력값 유지, 저장 버튼 복구, 오류 메시지 표시
- 수정·삭제 대상 없음: 최신 내역을 다시 불러오도록 안내
- JSONP 제한시간 초과: 네트워크 상태 확인 메시지 표시
- 손상된 시트 행: 해당 행만 제외하고 Apps Script 실행 로그에 기록
- 잘못된 콜백·action·payload: 서버에서 실행하지 않고 오류 응답

## 9. 테스트와 검증

자동 테스트:

- Apps Script 날짜 변환과 잔액 계산
- JSONP 콜백 이름 검증
- `list`, `create`, `update`, `delete` 라우팅
- JSONP 성공·오류 응답 형식
- GitHub 정적 화면에 `google.script.run`과 Apps Script 템플릿 구문이 없는지 확인
- 지출 카테고리 입력이 없는지 확인
- JSONP 클라이언트가 성공 후 정리되고 제한시간을 처리하는지 확인

배포 검증:

1. Apps Script API 새 버전을 기존 배포 ID에 반영한다.
2. 공개 저장소에 정적 파일을 push한다.
3. GitHub Pages를 기본 브랜치 루트로 활성화한다.
4. 비로그인 브라우저와 미성년자 기기에서 Pages URL을 연다.
5. 기존 10,000원 수입이 잔액에 표시되는지 확인한다.
6. 테스트 수입과 지출을 생성·수정·삭제한다.
7. 마지막 잔액이 검증 시작 전 값으로 복구되는지 확인한다.

## 10. 완료 기준

- GitHub Pages URL이 모바일과 PC에서 로그인 없이 열린다.
- 가족 캐릭터와 현재 잔액이 정상 표시된다.
- 수입·지출 생성, 내역 조회, 수정, 삭제가 기존 Spreadsheet와 일치한다.
- 저장 성공 전에는 잔액을 임의로 갱신하지 않는다.
- 지출 입력에 카테고리가 없다.
- 미성년자 기기에서 실제 접속과 CRUD 왕복 검증을 통과한다.
