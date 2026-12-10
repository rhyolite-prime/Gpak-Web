<template>
  <div class="po-page-wrapper">
    <div class="po-shell">
      <!-- Loader -->
      <div v-if="isLoading" class="loader-wrapper">
        <div class="loader"></div>
        <p>Loading purchase order…</p>
      </div>

      <template v-else-if="order">
        <!-- Approval / status panel (never printed) -->
        <section class="approval-panel no-print" :class="{ 'is-approved': isApproved }" aria-labelledby="approval-heading">
          <template v-if="!isApproved">
            <div class="approval-copy">
              <p class="approval-kicker">Action required</p>
              <h2 id="approval-heading" class="approval-title">Confirm this purchase order</h2>
              <p class="approval-text">
                Review the order details below, then enter your name. Your name will be added to
                the Customer’s Name field on the purchase order.
              </p>
            </div>

            <div class="approval-form">
              <label for="customer-name">Your full name <span class="req" aria-hidden="true">*</span></label>
              <input
                id="customer-name"
                v-model="customerName"
                type="text"
                autocomplete="name"
                placeholder="e.g. Ama Boateng"
                :aria-invalid="showNameError"
                aria-describedby="customer-name-hint"
                :disabled="isSubmitting"
                @keyup.enter="approve"
              />
              <p id="customer-name-hint" class="hint" :class="{ error: showNameError }" aria-live="polite">
                {{ showNameError ? 'Please enter your name to enable approval.' : 'This name is your digital signature on the order.' }}
              </p>

              <button
                type="button"
                class="btn-approve"
                :disabled="!canApprove || isSubmitting"
                @click="approve"
              >
                <span v-if="isSubmitting" class="spinner" aria-hidden="true"></span>
                {{ isSubmitting ? 'Approving…' : 'Approve Purchase Order' }}
              </button>

              <p v-if="errorMessage" class="error-banner" role="alert">{{ errorMessage }}</p>
            </div>
          </template>

          <template v-else>
            <div class="approved-mark" aria-hidden="true">✓</div>
            <div class="approval-copy">
              <p class="approval-kicker">Approved</p>
              <h2 id="approval-heading" class="approval-title">Purchase order approved</h2>
              <p class="approval-text">
                Approved by <strong>{{ order.customerApproval.approvedBy }}</strong>
                <template v-if="order.customerApproval.approvedAt">
                  on {{ formatDateTime(order.customerApproval.approvedAt) }}
                </template>.
                A copy of this order can be printed for your records.
              </p>
            </div>
            <div class="approval-form">
              <button type="button" class="btn-outline" @click="printPage">Print / Save as PDF</button>
            </div>
          </template>
        </section>

        <!-- Purchase order document -->
        <article class="po-document">
          <header class="po-doc-head">
            <h1 class="po-title">Purchase Order</h1>
            <div class="po-meta">
              <span>Order no. <strong>{{ order.poNumber }}</strong></span>
              <span>Status <strong>{{ order.status }}</strong></span>
            </div>
          </header>

          <!-- Customer / supplier -->
          <table class="party-table">
            <colgroup>
              <col class="col-label" />
              <col class="col-customer" />
              <col class="col-supplier" />
            </colgroup>
            <tbody>
              <tr class="party-head">
                <th scope="col" colspan="2">Customer:</th>
                <th scope="col" class="align-right">Supplier</th>
              </tr>
              <tr class="shaded">
                <th scope="row">Name of Company/ Person:</th>
                <td class="align-right customer-name-cell">
                  <span v-if="customerNameDisplay" class="filled-value">{{ customerNameDisplay }}</span>
                  <span v-else class="blank-value">Pending customer name</span>
                </td>
                <td class="align-right supplier-cell">{{ order.supplier.name }}</td>
              </tr>
              <tr>
                <th scope="row">Contact Person/ Contact:</th>
                <td class="align-right">{{ customerContact }}</td>
                <td class="align-right supplier-cell">{{ order.supplier.contactPhone || order.supplier.contactPerson }}</td>
              </tr>
              <tr class="shaded">
                <th scope="row">Address/ Location:</th>
                <td class="align-right">{{ order.customer.address }}</td>
                <td class="align-right supplier-cell">{{ order.supplier.address }}</td>
              </tr>
              <tr>
                <th scope="row">Email Address:</th>
                <td class="align-right">{{ order.customer.email }}</td>
                <td class="align-right supplier-cell">{{ order.supplier.email }}</td>
              </tr>
            </tbody>
          </table>

          <!-- Terms / date -->
          <table class="meta-table">
            <tbody>
              <tr class="party-head">
                <th scope="col" class="terms-col">Payment Terms</th>
                <th scope="col">Date</th>
              </tr>
              <tr class="shaded">
                <td class="terms-col">{{ order.paymentTerms }}</td>
                <td>{{ formatDate(order.date) }}</td>
              </tr>
            </tbody>
          </table>

          <!-- Items -->
          <table class="items-table">
            <colgroup>
              <col class="col-item" />
              <col class="col-desc" />
              <col class="col-qty" />
              <col class="col-unit" />
              <col class="col-tax" />
              <col class="col-total" />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">Item #</th>
                <th scope="col">Description</th>
                <th scope="col" class="align-right">Quantity</th>
                <th scope="col" class="align-right">Unit Price</th>
                <th scope="col" class="align-center">{{ order.taxRate }}%<br />NHIL/ GETF/ VAT</th>
                <th scope="col" class="align-right">Total</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in order.items" :key="item.itemNumber">
                <td class="cell-item">{{ item.itemNumber }}</td>
                <td class="cell-desc">{{ item.description }}</td>
                <td class="align-right">{{ formatNumber(item.quantity) }}</td>
                <td class="align-right">{{ formatMoney(item.unitPrice) }}</td>
                <td class="align-right">{{ formatMoney(lineNet(item) * taxRate) }}</td>
                <td class="align-right strong">{{ formatMoney(lineTotal(item, taxRate)) }}</td>
              </tr>
              <tr v-for="n in fillerRows" :key="`filler-${n}`" class="filler-row">
                <td>&nbsp;</td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
              </tr>
              <tr class="summary-row summary-first">
                <td colspan="5" class="align-right">Subtotal</td>
                <td class="align-right strong">{{ formatMoney(subtotal) }}</td>
              </tr>
              <tr class="summary-row">
                <td colspan="5" class="align-right">NHIL/ GETF/ VAT ({{ order.taxRate }}%)</td>
                <td class="align-right strong">{{ formatMoney(taxAmount) }}</td>
              </tr>
              <tr class="summary-row grand-total">
                <td colspan="5" class="align-right">Grand Total</td>
                <td class="align-right strong">{{ formatMoney(grandTotal) }}</td>
              </tr>
            </tbody>
          </table>

          <!-- Signatures -->
          <div class="signature-grid">
            <div class="signature-block">
              <div class="signature-line customer-signature">
                <span v-if="customerNameDisplay" class="signature-name">{{ customerNameDisplay }}</span>
              </div>
              <p class="signature-label">Customer’s Name &amp; Signature</p>
            </div>
            <div class="signature-block">
              <div class="signature-line"></div>
              <p class="signature-label">Marketer’s Signature &amp; Position</p>
            </div>
            <div class="signature-block">
              <div class="signature-line"></div>
              <p class="signature-label">Supplier’s Signature, Position &amp; Name</p>
            </div>
            <div class="signature-block">
              <div class="signature-line"></div>
              <p class="signature-label">Credit Control Officer’s Signature</p>
            </div>
          </div>

          <div class="po-deadline"><strong>Deadline:</strong> {{ formatDate(order.deadline) }}</div>
        </article>
      </template>

      <!-- Empty / error state -->
      <div v-else class="empty-state">
        <p>Purchase order details could not be loaded.</p>
        <button type="button" class="btn-outline" @click="loadOrder">Try again</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { getPurchaseOrder, approvePurchaseOrder } from '~/services/purchaseOrder'
import { calculateTotals, lineNet, lineTotal, fillerRowCount } from '~/utils/purchaseOrderTotals'
import type { PurchaseOrder } from '~/models'

useSeoMeta({
  title: 'Purchase Order | G-PAK Limited',
  robots: 'noindex, nofollow'
})

const route = useRoute()
const orderId = typeof route.params.id === 'string' ? route.params.id : undefined

const isLoading = ref(true)
const isSubmitting = ref(false)
const showNameError = ref(false)
const errorMessage = ref('')
const order = ref<PurchaseOrder | null>(null)
const customerName = ref('')

/** The name shown on the document, prefixed with any entered title/company. */
const customerNameDisplay = computed(() => {
  if (order.value?.customerApproval.approved && order.value.customerApproval.approvedBy) {
    return order.value.customerApproval.approvedBy
  }
  return customerName.value.trim()
})

const customerContact = computed(() => {
  const { contactPerson, contactPhone } = order.value?.customer ?? {}
  return [contactPerson, contactPhone].filter(Boolean).join(' · ') || '—'
})

const isApproved = computed(() => !!order.value?.customerApproval.approved)
const canApprove = computed(() => customerName.value.trim().length >= 2)

const taxRate = computed(() => (order.value?.taxRate ?? 0) / 100)

const totals = computed(() => calculateTotals(order.value?.items ?? [], taxRate.value))
const subtotal = computed(() => totals.value.subtotal)
const taxAmount = computed(() => totals.value.tax)
const grandTotal = computed(() => totals.value.grandTotal)

/** Keeps the table body the same height as the printed form (7 rows). */
const fillerRows = computed(() => fillerRowCount(order.value?.items.length ?? 0))

const formatMoney = (value: number) =>
  `GH¢ ${Number(value ?? 0).toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const formatNumber = (value: number) => Number(value ?? 0).toLocaleString('en-US')

const formatDate = (value: string) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

const formatDateTime = (value: string) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  })
}

const loadOrder = async () => {
  isLoading.value = true
  order.value = null
  try {
    order.value = await getPurchaseOrder(orderId)
  } catch (error) {
    console.error('Error fetching purchase order:', error)
  } finally {
    isLoading.value = false
  }
}

const approve = async () => {
  if (!order.value || isSubmitting.value) return
  if (!canApprove.value) {
    showNameError.value = true
    document.getElementById('customer-name')?.focus()
    return
  }

  showNameError.value = false
  errorMessage.value = ''
  isSubmitting.value = true

  try {
    const result = await approvePurchaseOrder({
      id: order.value.id,
      customerName: customerName.value.trim()
    })
    if (result?.success === false) throw new Error('Approval was not accepted')

    order.value = {
      ...order.value,
      status: 'Customer Approved',
      customer: { ...order.value.customer, name: customerName.value.trim() },
      customerApproval: {
        approved: true,
        approvedBy: customerName.value.trim(),
        approvedAt: new Date().toISOString()
      }
    }
  } catch (error) {
    console.error('Error approving purchase order:', error)
    errorMessage.value = 'We could not record your approval. Please check your connection and try again.'
  } finally {
    isSubmitting.value = false
  }
}

const printPage = () => window.print()

onMounted(loadOrder)
</script>

<style scoped>
/* ---------------------------------------------------------------- *
 * Page shell
 * ---------------------------------------------------------------- */
.po-page-wrapper {
  min-height: 100vh;
  padding: 2.5rem 1rem 4rem;
  background: #f3f4f6;
  font-family: 'DM Sans', Arial, Helvetica, sans-serif;
  color: #101514;
}

.po-shell {
  width: min(100%, 1120px);
  margin: 0 auto;
}

/* ---------------------------------------------------------------- *
 * Approval panel
 * ---------------------------------------------------------------- */
.approval-panel {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(280px, 360px);
  gap: 2rem;
  align-items: center;
  padding: 1.75rem 1.9rem;
  margin-bottom: 1.5rem;
  background: #fff;
  border: 1px solid #e2e5e1;
  border-left: 4px solid var(--color-primary, #ce2435);
  border-radius: 8px;
  box-shadow: 0 1px 2px rgba(16, 21, 20, 0.05);
}

.approval-panel.is-approved {
  border-left-color: #0f9d6b;
  background: #f4fbf7;
}

.approval-kicker {
  margin: 0 0 0.35rem;
  font-family: 'Manrope', Arial, sans-serif;
  font-size: 0.6875rem;
  font-weight: 800;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--color-primary, #ce2435);
}

.approval-panel.is-approved .approval-kicker {
  color: #0b7a53;
}

.approval-title {
  margin: 0 0 0.5rem;
  font-family: 'Manrope', Arial, sans-serif;
  font-size: clamp(1.25rem, 2.2vw, 1.6rem);
  font-weight: 700;
  letter-spacing: -0.02em;
  color: #101514;
}

.approval-text {
  margin: 0;
  max-width: 54ch;
  font-size: 0.9375rem;
  line-height: 1.6;
  color: #5a6461;
}

.approval-form label {
  display: block;
  margin-bottom: 0.4rem;
  font-size: 0.8125rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  color: #333d3b;
}

.req { color: var(--color-primary, #ce2435); }

.approval-form input {
  width: 100%;
  padding: 0.75rem 0.85rem;
  font-size: 0.9375rem;
  color: #101514;
  background: #fff;
  border: 1px solid #cbd1cc;
  border-radius: 6px;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.approval-form input:focus {
  outline: none;
  border-color: #1d2728;
  box-shadow: 0 0 0 3px rgba(29, 39, 40, 0.12);
}

.approval-form input:disabled { background: #f4f6f3; color: #5a6461; }

.hint {
  margin: 0.45rem 0 0.85rem;
  font-size: 0.75rem;
  line-height: 1.5;
  color: #737c79;
}

.hint.error { color: #c0192c; }

.btn-approve {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.55rem;
  width: 100%;
  padding: 0.8rem 1.25rem;
  font-size: 0.875rem;
  font-weight: 700;
  color: #fff;
  background: var(--color-primary, #ce2435);
  border: 0;
  border-radius: 6px;
  transition: background 0.2s, opacity 0.2s;
}

.btn-approve:hover:not(:disabled) { background: var(--color-primary-hover, #ad182a); }
.btn-approve:disabled { background: #d3d8d4; color: #7d8683; cursor: not-allowed; }

.btn-outline {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 0.8rem 1.25rem;
  font-size: 0.875rem;
  font-weight: 700;
  color: #1d2728;
  background: #fff;
  border: 1px solid #c2c9c4;
  border-radius: 6px;
  transition: background 0.2s, border-color 0.2s;
}

.btn-outline:hover { background: #f1f4f0; border-color: #1d2728; }

.spinner {
  width: 15px;
  height: 15px;
  border: 2px solid currentColor;
  border-top-color: transparent;
  border-radius: 50%;
  animation: spin 0.9s linear infinite;
}

@keyframes spin { to { transform: rotate(360deg); } }

.error-banner {
  margin: 0.75rem 0 0;
  padding: 0.6rem 0.75rem;
  font-size: 0.8125rem;
  color: #8f1424;
  background: #fdecef;
  border-radius: 5px;
}

.approved-mark {
  display: none;
}

.approval-panel.is-approved {
  grid-template-columns: 44px minmax(0, 1fr) auto;
}

.approval-panel.is-approved .approved-mark {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  font-size: 1.3rem;
  font-weight: 700;
  color: #0b7a53;
  background: #d9f3e6;
  border-radius: 50%;
}

.approval-panel.is-approved .approval-form { width: 220px; }

/* ---------------------------------------------------------------- *
 * Document
 * ---------------------------------------------------------------- */
.po-document {
  padding: 2.75rem 2.5rem 1.75rem;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 18px rgba(16, 21, 20, 0.08);
}

.po-doc-head { margin-bottom: 2rem; }

.po-title {
  margin: 0;
  text-align: center;
  font-family: 'Manrope', Arial, sans-serif;
  font-size: clamp(1.7rem, 3.4vw, 2.35rem);
  font-weight: 800;
  letter-spacing: 0.01em;
  text-transform: uppercase;
}

.po-meta {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.4rem 1.75rem;
  margin-top: 0.6rem;
  font-size: 0.75rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #7c8582;
}

.po-meta strong { color: #29332f; letter-spacing: normal; text-transform: none; }

/* Party + meta tables */
.party-table,
.meta-table,
.items-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}

.party-table th,
.party-table td,
.meta-table th,
.meta-table td {
  padding: 0.72rem 0.9rem;
  font-size: 0.875rem;
  line-height: 1.45;
  vertical-align: middle;
  border: 1px solid #b9bfbb;
}

.party-table th[scope='row'] {
  font-weight: 700;
  text-align: left;
  color: #131917;
}

.col-label { width: 38%; }
.col-customer { width: 34%; }
.col-supplier { width: 28%; }

.supplier-cell { color: #2a332f; font-weight: 500; }

.party-table .party-head th,
.meta-table .party-head th {
  font-family: 'Manrope', Arial, sans-serif;
  font-size: 0.8125rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #131917;
  background: #fff;
}

.party-table .party-head th:last-child,
.meta-table .party-head th { text-align: center; }

.meta-table .party-head th.terms-col { text-align: center; }

tr.shaded > * { background: #f0f1ef; }

.meta-table { margin-top: 1.75rem; }
.meta-table td { font-size: 0.8125rem; background: #f7f8f6; }
.meta-table td.terms-col { background: #f0f1ef; }
.meta-table .terms-col { width: 62%; }

.meta-table td { height: 3.1rem; }

.customer-name-cell { font-weight: 700; }

.filled-value { color: #131917; }
.blank-value {
  font-weight: 400;
  font-style: italic;
  color: #9aa29f;
}

/* Items */
.items-table { margin-top: 2rem; }

.items-table th {
  padding: 0.6rem 0.7rem;
  font-family: 'Manrope', Arial, sans-serif;
  font-size: 0.75rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  text-align: left;
  vertical-align: bottom;
  border: 1px solid #b9bfbb;
  border-bottom: 2px solid #4a534f;
}

.items-table td {
  padding: 0.6rem 0.7rem;
  font-size: 0.8125rem;
  line-height: 1.45;
  vertical-align: top;
  border: 1px solid #c7ccc9;
}

.items-table tbody tr.filler-row td { height: 2.6rem; }

.col-item { width: 8%; }
.col-desc { width: 38%; }
.col-qty { width: 11%; }
.col-unit { width: 14%; }
.col-tax { width: 12%; }
.col-total { width: 17%; }

.cell-item { font-weight: 600; color: #4a534f; }
.cell-desc { white-space: pre-line; }

.align-right { text-align: right !important; }
.align-center { text-align: center !important; }
.strong { font-weight: 700; }

.summary-row td {
  border-color: #d5dad6;
  font-size: 0.8125rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
}

.summary-first td { border-top: 2px solid #4a534f; }

.grand-total td {
  font-size: 0.9375rem;
  font-weight: 700;
  background: #f4f5f3;
  border-top: 1px solid #4a534f;
}

/* Signatures */
.signature-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 3rem 4rem;
  margin-top: 3.25rem;
}

.signature-line {
  height: 3rem;
  display: flex;
  align-items: flex-end;
  padding-bottom: 0.1rem;
  border-bottom: 1px solid #222a27;
}

.signature-name {
  font-family: Georgia, 'Times New Roman', serif;
  font-style: italic;
  font-size: 1.15rem;
  color: #1d2728;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.signature-label {
  margin: 0.55rem 0 0;
  font-size: 0.875rem;
  color: #2a332f;
}

.po-deadline {
  margin-top: 2.75rem;
  text-align: center;
  font-size: 0.8125rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.po-deadline strong { font-weight: 800; }

/* States */
.loader-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  min-height: 320px;
  background: #fff;
  border-radius: 8px;
  color: #5a6461;
  font-size: 0.875rem;
}

.loader {
  width: 42px;
  height: 42px;
  border: 3px solid var(--color-primary, #ce2435);
  border-top-color: transparent;
  border-radius: 50%;
  animation: spin 0.9s linear infinite;
}

.empty-state {
  padding: 3rem;
  text-align: center;
  background: #fff;
  border-radius: 8px;
  color: #5a6461;
}

.empty-state .btn-outline { width: auto; margin-top: 1rem; padding-inline: 1.5rem; }

/* ---------------------------------------------------------------- *
 * Responsive
 * ---------------------------------------------------------------- */
@media (max-width: 900px) {
  .approval-panel,
  .approval-panel.is-approved {
    grid-template-columns: 1fr;
    gap: 1.25rem;
  }
  .approval-panel.is-approved .approved-mark { display: none; }
  .approval-panel.is-approved .approval-form { width: 100%; }
  .po-document { padding: 1.75rem 1.25rem 1.5rem; }
  .signature-grid { gap: 2.25rem 2rem; }
}

@media (max-width: 640px) {
  .po-page-wrapper { padding: 1.25rem 0.6rem 3rem; }
  .party-table th,
  .party-table td,
  .meta-table th,
  .meta-table td { padding: 0.55rem 0.55rem; font-size: 0.75rem; }
  .party-table th[scope='row'] { font-size: 0.7rem; }
  .col-label { width: 34%; }
  .col-customer { width: 36%; }
  .col-supplier { width: 30%; }
  .supplier-cell { font-size: 0.7rem; }
  .items-table { font-size: 0.7rem; }
  .items-table th { font-size: 0.62rem; padding: 0.45rem 0.35rem; letter-spacing: 0; }
  .items-table td { padding: 0.45rem 0.35rem; font-size: 0.72rem; }
  .col-item { width: 10%; }
  .col-desc { width: 34%; }
  .col-qty { width: 11%; }
  .col-unit { width: 15%; }
  .col-tax { width: 14%; }
  .col-total { width: 16%; }
  .signature-grid { grid-template-columns: 1fr; gap: 1.75rem; margin-top: 2.25rem; }
  .signature-label { font-size: 0.78rem; }
}

/* ---------------------------------------------------------------- *
 * Print
 * ---------------------------------------------------------------- */
@media print {
  @page { size: A4; margin: 12mm; }

  .po-page-wrapper {
    padding: 0;
    background: #fff;
    font-family: Arial, Helvetica, sans-serif;
  }

  .po-shell { width: 100%; }

  .no-print { display: none !important; }

  .po-document {
    padding: 0;
    border-radius: 0;
    box-shadow: none;
  }

  .po-title { font-size: 1.9rem; }
  .po-doc-head { margin-bottom: 1.25rem; }

  .party-table th,
  .party-table td,
  .meta-table th,
  .meta-table td { padding: 0.45rem 0.6rem; font-size: 0.75rem; }

  .meta-table { margin-top: 1rem; }
  .meta-table td { height: 2.4rem; }

  .items-table { margin-top: 1.25rem; }
  .items-table th { font-size: 0.65rem; padding: 0.4rem 0.5rem; }
  .items-table td { font-size: 0.72rem; padding: 0.4rem 0.5rem; }
  .items-table tbody tr.filler-row td { height: 1.9rem; }
  .col-tax { width: 11%; }

  .signature-grid { margin-top: 2rem; gap: 2rem 3rem; }
  .signature-line { height: 2.4rem; }
  .signature-label { font-size: 0.72rem; }
  .po-deadline { margin-top: 1.5rem; font-size: 0.72rem; }

  tr, .signature-grid { break-inside: avoid; }
}
</style>
