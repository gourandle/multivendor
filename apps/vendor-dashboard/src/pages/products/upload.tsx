import { useState, useCallback } from "react"
import { apiClient } from "../../lib/api-client"

type UploadResult = {
  totalRows: number
  result: {
    created: number
    updated: number
    failed: number
    errors: Array<{ sku: string; error: string }>
  }
  parseErrors?: Array<{ row: number; message: string }>
}

export function UploadInventoryPage() {
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState<UploadResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [dragActive, setDragActive] = useState(false)

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(false)
    const dropped = e.dataTransfer.files[0]
    if (dropped) setFile(dropped)
  }, [])

  const handleUpload = async () => {
    if (!file) return
    setUploading(true)
    setError(null)
    setResult(null)

    try {
      const data = await apiClient.uploadInventory(file)
      setResult(data)
    } catch (err: any) {
      setError(err.message || "Upload failed")
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-2">Upload Inventory</h1>
      <p className="text-gray-500 mb-6">
        Upload a CSV or Excel file to add or update your products in bulk.
      </p>

      {/* Template Download */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 text-sm">
        <p className="font-medium text-blue-800 mb-1">Required columns:</p>
        <code className="text-blue-700">
          title, sku, price, stock_quantity, description, category, weight_grams, image_url
        </code>
        <br />
        <a
          href="/inventory-template.csv"
          download
          className="text-blue-600 underline mt-2 inline-block"
        >
          Download CSV Template
        </a>
      </div>

      {/* Drop Zone */}
      <div
        onDragEnter={() => setDragActive(true)}
        onDragLeave={() => setDragActive(false)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-xl p-12 text-center transition-colors ${
          dragActive
            ? "border-blue-400 bg-blue-50"
            : file
            ? "border-green-400 bg-green-50"
            : "border-gray-300 bg-gray-50"
        }`}
      >
        {file ? (
          <div>
            <p className="text-green-700 font-medium">{file.name}</p>
            <p className="text-sm text-gray-500 mt-1">
              {(file.size / 1024).toFixed(1)} KB
            </p>
            <button
              onClick={() => setFile(null)}
              className="mt-2 text-sm text-red-500 underline"
            >
              Remove
            </button>
          </div>
        ) : (
          <div>
            <p className="text-gray-500 mb-2">Drag &amp; drop your CSV or Excel file here</p>
            <p className="text-sm text-gray-400">or</p>
            <label className="mt-2 inline-block cursor-pointer">
              <span className="px-4 py-2 bg-white border rounded-lg text-sm font-medium hover:bg-gray-50">
                Browse files
              </span>
              <input
                type="file"
                accept=".csv,.xls,.xlsx"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) setFile(f)
                }}
              />
            </label>
          </div>
        )}
      </div>

      {file && !uploading && !result && (
        <button
          onClick={handleUpload}
          className="mt-4 w-full py-3 bg-black text-white rounded-lg font-medium hover:bg-gray-800"
        >
          Upload {file.name}
        </button>
      )}

      {uploading && (
        <div className="mt-4 text-center py-6">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-black mb-2" />
          <p className="text-gray-600">Processing your file...</p>
        </div>
      )}

      {error && (
        <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700 font-medium">Upload failed</p>
          <p className="text-red-600 text-sm mt-1">{error}</p>
        </div>
      )}

      {result && (
        <div className="mt-4 space-y-4">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <p className="font-semibold text-green-800">Upload Complete</p>
            <div className="grid grid-cols-3 gap-4 mt-3 text-center">
              <div>
                <p className="text-2xl font-bold text-green-700">{result.result.created}</p>
                <p className="text-xs text-gray-500">Created</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-blue-700">{result.result.updated}</p>
                <p className="text-xs text-gray-500">Updated</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-red-700">{result.result.failed}</p>
                <p className="text-xs text-gray-500">Failed</p>
              </div>
            </div>
          </div>

          {result.result.errors.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="font-medium text-red-800 mb-2">Row Errors:</p>
              <ul className="space-y-1">
                {result.result.errors.map((e, i) => (
                  <li key={i} className="text-sm text-red-700">
                    SKU <code>{e.sku}</code>: {e.error}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button
            onClick={() => {
              setResult(null)
              setFile(null)
            }}
            className="w-full py-2 border rounded-lg text-sm font-medium hover:bg-gray-50"
          >
            Upload Another File
          </button>
        </div>
      )}
    </div>
  )
}
