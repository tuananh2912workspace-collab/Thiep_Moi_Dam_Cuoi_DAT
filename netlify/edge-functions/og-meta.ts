interface EdgeContext {
  next: () => Promise<Response>;
}

const CONFIG_CACHE_TTL_MS = 30_000;

interface CachedConfigEntry {
  payload: Record<string, unknown>;
  fetchedAt: number;
}

let cachedActiveConfig: CachedConfigEntry | null = null;

function isPrivilegedPath(pathname: string): boolean {
  const lower = pathname.toLowerCase();
  return (
    lower.startsWith('/admin') ||
    lower.startsWith('/master-data') ||
    lower.startsWith('/thong-ke') ||
    lower.startsWith('/rsvp') ||
    lower.startsWith('/nhap-thong-tin')
  );
}

function sanitizePayloadForPublicHtml(
  payload: Record<string, unknown>,
  includePin: boolean,
  matchedGuest?: Record<string, unknown> | null
): Record<string, unknown> {
  if (includePin) return payload;
  const general = payload.general as Record<string, unknown> | undefined;
  let safeGeneral = general;
  if (general && 'adminPin' in general) {
    const { adminPin: _omitted, ...rest } = general;
    safeGeneral = rest;
  }
  return {
    ...payload,
    ...(safeGeneral ? { general: safeGeneral } : {}),
    guests: matchedGuest ? [matchedGuest] : [],
  };
}

function escapeAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export default async function handler(request: Request, context: EdgeContext): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;

  // Skip static files, API/functions, and non-GET requests
  if (
    request.method !== 'GET' ||
    path.startsWith('/assets/') ||
    path.startsWith('/fonts/') ||
    path.startsWith('/api/') ||
    path.startsWith('/.netlify/') ||
    /\.(js|css|webp|png|jpg|jpeg|svg|ico|mp3|ttf|woff2|json)$/i.test(path)
  ) {
    return context.next();
  }

  const response = await context.next();
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) {
    return response;
  }

  const supabaseUrl = (Deno.env.get('VITE_SUPABASE_URL') || '').replace(/\/$/, '');
  const supabaseKey = Deno.env.get('VITE_SUPABASE_ANON_KEY') || '';
  if (!supabaseUrl || !supabaseKey) {
    return response;
  }

  const privileged = isPrivilegedPath(path);
  const bypassCache =
    privileged || url.searchParams.has('fresh') || url.searchParams.has('nocache') || url.searchParams.has('previewDraft');

  try {
    let rawPayload: Record<string, unknown> | undefined;
    const now = Date.now();

    if (!bypassCache && cachedActiveConfig && now - cachedActiveConfig.fetchedAt < CONFIG_CACHE_TTL_MS) {
      rawPayload = cachedActiveConfig.payload;
    } else {
      const headers: Record<string, string> = {
        apikey: supabaseKey,
        Accept: 'application/json',
      };
      if (supabaseKey.startsWith('eyJ')) {
        headers.Authorization = `Bearer ${supabaseKey}`;
      }

      try {
        const res = await fetch(`${supabaseUrl}/rest/v1/wedding_config?id=eq.active&select=payload`, {
          headers,
          signal: AbortSignal.timeout(1500),
        });

        if (res.ok) {
          const rows = (await res.json()) as Array<{ payload?: Record<string, unknown> }>;
          if (rows?.[0]?.payload) {
            rawPayload = rows[0].payload;
            cachedActiveConfig = { payload: rawPayload, fetchedAt: now };
          }
        }
      } catch {
        // Fallback to stale cached config if origin timed out during traffic spike
        if (cachedActiveConfig) {
          rawPayload = cachedActiveConfig.payload;
        }
      }
    }

    if (!rawPayload) return response;

    const payload = rawPayload as {
      general?: { ogTitle?: string; ogDescription?: string; ogImage?: string; siteTitle?: string };
      couple?: { groomShortName?: string; brideShortName?: string; heroPhotoUrl?: string };
      guests?: Array<{ code: string; salutation?: string; name: string; companion?: string }>;
    };

    if (!payload.couple) return response;

    const groom = payload.couple.groomShortName || 'Chú Rể';
    const bride = payload.couple.brideShortName || 'Cô Dâu';
    let ogTitle = `Thiệp Cưới ${groom} & ${bride}`;

    // Personalize OG title if ?k=<code> is provided
    const kParam = url.searchParams.get('k')?.trim().toLowerCase();
    const matchedGuest =
      kParam && Array.isArray(payload.guests)
        ? payload.guests.find((g) => g.code?.toLowerCase() === kParam) || null
        : null;
    if (matchedGuest) {
      const guestText = [
        matchedGuest.salutation ? `${matchedGuest.salutation} ${matchedGuest.name}` : matchedGuest.name,
        matchedGuest.companion || '',
      ]
        .filter(Boolean)
        .join(' ');
      ogTitle = `${ogTitle} — Kính mời ${guestText}`;
    }

    const ogDesc = `Trân trọng kính mời bạn đến chung vui trong ngày trọng đại của ${groom} & ${bride}.`;

    let ogImage = `${url.origin}/assets/og-preview.webp`;
    if (payload.couple.heroPhotoUrl && /^https?:\/\//i.test(payload.couple.heroPhotoUrl)) {
      ogImage = payload.couple.heroPhotoUrl;
    } else if (payload.general?.ogImage && /^https?:\/\//i.test(payload.general.ogImage)) {
      ogImage = payload.general.ogImage;
    } else if (payload.general?.ogImage && payload.general.ogImage.startsWith('/')) {
      ogImage = `${url.origin}${payload.general.ogImage}`;
    }

    let html = await response.text();
    const safeTitle = escapeAttr(ogTitle);
    const safeDesc = escapeAttr(ogDesc);
    const safeImage = escapeAttr(ogImage);
    const safeUrl = escapeAttr(url.toString());

    const publicSafePayload = sanitizePayloadForPublicHtml(
      rawPayload,
      privileged,
      matchedGuest as Record<string, unknown> | null
    );
    const safeJsonForScript = JSON.stringify(publicSafePayload).replace(/</g, '\\u003c');
    const prehydrateScript = `<script>window.__INITIAL_WEDDING_DATA__=${safeJsonForScript};</script>`;

    html = html
      .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
      .replace(/<\/head>/i, `${prehydrateScript}\n  </head>`)
      .replace(
        /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="description" content="${safeDesc}" />`
      )
      .replace(
        /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:title" content="${safeTitle}" />`
      )
      .replace(
        /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:description" content="${safeDesc}" />`
      )
      .replace(
        /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:image" content="${safeImage}" />`
      )
      .replace(
        /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="twitter:title" content="${safeTitle}" />`
      )
      .replace(
        /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="twitter:image" content="${safeImage}" />`
      )
      .replace(
        /<meta\s+property="og:type"\s+content="website"\s*\/?>/i,
        `<meta property="og:type" content="website" />\n    <meta property="og:url" content="${safeUrl}" />`
      );

    const nextHeaders = new Headers(response.headers);
    nextHeaders.set('content-type', 'text/html; charset=utf-8');
    nextHeaders.set(
      'cache-control',
      bypassCache ? 'no-store' : 'public, max-age=0, s-maxage=30, stale-while-revalidate=60'
    );

    return new Response(html, {
      status: response.status,
      headers: nextHeaders,
    });
  } catch {
    return response;
  }
}
