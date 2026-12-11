// Lightweight Netlify Function v2 endpoint to keep Supabase Free tier active
const getEnv = (key) =>
  (typeof Netlify !== 'undefined' && Netlify?.env?.get?.(key)) || process.env?.[key] || '';

export default async () => {
  const supabaseUrl = getEnv('VITE_SUPABASE_URL').replace(/\/$/, '');
  const supabaseKey = getEnv('VITE_SUPABASE_ANON_KEY');

  if (!supabaseUrl || !supabaseKey) {
    return new Response(
      JSON.stringify({ ok: false, error: 'Missing Supabase environment variables' }),
      {
        status: 500,
        headers: {
          'content-type': 'application/json; charset=utf-8',
          'cache-control': 'no-store',
        },
      }
    );
  }

  try {
    const headers = {
      apikey: supabaseKey,
      Accept: 'application/json',
    };
    if (supabaseKey.startsWith('eyJ')) {
      headers.Authorization = `Bearer ${supabaseKey}`;
    }

    const res = await fetch(`${supabaseUrl}/rest/v1/wedding_config?id=eq.active&select=id,updated_at&limit=1`, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      return new Response(
        JSON.stringify({ ok: false, status: res.status, checkedAt: new Date().toISOString() }),
        {
          status: 502,
          headers: {
            'content-type': 'application/json; charset=utf-8',
            'cache-control': 'no-store',
          },
        }
      );
    }

    const rows = await res.json();
    return new Response(
      JSON.stringify({
        ok: true,
        awake: true,
        hasActiveConfig: Array.isArray(rows) && rows.length > 0,
        checkedAt: new Date().toISOString(),
      }),
      {
        status: 200,
        headers: {
          'content-type': 'application/json; charset=utf-8',
          'cache-control': 'no-store',
        },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: err instanceof Error ? err.message : 'Ping failed',
        checkedAt: new Date().toISOString(),
      }),
      {
        status: 500,
        headers: {
          'content-type': 'application/json; charset=utf-8',
          'cache-control': 'no-store',
        },
      }
    );
  }
};
