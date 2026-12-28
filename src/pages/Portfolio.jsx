import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

export default function Portfolio() {
  const { user } = useAuth();
  const [positions, setPositions] = useState([]);
  const [balance, setBalance] = useState(10000);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data: account, error: accountError } = await supabase
        .from('paper_accounts')
        .select('cash_balance')
        .eq('user_id', user.id)
        .single();
      if (accountError) throw accountError;
      setBalance(account?.cash_balance ?? 10000);
    } catch (err) {
      console.error('Portfolio load error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold text-[#fafafa]">Portfolio</h1>
      <div className="bg-[#141416] border border-[#27272a] rounded-2xl p-5">
        {error ? <div className="text-[#ef4444] text-sm">{error}</div> : <div className="text-2xl font-bold text-[#fafafa]">${Number(balance).toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>}
      </div>
    </div>
  );
}
