import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"

export default async function orderPlacedHandler({
  event,
  container,
}: SubscriberArgs<{ id: string }>) {
  const orderId = event.data.id
  console.log(`Order placed: ${orderId} - payment held in escrow`)

  // Payment is already captured/held by Stripe via the payment module
  // No additional action needed here - funds sit in platform Stripe balance
  // until order.completed fires
}

export const config: SubscriberConfig = {
  event: "order.placed",
}
