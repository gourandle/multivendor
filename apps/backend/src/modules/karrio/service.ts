import { MedusaService } from "@medusajs/framework/utils"
import { KarrioShipment } from "./models/shipment"

type KarrioOptions = {
  apiUrl: string
  apiKey: string
}

type CreateShipmentInput = {
  orderId: string
  vendorId: string
  shipper: {
    name: string
    address: string
    city: string
    postcode: string
    country: string
    phone?: string
    email?: string
  }
  recipient: {
    name: string
    address: string
    city: string
    postcode: string
    country: string
    phone?: string
    email?: string
  }
  parcel: {
    weightGrams: number
    lengthCm?: number
    widthCm?: number
    heightCm?: number
  }
  carrierIds?: string[]
}

type TrackingEvent = {
  event: string
  description: string
  location?: string
  timestamp: string
}

export class KarrioModuleService extends MedusaService({
  KarrioShipment,
}) {
  private apiUrl: string
  private headers: Record<string, string>

  constructor({}, options: KarrioOptions) {
    super(...arguments)
    this.apiUrl = options.apiUrl?.replace(/\/$/, "") || ""
    this.headers = {
      Authorization: `Token ${options.apiKey}`,
      "Content-Type": "application/json",
    }
  }

  private async fetch<T>(path: string, init?: RequestInit): Promise<T> {
    const url = `${this.apiUrl}/v1${path}`
    const response = await fetch(url, {
      ...init,
      headers: { ...this.headers, ...(init?.headers as Record<string, string>) },
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Karrio API error ${response.status}: ${error}`)
    }

    return response.json() as Promise<T>
  }

  async getRates(input: CreateShipmentInput) {
    const payload = this.buildShipmentPayload(input)
    return this.fetch("/proxy/rates", {
      method: "POST",
      body: JSON.stringify(payload),
    })
  }

  async createShipment(input: CreateShipmentInput): Promise<any> {
    const payload = this.buildShipmentPayload(input)
    const karrioshpmt = await this.fetch<any>("/shipments", {
      method: "POST",
      body: JSON.stringify(payload),
    })

    // Save to our DB
    const shipment = await this.createKarrioShipments({
      order_id: input.orderId,
      vendor_id: input.vendorId,
      karrio_shipment_id: karrioshpmt.id,
      status: "created",
      shipper_name: input.shipper.name,
      shipper_address: input.shipper.address,
      shipper_city: input.shipper.city,
      shipper_postcode: input.shipper.postcode,
      shipper_country: input.shipper.country,
      recipient_name: input.recipient.name,
      recipient_address: input.recipient.address,
      recipient_city: input.recipient.city,
      recipient_postcode: input.recipient.postcode,
      recipient_country: input.recipient.country,
      weight_grams: input.parcel.weightGrams,
    })

    return { shipment, karrioShipment: karrioshpmt }
  }

  async purchaseLabel(shipmentId: string, selectedRateId: string): Promise<any> {
    const shipments = await this.listKarrioShipments({ id: shipmentId })
    if (!shipments.length) throw new Error(`Shipment ${shipmentId} not found`)

    const local = shipments[0]
    const label = await this.fetch<any>(
      `/shipments/${local.karrio_shipment_id}/purchase`,
      {
        method: "POST",
        body: JSON.stringify({ selected_rate_id: selectedRateId }),
      }
    )

    await this.updateKarrioShipments(
      { id: shipmentId },
      {
        tracking_number: label.tracking_number,
        tracking_url: label.tracking_url,
        label_url: label.label_url,
        carrier_name: label.carrier_name,
        status: "purchased",
      }
    )

    // Register tracker for webhook callbacks
    if (label.tracking_number) {
      await this.createTracker(label.tracking_number, label.carrier_id)
    }

    return label
  }

  async getTracking(trackingNumber: string): Promise<TrackingEvent[]> {
    const tracker = await this.fetch<any>(`/trackers/${trackingNumber}`)
    return (tracker.events || []).map((e: any) => ({
      event: e.event,
      description: e.description,
      location: e.location,
      timestamp: e.date,
    }))
  }

  async createTracker(trackingNumber: string, carrierId: string): Promise<void> {
    await this.fetch("/trackers", {
      method: "POST",
      body: JSON.stringify({
        tracking_number: trackingNumber,
        carrier_id: carrierId,
      }),
    })
  }

  async updateShipmentStatus(
    karrioShipmentId: string,
    status: string
  ): Promise<void> {
    const statusMap: Record<string, string> = {
      in_transit: "in_transit",
      out_for_delivery: "out_for_delivery",
      delivered: "delivered",
      delivery_failed: "failed",
    }

    const mappedStatus = statusMap[status]
    if (!mappedStatus) return

    const shipments = await this.listKarrioShipments({
      karrio_shipment_id: karrioShipmentId,
    })

    if (shipments.length > 0) {
      await this.updateKarrioShipments(
        { id: shipments[0].id },
        { status: mappedStatus as any }
      )
    }
  }

  private buildShipmentPayload(input: CreateShipmentInput) {
    return {
      shipper: {
        company_name: input.shipper.name,
        address_line1: input.shipper.address,
        city: input.shipper.city,
        postal_code: input.shipper.postcode,
        country_code: input.shipper.country,
        phone_number: input.shipper.phone,
        email: input.shipper.email,
      },
      recipient: {
        person_name: input.recipient.name,
        address_line1: input.recipient.address,
        city: input.recipient.city,
        postal_code: input.recipient.postcode,
        country_code: input.recipient.country,
        phone_number: input.recipient.phone,
        email: input.recipient.email,
      },
      parcels: [
        {
          weight: input.parcel.weightGrams / 1000,
          weight_unit: "KG",
          dimension_unit: "CM",
          ...(input.parcel.lengthCm && { length: input.parcel.lengthCm }),
          ...(input.parcel.widthCm && { width: input.parcel.widthCm }),
          ...(input.parcel.heightCm && { height: input.parcel.heightCm }),
        },
      ],
      ...(input.carrierIds && { carrier_ids: input.carrierIds }),
    }
  }
}
