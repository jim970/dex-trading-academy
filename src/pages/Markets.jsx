import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Search, RefreshCw, AlertCircle, Info, ShieldAlert, Flame } from 'lucide-react';
import {
  scanTokens,
  SCAN_CHAINS,
  MIN_MARKET_CAP,
  MIN_LIQUIDITY_USD,
  MIN_SCORE,
} from '../lib/marketScan';
import { onImageError, withFallback } from '../lib/imageHelper';
import { gmgnHot } from '../lib/gmgnHot';

const SORT_OPTIONS = [
  { id: 'liquidity', label: 'Liquidity' },
  { id: 'volume', label: '24h Volume' },
  { id: 'marketCap', label: 'Market Cap' },
  { id: 'priceChange', label: 'Price Change' },
  { id: 'score', label: 'Quality Score' },
];

const GMGN_SORT_OPTIONS = [
  { id: 'visiting_count', label: 'Search Heat' },
  { id: 'liquidity', label: 'Liquidity' },
  { id: 'volume', label: 'Volume' },
  { id: 'marketCap', label: 'Market Cap' },
];

export default function Markets() {
  const [activeTab, setActiveTab] = useState('quality');
  const [tokens, setTokens] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [stale, setStale] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [sortBy, setSortBy] = useState('score');

  // GMGN Hot state
  const [gmgnTokens, setGmgnTokens] = useState([]);
  const [gmgnLoading, setGmgnLoading] = useState(false);
  const [gmgnError, setGmgnError] = useState(null);
  const [gmgnLastUpdated, setGmgnLastUpdated] = useState(null);
  const [gmgnSortBy, setGmgnSortBy] = useState('visiting_count');
  const gmgnIntervalRef = useRef(null);

  const fetchTokens = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const scored = await scanTokens();
      setTokens(scored);
      setLastUpdated(new Date().toISOString());
      setStale(false);
    } catch (err) {
      setError(err.message);
      setStale(true);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchGmgnHot = useCallback(async () => {
    setGmgnLoading(true);
    setGmgnError(null);
    try {
      const data = await gmgnHot();
      setGmgnTokens(data?.tokens ?? []);
      setGmgnLastUpdated(data?.lastUpdated ?? new Date().toISOString());
    } catch (err) {
      setGmgnError(err.message);
    } finally {
      setGmgnLoading(false);
    }
  }, []);

  // Quality scan: fetch on mount
  useEffect(() => {
    fetchTokens();
  }, [fetchTokens]);

  // GMGN Hot: fetch on tab switch + auto-refresh every 5 min while open
  useEffect(() => {
    if (activeTab === 'gmgn-hot') {
      fetchGmgnHot();
      gmgnIntervalRef.current = setInterval(fetchGmgnHot, 5 * 60 * 1000);
      return () => {
        if (gmgnIntervalRef.current) clearInterval(gmgnIntervalRef.current);
      };
    }
    if (gmgnIntervalRef.current) {
      clearInterval(gmgnIntervalRef.current);
      gmgnIntervalRef.current = null;
    }
  }, [activeTab, fetchGmgnHot]);

  const filtered = [...tokens]
    .sort((a, b) => {
      if (sortBy === 'score') return (b._score?.total ?? 0) - (a._score?.total ?? 0);
      if (sortBy === 'liquidity') return (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0);
      if (sortBy === 'volume') return (b.volume?.h24 ?? 0) - (a.volume?.h24 ?? 0);
      if (sortBy === 'marketCap') return (b.marketCap ?? 0) - (a.marketCap ?? 0);
      if (sortBy === 'priceChange') return (b.priceChange?.h24 ?? 0) - (a.priceChange?.h24 ?? 0);
      return 0;
    })
    .slice(0, 50);

  const gmgnFiltered = [...gmgnTokens]
    .sort((a, b) => {
      if (gmgnSortBy === 'visiting_count') return (b.visiting_count ?? 0) - (a.visiting_count ?? 0);
      if (gmgnSortBy === 'liquidity') return (b.liquidity ?? 0) - (a.liquidity ?? 0);
      if (gmgnSortBy === 'volume') return (b.volume ?? 0) - (a.volume ?? 0);
      if (gmgnSortBy === 'marketCap') return (b.market_cap ?? 0) - (a.market_cap ?? 0);
      return 0;
    })
    .slice(0, 50);

  const formatNumber = (num) => {
    if (num == null) return '—';
    if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
    if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
    if (num >= 1e3) return `$${(num / 1e3).toFixed(2)}K`;
    return `$${num.toFixed(2)}`;
  };

  const formatPrice = (price) => {
    const p = Number(price);
    if (!p) return '—';
    if (p < 0.0001) return p.toExponential(4);
    return `$${p.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}`;
  };

  const scoreColor = (score) => {
    if (score >= 70) return 'text-[#22c55e]';
    if (score >= 40) return 'text-[#f59e0b]';
    return 'text-[#ef4444]';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#fafafa]">Markets</h1>
          <p className="text-[#71717a] text-sm">
            {activeTab === 'quality'
              ? `Quality-filtered DEX tokens across ${SCAN_CHAINS.length} chains`
              : 'GMGN Hot — most-searched tokens'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === 'quality' && (
            <>
              <button
                onClick={fetchTokens}
                disabled={loading}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#141416] border border-[#27272a] text-sm font-medium transition-colors ${
                  loading ? 'opacity-60' : 'text-[#38bdf8] hover:bg-[#0ea5e9]/10'
                }`}
              >
                {loading && <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />}
                <RefreshCw className="w-4 h-4" />
              </button>
              {stale && (
                <span className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#ef4444]/10 text-[#ef4444] text-xs border border-[#ef4444]/20">
                  <AlertCircle className="w-3 h-3" /> Stale data
                </span>
              )}
              {lastUpdated && (
                <span className="text-xs text-[#525252]">Updated {new Date(lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              )}
            </>
          )}
          {activeTab === 'gmgn-hot' && (
            <>
              <button
                onClick={fetchGmgnHot}
                disabled={gmgnLoading}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#141416] border border-[#27272a] text-sm font-medium transition-colors ${
                  gmgnLoading ? 'opacity-60' : 'text-[#38bdf8] hover:bg-[#0ea5e9]/10'
                }`}
              >
                {gmgnLoading && <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />}
                <RefreshCw className="w-4 h-4" />
              </button>
              {gmgnLastUpdated && (
                <span className="text-xs text-[#525252]">Last updated {new Date(gmgnLastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              )}
            </>
          )}
        </div>
      </div>

      {/* Tab toggle */}
      <div className="flex gap-2">
        <button
          onClick={() => setActiveTab('quality')}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
            activeTab === 'quality'
              ? 'bg-[#0ea5e9] text-white'
              : 'bg-[#141416] border border-[#27272a] text-[#a1a1aa] hover:text-[#fafafa]'
          }`}
        >
          Quality Scan
        </button>
        <button
          onClick={() => setActiveTab('gmgn-hot')}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors flex items-center gap-1 ${
            activeTab === 'gmgn-hot'
              ? 'bg-[#0ea5e9] text-white'
              : 'bg-[#141416] border border-[#27272a] text-[#a1a1aa] hover:text-[#fafafa]'
          }`}
        >
          <Flame className="w-4 h-4" /> GMGN Hot
        </button>
      </div>

      {activeTab === 'quality' && (
        <>
          {/* Active quality filters */}
          <div className="bg-[#141416] border border-[#27272a] rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <ShieldAlert className="w-4 h-4 text-[#0ea5e9]" />
              <span className="text-sm font-semibold text-[#fafafa]">Active quality filters</span>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 text-sm text-[#a1a1aa]">
              <span>Market cap ≥ <span className="text-[#fafafa]">${formatNumber(MIN_MARKET_CAP)}</span></span>
              <span>Liquidity ≥ <span className="text-[#fafafa]">${formatNumber(MIN_LIQUIDITY_USD)}</span></span>
              <span>Quality score ≥ <span className="text-[#fafafa]">${MIN_SCORE}</span></span>
              <span>Chains: <span className="text-[#fafafa]">{SCAN_CHAINS.join(', ')}</span></span>
            </div>
            <div className="mt-3 text-xs text-[#ef4444]/80">
              A high quality score does not mean a token is safe. DEX trading involves significant risk —
              always do your own research before interacting with any contract.
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#71717a]">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-[#0a0a0b] border border-[#27272a] text-[#a1a1aa] rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-[#0ea5e9]"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>{o.label}</option>
              ))}
            </select>
            <span className="text-xs text-[#525252] ml-2">{filtered.length} tokens shown</span>
          </div>

          {error && (
            <div className="bg-[#ef4444]/10 border border-[#ef4444]/20 rounded-2xl p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-[#ef4444] flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-medium text-[#ef4444]">Unable to load market data</h3>
                  <p className="text-xs text-[#71717a] mt-1">{error}</p>
                </div>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#27272a] text-xs text-[#71717a] uppercase tracking-wider">
                  <th className="pb-3 font-medium">Token</th>
                  <th className="pb-3 font-medium text-right">Price</th>
                  <th className="pb-3 font-medium text-right">24h Change</th>
                  <th className="pb-3 font-medium text-right">Volume</th>
                  <th className="pb-3 font-medium text-right">Liquidity</th>
                  <th className="pb-3 font-medium text-right">Market Cap</th>
                  <th className="pb-3 font-medium text-center">Score</th>
                  <th className="pb-3 font-medium text-right">Chain</th>
                  <th className="pb-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((token) => {
                  const change = Number(token.priceChange?.h24 ?? 0);
                  const isPositive = change >= 0;
                  const score = token._score?.total ?? 0;
                  return (
                    <tr key={token.pairAddress} className="border-b border-[#27272a]/50 last:border-0">
                      <td className="py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg overflow-hidden border border-[#27272a]/50">
                            <img
                              src={withFallback(token.info?.imageUrl)}
                              alt=""
                              onError={onImageError}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-[#fafafa]">{token.baseToken?.name ?? 'Unknown'}</div>
                            <div className="text-xs text-[#71717a]">{token.baseToken?.symbol ?? '—'}</div>
                            <div className="text-xs text-[#525252] truncate max-w-xs">{token.pairAddress}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 text-right font-mono text-sm text-[#fafafa]">{formatPrice(token.priceUsd)}</td>
                      <td className="py-3 text-right">
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${isPositive ? 'bg-[#22c55e]/10 text-[#22c55e]' : 'bg-[#ef4444]/10 text-[#ef4444]'}`}>
                          {change >= 0 ? '+' : ''}{change.toFixed(2)}%
                        </span>
                      </td>
                      <td className="py-3 text-right text-sm text-[#a1a1aa]">{formatNumber(token.volume?.h24)}</td>
                      <td className="py-3 text-right text-sm text-[#a1a1aa]">{formatNumber(token.liquidity?.usd)}</td>
                      <td className="py-3 text-right text-sm text-[#a1a1aa]">{formatNumber(token.marketCap)}</td>
                      <td className="py-3 text-center">
                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${scoreColor(score)}`}>
                          {score}
                        </span>
                      </td>
                      <td className="py-3 text-right text-xs text-[#71717a]">{token.chainId}</td>
                      <td className="py-3 text-right">
                        <Link
                          to={`/tokens/${token.baseToken?.address}?chain=${token.chainId}`}
                          className="text-sm text-[#0ea5e9] hover:text-[#38bdf8] font-medium"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && !error && (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-[#71717a]">
                      No quality tokens found. Try again or relax the filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {activeTab === 'gmgn-hot' && (
        <>
          <div className="bg-[#141416] border border-[#27272a] rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <Flame className="w-4 h-4 text-[#f59e0b]" />
              <span className="text-sm font-semibold text-[#fafafa]">GMGN Hot — most-searched tokens</span>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 text-sm text-[#a1a1aa]">
              <span>Market cap ≥ <span className="text-[#fafafa]">${formatNumber(MIN_MARKET_CAP)}</span></span>
              <span>Liquidity ≥ <span className="text-[#fafafa]">${formatNumber(MIN_LIQUIDITY_USD)}</span></span>
              <span>Chains: <span className="text-[#fafafa]">solana, ethereum, base, bsc, arbitrum</span></span>
              <span>Interval: <span className="text-[#fafafa]">1h</span></span>
            </div>
            <div className="mt-3 text-xs text-[#ef4444]/80">
              GMGN hot-searches data. A high search volume does not mean a token is safe.
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#71717a]">Sort by:</span>
            <select
              value={gmgnSortBy}
              onChange={(e) => setGmgnSortBy(e.target.value)}
              className="bg-[#0a0a0b] border border-[#27272a] text-[#a1a1aa] rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-[#0ea5e9]"
            >
              {GMGN_SORT_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>{o.label}</option>
              ))}
            </select>
            <span className="text-xs text-[#525252] ml-2">{gmgnFiltered.length} tokens shown</span>
          </div>

          {gmgnError && (
            <div className="bg-[#ef4444]/10 border border-[#ef4444]/20 rounded-2xl p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-[#ef4444] flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-medium text-[#ef4444]">Unable to load GMGN data</h3>
                  <p className="text-xs text-[#71717a] mt-1">{gmgnError}</p>
                </div>
              </div>
            </div>
          )}

          {gmgnLoading && (
            <div className="flex items-center justify-center py-8">
              <div className="w-8 h-8 border-2 border-[#0ea5e9]/30 border-t-transparent rounded-full animate-spin" />
            </div>
          )}

          {!gmgnLoading && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#27272a] text-xs text-[#71717a] uppercase tracking-wider">
                    <th className="pb-3 font-medium">Rank</th>
                    <th className="pb-3 font-medium">Token</th>
                    <th className="pb-3 font-medium text-right">Price</th>
                    <th className="pb-3 font-medium text-right">Market Cap</th>
                    <th className="pb-3 font-medium text-right">Liquidity</th>
                    <th className="pb-3 font-medium text-right">Volume (1h)</th>
                    <th className="pb-3 font-medium text-right">Search Heat</th>
                    <th className="pb-3 font-medium text-right">Chain</th>
                    <th className="pb-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {gmgnFiltered.map((token) => (
                    <tr key={`${token.chainId}-${token.address}`} className="border-b border-[#27272a]/50 last:border-0">
                      <td className="py-3 text-center text-xs text-[#71717a]">{token.rank ?? '—'}</td>
                      <td className="py-3">
                        <div className="text-sm font-semibold text-[#fafafa]">{token.name ?? 'Unknown'}</div>
                        <div className="text-xs text-[#71717a]">{token.symbol ?? '—'}</div>
                        <div className="text-xs text-[#525252] truncate max-w-xs">{token.address}</div>
                      </td>
                      <td className="py-3 text-right font-mono text-sm text-[#fafafa]">{formatPrice(token.price)}</td>
                      <td className="py-3 text-right text-sm text-[#a1a1aa]">{formatNumber(token.market_cap)}</td>
                      <td className="py-3 text-right text-sm text-[#a1a1aa]">{formatNumber(token.liquidity)}</td>
                      <td className="py-3 text-right text-sm text-[#a1a1aa]">{formatNumber(token.volume)}</td>
                      <td className="py-3 text-right text-sm text-[#a1a1aa]">{token.visiting_count ?? '—'}</td>
                      <td className="py-3 text-right text-xs text-[#71717a]">{token.chainId}</td>
                      <td className="py-3 text-right">
                        <Link
                          to={`/tokens/${token.address}?chain=${token.chainId}`}
                          className="text-sm text-[#0ea5e9] hover:text-[#38bdf8] font-medium"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {gmgnFiltered.length === 0 && !gmgnError && (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-[#71717a]">
                        No GMGN hot tokens found matching filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          <div className="bg-[#141416]/50 border border-[#27272a]/50 rounded-xl p-3 text-xs text-[#71717a]">
            <Info className="w-3 h-3 inline mr-1" /> Data provided by GMGN OpenAPI. Prices are for simulation only — not financial advice.
          </div>
        </>
      )}

      <div className="bg-[#141416]/50 border border-[#27272a]/50 rounded-xl p-3 text-xs text-[#71717a]">
        <Info className="w-3 h-3 inline mr-1" /> Market data provided by DexScreener public API. Prices are for simulation only — not financial advice.
      </div>
    </div>
  );
}
