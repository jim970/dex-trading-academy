import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, RefreshCw, AlertCircle, Info } from 'lucide-react';
import { onImageError, withFallback } from '../lib/imageHelper';

const CHAINS = [
  { id: 'solana', label: 'Solana', icon: '◐' },
  { id: 'ethereum', label: 'Ethereum', icon: '◆' },
  { id: 'base', label: 'Base', icon: '⬡' },
  { id: 'bsc', label: 'BNB Chain', icon: '◇' },
  { id: 'arbitrum', label: 'Arbitrum', icon: '◈' },
  { id: 'optimism', label: 'Optimism', icon: '◆' },
  { id: 'polygon', label: 'Polygon', icon: '◆' },
];

const SORT_OPTIONS = [
  { id: 'liquidity', label: 'Liquidity' },
  { id: 'volume', label: '24h Volume' },
  { id: 'marketCap', label: 'Market Cap' },
  { id: 'priceChange', label: 'Price Change' },
];

export default function Markets() {
  const [tokens, setTokens] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [filterChain, setFilterChain] = useState('all');
  const [sortBy, setSortBy] = useState('liquidity');
  const [stale, setStale] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchTokens = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`https://api.dexscreener.com/latest/dex/search?q=${encodeURIComponent(search || 'trending')}`);
      if (!res.ok) throw new Error('Failed to fetch market data');
      const data = await res.json();
      const pairs = data.pairs ?? [];
      setTokens(pairs);
      setLastUpdated(new Date().toISOString());
      setStale(false);
    } catch (err) {
      setError(err.message);
      setStale(true);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchTokens();
  }, [fetchTokens]);

  useEffect(() => {
    const timer = setTimeout(fetchTokens, 300);
    return () => clearTimeout(timer);
  }, [search, fetchTokens]);

  const filtered = tokens
    .filter((t) => {
      const matchesSearch = !search || t.baseToken?.name?.toLowerCase().includes(search.toLowerCase()) || t.baseToken?.symbol?.toLowerCase().includes(search.toLowerCase());
      const matchesChain = filterChain === 'all' || t.chainId === filterChain;
      return matchesSearch && matchesChain;
    })
    .sort((a, b) => {
      if (sortBy === 'liquidity') return (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0);
      if (sortBy === 'volume') return (b.volume?.h24 ?? 0) - (a.volume?.h24 ?? 0);
      if (sortBy === 'marketCap') return (b.fdv ?? 0) - (a.fdv ?? 0);
      if (sortBy === 'priceChange') return (b.priceChange?.h24 ?? 0) - (a.priceChange?.h24 ?? 0);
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

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#fafafa]">Markets</h1>
          <p className="text-[#71717a] text-sm">Discover DEX tokens across {CHAINS.length} chains</p>
        </div>
        <div className="flex items-center gap-2">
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
        </div>
      </div>

      {/* Search + filters */}
      <div className="bg-[#141416] border border-[#27272a] rounded-2xl p-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-3 w-4 h-4 text-[#71717a]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tokens..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-[#0a0a0b] border border-[#27272a] text-[#fafafa] placeholder-[#525252] focus:outline-none focus:border-[#0ea5e9] focus:ring-1 focus:ring-[#0ea5e9]"
            />
          </div>
          <div className="flex-1 lg:w-auto overflow-x-auto px-2">
            <div className="flex gap-2">
              <button
                onClick={() => setFilterChain('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${filterChain === 'all' ? 'bg-[#0ea5e9] text-white' : 'bg-[#1e1e22] text-[#a1a1aa] border border-[#27272a]'}`}
              >
                All Chains
              </button>
              {CHAINS.map((chain) => (
                <button
                  key={chain.id}
                  onClick={() => setFilterChain(chain.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${filterChain === chain.id ? 'bg-[#0ea5e9] text-white' : 'bg-[#1e1e22] text-[#a1a1aa] border border-[#27272a]'}`}
                >
                  {chain.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-[#71717a]">
            <span>Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-[#0a0a0b] border border-[#27272a] text-[#a1a1aa] rounded-lg px-3 py-1.5 focus:outline-none focus:border-[#0ea5e9]"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>{o.label}</option>
              ))}
            </select>
          </div>
          <span className="text-xs text-[#525252]">{filtered.length} tokens found</span>
        </div>
      </div>

      {/* Token list */}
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
              <th className="pb-3 font-medium text-right">Chain</th>
              <th className="pb-3 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((token) => {
              const change = token.priceChange?.h24 ?? 0;
              const isPositive = change >= 0;
              return (
                <tr key={token.pairAddress} className="border-b border-[#27272a]/50 last:border-0">
                  <td className="py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg overflow-hidden border border-[#27272a]/50">
                        <img src={withFallback(token.info?.imageUrl)} alt="" onError={onImageError} loading="lazy" decoding="async" className="w-full h-full object-cover" />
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
                  <td className="py-3 text-right text-sm text-[#a1a1aa]">{formatNumber(token.fdv)}</td>
                  <td className="py-3 text-right text-xs text-[#71717a]">{token.chainId}</td>
                  <td className="py-3 text-right">
                    <Link to={`/tokens/${token.baseToken?.address}?chain=${token.chainId}`} className="text-sm text-[#0ea5e9] hover:text-[#38bdf8] font-medium">View</Link>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && !error && (
              <tr>
                <td colSpan={8} className="py-8 text-center text-[#71717a]">No tokens found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="bg-[#141416]/50 border border-[#27272a]/50 rounded-xl p-3 text-xs text-[#71717a]">
        <Info className="w-3 h-3 inline mr-1" /> Market data provided by DexScreener public API. Prices are for simulation only — not financial advice.
      </div>
    </div>
  );
}
