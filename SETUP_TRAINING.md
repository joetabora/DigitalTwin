# Training Wizard Setup

## Prerequisites

1. **Supabase Storage Bucket**: Create a storage bucket named `twins` in your Supabase project:
   - Go to Supabase Dashboard → Storage
   - Create a new bucket called `twins`
   - Set it to Public (or configure RLS policies as needed)
   - Allow uploads for authenticated users

2. **Hugging Face API Key (Optional)**: 
   - Get a free API key at https://huggingface.co/settings/tokens (no credit card required)
   - Add `HUGGINGFACE_API_KEY` to your `.env.local` for AI-generated summaries
   - If not provided, the app will use an improved mock summary generator

## Environment Variables

Add to `.env.local`:

```env
HUGGINGFACE_API_KEY=your_huggingface_api_key_here  # Optional - get free key at https://huggingface.co/settings/tokens
```

## Features

- **5-Step Wizard**: Photos → Voice → Q&A → Review → Complete
- **Photo Upload**: Drag & drop, 8-20 images, direct Supabase Storage upload
- **Voice Recording**: WebAudio API with 5 clips, waveform preview, upload fallback
- **50 Questions**: Mix of text and multi-select, with 5 spicy questions behind 18+ toggle
- **AI Summary**: Hugging Face Inference API integration (free tier) with improved mock fallback
- **Confetti Animation**: Canvas confetti on completion
- **Progress Tracking**: Visual progress bar throughout

## Testing

1. Navigate to `/dashboard/training`
2. Upload at least 8 photos
3. Record or upload 5 voice clips
4. Answer the questions (enable 18+ for spicy questions)
5. Review and edit the generated summary
6. Complete training to create the twin in the database

## Database

The wizard creates:
- `twins` record with status 'draft' → 'active'
- `twin_photos` records with storage paths
- `twin_voice_clips` records with URLs
- `twin_questions_answers` records for all Q&A responses

