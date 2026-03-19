import {
  createWorkflow,
  createStep,
  StepResponse,
} from "@medusajs/framework/workflows-sdk"
import { KARRIO_MODULE } from "../modules/karrio"

type CreateShipmentInput = {
  orderId: string
  vendorId: string
  shipper: {
    name: string
    address: string
    city: string
    postcode: string
    country: string
    phone?: string
    email?: string
  }
  recipient: {
    name: string
    address: string
    city: string
    postcode: string
    country: string
    phone?: string
    email?: string
  }
  parcel: {
    weightGrams: number
    lengthCm?: number
    widthCm?: number
    heightCm?: number
  }
  selectedCarrierIds?: string[]
}

const getRatesStep = createStep(
  "get-shipping-rates",
  async (input: CreateShipmentInput, { container }) => {
    const karrioService = container.resolve(KARRIO_MODULE)
    const rates = await karrioService.getRates({
      orderId: input.orderId,
      vendorId: input.vendorId,
      shipper: input.shipper,
      recipient: input.recipient,
      parcel: input.parcel,
      carrierIds: input.selectedCarrierIds,
    })
    return new StepResponse({ rates })
  }
)

const createShipmentRecordStep = createStep(
  "create-shipment-record",
  async (input: CreateShipmentInput, { container }) => {
    const karrioService = container.resolve(KARRIO_MODULE)
    const { shipment, karrioShipment } = await karrioService.createShipment({
      orderId: input.orderId,
      vendorId: input.vendorId,
      shipper: input.shipper,
      recipient: input.recipient,
      parcel: input.parcel,
      carrierIds: input.selectedCarrierIds,
    })

    return new StepResponse(
      { shipmentId: shipment.id, karrioShipmentId: karrioShipment.id },
      { shipmentId: shipment.id }
    )
  },
  // Compensation: delete the local shipment record if workflow fails
  async ({ shipmentId }, { container }) => {
    const karrioService = container.resolve(KARRIO_MODULE)
    await karrioService.deleteKarrioShipments({ id: shipmentId })
  }
)

export const createVendorShipmentWorkflow = createWorkflow(
  "create-vendor-shipment",
  function (input: CreateShipmentInput) {
    const { rates } = getRatesStep(input)
    const { shipmentId, karrioShipmentId } = createShipmentRecordStep(input)

    return { shipmentId, karrioShipmentId, rates }
  }
)
