# Vercel Deployment Guide

This guide covers deploying DigitalTwin to Vercel and configuring webhooks for Stripe and Clerk.

## Quick Reference

**Repository**: [https://github.com/joetabora/DigitalTwin.git](https://github.com/joetabora/DigitalTwin.git)  
**Deployment URL Format**: `https://your-project.vercel.app`  
**Webhook URL Format**: `https://your-project.vercel.app/api/stripe/webhook`  
**Cron Job**: Runs daily at 2 AM UTC via `/api/cron/update-scores`

## Prerequisites

- Vercel account (sign up at https://vercel.com)
- Git repository (GitHub, GitLab, or Bitbucket)
- Stripe account
- Clerk account
- Supabase project

## Quick Start

1. **Connect Repository to Vercel**
   - Go to [Vercel Dashboard](https://vercel.com/dashboard)
   - Click "Add New Project"
   - Import Git repository: `https://github.com/joetabora/DigitalTwin.git`
   - Vercel will auto-detect Next.js

2. **Configure Environment Variables**
   - In Vercel project settings → Environment Variables
   - Add all variables from the list below
   - Set for Production, Preview, and Development

3. **Deploy**
   - Push to your main branch (auto-deploys)
   - Or manually deploy from Vercel dashboard

## Environment Variables

Add these in Vercel Dashboard → Settings → Environment Variables:

### Required Variables

```bash
# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_...
CLERK_SECRET_KEY=sk_live_...

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...

# AI Services
HUGGINGFACE_API_KEY=hf_...
OPENAI_API_KEY=sk-...

# Voice & Video (Optional - for Twin+ features)
ELEVENLABS_API_KEY=...
HEYGEN_API_KEY=...
HEYGEN_DEFAULT_AVATAR_ID=...

# Stripe
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_BASIC_PRICE_ID=price_...
STRIPE_TWIN_PLUS_PRICE_ID=price_...
STRIPE_GHOST_MODE_PRICE_ID=price_...

# Cron Job
CRON_SECRET=your_random_secret_here
```

### Setting Variables in Vercel

1. Go to Project Settings → Environment Variables
2. Click "Add New"
3. Enter variable name and value
4. Select environments (Production, Preview, Development)
5. Click "Save"

**Note**: Use Vercel's encrypted environment variables for secrets. Never commit `.env.local` to Git.

## Stripe Webhook Setup

### 1. Create Webhook Endpoint in Stripe

1. Go to [Stripe Dashboard](https://dashboard.stripe.com/webhooks)
2. Click "Add endpoint"
3. Enter endpoint URL:
   ```
   https://your-domain.vercel.app/api/stripe/webhook
   ```
4. Select events to listen to:
   - `checkout.session.completed`
   - `invoice.paid`
   - `customer.subscription.deleted`
5. Click "Add endpoint"

### 2. Get Webhook Secret

1. After creating the endpoint, click on it
2. Find "Signing secret" section
3. Click "Reveal" to show the secret
4. Copy the secret (starts with `whsec_`)
5. Add to Vercel environment variables as `STRIPE_WEBHOOK_SECRET`

### 3. Test Webhook

1. In Stripe Dashboard → Webhooks → Your endpoint
2. Click "Send test webhook"
3. Select event type (e.g., `checkout.session.completed`)
4. Click "Send test webhook"
5. Check Vercel function logs to verify it's received

### 4. Webhook Events Handled

- `checkout.session.completed` - Subscription/purchase completed
- `invoice.paid` - Subscription payment confirmed
- `customer.subscription.deleted` - Subscription cancelled

## Clerk Webhook Setup (Optional)

Clerk webhooks are optional but recommended for user sync:

### 1. Create Webhook in Clerk

1. Go to [Clerk Dashboard](https://dashboard.clerk.com) → Webhooks
2. Click "Add Endpoint"
3. Enter endpoint URL:
   ```
   https://your-domain.vercel.app/api/clerk/webhook
   ```
4. Select events:
   - `user.created`
   - `user.updated`
   - `user.deleted`
5. Click "Create"

### 2. Get Webhook Secret

1. After creating, click on the webhook
2. Copy the "Signing Secret"
3. Add to Vercel as `CLERK_WEBHOOK_SECRET`

### 3. Create Webhook Handler (if needed)

Create `/app/api/clerk/webhook/route.ts`:

```typescript
import { Webhook } from 'svix';
import { headers } from 'next/headers';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  const headerPayload = await headers();
  const svix_id = headerPayload.get("svix-id");
  const svix_timestamp = headerPayload.get("svix-timestamp");
  const svix_signature = headerPayload.get("svix-signature");

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new NextResponse('Error occured', { status: 400 });
  }

  const payload = await req.json();
  const body = JSON.stringify(payload);

  const wh = new Webhook(process.env.CLERK_WEBHOOK_SECRET!);

  let evt: any;
  try {
    evt = wh.verify(body, {
      "svix-id": svix_id,
      "svix-timestamp": svix_timestamp,
      "svix-signature": svix_signature,
    });
  } catch (err) {
    return new NextResponse('Error occured', { status: 400 });
  }

  // Handle webhook event
  const eventType = evt.type;
  // ... handle user.created, user.updated, etc.

  return new NextResponse('', { status: 200 });
}
```

## Vercel Project Settings

### Automatic Deployments

1. **Git Integration**
   - Connect your Git provider (GitHub/GitLab/Bitbucket)
   - Vercel auto-deploys on push to main branch
   - Preview deployments for pull requests

2. **Build Settings**
   - Framework Preset: Next.js
   - Build Command: `pnpm build` (auto-detected)
   - Output Directory: `.next` (auto-detected)
   - Install Command: `pnpm install` (auto-detected)

3. **Deployment Settings**
   - Production Branch: `main` (or your default branch)
   - Preview Deployments: Enabled
   - Automatic deployments from Git: Enabled

### Function Configuration

API routes are configured with 30-second timeout in `vercel.json`:

```json
{
  "functions": {
    "app/api/**/*.ts": {
      "maxDuration": 30
    }
  }
}
```

### Cron Jobs

Daily score update cron is configured:

```json
{
  "crons": [
    {
      "path": "/api/cron/update-scores",
      "schedule": "0 2 * * *"
    }
  ]
}
```

**Note**: Cron jobs require Vercel Pro plan or higher.

## Post-Deployment Checklist

- [ ] All environment variables set in Vercel
- [ ] Stripe webhook endpoint configured
- [ ] Stripe webhook secret added to environment variables
- [ ] Test Stripe webhook with test event
- [ ] Clerk webhook configured (optional)
- [ ] Database migrations run in Supabase
- [ ] Supabase Storage buckets created (`twins`)
- [ ] Test authentication flow
- [ ] Test subscription purchase flow
- [ ] Verify cron job is scheduled (if on Pro plan)

## Troubleshooting

### Webhook Not Receiving Events

1. Check webhook URL is correct in Stripe/Clerk dashboard
2. Verify `STRIPE_WEBHOOK_SECRET` matches Stripe's signing secret
3. Check Vercel function logs for errors
4. Test webhook with Stripe's test tool

### Function Timeout Errors

- Increase timeout in `vercel.json` (max 60s on Pro, 10s on Hobby)
- Optimize slow API routes
- Consider moving heavy operations to background jobs

### Environment Variable Issues

- Verify all variables are set for correct environments
- Check variable names match exactly (case-sensitive)
- Redeploy after adding new variables

### Database Connection Issues

- Verify Supabase URL and keys are correct
- Check Supabase project is active
- Verify RLS policies allow access

## Production Checklist

Before going live:

1. **Security**
   - [ ] Use production Stripe keys
   - [ ] Use production Clerk keys
   - [ ] Enable Supabase RLS policies
   - [ ] Set secure `CRON_SECRET`

2. **Performance**
   - [ ] Enable Vercel Analytics
   - [ ] Set up error monitoring (Sentry, etc.)
   - [ ] Configure CDN caching

3. **Monitoring**
   - [ ] Set up Vercel logs monitoring
   - [ ] Configure error alerts
   - [ ] Monitor webhook delivery

## Support

- [Vercel Documentation](https://vercel.com/docs)
- [Stripe Webhooks Guide](https://stripe.com/docs/webhooks)
- [Clerk Webhooks Guide](https://clerk.com/docs/integrations/webhooks/overview)

