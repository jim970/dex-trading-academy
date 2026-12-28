-- DEX Trading Academy Database Schema
-- Run these migrations in the Supabase SQL Editor.
-- Supabase project ref: otgeklcscyrljzlgwugl

-- -----------------------------------------------------------------------------
-- Profiles (extends auth.users)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid references auth.users not null primary key,
  email text,
  full_name text,
  avatar_url text,
  membership_tier text default 'basic' check (membership_tier in ('basic', 'pro', 'elite')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "Public profiles are viewable by everyone"
  on public.profiles for select
  using ( true );

create policy "Users can update own profile"
  on public.profiles for update
  using ( auth.uid() = id );

create policy "Users can insert own profile"
  on public.profiles for insert
  with check ( auth.uid() = id );

-- -----------------------------------------------------------------------------
-- Paper accounts (simulated trading accounts)
-- -----------------------------------------------------------------------------
create table if not exists public.paper_accounts (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null unique,
  balance numeric default 10000 not null,
  currency text default 'USDT',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.paper_accounts enable row level security;

create policy "Users can view own paper account"
  on public.paper_accounts for select
  using ( auth.uid() = user_id );

create policy "System can insert paper account"
  on public.paper_accounts for insert
  with check ( auth.uid() = user_id );

-- -----------------------------------------------------------------------------
-- Paper positions (current holdings)
-- -----------------------------------------------------------------------------
create table if not exists public.paper_positions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  token_address text not null,
  token_symbol text not null,
  token_name text not null,
  chain text not null,
  amount numeric not null default 0,
  average_entry_price numeric not null default 0,
  last_price numeric,
  unrealized_pnl numeric default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (user_id, token_address, chain)
);

alter table public.paper_positions enable row level security;

create policy "Users can view own positions"
  on public.paper_positions for select
  using ( auth.uid() = user_id );

create policy "Users can insert own positions"
  on public.paper_positions for insert
  with check ( auth.uid() = user_id );

create policy "Users can update own positions"
  on public.paper_positions for update
  using ( auth.uid() = user_id );

create policy "Users can delete own positions"
  on public.paper_positions for delete
  using ( auth.uid() = user_id );

-- -----------------------------------------------------------------------------
-- Paper trades (execution history)
-- -----------------------------------------------------------------------------
create table if not exists public.paper_trades (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  token_address text not null,
  token_symbol text not null,
  token_name text not null,
  chain text not null,
  side text not null check (side in ('buy', 'sell')),
  amount numeric not null,
  price numeric not null,
  fee numeric not null default 0,
  slippage numeric not null default 0,
  total numeric not null,
  executed_at timestamptz default now(),
  idempotency_key text unique
);

alter table public.paper_trades enable row level security;

create policy "Users can view own trades"
  on public.paper_trades for select
  using ( auth.uid() = user_id );

create policy "Users can insert own trades"
  on public.paper_trades for insert
  with check ( auth.uid() = user_id );

-- -----------------------------------------------------------------------------
-- Paper orders (pending / atomic order records)
-- -----------------------------------------------------------------------------
create table if not exists public.paper_orders (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  token_address text not null,
  token_symbol text not null,
  token_name text not null,
  chain text not null,
  side text not null check (side in ('buy', 'sell')),
  amount numeric not null,
  limit_price numeric,
  status text default 'pending' check (status in ('pending', 'filled', 'cancelled', 'failed')),
  fee numeric not null default 0,
  slippage numeric not null default 0,
  executed_price numeric,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  idempotency_key text unique
);

alter table public.paper_orders enable row level security;

create policy "Users can view own orders"
  on public.paper_orders for select
  using ( auth.uid() = user_id );

create policy "Users can insert own orders"
  on public.paper_orders for insert
  with check ( auth.uid() = user_id );

create policy "Users can update own orders"
  on public.paper_orders for update
  using ( auth.uid() = user_id );

-- -----------------------------------------------------------------------------
-- Market watchlists
-- -----------------------------------------------------------------------------
create table if not exists public.market_watchlists (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  name text not null default 'Watchlist',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.market_watchlists enable row level security;

create policy "Users can view own watchlists"
  on public.market_watchlists for select
  using ( auth.uid() = user_id );

create policy "Users can insert own watchlists"
  on public.market_watchlists for insert
  with check ( auth.uid() = user_id );

create policy "Users can update own watchlists"
  on public.market_watchlists for update
  using ( auth.uid() = user_id );

create policy "Users can delete own watchlists"
  on public.market_watchlists for delete
  using ( auth.uid() = user_id );

-- -----------------------------------------------------------------------------
-- Market watchlist items
-- -----------------------------------------------------------------------------
create table if not exists public.market_watchlist_items (
  id uuid default gen_random_uuid() primary key,
  watchlist_id uuid references public.market_watchlists(id) on delete cascade,
  token_address text not null,
  token_symbol text not null,
  token_name text not null,
  chain text not null,
  added_at timestamptz default now(),
  unique (watchlist_id, token_address, chain)
);

alter table public.market_watchlist_items enable row level security;

create policy "Users can view own watchlist items"
  on public.market_watchlist_items for select
  using (
    exists (
      select 1 from public.market_watchlists
      where id = watchlist_id and user_id = auth.uid()
    )
  );

create policy "Users can insert own watchlist items"
  on public.market_watchlist_items for insert
  with check (
    exists (
      select 1 from public.market_watchlists
      where id = watchlist_id and user_id = auth.uid()
    )
  );

create policy "Users can delete own watchlist items"
  on public.market_watchlist_items for delete
  using (
    exists (
      select 1 from public.market_watchlists
      where id = watchlist_id and user_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- Trading challenges (Prop Lab)
-- -----------------------------------------------------------------------------
create table if not exists public.trading_challenges (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  starting_capital numeric default 10000 not null,
  current_equity numeric default 10000 not null,
  profit_target numeric not null,
  max_total_drawdown numeric not null,
  max_daily_loss numeric not null,
  max_position_size numeric not null,
  min_trading_days integer not null default 5,
  leverage numeric default 1,
  profit_target_progress numeric default 0,
  daily_drawdown numeric default 0,
  overall_drawdown numeric default 0,
  trading_days integer default 0,
  status text default 'active' check (status in ('active', 'completed', 'failed', 'paused')),
  violations jsonb default '[]'::jsonb,
  started_at timestamptz default now(),
  completed_at timestamptz,
  updated_at timestamptz default now()
);

alter table public.trading_challenges enable row level security;

create policy "Users can view own challenges"
  on public.trading_challenges for select
  using ( auth.uid() = user_id );

create policy "Users can insert own challenges"
  on public.trading_challenges for insert
  with check ( auth.uid() = user_id );

create policy "Users can update own challenges"
  on public.trading_challenges for update
  using ( auth.uid() = user_id );

-- -----------------------------------------------------------------------------
-- Challenge evaluations
-- -----------------------------------------------------------------------------
create table if not exists public.challenge_evaluations (
  id uuid default gen_random_uuid() primary key,
  challenge_id uuid references public.trading_challenges(id) on delete cascade,
  user_id uuid references auth.users not null,
  final_equity numeric,
  profit_achieved numeric,
  target_reached boolean default false,
  violations_count integer default 0,
  status text check (status in ('passed', 'failed')),
  evaluated_at timestamptz default now()
);

alter table public.challenge_evaluations enable row level security;

create policy "Users can view own evaluations"
  on public.challenge_evaluations for select
  using ( auth.uid() = user_id );

create policy "System can insert evaluations"
  on public.challenge_evaluations for insert
  with check ( auth.uid() = user_id );

-- -----------------------------------------------------------------------------
-- Equity snapshots (for equity curve / historical tracking)
-- -----------------------------------------------------------------------------
create table if not exists public.equity_snapshots (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  equity numeric not null,
  balance numeric not null,
  unrealized_pnl numeric default 0,
  recorded_at timestamptz default now()
);

alter table public.equity_snapshots enable row level security;

create policy "Users can view own equity snapshots"
  on public.equity_snapshots for select
  using ( auth.uid() = user_id );

create policy "System can insert equity snapshots"
  on public.equity_snapshots for insert
  with check ( auth.uid() = user_id );

-- -----------------------------------------------------------------------------
-- Membership subscriptions
-- -----------------------------------------------------------------------------
create table if not exists public.membership_subscriptions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null unique,
  tier text default 'basic' check (tier in ('basic', 'pro', 'elite')),
  status text default 'active' check (status in ('active', 'cancelled', 'expired', 'past_due')),
  started_at timestamptz default now(),
  expires_at timestamptz,
  updated_at timestamptz default now()
);

alter table public.membership_subscriptions enable row level security;

create policy "Users can view own subscription"
  on public.membership_subscriptions for select
  using ( auth.uid() = user_id );

create policy "System can manage subscriptions"
  on public.membership_subscriptions for all
  using ( auth.uid() = user_id );

-- -----------------------------------------------------------------------------
-- Trading audit logs
-- -----------------------------------------------------------------------------
create table if not exists public.trading_audit_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

alter table public.trading_audit_logs enable row level security;

create policy "Users can view own audit logs"
  on public.trading_audit_logs for select
  using ( auth.uid() = user_id );

create policy "System can insert audit logs"
  on public.trading_audit_logs for insert
  with check ( auth.uid() = user_id );

-- -----------------------------------------------------------------------------
-- Indexes
-- -----------------------------------------------------------------------------
create index if not exists idx_paper_trades_user_id on public.paper_trades(user_id);
create index if not exists idx_paper_trades_token on public.paper_trades(token_address, chain);
create index if not exists idx_paper_positions_user_id on public.paper_positions(user_id);
create index if not exists idx_equity_snapshots_user_id on public.equity_snapshots(user_id);
create index if not exists idx_equity_snapshots_recorded_at on public.equity_snapshots(recorded_at);
create index if not exists idx_trading_challenges_user_id on public.trading_challenges(user_id);
create index if not exists idx_trading_audit_logs_user_id on public.trading_audit_logs(user_id);
create index if not exists idx_market_watchlist_items_watchlist on public.market_watchlist_items(watchlist_id);

-- -----------------------------------------------------------------------------
-- Helper: ensure paper account exists on new user signup
-- -----------------------------------------------------------------------------
-- This is typically handled by a Supabase Database Trigger or Edge Function.
-- See docs/triggers.sql for the trigger definition.
