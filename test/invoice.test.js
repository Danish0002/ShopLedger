const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');
const config = require('../config');

function calculate(id, items, coupon = '') {
  const billed = pricing.computeTotals(items, coupon);
  const order = {
    id,
    items,
    coupon,
    subtotal: billed.subtotal,
    discount: billed.discount,
    tax: billed.tax,
    total: billed.total
  };
  return { billed, printed: invoice.computeInvoiceFigures(order) };
}

function totals({ subtotal, discount, tax, cgst, sgst, total }) {
  return { subtotal, discount, tax, cgst, sgst, total };
}

function invoiceGst({ rows }) {
  return rows.map(({ gstPercent, lineTax }) => [gstPercent, lineTax]);
}

test('CURRENT BEHAVIOUR: #1001 uses the 5% and 12% HSN slabs', () => {
  // An omitted gstRate mirrors the checkout line shape for this case.
  const items = [
    { id: 1, sku: 'RICE', name: 'Rice', price: 100, qty: 2, hsn: '1006' },
    { id: 2, sku: 'GHEE', name: 'Ghee', price: 100, qty: 1, hsn: '0405' }
  ];
  const { billed, printed } = calculate(1001, items);

  assert.deepEqual(totals(printed), {
    subtotal: 300, discount: 0, tax: 22, cgst: 11, sgst: 11, total: 322
  });
  assert.deepEqual(invoiceGst(printed), [[5, 10], [12, 12]]);
  assert.deepEqual(totals(billed), {
    subtotal: 300, discount: 0, tax: 22, cgst: 11, sgst: 11, total: 322
  });
  assert.deepEqual(billed.lines.map(line => line.gstPercent), [5, 12]);
});

test('CURRENT BEHAVIOUR: #1002 applies SAVE10 before GST', () => {
  const items = [
    { id: 3, sku: 'TEA', name: 'Tea', price: 300, qty: 2, hsn: '0902', gstRate: 18 }
  ];
  const { billed, printed } = calculate(1002, items, 'SAVE10');

  assert.deepEqual(totals(printed), {
    subtotal: 600, discount: 60, tax: 97.2, cgst: 48.6, sgst: 48.6, total: 637.2
  });
  assert.deepEqual(invoiceGst(printed), [[18, 97.2]]);
  assert.deepEqual(totals(billed), {
    subtotal: 600, discount: 60, tax: 97.2, cgst: 48.6, sgst: 48.6, total: 637.2
  });
});

test('CURRENT BEHAVIOUR: #1004 applies the SAVE10 cap on a 2240 subtotal', () => {
  const items = [
    { id: 4, sku: 'COFFEE', name: 'Coffee', price: 560, qty: 4, hsn: '0901', gstRate: 18 }
  ];
  const { billed, printed } = calculate(1004, items, 'SAVE10');

  assert.deepEqual(totals(printed), {
    subtotal: 2240, discount: 150, tax: 376.2, cgst: 188.1, sgst: 188.1, total: 2466.2
  });
  assert.deepEqual(invoiceGst(printed), [[18, 376.2]]);
  assert.deepEqual(totals(billed), {
    subtotal: 2240, discount: 150, tax: 376.2, cgst: 188.1, sgst: 188.1, total: 2466.2
  });
});

test('CURRENT BEHAVIOUR: #1008 matches checkout for 18% lines without a coupon', () => {
  const items = [
    { id: 3, sku: 'TEA', name: 'Tea', price: 100, qty: 1, hsn: '0902', gstRate: 18 },
    { id: 4, sku: 'COFFEE', name: 'Coffee', price: 100, qty: 2, hsn: '0901' }
  ];
  const { billed, printed } = calculate(1008, items);

  assert.deepEqual(totals(printed), {
    subtotal: 300, discount: 0, tax: 54, cgst: 27, sgst: 27, total: 354
  });
  assert.deepEqual(invoiceGst(printed), [[18, 18], [18, 36]]);
  assert.deepEqual(totals(billed), totals(printed));
  assert.deepEqual(billed.lines.map(line => [line.gstPercent, line.tax]), invoiceGst(printed));
});

test('invoice matches checkout for mixed HSN slabs and a capped coupon', () => {
  const items = [
    { id: 1, sku: 'RICE', name: 'Rice', price: 500, qty: 2, hsn: '1006' },
    { id: 2, sku: 'GHEE', name: 'Ghee', price: 620, qty: 2, hsn: '0405' }
  ];
  const { billed, printed } = calculate(1004, items, 'SAVE10');

  assert.equal(billed.discount, 150);
  assert.deepEqual(totals(printed), totals(billed));
  assert.deepEqual(invoiceGst(printed), [[5, 46.65], [12, 138.84]]);

  const savedOrder = { ...totals(billed), items, coupon: 'SAVE10' };
  const coupon = config.coupons.SAVE10;
  const wasActive = coupon.active;
  try {
    coupon.active = false;
    assert.deepEqual(invoice.computeInvoiceFigures(savedOrder), printed);
  } finally {
    coupon.active = wasActive;
  }
});
