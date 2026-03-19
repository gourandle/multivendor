import { model } from "@medusajs/framework/utils"

const CommissionRate = model.define("commission_rate", {
  id: model.id().primaryKey(),
  vendor_id: model.text().searchable(),
  rate_percent: model.float(),
  is_default: model.boolean().default(false),
  created_at: model.dateTime(),
  updated_at: model.dateTime(),
})

const CommissionRecord = model.define("commission_record", {
  id: model.id().primaryKey(),
  order_id: model.text().searchable(),
  vendor_id: model.text().searchable(),
  order_total: model.bigNumber(),
  commission_amount: model.bigNumber(),
  vendor_payout: model.bigNumber(),
  commission_percent: model.float(),
  stripe_transfer_id: model.text().nullable(),
  status: model.enum(["pending", "released", "failed"]).default("pending"),
  created_at: model.dateTime(),
  updated_at: model.dateTime(),
})

export { CommissionRate, CommissionRecord }
