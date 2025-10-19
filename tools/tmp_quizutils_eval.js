// quizUtils helper (tools version)
// Cleaned, id-free tool data used for quick local analysis.

const LEVEL1_FUNCTIONS = [
  { expr: 'x', fn: x => x },
  { expr: '|x|', fn: x => Math.abs(x) },
  { expr: '\\frac{1}{x}', fn: x => 1 / x },
  { expr: '\\sin x', fn: x => Math.sin(x) },
  { expr: '\\cos x', fn: x => Math.cos(x) },
  { expr: '\\tan x', fn: x => Math.tan(x) },
  { expr: 'x^2', fn: x => x * x },
  { expr: 'x^3', fn: x => x * x * x },
  { expr: '\\sqrt{x}', fn: x => Math.sqrt(x) },
  { expr: 'e^x', fn: x => Math.exp(x) },
  { expr: '\\log x', fn: x => Math.log(x) },
];

const LEVEL2_FUNCTIONS = [
  { expr: '|\\sin x|', fn: x => Math.abs(Math.sin(x)) },
  { expr: '|\\cos x|', fn: x => Math.abs(Math.cos(x)) },
  { expr: 'x^2', fn: x => x * x },
  { expr: '|x^3|', fn: x => Math.abs(x * x * x) },
  { expr: '\\sin x^2', fn: x => Math.sin(x * x) },
  { expr: '\\cos x^2', fn: x => Math.cos(x * x) },
  { expr: 'e^{x^2}', fn: x => Math.exp(x * x) },
  { expr: '(\\sin x)^2', fn: x => Math.sin(x) * Math.sin(x) },
  { expr: '(\\cos x)^2', fn: x => Math.cos(x) * Math.cos(x) },
  { expr: 'x(x \\geq 0)', fn: x => (x >= 0 ? x : null) },
  { expr: '\\sqrt{|x|}', fn: x => Math.sqrt(Math.abs(x)) },
  { expr: 'e^{|x|}', fn: x => Math.exp(Math.abs(x)) },
  { expr: '\\log |x|', fn: x => Math.log(Math.abs(x)) },
  { expr: '\\frac{1}{x^2}', fn: x => 1 / (x * x) },
  { expr: 'x^4', fn: x => Math.pow(x,4) },
  { expr: 'x^6', fn: x => Math.pow(x,6) },
  { expr: 'x^9', fn: x => Math.pow(x,9) },
  { expr: 'x^3 + e^x', fn: x => (x * x * x) + Math.exp(x) },
  { expr: 'x^3 + \\log x', fn: x => (x * x * x) + Math.log(Math.abs(x)) },
  { expr: 'x + \\sqrt{x}', fn: x => x + Math.sqrt(x) },
  { expr: 'x^2 + \\sin x', fn: x => (x * x) + Math.sin(x) },
  { expr: 'e^x + \\sin x', fn: x => Math.exp(x) + Math.sin(x) },
  { expr: '\\sin x + \\cos x', fn: x => Math.sin(x) + Math.cos(x) },
  { expr: 'x + \\tan x', fn: x => x + Math.tan(x) },
  { expr: 'x^2 + e^x', fn: x => (x * x) + Math.exp(x) },
  { expr: 'x^2 + \\log x', fn: x => (x * x) + Math.log(Math.abs(x)) },
  // abs(f)
  { expr: '|x|', fn: x => Math.abs(x) },
  { expr: '|x|', fn: x => Math.abs(x) },
  { expr: '\\left| \\frac{1}{x} \\right|', fn: x => Math.abs(1 / x) },
  { expr: '|\\sin x|', fn: x => Math.abs(Math.sin(x)) },
  { expr: '|\\cos x|', fn: x => Math.abs(Math.cos(x)) },
  { expr: '|\\tan x|', fn: x => Math.abs(Math.tan(x)) },
  { expr: 'x^2', fn: x => x * x },
  { expr: '|x^3|', fn: x => Math.abs(x * x * x) },
  { expr: '\\sqrt{x}', fn: x => Math.abs(Math.sqrt(x)) },
  { expr: 'e^x', fn: x => Math.abs(Math.exp(x)) },
  { expr: '|\\log x|', fn: x => Math.abs(Math.log(x)) },
  // inv(f)
  { expr: '\\frac{1}{x}', fn: x => 1 / x },
  { expr: '\\frac{1}{|x|}', fn: x => 1 / Math.abs(x) },
  { expr: 'x', fn: x => x },
  { expr: '\\frac{1}{\\sin x}', fn: x => 1 / Math.sin(x) },
  { expr: '\\frac{1}{\\cos x}', fn: x => 1 / Math.cos(x) },
  { expr: '\\frac{1}{\\tan x}', fn: x => 1 / Math.tan(x) },
  { expr: '\\frac{1}{x^2}', fn: x => 1 / (x * x) },
  { expr: '\\frac{1}{x^3}', fn: x => 1 / (x * x * x) },
  { expr: '\\frac{1}{\\sqrt{x}}', fn: x => 1 / Math.sqrt(x) },
  { expr: 'e^{-x}', fn: x => Math.exp(-x) },
  { expr: '\\frac{1}{\\log x}', fn: x => 1 / Math.log(x) },
  // sin(f)
  { expr: '\\sin x', fn: x => Math.sin(x) },
  { expr: '\\sin |x|', fn: x => Math.sin(Math.abs(x)) },
  { expr: '\\sin \\left( \\frac{1}{x} \\right)', fn: x => Math.sin(1 / x) },
  { expr: '\\sin ( \\sin x )', fn: x => Math.sin(Math.sin(x)) },
  { expr: '\\sin ( \\cos x )', fn: x => Math.sin(Math.cos(x)) },
  { expr: '\\sin ( \\tan x )', fn: x => Math.sin(Math.tan(x)) },
  { expr: '\\sin x^2', fn: x => Math.sin(x * x) },
  { expr: '\\sin x^3', fn: x => Math.sin(x * x * x) },
  { expr: '\\sin \\sqrt{x}', fn: x => Math.sin(Math.sqrt(x)) },
  { expr: '\\sin e^x', fn: x => Math.sin(Math.exp(x)) },
  { expr: '\\sin ( \\log x )', fn: x => Math.sin(Math.log(x)) },
  // cos(f)
  { expr: '\\cos x', fn: x => Math.cos(x) },
  { expr: '\\cos |x|', fn: x => Math.cos(Math.abs(x)) },
  { expr: '\\cos \\left( \\frac{1}{x} \\right)', fn: x => Math.cos(1 / x) },
  { expr: '\\cos ( \\sin x )', fn: x => Math.cos(Math.sin(x)) },
  { expr: '\\cos ( \\cos x )', fn: x => Math.cos(Math.cos(x)) },
  { expr: '\\cos ( \\tan x )', fn: x => Math.cos(Math.tan(x)) },
  { expr: '\\cos x^2', fn: x => Math.cos(x * x) },
  { expr: '\\cos x^3', fn: x => Math.cos(x * x * x) },
  { expr: '\\cos \\sqrt{x}', fn: x => Math.cos(Math.sqrt(x)) },
  { expr: '\\cos e^x', fn: x => Math.cos(Math.exp(x)) },
  { expr: '\\cos ( \\log x )', fn: x => Math.cos(Math.log(x)) },
  // tan(f)
  { expr: '\\tan x', fn: x => Math.tan(x) },
  { expr: '\\tan |x|', fn: x => Math.tan(Math.abs(x)) },
  { expr: '\\tan \\left( \\frac{1}{x} \\right)', fn: x => Math.tan(1 / x) },
  { expr: '\\tan ( \\sin x )', fn: x => Math.tan(Math.sin(x)) },
  { expr: '\\tan ( \\cos x )', fn: x => Math.tan(Math.cos(x)) },
  { expr: '\\tan ( \\tan x )', fn: x => Math.tan(Math.tan(x)) },
  { expr: '\\tan x^2', fn: x => Math.tan(x * x) },
  { expr: '\\tan x^3', fn: x => Math.tan(x * x * x) },
  { expr: '\\tan \\sqrt{x}', fn: x => Math.tan(Math.sqrt(x)) },
  { expr: '\\tan e^x', fn: x => Math.tan(Math.exp(x)) },
  { expr: '\\tan ( \\log x )', fn: x => Math.tan(Math.log(x)) },
  // quad(f)
  { expr: 'x^2', fn: x => x * x },
  { expr: 'x^2', fn: x => x * x },
  { expr: '\\frac{1}{x^2}', fn: x => 1 / (x * x) },
  { expr: '(\\sin x)^2', fn: x => Math.sin(x) * Math.sin(x) },
  { expr: '(\\cos x)^2', fn: x => Math.cos(x) * Math.cos(x) },
  { expr: '(\\tan x)^2', fn: x => Math.tan(x) * Math.tan(x) },
  { expr: 'x^4', fn: x => (x * x) * (x * x) },
  { expr: 'x^6', fn: x => (x * x * x) * (x * x * x) },
  { expr: 'x(x \\geq 0)', fn: x => (x >= 0 ? x : null) },
  { expr: 'e^{2x}', fn: x => Math.exp(x) * Math.exp(x) },
  { expr: '(\\log x)^2', fn: x =>  Math.log(x) * Math.log(x) },
  // cube(f)
  { expr: 'x^3', fn: x => x * x * x },
  { expr: '|x^3|', fn: x => Math.abs(x * x * x) },
  { expr: '\\frac{1}{x^3}', fn: x => 1 / (x * x * x) },
  { expr: '(\\sin x)^3', fn: x => Math.sin(x) * Math.sin(x) * Math.sin(x) },
  { expr: '(\\cos x)^3', fn: x => Math.cos(x) * Math.cos(x) * Math.cos(x) },
  { expr: '(\\tan x)^3', fn: x => Math.tan(x) * Math.tan(x) * Math.tan(x) },
  { expr: 'x^6', fn: x => (x * x) * (x * x) * (x * x) },
  { expr: 'x^9', fn: x => (x * x * x) * (x * x * x) * (x * x * x) },
  { expr: 'x^{3/2}', fn: x => Math.pow(x, 3/2)},
  { expr: 'e^{3x}', fn: x => Math.exp(x) * Math.exp(x) * Math.exp(x) },
  { expr: '(\\log x)^3', fn: x => Math.log(x) * Math.log(x) * Math.log(x) },
  // sqrt(f)
  { expr: '\\sqrt{x}', fn: x => Math.sqrt(x) },
  { expr: '\\sqrt{|x|}', fn: x => Math.sqrt(Math.abs(x)) },
  { expr: '\\sqrt{\\frac{1}{x}}', fn: x => Math.sqrt(1 / x) },
  { expr: '\\sqrt{\\sin x}', fn: x => Math.sqrt(Math.sin(x)) },
  { expr: '\\sqrt{\\cos x}', fn: x => Math.sqrt(Math.cos(x)) },
  { expr: '\\sqrt{\\tan x}', fn: x => Math.sqrt(Math.tan(x)) },
  { expr: '|x|', fn: x => Math.abs(x) },
  { expr: 'x^{3/2}', fn: x => Math.pow(x, 3/2) },
  // exp(f)
  { expr: 'e^x', fn: x => Math.exp(x) },
  { expr: 'e^{|x|}', fn: x => Math.exp(Math.abs(x)) },
  { expr: 'e^{\\frac{1}{x}}', fn: x => Math.exp(1 / x) },
  { expr: 'e^{\\sin x}', fn: x => Math.exp(Math.sin(x)) },
  { expr: 'e^{\\cos x}', fn: x => Math.exp(Math.cos(x)) },
  { expr: 'e^{\\tan x}', fn: x => Math.exp(Math.tan(x)) },
  { expr: 'e^{x^2}', fn: x => Math.exp(x * x) },
  { expr: 'e^{x^3}', fn: x => Math.exp(x * x * x) },
  { expr: 'e^{\\sqrt{x}}', fn: x => Math.exp(Math.sqrt(x)) },
  { expr: 'e^{e^x}', fn: x => Math.exp(Math.exp(x)) },
  { expr: 'x(x \\geq 0)', fn: x => Math.exp(Math.log(x)) },
  // log(f)
  { expr: '\\log x', fn: x => Math.log(x) },
  { expr: '\\log |x|', fn: x => Math.log((Math.abs(x))) },
  { expr: '\\log \\left( \\frac{1}{x} \\right)', fn: x => Math.log(1 / x) },
  { expr: '\\log (\\sin x)', fn: x => Math.log(Math.sin(x)) },
  { expr: '\\log (\\cos x)', fn: x => Math.log(Math.cos(x)) },
  { expr: '\\log (\\tan x)', fn: x => Math.log(Math.tan(x)) },
  { expr: '\\log (x^2)', fn: x => Math.log(x * x) },
  { expr: '\\log (x^3)', fn: x => Math.log(x * x * x) },
  { expr: '\\log (\\sqrt{x})', fn: x => Math.log(Math.sqrt(x)) },
  { expr: 'x', fn: x => x },
  { expr: '\\log (\\log x)', fn: x => Math.log(Math.log(x)) },
  // abs*f
  { expr: 'x|x|', fn: x => x * Math.abs(x) },
  { expr: 'x^2', fn: x => x * x },
  { expr: '\\frac{|x|}{x}', fn: x => Math.abs(x) / x },
  { expr: '|x|\\sin x', fn: x => Math.abs(x) * Math.sin(x) },
  { expr: '|x|\\cos x', fn: x => Math.abs(x) * Math.cos(x) },
  { expr: '|x|\\tan x', fn: x => Math.abs(x) * Math.tan(x) },
  { expr: 'x^3', fn: x => x * x * x },
  { expr: '|x|^3', fn: x => Math.abs(x * x * x) },
  { expr: '|x|\\sqrt{x}', fn: x => Math.abs(x) * Math.sqrt(x) },
  { expr: '|x|e^x', fn: x => Math.abs(x) * Math.exp(x) },
  { expr: '|x|\\log |x|', fn: x => Math.abs(x) * Math.log(Math.abs(x)) },
  // inv*f
  { expr: '1', fn: x => 1 },
  { expr: '\\frac{1}{x^2}', fn: x => 1 / (x * x) },
  { expr: '\\frac{\\sin x}{x}', fn: x => Math.sin(x) / x },
  { expr: '\\frac{\\cos x}{x}', fn: x => Math.cos(x) / x },
  { expr: '\\frac{\\tan x}{x}', fn: x => Math.tan(x) / x },
  { expr: 'x', fn: x => x },
  { expr: 'x^2', fn: x => x * x },
  { expr: '\\frac{\\sqrt{x}}{x}', fn: x => Math.sqrt(x) / x },
  { expr: '\\frac{e^x}{x}', fn: x => Math.exp(x) / x },
  { expr: '\\frac{\\log x}{x}', fn: x => Math.log(x) / x },
  // sin*f
  { expr: 'x\\sin x', fn: x => x * Math.sin(x) },
  { expr: '(\\sin x)^2', fn: x => Math.sin(x) * Math.sin(x) },
  { expr: '\\sin x \\cos x', fn: x => Math.sin(x) * Math.cos(x) },
  { expr: '\\sin x \\tan x', fn: x => Math.sin(x) * Math.tan(x) },
  { expr: 'x^2 \\sin x', fn: x => (x * x) * Math.sin(x) },
  { expr: 'x^3 \\sin x', fn: x => (x * x * x) * Math.sin(x) },
  { expr: 'x^2 \\sqrt{x}', fn: x => (x * x) * Math.sqrt(x) },
  { expr: 'e^x \\sin x', fn: x => Math.exp(x) * Math.sin(x) },
  { expr: '\\log x \\sin x', fn: x => Math.log(Math.abs(x)) * Math.sin(x) },
  // cos*f
  { expr: 'x\\cos x', fn: x => x * Math.cos(x) },
  { expr: '(\\cos x)^2', fn: x => Math.cos(x) * Math.cos(x) },
  { expr: '\\cos x \\tan x', fn: x => Math.cos(x) * Math.tan(x) },
  { expr: 'x^2 \\cos x', fn: x => (x * x) * Math.cos(x) },
  { expr: 'x^3 \\cos x', fn: x => (x * x * x) * Math.cos(x) },
  { expr: 'x^2 \\sqrt{x}', fn: x => (x * x) * Math.sqrt(x) },
  { expr: 'e^x \\cos x', fn: x => Math.exp(x) * Math.cos(x) },
  { expr: '\\log x \\cos x', fn: x => Math.log(x) * Math.cos(x) },
  // tan*f
  { expr: 'x\\tan x', fn: x => x * Math.tan(x) },
  { expr: '(\\tan x)^2', fn: x => Math.tan(x) * Math.tan(x) },
  { expr: 'x^2 \\tan x', fn: x => (x * x) * Math.tan(x) },
  { expr: 'x^3 \\tan x', fn: x => (x * x * x) * Math.tan(x) },
  { expr: '\\sqrt{x} \\tan x', fn: x => Math.sqrt(x) + Math.tan(x) },
  { expr: 'e^x \\tan x', fn: x => Math.exp(x) + Math.tan(x) },
  { expr: '\\log x \\tan x', fn: x => Math.log(x) + Math.tan(x) },
  // quad*f
  { expr: 'x^3', fn: x => x * x * x },
  { expr: 'x^4', fn: x => (x * x) * (x * x) },
  { expr: 'x^5', fn: x => (x * x * x) * (x * x) },
  { expr: 'x^2 \\sqrt{x}', fn: x => (x * x) * Math.sqrt(x) },
  { expr: 'x^2 e^x', fn: x => (x * x) * Math.exp(x) },
  { expr: 'x^2 \\log x', fn: x => (x * x) * Math.log(Math.abs(x)) },
  // cube*f
  { expr: 'x^4', fn: x => x * x * x * x },
  { expr: 'x^6', fn: x => (x * x * x) * (x * x * x) },
  { expr: 'x^3 e^x', fn: x => (x * x * x) * Math.exp(x) },
  { expr: 'x^3 \\log x', fn: x => (x * x * x) * Math.log(Math.abs(x)) },
  // sqrt*f
  { expr: 'x\\sqrt{x}', fn: x => x * Math.sqrt(x) },
  { expr: 'x(x \\geq 0)', fn: x => (x >= 0 ? x : null) },
  { expr: '\\sqrt{x} e^x', fn: x => Math.sqrt(x) * Math.exp(x) },
  { expr: '\\sqrt{x} \\log x', fn: x => (x >= 0 ? Math.sqrt(x) * Math.log(x) : null) },
  // exp*f
  { expr: 'x e^x', fn: x => x * Math.exp(x) },
  { expr: 'e^{2x}', fn: x => Math.exp(x) * Math.exp(x) },
  { expr: 'e^x \\log x', fn: x => Math.exp(x) * Math.log(x) },
  // log*f
  { expr: 'x \\log x', fn: x => x * Math.log(x) },
  { expr: '(\\log x)^2', fn: x => Math.log(x) * Math.log(x) },
  // abs+f
  { expr: 'x + |x|', fn: x => x + Math.abs(x) },
  { expr: '2|x|', fn: x => Math.abs(x) + Math.abs(x) },
  { expr: '\\frac{1}{x} + |x|', fn: x => (1 / x) + Math.abs(x) },
  { expr: '\\sin x + |x|', fn: x => Math.sin(x) + Math.abs(x) },
  { expr: '\\cos x + |x|', fn: x => Math.cos(x) + Math.abs(x) },
  { expr: '\\tan x + |x|', fn: x => Math.tan(x) + Math.abs(x) },
  { expr: 'x^2 + |x|', fn: x => (x * x) + Math.abs(x) },
  { expr: 'x^3 + |x|', fn: x => (x * x * x) + Math.abs(x) },
  { expr: 'x + \\sqrt{x}', fn: x => x + Math.sqrt(x) },
  { expr: 'e^x + |x|', fn: x => Math.exp(x) + Math.abs(x) },
  { expr: 'x + \\log x', fn: x => Math.log(x) + Math.abs(x) },
  // inv+f
  { expr: 'x + \\frac{1}{x}', fn: x => x + (1 / x) },
  { expr: '\\frac{2}{x}', fn: x => (1 / x) + (1 / x) },
  { expr: '\\sin x + \\frac{1}{x}', fn: x => Math.sin(x) + (1 / x) },
  { expr: '\\cos x + \\frac{1}{x}', fn: x => Math.cos(x) + (1 / x) },
  { expr: '\\tan x + \\frac{1}{x}', fn: x => Math.tan(x) + (1 / x) },
  { expr: 'x^2 + \\frac{1}{x}', fn: x => (x * x) + (1 / x) },
  { expr: 'x^3 + \\frac{1}{x}', fn: x => (x * x * x) + (1 / x) },
  { expr: '\\sqrt{x} + \\frac{1}{x}', fn: x => Math.sqrt(x) + (1 / x) },
  { expr: 'e^x + \\frac{1}{x}', fn: x => Math.exp(x) + (1 / x) },
  { expr: '\\log x + \\frac{1}{x}', fn: x => Math.log(x) + (1 / x) },
  // sin+f
  { expr: 'x + \\sin x', fn: x => x + Math.sin(x) },
  { expr: '2\\sin x', fn: x => Math.sin(x) + Math.sin(x) },
  { expr: '\\sin x + \\cos x', fn: x => Math.sin(x) + Math.cos(x) },
  { expr: '\\sin x + \\tan x', fn: x => Math.sin(x) + Math.tan(x) },
  { expr: 'x^2 + \\sin x', fn: x => (x * x) + Math.sin(x) },
  { expr: 'x^3 + \\sin x', fn: x => (x * x * x) + Math.sin(x) },
  { expr: 'e^x + \\sin x', fn: x => Math.exp(x) + Math.sin(x) },
  { expr: '\\log x + \\sin x', fn: x => Math.log(Math.abs(x)) + Math.sin(x) },
  // cos+f
  { expr: 'x + \\cos x', fn: x => x + Math.cos(x) },
  { expr: '2\\cos x', fn: x => Math.cos(x) + Math.cos(x) },
  { expr: '\\cos x + \\tan x', fn: x => Math.cos(x) + Math.tan(x) },
  { expr: 'x^2 + \\cos x', fn: x => (x * x) + Math.cos(x) },
  { expr: 'x^3 + \\cos x', fn: x => (x * x * x) + Math.cos(x) },
  { expr: 'x^2 + \\sqrt{x}', fn: x => (x * x) + Math.sqrt(x) },
  { expr: 'e^x + \\cos x', fn: x => Math.exp(x) + Math.cos(x) },
  { expr: '\\log x + \\cos x', fn: x => Math.log(x) + Math.cos(x) },
  // tan+f
  { expr: 'x + \\tan x', fn: x => x + Math.tan(x) },
  { expr: '2\\tan x', fn: x => Math.tan(x) + Math.tan(x) },
  { expr: 'x^2 + \\tan x', fn: x => (x * x) + Math.tan(x) },
  { expr: 'x^3 + \\tan x', fn: x => (x * x * x) + Math.tan(x) },
  { expr: '\\sqrt{x} + \\tan x', fn: x => Math.sqrt(x) + Math.tan(x) },
  { expr: 'e^x + \\tan x', fn: x => Math.exp(x) + Math.tan(x) },
  { expr: '\\log x + \\tan x', fn: x => Math.log(x) + Math.tan(x) },
  // quad+f
  { expr: 'x + x^2', fn: x => x + (x * x) },
  { expr: '2x^2', fn: x => (x * x) + (x * x) },
  { expr: 'x^2 + x^3', fn: x => (x * x) + (x * x * x) },
  { expr: 'x^2 + \\sqrt{x}', fn: x => (x * x) + Math.sqrt(x) },
  { expr: 'x^2 + e^x', fn: x => (x * x) + Math.exp(x) },
  { expr: 'x^2 + \\log x', fn: x => (x * x) + Math.log(x) },
  // cube+f
  { expr: 'x + x^3', fn: x => x + (x * x * x) },
  { expr: '2x^3', fn: x => (x * x * x) + (x * x * x) },
  { expr: 'x^3 + \\sqrt{x}', fn: x => (x * x * x) + Math.sqrt(x) },
  { expr: 'x^3 + e^x', fn: x => (x * x * x) + Math.exp(x) },
  { expr: 'x^3 + \\log x', fn: x => (x * x * x) + Math.log(x) },
  // sqrt+f
  { expr: 'x + \\sqrt{x}', fn: x => x + Math.sqrt(x) },
  { expr: '2\\sqrt{x}', fn: x => Math.sqrt(x) + Math.sqrt(x) },
  { expr: '\\sqrt{x} + e^x', fn: x => Math.sqrt(x) + Math.exp(x) },
  { expr: '\\sqrt{x} + \\log x', fn: x => Math.sqrt(x) + Math.log(x) },
  // exp+f
  { expr: 'x + e^x', fn: x => x + Math.exp(x) },
  { expr: '2e^x', fn: x => Math.exp(x) + Math.exp(x) },
  { expr: 'e^x + \\log x', fn: x => Math.exp(x) + Math.log(x) },
  // log+f
  { expr: 'x + \\log x', fn: x => x + Math.log(x) },
  { expr: '2\\log x', fn: x => Math.log(x) + Math.log(x) },
  { expr: 'x^3 + e^x', fn: x => (x * x * x) + Math.exp(x) },
  { expr: 'x^3 + \\log x', fn: x => (x * x * x) + Math.log(x) },
  // sqrt+f
  { expr: 'x + \\sqrt{x}', fn: x => x + Math.sqrt(x) },
  { expr: '2\\sqrt{x}', fn: x => Math.sqrt(x) + Math.sqrt(x) },
  { expr: '\\sqrt{x} + e^x', fn: x => Math.sqrt(x) + Math.exp(x) },
  { expr: '\\sqrt{x} + \\log x', fn: x => Math.sqrt(x) + Math.log(x) },
  // exp+f
  { expr: 'x + e^x', fn: x => x + Math.exp(x) },
  { expr: '2e^x', fn: x => Math.exp(x) + Math.exp(x) },
  { expr: 'e^x + \\log x', fn: x => Math.exp(x) + Math.log(x) },
  // log+f
  { expr: 'x + \\log x', fn: x => x + Math.log(x) },
  { expr: '2\\log x', fn: x => Math.log(x) + Math.log(x) },
];

export function formatLabel(baseExpr, c) {
  if (c === 0) return `y = ${baseExpr}`;
  const sign = c > 0 ? '+' : '-';
  return `y = ${baseExpr} ${sign} ${Math.abs(c)}`;
}

// keep latex as plain text; rendering will be done in MathView via KaTeX CDN dynamically

export function pickQuestion(level = 1) {
  const plainFromLatex = (latexExpr) => latexExpr.replace(/\\/g, '');

  function makeChoiceFromEntry(entry) {
    return {
      expr: entry.expr,
      baseExpr: entry.expr,
      label: `y = ${plainFromLatex(entry.expr)}`,
      latex: `y = ${entry.expr}`,
      fn: entry.fn,
      const: 0,
    };
  }

  function randomChoiceByLevel(lvl) {
    const pool = lvl <= 1 ? LEVEL1_FUNCTIONS : LEVEL2_FUNCTIONS;
    const entry = pool[Math.floor(Math.random() * pool.length)];
    return makeChoiceFromEntry(entry);
  }

  // pick correct choice according to level
  const correctChoice = randomChoiceByLevel(level);

  const choices = [correctChoice];
  const seen = new Set([correctChoice.expr]);
  while (choices.length < 4) {
    const ch = randomChoiceByLevel(level);
    if (seen.has(ch.expr)) continue;
    seen.add(ch.expr);
    choices.push(ch);
  }

  // shuffle
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }

  const correct = choices.find(ch => ch.expr === correctChoice.expr);
  return { correct, choices };
}

module.exports = { LEVEL1_FUNCTIONS, LEVEL2_FUNCTIONS };
