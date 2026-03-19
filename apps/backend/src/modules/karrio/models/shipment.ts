import { model } from "@medusajs/framework/utils"

const KarrioShipment = model.define("karrio_shipment", {
  id: model.id().primaryKey(),
  order_id: model.text().searchable(),
  vendor_id: model.text().searchable(),
  karrio_shipment_id: model.text().nullable(),
  tracking_number: model.text().nullable(),
  tracking_url: model.text().nullable(),
  carrier_name: model.text().nullable(),
  carrier_id: model.text().nullable(),
  service: model.text().nullable(),
  label_url: model.text().nullable(),
  status: model
    .enum([
      "pending",
      "created",
      "purchased",
      "in_transit",
      "out_for_delivery",
      "delivered",
      "failed",
    ])
    .default("pending"),
  estimated_delivery: model.dateTime().nullable(),
  // Sender (vendor)
  shipper_name: model.text().nullable(),
  shipper_address: model.text().nullable(),
  shipper_city: model.text().nullable(),
  shipper_postcode: model.text().nullable(),
  shipper_country: model.text().nullable(),
  // Recipient (customer)
  recipient_name: model.text().nullable(),
  recipient_address: model.text().nullable(),
  recipient_city: model.text().nullable(),
  recipient_postcode: model.text().nullable(),
  recipient_country: model.text().nullable(),
  // Package
  weight_grams: model.number().nullable(),
  created_at: model.dateTime(),
  updated_at: model.dateTime(),
})

export { KarrioShipment }
