/**
 * Cloudflare Worker — API for the portfolio.
 * Static pages are served from the `ASSETS` binding; only /api/* hits this code.
 */

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

const clean = (v, max) => String(v ?? '').replace(/\u0000/g, '').trim().slice(0, max);

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function handleContact(request, env) {
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid request.' }, 400);
  }

  // Honeypot — bots fill the hidden field, humans never see it.
  if (clean(body.company_website, 200)) return json({ ok: true });

  const name = clean(body.name, 120);
  const email = clean(body.email, 180).toLowerCase();
  const message = clean(body.message, 5000);

  if (name.length < 2) return json({ error: 'Please enter your name.' }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ error: 'Please enter a valid email address.' }, 400);
  if (message.length < 10) return json({ error: 'Please write a slightly longer message.' }, 400);

  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  const ipHash = await sha256(ip + '|portfolio');
  const ua = clean(request.headers.get('user-agent'), 300);

  try {
    // Light throttling: max 5 messages per IP per hour.
    const recent = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM messages WHERE ip_hash = ? AND created_at > datetime('now', '-1 hour')"
    )
      .bind(ipHash)
      .first();
    if (recent && recent.n >= 5) return json({ error: 'Too many messages sent. Please try again later.' }, 429);

    await env.DB.prepare(
      'INSERT INTO messages (name, email, message, ip_hash, user_agent) VALUES (?, ?, ?, ?, ?)'
    )
      .bind(name, email, message, ipHash, ua)
      .run();
  } catch (err) {
    console.error('contact insert failed', err);
    return json({ error: 'Could not save your message right now. Please try again shortly.' }, 500);
  }

  // Optional email notification (only if RESEND_API_KEY + NOTIFY_EMAIL are configured).
  if (env.RESEND_API_KEY && env.NOTIFY_EMAIL) {
    try {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: 'Portfolio <onboarding@resend.dev>',
          to: [env.NOTIFY_EMAIL],
          reply_to: email,
          subject: `Portfolio message from ${name}`,
          text: `${name} <${email}> wrote:\n\n${message}`,
        }),
      });
    } catch (err) {
      console.error('notification failed', err);
    }
  }

  return json({ ok: true });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/contact') return handleContact(request, env);
    if (url.pathname.startsWith('/api/')) return json({ error: 'Not found.' }, 404);
    return env.ASSETS.fetch(request);
  },
};
