# DEX Trading Academy

Professional DEX trading education and simulated paper-trading platform. Mobile-first, dark-mode trading interface with real market data from DexScreener.

## Stack

- React 18 + Vite
- Supabase (Auth, Database, RLS)
- Tailwind CSS
- Recharts (charts)
- Lucide React (icons)
- React Router DOM
- Vitest (testing)

## Milestones Completed

| Milestone | Status | Description |
|-----------|--------|-------------|
| M1 | ✅ | React + Vite + Supabase scaffold, dependencies installed |
| M2 | ✅ | Supabase client, auth, RLS schema, layout + navigation |
| M3 | ✅ | Markets integration (DexScreener API, search, filters, charts) |
| M4 | ✅ | Paper trading engine (buy/sell, atomic DB, validation) |
| M5 | ✅ | Portfolio & P&L (equity curve, realized/unrealized P&L) |
| M6 | ✅ | Prop Lab (challenge tracking, violations, status) |
| M7 | ✅ | Academy & Competitions integration |
| M8 | ✅ | Security, testing, lint, build verification (25 tests pass) |
| M9 | 🔄 | Vercel preview deployment prep + documentation |

## Features

### Dashboard
- Total virtual equity, available USDT, open positions
- Daily P&L, total P&L, return percentage
- Recent trading activity

### Markets
- Search DEX tokens across 7 chains (Solana, Ethereum, Base, BNB Chain, Arbitrum, Optimism, Polygon)
- Filter by chain, sort by liquidity/volume/market cap/price change
- Token logos, contract addresses, market data
- Stale-data indicators, error handling, retry mechanisms

### Token Detail
- Token info, price, liquidity, market cap, 24h volume
- Buy/Sell/Watchlist buttons
- Risk warnings

### Paper Trading
- $10,000 starting virtual USDT
- Buy/sell real DEX tokens virtually (simulated)
- Custom order amounts, estimated execution price
- Simulated slippage and fees
- Transaction history, realized/unrealized P&L
- Atomic DB operations, idempotency keys, server-side validation

### Portfolio
- Total equity, cash balance, invested capital
- Open positions with entry/current prices
- Realized & unrealized P&L, return %
- Equity snapshots for historical curve

### Prop Lab
- Simulated trading challenges ($10,000 starting capital)
- Profit target, max drawdown, daily loss limit tracking
- Violations, challenge status, trading consistency
- All accounts explicitly labelled SIMULATED

### Academy
- Courses, lessons, quizzes, progress tracking
- Student dashboard, learning achievements

### Competitions
- Simulated competitions, leaderboards, rankings
- Competition dates, entry requirements, rules
- No guaranteed payouts

### Membership
- Basic, PRO, ELITE tier architecture
- Server-side subscription validation

## Security

- Supabase Authentication with Row Level Security (RLS)
- Server-side authorization and input validation
- Transaction idempotency keys
- Audit logging
- No service-role keys in browser code
- Client-provided balances/prices/P&L never trusted

## Testing

25 tests across 5 test files:

- **Authentication**: login, registration, invalid credentials
- **Paper trading**: buy/sell, insufficient balance, insufficient tokens, duplicate execution, invalid amounts, fee calculations, slippage calculations
- **Portfolio**: average entry, realized P&L, unrealized P&L, equity calculations, return %
- **Prop Lab**: profit target, daily loss, overall drawdown, violations
- **Markets**: search, chain filtering, API failures, missing data, sorting

Run tests: `npm test`
Run lint: `npm run lint`
Run build: `npm run build`

## Database Schema

See `docs/schema.sql` for the complete Supabase schema with RLS policies, indexes, and helper triggers.

Tables: profiles, paper_accounts, paper_positions, paper_trades, paper_orders, market_watchlists, market_watchlist_items, trading_challenges, challenge_evaluations, equity_snapshots, membership_subscriptions, trading_audit_logs.

## Deployment

### Vercel Preview

1. Connect GitHub repo to Vercel project `dex-trading-academy`
2. Set environment variables in Vercel (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)
3. Push to feature branch → Vercel auto-deploys preview
4. Verify preview URL
5. Production deploy requires explicit approval

### Supabase Setup

1. Create Supabase project (ref: otgeklcscyrljzlgwugl)
2. Run `docs/schema.sql` in the SQL Editor
3. Copy `.env.example` to `.env` and fill in credentials

## Environment

- Node.js v26.15.1, npm 12.2.3
- Built on AndroidHarness (Android 16, API 36)
- Vite 5.4.21 production build

## Safety

- All trading is simulated with virtual USDT
- No real wallets, no real transactions, no real funds
- No guaranteed payouts
- Not financial advice
