# DigitalTwin

A Next.js 15 application for training and interacting with your digital twin, built with modern technologies including Clerk authentication, Supabase, and Framer Motion.

## Tech Stack

- **Next.js 15** - React framework with App Router
- **TypeScript** - Type-safe development
- **TailwindCSS** - Utility-first CSS framework
- **shadcn/ui** - High-quality component library
- **Framer Motion** - Animation library
- **Clerk** - Authentication (social login + passkeys)
- **Supabase** - Backend as a service

## Getting Started

### Prerequisites

- Node.js 18+ and pnpm installed
- Clerk account and project
- Supabase account and project

### Installation

1. Clone the repository:
```bash
git clone https://github.com/joetabora/DigitalTwin.git
cd DigitalTwin
```

2. Install dependencies:
```bash
pnpm install
```

3. Set up environment variables:
Create a `.env.local` file in the root directory with the following variables:

```env
# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

# Clerk URLs (optional, defaults to localhost for dev)
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/dashboard

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### Development

Run the development server:

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to see the application.

### Build

Build the application for production:

```bash
pnpm build
```

### Start Production Server

Start the production server:

```bash
pnpm start
```

## Project Structure

```
DigitalTwin/
├── app/
│   ├── dashboard/
│   │   ├── page.tsx          # Protected dashboard page
│   │   └── training/
│   │       └── page.tsx       # Training page
│   ├── layout.tsx             # Root layout with ClerkProvider
│   └── page.tsx               # Marketing homepage
├── components/
│   ├── ui/                    # shadcn/ui components
│   │   └── button.tsx
│   ├── Nav.tsx                # Navigation component
│   └── Footer.tsx             # Footer component
├── lib/
│   ├── clerk.ts               # Clerk helper functions
│   ├── supabaseClient.ts      # Supabase client helpers
│   └── utils.ts               # Utility functions
├── styles/
│   └── globals.css            # Global styles with Tailwind
└── middleware.ts              # Clerk middleware for route protection
```

## Features

- **Authentication**: Secure authentication with Clerk supporting social login and passkeys
- **Protected Routes**: Dashboard routes are protected and redirect to login when unauthenticated
- **Modern UI**: Beautiful, responsive interface built with TailwindCSS and shadcn/ui
- **Animations**: Smooth animations powered by Framer Motion
- **Type Safety**: Full TypeScript support throughout the application

## Environment Variables

### Required Variables

- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` - Your Clerk publishable key
- `CLERK_SECRET_KEY` - Your Clerk secret key
- `NEXT_PUBLIC_SUPABASE_URL` - Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Your Supabase anonymous key

### Optional Variables

- `NEXT_PUBLIC_CLERK_SIGN_IN_URL` - Custom sign-in URL (default: `/sign-in`)
- `NEXT_PUBLIC_CLERK_SIGN_UP_URL` - Custom sign-up URL (default: `/sign-up`)
- `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL` - Redirect after sign-in (default: `/dashboard`)
- `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL` - Redirect after sign-up (default: `/dashboard`)

## Deployment

See [DEPLOY.md](./DEPLOY.md) for complete Vercel deployment instructions, including:
- Environment variable setup
- Stripe webhook configuration
- Clerk webhook setup
- Vercel project settings

## Acceptance Tests

✅ Running `pnpm dev` starts the app and shows the homepage  
✅ Visiting `/dashboard` redirects to login when not authenticated

## License

MIT

