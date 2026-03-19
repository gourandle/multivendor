import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { KARRIO_MODULE } from "../modules/karrio"

export default async function shipmentUpdatedHandler({
  event,
  container,
}: SubscriberArgs<{ shipment_id: string; status: string; tracking_number: string }>) {
  const { shipment_id, status, tracking_number } = event.data

  try {
    const karrioService = container.resolve(KARRIO_MODULE)

    if (shipment_id) {
      await karrioService.updateShipmentStatus(shipment_id, status)
    }

    console.log(
      `Shipment ${tracking_number || shipment_id} updated to status: ${status}`
    )
  } catch (err: any) {
    console.error("Failed to update shipment status:", err)
  }
}

export const config: SubscriberConfig = {
  event: "shipment.updated",
}
