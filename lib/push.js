// Shared helpers for sending web push and talking to Supabase with the server key.
const webpush = require('web-push');

function setupPush() {
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, ALLOWED_EMAIL } = process.env;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) throw new Error('Missing VAPID keys');
  webpush.setVapidDetails('mailto:' + (ALLOWED_EMAIL || 'owner@example.com'), VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  return webpush;
}

function sbHeaders() {
  const key = process.env.SUPABASE_SERVICE_KEY;
  const h = { apikey: key, 'content-type': 'application/json' };
  if (key && key.startsWith('eyJ')) h.authorization = 'Bearer ' + key; // legacy service_role JWT
  return h;
}

async function sbQuery(query) {
  const r = await fetch(process.env.SUPABASE_URL + '/rest/v1/docs?' + query, { headers: sbHeaders() });
  if (!r.ok) throw new Error('Supabase ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return r.json();
}

async function sbDelete(userId, path) {
  await fetch(process.env.SUPABASE_URL + '/rest/v1/docs?user_id=eq.' + encodeURIComponent(userId) + '&path=eq.' + encodeURIComponent(path), { method: 'DELETE', headers: sbHeaders() });
}

async function currentUser(req) {
  const r = await fetch(process.env.SUPABASE_URL + '/auth/v1/user', { headers: { authorization: req.headers.authorization || '', apikey: process.env.SUPABASE_ANON_KEY } });
  if (!r.ok) return null;
  const u = await r.json();
  const allowed = process.env.ALLOWED_EMAIL;
  if (allowed && String(u.email || '').toLowerCase() !== allowed.toLowerCase()) return null;
  return u;
}

module.exports = { setupPush, sbQuery, sbDelete, currentUser };
