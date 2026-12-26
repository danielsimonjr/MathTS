import { Fraction } from '@danielsimonjr/mathts-core';
import { toLeanTerm } from './export.js';

type Node = Parameters<typeof toLeanTerm>[0];
type Point = Record<string, string>;

function parsePoint(point: Point): Map<string, Fraction> {
  const values = new Map<string, Fraction>();
  for (const [name, value] of Object.entries(point)) {
    if (typeof value !== 'string' || value.length > 4096 || !/^-?\d+(?:\/[1-9]\d*)?$/.test(value))
      throw new TypeError('Expected an integer or rational witness');
    const [n, d = '1'] = value.split('/');
    values.set(name, new Fraction(BigInt(n), BigInt(d)));
  }
  return values;
}

function literal(value: unknown): Fraction {
  if (typeof value === 'bigint') return new Fraction(value);
  // The exporter has already validated the literal. Reconstruct its exact
  // shortest decimal spelling instead of Fraction's floating approximation.
  const [digits, exponent = '0'] = String(value).split('e');
  const [whole, decimal = ''] = digits.split('.');
  return new Fraction(BigInt(whole + decimal), 10n ** BigInt(decimal.length - Number(exponent)));
}

function evaluate(input: unknown, values: Map<string, Fraction>): Fraction | undefined {
  const root = input as Node;
  // Match the exact operator, arity, and literal restrictions of the exporter.
  const { nonzero } = toLeanTerm(root, { type: 'Rat', decimals: 'exact' });
  let checked = 0;
  let remaining = 10000;
  function requireNonzero(value: Fraction | undefined): Fraction {
    if (!value || value.numerator === 0n) throw new RangeError('Unresolved denominator');
    checked++;
    return value;
  }
  function visit(node: Node): Fraction | undefined {
    if (--remaining < 0) throw new RangeError('Expression size limit');
    const result = apply(node);
    if (
      result &&
      (result.numerator.toString(2).length > 16384 || result.denominator.toString(2).length > 16384)
    )
      throw new RangeError('Rational size limit');
    return result;
  }
  function apply(node: Node): Fraction | undefined {
    if (node.type === 'ParenthesisNode') return visit(node.content as Node);
    if (node.type === 'ConstantNode') return literal(node.value);
    if (node.type === 'SymbolNode') return values.get(String(node.name));
    const args = node.args as Node[];
    const a = visit(args[0]);
    if (args.length === 1) return node.op === '-' ? a?.neg() : a;
    const b = visit(args[1]);
    if (node.op === '/') {
      const divisor = requireNonzero(b);
      return a?.div(divisor);
    }
    if (node.op === '^' && b) {
      const k = b.numerator;
      if (k > 1024n || k < -1024n) throw new RangeError('Exponent limit');
      const base = k < 0n ? requireNonzero(a) : a;
      if (!base) return undefined;
      if (
        Math.abs(Number(k)) *
          Math.max(base.numerator.toString(2).length, base.denominator.toString(2).length) >
        16384
      )
        throw new RangeError('Rational size limit');
      return base.pow(k);
    }
    if (!a || !b) return undefined;
    if (node.op === '+') return a.add(b);
    if (node.op === '-') return a.sub(b);
    if (node.op === '*') return a.mul(b);
    throw new TypeError('Unsupported rational operation');
  }
  const result = visit(root);
  if (checked !== nonzero.length) throw new TypeError('Unresolved side condition');
  return result;
}

/** Evaluate an exported Rat expression at a fully specified exact point. */
export function evaluateRational(node: unknown, point: Point): Fraction {
  const result = evaluate(node, parsePoint(point));
  if (!result) throw new TypeError('Missing variable');
  return result;
}

/** Check every divisor and negative-power base on both sides at one exact point.
 * Variables used only in numerators may remain unspecified. This does not check equality.
 */
export function checkJointWitness(nodes: readonly unknown[], witness: Point): boolean {
  try {
    const point = parsePoint(witness);
    for (const node of nodes) evaluate(node, point);
    return nodes.length > 0;
  } catch {
    return false;
  }
}
