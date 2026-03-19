import {
  createWorkflow,
  createStep,
  StepResponse,
} from "@medusajs/framework/workflows-sdk"

type ProcessCsvInput = {
  vendorId: string
  rows: Array<{
    title: string
    sku: string
    price: number
    stock_quantity: number
    description?: string
    category?: string
    weight_grams?: number
    image_url?: string
  }>
}

type ProcessResult = {
  created: number
  updated: number
  failed: number
  errors: Array<{ sku: string; error: string }>
}

const upsertProductsStep = createStep(
  "upsert-products-from-csv",
  async (input: ProcessCsvInput, { container }): Promise<StepResponse<ProcessResult>> => {
    const productModuleService = container.resolve("productModuleService")
    const inventoryModuleService = container.resolve("inventoryModuleService")

    let created = 0
    let updated = 0
    let failed = 0
    const errors: ProcessResult["errors"] = []

    for (const row of input.rows) {
      try {
        // Check if product with this SKU exists for this vendor
        const existing = await productModuleService.listProducts({
          // Filter by vendor metadata + SKU
        })

        if (existing.length > 0) {
          // Update existing variant
          const product = existing[0]
          const variant = product.variants?.[0]

          if (variant) {
            await productModuleService.updateProductVariants({
              id: variant.id,
              prices: [{ amount: Math.round(row.price * 100), currency_code: "gbp" }],
            })

            // Update inventory level
            const inventoryItems = await inventoryModuleService.listInventoryItems({
              sku: row.sku,
            })

            if (inventoryItems.length > 0) {
              await inventoryModuleService.updateInventoryLevels({
                inventory_item_id: inventoryItems[0].id,
                location_id: `vendor_${input.vendorId}`,
                stocked_quantity: row.stock_quantity,
              })
            }

            updated++
          }
        } else {
          // Create new product
          const product = await productModuleService.createProducts({
            title: row.title,
            description: row.description,
            metadata: {
              vendor_id: input.vendorId,
              weight_grams: row.weight_grams,
            },
            variants: [
              {
                title: "Default",
                sku: row.sku,
                barcode: null,
                inventory_quantity: row.stock_quantity,
                prices: [
                  {
                    amount: Math.round(row.price * 100),
                    currency_code: "gbp",
                  },
                ],
              },
            ],
          })

          // Create inventory item
          const inventoryItem = await inventoryModuleService.createInventoryItems({
            sku: row.sku,
            title: row.title,
          })

          // Set stock level at vendor location
          await inventoryModuleService.createInventoryLevels({
            inventory_item_id: inventoryItem.id,
            location_id: `vendor_${input.vendorId}`,
            stocked_quantity: row.stock_quantity,
          })

          created++
        }
      } catch (err: any) {
        failed++
        errors.push({ sku: row.sku, error: err.message })
      }
    }

    return new StepResponse({ created, updated, failed, errors })
  }
)

export const processCsvUploadWorkflow = createWorkflow(
  "process-csv-upload",
  function (input: ProcessCsvInput) {
    const result = upsertProductsStep(input)
    return result
  }
)
