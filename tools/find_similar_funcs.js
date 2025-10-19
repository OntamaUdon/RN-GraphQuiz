const fs = require('fs');
const path = require('path');

const srcPath = path.resolve(__dirname, '../src/quizUtils.js');
let code = fs.readFileSync(srcPath, 'utf8');
// remove 'export' keyword occurrences so the code can be eval'd in this context
code = code.replace(/export\s+function/g, 'function');
code = code.replace(/export\s*\{[^}]+\};?/g, '');
// strip any remaining 'export' tokens
code = code.replace(/export\s+/g, '');
// strip module-style exports at end if present
code = code.replace(/module\.exports\s*=\s*[^;]+;?/g, '');
// wrap into a function to return symbols
const wrapped = `(function(){\n${code}\nreturn { LEVEL1_FUNCTIONS, LEVEL2_FUNCTIONS };\n})()`;
const mod = eval(wrapped);
const { LEVEL1_FUNCTIONS, LEVEL2_FUNCTIONS } = mod;

function safeEvalFn(fn, x) {
  try {
    const v = fn(x);
    if (typeof v !== 'number' || !isFinite(v)) return NaN;
    if (Math.abs(v) < 1e-12) return 0;
    return v;
  } catch (e) {
    return NaN;
  }
}

const sampleXs = [];
for (let i = 0; i <= 30; i++) sampleXs.push(-3 + (6 * i) / 30); // -3..3

function sampleFunc(entry) {
  const arr = sampleXs.map(x => safeEvalFn(entry.fn, x));
  return arr;
}

function maxAbsDiff(a, b) {
  let max = 0;
  for (let i = 0; i < a.length; i++) {
    const ai = a[i];
    const bi = b[i];
    if (isNaN(ai) && isNaN(bi)) continue;
    if (isNaN(ai) || isNaN(bi)) return Infinity;
    const d = Math.abs(ai - bi);
    if (d > max) max = d;
  }
  return max;
}

function stringifySample(a, n=6) {
  return a.slice(0, n).map(v => isNaN(v) ? 'NaN' : Number(v.toFixed(4))).join(', ');
}

const all = [...LEVEL1_FUNCTIONS, ...LEVEL2_FUNCTIONS];

const funcs = all.map(e => ({ expr: e.expr, fn: e.fn, sample: sampleFunc(e) }));

const groups = [];
const tol = 1e-6; // tolerance for equality

for (const f of funcs) {
  let placed = false;
  for (const g of groups) {
    const rep = g.repr;
    const diff = maxAbsDiff(f.sample, rep.sample);
    if (diff <= tol) {
      g.items.push({ expr: f.expr, diff });
      placed = true;
      break;
    }
  }
  if (!placed) {
    groups.push({ repr: f, items: [{ expr: f.expr, diff: 0 }] });
  }
}

// Now also try a looser tolerance to detect "almost identical" (e.g., differing by sign or by shift small)
const looseTol = 1e-3;

const similarPairs = [];
for (let i = 0; i < funcs.length; i++) {
  for (let j = i+1; j < funcs.length; j++) {
    const a = funcs[i];
    const b = funcs[j];
    const diff = maxAbsDiff(a.sample, b.sample);
    if (diff > tol && diff <= looseTol) {
      similarPairs.push({ a: a.expr, b: b.expr, diff });
    }
  }
}

console.log('Sample Xs:', sampleXs.map(x => Number(x.toFixed(2))).join(', '));
console.log('\nGroups of exactly-equal-by-sampling functions (tol=' + tol + '):\n');
let gcount = 0;
for (const g of groups) {
    if (g.items.length > 1) {
    gcount++;
    console.log(`Group ${gcount}: representative=${g.repr.expr}`);
    console.log('  sample:', stringifySample(g.repr.sample, 10));
    for (const it of g.items) console.log(`   - ${it.expr} diff=${it.diff}`);
    console.log('');
  }
}
if (gcount === 0) console.log('  none found.');

console.log('\nPairs with small differences (looseTol=' + looseTol + '):');
if (similarPairs.length === 0) console.log('  none found.');
else similarPairs.forEach(p => console.log(`  ${p.a} ~ ${p.b}  diff=${p.diff}`));

// cleanup tmp file
try { fs.unlinkSync(tmpPath); } catch(e) {}
