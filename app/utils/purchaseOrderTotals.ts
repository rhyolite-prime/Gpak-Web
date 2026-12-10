import type { PurchaseOrderItem } from '~/models'

/** Net (pre-tax) value of a line: quantity × unit price. */
export const lineNet = (item: PurchaseOrderItem) => {
  const quantity = Number(item.quantity) || 0
  const unitPrice = Number(item.unitPrice) || 0
  return quantity * unitPrice
}

/**
 * Tax charged on a single line. The purchase order form shows one combined
 * NHIL/GETF/VAT column, so a single percentage is applied to the line net.
 */
export const lineTax = (item: PurchaseOrderItem, taxRate: number) =>
  lineNet(item) * taxRate

/** Line value including the combined NHIL/GETF/VAT charge. */
export const lineTotal = (item: PurchaseOrderItem, taxRate: number) =>
  lineNet(item) + lineTax(item, taxRate)

export interface PurchaseOrderTotals {
  subtotal: number
  tax: number
  grandTotal: number
}

/**
 * Totals for the whole order.
 * @param items   Order lines.
 * @param taxRate Combined tax as a fraction, e.g. `0.2` for 20%.
 */
export const calculateTotals = (items: PurchaseOrderItem[], taxRate: number): PurchaseOrderTotals => {
  const rate = Number.isFinite(taxRate) ? taxRate : 0
  const subtotal = (items ?? []).reduce((sum, item) => sum + lineNet(item), 0)
  const tax = subtotal * rate
  return { subtotal, tax, grandTotal: subtotal + tax }
}

/** Number of blank rows needed to keep the printed table the same height. */
export const fillerRowCount = (itemCount: number, minimumRows = 7) =>
  Math.max(0, minimumRows - (itemCount || 0))
