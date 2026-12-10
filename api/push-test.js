// Sends a test notification to the device that just turned reminders on.
const { setupPush, currentUser } = require('../lib/push');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const user = await currentUser(req);
  if (!user) return res.status(401).json({ error: 'Sign in again.' });
  const sub = req.body && req.body.sub;
  if (!sub || typeof sub.endpoint !== 'string' || !/^https:\/\//.test(sub.endpoint)) return res.status(400).json({ error: 'Bad subscription.' });
  try {
    const webpush = setupPush();
    await webpush.sendNotification(sub, JSON.stringify({ title: 'Reminders are on', body: 'You’ll get a heads-up 3 days and 1 day before a bill is due, and on the day itself.', url: '/#bills', tag: 'test' }), { TTL: 600 });
    res.status(200).json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message || 'Couldn’t send.' });
  }
};
