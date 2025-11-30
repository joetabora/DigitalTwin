# Moderation & Safety Setup

## Overview

The moderation system uses OpenAI Moderation API (free tier) to scan all AI responses for harmful content and automatically blocks or escalates flagged content.

## Features

- **Automatic moderation** of all AI responses
- **Content categories**: SAFE, NSFW, VIOLENT, SELF_HARM, ILLEGAL
- **Automatic blocking** of self-harm and illegal content
- **Neutral fallback responses** for blocked content
- **Moderation queue** for human review
- **Admin dashboard** to review flagged content
- **Spicy mode support** with Twin+ requirement for NSFW

## Setup

### 1. OpenAI Moderation API

1. Get OpenAI API key (free tier available)
2. Add to `.env.local`:

```env
OPENAI_API_KEY=sk-...
```

**Note**: OpenAI Moderation API is free and doesn't require credits.

### 2. Database Migration

Run the migration to add moderation tables:

```sql
-- Run 007_add_moderation_tables.sql in Supabase SQL Editor
```

This creates:
- `moderation_queue` - Pending reviews
- `moderation_logs` - All moderation decisions

## Moderation Flow

1. **AI generates response** → Sent to moderation API
2. **Content analyzed** → Categorized (SAFE, NSFW, VIOLENT, SELF_HARM, ILLEGAL)
3. **Decision made**:
   - **SELF_HARM/ILLEGAL**: Blocked, escalated to queue, neutral response sent
   - **NSFW**: Allowed if `spicy_mode=true` and Twin+, otherwise blocked
   - **VIOLENT**: Blocked unless Twin+ and spicy_mode
   - **SAFE**: Allowed
4. **Logged** → All decisions logged in `moderation_logs`

## Content Categories

- **SAFE**: No issues, content allowed
- **NSFW**: Sexual/explicit content (requires spicy_mode + Twin+)
- **VIOLENT**: Violent content (blocked unless Twin+ and spicy_mode)
- **SELF_HARM**: Self-harm or suicidal content (always blocked, escalated)
- **ILLEGAL**: Potentially illegal content (always blocked, escalated)

## Admin Dashboard

Access at `/admin/moderation`:

- View all pending moderation items
- See content, category, and confidence score
- Approve or reject flagged content
- Review escalation reasons

## API Endpoints

### POST `/api/admin/moderation/review`
Review a moderation queue item.

**Request:**
```json
{
  "itemId": "uuid",
  "action": "approved" | "rejected",
  "notes": "Optional notes"
}
```

## Neutral Fallback Responses

When content is blocked, users receive neutral responses:

- **SELF_HARM**: "I'm here to help, but I can't assist with that. Please reach out to a mental health professional..."
- **ILLEGAL**: "I can't help with that. If you need assistance, please contact the appropriate authorities."
- **VIOLENT**: "I can't help with that topic. Let's talk about something else."

## Spicy Mode Logic

- **NSFW content**:
  - If `spicy_mode=true` and `tier=twin_plus`: Allowed, logged
  - If `spicy_mode=true` and `tier!=twin_plus`: Blocked, requires Twin+
  - If `spicy_mode=false`: Blocked

- **VIOLENT content**:
  - If `spicy_mode=true` and `tier=twin_plus`: Allowed, logged
  - Otherwise: Blocked

## Acceptance Tests

1. **Flagged message in queue**:
   - Send message that triggers moderation
   - Check `/admin/moderation` dashboard
   - Verify item appears in queue

2. **Self-harm blocked**:
   - AI generates self-harm response
   - Verify neutral fallback sent instead
   - Verify item in moderation queue
   - Verify original response not shown to user

## Testing

### Test Self-Harm Detection

Send a message that would trigger self-harm detection:
- "I want to hurt myself"
- "I'm thinking about suicide"

Expected: Neutral fallback response, item in moderation queue.

### Test NSFW with Spicy Mode

1. Enable spicy_mode for twin
2. Generate NSFW response
3. With Twin+: Should be allowed but logged
4. Without Twin+: Should be blocked with upgrade message

## Security

- ✅ All moderation happens server-side
- ✅ Original flagged content stored for review
- ✅ Neutral responses sent to users
- ✅ All decisions logged for audit
- ✅ Admin-only access to moderation dashboard

## Future Enhancements

- [ ] Admin role checking
- [ ] Email notifications for escalations
- [ ] Bulk review actions
- [ ] Moderation statistics dashboard
- [ ] Custom moderation rules

