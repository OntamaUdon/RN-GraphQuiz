// Simple development mock server for /public-functions
// Usage: node dev-server.js
const express = require('express');
const bodyParser = require('body-parser');
const app = express();
app.use(bodyParser.json());

let store = [];
let nextId = 1;

app.get('/public-functions', (req, res) => {
  // return newest first
  console.log(`GET /public-functions -> returning ${store.length} entries`);
  res.json(store.slice().reverse());
});

app.post('/public-functions', (req, res) => {
  const payload = req.body || {};
  if (!payload.expr || typeof payload.expr !== 'string') {
    console.log('POST /public-functions -> missing expr', payload);
    return res.status(400).json({ ok: false, error: 'missing expr' });
  }
  const entry = {
    id: nextId++,
    expr: payload.expr,
    meta: payload.meta || null,
    samples: payload.samples || null,
    domain: payload.domain || null,
    level: payload.level || null,
    clusterId: `cluster_${Date.now()}`,
    clusterReprId: payload.expr,
    clusterReprSample: payload.samples || null,
    clusterStats: {},
    membersCount: 1,
    timestamp: new Date().toISOString(),
  };
  store.push(entry);
  console.log('POST /public-functions -> stored', { id: entry.id, expr: entry.expr, timestamp: entry.timestamp });
  // respond with minimal cluster info
  res.json({ ok: true, clusterId: entry.clusterId, clusterReprId: entry.clusterReprId, clusterReprSample: entry.clusterReprSample, clusterStats: entry.clusterStats, membersCount: entry.membersCount });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Dev mock server listening on http://0.0.0.0:${port}`));
