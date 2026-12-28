import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Activity,
  Clock,
  RefreshCw,
} from 'lucide-react';

const statCards = [
  { label: 'Total Equity', value: '$10,000.00', change: '+0.0%', icon: DollarSign, color: 'text-[#38bdf8]' },
  { label: 'Available USDT', value: '$10,000.00', change: '0.0%', icon: DollarSign, color: 'text-[#a1a1aa]' },
  { label: 'Open Positions', value: '0', change: '—', icon: Activity, color: 'text-[#a1a1aa]' },
  { label: 'Total P&L', value: '$0.00', change: '0.0%', icon: DollarSign, color: 'text-[#a1a1aa]' },
];

export default function Dashboard() {
  const { user, profile } = useAuth();
  const [stats, setStats] = useState(statCards);
  const [loading, setLoading] = useState(true);
  const [recentActivity, setRecentActivity] = useState([]);

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      // Fetch paper account
      const { data: account } = await supabase
        .from('paper_accounts')
        .select('*')
        .eq('user_id', user.id)
        .single();

      // Fetch positions
      const { data: positions } = await supabase
        .from('paper_positions')
        .select('*')
        .eq('user_id', user.id);

      // Fetch recent trades
      const { data: trades } = await supabase
        .from('paper_trades')
        .select('*')
        .eq('user_id', user.id)
        .order('executed_at', { ascending: false })
        .limit(10);

      const balance = account?.balance ?? 10000;
      const positionCount = positions?.length ?? 0;
      const totalInvested = positions?.reduce((sum, p) => sum + Number(p.average_entry_price) * Number(p.amount), 0) ?? 0;
      const totalEquity = balance + totalInvested;
      const totalPnL = totalEquity - 10000;

      setStats([
        { label: 'Total Equity', value: `$${totalEquity.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, change: totalPnL >= 0 ? `+${(totalPnL / 10000 * 100).toFixed(2)}%` : `${(totalPnL / 10000 * 100).toFixed(2)}%`, icon: DollarSign, color: totalPnL >= 0 ? 'text-[#22c55e]' : 'text-[#ef4444]' },
        { label: 'Available USDT', value: `$${balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, change: '0.0%', icon: DollarSign, color: 'text-[#a1a1aa]' },
        { label: 'Open Positions', value: String(positionCount), change: '—', icon: Activity, color: 'text-[#a1a1aa]' },
        { label: 'Total P&L', value: `$${totalPnL.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, change: totalPnL >= 0 ? `+${(totalPnL / 10000 * 100).toFixed(2)}%` : `${(totalPnL / 10000 * 100).toFixed(2)}%`, icon: DollarSign, color: totalPnL >= 0 ? 'text-[#22c55e]' : 'text-[#ef4444]' },
      ]);

      setRecentActivity(
        (trades ?? []).map((t) => ({
          id: t.id,
          type: t.side === 'buy' ? 'Buy' : 'Sell',
          token: t.token_symbol,
          amount: `$${Number(t.total).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          time: new Date(t.executed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          side: t.side,
        }))
      );
    } catch (err) {
      console.error('Dashboard load error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[400px]">
        <div className="w-8 h-8 border-2 border-[#0ea5e9]/30 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#fafafa]">Dashboard</h1>
          <p className="text-[#71717a] text-sm">Your simulated trading overview</p>
        </div>
        <button className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#141416] border border-[#27272a] text-sm text-[#38bdf8] hover:bg-[#0ea5e9]/10 transition-colors">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-[#141416] border border-[#27272a] rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 rounded-xl bg-[#0a0a0b]/50 flex items-center justify-center ${stat.color}`}>
                <stat.icon className="w-5 h-5" />
              </div>
              <span className="text-[#71717a] text-xs">{stat.change}</span>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold text-[#fafafa]">{stat.value}</span>
            </div>
            <p className="text-[#71717a] text-sm mt-2">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Recent activity */}
      <div className="bg-[#141416] border border-[#27272a] rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-[#fafafa] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#0ea5e9]" /> Recent Activity
          </h2>
        </div>
        {recentActivity.length === 0 ? (
          <div className="text-center py-8 text-[#71717a]">
            <p className="text-sm">No recent trading activity</p>
            <p className="text-xs text-[#525252] mt-1">Start trading on the Markets page</p>
          </div>
        ) : (
          <div className="space-y-3">
            {recentActivity.map((a) => (
              <div key={a.id} className="flex items-center justify-between py-2 border-b border-[#27272a]/50 last:border-0">
                <div className="flex items-center gap-3">
                  <span className={`text-xs font-medium ${a.side === 'buy' ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
                    {a.type} {a.token}
                  </span>
                  <span className="text-xs text-[#71717a]">{a.time}</span>
                </div>
                <span className="text-sm font-mono text-[#fafafa]">{a.amount}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-[#141416] border border-[#27272a] rounded-2xl p-5 h-64 flex items-center justify-center text-[#71717a]">
        <p>Performance chart coming soon — connect live market data to view your equity curve.</p>
      </div>
    </div>
  );
}
