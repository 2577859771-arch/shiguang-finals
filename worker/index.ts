/**
 * Cloudflare Worker entrypoint for 拾光研习 · Scholia
 * Serves static SPA assets from ./dist and proxies POST /api/tutor to Gemini API
 * using a server-side Wrangler secret (GEMINI_API_KEY).
 *
 * Run `npx wrangler types` after installing wrangler to generate binding types.
 */

interface TutorRequestBody {
  prompt?: string;
  systemInstruction?: string;
  model?: string;
}

const DEFAULT_MODEL = 'gemini-4-hydrogen';

export default {
  async fetch(request: Request, env: { ASSETS: Fetcher; GEMINI_API_KEY?: string }): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/tutor') {
      if (request.method === 'OPTIONS') {
        return new Response(null, {
          status: 204,
          headers: {
            'Access-Control-Allow-Origin': url.origin,
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
          },
        });
      }

      if (request.method !== 'POST') {
        return Response.json({ error: 'Method Not Allowed' }, { status: 405 });
      }

      if (!env.GEMINI_API_KEY) {
        return Response.json(
          { error: 'GEMINI_API_KEY secret is not configured on this Worker.' },
          { status: 503 },
        );
      }

      let body: TutorRequestBody;
      try {
        body = (await request.json()) as TutorRequestBody;
      } catch {
        return Response.json({ error: 'Invalid JSON payload' }, { status: 400 });
      }

      const prompt = (body.prompt ?? '').trim();
      if (!prompt || prompt.length > 8000) {
        return Response.json(
          { error: 'prompt must be a non-empty string up to 8000 characters' },
          { status: 400 },
        );
      }

      const model = (body.model ?? DEFAULT_MODEL).replace(/[^a-zA-Z0-9._-]/g, '') || DEFAULT_MODEL;
      console.log(
        JSON.stringify({
          event: 'tutor_request',
          method: request.method,
          model,
          promptLength: prompt.length,
        }),
      );

      try {
        const upstream = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': env.GEMINI_API_KEY,
            },
            body: JSON.stringify({
              systemInstruction: body.systemInstruction
                ? { parts: [{ text: body.systemInstruction.slice(0, 6000) }] }
                : undefined,
              contents: [{ role: 'user', parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.45 },
            }),
          },
        );

        if (!upstream.ok) {
          const detail = await upstream.text();
          console.error(
            JSON.stringify({
              event: 'gemini_upstream_error',
              status: upstream.status,
              detail: detail.slice(0, 300),
            }),
          );
          return Response.json(
            { error: `Upstream Gemini error (${upstream.status})` },
            { status: 502 },
          );
        }

        const data = (await upstream.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text =
          data.candidates?.[0]?.content?.parts
            ?.map((p) => p.text ?? '')
            .join('')
            .trim() ?? '';

        return Response.json({ text, model });
      } catch (err) {
        console.error(
          JSON.stringify({
            event: 'tutor_exception',
            error: err instanceof Error ? err.message : String(err),
          }),
        );
        return Response.json({ error: 'Internal tutor proxy error' }, { status: 500 });
      }
    }

    if (url.pathname === '/api/health') {
      return Response.json({
        ok: true,
        service: 'shiguang-finals',
        tutorConfigured: Boolean(env.GEMINI_API_KEY),
      });
    }

    return env.ASSETS.fetch(request);
  },
};
