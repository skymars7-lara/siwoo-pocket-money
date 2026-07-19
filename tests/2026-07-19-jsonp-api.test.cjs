const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGasFunctions } = require('./2026-07-17-test-helper.cjs');

const gas = loadGasFunctions();

test('안전한 JSONP 콜백 이름만 허용한다', () => {
  assert.equal(gas.validateCallback_('request_123'), 'request_123');
  assert.throws(() => gas.validateCallback_('alert(1)'), /콜백/);
  assert.throws(() => gas.validateCallback_('window.callback'), /콜백/);
});

test('list action을 조회 서비스로 전달한다', () => {
  const expected = { summary: { balance: 10000 }, transactions: [] };
  const actual = gas.routeJsonpAction_('list', {}, { list: () => expected });
  assert.deepEqual(JSON.parse(JSON.stringify(actual)), expected);
});

test('create action의 payload를 파싱해 생성 서비스로 전달한다', () => {
  const payload = { date: '2026-07-19', type: 'Expense', amount: 2500, description: '간식', memo: '' };
  const actual = gas.routeJsonpAction_('create', { payload: JSON.stringify(payload) }, {
    create: (value) => value,
  });
  assert.deepEqual(JSON.parse(JSON.stringify(actual)), payload);
});

test('지원하지 않는 action을 거부한다', () => {
  assert.throws(() => gas.routeJsonpAction_('unknown', {}, {}), /지원하지 않는 요청/);
});
