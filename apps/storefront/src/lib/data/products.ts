import { medusa } from "../medusa-client"

export async function getProducts(params?: {
  limit?: number
  offset?: number
  category_id?: string[]
  q?: string
}) {
  const { products, count } = await medusa.store.product.list({
    limit: params?.limit || 20,
    offset: params?.offset || 0,
    ...params,
  })
  return { products, count }
}

export async function getProductByHandle(handle: string) {
  const { products } = await medusa.store.product.list({ handle })
  return products?.[0] || null
}
