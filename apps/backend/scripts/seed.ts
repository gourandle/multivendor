import { ExecArgs } from "@medusajs/framework/types"
import { COMMISSION_MODULE } from "../src/modules/commission"

export default async function seed({ container }: ExecArgs) {
  console.log("Seeding marketplace database...")

  const commissionService = container.resolve(COMMISSION_MODULE)

  // Set default commission rate (10%)
  const existingDefaults = await commissionService.listCommissionRates({
    is_default: true,
  })

  if (existingDefaults.length === 0) {
    await commissionService.createCommissionRates({
      vendor_id: "default",
      rate_percent: 10,
      is_default: true,
    })
    console.log("Default commission rate set to 10%")
  }

  // Create admin user
  const userModuleService = container.resolve("userModuleService")
  const authIdentityModuleService = container.resolve("authIdentityModuleService")

  const adminEmail = "admin@marketplace.com"
  const adminPassword = process.env.ADMIN_PASSWORD || "supersecret123"

  const existingUsers = await userModuleService.listUsers({ email: adminEmail })

  if (existingUsers.length === 0) {
    const admin = await userModuleService.createUsers({
      email: adminEmail,
      first_name: "Platform",
      last_name: "Admin",
    })

    await authIdentityModuleService.createAuthIdentities({
      provider_identities: [
        {
          provider: "emailpass",
          entity_id: adminEmail,
          provider_metadata: {
            password: adminPassword,
          },
        },
      ],
      app_metadata: {
        user_id: admin.id,
      },
    })

    console.log(`Admin created: ${adminEmail} / ${adminPassword}`)
  }

  // Create default region (UK)
  const regionModuleService = container.resolve("regionModuleService")
  const existingRegions = await regionModuleService.listRegions({})

  if (existingRegions.length === 0) {
    await regionModuleService.createRegions({
      name: "United Kingdom",
      currency_code: "gbp",
      countries: ["gb"],
    })
    console.log("UK region created")
  }

  console.log("Seed complete!")
}
