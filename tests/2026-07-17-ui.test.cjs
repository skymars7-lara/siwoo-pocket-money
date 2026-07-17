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

test('수정과 삭제를 거래 ID로 서버에 요청한다', () => {
  assert.match(html, /function openEditor\(id\)/);
  assert.match(html, /runner\.updateTransaction\(state\.editingId/);
  assert.match(html, /deleteTransaction\(state\.editingId\)/);
});

test('기간, 종류, 내용으로 내역을 필터한다', () => {
  assert.match(html, /function isInSelectedPeriod\(transaction\)/);
  assert.match(html, /function filteredTransactions\(\)/);
});

test('삭제 전에 사용자 확인을 요구한다', () => {
  assert.match(html, /confirm\('이 기록을 삭제할까요\?'\)/);
});

test('지출 등록 화면에서 카테고리 입력을 요구하지 않는다', () => {
  assert.doesNotMatch(html, /id="category"/);
  assert.doesNotMatch(html, /id="category-filter"/);
  assert.doesNotMatch(html, /category:el\('category'\)/);
});
