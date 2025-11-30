# Analytics & Shop Setup

## Overview

The analytics system tracks twin performance (unlock rates) and provides a leaderboard. The shop allows users to purchase premade twin templates.

## Features

### Twin Score Analytics
- **Twin Score**: Percentage of conversations that reach unlocked state in last 30 days
- **Daily Updates**: Cron job updates scores daily
- **Leaderboard**: Public page showing top 100 twins

### Twin Shop
- **Premade Templates**: Admin can upload twin templates
- **Purchase Flow**: Users can buy templates ($10-$50)
- **Test Twins**: Purchased templates create "test twins" (non-transferable)

## Setup

### 1. Database Migration

Run the migration to add analytics and shop tables:

```sql
-- Run 008_add_analytics_shop_tables.sql in Supabase SQL Editor
```

This creates:
- `twin_stats` - Twin score analytics
- `premade_twins` - Shop templates
- `twin_purchases` - Purchase history

### 2. Cron Job Setup

Set up a daily cron job to update twin scores:

**Vercel Cron:**
Add to `vercel.json`:
```json
{
  "crons": [{
    "path": "/api/cron/update-scores",
    "schedule": "0 2 * * *"
  }]
}
```

**External Cron Service:**
- URL: `https://your-domain.com/api/cron/update-scores`
- Schedule: Daily at 2 AM UTC
- Headers: `Authorization: Bearer YOUR_CRON_SECRET`

Add to `.env.local`:
```env
CRON_SECRET=your_secret_here
```

### 3. Stripe Configuration

Ensure Stripe webhook is configured to handle premade twin purchases (already integrated).

## Twin Score Calculation

Score = (unlocked_conversations / total_conversations) * 100

- Only counts conversations from last 30 days
- Updated daily via cron job
- Stored in `twin_stats` table

## API Endpoints

### GET `/api/cron/update-scores`
Updates all twin scores (called by cron job).

**Headers:**
```
Authorization: Bearer YOUR_CRON_SECRET
```

**Response:**
```json
{
  "success": true,
  "message": "Twin scores updated successfully",
  "timestamp": "2024-01-01T02:00:00Z"
}
```

### POST `/api/shop/purchase`
Creates Stripe Checkout session for premade twin purchase.

**Request:**
```json
{
  "premadeTwinId": "uuid"
}
```

**Response:**
```json
{
  "checkoutUrl": "https://checkout.stripe.com/...",
  "sessionId": "cs_..."
}
```

## Pages

### `/leaderboard`
Public leaderboard showing top 100 twins by score.

### `/shop`
Public shop page to browse and purchase premade twins.

### `/shop/[id]`
Individual twin purchase page.

### `/shop/success`
Success page after purchase.

### `/admin/shop`
Admin interface to upload and manage premade twin templates.

## Admin Shop Interface

Features:
- Create new premade twin templates
- Edit existing templates
- Delete templates
- Set price ($10-$50)
- Add style tags
- Upload preview images
- Set profile JSON

## Purchase Flow

1. User browses shop at `/shop`
2. Clicks "Purchase" on a twin
3. Redirected to Stripe Checkout
4. After payment, webhook creates test twin
5. User redirected to success page

## Test Twin Creation

When a premade twin is purchased:
1. Stripe webhook receives `checkout.session.completed`
2. Checks metadata for `type: "premade_twin"`
3. Creates new twin with template data
4. Marks as test twin (`isTestTwin: true`)
5. Records purchase in `twin_purchases` table

## Acceptance Tests

### 1. Buying a Premade Twin
- Navigate to `/shop`
- Click "Purchase" on a twin
- Complete Stripe Checkout
- Verify test twin created in user's account
- Verify purchase recorded in `twin_purchases`

### 2. Leaderboard Shows Data
- Run score update cron job
- Visit `/leaderboard`
- Verify top 100 twins displayed
- Verify sorted by score (descending)
- Verify scores and conversation counts shown

## Cron Job Testing

Test the cron endpoint manually:

```bash
curl -X GET https://your-domain.com/api/cron/update-scores \
  -H "Authorization: Bearer YOUR_CRON_SECRET"
```

Or use Vercel CLI:
```bash
vercel cron trigger update-scores
```

## Sample Data

To test leaderboard, you can manually insert sample data:

```sql
-- Insert sample twin stats
INSERT INTO twin_stats (twin_id, score, total_conversations, unlocked_conversations, period_start, period_end)
VALUES 
  ('twin-uuid-1', 85.5, 20, 17, CURRENT_DATE - INTERVAL '30 days', CURRENT_DATE),
  ('twin-uuid-2', 72.3, 15, 11, CURRENT_DATE - INTERVAL '30 days', CURRENT_DATE),
  ('twin-uuid-3', 65.0, 10, 6, CURRENT_DATE - INTERVAL '30 days', CURRENT_DATE);
```

## Troubleshooting

### Scores not updating
- Check cron job is running
- Verify `CRON_SECRET` is set
- Check cron endpoint logs

### Leaderboard empty
- Run score update manually
- Verify twins have conversations
- Check `twin_stats` table has data

### Purchase not creating twin
- Check Stripe webhook logs
- Verify webhook handler for `checkout.session.completed`
- Check `twin_purchases` table for errors

