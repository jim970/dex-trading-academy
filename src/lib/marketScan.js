/**
 * Market scanning: DexScreener pair discovery, scoring and quality filtering.
 *
 * Scores (0-100):
 *   liquidity 40 pts (full at $500K)
 *   24h volume   30 pts (full at $500K)
 *   24h buys+sells 20 pts (full at 1000)
 *   pool age     10 pts (full at 30 days)
 *
 * Sub-score formula: min(1, log10(1+value)/log10(1+full))^4 * points
 */

/** Chains covered by the scan. */
export const SCAN_CHAINS = [
  'solana',
  'ethereum',
  'base',
  'bsc',
  'arbitrum',
  'optimism',
  'polygon',
];

/** Native token used as the DexScreener search query per chain. */
export const CHAIN_QUERY = {
  solana: 'SOL',
  ethereum: 'ETH',
  base: 'ETH',
  bsc: 'BNB',
  arbitrum: 'ETH',
  optimism: 'ETH',
  polygon: 'MATIC',
};

/** Quality thresholds. A token must pass ALL of these. */
export const MIN_MARKET_CAP = 50000;
export const MIN_LIQUIDITY_USD = 50000;
export const MIN_SCORE = 70;

/** Score configuration: points and full-scale value per factor. */
export const SCORE_CONFIG = {
  liquidity: { points: 40, full: 500000 },
  volume: { points: 30, full: 500000 },
  txns: { points: 20, full: 1000 },
  poolAge: { points: 10, full: 30 * 24 * 60 * 60 * 1000 }, // 30 days in ms
};

/** Log-scaled sub-score: min(1, log10(1+v)/log10(1+full))^4 * points. */
function subScore(value, full, points) {
  const ratio = Math.log10(1 + value) / Math.log10(1 + full);
  return Math.pow(Math.min(1, ratio), 4) * points;
}

/** Pool age in milliseconds. */
function poolAgeMs(pair) {
  const created = pair.pairCreatedAt;
  if (!created) return 0;
  return Math.max(0, Date.now() - created);
}

/** Score a single pair. Returns total (0-100) plus per-factor breakdown. */
export function scoreToken(pair) {
  const liquidity = Number(pair.liquidity?.usd ?? 0);
  const volume = Number(pair.volume?.h24 ?? 0);
  const txns = Number((pair.txns?.h24?.buys ?? 0) + (pair.txns?.h24?.sells ?? 0));
  const age = poolAgeMs(pair);

  const parts = {
    liquidity: subScore(liquidity, SCORE_CONFIG.liquidity.full, SCORE_CONFIG.liquidity.points),
    volume: subScore(volume, SCORE_CONFIG.volume.full, SCORE_CONFIG.volume.points),
    txns: subScore(txns, SCORE_CONFIG.txns.full, SCORE_CONFIG.txns.points),
    poolAge: subScore(age, SCORE_CONFIG.poolAge.full, SCORE_CONFIG.poolAge.points),
  };

  return {
    total: Math.round(parts.liquidity + parts.volume + parts.txns + parts.poolAge),
    ...parts,
  };
}

/** True if a pair passes all quality thresholds. */
export function isQualityToken(pair, score) {
  const marketCap = Number(pair.marketCap ?? 0);
  const liquidity = Number(pair.liquidity?.usd ?? 0);
  return (
    marketCap >= MIN_MARKET_CAP &&
    liquidity >= MIN_LIQUIDITY_USD &&
    score.total >= MIN_SCORE
  );
}

/**
 * Fetch pairs per chain from DexScreener search, deduplicate by pairAddress
 * (keeping the pool with the most liquidity), score and apply quality filter.
 * Respects rate limits by issuing one request per chain sequentially.
 */
export async function scanTokens() {
  const allPairs = [];

  for (const chain of SCAN_CHAINS) {
    try {
      const res = await fetch(
        `https://api.dexscreener.com/latest/dex/search?q=${encodeURIComponent(CHAIN_QUERY[chain])}`
      );
      if (!res.ok) {
        console.warn(`DexScreener search failed for ${chain}: ${res.status}`);
        continue;
      }
      const data = await res.json();
      const pairs = (data.pairs ?? []).filter((p) => p.chainId === chain);
      allPairs.push(...pairs);
    } catch (err) {
      console.warn(`DexScreener search error for ${chain}:`, err.message);
    }
  }

  // Deduplicate by chain + baseToken address, keeping the pool with the most liquidity.
  const byToken = new Map();
  for (const pair of allPairs) {
    const chain = pair.chainId;
    const tokenAddress = pair.baseToken?.address;
    if (!chain || !tokenAddress) continue;
    const key = `${chain}:${tokenAddress}`;
    const existing = byToken.get(key);
    const liq = Number(pair.liquidity?.usd ?? 0);
    if (!existing || liq > Number(existing.liquidity?.usd ?? 0)) {
      byToken.set(key, pair);
    }
  }

  const tokens = Array.from(byToken.values());

  // Score and apply quality filter.
  return tokens
    .map((pair) => ({ pair, score: scoreToken(pair) }))
    .filter(({ pair, score }) => isQualityToken(pair, score))
    .map(({ pair, score }) => ({ ...pair, _score: score }));
}
