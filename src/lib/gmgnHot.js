import { supabase } from './supabase';

// Calls the gmgn-hot Edge Function and surfaces the server's own error message.
export async function gmgnHot() {
  const { data, error } = await supabase.functions.invoke('gmgn-hot');
  if (error) {
    const detail = await error.context?.json?.().catch(() => null);
    throw new Error(detail?.error || detail?.message || error.message);
  }
  return data;
}
