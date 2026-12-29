/**
 * Einstein summation (`einsum`) and contraction path planning (`einsumPath`)
 * for `@danielsimonjr/mathts-tensor`.
 *
 * Supports:
 * - Structured {@link EinsumSpec} (backward-compatible zero-overhead path).
 * - Full NumPy 2.5.5 subscript strings: explicit (`'ij,jk->ik'`), implicit
 *   (`'ij,jk'`, `'ji'`, `'ii'`), ellipsis with broadcasting (`'...ij,...jk->...ik'`),
 *   repeated-index diagonals and traces (`'ii->i'`, `'ii->'`, `'iii->i'`),
 *   marginal sums (`'ij->i'`), Hadamard/hyperedges (`'i,i,i->'`), scalar operands,
 *   size-1 label broadcasting, and all 14 tensor dtypes including complex/bigint.
 * - Pairwise contraction planning (`einsumPath`) with `'greedy'`, `'optimal'`,
 *   `'auto'`, and `false` modes.
 *
 * Kept free of `Tensor.ts` imports via {@link TypedKernelConstructor}.
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  allocTypedArray,
  isBigIntDtype,
  isComplexDtype,
  promoteManyDtypes,
  readLogicalElement,
  scalarToBool,
  scalarToNumber,
  writeLogicalElement,
  type TensorScalarValue,
} from './dtype-core.js';
import type {
  DenseOperand,
  KernelConstructor,
  TypedKernelConstructor,
  TypedOperand,
} from './kernel-types.js';
import { broadcastShape } from './broadcasting.js';
import {
  couldMeetGemmThreshold,
  isGemmLoweringEnabled,
  tryBinaryEinsumGemm,
} from './einsum-gemm.js';

/**
 * Describes an einsum contraction for `Tensor.einsum`: contracted axis pairs and output (free) axes.
 * Each contraction pair names two operand axes that must have the same size, or `einsum` throws.
 * Every axis of an operand with rank >= 1 must occur in the spec, or `einsum` throws.
 */
export interface EinsumSpec {
  readonly contractions: ReadonlyArray<{
    readonly pair: readonly [readonly [number, number], readonly [number, number]];
  }>;
  readonly free: ReadonlyArray<{ readonly operand: number; readonly axis: number }>;
}

/** Contraction path optimization strategy for `einsum` and `einsumPath`. */
export type EinsumOptimizeMode = boolean | 'greedy' | 'optimal' | 'auto';

/** Options for {@link einsumPathKernel} / `einsumPath`. */
export interface EinsumPathOptions {
  /** Optimization strategy: `'greedy'` (default), `'optimal'`, `'auto'`, `true`, or `false`. */
  readonly optimize?: EinsumOptimizeMode;
}

/** Options for string-subscript `einsum`. */
export interface EinsumOptions {
  /** Optimization strategy or a precomputed {@link EinsumPathResult}. Defaults to `'auto'` for >= 3 operands. */
  readonly optimize?: EinsumOptimizeMode | EinsumPathResult;
}

/** Per-step metadata recorded in an {@link EinsumPathResult}. */
export interface EinsumPathStep {
  /** Operand indices popped from the working list (NumPy `einsum_path` convention). */
  readonly indices: ReadonlyArray<number>;
  /** Subscript string for this contraction step (e.g. `'ij,jk->ik'`). */
  readonly einsumStr: string;
  /** Shapes of the operands consumed by this step. */
  readonly inputShapes: ReadonlyArray<ReadonlyArray<number>>;
  /** Shape of the intermediate or final tensor produced by this step. */
  readonly outputShape: ReadonlyArray<number>;
  /** Estimated floating-point operations for this step. */
  readonly flops: number;
  /** Element count of the produced intermediate tensor. */
  readonly intermediateSize: number;
  /** Number of distinct index labels in this step (tensor order). */
  readonly scaling: number;
}

/** Contraction path and cost breakdown returned by `einsumPath` (NumPy `einsum_path`). */
export interface EinsumPathResult {
  /** Sequence of operand-index tuples in NumPy dynamic-pop indexing convention. */
  readonly path: ReadonlyArray<ReadonlyArray<number>>;
  /** Detailed per-step contraction schedule. */
  readonly steps: ReadonlyArray<EinsumPathStep>;
  /** FLOP cost of evaluating all operands simultaneously without intermediate contractions. */
  readonly naiveCost: number;
  /** Total FLOP cost along the chosen contraction path. */
  readonly optCost: number;
  /** Theoretical FLOP speedup (`naiveCost / Math.max(1, optCost)`). */
  readonly speedup: number;
  /** Number of unique indices in the unoptimized contraction. */
  readonly naiveScaling: number;
  /** Maximum number of unique indices in any single step of the optimized path. */
  readonly optScaling: number;
  /** Maximum element count of any produced intermediate tensor. */
  readonly largestIntermediate: number;
  /** Final output shape of the contraction. */
  readonly outputShape: ReadonlyArray<number>;
  /** Complete normalized subscript string. */
  readonly subscripts: string;
  /** NumPy-style formatted summary report of the contraction path. */
  toString(): string;
}

function isFloat64DenseOperand(operand: DenseOperand): boolean {
  return !('dtype' in operand) || (operand as { readonly dtype?: string }).dtype === 'float64';
}

function tryEinsumSpecGemm(
  spec: EinsumSpec,
  operands: ReadonlyArray<DenseOperand>,
  freeSizes: ReadonlyArray<number>,
  contractSizes: ReadonlyArray<number>,
  inStrides: ReadonlyArray<ReadonlyArray<number>>,
  sizeOf: (shape: ReadonlyArray<number>) => number
): Float64Array | null {
  const opA = operands[0]!;
  const opB = operands[1]!;
  if (
    !isGemmLoweringEnabled() ||
    !isFloat64DenseOperand(opA) ||
    !isFloat64DenseOperand(opB) ||
    !couldMeetGemmThreshold(sizeOf(opA.shape), sizeOf(opB.shape), sizeOf(freeSizes))
  ) {
    return null;
  }

  const nFree = freeSizes.length;
  const nCon = contractSizes.length;
  const labelsA = new Array<number>(opA.shape.length);
  const labelsB = new Array<number>(opB.shape.length);
  const outputLabels = new Array<number>(nFree);
  const labelDims = new Array<number>(nFree + nCon);

  for (let v = 0; v < nFree; v++) {
    const fa = spec.free[v]!;
    outputLabels[v] = v;
    labelDims[v] = freeSizes[v]!;
    if (fa.operand === 0) labelsA[fa.axis] = v;
    else labelsB[fa.axis] = v;
  }

  for (let c = 0; c < nCon; c++) {
    const [[oa, axa], [ob, axb]] = spec.contractions[c]!.pair;
    if (oa === ob) return null;
    const id = nFree + c;
    labelDims[id] = contractSizes[c]!;
    if (oa === 0) {
      labelsA[axa] = id;
      labelsB[axb] = id;
    } else {
      labelsA[axb] = id;
      labelsB[axa] = id;
    }
  }

  return tryBinaryEinsumGemm(
    { shape: opA.shape, offset: 0, strides: inStrides[0]!, buffer: opA.data },
    { shape: opB.shape, offset: 0, strides: inStrides[1]!, buffer: opB.data },
    labelsA,
    labelsB,
    outputLabels,
    labelDims,
    true
  );
}

/** Evaluate a structured {@link EinsumSpec} contraction over dense float64 operands. */
export function einsumSpecKernel<T>(
  Tensor: KernelConstructor<T>,
  spec: EinsumSpec,
  operands: DenseOperand[]
): T {
  const nOps = operands.length;
  const seenRefs = new Set<string>();
  const checkRef = (what: string, operand: number, axis: number): void => {
    if (!Number.isInteger(operand) || operand < 0 || operand >= nOps) {
      throw new Error(
        `Tensor.einsum: ${what} references operand ${operand}, but only ${nOps} operand(s) were given`
      );
    }
    const rank = operands[operand]!.shape.length;
    if (!Number.isInteger(axis) || axis < 0 || axis >= rank) {
      throw new Error(
        `Tensor.einsum: ${what} references axis ${axis} of operand ${operand}, which has rank ${rank}`
      );
    }
    const ref = operand + ':' + axis;
    if (seenRefs.has(ref)) {
      throw new Error(
        `Tensor.einsum: ${what} references axis ${axis} of operand ${operand} a second time; each operand axis may appear once`
      );
    }
    seenRefs.add(ref);
  };
  spec.free.forEach((fa, v) => checkRef(`free[${v}]`, fa.operand, fa.axis));
  spec.contractions.forEach((c, v) => {
    checkRef(`contractions[${v}] (first)`, c.pair[0][0], c.pair[0][1]);
    checkRef(`contractions[${v}] (second)`, c.pair[1][0], c.pair[1][1]);
  });

  const inStrides = operands.map((o) => Tensor.rowMajorStrides(o.shape));
  const freeSizes = spec.free.map((fa) => operands[fa.operand]!.shape[fa.axis]!);
  const contractSizes = spec.contractions.map((c) => {
    const [[oa, axa], [ob, axb]] = c.pair;
    const sa = operands[oa]!.shape[axa]!;
    const sb = operands[ob]!.shape[axb]!;
    if (sa !== sb) {
      throw new Error(`Tensor.einsum: contraction pair size mismatch`);
    }
    return sa;
  });
  for (let o = 0; o < nOps; o++) {
    if (operands[o]!.shape.length === 0) continue;
    const covered = new Set<number>();
    spec.free.forEach((fa) => {
      if (fa.operand === o) covered.add(fa.axis);
    });
    spec.contractions.forEach((c) => {
      const [[oa, axa], [ob, axb]] = c.pair;
      if (oa === o) covered.add(axa);
      if (ob === o) covered.add(axb);
    });
    if (covered.size !== operands[o]!.shape.length) {
      throw new Error(`Tensor.einsum: operand ${o} has axes not referenced by the spec`);
    }
  }

  if (nOps === 2 && spec.contractions.length > 0 && spec.free.length > 0) {
    const gemmOut = tryEinsumSpecGemm(
      spec,
      operands,
      freeSizes,
      contractSizes,
      inStrides,
      Tensor.sizeOf
    );
    if (gemmOut !== null) {
      return new Tensor(freeSizes, gemmOut);
    }
  }

  const out = new Float64Array(Tensor.sizeOf(freeSizes));

  const nFree = freeSizes.length;
  const nCon = contractSizes.length;
  const freeContrib: number[][] = operands.map(() => new Array<number>(nFree).fill(0));
  const conContrib: number[][] = operands.map(() => new Array<number>(nCon).fill(0));
  spec.free.forEach((fa, v) => {
    freeContrib[fa.operand]![v]! += inStrides[fa.operand]![fa.axis]!;
  });
  spec.contractions.forEach((c, v) => {
    const [[oa, axa], [ob, axb]] = c.pair;
    conContrib[oa]![v]! += inStrides[oa]![axa]!;
    conContrib[ob]![v]! += inStrides[ob]![axb]!;
  });

  const outSize = out.length;
  const conSize = Tensor.sizeOf(contractSizes);
  const datas = operands.map((o) => o.data);
  const base = new Array<number>(nOps).fill(0);
  const cur = new Array<number>(nOps).fill(0);
  const freeCoords = new Array<number>(nFree).fill(0);
  const conCoords = new Array<number>(nCon).fill(0);

  for (let outN = 0; outN < outSize; outN++) {
    for (let o = 0; o < nOps; o++) cur[o] = base[o]!;
    conCoords.fill(0);
    let acc = 0;
    for (let cn = 0; cn < conSize; cn++) {
      let product = 1;
      for (let o = 0; o < nOps; o++) product *= datas[o]![cur[o]!]!;
      acc += product;
      for (let k = nCon - 1; k >= 0; k--) {
        if (++conCoords[k]! < contractSizes[k]!) {
          for (let o = 0; o < nOps; o++) cur[o]! += conContrib[o]![k]!;
          break;
        }
        for (let o = 0; o < nOps; o++) cur[o]! -= conContrib[o]![k]! * (contractSizes[k]! - 1);
        conCoords[k] = 0;
      }
    }
    out[outN] = acc;
    for (let k = nFree - 1; k >= 0; k--) {
      if (++freeCoords[k]! < freeSizes[k]!) {
        for (let o = 0; o < nOps; o++) base[o]! += freeContrib[o]![k]!;
        break;
      }
      for (let o = 0; o < nOps; o++) base[o]! -= freeContrib[o]![k]! * (freeSizes[k]! - 1);
      freeCoords[k] = 0;
    }
  }
  return new Tensor(freeSizes, out);
}

// ---------------------------------------------------------------------------
// Subscript string parser (NumPy 2.5.5 semantics)
// ---------------------------------------------------------------------------

interface ParsedTokenTerm {
  readonly prefix: string[];
  readonly hasEllipsis: boolean;
  readonly suffix: string[];
}

interface ParsedEinsumString {
  /** Per-operand list of internal integer label IDs (length === operand rank). */
  readonly inputLabels: number[][];
  /** Output list of internal integer label IDs (length === output rank). */
  readonly outputLabels: number[];
  /** Dimension size of each internal label ID (after size-1 / ellipsis broadcasting). */
  readonly labelDims: number[];
  /** Human-readable display symbol for each internal label ID. */
  readonly labelNames: string[];
  /** Normalized explicit subscript string (for display / path reporting). */
  readonly normalizedSubscripts: string;
}

const VALID_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

function isAsciiLetter(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
}

function parseSubscriptTerm(raw: string, where: string): ParsedTokenTerm {
  const s = raw.replace(/\s+/g, '');
  const prefix: string[] = [];
  const suffix: string[] = [];
  let hasEllipsis = false;
  let i = 0;
  while (i < s.length) {
    const ch = s[i]!;
    if (ch === '.') {
      if (s.slice(i, i + 3) !== '...') {
        throw new Error(`einsum: invalid ellipsis in ${where} (${JSON.stringify(raw)})`);
      }
      if (hasEllipsis) {
        throw new Error(`einsum: multiple ellipses in ${where} (${JSON.stringify(raw)})`);
      }
      hasEllipsis = true;
      i += 3;
      continue;
    }
    if (!isAsciiLetter(ch)) {
      throw new Error(
        `einsum: invalid subscript character ${JSON.stringify(ch)} in ${where} (${JSON.stringify(raw)})`
      );
    }
    if (hasEllipsis) suffix.push(ch);
    else prefix.push(ch);
    i++;
  }
  return { prefix, hasEllipsis, suffix };
}

function parseEinsumSubscripts(
  subscripts: string,
  shapes: ReadonlyArray<ReadonlyArray<number>>
): ParsedEinsumString {
  if (typeof subscripts !== 'string') {
    throw new TypeError('einsum: subscripts must be a string or EinsumSpec');
  }
  const arrowParts = subscripts.split('->');
  if (arrowParts.length > 2) {
    throw new Error(
      `einsum: subscript string may contain at most one '->': ${JSON.stringify(subscripts)}`
    );
  }
  const isExplicit = arrowParts.length === 2;
  const lhsRaw = arrowParts[0]!;
  const rhsRaw = isExplicit ? arrowParts[1]! : null;

  const rawInputTerms = lhsRaw.split(',');
  if (rawInputTerms.length !== shapes.length) {
    throw new Error(
      `einsum: number of operands (${shapes.length}) does not match subscript inputs (${rawInputTerms.length})`
    );
  }

  const parsedInputs = rawInputTerms.map((term, idx) =>
    parseSubscriptTerm(term, `input operand ${idx}`)
  );
  const parsedOutput = rhsRaw !== null ? parseSubscriptTerm(rhsRaw, 'output subscript') : null;

  // Determine ellipsis shapes across all inputs and broadcast them.
  let anyInputEllipsis = false;
  let broadcastEllipsis: number[] = [];
  const inputEllipsisDims: number[][] = [];
  const usedLetters = new Set<string>();

  for (let o = 0; o < shapes.length; o++) {
    const term = parsedInputs[o]!;
    const shape = shapes[o]!;
    const explicitCount = term.prefix.length + term.suffix.length;
    for (const ch of term.prefix) usedLetters.add(ch);
    for (const ch of term.suffix) usedLetters.add(ch);

    if (term.hasEllipsis) {
      anyInputEllipsis = true;
      if (explicitCount > shape.length) {
        throw new Error(
          `einsum: operand ${o} has rank ${shape.length}, fewer than the ${explicitCount} explicit subscript(s)`
        );
      }
      const ellLen = shape.length - explicitCount;
      const ellDims = shape.slice(term.prefix.length, term.prefix.length + ellLen);
      inputEllipsisDims.push(ellDims);
      broadcastEllipsis = broadcastShape(broadcastEllipsis, ellDims);
    } else {
      if (explicitCount !== shape.length) {
        throw new Error(
          `einsum: operand ${o} has rank ${shape.length}, expected ${explicitCount} from subscript ${JSON.stringify(rawInputTerms[o])}`
        );
      }
      inputEllipsisDims.push([]);
    }
  }

  // Assign integer IDs to explicit letters and to each broadcasted ellipsis axis.
  const letterToId = new Map<string, number>();
  const labelNames: string[] = [];
  const labelDims: number[] = [];
  const letterCounts = new Map<string, number>();

  const getOrCreateLetterId = (ch: string): number => {
    let id = letterToId.get(ch);
    if (id === undefined) {
      id = labelNames.length;
      letterToId.set(ch, id);
      labelNames.push(ch);
      labelDims.push(-1);
    }
    return id;
  };

  // Pick unused letters for ellipsis display names (fallback to `e0`, `e1`, ... if exhausted).
  const freeDisplayLetters: string[] = [];
  for (let i = 0; i < VALID_LETTERS.length; i++) {
    const ch = VALID_LETTERS[i]!;
    if (!usedLetters.has(ch)) freeDisplayLetters.push(ch);
  }
  const ellipsisIds: number[] = [];
  for (let e = 0; e < broadcastEllipsis.length; e++) {
    const id = labelNames.length;
    const disp = e < freeDisplayLetters.length ? freeDisplayLetters[e]! : `e${e}`;
    labelNames.push(disp);
    labelDims.push(broadcastEllipsis[e]!);
    ellipsisIds.push(id);
  }

  // Build per-operand integer label sequences and validate/broadcast label dimensions.
  const inputLabels: number[][] = [];
  for (let o = 0; o < shapes.length; o++) {
    const term = parsedInputs[o]!;
    const shape = shapes[o]!;
    const ellDims = inputEllipsisDims[o]!;
    const ellStart = broadcastEllipsis.length - ellDims.length;
    const labels: number[] = [];

    let axis = 0;
    for (const ch of term.prefix) {
      const id = getOrCreateLetterId(ch);
      letterCounts.set(ch, (letterCounts.get(ch) ?? 0) + 1);
      labels.push(id);
      bindLabelDim(labelDims, id, shape[axis]!, ch);
      axis++;
    }
    for (let e = 0; e < ellDims.length; e++) {
      labels.push(ellipsisIds[ellStart + e]!);
      axis++;
    }
    for (const ch of term.suffix) {
      const id = getOrCreateLetterId(ch);
      letterCounts.set(ch, (letterCounts.get(ch) ?? 0) + 1);
      labels.push(id);
      bindLabelDim(labelDims, id, shape[axis]!, ch);
      axis++;
    }
    inputLabels.push(labels);
  }

  // Determine output labels (explicit or implicit).
  const outputLabels: number[] = [];
  if (parsedOutput !== null) {
    if (parsedOutput.hasEllipsis && !anyInputEllipsis) {
      // NumPy allows '...' in output with 0 broadcast dims even if no input had '...'
    }
    if (!parsedOutput.hasEllipsis && broadcastEllipsis.length > 0) {
      throw new Error(
        `einsum: output has ${broadcastEllipsis.length} broadcasted ellipsis dimension(s) but output subscript lacks '...'`
      );
    }
    const seenOut = new Set<string>();
    const pushOutLetter = (ch: string): void => {
      if (seenOut.has(ch)) {
        throw new Error(`einsum: output subscript contains repeated label ${JSON.stringify(ch)}`);
      }
      const id = letterToId.get(ch);
      if (id === undefined) {
        throw new Error(
          `einsum: output subscript label ${JSON.stringify(ch)} does not appear in any input`
        );
      }
      seenOut.add(ch);
      outputLabels.push(id);
    };
    for (const ch of parsedOutput.prefix) pushOutLetter(ch);
    if (parsedOutput.hasEllipsis) {
      for (const eid of ellipsisIds) outputLabels.push(eid);
    }
    for (const ch of parsedOutput.suffix) pushOutLetter(ch);
  } else {
    // Implicit mode: broadcasted ellipsis first, then letters appearing exactly once in ASCII order.
    for (const eid of ellipsisIds) outputLabels.push(eid);
    const singletons = [...letterCounts.entries()]
      .filter(([, count]) => count === 1)
      .map(([ch]) => ch)
      .sort((a, b) => a.charCodeAt(0) - b.charCodeAt(0));
    for (const ch of singletons) {
      outputLabels.push(letterToId.get(ch)!);
    }
  }

  const normalizedInputs = inputLabels.map((lbls) => lbls.map((id) => labelNames[id]!).join(''));
  const normalizedOut = outputLabels.map((id) => labelNames[id]!).join('');
  const normalizedSubscripts = `${normalizedInputs.join(',')}->${normalizedOut}`;

  return {
    inputLabels,
    outputLabels,
    labelDims,
    labelNames,
    normalizedSubscripts,
  };
}

function bindLabelDim(labelDims: number[], id: number, dim: number, ch: string): void {
  const existing = labelDims[id]!;
  if (existing === -1) {
    labelDims[id] = dim;
    return;
  }
  if (existing === dim) return;
  if (existing === 1) {
    labelDims[id] = dim;
    return;
  }
  if (dim === 1) return;
  throw new Error(
    `einsum: dimension mismatch for subscript '${ch}': size ${existing} vs size ${dim}`
  );
}

// ---------------------------------------------------------------------------
// General multi-dtype direct einsum evaluator (handles diagonals, hyperedges,
// broadcasting, scalar operands, zero-size dims, all 14 dtypes)
// ---------------------------------------------------------------------------

function executeDirectContraction<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  operands: ReadonlyArray<TypedOperand>,
  inputLabels: ReadonlyArray<ReadonlyArray<number>>,
  outputLabels: ReadonlyArray<number>,
  labelDims: ReadonlyArray<number>
): T {
  const nOps = operands.length;
  const outDtype = promoteManyDtypes(operands.map((o) => o.dtype));
  const outShape = outputLabels.map((id) => labelDims[id]!);
  const outSize = TensorCtor.sizeOf(outShape);

  if (
    nOps === 2 &&
    outSize > 0 &&
    outDtype === 'float64' &&
    operands[0]!.dtype === 'float64' &&
    operands[1]!.dtype === 'float64' &&
    isGemmLoweringEnabled() &&
    couldMeetGemmThreshold(operands[0]!.size, operands[1]!.size, outSize)
  ) {
    const opA = operands[0]!;
    const opB = operands[1]!;
    const gemmOut = tryBinaryEinsumGemm(
      {
        shape: opA.shape,
        offset: opA.offset,
        strides: opA.strides,
        buffer: opA.rawBuffer as Float64Array,
      },
      {
        shape: opB.shape,
        offset: opB.offset,
        strides: opB.strides,
        buffer: opB.rawBuffer as Float64Array,
      },
      inputLabels[0]!,
      inputLabels[1]!,
      outputLabels,
      labelDims
    );
    if (gemmOut !== null) {
      return new TensorCtor(outShape, gemmOut, undefined, { dtype: 'float64' });
    }
  }

  // Collect contracted (summed) labels: all labels appearing in inputs that are not in outputLabels.
  const outLabelSet = new Set<number>(outputLabels);
  const conLabels: number[] = [];
  const conSeen = new Set<number>();
  for (const lbls of inputLabels) {
    for (const id of lbls) {
      if (!outLabelSet.has(id) && !conSeen.has(id)) {
        conSeen.add(id);
        conLabels.push(id);
      }
    }
  }

  const outBuf = allocTypedArray(outDtype, outSize);
  if (outSize === 0) {
    return new TensorCtor(outShape, outBuf, undefined, { dtype: outDtype });
  }

  const conSizes = conLabels.map((id) => labelDims[id]!);
  const conSize = TensorCtor.sizeOf(conSizes);
  if (conSize === 0) {
    // Sum over empty domain = 0 (already zero-initialized in outBuf).
    return new TensorCtor(outShape, outBuf, undefined, { dtype: outDtype });
  }

  // Build per-operand stride contribution along each free and contracted variable.
  // Repeated labels in an operand sum their strides (diagonal/trace automatically!),
  // and size-1 axes broadcast with stride 0!
  const nFree = outputLabels.length;
  const nCon = conLabels.length;
  const freeIndex = new Map<number, number>();
  outputLabels.forEach((id, pos) => freeIndex.set(id, pos));
  const conIndex = new Map<number, number>();
  conLabels.forEach((id, pos) => conIndex.set(id, pos));

  const inStrides = operands.map((o) => TensorCtor.rowMajorStrides(o.shape));
  const freeContrib: number[][] = operands.map(() => new Array<number>(nFree).fill(0));
  const conContrib: number[][] = operands.map(() => new Array<number>(nCon).fill(0));

  for (let o = 0; o < nOps; o++) {
    const lbls = inputLabels[o]!;
    const shape = operands[o]!.shape;
    const strides = inStrides[o]!;
    for (let ax = 0; ax < lbls.length; ax++) {
      if (shape[ax] === 1) continue; // broadcast axis: stride 0
      const id = lbls[ax]!;
      const stride = strides[ax]!;
      const fPos = freeIndex.get(id);
      if (fPos !== undefined) {
        freeContrib[o]![fPos] = freeContrib[o]![fPos]! + stride;
      } else {
        const cPos = conIndex.get(id)!;
        conContrib[o]![cPos] = conContrib[o]![cPos]! + stride;
      }
    }
  }

  const base = new Array<number>(nOps).fill(0);
  const cur = new Array<number>(nOps).fill(0);
  const freeCoords = new Array<number>(nFree).fill(0);
  const conCoords = new Array<number>(nCon).fill(0);

  // Fast path: all operands are float64 (zero boxing).
  if (outDtype === 'float64' && operands.every((o) => o.dtype === 'float64')) {
    const datas = operands.map((o) => o.rawData as Float64Array);
    const f64Out = outBuf as Float64Array;
    for (let outN = 0; outN < outSize; outN++) {
      for (let o = 0; o < nOps; o++) cur[o] = base[o]!;
      conCoords.fill(0);
      let acc = 0;
      for (let cn = 0; cn < conSize; cn++) {
        let prod = 1;
        for (let o = 0; o < nOps; o++) prod *= datas[o]![cur[o]!]!;
        acc += prod;
        for (let k = nCon - 1; k >= 0; k--) {
          if (++conCoords[k]! < conSizes[k]!) {
            for (let o = 0; o < nOps; o++) cur[o] = cur[o]! + conContrib[o]![k]!;
            break;
          }
          for (let o = 0; o < nOps; o++) cur[o] = cur[o]! - conContrib[o]![k]! * (conSizes[k]! - 1);
          conCoords[k] = 0;
        }
      }
      f64Out[outN] = acc;
      for (let k = nFree - 1; k >= 0; k--) {
        if (++freeCoords[k]! < outShape[k]!) {
          for (let o = 0; o < nOps; o++) base[o] = base[o]! + freeContrib[o]![k]!;
          break;
        }
        for (let o = 0; o < nOps; o++)
          base[o] = base[o]! - freeContrib[o]![k]! * (outShape[k]! - 1);
        freeCoords[k] = 0;
      }
    }
    return new TensorCtor(outShape, outBuf, undefined, { dtype: 'float64' });
  }

  // Generic multi-dtype path (handles complex64/128, int64/uint64, bool, float16/32, mixed dtypes).
  const rawDatas = operands.map((o) => o.rawData);
  const opDtypes = operands.map((o) => o.dtype);

  for (let outN = 0; outN < outSize; outN++) {
    for (let o = 0; o < nOps; o++) cur[o] = base[o]!;
    conCoords.fill(0);

    if (isComplexDtype(outDtype)) {
      let accRe = 0;
      let accIm = 0;
      for (let cn = 0; cn < conSize; cn++) {
        let pRe = 1;
        let pIm = 0;
        for (let o = 0; o < nOps; o++) {
          const v = readLogicalElement(opDtypes[o]!, rawDatas[o]!, cur[o]!);
          const vr = isComplex(v) ? v.re : scalarToNumber(v);
          const vi = isComplex(v) ? v.im : 0;
          const nRe = pRe * vr - pIm * vi;
          const nIm = pRe * vi + pIm * vr;
          pRe = nRe;
          pIm = nIm;
        }
        accRe += pRe;
        accIm += pIm;
        advanceOdometer(conCoords, conSizes, cur, conContrib, nOps, nCon);
      }
      writeLogicalElement(outDtype, outBuf, outN, new Complex(accRe, accIm));
    } else if (isBigIntDtype(outDtype)) {
      let acc = 0n;
      for (let cn = 0; cn < conSize; cn++) {
        let prod = 1n;
        for (let o = 0; o < nOps; o++) {
          const v = readLogicalElement(opDtypes[o]!, rawDatas[o]!, cur[o]!);
          const bi = typeof v === 'bigint' ? v : BigInt(Math.trunc(scalarToNumber(v)));
          prod *= bi;
        }
        acc += prod;
        advanceOdometer(conCoords, conSizes, cur, conContrib, nOps, nCon);
      }
      writeLogicalElement(outDtype, outBuf, outN, acc);
    } else if (outDtype === 'bool') {
      let acc = false;
      for (let cn = 0; cn < conSize; cn++) {
        let prod = true;
        for (let o = 0; o < nOps; o++) {
          prod = prod && scalarToBool(readLogicalElement(opDtypes[o]!, rawDatas[o]!, cur[o]!));
        }
        acc = acc || prod;
        advanceOdometer(conCoords, conSizes, cur, conContrib, nOps, nCon);
      }
      writeLogicalElement(outDtype, outBuf, outN, acc);
    } else {
      let acc = 0;
      for (let cn = 0; cn < conSize; cn++) {
        let prod = 1;
        for (let o = 0; o < nOps; o++) {
          const v: TensorScalarValue = readLogicalElement(opDtypes[o]!, rawDatas[o]!, cur[o]!);
          prod *= scalarToNumber(v);
        }
        acc += prod;
        advanceOdometer(conCoords, conSizes, cur, conContrib, nOps, nCon);
      }
      writeLogicalElement(outDtype, outBuf, outN, acc);
    }

    advanceOdometer(freeCoords, outShape, base, freeContrib, nOps, nFree);
  }

  return new TensorCtor(outShape, outBuf, undefined, { dtype: outDtype });
}

function advanceOdometer(
  coords: number[],
  sizes: ReadonlyArray<number>,
  offsets: number[],
  contrib: ReadonlyArray<ReadonlyArray<number>>,
  nOps: number,
  nDims: number
): void {
  for (let k = nDims - 1; k >= 0; k--) {
    if (++coords[k]! < sizes[k]!) {
      for (let o = 0; o < nOps; o++) offsets[o] = offsets[o]! + contrib[o]![k]!;
      break;
    }
    for (let o = 0; o < nOps; o++) offsets[o] = offsets[o]! - contrib[o]![k]! * (sizes[k]! - 1);
    coords[k] = 0;
  }
}

// ---------------------------------------------------------------------------
// Contraction path planner (NumPy 2.5.5 einsum_path: greedy, optimal, false)
// ---------------------------------------------------------------------------

function computeStepCost(
  nOps: number,
  unionLabels: ReadonlySet<number>,
  outLabels: ReadonlySet<number>,
  labelDims: ReadonlyArray<number>
): { flops: number; outSize: number; scaling: number } {
  let totalVol = 1;
  let outSize = 1;
  let hasInner = false;
  for (const id of unionLabels) {
    const d = labelDims[id]!;
    totalVol *= d;
    if (outLabels.has(id)) {
      outSize *= d;
    } else {
      hasInner = true;
    }
  }
  const factor = Math.max(1, nOps - 1 + (hasInner ? 1 : 0));
  return { flops: totalVol * factor, outSize, scaling: unionLabels.size };
}

function pairOutputSet(
  a: ReadonlySet<number>,
  b: ReadonlySet<number>,
  remainingUnion: ReadonlySet<number>,
  finalOutput: ReadonlySet<number>
): Set<number> {
  const out = new Set<number>();
  for (const id of a) {
    if (remainingUnion.has(id) || finalOutput.has(id)) out.add(id);
  }
  for (const id of b) {
    if (remainingUnion.has(id) || finalOutput.has(id)) out.add(id);
  }
  return out;
}

function sizeOfSet(s: ReadonlySet<number>, labelDims: ReadonlyArray<number>): number {
  let prod = 1;
  for (const id of s) prod *= labelDims[id]!;
  return prod;
}

function planGreedyPath(
  inputSets: ReadonlyArray<ReadonlySet<number>>,
  finalOutput: ReadonlySet<number>,
  labelDims: ReadonlyArray<number>
): number[][] {
  const n = inputSets.length;
  if (n <= 1) return [Array.from({ length: n }, (_, i) => i)];

  const working: Set<number>[] = inputSets.map((s) => new Set(s));
  const path: number[][] = [];

  while (working.length > 1) {
    const m = working.length;
    if (m === 2) {
      path.push([0, 1]);
      break;
    }

    let bestI = 0;
    let bestJ = 1;
    let bestRemoved = -Infinity;
    let bestFlops = Infinity;
    let bestOutSize = Infinity;
    let bestHasShared = false;

    for (let i = 0; i < m; i++) {
      for (let j = i + 1; j < m; j++) {
        const remaining = new Set<number>();
        for (let k = 0; k < m; k++) {
          if (k === i || k === j) continue;
          for (const id of working[k]!) remaining.add(id);
        }
        const a = working[i]!;
        const b = working[j]!;
        let hasShared = false;
        const union = new Set<number>(a);
        for (const id of b) {
          if (a.has(id)) hasShared = true;
          union.add(id);
        }
        const outSet = pairOutputSet(a, b, remaining, finalOutput);
        const { flops, outSize } = computeStepCost(2, union, outSet, labelDims);
        const removed = sizeOfSet(a, labelDims) + sizeOfSet(b, labelDims) - outSize;

        // NumPy greedy heuristic: prefer pairs with shared indices, minimize outSize - inSizes (maximize removed), tie-break by FLOPs
        const better =
          (hasShared && !bestHasShared) ||
          (hasShared === bestHasShared &&
            (removed > bestRemoved ||
              (removed === bestRemoved &&
                (flops < bestFlops || (flops === bestFlops && outSize < bestOutSize)))));
        if (better) {
          bestI = i;
          bestJ = j;
          bestRemoved = removed;
          bestFlops = flops;
          bestOutSize = outSize;
          bestHasShared = hasShared;
        }
      }
    }

    path.push([bestI, bestJ]);
    const remaining = new Set<number>();
    for (let k = 0; k < m; k++) {
      if (k === bestI || k === bestJ) continue;
      for (const id of working[k]!) remaining.add(id);
    }
    const newSet = pairOutputSet(working[bestI]!, working[bestJ]!, remaining, finalOutput);
    working.splice(bestJ, 1);
    working.splice(bestI, 1);
    working.push(newSet);
  }

  return path;
}

function planOptimalPath(
  inputSets: ReadonlyArray<ReadonlySet<number>>,
  finalOutput: ReadonlySet<number>,
  labelDims: ReadonlyArray<number>
): number[][] {
  const n = inputSets.length;
  if (n <= 1) return [Array.from({ length: n }, (_, i) => i)];
  if (n === 2) return [[0, 1]];
  if (n > 14) {
    // Fallback to greedy above 14 operands to keep optimal planning polynomial.
    return planGreedyPath(inputSets, finalOutput, labelDims);
  }

  // Exact bitmask DP over subsets of input operands minimizing total FLOP cost.
  const full = (1 << n) - 1;
  const subsetLabels = new Array<Set<number>>(1 << n);
  const dpCost = new Float64Array(1 << n).fill(Infinity);
  const dpLeft = new Int32Array(1 << n).fill(-1);
  const dpRight = new Int32Array(1 << n).fill(-1);

  // Precompute net labels for each subset mask (labels needed by complement or finalOutput).
  for (let mask = 1; mask <= full; mask++) {
    const inside = new Set<number>();
    const outside = new Set<number>();
    for (let i = 0; i < n; i++) {
      const target = (mask & (1 << i)) !== 0 ? inside : outside;
      for (const id of inputSets[i]!) target.add(id);
    }
    if ((mask & (mask - 1)) === 0) {
      subsetLabels[mask] = inside;
      dpCost[mask] = 0;
    } else {
      const net = new Set<number>();
      for (const id of inside) {
        if (outside.has(id) || finalOutput.has(id)) net.add(id);
      }
      subsetLabels[mask] = net;
    }
  }

  const buckets: number[][] = Array.from({ length: n + 1 }, () => []);
  for (let mask = 1; mask <= full; mask++) {
    let pc = 0;
    for (let m = mask; m > 0; m &= m - 1) pc++;
    buckets[pc]!.push(mask);
  }

  for (let pc = 2; pc <= n; pc++) {
    for (const mask of buckets[pc]!) {
      const outSet = subsetLabels[mask]!;
      let bestCost = Infinity;
      let bestL = -1;
      let bestR = -1;
      for (let sub = (mask - 1) & mask; sub > 0; sub = (sub - 1) & mask) {
        const comp = mask ^ sub;
        if (sub > comp) continue;
        const union = new Set<number>(subsetLabels[sub]!);
        for (const id of subsetLabels[comp]!) union.add(id);
        const { flops } = computeStepCost(2, union, outSet, labelDims);
        const total = dpCost[sub]! + dpCost[comp]! + flops;
        if (total < bestCost) {
          bestCost = total;
          bestL = sub;
          bestR = comp;
        }
      }
      dpCost[mask] = bestCost;
      dpLeft[mask] = bestL;
      dpRight[mask] = bestR;
    }
  }

  // Convert optimal binary tree into NumPy dynamic-pop tuple sequence.
  const activeMasks: number[] = Array.from({ length: n }, (_, i) => 1 << i);
  const path: number[][] = [];
  const emit = (mask: number): void => {
    if ((mask & (mask - 1)) === 0) return;
    const l = dpLeft[mask]!;
    const r = dpRight[mask]!;
    emit(l);
    emit(r);
    const idxL = activeMasks.indexOf(l);
    const idxR = activeMasks.indexOf(r);
    const lo = Math.min(idxL, idxR);
    const hi = Math.max(idxL, idxR);
    path.push([lo, hi]);
    activeMasks.splice(hi, 1);
    activeMasks.splice(lo, 1);
    activeMasks.push(mask);
  };
  emit(full);
  return path;
}

function buildPathResult(
  parsed: ParsedEinsumString,
  shapes: ReadonlyArray<ReadonlyArray<number>>,
  rawPath: ReadonlyArray<ReadonlyArray<number>>
): EinsumPathResult {
  const { inputLabels, outputLabels, labelDims, labelNames, normalizedSubscripts } = parsed;
  const finalOutSet = new Set<number>(outputLabels);
  const allLabels = new Set<number>();
  for (const lbls of inputLabels) {
    for (const id of lbls) allLabels.add(id);
  }
  const naive = computeStepCost(inputLabels.length, allLabels, finalOutSet, labelDims);
  const naiveCost = naive.flops;
  const naiveScaling = naive.scaling;

  const workingLabels: number[][] = inputLabels.map((l) => [...l]);
  const workingShapes: number[][] = shapes.map((s) => [...s]);
  const steps: EinsumPathStep[] = [];
  let optCost = 0;
  let optScaling = 0;
  let largestIntermediate = 0;

  for (let s = 0; s < rawPath.length; s++) {
    const indices = [...rawPath[s]!].sort((a, b) => a - b);
    const isLast = s === rawPath.length - 1;
    const stepInLabels = indices.map((i) => workingLabels[i]!);
    const stepInShapes = indices.map((i) => workingShapes[i]!);

    const remainingSet = new Set<number>();
    const indexSet = new Set<number>(indices);
    for (let k = 0; k < workingLabels.length; k++) {
      if (indexSet.has(k)) continue;
      for (const id of workingLabels[k]!) remainingSet.add(id);
    }

    const unionSet = new Set<number>();
    for (const lbls of stepInLabels) {
      for (const id of lbls) unionSet.add(id);
    }

    let stepOutLabels: number[];
    if (isLast) {
      stepOutLabels = [...outputLabels];
    } else {
      stepOutLabels = [];
      for (const id of unionSet) {
        if (remainingSet.has(id) || finalOutSet.has(id)) {
          stepOutLabels.push(id);
        }
      }
    }

    const stepOutSet = new Set<number>(stepOutLabels);
    const { flops, outSize, scaling } = computeStepCost(
      indices.length,
      unionSet,
      stepOutSet,
      labelDims
    );
    const stepOutShape = stepOutLabels.map((id) => labelDims[id]!);
    const einsumStr =
      stepInLabels.map((l) => l.map((id) => labelNames[id]!).join('')).join(',') +
      '->' +
      stepOutLabels.map((id) => labelNames[id]!).join('');

    steps.push({
      indices,
      einsumStr,
      inputShapes: stepInShapes,
      outputShape: stepOutShape,
      flops,
      intermediateSize: outSize,
      scaling,
    });
    optCost += flops;
    if (scaling > optScaling) optScaling = scaling;
    if (outSize > largestIntermediate) largestIntermediate = outSize;

    // Pop in reverse order and append result.
    for (let k = indices.length - 1; k >= 0; k--) {
      workingLabels.splice(indices[k]!, 1);
      workingShapes.splice(indices[k]!, 1);
    }
    workingLabels.push(stepOutLabels);
    workingShapes.push(stepOutShape);
  }

  const finalShape = outputLabels.map((id) => labelDims[id]!);
  const speedup = optCost > 0 ? naiveCost / optCost : 1;

  return {
    path: rawPath.map((t) => [...t]),
    steps,
    naiveCost,
    optCost,
    speedup,
    naiveScaling,
    optScaling,
    largestIntermediate,
    outputShape: finalShape,
    subscripts: normalizedSubscripts,
    toString(): string {
      const lines = [
        `  Complete contraction:  ${normalizedSubscripts}`,
        `         Naive scaling:  ${naiveScaling}`,
        `     Optimized scaling:  ${optScaling}`,
        `      Naive FLOP count:  ${naiveCost.toExponential(3)}`,
        `  Optimized FLOP count:  ${optCost.toExponential(3)}`,
        `   Theoretical speedup:  ${speedup.toFixed(3)}`,
        `  Largest intermediate:  ${largestIntermediate.toExponential(3)} elements`,
        '--------------------------------------------------------------------------',
        'scaling                  current                                 out shape',
        '--------------------------------------------------------------------------',
      ];
      for (const st of steps) {
        lines.push(
          `${String(st.scaling).padStart(4)}  ${st.einsumStr.padStart(32)}  ${JSON.stringify(st.outputShape).padStart(30)}`
        );
      }
      return lines.join('\n');
    },
  };
}

/**
 * Compute an optimized contraction path for an einsum subscript expression
 * (NumPy 2.5.5 `einsum_path`). Accepts operand shapes or `Tensor`s.
 */
export function einsumPathKernel(
  subscripts: string,
  shapes: ReadonlyArray<ReadonlyArray<number>>,
  opts?: EinsumPathOptions
): EinsumPathResult {
  const parsed = parseEinsumSubscripts(subscripts, shapes);
  const mode = opts?.optimize ?? 'greedy';
  const inputSets = parsed.inputLabels.map((l) => new Set<number>(l));
  const finalOutSet = new Set<number>(parsed.outputLabels);

  let rawPath: number[][];
  if (mode === false) {
    rawPath = [Array.from({ length: shapes.length }, (_, i) => i)];
  } else if (mode === 'optimal') {
    rawPath = planOptimalPath(inputSets, finalOutSet, parsed.labelDims);
  } else if (mode === 'auto') {
    rawPath =
      shapes.length <= 8
        ? planOptimalPath(inputSets, finalOutSet, parsed.labelDims)
        : planGreedyPath(inputSets, finalOutSet, parsed.labelDims);
  } else if (mode === 'greedy' || mode === true) {
    rawPath = planGreedyPath(inputSets, finalOutSet, parsed.labelDims);
  } else {
    throw new TypeError(
      `einsumPath: optimize must be boolean, 'greedy', 'optimal', or 'auto', got ${JSON.stringify(mode)}`
    );
  }

  return buildPathResult(parsed, shapes, rawPath);
}

function isEinsumPathResult(v: unknown): v is EinsumPathResult {
  return (
    typeof v === 'object' &&
    v !== null &&
    'path' in v &&
    'steps' in v &&
    'optCost' in v &&
    Array.isArray((v as { path: unknown }).path)
  );
}

/**
 * Evaluate a string-subscript Einstein summation over multi-dtype operands,
 * automatically planning pairwise contractions when `operands.length >= 3` or
 * when `opts.optimize` is provided.
 */
export function einsumStringKernel<T extends TypedOperand>(
  TensorCtor: TypedKernelConstructor<T>,
  subscripts: string,
  operands: ReadonlyArray<T>,
  opts?: EinsumOptions
): T {
  const shapes = operands.map((o) => o.shape);
  const parsed = parseEinsumSubscripts(subscripts, shapes);
  const opt = opts?.optimize;

  // Direct path when <= 2 operands and no explicit multi-step path supplied, or optimize === false.
  if (opt === false || (operands.length <= 2 && !isEinsumPathResult(opt))) {
    return executeDirectContraction(
      TensorCtor,
      operands,
      parsed.inputLabels,
      parsed.outputLabels,
      parsed.labelDims
    );
  }

  // Execute pairwise along the chosen or supplied contraction path.
  const plan = isEinsumPathResult(opt)
    ? opt
    : einsumPathKernel(subscripts, shapes, { optimize: opt ?? 'auto' });

  const workingOps: T[] = [...operands];
  const workingLabels: number[][] = parsed.inputLabels.map((l) => [...l]);
  const finalOutSet = new Set<number>(parsed.outputLabels);

  for (let s = 0; s < plan.path.length; s++) {
    const indices = [...plan.path[s]!].sort((a, b) => a - b);
    const isLast = s === plan.path.length - 1;
    const stepOps = indices.map((i) => workingOps[i]!);
    const stepInLabels = indices.map((i) => workingLabels[i]!);

    const indexSet = new Set<number>(indices);
    const remainingSet = new Set<number>();
    for (let k = 0; k < workingLabels.length; k++) {
      if (indexSet.has(k)) continue;
      for (const id of workingLabels[k]!) remainingSet.add(id);
    }

    let stepOutLabels: number[];
    if (isLast) {
      stepOutLabels = [...parsed.outputLabels];
    } else {
      const union = new Set<number>();
      for (const lbls of stepInLabels) {
        for (const id of lbls) union.add(id);
      }
      stepOutLabels = [];
      for (const id of union) {
        if (remainingSet.has(id) || finalOutSet.has(id)) {
          stepOutLabels.push(id);
        }
      }
    }

    const intermediate = executeDirectContraction(
      TensorCtor,
      stepOps,
      stepInLabels,
      stepOutLabels,
      parsed.labelDims
    );

    for (let k = indices.length - 1; k >= 0; k--) {
      workingOps.splice(indices[k]!, 1);
      workingLabels.splice(indices[k]!, 1);
    }
    workingOps.push(intermediate);
    workingLabels.push(stepOutLabels);
  }

  return workingOps[0]!;
}
