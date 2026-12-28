import { supabase } from './supabase';

// Calls the paper-trade Edge Function and surfaces the server's own error message.
export async function paperTrade(body) {
  const { data, error } = await supabase.functions.invoke('paper-trade', { body });
  if (!error) return data;
  const detail = await error.context?.json?.().catch(() => null);
  throw new Error(detail?.error || detail?.message || error.message);
}
