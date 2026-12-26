import { getSession } from './auth'
import type { Product, Variant } from './api'

export type CartLine = {
  id: number
  product: Pick<Product, 'id'|'name'|'slug'>
  variant: Variant
  quantity: number
  unit_price: string
  line_total: string
  available: boolean
}
export type Cart = { items: CartLine[]; item_count: number; subtotal: string }
export const emptyCart: Cart = { items: [], item_count: 0, subtotal: '0.00' }

async function responseCart(response: Response): Promise<Cart> {
  let data: Cart | {error?:string;detail?:string}
  try { data = await response.json() as typeof data }
  catch { throw new Error(`Cart request failed (HTTP ${response.status}).`) }
  if (!response.ok) {
    const error = data as {error?:string;detail?:string}
    throw new Error(error.error || error.detail || `Cart request failed (HTTP ${response.status}).`)
  }
  return data as Cart
}

export async function getCart(signal?: AbortSignal): Promise<Cart> {
  const response = await fetch('/api/cart/', { credentials: 'same-origin', headers: {Accept:'application/json'}, signal })
  return responseCart(response)
}

async function mutateCart(path: string, method: 'POST'|'PATCH'|'DELETE', data?: object): Promise<Cart> {
  const session = await getSession()
  if (!session.user) throw new Error('Please sign in to manage your bag.')
  const response = await fetch(path, {
    method, credentials:'same-origin',
    headers:{Accept:'application/json','Content-Type':'application/json','X-CSRFToken':session.csrfToken},
    body: data===undefined ? undefined : JSON.stringify(data),
  })
  return responseCart(response)
}
export const addCartItem = (variantId: number, quantity = 1) => mutateCart('/api/cart/items/', 'POST', {variant_id:variantId, quantity})
export const updateCartQuantity = (itemId: number, quantity: number) => mutateCart(`/api/cart/items/${itemId}/`, 'PATCH', {quantity})
export const removeCartItem = (itemId: number) => mutateCart(`/api/cart/items/${itemId}/`, 'DELETE')
