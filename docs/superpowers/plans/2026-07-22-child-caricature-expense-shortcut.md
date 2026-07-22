# 아이 캐리커처 및 지출 바로가기 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 사진을 참고한 시우 캐리커처를 홈 화면에 추가하고 클릭 시 지출 입력 화면을 연다.

**Architecture:** 기존 정적 GitHub Pages 앱의 가족 카드 패턴을 확장한다. 이미지 자산은 투명 PNG와 최적화 WebP로 분리하고, 화면 동작은 기존 `resetForm`, `showScreen` 흐름을 재사용한다.

**Tech Stack:** HTML, CSS, JavaScript, Node.js 내장 테스트 러너, OpenAI Image Generation, GitHub Pages

## Global Constraints

- 새 자산과 문서 파일명에는 `2026-07-22`를 사용한다.
- 기존 아빠·엄마 수입 바로가기 동작을 유지한다.
- Apps Script API와 스프레드시트 구조는 변경하지 않는다.
- 아이 이미지는 투명 배경의 16비트 SD 캐릭터로 제작한다.

---

### Task 1: 아이 지출 바로가기 회귀 테스트

**Files:**
- Modify: `tests/2026-07-19-static-site.test.cjs`
- Test: `tests/2026-07-19-static-site.test.cjs`

**Interfaces:**
- Consumes: `index.html`의 `data-new-type` 패턴과 `2026-07-19-app.js`의 `resetForm(type)`
- Produces: `data-child-expense` 버튼 계약

- [ ] **Step 1: 실패 테스트 작성**

```js
test('시우 캐리커처가 지출 등록 바로가기다', () => {
  assert.match(html, /2026-07-22-child-caricature\.webp/);
  assert.match(html, /data-child-expense/);
  assert.match(app, /resetForm\('Expense'\)/);
  assert.match(app, /querySelector\('\[data-child-expense\]'\)/);
});
```

- [ ] **Step 2: 테스트가 기능 부재로 실패하는지 확인**

Run: `node --test tests/2026-07-19-static-site.test.cjs`

Expected: 아이 자산 또는 `data-child-expense`를 찾지 못해 FAIL

### Task 2: 아이 캐리커처 자산 제작

**Files:**
- Create: `site/assets/2026-07-22-child-caricature.png`
- Create: `site/assets/2026-07-22-child-caricature.webp`

**Interfaces:**
- Consumes: 사용자 사진 `C:/Users/user/Desktop/KakaoTalk_20260722_151951124.jpg`
- Produces: 투명 배경 캐릭터 PNG와 홈 화면용 WebP

- [ ] **Step 1: 사진을 참고 이미지로 불러와 특징 확인**
- [ ] **Step 2: 밝은 민트 후드티, 베이지 바지, 작은 지갑을 든 정면 전신 16비트 SD 캐릭터 생성**
- [ ] **Step 3: 평면 크로마키 배경을 제거해 알파 채널 PNG 생성**
- [ ] **Step 4: WebP로 최적화하고 투명도와 외곽선을 육안 검증**

### Task 3: 홈 화면과 클릭 동작 구현

**Files:**
- Modify: `site/index.html`
- Modify: `site/2026-07-19-app.js`
- Modify: `site/2026-07-19-styles.css`

**Interfaces:**
- Consumes: `data-child-expense`, `resetForm('Expense')`, `showScreen('form')`
- Produces: 시우 클릭 시 지출 폼 이동 및 `#amount` 포커스

- [ ] **Step 1: 홈 화면에 시우 버튼 추가**

```html
<button class="parent-button child-button" type="button" data-child-expense aria-label="시우 지출하기">
  <img src="assets/2026-07-22-child-caricature.webp" alt="시우 픽셀 캐리커처">
  <strong>시우</strong><small>지출하기</small>
</button>
```

- [ ] **Step 2: 클릭 이벤트 구현**

```js
document.querySelector('[data-child-expense]').addEventListener('click', () => {
  resetForm('Expense');
  showScreen('form');
  el('amount').focus();
});
```

- [ ] **Step 3: 모바일 3열과 좁은 화면 레이아웃 조정**

```css
.family-actions { grid-template-columns: repeat(3, minmax(0, 1fr)); }
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `pnpm test`

Expected: 신규 테스트 포함 전체 PASS

### Task 4: 게시 및 실서비스 검증

**Files:**
- Deploy: `site/` subtree to `gh-pages`

**Interfaces:**
- Consumes: 검증 완료된 정적 사이트
- Produces: `https://skymars7-lara.github.io/siwoo-pocket-money/`

- [ ] **Step 1: 변경 파일만 의도적으로 커밋하고 원격 `main`에 푸시**
- [ ] **Step 2: `site/` 서브트리를 `gh-pages`에 배포**
- [ ] **Step 3: GitHub Pages 빌드가 `built`인지 확인**
- [ ] **Step 4: 공개 HTML과 `assets/2026-07-22-child-caricature.webp`가 HTTP 200인지 확인**
- [ ] **Step 5: 브라우저에서 시우 클릭 후 지출 화면·금액 포커스·부모 바로가기를 확인**

