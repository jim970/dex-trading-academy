import { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Link as LuLink, ExternalLink, RefreshCw, AlertTriangle, Info, ArrowRight, Watch, DollarSign } from 'lucide-react';
import { onImageError, withFallback } from '../lib/imageHelper';

export default function TokenDetail() {
  const { address } = useParams();
  const [searchParams] = useSearchParams();
  const chain = searchParams.get('chain');
  const { user } = useAuth();
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [watching, setWatching] = useState(false);

  useEffect(() => {
    if (address) loadToken(address);
  }, [address, chain]);

  const loadToken = async (addr) => {
    setLoading(true);
    try {
      const res = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${addr}`);
      if (!res.ok) throw new Error('Token not found');
      const data = await res.json();
      // Deepest pool on the chosen chain where this token is the one being priced.
      const pair = (data.pairs ?? [])
        .filter((p) => (!chain || p.chainId === chain) && p.baseToken?.address?.toLowerCase() === addr.toLowerCase())
        .sort((x, y) => (y.liquidity?.usd ?? 0) - (x.liquidity?.usd ?? 0))[0];
      setToken(pair || null);
      setError(pair ? null : 'No market data available for this token');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[600px]">
        <div className="w-8 h-8 border-2 border-[#0ea5e9]/30 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !token) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <AlertTriangle className="w-10 h-10 text-[#ef4444] mb-3" />
        <h2 className="text-lg font-medium text-[#fafafa]">{error || 'Token not found'}</h2>
        <Link to="/markets" className="mt-4 inline-block px-4 py-2 rounded-xl bg-[#141416] border border-[#27272a] text-sm text-[#38bdf8] hover:bg-[#0ea5e9]/10">
          <ArrowRight className="w-3 h-3 mr-1" /> Back to Markets
        </Link>
      </div>
    );
  }

  const change = token.priceChange?.h24 ?? 0;
  const isPositive = change >= 0;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <Link to="/markets" className="flex items-center gap-2 text-sm text-[#0ea5e9] hover:text-[#38bdf8]">
        <ArrowRight className="w-3 h-3" /> Back to Markets
      </Link>

      {/* Header */}
      <div className="bg-[#141416] border border-[#27272a] rounded-2xl p-5">
        <div className="flex items-center gap-4 mb-5">
          <div className="w-16 h-16 rounded-xl overflow-hidden border border-[#27272a]/50 flex-shrink-0">
            <img src={withFallback(token.info?.imageUrl)} alt="" onError={onImageError} loading="lazy" decoding="async" className="w-full h-full object-cover" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-2xl font-bold text-[#fafafa]">{token.baseToken?.name ?? 'Unknown Token'}</h1>
              <span className="text-xs font-medium text-[#0ea5e9] bg-[#0ea5e9]/10 px-2 py-0.5 rounded">{token.chainId}</span>
            </div>
            <div className="text-[#71717a] text-sm">{token.baseToken?.symbol ?? '—'} · {token.baseToken?.address ?? '—'}</div>
            <div className="text-xs text-[#525252] mt-1">{token.pairAddress}</div>
          </div>
          <div>
            <button
              onClick={() => { setWatching(true); setTimeout(() => setWatching(false), 1500); }}
              className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${watching ? 'bg-[#22c55e]' : 'bg-[#1e1e22] border border-[#27272a]'}`}
              title="Watchlist"
            >
              <Watch className={`w-5 h-5 ${watching ? 'text-white' : 'text-[#71717a]'}`} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
          <div className="bg-[#0a0a0b]/50 rounded-xl p-4">
            <div className="text-xs text-[#71717a]">Price</div>
            <div className="text-lg font-mono font-bold text-[#fafafa]">${Number(token.priceUsd).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}</div>
          </div>
          <div className="bg-[#0a0a0b]/50 rounded-xl p-4">
            <div className="text-xs text-[#71717a]">24h Change</div>
            <div className={`text-lg font-mono font-bold ${isPositive ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
              {change >= 0 ? '+' : ''}{change.toFixed(2)}%
            </div>
          </div>
          <div className="bg-[#0a0a0b]/50 rounded-xl p-4">
            <div className="text-xs text-[#71717a]">Liquidity</div>
            <div className="text-lg font-mono font-bold text-[#fafafa]">${Number(token.liquidity?.usd ?? 0).toLocaleString()}</div>
          </div>
          <div className="bg-[#0a0a0b]/50 rounded-xl p-4">
            <div className="text-xs text-[#71717a]">Market Cap</div>
            <div className="text-lg font-mono font-bold text-[#fafafa]">${Number(token.fdv ?? 0).toLocaleString()}</div>
          </div>
          <div className="bg-[#0a0a0b]/50 rounded-xl p-4">
            <div className="text-xs text-[#71717a]">24h Volume</div>
            <div className="text-lg font-mono font-bold text-[#fafafa]">${Number(token.volume?.h24 ?? 0).toLocaleString()}</div>
          </div>
          <div className="bg-[#0a0a0b]/50 rounded-xl p-4">
            <div className="text-xs text-[#71717a]">Pair Address</div>
            <div className="text-xs font-mono text-[#71717a] break-all">{token.pairAddress}</div>
          </div>
        </div>

        {/* Chart placeholder */}
        <div className="h-56 bg-[#0a0a0b]/50 rounded-xl border border-[#27272a]/50 flex items-center justify-center text-[#71717a] text-sm mb-5">
          Price chart — Recharts integration placeholder
        </div>

        <div className="bg-[#ef4444]/10 border border-[#ef4444]/20 rounded-xl p-4">
          <div className="flex items-start gap-2 text-xs text-[#ef4444]">
            <AlertTriangle className="w-3 h-3 mt-0.5" />
            <div>
              <p className="font-medium">Risk Warning</p>
              <p className="mt-0.5">DEX trading involves significant risk. Tokens can be volatile, illiquid, or risky. This is simulated trading with virtual USDT — no real funds are involved.</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <a
            href={`https://dexscreener.com/${token.chainId}/${token.pairAddress}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-3 rounded-xl bg-[#0a0a0b] border border-[#27272a] flex items-center justify-center gap-2 text-sm font-medium text-[#38bdf8] hover:bg-[#0ea5e9]/10 transition-colors"
          >
            <ExternalLink className="w-4 h-4" /> View on DexScreener
          </a>
        </div>
      </div>

      {/* Trade buttons */}
      <div className="bg-[#141416] border border-[#27272a] rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-[#fafafa] flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-[#0ea5e9]" /> Trade {token.baseToken?.symbol ?? 'Token'}
          </h3>
          <span className="text-xs text-[#71717a]">SIMULATED</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Link
            to={`/trade/${token.baseToken.address}?chain=${token.chainId}&side=buy`}
            className="px-4 py-3 rounded-xl bg-[#22c55e]/10 border border-[#22c55e]/20 text-[#22c55e] text-sm font-semibold hover:bg-[#22c55e]/20 transition-colors"
          >
            Buy
          </Link>
          <Link
            to={`/trade/${token.baseToken.address}?chain=${token.chainId}&side=sell`}
            className="px-4 py-3 rounded-xl bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444] text-sm font-semibold hover:bg-[#ef4444]/20 transition-colors"
          >
            Sell
          </Link>
        </div>
        <p className="text-xs text-[#525252] mt-3">Trade with virtual USDT on the Trade page.</p>
      </div>
    </div>
  );
}
