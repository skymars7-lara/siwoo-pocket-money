# 가족 캐릭터 배치 개선 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 가족 캐릭터를 크게 표시하고 `승열 · 혜경 · 시우` 이름만 남기며 발끝과 시각적 키를 맞춘다.

**Architecture:** 기존 HTML 버튼 구조와 클릭 이벤트는 유지하고 표시 문구와 캐릭터별 CSS 클래스만 조정한다. 동일한 이미지 무대 안에서 각 캐릭터의 확대율과 아래쪽 기준점을 개별 보정한다.

**Tech Stack:** HTML, CSS, JavaScript, Node.js 내장 테스트 러너, Playwright/Edge, GitHub Pages

## Global Constraints

- 이름은 `승열`, `혜경`, `시우`만 표시한다.
- 역할 문구는 시각적으로 모두 제거한다.
- 승열·혜경의 수입 바로가기와 시우의 지출 바로가기는 유지한다.
- 혜경과 시우는 같은 시각적 키로, 승열은 조금 크게 표시한다.
- 세 캐릭터의 발끝은 동일한 기준선에 맞춘다.

---

### Task 1: 표시 문구와 캐릭터 클래스 테스트

**Files:**
- Modify: `tests/2026-07-19-static-site.test.cjs`
- Test: `tests/2026-07-19-static-site.test.cjs`

**Interfaces:**
- Consumes: `site/index.html`, `site/2026-07-19-styles.css`
- Produces: `dad-character`, `mom-character`, `child-character` CSS 클래스 계약

- [ ] **Step 1: 실패 테스트 작성**

```js
test('가족 이름만 표시하고 캐릭터 발끝을 맞춘다', () => {
  for (const name of ['승열', '혜경', '시우']) assert.match(html, new RegExp(`<strong>${name}</strong>`));
  assert.doesNotMatch(html, /<small>용돈 주기<\/small>|<small>지출하기<\/small>/);
  for (const className of ['dad-character', 'mom-character', 'child-character']) {
    assert.match(html, new RegExp(`class="${className}"`));
  }
  assert.match(css, /align-items:end/);
  assert.match(css, /object-position:center bottom/);
});
```

- [ ] **Step 2: 기능 부재로 실패하는지 확인**

Run: `node --test tests/2026-07-19-static-site.test.cjs`

Expected: `승열` 또는 캐릭터별 클래스가 없어 FAIL

### Task 2: 이름과 캐릭터 무대 구현

**Files:**
- Modify: `site/index.html`
- Modify: `site/2026-07-19-styles.css`

**Interfaces:**
- Consumes: 기존 캐릭터 WebP 세 개
- Produces: 동일 발끝 기준의 세 캐릭터 카드

- [ ] **Step 1: 이름과 이미지 클래스 변경**

```html
<img class="dad-character" src="assets/2026-07-19-dad-caricature.webp" alt="승열 픽셀 캐리커처"><strong>승열</strong>
<img class="mom-character" src="assets/2026-07-19-mom-caricature.webp" alt="혜경 픽셀 캐리커처"><strong>혜경</strong>
<img class="child-character" src="assets/2026-07-22-child-caricature.webp" alt="시우 픽셀 캐리커처"><strong>시우</strong>
```

- [ ] **Step 2: 고정 무대와 개별 확대율 적용**

```css
.parent-button{grid-template-rows:180px auto;align-content:end}
.parent-button img{height:180px;object-position:center bottom;transform-origin:center bottom}
.dad-character{transform:scale(1.18)}
.mom-character{transform:scale(1.12)}
.child-character{transform:scale(1.46)}
```

- [ ] **Step 3: 전체 테스트 통과 확인**

Run: `pnpm test`

Expected: 전체 PASS

### Task 3: 모바일 검증과 배포

**Files:**
- Deploy: `site/` subtree to `gh-pages`

**Interfaces:**
- Consumes: 검증된 정적 사이트
- Produces: 업데이트된 공개 GitHub Pages 앱

- [ ] **Step 1: 390×844 브라우저에서 세 캐릭터의 하단 좌표와 시각적 높이를 측정**
- [ ] **Step 2: 혜경과 시우의 높이 차이가 눈에 띄지 않고 승열이 조금 큰지 화면으로 확인**
- [ ] **Step 3: 승열·혜경·시우 클릭 후 각각 올바른 입력 화면과 금액 포커스를 확인**
- [ ] **Step 4: 변경사항을 커밋하고 GitHub `main`과 `gh-pages`에 푸시**
- [ ] **Step 5: Pages 빌드 `built`, 공개 HTML·CSS HTTP 200을 확인**

