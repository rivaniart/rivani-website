// Supabase Edge Function: opencall-feed
// Deploy in Supabase Dashboard -> Edge Functions -> New Function ("opencall-feed")
// Set Edge Function Secret: OPENCALL_FEED_URL = https://script.google.com/macros/s/<SCRIPT_ID>/exec
// Verifies caller is an active admin in public.admin_users before proxying Open Call feed data.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const feedBaseUrl = Deno.env.get('OPENCALL_FEED_URL');

    if (!feedBaseUrl) {
      return new Response(JSON.stringify({ error: 'OPENCALL_FEED_URL secret is not configured.' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const authHeader = req.headers.get('Authorization') || '';
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user?.email) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const callerEmail = userData.user.email.toLowerCase();
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: callerRow } = await adminClient
      .from('admin_users')
      .select('role, active')
      .eq('email', callerEmail)
      .maybeSingle();

    if (!callerRow || !callerRow.active) {
      return new Response(JSON.stringify({ error: 'Forbidden: Active admin access required.' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json().catch(() => ({}));
    const feed = body?.feed === 'newvoices' ? 'newvoices' : 'rivani_main';

    const upstream = await fetch(`${feedBaseUrl}?feed=${encodeURIComponent(feed)}`);
    if (!upstream.ok) {
      return new Response(JSON.stringify({ error: `Upstream feed error (${upstream.status})` }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const data = await upstream.json();
    return new Response(JSON.stringify(data), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
