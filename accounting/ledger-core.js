'use strict';

/**
 * SMART FARM PRO accounting core
 * Amounts are integer minor units (e.g. cents, afghanis' pul equivalents).
 * Every journal must balance per transaction currency and in the farm base currency.
 */

const CURRENCY_MINOR_UNITS = Object.freeze({
  USD: 2, EUR: 2, GBP: 2, AFN: 2, PKR: 2, INR: 2, TRY: 2, THB: 2,
  JPY: 0, KRW: 0
});

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function currencyCode(value) {
  const code = String(value || '').toUpperCase();
  assert(Object.prototype.hasOwnProperty.call(CURRENCY_MINOR_UNITS, code),
    'Unsupported currency: ' + code);
  return code;
}

function toMinorUnits(amount, currency) {
  const code = currencyCode(currency);
  const digits = CURRENCY_MINOR_UNITS[code];
  const value = Number(amount);
  assert(Number.isFinite(value) && value >= 0, 'Amount must be a finite non-negative number');
  return Math.round(value * Math.pow(10, digits));
}

function fromMinorUnits(value, currency) {
  const code = currencyCode(currency);
  return Number(value) / Math.pow(10, CURRENCY_MINOR_UNITS[code]);
}

function createJournal(input) {
  assert(input && typeof input === 'object', 'Journal input is required');
  const baseCurrency = currencyCode(input.baseCurrency);
  const lines = (input.lines || []).map((line) => {
    const currency = currencyCode(line.currency || baseCurrency);
    const debitMinor = toMinorUnits(line.debit || 0, currency);
    const creditMinor = toMinorUnits(line.credit || 0, currency);
    const baseDebitMinor = toMinorUnits(line.baseDebit || 0, baseCurrency);
    const baseCreditMinor = toMinorUnits(line.baseCredit || 0, baseCurrency);
    assert(Boolean(line.accountId), 'Every line needs an accountId');
    assert((debitMinor > 0) !== (creditMinor > 0), 'Each line must have either debit or credit, not both');
    assert((baseDebitMinor > 0) !== (baseCreditMinor > 0), 'Each line needs exactly one base debit or credit');
    return Object.freeze({
      accountId: String(line.accountId),
      currency,
      debitMinor,
      creditMinor,
      baseDebitMinor,
      baseCreditMinor,
      animalId: line.animalId ? String(line.animalId) : null,
      description: String(line.description || '')
    });
  });

  assert(lines.length >= 2, 'A journal needs at least two lines');
  const currencyTotals = new Map();
  for (const line of lines) {
    const total = currencyTotals.get(line.currency) || { debit: 0, credit: 0 };
    total.debit += line.debitMinor;
    total.credit += line.creditMinor;
    currencyTotals.set(line.currency, total);
  }
  for (const [currency, total] of currencyTotals) {
    assert(total.debit === total.credit, 'Journal is not balanced in ' + currency);
  }
  const baseDebits = lines.reduce((sum, line) => sum + line.baseDebitMinor, 0);
  const baseCredits = lines.reduce((sum, line) => sum + line.baseCreditMinor, 0);
  assert(baseDebits === baseCredits, 'Journal is not balanced in base currency ' + baseCurrency);

  return Object.freeze({
    id: String(input.id || ''),
    date: String(input.date || new Date().toISOString()),
    description: String(input.description || ''),
    baseCurrency,
    exchangeRateSnapshot: input.exchangeRateSnapshot || null,
    lines: Object.freeze(lines)
  });
}

function trialBalance(journals, baseCurrency) {
  const base = currencyCode(baseCurrency);
  const accounts = new Map();
  for (const journal of journals || []) {
    for (const line of journal.lines) {
      const row = accounts.get(line.accountId) || { debitMinor: 0, creditMinor: 0 };
      row.debitMinor += line.baseDebitMinor;
      row.creditMinor += line.baseCreditMinor;
      accounts.set(line.accountId, row);
    }
  }
  return Array.from(accounts, ([accountId, row]) => ({
    accountId,
    debit: fromMinorUnits(row.debitMinor, base),
    credit: fromMinorUnits(row.creditMinor, base),
    balance: fromMinorUnits(row.debitMinor - row.creditMinor, base),
    currency: base
  }));
}

function animalLedger(journals, animalId, baseCurrency) {
  const base = currencyCode(baseCurrency);
  let debits = 0;
  let credits = 0;
  const entries = [];
  for (const journal of journals || []) {
    for (const line of journal.lines) {
      if (line.animalId !== String(animalId)) continue;
      debits += line.baseDebitMinor;
      credits += line.baseCreditMinor;
      entries.push({ journalId: journal.id, date: journal.date, accountId: line.accountId,
        debit: fromMinorUnits(line.baseDebitMinor, base),
        credit: fromMinorUnits(line.baseCreditMinor, base), description: line.description });
    }
  }
  return { animalId: String(animalId), currency: base,
    totalDebit: fromMinorUnits(debits, base), totalCredit: fromMinorUnits(credits, base),
    net: fromMinorUnits(debits - credits, base), entries };
}

function reverseJournal(journal, reversalId, date) {
  return createJournal({
    id: reversalId,
    date: date || new Date().toISOString(),
    description: 'Reversal of ' + journal.id,
    baseCurrency: journal.baseCurrency,
    exchangeRateSnapshot: journal.exchangeRateSnapshot,
    lines: journal.lines.map((line) => ({
      accountId: line.accountId,
      currency: line.currency,
      debit: fromMinorUnits(line.creditMinor, line.currency),
      credit: fromMinorUnits(line.debitMinor, line.currency),
      baseDebit: fromMinorUnits(line.baseCreditMinor, journal.baseCurrency),
      baseCredit: fromMinorUnits(line.baseDebitMinor, journal.baseCurrency),
      animalId: line.animalId,
      description: 'Reversal: ' + line.description
    }))
  });
}

module.exports = { CURRENCY_MINOR_UNITS, currencyCode, toMinorUnits, fromMinorUnits,
  createJournal, trialBalance, animalLedger, reverseJournal };
