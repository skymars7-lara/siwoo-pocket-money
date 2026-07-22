const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const html = fs.readFileSync('site/index.html', 'utf8');
const api = fs.readFileSync('site/2026-07-19-api.js', 'utf8');
const app = fs.readFileSync('site/2026-07-19-app.js', 'utf8');
const css = fs.readFileSync('site/2026-07-19-styles.css', 'utf8');

test('GitHub Pages 핵심 3화면과 외부 자산을 제공한다', () => {
  for (const id of ['screen-home', 'screen-form', 'screen-history', 'bottom-nav']) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  assert.match(html, /2026-07-19-styles\.css/);
  assert.match(html, /2026-07-19-api\.js/);
  assert.match(html, /2026-07-19-app\.js/);
});

test('Apps Script 템플릿과 google.script.run을 사용하지 않는다', () => {
  assert.doesNotMatch(html + api + app, /<\?!=|google\.script\.run/);
});

test('JSONP 요청을 성공과 제한시간에 모두 정리한다', () => {
  assert.match(api, /script\.remove\(\)/);
  assert.match(api, /delete window\[callbackName\]/);
  assert.match(api, /setTimeout/);
  assert.match(api, /15000/);
});

test('서버 성공 응답 뒤에만 앱 상태를 교체한다', () => {
  assert.match(app, /await SiwooApi\.(create|update)/);
  assert.match(app, /applyServerState\(data\)/);
});

test('지출 입력에서 카테고리를 요구하지 않는다', () => {
  assert.doesNotMatch(html + app, /id="category"|category-filter/);
});

test('아빠와 엄마 캐리커처가 수입 등록 바로가기다', () => {
  assert.match(html, /2026-07-19-dad-caricature\.webp/);
  assert.match(html, /2026-07-19-mom-caricature\.webp/);
  assert.match(html, /data-income-from="아빠"/);
  assert.match(html, /data-income-from="엄마"/);
  assert.match(app, /button\.dataset\.incomeFrom/);
  assert.match(app, /el\('from'\)\.value=button\.dataset\.incomeFrom/);
});

test('시우 캐리커처가 지출 등록 바로가기다', () => {
  assert.equal(fs.existsSync('site/assets/2026-07-22-child-caricature.webp'), true);
  assert.match(html, /2026-07-22-child-caricature\.webp/);
  assert.match(html, /data-child-expense/);
  assert.match(app, /querySelector\('\[data-child-expense\]'\)/);
  assert.match(app, /resetForm\('Expense'\)/);
  assert.match(css, /\.child-button img\{transform:scale\(1\.3\)/);
});

test('가족 이름만 표시하고 캐릭터 발끝을 맞춘다', () => {
  for (const name of ['승열', '혜경', '시우']) {
    assert.match(html, new RegExp(`<strong>${name}</strong>`));
  }
  assert.doesNotMatch(html, /<small>용돈 주기<\/small>|<small>지출하기<\/small>/);
  for (const className of ['dad-character', 'mom-character', 'child-character']) {
    assert.match(html, new RegExp(`class="${className}"`));
  }
  assert.match(css, /align-items:end/);
  assert.match(css, /object-position:center bottom/);
});
