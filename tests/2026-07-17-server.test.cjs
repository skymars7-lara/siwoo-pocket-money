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

  const actual = gas.calculateSummary_(rows, new Date('2026-07-17T00:00:00+09:00'));

  assert.deepEqual(JSON.parse(JSON.stringify(actual)), {
    balance: 12500,
    monthlyIncome: 10000,
    monthlyExpense: 2500,
  });
});

test('0원 거래를 거부한다', () => {
  assert.throws(() => gas.normalizeTransaction_({
    date: '2026-07-17',
    type: 'Expense',
    amount: 0,
    category: '간식',
    description: '편의점',
    memo: '',
    from: '',
  }), /금액/);
});

test('수입에서 준 사람을 필수로 요구한다', () => {
  assert.throws(() => gas.normalizeTransaction_({
    date: '2026-07-17',
    type: 'Income',
    amount: 1000,
    category: '용돈',
    description: '용돈',
    memo: '',
    from: '',
  }), /준 사람/);
});
