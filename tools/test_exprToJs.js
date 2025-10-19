const assert = require('assert');
const { latexToJs } = require('../src/exprToJs');

function expectOk(latex, expected) {
  const result = latexToJs(latex);
  assert.strictEqual(result.ok, true, `Expected ok for ${latex}, got ${JSON.stringify(result)}`);
  assert.strictEqual(result.jsExpr, expected, `Unexpected JS output for ${latex}`);
}

function expectErr(latex) {
  const result = latexToJs(latex);
  assert.strictEqual(result.ok, false, `Expected failure for ${latex}`);
}

function run() {
  expectOk('x', 'x');
  expectOk('x^2', 'Math.pow(x, 2)');
  expectOk('2x', '(2 * x)');
  expectOk('3\\,x + 1', '((3 * x) + 1)');
  expectOk('\\sin x', 'Math.sin(x)');
  expectOk('\\cos\\left(x\\right)', 'Math.cos(x)');
  expectOk('\\sqrt{x+1}', 'Math.sqrt((x + 1))');
  expectOk('\\frac{1}{x}', '(1 / x)');
  expectOk('e^{x}', 'Math.pow(Math.E, x)');
  expectOk('\\pi x', '(Math.PI * x)');
  expectOk('|x|', 'Math.abs(x)');
  expectOk('|x + 1|', 'Math.abs((x + 1))');

  expectErr('y');
  expectErr('\\sum_{i=1}^{n} i');
  expectErr('x^{2^{2}}');
  expectErr('\\text{"abc"}');

  console.log('exprToJs tests passed');
}

run();
