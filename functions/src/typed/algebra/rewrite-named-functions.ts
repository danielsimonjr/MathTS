/**
 * The targets of {@link rewrite} that replace named functions with one or two arguments, and the
 * factorial sign.
 *
 * @packageDocumentation
 */

import { parse, type MathNode } from '@danielsimonjr/mathts-expression';

/** A replacement as text, with `$1` and `$2` for the arguments. */
type Templates = Readonly<Record<string, string>>;

const CHOOSE_BY_GAMMA = 'gamma($1 + 1)/(gamma($2 + 1)*gamma($1 - $2 + 1))';
const CHOOSE_BY_FACTORIAL = '$1!/($2!*($1 - $2)!)';

/** For each target, the replacement of a function `name/arguments`. */
const NAMED_TARGETS: Readonly<Record<string, Templates>> = {
  gamma: {
    'factorial/1': 'gamma($1 + 1)',
    'binomial/2': CHOOSE_BY_GAMMA,
    'combinations/2': CHOOSE_BY_GAMMA,
    'nchoosek/2': CHOOSE_BY_GAMMA,
    'permutations/2': 'gamma($1 + 1)/gamma($1 - $2 + 1)',
    'beta/2': 'gamma($1)*gamma($2)/gamma($1 + $2)',
  },
  factorial: {
    'gamma/1': '($1 - 1)!',
    'binomial/2': CHOOSE_BY_FACTORIAL,
    'combinations/2': CHOOSE_BY_FACTORIAL,
    'nchoosek/2': CHOOSE_BY_FACTORIAL,
    'permutations/2': '$1!/($1 - $2)!',
    'beta/2': '($1 - 1)!*($2 - 1)!/($1 + $2 - 1)!',
  },
  sign: {
    'abs/1': '$1*sign($1)',
    'heaviside/1': '(1 + sign($1))/2',
    'max/2': '($1 + $2 + ($1 - $2)*sign($1 - $2))/2',
    'min/2': '($1 + $2 - ($1 - $2)*sign($1 - $2))/2',
  },
  abs: {
    'max/2': '($1 + $2 + abs($1 - $2))/2',
    'min/2': '($1 + $2 - abs($1 - $2))/2',
  },
  heaviside: {
    'sign/1': '2*heaviside($1) - 1',
    'abs/1': '$1*(2*heaviside($1) - 1)',
    'max/2': '$1*heaviside($1 - $2) + $2*heaviside($2 - $1)',
    'min/2': '$1*heaviside($2 - $1) + $2*heaviside($1 - $2)',
  },
  erf: { 'erfc/1': '1 - erf($1)', 'erfi/1': '-i*erf(i*$1)' },
  asinh: { 'atanh/1': 'asinh($1/sqrt(1 - $1^2))' },
  atanh: {
    'asinh/1': 'atanh($1/sqrt(1 + $1^2))',
    'log/1': '2*atanh(($1 - 1)/($1 + 1))',
    'ln/1': '2*atanh(($1 - 1)/($1 + 1))',
  },
};

/** The names of the targets in this module. */
export const namedRewriteTargets: readonly string[] = /* @__PURE__ */ Object.keys(NAMED_TARGETS);

/** The parts of an expression node that the replacement reads. */
interface CallNode {
  readonly type: string;
  readonly fn?: string | { readonly name?: string };
  readonly args?: ReadonlyArray<{ toString(): string }>;
}

/**
 * Replace the functions of a target in an expression, from the inside out.
 *
 * @throws SyntaxError when the text is not an expression
 */
export function rewriteNamedFunctions(expr: string, target: string): string {
  const templates = NAMED_TARGETS[target];
  const text = expr.trim();
  if (text === '') return expr;
  let changed = false;
  const visit = (node: MathNode): MathNode => {
    const inner = node.map(visit);
    const { type, fn, args = [] } = inner as CallNode;
    if (type !== 'FunctionNode' && type !== 'OperatorNode') return inner;
    const name = typeof fn === 'string' ? fn : fn?.name;
    const template = templates[`${name}/${args.length}`];
    if (template === undefined) return inner;
    changed = true;
    return parse(`(${template.replace(/\$(\d)/g, (_, k) => `(${String(args[Number(k) - 1])})`)})`);
  };
  const out = visit(parse(text));
  return changed ? out.toString({ parenthesis: 'auto' }) : expr;
}
