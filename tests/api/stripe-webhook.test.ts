import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import type Stripe from 'stripe';

// Mock dependencies
vi.mock('@/lib/stripe/webhookSecurity', () => ({
  verifyWebhookSignature: vi.fn((body: string, signature: string, secret: string) => {
    // Return a mock event
    return {
      id: 'evt_test',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_test',
          customer: 'cus_test',
          metadata: {
            clerk_user_id: 'user_test_123',
            type: 'subscription',
          },
        },
      },
    } as Stripe.Event;
  }),
}));

vi.mock('@/lib/supabaseClient', () => ({
  createServerClient: vi.fn(async () => {
    const mockFrom = (table: string) => ({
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
      update: vi.fn((data: any) => ({
        eq: vi.fn(async () => ({
          data: null,
          error: null,
        })),
      })),
    });

    return {
      from: mockFrom,
    };
  }),
}));

// Mock Stripe - needs to be a class constructor
vi.mock('stripe', () => {
  const StripeMock = class {
    checkout = {
      sessions: {
        listLineItems: vi.fn(() =>
          Promise.resolve({
            data: [
              {
                price: {
                  id: process.env.STRIPE_BASIC_PRICE_ID || 'price_basic',
                },
              },
            ],
          })
        ),
      },
    };
    webhooks = {
      constructEvent: vi.fn(),
    };
  };
  
  return {
    default: StripeMock,
  };
});

describe('/api/stripe/webhook', () => {
  let POST: any;

  beforeEach(async () => {
    vi.clearAllMocks();
    // Dynamically import to ensure mocks are set up
    const module = await import('@/app/api/stripe/webhook/route');
    POST = module.POST;
  });

  it('should handle checkout.session.completed event', async () => {
    const mockBody = JSON.stringify({
      id: 'evt_test',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_test',
          customer: 'cus_test',
          metadata: {
            clerk_user_id: 'user_test_123',
          },
        },
      },
    });

    const request = new NextRequest('http://localhost:3000/api/stripe/webhook', {
      method: 'POST',
      body: mockBody,
      headers: {
        'Content-Type': 'application/json',
        'stripe-signature': 'mock_signature',
      },
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toHaveProperty('received');
    expect(data.received).toBe(true);
  });

  it('should return 400 if no signature provided', async () => {
    const request = new NextRequest('http://localhost:3000/api/stripe/webhook', {
      method: 'POST',
      body: JSON.stringify({}),
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
  });

  it('should handle invoice.paid event', async () => {
    const { verifyWebhookSignature } = await import('@/lib/stripe/webhookSecurity');
    vi.mocked(verifyWebhookSignature).mockResolvedValueOnce({
      id: 'evt_test',
      type: 'invoice.paid',
      data: {
        object: {
          id: 'in_test',
          customer: 'cus_test',
        },
      },
    } as Stripe.Event);

    const request = new NextRequest('http://localhost:3000/api/stripe/webhook', {
      method: 'POST',
      body: JSON.stringify({}),
      headers: {
        'Content-Type': 'application/json',
        'stripe-signature': 'mock_signature',
      },
    });

    const response = await POST(request);
    expect(response.status).toBe(200);
  });

  it('should handle customer.subscription.deleted event', async () => {
    const { verifyWebhookSignature } = await import('@/lib/stripe/webhookSecurity');
    vi.mocked(verifyWebhookSignature).mockResolvedValueOnce({
      id: 'evt_test',
      type: 'customer.subscription.deleted',
      data: {
        object: {
          id: 'sub_test',
          customer: 'cus_test',
        },
      },
    } as Stripe.Event);

    const request = new NextRequest('http://localhost:3000/api/stripe/webhook', {
      method: 'POST',
      body: JSON.stringify({}),
      headers: {
        'Content-Type': 'application/json',
        'stripe-signature': 'mock_signature',
      },
    });

    const response = await POST(request);
    expect(response.status).toBe(200);
  });
});

