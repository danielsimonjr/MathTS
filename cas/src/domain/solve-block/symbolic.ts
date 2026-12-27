/**
 * The symbolic form of a solve block: `Find` with the parameters left as symbols.
 *
 * @packageDocumentation
 */

import { Solve, type SolveValue } from '../symbolic-solve/parametric-system-solve.js';
import { compileExpr, evaluate } from '../../../../functions/src/support/evaluate.js';
import { simplifyExprAst } from '../../../../functions/src/typed/algebra/symbolic-simplify.js';
import type { CompiledConstraint, SolveBlockRelation } from './relations.js';

/** One symbolic solution: a number, an expression or a complex number for each unknown. */
export type SymbolicSolution = Record<string, SolveValue>;

/** Solve the equations of a block for `names`; the inequalities select among the solutions. */
export function solveSymbolically(
  fn: string,
  names: readonly string[],
  constraints: readonly CompiledConstraint[],
  constants: Readonly<Record<string, unknown>>
): SymbolicSolution[] {
  const relations = constraints.map((c): SolveBlockRelation => {
    if (c.relation === undefined) throw new TypeError(`${fn}: every constraint must be text`);
    return c.relation;
  });
  const withConstants = (text: string): string =>
    Object.entries(constants).reduce((out, [name, value]) => {
      if (!uses(out, name)) return out;
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new TypeError(`${fn}: the constant "${name}" must be a finite number`);
      }
      return replaceName(out, name, String(value));
    }, text);

  const equations = relations.filter((r) => r.kind === 'eq');
  if (equations.length === 0) throw new TypeError(`${fn}: the block has no equation`);
  const solutions = solveSystem(
    equations.map((r) => `${withConstants(r.lhs)} = ${withConstants(r.rhs)}`),
    names
  );
  const conditions = relations
    .filter((r) => r.kind === 'ineq')
    .map((r) => ({
      lhs: compileExpr(r.lhs),
      rhs: compileExpr(r.rhs),
      text: `${r.lhs} <= ${r.rhs}`,
    }));

  return solutions.filter((solution) => {
    if (conditions.length === 0) return true;
    const scope: Record<string, unknown> = { ...constants };
    for (const [name, value] of Object.entries(solution)) {
      // A complex root of a block with an inequality does not lie in its region.
      if (typeof value === 'object') return false;
      scope[name] = typeof value === 'number' ? value : numberOf(fn, name, value, constants);
      if (typeof scope[name] !== 'number') return false;
    }
    return conditions.every(({ lhs, rhs, text }) => {
      let sides: unknown[];
      try {
        sides = [lhs.evaluate({ ...scope }), rhs.evaluate({ ...scope })];
      } catch {
        throw new RangeError(`${fn}: "${text}" cannot be decided while a symbol has no value`);
      }
      const [a, b] = sides;
      if (typeof a !== 'number' || typeof b !== 'number') {
        throw new TypeError(`${fn}: "${text}" must compare real numbers`);
      }
      return a <= b + 1e-12 * Math.max(1, Math.abs(a), Math.abs(b));
    });
  });
}

function numberOf(
  fn: string,
  name: string,
  value: string,
  constants: Readonly<Record<string, unknown>>
): unknown {
  try {
    return evaluate(value, { ...constants });
  } catch {
    throw new RangeError(
      `${fn}: an inequality cannot select "${name} = ${value}" while a symbol has no value`
    );
  }
}

const occurrence = (name: string): RegExp => new RegExp(`(?<![\\w.])${name}(?!\\w)`, 'g');
const uses = (text: string, name: string): boolean => occurrence(name).test(text);
const replaceName = (text: string, name: string, by: string): string =>
  text.replace(occurrence(name), () => `(${by})`);

/**
 * `Solve` for a system, and elimination by substitution where it stops: it takes a nonlinear system
 * only when every coefficient is a number.
 */
function solveSystem(equations: readonly string[], names: readonly string[]): SymbolicSolution[] {
  let failure: unknown;
  try {
    return Solve(equations, names);
  } catch (error) {
    if (equations.length < 2 || equations.length !== names.length) throw error;
    failure = error;
  }
  for (const [name, i] of names.flatMap((n) => equations.map((_, j) => [n, j] as const))) {
    if (!uses(equations[i], name)) continue;
    let roots: SymbolicSolution[];
    try {
      roots = Solve(equations[i], name);
    } catch {
      continue;
    }
    // Take a unique expression for the unknown: a root with two signs would double every branch.
    if (roots.length !== 1 || typeof roots[0][name] === 'object') continue;
    const expression = String(roots[0][name]);
    const rest = equations.filter((_, j) => j !== i).map((e) => replaceName(e, name, expression));
    try {
      return solveSystem(
        rest,
        names.filter((n) => n !== name)
      ).map((partial) => {
        const back = Object.entries(partial).reduce(
          (text, [n, v]) => replaceName(text, n, String(v)),
          expression
        );
        const text = simplifyExprAst(back).toString();
        const value = text.trim() === '' ? Number.NaN : Number(text);
        return { ...partial, [name]: Number.isNaN(value) ? text : value };
      });
    } catch (error) {
      failure = error;
    }
  }
  throw failure;
}
