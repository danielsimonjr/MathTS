/**
 * Reverse-mode derivatives of a scalar register tape.
 *
 * After a block of rows has its values, one sweep from the root back to the leaves gives
 * the partial derivatives by every parameter or variable. The cost does not grow with
 * their number, where a forward run has one lane for each.
 *
 * @packageDocumentation
 */

import {
  getScalarBinaryOperator,
  getScalarNaryOperator,
  getScalarUnaryOperator,
} from '@danielsimonjr/mathts-expression';
import {
  TAPE_BLOCK_ROWS,
  type LaneSweep,
  type TapeInstr,
  type TapeLanes,
  type TapeRegisters,
} from './columnwise-tape.js';

/** How the gradient of a compiled scalar is calculated. */
export type ScalarAutodiffMode = 'forward' | 'reverse';

/** Registers that an instruction reads. */
function operands(instr: TapeInstr): readonly number[] {
  switch (instr.tag) {
    case 'bin':
      return [instr.left, instr.right];
    case 'unary':
      return [instr.arg];
    case 'nary':
      return instr.args;
    case 'mov':
      return [instr.src];
    default:
      return [];
  }
}

/** `out[i] += by[i] * factor(i)` for the valid rows. */
function addScaled(
  out: Float64Array,
  by: Float64Array,
  factor: (row: number) => number,
  valid: Uint8Array,
  offset: number,
  n: number
): void {
  for (let i = 0; i < n; i++) {
    if (valid[offset + i] !== 0) out[i]! += by[i]! * factor(i);
  }
}

/**
 * The reverse sweep of one tape. Its result is the forward result up to rounding. It
 * returns `false` when a partial derivative is not finite: a forward run then decides,
 * because it drops an infinite factor that a zero cancels and the sweep cannot.
 */
export function createReverseSweep(
  tape: readonly TapeInstr[],
  rootReg: number,
  target: TapeLanes['target']
): LaneSweep {
  const leafTag = target === 'param' ? 'param' : 'column';
  // Registers that depend on a leaf of the target: only they need an adjoint.
  const isActive: boolean[] = [];
  for (const instr of tape) {
    isActive[instr.dest] =
      instr.tag === leafTag || operands(instr).some((register) => isActive[register]);
  }
  const steps = tape.filter(({ dest }) => isActive[dest]).reverse();
  const adjoints: Float64Array[] = [];
  for (const { dest } of steps) adjoints[dest] = new Float64Array(TAPE_BLOCK_ROWS);

  const propagate = (
    instr: TapeInstr,
    regs: TapeRegisters,
    offset: number,
    n: number,
    valid: Uint8Array
  ): void => {
    const by = adjoints[instr.dest]!;
    const value = regs.view[instr.dest]!;
    switch (instr.tag) {
      case 'mov': {
        const out = adjoints[instr.src]!;
        for (let i = 0; i < n; i++) out[i]! += by[i]!;
        return;
      }
      case 'unary': {
        const { gradient } = getScalarUnaryOperator(instr.fn)!;
        const x = regs.view[instr.arg]!;
        addScaled(adjoints[instr.arg]!, by, (i) => gradient(x[i]!, value[i]!), valid, offset, n);
        return;
      }
      case 'nary': {
        const { gradient } = getScalarNaryOperator(instr.op)!;
        const args = instr.args.map((register) => regs.view[register]!);
        const outs = instr.args.map((register) => adjoints[register]);
        for (let i = 0; i < n; i++) {
          if (valid[offset + i] === 0) continue;
          const factors = gradient(
            args.map((arg) => arg[i]!),
            value[i]!
          );
          outs.forEach((out, k) => {
            if (out !== undefined) out[i]! += by[i]! * factors[k]!;
          });
        }
        return;
      }
      case 'bin':
        break;
      default:
        return;
    }
    const a = regs.view[instr.left]!;
    const b = regs.view[instr.right]!;
    const left = adjoints[instr.left];
    const right = adjoints[instr.right];
    switch (instr.op) {
      case '+':
        if (left !== undefined) for (let i = 0; i < n; i++) left[i]! += by[i]!;
        if (right !== undefined) for (let i = 0; i < n; i++) right[i]! += by[i]!;
        return;
      case '-':
        if (left !== undefined) for (let i = 0; i < n; i++) left[i]! += by[i]!;
        if (right !== undefined) for (let i = 0; i < n; i++) right[i]! -= by[i]!;
        return;
      case '*':
        if (left !== undefined) for (let i = 0; i < n; i++) left[i]! += by[i]! * b[i]!;
        if (right !== undefined) for (let i = 0; i < n; i++) right[i]! += by[i]! * a[i]!;
        return;
      default: {
        const { gradientLeft, gradientRight } = getScalarBinaryOperator(instr.op)!;
        if (left !== undefined) {
          addScaled(left, by, (i) => gradientLeft(a[i]!, b[i]!, value[i]!), valid, offset, n);
        }
        if (right !== undefined) {
          addScaled(right, by, (i) => gradientRight(a[i]!, b[i]!, value[i]!), valid, offset, n);
        }
      }
    }
  };

  return (regs, offset, n, valid, { count, out }) => {
    out.fill(0, offset * count, (offset + n) * count);
    if (isActive[rootReg]) {
      for (const { dest } of steps) adjoints[dest]!.fill(0, 0, n);
      adjoints[rootReg]!.fill(1, 0, n);
      for (const instr of steps) {
        if (instr.tag === leafTag) {
          // A leaf that occurs twice has two registers.
          const adjoint = adjoints[instr.dest]!;
          for (let i = 0; i < n; i++) {
            const at = (offset + i) * count + (instr as { readonly index: number }).index;
            out[at]! += adjoint[i]!;
          }
        } else {
          propagate(instr, regs, offset, n, valid);
        }
      }
    }
    let isFinite = true;
    for (let i = 0; i < n; i++) {
      const row = (offset + i) * count;
      if (valid[offset + i] === 0) {
        out.fill(Number.NaN, row, row + count);
        continue;
      }
      for (let p = 0; p < count; p++) isFinite &&= Number.isFinite(out[row + p]);
    }
    return isFinite;
  };
}
