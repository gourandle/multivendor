import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { releaseEscrowWorkflow } from "../workflows/release-escrow"

export default async function orderCompletedHandler({
  event,
  container,
}: SubscriberArgs<{ id: string }>) {
  const orderId = event.data.id

  try {
    // Fetch order details to get vendor info and total
    const orderModuleService = container.resolve("orderModuleService")
    const order = await orderModuleService.retrieveOrder(orderId, {
      relations: ["items", "metadata"],
    })

    // Get vendor Stripe account from order metadata
    const vendorId = order.metadata?.vendor_id as string
    const vendorStripeAccountId = order.metadata?.vendor_stripe_account_id as string

    if (!vendorStripeAccountId) {
      console.error(`No Stripe account found for vendor ${vendorId}, order ${orderId}`)
      return
    }

    // Release escrow: calculate commission and transfer to vendor
    await releaseEscrowWorkflow(container).run({
      input: {
        orderId,
        vendorId,
        vendorStripeAccountId,
        // Order total in cents
        orderTotalCents: order.total,
      },
    })

    console.log(`Escrow released for order ${orderId}, vendor ${vendorId}`)
  } catch (err: any) {
    console.error(`Failed to release escrow for order ${orderId}:`, err)
    // In production: alert ops team via email/Slack
  }
}

export const config: SubscriberConfig = {
  event: "order.completed",
}
