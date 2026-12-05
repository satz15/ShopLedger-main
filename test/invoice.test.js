var test = require('node:test');
var assert = require('node:assert/strict');
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

function item(id, name, price, qty, hsn, gstRate) {
  return {
    id: id,
    name: name,
    sku: 'SKU-' + id,
    price: price,
    qty: qty,
    hsn: hsn,
    gstRate: gstRate
  };
}

function checkOrder(name, items, coupon, expectedInvoice, expectedCheckout) {
  test(name, function () {
    var order = { items: items, coupon: coupon };
    var actualInvoice = invoice.computeInvoiceFigures(order);
    var checkout = pricing.computeTotals(items, coupon);

    assert.deepEqual({
      subtotal: actualInvoice.subtotal,
      discount: actualInvoice.discount,
      tax: actualInvoice.tax,
      cgst: actualInvoice.cgst,
      sgst: actualInvoice.sgst,
      total: actualInvoice.total,
      rows: actualInvoice.rows.map(function (row) {
        return { gstPercent: row.gstPercent, lineTax: row.lineTax };
      })
    }, expectedInvoice);

    assert.deepEqual({
      subtotal: checkout.subtotal,
      discount: checkout.discount,
      tax: checkout.tax,
      cgst: checkout.cgst,
      sgst: checkout.sgst,
      total: checkout.total
    }, expectedCheckout);
  });
}

checkOrder(
  'CURRENT BEHAVIOUR: order #1001 invoice uses the 5% and 12% HSN slabs',
  [item(2, 'Toor Dal', 165, 1, '0713', null), item(6, 'Ghee', 450, 1, '0405', null)],
  '',
  {
    subtotal: 615, discount: 0, tax: 62.25, cgst: 31.13, sgst: 31.12, total: 677.25,
    rows: [{ gstPercent: 5, lineTax: 8.25 }, { gstPercent: 12, lineTax: 54 }]
  },
  { subtotal: 615, discount: 0, tax: 62.25, cgst: 31.13, sgst: 31.12, total: 677.25 }
);

checkOrder(
  'CURRENT BEHAVIOUR: order #1002 applies SAVE10 before HSN GST',
  [item(1, 'Rice', 640, 1, '1006', null), item(4, 'Sunflower Oil', 190, 2, '1512', null)],
  'SAVE10',
  {
    subtotal: 1020, discount: 102, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9,
    rows: [{ gstPercent: 5, lineTax: 28.8 }, { gstPercent: 5, lineTax: 17.1 }]
  },
  { subtotal: 1020, discount: 102, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9 }
);

checkOrder(
  'CURRENT BEHAVIOUR: order #1004 respects the SAVE10 discount cap',
  [item(5, 'Groundnut Oil', 1120, 2, '1508', null)],
  'SAVE10',
  {
    subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5,
    rows: [{ gstPercent: 5, lineTax: 104.5 }]
  },
  { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5 }
);

checkOrder(
  'CURRENT BEHAVIOUR: order #1008 all 18% GST and no coupon matches checkout',
  [item(8, 'Tea', 140, 1, '0902', null), item(12, 'Sherbet', 180, 2, '2106', null)],
  '',
  {
    subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590,
    rows: [{ gstPercent: 18, lineTax: 25.2 }, { gstPercent: 18, lineTax: 64.8 }]
  },
  { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590 }
);

function assertInvoiceMatchesCheckout(name, items, coupon) {
  test('CORRECT BEHAVIOUR: ' + name + ' invoice matches checkout', function () {
    var actualInvoice = invoice.computeInvoiceFigures({ items: items, coupon: coupon });
    var checkout = pricing.computeTotals(items, coupon);

    assert.deepEqual({
      subtotal: actualInvoice.subtotal,
      discount: actualInvoice.discount,
      tax: actualInvoice.tax,
      cgst: actualInvoice.cgst,
      sgst: actualInvoice.sgst,
      total: actualInvoice.total,
      rows: actualInvoice.rows.map(function (row) {
        return { gstPercent: row.gstPercent, lineTax: row.lineTax };
      })
    }, {
      subtotal: checkout.subtotal,
      discount: checkout.discount,
      tax: checkout.tax,
      cgst: checkout.cgst,
      sgst: checkout.sgst,
      total: checkout.total,
      rows: checkout.lines.map(function (line) {
        return { gstPercent: line.gstPercent, lineTax: line.tax };
      })
    });
  });
}

assertInvoiceMatchesCheckout('#1001', [
  item(2, 'Toor Dal', 165, 1, '0713', null), item(6, 'Ghee', 450, 1, '0405', null)
], '');
assertInvoiceMatchesCheckout('#1002', [
  item(1, 'Rice', 640, 1, '1006', null), item(4, 'Sunflower Oil', 190, 2, '1512', null)
], 'SAVE10');
assertInvoiceMatchesCheckout('#1004', [item(5, 'Groundnut Oil', 1120, 2, '1508', null)], 'SAVE10');
assertInvoiceMatchesCheckout('#1008', [
  item(8, 'Tea', 140, 1, '0902', null), item(12, 'Sherbet', 180, 2, '2106', null)
], '');
