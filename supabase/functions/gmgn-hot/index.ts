// Supabase Edge Function: gmgn-hot
// Calls GMGN POST /v1/market/hot_searches for hot-searched tokens.
// Requires a signed-in user. Reads GMGN_API_KEY from Supabase secrets.
// Caches response for 5 minutes via Cache-Control.
//
// DEPLOYMENT: supabase functions deploy gmgn-hot
// SECRET: supabase secrets set GMGN_API_KEY=<your-key>
//
// NOTE: GMGN hot_searches does NOT return pool age (creation timestamp).
// Score >= 70 requires pool age, so it is NOT applied here. Report to user.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const GMGN_BASE = "https://papi.gmgn.ai";
const GMGN_API_KEY = Deno.env.get("GMGN_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";

// Chain mapping: GMGN chain name -> app (DexScreener) chain name
const CHAIN_MAP: Record<string, string> = {
  sol: "solana",
  bsc: "bsc",
  base: "base",
  eth: "ethereum",
  arbitrum: "arbitrum",
};

const GMGN_CHAINS = ["sol", "bsc", "base", "eth", "arbitrum"];
const INTERVAL = "1h";

interface GmgnToken {
  address?: string;
  chain?: string;
  name?: string;
  symbol?: string;
  price?: number;
  visiting_count?: number;
  market_cap?: number;
  volume?: number;
  liquidity?: number;
  swaps?: number;
  buys?: number;
  sells?: number;
  holder_count?: number;
  rank?: number;
}

interface GmgnBlock {
  interval: string;
  chain: string;
  version: string;
  tokens: GmgnToken[];
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // Verify signed-in user
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response(
      JSON.stringify({ error: "Missing authorization" }),
      { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return new Response(
      JSON.stringify({ error: "Unauthorized" }),
      { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  if (!GMGN_API_KEY) {
    return new Response(
      JSON.stringify({ error: "GMGN_API_KEY not configured" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  try {
    const timestamp = Math.floor(Date.now() / 1000);
    const clientId = crypto.randomUUID();

    const params = GMGN_CHAINS.map((chain) => ({
      chain,
      interval: INTERVAL,
      limit: 500,
    }));

    const url = `${GMGN_BASE}/v1/market/hot_searches?timestamp=${timestamp}&client_id=${clientId}`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "X-APIKEY": GMGN_API_KEY,
        "Content-Type": "application/json",
        "User-Agent": "gmgn-cli/1.0",
      },
      body: JSON.stringify({ params }),
    });

    if (!res.ok) {
      const text = await res.text();
      return new Response(
        JSON.stringify({ error: `GMGN API error: ${res.status} ${text}` }),
        { status: res.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const json = await res.json();
    const blocks: GmgnBlock[] = json?.data ?? [];

    // Process: map chain names, filter by marketCap >= 50000 and liquidity >= 50000
    const MIN_MARKET_CAP = 50000;
    const MIN_LIQUIDITY_USD = 50000;

    const tokens = [];
    for (const block of blocks) {
      const gmgnChain = block.chain;
      const appChain = CHAIN_MAP[gmgnChain] ?? gmgnChain;
      for (const t of block.tokens ?? []) {
        const marketCap = Number(t.market_cap ?? 0);
        const liquidity = Number(t.liquidity ?? 0);
        if (marketCap < MIN_MARKET_CAP) continue;
        if (liquidity < MIN_LIQUIDITY_USD) continue;

        tokens.push({
          address: t.address ?? null,
          chainId: appChain,
          gmgnChain,
          name: t.name ?? null,
          symbol: t.symbol ?? null,
          price: t.price ?? null,
          visiting_count: t.visiting_count ?? null,
          market_cap: marketCap,
          volume: t.volume ?? null,
          liquidity: liquidity,
          swaps: t.swaps ?? null,
          buys: t.buys ?? null,
          sells: t.sells ?? null,
          holder_count: t.holder_count ?? null,
          rank: t.rank ?? null,
          // Note: GMGN hot_searches does not return pool age/creation time,
          // so the score (which requires pool age) cannot be fully computed.
          // score >= 70 is NOT applied here.
        });
      }
    }

    return new Response(
      JSON.stringify({ tokens, lastUpdated: new Date().toISOString() }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
          "Cache-Control": "public, max-age=300",
        },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
