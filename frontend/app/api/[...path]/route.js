// Explicit same-origin API proxy for MistakeDNA.
// Avoids opaque Next.js rewrite failures and keeps the private API URL server-side.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function proxyToBackend(request, context) {
  const { path = [] } = await context.params;
  const suffix = path.map(segment => encodeURIComponent(segment)).join('/');
  const origin = (process.env.MISTAKEDNA_API_URL || 'http://127.0.0.1:4000').replace(/\/+$/, '');
  const upstreamUrl = `${origin}/api/${suffix}${new URL(request.url).search}`;

  // Only forward headers the backend needs. Cookie forwarding keeps auth working.
  const headers = new Headers();
  for (const name of ['accept', 'content-type', 'cookie', 'origin', 'user-agent']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  try {
    const options = {
      method: request.method,
      headers,
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
    };
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      options.body = await request.arrayBuffer();
    }
    const upstream = await fetch(upstreamUrl, options);
    const responseHeaders = new Headers(upstream.headers);
    // Node fetch may decode the response body; avoid forwarding stale length/encoding.
    for (const name of ['content-length', 'content-encoding', 'transfer-encoding', 'connection']) {
      responseHeaders.delete(name);
    }
    responseHeaders.set('Cache-Control', 'no-store');
    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error(`[MistakeDNA API] ${request.method} /api/${suffix}:`, error?.cause?.code || error?.code || error?.message);
    return Response.json(
      {error: 'API_UNAVAILABLE'},
      {status: 503, headers: {'Cache-Control': 'no-store'}},
    );
  }
}

export const GET = proxyToBackend;
export const POST = proxyToBackend;
export const PUT = proxyToBackend;
export const PATCH = proxyToBackend;
export const DELETE = proxyToBackend;
export const OPTIONS = proxyToBackend;
