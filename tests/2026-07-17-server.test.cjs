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

test('시트 행을 거래 객체로 바꾸고 최신순으로 정렬한다', () => {
  const rows = [
    ['a', '2026-07-01', 'Income', 10000, '용돈', '아빠 용돈', '', '아빠', '2026-07-01T01:00:00.000Z', '2026-07-01T01:00:00.000Z'],
    ['b', '2026-07-02', 'Expense', 2500, '간식', '편의점', '', '', '2026-07-02T01:00:00.000Z', '2026-07-02T01:00:00.000Z'],
    ['c', '잘못된 날짜', 'Expense', 1000, '기타', '손상된 행', '', '', '', ''],
  ];

  const actual = gas.rowsToTransactions_(rows);

  assert.deepEqual(actual.map((transaction) => transaction.id), ['b', 'a']);
  assert.equal(actual[0].amount, 2500);
});

test('Spreadsheet 날짜 객체를 yyyy-MM-dd로 바꿔 합계에 포함한다', () => {
  const rows = [[
    'date-object', new Date('2026-07-17T00:00:00+09:00'), 'Income', 10000,
    '용돈', '테스트 용돈', '', '아빠',
    '2026-07-17T01:00:00.000Z', '2026-07-17T01:00:00.000Z',
  ]];

  const transactions = gas.rowsToTransactions_(rows);
  const summary = gas.calculateSummary_(transactions, new Date('2026-07-17T12:00:00+09:00'));

  assert.equal(transactions[0].date, '2026-07-17');
  assert.equal(summary.balance, 10000);
});

test('카테고리 없는 지출을 지출 고정값으로 저장한다', () => {
  const actual = gas.normalizeTransaction_({
    date: '2026-07-17', type: 'Expense', amount: 2500,
    description: '편의점', memo: '', from: '',
  });

  assert.equal(actual.category, '지출');
});
