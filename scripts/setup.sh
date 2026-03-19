#!/usr/bin/env bash
# ============================================================
# Marketplace Setup Script
# Run once to initialise the project after cloning
# ============================================================
set -e

echo "Setting up Multi-Vendor Marketplace..."

# Check required tools
command -v node >/dev/null 2>&1 || { echo "Node.js >= 20 is required"; exit 1; }
command -v yarn >/dev/null 2>&1 || { echo "Yarn is required. Run: npm i -g yarn"; exit 1; }

NODE_VERSION=$(node -v | cut -d. -f1 | tr -d 'v')
if [ "$NODE_VERSION" -lt 20 ]; then
  echo "Node.js >= 20 required (found $NODE_VERSION)"
  exit 1
fi

# Copy env file if not exists
if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from .env.example - please fill in your credentials"
fi

# Install dependencies
echo "Installing dependencies..."
yarn install

# Build packages
echo "Building packages..."
cd apps/backend

# Run database migrations (requires DATABASE_URL to be set)
if [ -n "$DATABASE_URL" ]; then
  echo "Running database migrations..."
  yarn medusa db:setup
  echo "Seeding database..."
  yarn seed
else
  echo "DATABASE_URL not set - skipping migrations. Set it in .env first."
fi

cd ../..

echo ""
echo "Setup complete!"
echo ""
echo "Next steps:"
echo "  1. Fill in .env with your Supabase, Stripe, and Karrio credentials"
echo "  2. Run 'yarn dev' to start all services"
echo "  3. Visit http://localhost:9000/app for the admin dashboard"
echo "  4. Visit http://localhost:3000 for the storefront"
echo "  5. Visit http://localhost:4173 for the vendor dashboard"
echo ""
echo "Documentation: See README.md for full setup guide"
