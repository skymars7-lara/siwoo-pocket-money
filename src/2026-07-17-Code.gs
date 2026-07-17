const TYPES_ = Object.freeze({ INCOME: 'Income', EXPENSE: 'Expense' });
const EXPENSE_CATEGORIES_ = Object.freeze(['간식', '장난감', '문구', '게임', '저축', '기타']);
const INCOME_FROM_ = Object.freeze(['아빠', '엄마', '기타']);

function normalizeTransaction_(input) {
  const amount = Number(input.amount);
  if (!Number.isInteger(amount) || amount < 1) {
    throw new Error('금액은 1원 이상의 정수여야 합니다.');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(input.date || ''))) {
    throw new Error('날짜를 확인해 주세요.');
  }
  if (![TYPES_.INCOME, TYPES_.EXPENSE].includes(input.type)) {
    throw new Error('거래 종류를 확인해 주세요.');
  }
  const description = String(input.description || '').trim();
  if (!description) throw new Error('내용을 입력해 주세요.');
  if (input.type === TYPES_.INCOME && !INCOME_FROM_.includes(input.from)) {
    throw new Error('준 사람을 선택해 주세요.');
  }
  if (input.type === TYPES_.EXPENSE && !EXPENSE_CATEGORIES_.includes(input.category)) {
    throw new Error('카테고리를 선택해 주세요.');
  }
  return {
    date: input.date,
    type: input.type,
    amount,
    category: input.type === TYPES_.INCOME ? '용돈' : input.category,
    description,
    memo: String(input.memo || '').trim(),
    from: input.type === TYPES_.INCOME ? input.from : '',
  };
}

function calculateSummary_(rows, now) {
  const month = formatDate_(now, 'yyyy-MM');
  return rows.reduce((summary, row) => {
    const amount = Number(row.amount);
    if (row.type === TYPES_.INCOME) summary.balance += amount;
    if (row.type === TYPES_.EXPENSE) summary.balance -= amount;
    if (String(row.date).slice(0, 7) === month && row.type === TYPES_.INCOME) {
      summary.monthlyIncome += amount;
    }
    if (String(row.date).slice(0, 7) === month && row.type === TYPES_.EXPENSE) {
      summary.monthlyExpense += amount;
    }
    return summary;
  }, { balance: 0, monthlyIncome: 0, monthlyExpense: 0 });
}

function formatDate_(date, pattern) {
  if (typeof Utilities !== 'undefined') {
    return Utilities.formatDate(date, 'Asia/Seoul', pattern);
  }
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date).reduce((result, part) => {
    result[part.type] = part.value;
    return result;
  }, {});
  return pattern === 'yyyy-MM' ? `${parts.year}-${parts.month}` : `${parts.year}-${parts.month}-${parts.day}`;
}
