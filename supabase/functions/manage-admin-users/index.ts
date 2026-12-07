// Supabase Edge Function: manage-admin-users
// Deploy with: supabase functions deploy manage-admin-users
// Uses SUPABASE_SERVICE_ROLE_KEY privately on Supabase's server (never exposed to browser).

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function isStrongPassword(pw: string): boolean {
  if (!pw || pw.length < 12) return false;
  return /[A-Z]/.test(pw) && /[a-z]/.test(pw) && /[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    const authHeader = req.headers.get('Authorization') || '';
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user?.email) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });
    }

    const callerEmail = userData.user.email.toLowerCase();
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    // Verify caller is an active master_admin
    const { data: callerRow } = await adminClient
      .from('admin_users')
      .select('role, active')
      .eq('email', callerEmail)
      .maybeSingle();

    if (!callerRow || !callerRow.active || callerRow.role !== 'master_admin') {
      return new Response(JSON.stringify({ error: 'Forbidden: Master Admin access required.' }), {
        status: 403,
        headers: corsHeaders,
      });
    }

    const body = await req.json();
    const action = body.action || 'upsert';
    const targetEmail = String(body.email || '').trim().toLowerCase();
    if (!targetEmail || !targetEmail.includes('@')) {
      return new Response(JSON.stringify({ error: 'Valid email is required.' }), { status: 400, headers: corsHeaders });
    }

    if (action === 'toggle_active') {
      if (targetEmail === callerEmail) {
        return new Response(JSON.stringify({ error: 'Cannot deactivate your own Master Admin account.' }), {
          status: 400,
          headers: corsHeaders,
        });
      }
      const { error } = await adminClient
        .from('admin_users')
        .update({ active: !!body.active, updated_at: new Date().toISOString() })
        .eq('email', targetEmail);
      if (error) throw error;
      return new Response(JSON.stringify({ status: 'ok' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const password = String(body.password || '');
    const displayName = String(body.display_name || '').trim() || targetEmail.split('@')[0];
    const role = body.role === 'master_admin' ? 'master_admin' : 'curator';

    if (password && !isStrongPassword(password)) {
      return new Response(
        JSON.stringify({ error: 'Password must be at least 12 characters with uppercase, lowercase, number, and symbol.' }),
        { status: 400, headers: corsHeaders },
      );
    }

    // Check if user exists in Supabase Auth
    const { data: listRes } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const existingAuthUser = (listRes?.users || []).find((u) => (u.email || '').toLowerCase() === targetEmail);

    if (existingAuthUser) {
      if (password) {
        const { error: updErr } = await adminClient.auth.admin.updateUserById(existingAuthUser.id, {
          password,
          email_confirm: true,
        });
        if (updErr) throw updErr;
      }
    } else {
      if (!password) {
        return new Response(JSON.stringify({ error: 'Strong password is required for new admin users.' }), {
          status: 400,
          headers: corsHeaders,
        });
      }
      const { error: createErr } = await adminClient.auth.admin.createUser({
        email: targetEmail,
        password,
        email_confirm: true,
      });
      if (createErr) throw createErr;
    }

    const { error: upsertErr } = await adminClient.from('admin_users').upsert([{
      email: targetEmail,
      display_name: displayName,
      role,
      active: body.active !== false,
      created_by: callerEmail,
      updated_at: new Date().toISOString(),
    }], { onConflict: 'email' });

    if (upsertErr) throw upsertErr;

    return new Response(JSON.stringify({ status: 'ok', email: targetEmail }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message || 'Server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
