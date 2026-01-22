# Diaspora Bank

A modern fintech platform enabling low-cost remittances for Africans living abroad. Send money home with transparent FX rates, secure KYC compliance, and instant transfers to Nigeria.

## Features

- **Secure Authentication** - Bank-grade security with Clerk authentication and full KYC verification
- **Multi-Currency Support** - USD, GBP, EUR, CAD, AUD, AED, and NGN
- **Real-Time FX Rates** - Transparent foreign exchange rates with live market data
- **Instant Transfers** - Quick fund transfers to recipients with minimal fees
- **Admin Dashboard** - Monitor transactions, manage users, and configure FX rates
- **Transaction History** - Complete audit trail of all transfers and transactions
- **Notifications** - Real-time updates on transfer status and account activities
- **DaisyUI Components** - Beautiful, accessible UI built with Tailwind CSS and DaisyUI

## Tech Stack

- **Frontend**: Next.js 15, React 18, TypeScript
- **Styling**: Tailwind CSS, DaisyUI
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: Clerk
- **API**: Next.js API Routes
- **Webhooks**: Svix

## Prerequisites

- Node.js 18+ and npm
- PostgreSQL database
- Clerk account (for authentication)

## Getting Started

### 1. Clone and Install Dependencies

```bash
npm install
```

### 2. Set Up Environment Variables

Create a `.env.local` file with the following variables:

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/diaspora_bank"

# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key
CLERK_WEBHOOK_SECRET=your_webhook_secret

# URLs
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Environment
NODE_ENV=development
```

### 3. Set Up Database

```bash
# Generate Prisma Client
npm run db:generate

# Run migrations
npm run db:migrate

# Seed sample data (optional)
npm run db:seed
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to see the application.

## Available Scripts

```bash
# Development
npm run dev           # Start development server

# Production
npm run build         # Build for production
npm start             # Start production server

# Database
npm run db:generate   # Generate Prisma Client
npm run db:migrate    # Run migrations
npm run db:push       # Push schema changes
npm run db:seed       # Seed database
npm run db:studio     # Open Prisma Studio

# Linting
npm run lint          # Run ESLint
```

## Project Structure

```
src/
├── app/                    # Next.js app directory
│   ├── (admin)/            # Admin routes
│   ├── (auth)/             # Authentication routes (sign-in, sign-up)
│   ├── (dashboard)/        # User dashboard routes
│   ├── api/                # API routes
│   ├── layout.tsx          # Root layout
│   └── page.tsx            # Home page
├── lib/                    # Utilities and configurations
│   ├── prisma.ts           # Prisma client
│   └── utils.ts            # Helper functions
├── services/               # Business logic services
│   ├── fx.service.ts       # Foreign exchange service
│   ├── notification.service.ts
│   ├── transaction.service.ts
│   └── wallet.ts           # Wallet management
├── types/                  # TypeScript types
└── global.css              # Global styles

prisma/
├── schema.prisma           # Database schema
└── seed.ts                 # Seed data
```

## Authentication Flow

The app uses Clerk for authentication with webhook support:

1. Users sign up/sign in via Clerk
2. Webhook creates user record in database
3. KYC verification status tracked
4. Role-based access control (User/Admin)

## Key Features Implementation

### Wallet Management
- Create wallets per currency per user
- Track balances in decimal format
- Support for multiple currencies

### Transactions
- Transfer funds between users
- Calculate fees based on amount and currency
- Maintain transaction history and audit logs
- Support pending and completed states

### FX Rates
- Real-time currency conversion
- Admin-configurable rates
- Historical rate tracking

### KYC Verification
- Three levels: UNVERIFIED, BASIC, FULLY_VERIFIED
- Required for higher transfer limits

## API Endpoints

- `GET /api/wallet` - Get user wallets
- `POST /api/transfer` - Initiate transfer
- `GET /api/transactions` - Get transaction history
- `GET /api/fx-rate` - Get current FX rates
- `GET /api/notifications` - Get notifications
- `POST /api/webhooks/clerk` - Clerk webhook handler

## Development Notes

- Hot reload enabled for fast development
- ESLint configured for code quality
- TypeScript strict mode enabled
- Prisma generates types automatically

## Troubleshooting

If you encounter issues:

1. Ensure all environment variables are set correctly
2. Verify PostgreSQL is running
3. Check Clerk credentials are valid
4. Run `npm run db:generate` to regenerate Prisma types
5. Clear `.next` folder and rebuild if needed
