// Simple Vercel serverless function: GET /api/public-functions
// If SUPABASE is configured, reads from 'public_functions' table; otherwise
// returns a static mock list.

const USE_SUPABASE = !!process.env.SUPABASE_URL && !!process.env.SUPABASE_SERVICE_KEY;

module.exports = async (req, res) => {
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  try {
    if (USE_SUPABASE) {
      const { createClient } = require('@supabase/supabase-js');
      const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
      const { data, error } = await supabase.from('public_functions').select('*').order('created_at', { ascending: false }).limit(200);
      if (error) return res.status(500).json({ ok: false, error: String(error) });
      return res.json(data || []);
    }

    // Mock sample list
    const sample = [
      { expr: 'x^2', meta: { author: 'alice' }, samples: null, domain: null, level: 3, timestamp: Date.now() },
      { expr: '\\sin x', meta: { author: 'bob' }, samples: null, domain: null, level: 3, timestamp: Date.now() }
    ];
    return res.json(sample);
  } catch (err) {
    console.error('public-functions error', err);
    return res.status(500).json({ ok: false, error: String(err) });
  }
};
