const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(
  path.join(__dirname, '..', 'src', '2026-07-17-Index.html'),
  'utf8',
);

test('홈, 등록, 내역 화면과 하단 메뉴를 제공한다', () => {
  for (const id of ['screen-home', 'screen-form', 'screen-history', 'bottom-nav']) {
    assert.match(html, new RegExp(`id=["']${id}["']`));
  }
});

test('서버 성공 이후에만 상태를 갱신하고 실패를 별도로 처리한다', () => {
  assert.match(html, /withSuccessHandler\(applyServerState\)/);
  assert.match(html, /withFailureHandler\(showError\)/);
  assert.match(html, /function applyServerState\(data\)/);
});

test('가족 캐릭터 Data URI 조각을 포함한다', () => {
  assert.match(html, /include_\('2026-07-17-CharacterAsset'\)/);
});
