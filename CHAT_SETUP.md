# Real-Time Chat Setup

## Overview

The chat system provides real-time messaging between digital twins using Supabase Realtime and Hugging Face Inference API for AI responses.

## Features

- **Real-time messaging** via Supabase Realtime subscriptions
- **AI responses** using Hugging Face Llama-3.1-70B
- **Vector memory retrieval** using pgvector for semantic search
- **Automatic summarization** every 10 messages
- **Twin approval system** with unlock functionality
- **Voice message support** (recording UI ready, transcription pending)

## Database Setup

1. **Run the approval migration**:
   ```sql
   -- Run 002_add_conversation_approvals.sql in Supabase SQL Editor
   ```

2. **Enable Realtime** on tables:
   - Go to Supabase Dashboard → Database → Replication
   - Enable replication for `messages` table
   - Enable replication for `conversations` table

3. **Optional: Add embedding column to memory_summaries** (for vector search):
   ```sql
   ALTER TABLE memory_summaries 
   ADD COLUMN embedding vector(384);
   
   CREATE INDEX idx_memory_summaries_embedding 
   ON memory_summaries USING hnsw (embedding vector_cosine_ops);
   ```

## Environment Variables

Add to `.env.local`:

```env
HUGGINGFACE_API_KEY=your_huggingface_api_key_here
```

Get a free API key at: https://huggingface.co/settings/tokens

## API Endpoints

### POST `/api/chat/message`
Sends a message and gets AI response.

**Request:**
```json
{
  "conversationId": "uuid",
  "userMessage": "Hello!",
  "senderTwinId": "uuid",
  "otherTwinId": "uuid"
}
```

**Response:**
```json
{
  "message": {
    "id": "uuid",
    "content": "AI response...",
    "sender_type": "twin",
    ...
  }
}
```

### POST `/api/chat/unlock`
Unlocks conversation to reveal real humans (requires both approvals).

**Request:**
```json
{
  "conversationId": "uuid"
}
```

## Chat UI Components

- **ChatInterface**: Main chat container with realtime subscriptions
- **MessageThread**: Displays messages with proper labeling
- **MessageInput**: Text input with voice recording button
- **TwinPersonaCard**: Shows twin profile and approval toggle
- **UnlockButton**: Unlocks conversation when both twins approve

## Message Flow

1. User sends message → Saved to `messages` table
2. API endpoint called → Fetches conversation history
3. Retrieves memory summaries (vector search)
4. Builds system prompt with twin personality
5. Calls Hugging Face API with formatted prompt
6. Saves AI response to database
7. Realtime subscription broadcasts to all clients
8. Every 10 messages: Generate summary → Save to `memory_summaries`

## Memory System

- **Vector embeddings**: Generated using `sentence-transformers/all-MiniLM-L6-v2` (384 dimensions)
- **Storage**: Embeddings stored in `messages.embedding` column
- **Retrieval**: Top 3-4 memory summaries retrieved per conversation
- **Summarization**: Automatic summary generation every 10 messages

## Testing

1. Create a conversation between two twins
2. Navigate to `/dashboard/match/[conversationId]`
3. Send a message - should get AI response within 2-5 seconds
4. Send 10 messages - check `memory_summaries` table for new entry
5. Approve both twins - unlock button should appear
6. Unlock conversation - messages should show "Human" vs "Twin" labels

## Performance

- **Response time**: 2-5 seconds (Hugging Face API latency)
- **Realtime updates**: < 1 second (Supabase Realtime)
- **Memory retrieval**: < 100ms (pgvector similarity search)

## Future Enhancements

- [ ] Voice message transcription
- [ ] Vector search for memory summaries (once embeddings added)
- [ ] Conversation threading
- [ ] Message reactions
- [ ] Typing indicators

