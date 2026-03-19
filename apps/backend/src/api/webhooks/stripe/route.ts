import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import Stripe from "stripe"

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: "2024-12-18.acacia",
  })

  const sig = req.headers["stripe-signature"] as string
  let event: Stripe.Event

  try {
    // Verify webhook signature
    event = stripe.webhooks.constructEvent(
      (req as any).rawBody || req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    )
  } catch (err: any) {
    console.error("Stripe webhook signature verification failed:", err.message)
    return res.status(400).json({ error: `Webhook Error: ${err.message}` })
  }

  try {
    switch (event.type) {
      case "payment_intent.succeeded": {
        const paymentIntent = event.data.object as Stripe.PaymentIntent
        console.log("Payment succeeded:", paymentIntent.id, "Order:", paymentIntent.metadata.order_id)
        // Payment is held - will be released when order is completed
        break
      }

      case "payment_intent.payment_failed": {
        const paymentIntent = event.data.object as Stripe.PaymentIntent
        console.error("Payment failed:", paymentIntent.id)
        // Handle failed payment - notify customer, update order status
        break
      }

      case "account.updated": {
        // Vendor completed Stripe Connect onboarding
        const account = event.data.object as Stripe.Account
        if (account.charges_enabled && account.payouts_enabled) {
          console.log("Vendor Stripe account fully onboarded:", account.id)
          // Update vendor record to mark as payment-ready
        }
        break
      }

      case "transfer.created": {
        const transfer = event.data.object as Stripe.Transfer
        console.log("Transfer to vendor created:", transfer.id, "Amount:", transfer.amount)
        break
      }

      case "transfer.failed": {
        const transfer = event.data.object as Stripe.Transfer
        console.error("Transfer to vendor failed:", transfer.id)
        // Alert ops team, retry or handle manually
        break
      }

      default:
        console.log("Unhandled Stripe event:", event.type)
    }

    return res.json({ received: true })
  } catch (err: any) {
    console.error("Error processing Stripe webhook:", err)
    return res.status(500).json({ error: "Webhook processing failed" })
  }
}
