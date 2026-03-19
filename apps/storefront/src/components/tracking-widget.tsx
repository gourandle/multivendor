"use client"

import { useState } from "react"

type TrackingEvent = {
  event: string
  description: string
  location?: string
  timestamp: string
}

type TrackingWidgetProps = {
  trackingNumber: string
  orderId: string
}

const STATUS_LABELS: Record<string, string> = {
  pending: "Order Processing",
  created: "Shipment Created",
  purchased: "Label Printed",
  in_transit: "In Transit",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  failed: "Delivery Failed",
}

export function TrackingWidget({ trackingNumber, orderId }: TrackingWidgetProps) {
  const [events, setEvents] = useState<TrackingEvent[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)

  const loadTracking = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL}/store/orders/${orderId}/tracking`,
        { credentials: "include" }
      )
      if (!response.ok) throw new Error("Failed to load tracking")
      const data = await response.json()
      setEvents(data.events || [])
      setLoaded(true)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-white border rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold">Track Your Order</h3>
          <p className="text-sm text-gray-500">
            Tracking: <code className="text-xs bg-gray-100 px-1 rounded">{trackingNumber}</code>
          </p>
        </div>
        {!loaded && (
          <button
            onClick={loadTracking}
            disabled={loading}
            className="px-4 py-2 bg-black text-white text-sm rounded-lg hover:bg-gray-800 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Track"}
          </button>
        )}
      </div>

      {error && (
        <div className="text-sm text-red-600 bg-red-50 p-3 rounded">{error}</div>
      )}

      {events.length > 0 && (
        <div className="space-y-3 mt-4">
          {events.map((event, i) => (
            <div key={i} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className={`w-3 h-3 rounded-full ${i === 0 ? "bg-green-500" : "bg-gray-300"}`} />
                {i < events.length - 1 && (
                  <div className="w-0.5 h-full bg-gray-200 mt-1" />
                )}
              </div>
              <div className="pb-4">
                <p className="font-medium text-sm">
                  {STATUS_LABELS[event.event] || event.event}
                </p>
                <p className="text-xs text-gray-500">{event.description}</p>
                {event.location && (
                  <p className="text-xs text-gray-400">{event.location}</p>
                )}
                <p className="text-xs text-gray-400 mt-1">
                  {new Date(event.timestamp).toLocaleString("en-GB")}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {loaded && events.length === 0 && (
        <p className="text-sm text-gray-500 mt-2">
          No tracking events yet. Check back soon.
        </p>
      )}
    </div>
  )
}
