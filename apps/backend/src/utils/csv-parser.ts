import { parse } from "csv-parse/sync"
import * as XLSX from "xlsx"

export type InventoryRow = {
  title: string
  sku: string
  price: number
  stock_quantity: number
  description?: string
  category?: string
  weight_grams?: number
  image_url?: string
  barcode?: string
}

export type ParseResult = {
  rows: InventoryRow[]
  errors: Array<{ row: number; message: string }>
}

const REQUIRED_COLUMNS = ["title", "sku", "price", "stock_quantity"]

export function parseCsvBuffer(buffer: Buffer): InventoryRow[] {
  const records = parse(buffer, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    cast: (value, context) => {
      if (["price", "stock_quantity", "weight_grams"].includes(context.column as string)) {
        return Number(value)
      }
      return value
    },
  })
  return records
}

export function parseExcelBuffer(buffer: Buffer): InventoryRow[] {
  const workbook = XLSX.read(buffer, { type: "buffer" })
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
  const data = XLSX.utils.sheet_to_json<Record<string, any>>(firstSheet, {
    defval: null,
  })

  return data.map((row) => ({
    title: String(row["title"] || row["Title"] || row["Product Name"] || ""),
    sku: String(row["sku"] || row["SKU"] || ""),
    price: Number(row["price"] || row["Price"] || 0),
    stock_quantity: Number(row["stock_quantity"] || row["Stock"] || row["Quantity"] || 0),
    description: String(row["description"] || row["Description"] || ""),
    category: String(row["category"] || row["Category"] || ""),
    weight_grams: Number(row["weight_grams"] || row["Weight (grams)"] || 0),
    image_url: String(row["image_url"] || row["Image URL"] || ""),
    barcode: String(row["barcode"] || row["Barcode"] || row["EAN"] || ""),
  }))
}

export function validateAndParseFile(
  buffer: Buffer,
  mimetype: string,
  originalname: string
): ParseResult {
  let rows: InventoryRow[] = []

  const ext = originalname.split(".").pop()?.toLowerCase()
  const isExcel =
    mimetype.includes("spreadsheet") ||
    mimetype.includes("excel") ||
    ext === "xlsx" ||
    ext === "xls"
  const isCsv = mimetype === "text/csv" || ext === "csv"

  if (isExcel) {
    rows = parseExcelBuffer(buffer)
  } else if (isCsv) {
    rows = parseCsvBuffer(buffer)
  } else {
    throw new Error(
      `Unsupported file type: ${mimetype}. Upload a CSV or Excel (.xlsx/.xls) file.`
    )
  }

  const errors: ParseResult["errors"] = []

  rows.forEach((row, index) => {
    const rowNum = index + 2 // Account for header row + 1-indexed
    REQUIRED_COLUMNS.forEach((col) => {
      const val = row[col as keyof InventoryRow]
      if (val === undefined || val === null || val === "") {
        errors.push({ row: rowNum, message: `Missing required column: ${col}` })
      }
    })

    if (row.price && row.price < 0) {
      errors.push({ row: rowNum, message: "Price cannot be negative" })
    }
    if (row.stock_quantity && row.stock_quantity < 0) {
      errors.push({ row: rowNum, message: "Stock quantity cannot be negative" })
    }
  })

  return { rows, errors }
}
