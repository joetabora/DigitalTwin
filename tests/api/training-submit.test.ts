import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

// Mock dependencies
vi.mock('@clerk/nextjs/server', () => ({
  auth: vi.fn(() => Promise.resolve({ userId: 'user_test_123' })),
}));

vi.mock('@/lib/supabaseClient', () => ({
  createServerClient: vi.fn(async () => {
    const createMockFrom = (table: string) => {
      const mockFrom = {
        select: vi.fn((columns?: string) => ({
          eq: vi.fn((column: string, value: any) => ({
            single: vi.fn(async () => {
              if (table === 'users') {
                return {
                  data: { id: 'user_supabase_123' },
                  error: null,
                };
              }
              return { data: null, error: null };
            }),
          })),
        })),
        insert: vi.fn((data: any) => {
          if (table === 'twins') {
            return {
              select: vi.fn(() => ({
                single: vi.fn(async () => ({
                  data: { id: 'twin_123' },
                  error: null,
                })),
              })),
            };
          }
          if (table === 'users') {
            return {
              select: vi.fn(() => ({
                single: vi.fn(async () => ({
                  data: { id: 'user_supabase_123' },
                  error: null,
                })),
              })),
            };
          }
          return Promise.resolve({
            data: null,
            error: null,
          });
        }),
        update: vi.fn((data: any) => ({
          eq: vi.fn(async () => ({
            data: null,
            error: null,
          })),
        })),
      };
      return mockFrom;
    };

    return {
      from: createMockFrom,
      storage: {
        from: vi.fn(() => ({
          getPublicUrl: vi.fn(() => ({
            data: { publicUrl: 'https://mock.url/image.jpg' },
          })),
        })),
      },
    };
  }),
}));

describe('/api/training/submit', () => {
  let POST: any;

  beforeEach(async () => {
    vi.clearAllMocks();
    // Dynamically import to ensure mocks are set up
    const module = await import('@/app/api/training/submit/route');
    POST = module.POST;
  });

  it('should successfully submit training data', async () => {
    const requestBody = {
      photos: Array.from({ length: 10 }, (_, i) => ({
        storagePath: `twins/photos/photo${i + 1}.jpg`,
      })),
      voiceClips: Array.from({ length: 5 }, (_, i) => ({
        storagePath: `twins/voice/clip${i + 1}.webm`,
        url: `https://mock.url/clip${i + 1}.webm`,
      })),
      answers: {
        q1: { q_key: 'q1', answer: 'Answer 1' },
        q2: { q_key: 'q2', answer: 'Answer 2' },
      },
      is18Plus: false,
      summary: 'This is a test summary that is at least 50 characters long to pass validation requirements.',
    };

    // The mocks should already be set up correctly

    const request = new NextRequest('http://localhost:3000/api/training/submit', {
      method: 'POST',
      body: JSON.stringify(requestBody),
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const response = await POST(request);
    
    if (response.status !== 200) {
      const errorData = await response.json();
      console.error('Error response:', errorData);
    }
    
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data).toHaveProperty('twinId');
    expect(data.twinId).toBe('twin_123');
  });

  it('should return 401 if not authenticated', async () => {
    // Mock auth to return null
    const { auth } = await import('@clerk/nextjs/server');
    vi.mocked(auth).mockResolvedValueOnce({ userId: null } as any);

    const request = new NextRequest('http://localhost:3000/api/training/submit', {
      method: 'POST',
      body: JSON.stringify({}),
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const response = await POST(request);
    expect(response.status).toBe(401);
  });

  it('should validate required fields', async () => {
    const request = new NextRequest('http://localhost:3000/api/training/submit', {
      method: 'POST',
      body: JSON.stringify({
        // Missing required fields
        photos: [],
      }),
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
  });
});

