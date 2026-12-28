import { useState, useEffect, useRef } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { paperTrade } from '../lib/paperTrade';
import { AlertCircle, Info, ArrowRight, TrendingUp } from 'lucide-react';

const SLIPPAGE_BPS = 300; // reject a fill with more than 3% price impact

export default function Trade() {
  const { address } = useParams();
  const [searchParams] = useSearchParams();
  const chain = searchParams.get('chain');
  const { user } = useAuth();
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [orderAmount, setOrderAmount] = useState('');
  const [side, setSide] = useState(searchParams.get('side') === 'sell' ? 'sell' : 'buy');
  const [cash, setCash] = useState(null);
  const [held, setHeld] = useState('0');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submitSuccess, setSubmitSuccess] = useState(null);
  // Reused when the same order is retried, so the server can't fill it twice.
  const requestId = useRef(null);

  useEffect(() => {
    requestId.current = null;
  }, [address, chain, side, orderAmount]);

  useEffect(() => {
    let cancelled = false;
    setToken(null);
    setError(null);
    setSubmitError(null);
    setSubmitSuccess(null);
    setOrderAmount('');
    if (!address || !chain) {
      setLoading(false);
      return;
    }
    setLoading(true);
    paperTrade({ action: 'quote', chain, address })
      .then((quote) => !cancelled && setToken(quote))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [address, chain]);

  const loadBalances = async () => {
    if (!user || !token) return;
    const [account, position] = await Promise.all([
      supabase.from('paper_accounts').select('cash_balance').eq('user_id', user.id).maybeSingle(),
      supabase.from('paper_positions').select('quantity::text').eq('user_id', user.id)
        .eq('chain', token.chain).eq('token_address', token.address).maybeSingle(),
    ]);
    const failed = account.error || position.error;
    if (failed) {
      setSubmitError(failed.message);
      return;
    }
    setCash(account.data?.cash_balance ?? null);
    setHeld(position.data?.quantity ?? '0');
  };

  useEffect(() => {
    setCash(null);
    setHeld('0');
    loadBalances();
  }, [user, token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const amount = Number(orderAmount);
    if (!amount || amount <= 0) {
      setSubmitError('Invalid order amount');
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(null);
    try {
      if (!requestId.current) {
        requestId.current = crypto.randomUUID();
      }
      const { trade } = await paperTrade({
        action: 'trade',
        side,
        chain: token.chain,
        address: token.address,
        amount: orderAmount,
        requestId: requestId.current,
        slippageBps: SLIPPAGE_BPS,
      });
      setSubmitSuccess(`${side === 'buy' ? 'Bought' : 'Sold'} (simulated) at $${Number(trade.execution_price).toPrecision(6)}`);
      requestId.current = null;
      setOrderAmount('');
      await loadBalances();
    } catch (err) {
      setSubmitError(err.message || 'Trade failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (!address) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Search className="w-10 h-10 text-[#71717a] mb-3" />
        <h2 className="text-lg font-medium text-[#fafafa]">Choose a token from Markets</h2>
        <p className="text-[#71717a] text-sm mt-1">Select a token to start paper trading.</p>
        <Link
          to="/markets"
          className="mt-4 inline-block px-4 py-2 rounded-xl bg-[#141416] border border-[#27272a] text-sm text-[#38bdf8] hover:bg-[#0ea5e9]/10 transition-colors"
        >
          <ArrowRight className="w-3 h-3 mr-1" /> Browse Markets
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[500px]">
        <div className="w-8 h-8 border-2 border-[#0ea5e9]/30 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!address || !chain) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <h2 className="text-lg font-medium text-[#fafafa]">Choose a token from Markets</h2>
        <Link to="/markets" className="mt-4 inline-block px-4 py-2 rounded-xl bg-[#141416] border border-[#27272a] text-sm text-[#38bdf8]">Go to Markets</Link>
      </div>
    );
  }

  if (error || !token) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <AlertCircle className="w-10 h-10 text-[#ef4444] mb-3" />
        <h2 className="text-lg font-medium text-[#fafafa]">{error || 'Token not found'}</h2>
        <p className="text-[#71717a] text-sm mt-1">The token could not be loaded.</p>
        <Link to="/markets" className="mt-4 inline-block px-4 py-2 rounded-xl bg-[#141416] border border-[#27272a] text-sm text-[#38bdf8] hover:bg-[#0ea5e9]/10">Back to Markets</Link>
      </div>
    );
  }

  const change = token.change24h ?? 0;
  const isPositive = change >= 0;

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <Link to="/markets" className="flex items-center gap-2 text-sm text-[#0ea5e9] hover:text-[#38bdf8]">
          <ArrowRight className="w-3 h-3" /> Back to Markets
        </Link>
      </div>

      {/* Token header */}
      <div className="bg-[#141416] border border-[#27272a] rounded-2xl p-5">
        <div className="flex items-center gap-4 mb-5">
          <div>
            <h2 className="text-xl font-bold text-[#fafafa]">{token.name}</h2>
            <p className="text-[#71717a] text-sm">{token.symbol} · {token.chain}</p>
            <p className="text-xs text-[#525252] mt-1">{token.address}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
          <div className="bg-[#0a0a0b]/50 rounded-xl p-4">
            <div className="text-xs text-[#71717a]">Price</div>
            <div className="text-lg font-mono font-bold text-[#fafafa]">{'$' + Number(token.priceUsd).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 10 })}</div>
          </div>
          <div className="bg-[#0a0a0b]/50 rounded-xl p-4">
            <div className="text-xs text-[#71717a]">24h Change</div>
            <div className={`text-lg font-mono font-bold ${isPositive ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
              {change >= 0 ? '+' : ''}{change.toFixed(2)}%
            </div>
          </div>
          <div className="bg-[#0a0a0b]/50 rounded-xl p-4">
            <div className="text-xs text-[#71717a]">Liquidity</div>
            <div className="text-lg font-mono font-bold text-[#fafafa]">${Number(token.liquidityUsd ?? 0).toLocaleString()}</div>
          </div>
          <div className="bg-[#0a0a0b]/50 rounded-xl p-4">
            <div className="text-xs text-[#71717a]">24h Volume</div>
            <div className="text-lg font-mono font-bold text-[#fafafa]">${Number(token.volume24h ?? 0).toLocaleString()}</div>
          </div>
        </div>

        {/* Mini chart placeholder */}
        <div className="h-40 bg-[#0a0a0b]/50 rounded-xl border border-[#27272a]/50 flex items-center justify-center text-[#71717a] text-sm">
          Chart (Recharts integration) — placeholder
        </div>

        <div className="mt-4 bg-[#ef4444]/10 border border-[#ef4444]/20 rounded-xl p-3">
          <div className="flex items-start gap-2 text-xs text-[#ef4444]">
            <Info className="w-3 h-3 mt-0.5" />
            <div>
              <p className="font-medium">SIMULATED TRADING</p>
              <p className="mt-0.5">All trades are paper trades with virtual money. No real funds or crypto are involved.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Trading form */}
      <div className="bg-[#141416] border border-[#27272a] rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-[#fafafa] mb-4 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-[#22c55e]" /> Buy / Sell (Simulated)
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setSide('buy')}
              className={`px-4 py-3 rounded-xl font-semibold transition-colors ${side === 'buy' ? 'bg-[#22c55e]/20 text-[#22c55e] border border-[#22c55e]/30' : 'bg-[#0a0a0b]/50 text-[#a1a1aa] border border-[#27272a]/50'}`}
            >
              Buy
            </button>
            <button
              type="button"
              onClick={() => setSide('sell')}
              className={`px-4 py-3 rounded-xl font-semibold transition-colors ${side === 'sell' ? 'bg-[#ef4444]/20 text-[#ef4444] border border-[#ef4444]/30' : 'bg-[#0a0a0b]/50 text-[#a1a1aa] border border-[#27272a]/50'}`}
            >
              Sell
            </button>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-[#71717a]">{side === 'buy' ? 'Amount to spend (USD, minimum $10)' : `Amount to sell (${token.symbol} tokens)`}</label>
            <input
              type="number"
              step="any"
              value={orderAmount}
              onChange={(e) => setOrderAmount(e.target.value)}
              placeholder="0.00"
              className="w-full px-4 py-3 rounded-xl bg-[#0a0a0b] border border-[#27272a] text-[#fafafa] focus:outline-none focus:border-[#0ea5e9] focus:ring-1 focus:ring-[#0ea5e9]"
            />
          </div>

          <div className="text-xs text-[#71717a] space-y-1">
            <p>Cash: {cash == null ? '—' : `$${Number(cash).toLocaleString(undefined, { maximumFractionDigits: 2 })}`}</p>
            <p>You hold: {held} {token.symbol}</p>
            {side === 'sell' && Number(held) > 0 && (
              <button type="button" onClick={() => setOrderAmount(held)} className="text-[#38bdf8]">Sell all</button>
            )}
            <p>The server sets the price and applies a 0.3% fee, simulated gas and price impact (3% maximum).</p>
          </div>

          {submitError && (
            <div className="px-4 py-3 rounded-xl bg-[#ef4444]/10 border border-[#ef4444]/20 text-[#ef4444] text-sm">
              <AlertCircle className="w-4 h-4 inline mr-2" /> {submitError}
            </div>
          )}
          {submitSuccess && (
            <div className="px-4 py-3 rounded-xl bg-[#22c55e]/10 border border-[#22c55e]/20 text-[#22c55e] text-sm">
              {submitSuccess}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !orderAmount || !token}
            className="w-full py-3 rounded-xl bg-[#0ea5e9] text-white font-semibold flex items-center justify-center gap-2 hover:bg-[#0ea5e9]/90 disabled:opacity-50 transition-colors"
          >
            {submitting ? (
              <span className="flex items-center gap-1">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Executing...
              </span>
            ) : (
              <>
                <ArrowRight className="w-4 h-4" /> Execute {side} Order
              </>
            )}
          </button>
        </form>
      </div>

      <div className="text-xs text-[#525252] text-center">
        Simulated execution prices differ from live market prices to model slippage and fees.
      </div>
    </div>
  );
}
