/* eslint no-template-curly-in-string: "off" */

import { hasOwnProperty } from '@danielsimonjr/mathts-core/internal';
import type { MathNode } from '../Node.js';

export const latexSymbols = {
  // GREEK LETTERS
  Alpha: 'A',
  alpha: '\\alpha',
  Beta: 'B',
  beta: '\\beta',
  Gamma: '\\Gamma',
  gamma: '\\gamma',
  Delta: '\\Delta',
  delta: '\\delta',
  Epsilon: 'E',
  epsilon: '\\epsilon',
  varepsilon: '\\varepsilon',
  Zeta: 'Z',
  zeta: '\\zeta',
  Eta: 'H',
  eta: '\\eta',
  Theta: '\\Theta',
  theta: '\\theta',
  vartheta: '\\vartheta',
  Iota: 'I',
  iota: '\\iota',
  Kappa: 'K',
  kappa: '\\kappa',
  varkappa: '\\varkappa',
  Lambda: '\\Lambda',
  lambda: '\\lambda',
  Mu: 'M',
  mu: '\\mu',
  Nu: 'N',
  nu: '\\nu',
  Xi: '\\Xi',
  xi: '\\xi',
  Omicron: 'O',
  omicron: 'o',
  Pi: '\\Pi',
  pi: '\\pi',
  varpi: '\\varpi',
  Rho: 'P',
  rho: '\\rho',
  varrho: '\\varrho',
  Sigma: '\\Sigma',
  sigma: '\\sigma',
  varsigma: '\\varsigma',
  Tau: 'T',
  tau: '\\tau',
  Upsilon: '\\Upsilon',
  upsilon: '\\upsilon',
  Phi: '\\Phi',
  phi: '\\phi',
  varphi: '\\varphi',
  Chi: 'X',
  chi: '\\chi',
  Psi: '\\Psi',
  psi: '\\psi',
  Omega: '\\Omega',
  omega: '\\omega',
  // logic
  true: '\\mathrm{True}',
  false: '\\mathrm{False}',
  // other
  i: 'i', // TODO use \i ??
  inf: '\\infty',
  Inf: '\\infty',
  infinity: '\\infty',
  Infinity: '\\infty',
  oo: '\\infty',
  lim: '\\lim',
  undefined: '\\mathbf{?}',
};

export const latexOperators = {
  transpose: '^\\top',
  ctranspose: '^H',
  factorial: '!',
  pow: '^',
  dotPow: '.^\\wedge', // TODO find ideal solution
  unaryPlus: '+',
  unaryMinus: '-',
  bitNot: '\\~', // TODO find ideal solution
  not: '\\neg',
  multiply: '\\cdot',
  divide: '\\frac', // TODO how to handle that properly?
  dotMultiply: '.\\cdot', // TODO find ideal solution
  dotDivide: '.:', // TODO find ideal solution
  mod: '\\mod',
  add: '+',
  subtract: '-',
  to: '\\rightarrow',
  leftShift: '<<',
  rightArithShift: '>>',
  rightLogShift: '>>>',
  equal: '=',
  unequal: '\\neq',
  smaller: '<',
  larger: '>',
  smallerEq: '\\leq',
  largerEq: '\\geq',
  bitAnd: '\\&',
  bitXor: '\\underline{|}',
  bitOr: '|',
  and: '\\wedge',
  xor: '\\veebar',
  or: '\\vee',
};

const parenthesizedArgument = '\\left(${args[0]}\\right)';

function unaryTemplate(command: string) {
  return { 1: command + parenthesizedArgument };
}

function binaryTemplate(operator: keyof typeof latexOperators) {
  return { 2: '\\left(${args[0]}' + latexOperators[operator] + '${args[1]}\\right)' };
}

export const latexFunctions = {
  // arithmetic
  abs: { 1: '\\left|${args[0]}\\right|' },
  add: binaryTemplate('add'),
  cbrt: { 1: '\\sqrt[3]{${args[0]}}' },
  ceil: { 1: '\\left\\lceil${args[0]}\\right\\rceil' },
  cube: { 1: '\\left(${args[0]}\\right)^3' },
  divide: { 2: '\\frac{${args[0]}}{${args[1]}}' },
  dotDivide: binaryTemplate('dotDivide'),
  dotMultiply: binaryTemplate('dotMultiply'),
  dotPow: binaryTemplate('dotPow'),
  exp: unaryTemplate('\\exp'),
  expm1: `\\left(e${latexOperators.pow}{\${args[0]}}-1\\right)`,
  fix: unaryTemplate('\\mathrm{${name}}'),
  floor: { 1: '\\left\\lfloor${args[0]}\\right\\rfloor' },
  fraction: { 2: '\\frac{${args[0]}}{${args[1]}}' },
  gcd: '\\gcd\\left(${args}\\right)',
  hypot: '\\hypot\\left(${args}\\right)',
  log: {
    1: '\\ln\\left(${args[0]}\\right)',
    2: '\\log_{${args[1]}}\\left(${args[0]}\\right)',
  },
  log10: unaryTemplate('\\log_{10}'),
  log1p: {
    1: '\\ln\\left(${args[0]}+1\\right)',
    2: '\\log_{${args[1]}}\\left(${args[0]}+1\\right)',
  },
  log2: '\\log_{2}\\left(${args[0]}\\right)',
  mod: binaryTemplate('mod'),
  multiply: binaryTemplate('multiply'),
  norm: {
    1: '\\left\\|${args[0]}\\right\\|',
    2: undefined as string | undefined, // use default template
  },
  nthRoot: { 2: '\\sqrt[${args[1]}]{${args[0]}}' },
  nthRoots: { 2: '\\{y : y^${args[1]} = {${args[0]}}\\}' },
  pow: { 2: `\\left(\${args[0]}\\right)${latexOperators.pow}{\${args[1]}}` },
  round: {
    1: '\\left\\lfloor${args[0]}\\right\\rceil',
    2: undefined as string | undefined, // use default template
  },
  sign: unaryTemplate('\\mathrm{${name}}'),
  sqrt: { 1: '\\sqrt{${args[0]}}' },
  square: { 1: '\\left(${args[0]}\\right)^2' },
  subtract: binaryTemplate('subtract'),
  unaryMinus: { 1: `${latexOperators.unaryMinus}\\left(\${args[0]}\\right)` },
  unaryPlus: { 1: `${latexOperators.unaryPlus}\\left(\${args[0]}\\right)` },

  // bitwise
  bitAnd: binaryTemplate('bitAnd'),
  bitNot: { 1: latexOperators.bitNot + parenthesizedArgument },
  bitOr: binaryTemplate('bitOr'),
  bitXor: binaryTemplate('bitXor'),
  leftShift: binaryTemplate('leftShift'),
  rightArithShift: binaryTemplate('rightArithShift'),
  rightLogShift: binaryTemplate('rightLogShift'),

  // combinatorics
  bellNumbers: { 1: '\\mathrm{B}_{${args[0]}}' },
  catalan: { 1: '\\mathrm{C}_{${args[0]}}' },
  stirlingS2: { 2: '\\mathrm{S}\\left(${args}\\right)' },

  // complex
  arg: unaryTemplate('\\arg'),
  conj: { 1: '\\left(${args[0]}\\right)^*' },
  im: { 1: '\\Im\\left\\lbrace${args[0]}\\right\\rbrace' },
  re: { 1: '\\Re\\left\\lbrace${args[0]}\\right\\rbrace' },

  // logical
  and: binaryTemplate('and'),
  not: { 1: latexOperators.not + parenthesizedArgument },
  or: binaryTemplate('or'),
  xor: binaryTemplate('xor'),

  // matrix
  cross: { 2: '\\left(${args[0]}\\right)\\times\\left(${args[1]}\\right)' },
  ctranspose: { 1: `\\left(\${args[0]}\\right)${latexOperators.ctranspose}` },
  det: unaryTemplate('\\det'),
  dot: { 2: '\\left(${args[0]}\\cdot${args[1]}\\right)' },
  expm: unaryTemplate('\\exp'),
  inv: { 1: '\\left(${args[0]}\\right)^{-1}' },
  pinv: { 1: '\\left(${args[0]}\\right)^{+}' },
  sqrtm: { 1: `{\${args[0]}}${latexOperators.pow}{\\frac{1}{2}}` },
  trace: unaryTemplate('\\mathrm{tr}'),
  transpose: { 1: `\\left(\${args[0]}\\right)${latexOperators.transpose}` },

  // probability
  combinations: { 2: '\\binom{${args[0]}}{${args[1]}}' },
  combinationsWithRep: {
    2: '\\left(\\!\\!{\\binom{${args[0]}}{${args[1]}}}\\!\\!\\right)',
  },
  factorial: { 1: `\\left(\${args[0]}\\right)${latexOperators.factorial}` },
  gamma: unaryTemplate('\\Gamma'),
  lgamma: unaryTemplate('\\ln\\Gamma'),

  // relational
  equal: binaryTemplate('equal'),
  larger: binaryTemplate('larger'),
  largerEq: binaryTemplate('largerEq'),
  smaller: binaryTemplate('smaller'),
  smallerEq: binaryTemplate('smallerEq'),
  unequal: binaryTemplate('unequal'),

  // special
  erf: unaryTemplate('erf'),

  // statistics
  max: '\\max\\left(${args}\\right)',
  min: '\\min\\left(${args}\\right)',
  variance: '\\mathrm{Var}\\left(${args}\\right)',

  // trigonometry
  acos: unaryTemplate('\\cos^{-1}'),
  acosh: unaryTemplate('\\cosh^{-1}'),
  acot: unaryTemplate('\\cot^{-1}'),
  acoth: unaryTemplate('\\coth^{-1}'),
  acsc: unaryTemplate('\\csc^{-1}'),
  acsch: unaryTemplate('\\mathrm{csch}^{-1}'),
  asec: unaryTemplate('\\sec^{-1}'),
  asech: unaryTemplate('\\mathrm{sech}^{-1}'),
  asin: unaryTemplate('\\sin^{-1}'),
  asinh: unaryTemplate('\\sinh^{-1}'),
  atan: unaryTemplate('\\tan^{-1}'),
  atan2: { 2: '\\mathrm{atan2}\\left(${args}\\right)' },
  atanh: unaryTemplate('\\tanh^{-1}'),
  cos: unaryTemplate('\\cos'),
  cosh: unaryTemplate('\\cosh'),
  cot: unaryTemplate('\\cot'),
  coth: unaryTemplate('\\coth'),
  csc: unaryTemplate('\\csc'),
  csch: unaryTemplate('\\mathrm{csch}'),
  sec: unaryTemplate('\\sec'),
  sech: unaryTemplate('\\mathrm{sech}'),
  sin: unaryTemplate('\\sin'),
  sinh: unaryTemplate('\\sinh'),
  tan: unaryTemplate('\\tan'),
  tanh: unaryTemplate('\\tanh'),

  // unit
  to: binaryTemplate('to'),

  // utils
  numeric: function (node: MathNode, _options?: unknown) {
    // Not sure if this is strictly right but should work correctly for the vast majority of use cases.
    if (!('args' in node) || !Array.isArray(node.args))
      throw new TypeError('Expected node arguments');
    const first: unknown = node.args[0];
    if (
      !first ||
      typeof first !== 'object' ||
      !('toTex' in first) ||
      typeof first.toTex !== 'function'
    )
      throw new TypeError('Expected a TeX argument');
    return first.toTex();
  },

  // type
  number: {
    0: '0',
    1: parenthesizedArgument,
    2: '\\left(\\left(${args[0]}\\right)${args[1]}\\right)',
  },
  string: {
    0: '\\mathtt{""}',
    1: '\\mathrm{string}\\left(${args[0]}\\right)',
  },
  bignumber: {
    0: '0',
    1: parenthesizedArgument,
  },
  bigint: {
    0: '0',
    1: parenthesizedArgument,
  },
  complex: {
    0: '0',
    1: parenthesizedArgument,
    2: `\\left(\\left(\${args[0]}\\right)+${latexSymbols.i}\\cdot\\left(\${args[1]}\\right)\\right)`,
  },
  matrix: {
    0: '\\begin{bmatrix}\\end{bmatrix}',
    1: parenthesizedArgument,
    2: parenthesizedArgument,
  },
  sparse: {
    0: '\\begin{bsparse}\\end{bsparse}',
    1: parenthesizedArgument,
  },
  unit: {
    1: parenthesizedArgument,
    2: '\\left(\\left(${args[0]}\\right)${args[1]}\\right)',
  },
};

export const defaultTemplate = '\\mathrm{${name}}\\left(${args}\\right)';

const latexUnits = {
  deg: '^\\circ',
};

const LATEX_CHAR_ESCAPES: Readonly<Record<string, string>> = {
  '{': '\\{',
  '}': '\\}',
  '\\': '\\textbackslash{}',
  '#': '\\#',
  $: '\\$',
  '%': '\\%',
  '&': '\\&',
  '^': '\\textasciicircum{}',
  _: '\\_',
  '~': '\\textasciitilde{}',
  '\u2013': '\\--',
  '\u2014': '\\---',
  ' ': '~',
  '\t': '\\qquad{}',
  '\n': '\\newline{}',
};

/**
 * Escape the LaTeX special characters in a string while preserving formatting
 * (en/em dashes, spaces, tabs, and newlines).
 * @param string - The text to escape.
 */
export function escapeLatex(string: string): string {
  const input = String(string);
  let result = '';
  let lastIndex = 0;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === '\r' && input[i + 1] === '\n') {
      result += input.slice(lastIndex, i) + '\\newline{}';
      i++;
      lastIndex = i + 1;
      continue;
    }
    if (hasOwnProperty(LATEX_CHAR_ESCAPES, ch)) {
      result += input.slice(lastIndex, i) + LATEX_CHAR_ESCAPES[ch];
      lastIndex = i + 1;
    }
  }

  return lastIndex === 0 ? input : result + input.slice(lastIndex);
}

// @param {string} name
// @param {boolean} isUnit
/**
 * Convert a name to its LaTeX form.
 * If `isUnit` is truthy, a known unit (only `deg`) gets its symbol, and other names get `\mathrm{...}`.
 * If not, a known symbol name gets its LaTeX symbol, and other names are escaped.
 * @param name - The symbol or unit name.
 * @param isUnit - Optional. Set to a truthy value for a unit name. Default is `false`.
 */
export function toSymbol(name: string, isUnit?: unknown) {
  isUnit = typeof isUnit === 'undefined' ? false : isUnit;
  if (isUnit) {
    if (hasOwnProperty(latexUnits, name)) {
      return (latexUnits as Record<string, string>)[name];
    }

    return '\\mathrm{' + escapeLatex(name) + '}';
  }

  if (hasOwnProperty(latexSymbols, name)) {
    return (latexSymbols as Record<string, string>)[name];
  }

  return escapeLatex(name);
}
