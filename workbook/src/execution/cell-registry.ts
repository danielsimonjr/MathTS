/**
 * Pluggable cell handler registry (§5.4) + built-in v1.0 & v2.0 handlers.
 *
 * Includes:
 * - Bounded LRU compiled-expression cache for `code` and `test` cells
 * - v1.0 handlers: `code`, `test`, `data`, `markdown`, `equation`, `visualization`
 * - v2.0 handlers: `tensor` (full Einstein summation + metric/coordinate specs),
 *   `import` (safe declarative local import descriptor / injected resolver),
 *   `export` (declarative export artifact descriptor; zero disk I/O)
 */

import { parseYamlSafe } from '../document/yaml-safe.js';
import type { Cell, CellExecutionContext, CellType, ICellHandler } from '../types.js';
import { getFunctionsSync } from './lazy-functions.js';

/** Compiled MathTS expression handle returned by `compile(source)`. */
export interface CompiledExpression {
  evaluate(scope?: Record<string, unknown>): unknown;
}

const DEFAULT_COMPILE_CACHE_LIMIT = 512;

/**
 * Bounded LRU cache for compiled MathTS expressions so repeated runs skip
 * re-parsing the expression AST.
 */
export class CompiledExpressionCache {
  private readonly cache = new Map<string, CompiledExpression>();

  constructor(private readonly maxEntries = DEFAULT_COMPILE_CACHE_LIMIT) {}

  get(source: string): CompiledExpression {
    const hit = this.cache.get(source);
    if (hit !== undefined) {
      // Refresh recency
      this.cache.delete(source);
      this.cache.set(source, hit);
      return hit;
    }
    const compiled = compileSource(source);
    if (this.cache.size >= this.maxEntries) {
      const oldest = this.cache.keys().next().value;
      if (oldest !== undefined) this.cache.delete(oldest);
    }
    this.cache.set(source, compiled);
    return compiled;
  }

  get size(): number {
    return this.cache.size;
  }

  clear(): void {
    this.cache.clear();
  }
}

function compileSource(source: string): CompiledExpression {
  const { compile, evaluate } = getFunctionsSync();
  if (typeof compile === 'function') {
    return compile(source) as CompiledExpression;
  }
  return {
    evaluate: (scope?: Record<string, unknown>) => evaluate(source, scope),
  };
}

const sharedExpressionCache = new CompiledExpressionCache(DEFAULT_COMPILE_CACHE_LIMIT);

/** Compile (or retrieve cached) MathTS expression from the shared LRU cache. */
export function compileExpressionCached(source: string): CompiledExpression {
  return sharedExpressionCache.get(source);
}

/** Clear the shared compiled-expression LRU cache (mainly for benchmarks/tests). */
export function clearExpressionCache(): void {
  sharedExpressionCache.clear();
}

/** Current entry count of the shared compiled-expression LRU cache. */
export function getExpressionCacheSize(): number {
  return sharedExpressionCache.size;
}

/* -------------------------------------------------------------------------- */
/*  Tensor / Einstein Summation Evaluator                                     */
/* -------------------------------------------------------------------------- */

interface DenseTensor {
  shape: number[];
  data: Float64Array;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function unwrapTensorInput(raw: unknown): unknown {
  if (raw === null || raw === undefined) return raw;
  if (typeof raw === 'number') return raw;
  if (Array.isArray(raw)) return raw;
  if (
    raw instanceof Float64Array ||
    raw instanceof Float32Array ||
    raw instanceof Int32Array ||
    raw instanceof Uint32Array ||
    raw instanceof Int16Array ||
    raw instanceof Uint16Array ||
    raw instanceof Int8Array ||
    raw instanceof Uint8Array ||
    raw instanceof Uint8ClampedArray
  ) {
    return Array.from(raw);
  }
  if (typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (typeof obj.toArray === 'function') {
      return (obj.toArray as () => unknown)();
    }
    if (obj.components !== undefined) return unwrapTensorInput(obj.components);
    if (obj.values !== undefined) return unwrapTensorInput(obj.values);
    if (obj.metric !== undefined) return unwrapTensorInput(obj.metric);
  }
  return raw;
}

function evalScalarLeaf(leaf: unknown, scope: Record<string, unknown>): number {
  if (typeof leaf === 'number') {
    if (!Number.isFinite(leaf)) throw new Error(`Tensor element must be finite, got ${leaf}`);
    return leaf;
  }
  if (typeof leaf === 'string') {
    const val = compileExpressionCached(leaf).evaluate({ ...scope });
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      throw new Error(`Tensor element expression "${leaf}" must evaluate to a finite number`);
    }
    return val;
  }
  throw new Error(`Unsupported tensor element type: ${typeof leaf}`);
}

function normalizeTensor(raw: unknown, scope: Record<string, unknown>): DenseTensor {
  const unwrapped = unwrapTensorInput(raw);
  if (typeof unwrapped === 'number' || typeof unwrapped === 'string') {
    return { shape: [], data: Float64Array.from([evalScalarLeaf(unwrapped, scope)]) };
  }
  if (!Array.isArray(unwrapped)) {
    throw new Error(`Expected numeric scalar or array for tensor value, got ${typeof unwrapped}`);
  }

  // Infer uniform shape recursively and flatten in row-major order.
  const inferShape = (node: unknown): number[] => {
    if (!Array.isArray(node)) return [];
    if (node.length === 0) return [0];
    const first = inferShape(node[0]);
    for (let i = 1; i < node.length; i++) {
      const sub = inferShape(node[i]);
      if (sub.length !== first.length || sub.some((d, k) => d !== first[k])) {
        throw new Error('Ragged array is not a valid rectangular tensor');
      }
    }
    return [node.length, ...first];
  };

  const shape = inferShape(unwrapped);
  const total = shape.reduce((a, b) => a * b, 1);
  const data = new Float64Array(total);
  let cursor = 0;

  const fill = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const item of node) fill(item);
    } else {
      data[cursor++] = evalScalarLeaf(node, scope);
    }
  };
  fill(unwrapped);
  return { shape, data };
}

function unflattenTensor(tensor: DenseTensor): unknown {
  if (tensor.shape.length === 0) {
    return tensor.data[0] ?? 0;
  }
  const build = (dim: number, offset: number, stride: number): unknown[] => {
    const size = tensor.shape[dim]!;
    if (dim === tensor.shape.length - 1) {
      const row = new Array<number>(size);
      for (let i = 0; i < size; i++) row[i] = tensor.data[offset + i]!;
      return row;
    }
    const nextStride = stride / size;
    const out = new Array<unknown>(size);
    for (let i = 0; i < size; i++) {
      out[i] = build(dim + 1, offset + i * nextStride, nextStride);
    }
    return out;
  };
  const total = tensor.shape.reduce((a, b) => a * b, 1);
  return build(0, 0, total);
}

function computeStrides(shape: readonly number[]): number[] {
  const strides = new Array<number>(shape.length);
  let stride = 1;
  for (let i = shape.length - 1; i >= 0; i--) {
    strides[i] = stride;
    stride *= shape[i]!;
  }
  return strides;
}

type EinsteinToken =
  | { kind: 'number'; value: number }
  | { kind: 'ref'; name: string; indices: string[] }
  | { kind: 'op'; value: '+' | '-' | '*' | '/' }
  | { kind: 'lparen' }
  | { kind: 'rparen' };

function splitIndexGroup(group: string): string[] {
  const trimmed = group.trim();
  if (!trimmed) return [];
  if (trimmed.includes(',')) {
    return trimmed
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (/\s/.test(trimmed)) {
    return trimmed.split(/\s+/).filter(Boolean);
  }
  return Array.from(trimmed);
}

const IDENT_CHAR_RE = /[\p{L}\p{N}_]/u;
const SINGLE_INDEX_CHAR_RE = /[\p{L}\p{N}]/u;

function parseIndexedRefAt(
  input: string,
  start: number,
  scope: Record<string, unknown>,
  isLhs: boolean
): { name: string; indices: string[]; end: number } {
  let pos = start;
  let rawIdent = '';
  while (pos < input.length && IDENT_CHAR_RE.test(input[pos]!)) {
    rawIdent += input[pos]!;
    pos++;
  }

  const indices: string[] = [];

  // Handle trailing `_{...}` or `^{...}` immediately following identifier
  // Note: `_` was consumed into `rawIdent` if followed by `{`!
  const parseTrailingGroups = (): void => {
    while (pos < input.length) {
      const ch = input[pos]!;
      if (ch === '{' && rawIdent.endsWith('_')) {
        rawIdent = rawIdent.slice(0, -1);
        const close = input.indexOf('}', pos + 1);
        if (close === -1) throw new Error(`Unclosed index brace in "${input}"`);
        indices.push(...splitIndexGroup(input.slice(pos + 1, close)));
        pos = close + 1;
        continue;
      }
      if (ch === '_' || ch === '^') {
        pos++;
        if (pos < input.length && input[pos] === '{') {
          const close = input.indexOf('}', pos + 1);
          if (close === -1) throw new Error(`Unclosed index brace in "${input}"`);
          indices.push(...splitIndexGroup(input.slice(pos + 1, close)));
          pos = close + 1;
        } else if (pos < input.length && SINGLE_INDEX_CHAR_RE.test(input[pos]!)) {
          indices.push(input[pos]!);
          pos++;
        } else {
          throw new Error(`Expected index after "${ch}" in "${input}"`);
        }
        continue;
      }
      break;
    }
  };

  parseTrailingGroups();

  // If no explicit brace/caret indices were found, check subscript form `v_i` / `M_ij`
  // when `rawIdent` is NOT itself a direct key in scope (or when parsing LHS).
  if (indices.length === 0 && rawIdent.includes('_')) {
    const exactInScope = !isLhs && Object.prototype.hasOwnProperty.call(scope, rawIdent);
    if (!exactInScope) {
      const splitAt = rawIdent.lastIndexOf('_');
      const base = rawIdent.slice(0, splitAt);
      const tail = rawIdent.slice(splitAt + 1);
      if (base.length > 0 && tail.length > 0) {
        if (isLhs || Object.prototype.hasOwnProperty.call(scope, base)) {
          rawIdent = base;
          indices.push(...splitIndexGroup(tail));
        }
      }
    }
  }

  return { name: rawIdent, indices, end: pos };
}

function tokenizeEinstein(input: string, scope: Record<string, unknown>): EinsteinToken[] {
  const tokens: EinsteinToken[] = [];
  let pos = 0;

  while (pos < input.length) {
    const ch = input[pos]!;
    if (/\s/.test(ch)) {
      pos++;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/') {
      tokens.push({ kind: 'op', value: ch });
      pos++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ kind: 'lparen' });
      pos++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ kind: 'rparen' });
      pos++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      const slice = input.slice(pos);
      const match = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(slice);
      if (!match) throw new Error(`Invalid numeric literal at "${slice.slice(0, 12)}"`);
      tokens.push({ kind: 'number', value: Number(match[0]) });
      pos += match[0].length;
      continue;
    }
    if (IDENT_CHAR_RE.test(ch)) {
      const ref = parseIndexedRefAt(input, pos, scope, false);
      tokens.push({ kind: 'ref', name: ref.name, indices: ref.indices });
      pos = ref.end;
      continue;
    }
    throw new Error(`Unexpected character "${ch}" in tensor expression "${input}"`);
  }

  return tokens;
}

interface ProductFactor {
  name: string;
  indices: string[];
}

interface ProductTerm {
  coeff: number;
  factors: ProductFactor[];
}

function parseEinsteinSumOfProducts(tokens: EinsteinToken[]): ProductTerm[] {
  let cursor = 0;

  const peek = (): EinsteinToken | undefined => tokens[cursor];
  const next = (): EinsteinToken | undefined => tokens[cursor++];

  const parseExpr = (): ProductTerm[] => {
    let terms = parseTerm();
    while (true) {
      const tok = peek();
      if (tok?.kind === 'op' && (tok.value === '+' || tok.value === '-')) {
        next();
        const rhs = parseTerm();
        if (tok.value === '-') {
          for (const t of rhs) terms.push({ coeff: -t.coeff, factors: t.factors });
        } else {
          terms = terms.concat(rhs);
        }
      } else {
        break;
      }
    }
    return terms;
  };

  const multiplyTerms = (lhs: ProductTerm[], rhs: ProductTerm[]): ProductTerm[] => {
    const out: ProductTerm[] = [];
    for (const a of lhs) {
      for (const b of rhs) {
        out.push({
          coeff: a.coeff * b.coeff,
          factors: [...a.factors, ...b.factors],
        });
      }
    }
    return out;
  };

  const parseTerm = (): ProductTerm[] => {
    let acc = parseUnary();
    while (true) {
      const tok = peek();
      if (tok?.kind === 'op' && (tok.value === '*' || tok.value === '/')) {
        next();
        const rhs = parseUnary();
        if (tok.value === '*') {
          acc = multiplyTerms(acc, rhs);
        } else {
          if (rhs.length !== 1 || rhs[0]!.factors.length > 0) {
            throw new Error('Tensor division is only supported by a non-zero scalar literal');
          }
          const denom = rhs[0]!.coeff;
          if (denom === 0) throw new Error('Division by zero in tensor expression');
          acc = acc.map((t) => ({ coeff: t.coeff / denom, factors: t.factors }));
        }
      } else {
        break;
      }
    }
    return acc;
  };

  const parseUnary = (): ProductTerm[] => {
    const tok = peek();
    if (tok?.kind === 'op' && tok.value === '+') {
      next();
      return parseUnary();
    }
    if (tok?.kind === 'op' && tok.value === '-') {
      next();
      return parseUnary().map((t) => ({ coeff: -t.coeff, factors: t.factors }));
    }
    return parsePrimary();
  };

  const parsePrimary = (): ProductTerm[] => {
    const tok = next();
    if (!tok) throw new Error('Unexpected end of tensor expression');
    if (tok.kind === 'number') {
      return [{ coeff: tok.value, factors: [] }];
    }
    if (tok.kind === 'ref') {
      return [{ coeff: 1, factors: [{ name: tok.name, indices: tok.indices }] }];
    }
    if (tok.kind === 'lparen') {
      const inner = parseExpr();
      const close = next();
      if (close?.kind !== 'rparen') {
        throw new Error('Missing closing ")" in tensor expression');
      }
      return inner;
    }
    throw new Error('Unexpected token in tensor expression');
  };

  const result = parseExpr();
  if (cursor < tokens.length) {
    throw new Error('Unexpected trailing tokens in tensor expression');
  }
  return result;
}

interface IndexedTensorResult {
  indices: string[];
  tensor: DenseTensor;
}

function contractProductTerm(
  term: ProductTerm,
  explicitOutIndices: readonly string[] | undefined,
  scope: Record<string, unknown>
): IndexedTensorResult {
  let scalarCoeff = term.coeff;
  const resolvedFactors: Array<{
    tensor: DenseTensor;
    strides: number[];
    indices: string[];
  }> = [];

  for (const factor of term.factors) {
    if (!Object.prototype.hasOwnProperty.call(scope, factor.name)) {
      throw new Error(`Undefined tensor or scalar "${factor.name}" in scope`);
    }
    const tensor = normalizeTensor(scope[factor.name], scope);
    if (factor.indices.length === 0 && tensor.shape.length === 0) {
      scalarCoeff *= tensor.data[0] ?? 0;
      continue;
    }
    if (tensor.shape.length !== factor.indices.length) {
      throw new Error(
        `Tensor "${factor.name}" has rank ${tensor.shape.length}, but ${factor.indices.length} index(es) were provided`
      );
    }
    resolvedFactors.push({
      tensor,
      strides: computeStrides(tensor.shape),
      indices: factor.indices,
    });
  }

  // Validate consistent dimension across every occurrence of each index label.
  const indexDim = new Map<string, number>();
  const indexCount = new Map<string, number>();
  const indexFirstOrder: string[] = [];

  for (const f of resolvedFactors) {
    for (let axis = 0; axis < f.indices.length; axis++) {
      const label = f.indices[axis]!;
      const dim = f.tensor.shape[axis]!;
      const existing = indexDim.get(label);
      if (existing === undefined) {
        indexDim.set(label, dim);
        indexFirstOrder.push(label);
      } else if (existing !== dim) {
        throw new Error(`Dimension mismatch for index "${label}": ${existing} vs ${dim}`);
      }
      indexCount.set(label, (indexCount.get(label) ?? 0) + 1);
    }
  }

  let outIndices: string[];
  if (explicitOutIndices !== undefined) {
    // Verify no duplicate free index on LHS and every LHS index appears on RHS.
    const seenLhs = new Set<string>();
    for (const label of explicitOutIndices) {
      if (seenLhs.has(label)) {
        throw new Error(`Duplicate index "${label}" on left-hand side`);
      }
      seenLhs.add(label);
      if (!indexDim.has(label)) {
        throw new Error(`Output index "${label}" does not appear in right-hand side term`);
      }
    }
    outIndices = [...explicitOutIndices];
  } else {
    // Standard Einstein convention: indices appearing once are free; repeated indices are summed.
    outIndices = indexFirstOrder.filter((label) => indexCount.get(label) === 1);
  }

  const outSet = new Set(outIndices);
  const sumIndices = indexFirstOrder.filter((label) => !outSet.has(label));

  const outShape = outIndices.map((label) => indexDim.get(label)!);
  const sumDims = sumIndices.map((label) => indexDim.get(label)!);
  const outTotal = outShape.reduce((a, b) => a * b, 1);
  const sumTotal = sumDims.reduce((a, b) => a * b, 1);

  const outData = new Float64Array(outTotal);
  if (outTotal === 0 || sumTotal === 0) {
    return { indices: outIndices, tensor: { shape: outShape, data: outData } };
  }

  const allLabels = [...outIndices, ...sumIndices];
  const labelSlot = new Map(allLabels.map((l, idx) => [l, idx]));
  const coords = new Int32Array(allLabels.length);

  // Precompile each factor's (slot, stride) pairs for tight inner loop.
  const compiledFactors = resolvedFactors.map((f) => ({
    data: f.tensor.data,
    slots: Int32Array.from(f.indices.map((l) => labelSlot.get(l)!)),
    strides: Int32Array.from(f.strides),
  }));

  const outRank = outIndices.length;
  const sumRank = sumIndices.length;

  for (let outFlat = 0; outFlat < outTotal; outFlat++) {
    // Decode output multi-index
    let rem = outFlat;
    for (let d = outRank - 1; d >= 0; d--) {
      const dim = outShape[d]!;
      coords[d] = rem % dim;
      rem = (rem - coords[d]!) / dim;
    }

    let acc = 0;
    for (let sumFlat = 0; sumFlat < sumTotal; sumFlat++) {
      let srem = sumFlat;
      for (let s = sumRank - 1; s >= 0; s--) {
        const dim = sumDims[s]!;
        coords[outRank + s] = srem % dim;
        srem = (srem - coords[outRank + s]!) / dim;
      }

      let prod = scalarCoeff;
      for (let fi = 0; fi < compiledFactors.length; fi++) {
        const cf = compiledFactors[fi]!;
        let offset = 0;
        for (let a = 0; a < cf.slots.length; a++) {
          offset += coords[cf.slots[a]!]! * cf.strides[a]!;
        }
        prod *= cf.data[offset]!;
      }
      acc += prod;
    }
    outData[outFlat] = acc;
  }

  return { indices: outIndices, tensor: { shape: outShape, data: outData } };
}

function evaluateEinsteinLine(
  line: string,
  scope: Record<string, unknown>
): { lhsName?: string; value: unknown } {
  // Split optional `LHS := RHS` (or `LHS = RHS` when not `==`/`!=`/`<=`/`>=`).
  let lhsStr: string | undefined;
  let rhsStr = line.trim();

  const colonAssign = line.indexOf(':=');
  if (colonAssign !== -1) {
    lhsStr = line.slice(0, colonAssign).trim();
    rhsStr = line.slice(colonAssign + 2).trim();
  } else {
    const eqMatch = /^([^=<>!]+)=(?!=)(.+)$/.exec(line);
    if (eqMatch) {
      lhsStr = eqMatch[1]!.trim();
      rhsStr = eqMatch[2]!.trim();
    }
  }

  let lhsName: string | undefined;
  let explicitOutIndices: string[] | undefined;

  if (lhsStr !== undefined) {
    const parsedLhs = parseIndexedRefAt(lhsStr, 0, scope, true);
    if (parsedLhs.end !== lhsStr.length || !parsedLhs.name) {
      throw new Error(`Invalid tensor assignment target "${lhsStr}"`);
    }
    lhsName = parsedLhs.name;
    explicitOutIndices = parsedLhs.indices;
  }

  const tokens = tokenizeEinstein(rhsStr, scope);
  const productTerms = parseEinsteinSumOfProducts(tokens);
  if (productTerms.length === 0) {
    throw new Error('Empty tensor expression');
  }

  let targetIndices = explicitOutIndices;
  let accTensor: DenseTensor | undefined;

  for (const term of productTerms) {
    const evaluated = contractProductTerm(term, targetIndices, scope);
    if (targetIndices === undefined) {
      targetIndices = evaluated.indices;
      accTensor = evaluated.tensor;
    } else if (accTensor === undefined) {
      accTensor = evaluated.tensor;
    } else {
      if (
        accTensor.shape.length !== evaluated.tensor.shape.length ||
        accTensor.shape.some((d, i) => d !== evaluated.tensor.shape[i])
      ) {
        throw new Error(
          `Shape mismatch in tensor sum: [${accTensor.shape.join(', ')}] vs [${evaluated.tensor.shape.join(', ')}]`
        );
      }
      for (let i = 0; i < accTensor.data.length; i++) {
        accTensor.data[i] = accTensor.data[i]! + evaluated.tensor.data[i]!;
      }
    }
  }

  const value = unflattenTensor(accTensor!);
  if (lhsName) {
    scope[lhsName] = value;
  }
  return { lhsName, value };
}

function hasEinsteinSyntax(source: string): boolean {
  return (
    source.includes(':=') || /[_^]\{[^}]+\}/.test(source) || /[\p{L}\p{N}][_^][\p{L}]/u.test(source)
  );
}

function looksLikeYamlTensorSpec(source: string): boolean {
  const firstLine = source
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.length > 0 && !l.startsWith('#'));
  if (!firstLine) return false;
  return /^(?:coordinates|metric|components|values|expression|einstein|contraction)\s*:(?!\s*=)/.test(
    firstLine
  );
}

function executeTensorContent(content: string, context: CellExecutionContext): unknown {
  const trimmed = content.trim();
  if (!trimmed) {
    throw new Error('Empty tensor cell');
  }

  const localScope: Record<string, unknown> = { ...context.scope };
  if (context.workbook.runtime.coordinates && !('coordinates' in localScope)) {
    localScope.coordinates = context.workbook.runtime.coordinates;
  }

  if (looksLikeYamlTensorSpec(trimmed)) {
    const parsed = parseYamlSafe(trimmed);
    if (!isPlainObject(parsed)) {
      throw new Error('Tensor YAML specification must be a mapping');
    }

    const coordinates = Array.isArray(parsed.coordinates)
      ? parsed.coordinates.map(String)
      : context.workbook.runtime.coordinates;

    let metricValue: unknown;
    if (parsed.metric !== undefined) {
      metricValue = unflattenTensor(normalizeTensor(parsed.metric, localScope));
      localScope.metric = metricValue;
      if (!('g' in localScope)) localScope.g = metricValue;
    }

    let componentsValue: unknown;
    if (parsed.components !== undefined) {
      componentsValue = unflattenTensor(normalizeTensor(parsed.components, localScope));
    } else if (parsed.values !== undefined) {
      componentsValue = unflattenTensor(normalizeTensor(parsed.values, localScope));
    }

    const exprRaw = parsed.expression ?? parsed.einstein ?? parsed.contraction;
    if (typeof exprRaw === 'string' && exprRaw.trim().length > 0) {
      return evaluateTensorScript(exprRaw, localScope);
    }

    if (componentsValue !== undefined) {
      return coordinates ? { coordinates, components: componentsValue } : componentsValue;
    }
    if (metricValue !== undefined) {
      return coordinates ? { coordinates, metric: metricValue } : metricValue;
    }
    throw new Error('Tensor YAML specification must define expression, metric, or components');
  }

  if (hasEinsteinSyntax(trimmed)) {
    return evaluateTensorScript(trimmed, localScope);
  }

  // Fallback: standard MathTS expression (e.g. `[[1, 0], [0, 1]]` or matrix algebra).
  return compileExpressionCached(trimmed).evaluate(localScope);
}

function evaluateTensorScript(script: string, scope: Record<string, unknown>): unknown {
  const lines = script
    .split(/\r?\n/)
    .map((l) => l.replace(/#.*$/, '').trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    throw new Error('Empty tensor expression');
  }

  let lastValue: unknown;
  for (const line of lines) {
    lastValue = evaluateEinsteinLine(line, scope).value;
  }
  return lastValue;
}

/* -------------------------------------------------------------------------- */
/*  Safe Path Guard for `import` and `export` Cells                           */
/* -------------------------------------------------------------------------- */

const UNSAFE_URI_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;
const IDENTIFIER_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
const FORMAT_RE = /^[a-z0-9][a-z0-9._-]*$/;

function assertSafeLocalRelativePath(pathStr: string, label: string): void {
  const trimmed = pathStr.trim();
  if (!trimmed) {
    throw new Error(`${label} path must be a non-empty string`);
  }
  if (trimmed.includes('\0')) {
    throw new Error(`Unsafe ${label} path: null bytes are disallowed`);
  }
  if (UNSAFE_URI_RE.test(trimmed)) {
    throw new Error(
      `Unsafe ${label} path "${trimmed}": URI schemes and drive paths are disallowed`
    );
  }
  if (trimmed.startsWith('/') || trimmed.startsWith('\\')) {
    throw new Error(`Unsafe ${label} path "${trimmed}": absolute paths are disallowed`);
  }
  const segments = trimmed.split(/[\\/]+/);
  if (segments.some((seg) => seg === '..')) {
    throw new Error(`Unsafe ${label} path "${trimmed}": parent traversal ("..") is disallowed`);
  }
}

/* -------------------------------------------------------------------------- */
/*  Built-in Handlers                                                         */
/* -------------------------------------------------------------------------- */

/** Built-in handler for MathTS `code` cells. */
export const codeCellHandler: ICellHandler<CompiledExpression, unknown> = {
  type: 'code',
  /** Compile a code cell expression through the bounded AST cache. */
  compile(content: string): CompiledExpression {
    return compileExpressionCached(content);
  },
  /** Evaluate a code cell in its direct dependency scope. */
  execute(cell: Cell, context: CellExecutionContext, compiled?: CompiledExpression): unknown {
    const expr = compiled ?? compileExpressionCached(cell.content);
    return expr.evaluate(context.scope);
  },
};

/** Built-in handler for boolean assertion `test` cells. */
export const testCellHandler: ICellHandler<CompiledExpression, boolean> = {
  type: 'test',
  /** Compile a test assertion expression through the bounded AST cache. */
  compile(content: string): CompiledExpression {
    return compileExpressionCached(content);
  },
  /** Evaluate a test cell and enforce a boolean result. */
  execute(cell: Cell, context: CellExecutionContext, compiled?: CompiledExpression): boolean {
    const expr = compiled ?? compileExpressionCached(cell.content);
    const result = expr.evaluate(context.scope);
    if (typeof result !== 'boolean') {
      throw new Error(`test cell must evaluate to a boolean, got ${typeof result}`);
    }
    return result;
  },
};

/** Built-in handler for structured YAML `data` cells. */
export const dataCellHandler: ICellHandler<unknown, unknown> = {
  type: 'data',
  /** Parse a data cell's YAML content using the hardened parser. */
  parse(content: string): unknown {
    return parseYamlSafe(content);
  },
  /** Return the parsed structured data value for downstream cells. */
  execute(cell: Cell): unknown {
    return parseYamlSafe(cell.content);
  },
};

/** Built-in pass-through handler for `markdown` cells. */
export const markdownCellHandler: ICellHandler<string, string> = {
  type: 'markdown',
  /** Return markdown cell source verbatim without evaluation. */
  execute(cell: Cell): string {
    return cell.content;
  },
};

/** Built-in pass-through handler for display-only `equation` cells. */
export const equationCellHandler: ICellHandler<string, string> = {
  type: 'equation',
  /** Return equation cell source verbatim without evaluation. */
  execute(cell: Cell): string {
    return cell.content;
  },
};

/** Built-in pass-through handler for `visualization` cells. */
export const visualizationCellHandler: ICellHandler<string, string> = {
  type: 'visualization',
  /** Return visualization specification verbatim without evaluation. */
  execute(cell: Cell): string {
    return cell.content;
  },
};

/** Built-in handler for v2.0 Einstein-summation `tensor` cells. */
export const tensorCellHandler: ICellHandler<unknown, unknown> = {
  type: 'tensor',
  /** Evaluate Einstein-notation contractions or structured tensor definitions. */
  execute(cell: Cell, context: CellExecutionContext): unknown {
    return executeTensorContent(cell.content, context);
  },
};

/** Structured result returned by evaluating a v2.0 `import` cell. */
export interface ImportDescriptor {
  from: string;
  symbols: string[];
  resolved: boolean;
  exports?: unknown;
}

/** Built-in handler for v2.0 declarative `import` cells. */
export const importCellHandler: ICellHandler<unknown, ImportDescriptor> = {
  type: 'import',
  /** Validate a local relative import spec and optionally resolve via context callback. */
  async execute(cell: Cell, context: CellExecutionContext): Promise<ImportDescriptor> {
    const trimmed = cell.content.trim();
    if (!trimmed) {
      throw new Error(`Cell "${cell.id}": import cell content cannot be empty`);
    }

    const parsed = parseYamlSafe(trimmed);
    let from: string;
    let symbols: string[] = [];

    if (typeof parsed === 'string') {
      from = parsed.trim();
    } else if (isPlainObject(parsed)) {
      if (typeof parsed.from !== 'string') {
        throw new Error(`Cell "${cell.id}": import spec requires a string "from" path`);
      }
      from = parsed.from.trim();
      if (parsed.symbols !== undefined) {
        if (!Array.isArray(parsed.symbols)) {
          throw new Error(`Cell "${cell.id}": import "symbols" must be a list of identifiers`);
        }
        symbols = parsed.symbols.map((s) => {
          const name = String(s);
          if (!IDENTIFIER_RE.test(name)) {
            throw new Error(`Cell "${cell.id}": invalid import symbol "${name}"`);
          }
          return name;
        });
      }
    } else {
      throw new Error(`Cell "${cell.id}": import cell must be a mapping or relative path string`);
    }

    assertSafeLocalRelativePath(from, 'import');

    if (context.importResolver) {
      const resolvedExports = await context.importResolver({ from, symbols, cell });
      return { from, symbols, resolved: true, exports: resolvedExports };
    }

    return { from, symbols, resolved: false };
  },
};

/** Structured artifact descriptor returned by evaluating a v2.0 `export` cell. */
export interface ExportDescriptor {
  format: string;
  target: string;
  sourceCell?: string;
  ready: true;
  options?: Record<string, unknown>;
}

/** Built-in handler for v2.0 declarative `export` cells. */
export const exportCellHandler: ICellHandler<unknown, ExportDescriptor> = {
  type: 'export',
  /** Validate an export specification without writing to disk during evaluation. */
  execute(cell: Cell, context: CellExecutionContext): ExportDescriptor {
    const trimmed = cell.content.trim();
    if (!trimmed) {
      throw new Error(`Cell "${cell.id}": export cell content cannot be empty`);
    }

    const parsed = parseYamlSafe(trimmed);
    if (!isPlainObject(parsed)) {
      throw new Error(`Cell "${cell.id}": export spec must be a YAML mapping`);
    }

    if (typeof parsed.format !== 'string' || !FORMAT_RE.test(parsed.format.trim().toLowerCase())) {
      throw new Error(`Cell "${cell.id}": export spec requires a valid "format"`);
    }
    const format = parsed.format.trim().toLowerCase();

    if (typeof parsed.target !== 'string') {
      throw new Error(`Cell "${cell.id}": export spec requires a string "target"`);
    }
    const target = parsed.target.trim();
    assertSafeLocalRelativePath(target, 'export');

    let sourceCell: string | undefined;
    if (parsed.source !== undefined) {
      if (typeof parsed.source !== 'string' || !IDENTIFIER_RE.test(parsed.source)) {
        throw new Error(`Cell "${cell.id}": export "source" must be a valid cell identifier`);
      }
      sourceCell = parsed.source;
      const inDeps = cell.dependsOn?.includes(sourceCell) ?? false;
      const inScope = Object.prototype.hasOwnProperty.call(context.scope, sourceCell);
      if (!inDeps && !inScope) {
        throw new Error(
          `Cell "${cell.id}": export source "${sourceCell}" must be listed in depends_on`
        );
      }
    } else if (cell.dependsOn && cell.dependsOn.length > 0) {
      sourceCell = cell.dependsOn[0];
    }

    const descriptor: ExportDescriptor = {
      format,
      target,
      sourceCell,
      ready: true,
    };
    if (isPlainObject(parsed.options)) {
      descriptor.options = parsed.options;
    }
    return descriptor;
  },
};

/* -------------------------------------------------------------------------- */
/*  CellHandlerRegistry                                                       */
/* -------------------------------------------------------------------------- */

/** Registry mapping workbook cell types to pluggable execution handlers. */
export class CellHandlerRegistry {
  private readonly handlers = new Map<CellType, ICellHandler>();

  register(handler: ICellHandler): this {
    this.handlers.set(handler.type, handler);
    return this;
  }

  get(type: CellType): ICellHandler | undefined {
    return this.handlers.get(type);
  }

  has(type: CellType): boolean {
    return this.handlers.has(type);
  }

  list(): CellType[] {
    return [...this.handlers.keys()];
  }
}

/**
 * Create a {@link CellHandlerRegistry} pre-populated with all built-in v1.0
 * and v2.0 cell handlers (`code`, `test`, `data`, `markdown`, `equation`,
 * `visualization`, `tensor`, `import`, `export`).
 */
export function createDefaultCellRegistry(): CellHandlerRegistry {
  return new CellHandlerRegistry()
    .register(codeCellHandler)
    .register(testCellHandler)
    .register(dataCellHandler)
    .register(markdownCellHandler)
    .register(equationCellHandler)
    .register(visualizationCellHandler)
    .register(tensorCellHandler)
    .register(importCellHandler)
    .register(exportCellHandler);
}
