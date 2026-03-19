import multer from "multer"
import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

// Store file in memory for processing
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (_req, file, cb) => {
    const allowedMimeTypes = [
      "text/csv",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/octet-stream",
    ]
    const allowedExtensions = [".csv", ".xls", ".xlsx"]
    const ext = file.originalname.split(".").pop()?.toLowerCase()

    if (
      allowedMimeTypes.includes(file.mimetype) ||
      (ext && allowedExtensions.includes(`.${ext}`))
    ) {
      cb(null, true)
    } else {
      cb(new Error("Invalid file type. Please upload a CSV or Excel file."))
    }
  },
})

export const config = {
  routes: [
    {
      matcher: "/vendor/inventory/upload",
      middlewares: [upload.single("file")],
    },
  ],
}
