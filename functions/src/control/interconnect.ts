/**
 * Block-diagram interconnections for LTI models:
 * `seriesConnect`, `systemsModelSeriesConnect`, `parallel`, `feedback`,
 * `systemsModelFeedbackConnect`, and `connect`.
 *
 * Note: `seriesConnect` is used instead of `series` to preserve the existing
 * CAS Taylor-series export `series(expr, varName, x0, n)` in `@danielsimonjr/mathts-functions`.
 * All LTI model classes also expose a `.series(other)` method.
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import type {
  ConnectIndexSpec,
  ConnectNamedSpec,
  FeedbackConnectOptions,
  NormalizedStateSpace,
} from './types.js';
import {
  addMat,
  blockDiagMat,
  cloneMat,
  eyeMat,
  hcatMat,
  invertMatrix,
  mulMat,
  subMat,
  vcatMat,
  zerosMat,
} from './linalg-helpers.js';
import { feedbackSsRaw, parallelSsRaw, seriesSsRaw } from './kernels-analysis.js';
import {
  type LtiModel,
  type LtiModelInput,
  StateSpaceModel,
  TransferFunctionModel,
  ZerosPolesGainModel,
  toLtiModel,
  absorbed,
} from './models.js';
import { assertSameDt, parallelDelays, seriesDelays } from './system-kernels/delay-channels.js';
import { DelayStateSpaceModel } from './model-data/delays.js';
import {
  type DelaySystemInput,
  feedbackWiring,
  gainWiring,
  interconnectDelays,
} from './model-data/delay-interconnect.js';

export type { DelaySystemInput } from './model-data/delay-interconnect.js';

/** Channel indices, checked against the channel count of the system. */
function checkedIndices(list: readonly number[], count: number, label: string): void {
  for (const idx of list) {
    if (!Number.isInteger(idx) || idx < 0 || idx >= count) {
      throw new RangeError(`${label} index ${idx} out of range`);
    }
  }
}

/** Number of inputs and outputs of any accepted system. */
function channelCounts(sys: DelaySystemInput, op: string): { inputs: number; outputs: number } {
  return sys instanceof DelayStateSpaceModel ? sys : toLtiModel(sys, 'any', op);
}

/** Exact cascade of two systems of which one has internal delays. */
function delayedSeries(
  sys1: DelaySystemInput,
  sys2: DelaySystemInput,
  outputs1?: readonly number[],
  inputs2?: readonly number[]
): DelayStateSpaceModel {
  const a = channelCounts(sys1, 'seriesConnect');
  const b = channelCounts(sys2, 'seriesConnect');
  const outs = outputs1 ?? Array.from({ length: a.outputs }, (_, i) => i);
  const ins = inputs2 ?? Array.from({ length: b.inputs }, (_, i) => i);
  if (outs.length !== ins.length) {
    throw new RangeError(
      `seriesConnect: ${outs.length} outputs of sys1 cannot feed ${ins.length} inputs of sys2`
    );
  }
  checkedIndices(outs, a.outputs, 'seriesConnect: output');
  checkedIndices(ins, b.inputs, 'seriesConnect: input');
  const K = zerosMat(a.inputs + b.inputs, a.outputs + b.outputs);
  outs.forEach((o, k) => {
    K[a.inputs + ins[k]][o] = 1;
  });
  const EIn = [...eyeMat(a.inputs), ...zerosMat(b.inputs, a.inputs)];
  const EOut = hcatMat(zerosMat(b.outputs, a.outputs), eyeMat(b.outputs));
  return interconnectDelays([sys1, sys2], K, EIn, EOut, 'seriesConnect');
}

function assertProper(sys: LtiModel, op: string): void {
  if (!sys.isProper) {
    throw new RangeError(`${op}: transfer function must be proper before interconnecting`);
  }
}

/**
 * Series (cascade) interconnection of two LTI systems `sys2 * sys1`
 * (outputs of `sys1` feed into inputs of `sys2`), matching MATLAB `series`.
 *
 * Named `seriesConnect` to avoid colliding with the CAS Taylor `series` export;
 * LTI model instances also provide `.series(other)`.
 *
 * @param sys1 - First (upstream) LTI model
 * @param sys2 - Second (downstream) LTI model
 * @param outputs1 - Optional 0-based output indices of `sys1` to connect
 * @param inputs2 - Optional 0-based input indices of `sys2` to connect
 * @returns Interconnected LTI model (preserves TF/ZPK for SISO full cascades; SS otherwise)
 *
 * Transport delays are kept. When the joined signals have different delays, sample delays
 * become states and continuous delays throw; pass a {@link delayss} model for the exact
 * result with internal delays.
 *
 * @example
 * const G = seriesConnect(tf([1], [1, 1]), tf([2], [1, 2])); // 2 / (s^2 + 3s + 2)
 */
export function seriesConnect(
  sys1: LtiModelInput,
  sys2: LtiModelInput,
  outputs1?: readonly number[],
  inputs2?: readonly number[]
): LtiModel;
export function seriesConnect(
  sys1: DelayStateSpaceModel,
  sys2: DelaySystemInput,
  outputs1?: readonly number[],
  inputs2?: readonly number[]
): DelayStateSpaceModel;
export function seriesConnect(
  sys1: DelaySystemInput,
  sys2: DelayStateSpaceModel,
  outputs1?: readonly number[],
  inputs2?: readonly number[]
): DelayStateSpaceModel;
/** Implementation of the `seriesConnect` overloads. */
export function seriesConnect(
  sys1: DelaySystemInput,
  sys2: DelaySystemInput,
  outputs1?: readonly number[],
  inputs2?: readonly number[]
): LtiModel | DelayStateSpaceModel {
  if (sys1 instanceof DelayStateSpaceModel || sys2 instanceof DelayStateSpaceModel) {
    return delayedSeries(sys1, sys2, outputs1, inputs2);
  }
  const m1 = toLtiModel(sys1, 'any', 'seriesConnect');
  const m2 = toLtiModel(sys2, 'any', 'seriesConnect');
  const dt = assertSameDt(m1.dt, m2.dt, 'seriesConnect');
  assertProper(m1, 'seriesConnect');
  assertProper(m2, 'seriesConnect');

  const delays = seriesDelays(m1, m2, outputs1, inputs2);
  if (delays === undefined) {
    return seriesConnect(
      absorbed(m1, 'seriesConnect'),
      absorbed(m2, 'seriesConnect'),
      outputs1,
      inputs2
    );
  }

  if (outputs1 === undefined && inputs2 === undefined) {
    if (
      m1 instanceof TransferFunctionModel &&
      m2 instanceof TransferFunctionModel &&
      m1.isSiso &&
      m2.isSiso
    ) {
      return m1.series(m2);
    }
    if (m1 instanceof ZerosPolesGainModel && m2 instanceof ZerosPolesGainModel) {
      return m1.series(m2);
    }
  }
  const res = seriesSsRaw(m1.toSs(), m2.toSs(), outputs1, inputs2);
  return new StateSpaceModel(res.A, res.B, res.C, res.D, { dt, ...delays });
}

/**
 * Mathematica-compatible variadic series interconnection (`SystemsModelSeriesConnect[sys1, sys2, ...]`).
 *
 * Connects one or more LTI systems in series from left to right (`sys_k * ... * sys_2 * sys_1`).
 *
 * @param systems - One or more LTI models to connect in cascade
 * @returns Interconnected LTI model
 *
 * @example
 * const G = systemsModelSeriesConnect(tf([1], [1, 1]), tf([2], [1, 2]), tf([3], [1, 3]));
 */
export function systemsModelSeriesConnect(...systems: readonly LtiModelInput[]): LtiModel;
export function systemsModelSeriesConnect(
  ...systems: readonly DelaySystemInput[]
): LtiModel | DelayStateSpaceModel;
/** Implementation of the `systemsModelSeriesConnect` overloads. */
export function systemsModelSeriesConnect(
  ...systems: readonly DelaySystemInput[]
): LtiModel | DelayStateSpaceModel {
  if (systems.length === 0) {
    throw new RangeError('systemsModelSeriesConnect: at least one system is required');
  }
  const first = systems[0];
  let acc: LtiModel | DelayStateSpaceModel;
  if (first instanceof DelayStateSpaceModel) {
    acc = first;
  } else {
    acc = toLtiModel(first, 'any', 'systemsModelSeriesConnect');
    assertProper(acc, 'systemsModelSeriesConnect');
  }
  for (const next of systems.slice(1)) {
    if (acc instanceof DelayStateSpaceModel) acc = seriesConnect(acc, next);
    else if (next instanceof DelayStateSpaceModel) acc = seriesConnect(acc, next);
    else acc = seriesConnect(acc, next);
  }
  return acc;
}

/**
 * Parallel interconnection of two LTI systems (`sys1 + sys2`), matching MATLAB `parallel`.
 *
 * Supports both full parallel addition (`parallel(sys1, sys2)`) and partial channel
 * connection (`parallel(sys1, sys2, in1, in2, out1, out2)` with 0-based channel indices).
 *
 * @param sys1 - First LTI model
 * @param sys2 - Second LTI model
 * @param in1 - Optional 0-based input indices of `sys1` shared with `in2`
 * @param in2 - Optional 0-based input indices of `sys2` shared with `in1`
 * @param out1 - Optional 0-based output indices of `sys1` summed with `out2`
 * @param out2 - Optional 0-based output indices of `sys2` summed with `out1`
 * @returns Parallel interconnected LTI model
 *
 * Equal delays are kept. For different delays, sample delays become states and continuous
 * delays throw; pass a {@link delayss} model for the exact result with internal delays.
 *
 * @example
 * const G = parallel(tf([1], [1, 1]), tf([1], [1, 2])); // (2s + 3) / (s^2 + 3s + 2)
 */
export function parallel(
  sys1: LtiModelInput,
  sys2: LtiModelInput,
  in1?: readonly number[],
  in2?: readonly number[],
  out1?: readonly number[],
  out2?: readonly number[]
): LtiModel;
export function parallel(
  sys1: DelayStateSpaceModel,
  sys2: DelaySystemInput,
  in1?: readonly number[],
  in2?: readonly number[],
  out1?: readonly number[],
  out2?: readonly number[]
): DelayStateSpaceModel;
export function parallel(
  sys1: DelaySystemInput,
  sys2: DelayStateSpaceModel,
  in1?: readonly number[],
  in2?: readonly number[],
  out1?: readonly number[],
  out2?: readonly number[]
): DelayStateSpaceModel;
/** Implementation of the `parallel` overloads. */
export function parallel(
  sys1: DelaySystemInput,
  sys2: DelaySystemInput,
  in1?: readonly number[],
  in2?: readonly number[],
  out1?: readonly number[],
  out2?: readonly number[]
): LtiModel | DelayStateSpaceModel {
  if (sys1 instanceof DelayStateSpaceModel || sys2 instanceof DelayStateSpaceModel) {
    const a = channelCounts(sys1, 'parallel');
    const b = channelCounts(sys2, 'parallel');
    if ([in1, in2, out1, out2].every((v) => v === undefined)) {
      if (a.inputs !== b.inputs || a.outputs !== b.outputs) {
        throw new RangeError(
          `parallel: systems must have identical I/O dimensions (got ${a.outputs}x${a.inputs} and ${b.outputs}x${b.inputs})`
        );
      }
      const all = Array.from({ length: a.inputs }, (_, i) => i);
      const outs = Array.from({ length: a.outputs }, (_, i) => i);
      const wires = parallelWiring(a, b, all, all, outs, outs);
      return interconnectDelays([sys1, sys2], wires.K, wires.EIn, wires.EOut, 'parallel');
    }
    const wires = parallelWiring(a, b, in1, in2, out1, out2);
    return interconnectDelays([sys1, sys2], wires.K, wires.EIn, wires.EOut, 'parallel');
  }
  const m1 = toLtiModel(sys1, 'any', 'parallel');
  const m2 = toLtiModel(sys2, 'any', 'parallel');
  const dt = assertSameDt(m1.dt, m2.dt, 'parallel');
  assertProper(m1, 'parallel');
  assertProper(m2, 'parallel');

  const partial =
    in1 !== undefined || in2 !== undefined || out1 !== undefined || out2 !== undefined;

  if (!partial) {
    const delays = parallelDelays(m1, m2);
    if (delays === undefined) {
      return parallel(absorbed(m1, 'parallel'), absorbed(m2, 'parallel'));
    }
    if (
      m1 instanceof TransferFunctionModel &&
      m2 instanceof TransferFunctionModel &&
      m1.isSiso &&
      m2.isSiso
    ) {
      return m1.parallel(m2);
    }
    const res = parallelSsRaw(m1.toSs(), m2.toSs());
    return new StateSpaceModel(res.A, res.B, res.C, res.D, { dt, ...delays });
  }

  const { EIn, EOut } = parallelWiring(m1, m2, in1, in2, out1, out2);
  // Aggregated block-diagonal system has inputs [u1; u2] and outputs [y1; y2].
  const agg = aggregateBlockDiag([
    absorbed(m1, 'parallel').toSs(),
    absorbed(m2, 'parallel').toSs(),
  ]);
  const totalIn = m1.inputs + m2.inputs;
  const newInputs = EIn[0].length;
  const B = agg.A.length > 0 ? mulMat(agg.B, EIn, newInputs) : [];
  const C = agg.A.length > 0 ? mulMat(EOut, agg.C, agg.A.length) : zerosMat(EOut.length, 0);
  const D = mulMat(mulMat(EOut, agg.D, totalIn), EIn, newInputs);
  return new StateSpaceModel(agg.A, B, C, D, { dt });
}

/** Wiring of a parallel connection with shared inputs `in1`/`in2` and summed outputs `out1`/`out2`. */
function parallelWiring(
  s1: { inputs: number; outputs: number },
  s2: { inputs: number; outputs: number },
  in1?: readonly number[],
  in2?: readonly number[],
  out1?: readonly number[],
  out2?: readonly number[]
): { K: number[][]; EIn: number[][]; EOut: number[][] } {
  if (!in1 || !in2 || !out1 || !out2) {
    throw new RangeError(
      'parallel: partial interconnection requires all four index arrays (in1, in2, out1, out2)'
    );
  }
  if (in1.length !== in2.length || out1.length !== out2.length) {
    throw new RangeError('parallel: in1/in2 and out1/out2 index arrays must have matching lengths');
  }

  const setIn1 = new Set(in1);
  const setIn2 = new Set(in2);
  const setOut1 = new Set(out1);
  const setOut2 = new Set(out2);

  checkedIndices(in1, s1.inputs, 'parallel: in1');
  checkedIndices(in2, s2.inputs, 'parallel: in2');
  checkedIndices(out1, s1.outputs, 'parallel: out1');
  checkedIndices(out2, s2.outputs, 'parallel: out2');

  const totalIn = s1.inputs + s2.inputs;
  const totalOut = s1.outputs + s2.outputs;

  const freeIn1 = Array.from({ length: s1.inputs }, (_, i) => i).filter((i) => !setIn1.has(i));
  const freeIn2 = Array.from({ length: s2.inputs }, (_, i) => i).filter((i) => !setIn2.has(i));
  const newInputs = freeIn1.length + in1.length + freeIn2.length;
  const EIn = zerosMat(totalIn, newInputs);
  let col = 0;
  for (const i of freeIn1) EIn[i][col++] = 1;
  for (let k = 0; k < in1.length; k++) {
    EIn[in1[k]][col] = 1;
    EIn[s1.inputs + in2[k]][col] = 1;
    col++;
  }
  for (const i of freeIn2) EIn[s1.inputs + i][col++] = 1;

  const freeOut1 = Array.from({ length: s1.outputs }, (_, i) => i).filter((i) => !setOut1.has(i));
  const freeOut2 = Array.from({ length: s2.outputs }, (_, i) => i).filter((i) => !setOut2.has(i));
  const newOutputs = freeOut1.length + out1.length + freeOut2.length;
  const EOut = zerosMat(newOutputs, totalOut);
  let row = 0;
  for (const i of freeOut1) EOut[row++][i] = 1;
  for (let k = 0; k < out1.length; k++) {
    EOut[row][out1[k]] = 1;
    EOut[row][s1.outputs + out2[k]] = 1;
    row++;
  }
  for (const i of freeOut2) EOut[row++][s1.outputs + i] = 1;
  return { K: zerosMat(totalIn, totalOut), EIn, EOut };
}

/**
 * Feedback interconnection of `sys1` (forward path) and `sys2` (feedback path),
 * matching MATLAB `feedback(sys1, sys2, sign)`.
 *
 * Defaults to unity negative feedback (`sys2 = I`, `sign = -1`). Pass `sign = 1`
 * for positive feedback. Throws `RangeError` on incompatible sample times, improper
 * models, dimension mismatches, or singular algebraic loops.
 *
 * @param sys1 - Forward-path LTI model
 * @param sys2 - Feedback-path LTI model or scalar gain (defaults to unity)
 * @param sign - Feedback sign: `-1` (negative, default) or `+1` (positive)
 * @returns Closed-loop LTI model
 *
 * Sample delays in the loop become states. Continuous delays throw; pass a {@link delayss}
 * model for the exact closed loop with internal delays.
 *
 * @example
 * const cl = feedback(tf([1], [1, 1]));        // 1 / (s + 2)
 * const cl2 = feedback(tf([1], [1, 1]), 2, -1); // 1 / (s + 3)
 */
export function feedback(
  sys1: LtiModelInput,
  sys2?: LtiModelInput | number,
  sign?: 1 | -1
): LtiModel;
export function feedback(
  sys1: DelayStateSpaceModel,
  sys2?: DelaySystemInput | number,
  sign?: 1 | -1
): DelayStateSpaceModel;
export function feedback(
  sys1: DelaySystemInput,
  sys2: DelayStateSpaceModel,
  sign?: 1 | -1
): DelayStateSpaceModel;
/** Implementation of the `feedback` overloads. */
export function feedback(
  sys1: DelaySystemInput,
  sys2?: DelaySystemInput | number,
  sign: 1 | -1 = -1
): LtiModel | DelayStateSpaceModel {
  if (sign !== 1 && sign !== -1) {
    throw new RangeError(`feedback: sign must be -1 or 1, got ${String(sign)}`);
  }
  if (sys1 instanceof DelayStateSpaceModel || sys2 instanceof DelayStateSpaceModel) {
    const a = channelCounts(sys1, 'feedback');
    if (sys2 === undefined || typeof sys2 === 'number') {
      const gain = sys2 ?? 1;
      if (!Number.isFinite(gain)) {
        throw new RangeError(`feedback: gain must be finite, got ${gain}`);
      }
      if (a.inputs !== a.outputs) {
        throw notSquareError(
          `feedback: scalar feedback requires a square system (got ${a.outputs}x${a.inputs})`
        );
      }
      const wires = gainWiring(a.inputs, sign * gain);
      return interconnectDelays([sys1], wires.K, wires.EIn, wires.EOut, 'feedback');
    }
    const b = channelCounts(sys2, 'feedback');
    if (a.outputs !== b.inputs || a.inputs !== b.outputs) {
      throw new RangeError(
        `feedback: incompatible dimensions (forward ${a.outputs}x${a.inputs}, feedback ${b.outputs}x${b.inputs})`
      );
    }
    const wires = feedbackWiring(a.inputs, a.outputs, sign);
    return interconnectDelays([sys1, sys2], wires.K, wires.EIn, wires.EOut, 'feedback');
  }
  const m1 = toLtiModel(sys1, 'any', 'feedback');
  assertProper(m1, 'feedback');

  if (sys2 === undefined || typeof sys2 === 'number') {
    if (m1 instanceof TransferFunctionModel && m1.isSiso) {
      return m1.feedback(sys2, sign);
    }
    return m1.toSs().feedback(sys2, sign);
  }

  const m2 = toLtiModel(sys2, 'any', 'feedback');
  assertSameDt(m1.dt, m2.dt, 'feedback');
  assertProper(m2, 'feedback');

  if (
    m1 instanceof TransferFunctionModel &&
    m2 instanceof TransferFunctionModel &&
    m1.isSiso &&
    m2.isSiso
  ) {
    return m1.feedback(m2, sign);
  }
  const res = feedbackSsRaw(absorbed(m1, 'feedback').toSs(), absorbed(m2, 'feedback').toSs(), sign);
  return new StateSpaceModel(res.A, res.B, res.C, res.D, { dt: m1.dt });
}

/**
 * Mathematica-compatible feedback interconnection (`SystemsModelFeedbackConnect[sys1, sys2?, opts?]`).
 *
 * Defaults to unity negative feedback (`sign = -1`).
 *
 * @param sys1 - Forward-path LTI model
 * @param sys2 - Optional feedback-path LTI model or scalar gain (defaults to unity)
 * @param opts - Optional `{ sign?: -1 | 1 }` feedback sign options
 * @returns Closed-loop LTI model
 */
export function systemsModelFeedbackConnect(
  sys1: LtiModelInput,
  sys2?: LtiModelInput | number,
  opts?: FeedbackConnectOptions
): LtiModel;
export function systemsModelFeedbackConnect(
  sys1: DelayStateSpaceModel,
  sys2?: DelaySystemInput | number,
  opts?: FeedbackConnectOptions
): DelayStateSpaceModel;
export function systemsModelFeedbackConnect(
  sys1: DelaySystemInput,
  sys2: DelayStateSpaceModel,
  opts?: FeedbackConnectOptions
): DelayStateSpaceModel;
/** Implementation of the `systemsModelFeedbackConnect` overloads. */
export function systemsModelFeedbackConnect(
  sys1: DelaySystemInput,
  sys2?: DelaySystemInput | number,
  opts?: FeedbackConnectOptions
): LtiModel | DelayStateSpaceModel {
  const sign = opts?.sign ?? -1;
  if (sys1 instanceof DelayStateSpaceModel) return feedback(sys1, sys2, sign);
  if (sys2 instanceof DelayStateSpaceModel) return feedback(sys1, sys2, sign);
  return feedback(sys1, sys2, sign);
}

// ---------------------------------------------------------------------------
// General block-diagram interconnection: connect
// ---------------------------------------------------------------------------

/** Block-diagonal aggregation of several state-space realizations (inputs and outputs stacked). */
export function aggregateBlockDiag(models: readonly StateSpaceModel[]): NormalizedStateSpace {
  let A: number[][] = [];
  let B: number[][] = [];
  let C: number[][] = [];
  let D: number[][] = [];
  let totalInputs = 0;
  let totalOutputs = 0;

  for (const s of models) {
    const nPrev = A.length;
    const nCur = s.states;
    if (nPrev + nCur === 0) {
      A = [];
      B = [];
      C = zerosMat(totalOutputs + s.outputs, 0);
    } else if (nPrev === 0) {
      A = cloneMat(s.A);
      B = totalInputs === 0 ? cloneMat(s.B) : hcatMat(zerosMat(nCur, totalInputs), s.B);
      C = totalOutputs === 0 ? cloneMat(s.C) : vcatMat(zerosMat(totalOutputs, nCur), s.C);
    } else if (nCur === 0) {
      B = hcatMat(B, zerosMat(nPrev, s.inputs));
      C = vcatMat(C, zerosMat(s.outputs, nPrev));
    } else {
      A = blockDiagMat(A, s.A);
      B = blockDiagMat(B, s.B);
      C = blockDiagMat(C, s.C);
    }
    D = totalOutputs === 0 && totalInputs === 0 ? cloneMat(s.D) : blockDiagMat(D, s.D);
    totalInputs += s.inputs;
    totalOutputs += s.outputs;
  }

  return { A, B, C, D };
}

/** Apply static linear interconnection `u = K y + EIn w`, `y_out = EOut y` to an aggregated state-space system. */
export function applyStaticInterconnect(
  agg: NormalizedStateSpace,
  K: number[][],
  EIn: number[][],
  EOut: number[][]
): NormalizedStateSpace {
  const n = agg.A.length;
  const totalOut = agg.D.length;
  const totalIn = totalOut > 0 ? agg.D[0].length : 0;
  const extIn = EIn.length > 0 ? EIn[0].length : 0;
  const extOut = EOut.length;

  // (I - D K) y = C x + D EIn w
  const DK = mulMat(agg.D, K, totalOut);
  let L: number[][];
  try {
    L = invertMatrix(subMat(eyeMat(totalOut), DK), 'connect');
  } catch {
    throw new RangeError('connect: algebraic loop is singular (I - D K is not invertible)');
  }

  const KL = mulMat(K, L, totalOut);
  const KLD = mulMat(KL, agg.D, totalIn);
  const IplusKLD = addMat(eyeMat(totalIn), KLD);
  const BTerm = mulMat(IplusKLD, EIn, extIn);

  const A = n > 0 ? addMat(agg.A, mulMat(mulMat(agg.B, KL, totalOut), agg.C, n)) : [];
  const B = n > 0 ? mulMat(agg.B, BTerm, extIn) : [];
  const LC = n > 0 ? mulMat(L, agg.C, n) : zerosMat(totalOut, 0);
  const C = n > 0 ? mulMat(EOut, LC, n) : zerosMat(extOut, 0);
  const LD = mulMat(L, agg.D, totalIn);
  const D = mulMat(mulMat(EOut, LD, totalIn), EIn, extIn);

  return { A, B, C, D };
}

function isIndexSpec(v: unknown): v is ConnectIndexSpec {
  return (
    typeof v === 'object' &&
    v !== null &&
    'Q' in v &&
    'inputs' in v &&
    'outputs' in v &&
    Array.isArray((v as ConnectIndexSpec).Q)
  );
}

function isNamedSpec(v: unknown): v is ConnectNamedSpec {
  return (
    typeof v === 'object' &&
    v !== null &&
    !Array.isArray(v) &&
    'inputs' in v &&
    'outputs' in v &&
    !('Q' in v)
  );
}

/**
 * Block-diagram interconnection of LTI models, matching MATLAB `connect`.
 *
 * Supports two modes:
 * 1. **Name-based interconnection** (`connect(systems, inputs, outputs)` or `connect(systems, { inputs, outputs, sumBlocks? })`):
 *    Automatically wires matching `outputName` -> `inputName` channels across all blocks
 *    (plus optional summing junctions in `sumBlocks`), exposing `inputs` and `outputs`.
 * 2. **Index-based interconnection** (`connect(sysOrSystems, Q, inputs, outputs)` or `connect(sysOrSystems, { Q, inputs, outputs })`):
 *    Uses 1-based signed connection matrix `Q` (row `[uIdx, y1, -y2, ...]` means `u_{uIdx} = y_1 - y_2 + ...`),
 *    retaining 1-based external `inputs` and `outputs`.
 *
 * @param systems - Single LTI model or array of LTI models to interconnect
 * @param connectionsOrInputs - Named input list, named spec `{ inputs, outputs, sumBlocks? }`, index spec `{ Q, inputs, outputs }`, or connection matrix `Q`
 * @param outputsOrInputs - Output names (named mode) or 1-based input indices (index mode with `Q`)
 * @param maybeOutputs - 1-based output indices (index mode with positional `Q, inputs, outputs`)
 * @returns Interconnected {@link StateSpaceModel}
 *
 * Sample delays become states. Continuous delays throw unless one system is a
 * {@link delayss} model; the result is then an exact {@link DelayStateSpaceModel}.
 *
 * @example
 * const C = tf([2], [1, 0], { inputName: ['e'], outputName: ['u'] });
 * const G = tf([1], [1, 1], { inputName: ['u'], outputName: ['y'] });
 * const cl = connect([C, G], {
 *   inputs: ['r'],
 *   outputs: ['y'],
 *   sumBlocks: [{ output: 'e', terms: [{ name: 'r', sign: 1 }, { name: 'y', sign: -1 }] }],
 * });
 */
export function connect(
  systems: LtiModelInput | readonly LtiModelInput[],
  connectionsOrInputs:
    readonly string[] | ConnectNamedSpec | ConnectIndexSpec | readonly (readonly number[])[],
  outputsOrInputs?: readonly string[] | readonly number[],
  maybeOutputs?: readonly number[]
): StateSpaceModel;
export function connect(
  systems: DelayStateSpaceModel | readonly DelaySystemInput[],
  connectionsOrInputs:
    readonly string[] | ConnectNamedSpec | ConnectIndexSpec | readonly (readonly number[])[],
  outputsOrInputs?: readonly string[] | readonly number[],
  maybeOutputs?: readonly number[]
): StateSpaceModel | DelayStateSpaceModel;
/** Implementation of the `connect` overloads. */
export function connect(
  systems: DelaySystemInput | readonly DelaySystemInput[],
  connectionsOrInputs:
    readonly string[] | ConnectNamedSpec | ConnectIndexSpec | readonly (readonly number[])[],
  outputsOrInputs?: readonly string[] | readonly number[],
  maybeOutputs?: readonly number[]
): StateSpaceModel | DelayStateSpaceModel {
  const sysListRaw: DelaySystemInput[] =
    Array.isArray(systems) &&
    systems.length > 0 &&
    !(
      typeof systems[0] === 'number' ||
      (Array.isArray(systems[0]) &&
        systems.length <= 5 &&
        (typeof systems[0][0] === 'number' ||
          (Array.isArray(systems[0][0]) && typeof systems[0][0][0] === 'number')))
    )
      ? (systems as DelaySystemInput[])
      : [systems as DelaySystemInput];

  if (sysListRaw.length === 0) {
    throw new RangeError('connect: at least one system is required');
  }

  const internal = sysListRaw.some((item) => item instanceof DelayStateSpaceModel);
  const ssModels: (StateSpaceModel | DelayStateSpaceModel)[] = sysListRaw.map((item) => {
    if (item instanceof DelayStateSpaceModel) return item;
    const m = toLtiModel(item, 'any', 'connect');
    assertProper(m, 'connect');
    return internal ? m.toSs() : absorbed(m, 'connect').toSs();
  });
  const close = (
    blocks: readonly (StateSpaceModel | DelayStateSpaceModel)[],
    K: number[][],
    EIn: number[][],
    EOut: number[][],
    names: { inputName?: readonly string[]; outputName?: readonly string[] } = {}
  ): StateSpaceModel | DelayStateSpaceModel => {
    const plain = blocks.filter((b) => b instanceof StateSpaceModel);
    if (plain.length < blocks.length) {
      return interconnectDelays(blocks, K, EIn, EOut, 'connect', names);
    }
    const res = applyStaticInterconnect(aggregateBlockDiag(plain), K, EIn, EOut);
    return new StateSpaceModel(res.A, res.B, res.C, res.D, { dt, ...names });
  };
  const count = (
    blocks: readonly { inputs: number; outputs: number }[],
    key: 'inputs' | 'outputs'
  ): number => blocks.reduce((sum, b) => sum + b[key], 0);

  const dt = ssModels[0].dt;
  for (let i = 1; i < ssModels.length; i++) {
    assertSameDt(dt, ssModels[i].dt, 'connect');
  }

  // Case A: Index-based mode via { Q, inputs, outputs } or positional (Q, inputs, outputs).
  if (
    isIndexSpec(connectionsOrInputs) ||
    (Array.isArray(connectionsOrInputs) &&
      (connectionsOrInputs.length === 0 || Array.isArray(connectionsOrInputs[0])) &&
      Array.isArray(outputsOrInputs) &&
      Array.isArray(maybeOutputs))
  ) {
    const spec: ConnectIndexSpec = isIndexSpec(connectionsOrInputs)
      ? connectionsOrInputs
      : {
          Q: connectionsOrInputs as readonly (readonly number[])[],
          inputs: outputsOrInputs as readonly number[],
          outputs: maybeOutputs as readonly number[],
        };
    const totalOut = count(ssModels, 'outputs');
    const totalIn = count(ssModels, 'inputs');
    const K = zerosMat(totalIn, totalOut);

    for (const row of spec.Q) {
      if (row.length < 1) continue;
      const inIdx = row[0];
      if (!Number.isInteger(inIdx) || inIdx < 1 || inIdx > totalIn) {
        throw new RangeError(`connect: input index ${inIdx} out of range [1, ${totalIn}]`);
      }
      for (let k = 1; k < row.length; k++) {
        const signedOut = row[k];
        if (signedOut === 0) continue;
        const absOut = Math.abs(signedOut);
        if (!Number.isInteger(absOut) || absOut < 1 || absOut > totalOut) {
          throw new RangeError(`connect: output index ${signedOut} out of range [1, ${totalOut}]`);
        }
        K[inIdx - 1][absOut - 1] += signedOut > 0 ? 1 : -1;
      }
    }

    const EIn = zerosMat(totalIn, spec.inputs.length);
    for (let j = 0; j < spec.inputs.length; j++) {
      const idx = spec.inputs[j];
      if (!Number.isInteger(idx) || idx < 1 || idx > totalIn) {
        throw new RangeError(`connect: external input index ${idx} out of range [1, ${totalIn}]`);
      }
      EIn[idx - 1][j] = 1;
    }

    const EOut = zerosMat(spec.outputs.length, totalOut);
    for (let i = 0; i < spec.outputs.length; i++) {
      const idx = spec.outputs[i];
      if (!Number.isInteger(idx) || idx < 1 || idx > totalOut) {
        throw new RangeError(`connect: external output index ${idx} out of range [1, ${totalOut}]`);
      }
      EOut[i][idx - 1] = 1;
    }

    return close(ssModels, K, EIn, EOut);
  }

  // Case B: Name-based interconnection.
  let namedSpec: ConnectNamedSpec;
  if (isNamedSpec(connectionsOrInputs)) {
    namedSpec = connectionsOrInputs;
  } else if (Array.isArray(connectionsOrInputs) && Array.isArray(outputsOrInputs)) {
    namedSpec = {
      inputs: connectionsOrInputs as readonly string[],
      outputs: outputsOrInputs as readonly string[],
    };
  } else {
    throw new TypeError(
      'connect: expected (systems, inputs, outputs), (systems, { inputs, outputs, sumBlocks? }), or (systems, Q, inputs, outputs)'
    );
  }

  // Convert any declarative sumBlocks into static-gain StateSpaceModel blocks.
  const allBlocks = ssModels.slice();
  if (namedSpec.sumBlocks) {
    for (const sb of namedSpec.sumBlocks) {
      if (sb.terms.length === 0) {
        throw new RangeError(`connect: sumBlock for '${sb.output}' must have at least one term`);
      }
      const dRow = sb.terms.map((t) => (t.sign === -1 ? -1 : 1));
      const inNames = sb.terms.map((t) => t.name);
      allBlocks.push(
        new StateSpaceModel([], [], [], [dRow], {
          dt,
          inputName: inNames,
          outputName: [sb.output],
        })
      );
    }
  }

  const allInputNames: string[] = [];
  const allOutputNames: string[] = [];
  for (const blk of allBlocks) {
    allInputNames.push(...blk.inputName);
    allOutputNames.push(...blk.outputName);
  }

  const outIndexByName = new Map<string, number>();
  for (let j = 0; j < allOutputNames.length; j++) {
    const nm = allOutputNames[j];
    if (outIndexByName.has(nm)) {
      throw new RangeError(`connect: duplicate output signal name '${nm}'`);
    }
    outIndexByName.set(nm, j);
  }

  const totalIn = allInputNames.length;
  const totalOut = allOutputNames.length;
  const K = zerosMat(totalIn, totalOut);
  for (let i = 0; i < totalIn; i++) {
    const targetOut = outIndexByName.get(allInputNames[i]);
    if (targetOut !== undefined) {
      K[i][targetOut] = 1;
    }
  }

  const EIn = zerosMat(totalIn, namedSpec.inputs.length);
  for (let k = 0; k < namedSpec.inputs.length; k++) {
    const reqName = namedSpec.inputs[k];
    let matched = false;
    for (let i = 0; i < totalIn; i++) {
      if (allInputNames[i] === reqName) {
        EIn[i][k] = 1;
        matched = true;
      }
    }
    if (!matched) {
      throw new RangeError(`connect: external input '${reqName}' not found among system inputs`);
    }
  }

  const EOut = zerosMat(namedSpec.outputs.length, totalOut);
  for (let k = 0; k < namedSpec.outputs.length; k++) {
    const reqName = namedSpec.outputs[k];
    const idx = outIndexByName.get(reqName);
    if (idx === undefined) {
      throw new RangeError(`connect: external output '${reqName}' not found among system outputs`);
    }
    EOut[k][idx] = 1;
  }

  return close(allBlocks, K, EIn, EOut, {
    inputName: namedSpec.inputs,
    outputName: namedSpec.outputs,
  });
}
