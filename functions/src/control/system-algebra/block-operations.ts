/**
 * Structural operations on LTI models: `appendSystems`, `lft`, and the
 * Mathematica-named connect, extract, delete, merge, dual and state-feedback functions.
 *
 * @packageDocumentation
 */

import {
  hcatMat,
  matrixSingularValues,
  mulMat,
  subMat,
  toFiniteMatrix,
  transposeMat,
  zerosMat,
} from '../linalg-helpers.js';
import { aggregateBlockDiag, applyStaticInterconnect, parallel } from '../interconnect.js';
import {
  type LtiModel,
  type LtiModelInput,
  StateSpaceModel,
  TransferFunctionModel,
  ZerosPolesGainModel,
  absorbed,
  toLtiModel,
} from '../models.js';
import type { ControlMatrixInput, LtiSystemOptions } from '../types.js';
import { assertSameDt } from '../system-kernels/delay-channels.js';
import { channelIndices } from '../estimation-regulation/regulators.js';
import {
  hasDelay,
  ioMetadata,
  rebuildStateSpace,
  toStateSpaceModel,
} from '../system-kernels/model-access.js';
import { eliminateStates, transposeRealization } from '../state-realizations/reduction.js';

/** Signal position `[system, channel]`, both zero-based. */
export type SystemPort = readonly [number, number];

/** One connection of {@link systemsConnectionsModel}. */
export interface SystemConnection {
  /** Source output `[system, output]`. */
  from: SystemPort;
  /** Target input `[system, input]`. */
  to: SystemPort;
  /** Gain of the connection (default 1); use -1 for negative feedback. */
  gain?: number;
}

/** Channels and states selected by {@link systemsModelExtract} and {@link systemsModelDelete}. */
export interface ModelSelection {
  /** Zero-based inputs. */
  inputs?: readonly number[];
  /** Zero-based outputs. */
  outputs?: readonly number[];
  /** Zero-based states. */
  states?: readonly number[];
}

const span = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

/** Joined channel names, made unique by the default numbering when two systems share one. */
function joinNames(
  models: readonly LtiModel[],
  key: 'inputName' | 'outputName'
): string[] | undefined {
  const all = models.flatMap((m) => [...m[key]]);
  return new Set(all).size === all.length ? all : undefined;
}

function joinMetadata(models: readonly LtiModel[]): LtiSystemOptions {
  const meta: LtiSystemOptions = {
    dt: models[0].dt,
    inputName: joinNames(models, 'inputName'),
    outputName: joinNames(models, 'outputName'),
    inputDelay: models.flatMap((m) => [...m.inputDelay]),
    outputDelay: models.flatMap((m) => [...m.outputDelay]),
  };
  if (models.some((m) => m.ioDelay !== undefined)) {
    const ins = models.reduce((s, m) => s + m.inputs, 0);
    let at = 0;
    meta.ioDelay = models.flatMap((m) => {
      const left = at;
      at += m.inputs;
      return Array.from({ length: m.outputs }, (_, i) => {
        const row = new Array<number>(ins).fill(0);
        m.ioDelay?.[i].forEach((d, j) => {
          row[left + j] = d;
        });
        return row;
      });
    });
  }
  return meta;
}

/**
 * Group systems into one block-diagonal model (MATLAB `append`).
 *
 * The inputs and outputs are stacked and no signals are shared. Transfer functions give a
 * transfer matrix; any other mix gives a state-space model. (`append` in this package adds
 * an element to a list, hence the name.)
 *
 * @param systems - One or more LTI models with a common sample time
 * @returns Block-diagonal model
 *
 * @example
 * appendSystems(tf([1], [1, 1]), tf([2], [1, 2])).outputs; // => 2
 */
export function appendSystems(...systems: readonly LtiModelInput[]): LtiModel {
  if (systems.length === 0) throw new RangeError('appendSystems: at least one system is required');
  const models = systems.map((s) => toLtiModel(s, 'any', 'appendSystems'));
  models.forEach((m) => assertSameDt(models[0].dt, m.dt, 'appendSystems'));
  const meta = joinMetadata(models);
  if (models.every((m) => m instanceof TransferFunctionModel)) {
    if (models.length === 1) return models[0];
    const ins = models.reduce((s, m) => s + m.inputs, 0);
    let at = 0;
    const num: number[][][] = [];
    const den: number[][][] = [];
    for (const m of models) {
      for (let i = 0; i < m.outputs; i++) {
        const n: number[][] = Array.from({ length: ins }, () => [0]);
        const d: number[][] = Array.from({ length: ins }, () => [1]);
        for (let j = 0; j < m.inputs; j++) {
          n[at + j] = m.numMatrix[i][j].slice();
          d[at + j] = m.denMatrix[i][j].slice();
        }
        num.push(n);
        den.push(d);
      }
      at += m.inputs;
    }
    return new TransferFunctionModel(num, den, meta);
  }
  const ss = models.map((m) => toStateSpaceModel(m, 'appendSystems'));
  const s = aggregateBlockDiag(ss);
  return new StateSpaceModel(s.A, s.B, s.C, s.D, meta);
}

/**
 * Merge systems into one model with stacked inputs and outputs (Mathematica
 * `SystemsModelMerge`); see {@link appendSystems}.
 *
 * @param systems - LTI models with a common sample time
 * @returns Block-diagonal model
 *
 * @example
 * systemsModelMerge([tf([1], [1, 1]), tf([2], [1, 2])]).inputs; // => 2
 */
export function systemsModelMerge(systems: readonly LtiModelInput[]): LtiModel {
  if (!Array.isArray(systems)) {
    throw new TypeError('systemsModelMerge: expected an array of systems');
  }
  return appendSystems(...systems);
}

/** State-space model without delays; sample delays become states, continuous ones throw. */
function delayFree(sys: LtiModelInput, name: string): StateSpaceModel {
  return toStateSpaceModel(absorbed(toLtiModel(sys, 'any', name), name), name);
}

/**
 * Redheffer star product and linear fractional transformations (MATLAB `lft`).
 *
 * The last `ny` outputs of `sys1` drive the first `ny` inputs of `sys2`, and the first
 * `nu` outputs of `sys2` drive the last `nu` inputs of `sys1`. Without `nu` and `ny`, the
 * smaller system is absorbed completely: the lower transformation `F_l(sys1, sys2)` when
 * `sys2` fits into `sys1`, else the upper one.
 *
 * @param sys1 - First system
 * @param sys2 - Second system
 * @param nu - Number of signals from `sys2` to `sys1`
 * @param ny - Number of signals from `sys1` to `sys2`
 * @returns State-space model of the interconnection
 *
 * @example
 * // F_l([[0, 1], [1, 0.5]], 1) = 0 + 1 * 1 / (1 - 0.5) * 1
 * lft(ss([], [], [], [[0, 1], [1, 0.5]]), ss([], [], [], [[1]])).D; // => [[2]]
 */
export function lft(
  sys1: LtiModelInput,
  sys2: LtiModelInput,
  nu?: number,
  ny?: number
): StateSpaceModel {
  const a = delayFree(sys1, 'lft');
  const b = delayFree(sys2, 'lft');
  const dt = assertSameDt(a.dt, b.dt, 'lft');
  if ((nu === undefined) !== (ny === undefined)) {
    throw new TypeError('lft: give both nu and ny, or neither');
  }
  let u = nu;
  let y = ny;
  if (u === undefined || y === undefined) {
    if (b.outputs <= a.inputs && b.inputs <= a.outputs) {
      [u, y] = [b.outputs, b.inputs];
    } else if (a.inputs <= b.outputs && a.outputs <= b.inputs) {
      [u, y] = [a.inputs, a.outputs];
    } else {
      throw new RangeError('lft: neither system fits into the other; give nu and ny');
    }
  }
  if (
    !Number.isInteger(u) ||
    !Number.isInteger(y) ||
    u < 0 ||
    y < 0 ||
    u > Math.min(a.inputs, b.outputs) ||
    y > Math.min(a.outputs, b.inputs)
  ) {
    throw new RangeError(`lft: nu = ${u} and ny = ${y} do not match the system sizes`);
  }
  const agg = aggregateBlockDiag([a, b]);
  const totalIn = a.inputs + b.inputs;
  const totalOut = a.outputs + b.outputs;
  const K = zerosMat(totalIn, totalOut);
  for (let i = 0; i < u; i++) K[a.inputs - u + i][a.outputs + i] = 1;
  for (let i = 0; i < y; i++) K[a.inputs + i][a.outputs - y + i] = 1;
  const freeIn = [...span(a.inputs - u), ...span(b.inputs - y).map((i) => a.inputs + y + i)];
  const freeOut = [...span(a.outputs - y), ...span(b.outputs - u).map((i) => a.outputs + u + i)];
  if (freeIn.length === 0 || freeOut.length === 0) {
    throw new RangeError('lft: the interconnection leaves no external inputs or outputs');
  }
  const EIn = zerosMat(totalIn, freeIn.length);
  freeIn.forEach((i, j) => {
    EIn[i][j] = 1;
  });
  const EOut = zerosMat(freeOut.length, totalOut);
  freeOut.forEach((i, j) => {
    EOut[j][i] = 1;
  });
  const s = applyStaticInterconnect(agg, K, EIn, EOut);
  return new StateSpaceModel(s.A, s.B, s.C, s.D, dt);
}

/**
 * Connect several systems by a list of signals (Mathematica `SystemsConnectionsModel`).
 *
 * @param systems - LTI models with a common sample time
 * @param connections - Signals `{ from: [system, output], to: [system, input], gain }`; several
 *   signals into one input add up
 * @param inputs - External inputs as `[system, input]` ports
 * @param outputs - External outputs as `[system, output]` ports
 * @returns State-space model of the network
 *
 * @example
 * systemsConnectionsModel([C, G], [
 *   { from: [0, 0], to: [1, 0] },
 *   { from: [1, 0], to: [0, 0], gain: -1 },
 * ], [[0, 0]], [[1, 0]]);
 */
export function systemsConnectionsModel(
  systems: readonly LtiModelInput[],
  connections: readonly SystemConnection[],
  inputs: readonly SystemPort[],
  outputs: readonly SystemPort[]
): StateSpaceModel {
  const name = 'systemsConnectionsModel';
  if (!Array.isArray(systems) || systems.length === 0) {
    throw new TypeError(`${name}: expected a non-empty array of systems`);
  }
  const models = systems.map((s) => delayFree(s, name));
  models.forEach((m) => assertSameDt(models[0].dt, m.dt, name));
  const inAt: number[] = [];
  const outAt: number[] = [];
  let totalIn = 0;
  let totalOut = 0;
  for (const m of models) {
    inAt.push(totalIn);
    outAt.push(totalOut);
    totalIn += m.inputs;
    totalOut += m.outputs;
  }
  const port = (p: SystemPort, side: 'input' | 'output'): number => {
    if (!Array.isArray(p) || p.length !== 2) {
      throw new TypeError(`${name}: a port must be [system, ${side}]`);
    }
    const [s, c] = p;
    const count = side === 'input' ? models[s]?.inputs : models[s]?.outputs;
    if (count === undefined || !Number.isInteger(c) || c < 0 || c >= count) {
      throw new RangeError(`${name}: ${side} port [${s}, ${c}] does not exist`);
    }
    return (side === 'input' ? inAt : outAt)[s] + c;
  };
  if (inputs.length === 0 || outputs.length === 0) {
    throw new RangeError(`${name}: at least one external input and output are required`);
  }
  const K = zerosMat(totalIn, totalOut);
  for (const c of connections) {
    const gain = c.gain ?? 1;
    if (!Number.isFinite(gain)) throw new RangeError(`${name}: gains must be finite, got ${gain}`);
    K[port(c.to, 'input')][port(c.from, 'output')] += gain;
  }
  const EIn = zerosMat(totalIn, inputs.length);
  inputs.forEach((p, j) => {
    EIn[port(p, 'input')][j] = 1;
  });
  const EOut = zerosMat(outputs.length, totalOut);
  outputs.forEach((p, i) => {
    EOut[i][port(p, 'output')] = 1;
  });
  const s = applyStaticInterconnect(aggregateBlockDiag(models), K, EIn, EOut);
  return new StateSpaceModel(s.A, s.B, s.C, s.D, models[0].dt);
}

/**
 * Parallel connection of two or more systems (Mathematica `SystemsModelParallelConnect`).
 *
 * The systems share their inputs and their outputs add up. With two systems, index pairs
 * select the shared inputs and the summed outputs, and the others stay separate.
 *
 * @param systems - LTI models
 * @param inputs - Shared inputs as pairs `[input of sys1, input of sys2]` (two systems only)
 * @param outputs - Summed outputs as pairs `[output of sys1, output of sys2]` (two systems only)
 * @returns Interconnected model
 *
 * @example
 * systemsModelParallelConnect([tf([1], [1, 1]), tf([1], [1, 2])]); // (2 s + 3)/(s^2 + 3 s + 2)
 */
export function systemsModelParallelConnect(
  systems: readonly LtiModelInput[],
  inputs?: readonly SystemPort[],
  outputs?: readonly SystemPort[]
): LtiModel {
  const name = 'systemsModelParallelConnect';
  if (!Array.isArray(systems) || systems.length === 0) {
    throw new TypeError(`${name}: expected a non-empty array of systems`);
  }
  if (inputs === undefined && outputs === undefined) {
    return systems
      .slice(1)
      .reduce<LtiModel>((acc, s) => parallel(acc, s), toLtiModel(systems[0], 'any', name));
  }
  if (systems.length !== 2) throw new RangeError(`${name}: channel pairs need exactly two systems`);
  const [a, b] = systems.map((s) => toLtiModel(s, 'any', name));
  const pairs = (
    v: readonly SystemPort[] | undefined,
    n1: number,
    n2: number
  ): readonly SystemPort[] => {
    if (v !== undefined) return v;
    if (n1 !== n2) throw new RangeError(`${name}: give channel pairs for systems of unequal size`);
    return span(n1).map((i): SystemPort => [i, i]);
  };
  const ip = pairs(inputs, a.inputs, b.inputs);
  const op = pairs(outputs, a.outputs, b.outputs);
  return parallel(
    a,
    b,
    ip.map((q) => q[0]),
    ip.map((q) => q[1]),
    op.map((q) => q[0]),
    op.map((q) => q[1])
  );
}

function selectChannels(
  model: LtiModel,
  ins: readonly number[],
  outs: readonly number[]
): LtiModel {
  const meta: LtiSystemOptions = {
    dt: model.dt,
    name: model.name,
    inputName: ins.map((j) => model.inputName[j]),
    outputName: outs.map((i) => model.outputName[i]),
    inputDelay: ins.map((j) => model.inputDelay[j]),
    outputDelay: outs.map((i) => model.outputDelay[i]),
    ioDelay: model.ioDelay && outs.map((i) => ins.map((j) => model.ioDelay![i][j])),
  };
  if (model instanceof ZerosPolesGainModel) return model;
  if (model instanceof TransferFunctionModel) {
    return new TransferFunctionModel(
      outs.map((i) => ins.map((j) => model.numMatrix[i][j].slice())),
      outs.map((i) => ins.map((j) => model.denMatrix[i][j].slice())),
      meta
    );
  }
  return new StateSpaceModel(
    model.A,
    model.B.map((r) => ins.map((j) => r[j])),
    outs.map((i) => (model.states > 0 ? model.C[i].slice() : [])),
    outs.map((i) => ins.map((j) => model.D[i][j])),
    { ...meta, stateName: model.stateName }
  );
}

function extractModel(
  sys: LtiModelInput,
  sel: ModelSelection,
  remove: boolean,
  name: string
): LtiModel {
  const model = toLtiModel(sys, 'any', name);
  const pick = (v: readonly number[] | undefined, count: number, label: string): number[] => {
    const list = channelIndices(v, count, remove ? [] : span(count), label, name);
    return remove ? span(count).filter((i) => !list.includes(i)) : list;
  };
  const ins = pick(sel.inputs, model.inputs, 'inputs');
  const outs = pick(sel.outputs, model.outputs, 'outputs');
  if (ins.length === 0 || outs.length === 0) {
    throw new RangeError(`${name}: the result must keep at least one input and one output`);
  }
  const out = selectChannels(model, ins, outs);
  if (sel.states === undefined) return out;
  if (!(out instanceof StateSpaceModel)) {
    throw new RangeError(`${name}: states can only be selected in a state-space model`);
  }
  const keep = pick(sel.states, out.states, 'states');
  const kept = new Set(keep);
  const drop = new Set(span(out.states).filter((i) => !kept.has(i)));
  const s = eliminateStates(out, drop, 'truncate', out.dt, name);
  return rebuildStateSpace(s, out, {
    stateName: out.stateName.filter((_, i) => kept.has(i)),
  });
}

/**
 * Extract inputs, outputs and states of a system (Mathematica `SystemsModelExtract`).
 *
 * Omitted lists keep every channel. Channels follow the order of the list; kept states stay
 * in their original order.
 *
 * @param sys - LTI model
 * @param selection - `{ inputs, outputs, states }`, zero-based
 * @returns Subsystem of the same model type
 *
 * @example
 * systemsModelExtract(ss([[-1]], [[1, 2]], [[1]], [[0, 0]]), { inputs: [1] }).toSs().B; // => [[2]]
 */
export function systemsModelExtract(sys: LtiModelInput, selection: ModelSelection): LtiModel {
  return extractModel(sys, selection, false, 'systemsModelExtract');
}

/**
 * Delete inputs, outputs and states of a system (Mathematica `SystemsModelDelete`).
 *
 * @param sys - LTI model
 * @param selection - `{ inputs, outputs, states }` to remove, zero-based
 * @returns Remaining subsystem of the same model type
 *
 * @example
 * systemsModelDelete(ss([[-1]], [[1, 2]], [[1]], [[0, 0]]), { inputs: [0] }).toSs().B; // => [[2]]
 */
export function systemsModelDelete(sys: LtiModelInput, selection: ModelSelection): LtiModel {
  return extractModel(sys, selection, true, 'systemsModelDelete');
}

/**
 * Dual (transposed) system (Mathematica `DualSystemsModel`).
 *
 * State-space models become `(A^T, C^T, B^T, D^T)`; transfer matrices are transposed.
 *
 * @param sys - LTI model
 * @returns Dual model of the same type
 *
 * @example
 * dualSystemsModel(ss([[1, 2], [3, 4]], [[5], [6]], [[7, 8]], [[0]])).toSs().B; // => [[7], [8]]
 */
export function dualSystemsModel(sys: LtiModelInput): LtiModel {
  const model = toLtiModel(sys, 'any', 'dualSystemsModel');
  const meta = ioMetadata(model);
  const swapped: LtiSystemOptions = {
    ...meta,
    inputName: meta.outputName,
    outputName: meta.inputName,
    inputDelay: meta.outputDelay,
    outputDelay: meta.inputDelay,
    ioDelay: meta.ioDelay && transposeMat(meta.ioDelay, model.inputs),
  };
  if (model instanceof StateSpaceModel) {
    const d = transposeRealization(model);
    return new StateSpaceModel(d.A, d.B, d.C, d.D, { ...swapped, stateName: model.stateName });
  }
  if (model instanceof ZerosPolesGainModel) return model;
  const flip = (M: readonly (readonly (readonly number[])[])[]): number[][][] =>
    span(model.inputs).map((j) => M.map((r) => r[j].slice()));
  return new TransferFunctionModel(flip(model.numMatrix), flip(model.denMatrix), swapped);
}

/**
 * Close a state-feedback loop `u = v - K x` (Mathematica `SystemsModelStateFeedbackConnect`).
 *
 * The closed loop is `A - B K`, `C - D K`; the inputs `v` stay available.
 *
 * @param sys - LTI plant
 * @param K - State-feedback gain, one row per controlled input
 * @param controls - Zero-based controlled inputs (default: all)
 * @returns Closed-loop state-space model
 *
 * @example
 * systemsModelStateFeedbackConnect(ss([[1]], [[1]], [[1]], [[0]]), [[3]]).A; // => [[-2]]
 */
export function systemsModelStateFeedbackConnect(
  sys: LtiModelInput,
  K: ControlMatrixInput,
  controls?: readonly number[]
): StateSpaceModel {
  const name = 'systemsModelStateFeedbackConnect';
  const g = toStateSpaceModel(sys, name);
  if (hasDelay(g)) throw new RangeError(`${name}: models with delays are not supported`);
  const idx = channelIndices(controls, g.inputs, span(g.inputs), 'controls', name);
  const k = toFiniteMatrix(K, name);
  if (k.length !== idx.length || k[0]?.length !== g.states) {
    throw new RangeError(`${name}: K must be ${idx.length} x ${g.states}`);
  }
  const pick = (M: number[][]): number[][] => M.map((r) => idx.map((j) => r[j]));
  return rebuildStateSpace(
    {
      A: subMat(g.A, mulMat(pick(g.B), k)),
      B: g.B,
      C: subMat(g.C, mulMat(pick(g.D), k)),
      D: g.D,
    },
    g,
    { stateName: g.stateName }
  );
}

/**
 * Vector relative orders of a linear system (Mathematica
 * `SystemsModelVectorRelativeOrders`).
 *
 * For each output, the number of differentiations (delays in discrete time) after which an
 * input appears: 0 with direct feedthrough, else the smallest `r` with
 * `C_i A^(r-1) B != 0`, and `Infinity` when no input ever reaches the output.
 *
 * @param sys - LTI model
 * @param tol - Relative tolerance of the zero test (default `1e-12`)
 * @returns One relative order per output
 *
 * @example
 * linearRelativeOrders(tf([1], [1, 3, 2])); // => [2]
 */
export function linearRelativeOrders(sys: LtiModelInput, tol = 1e-12): number[] {
  const g = toStateSpaceModel(sys, 'systemsModelVectorRelativeOrders');
  const n = g.states;
  const bNorm = n > 0 ? (matrixSingularValues(g.B)[0] ?? 0) : 0;
  const aNorm = n > 0 ? matrixSingularValues(g.A)[0] : 0;
  return span(g.outputs).map((i) => {
    if (g.D[i].some((v) => v !== 0)) return 0;
    let row = n > 0 ? [g.C[i].slice()] : [[]];
    const scale = Math.hypot(...row[0]) * bNorm;
    let growth = 1;
    for (let r = 1; r <= n; r++) {
      if (mulMat(row, g.B)[0].some((v) => Math.abs(v) > tol * scale * growth)) return r;
      row = mulMat(row, g.A);
      growth *= Math.max(aNorm, 1e-300);
    }
    return Number.POSITIVE_INFINITY;
  });
}

/** Output controllability matrix `[C B, C A B, ..., C A^(n-1) B, D]`. */
export function outputControllabilityRows(g: StateSpaceModel): number[][] {
  let P = g.B;
  let out: number[][] = [];
  for (let k = 0; k < g.states; k++) {
    out = k === 0 ? mulMat(g.C, P) : hcatMat(out, mulMat(g.C, P));
    P = mulMat(g.A, P);
  }
  return out.length === 0 ? g.D.map((r) => r.slice()) : hcatMat(out, g.D);
}
