import Link from "next/link"
import { getVendors } from "../../../lib/data/vendors"

export const metadata = { title: "Browse Local Stores" }

export default async function VendorsPage() {
  const vendors = await getVendors()

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-12">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Local Stores</h1>

        {vendors.length === 0 ? (
          <div className="text-center py-24 text-gray-500">
            <p className="text-lg">No stores available yet. Check back soon!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {vendors.map((vendor: any) => (
              <Link
                key={vendor.id}
                href={`/vendors/${vendor.handle || vendor.id}`}
                className="block bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow border overflow-hidden"
              >
                <div className="h-32 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                  <span className="text-5xl font-bold text-gray-300">
                    {vendor.name?.[0] || "S"}
                  </span>
                </div>
                <div className="p-5">
                  <h2 className="font-semibold text-lg">{vendor.name}</h2>
                  {vendor.description && (
                    <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                      {vendor.description}
                    </p>
                  )}
                  {vendor.location && (
                    <p className="text-xs text-gray-400 mt-3">
                      {vendor.location}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
