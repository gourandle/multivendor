import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { KARRIO_MODULE } from "../../../modules/karrio"

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const payload = req.body as any

  console.log("Karrio webhook received:", payload.event, payload.tracking_number)

  try {
    const karrioService = req.scope.resolve(KARRIO_MODULE)

    if (payload.shipment_id) {
      await karrioService.updateShipmentStatus(
        payload.shipment_id,
        payload.status || payload.event
      )
    }

    // If delivered, trigger escrow release
    if (payload.status === "delivered" || payload.event === "DELIVERED") {
      const shipments = await karrioService.listKarrioShipments({
        karrio_shipment_id: payload.shipment_id,
      })

      if (shipments.length > 0) {
        const orderId = shipments[0].order_id
        const vendorId = shipments[0].vendor_id
        console.log(`Order ${orderId} delivered - triggering escrow release for vendor ${vendorId}`)
        // The order.completed event subscriber will handle the actual release
        // Here we just log; in production, emit an event or call a workflow
      }
    }

    return res.json({ received: true })
  } catch (err: any) {
    console.error("Error processing Karrio webhook:", err)
    return res.status(500).json({ error: "Webhook processing failed" })
  }
}
