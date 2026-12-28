import { useState } from 'react';
import { Trophy, Clock, Users, Medal, AlertTriangle } from 'lucide-react';

const competitions = [
  {
    id: 'weekly-solana',
    title: 'Weekly Solana Sprint',
    description: 'Trade Solana DEX tokens and compete for the top spot.',
    entries: 124,
    prizePool: 'SIMULATED',
    startDate: 'Today',
    endDate: '7 days',
    status: 'active',
    type: 'weekly',
  },
  {
    id: 'monthly-multi',
    title: 'Multi-Chain Masters',
    description: 'Compete across Ethereum, Base, and Arbitrum.',
    entries: 89,
    prizePool: 'SIMULATED',
    startDate: 'Oct 1',
    endDate: 'Oct 31',
    status: 'active',
    type: 'monthly',
  },
];

const leaderboard = [
  { rank: 1, name: 'Trader_A', pnl: '+42.5%', equity: '$14,250', badge: 'gold' },
  { rank: 2, name: 'CryptoQueen', pnl: '+31.2%', equity: '$13,120', badge: 'silver' },
  { rank: 3, name: 'DeFiKing', pnl: '+22.8%', equity: '$12,280', badge: 'bronze' },
  { rank: 4, name: 'SniperBot', pnl: '+15.4%', equity: '$11,540', badge: null },
  { rank: 5, name: 'PaperHand', pnl: '+8.1%', equity: '$10,810', badge: null },
];

export default function Competitions() {
  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <h1 className="text-xl font-bold text-[#fafafa]">Competitions</h1>
      <p className="text-[#71717a] text-sm">Simulated trading competitions and leaderboards</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {competitions.map((comp) => (
          <div
            key={comp.id}
            className="bg-[#141416] border border-[#27272a] rounded-2xl p-5"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#0ea5e9]" />
                <span className="text-xs font-semibold text-[#71717a] uppercase">{comp.type}</span>
              </div>
              <span className={`text-xs font-medium ${comp.status === 'active' ? 'text-[#22c55e]' : 'text-[#71717a]'}`}>
                {comp.status}
              </span>
            </div>
            <h3 className="text-sm font-bold text-[#fafafa] mb-1">{comp.title}</h3>
            <p className="text-xs text-[#71717a] mb-4 line-clamp-2">{comp.description}</p>
            <div className="grid grid-cols-2 gap-2 text-xs text-[#a1a1aa] mb-4">
              <div>
                <div className="text-[#71717a]">Entries</div>
                <div className="text-[#fafafa]">{comp.entries}</div>
              </div>
              <div>
                <div className="text-[#71717a]">Prize Pool</div>
                <div className="text-[#fafafa]">{comp.prizePool}</div>
              </div>
              <div>
                <div className="text-[#71717a]">Starts</div>
                <div className="text-[#fafafa]">{comp.startDate}</div>
              </div>
              <div>
                <div className="text-[#71717a]">Ends</div>
                <div className="text-[#fafafa]">{comp.endDate}</div>
              </div>
            </div>
            <div className="bg-[#ef4444]/10 border border-[#ef4444]/20 rounded-xl p-3">
              <p className="text-xs text-[#a1a1aa]">Simulated competition — no real prizes or guaranteed payouts.</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-[#141416] border border-[#27272a] rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-[#fafafa] flex items-center gap-2">
            <Medal className="w-4 h-4 text-[#0ea5e9]" /> Leaderboard
          </h2>
          <span className="text-xs text-[#71717a]">Simulated rankings</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#27272a] text-xs text-[#71717a] uppercase tracking-wider">
                <th className="pb-3 font-medium">Rank</th>
                <th className="pb-3 font-medium">Trader</th>
                <th className="pb-3 font-medium text-right">P&L</th>
                <th className="pb-3 font-medium text-right">Equity</th>
                <th className="pb-3 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((entry) => (
                <tr key={entry.rank} className="border-b border-[#27272a]/50 last:border-0">
                  <td className="py-3">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${entry.badge ? 'text-white' : 'text-[#71717a]'}`}>
                      {entry.badge === 'gold' ? '🥇' : entry.badge === 'silver' ? '🥈' : entry.badge === 'bronze' ? '🥉' : entry.rank}
                    </div>
                  </td>
                  <td className="py-3 text-sm text-[#fafafa]">{entry.name}</td>
                  <td className="py-3 text-right text-sm text-[#22c55e] font-mono">{entry.pnl}</td>
                  <td className="py-3 text-right text-sm text-[#fafafa] font-mono">{entry.equity}</td>
                  <td className="py-3 text-right text-xs text-[#71717a]">SIMULATED</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-[#ef4444]/10 border border-[#ef4444]/20 rounded-xl p-4">
        <div className="flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-[#ef4444] mt-0.5" />
          <div className="text-xs text-[#a1a1aa]">
            <p className="font-medium text-[#ef4444]">No guaranteed payouts</p>
            <p className="mt-0.5">All competitions are simulated. Rankings reflect virtual paper-trading performance only.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
