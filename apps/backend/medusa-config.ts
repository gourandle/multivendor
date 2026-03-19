import { defineConfig, loadEnv } from "@medusajs/framework/utils"

loadEnv(process.env.NODE_ENV || "development", process.cwd())

module.exports = defineConfig({
  projectConfig: {
    // Supabase Transaction Pooler connection (port 6543)
    databaseUrl: process.env.DATABASE_URL,
    databaseDriverOptions: {
      connection: {
        ssl: { rejectUnauthorized: false },
      },
    },
    redisUrl: process.env.REDIS_URL,
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET || "supersecret",
      cookieSecret: process.env.COOKIE_SECRET || "supersecret",
    },
  },
  admin: {
    // Serve the admin dashboard from the backend
    backendUrl: process.env.BACKEND_URL || "http://localhost:9000",
  },
  modules: [
    // ── File Storage: Supabase Storage (S3-compatible) ──────────────────
    {
      resolve: "@medusajs/file",
      options: {
        providers: [
          {
            resolve: "@medusajs/file-s3",
            id: "s3",
            options: {
              file_url: process.env.SUPABASE_STORAGE_URL,
              access_key_id: process.env.SUPABASE_STORAGE_KEY,
              secret_access_key: process.env.SUPABASE_STORAGE_SECRET,
              region: process.env.SUPABASE_STORAGE_REGION || "auto",
              bucket: process.env.SUPABASE_STORAGE_BUCKET || "product-images",
              endpoint: process.env.SUPABASE_S3_ENDPOINT,
              // Force path-style for Supabase S3 compatibility
              additional_client_config: {
                forcePathStyle: true,
              },
            },
          },
        ],
      },
    },

    // ── Payment: Stripe Connect ──────────────────────────────────────────
    {
      resolve: "@medusajs/payment",
      options: {
        providers: [
          {
            resolve: "@medusajs/payment-stripe",
            id: "stripe",
            options: {
              apiKey: process.env.STRIPE_SECRET_KEY,
              webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
              // Capture payment manually - held in escrow until delivery
              capture: false,
            },
          },
        ],
      },
    },

    // ── Email Notifications (Resend) ─────────────────────────────────────
    {
      resolve: "@medusajs/notification",
      options: {
        providers: [
          {
            resolve: "./src/modules/notification-resend",
            id: "resend",
            options: {
              apiKey: process.env.RESEND_API_KEY,
              from: process.env.EMAIL_FROM || "noreply@marketplace.com",
            },
          },
        ],
      },
    },

    // ── Karrio Logistics (custom module) ─────────────────────────────────
    {
      resolve: "./src/modules/karrio",
      options: {
        apiUrl: process.env.KARRIO_API_URL,
        apiKey: process.env.KARRIO_API_KEY,
      },
    },

    // ── Commission Tracking (custom module) ──────────────────────────────
    {
      resolve: "./src/modules/commission",
      options: {
        defaultCommissionPercent: Number(process.env.PLATFORM_COMMISSION_PERCENT) || 10,
      },
    },
  ],
})
