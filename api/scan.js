// Reads transaction screenshots with Claude. Runs on Vercel so the API key never reaches the browser.
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

function parseJson(text) {
  const t = String(text || '').trim();
  try { return JSON.parse(t); } catch (e) {}
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) { try { return JSON.parse(fence[1]); } catch (e) {} }
  const a = t.indexOf('['), b = t.lastIndexOf(']');
  if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch (e) {} }
  return null;
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { SUPABASE_URL, SUPABASE_ANON_KEY, ANTHROPIC_API_KEY, ALLOWED_EMAIL } = process.env;
  if (!ANTHROPIC_API_KEY) return res.status(500).json({ code: 'not_granted', error: 'Scanning isn’t set up yet (missing ANTHROPIC_API_KEY).' });

  // Only a signed-in user may scan, so nobody else can spend your API credits.
  const auth = req.headers.authorization || '';
  const who = await fetch(SUPABASE_URL + '/auth/v1/user', { headers: { authorization: auth, apikey: SUPABASE_ANON_KEY } });
  if (!who.ok) return res.status(401).json({ code: 'session_expired', error: 'Sign in again.' });
  const user = await who.json();
  if (ALLOWED_EMAIL && String(user.email || '').toLowerCase() !== ALLOWED_EMAIL.toLowerCase()) {
    return res.status(403).json({ code: 'not_granted', error: 'Not allowed.' });
  }

  const { prompt, images } = req.body || {};
  if (typeof prompt !== 'string' || prompt.length > 30000) return res.status(400).json({ code: 'invalid_request', error: 'Bad prompt.' });
  if (!Array.isArray(images) || !images.length || images.length > 5) return res.status(400).json({ code: 'image_rejected', error: 'Send 1 to 5 images.' });
  for (const im of images) {
    if (!im || !TYPES.includes(im.media_type) || typeof im.data !== 'string') return res.status(400).json({ code: 'image_rejected', error: 'Unsupported image.' });
  }

  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 8000,
      messages: [{
        role: 'user',
        content: [
          ...images.map(im => ({ type: 'image', source: { type: 'base64', media_type: im.media_type, data: im.data } })),
          { type: 'text', text: prompt + '\n\nReply with only the JSON array, no other text.' },
        ],
      }],
    }),
  });
  if (r.status === 429) return res.status(429).json({ code: 'rate_limited', error: 'Too many scans right now.' });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return res.status(502).json({ code: 'upstream_error', error: (j.error && j.error.message) || 'Claude couldn’t read that.' });
  const text = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
  const result = parseJson(text);
  if (!Array.isArray(result)) return res.status(422).json({ code: 'invalid_json', error: 'Couldn’t read transactions from that.' });
  res.status(200).json({ result });
};
