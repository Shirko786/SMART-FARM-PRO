'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createJournal, trialBalance, animalLedger, reverseJournal } = require('./ledger-core');

test('creates balanced multi-currency journal with base-currency snapshot', () => {
  const journal = createJournal({ id: 'J1', baseCurrency: 'USD', exchangeRateSnapshot: { AFN: 0.014 },
    lines: [
      { accountId: 'feed-expense', currency: 'AFN', debit: 7000, baseDebit: 98, animalId: 'GOAT-1' },
      { accountId: 'cash', currency: 'AFN', credit: 7000, baseCredit: 98 }
    ] });
  assert.equal(journal.lines.length, 2);
  assert.equal(trialBalance([journal], 'USD').reduce((s, x) => s + x.balance, 0), 0);
  assert.equal(animalLedger([journal], 'GOAT-1', 'USD').totalDebit, 98);
});

test('rejects unbalanced journals', () => {
  assert.throws(() => createJournal({ baseCurrency: 'USD', lines: [
    { accountId: 'cash', currency: 'USD', debit: 10, baseDebit: 10 },
    { accountId: 'income', currency: 'USD', credit: 9, baseCredit: 9 }
  ] }), /not balanced/);
});

test('reversal exactly offsets original journal', () => {
  const original = createJournal({ id: 'J2', baseCurrency: 'USD', lines: [
    { accountId: 'animal-asset', currency: 'USD', debit: 150, baseDebit: 150, animalId: 'COW-2' },
    { accountId: 'cash', currency: 'USD', credit: 150, baseCredit: 150 }
  ] });
  const reversal = reverseJournal(original, 'J2-R');
  const balance = trialBalance([original, reversal], 'USD');
  assert.ok(balance.every((row) => row.balance === 0));
  assert.equal(animalLedger([original, reversal], 'COW-2', 'USD').net, 0);
});
