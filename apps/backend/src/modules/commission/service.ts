import { MedusaService } from "@medusajs/framework/utils"
import { CommissionRate, CommissionRecord } from "./models/commission-rate"

type CommissionOptions = {
  defaultCommissionPercent: number
}

type CommissionCalculation = {
  transferAmount: number
  applicationFee: number
  commissionPercent: number
}

export class CommissionModuleService extends MedusaService({
  CommissionRate,
  CommissionRecord,
}) {
  private defaultCommissionPercent: number

  constructor(
    {},
    options: CommissionOptions
  ) {
    super(...arguments)
    this.defaultCommissionPercent = options.defaultCommissionPercent ?? 10
  }

  async getVendorCommissionRate(vendorId: string): Promise<number> {
    const rates = await this.listCommissionRates(
      { vendor_id: vendorId },
      { take: 1 }
    )

    if (rates.length > 0) {
      return rates[0].rate_percent
    }

    // Fall back to default rate
    const defaults = await this.listCommissionRates(
      { is_default: true },
      { take: 1 }
    )

    return defaults.length > 0
      ? defaults[0].rate_percent
      : this.defaultCommissionPercent
  }

  async calculate(
    orderId: string,
    orderTotal: number,
    vendorId: string
  ): Promise<CommissionCalculation> {
    const commissionPercent = await this.getVendorCommissionRate(vendorId)
    const applicationFee = Math.round(orderTotal * (commissionPercent / 100))
    const transferAmount = orderTotal - applicationFee

    return {
      transferAmount,
      applicationFee,
      commissionPercent,
    }
  }

  async recordCommission(data: {
    orderId: string
    vendorId: string
    orderTotal: number
    commissionAmount: number
    vendorPayout: number
    commissionPercent: number
  }): Promise<InstanceType<typeof CommissionRecord>> {
    return this.createCommissionRecords({
      order_id: data.orderId,
      vendor_id: data.vendorId,
      order_total: data.orderTotal,
      commission_amount: data.commissionAmount,
      vendor_payout: data.vendorPayout,
      commission_percent: data.commissionPercent,
      status: "pending",
    })
  }

  async markReleased(orderId: string, stripeTransferId: string): Promise<void> {
    const records = await this.listCommissionRecords({ order_id: orderId })
    if (records.length > 0) {
      await this.updateCommissionRecords(
        { id: records[0].id },
        { status: "released", stripe_transfer_id: stripeTransferId }
      )
    }
  }

  async setVendorRate(vendorId: string, ratePercent: number): Promise<void> {
    const existing = await this.listCommissionRates({ vendor_id: vendorId })
    if (existing.length > 0) {
      await this.updateCommissionRates(
        { id: existing[0].id },
        { rate_percent: ratePercent }
      )
    } else {
      await this.createCommissionRates({
        vendor_id: vendorId,
        rate_percent: ratePercent,
        is_default: false,
      })
    }
  }
}
