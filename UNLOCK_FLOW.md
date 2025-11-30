# Mutual Unlock Flow

## Overview

The unlock flow allows twins to approve each other and unlock conversations to reveal real humans. Ghost Mode allows users to politely end conversations without notifying the other person.

## Features

### Thumbs Up System
- Each twin can approve the other twin with a "Thumbs Up" button
- When both twins approve, conversation automatically unlocks
- Unlock triggers notifications to both users

### Ghost Mode
- One-time purchase ($9.99) to politely end a conversation
- Sends automated rejection message
- Sets conversation state to 'rejected'
- Hides conversation from user's dashboard
- Other person is never notified

## Database Setup

1. **Run migrations**:
   ```sql
   -- Run 002_add_conversation_approvals.sql
   -- Run 003_add_purchases_table.sql
   ```

2. **Enable Realtime** on `conversations` table for unlock notifications

## API Endpoints

### POST `/api/chat/approve`
Approves a twin (thumbs up).

**Request:**
```json
{
  "conversationId": "uuid",
  "otherTwinId": "uuid"
}
```

**Response:**
```json
{
  "success": true,
  "conversation": { ... }
}
```

**Behavior:**
- Updates `twin_a_approved` or `twin_b_approved` field
- If both approved, automatically unlocks conversation
- Triggers unlock notifications

### POST `/api/chat/unlock`
Manually unlocks conversation (if both approved).

**Request:**
```json
{
  "conversationId": "uuid"
}
```

### POST `/api/chat/ghost`
Activates Ghost Mode (one-time purchase).

**Request:**
```json
{
  "conversationId": "uuid",
  "paymentIntentId": "pi_xxx"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Ghost Mode activated..."
}
```

**Behavior:**
- Verifies payment (integrate with Stripe)
- Generates polite rejection message
- Sends system message to conversation
- Sets conversation state to 'rejected'
- Records purchase in `purchases` table
- Hides conversation from dashboard

## Notification System

### Unlock Notifications
When both twins approve:
1. **Push Notification**: Broadcast via Supabase Realtime event `real_unlocked`
2. **Email Notification**: Sent to both users (integrate with email service)

**Event Payload:**
```json
{
  "conversationId": "uuid",
  "message": "Your twin got you a match!",
  "timestamp": "2024-01-01T00:00:00Z"
}
```

### Email Integration
Update `lib/chat/notifications.ts` to integrate with:
- Resend
- SendGrid
- AWS SES
- Or any email service

## Frontend Components

### TwinPersonaCard
- Shows "Give Thumbs Up" button
- Shows "Ghost Mode ($9.99)" button
- Displays approval status

### ChatInterface
- Listens for `real_unlocked` broadcast event
- Shows notification when unlocked
- Updates conversation state in real-time

### ConversationsList
- Filters out rejected conversations
- Only shows `open` and `unlocked` conversations
- Links to chat interface

## Payment Integration

### Stripe Setup (Recommended)
1. Install Stripe: `pnpm add stripe @stripe/stripe-js`
2. Create payment intent before Ghost Mode
3. Verify payment in `/api/chat/ghost` endpoint

**Example:**
```typescript
import Stripe from 'stripe';
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

// Create payment intent
const paymentIntent = await stripe.paymentIntents.create({
  amount: 999, // $9.99
  currency: 'usd',
});

// Verify in ghost endpoint
const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
if (paymentIntent.status !== 'succeeded') {
  return NextResponse.json({ error: 'Payment not completed' }, { status: 400 });
}
```

## Testing

### Acceptance Tests

1. **Two thumbs up triggers unlock**:
   - Twin A approves Twin B
   - Twin B approves Twin A
   - Conversation state changes to 'unlocked'
   - Both users receive notifications

2. **Ghost Mode purchase**:
   - User purchases Ghost Mode
   - Rejection message sent
   - Conversation state set to 'rejected'
   - Conversation hidden from user's dashboard
   - Other person never notified

### Manual Testing

1. Create a conversation between two twins
2. Navigate to chat interface
3. Click "Give Thumbs Up" for other twin
4. Have other twin approve
5. Verify unlock notification appears
6. Test Ghost Mode purchase flow
7. Verify rejected conversation is hidden

## Purchase History

Users can view their Ghost Mode purchases:
- Query `purchases` table filtered by `user_id` and `type='ghost_mode'`
- Display in user settings/purchase history page

## Security

- All endpoints require authentication
- Payment verification required for Ghost Mode
- Rejected conversations hidden from both users
- No notifications sent for Ghost Mode rejections

