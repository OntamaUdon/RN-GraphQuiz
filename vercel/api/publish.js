// Simple Vercel serverless function: POST /api/publish
// This template accepts { expr, meta?, samples?, domain?, level? } and either
// writes to Supabase (if SUPABASE_URL/SUPABASE_SERVICE_KEY are set) or returns
// a mock success response. Install @supabase/supabase-js if you want Supabase.

const USE_SUPABASE = !!process.env.SUPABASE_URL && !!process.env.SUPABASE_SERVICE_KEY;

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  const payload = req.body || {};
  if (!payload.expr) return res.status(400).json({ ok: false, error: 'missing expr' });

  try {
    if (USE_SUPABASE) {
      const { createClient } = require('@supabase/supabase-js');
      const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
      const doc = { expr: payload.expr, meta: payload.meta || null, samples: payload.samples || null, domain: payload.domain || null, level: payload.level || null };
      const { data, error } = await supabase.from('public_functions').insert([doc]).select().limit(1);
      if (error) return res.status(500).json({ ok: false, error: String(error) });
      const inserted = Array.isArray(data) && data[0] ? data[0] : null;
      return res.json({ ok: true, clusterId: `cluster_${inserted.id}`, clusterReprId: inserted.expr, clusterReprSample: inserted.samples || null });
    }

    // Fallback mock response (no persistent storage)
    const id = Math.floor(Math.random() * 1000000);
    return res.json({ ok: true, clusterId: `cluster_${id}`, clusterReprId: payload.expr, clusterReprSample: payload.samples || null });
  } catch (err) {
    console.error('publish error', err);
    return res.status(500).json({ ok: false, error: String(err) });
  }
};
