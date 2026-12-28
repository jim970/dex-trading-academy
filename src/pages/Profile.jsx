import { useAuth } from '../contexts/AuthContext';
import { User, Mail, Shield, CreditCard, ArrowRight } from 'lucide-react';

export default function Profile() {
  const { user, profile, updateProfile } = useAuth();

  return (
    <div className="max-w-lg mx-auto space-y-5">
      <h1 className="text-xl font-bold text-[#fafafa]">Profile</h1>
      <p className="text-[#71717a] text-sm">Manage your account and membership</p>

      <div className="bg-[#141416] border border-[#27272a] rounded-2xl p-5">
        <div className="flex items-center gap-4 mb-5">
          <div className="w-14 h-14 rounded-full bg-[#0ea5e9]/20 flex items-center justify-center text-[#38bdf8] font-bold">
            {(user?.email ?? 'U').charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#fafafa]">{user?.email ?? 'User'}</h2>
            <p className="text-xs text-[#71717a]">Member since {new Date().toLocaleDateString()}</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-4 px-4 py-3 rounded-xl bg-[#0a0a0b]/50 border border-[#27272a]/50">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-[#0ea5e9]/20">
              <User className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <div className="text-xs text-[#71717a]">Name</div>
              <div className="text-sm text-[#fafafa]">{profile?.full_name ?? 'Not set'}</div>
            </div>
          </div>
          <div className="flex items-center gap-4 px-4 py-3 rounded-xl bg-[#0a0a0b]/50 border border-[#27272a]/50">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-[#0ea5e9]/20">
              <Mail className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <div className="text-xs text-[#71717a]">Email</div>
              <div className="text-sm text-[#fafafa]">{user?.email ?? 'Not set'}</div>
            </div>
          </div>
          <div className="flex items-center gap-4 px-4 py-3 rounded-xl bg-[#0a0a0b]/50 border border-[#27272a]/50">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-[#0ea5e9]/20">
              <Shield className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <div className="text-xs text-[#71717a]">Membership Tier</div>
              <div className="text-sm text-[#fafafa] font-medium capitalize">
                {profile?.membership_tier ?? 'basic'}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-[#141416] border border-[#27272a] rounded-2xl p-5">
        <h3 className="text-xs font-bold text-[#71717a] uppercase tracking-wider mb-4">Membership Plans</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {['basic', 'pro', 'elite'].map((tier) => (
            <div key={tier} className={`rounded-xl p-4 border text-xs flex flex-col gap-2 ${tier === (profile?.membership_tier ?? 'basic') ? 'border-[#0ea5e9] bg-[#0ea5e9]/10' : 'border-[#27272a] bg-[#0a0a0b]/50'}`}>
              <div className="font-semibold text-[#fafafa] capitalize">{tier}</div>
              <div className="text-[#71717a]">{tier === 'basic' ? 'Free' : tier === 'pro' ? '$9.99/mo' : '$29.99/mo'}</div>
              <div className="text-[10px] text-[#525252] leading-relaxed">
                {tier === 'basic' ? 'Markets + Paper trading' : tier === 'pro' ? 'Advanced analytics + Prop Lab' : 'All features + Priority support'}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[#ef4444]/10 border border-[#ef4444]/20 rounded-xl p-4">
        <div className="flex items-start gap-2">
          <Shield className="w-4 h-4 text-[#ef4444] mt-0.5" />
          <div className="text-xs text-[#a1a1aa]">
            <p className="font-medium text-[#ef4444]">Security</p>
            <p className="mt-0.5">All trading is simulated. No real wallets, no real transactions, no real funds.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
