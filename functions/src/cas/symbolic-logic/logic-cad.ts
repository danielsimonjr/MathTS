/**
 * Symbolic Boolean algebra, Cylindrical Algebraic Decomposition (CAD),
 * quantifier elimination (`Exists`, `ForAll`), and assumption-aware
 * theorem proving (`isAlways`).
 *
 * Implements Issue #1624 rows 40 (`CylindricalDecomposition`), 46 (`Exists`),
 * 52 (`ForAll`), 66 (`isAlways`), and 79 (`LogicalExpand`).
 *
 * @packageDocumentation
 */

import { isSymValue, type SymValue } from '../../shared/sym-brand.js';
import { evaluate } from '../../support/evaluate.js';
import { symbolicEqual } from '../../factories/index.js';
import { variables } from '../../typed/algebra.js';
import { realRoots } from '../../typed/polynomial/real-roots.js';
import { getAssumptionBounds, hasAssumption } from '../symbolic-core/assumptions.js';
import { casDerivative, casSimplify } from '../symbolic-core/batch.js';
import {
  formatMPoly,
  gcdBig,
  type MPoly,
  tryParseExactMPoly,
} from '../symbolic-polynomial/exact-mpoly.js';
import {
  Discriminant,
  extractSymbolicPolynomial,
  Resultant,
} from '../symbolic-polynomial/poly-extract.js';
import { symScalarSimplify } from '../symbolic-matrix/symbolic-matrix.js';
import { type DomainName, inDomain, Integers, type SymbolicDomain } from './domains.js';

// =============================================================================
// Shared Boolean / Relational Formula AST & Parser
// =============================================================================

type RelOp = '==' | '!=' | '<' | '<=' | '>' | '>=';

type BoolNode =
  | { kind: 'const'; value: boolean }
  | { kind: 'atom'; text: string }
  | { kind: 'rel'; lhs: string; op: RelOp; rhs: string }
  | { kind: 'not'; child: BoolNode }
  | { kind: 'and'; left: BoolNode; right: BoolNode }
  | { kind: 'or'; left: BoolNode; right: BoolNode }
  | { kind: 'xor'; left: BoolNode; right: BoolNode }
  | { kind: 'implies'; left: BoolNode; right: BoolNode }
  | { kind: 'iff'; left: BoolNode; right: BoolNode };

interface BoolToken {
  kind: 'lparen' | 'rparen' | 'not' | 'and' | 'or' | 'xor' | 'implies' | 'iff' | 'atom';
  value: string;
}

const KNOWN_CONST_SYMBOLS = new Set([
  'pi',
  'PI',
  'e',
  'E',
  'i',
  'I',
  'true',
  'false',
  'True',
  'False',
  'Infinity',
  'Inf',
  'NaN',
]);

/**
 * Find the matching closing parenthesis index starting from an opening `(` at `start`.
 */
function findMatchingParen(s: string, start: number): number {
  let depth = 0;
  for (let i = start; i < s.length; i++) {
    if (s[i] === '(') depth++;
    else if (s[i] === ')') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/**
 * Determine whether a parenthesized group `( ... )` contains top-level boolean
 * connectives or relations (so it should be parsed as a boolean sub-formula)
 * vs. pure arithmetic (so it belongs to an atomic expression like `(x + 1)^2 > 0`).
 */
function parenIsBooleanGroup(inner: string): boolean {
  let depth = 0;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (depth === 0) {
      const rest = inner.slice(i);
      if (
        rest.startsWith('&&') ||
        rest.startsWith('||') ||
        rest.startsWith('<=>') ||
        rest.startsWith('=>') ||
        rest.startsWith('->') ||
        rest.startsWith('==') ||
        rest.startsWith('!=') ||
        rest.startsWith('~=') ||
        rest.startsWith('<=') ||
        rest.startsWith('>=') ||
        ch === '<' ||
        ch === '>' ||
        ch === '=' ||
        ch === '!' ||
        ch === '~' ||
        ch === '&' ||
        ch === '|' ||
        ch === '∧' ||
        ch === '∨' ||
        ch === '¬'
      ) {
        return true;
      }
      if (/^(and|or|not|xor|iff|implies)\b/i.test(rest)) {
        const prev = i > 0 ? inner[i - 1] : ' ';
        if (!/[A-Za-z0-9_]/.test(prev)) return true;
      }
    }
  }
  // Single boolean variable inside parens, e.g. !(p)
  const trimmed = inner.trim();
  if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(trimmed)) return true;
  return false;
}

function tokenizeBooleanFormula(input: string): BoolToken[] {
  const s = input.trim();
  const tokens: BoolToken[] = [];
  let i = 0;
  const n = s.length;

  const isBoundaryBefore = (idx: number): boolean => idx === 0 || !/[A-Za-z0-9_]/.test(s[idx - 1]);

  while (i < n) {
    if (/\s/.test(s[i])) {
      i++;
      continue;
    }
    const rest = s.slice(i);
    if (rest.startsWith('<=>')) {
      tokens.push({ kind: 'iff', value: '<=>' });
      i += 3;
      continue;
    }
    if (rest.startsWith('=>') || rest.startsWith('->')) {
      tokens.push({ kind: 'implies', value: '=>' });
      i += 2;
      continue;
    }
    if (rest.startsWith('&&')) {
      tokens.push({ kind: 'and', value: '&&' });
      i += 2;
      continue;
    }
    if (rest.startsWith('||')) {
      tokens.push({ kind: 'or', value: '||' });
      i += 2;
      continue;
    }
    if (s[i] === '&' || s[i] === '∧') {
      tokens.push({ kind: 'and', value: '&&' });
      i++;
      continue;
    }
    if (s[i] === '|' || s[i] === '∨') {
      tokens.push({ kind: 'or', value: '||' });
      i++;
      continue;
    }
    if (s[i] === '⊻') {
      tokens.push({ kind: 'xor', value: 'xor' });
      i++;
      continue;
    }
    if (s[i] === '¬' || ((s[i] === '!' || s[i] === '~') && s[i + 1] !== '=')) {
      tokens.push({ kind: 'not', value: '!' });
      i++;
      continue;
    }
    if (isBoundaryBefore(i)) {
      const kw = rest.match(/^(and|or|not|xor|iff|implies)\b/i);
      if (kw) {
        const lower = kw[1].toLowerCase();
        if (lower === 'and') tokens.push({ kind: 'and', value: '&&' });
        else if (lower === 'or') tokens.push({ kind: 'or', value: '||' });
        else if (lower === 'not') tokens.push({ kind: 'not', value: '!' });
        else if (lower === 'xor') tokens.push({ kind: 'xor', value: 'xor' });
        else if (lower === 'iff') tokens.push({ kind: 'iff', value: '<=>' });
        else tokens.push({ kind: 'implies', value: '=>' });
        i += kw[1].length;
        continue;
      }
    }
    if (s[i] === '(') {
      const close = findMatchingParen(s, i);
      if (close < 0) throw new SyntaxError('Unmatched opening parenthesis in logical formula');
      const inner = s.slice(i + 1, close);
      // Only treat as a boolean grouping paren if it isn't followed by an arithmetic operator or relation
      const after = s.slice(close + 1).trimStart();
      const continuesArithmetic =
        /^[+\-*/^]/.test(after) || /^(==|!=|~=|<=|>=|<|>|=)(?![=>])/.test(after);
      if (!continuesArithmetic && parenIsBooleanGroup(inner)) {
        tokens.push({ kind: 'lparen', value: '(' });
        i++;
        continue;
      }
    }
    if (s[i] === ')') {
      tokens.push({ kind: 'rparen', value: ')' });
      i++;
      continue;
    }

    // Consume an atomic expression (possibly a chained inequality like `0 < x <= 5` or `x^2 + y^2 <= 1`)
    const start = i;
    let depth = 0;
    while (i < n) {
      const ch = s[i];
      if (ch === '(') {
        depth++;
        i++;
        continue;
      }
      if (ch === ')') {
        if (depth === 0) break;
        depth--;
        i++;
        continue;
      }
      if (depth === 0) {
        const r = s.slice(i);
        if (
          r.startsWith('<=>') ||
          r.startsWith('=>') ||
          r.startsWith('->') ||
          r.startsWith('&&') ||
          r.startsWith('||') ||
          ch === '&' ||
          ch === '|' ||
          ch === '∧' ||
          ch === '∨' ||
          ch === '⊻' ||
          ch === '¬'
        ) {
          break;
        }
        if ((ch === '!' || ch === '~') && s[i + 1] !== '=') {
          break;
        }
        if (isBoundaryBefore(i) && /^(and|or|not|xor|iff|implies)\b/i.test(r)) {
          break;
        }
      }
      i++;
    }
    const atomText = s.slice(start, i).trim();
    if (atomText === '') {
      throw new SyntaxError(`Unexpected token near '${s.slice(start, start + 10)}'`);
    }
    tokens.push({ kind: 'atom', value: atomText });
  }
  return tokens;
}

/**
 * Parse an atomic string into a boolean constant, single relation, chained
 * relation conjunction (e.g. `-1 < x < 1` -> `(-1 < x) && (x < 1)`), or plain atom.
 */
function parseAtomText(text: string): BoolNode {
  const s = text.trim();
  if (s === 'true' || s === 'True') return { kind: 'const', value: true };
  if (s === 'false' || s === 'False') return { kind: 'const', value: false };

  // Scan top-level relational operators (handling chained comparisons like a < x <= b)
  const parts: string[] = [];
  const ops: RelOp[] = [];
  let depth = 0;
  let segStart = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (depth === 0) {
      let op: RelOp | null = null;
      let len = 0;
      if (s.startsWith('==', i)) {
        op = '==';
        len = 2;
      } else if (s.startsWith('!=', i) || s.startsWith('~=', i)) {
        op = '!=';
        len = 2;
      } else if (s.startsWith('<=', i)) {
        op = '<=';
        len = 2;
      } else if (s.startsWith('>=', i)) {
        op = '>=';
        len = 2;
      } else if (ch === '<') {
        op = '<';
        len = 1;
      } else if (ch === '>') {
        op = '>';
        len = 1;
      } else if (ch === '=') {
        op = '==';
        len = 1;
      }
      if (op) {
        parts.push(s.slice(segStart, i).trim());
        ops.push(op);
        i += len - 1;
        segStart = i + 1;
      }
    }
  }
  if (ops.length === 0) {
    return { kind: 'atom', text: s };
  }
  parts.push(s.slice(segStart).trim());
  if (parts.some((p) => p === '')) {
    throw new SyntaxError(`Invalid relational expression '${s}'`);
  }
  let node: BoolNode = { kind: 'rel', lhs: parts[0], op: ops[0], rhs: parts[1] };
  for (let k = 1; k < ops.length; k++) {
    const next: BoolNode = { kind: 'rel', lhs: parts[k], op: ops[k], rhs: parts[k + 1] };
    node = { kind: 'and', left: node, right: next };
  }
  return node;
}

function parseBooleanFormula(input: string): BoolNode {
  if (typeof input !== 'string' || input.trim() === '') {
    throw new TypeError('Logical formula must be a non-empty string');
  }
  const tokens = tokenizeBooleanFormula(input);
  let pos = 0;

  function parseIff(): BoolNode {
    let left = parseImplies();
    while (pos < tokens.length && tokens[pos].kind === 'iff') {
      pos++;
      left = { kind: 'iff', left, right: parseImplies() };
    }
    return left;
  }

  function parseImplies(): BoolNode {
    const left = parseOr();
    if (pos < tokens.length && tokens[pos].kind === 'implies') {
      pos++;
      // Right-associative: a => b => c === a => (b => c)
      return { kind: 'implies', left, right: parseImplies() };
    }
    return left;
  }

  function parseOr(): BoolNode {
    let left = parseXor();
    while (pos < tokens.length && tokens[pos].kind === 'or') {
      pos++;
      left = { kind: 'or', left, right: parseXor() };
    }
    return left;
  }

  function parseXor(): BoolNode {
    let left = parseAnd();
    while (pos < tokens.length && tokens[pos].kind === 'xor') {
      pos++;
      left = { kind: 'xor', left, right: parseAnd() };
    }
    return left;
  }

  function parseAnd(): BoolNode {
    let left = parseUnary();
    while (pos < tokens.length && tokens[pos].kind === 'and') {
      pos++;
      left = { kind: 'and', left, right: parseUnary() };
    }
    return left;
  }

  function parseUnary(): BoolNode {
    if (pos < tokens.length && tokens[pos].kind === 'not') {
      pos++;
      return { kind: 'not', child: parseUnary() };
    }
    if (pos < tokens.length && tokens[pos].kind === 'lparen') {
      pos++;
      const inner = parseIff();
      if (pos >= tokens.length || tokens[pos].kind !== 'rparen') {
        throw new SyntaxError('Expected closing parenthesis in logical formula');
      }
      pos++;
      return inner;
    }
    if (pos < tokens.length && tokens[pos].kind === 'atom') {
      const tok = tokens[pos++];
      return parseAtomText(tok.value);
    }
    throw new SyntaxError('Unexpected end of logical formula');
  }

  const root = parseIff();
  if (pos !== tokens.length) {
    throw new SyntaxError(`Unexpected trailing token '${tokens[pos].value}' in logical formula`);
  }
  return root;
}

function negateRelOp(op: RelOp): RelOp {
  switch (op) {
    case '==':
      return '!=';
    case '!=':
      return '==';
    case '<':
      return '>=';
    case '<=':
      return '>';
    case '>':
      return '<=';
    case '>=':
      return '<';
  }
}

// =============================================================================
// LogicalExpand (Row 79)
// =============================================================================

interface Literal {
  atom: string;
  negated: boolean;
}

/** Eliminate `implies`, `iff`, `xor` and push negations to leaves (NNF). */
function toNnf(node: BoolNode): BoolNode {
  switch (node.kind) {
    case 'const':
    case 'atom':
    case 'rel':
      return node;
    case 'implies':
      return toNnf({ kind: 'or', left: { kind: 'not', child: node.left }, right: node.right });
    case 'iff':
      return toNnf({
        kind: 'or',
        left: { kind: 'and', left: node.left, right: node.right },
        right: {
          kind: 'and',
          left: { kind: 'not', child: node.left },
          right: { kind: 'not', child: node.right },
        },
      });
    case 'xor':
      return toNnf({
        kind: 'or',
        left: { kind: 'and', left: node.left, right: { kind: 'not', child: node.right } },
        right: { kind: 'and', left: { kind: 'not', child: node.left }, right: node.right },
      });
    case 'and':
      return { kind: 'and', left: toNnf(node.left), right: toNnf(node.right) };
    case 'or':
      return { kind: 'or', left: toNnf(node.left), right: toNnf(node.right) };
    case 'not': {
      const c = node.child;
      if (c.kind === 'const') return { kind: 'const', value: !c.value };
      if (c.kind === 'not') return toNnf(c.child);
      if (c.kind === 'rel') {
        return { kind: 'rel', lhs: c.lhs, op: negateRelOp(c.op), rhs: c.rhs };
      }
      if (c.kind === 'and') {
        return {
          kind: 'or',
          left: toNnf({ kind: 'not', child: c.left }),
          right: toNnf({ kind: 'not', child: c.right }),
        };
      }
      if (c.kind === 'or') {
        return {
          kind: 'and',
          left: toNnf({ kind: 'not', child: c.left }),
          right: toNnf({ kind: 'not', child: c.right }),
        };
      }
      if (c.kind === 'implies' || c.kind === 'iff' || c.kind === 'xor') {
        return toNnf({ kind: 'not', child: toNnf(c) });
      }
      return { kind: 'not', child: c };
    }
  }
}

/** Convert NNF AST to DNF: array of conjunction clauses (empty array = false, [[]] = true). */
function nnfToDnf(node: BoolNode): Literal[][] {
  if (node.kind === 'const') return node.value ? [[]] : [];
  if (node.kind === 'atom') return [[{ atom: node.text, negated: false }]];
  if (node.kind === 'rel') {
    return [[{ atom: `${node.lhs} ${node.op} ${node.rhs}`, negated: false }]];
  }
  if (node.kind === 'not' && node.child.kind === 'atom') {
    return [[{ atom: node.child.text, negated: true }]];
  }
  if (node.kind === 'or') {
    return simplifyDnf([...nnfToDnf(node.left), ...nnfToDnf(node.right)]);
  }
  if (node.kind === 'and') {
    const left = nnfToDnf(node.left);
    const right = nnfToDnf(node.right);
    const out: Literal[][] = [];
    for (const cl of left) {
      for (const cr of right) {
        const merged = mergeClause(cl, cr);
        if (merged !== null) out.push(merged);
      }
    }
    return simplifyDnf(out);
  }
  return [];
}

function litKey(lit: Literal): string {
  return `${lit.negated ? '!' : ''}${lit.atom}`;
}

function mergeClause(a: readonly Literal[], b: readonly Literal[]): Literal[] | null {
  const byAtom = new Map<string, boolean>();
  for (const lit of [...a, ...b]) {
    const prev = byAtom.get(lit.atom);
    if (prev !== undefined && prev !== lit.negated) {
      // Contradiction: p && !p
      return null;
    }
    byAtom.set(lit.atom, lit.negated);
  }
  return [...byAtom.entries()]
    .sort((x, y) => x[0].localeCompare(y[0]))
    .map(([atom, negated]) => ({ atom, negated }));
}

function clauseSubsumes(smaller: readonly Literal[], larger: readonly Literal[]): boolean {
  if (smaller.length > larger.length) return false;
  const set = new Set(larger.map(litKey));
  return smaller.every((l) => set.has(litKey(l)));
}

function simplifyDnf(clauses: Literal[][]): Literal[][] {
  // Normalize each clause
  const cleaned: Literal[][] = [];
  for (const c of clauses) {
    const m = mergeClause(c, []);
    if (m === null) continue;
    if (m.length === 0) return [[]]; // tautology
    cleaned.push(m);
  }
  // Check pairwise complementary single-literal cancellation: (p && A) || (!p && A) -> A
  let current = cleaned;
  let changed = true;
  while (changed) {
    changed = false;
    // Remove duplicates & subsumed clauses
    const dedup: Literal[][] = [];
    current.sort((a, b) => a.length - b.length);
    for (const c of current) {
      if (!dedup.some((existing) => clauseSubsumes(existing, c))) {
        dedup.push(c);
      }
    }
    current = dedup;
    // Consensus / resolution on pairs differing in exactly 1 literal
    outer: for (let i = 0; i < current.length; i++) {
      for (let j = i + 1; j < current.length; j++) {
        if (current[i].length !== current[j].length) continue;
        let diffAtom: string | null = null;
        let exactMatch = true;
        for (let k = 0; k < current[i].length; k++) {
          const li = current[i][k];
          const lj = current[j][k];
          if (li.atom !== lj.atom) {
            exactMatch = false;
            break;
          }
          if (li.negated !== lj.negated) {
            if (diffAtom !== null) {
              exactMatch = false;
              break;
            }
            diffAtom = li.atom;
          }
        }
        if (exactMatch && diffAtom !== null) {
          const reduced = current[i].filter((l) => l.atom !== diffAtom);
          if (reduced.length === 0) return [[]];
          current = [...current.filter((_, idx) => idx !== i && idx !== j), reduced];
          changed = true;
          break outer;
        }
      }
    }
  }
  return current;
}

function formatDnf(clauses: readonly Literal[][]): string {
  if (clauses.length === 0) return 'false';
  if (clauses.some((c) => c.length === 0)) return 'true';
  return clauses
    .map((c) =>
      c
        .map((l) => {
          if (!l.negated) return l.atom;
          return /^[A-Za-z_][A-Za-z0-9_]*$/.test(l.atom) ? `!${l.atom}` : `!(${l.atom})`;
        })
        .join(' && ')
    )
    .join(' || ');
}

/**
 * Expand a symbolic Boolean expression into simplified Disjunctive Normal Form
 * (Wolfram `LogicalExpand`), applying De Morgan's laws, distributivity of
 * conjunction over disjunction, implication/equivalence elimination, absorption,
 * and complementary cancellation.
 *
 * Supports operators `&&`/`and`, `||`/`or`, `!`/`~`/`not`, `xor`, `=>`/`->`/`implies`,
 * `<=>`/`iff`, constants `true`/`false`, and relational atoms (`x > 0`, `a == b`).
 *
 * @param expr - Boolean expression string or `SymExpr`
 * @returns Simplified DNF boolean formula string (`'true'`, `'false'`, or `'...'`)
 * @throws TypeError when `expr` is empty or not a string/`SymExpr`
 */
export function LogicalExpand(expr: string | SymValue): string {
  const raw = typeof expr === 'string' ? expr : isSymValue(expr) ? expr.expr : '';
  if (typeof raw !== 'string' || raw.trim() === '') {
    throw new TypeError('LogicalExpand: expected a non-empty boolean expression string or SymExpr');
  }
  const ast = parseBooleanFormula(raw);
  const nnf = toNnf(ast);
  const dnf = nnfToDnf(nnf);
  return formatDnf(dnf);
}

// =============================================================================
// Algebraic Root Representation & 1D / 2D CAD Core
// =============================================================================

/** Exact or numeric real critical point with readable symbolic text. */
interface RealPoint {
  readonly value: number;
  readonly label: string;
}

function formatExactNumber(x: number): string {
  if (Object.is(x, -0) || Math.abs(x) < 1e-12) return '0';
  if (Math.abs(x - Math.round(x)) < 1e-10) return String(Math.round(x));
  // Check small exact rational p/q (|q| <= 1000)
  for (let q = 2; q <= 1000; q++) {
    const p = Math.round(x * q);
    if (Math.abs(x - p / q) < 1e-11) {
      const g = Number(gcdBig(BigInt(Math.abs(p)), BigInt(q)));
      return `${p / g}/${q / g}`;
    }
  }
  return Number(x.toPrecision(12)).toString();
}

function integerSqrtIfExact(n: bigint): bigint | null {
  if (n < 0n) return null;
  if (n === 0n) return 0n;
  let x = BigInt(Math.floor(Math.sqrt(Number(n))));
  while ((x + 1n) * (x + 1n) <= n) x++;
  while (x * x > n) x--;
  return x * x === n ? x : null;
}

/** Format quadratic root `(-b ± sqrt(disc)) / (2*a)` cleanly using exact integer arithmetic. */
function formatQuadraticRoot(a: bigint, b: bigint, disc: bigint, sign: 1 | -1): string {
  // Factor out largest square from disc
  let sq = 1n;
  let rad = disc;
  for (let f = 2n; f * f <= rad && f <= 1000n; f++) {
    while (rad % (f * f) === 0n) {
      sq *= f;
      rad /= f * f;
    }
  }
  const den = 2n * a;
  const g = gcdBig(gcdBig(b < 0n ? -b : b, sq), den < 0n ? -den : den);
  const numB = -b / g;
  const numS = (BigInt(sign) * sq) / g;
  const d = den / g;
  const finalB = d < 0n ? -numB : numB;
  const finalS = d < 0n ? -numS : numS;
  const finalD = d < 0n ? -d : d;

  const radStr =
    finalS === 1n ? `sqrt(${rad})` : finalS === -1n ? `-sqrt(${rad})` : `${finalS}*sqrt(${rad})`;

  let numStr: string;
  if (finalB === 0n) {
    numStr = radStr;
  } else if (finalS > 0n) {
    numStr = `${finalB} + ${radStr}`;
  } else {
    numStr = `${finalB} - ${radStr.slice(1)}`;
  }

  if (finalD === 1n) return numStr;
  return finalB === 0n ? `${numStr}/${finalD}` : `(${numStr})/${finalD}`;
}

/** Extract exact univariate ascending rational coefficients `[c_0, c_1, ..., c_d]` for `P(v)`. */
function mpolyToUniCoeffs(p: MPoly): number[] {
  let maxDeg = 0;
  for (const t of p.terms) {
    if (t.powers[0] > maxDeg) maxDeg = t.powers[0];
  }
  const coeffs = new Array<number>(maxDeg + 1).fill(0);
  for (const t of p.terms) {
    coeffs[t.powers[0]] += Number(t.coeff.n) / Number(t.coeff.d);
  }
  while (coeffs.length > 1 && coeffs[coeffs.length - 1] === 0) coeffs.pop();
  return coeffs;
}

/** Extract all real roots of a univariate polynomial `P(v)` with symbolic labels where closed form exists. */
function rootsOfUniMPoly(p: MPoly): RealPoint[] {
  if (p.terms.length === 0) return [];
  let maxDeg = 0;
  for (const t of p.terms) {
    if (t.powers[0] > maxDeg) maxDeg = t.powers[0];
  }
  if (maxDeg === 0) return [];

  // Exact integer coefficients for degree 1 & 2 clean symbolic labels
  let lcmDen = 1n;
  for (const t of p.terms) {
    const g = gcdBig(lcmDen, t.coeff.d);
    lcmDen = (lcmDen / g) * t.coeff.d;
  }
  const intCoeffs = new Array<bigint>(maxDeg + 1).fill(0n);
  for (const t of p.terms) {
    intCoeffs[t.powers[0]] += t.coeff.n * (lcmDen / t.coeff.d);
  }
  if (maxDeg === 1) {
    const b = intCoeffs[0];
    const a = intCoeffs[1];
    if (a === 0n) return [];
    const val = -Number(b) / Number(a);
    const g = gcdBig(b < 0n ? -b : b, a < 0n ? -a : a);
    const num = (a < 0n ? b : -b) / g;
    const den = (a < 0n ? -a : a) / g;
    const label = den === 1n ? num.toString() : `${num}/${den}`;
    return [{ value: val, label }];
  }
  if (maxDeg === 2) {
    const c = intCoeffs[0];
    const b = intCoeffs[1];
    const a = intCoeffs[2];
    const disc = b * b - 4n * a * c;
    if (disc < 0n) return [];
    const s = integerSqrtIfExact(disc);
    if (s !== null) {
      const pts: RealPoint[] = [];
      for (const rNum of [-b - s, -b + s]) {
        const den = 2n * a;
        const g = gcdBig(rNum < 0n ? -rNum : rNum, den < 0n ? -den : den);
        const fn = (den < 0n ? -rNum : rNum) / g;
        const fd = (den < 0n ? -den : den) / g;
        const label = fd === 1n ? fn.toString() : `${fn}/${fd}`;
        pts.push({ value: Number(fn) / Number(fd), label });
      }
      pts.sort((u, v) => u.value - v.value);
      return pts.length === 2 && Math.abs(pts[0].value - pts[1].value) < 1e-12 ? [pts[0]] : pts;
    }
    const sqrtD = Math.sqrt(Number(disc));
    const r1 = (-Number(b) - sqrtD) / (2 * Number(a));
    const r2 = (-Number(b) + sqrtD) / (2 * Number(a));
    const p1: RealPoint = { value: r1, label: formatQuadraticRoot(a, b, disc, -1) };
    const p2: RealPoint = { value: r2, label: formatQuadraticRoot(a, b, disc, 1) };
    return r1 < r2 ? [p1, p2] : [p2, p1];
  }

  const coeffs = mpolyToUniCoeffs(p);
  const rawRoots = realRoots(coeffs, 1e-12);
  return rawRoots.map((v) => ({ value: v, label: formatExactNumber(v) }));
}

function dedupRealPoints(pts: readonly RealPoint[]): RealPoint[] {
  const sorted = [...pts].sort((a, b) => a.value - b.value);
  const out: RealPoint[] = [];
  for (const p of sorted) {
    const prev = out[out.length - 1];
    if (!prev || Math.abs(p.value - prev.value) > 1e-8) {
      out.push(p);
    } else if (prev.label.length > p.label.length) {
      out[out.length - 1] = p;
    }
  }
  return out;
}

/** Evaluate univariate polynomial `P(x)` with magnitude-scaled zero tolerance. */
function evalUniPolySign(coeffs: readonly number[], x: number): -1 | 0 | 1 {
  let val = 0;
  let bound = 0;
  let xp = 1;
  for (let i = 0; i < coeffs.length; i++) {
    val += coeffs[i] * xp;
    bound += Math.abs(coeffs[i]) * Math.abs(xp);
    xp *= x;
  }
  const tol = 1e-9 * Math.max(1, bound);
  if (Math.abs(val) <= tol) return 0;
  return val > 0 ? 1 : -1;
}

/** Evaluate a `BoolNode` at a concrete numeric assignment `scope`. */
function evalBoolAtPoint(
  node: BoolNode,
  scope: Record<string, number>,
  polyCache: Map<string, number[]>,
  uniVar?: string
): boolean {
  switch (node.kind) {
    case 'const':
      return node.value;
    case 'not':
      return !evalBoolAtPoint(node.child, scope, polyCache, uniVar);
    case 'and':
      return (
        evalBoolAtPoint(node.left, scope, polyCache, uniVar) &&
        evalBoolAtPoint(node.right, scope, polyCache, uniVar)
      );
    case 'or':
      return (
        evalBoolAtPoint(node.left, scope, polyCache, uniVar) ||
        evalBoolAtPoint(node.right, scope, polyCache, uniVar)
      );
    case 'xor':
      return (
        evalBoolAtPoint(node.left, scope, polyCache, uniVar) !==
        evalBoolAtPoint(node.right, scope, polyCache, uniVar)
      );
    case 'implies':
      return (
        !evalBoolAtPoint(node.left, scope, polyCache, uniVar) ||
        evalBoolAtPoint(node.right, scope, polyCache, uniVar)
      );
    case 'iff':
      return (
        evalBoolAtPoint(node.left, scope, polyCache, uniVar) ===
        evalBoolAtPoint(node.right, scope, polyCache, uniVar)
      );
    case 'atom': {
      const v = evaluate(node.text, scope);
      return Boolean(v);
    }
    case 'rel': {
      const diffExpr = `(${node.lhs}) - (${node.rhs})`;
      let sign: -1 | 0 | 1;
      const cached = uniVar !== undefined ? polyCache.get(diffExpr) : undefined;
      if (cached && uniVar !== undefined) {
        sign = evalUniPolySign(cached, scope[uniVar]);
      } else {
        const val = Number(evaluate(diffExpr, scope));
        if (Number.isNaN(val)) return false;
        const scale = Math.max(
          1,
          Math.abs(Number(evaluate(node.lhs, scope))),
          Math.abs(Number(evaluate(node.rhs, scope)))
        );
        if (Math.abs(val) <= 1e-9 * scale) sign = 0;
        else sign = val > 0 ? 1 : -1;
      }
      switch (node.op) {
        case '==':
          return sign === 0;
        case '!=':
          return sign !== 0;
        case '<':
          return sign < 0;
        case '<=':
          return sign <= 0;
        case '>':
          return sign > 0;
        case '>=':
          return sign >= 0;
      }
    }
  }
}

function collectRelDiffExprs(node: BoolNode, out: Set<string>): void {
  if (node.kind === 'rel') {
    out.add(`(${node.lhs}) - (${node.rhs})`);
    return;
  }
  if (node.kind === 'not') {
    collectRelDiffExprs(node.child, out);
    return;
  }
  if (
    node.kind === 'and' ||
    node.kind === 'or' ||
    node.kind === 'xor' ||
    node.kind === 'implies' ||
    node.kind === 'iff'
  ) {
    collectRelDiffExprs(node.left, out);
    collectRelDiffExprs(node.right, out);
  }
}

/** A single real cell in a 1D CAD: either open interval `(lo, hi)` or point `{pt}`. */
interface Cad1DCell {
  readonly isPoint: boolean;
  readonly lo: RealPoint | null; // null = -Infinity
  readonly hi: RealPoint | null; // null = +Infinity
  readonly sample: number;
  readonly truth: boolean;
}

/** Build the complete 1D CAD cell decomposition of `ast` in variable `v`. */
function build1DCad(
  ast: BoolNode,
  v: string,
  extraScope: Record<string, number> = {}
): Cad1DCell[] {
  const relDiffs = new Set<string>();
  collectRelDiffExprs(ast, relDiffs);

  const polyCache = new Map<string, number[]>();
  const allPoints: RealPoint[] = [];

  for (const diffExpr of relDiffs) {
    // Substitute extraScope constants if present
    let expr = diffExpr;
    for (const [k, val] of Object.entries(extraScope)) {
      expr = expr.replace(new RegExp(`\\b${k}\\b`, 'g'), `(${val})`);
    }
    const mp = tryParseExactMPoly(expr, [v]);
    if (mp) {
      polyCache.set(diffExpr, mpolyToUniCoeffs(mp));
      allPoints.push(...rootsOfUniMPoly(mp));
    } else {
      // Fallback for expressions with numeric radical constants (e.g. y - sqrt(1 - x^2) at x = -1)
      try {
        const y0 = Number(evaluate(diffExpr, { ...extraScope, [v]: 0 }));
        const y1 = Number(evaluate(diffExpr, { ...extraScope, [v]: 1 }));
        const y2 = Number(evaluate(diffExpr, { ...extraScope, [v]: 2 }));
        if (Number.isFinite(y0) && Number.isFinite(y1) && Number.isFinite(y2)) {
          const slope = y1 - y0;
          if (
            Math.abs(slope) > 1e-12 &&
            Math.abs(y2 - y1 - slope) < 1e-10 * Math.max(1, Math.abs(slope))
          ) {
            const rootVal = -y0 / slope;
            polyCache.set(diffExpr, [y0, slope]);
            allPoints.push({ value: rootVal, label: formatExactNumber(rootVal) });
          }
        }
      } catch {
        // Ignore non-evaluable subexpression
      }
    }
  }

  const pts = dedupRealPoints(allPoints);
  const cells: Cad1DCell[] = [];

  const testSample = (x: number): boolean =>
    evalBoolAtPoint(ast, { ...extraScope, [v]: x }, polyCache, v);

  if (pts.length === 0) {
    cells.push({ isPoint: false, lo: null, hi: null, sample: 0, truth: testSample(0) });
    return cells;
  }

  // (-Infinity, pts[0])
  const leftSample = pts[0].value - 1;
  cells.push({
    isPoint: false,
    lo: null,
    hi: pts[0],
    sample: leftSample,
    truth: testSample(leftSample),
  });

  for (let i = 0; i < pts.length; i++) {
    // Point {pts[i]}
    cells.push({
      isPoint: true,
      lo: pts[i],
      hi: pts[i],
      sample: pts[i].value,
      truth: testSample(pts[i].value),
    });
    // Open interval (pts[i], pts[i+1]) or (pts[last], +Infinity)
    if (i + 1 < pts.length) {
      const mid = 0.5 * (pts[i].value + pts[i + 1].value);
      cells.push({
        isPoint: false,
        lo: pts[i],
        hi: pts[i + 1],
        sample: mid,
        truth: testSample(mid),
      });
    } else {
      const rightSample = pts[i].value + 1;
      cells.push({
        isPoint: false,
        lo: pts[i],
        hi: null,
        sample: rightSample,
        truth: testSample(rightSample),
      });
    }
  }
  return cells;
}

/** Merge adjacent true 1D CAD cells into a canonical formula string in `v`. */
function format1DCadCells(cells: readonly Cad1DCell[], v: string): string {
  if (cells.length === 0) return 'false';
  if (cells.every((c) => c.truth)) return 'true';
  if (cells.every((c) => !c.truth)) return 'false';

  const parts: string[] = [];
  let i = 0;
  while (i < cells.length) {
    if (!cells[i].truth) {
      i++;
      continue;
    }
    const start = i;
    while (i + 1 < cells.length && cells[i + 1].truth) {
      i++;
    }
    const end = i;
    const first = cells[start];
    const last = cells[end];

    if (start === end && first.isPoint && first.lo) {
      parts.push(`${v} == ${first.lo.label}`);
    } else {
      const lo = first.lo;
      const loInc = first.isPoint;
      const hi = last.hi;
      const hiInc = last.isPoint;
      if (lo === null && hi === null) {
        return 'true';
      } else if (lo === null && hi !== null) {
        parts.push(`${v} ${hiInc ? '<=' : '<'} ${hi.label}`);
      } else if (lo !== null && hi === null) {
        parts.push(`${v} ${loInc ? '>=' : '>'} ${lo.label}`);
      } else if (lo !== null && hi !== null) {
        parts.push(
          `${lo.label} ${loInc ? '<=' : '<'} ${v} && ${v} ${hiInc ? '<=' : '<'} ${hi.label}`
        );
      }
    }
    i++;
  }
  return parts.join(' || ');
}

/**
 * Compute symbolic root branches `y = f(x)` for polynomials of degree 1 or 2 in `y`.
 */
function symbolicYBranches(polyExpr: string, yVar: string): string[] {
  try {
    const ext = extractSymbolicPolynomial(polyExpr, yVar);
    if (ext.degree === 1) {
      const b = ext.denseCoeffs[0];
      const a = ext.denseCoeffs[1];
      if (a === '0') return [];
      return [symScalarSimplify(`-(${b})/(${a})`)];
    }
    if (ext.degree === 2) {
      const c = ext.denseCoeffs[0];
      const b = ext.denseCoeffs[1];
      const a = ext.denseCoeffs[2];
      if (a === '0') return [];
      const disc = symScalarSimplify(`(${b})^2 - 4*(${a})*(${c})`);
      if (b === '0' && a === '1') {
        const negC = symScalarSimplify(`-(${c})`);
        return [`-sqrt(${negC})`, `sqrt(${negC})`];
      }
      if (b === '0' && a === '-1') {
        return [`-sqrt(${c})`, `sqrt(${c})`];
      }
      const twoA = symScalarSimplify(`2*(${a})`);
      if (b === '0') {
        return [`-sqrt(${disc})/(${twoA})`, `sqrt(${disc})/(${twoA})`];
      }
      return [`(-(${b}) - sqrt(${disc}))/(${twoA})`, `(-(${b}) + sqrt(${disc}))/(${twoA})`];
    }
  } catch {
    // Higher degree or non-polynomial: fall back
  }
  return [];
}

/**
 * Compute Collins/McCallum projection polynomials in `x` for a 2D polynomial
 * set in `(x, y)` and return the sorted real critical `x`-points.
 */
function project2DToXPoints(relDiffs: readonly string[], xVar: string, yVar: string): RealPoint[] {
  const projExprs: string[] = [];
  const yPolys: string[] = [];

  for (const diff of relDiffs) {
    const mp = tryParseExactMPoly(diff, [xVar, yVar]);
    if (!mp) continue;
    const simp = formatMPoly(mp);
    const ext = extractSymbolicPolynomial(simp, yVar);
    if (ext.degree === 0) {
      projExprs.push(ext.denseCoeffs[0]);
    } else {
      yPolys.push(simp);
      // Leading coefficient in y
      projExprs.push(ext.denseCoeffs[ext.degree]);
      // Discriminant in y (if degree >= 2)
      if (ext.degree >= 2) {
        try {
          projExprs.push(Discriminant(simp, yVar));
        } catch {
          // Ignore degenerate discriminant
        }
      }
    }
  }

  // Pairwise resultants in y
  for (let i = 0; i < yPolys.length; i++) {
    for (let j = i + 1; j < yPolys.length; j++) {
      try {
        projExprs.push(Resultant(yPolys[i], yPolys[j], yVar));
      } catch {
        // Ignore degenerate resultant
      }
    }
  }

  const pts: RealPoint[] = [];
  for (const pe of projExprs) {
    const mpX = tryParseExactMPoly(pe, [xVar]);
    if (mpX) pts.push(...rootsOfUniMPoly(mpX));
  }
  return dedupRealPoints(pts);
}

/**
 * Build a 2D CAD of `ast` in variable order `[xVar, yVar]`.
 */
function build2DCadString(ast: BoolNode, xVar: string, yVar: string): string {
  const relDiffs = [
    ...(() => {
      const s = new Set<string>();
      collectRelDiffExprs(ast, s);
      return s;
    })(),
  ];

  const xPts = project2DToXPoints(relDiffs, xVar, yVar);

  // Collect symbolic y-branch candidates from all atomic polynomials
  const yBranchExprs: string[] = [];
  for (const diff of relDiffs) {
    yBranchExprs.push(...symbolicYBranches(diff, yVar));
  }

  // Build base x-cells
  interface BaseXCell {
    isPoint: boolean;
    lo: RealPoint | null;
    hi: RealPoint | null;
    sample: number;
    yCells: Cad1DCell[];
    yFormula: string;
  }

  const xRawCells: Array<{
    isPoint: boolean;
    lo: RealPoint | null;
    hi: RealPoint | null;
    sample: number;
  }> = [];
  if (xPts.length === 0) {
    xRawCells.push({ isPoint: false, lo: null, hi: null, sample: 0 });
  } else {
    xRawCells.push({ isPoint: false, lo: null, hi: xPts[0], sample: xPts[0].value - 1 });
    for (let i = 0; i < xPts.length; i++) {
      xRawCells.push({ isPoint: true, lo: xPts[i], hi: xPts[i], sample: xPts[i].value });
      if (i + 1 < xPts.length) {
        xRawCells.push({
          isPoint: false,
          lo: xPts[i],
          hi: xPts[i + 1],
          sample: 0.5 * (xPts[i].value + xPts[i + 1].value),
        });
      } else {
        xRawCells.push({ isPoint: false, lo: xPts[i], hi: null, sample: xPts[i].value + 1 });
      }
    }
  }

  const matchYLabel = (xVal: number, yPt: RealPoint, isOpenX: boolean): RealPoint => {
    if (!isOpenX) return yPt;
    for (const br of yBranchExprs) {
      try {
        const val = Number(evaluate(br, { [xVar]: xVal }));
        if (Number.isFinite(val) && Math.abs(val - yPt.value) < 1e-8) {
          return { value: yPt.value, label: br };
        }
      } catch {
        // Branch not real at xVal
      }
    }
    return yPt;
  };

  const baseCells: BaseXCell[] = xRawCells.map((xc) => {
    const rawYCells = build1DCad(ast, yVar, { [xVar]: xc.sample });
    const labeledYCells: Cad1DCell[] = rawYCells.map((yc) => ({
      ...yc,
      lo: yc.lo ? matchYLabel(xc.sample, yc.lo, !xc.isPoint) : null,
      hi: yc.hi ? matchYLabel(xc.sample, yc.hi, !xc.isPoint) : null,
    }));
    return {
      ...xc,
      yCells: labeledYCells,
      yFormula: format1DCadCells(labeledYCells, yVar),
    };
  });

  if (baseCells.every((c) => c.yFormula === 'true')) return 'true';
  if (baseCells.every((c) => c.yFormula === 'false')) return 'false';

  // Merge adjacent x-cells with identical yFormula (or endpoint point-cells whose y-value matches open cell boundary)
  const clauses: string[] = [];
  let i = 0;
  while (i < baseCells.length) {
    if (baseCells[i].yFormula === 'false') {
      i++;
      continue;
    }
    // Check if an open cell can absorb adjacent endpoint point cells (e.g. x == -1 && y == 0 with -sqrt(1-x^2) <= y <= sqrt(1-x^2))
    let start = i;
    let end = i;
    const yf = baseCells[i].yFormula;
    while (end + 1 < baseCells.length && baseCells[end + 1].yFormula === yf) {
      end++;
    }
    // Try absorbing a leading point cell into an immediately following open cell if boundary evaluates identically
    if (
      start === end &&
      baseCells[start].isPoint &&
      start + 1 < baseCells.length &&
      !baseCells[start + 1].isPoint &&
      baseCells[start + 1].yFormula !== 'false' &&
      baseCells[start + 1].yFormula !== 'true'
    ) {
      // Check if evaluating the open cell's yFormula at the point cell's x matches the point cell's yCells
      const ptX = baseCells[start].sample;
      const openYf = baseCells[start + 1].yFormula;
      try {
        const openAst = parseBooleanFormula(openYf);
        const testY = build1DCad(openAst, yVar, { [xVar]: ptX });
        if (format1DCadCells(testY, yVar) === baseCells[start].yFormula) {
          // Merge! Advance end across open cell and possibly trailing point cell
          end = start + 1;
          while (end + 1 < baseCells.length && baseCells[end + 1].yFormula === openYf) end++;
          if (end + 1 < baseCells.length && baseCells[end + 1].isPoint) {
            const ptX2 = baseCells[end + 1].sample;
            const testY2 = build1DCad(openAst, yVar, { [xVar]: ptX2 });
            if (format1DCadCells(testY2, yVar) === baseCells[end + 1].yFormula) {
              end++;
            }
          }
          const xCond = formatXSpan(baseCells[start], baseCells[end], xVar);
          clauses.push(xCond === 'true' ? openYf : `${xCond} && ${openYf}`);
          i = end + 1;
          continue;
        }
      } catch {
        // Cannot absorb; emit separately
      }
    }

    const xCond = formatXSpan(baseCells[start], baseCells[end], xVar);
    if (yf === 'true') {
      clauses.push(xCond);
    } else if (xCond === 'true') {
      clauses.push(yf);
    } else {
      clauses.push(`${xCond} && ${yf}`);
    }
    i = end + 1;
  }

  return clauses.length === 0 ? 'false' : clauses.join(' || ');
}

function formatXSpan(
  first: { isPoint: boolean; lo: RealPoint | null; hi: RealPoint | null },
  last: { isPoint: boolean; lo: RealPoint | null; hi: RealPoint | null },
  v: string
): string {
  if (first === last && first.isPoint && first.lo) {
    return `${v} == ${first.lo.label}`;
  }
  const lo = first.lo;
  const loInc = first.isPoint;
  const hi = last.hi;
  const hiInc = last.isPoint;
  if (lo === null && hi === null) return 'true';
  if (lo === null && hi !== null) return `${v} ${hiInc ? '<=' : '<'} ${hi.label}`;
  if (lo !== null && hi === null) return `${v} ${loInc ? '>=' : '>'} ${lo.label}`;
  return `${lo!.label} ${loInc ? '<=' : '<'} ${v} && ${v} ${hiInc ? '<=' : '<'} ${hi!.label}`;
}

/**
 * Compute a Cylindrical Algebraic Decomposition (CAD) of a semi-algebraic
 * polynomial formula over the reals in 1 or 2 variables (Wolfram
 * `CylindricalDecomposition[ineq, vars]`).
 *
 * Isolates all real roots (using Collins/McCallum projection with leading
 * coefficients, discriminants, and pairwise resultants for 2D formulas),
 * evaluates the truth of every cylindrical cell, and returns a simplified
 * cylindrical formula string.
 *
 * @param formula - Polynomial relation or boolean combination of relations
 * @param vars - Single variable name or ordered 2-variable list `[x, y]`
 * @returns Simplified cylindrical decomposition formula (`'true'`, `'false'`, or inequalities)
 * @throws TypeError when `formula` or `vars` is invalid
 * @throws RangeError when more than 2 variables are passed
 */
export function CylindricalDecomposition(
  formula: string | SymValue,
  vars: string | readonly string[]
): string {
  const raw = typeof formula === 'string' ? formula : isSymValue(formula) ? formula.expr : '';
  if (typeof raw !== 'string' || raw.trim() === '') {
    throw new TypeError('CylindricalDecomposition: formula must be a non-empty string or SymExpr');
  }
  const varList =
    typeof vars === 'string' ? [vars.trim()] : Array.isArray(vars) ? vars.map((v) => v.trim()) : [];
  if (varList.length === 0 || varList.some((v) => v === '')) {
    throw new TypeError(
      'CylindricalDecomposition: vars must be a non-empty variable name or array'
    );
  }
  if (varList.length > 2) {
    throw new RangeError('CylindricalDecomposition: supports 1 or 2 real variables');
  }
  const ast = parseBooleanFormula(raw);
  if (varList.length === 1) {
    const cells = build1DCad(ast, varList[0]);
    return format1DCadCells(cells, varList[0]);
  }
  return build2DCadString(ast, varList[0], varList[1]);
}

// =============================================================================
// Quantifier Elimination: Exists (Row 46) & ForAll (Row 52)
// =============================================================================

/** Domain accepted by {@link Exists} and {@link ForAll}. */
export type QuantifierDomain =
  'Reals' | 'Integers' | 'Booleans' | 'PositiveReals' | 'Complexes' | SymbolicDomain;

function normalizeQuantifierDomain(domain?: QuantifierDomain): string {
  if (domain === undefined) return 'Reals';
  if (typeof domain === 'object' && domain !== null && typeof domain.name === 'string') {
    return domain.name;
  }
  if (typeof domain === 'string') {
    const map: Record<string, string> = {
      Reals: 'Reals',
      real: 'Reals',
      Integers: 'Integers',
      integer: 'Integers',
      Booleans: 'Booleans',
      boolean: 'Booleans',
      PositiveReals: 'PositiveReals',
      positive: 'PositiveReals',
      Complexes: 'Complexes',
      complex: 'Complexes',
    };
    const res = map[domain.trim()];
    if (res) return res;
  }
  throw new TypeError(`Unsupported quantifier domain '${String(domain)}'`);
}

function collectFormulaVariables(node: BoolNode, out: Set<string>): void {
  if (node.kind === 'atom') {
    try {
      for (const v of variables(node.text)) {
        if (!KNOWN_CONST_SYMBOLS.has(v)) out.add(v);
      }
    } catch {
      if (/^[A-Za-z_]\w*$/.test(node.text) && !KNOWN_CONST_SYMBOLS.has(node.text)) {
        out.add(node.text);
      }
    }
    return;
  }
  if (node.kind === 'rel') {
    for (const side of [node.lhs, node.rhs]) {
      try {
        for (const v of variables(side)) {
          if (!KNOWN_CONST_SYMBOLS.has(v)) out.add(v);
        }
      } catch {
        // Ignore unparseable side
      }
    }
    return;
  }
  if (node.kind === 'not') {
    collectFormulaVariables(node.child, out);
    return;
  }
  if (
    node.kind === 'and' ||
    node.kind === 'or' ||
    node.kind === 'xor' ||
    node.kind === 'implies' ||
    node.kind === 'iff'
  ) {
    collectFormulaVariables(node.left, out);
    collectFormulaVariables(node.right, out);
  }
}

/** Test whether a 1D CAD cell contains at least one integer. */
function cellContainsInteger(cell: Cad1DCell): boolean {
  if (cell.isPoint && cell.lo) {
    return Math.abs(cell.lo.value - Math.round(cell.lo.value)) < 1e-9;
  }
  if (cell.lo === null || cell.hi === null) return true; // Unbounded open interval always contains integers
  const firstInt = Math.floor(cell.lo.value) + 1;
  return firstInt < cell.hi.value - 1e-9;
}

function substituteBoolVar(node: BoolNode, varName: string, val: boolean): BoolNode {
  switch (node.kind) {
    case 'const':
    case 'rel':
      return node;
    case 'atom':
      return node.text === varName ? { kind: 'const', value: val } : node;
    case 'not':
      return { kind: 'not', child: substituteBoolVar(node.child, varName, val) };
    case 'and':
      return {
        kind: 'and',
        left: substituteBoolVar(node.left, varName, val),
        right: substituteBoolVar(node.right, varName, val),
      };
    case 'or':
      return {
        kind: 'or',
        left: substituteBoolVar(node.left, varName, val),
        right: substituteBoolVar(node.right, varName, val),
      };
    case 'xor':
      return {
        kind: 'xor',
        left: substituteBoolVar(node.left, varName, val),
        right: substituteBoolVar(node.right, varName, val),
      };
    case 'implies':
      return {
        kind: 'implies',
        left: substituteBoolVar(node.left, varName, val),
        right: substituteBoolVar(node.right, varName, val),
      };
    case 'iff':
      return {
        kind: 'iff',
        left: substituteBoolVar(node.left, varName, val),
        right: substituteBoolVar(node.right, varName, val),
      };
  }
}

function resolveQuantifier(
  quantifier: 'exists' | 'forall',
  vars: string | readonly string[],
  formula: string | SymValue,
  domain?: QuantifierDomain
): boolean | string {
  const raw = typeof formula === 'string' ? formula : isSymValue(formula) ? formula.expr : '';
  if (typeof raw !== 'string' || raw.trim() === '') {
    throw new TypeError(
      `${quantifier === 'exists' ? 'Exists' : 'ForAll'}: formula must be a non-empty string or SymExpr`
    );
  }
  const qVars =
    typeof vars === 'string' ? [vars.trim()] : Array.isArray(vars) ? vars.map((v) => v.trim()) : [];
  if (qVars.length === 0 || qVars.some((v) => v === '')) {
    throw new TypeError(
      `${quantifier === 'exists' ? 'Exists' : 'ForAll'}: vars must be a non-empty variable name or list`
    );
  }
  const dom = normalizeQuantifierDomain(domain);
  let ast = parseBooleanFormula(raw);

  // Restrict PositiveReals domain by guarding with `v > 0`
  if (dom === 'PositiveReals') {
    let posGuard: BoolNode = { kind: 'rel', lhs: qVars[0], op: '>', rhs: '0' };
    for (let i = 1; i < qVars.length; i++) {
      posGuard = {
        kind: 'and',
        left: posGuard,
        right: { kind: 'rel', lhs: qVars[i], op: '>', rhs: '0' },
      };
    }
    ast =
      quantifier === 'exists'
        ? { kind: 'and', left: posGuard, right: ast }
        : { kind: 'implies', left: posGuard, right: ast };
  }

  // Booleans domain: eliminate by truth-table expansion
  if (dom === 'Booleans') {
    let acc: BoolNode = ast;
    for (const v of qVars) {
      const tBranch = substituteBoolVar(acc, v, true);
      const fBranch = substituteBoolVar(acc, v, false);
      acc =
        quantifier === 'exists'
          ? { kind: 'or', left: tBranch, right: fBranch }
          : { kind: 'and', left: tBranch, right: fBranch };
    }
    const expanded = formatDnf(nnfToDnf(toNnf(acc)));
    if (expanded === 'true') return true;
    if (expanded === 'false') return false;
    return expanded;
  }

  // Collect free variables
  const allVars = new Set<string>();
  collectFormulaVariables(ast, allVars);
  const qSet = new Set(qVars);
  const freeVars = [...allVars].filter((v) => !qSet.has(v));

  // Complexes domain (univariate polynomial equation P(x) == 0 via Fundamental Theorem of Algebra)
  if (dom === 'Complexes' && qVars.length === 1 && freeVars.length === 0 && ast.kind === 'rel') {
    const mp = tryParseExactMPoly(`(${ast.lhs}) - (${ast.rhs})`, [qVars[0]]);
    if (mp) {
      const coeffs = mpolyToUniCoeffs(mp);
      const deg = coeffs.length - 1;
      if (ast.op === '==') {
        if (quantifier === 'exists') return deg >= 1 || Math.abs(coeffs[0] ?? 0) < 1e-12;
        return deg === 0 && Math.abs(coeffs[0] ?? 0) < 1e-12;
      }
      if (ast.op === '!=') {
        if (quantifier === 'exists') return deg >= 1 || Math.abs(coeffs[0] ?? 0) >= 1e-12;
        return deg === 0 && Math.abs(coeffs[0] ?? 0) >= 1e-12;
      }
    }
  }

  // Integers domain (closed univariate formula via exact 1D real CAD + integer cell check)
  if (dom === 'Integers' && qVars.length === 1 && freeVars.length === 0) {
    const cells = build1DCad(ast, qVars[0]);
    if (quantifier === 'exists') {
      return cells.some((c) => c.truth && cellContainsInteger(c));
    }
    // ForAll n in Z, P(n) <==> no false cell contains an integer
    return !cells.some((c) => !c.truth && cellContainsInteger(c));
  }

  // Closed 1D real sentence: 1 quantified variable, 0 free variables
  if (qVars.length === 1 && freeVars.length === 0) {
    const cells = build1DCad(ast, qVars[0]);
    return quantifier === 'exists' ? cells.some((c) => c.truth) : cells.every((c) => c.truth);
  }

  // Closed 2D real sentence: 2 quantified variables, 0 free variables
  if (qVars.length === 2 && freeVars.length === 0) {
    const relDiffs = [
      ...(() => {
        const s = new Set<string>();
        collectRelDiffExprs(ast, s);
        return s;
      })(),
    ];
    const [xVar, yVar] = qVars;
    const xPts = project2DToXPoints(relDiffs, xVar, yVar);
    const xSamples: number[] =
      xPts.length === 0
        ? [0]
        : [
            xPts[0].value - 1,
            ...xPts.flatMap((p, idx) =>
              idx + 1 < xPts.length
                ? [p.value, 0.5 * (p.value + xPts[idx + 1].value)]
                : [p.value, p.value + 1]
            ),
          ];
    for (const xs of xSamples) {
      const yCells = build1DCad(ast, yVar, { [xVar]: xs });
      if (quantifier === 'exists' && yCells.some((c) => c.truth)) return true;
      if (quantifier === 'forall' && yCells.some((c) => !c.truth)) return false;
    }
    return quantifier === 'forall';
  }

  // Parametric quantifier elimination: 1 quantified variable + 1 free parameter over Reals
  if (qVars.length === 1 && freeVars.length === 1 && (dom === 'Reals' || dom === 'PositiveReals')) {
    const param = freeVars[0];
    const qVar = qVars[0];
    const relDiffs = [
      ...(() => {
        const s = new Set<string>();
        collectRelDiffExprs(ast, s);
        return s;
      })(),
    ];
    const pPts = project2DToXPoints(relDiffs, param, qVar);

    const buildParamCell = (
      isPoint: boolean,
      lo: RealPoint | null,
      hi: RealPoint | null,
      sample: number
    ): Cad1DCell => {
      const fiber = build1DCad(ast, qVar, { [param]: sample });
      const truth =
        quantifier === 'exists' ? fiber.some((c) => c.truth) : fiber.every((c) => c.truth);
      return { isPoint, lo, hi, sample, truth };
    };

    const pCells: Cad1DCell[] = [];
    if (pPts.length === 0) {
      pCells.push(buildParamCell(false, null, null, 0));
    } else {
      pCells.push(buildParamCell(false, null, pPts[0], pPts[0].value - 1));
      for (let i = 0; i < pPts.length; i++) {
        pCells.push(buildParamCell(true, pPts[i], pPts[i], pPts[i].value));
        if (i + 1 < pPts.length) {
          pCells.push(
            buildParamCell(false, pPts[i], pPts[i + 1], 0.5 * (pPts[i].value + pPts[i + 1].value))
          );
        } else {
          pCells.push(buildParamCell(false, pPts[i], null, pPts[i].value + 1));
        }
      }
    }

    const res = format1DCadCells(pCells, param);
    if (res === 'true') return true;
    if (res === 'false') return false;
    return res;
  }

  // Constant formula (0 free vars, 0 occurrences of qVars)
  if (freeVars.length === 0) {
    const val = evalBoolAtPoint(ast, {}, new Map());
    return val;
  }

  throw new RangeError(
    `${quantifier === 'exists' ? 'Exists' : 'ForAll'}: quantifier elimination supports up to 2 variables over Reals, 1 variable over Integers/Complexes, or arbitrary Boolean formulas`
  );
}

/**
 * Decide or eliminate an existential quantifier $\exists x \, P(x)$
 * (Wolfram `Exists[x, expr]`).
 *
 * - For closed sentences (no free parameters), returns `boolean`.
 * - For parametric 1-variable polynomial formulas over `Reals`, performs exact
 *   CAD projection and returns a quantifier-free condition in the free parameter
 *   (or `boolean` when identically true/false).
 * - Supports domains `'Reals'` (default), `'Integers'` / `Integers`,
 *   `'PositiveReals'`, `'Complexes'`, and `'Booleans'`.
 *
 * @param vars - Quantified variable name or array of variable names
 * @param formula - Formula string or `SymExpr`
 * @param domain - Quantification domain (default `'Reals'`)
 * @returns `boolean` for closed sentences, or quantifier-free condition `string`
 */
export function Exists(
  vars: string | readonly string[],
  formula: string | SymValue,
  domain?: QuantifierDomain
): boolean | string {
  return resolveQuantifier('exists', vars, formula, domain);
}

/**
 * Decide or eliminate a universal quantifier $\forall x \, P(x)$
 * (Wolfram `ForAll[x, expr]`).
 *
 * - For closed sentences (no free parameters), returns `boolean`.
 * - For parametric 1-variable polynomial formulas over `Reals`, performs exact
 *   CAD projection and returns a quantifier-free condition in the free parameter
 *   (or `boolean` when identically true/false).
 * - Supports domains `'Reals'` (default), `'Integers'` / `Integers`,
 *   `'PositiveReals'`, `'Complexes'`, and `'Booleans'`.
 *
 * @param vars - Quantified variable name or array of variable names
 * @param formula - Formula string or `SymExpr`
 * @param domain - Quantification domain (default `'Reals'`)
 * @returns `boolean` for closed sentences, or quantifier-free condition `string`
 */
export function ForAll(
  vars: string | readonly string[],
  formula: string | SymValue,
  domain?: QuantifierDomain
): boolean | string {
  return resolveQuantifier('forall', vars, formula, domain);
}

// =============================================================================
// isAlways (Row 66) — MATLAB Symbolic Theorem Prover Under Assumptions
// =============================================================================

/** Options for {@link isAlways}. */
export interface IsAlwaysOptions {
  /** Behavior when truth cannot be decided: `'false'` (MATLAB default) or `'error'`. */
  readonly unknown?: 'false' | 'error';
}

/** Build a boolean guard string encoding all active `assume(...)` interval bounds for `v`. */
function assumptionGuardForVar(v: string): string | null {
  const parts: string[] = [];
  const bounds = getAssumptionBounds(v);
  if (bounds) {
    if (Number.isFinite(bounds.min)) {
      parts.push(`${v} ${bounds.minInclusive ? '>=' : '>'} ${bounds.min}`);
    }
    if (Number.isFinite(bounds.max)) {
      parts.push(`${v} ${bounds.maxInclusive ? '<=' : '<'} ${bounds.max}`);
    }
  }
  if (
    hasAssumption(v, 'nonzero') &&
    !hasAssumption(v, 'positive') &&
    !hasAssumption(v, 'negative')
  ) {
    parts.push(`${v} != 0`);
  }
  return parts.length > 0 ? parts.join(' && ') : null;
}

/** Sample values consistent with active assumptions on `v` for counterexample detection. */
function sampleValuesForVar(v: string): number[] {
  const b = getAssumptionBounds(v);
  const isInt = hasAssumption(v, 'integer');
  const isEven = hasAssumption(v, 'even');
  const isOdd = hasAssumption(v, 'odd');
  const nonzero = hasAssumption(v, 'nonzero');
  const raw = isInt
    ? [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5]
    : [-3.5, -2, -1, -0.5, 0, 0.5, 1, 2, 3.5];

  const valid: number[] = [];
  for (const x of raw) {
    if (nonzero && x === 0) continue;
    if (isEven && x % 2 !== 0) continue;
    if (isOdd && Math.abs(x % 2) !== 1) continue;
    if (b) {
      if (Number.isFinite(b.min) && (b.minInclusive ? x < b.min : x <= b.min)) continue;
      if (Number.isFinite(b.max) && (b.maxInclusive ? x > b.max : x >= b.max)) continue;
    }
    valid.push(x);
  }
  if (valid.length === 0 && b) {
    // Construct interior point from finite bounds
    if (Number.isFinite(b.min) && Number.isFinite(b.max)) {
      const mid = 0.5 * (b.min + b.max);
      if (isInt) {
        const k = Math.ceil(b.minInclusive ? b.min : b.min + 1e-9);
        if (b.maxInclusive ? k <= b.max : k < b.max) valid.push(k);
      } else {
        valid.push(mid);
      }
    } else if (Number.isFinite(b.min)) {
      valid.push(isInt ? Math.floor(b.min) + 1 : b.min + 1);
    } else if (Number.isFinite(b.max)) {
      valid.push(isInt ? Math.ceil(b.max) - 1 : b.max - 1);
    }
  }
  return valid;
}

/**
 * Prove standard non-polynomial real inequalities (e.g. `abs(x) >= 0`,
 * `exp(x) > 0`, `cosh(x) >= 1`, `sqrt(x) >= 0`, `sin(x) <= 1`, `cos(x) >= -1`).
 */
function proveElementaryInequality(lhs: string, op: RelOp, rhs: string): boolean | null {
  const diff = symScalarSimplify(`(${lhs}) - (${rhs})`);
  // Constant numerical comparison
  if (variables(diff).filter((v) => !KNOWN_CONST_SYMBOLS.has(v)).length === 0) {
    try {
      const v = Number(evaluate(diff));
      if (Number.isFinite(v)) {
        const zero = Math.abs(v) < 1e-12;
        if (op === '==') return zero;
        if (op === '!=') return !zero;
        if (op === '<') return !zero && v < 0;
        if (op === '<=') return zero || v < 0;
        if (op === '>') return !zero && v > 0;
        if (op === '>=') return zero || v > 0;
      }
    } catch {
      // Fall through
    }
  }

  const l = lhs.trim();
  const r = rhs.trim();
  // abs(u) >= 0, sqrt(u) >= 0, exp(u) > 0, exp(u) >= 0
  if (r === '0') {
    if (/^abs\(.+\)$/.test(l) && op === '>=') return true;
    if (/^sqrt\(.+\)$/.test(l) && op === '>=') return true;
    if (/^exp\(.+\)$/.test(l) && (op === '>' || op === '>=' || op === '!=')) return true;
    if (/^cosh\(.+\)$/.test(l) && (op === '>' || op === '>=' || op === '!=')) return true;
  }
  if (l === '0') {
    if (/^abs\(.+\)$/.test(r) && op === '<=') return true;
    if (/^sqrt\(.+\)$/.test(r) && op === '<=') return true;
    if (/^exp\(.+\)$/.test(r) && (op === '<' || op === '<=' || op === '!=')) return true;
  }
  if (/^cosh\(.+\)$/.test(l) && r === '1' && op === '>=') return true;
  if (/^(sin|cos)\(.+\)$/.test(l)) {
    const rNum = Number(r);
    if (Number.isFinite(rNum)) {
      if (op === '<=' && rNum >= 1) return true;
      if (op === '<' && rNum > 1) return true;
      if (op === '>=' && rNum <= -1) return true;
      if (op === '>' && rNum < -1) return true;
    }
  }
  return null;
}

/**
 * Test whether a symbolic equation, inequality, or logical condition holds
 * universally under all active `assume(...)` properties and interval bounds
 * (MATLAB `isAlways`).
 *
 * Uses assumption-aware simplification (`casSimplify`), algebraic identity
 * checking (`symbolicEqual`), domain membership (`inDomain`), and exact CAD
 * universal quantifier elimination (`ForAll`).
 *
 * @param cond - Symbolic condition string, `SymExpr`, or boolean
 * @param options - Optional `{ unknown?: 'false' | 'error' }`
 * @returns `true` if proven universally valid under active assumptions, `false` otherwise
 * @throws TypeError when `cond` is empty or not a string/`SymExpr`/`boolean`
 * @throws Error when `options.unknown === 'error'` and the condition is undecidable
 */
export function isAlways(cond: string | SymValue | boolean, options?: IsAlwaysOptions): boolean {
  if (typeof cond === 'boolean') return cond;
  const raw = typeof cond === 'string' ? cond.trim() : isSymValue(cond) ? cond.expr.trim() : '';
  if (typeof raw !== 'string' || raw === '') {
    throw new TypeError('isAlways: condition must be a non-empty string, SymExpr, or boolean');
  }
  if (raw === 'true' || raw === 'True') return true;
  if (raw === 'false' || raw === 'False') return false;

  // Handle symbolic domain membership predicates `in(expr, Domain)`
  const inMatch = raw.match(/^in\(\s*(.+)\s*,\s*([A-Za-z_]\w*)\s*\)$/);
  if (inMatch) {
    const res = inDomain(inMatch[1], inMatch[2] as DomainName);
    if (typeof res === 'boolean') return res;
    if (options?.unknown === 'error') {
      throw new Error(`isAlways: unable to decide '${raw}'`);
    }
    return false;
  }

  const ast = parseBooleanFormula(raw);

  // Compound conjunction / disjunction
  if (ast.kind === 'and') {
    const l = isAlways(formatNodeBrief(ast.left), options);
    if (!l) return false;
    return isAlways(formatNodeBrief(ast.right), options);
  }

  // Handle simple equality/inequality with assumption-aware simplification first
  if (ast.kind === 'rel') {
    const lhsSimp = casSimplify(ast.lhs);
    const rhsSimp = casSimplify(ast.rhs);

    if (ast.op === '==') {
      if (lhsSimp === rhsSimp) return true;
      try {
        if (symbolicEqual(lhsSimp, rhsSimp)) return true;
      } catch {
        // Fall through
      }
    }

    const elem = proveElementaryInequality(lhsSimp, ast.op, rhsSimp);
    if (elem !== null) return elem;

    // Collect free variables in the simplified relation
    const freeSet = new Set<string>();
    for (const side of [lhsSimp, rhsSimp]) {
      try {
        for (const v of variables(side)) {
          if (!KNOWN_CONST_SYMBOLS.has(v)) freeSet.add(v);
        }
      } catch {
        // Ignore
      }
    }
    const freeVars = [...freeSet];

    // If polynomial in 1 or 2 variables, prove via exact CAD ForAll under active assumptions
    if (freeVars.length >= 1 && freeVars.length <= 2) {
      const diffPoly = tryParseExactMPoly(`(${lhsSimp}) - (${rhsSimp})`, freeVars);
      if (diffPoly) {
        const guards = freeVars.map(assumptionGuardForVar).filter((g): g is string => g !== null);
        const relFormula = `(${lhsSimp}) ${ast.op} (${rhsSimp})`;
        const guarded =
          guards.length > 0 ? `(${guards.join(' && ')}) => (${relFormula})` : relFormula;
        const allInteger = freeVars.length === 1 && hasAssumption(freeVars[0], 'integer');
        const res = ForAll(freeVars, guarded, allInteger ? Integers : 'Reals');
        if (typeof res === 'boolean') return res;
      }
    }

    // Numeric counterexample falsification and analytic smooth-identity proving on assumption-consistent samples
    if (freeVars.length === 1) {
      const v = freeVars[0];
      const samples = sampleValuesForVar(v);
      let sawFalse = false;
      for (const s of samples) {
        try {
          const ok = evalBoolAtPoint(
            { kind: 'rel', lhs: lhsSimp, op: ast.op, rhs: rhsSimp },
            { [v]: s },
            new Map()
          );
          if (!ok) sawFalse = true;
        } catch {
          // Sample outside expression domain (e.g. log(-1))
        }
      }
      if (sawFalse) return false;

      if (ast.op === '==') {
        // Verify diff(v) == 0 and d/dv(diff(v)) == 0 at well-spaced non-special points
        const diffExpr = `(${lhsSimp}) - (${rhsSimp})`;
        const b = getAssumptionBounds(v);
        const testPts = [-1.618, -0.431, 0.137, 0.713, 1.293, 2.171, 3.073].filter((pt) => {
          if (!b) return true;
          if (Number.isFinite(b.min) && (b.minInclusive ? pt < b.min : pt <= b.min)) return false;
          if (Number.isFinite(b.max) && (b.maxInclusive ? pt > b.max : pt >= b.max)) return false;
          return true;
        });
        if (testPts.length >= 3) {
          try {
            const derivExpr = casDerivative(diffExpr, v);
            let evaluated = 0;
            let allZero = true;
            for (const pt of testPts) {
              const val = Number(evaluate(diffExpr, { [v]: pt }));
              const dval = Number(evaluate(derivExpr, { [v]: pt }));
              const scale = Math.max(
                1,
                Math.abs(Number(evaluate(lhsSimp, { [v]: pt }))),
                Math.abs(Number(evaluate(rhsSimp, { [v]: pt })))
              );
              if (!Number.isFinite(val) || !Number.isFinite(dval)) continue;
              evaluated++;
              if (Math.abs(val) > 1e-11 * scale || Math.abs(dval) > 1e-10 * scale) {
                allZero = false;
                break;
              }
            }
            if (evaluated >= 3 && allZero) return true;
          } catch {
            // Fall through
          }
        }
      }
    }
  } else {
    // General boolean/relational formula in 1 or 2 variables -> exact CAD ForAll
    const freeSet = new Set<string>();
    collectFormulaVariables(ast, freeSet);
    const freeVars = [...freeSet];
    if (freeVars.length === 0) {
      return evalBoolAtPoint(ast, {}, new Map());
    }
    // Check propositional tautology first
    if (LogicalExpand(raw) === 'true') return true;
    if (freeVars.length <= 2) {
      const relDiffs = new Set<string>();
      collectRelDiffExprs(ast, relDiffs);
      const allPoly =
        relDiffs.size > 0 && [...relDiffs].every((d) => tryParseExactMPoly(d, freeVars) !== null);
      if (allPoly) {
        const guards = freeVars.map(assumptionGuardForVar).filter((g): g is string => g !== null);
        const guarded = guards.length > 0 ? `(${guards.join(' && ')}) => (${raw})` : raw;
        const allInteger = freeVars.length === 1 && hasAssumption(freeVars[0], 'integer');
        const res = ForAll(freeVars, guarded, allInteger ? Integers : 'Reals');
        if (typeof res === 'boolean') return res;
      }
    }
  }

  if (options?.unknown === 'error') {
    throw new Error(`isAlways: unable to prove or disprove '${raw}'`);
  }
  return false;
}

function formatNodeBrief(node: BoolNode): string {
  switch (node.kind) {
    case 'const':
      return node.value ? 'true' : 'false';
    case 'atom':
      return node.text;
    case 'rel':
      return `${node.lhs} ${node.op} ${node.rhs}`;
    case 'not':
      return `!(${formatNodeBrief(node.child)})`;
    case 'and':
      return `(${formatNodeBrief(node.left)}) && (${formatNodeBrief(node.right)})`;
    case 'or':
      return `(${formatNodeBrief(node.left)}) || (${formatNodeBrief(node.right)})`;
    case 'xor':
      return `(${formatNodeBrief(node.left)}) xor (${formatNodeBrief(node.right)})`;
    case 'implies':
      return `(${formatNodeBrief(node.left)}) => (${formatNodeBrief(node.right)})`;
    case 'iff':
      return `(${formatNodeBrief(node.left)}) <=> (${formatNodeBrief(node.right)})`;
  }
}
