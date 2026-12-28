import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  scoreToken,
  isQualityToken,
  scanTokens,
  SCAN_CHAINS,
  MIN_MARKET_CAP,
  MIN_LIQUIDITY_USD,
  MIN_SCORE,
} from '../lib/marketScan';

const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('marketScan constants', () => {
  it('covers only the seven target chains', () => {
    expect(SCAN_CHAINS).toEqual([
      'solana',
      'ethereum',
      'base',
      'bsc',
      'arbitrum',
      'optimism',
      'polygon',
    ]);
  });

  it('sets quality thresholds', () => {
    expect(MIN_MARKET_CAP).toBe(50000);
    expect(MIN_LIQUIDITY_USD).toBe(50000);
    expect(MIN_SCORE).toBe(70);
  });
});

describe('scoreToken', () => {
  const basePair = {
    chainId: 'solana',
    pairAddress: 'addr1',
    baseToken: { symbol: 'SOL' },
    liquidity: { usd: 500000 },
    volume: { h24: 500000 },
    txns: { h24: { buys: 500, sells: 500 } },
    pairCreatedAt: Date.now() - 15 * 24 * 60 * 60 * 1000, // 15 days old
  };

  it('scores a perfect pair near 100', () => {
    const score = scoreToken(basePair);
    expect(score.total).toBeGreaterThanOrEqual(0);
    expect(score.total).toBeLessThanOrEqual(100);
    expect(score.liquidity).toBeCloseTo(40, 0);
    expect(score.volume).toBeCloseTo(30, 0);
    expect(score.txns).toBeCloseTo(20, 0);
    expect(score.poolAge).toBeGreaterThan(0);
  });

  it('scores a low-value pair near 0', () => {
    const score = scoreToken({
      chainId: 'solana',
      pairAddress: 'addr2',
      baseToken: { symbol: 'UNKNOWN' },
      liquidity: { usd: 1 },
      volume: { h24: 1 },
      txns: { h24: { buys: 0, sells: 0 } },
      pairCreatedAt: Date.now(), // brand new pool
    });
    expect(score.total).toBeLessThan(10);
  });

  it('caps total at 100', () => {
    const score = scoreToken({
      chainId: 'ethereum',
      pairAddress: 'addr3',
      baseToken: { symbol: 'ETH' },
      liquidity: { usd: 1e12 },
      volume: { h24: 1e12 },
      txns: { h24: { buys: 1e6, sells: 1e6 } },
      pairCreatedAt: Date.now() - 100 * 24 * 60 * 60 * 1000, // very old
    });
    expect(score.total).toBeLessThanOrEqual(100);
  });

  it('handles missing fields gracefully', () => {
    const score = scoreToken({ chainId: 'polygon', pairAddress: 'addr4' });
    expect(score.total).toBeGreaterThanOrEqual(0);
    expect(score.total).toBeLessThanOrEqual(100);
  });
});

describe('isQualityToken', () => {
  const goodScore = { total: 80, liquidity: 40, volume: 30, txns: 10, poolAge: 0 };
  const badScore = { total: 30, liquidity: 10, volume: 10, txns: 5, poolAge: 5 };

  it('passes when all thresholds are met', () => {
    const pair = { marketCap: 100000, liquidity: { usd: 100000 } };
    expect(isQualityToken(pair, goodScore)).toBe(true);
  });

  it('fails when market cap is missing', () => {
    const pair = { liquidity: { usd: 100000 } };
    expect(isQualityToken(pair, goodScore)).toBe(false);
  });

  it('fails when market cap is below threshold', () => {
    const pair = { marketCap: 49999, liquidity: { usd: 100000 } };
    expect(isQualityToken(pair, goodScore)).toBe(false);
  });

  it('fails when liquidity is below threshold', () => {
    const pair = { marketCap: 100000, liquidity: { usd: 49999 } };
    expect(isQualityToken(pair, goodScore)).toBe(false);
  });

  it('fails when score is below threshold', () => {
    const pair = { marketCap: 100000, liquidity: { usd: 100000 } };
    expect(isQualityToken(pair, badScore)).toBe(false);
  });
});

describe('scanTokens', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it('fetches per chain and returns scored quality tokens', async () => {
    // Chain 1: solana returns a good pair
    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          pairs: [
            {
              chainId: 'solana',
              pairAddress: 'addr-good',
              baseToken: { address: 'token-good', symbol: 'SOL' },
              liquidity: { usd: 500000 },
              volume: { h24: 500000 },
              txns: { h24: { buys: 500, sells: 500 } },
              pairCreatedAt: Date.now() - 10 * 24 * 60 * 60 * 1000,
              marketCap: 300000,
            },
          ],
        }),
      })
      // Remaining chains return empty
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) });

    const results = await scanTokens();
    expect(results.length).toBeGreaterThan(0);
    const found = results.find((t) => t.pairAddress === 'addr-good');
    expect(found).toBeDefined();
    expect(found._score.total).toBeGreaterThanOrEqual(MIN_SCORE);
  });

  it('deduplicates by chain + baseToken address keeping highest liquidity', async () => {
    // Same token (same chain + baseToken.address), two different pools (pairAddresses)
    const highLiq = {
      chainId: 'solana',
      pairAddress: 'pool-a',
      baseToken: { address: 'token-1', symbol: 'DUP' },
      liquidity: { usd: 500000 },
      volume: { h24: 500000 },
      txns: { h24: { buys: 500, sells: 500 } },
      pairCreatedAt: Date.now() - 10 * 24 * 60 * 60 * 1000,
      marketCap: 200000,
    };
    const lowLiq = { ...highLiq, pairAddress: 'pool-b', liquidity: { usd: 100000 } };

    mockFetch
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [highLiq, lowLiq] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) });

    const results = await scanTokens();
    const dups = results.filter((t) => t.baseToken.address === 'token-1');
    expect(dups.length).toBe(1);
    expect(dups[0].pairAddress).toBe('pool-a');
    expect(dups[0].liquidity.usd).toBe(500000);
  });

  it('keeps separate entries for different tokens on the same chain', async () => {
    const tokenA = {
      chainId: 'solana',
      pairAddress: 'pool-a',
      baseToken: { address: 'token-a', symbol: 'TOKA' },
      liquidity: { usd: 500000 },
      volume: { h24: 500000 },
      txns: { h24: { buys: 500, sells: 500 } },
      pairCreatedAt: Date.now() - 10 * 24 * 60 * 60 * 1000,
      marketCap: 200000,
    };
    const tokenB = {
      ...tokenA,
      pairAddress: 'pool-b',
      baseToken: { address: 'token-b', symbol: 'TOKB' },
    };

    mockFetch
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [tokenA, tokenB] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) });

    const results = await scanTokens();
    expect(results.length).toBe(2);
    expect(results.find((t) => t.baseToken.address === 'token-a')).toBeDefined();
    expect(results.find((t) => t.baseToken.address === 'token-b')).toBeDefined();
  });

  it('filters out pairs below quality thresholds', async () => {
    const badPair = {
      chainId: 'solana',
      pairAddress: 'addr-bad',
      baseToken: { address: 'token-bad', symbol: 'BAD' },
      liquidity: { usd: 1000 }, // below MIN_LIQUIDITY_USD
      volume: { h24: 1000 },
      txns: { h24: { buys: 5, sells: 5 } },
      pairCreatedAt: Date.now() - 5 * 24 * 60 * 60 * 1000,
      marketCap: 1000, // below MIN_MARKET_CAP
    };

    mockFetch
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [badPair] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) });

    const results = await scanTokens();
    expect(results.length).toBe(0);
  });

  it('handles API failure gracefully', async () => {
    mockFetch.mockRejectedValueOnce(new Error('network down'));
    for (let i = 1; i < 7; i += 1) {
      mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) });
    }

    // Should not throw
    const results = await scanTokens();
    expect(Array.isArray(results)).toBe(true);
  });

  it('only includes the seven target chains', async () => {
    const goodPair = {
      chainId: 'solana',
      pairAddress: 'addr-chain',
      baseToken: { address: 'token-chain', symbol: 'SOL' },
      liquidity: { usd: 500000 },
      volume: { h24: 500000 },
      txns: { h24: { buys: 500, sells: 500 } },
      pairCreatedAt: Date.now() - 10 * 24 * 60 * 60 * 1000,
      marketCap: 300000,
    };
    const wrongChain = { ...goodPair, chainId: 'bitcoin', pairAddress: 'addr-wrong' };

    mockFetch
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [goodPair, wrongChain] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ pairs: [] }) });

    const results = await scanTokens();
    expect(results.find((t) => t.chainId === 'bitcoin')).toBeUndefined();
    for (const result of results) {
      expect(SCAN_CHAINS).toContain(result.chainId);
    }
  });
});
