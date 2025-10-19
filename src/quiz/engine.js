import { LEVEL1_FUNCTIONS, LEVEL2_FUNCTIONS, LEVEL3_FUNCTIONS } from './baseFunctions';
import { calcStatsFromSamples, linspace, safeEvalFn, maxAbsDiff } from './helpers';
import { getClusterApiUrl, shouldAutoPostToCluster } from './config';

export const SAMPLE_COUNT = 31;
export const DEFAULT_XMIN = -3;
export const DEFAULT_XMAX = 3;
export const CLUSTER_TOL = 0.4;

export const SAMPLES_CACHE = {};
export const FEATURE_CACHE = {};
export const CLUSTERS = [];
export const EXPR_TO_CLUSTER = {};

function getSampleXsForEntry(entry) {
  if (entry && Array.isArray(entry.domain) && entry.domain.length === 2) {
    return linspace(entry.domain[0], entry.domain[1], SAMPLE_COUNT);
  }
  return linspace(DEFAULT_XMIN, DEFAULT_XMAX, SAMPLE_COUNT);
}

export function sampleFunc(entry) {
  if (!entry || !entry.expr) {
    return linspace(DEFAULT_XMIN, DEFAULT_XMAX, SAMPLE_COUNT).map(() => NaN);
  }
  if (SAMPLES_CACHE[entry.expr]) return SAMPLES_CACHE[entry.expr];
  const xs = getSampleXsForEntry(entry);
  const arr = xs.map(x => safeEvalFn(entry.fn, x));
  SAMPLES_CACHE[entry.expr] = arr;
  return arr;
}

export function buildClusters() {
  CLUSTERS.length = 0;
  for (const key in EXPR_TO_CLUSTER) delete EXPR_TO_CLUSTER[key];

  const attachPool = (pool, level) => {
    for (const entry of pool) {
      if (!entry || typeof entry.fn !== 'function') continue;
      const samples = sampleFunc(entry);
      let assigned = false;
      for (const cluster of CLUSTERS) {
        if (cluster.level !== level) continue;
        const diff = maxAbsDiff(cluster.reprSample, samples);
        if (diff <= CLUSTER_TOL) {
          if (!cluster.members.includes(entry.expr)) {
            cluster.members.push(entry.expr);
            cluster.membersCount = cluster.members.length;
          }
          EXPR_TO_CLUSTER[entry.expr] = cluster.clusterId;
          assigned = true;
          break;
        }
      }
      if (!assigned) {
        const clusterId = `cluster_${CLUSTERS.length + 1}`;
        const stats = calcStatsFromSamples(samples);
        CLUSTERS.push({
          clusterId,
          level,
          reprId: entry.expr,
          reprSample: samples,
          stats,
          members: [entry.expr],
          membersCount: 1,
        });
        EXPR_TO_CLUSTER[entry.expr] = clusterId;
      }
    }
  };

  attachPool(LEVEL1_FUNCTIONS, 1);
  attachPool(LEVEL2_FUNCTIONS, 2);
  attachPool(LEVEL3_FUNCTIONS, 3);
}

export function addToClusters(entry, level = 1, precomputedSamples = null) {
  if (!entry || typeof entry.fn !== 'function') return null;
  const samples = Array.isArray(precomputedSamples) ? precomputedSamples : sampleFunc(entry);
  if (!samples || samples.length === 0) return null;
  for (const cluster of CLUSTERS) {
    if (cluster.level !== level) continue;
    const diff = maxAbsDiff(cluster.reprSample, samples);
    if (diff <= CLUSTER_TOL) {
      if (!cluster.members.includes(entry.expr)) {
        cluster.members.push(entry.expr);
        cluster.membersCount = cluster.members.length;
      }
      EXPR_TO_CLUSTER[entry.expr] = cluster.clusterId;
      return cluster.clusterId;
    }
  }
  const clusterId = `cluster_${CLUSTERS.length + 1}`;
  const stats = calcStatsFromSamples(samples);
  CLUSTERS.push({
    clusterId,
    level,
    reprId: entry.expr,
    reprSample: samples,
    stats,
    members: [entry.expr],
    membersCount: 1,
  });
  EXPR_TO_CLUSTER[entry.expr] = clusterId;
  return clusterId;
}

export function allClustersForLevel(level) {
  return CLUSTERS.filter(cluster => cluster.level === level);
}

export function getEntryByExpr(expr) {
  return (
    LEVEL1_FUNCTIONS.find(entry => entry.expr === expr) ||
    LEVEL2_FUNCTIONS.find(entry => entry.expr === expr) ||
    LEVEL3_FUNCTIONS.find(entry => entry.expr === expr) ||
    null
  );
}

export function registerFunction(entry, level = 1) {
  if (!entry || !entry.expr || typeof entry.fn !== 'function') return false;
  const exists1 = LEVEL1_FUNCTIONS.find(e => e.expr === entry.expr);
  const exists2 = LEVEL2_FUNCTIONS.find(e => e.expr === entry.expr);
  if (exists1 || exists2) return false;
  const normalizedLevel = level <= 1 ? 1 : level === 2 ? 2 : 3;
  entry.level = normalizedLevel;
  let target = null;
  if (normalizedLevel === 1) target = LEVEL1_FUNCTIONS;
  else if (normalizedLevel === 2) target = LEVEL2_FUNCTIONS;
  else target = LEVEL3_FUNCTIONS;

  if (target === LEVEL3_FUNCTIONS) target.unshift(entry);
  else target.push(entry);

  try {
    const samples = sampleFunc(entry);
    FEATURE_CACHE[entry.expr] = calcStatsFromSamples(samples);
    EXPR_TO_CLUSTER[entry.expr] = null;
    try {
      addToClusters(entry, normalizedLevel >= 3 ? 3 : normalizedLevel, samples);
    } catch (clusterErr) {
      // ignore cluster errors
    }
    if (shouldAutoPostToCluster()) {
      const url = getClusterApiUrl();
      if (url) {
        (async () => {
          try {
            const payload = {
              expr: entry.expr,
              level: normalizedLevel <= 1 ? 1 : 2,
              domain: entry.domain || null,
              samples,
            };
            const res = await fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
            });
            if (!res.ok) return;
            const data = await res.json();
            if (data && data.clusterId) {
              EXPR_TO_CLUSTER[entry.expr] = data.clusterId;
              if (data.clusterReprId && data.clusterReprSample) {
                const existing = CLUSTERS.find(c => c.clusterId === data.clusterId);
                if (!existing) {
                  CLUSTERS.push({
                    clusterId: data.clusterId,
                    level: payload.level,
                    reprId: data.clusterReprId,
                    reprSample: data.clusterReprSample,
                    stats: data.clusterStats || {},
                    members: [data.clusterReprId],
                    membersCount: data.membersCount || 1,
                  });
                }
              }
            }
          } catch (networkErr) {
            // ignore network errors for autopost
          }
        })();
      }
    }
  } catch (samplingErr) {
    // ignore sampling errors
  }
  return true;
}

export function registerUserFunction(entry) {
  console.warn('registerUserFunction is disabled; new functions are not stored locally.', entry && entry.expr);
  return false;
}

function getPoolForLevel(level) {
  if (level <= 1) return LEVEL1_FUNCTIONS;
  if (level === 2) return LEVEL2_FUNCTIONS;
  const combined = [...LEVEL3_FUNCTIONS];
  const level3Exprs = new Set();
  for (const entry of LEVEL3_FUNCTIONS) {
    if (entry && entry.expr) level3Exprs.add(entry.expr);
  }
  for (const entry of LEVEL2_FUNCTIONS) {
    if (!entry || !entry.expr) continue;
    if (level3Exprs.has(entry.expr)) continue;
    combined.push(entry);
  }
  return combined.length > 0 ? combined : LEVEL2_FUNCTIONS;
}

function uniqueClustersById(clusters) {
  const byId = new Map();
  for (const cluster of clusters) {
    if (!cluster || !cluster.clusterId) continue;
    if (!byId.has(cluster.clusterId)) byId.set(cluster.clusterId, cluster);
  }
  return Array.from(byId.values());
}

export function pickQuestion(level = 1) {
  const plainFromLatex = (latexExpr) => latexExpr.replace(/\\/g, '');

  const makeChoiceFromEntry = (entry) => {
    if (!entry) {
      return {
        expr: 'x',
        baseExpr: 'x',
        label: 'y = x',
        latex: 'y = x',
        fn: x => x,
        _entryRef: null,
        const: 0,
      };
    }
    return {
      expr: entry.expr,
      baseExpr: entry.expr,
      label: `y = ${plainFromLatex(entry.expr)}`,
      latex: `y = ${entry.expr}`,
      fn: entry.fn,
      _entryRef: entry,
      const: 0,
    };
  };

  const randomChoiceByLevel = (lvl) => {
    let pool = getPoolForLevel(lvl);
    if (!pool || pool.length === 0) {
      pool = getPoolForLevel(1);
    }
    if (!pool || pool.length === 0) {
      pool = [{ expr: 'x', fn: x => x }];
    }
    const entry = pool[Math.floor(Math.random() * pool.length)];
    return makeChoiceFromEntry(entry);
  };

  const correctChoice = randomChoiceByLevel(level);
  const choices = [correctChoice];
  const seen = new Set([correctChoice.expr]);

  if (CLUSTERS.length === 0) buildClusters();

  const correctCluster = EXPR_TO_CLUSTER[correctChoice.expr] || null;
  const clusterSource = level >= 3
    ? uniqueClustersById([...allClustersForLevel(3), ...allClustersForLevel(2)])
    : uniqueClustersById(allClustersForLevel(level));
  const candidateClusters = clusterSource.filter(
    cluster => cluster.clusterId !== correctCluster && cluster.members && cluster.members.length > 0,
  );
  if (candidateClusters.length >= 3) {
    for (let i = candidateClusters.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidateClusters[i], candidateClusters[j]] = [candidateClusters[j], candidateClusters[i]];
    }
    const pick = candidateClusters.slice(0, 3);
    for (const cluster of pick) {
      const memberId = cluster.members[Math.floor(Math.random() * cluster.members.length)];
      const entry = getEntryByExpr(memberId);
      if (!entry) continue;
      const choice = makeChoiceFromEntry(entry);
      if (seen.has(choice.expr)) continue;
      seen.add(choice.expr);
      choices.push(choice);
    }
  }

  if (choices.length < 4) {
    const SIM_TOL = 1e-3;
    const samples = [sampleFunc({ expr: correctChoice.expr, fn: correctChoice.fn })];
    let attempts = 0;
    const MAX_ATTEMPTS = 200;
    while (choices.length < 4 && attempts++ < MAX_ATTEMPTS) {
      const choice = randomChoiceByLevel(level);
      if (seen.has(choice.expr)) continue;
      const s = sampleFunc({ expr: choice.expr, fn: choice.fn });
      let tooSimilar = false;
      for (const existing of samples) {
        const diff = maxAbsDiff(existing, s);
        if (diff <= SIM_TOL) {
          tooSimilar = true;
          break;
        }
      }
      if (tooSimilar) continue;
      seen.add(choice.expr);
      choices.push(choice);
      samples.push(s);
    }
    if (choices.length < 4) {
      const fallbackPool = getPoolForLevel(level >= 3 ? 3 : level);
      for (let i = 0; i < fallbackPool.length && choices.length < 4; i += 1) {
        const entry = fallbackPool[i];
        if (!entry || seen.has(entry.expr)) continue;
        const choice = makeChoiceFromEntry(entry);
        seen.add(choice.expr);
        choices.push(choice);
      }
    }
  }

  for (let i = choices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }

  const correct = choices.find(choice => choice.expr === correctChoice.expr);
  return { correct, choices };
}
