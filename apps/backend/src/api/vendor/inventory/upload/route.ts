import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { validateAndParseFile } from "../../../../utils/csv-parser"
import { processCsvUploadWorkflow } from "../../../../workflows/process-csv-upload"

// Multer is set up in middleware.ts for this route
export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const file = (req as any).file as Express.Multer.File | undefined

  if (!file) {
    return res.status(400).json({ error: "No file uploaded" })
  }

  // Validate file size (max 10MB)
  if (file.size > 10 * 1024 * 1024) {
    return res.status(400).json({ error: "File too large. Maximum size is 10MB." })
  }

  try {
    const { rows, errors: parseErrors } = validateAndParseFile(
      file.buffer,
      file.mimetype,
      file.originalname
    )

    if (rows.length === 0) {
      return res.status(400).json({
        error: "No valid rows found in file",
        parseErrors,
      })
    }

    // Get vendor ID from auth context (vendor must be authenticated)
    const vendorId = req.auth_context?.actor_id
    if (!vendorId) {
      return res.status(401).json({ error: "Vendor authentication required" })
    }

    // Store the original file in Supabase Storage for audit
    const fileService = req.scope.resolve("fileModuleService") as any
    const uploadedFile = await fileService.upload({
      filename: `vendors/${vendorId}/uploads/${Date.now()}_${file.originalname}`,
      mimeType: file.mimetype,
      content: file.buffer.toString("base64"),
    })

    // Run the CSV processing workflow
    const { result } = await processCsvUploadWorkflow(req.scope).run({
      input: {
        vendorId,
        rows,
      },
    })

    return res.json({
      success: true,
      totalRows: rows.length,
      parseErrors: parseErrors.length > 0 ? parseErrors : undefined,
      result,
      uploadedFile: uploadedFile?.url,
    })
  } catch (err: any) {
    return res.status(500).json({
      error: err.message || "Failed to process file",
    })
  }
}
