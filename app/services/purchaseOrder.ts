import type { BaseApiResponse, PurchaseOrder, ApprovePurchaseOrderRequest } from '~/models'
import purchaseOrderMock from '~/mocks/purchaseOrder.json'

/**
 * Purchase order service.
 *
 * The endpoints below are not live yet, so both functions resolve against the
 * mock payload in `app/mocks/purchaseOrder.json`. Once the API is available,
 * replace the `MOCK` block inside each function with the `httpClient` call in
 * the commented line directly beneath it — the signatures stay the same, so no
 * page or component changes are needed.
 */

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value))

/** Simulates network latency so loading and submitting states are visible. */
const latency = (ms = 600) => new Promise(resolve => setTimeout(resolve, ms))

export async function getPurchaseOrder(id?: string): Promise<PurchaseOrder> {
  // MOCK
  await latency()
  const order = clone(purchaseOrderMock) as unknown as PurchaseOrder
  if (id) order.id = id
  return order

  // return await httpClient<BaseApiResponse<PurchaseOrder>>(`purchaseorder/getfulldetails?id=${id}`, {
  //   method: 'get',
  //   headers: { AccountSecret: 'LgDPlDbE' }
  // }).then(response => response.result)
}

export async function approvePurchaseOrder(payload: ApprovePurchaseOrderRequest): Promise<BaseApiResponse<object>> {
  // MOCK
  await latency(900)
  return { success: true, result: {}, unAuthorizedRequest: false, error: undefined as never }

  // return await httpClient<BaseApiResponse<object>>('purchaseorder/approve', {
  //   method: 'post',
  //   body: payload,
  //   headers: { AccountSecret: 'LgDPlDbE' }
  // })
}
