import type { DenseOperand, KernelConstructor } from './kernel-types.js';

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

/** Evaluate a contraction over dense operands. */
export function einsum<T>(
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
    const rank = operands[operand].shape.length;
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
  const freeSizes = spec.free.map((fa) => operands[fa.operand].shape[fa.axis]);
  const contractSizes = spec.contractions.map((c) => {
    const [[oa, axa], [ob, axb]] = c.pair;
    const sa = operands[oa].shape[axa];
    const sb = operands[ob].shape[axb];
    if (sa !== sb) {
      throw new Error(`Tensor.einsum: contraction pair size mismatch`);
    }
    return sa;
  });
  const out = new Float64Array(Tensor.sizeOf(freeSizes));
  // Guard (mirrors Float64ReferenceEngine): every rank-≥1 operand axis must
  // be referenced by the spec. Rank-0 operands are allowed and contribute a
  // scalar factor.
  for (let o = 0; o < nOps; o++) {
    if (operands[o].shape.length === 0) continue;
    const covered = new Set<number>();
    spec.free.forEach((fa) => {
      if (fa.operand === o) covered.add(fa.axis);
    });
    spec.contractions.forEach((c) => {
      const [[oa, axa], [ob, axb]] = c.pair;
      if (oa === o) covered.add(axa);
      if (ob === o) covered.add(axb);
    });
    if (covered.size !== operands[o].shape.length) {
      throw new Error(`Tensor.einsum: operand ${o} has axes not referenced by the spec`);
    }
  }

  // Per-operand offset contribution of one step along each free / contracted
  // variable, computed once so the loops below advance offsets incrementally.
  const nFree = freeSizes.length;
  const nCon = contractSizes.length;
  const freeContrib: number[][] = operands.map(() => new Array<number>(nFree).fill(0));
  const conContrib: number[][] = operands.map(() => new Array<number>(nCon).fill(0));
  spec.free.forEach((fa, v) => {
    freeContrib[fa.operand][v] += inStrides[fa.operand][fa.axis];
  });
  spec.contractions.forEach((c, v) => {
    const [[oa, axa], [ob, axb]] = c.pair;
    conContrib[oa][v] += inStrides[oa][axa];
    conContrib[ob][v] += inStrides[ob][axb];
  });

  const outSize = out.length;
  const conSize = Tensor.sizeOf(contractSizes);
  const datas = operands.map((o) => o.data);
  const base = new Array<number>(nOps).fill(0);
  const cur = new Array<number>(nOps).fill(0);
  const freeCoords = new Array<number>(nFree).fill(0);
  const conCoords = new Array<number>(nCon).fill(0);

  for (let outN = 0; outN < outSize; outN++) {
    for (let o = 0; o < nOps; o++) cur[o] = base[o];
    conCoords.fill(0);
    let acc = 0;
    for (let cn = 0; cn < conSize; cn++) {
      let product = 1;
      for (let o = 0; o < nOps; o++) product *= datas[o][cur[o]];
      acc += product;
      for (let k = nCon - 1; k >= 0; k--) {
        if (++conCoords[k] < contractSizes[k]) {
          for (let o = 0; o < nOps; o++) cur[o] += conContrib[o][k];
          break;
        }
        for (let o = 0; o < nOps; o++) cur[o] -= conContrib[o][k] * (contractSizes[k] - 1);
        conCoords[k] = 0;
      }
    }
    out[outN] = acc;
    for (let k = nFree - 1; k >= 0; k--) {
      if (++freeCoords[k] < freeSizes[k]) {
        for (let o = 0; o < nOps; o++) base[o] += freeContrib[o][k];
        break;
      }
      for (let o = 0; o < nOps; o++) base[o] -= freeContrib[o][k] * (freeSizes[k] - 1);
      freeCoords[k] = 0;
    }
  }
  return new Tensor(freeSizes, out);
}
