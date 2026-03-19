import { medusa } from "../medusa-client"

export async function getVendors() {
  // Vendors are sellers in Medusa's multi-vendor setup
  // This fetches all active vendors
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL}/store/vendors`,
    {
      headers: { "Content-Type": "application/json" },
      next: { revalidate: 300 }, // Cache 5 minutes
    }
  )

  if (!response.ok) return []

  const data = await response.json()
  return data.vendors || []
}

export async function getVendorByHandle(handle: string) {
  const response = await fetch(
    `${process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL}/store/vendors/${handle}`,
    {
      headers: { "Content-Type": "application/json" },
      next: { revalidate: 300 },
    }
  )

  if (!response.ok) return null

  const data = await response.json()
  return data.vendor || null
}

export async function getVendorProducts(vendorId: string) {
  const { products } = await medusa.store.product.list({
    vendor_id: vendorId,
    limit: 100,
  } as any)
  return products
}
