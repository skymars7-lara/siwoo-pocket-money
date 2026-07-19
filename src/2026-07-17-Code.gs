const TYPES_ = Object.freeze({ INCOME: 'Income', EXPENSE: 'Expense' });
const INCOME_FROM_ = Object.freeze(['아빠', '엄마', '기타']);
const SHEET_NAME_ = 'Transactions';
const SPREADSHEET_ID_ = '1pJBgxD_YpNZC1eu_Sjovi99gB10kQKWxlvhfqCQVOWc';
const HEADERS_ = Object.freeze([
  'ID', 'Date', 'Type', 'Amount', 'Category',
  'Description', 'Memo', 'From', 'CreatedAt', 'UpdatedAt',
]);

function doGet(event) {
  if (event && event.parameter && event.parameter.action) {
    return handleJsonpRequest_(event.parameter);
  }
  return renderWebApp_();
}

function renderWebApp_() {
  return HtmlService.createTemplateFromFile('2026-07-17-Index')
    .evaluate()
    .setTitle('임시우 용돈관리')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
}

function validateCallback_(name) {
  const callback = String(name || '');
  if (!/^[A-Za-z_$][0-9A-Za-z_$]{0,63}$/.test(callback)) {
    throw new Error('올바르지 않은 콜백입니다.');
  }
  return callback;
}

function parseJsonpPayload_(text) {
  const payload = String(text || '{}');
  if (payload.length > 4000) throw new Error('입력 내용이 너무 깁니다.');
  return JSON.parse(payload);
}

function routeJsonpAction_(action, parameters, services) {
  if (action === 'list') return services.list();
  if (action === 'create') return services.create(parseJsonpPayload_(parameters.payload));
  if (action === 'update') return services.update(parameters.id, parseJsonpPayload_(parameters.payload));
  if (action === 'delete') return services.remove(parameters.id);
  throw new Error('지원하지 않는 요청입니다.');
}

function handleJsonpRequest_(parameters) {
  let callback = 'callback';
  try {
    callback = validateCallback_(parameters.callback);
    const data = routeJsonpAction_(parameters.action, parameters, {
      list: getAppData,
      create: createTransaction,
      update: updateTransaction,
      remove: deleteTransaction,
    });
    return jsonpOutput_(callback, { ok: true, data });
  } catch (error) {
    const safeCallback = /^[A-Za-z_$][0-9A-Za-z_$]{0,63}$/.test(String(parameters.callback || ''))
      ? String(parameters.callback)
      : callback;
    return jsonpOutput_(safeCallback, { ok: false, error: error.message || '요청을 처리하지 못했습니다.' });
  }
}

function jsonpOutput_(callback, body) {
  return ContentService.createTextOutput(`${callback}(${JSON.stringify(body)});`)
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function include_(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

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
  return {
    date: input.date,
    type: input.type,
    amount,
    category: input.type === TYPES_.INCOME ? '용돈' : '지출',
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

function getSheet_() {
  const configuredId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  const id = configuredId || SPREADSHEET_ID_;
  const spreadsheet = SpreadsheetApp.openById(id);
  const sheet = spreadsheet.getSheetByName(SHEET_NAME_) || spreadsheet.insertSheet(SHEET_NAME_);
  if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS_);
  return sheet;
}

function rowsToTransactions_(rows) {
  return rows.map((row) => ({
    id: String(row[0] || ''),
    date: normalizeSheetDate_(row[1]),
    type: String(row[2] || ''),
    amount: Number(row[3]),
    category: String(row[4] || ''),
    description: String(row[5] || ''),
    memo: String(row[6] || ''),
    from: String(row[7] || ''),
    createdAt: String(row[8] || ''),
    updatedAt: String(row[9] || ''),
  })).filter((transaction) => (
    transaction.id
    && /^\d{4}-\d{2}-\d{2}$/.test(transaction.date)
    && [TYPES_.INCOME, TYPES_.EXPENSE].includes(transaction.type)
    && Number.isFinite(transaction.amount)
  )).sort((a, b) => (
    b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
  ));
}

function readTransactions_() {
  const sheet = getSheet_();
  if (sheet.getLastRow() < 2) return [];
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, HEADERS_.length).getValues();
  return rowsToTransactions_(rows);
}

function normalizeSheetDate_(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return formatDate_(value, 'yyyy-MM-dd');
  }
  const text = String(value || '');
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : '';
}

function buildResponse_() {
  const transactions = readTransactions_();
  return { summary: calculateSummary_(transactions, new Date()), transactions };
}

function getAppData() {
  return buildResponse_();
}

function createTransaction(input) {
  const value = normalizeTransaction_(input);
  return withWriteLock_(() => {
    const now = new Date().toISOString();
    getSheet_().appendRow([
      Utilities.getUuid(), value.date, value.type, value.amount, value.category,
      value.description, value.memo, value.from, now, now,
    ]);
    return buildResponse_();
  });
}

function updateTransaction(id, input) {
  return mutateTransactionById_(id, input, false);
}

function deleteTransaction(id) {
  return mutateTransactionById_(id, null, true);
}

function mutateTransactionById_(id, input, remove) {
  return withWriteLock_(() => {
    const sheet = getSheet_();
    if (sheet.getLastRow() < 2) throw new Error('거래를 찾을 수 없습니다.');
    const ids = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues().flat().map(String);
    const index = ids.indexOf(String(id));
    if (index < 0) throw new Error('거래를 찾을 수 없습니다.');
    const rowNumber = index + 2;
    if (remove) {
      sheet.deleteRow(rowNumber);
    } else {
      const value = normalizeTransaction_(input);
      const previous = sheet.getRange(rowNumber, 1, 1, HEADERS_.length).getValues()[0];
      sheet.getRange(rowNumber, 1, 1, HEADERS_.length).setValues([[
        previous[0], value.date, value.type, value.amount, value.category,
        value.description, value.memo, value.from, previous[8], new Date().toISOString(),
      ]]);
    }
    return buildResponse_();
  });
}

function withWriteLock_(work) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    return work();
  } finally {
    lock.releaseLock();
  }
}
