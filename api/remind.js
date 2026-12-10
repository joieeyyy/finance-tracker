// Runs every morning (Vercel Cron, see vercel.json) and sends bill reminders.
const { buildReminder } = require('../lib/reminders');
const { setupPush, sbQuery, sbDelete } = require('../lib/push');

const manilaToday = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const addM = (ym, n) => { let [y, m] = ym.split('-').map(Number); m += n; while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; } return y + '-' + String(m).padStart(2, '0'); };

module.exports = async (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.authorization !== 'Bearer ' + secret) return res.status(401).json({ error: 'Unauthorized' });
  if (!process.env.SUPABASE_SERVICE_KEY) return res.status(500).json({ error: 'Missing SUPABASE_SERVICE_KEY' });

  const today = manilaToday(), cur = today.slice(0, 7);
  const paths = ['fin/config', 'months/' + addM(cur, -1), 'months/' + cur, 'months/' + addM(cur, 1)];
  const rows = await sbQuery('select=user_id,path,data&or=(path.like.push/*,' + paths.map(p => 'path.eq.' + p).join(',') + ')');

  const users = {};
  rows.forEach(r => { (users[r.user_id] = users[r.user_id] || { docs: {}, subs: [] }); if (r.path.startsWith('push/')) users[r.user_id].subs.push(r); else users[r.user_id].docs[r.path] = r.data; });

  const webpush = setupPush();
  let sent = 0, removed = 0;
  for (const [uid, u] of Object.entries(users)) {
    const msg = buildReminder(u.docs, today);
    if (!msg || !u.subs.length) continue;
    for (const s of u.subs) {
      try { await webpush.sendNotification(s.data.sub, JSON.stringify(msg), { TTL: 12 * 3600 }); sent++; }
      catch (e) { if (e.statusCode === 404 || e.statusCode === 410) { await sbDelete(uid, s.path); removed++; } }
    }
  }
  res.status(200).json({ today, users: Object.keys(users).length, sent, removed });
};
