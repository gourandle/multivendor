import {
  createWorkflow,
  createStep,
  StepResponse,
} from "@medusajs/framework/workflows-sdk"
import { COMMISSION_MODULE } from "../modules/commission"

type ReleaseEscrowInput = {
  orderId: string
  vendorId: string
  vendorStripeAccountId: string
  orderTotalCents: number
}

// Step 1: Calculate what the vendor gets vs platform commission
const calculateCommissionStep = createStep(
  "calculate-commission",
  async (
    input: { orderId: string; vendorId: string; orderTotalCents: number },
    { container }
  ) => {
    const commissionService = container.resolve(COMMISSION_MODULE)
    const { transferAmount, applicationFee, commissionPercent } =
      await commissionService.calculate(
        input.orderId,
        input.orderTotalCents,
        input.vendorId
      )

    // Record in our DB
    await commissionService.recordCommission({
      orderId: input.orderId,
      vendorId: input.vendorId,
      orderTotal: input.orderTotalCents,
      commissionAmount: applicationFee,
      vendorPayout: transferAmount,
      commissionPercent,
    })

    return new StepResponse({ transferAmount, applicationFee, commissionPercent })
  }
)

// Step 2: Transfer funds to vendor's Stripe Connect account
const transferToVendorStep = createStep(
  "transfer-to-vendor",
  async (
    input: {
      orderId: string
      vendorStripeAccountId: string
      transferAmount: number
    },
    { container }
  ) => {
    const stripe = (await import("stripe")).default
    const stripeClient = new stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: "2024-12-18.acacia",
    })

    const transfer = await stripeClient.transfers.create({
      amount: input.transferAmount,
      currency: "gbp",
      destination: input.vendorStripeAccountId,
      transfer_group: input.orderId,
      metadata: {
        order_id: input.orderId,
        type: "vendor_payout",
      },
    })

    return new StepResponse(
      { transferId: transfer.id },
      // Compensation data: transfer ID for reversal if later step fails
      { transferId: transfer.id }
    )
  },
  // Compensation: reverse the transfer if a later step fails
  async ({ transferId }) => {
    const stripe = (await import("stripe")).default
    const stripeClient = new stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: "2024-12-18.acacia",
    })
    await stripeClient.transfers.createReversal(transferId)
  }
)

// Step 3: Mark commission record as released
const markReleasedStep = createStep(
  "mark-commission-released",
  async (
    input: { orderId: string; transferId: string },
    { container }
  ) => {
    const commissionService = container.resolve(COMMISSION_MODULE)
    await commissionService.markReleased(input.orderId, input.transferId)
    return new StepResponse({ success: true })
  }
)

// Main workflow
export const releaseEscrowWorkflow = createWorkflow(
  "release-escrow",
  function (input: ReleaseEscrowInput) {
    const { transferAmount, applicationFee } = calculateCommissionStep({
      orderId: input.orderId,
      vendorId: input.vendorId,
      orderTotalCents: input.orderTotalCents,
    })

    const { transferId } = transferToVendorStep({
      orderId: input.orderId,
      vendorStripeAccountId: input.vendorStripeAccountId,
      transferAmount,
    })

    markReleasedStep({ orderId: input.orderId, transferId })

    return { transferId, applicationFee, transferAmount }
  }
)
