import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Search, RefreshCw, AlertCircle, Info, ArrowRight, TrendingUp, TrendingDown } from 'lucide-react';
import { onImageError, withFallback } from '../lib/imageHelper';

export default function Trade() {
  const { address } = useParams();
  const { user } = useAuth();
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [orderAmount, setOrderAmount] = useState('');
  const [side, setSide] = useState('buy');
  const [estimatedPrice, setEstimatedPrice] = useState(null);
  const [slippage, setSlippage] = useState(0);
  const [fee, setFee] = useState(0);
  const [total, setTotal] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submitSuccess, setSubmitSuccess] = useState(null);

  useEffect(() => {
    if (address) {
      loadToken(address);
    }
  }, [address]);

  const loadToken = async (addr) => {
    setLoading(true);
    try {
      const res = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${addr}`);
      if (!res.ok) throw new Error('Token not found');
      const data = await res.json();
      const pair = (data.pairs ?? [])[0];
      setToken(pair || null);
      setError(pair ? null : 'Token not found on DexScreener');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const calculateEstimate = () => {
    if (!orderAmount || !token?.priceUsd) {
      setEstimatedPrice(null);
      setSlippage(0);
      setFee(0);
      setTotal(0);
      return;
    }
    const price = Number(token.priceUsd);
    const amount = Number(orderAmount);
    const slippagePct = 0.003; // 0.3% simulated slippage
    const feePct = 0.001; // 0.1% simulated fee
    const simulatedSlippage = price * slippagePct;
    const executionPrice = side === 'buy' ? price + simulatedSlippage : price - simulatedSlippage;
    const tradeTotal = amount * executionPrice;
    const tradeFee = tradeTotal * feePct;
    setEstimatedPrice(executionPrice);
    setSlippage(simulatedSlippage);
    setFee(tradeFee);
    setTotal(tradeTotal + tradeFee);
  };

  useEffect(() => {
    calculateEstimate();
  }, [orderAmount, side, token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      setSubmitError('Please sign in to trade');
      return;
    }
    if (!token) {
      setSubmitError('Token data unavailable');
      return;
    }
    const amount = Number(orderAmount);
    const price = Number(token.priceUsd);
    if (!amount || amount <= 0) {
      setSubmitError('Invalid order amount');
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const idempotencyKey = crypto.randomUUID();
      // Record order
      const { error: orderErr } = await supabase.from('paper_orders').insert({
        user_id: user.id,
        token_address: token.baseToken?.address || token.pairAddress,
        token_symbol: token.baseToken?.symbol || 'UNKNOWN',
        token_name: token.baseToken?.name || 'Unknown Token',
        chain: token.chainId,
        side,
        amount,
        limit_price: estimatedPrice ?? price,
        idempotency_key: idempotencyKey,
      });
      if (orderErr) throw orderErr;

      // Deduct/add balance and create position (atomic in app layer)
      if (side === 'buy') {
        const { data: account } = await supabase
          .from('paper_accounts')
          .select('balance')
          .eq('user_id', user.id)
          .single();
        const balance = account?.balance ?? 10000;
        const cost = total;
        if (balance < cost) {
          setSubmitError('Insufficient balance');
          setSubmitting(false);
          return;
        }
        await supabase
          .from('paper_accounts')
          .update({ balance: balance - cost })
          .eq('user_id', user.id);
      }

      // Record trade
      await supabase.from('paper_trades').insert({
        user_id: user.id,
        token_address: token.baseToken?.address || token.pairAddress,
        token_symbol: token.baseToken?.symbol || 'UNKNOWN',
        token_name: token.baseToken?.name || 'Unknown Token',
        chain: token.chainId,
        side,
        amount,
        price: estimatedPrice ?? price,
        fee,
        slippage,
        total,
        idempotency_key: idempotencyKey,
      });

      setSubmitSuccess(side === 'buy' ? 'Buy order executed (simulated)' : 'Sell order executed (simulated)');
      setOrderAmount('');
      setTimeout(() => setSubmitSuccess(null), 4000);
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

  if (error || !token) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <AlertCircle className="w-10 h-10 text-[#ef4444] mb-3" />
        <h2 className="text-lg font-medium text-[#fafafa]">{error || 'Token not found'}</h2>
        <p className="text-[#71717a] text-sm mt-1">The token could not be loaded from DexScreener.</p>
        <Link to="/markets" className="mt-4 inline-block px-4 py-2 rounded-xl bg-[#141416] border border-[#27272a] text-sm text-[#38bdf8] hover:bg-[#0ea5e9]/10">Back to Markets</Link>
      </div>
    );
  }

  const change = token.priceChange?.h24 ?? 0;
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
          <div className="w-14 h-14 rounded-xl overflow-hidden border border-[#27272a]/50 flex-shrink-0">
            <img src={withFallback(token.info?.imageUrl)} alt="" onError={onImageError} loading="lazy" decoding="async" className="w-full h-full object-cover" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#fafafa]">{token.baseToken?.name ?? 'Unknown Token'}</h2>
            <p className="text-[#71717a] text-sm">{token.baseToken?.symbol ?? '—'} · {token.chainId}</p>
            <p className="text-xs text-[#525252] mt-1">{token.pairAddress}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
          <div className="bg-[#0a0a0b]/50 rounded-xl p-4">
            <div className="text-xs text-[#71717a]">Price</div>
            <div className="text-lg font-mono font-bold text-[#fafafa]">{'$' + Number(token.priceUsd).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}</div>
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
              <p className="mt-0.5">All trades are paper trades with virtual USDT. No real funds or crypto are involved.</p>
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
            <label className="text-xs font-medium text-[#71717a]">Order amount (USDT)</label>
            <input
              type="number"
              step="0.01"
              value={orderAmount}
              onChange={(e) => setOrderAmount(e.target.value)}
              placeholder="0.00"
              className="w-full px-4 py-3 rounded-xl bg-[#0a0a0b] border border-[#27272a] text-[#fafafa] focus:outline-none focus:border-[#0ea5e9] focus:ring-1 focus:ring-[#0ea5e9]"
            />
          </div>

          <div className="grid grid-cols-3 gap-4 text-xs">
            <div className="bg-[#0a0a0b]/50 rounded-xl p-3">
              <div className="text-[#71717a]">Est. Price</div>
              <div className="text-[#fafafa] font-mono">{estimatedPrice ? '$' + estimatedPrice.toFixed(6) : '—'}</div>
            </div>
            <div className="bg-[#0a0a0b]/50 rounded-xl p-3">
              <div className="text-[#71717a]">Slippage</div>
              <div className="text-[#fafafa] font-mono">${slippage.toFixed(6)}</div>
            </div>
            <div className="bg-[#0a0a0b]/50 rounded-xl p-3">
              <div className="text-[#71717a]">Fee</div>
              <div className="text-[#fafafa] font-mono">${fee.toFixed(4)}</div>
            </div>
          </div>
          <div className="bg-[#0a0a0b]/50 border border-[#27272a]/50 rounded-xl p-4">
            <div className="flex justify-between text-sm">
              <span className="text-[#71717a]">Total</span>
              <span className="text-[#fafafa] font-bold font-mono">${total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT</span>
            </div>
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
