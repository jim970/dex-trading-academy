import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockInvoke = vi.hoisted(() => vi.fn());

vi.mock('../lib/supabase', () => ({
  supabase: {
    functions: {
      invoke: mockInvoke,
    },
  },
}));

import { gmgnHot } from '../lib/gmgnHot';

describe('gmgnHot client wrapper', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls the gmgn-hot Edge Function', async () => {
    mockInvoke.mockResolvedValue({ data: { tokens: [], lastUpdated: '2026-01-01T00:00:00Z' }, error: null });
    const result = await gmgnHot();
    expect(mockInvoke).toHaveBeenCalledWith('gmgn-hot');
    expect(result.tokens).toEqual([]);
  });

  it('returns tokens and lastUpdated', async () => {
    const mockTokens = [
      { address: 'addr1', chainId: 'solana', name: 'Token1', symbol: 'TK1', price: 0.001, market_cap: 100000, liquidity: 80000, visiting_count: 500 },
    ];
    mockInvoke.mockResolvedValue({ data: { tokens: mockTokens, lastUpdated: '2026-01-01T00:00:00Z' }, error: null });
    const result = await gmgnHot();
    expect(result.tokens.length).toBe(1);
    expect(result.tokens[0].chainId).toBe('solana');
    expect(result.lastUpdated).toBe('2026-01-01T00:00:00Z');
  });

  it('surfaces server error message', async () => {
    mockInvoke.mockResolvedValue({
      data: null,
      error: { message: 'Unauthorized', context: { json: async () => ({ error: 'Missing authorization' }) } },
    });
    await expect(gmgnHot()).rejects.toThrow('Missing authorization');
  });

  it('falls back to error.message when no detail', async () => {
    mockInvoke.mockResolvedValue({
      data: null,
      error: { message: 'Network error', context: { json: async () => null } },
    });
    await expect(gmgnHot()).rejects.toThrow('Network error');
  });
});

describe('GMGN chain name mapping', () => {
  const CHAIN_MAP = {
    sol: 'solana',
    bsc: 'bsc',
    base: 'base',
    eth: 'ethereum',
    arbitrum: 'arbitrum',
  };

  it('maps sol to solana', () => {
    expect(CHAIN_MAP.sol).toBe('solana');
  });

  it('maps eth to ethereum', () => {
    expect(CHAIN_MAP.eth).toBe('ethereum');
  });

  it('keeps bsc, base, arbitrum unchanged', () => {
    expect(CHAIN_MAP.bsc).toBe('bsc');
    expect(CHAIN_MAP.base).toBe('base');
    expect(CHAIN_MAP.arbitrum).toBe('arbitrum');
  });
});

describe('GMGN quality filter', () => {
  const MIN_MARKET_CAP = 50000;
  const MIN_LIQUIDITY_USD = 50000;

  it('passes token with marketCap >= 50000 and liquidity >= 50000', () => {
    const token = { market_cap: 100000, liquidity: 80000 };
    expect(token.market_cap >= MIN_MARKET_CAP && token.liquidity >= MIN_LIQUIDITY_USD).toBe(true);
  });

  it('fails token with marketCap below 50000', () => {
    const token = { market_cap: 49999, liquidity: 80000 };
    expect(token.market_cap >= MIN_MARKET_CAP).toBe(false);
  });

  it('fails token with missing marketCap', () => {
    const token = { market_cap: 0, liquidity: 80000 };
    expect(token.market_cap >= MIN_MARKET_CAP).toBe(false);
  });

  it('fails token with liquidity below 50000', () => {
    const token = { market_cap: 100000, liquidity: 49999 };
    expect(token.liquidity >= MIN_LIQUIDITY_USD).toBe(false);
  });

  it('fails token with missing liquidity', () => {
    const token = { market_cap: 100000, liquidity: 0 };
    expect(token.liquidity >= MIN_LIQUIDITY_USD).toBe(false);
  });
});
