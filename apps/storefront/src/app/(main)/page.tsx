import Link from "next/link"
import { getVendors } from "../../lib/data/vendors"
import { getProducts } from "../../lib/data/products"

export default async function HomePage() {
  const [vendors, { products }] = await Promise.all([
    getVendors(),
    getProducts({ limit: 8 }),
  ])

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Hero */}
      <section className="bg-white border-b px-6 py-16 text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Shop Local, Delivered Fast
        </h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto mb-8">
          Discover unique products from local businesses. We handle logistics
          and secure payment so you can shop with confidence.
        </p>
        <Link
          href="/vendors"
          className="inline-block bg-black text-white px-8 py-3 rounded-full font-medium hover:bg-gray-800 transition-colors"
        >
          Browse Local Stores
        </Link>
      </section>

      {/* Featured Vendors */}
      {vendors.length > 0 && (
        <section className="px-6 py-12 max-w-7xl mx-auto">
          <h2 className="text-2xl font-semibold mb-6">Featured Stores</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {vendors.slice(0, 6).map((vendor: any) => (
              <Link
                key={vendor.id}
                href={`/vendors/${vendor.handle || vendor.id}`}
                className="block bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow p-6 border"
              >
                <div className="w-12 h-12 bg-gray-100 rounded-full mb-4 flex items-center justify-center">
                  <span className="text-xl">{vendor.name?.[0] || "S"}</span>
                </div>
                <h3 className="font-semibold text-lg">{vendor.name}</h3>
                <p className="text-sm text-gray-500 mt-1">{vendor.description}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Latest Products */}
      {products.length > 0 && (
        <section className="px-6 py-12 max-w-7xl mx-auto">
          <h2 className="text-2xl font-semibold mb-6">Latest Products</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.map((product) => (
              <Link
                key={product.id}
                href={`/products/${product.handle}`}
                className="block bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow border"
              >
                <div className="aspect-square bg-gray-100 flex items-center justify-center">
                  {product.thumbnail ? (
                    <img
                      src={product.thumbnail}
                      alt={product.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-gray-400 text-4xl">&#128230;</span>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-medium text-sm truncate">{product.title}</h3>
                  <p className="text-sm text-gray-500 mt-1">
                    {product.variants?.[0]?.calculated_price?.calculated_amount
                      ? `£${(product.variants[0].calculated_price.calculated_amount / 100).toFixed(2)}`
                      : "View details"}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* How it works */}
      <section className="bg-white border-t px-6 py-16">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-2xl font-semibold mb-12">How It Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: "Browse & Order", title: "Browse & Order", desc: "Find products from local businesses and add them to your cart." },
              { icon: "Secure Payment", title: "Secure Payment", desc: "Pay securely. Funds are held safely until your order is delivered." },
              { icon: "Track Delivery", title: "Track Delivery", desc: "Real-time tracking from vendor to your door." },
            ].map((step) => (
              <div key={step.title}>
                <h3 className="font-semibold mb-2">{step.title}</h3>
                <p className="text-gray-600 text-sm">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
