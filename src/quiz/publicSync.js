import { latexToJs } from '../exprToJs';
import { LEVEL1_FUNCTIONS, LEVEL2_FUNCTIONS, LEVEL3_FUNCTIONS } from './baseFunctions';
import {
  calcStatsFromSamples,
  clampLevel,
  normalizeDomain,
  createSafeFnFromJsExpr,
  normalizeSamplePayload,
} from './helpers';
import {
  SAMPLE_COUNT,
  SAMPLES_CACHE,
  FEATURE_CACHE,
  CLUSTERS,
  EXPR_TO_CLUSTER,
  sampleFunc,
  addToClusters,
  buildClusters,
} from './engine';
import { setClusterApiUrl, getClusterApiUrl } from './config';

function ingestPublicFunction(payload) {
  if (!payload || typeof payload.expr !== 'string') return null;
  const rawExpr = payload.expr.trim();
  if (!rawExpr) return null;
  if (rawExpr.length > 200) {
    console.warn('skip public function: expr too long', `${rawExpr.slice(0, 80)}...`);
    return null;
  }
  const lowered = rawExpr.toLowerCase();
  const forbidden = ['function', 'eval', 'process', 'global', 'globalthis', 'window', 'constructor', '__proto__'];
  for (const keyword of forbidden) {
    if (lowered.includes(keyword)) {
      console.warn('skip public function: forbidden token in expr', keyword, rawExpr);
      return null;
    }
  }

  const existsInBase = LEVEL1_FUNCTIONS.find(e => e.expr === rawExpr) || LEVEL2_FUNCTIONS.find(e => e.expr === rawExpr);
  const level = clampLevel(payload.level);
  const normalizedLevel = existsInBase ? (level >= 3 ? 3 : 2) : 3;
  const targetPool = normalizedLevel === 3 ? LEVEL3_FUNCTIONS : LEVEL2_FUNCTIONS;
  const existingIndex = targetPool.findIndex(e => e.expr === rawExpr);
  if (existsInBase && normalizedLevel !== 3 && existingIndex < 0) return null;

  const conversion = latexToJs(rawExpr);
  if (!conversion.ok) {
    console.warn('skip public function: latex conversion failed', rawExpr, conversion.error);
    return null;
  }

  const safeFn = createSafeFnFromJsExpr(conversion.jsExpr);
  if (!safeFn) {
    console.warn('skip public function: failed to compile safe function', rawExpr);
    return null;
  }

  const domain = normalizeDomain(payload.domain);
  const normalizedSamples = normalizeSamplePayload(payload.samples);

  if (payload && payload.clusterId) {
    try {
      EXPR_TO_CLUSTER[rawExpr] = payload.clusterId;
      if (payload.clusterReprSample) {
        const repr = normalizeSamplePayload(payload.clusterReprSample) || normalizeSamplePayload(payload.clusterReprSample.ys) || null;
        if (Array.isArray(repr) && repr.length === SAMPLE_COUNT) {
          const existingCluster = CLUSTERS.find(c => c.clusterId === payload.clusterId);
          if (!existingCluster) {
            CLUSTERS.push({
              clusterId: payload.clusterId,
              level: clampLevel(payload.level),
              reprId: payload.clusterReprId || rawExpr,
              reprSample: repr,
              stats: payload.clusterStats || {},
              members: [payload.clusterReprId || rawExpr],
              membersCount: payload.membersCount || 1,
            });
          }
        }
      }
    } catch (err) {
      console.warn('failed to reflect server cluster info', err);
    }
  }

  const entry = existingIndex >= 0 ? { ...targetPool[existingIndex] } : { expr: rawExpr };
  entry.fn = safeFn;
  entry.evalExpr = conversion.jsExpr;
  entry.meta = payload && payload.meta != null ? payload.meta : entry.meta || null;
  entry.level = normalizedLevel;
  if (domain) entry.domain = domain;

  let samples = null;
  if (Array.isArray(normalizedSamples) && normalizedSamples.length === SAMPLE_COUNT) {
    samples = normalizedSamples.map(v => (typeof v === 'number' ? v : Number(v)));
    SAMPLES_CACHE[rawExpr] = samples.slice();
  } else {
    const alt = normalizeSamplePayload(payload.sampleValues || payload.ys || payload.values || null);
    if (Array.isArray(alt) && alt.length === SAMPLE_COUNT) {
      samples = alt.map(v => (typeof v === 'number' ? v : Number(v)));
      SAMPLES_CACHE[rawExpr] = samples.slice();
    } else {
      delete SAMPLES_CACHE[rawExpr];
      samples = sampleFunc(entry);
    }
  }

  if (!Array.isArray(samples) || samples.length === 0) return null;

  FEATURE_CACHE[rawExpr] = calcStatsFromSamples(samples);

  if (CLUSTERS.length === 0) {
    try {
      buildClusters();
    } catch (err) {
      console.warn('buildClusters failed during public ingest', err);
    }
  }

  try {
    addToClusters(entry, normalizedLevel >= 3 ? 3 : normalizedLevel, samples);
  } catch (err) {
    console.warn('addToClusters failed for public function', rawExpr, err);
  }

  if (existingIndex >= 0) {
    targetPool.splice(existingIndex, 1);
  }
  if (normalizedLevel === 3) {
    const duplicateIdx = LEVEL2_FUNCTIONS.findIndex(e => e.expr === rawExpr);
    if (duplicateIdx >= 0) LEVEL2_FUNCTIONS.splice(duplicateIdx, 1);
    targetPool.unshift(entry);
  } else {
    const duplicateIdx = LEVEL3_FUNCTIONS.findIndex(e => e.expr === rawExpr);
    if (duplicateIdx >= 0) LEVEL3_FUNCTIONS.splice(duplicateIdx, 1);
    targetPool.push(entry);
  }
  return entry;
}

export { setClusterApiUrl };

export async function fetchPublicFunctions() {
  const clusterUrl = getClusterApiUrl();
  if (!clusterUrl) return [];
  try {
    const res = await fetch(`${clusterUrl}/public-functions`);
    if (!res.ok) return [];
    const list = await res.json();
    const ordered = Array.isArray(list) ? list.slice() : [];
    const accepted = [];
    for (let i = ordered.length - 1; i >= 0; i -= 1) {
      const payload = ordered[i];
      const added = ingestPublicFunction(payload);
      if (added) accepted.unshift(added);
    }
    return accepted;
  } catch (err) {
    console.warn('fetchPublicFunctions failed', err);
    return [];
  }
}

export async function postPublicFunction(entry) {
  const clusterUrl = getClusterApiUrl();
  if (!clusterUrl) return null;
  if (!entry || !entry.expr) return null;
  try {
    console.log('postPublicFunction called', { CLUSTER_API_URL: clusterUrl, expr: entry.expr });
  } catch (logErr) {
    // ignore logging issues
  }
  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const signal = controller ? controller.signal : undefined;
    const timeoutMs = 8000;
    let timeoutId = null;

    const fetchPromise = (async () => {
      try {
        const res = await fetch(`${clusterUrl}/public-functions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            expr: entry.expr,
            meta: entry.meta || {},
            level: typeof entry.level === 'number' ? entry.level : 3,
          }),
          ...(signal ? { signal } : {}),
        });
        if (!res || !res.ok) return null;
        const data = await res.json();
        return data;
      } catch (err) {
        if (err && err.name === 'AbortError') console.warn('postPublicFunction aborted');
        else console.warn('postPublicFunction failed', err);
        return null;
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }
    })();

    const timeoutPromise = new Promise((resolve) => {
      timeoutId = setTimeout(() => {
        if (controller && typeof controller.abort === 'function') {
          try { controller.abort(); } catch (abortErr) { /* ignore */ }
        }
        resolve(null);
      }, timeoutMs);
    });

    const result = await Promise.race([fetchPromise, timeoutPromise]);
    if (result === null) {
      console.warn('postPublicFunction timed out or failed');
      return null;
    }
    return result;
  } catch (err) {
    console.warn('postPublicFunction unexpected error', err);
    return null;
  }
}

export async function canReachPublicFunctions(timeoutMs = 5000) {
  const clusterUrl = getClusterApiUrl();
  if (!clusterUrl) return false;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const signal = controller ? controller.signal : undefined;
  let timeoutId = null;
  try {
    if (controller) {
      timeoutId = setTimeout(() => {
        try {
          controller.abort();
        } catch (abortErr) {
          // ignore abort errors
        }
      }, timeoutMs);
    }
    const res = await fetch(`${clusterUrl}/public-functions?probe=1`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      ...(signal ? { signal } : {}),
    });
    if (!res || !res.ok) return false;
    try {
      await res.text();
    } catch (readErr) {
      // ignore body read issues
    }
    return true;
  } catch (err) {
    if (!err || err.name !== 'AbortError') {
      console.warn('canReachPublicFunctions failed', err);
    }
    return false;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}
