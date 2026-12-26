import { toLeanTerm, type LeanExportOptions, type LeanTerm } from './export.js';

/** Extended export with a separate result sort so propositions cannot enter arithmetic certificates. */
export interface LeanExpressionTerm extends LeanTerm {
  readonly sort: 'scalar' | 'proposition' | 'matrix';
  readonly shape?: readonly [number, number];
}

const comparisons = new Map([
  ['equal', ['==', '=']],
  ['unequal', ['!=', '≠']],
  ['larger', ['>', '>']],
  ['largerEq', ['>=', '≥']],
  ['smaller', ['<', '<']],
  ['smallerEq', ['<=', '≤']],
]);
function node(value: unknown): Record<string, unknown> & { type: string } {
  if (!value || typeof value !== 'object' || !('type' in value) || typeof value.type !== 'string')
    throw new TypeError('Expected an expression node');
  return value as Record<string, unknown> & { type: string };
}
function list(value: unknown) {
  if (!Array.isArray(value) || !value.length || value.length > 256)
    throw new RangeError('Expected 1 to 256 entries');
  return Array.from<unknown>(value);
}

/**
 * Export a scalar, comparison, scalar conditional, finite sum of a literal list
 * or rectangular array. A matrix uses Array (Array α) with its shape in metadata.
 * Nonzero conditions from inactive branches evaluate to one.
 */
export function toLeanExpression(input: unknown, options: LeanExportOptions): LeanExpressionTerm {
  const names = new Map<string, string>();
  const nonzero: string[] = [];
  const type = options.type;
  if (type !== 'Rat' && type !== 'Int')
    throw new TypeError('Structured expressions require Rat or Int');
  let count = 0;
  function unwrap(value: unknown) {
    let n = node(value);
    while (n.type === 'ParenthesisNode') {
      if (++count > 2048) throw new RangeError('Expression too large');
      n = node(n.content);
    }
    return n;
  }
  function scalar(value: unknown, depth: number): string {
    if (depth > 64 || ++count > 2048) throw new RangeError('Expression too large');
    const n = unwrap(value);
    if (n.type === 'ConditionalNode') {
      const guard = relation(n.condition, depth + 1);
      function branch(expr: unknown, yes: boolean) {
        const start = nonzero.length;
        const term = scalar(expr, depth + 1);
        const one = '(1 : Rat)';
        for (let i = start; i < nonzero.length; i++) {
          const divisor = nonzero[i];
          nonzero[i] =
            '(if ' +
            guard +
            ' then ' +
            (yes ? divisor : one) +
            ' else ' +
            (yes ? one : divisor) +
            ')';
        }
        return term;
      }
      return (
        '(if ' +
        guard +
        ' then ' +
        branch(n.trueExpr, true) +
        ' else ' +
        branch(n.falseExpr, false) +
        ')'
      );
    }
    if (n.type === 'FunctionNode') {
      const fn = node(n.fn);
      const args = list(n.args);
      if (
        fn.type !== 'SymbolNode' ||
        fn.name !== 'sum' ||
        args.length !== 1 ||
        node(args[0]).type !== 'ArrayNode'
      )
        throw new TypeError('Expected sum of a literal vector');
      const entries = list(node(args[0]).items).map((x) => scalar(x, depth + 1));
      return '((#[' + entries.join(', ') + '] : Array ' + type + ').foldl (· + ·) 0)';
    }
    const term = toLeanTerm(n, options);
    const binders = term.variables.map(({ name }) => {
      if (!names.has(name)) names.set(name, 'x' + names.size);
      return names.get(name)!;
    });
    const rename = (s: string) => s.replace(/\bx(\d+)\b/g, (_, i) => binders[Number(i)]);
    nonzero.push(...term.nonzero.map(rename));
    return rename(term.term);
  }
  function relation(value: unknown, depth: number) {
    const n = unwrap(value);
    const chain = n.type === 'RelationalNode';
    const ops = chain ? list(n.conditionals) : [n.fn];
    const args = list(chain ? n.params : n.args);
    if (args.length !== ops.length + 1 || (!chain && (n.type !== 'OperatorNode' || n.isPercentage)))
      throw new TypeError('Invalid comparison');
    const terms = args.map((x) => scalar(x, depth + 1));
    return (
      '(' +
      ops
        .map((fn, i) => {
          const pair = typeof fn === 'string' ? comparisons.get(fn) : undefined;
          if (!pair || (!chain && n.op !== pair[0])) throw new TypeError('Unknown relation');
          return '(' + terms[i] + ' ' + pair[1] + ' ' + terms[i + 1] + ')';
        })
        .join(' ∧ ') +
      ')'
    );
  }
  const n = unwrap(input);
  let sort: LeanExpressionTerm['sort'] = 'scalar',
    term: string,
    shape: readonly [number, number] | undefined;
  if (n.type === 'ArrayNode') {
    sort = 'matrix';
    const rows = list(n.items).map((row) => {
      if (node(row).type !== 'ArrayNode') throw new TypeError('Expected matrix rows');
      return list(node(row).items);
    });
    if (rows.some((r) => r.length !== rows[0].length)) throw new RangeError('Ragged matrix');
    shape = [rows.length, rows[0].length];
    term =
      '(#[' +
      rows.map((r) => '#[' + r.map((x) => scalar(x, 0)).join(', ') + ']').join(', ') +
      '] : Array (Array ' +
      type +
      '))';
  } else if (
    n.type === 'RelationalNode' ||
    (n.type === 'OperatorNode' && typeof n.fn === 'string' && comparisons.has(n.fn))
  ) {
    sort = 'proposition';
    term = relation(n, 0);
  } else term = scalar(n, 0);
  return {
    term,
    sort,
    ...(shape ? { shape } : {}),
    variables: Array.from(names, ([name, lean]) => ({ name, lean })),
    nonzero,
  };
}
