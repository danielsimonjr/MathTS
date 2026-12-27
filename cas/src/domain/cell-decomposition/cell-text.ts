/**
 * Cylindrical cells as a formula: the bounds of each variable in terms of the variables before it.
 *
 * @packageDocumentation
 */

import {
  type Sx,
  sxAdd,
  sxDiv,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxSqrt,
  sxSub,
} from '../exact-expression/sx.js';
import { sxCancel, sxSimplify } from '../exact-expression/sx-rational.js';
import { evaluateSx, parseSx, printSx } from '../exact-expression/sx-text.js';
import { elementToSx } from '../number-fields/element-text.js';
import { maxFieldDegree } from '../number-fields/embedded-field.js';
import { formatMPoly } from '../symbolic-polynomial/exact-mpoly.js';
import { type CellTree, type ExactPoint, extendPoint, type SectionRoot } from './cell-tree.js';

/** A bound of a variable. */
interface Bound {
  readonly text: string;
  readonly polyId: number;
  /** The value above a point, NaN when it is not known. */
  readonly at: (scope: Readonly<Record<string, number>>) => number;
}

/** An interval of one variable with the condition on the variables after it. */
interface Branch {
  readonly low: Bound | null;
  readonly lowClosed: boolean;
  readonly high: Bound | null;
  readonly highClosed: boolean;
  readonly child: Condition;
}

/** A condition on the variables from one level on: constant or a union of branches. */
type Condition = boolean | { readonly level: number; readonly branches: readonly Branch[] };

const TWO = /* @__PURE__ */ sxNum(2);

/** The real value of an expression, NaN when it is complex, infinite or unknown. */
function realValue(e: Sx, scope: Readonly<Record<string, number>>): number {
  try {
    const v = evaluateSx(e, { ...scope });
    return Math.abs(v.im) <= 1e-9 * Math.max(1, Math.abs(v.re)) ? v.re : NaN;
  } catch {
    return NaN;
  }
}

class ConditionWriter {
  private readonly vars: readonly string[];
  private readonly caller: string;

  constructor(vars: readonly string[], caller: string) {
    this.vars = vars;
    this.caller = caller;
  }

  /**
   * A root as a bound. Above a single point it is a number. Else it is written with the variables
   * before: `-c0/c1`, the quadratic formula, or `Root([c0, c1, ...], k)`.
   */
  private bound(
    s: SectionRoot,
    base: ExactPoint,
    scope: Record<string, number>,
    isPoint: boolean
  ): Bound {
    const { poly, length, index, root } = s;
    const value = root.toNumber();
    const make = (e: Sx, text = printSx(e)): Bound => ({
      text,
      polyId: poly.id,
      at: (v) => realValue(e, v),
    });
    // The number belongs to this point, except when the polynomial has no other variable.
    const single = poly.poly.terms.every((t) =>
      t.powers.every((p, i) => p === 0 || i === poly.level)
    );
    const degree = base.field.degree;
    const small = root.exact || degree * (root.poly.length - 1) <= maxFieldDegree;
    if (small && (isPoint || (single && degree === 1))) {
      const { field, at } = extendPoint(base, root);
      const e = elementToSx(field, at[at.length - 1], this.caller);
      return { text: printSx(e), polyId: poly.id, at: () => (single ? value : NaN) };
    }
    const c = poly.coefficients.slice(0, length);
    const [c0, c1, c2] = c.map((p) => parseSx(formatMPoly(p)));
    if (length === 2) return make(sxCancel(sxNeg(sxDiv(c0, c1))));
    if (length === 3) {
      const disc = sxSimplify(sxSub(sxPow(c1, TWO), sxMul(sxNum(4), c0, c2)));
      const middle = sxDiv(sxNeg(c1), sxMul(TWO, c2));
      const half = sxDiv(sxSqrt(disc), sxMul(TWO, c2));
      // Each factor under the root has one sign on the cell, so the sample point picks the branch.
      const near = [sxSub(middle, half), sxAdd(middle, half)]
        .map((e) => ({ e: sxSimplify(e), d: Math.abs(realValue(e, scope) - value) }))
        .sort((a, b) => a.d - b.d);
      if (near[0].d <= 1e-6 * Math.max(1, Math.abs(value))) return make(near[0].e);
    }
    const text = `Root([${c.map(formatMPoly).join(', ')}], ${index})`;
    return { text, polyId: poly.id, at: () => NaN };
  }

  /** The condition that describes a tree of cells. */
  read(tree: CellTree, scope: Record<string, number> = {}, isPoint = true): Condition {
    if (tree.kind === 'const') return tree.value;
    const level = tree.base.at.length;
    const x = this.vars[level];
    const cells = tree.cells.map((c) => {
      const own = { ...scope, [x]: c.coordinate };
      return { c, child: this.read(c.child, own, isPoint && c.section) };
    });
    const asBound = (r: SectionRoot | null): Bound | null =>
      r === null ? null : this.bound(r, tree.base, scope, isPoint);
    const out: Branch[] = [];
    for (let i = 0; i < cells.length;) {
      if (cells[i].child === false) {
        i++;
        continue;
      }
      // A run of cells gets one condition when that condition is right on each of them.
      let best = { child: cells[i].child, end: i };
      for (const child of [cells[i].child, cells[i + 1]?.child ?? false]) {
        if (child === false) continue;
        let end = i - 1;
        while (
          end + 1 < cells.length &&
          (this.text(cells[end + 1].child) === this.text(child) ||
            this.describes(child, cells[end + 1].c.child, {
              ...scope,
              [x]: cells[end + 1].c.coordinate,
            }))
        ) {
          end++;
        }
        while (end > i && cells[end].child === false) end--;
        if (end > best.end) best = { child, end };
      }
      const [first, last] = [cells[i].c, cells[best.end].c];
      out.push({
        low: asBound(first.low),
        lowClosed: first.section,
        high: asBound(last.high),
        highClosed: last.section,
        child: best.child,
      });
      i = best.end + 1;
    }
    if (out.length === 0) return false;
    if (out.length === 1 && out[0].low === null && out[0].high === null) return out[0].child;
    return { level, branches: out };
  }

  /** Whether a condition gives the truth of each cell of a tree. False when that is not certain. */
  private describes(condition: Condition, tree: CellTree, scope: Record<string, number>): boolean {
    if (tree.kind === 'const') return condition === tree.value;
    const level = tree.base.at.length;
    const x = this.vars[level];
    if (typeof condition !== 'boolean' && condition.level < level) return false;
    return tree.cells.every((c) => {
      const next = { ...scope, [x]: c.coordinate };
      if (typeof condition === 'boolean' || condition.level > level) {
        return this.describes(condition, c.child, next);
      }
      let child: Condition = false;
      for (const b of condition.branches) {
        const inside = this.contains(b, c, scope);
        if (inside === null) return false;
        if (inside) {
          child = b.child;
          break;
        }
      }
      return this.describes(child, c.child, next);
    });
  }

  /** Whether a cell is in the interval of a branch, null when that is not certain. */
  private contains(
    b: Branch,
    c: { coordinate: number; zeros: ReadonlySet<number> },
    scope: Record<string, number>
  ): boolean | null {
    // The sign of the coordinate minus the bound. A zero needs an exact zero of the polynomial.
    const compare = (bound: Bound): number | null => {
      const v = bound.at(scope);
      if (!Number.isFinite(v)) return null;
      const d = c.coordinate - v;
      const size = Math.max(1, Math.abs(v), Math.abs(c.coordinate));
      if (c.zeros.has(bound.polyId) && Math.abs(d) <= 1e-7 * size) return 0;
      return Math.abs(d) > 1e-7 * size ? Math.sign(d) : null;
    };
    if (b.low !== null) {
      const s = compare(b.low);
      if (s === null) return null;
      if (s < 0 || (s === 0 && !b.lowClosed)) return false;
    }
    if (b.high !== null) {
      const s = compare(b.high);
      if (s === null) return null;
      if (s > 0 || (s === 0 && !b.highClosed)) return false;
    }
    return true;
  }

  /** The text of the branches of a condition. */
  branches(condition: Condition): string[] {
    if (typeof condition === 'boolean') return condition ? ['true'] : [];
    const x = this.vars[condition.level];
    return condition.branches.map((b) => {
      const parts: string[] = [];
      if (b.low !== null && b.high !== null && b.low.text === b.high.text)
        parts.push(`${x} == ${b.low.text}`);
      else if (b.low !== null && b.high !== null) {
        parts.push(`${b.low.text} ${b.lowClosed ? '<=' : '<'} ${x}`);
        parts.push(`${x} ${b.highClosed ? '<=' : '<'} ${b.high.text}`);
      } else if (b.low !== null) parts.push(`${x} ${b.lowClosed ? '>=' : '>'} ${b.low.text}`);
      else if (b.high !== null) parts.push(`${x} ${b.highClosed ? '<=' : '<'} ${b.high.text}`);
      const inner = this.branches(b.child);
      if (b.child !== true) parts.push(inner.length > 1 ? `(${inner.join(' || ')})` : inner[0]);
      return parts.length === 0 ? 'true' : parts.join(' && ');
    });
  }

  private text(condition: Condition): string {
    return typeof condition === 'boolean'
      ? String(condition)
      : this.branches(condition).join(' || ');
  }
}

/**
 * The cells where the formula holds, one text for each branch of the first variable.
 *
 * @param constant - The constant that the first variable stands for
 */
export function cellBranches(
  tree: CellTree,
  vars: readonly string[],
  caller: string,
  constant?: 'pi' | 'e'
): string[] {
  const writer = new ConditionWriter(vars, caller);
  if (constant === undefined || tree.kind === 'const') return writer.branches(writer.read(tree));
  const [{ child, coordinate }] = tree.cells;
  const name = new RegExp(`\\b${vars[0]}\\b`, 'g');
  return writer
    .branches(writer.read(child, { [vars[0]]: coordinate }, false))
    .map((text) => text.replace(name, constant));
}

/** The cells where the formula holds as one formula, `'true'` or `'false'`. */
export function cellFormula(
  tree: CellTree,
  vars: readonly string[],
  caller: string,
  constant?: 'pi' | 'e'
): string {
  const parts = cellBranches(tree, vars, caller, constant);
  return parts.length === 0 ? 'false' : parts.join(' || ');
}

/** The coordinates of an exact point as text. */
export function pointRecord(
  { field, at }: ExactPoint,
  vars: readonly string[],
  caller: string
): Record<string, string> {
  return Object.fromEntries(
    vars.map((v, i) => [v, i < at.length ? printSx(elementToSx(field, at[i], caller)) : '0'])
  );
}
