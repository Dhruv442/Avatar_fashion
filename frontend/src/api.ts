export interface Category {
  id: number
  name: string
  slug: string
  parent: number | null
}
export interface Variant {
  id: number
  sku: string
  size: string
  color: string
  stock: number
  in_stock: boolean
}
export interface Product {
  id: number
  name: string
  slug: string
  description: string
  price: string
  category: Category
  variants: Variant[]
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(path, { headers: { Accept: 'application/json' }, signal })
  if (!response.ok) throw new Error(`API returned HTTP ${response.status}`)
  return response.json() as Promise<T>
}

export const getProducts = (signal?: AbortSignal) => getJson<Product[]>('/api/products/', signal)
export const getCategories = (signal?: AbortSignal) => getJson<Category[]>('/api/categories/', signal)
export const getProduct = (id: number, signal?: AbortSignal) => getJson<Product>(`/api/products/${id}/`, signal)

export function formatPrice(price: string | number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(price))
}

const images: Record<string, string> = {
  'everyday-black-tee': '/images/black-tee.webp',
  'linen-relaxed-shirt': '/images/linen-shirt.webp',
  'playday-cotton-tee': '/images/kids-tee.webp',
}
export const imageFor = (slug: string) => images[slug]
