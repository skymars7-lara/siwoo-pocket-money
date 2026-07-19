# GitHub Pages 전환 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 기존 가족 용돈관리 화면을 GitHub Pages에서 로그인 없이 제공하고 기존 Spreadsheet CRUD는 Apps Script JSONP API로 유지한다.

**Architecture:** Apps Script의 `doGet(e)`가 `action` 파라미터가 있으면 JSONP API를, 없으면 기존 HTML을 제공한다. GitHub Pages 정적 앱은 고유 콜백을 등록하고 `<script>` 요소를 삽입해 API를 호출하며, 서버 성공 응답 이후에만 화면 상태를 교체한다.

**Tech Stack:** Google Apps Script V8, HTML5, CSS, JavaScript, JSONP, Node.js test runner, GitHub Pages, GitHub Actions 없음

## Global Constraints

- 신규 일반 파일명에는 `2026-07-19`를 포함한다. GitHub Pages 진입점 `index.html`은 표준 파일명 예외다.
- 공개 저장소 이름은 `siwoo-pocket-money`다.
- 로그인과 가족 PIN은 사용하지 않는다.
- 기존 Spreadsheet와 거래 데이터, Apps Script 배포 ID를 유지한다.
- 지출 입력은 날짜, 금액, 내용, 메모만 제공하고 Category는 `지출`로 자동 저장한다.
- 저장 성공 응답 이전에는 잔액과 내역을 갱신하지 않는다.
- B형 게임 UI를 유지한다.
- 메인 화면의 기존 3인 이미지는 사진 기반 아빠·엄마 16비트 캐리커처로 교체하고, 캐릭터 선택 시 해당 제공자의 수입 폼을 연다.

## 파일 구조

- `src/2026-07-17-Code.gs`: 기존 CRUD와 JSONP 라우터
- `site/index.html`: GitHub Pages 3화면 마크업
- `site/2026-07-19-styles.css`: 반응형 캐릭터 중심 디자인
- `site/2026-07-19-api.js`: JSONP 콜백 수명주기와 API 메서드
- `site/2026-07-19-app.js`: 상태, 렌더링, 폼, 필터, 수정·삭제
- `site/assets/2026-07-19-dad-caricature.webp`: 클릭 가능한 아빠 캐리커처
- `site/assets/2026-07-19-mom-caricature.webp`: 클릭 가능한 엄마 캐리커처
- `tests/2026-07-19-jsonp-api.test.cjs`: 서버 라우팅·응답 테스트
- `tests/2026-07-19-static-site.test.cjs`: 정적 사이트 구조·통신 규칙 테스트
- `docs/2026-07-19-github-pages-deployment-guide.md`: 저장소와 Pages 운영 안내

---

### Task 1: Apps Script JSONP API

**Files:**
- Modify: `src/2026-07-17-Code.gs`
- Create: `tests/2026-07-19-jsonp-api.test.cjs`

**Interfaces:**
- Consumes: 기존 `getAppData`, `createTransaction`, `updateTransaction`, `deleteTransaction`
- Produces: `handleJsonpRequest_(parameters)`, `validateCallback_(name)`, `jsonpOutput_(callback, body)`

- [ ] **Step 1: JSONP 라우팅 실패 테스트 작성**

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGasFunctions } = require('./2026-07-17-test-helper.cjs');
const gas = loadGasFunctions();

test('안전한 콜백 이름만 허용한다', () => {
  assert.equal(gas.validateCallback_('request_123'), 'request_123');
  assert.throws(() => gas.validateCallback_('alert(1)'), /콜백/);
});

test('지원하지 않는 action을 거부한다', () => {
  assert.throws(() => gas.routeJsonpAction_('unknown', {}, {}), /요청/);
});
```

- [ ] **Step 2: 실패 확인**

Run: `pnpm node --test tests/2026-07-19-jsonp-api.test.cjs`

Expected: FAIL because `validateCallback_` and `routeJsonpAction_` do not exist.

- [ ] **Step 3: 최소 JSONP 라우터 구현**

```js
function doGet(event) {
  if (event && event.parameter && event.parameter.action) {
    return handleJsonpRequest_(event.parameter);
  }
  return renderWebApp_();
}

function validateCallback_(name) {
  if (!/^[A-Za-z_$][0-9A-Za-z_$]{0,63}$/.test(String(name || ''))) {
    throw new Error('올바르지 않은 콜백입니다.');
  }
  return String(name);
}

function routeJsonpAction_(action, parameters, services) {
  if (action === 'list') return services.list();
  if (action === 'create') return services.create(JSON.parse(parameters.payload || '{}'));
  if (action === 'update') return services.update(parameters.id, JSON.parse(parameters.payload || '{}'));
  if (action === 'delete') return services.remove(parameters.id);
  throw new Error('지원하지 않는 요청입니다.');
}
```

`handleJsonpRequest_`는 실제 CRUD 함수를 서비스 객체로 전달하고 성공·오류를 `callback(JSON)` 문자열로 반환한다. `jsonpOutput_`는 `ContentService.createTextOutput(...).setMimeType(ContentService.MimeType.JAVASCRIPT)`를 사용한다.

- [ ] **Step 4: 전체 서버 테스트 통과 확인**

Run: `pnpm test`

Expected: 기존 테스트와 JSONP 테스트 모두 PASS.

- [ ] **Step 5: 커밋**

```powershell
git add src/2026-07-17-Code.gs tests/2026-07-19-jsonp-api.test.cjs
git commit -m "feat: add Apps Script JSONP API"
```

### Task 2: GitHub Pages 정적 앱

**Files:**
- Create: `site/index.html`
- Create: `site/2026-07-19-styles.css`
- Create: `site/2026-07-19-api.js`
- Create: `site/2026-07-19-app.js`
- Create: `site/assets/2026-07-17-family-characters.webp`
- Create: `tests/2026-07-19-static-site.test.cjs`

**Interfaces:**
- Produces: `window.SiwooApi.request(action, parameters)`, `list()`, `create(payload)`, `update(id,payload)`, `remove(id)`
- Consumes: JSONP 응답 `{ok:boolean,data?:{summary,transactions},error?:string}`

- [ ] **Step 1: 정적 사이트 실패 테스트 작성**

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const html = fs.readFileSync('site/index.html', 'utf8');
const api = fs.readFileSync('site/2026-07-19-api.js', 'utf8');

test('Apps Script 전용 템플릿과 google.script.run을 사용하지 않는다', () => {
  assert.doesNotMatch(html, /<\?!=|google\.script\.run/);
});

test('JSONP 요청을 성공과 제한시간에 모두 정리한다', () => {
  assert.match(api, /script\.remove\(\)/);
  assert.match(api, /delete window\[callbackName\]/);
  assert.match(api, /setTimeout/);
});
```

- [ ] **Step 2: 실패 확인**

Run: `pnpm node --test tests/2026-07-19-static-site.test.cjs`

Expected: FAIL because the `site` files do not exist.

- [ ] **Step 3: JSONP 클라이언트 구현**

```js
const API_URL = 'https://script.google.com/macros/s/AKfycbwcvDaJPlVR1Lzp8j8Lx6WHl1MYZBmvN8P1vzCj0YC-V8yQiqGb0a3S7-uXRQ8hMLwvYQ/exec';

function request(action, parameters = {}) {
  return new Promise((resolve, reject) => {
    const callbackName = `request_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const script = document.createElement('script');
    const cleanup = () => { script.remove(); delete window[callbackName]; };
    const timer = setTimeout(() => { cleanup(); reject(new Error('연결 시간이 초과됐어요.')); }, 15000);
    window[callbackName] = (response) => {
      clearTimeout(timer); cleanup(); response.ok ? resolve(response.data) : reject(new Error(response.error));
    };
    const query = new URLSearchParams({ action, callback: callbackName, ...parameters });
    script.src = `${API_URL}?${query}`;
    script.onerror = () => { clearTimeout(timer); cleanup(); reject(new Error('서버에 연결하지 못했어요.')); };
    document.head.append(script);
  });
}
```

콜백은 전역 단일 식별자로 등록해 서버의 단순 정규식과 정확히 일치시킨다.

- [ ] **Step 4: 기존 UI를 정적 파일로 분리**

`site/index.html`은 기존 세 화면 마크업을 유지하고 CSS와 JavaScript를 날짜 기반 외부 파일로 연결한다. `site/2026-07-19-app.js`는 `google.script.run` 대신 `SiwooApi`의 Promise를 사용하며 저장 성공 후 `applyServerState`를 호출한다.

- [ ] **Step 5: 전체 테스트와 UTF-8 구문 확인**

Run: `pnpm test`

Expected: 모든 테스트 PASS.

Run: `node --check site/2026-07-19-api.js; node --check site/2026-07-19-app.js`

Expected: exit code 0.

- [ ] **Step 6: 커밋**

```powershell
git add site tests/2026-07-19-static-site.test.cjs
git commit -m "feat: add GitHub Pages pocket money app"
```

### Task 3: Apps Script API 재배포와 실통신 검증

**Files:**
- Modify: `docs/2026-07-19-github-pages-deployment-guide.md`

**Interfaces:**
- Consumes: 기존 Apps Script 배포 ID
- Produces: 공개 JSONP API URL

- [ ] **Step 1: 소스 업로드와 기존 배포 갱신**

```powershell
pnpm exec clasp push --force
pnpm exec clasp deploy -i AKfycbwcvDaJPlVR1Lzp8j8Lx6WHl1MYZBmvN8P1vzCj0YC-V8yQiqGb0a3S7-uXRQ8hMLwvYQ -d 2026-07-19-github-pages-api
```

Expected: 동일 deployment ID의 새 버전 생성.

- [ ] **Step 2: 공개 list 응답 확인**

브라우저 또는 HTTP 요청으로 `?action=list&callback=testCallback`을 열고 `testCallback({"ok":true,...})` 형식과 기존 10,000원 거래가 포함되는지 확인한다.

- [ ] **Step 3: 오류 응답 확인**

`?action=unknown&callback=testCallback`을 열어 `ok:false`와 사용자 메시지가 반환되는지 확인한다.

- [ ] **Step 4: 배포 가이드 작성과 커밋**

문서에는 API 재배포, GitHub Pages 활성화, 캐시 갱신, 실제 CRUD 왕복 검증 순서를 기록한다.

```powershell
git add docs/2026-07-19-github-pages-deployment-guide.md
git commit -m "docs: add GitHub Pages deployment guide"
```

### Task 4: GitHub 공개 저장소와 Pages 게시

**Files:**
- Create remotely: `siwoo-pocket-money`
- Publish: `site/*` as GitHub Pages root

**Interfaces:**
- Produces: `https://<owner>.github.io/siwoo-pocket-money/`

- [ ] **Step 1: GitHub 연결 계정 확인**

GitHub 앱 또는 `gh auth status`로 게시할 계정을 확인한다. 인증되지 않았다면 사용자가 로그인하도록 요청한다.

- [ ] **Step 2: 공개 저장소 생성과 코드 push**

저장소 설명은 `임시우 가족 용돈관리 웹앱`으로 지정하고 공개 저장소로 만든다. 현재 feature 브랜치의 구현을 의도적으로 커밋한 뒤 원격 기본 브랜치에 push한다.

- [ ] **Step 3: Pages 배포 소스 구성**

GitHub Pages가 저장소 루트에서 `index.html`을 찾도록 게시 전용 `gh-pages` 브랜치에 `site` 내용만 배치하거나 GitHub Pages 설정에서 해당 브랜치를 선택한다. 기존 개발 소스와 테스트는 기본 브랜치에 유지한다.

- [ ] **Step 4: 실제 URL 검증**

Pages URL이 HTTP 200인지 확인하고 모바일 너비에서 가족 캐릭터, 기존 잔액, 등록, 내역이 표시되는지 확인한다.

- [ ] **Step 5: CRUD 왕복 검증**

테스트 수입 10,000원과 지출 2,500원을 생성하고 수정·삭제한다. 저장 성공 후에만 잔액이 바뀌며 마지막 잔액이 시작 값으로 복구되는지 확인한다.

## 최종 검증 게이트

- 모든 Node 테스트 통과
- Apps Script JSONP list/create/update/delete 실통신 통과
- GitHub Pages URL HTTP 200
- 미성년자 기기에서 로그인 없이 접속 가능
- 기존 10,000원 거래 표시
- 카테고리 없는 지출 입력
- 테스트 CRUD 제거 후 원래 잔액 복구
