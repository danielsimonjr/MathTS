/**
 * Column-at-a-time execution of a scalar register tape.
 *
 * One instruction runs over a block of rows before the next instruction starts,
 * so the operator is looked up once per block instead of once per row, and
 * `+ - * /` run as plain loops. Rows do not interact, so every value and every
 * partial derivative is the same double as in a row-at-a-time run.
 *
 * @packageDocumentation
 */

import {
  getScalarBinaryOperator,
  getScalarNaryOperator,
  getScalarUnaryOperator,
  type LoweredScalarFn,
  type ScalarOperator,
} from '@danielsimonjr/mathts-expression';
import { roundColumn, roundToPrecision, type ScalarPrecision } from './scalar-precision.js';

/**
 * One register instruction. Each register is written once. The tape holds operator names, so it
 * can go to a worker.
 */
export type TapeInstr =
  | { readonly tag: 'const'; readonly dest: number; readonly value: number }
  | { readonly tag: 'column'; readonly dest: number; readonly index: number }
  | { readonly tag: 'param'; readonly dest: number; readonly index: number }
  | { readonly tag: 'mov'; readonly dest: number; readonly src: number }
  | {
      readonly tag: 'bin';
      readonly dest: number;
      readonly op: ScalarOperator;
      readonly left: number;
      readonly right: number;
    }
  | {
      readonly tag: 'unary';
      readonly dest: number;
      readonly fn: LoweredScalarFn;
      readonly arg: number;
    }
  | {
      readonly tag: 'nary';
      readonly dest: number;
      readonly op: ScalarOperator;
      readonly args: readonly number[];
    };

/** Rows per block: registers of a mid-size tree stay inside the L2 cache. */
export const TAPE_BLOCK_ROWS = 512;

/** Which derivatives a run calculates. */
export interface TapeLanes {
  readonly count: number;
  readonly target: 'param' | 'variable';
  /** Row-major output, `count` entries per row. */
  readonly out: Float64Array;
  /** Calculates the derivatives of a block from its values, instead of lanes. */
  readonly sweep?: LaneSweep;
}

/**
 * Writes the derivatives of the rows `offset .. offset + n`, whose values are in `regs`,
 * to `lanes.out`. Returns `false` when the block needs a run with lanes.
 */
export type LaneSweep = (
  regs: TapeRegisters,
  offset: number,
  n: number,
  valid: Uint8Array,
  lanes: TapeLanes
) => boolean;

/** Working memory of one compiled tree; reused by every call. */
export class TapeRegisters {
  /** Buffer that instructions write, per register. */
  readonly own: Float64Array[] = [];
  /** Where a register is read: its own buffer, or a part of an input column. */
  readonly view: Float64Array[] = [];
  /** Lane buffers, `lanes * block` entries per register; `null` marks an all-zero register. */
  readonly tangent: (Float64Array | null)[] = [];
  private readonly ownTangent: Float64Array[] = [];
  private rows = 0;

  constructor(private readonly count: number) {}

  /** Makes room for `rows` rows (at most one block). */
  reserve(rows: number): void {
    if (rows <= this.rows) return;
    this.rows = rows;
    for (let r = 0; r < this.count; r++) this.own[r] = new Float64Array(rows);
    this.ownTangent.length = 0;
  }

  /** The lane buffer of `register`, not cleared. */
  lanes(register: number, lanes: number): Float64Array {
    const size = lanes * this.rows;
    const buffer = this.ownTangent[register];
    if (buffer !== undefined && buffer.length === size) return buffer;
    return (this.ownTangent[register] = new Float64Array(size));
  }

  /** Distance between two lanes in a lane buffer. */
  get stride(): number {
    return this.rows;
  }
}

/** Marks rows whose result is not finite; returns `false` when there is one. */
function markFinite(result: Float64Array, valid: Uint8Array, offset: number, n: number): boolean {
  // `v - v` is 0 for a finite number and NaN for any other.
  let probe = 0;
  for (let i = 0; i < n; i++) probe += result[i]! - result[i]!;
  if (probe === 0) return true;
  for (let i = 0; i < n; i++) {
    if (!Number.isFinite(result[i])) valid[offset + i] = 0;
  }
  return false;
}

/**
 * `out[i] = evaluate(...)` for every valid row. An invalid row is not passed to the
 * operator, because a user-defined function may not accept its operands.
 */
function mapValid(
  out: Float64Array,
  valid: Uint8Array,
  offset: number,
  n: number,
  at: (row: number) => number
): boolean {
  let ok = true;
  for (let i = 0; i < n; i++) {
    if (valid[offset + i] === 0) {
      out[i] = Number.NaN;
      ok = false;
      continue;
    }
    const result: unknown = at(i);
    if (typeof result === 'number' && Number.isFinite(result)) {
      out[i] = result;
    } else {
      out[i] = Number.NaN;
      valid[offset + i] = 0;
      ok = false;
    }
  }
  return ok;
}

function runBinary(
  instr: Extract<TapeInstr, { tag: 'bin' }>,
  regs: TapeRegisters,
  valid: Uint8Array,
  offset: number,
  n: number,
  allValid: boolean
): boolean {
  const a = regs.view[instr.left]!;
  const b = regs.view[instr.right]!;
  const out = regs.own[instr.dest]!;
  switch (instr.op) {
    case '+':
      for (let i = 0; i < n; i++) out[i] = a[i]! + b[i]!;
      break;
    case '-':
      for (let i = 0; i < n; i++) out[i] = a[i]! - b[i]!;
      break;
    case '*':
      for (let i = 0; i < n; i++) out[i] = a[i]! * b[i]!;
      break;
    case '/':
      for (let i = 0; i < n; i++) out[i] = a[i]! / b[i]!;
      break;
    default: {
      const { evaluate } = getScalarBinaryOperator(instr.op)!;
      if (allValid) {
        for (let i = 0; i < n; i++) out[i] = evaluate(a[i]!, b[i]!);
        break;
      }
      return mapValid(out, valid, offset, n, (i) => evaluate(a[i]!, b[i]!));
    }
  }
  return markFinite(out, valid, offset, n) && allValid;
}

function runUnary(
  instr: Extract<TapeInstr, { tag: 'unary' }>,
  regs: TapeRegisters,
  valid: Uint8Array,
  offset: number,
  n: number,
  allValid: boolean
): boolean {
  const { evaluate } = getScalarUnaryOperator(instr.fn)!;
  const a = regs.view[instr.arg]!;
  const out = regs.own[instr.dest]!;
  if (allValid) {
    for (let i = 0; i < n; i++) out[i] = evaluate(a[i]!);
    return markFinite(out, valid, offset, n);
  }
  return mapValid(out, valid, offset, n, (i) => evaluate(a[i]!));
}

function runNary(
  instr: Extract<TapeInstr, { tag: 'nary' }>,
  regs: TapeRegisters,
  valid: Uint8Array,
  offset: number,
  n: number
): boolean {
  const { evaluate } = getScalarNaryOperator(instr.op)!;
  const args = instr.args.map((reg) => regs.view[reg]!);
  const row = new Array<number>(args.length);
  return mapValid(regs.own[instr.dest]!, valid, offset, n, (i) => {
    for (let k = 0; k < args.length; k++) row[k] = args[k]![i]!;
    return evaluate(...row);
  });
}

/** One operand of a tangent update: its partial factor per row, and its lanes. */
interface TangentTerm {
  readonly lanes: Float64Array;
  readonly factor: (row: number) => number;
}

/**
 * `out = sum of factor * lane` over the operands, as in a row-at-a-time run: a zero
 * lane entry contributes nothing, and a factor that is not finite gives `NaN`.
 */
function combineTangents(
  terms: readonly TangentTerm[],
  out: Float64Array,
  lanes: number,
  stride: number,
  valid: Uint8Array,
  offset: number,
  n: number
): void {
  const factors = new Array<number>(terms.length);
  for (let i = 0; i < n; i++) {
    if (valid[offset + i] === 0) continue;
    let known = 0;
    for (let p = 0; p < lanes; p++) {
      const at = p * stride + i;
      let sum = 0;
      for (let k = 0; k < terms.length; k++) {
        const lane = terms[k]!.lanes[at]!;
        if (lane === 0) continue;
        if ((known & (1 << k)) === 0) {
          factors[k] = terms[k]!.factor(i);
          known |= 1 << k;
        }
        const factor = factors[k]!;
        if (!Number.isFinite(factor)) {
          sum = Number.NaN;
          break;
        }
        sum += lane * factor;
      }
      out[at] = sum;
    }
  }
}

function binaryTangent(
  instr: Extract<TapeInstr, { tag: 'bin' }>,
  regs: TapeRegisters,
  lanes: number,
  valid: Uint8Array,
  offset: number,
  n: number
): Float64Array | null {
  const dl = regs.tangent[instr.left]!;
  const dr = regs.tangent[instr.right]!;
  if (dl === null && dr === null) return null;
  const a = regs.view[instr.left]!;
  const b = regs.view[instr.right]!;
  const out = regs.lanes(instr.dest, lanes);
  const { stride } = regs;
  // `0 + ...` keeps a zero partial positive, as the generic sum does.
  if (instr.op === '+' || instr.op === '-' || instr.op === '*') {
    for (let p = 0; p < lanes; p++) {
      const base = p * stride;
      if (instr.op === '*') {
        if (dl !== null && dr !== null) {
          for (let i = 0; i < n; i++) {
            out[base + i] = 0 + dl[base + i]! * b[i]! + dr[base + i]! * a[i]!;
          }
        } else if (dl !== null) {
          for (let i = 0; i < n; i++) out[base + i] = 0 + dl[base + i]! * b[i]!;
        } else {
          for (let i = 0; i < n; i++) out[base + i] = 0 + dr![base + i]! * a[i]!;
        }
      } else if (dr === null) {
        for (let i = 0; i < n; i++) out[base + i] = 0 + dl![base + i]!;
      } else {
        const sign = instr.op === '+' ? 1 : -1;
        if (dl === null) {
          for (let i = 0; i < n; i++) out[base + i] = 0 + sign * dr[base + i]!;
        } else {
          for (let i = 0; i < n; i++) out[base + i] = 0 + dl[base + i]! + sign * dr[base + i]!;
        }
      }
    }
    return out;
  }
  const spec = getScalarBinaryOperator(instr.op)!;
  const value = regs.own[instr.dest]!;
  const terms: TangentTerm[] = [];
  if (dl !== null) {
    terms.push({ lanes: dl, factor: (i) => spec.gradientLeft(a[i]!, b[i]!, value[i]!) });
  }
  if (dr !== null) {
    terms.push({ lanes: dr, factor: (i) => spec.gradientRight(a[i]!, b[i]!, value[i]!) });
  }
  combineTangents(terms, out, lanes, stride, valid, offset, n);
  return out;
}

function seedTangent(
  regs: TapeRegisters,
  register: number,
  lane: number,
  lanes: number,
  n: number
): Float64Array {
  const out = regs.lanes(register, lanes);
  out.fill(0);
  out.fill(1, lane * regs.stride, lane * regs.stride + n);
  return out;
}

/** Runs the tape for the rows `start .. start + n`; returns `false` when one is invalid. */
function runBlock(
  tape: readonly TapeInstr[],
  regs: TapeRegisters,
  columns: readonly Float64Array[],
  params: ArrayLike<number>,
  start: number,
  n: number,
  valid: Uint8Array,
  precision: ScalarPrecision,
  lanes: TapeLanes | undefined
): boolean {
  let allValid = true;
  const { view, own, tangent } = regs;
  for (const instr of tape) {
    const { dest } = instr;
    switch (instr.tag) {
      case 'const':
        own[dest]!.fill(instr.value, 0, n);
        break;
      case 'param':
        own[dest]!.fill(params[instr.index]!, 0, n);
        break;
      case 'column': {
        const column = columns[instr.index]!;
        if (precision !== 64) {
          own[dest]!.set(
            start === 0 && column.length === n ? column : column.subarray(start, start + n)
          );
        } else {
          // Read in place: only `own` buffers are written.
          view[dest] =
            start === 0 && column.length === n ? column : column.subarray(start, start + n);
        }
        break;
      }
      case 'mov': {
        const src = view[instr.src]!;
        const out = own[dest]!;
        for (let i = 0; i < n; i++) out[i] = src[i]!;
        break;
      }
      case 'bin':
      case 'unary':
      case 'nary':
        break;
    }
    if (instr.tag === 'bin') {
      allValid = runBinary(instr, regs, valid, start, n, allValid);
      if (precision !== 64) {
        roundColumn(own[dest]!, n, precision);
        allValid = markFinite(own[dest]!, valid, start, n) && allValid;
      }
      if (lanes !== undefined) {
        tangent[dest] = binaryTangent(instr, regs, lanes.count, valid, start, n);
      }
      view[dest] = own[dest]!;
      continue;
    }
    if (instr.tag === 'unary') {
      allValid = runUnary(instr, regs, valid, start, n, allValid);
      const lane = lanes === undefined ? null : tangent[instr.arg]!;
      if (lanes !== undefined && lane !== null) {
        const { gradient } = getScalarUnaryOperator(instr.fn)!;
        const x = view[instr.arg]!;
        const y = own[dest]!;
        const out = regs.lanes(dest, lanes.count);
        const term = { lanes: lane, factor: (i: number) => gradient(x[i]!, y[i]!) };
        unaryTangent(term, out, lanes.count, regs.stride, valid, start, n);
        tangent[dest] = out;
      } else {
        tangent[dest] = null;
      }
    } else if (instr.tag === 'nary') {
      allValid = runNary(instr, regs, valid, start, n);
      if (lanes !== undefined) {
        tangent[dest] = naryTangent(instr, regs, lanes.count, valid, start, n);
      }
    } else if (instr.tag === 'mov') {
      allValid = markFinite(own[dest]!, valid, start, n) && allValid;
      const lane = lanes === undefined ? null : tangent[instr.src]!;
      if (lane === null) {
        tangent[dest] = null;
      } else {
        const out = regs.lanes(dest, lanes!.count);
        out.set(lane);
        tangent[dest] = out;
      }
    } else if (lanes !== undefined) {
      const seeded =
        (instr.tag === 'param' && lanes.target === 'param') ||
        (instr.tag === 'column' && lanes.target === 'variable');
      tangent[dest] = seeded ? seedTangent(regs, dest, instr.index, lanes.count, n) : null;
    }
    if (instr.tag !== 'column' || precision !== 64) {
      if (precision !== 64) {
        roundColumn(own[dest]!, n, precision);
        // A leaf is stored as it is; an operator result must stay finite.
        if (instr.tag === 'unary' || instr.tag === 'nary') {
          allValid = markFinite(own[dest]!, valid, start, n) && allValid;
        }
      }
      view[dest] = own[dest]!;
    }
  }
  return allValid;
}

/** `al * f'(x)`; a zero lane entry gives a zero, whatever the derivative is. */
function unaryTangent(
  term: TangentTerm,
  out: Float64Array,
  lanes: number,
  stride: number,
  valid: Uint8Array,
  offset: number,
  n: number
): void {
  for (let i = 0; i < n; i++) {
    if (valid[offset + i] === 0) continue;
    let factor: number | undefined;
    for (let p = 0; p < lanes; p++) {
      const at = p * stride + i;
      const lane = term.lanes[at]!;
      if (lane === 0) {
        out[at] = 0;
        continue;
      }
      factor ??= term.factor(i);
      out[at] = Number.isFinite(factor) ? lane * factor : Number.NaN;
    }
  }
}

function naryTangent(
  instr: Extract<TapeInstr, { tag: 'nary' }>,
  regs: TapeRegisters,
  lanes: number,
  valid: Uint8Array,
  offset: number,
  n: number
): Float64Array | null {
  const spec = getScalarNaryOperator(instr.op)!;
  const args = instr.args.map((reg) => regs.view[reg]!);
  const value = regs.own[instr.dest]!;
  let row = -1;
  let factors: readonly number[] = [];
  // One `gradient` call gives the partials of all arguments of a row.
  const factorOf = (k: number) => (i: number) => {
    if (i !== row) {
      row = i;
      factors = spec.gradient(
        args.map((arg) => arg[i]!),
        value[i]!
      );
    }
    return factors[k]!;
  };
  const terms: TangentTerm[] = [];
  instr.args.forEach((reg, k) => {
    const lane = regs.tangent[reg]!;
    if (lane !== null) terms.push({ lanes: lane, factor: factorOf(k) });
  });
  if (terms.length === 0) return null;
  const out = regs.lanes(instr.dest, lanes);
  combineTangents(terms, out, lanes, regs.stride, valid, offset, n);
  return out;
}

/**
 * Runs `tape` over `rows` rows. Writes `values` (`NaN` for an invalid row), clears
 * the `valid` byte of each invalid row, and writes `lanes.out` when given.
 *
 * @returns `true` when every row is valid.
 */
export function runTapeColumns(
  tape: readonly TapeInstr[],
  rootReg: number,
  regs: TapeRegisters,
  columns: readonly Float64Array[],
  params: ArrayLike<number>,
  rows: number,
  values: Float64Array,
  valid: Uint8Array,
  precision: ScalarPrecision,
  lanes?: TapeLanes
): boolean {
  let allValid = true;
  valid.fill(1);
  regs.reserve(Math.min(rows, TAPE_BLOCK_ROWS));
  for (let start = 0; start < rows; start += TAPE_BLOCK_ROWS) {
    const n = Math.min(TAPE_BLOCK_ROWS, rows - start);
    const sweep = lanes?.sweep;
    const run = (withLanes: TapeLanes | undefined): boolean =>
      runBlock(tape, regs, columns, params, start, n, valid, precision, withLanes);
    const ok = run(sweep === undefined ? lanes : undefined);
    const root = regs.view[rootReg]!;
    if (ok) {
      for (let i = 0; i < n; i++) values[start + i] = root[i]!;
    } else {
      allValid = false;
      for (let i = 0; i < n; i++) {
        values[start + i] = valid[start + i] === 0 ? Number.NaN : root[i]!;
      }
    }
    if (lanes !== undefined && lanes.count > 0) {
      if (sweep !== undefined) {
        if (sweep(regs, start, n, valid, lanes)) continue;
        run(lanes);
      }
      const { count, out } = lanes;
      const tangent = regs.tangent[rootReg]!;
      for (let i = 0; i < n; i++) {
        const row = (start + i) * count;
        const isValid = valid[start + i] !== 0;
        for (let p = 0; p < count; p++) {
          out[row + p] = !isValid
            ? Number.NaN
            : tangent === null
              ? 0
              : tangent[p * regs.stride + i]!;
        }
      }
    }
  }
  return allValid;
}

/**
 * Runs `tape` for one row without lanes: the block setup costs more than it saves there.
 *
 * @returns The value of the root, or `undefined` when an operator result is not finite.
 */
export function runTapeRow(
  tape: readonly TapeInstr[],
  rootReg: number,
  registers: Float64Array,
  row: ArrayLike<number>,
  params: ArrayLike<number>,
  precision: ScalarPrecision
): number | undefined {
  for (const instr of tape) {
    let result: number;
    switch (instr.tag) {
      case 'const':
        registers[instr.dest] = roundToPrecision(instr.value, precision);
        continue;
      case 'column':
        registers[instr.dest] = roundToPrecision(row[instr.index]!, precision);
        continue;
      case 'param':
        registers[instr.dest] = roundToPrecision(params[instr.index]!, precision);
        continue;
      case 'mov':
        result = registers[instr.src]!;
        break;
      case 'bin': {
        const left = registers[instr.left]!;
        const right = registers[instr.right]!;
        const { op } = instr;
        result =
          op === '+'
            ? left + right
            : op === '-'
              ? left - right
              : op === '*'
                ? left * right
                : op === '/'
                  ? left / right
                  : getScalarBinaryOperator(op)!.evaluate(left, right);
        break;
      }
      case 'unary':
        result = getScalarUnaryOperator(instr.fn)!.evaluate(registers[instr.arg]!);
        break;
      case 'nary':
        result = getScalarNaryOperator(instr.op)!.evaluate(
          ...instr.args.map((reg) => registers[reg]!)
        );
        break;
    }
    if (precision !== 64) result = roundToPrecision(result, precision);
    if (!Number.isFinite(result)) return undefined;
    registers[instr.dest] = result;
  }
  return registers[rootReg]!;
}
