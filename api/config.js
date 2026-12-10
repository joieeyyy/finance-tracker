// Gives the browser the public Supabase settings. These are safe to share:
// the database rules only let a signed-in user read and write their own rows.
module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    url: process.env.SUPABASE_URL || '',
    anon: process.env.SUPABASE_ANON_KEY || '',
    vapid: process.env.VAPID_PUBLIC_KEY || '',
  });
};
