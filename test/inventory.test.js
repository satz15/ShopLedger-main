var test = require('node:test');
var assert = require('node:assert/strict');
var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

function product(stock, reserved) {
  return { id: 1, sku: 'STP-001', name: 'Rice', hsn: '1006', price: 100, stock: stock, reserved: reserved };
}

function orderItem() {
  // Match the line item shape constructed by routes/orders.js.
  return { id: 1, sku: 'STP-001', name: 'Rice', hsn: '1006', price: 100, qty: 2 };
}

test('CURRENT BEHAVIOUR: inventory.check accepts buying exactly the last sellable unit', function () {
  var p = product(1, 0);
  assert.deepEqual(inventory.check([p], [{ id: p.id, qty: 1 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: inventory.check rejects quantities above sellable stock', function () {
  var p = product(1, 0);
  assert.equal(inventory.check([p], [{ id: p.id, qty: 2 }]).ok, false);
});

test('CURRENT BEHAVIOUR: inventory.check accepts a zero quantity when stock is available', function () {
  var p = product(1, 0);
  assert.deepEqual(inventory.check([p], [{ id: p.id, qty: 0 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: inventory.check accepts the last unreserved unit when stock 4 has 3 reserved', function () {
  var p = product(4, 3);
  assert.equal(inventory.getSellableStock(p), 1);
  assert.equal(inventory.check([p], [{ id: p.id, qty: 1 }]).ok, true);
});

test('CURRENT BEHAVIOUR: cancelling a pending order restores the reserved stock once', function () {
  var p = product(5, 1);
  var order = {
    id: 1001,
    status: 'pending',
    paymentMode: 'cash',
    customerId: null,
    total: 200,
    items: [orderItem()]
  };
  var db = { products: [p], orders: [order] };
  var states = {
    before: { stock: p.stock, reserved: p.reserved }
  };

  inventory.reserve(db.products, order.items);
  states.afterReserve = { stock: p.stock, reserved: p.reserved };
  var cancelled = orders.cancel(db, order.id, 'Test cancellation');
  states.afterCancel = { stock: p.stock, reserved: p.reserved };

  assert.equal(cancelled.ok, true);
  assert.deepEqual(states, {
    before: { stock: 5, reserved: 1 },
    afterReserve: { stock: 3, reserved: 1 },
    afterCancel: { stock: 5, reserved: 1 }
  });

  var cancelledAgain = orders.cancel(db, order.id, 'Repeat cancellation');
  assert.equal(cancelledAgain.ok, false);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 5, reserved: 1 });
});

test('CORRECT BEHAVIOUR: inventory.check allows exactly the remaining sellable stock but never more', function () {
  var p = product(1, 0);
  assert.equal(inventory.check([p], [{ id: p.id, qty: 1 }]).ok, true);
  assert.equal(inventory.check([p], [{ id: p.id, qty: 2 }]).ok, false);

  var reservedProduct = product(4, 3);
  assert.equal(inventory.getSellableStock(reservedProduct), 1);
  assert.equal(inventory.check([reservedProduct], [{ id: reservedProduct.id, qty: 1 }]).ok, true);
});

test('CORRECT BEHAVIOUR: cancelling a pending order restores stock exactly once', function () {
  var p = product(5, 1);
  var order = {
    id: 1001,
    status: 'pending',
    paymentMode: 'cash',
    customerId: null,
    total: 200,
    items: [orderItem()]
  };
  var db = { products: [p], orders: [order] };

  inventory.reserve(db.products, order.items);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 3, reserved: 1 });

  assert.equal(orders.cancel(db, order.id, 'Test cancellation').ok, true);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 5, reserved: 1 });

  assert.equal(orders.cancel(db, order.id, 'Repeat cancellation').ok, false);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 5, reserved: 1 });
});
