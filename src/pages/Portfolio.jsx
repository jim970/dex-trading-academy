import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

export default function Portfolio() {
  const { user } = useAuth();
  const [positions, setPositions] = useState([]);
  const [balance, setBalance] = useState(10000);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data: account } = await supabase
        .from('paper_accounts')
        .select('balance')
        .eq('user_id', user.id)
        .single();
      setBalance(account?.balance ?? 10000);
    } catch (err) {
      console.error('Portfolio load error:', err);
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
        <div className="text-2xl font-bold text-[#fafafa]">{balance}</div>
      </div>
    </div>
  );
}
