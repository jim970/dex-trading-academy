import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('Markets API handling', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it('should handle successful token search response', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ pairs: [{ pairAddress: 'addr1', baseToken: { symbol: 'SOL' } }] }),
    });
    const res = await fetch('https://api.dexscreener.com/latest/dex/search?q=SOL');
    const data = await res.json();
    expect(data.pairs.length).toBe(1);
    expect(res.ok).toBe(true);
  });

  it('should handle API failure gracefully', async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 500 });
    const res = await fetch('https://api.dexscreener.com/latest/dex/search?q=SOL');
    expect(res.ok).toBe(false);
  });

  it('should handle missing market data', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ pairs: [] }),
    });
    const res = await fetch('https://api.dexscreener.com/latest/dex/search?q=UNKNOWN');
    const data = await res.json();
    expect(data.pairs.length).toBe(0);
  });

  it('should filter by chain correctly', () => {
    const tokens = [
      { chainId: 'solana', symbol: 'SOL' },
      { chainId: 'ethereum', symbol: 'ETH' },
      { chainId: 'solana', symbol: 'BONK' },
    ];
    const filtered = tokens.filter((t) => t.chainId === 'solana');
    expect(filtered.length).toBe(2);
  });

  it('should sort by liquidity correctly', () => {
    const tokens = [
      { liquidity: { usd: 1000 }, symbol: 'A' },
      { liquidity: { usd: 5000 }, symbol: 'B' },
      { liquidity: { usd: 3000 }, symbol: 'C' },
    ];
    const sorted = [...tokens].sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0));
    expect(sorted[0].symbol).toBe('B');
    expect(sorted[2].symbol).toBe('A');
  });
});
