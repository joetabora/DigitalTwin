# Stripe Billing Setup

## Overview

The paywall and subscription system uses Stripe Checkout for payments and Stripe Billing Portal for subscription management.

## Features

- **Subscription Tiers**: Basic ($29/mo) and Twin+ ($79/mo)
- **One-time Purchases**: Ghost Mode ($9 one-time)
- **Webhook Integration**: Handles subscription events
- **Feature Gating**: Twin+ features require twin_plus tier
- **Billing Portal**: Users can manage subscriptions

## Setup

### 1. Stripe Configuration

1. Create a Stripe account at https://stripe.com
2. Get your API keys from Dashboard → Developers → API keys
3. Create products and prices in Stripe Dashboard:
   - **Basic Plan**: $29/month recurring
   - **Twin+ Plan**: $79/month recurring
   - **Ghost Mode**: $9 one-time

### 2. Environment Variables

Add to `.env.local`:

```env
# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Stripe Price IDs (from Stripe Dashboard)
NEXT_PUBLIC_STRIPE_BASIC_PRICE_ID=price_...
NEXT_PUBLIC_STRIPE_TWIN_PLUS_PRICE_ID=price_...
NEXT_PUBLIC_STRIPE_GHOST_MODE_PRICE_ID=price_...

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Database Migration

Run the migration to add subscription fields:

```sql
-- Run 004_add_subscription_fields.sql in Supabase SQL Editor
```

### 4. Webhook Configuration

1. Go to Stripe Dashboard → Developers → Webhooks
2. Add endpoint: `https://yourdomain.com/api/stripe/webhook`
3. Select events to listen to:
   - `checkout.session.completed`
   - `invoice.paid`
   - `customer.subscription.deleted`
4. Copy the webhook signing secret to `STRIPE_WEBHOOK_SECRET`

### 5. Local Webhook Testing

Use Stripe CLI for local testing:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

This will give you a webhook secret for local development.

## API Endpoints

### POST `/api/stripe/checkout`
Creates a Stripe Checkout session.

**Request:**
```json
{
  "priceId": "price_xxx",
  "mode": "subscription" | "payment"
}
```

**Response:**
```json
{
  "sessionId": "https://checkout.stripe.com/..."
}
```

### POST `/api/stripe/webhook`
Handles Stripe webhook events (signature verified).

**Events Handled:**
- `checkout.session.completed` - Sets user as paying, updates tier
- `invoice.paid` - Ensures user is marked as paying
- `customer.subscription.deleted` - Removes subscription

### POST `/api/stripe/portal`
Creates a billing portal session for subscription management.

**Response:**
```json
{
  "url": "https://billing.stripe.com/..."
}
```

## Feature Gating

Use `checkFeatureAccess()` to gate features:

```typescript
import { checkFeatureAccess } from "@/lib/subscription/checkAccess";

const hasAccess = await checkFeatureAccess(userId, "voice_clone");
if (!hasAccess) {
  // Show upgrade prompt
}
```

**Twin+ Features:**
- Voice clone technology
- HeyGen video avatar
- Advanced AI responses

## Webhook Security

The webhook endpoint verifies Stripe signatures:

```typescript
event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
```

This ensures requests are from Stripe and haven't been tampered with.

## Testing

### Acceptance Tests

1. **Creating checkout session**:
   - Navigate to `/pricing`
   - Click "Subscribe" on any plan
   - Should redirect to Stripe Checkout
   - Session ID should be returned

2. **Webhook marks user as paying**:
   - Complete checkout in Stripe test mode
   - Webhook should fire `checkout.session.completed`
   - User's `is_paying` should be set to `true`
   - User's `subscription_tier` should be set appropriately

### Test Cards

Use Stripe test cards:
- Success: `4242 4242 4242 4242`
- Decline: `4000 0000 0000 0002`
- 3D Secure: `4000 0025 0000 3155`

## Pricing Page

The `/pricing` page displays:
- Basic plan ($29/mo)
- Twin+ plan ($79/mo) - highlighted as "Most Popular"
- Ghost Mode ($9 one-time)

Each card shows features and a subscribe/purchase button.

## Billing Portal

Users can access billing portal via:
- Settings page (add `BillingPortalButton` component)
- Direct link to `/api/stripe/portal`

The portal allows users to:
- Update payment methods
- Cancel subscriptions
- View invoices
- Update billing information

## Subscription Tiers

- **Basic**: `subscription_tier = 'basic'`
- **Twin+**: `subscription_tier = 'twin_plus'`
- **Free**: `subscription_tier = null`, `is_paying = false`

## Next Steps

1. Create products in Stripe Dashboard
2. Add price IDs to environment variables
3. Run database migration
4. Configure webhook endpoint
5. Test checkout flow
6. Add feature gates to Twin+ features

