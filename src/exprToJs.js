const { create, all } = require('mathjs');

const math = create(all, {});

const SAFE_VARIABLES = new Set(['x']);

const SAFE_SYMBOL_MAP = {
  pi: 'Math.PI',
  PI: 'Math.PI',
  e: 'Math.E',
  E: 'Math.E'
};

const SAFE_FUNCTION_MAP = {
  sin: 'Math.sin',
  cos: 'Math.cos',
  tan: 'Math.tan',
  asin: 'Math.asin',
  acos: 'Math.acos',
  atan: 'Math.atan',
  sinh: 'Math.sinh',
  cosh: 'Math.cosh',
  tanh: 'Math.tanh',
  exp: 'Math.exp',
  log: 'Math.log',
  ln: 'Math.log',
  sqrt: 'Math.sqrt',
  abs: 'Math.abs',
  max: 'Math.max',
  min: 'Math.min'
};

const FUNCTION_NAMES = Object.keys(SAFE_FUNCTION_MAP).sort((a, b) => b.length - a.length);

const FORBIDDEN_IDENTIFIERS = new Set([
  'constructor',
  'prototype',
  '__proto__',
  'window',
  'global',
  'globalThis',
  'process',
  'Function',
  'eval'
]);

function ensureSafeIdentifier(name) {
  if (FORBIDDEN_IDENTIFIERS.has(name)) {
    throw new Error(`禁止された識別子です: ${name}`);
  }
}

function sanitizeLatex(latex) {
  return latex
    .replace(/\\left\s*/g, '')
    .replace(/\\right\s*/g, '')
    .replace(/\\lvert/g, '|')
    .replace(/\\rvert/g, '|')
    .replace(/\\vert/g, '|')
    .trim();
}

function convertLatexToAscii(latex) {
  let current = sanitizeLatex(latex)
    .replace(/\\cdot/g, '*')
    .replace(/\\times/g, '*')
    .replace(/\\pi/g, 'pi')
    .replace(/\\mathrm\{pi\}/g, 'pi')
    .replace(/\\mathrm\{e\}/g, 'e')
    .replace(/\\!/g, '')
    .replace(/\\,/g, '')
    .replace(/\\;/g, '')
    .replace(/\\:/g, '')
    .replace(/\\ /g, ' ');

  current = expandAbsoluteValues(current);
  current = expandFractions(current);
  current = expandSqrt(current);
  current = expandFunctions(current);
  current = wrapBareFunctionCalls(current);
  current = replaceBraces(current);
  return current;
}

function expandAbsoluteValues(str) {
  let result = '';
  let i = 0;
  while (i < str.length) {
    if (str[i] === '|') {
      const { content, nextIndex } = extractAbsoluteContent(str, i + 1);
      const inner = expandAbsoluteValues(content);
      result += `abs(${inner})`;
      i = nextIndex;
    } else {
      result += str[i];
      i += 1;
    }
  }
  return result;
}

function extractAbsoluteContent(str, start) {
  let content = '';
  let i = start;
  while (i < str.length) {
    if (str[i] === '|') {
      return { content, nextIndex: i + 1 };
    }
    content += str[i];
    i += 1;
  }
  throw new Error('絶対値 | の終端が見つかりません');
}

function replaceBraces(source) {
  return source.replace(/\{([^{}]*)\}/g, '($1)');
}

function expandFunctions(str) {
  return str
    .replace(/\\sin/g, 'sin')
    .replace(/\\cos/g, 'cos')
    .replace(/\\tan/g, 'tan')
    .replace(/\\asin/g, 'asin')
    .replace(/\\acos/g, 'acos')
    .replace(/\\atan/g, 'atan')
    .replace(/\\sinh/g, 'sinh')
    .replace(/\\cosh/g, 'cosh')
    .replace(/\\tanh/g, 'tanh')
    .replace(/\\exp/g, 'exp')
    .replace(/\\log/g, 'log')
    .replace(/\\ln/g, 'ln');
}

function wrapBareFunctionCalls(str) {
  let i = 0;
  let output = '';
  while (i < str.length) {
    const name = FUNCTION_NAMES.find((fn) => str.startsWith(fn, i));
    if (name) {
      output += name;
      let j = i + name.length;
      while (j < str.length && /\s/.test(str[j])) j += 1;
      if (j >= str.length) {
        throw new Error(`関数 ${name} の引数が見つかりません`);
      }
      if (str[j] === '(') {
        const { content, nextIndex } = extractParenthesized(str, j);
        output += `(${wrapBareFunctionCalls(content)})`;
        i = nextIndex;
      } else if (str[j] === '{') {
        const { content, indexAfter } = extractBraceContent(str, j);
        output += `(${wrapBareFunctionCalls(content)})`;
        i = indexAfter;
      } else {
        const { token, nextIndex } = readSimpleToken(str, j);
        if (!token) {
          throw new Error(`関数 ${name} の引数が解釈できません`);
        }
        output += `(${wrapBareFunctionCalls(token)})`;
        i = nextIndex;
      }
    } else {
      output += str[i];
      i += 1;
    }
  }
  return output;
}

function readSimpleToken(str, start) {
  let i = start;
  while (i < str.length && /\s/.test(str[i])) i += 1;
  if (i >= str.length) {
    return { token: '', nextIndex: i };
  }
  if (str[i] === '(') {
    const { content, nextIndex } = extractParenthesized(str, i);
    return { token: `(${content})`, nextIndex };
  }
  if (str[i] === '{') {
    const { content, indexAfter } = extractBraceContent(str, i);
    return { token: `(${content})`, nextIndex: indexAfter };
  }

  let end = i;
  while (end < str.length && !/[+\-*/^,\s]/.test(str[end])) {
    if (str[end] === '(') {
      const { content, nextIndex } = extractParenthesized(str, end);
      const prefix = str.slice(i, end);
      return { token: `${prefix}(${content})`, nextIndex };
    }
    end += 1;
  }

  let token = str.slice(i, end);
  if (end < str.length && str[end] === '^') {
    const exponentInfo = readSimpleToken(str, end + 1);
    token += `^${exponentInfo.token}`;
    end = exponentInfo.nextIndex;
  }

  return { token, nextIndex: end };
}

function expandSqrt(input) {
  let i = 0;
  let output = '';
  while (i < input.length) {
    if (input.startsWith('\\sqrt', i)) {
      i += 5;
      if (input[i] === '{') {
        const { content, indexAfter } = extractBraceContent(input, i);
        output += `sqrt(${expandSqrt(content)})`;
        i = indexAfter;
      } else if (input[i] === '(') {
        const { content, nextIndex } = extractParenthesized(input, i);
        output += `sqrt(${expandSqrt(content)})`;
        i = nextIndex;
      } else {
        throw new Error('sqrt の引数が判別できません');
      }
    } else {
      output += input[i];
      i += 1;
    }
  }
  return output;
}

function expandFractions(input) {
  let i = 0;
  let output = '';
  while (i < input.length) {
    if (input.startsWith('\\frac', i)) {
      i += 5;
      const { content: numerator, indexAfter: afterNum } = extractBraceContent(input, i);
      const { content: denominator, indexAfter: afterDen } = extractBraceContent(input, afterNum);
      const numAscii = expandFractions(numerator);
      const denAscii = expandFractions(denominator);
      output += `(${numAscii})/(${denAscii})`;
      i = afterDen;
    } else {
      output += input[i];
      i += 1;
    }
  }
  return output;
}

function extractBraceContent(str, start) {
  while (str[start] === ' ' || str[start] === '\n') start += 1;
  if (str[start] !== '{') {
    throw new Error('波括弧の開始が見つかりません');
  }
  let depth = 0;
  let content = '';
  for (let i = start; i < str.length; i += 1) {
    const ch = str[i];
    if (ch === '{') {
      if (depth > 0) content += ch;
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return { content, indexAfter: i + 1 };
      }
      content += ch;
    } else {
      content += ch;
    }
  }
  throw new Error('波括弧が閉じられていません');
}

function extractParenthesized(str, startIndex) {
  if (str[startIndex] !== '(') {
    throw new Error('括弧の開始が見つかりません');
  }
  let depth = 0;
  let content = '';
  for (let i = startIndex; i < str.length; i += 1) {
    const ch = str[i];
    if (ch === '(') {
      if (depth > 0) content += ch;
      depth += 1;
    } else if (ch === ')') {
      depth -= 1;
      if (depth === 0) {
        return { content, nextIndex: i + 1 };
      }
      content += ch;
    } else {
      content += ch;
    }
  }
  throw new Error('括弧が閉じられていません');
}

function insertImplicitMultiplication(expr) {
  return expr
    .replace(/(\d)([a-zA-Z])/g, '$1*$2')
    .replace(/([a-zA-Z])(\d)/g, '$1*$2')
    .replace(/([)x])(pi|e)/g, '$1*$2')
    .replace(/(pi|e)([x\d])/g, '$1*$2');
}

function nodeToJs(node) {
  switch (node.type) {
    case 'ConstantNode':
      if (node.value != null) {
        const asNumber = Number(node.value);
        if (!Number.isNaN(asNumber)) {
          return String(asNumber);
        }
      }
      if (node.valueType === 'string') {
        throw new Error('文字列はサポートされていません');
      }
      throw new Error(`未対応の定数型: ${node.valueType}`);
    case 'SymbolNode': {
      const name = node.name;
      ensureSafeIdentifier(name);
      if (SAFE_VARIABLES.has(name)) {
        return name;
      }
      if (SAFE_SYMBOL_MAP[name] != null) {
        return SAFE_SYMBOL_MAP[name];
      }
      throw new Error(`未対応のシンボルです: ${name}`);
    }
    case 'ParenthesisNode': {
      const inner = nodeToJs(node.content);
      if (['ConstantNode', 'SymbolNode'].includes(node.content.type)) {
        return inner;
      }
      return `(${inner})`;
    }
    case 'OperatorNode':
      return operatorNodeToJs(node);
    case 'FunctionNode':
    case 'FunctionAssignmentNode':
    case 'FunctionTermNode':
      return functionNodeToJs(node);
    default:
      throw new Error(`未対応のノード型です: ${node.type}`);
  }
}

function operatorNodeToJs(node) {
  if (node.fn === 'unaryMinus') {
    return `(-${nodeToJs(node.args[0])})`;
  }
  if (node.fn === 'unaryPlus') {
    return `(+${nodeToJs(node.args[0])})`;
  }

  const op = node.op;
  const args = node.args.map((child) => nodeToJs(child));

  switch (op) {
    case '+':
      return wrapInParens(args.join(' + '));
    case '-':
      if (args.length === 1) {
        return `(-${args[0]})`;
      }
      if (args.length === 2) {
        return wrapInParens(`${args[0]} - ${args[1]}`);
      }
      return wrapInParens(args.slice(1).reduce((acc, current) => `${acc} - ${current}`, args[0]));
    case '*':
      return wrapInParens(args.join(' * '));
    case '/':
      if (args.length !== 2) {
        throw new Error('除算は2項のみをサポートしています');
      }
      return wrapInParens(`${args[0]} / ${args[1]}`);
    case '^':
      if (args.length !== 2) {
        throw new Error('累乗は2項のみをサポートしています');
      }
      return `Math.pow(${args[0]}, ${args[1]})`;
    default:
      throw new Error(`未対応の演算子です: ${op}`);
  }
}

function wrapInParens(expr) {
  return `(${expr})`;
}

function functionNodeToJs(node) {
  const fnName = node.name || (node.fn && node.fn.name);
  ensureSafeIdentifier(fnName);
  const target = SAFE_FUNCTION_MAP[fnName];
  if (!target) {
    throw new Error(`未対応の関数です: ${fnName}`);
  }
  if (!Array.isArray(node.args) || node.args.length === 0) {
    throw new Error('関数に引数が指定されていません');
  }
  const argsJs = node.args.map((child) => nodeToJs(child)).join(', ');
  return `${target}(${argsJs})`;
}

function latexToJs(latex) {
  if (typeof latex !== 'string') {
    return { ok: false, error: '式は文字列である必要があります' };
  }
  const sanitized = sanitizeLatex(latex);
  if (!sanitized) {
    return { ok: false, error: '空の式は変換できません' };
  }
  try {
    const ascii = insertImplicitMultiplication(convertLatexToAscii(sanitized));
    const root = math.parse(ascii);
    const jsExpr = nodeToJs(root);
    return { ok: true, jsExpr };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  }
}

module.exports = {
  latexToJs,
  _internal: {
    nodeToJs,
    sanitizeLatex,
    ensureSafeIdentifier,
    convertLatexToAscii,
    insertImplicitMultiplication
  }
};
