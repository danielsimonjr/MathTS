/**
 * Real formulas with roots, absolute values and one of the constants `pi` and `e` as polynomial
 * formulas.
 *
 * A root `sqrt(u)` becomes a new variable `s` with `s >= 0` and `s^2 == u`, and `abs(u)` one with
 * `s >= 0` and `s^2 == u^2`. Where `u` is negative, `s` is 0 and every relation that holds the root is
 * false. So each new variable has one value at every point, and it can be quantified with "exists"
 * after all others, also below a negation. A transcendental constant is a root of no
 * polynomial with rational coefficients, so it can be a first variable whose cell is known.
 *
 * @packageDocumentation
 */

import {
  type Sx,
  SX_HALF,
  sxAdd,
  sxCall,
  sxIsOneNum,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxRational,
  sxSub,
  sxSym,
} from '../exact-expression/sx.js';
import { parseSx, printSx } from '../exact-expression/sx-text.js';
import type { BoolNode, RelOp } from '../symbolic-logic/boolean-formula.js';

/** The names of the variables that stand for `pi` and `e`. */
export const constantNames: Readonly<Record<string, 'pi' | 'e'>> = {
  constant_pi_: 'pi',
  constant_e_: 'e',
};

/** A formula over polynomial relations. */
export interface PolynomialForm {
  readonly node: BoolNode;
  /** New variables, each quantified with "exists" after the variables of the formula. */
  readonly helpers: readonly string[];
  /** The variable that stands for a transcendental constant. */
  readonly constant: string | null;
}

/** A part of a formula is not a root, an absolute value or a rational function. */
class OtherFunctionError extends Error {}

const both = (left: BoolNode, right: BoolNode): BoolNode => ({ kind: 'and', left, right });

class AlgebraicReader {
  readonly helpers: string[] = [];
  readonly definitions: BoolNode[] = [];
  readonly constants = new Set<string>();
  /** The relations that must hold for the current side to have a real value. */
  needs = new Set<string>();
  private readonly known = new Map<string, { value: Sx; needs: ReadonlySet<string> }>();

  /** The variable for the root of `value`; `argument` reads the operand. */
  private helper(id: string, power: number, argument: () => Sx, always: boolean): Sx {
    const old = this.known.get(id);
    if (old !== undefined) {
      for (const n of old.needs) this.needs.add(n);
      return old.value;
    }
    const outer = this.needs;
    this.needs = new Set();
    const u = printSx(argument());
    if (!always) this.needs.add(u);
    const name = `helper_${this.helpers.length}_`;
    this.helpers.push(name);
    const rel = (lhs: string, op: RelOp, rhs: string): BoolNode => ({ kind: 'rel', lhs, op, rhs });
    const root = both(rel(name, '>=', '0'), rel(`${name}^${power}`, '==', u));
    this.definitions.push(
      always
        ? root
        : { kind: 'or', left: root, right: both(rel(u, '<', '0'), rel(name, '==', '0')) }
    );
    const s = sxSym(name);
    this.known.set(id, { value: s, needs: this.needs });
    for (const n of this.needs) outer.add(n);
    this.needs = outer;
    return s;
  }

  private constant(name: string): Sx {
    this.constants.add(name);
    return sxSym(name);
  }

  convert(e: Sx): Sx {
    switch (e.kind) {
      case 'num':
        return e;
      case 'sym':
        if (e.name === 'i') throw new OtherFunctionError();
        return e.name === 'pi' ? this.constant('constant_pi_') : e;
      case 'add':
        return sxAdd(...e.terms.map((t) => this.convert(t)));
      case 'mul':
        return sxMul(...e.factors.map((t) => this.convert(t)));
      case 'pow': {
        const r = sxRational(e.exp);
        if (r === null || r.den > 12n) throw new OtherFunctionError();
        if (r.den === 1n) return sxPow(this.convert(e.base), e.exp);
        const root = this.helper(
          `${e.base.key}^1/${r.den}`,
          Number(r.den),
          () => this.convert(e.base),
          false
        );
        return sxPow(root, sxNum(r.num));
      }
      case 'call': {
        const [u, v] = e.args;
        if (e.fn === 'exp' && sxIsOneNum(u)) return this.constant('constant_e_');
        if (e.fn === 'abs') {
          return this.helper(`abs ${u.key}`, 2, () => sxPow(this.convert(u), sxNum(2)), true);
        }
        if ((e.fn === 'max' || e.fn === 'min') && e.args.length === 2) {
          const gap = sxCall('abs', sxSub(u, v));
          return this.convert(sxMul(SX_HALF, sxAdd(u, v, e.fn === 'max' ? gap : sxNeg(gap))));
        }
        throw new OtherFunctionError();
      }
    }
  }
}

/** Whether a side is rational text already, which needs no conversion. */
const isPlain = (text: string): boolean =>
  !/[A-Za-z_]\w*\s*\(|\^\s*\(|\bpi\b|\be\b|\bi\b|√/.test(text);

/** Rewrite a formula over polynomial relations, or null when it has other functions. */
export function readPolynomialForm(node: BoolNode): PolynomialForm | null {
  const reader = new AlgebraicReader();
  const side = (text: string): string => {
    if (isPlain(text)) return text;
    return printSx(reader.convert(parseSx(text)));
  };
  const visit = (n: BoolNode): BoolNode => {
    switch (n.kind) {
      case 'const':
      case 'atom':
        return n;
      case 'rel': {
        reader.needs = new Set();
        const own: BoolNode = { ...n, lhs: side(n.lhs), rhs: side(n.rhs) };
        return [...reader.needs].reduceRight<BoolNode>(
          (right, u) => both({ kind: 'rel', lhs: u, op: '>=', rhs: '0' }, right),
          own
        );
      }
      case 'not':
        return { kind: 'not', child: visit(n.child) };
      default:
        return { ...n, left: visit(n.left), right: visit(n.right) };
    }
  };
  let own: BoolNode;
  try {
    own = visit(node);
  } catch (error) {
    if (error instanceof OtherFunctionError || error instanceof SyntaxError) return null;
    throw error;
  }
  // It is not known whether pi and e are algebraically independent.
  if (reader.constants.size > 1) return null;
  return {
    node: reader.definitions.reduceRight((right, left) => both(left, right), own),
    helpers: reader.helpers,
    constant: [...reader.constants][0] ?? null,
  };
}
