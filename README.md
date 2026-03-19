# Multi-Vendor Marketplace

A production-ready marketplace platform for local businesses with limited online presence.

## Stack

| Layer | Technology | Cost |
|-------|-----------|------|
| Marketplace core | Medusa.js v2 | Free |
| Multi-vendor | Mercur-compatible architecture | Free |
| Database | PostgreSQL via Supabase | Free tier |
| File storage | Supabase Storage | Free tier |
| Inventory management | Medusa Inventory Module | Built-in, free |
| Bulk CSV/Excel upload | Custom batch workflows | Built-in, free |
| Payments & escrow | Stripe Connect | % per transaction |
| Logistics tracking | Karrio (self-hosted) | Free |
| Hosting | Railway | ~£5/month |

## Architecture Overview

```
Customer -> Storefront (Next.js) -> Medusa Backend -> Supabase DB
                                        |
                                Stripe Connect (escrow)
                                        |
                              Karrio (logistics tracking)
                                        |
                              Vendor Dashboard (React/Vite)
```

## How the Escrow Works

1. Customer places order -> Stripe captures payment to **platform account**
2. Order is fulfilled and delivered (tracked via Karrio)
3. On `order.completed` event -> platform automatically transfers `(total - commission%)` to vendor's Stripe Connect account
4. Platform retains the commission fee

## Vendor Onboarding

1. Vendor registers on the platform
2. Vendor completes Stripe Connect Express onboarding (banking details)
3. Vendor uploads inventory via CSV/Excel or manually
4. Vendor's products go live on the marketplace

## Quick Start

### Prerequisites
- Node.js >= 20
- Yarn
- Docker (for Karrio)
- Supabase account (free)
- Stripe account with Connect enabled

### 1. Clone and setup

```bash
git clone <repo>
cd marketplace
cp .env.example .env
# Fill in your credentials in .env
yarn install
```

### 2. Set up Supabase

1. Create a new Supabase project at supabase.com
2. Copy the **Transaction Pooler** connection string (port 6543)
3. Run `infrastructure/supabase/storage-policies.sql` in the Supabase SQL editor
4. Create storage bucket named `product-images` (public) and `vendor-uploads` (private)

### 3. Set up Stripe Connect

1. Enable Stripe Connect in your Stripe dashboard
2. Set up webhooks pointing to `https://your-backend.railway.app/webhooks/stripe`
3. Subscribe to: `payment_intent.succeeded`, `payment_intent.payment_failed`, `account.updated`, `transfer.created`, `transfer.failed`

### 4. Run database migrations

```bash
cd apps/backend
yarn medusa db:setup
yarn seed
```

### 5. Start development servers

```bash
# From root
yarn dev

# Or individually:
yarn dev:backend    # http://localhost:9000
yarn dev:storefront # http://localhost:3000
yarn dev:vendor     # http://localhost:4173
```

### 6. Deploy Karrio (logistics)

```bash
cd infrastructure/karrio
cp .env.example .env
# Fill in KARRIO_SECRET_KEY and KARRIO_DB_PASSWORD
docker-compose up -d
```

## Deploying to Railway

### Backend Service
- Root directory: `apps/backend`
- Build command: `yarn install && yarn build`
- Start command: `yarn start`
- Health check: `GET /health`

### Storefront Service
- Root directory: `apps/storefront`
- Build command: `yarn install && yarn build`
- Start command: `yarn start`

### Vendor Dashboard Service
- Root directory: `apps/vendor-dashboard`
- Build command: `yarn install && yarn build`
- Start command: `yarn preview`

### Karrio Service
- Deploy as Docker service using `infrastructure/karrio/docker-compose.yml`

## CSV/Excel Upload Format

Vendors can upload inventory using CSV or Excel files with these columns:

| Column | Required | Description |
|--------|----------|-------------|
| `title` | Yes | Product name |
| `sku` | Yes | Unique product code |
| `price` | Yes | Price in GBP (e.g., 19.99) |
| `stock_quantity` | Yes | Current stock level |
| `description` | No | Product description |
| `category` | No | Category handle |
| `weight_grams` | No | Weight for shipping calculation |
| `image_url` | No | URL to import product image from |

Download the template: `scripts/inventory-template.csv`

## Commission Configuration

Set the platform commission percentage in `.env`:
```
PLATFORM_COMMISSION_PERCENT=10
```

Set per-vendor rates via the admin dashboard or the commission module service.

## Environment Variables

See `.env.example` for full documentation of all required variables.

## Project Structure

```
marketplace/
├── apps/
│   ├── backend/          # Medusa.js v2 backend
│   │   └── src/
│   │       ├── modules/  # karrio, commission
│   │       ├── workflows/ # release-escrow, create-shipment, process-csv
│   │       ├── subscribers/ # order events
│   │       └── api/      # upload endpoint, webhooks
│   ├── storefront/       # Next.js 15 customer-facing app
│   └── vendor-dashboard/ # React/Vite vendor management UI
├── infrastructure/
│   ├── karrio/           # Karrio Docker Compose
│   └── supabase/         # Storage bucket policies
└── scripts/
    ├── seed.ts           # Database seeder
    ├── setup.sh          # One-time setup script
    └── inventory-template.csv
```
