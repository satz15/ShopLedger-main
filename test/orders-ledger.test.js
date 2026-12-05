var test = require('node:test');
var assert = require('node:assert/strict');
var orders = require('../lib/orders');
var dates = require('../lib/dates');
var ledger = require('../lib/ledger');

function order(id, date) {
  return { id: id, date: date, status: 'completed', customer: 'Meera Joshi' };
}

function settlementDb() {
  return {
    nextSettlementId: 501,
    customers: [{
      id: 1,
      name: 'Meera Joshi',
      openingBalance: 450,
      totalBilled: 1982.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    settlements: []
  };
}

var mixedDateDb = {
  orders: [
    order(1008, '15/03/2022'),
    order(1004, '30/01/2022'),
    order(1001, '28/12/2021')
  ]
};

test('CURRENT BEHAVIOUR: order history defaults to newest-first calendar-date sorting', function () {
  assert.deepEqual(orders.list(mixedDateDb).map(function (entry) { return entry.id; }), [1008, 1004, 1001]);
});

test('CURRENT BEHAVIOUR: from date-picker filter includes dates on and after its date', function () {
  assert.deepEqual(orders.list(mixedDateDb, { from: '2022-01-30' }).map(function (entry) { return entry.id; }), [1008, 1004]);
});

test('CURRENT BEHAVIOUR: to date-picker filter includes dates on and before its date', function () {
  assert.deepEqual(orders.list(mixedDateDb, { to: '2022-01-30' }).map(function (entry) { return entry.id; }), [1004, 1001]);
});

test('CURRENT BEHAVIOUR: normalizeDateKey converts YYYY-MM-DD but leaves DD/MM/YYYY unchanged', function () {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '15/03/2022');
  assert.equal(dates.normalizeDateKey('15/03/2022'), '15/03/2022');
});

test('CURRENT BEHAVIOUR: numeric settlement reduces Meera balance by 500', function () {
  var db = settlementDb();
  var result = ledger.recordSettlement(db, 1, 500, 'upi', 'Payment');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: string settlement amount is converted to a number', function () {
  var db = settlementDb();
  var result = ledger.recordSettlement(db, 1, '500', 'upi', 'Payment');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: zero settlement is rejected', function () {
  var db = settlementDb();
  var result = ledger.recordSettlement(db, 1, 0, 'upi', 'Payment');

  assert.equal(result.ok, false);
  assert.equal(result.customer, undefined);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});

test('CURRENT BEHAVIOUR: negative settlement is rejected', function () {
  var db = settlementDb();
  var result = ledger.recordSettlement(db, 1, -500, 'upi', 'Payment');

  assert.equal(result.ok, false);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});

test('CURRENT BEHAVIOUR: non-numeric string settlement is rejected without changing the ledger', function () {
  var db = settlementDb();
  var result = ledger.recordSettlement(db, 1, 'not-a-number', 'upi', 'Payment');

  assert.equal(result.ok, false);
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});

test('CORRECT BEHAVIOUR: orders are sorted newest first by calendar date', function () {
  assert.deepEqual(orders.list(mixedDateDb).map(function (entry) { return entry.id; }), [1008, 1004, 1001]);
});

test('CORRECT BEHAVIOUR: from date-picker filter includes dates on and after its date', function () {
  assert.deepEqual(orders.list(mixedDateDb, { from: '2022-01-30' }).map(function (entry) { return entry.id; }), [1008, 1004]);
});

test('CORRECT BEHAVIOUR: to date-picker filter includes dates on and before its date', function () {
  assert.deepEqual(orders.list(mixedDateDb, { to: '2022-01-30' }).map(function (entry) { return entry.id; }), [1004, 1001]);
});

test('CORRECT BEHAVIOUR: string settlement amount is treated as a number', function () {
  var db = settlementDb();
  var result = ledger.recordSettlement(db, 1, '500', 'upi', 'Payment');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CORRECT BEHAVIOUR: zero, negative, and non-numeric settlements are rejected without changing the ledger', function () {
  [0, -500, 'not-a-number'].forEach(function (amount) {
    var db = settlementDb();
    var result = ledger.recordSettlement(db, 1, amount, 'upi', 'Payment');

    assert.equal(result.ok, false);
    assert.equal(db.customers[0].totalSettled, 1200);
    assert.equal(db.customers[0].balance, 1232.01);
    assert.equal(db.settlements.length, 0);
  });
});
