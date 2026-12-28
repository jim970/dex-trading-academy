import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Trophy, TrendingUp, TrendingDown, ShieldAlert, Clock, CheckCircle, AlertTriangle } from 'lucide-react';

export default function PropLab() {
  const { user } = useAuth();
  const [challenge, setChallenge] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    loadChallenge();
  }, [user]);

  const loadChallenge = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data } = await supabase
        .from('trading_challenges')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      setChallenge(data || null);
    } catch (err) {
      console.error('Challenge load error:', err);
    } finally {
      setLoading(false);
    }
  };

  const createChallenge = async () => {
    if (!user) return;
    setCreating(true);
    try {
      const { error } = await supabase.from('trading_challenges').insert({
        user_id: user.id,
        starting_capital: 10000,
        current_equity: 10000,
        profit_target: 2000, // 20% profit target
        max_total_drawdown: 1000, // 10% max drawdown
        max_daily_loss: 500, // 5% daily loss limit
        max_position_size: 1000, // 10% max position
        min_trading_days: 5,
        leverage: 1,
        status: 'active',
      });
      if (error) throw error;
      await loadChallenge();
    } catch (err) {
      console.error('Create challenge error:', err);
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[500px]">
        <div className="w-8 h-8 border-2 border-[#0ea5e9]/30 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!challenge) {
    return (
      <div className="max-w-md mx-auto py-20 text-center">
        <div className="w-16 h-16 rounded-full bg-[#0ea5e9]/20 flex items-center justify-center text-[#38bdf8] font-bold mx-auto mb-6">
          <Trophy className="w-8 h-8" />
        </div>
        <h1 className="text-xl font-bold text-[#fafafa] mb-2">Prop Lab</h1>
        <p className="text-[#71717a] text-sm mb-8">Start a simulated trading challenge to test your skills</p>
        <button
          onClick={createChallenge}
          className="px-6 py-3 rounded-xl bg-[#0ea5e9] text-white font-semibold hover:bg-[#0ea5e9]/90 transition-colors"
          disabled={creating}
        >
          {creating ? 'Creating...' : 'Create Challenge ($10,000 Virtual)'}
        </button>
        <p className="mt-4 text-xs text-[#525252]">All accounts are SIMULATED — no real funds involved.</p>
      </div>
    );
  }

  const profitPct = ((challenge.current_equity - challenge.starting_capital) / challenge.starting_capital) * 100;
  const targetProgress = Math.min(((challenge.current_equity - challenge.starting_capital) / challenge.profit_target) * 100, 100);
  const drawdownPct = Math.min((challenge.overall_drawdown / challenge.max_total_drawdown) * 100, 100);

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <h1 className="text-xl font-bold text-[#fafafa]">Prop Lab</h1>
      <p className="text-[#71717a] text-sm">Simulated trading challenges — all accounts explicitly labelled SIMULATED</p>

      {/* Challenge card */}
      <div className="bg-[#141416] border border-[#27272a] rounded-2xl p-5">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[#0ea5e9]" />
            <span className={`text-sm font-semibold ${challenge.status === 'active' ? 'text-[#22c55e]' : 'text-[#71717a]'}`}>
              {challenge.status.charAt(0).toUpperCase() + challenge.status.slice(1)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
          <div className="space-y-2">
            <div className="text-xs text-[#71717a]">Starting Capital</div>
            <div className="text-lg font-mono text-[#fafafa]">${challenge.starting_capital.toLocaleString()} USDT</div>
          </div>
          <div className="space-y-2">
            <div className="text-xs text-[#71717a]">Current Equity</div>
            <div className="text-lg font-mono text-[#fafafa]">${challenge.current_equity.toLocaleString()} USDT</div>
          </div>
          <div className="space-y-2">
            <div className="text-xs text-[#71717a]">Profit Target</div>
            <div className="text-lg font-mono text-[#fafafa]">${challenge.profit_target.toLocaleString()} USDT</div>
          </div>
          <div className="space-y-2">
            <div className="text-xs text-[#71717a]">Max Drawdown</div>
            <div className="text-lg font-mono text-[#fafafa]">${challenge.max_total_drawdown.toLocaleString()} USDT</div>
          </div>
        </div>

        {/* Progress bars */}
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#71717a]">Profit Target Progress</span>
              <span className="text-[#fafafa]">{targetProgress.toFixed(0)}%</span>
            </div>
            <div className="w-full bg-[#27272a] h-2 rounded-full overflow-hidden">
              <div className={`bg-[#0ea5e9] h-full rounded-full`} style={{ width: `${Math.min(targetProgress, 100)}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#71717a]">Overall Drawdown</span>
              <span className="text-[#fafafa]">{drawdownPct.toFixed(0)}%</span>
            </div>
            <div className="w-full bg-[#27272a] h-2 rounded-full overflow-hidden">
              <div className={`bg-[#ef4444] h-full rounded-full`} style={{ width: `${Math.min(drawdownPct, 100)}%` }} />
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-[#27272a]/50 grid grid-cols-2 gap-4 text-xs">
          <div className="bg-[#0a0a0b]/50 rounded-xl p-3">
            <div className="text-[#71717a]">Min Trading Days</div>
            <div className="text-[#fafafa]">{challenge.trading_days} / {challenge.min_trading_days}</div>
          </div>
          <div className="bg-[#0a0a0b]/50 rounded-xl p-3">
            <div className="text-[#71717a]">Max Position Size</div>
            <div className="text-[#fafafa]">${challenge.max_position_size.toLocaleString()} USDT</div>
          </div>
        </div>

        {(challenge.violations ?? []).length > 0 && (
          <div className="mt-4 bg-[#ef4444]/10 border border-[#ef4444]/20 rounded-xl p-3">
            <h4 className="text-xs font-bold text-[#ef4444] mb-1 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" /> Violations
            </h4>
            <p className="text-xs text-[#71717a]">{JSON.stringify(challenge.violations)}</p>
          </div>
        )}
      </div>

      <div className="bg-[#141416]/50 border border-[#27272a]/50 rounded-xl p-4">
        <h3 className="text-xs font-bold text-[#71717a] uppercase tracking-wider mb-3">Challenge Rules</h3>
        <div className="space-y-2 text-xs text-[#a1a1aa]">
          <p>• Reach {((challenge.profit_target / challenge.starting_capital) * 100).toFixed(0)}% profit to complete the challenge</p>
          <p>• Max total drawdown: {((challenge.max_total_drawdown / challenge.starting_capital) * 100).toFixed(0)}%</p>
          <p>• Max daily loss: {((challenge.max_daily_loss / challenge.starting_capital) * 100).toFixed(0)}%</p>
          <p>• Minimum {challenge.min_trading_days} trading days required</p>
          <p>• Leverage: {challenge.leverage}x (disabled)</p>
        </div>
      </div>

      <div className="bg-[#ef4444]/10 border border-[#ef4444]/20 rounded-xl p-4">
        <h3 className="text-xs font-bold text-[#ef4444] uppercase tracking-wider mb-2">Important Notice</h3>
        <p className="text-xs text-[#a1a1aa]">
          This is a SIMULATED trading challenge. No real money, no guaranteed payouts, and no funded accounts.
          All balances and equity are virtual.
        </p>
      </div>
    </div>
  );
}
