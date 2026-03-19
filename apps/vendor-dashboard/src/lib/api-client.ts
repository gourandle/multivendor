const BACKEND_URL = import.meta.env.VITE_MEDUSA_BACKEND_URL || "http://localhost:9000"

async function apiFetch<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`${BACKEND_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers as Record<string, string>),
    },
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Request failed" }))
    throw new Error(error.message || `API error ${response.status}`)
  }

  return response.json()
}

export const apiClient = {
  // Auth
  login: (email: string, password: string) =>
    apiFetch("/auth/vendor/emailpass", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  // Products
  getProducts: () => apiFetch("/vendor/products"),
  createProduct: (data: any) =>
    apiFetch("/vendor/products", { method: "POST", body: JSON.stringify(data) }),
  updateProduct: (id: string, data: any) =>
    apiFetch(`/vendor/products/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteProduct: (id: string) =>
    apiFetch(`/vendor/products/${id}`, { method: "DELETE" }),

  // Inventory Upload
  uploadInventory: (file: File) => {
    const formData = new FormData()
    formData.append("file", file)
    return fetch(`${BACKEND_URL}/vendor/inventory/upload`, {
      method: "POST",
      credentials: "include",
      body: formData,
    }).then((r) => {
      if (!r.ok) throw new Error("Upload failed")
      return r.json()
    })
  },

  // Orders
  getOrders: () => apiFetch("/vendor/orders"),
  updateOrderStatus: (id: string, status: string) =>
    apiFetch(`/vendor/orders/${id}/status`, {
      method: "POST",
      body: JSON.stringify({ status }),
    }),

  // Shipments
  getShipments: () => apiFetch("/vendor/shipments"),
  createShipment: (orderId: string, data: any) =>
    apiFetch("/vendor/shipments", {
      method: "POST",
      body: JSON.stringify({ order_id: orderId, ...data }),
    }),

  // Stripe Connect onboarding
  getStripeOnboardingLink: () =>
    apiFetch<{ url: string }>("/vendor/stripe/onboarding"),
}
