export function calcStatsFromSamples(samples) {
  let sum = 0;
  let sum2 = 0;
  let count = 0;
  let nanCount = 0;
  for (const v of samples) {
    if (isNaN(v)) {
      nanCount += 1;
      continue;
    }
    sum += v;
    sum2 += v * v;
    count += 1;
  }
  const mean = count ? sum / count : NaN;
  const variance = count ? sum2 / count - mean * mean : NaN;
  const std = isNaN(variance) ? NaN : Math.sqrt(Math.max(0, variance));
  return { mean, std, nanRatio: samples.length ? nanCount / samples.length : 0 };
}

export function clampLevel(rawLevel) {
  const parsed = Number(rawLevel);
  if (!Number.isFinite(parsed)) return 3;
  const rounded = Math.round(parsed);
  if (rounded < 1) return 1;
  if (rounded > 3) return 3;
  return rounded;
}

export function normalizeDomain(domain) {
  if (!Array.isArray(domain) || domain.length !== 2) return null;
  const start = Number(domain[0]);
  const end = Number(domain[1]);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start === end) return null;
  return start < end ? [start, end] : [end, start];
}

export function createSafeFnFromJsExpr(jsExpr) {
  if (!jsExpr || typeof jsExpr !== 'string') return null;
  try {
    // eslint-disable-next-line no-new-func
    const compiled = new Function('x', `return (${jsExpr});`);
    return (x) => {
      try {
        const value = compiled(x);
        if (typeof value !== 'number' || !isFinite(value)) return NaN;
        if (Math.abs(value) < 1e-12) return 0;
        return value;
      } catch (err) {
        return NaN;
      }
    };
  } catch (err) {
    return null;
  }
}

export function normalizeSampleValue(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : NaN;
  }
  if (value === null || value === undefined) {
    return NaN;
  }
  if (Array.isArray(value) && value.length > 0) {
    return normalizeSampleValue(value[value.length - 1]);
  }
  if (typeof value === 'object') {
    if (value && typeof value.y === 'number') {
      return Number.isFinite(value.y) ? value.y : NaN;
    }
    if (value && typeof value.value === 'number') {
      return Number.isFinite(value.value) ? value.value : NaN;
    }
  }
  if (typeof value === 'string') {
    const trimmed = value.trim().toLowerCase();
    if (trimmed === 'nan') return NaN;
    if (trimmed === 'infinity' || trimmed === '+infinity' || trimmed === '-infinity') return NaN;
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : NaN;
  }
  return NaN;
}

export function normalizeSamplePayload(samples) {
  if (!samples) return null;
  let source = null;
  if (Array.isArray(samples)) {
    source = samples;
  } else if (typeof samples === 'object') {
    if (Array.isArray(samples.ys)) {
      source = samples.ys;
    } else if (Array.isArray(samples.values)) {
      source = samples.values;
    } else if (Array.isArray(samples.sampleValues)) {
      source = samples.sampleValues;
    }
  }
  if (!source) return null;
  const normalized = source.map(normalizeSampleValue);
  return normalized.length === 0 ? null : normalized;
}

export function linspace(a, b, n) {
  const out = [];
  for (let i = 0; i < n; i += 1) {
    out.push(a + (b - a) * (i / (n - 1)));
  }
  return out;
}

export function safeEvalFn(fn, x) {
  try {
    const v = fn(x);
    if (typeof v !== 'number' || !isFinite(v)) return NaN;
    if (Math.abs(v) < 1e-12) return 0;
    return v;
  } catch (e) {
    return NaN;
  }
}

export function maxAbsDiff(a, b) {
  if (!a || !b || a.length !== b.length) return Infinity;
  let max = 0;
  for (let i = 0; i < a.length; i += 1) {
    const ai = a[i];
    const bi = b[i];
    if (isNaN(ai) && isNaN(bi)) continue;
    if (isNaN(ai) || isNaN(bi)) return Infinity;
    const diff = Math.abs(ai - bi);
    if (diff > max) max = diff;
  }
  return max;
}
