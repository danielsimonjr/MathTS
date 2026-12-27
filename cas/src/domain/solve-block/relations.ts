/**
 * The constraint region of a solve block (Mathcad `Given`): equations and inequalities as text or
 * as functions, evaluated to plain numbers.
 *
 * @packageDocumentation
 */

import { isMatrix, type UnitInstance } from '@danielsimonjr/mathts-core';
import { DimensionError } from '@danielsimonjr/mathts-core/internal';
import { isUnitValue, unitToNumber, valuelessUnit } from '@danielsimonjr/mathts-matrix/internal';
import { compileExpr } from '../../../../functions/src/support/evaluate.js';
import type { SolveBlockValues } from './unknowns.js';

/** Values of the parameters of a block, by name. */
export type SolveBlockParameters = Readonly<Record<string, unknown>>;

/**
 * A constraint as a function of the unknowns and the parameters. An equality returns the residual
 * that must be zero, an inequality the value that must not be positive: a number, a Unit, or an
 * array of them.
 */
export type SolveBlockFunction = (
  values: SolveBlockValues,
  parameters: SolveBlockParameters
) => unknown;

/** Two expressions with the relation between them; an inequality reads `lhs <= rhs`. */
export interface SolveBlockRelation {
  readonly kind: 'eq' | 'ineq';
  readonly lhs: string;
  readonly rhs: string;
}

const OPERATORS = ['<=', '>=', '==', '!=', '≤', '≥', '≠', ':=', '=', '<', '>'];

/** Split `text` at the relational operators outside every bracket and string. */
export function splitRelations(fn: string, text: string): SolveBlockRelation[] {
  const parts: string[] = [];
  const operators: string[] = [];
  let depth = 0;
  let quote = '';
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote !== '') {
      if (ch === quote) quote = '';
    } else if (ch === '"') {
      quote = ch;
    } else if ('([{'.includes(ch)) {
      depth++;
    } else if (')]}'.includes(ch)) {
      depth--;
    } else if (depth === 0) {
      const op = OPERATORS.find((o) => text.startsWith(o, i));
      if (op !== undefined) {
        parts.push(text.slice(start, i).trim());
        operators.push(op);
        i += op.length - 1;
        start = i + 1;
      }
    }
  }
  parts.push(text.slice(start).trim());
  if (operators.length === 0) {
    throw new SyntaxError(`${fn}: the constraint "${text}" has no =, <, <=, > or >=`);
  }
  if (parts.includes('')) throw new SyntaxError(`${fn}: the constraint "${text}" is incomplete`);
  return operators.map((op, i) => {
    const [a, b] = [parts[i], parts[i + 1]];
    if (op === '=' || op === '==') return { kind: 'eq', lhs: a, rhs: b };
    if (op === '<' || op === '<=' || op === '≤') return { kind: 'ineq', lhs: a, rhs: b };
    if (op === '>' || op === '>=' || op === '≥') return { kind: 'ineq', lhs: b, rhs: a };
    throw new SyntaxError(`${fn}: a constraint cannot use "${op}" ("${text}")`);
  });
}

/** The entries of a scalar, a nested array or a matrix, in reading order. */
export function flattenEntries(value: unknown): unknown[] {
  if (Array.isArray(value)) return value.flatMap(flattenEntries);
  if (isMatrix(value)) return flattenEntries((value as { toArray(): unknown }).toArray());
  return [value];
}

/**
 * The difference `a - b` as a number: in `unit.current` for Units, which the first Unit sets. A
 * plain `0` is a zero of any dimension, as in Mathcad.
 */
function difference(
  fn: string,
  source: string,
  a: unknown,
  b: unknown,
  unit: { current: UnitInstance | null }
): number {
  if (isUnitValue(a) || isUnitValue(b)) {
    unit.current ??= valuelessUnit(isUnitValue(a) ? a : (b as UnitInstance));
    const target = unit.current;
    const read = (v: unknown): number => {
      if (isUnitValue(v)) return unitToNumber(fn, v, target, `"${source}"`);
      if (v === 0) return 0;
      throw new DimensionError(
        `${fn}: "${source}" relates a plain number to a quantity in ${target.formatUnits()}`
      );
    };
    return read(a) - read(b);
  }
  const [x, y] = [toReal(a), toReal(b)];
  if (x === undefined || y === undefined) {
    throw new TypeError(`${fn}: "${source}" must give real numbers or Units`);
  }
  return x - y;
}

function toReal(v: unknown): number | undefined {
  if (typeof v === 'number') return v;
  if (typeof v === 'bigint') return Number(v);
  // BigNumber and Fraction results of an evaluator with another number type.
  if (v !== null && typeof v === 'object' && ('isBigNumber' in v || 'isFraction' in v)) {
    return Number(v.valueOf());
  }
  return undefined;
}

/** A compiled constraint; `evaluate` gives one number per scalar equation or inequality. */
export interface CompiledConstraint {
  readonly kind: 'eq' | 'ineq';
  readonly source: string;
  /** The relation of a text constraint, for a symbolic solution. */
  readonly relation?: SolveBlockRelation;
  /** A fresh evaluator: it keeps the unit that its first call sees. */
  readonly evaluator: () => (
    values: SolveBlockValues,
    parameters: SolveBlockParameters
  ) => number[];
}

/** Compile the constraints of a text. Messages quote `source`, the text as the caller wrote it. */
export function compileText(
  fn: string,
  text: string,
  scope: Readonly<Record<string, unknown>>,
  source = text
): CompiledConstraint[] {
  return splitRelations(fn, text).map((relation) => {
    const [lhs, rhs] = [compileExpr(relation.lhs), compileExpr(relation.rhs)];
    return {
      kind: relation.kind,
      source,
      relation,
      evaluator: () => {
        const units: { current: UnitInstance | null }[] = [];
        return (values, parameters) => {
          const at = { ...scope, ...parameters, ...values };
          const a = flattenEntries(lhs.evaluate({ ...at }));
          const b = flattenEntries(rhs.evaluate({ ...at }));
          const n = Math.max(a.length, b.length);
          if ((a.length !== n && a.length !== 1) || (b.length !== n && b.length !== 1)) {
            throw new RangeError(
              `${fn}: the sides of "${source}" have ${a.length} and ${b.length} entries`
            );
          }
          return Array.from({ length: n }, (_, i) =>
            difference(
              fn,
              source,
              a[a.length === 1 ? 0 : i],
              b[b.length === 1 ? 0 : i],
              (units[i] ??= { current: null })
            )
          );
        };
      },
    };
  });
}

/** Compile a constraint that the caller gives as a function. */
export function compileFunction(
  fn: string,
  kind: 'eq' | 'ineq',
  f: SolveBlockFunction,
  index: number
): CompiledConstraint {
  const source = `${kind === 'eq' ? 'equalities' : 'inequalities'}[${index}]`;
  return {
    kind,
    source,
    evaluator: () => {
      const units: { current: UnitInstance | null }[] = [];
      return (values, parameters) =>
        flattenEntries(f(values, parameters)).map((v, i) =>
          difference(fn, source, v, 0, (units[i] ??= { current: null }))
        );
    },
  };
}
