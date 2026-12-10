import test from 'node:test'
import assert from 'node:assert/strict'
import {
  calculateTotals, fillerRowCount, lineNet, lineTax, lineTotal
} from '../app/utils/purchaseOrderTotals.ts'

const line = (quantity, unitPrice) => ({ itemNumber: '01', description: '', quantity, unitPrice })

const mockItems = [
  line(500, 18.5),
  line(250, 24.75),
  line(100, 32)
]

test('line net multiplies quantity by unit price', () => {
  assert.equal(lineNet(line(500, 18.5)), 9250)
})

test('line net tolerates missing or invalid values', () => {
  assert.equal(lineNet(line(undefined, 10)), 0)
  assert.equal(lineNet(line('5', '2')), 10)
})

test('line tax applies the combined NHIL/GETF/VAT rate', () => {
  assert.equal(lineTax(line(2, 50), 0.2), 20)
  assert.equal(lineTotal(line(2, 50), 0.2), 120)
})

test('order totals use the mock purchase order figures', () => {
  const totals = calculateTotals(mockItems, 0.2)
  assert.equal(totals.subtotal, 18637.5)
  assert.equal(totals.tax, 3727.5)
  assert.equal(totals.grandTotal, 22365)
})

test('a zero or invalid tax rate leaves the subtotal unchanged', () => {
  assert.equal(calculateTotals(mockItems, 0).grandTotal, 18637.5)
  assert.equal(calculateTotals(mockItems, Number.NaN).grandTotal, 18637.5)
})

test('empty orders total zero', () => {
  assert.deepEqual(calculateTotals([], 0.2), { subtotal: 0, tax: 0, grandTotal: 0 })
})

test('filler rows keep the printed table at seven rows', () => {
  assert.equal(fillerRowCount(3), 4)
  assert.equal(fillerRowCount(7), 0)
  assert.equal(fillerRowCount(9), 0)
})
