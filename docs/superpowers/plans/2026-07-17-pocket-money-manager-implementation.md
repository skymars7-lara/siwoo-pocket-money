# 임시우 용돈 관리 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 가족 3명이 Google Spreadsheet에 용돈 수입·지출을 기록하고 조회·수정·삭제할 수 있는 캐릭터 중심 Google Apps Script 웹앱을 완성한다.

**Architecture:** Google Apps Script의 `doGet()`이 단일 HTML 앱을 제공하고 `google.script.run`이 서버 CRUD 함수를 호출한다. 서버는 `Transactions` 시트를 단일 데이터 소스로 사용하며, 성공한 쓰기 이후에만 최신 요약과 거래를 반환한다.

**Tech Stack:** Google Apps Script V8, HTML/CSS/JavaScript, Google Spreadsheet, Node.js 내장 테스트 러너, clasp 최신 안정 버전

## Global Constraints

- 날짜 및 파일명 기준일은 `2026-07-17`, 프로젝트 시간대는 `Asia/Seoul`이다.
- 첫 버전은 홈, 등록, 내역 3화면만 포함하며 별도 통계 화면은 만들지 않는다.
- 로그인, Vercel, Next.js, 외부 API 키와 서비스 계정은 사용하지 않는다.
- 저장 성공 이후에만 성공 안내와 최신 계산값을 표시한다.
- 금액은 1원 이상의 정수이며 통화는 `ko-KR` 형식으로 표시한다.
- 캐릭터는 특정 게임사의 고유 화풍을 복제하지 않는 독자적인 16비트 가족 NPC 스타일이어야 한다.
- 신규 일반 파일명에는 `2026-07-17`을 포함한다. Apps Script 필수 설정 파일인 `appsscript.json`과 도구 표준 파일인 `.clasp.json`, `package.json`은 예외다.

## 파일 구조

- `appsscript.json`: Apps Script V8, 서울 시간대, 웹앱 설정
- `.clasp.json`: 사용자가 발급한 Apps Script 프로젝트 ID 연결
- `package.json`: 로컬 테스트와 clasp 명령
- `src/2026-07-17-Code.gs`: 웹 진입점, 시트 초기화, 검증, CRUD, 요약 계산
- `src/2026-07-17-Index.html`: 3화면 마크업, 스타일, 클라이언트 상태와 Apps Script 호출
- `src/assets/2026-07-17-family-characters.png`: 투명 배경의 가족 캐릭터 스프라이트
- `src/assets/2026-07-17-family-characters.webp`: 웹 최적화 캐릭터 자산
- `tests/2026-07-17-server.test.cjs`: 순수 서버 계산·검증 회귀 테스트
- `tests/2026-07-17-ui.test.cjs`: 필수 화면 구조와 성공 후 갱신 규칙 정적 테스트
- `scripts/2026-07-17-build-assets.ps1`: 이미지 크기 최적화와 Apps Script용 데이터 자산 준비
- `docs/2026-07-17-deployment-guide.md`: Spreadsheet 생성, Script Properties, 배포, 검증 안내

---

### Task 1: 테스트 가능한 Apps Script 골격과 거래 규칙

**Files:**
- Create: `appsscript.json`
- Create: `package.json`
- Create: `src/2026-07-17-Code.gs`
- Create: `tests/2026-07-17-server.test.cjs`

**Interfaces:**
- Produces: `normalizeTransaction_(input)`, `calculateSummary_(rows, now)`, `filterTransactions_(rows, filters, now)`
- Produces: 거래 객체 `{id,date,type,amount,category,description,memo,from,createdAt,updatedAt}`

- [ ] **Step 1: 순수 거래 규칙의 실패 테스트 작성**

```js
// tests/2026-07-17-server.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGasFunctions } = require('./2026-07-17-test-helper.cjs');
const gas = loadGasFunctions();

test('잔액과 이번 달 수입·지출을 계산한다', () => {
  const rows = [
    { type: 'Income', amount: 10000, date: '2026-07-01' },
    { type: 'Expense', amount: 2500, date: '2026-07-02' },
    { type: 'Income', amount: 5000, date: '2026-06-30' },
  ];
  assert.deepEqual(gas.calculateSummary_(rows, new Date('2026-07-17T00:00:00+09:00')), {
    balance: 12500,
    monthlyIncome: 10000,
    monthlyExpense: 2500,
  });
});

test('금액과 조건부 필수값을 검증한다', () => {
  assert.throws(() => gas.normalizeTransaction_({
    date: '2026-07-17', type: 'Expense', amount: 0,
    category: '간식', description: '편의점', memo: '', from: ''
  }), /금액/);
  assert.throws(() => gas.normalizeTransaction_({
    date: '2026-07-17', type: 'Income', amount: 1000,
    category: '용돈', description: '용돈', memo: '', from: ''
  }), /준 사람/);
});
```

- [ ] **Step 2: 테스트를 실행해 실패 확인**

Run: `node --test tests/2026-07-17-server.test.cjs`

Expected: FAIL with `Cannot find module './2026-07-17-test-helper.cjs'`.

- [ ] **Step 3: Apps Script 로더와 최소 계산 구현 작성**

```js
// tests/2026-07-17-test-helper.cjs
const fs = require('node:fs');
const vm = require('node:vm');
exports.loadGasFunctions = () => {
  const sandbox = { console, Date, Math, JSON, Intl };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync('src/2026-07-17-Code.gs', 'utf8'), sandbox);
  return sandbox;
};
```

```js
// src/2026-07-17-Code.gs
const TYPES_ = Object.freeze({ INCOME: 'Income', EXPENSE: 'Expense' });
const EXPENSE_CATEGORIES_ = Object.freeze(['간식', '장난감', '문구', '게임', '저축', '기타']);

function normalizeTransaction_(input) {
  const amount = Number(input.amount);
  if (!Number.isInteger(amount) || amount < 1) throw new Error('금액은 1원 이상의 정수여야 합니다.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(input.date || ''))) throw new Error('날짜를 확인해 주세요.');
  if (![TYPES_.INCOME, TYPES_.EXPENSE].includes(input.type)) throw new Error('거래 종류를 확인해 주세요.');
  if (!String(input.description || '').trim()) throw new Error('내용을 입력해 주세요.');
  if (input.type === TYPES_.INCOME && !['아빠', '엄마', '기타'].includes(input.from)) throw new Error('준 사람을 선택해 주세요.');
  if (input.type === TYPES_.EXPENSE && !EXPENSE_CATEGORIES_.includes(input.category)) throw new Error('카테고리를 선택해 주세요.');
  return { date: input.date, type: input.type, amount, category: input.type === TYPES_.INCOME ? '용돈' : input.category, description: String(input.description).trim(), memo: String(input.memo || '').trim(), from: input.type === TYPES_.INCOME ? input.from : '' };
}

function calculateSummary_(rows, now) {
  const month = UtilitiesAvailable_() ? Utilities.formatDate(now, 'Asia/Seoul', 'yyyy-MM') : now.toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }).slice(0, 7);
  return rows.reduce((sum, row) => {
    if (row.type === TYPES_.INCOME) sum.balance += Number(row.amount);
    if (row.type === TYPES_.EXPENSE) sum.balance -= Number(row.amount);
    if (String(row.date).slice(0, 7) === month && row.type === TYPES_.INCOME) sum.monthlyIncome += Number(row.amount);
    if (String(row.date).slice(0, 7) === month && row.type === TYPES_.EXPENSE) sum.monthlyExpense += Number(row.amount);
    return sum;
  }, { balance: 0, monthlyIncome: 0, monthlyExpense: 0 });
}

function UtilitiesAvailable_() { return typeof Utilities !== 'undefined'; }
```

- [ ] **Step 4: 설정 파일을 작성하고 테스트 통과 확인**

```json
// appsscript.json
{"timeZone":"Asia/Seoul","dependencies":{},"exceptionLogging":"STACKDRIVER","runtimeVersion":"V8"}
```

```json
// package.json
{"name":"2026-07-17-pocket-money-manager","private":true,"scripts":{"test":"node --test tests/*.test.cjs"},"devDependencies":{"@google/clasp":"latest"}}
```

Run: `npm test`

Expected: 2 tests PASS.

- [ ] **Step 5: 커밋**

```powershell
git add appsscript.json package.json src/2026-07-17-Code.gs tests/2026-07-17-server.test.cjs tests/2026-07-17-test-helper.cjs
git commit -m "feat: add transaction rules and tests"
```

### Task 2: Spreadsheet 저장소와 CRUD 서버 함수

**Files:**
- Modify: `src/2026-07-17-Code.gs`
- Modify: `tests/2026-07-17-server.test.cjs`

**Interfaces:**
- Consumes: `normalizeTransaction_(input)`, 거래 객체
- Produces: `getAppData()`, `createTransaction(input)`, `updateTransaction(id,input)`, `deleteTransaction(id)`
- Produces: 변경 응답 `{summary,transactions}`

- [ ] **Step 1: ID 기반 변환과 정렬 실패 테스트 추가**

```js
test('시트 행을 거래 객체로 바꾸고 최신순 정렬한다', () => {
  const rows = [
    ['a','2026-07-01','Income',10000,'용돈','아빠 용돈','','아빠','2026-07-01T01:00:00.000Z','2026-07-01T01:00:00.000Z'],
    ['b','2026-07-02','Expense',2500,'간식','편의점','','','2026-07-02T01:00:00.000Z','2026-07-02T01:00:00.000Z'],
  ];
  assert.deepEqual(gas.rowsToTransactions_(rows).map(x => x.id), ['b', 'a']);
});
```

- [ ] **Step 2: 실패 확인**

Run: `node --test --test-name-pattern="시트 행" tests/2026-07-17-server.test.cjs`

Expected: FAIL with `gas.rowsToTransactions_ is not a function`.

- [ ] **Step 3: 저장소와 CRUD 최소 구현 추가**

```js
const SHEET_NAME_ = 'Transactions';
const HEADERS_ = ['ID','Date','Type','Amount','Category','Description','Memo','From','CreatedAt','UpdatedAt'];

function getSheet_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('Script Properties에 SPREADSHEET_ID를 설정해 주세요.');
  const book = SpreadsheetApp.openById(id);
  const sheet = book.getSheetByName(SHEET_NAME_) || book.insertSheet(SHEET_NAME_);
  if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS_);
  return sheet;
}

function rowsToTransactions_(rows) {
  return rows.map(row => ({ id:String(row[0]), date:String(row[1]), type:String(row[2]), amount:Number(row[3]), category:String(row[4]), description:String(row[5]), memo:String(row[6] || ''), from:String(row[7] || ''), createdAt:String(row[8]), updatedAt:String(row[9]) }))
    .filter(row => row.id && /^\d{4}-\d{2}-\d{2}$/.test(row.date) && Number.isFinite(row.amount))
    .sort((a,b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

function readTransactions_() {
  const sheet = getSheet_();
  return sheet.getLastRow() < 2 ? [] : rowsToTransactions_(sheet.getRange(2,1,sheet.getLastRow()-1,HEADERS_.length).getValues());
}

function response_() { const transactions = readTransactions_(); return { summary: calculateSummary_(transactions, new Date()), transactions }; }
function getAppData() { return response_(); }

function createTransaction(input) {
  const value = normalizeTransaction_(input); const now = new Date().toISOString();
  return withWriteLock_(() => { getSheet_().appendRow([Utilities.getUuid(),value.date,value.type,value.amount,value.category,value.description,value.memo,value.from,now,now]); return response_(); });
}

function updateTransaction(id, input) { return mutateById_(id, input, false); }
function deleteTransaction(id) { return mutateById_(id, null, true); }
function withWriteLock_(work) { const lock = LockService.getDocumentLock(); lock.waitLock(10000); try { return work(); } finally { lock.releaseLock(); } }
function mutateById_(id, input, remove) {
  return withWriteLock_(() => { const sheet=getSheet_(); const ids=sheet.getRange(2,1,Math.max(0,sheet.getLastRow()-1),1).getValues().flat().map(String); const index=ids.indexOf(String(id)); if(index<0) throw new Error('거래를 찾을 수 없습니다.'); const row=index+2; if(remove) sheet.deleteRow(row); else { const old=sheet.getRange(row,1,1,HEADERS_.length).getValues()[0]; const v=normalizeTransaction_(input); sheet.getRange(row,1,1,HEADERS_.length).setValues([[old[0],v.date,v.type,v.amount,v.category,v.description,v.memo,v.from,old[8],new Date().toISOString()]]); } return response_(); });
}
```

- [ ] **Step 4: 전체 서버 테스트 통과 확인**

Run: `npm test`

Expected: 3 tests PASS.

- [ ] **Step 5: 커밋**

```powershell
git add src/2026-07-17-Code.gs tests/2026-07-17-server.test.cjs
git commit -m "feat: add spreadsheet transaction CRUD"
```

### Task 3: 가족 픽셀 캐릭터 제작과 웹 자산 변환

**Files:**
- Create: `src/assets/2026-07-17-family-characters.png`
- Create: `src/assets/2026-07-17-family-characters.webp`
- Create: `scripts/2026-07-17-build-assets.ps1`

**Interfaces:**
- Produces: 동일 캔버스에서 같은 크기로 정렬된 아빠·엄마·시우 투명 배경 스프라이트

- [ ] **Step 1: imagegen 스킬로 원본 스프라이트 생성**

Prompt: `세 명의 한국인 가족 NPC 전신 스프라이트 시트. 독자적인 16비트 픽셀 아트, 귀여운 SD 비율, 정면, 밝은 표정, 투명 배경, 동일한 키와 간격, 파스텔 색감. 왼쪽 아빠는 캐주얼 셔츠와 바지, 둥근 안경, 짧은 머리. 가운데 엄마는 절제된 우아한 블라우스와 스커트, 엘레강스한 분위기. 오른쪽 아들은 귀여운 초등학교 6학년 남학생, 편안한 후드와 운동화. UI 아이콘으로 읽히는 선명한 실루엣. 글자, 로고, 배경 없음.`

Expected: PNG with transparent background and all three complete bodies.

- [ ] **Step 2: 원본을 시각 검사**

아빠의 안경·짧은 머리, 엄마의 우아함, 시우의 6학년다운 비율, 세 인물의 동일 화풍, 잘리지 않은 발, 실제 알파 투명도를 확인한다. 하나라도 빠지면 같은 프롬프트에 누락 조건을 명시해 다시 생성한다.

- [ ] **Step 3: 최적화 스크립트 작성**

```powershell
# scripts/2026-07-17-build-assets.ps1
$magick = Get-Command magick -ErrorAction Stop
& $magick.Source 'src/assets/2026-07-17-family-characters.png' -resize '768x768>' -strip -quality 88 'src/assets/2026-07-17-family-characters.webp'
if ($LASTEXITCODE -ne 0) { throw '캐릭터 WebP 변환 실패' }
```

- [ ] **Step 4: 자산 형식과 크기 확인**

Run: `powershell -ExecutionPolicy Bypass -File scripts/2026-07-17-build-assets.ps1`

Expected: PNG와 WebP가 존재하고 WebP가 768×768 이하이며 투명 배경을 유지한다.

- [ ] **Step 5: 커밋**

```powershell
git add src/assets/2026-07-17-family-characters.png src/assets/2026-07-17-family-characters.webp scripts/2026-07-17-build-assets.ps1
git commit -m "feat: add family pixel characters"
```

### Task 4: 캐릭터 중심 3화면 UI와 저장 성공 우선 흐름

**Files:**
- Create: `src/2026-07-17-Index.html`
- Modify: `src/2026-07-17-Code.gs`
- Create: `tests/2026-07-17-ui.test.cjs`

**Interfaces:**
- Consumes: `getAppData`, `createTransaction`, `updateTransaction`, `deleteTransaction`
- Produces: `renderHome()`, `renderForm()`, `renderHistory()`, `submitTransaction()`

- [ ] **Step 1: UI 구조와 성공 후 갱신 실패 테스트 작성**

```js
// tests/2026-07-17-ui.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const html = fs.readFileSync('src/2026-07-17-Index.html', 'utf8');
test('핵심 3화면과 하단 메뉴가 있다', () => {
  for (const id of ['screen-home','screen-form','screen-history','bottom-nav']) assert.match(html, new RegExp(`id="${id}"`));
});
test('서버 성공 콜백에서만 앱 상태를 교체한다', () => {
  assert.match(html, /withSuccessHandler\(applyServerState\)/);
  assert.match(html, /withFailureHandler\(showError\)/);
});
```

- [ ] **Step 2: 실패 확인**

Run: `node --test tests/2026-07-17-ui.test.cjs`

Expected: FAIL with `ENOENT` for `src/2026-07-17-Index.html`.

- [ ] **Step 3: HTML 앱의 최소 완성 구조 구현**

```html
<!doctype html><html lang="ko"><head><base target="_top"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
:root{--sky:#b9e7ff;--mint:#dff8ec;--peach:#ffe5dc;--ink:#263238;--paper:#fffaf6}*{box-sizing:border-box}body{margin:0;background:#eef9ff;color:var(--ink);font-family:system-ui,sans-serif}.app{max-width:720px;min-height:100vh;margin:auto;background:var(--paper);padding:18px 18px 92px}.screen{display:none}.screen.active{display:block}.hero,.card{background:white;border:2px solid var(--sky);border-radius:22px;padding:18px;box-shadow:0 6px 0 #dbeef6}.characters{width:100%;max-height:260px;object-fit:contain;image-rendering:pixelated}.balance{text-align:center;font-size:clamp(34px,9vw,56px);font-weight:900}.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.button{border:0;border-radius:16px;padding:15px;font-weight:800;transition:transform .12s}.button:active{transform:scale(.96)}input,select,textarea{width:100%;font:inherit;padding:14px;border:2px solid #dbe7ec;border-radius:14px}.bottom{position:fixed;left:50%;bottom:0;transform:translateX(-50%);width:min(720px,100%);display:grid;grid-template-columns:repeat(3,1fr);background:white;border-top:1px solid #dbe7ec}.bottom button{padding:16px;border:0;background:white}.error{color:#c94f45}.income{color:#238b68}.expense{color:#d65a48}
</style></head><body><main class="app">
<section id="screen-home" class="screen active"><h1>우리 가족 용돈 마을</h1><div class="hero"><img class="characters" alt="아빠, 엄마, 시우 픽셀 캐릭터" src="CHARACTER_DATA_URI"><p>시우의 지갑</p><div id="balance" class="balance">₩0</div></div><div class="grid"><div class="card">이번 달 받은 돈<br><b id="monthly-income">₩0</b></div><div class="card">이번 달 쓴 돈<br><b id="monthly-expense">₩0</b></div></div></section>
<section id="screen-form" class="screen"><h1>새 기록</h1><form id="transaction-form"><select id="type"><option value="Income">용돈 받기</option><option value="Expense">지출하기</option></select><input id="date" type="date" required><input id="amount" type="number" min="1" step="1" inputmode="numeric" placeholder="금액" required><select id="category"><option>간식</option><option>장난감</option><option>문구</option><option>게임</option><option>저축</option><option>기타</option></select><select id="from"><option>아빠</option><option>엄마</option><option>기타</option></select><input id="description" maxlength="60" placeholder="내용" required><textarea id="memo" maxlength="200" placeholder="메모(선택)"></textarea><p id="form-error" class="error"></p><button id="save" class="button" type="submit">저장</button></form></section>
<section id="screen-history" class="screen"><h1>용돈 내역</h1><div class="grid"><select id="period"><option value="month">이번 달</option><option value="week">이번 주</option><option value="all">전체</option></select><select id="kind"><option value="all">전체 종류</option><option value="Income">수입</option><option value="Expense">지출</option></select></div><input id="search" placeholder="내용 검색"><div id="history-list"></div></section>
</main><nav id="bottom-nav" class="bottom"><button data-screen="home">홈</button><button data-screen="form">등록</button><button data-screen="history">내역</button></nav>
<script>
const state={summary:{balance:0,monthlyIncome:0,monthlyExpense:0},transactions:[],editingId:null,busy:false};
const won=n=>new Intl.NumberFormat('ko-KR',{style:'currency',currency:'KRW',maximumFractionDigits:0}).format(n);
function applyServerState(data){state.summary=data.summary;state.transactions=data.transactions;state.busy=false;document.querySelector('#save').disabled=false;renderHome();renderHistory();showScreen('home');}
function showError(error){state.busy=false;document.querySelector('#save').disabled=false;document.querySelector('#form-error').textContent=error.message||'저장하지 못했어요. 다시 시도해 주세요.';}
function submitTransaction(event){event.preventDefault();if(state.busy)return;state.busy=true;document.querySelector('#save').disabled=true;const value={date:date.value,type:type.value,amount:Number(amount.value),category:category.value,description:description.value,memo:memo.value,from:from.value};const runner=google.script.run.withSuccessHandler(applyServerState).withFailureHandler(showError);state.editingId?runner.updateTransaction(state.editingId,value):runner.createTransaction(value);}
function renderHome(){balance.textContent=won(state.summary.balance);document.querySelector('#monthly-income').textContent=won(state.summary.monthlyIncome);document.querySelector('#monthly-expense').textContent=won(state.summary.monthlyExpense);}
function renderHistory(){const q=search.value.trim().toLowerCase();const rows=state.transactions.filter(x=>(kind.value==='all'||x.type===kind.value)&&x.description.toLowerCase().includes(q));document.querySelector('#history-list').innerHTML=rows.map(x=>`<button class="card" data-id="${x.id}">${x.date} ${x.description} <b class="${x.type==='Income'?'income':'expense'}">${x.type==='Income'?'+':'-'}${won(x.amount)}</b></button>`).join('')||'<p>아직 기록이 없어요.</p>';}
function showScreen(name){document.querySelectorAll('.screen').forEach(x=>x.classList.toggle('active',x.id===`screen-${name}`));}
document.querySelector('#transaction-form').addEventListener('submit',submitTransaction);document.querySelector('#bottom-nav').addEventListener('click',e=>e.target.dataset.screen&&showScreen(e.target.dataset.screen));document.querySelectorAll('#period,#kind,#search').forEach(x=>x.addEventListener('input',renderHistory));google.script.run.withSuccessHandler(applyServerState).withFailureHandler(showError).getAppData();
</script></body></html>
```

- [ ] **Step 4: `doGet()`과 캐릭터 데이터 삽입 구현**

```js
function doGet() {
  const template = HtmlService.createTemplateFromFile('2026-07-17-Index');
  template.characterDataUri = getCharacterDataUri_();
  return template.evaluate().setTitle('임시우 용돈관리').addMetaTag('viewport','width=device-width, initial-scale=1');
}
function getCharacterDataUri_() { return PropertiesService.getScriptProperties().getProperty('CHARACTER_DATA_URI') || ''; }
```

HTML의 `CHARACTER_DATA_URI`를 `<?= characterDataUri ?>`로 교체한다.

- [ ] **Step 5: UI 테스트 통과 확인과 커밋**

Run: `npm test`

Expected: 모든 서버 및 UI 테스트 PASS.

```powershell
git add src/2026-07-17-Code.gs src/2026-07-17-Index.html tests/2026-07-17-ui.test.cjs
git commit -m "feat: add family pocket money interface"
```

### Task 5: 수정·삭제, 필터, 오류 상태 완성

**Files:**
- Modify: `src/2026-07-17-Index.html`
- Modify: `tests/2026-07-17-ui.test.cjs`

**Interfaces:**
- Consumes: 거래 `id`, `updateTransaction`, `deleteTransaction`
- Produces: `openEditor(id)`, `removeTransaction()`, `filteredTransactions()`

- [ ] **Step 1: 수정·삭제와 기간 필터 실패 테스트 추가**

```js
test('수정과 삭제 서버 호출 및 기간 필터가 연결된다', () => {
  assert.match(html, /function openEditor\(id\)/);
  assert.match(html, /runner\.updateTransaction/);
  assert.match(html, /deleteTransaction\(state\.editingId\)/);
  assert.match(html, /function isInSelectedPeriod\(transaction\)/);
});
```

- [ ] **Step 2: 실패 확인**

Run: `node --test tests/2026-07-17-ui.test.cjs`

Expected: FAIL because `openEditor` and period filtering are absent.

- [ ] **Step 3: 편집 모달과 기간 필터 구현**

```js
function isInSelectedPeriod(x){const today=new Date();const date=new Date(`${x.date}T00:00:00`);if(period.value==='all')return true;if(period.value==='week')return (today-date)/86400000>=0&&(today-date)/86400000<7;return date.getFullYear()===today.getFullYear()&&date.getMonth()===today.getMonth();}
function filteredTransactions(){const q=search.value.trim().toLowerCase();return state.transactions.filter(x=>isInSelectedPeriod(x)&&(kind.value==='all'||x.type===kind.value)&&x.description.toLowerCase().includes(q));}
function openEditor(id){const x=state.transactions.find(row=>row.id===id);if(!x)return;state.editingId=id;date.value=x.date;type.value=x.type;amount.value=x.amount;category.value=x.category;description.value=x.description;memo.value=x.memo;from.value=x.from||'아빠';showScreen('form');}
function removeTransaction(){if(!state.editingId||!confirm('이 기록을 삭제할까요?'))return;state.busy=true;google.script.run.withSuccessHandler(applyServerState).withFailureHandler(showError).deleteTransaction(state.editingId);}
```

`renderHistory()`는 `filteredTransactions()`를 사용하고 각 거래 버튼 클릭 시 `openEditor(id)`를 호출한다. 등록 폼에는 편집 중에만 보이는 `삭제` 버튼을 추가하여 `removeTransaction()`에 연결한다.

- [ ] **Step 4: 전체 테스트와 브라우저 정적 확인**

Run: `npm test`

Expected: 모든 테스트 PASS. 로컬 정적 프리뷰에서 360px와 720px 너비에 가로 스크롤이 없어야 한다.

- [ ] **Step 5: 커밋**

```powershell
git add src/2026-07-17-Index.html tests/2026-07-17-ui.test.cjs
git commit -m "feat: add transaction editing and filters"
```

### Task 6: 배포 문서와 실제 웹앱 검증

**Files:**
- Create: `.clasp.json`
- Create: `docs/2026-07-17-deployment-guide.md`
- Modify: `package.json`

**Interfaces:**
- Consumes: Google Spreadsheet ID, Apps Script 프로젝트 ID, 캐릭터 Data URI
- Produces: 가족이 사용할 배포 URL과 재배포 절차

- [ ] **Step 1: 배포 명령과 문서 검증 체크리스트 작성**

```json
// package.json scripts 추가
{"scripts":{"test":"node --test tests/*.test.cjs","push":"clasp push","open":"clasp open","deploy":"clasp deploy --description 2026-07-17-pocket-money-manager"}}
```

```markdown
# 2026-07-17 임시우 용돈관리 배포 안내

1. Google Spreadsheet를 만들고 URL에서 Spreadsheet ID를 복사한다.
2. Apps Script 프로젝트 설정에서 시간대를 `Asia/Seoul`로 확인한다.
3. Script Properties에 `SPREADSHEET_ID`와 생성된 `CHARACTER_DATA_URI`를 저장한다.
4. `npm test`, `npm run push` 순서로 실행한다.
5. 웹 앱을 실행 사용자 `나`, 액세스 사용자 `모든 사용자`로 새 배포한다.
6. 배포 URL에서 수입 10,000원과 지출 2,500원을 등록한다.
7. 잔액이 7,500원 증가했는지 확인하고 두 항목을 수정한 뒤 삭제한다.
8. 잔액이 검증 시작 전 값으로 돌아왔는지 확인한다.
9. `Transactions` 시트의 10개 헤더와 생성·수정 시각을 확인한다.
10. 이후 `Code.gs`나 HTML을 변경하면 `clasp push`만으로 끝내지 말고 반드시 새 버전으로 웹 앱을 재배포한다.
```

- [ ] **Step 2: 전체 회귀 테스트 실행**

Run: `npm test`

Expected: 모든 테스트 PASS, 실패 0개.

- [ ] **Step 3: Apps Script 업로드**

Run: `npm run push`

Expected: `Pushed 3 files.` 또는 현재 소스 파일 수와 일치하는 성공 메시지.

- [ ] **Step 4: 배포본에서 실제 CRUD 왕복 검증**

배포 URL에서 수입 추가 → 지출 추가 → 두 거래 수정 → 두 거래 삭제를 실행한다. 각 성공 직후 홈 요약과 내역이 새로고침 없이 바뀌고, 마지막 잔액이 시작 잔액과 같아야 한다. 실패 시 브라우저 오류 메시지와 Apps Script 실행 로그를 함께 확인한다.

- [ ] **Step 5: 최종 커밋**

```powershell
git add .clasp.json package.json docs/2026-07-17-deployment-guide.md
git commit -m "docs: add Apps Script deployment guide"
```

## 최종 검증 게이트

- `npm test` 전체 통과
- Spreadsheet 실제 CRUD 왕복 통과
- 배포된 웹앱을 모바일 너비와 PC에서 확인
- 저장 실패 시 입력값 유지 확인
- 빠른 연속 클릭으로 중복 행이 생기지 않는지 확인
- 캐릭터 조건과 투명 배경 확인
- 새 배포 URL을 가족에게 전달하기 전에 접근 범위가 `모든 사용자`인지 확인
