import { parse } from '@danielsimonjr/mathts-functions';
import { decodeValue, readCertificate } from './certificate.js';
import { toLeanTerm } from './export.js';
import { checkJointWitness, evaluateRational } from './witness.js';

const rat = { type: 'Rat', decimals: 'exact' } as const;

function source(s: unknown) {
  if (typeof s !== 'string' || s.length > 2048) throw new TypeError('Expected short expression');
  return s;
}
function ratio(n: unknown, d: unknown) {
  if (
    typeof n !== 'bigint' ||
    typeof d !== 'bigint' ||
    n < 0n ||
    d <= 0n ||
    n.toString().length > 256 ||
    d.toString().length > 256
  )
    throw new TypeError('Expected a nonnegative rational weight');
  return '((' + n + ' : Rat) / ' + d + ')';
}

function positiveProof(node: ReturnType<typeof parse>, guards: Map<string, string>): string | null {
  if (node.type === 'ParenthesisNode' && 'content' in node)
    return positiveProof(node.content as ReturnType<typeof parse>, guards);
  if (node.type === 'SymbolNode' && 'name' in node) return guards.get(String(node.name)) ?? null;
  if (
    node.type !== 'OperatorNode' ||
    !('args' in node) ||
    !Array.isArray(node.args) ||
    node.args.length !== 2 ||
    !('op' in node)
  )
    return null;
  const a = positiveProof(node.args[0], guards),
    b = positiveProof(node.args[1], guards);
  if (!a || !b) return null;
  const lemma =
    node.op === '*' ? 'Rat.mul_pos' : node.op === '+' ? 'MathTS.Cert.positive_sum' : null;
  return lemma ? '(' + lemma + ' ' + a + ' ' + b + ')' : null;
}

/** Render a rational bound or an existential counterexample. Null means no certificate. */
export function toLeanInequality(raw: unknown): { statement: string; solution: string } | null {
  const { kind, call, witness, data } = readCertificate(raw);
  if (kind !== 'inequality' || data === undefined)
    throw new TypeError('Expected inequality certificate');
  const args = call.args.map(decodeValue);
  const result = decodeValue(call.result);
  const extra = decodeValue(data);
  if (extra === null) return null;
  if (!extra || typeof extra !== 'object') throw new TypeError('Expected evidence');
  const positive = 'positive' in extra ? extra.positive : [];
  if (
    !Array.isArray(positive) ||
    positive.length > 32 ||
    !positive.every((x) => typeof x === 'string')
  )
    throw new TypeError('Invalid positivity assumptions');
  if (positive.length && call.fn !== 'isAlways') return null;
  let truth: boolean;
  if (call.fn === 'Reduce') {
    if (args.length !== 2 || typeof args[1] !== 'string' || result !== 'true') return null;
    truth = true;
  } else if (call.fn === 'ForAll') {
    if (args.length !== 2 || typeof result !== 'boolean') return null;
    truth = result;
  } else if (call.fn === 'isAlways') {
    const options = args[1];
    if (
      args.length !== 2 ||
      !options ||
      typeof options !== 'object' ||
      !('unknown' in options) ||
      options.unknown !== 'error' ||
      typeof result !== 'boolean'
    )
      return null;
    truth = result;
  } else return null;
  const match = /^([^<>=!]+)(>=|>)\s*0\s*$/.exec(source(args[call.fn === 'ForAll' ? 1 : 0]));
  if (!match) return null;
  const strict = match[2] === '>';
  const node = parse(match[1]);
  const { term, variables, nonzero } = toLeanTerm(node, rat);
  const names = variables.map((v) => v.name);
  if (call.fn === 'ForAll' || call.fn === 'Reduce') {
    const bound = call.fn === 'ForAll' ? args[0] : args[1];
    const vars = Array.isArray(bound) ? bound : [bound];
    if (vars.length !== names.length || !names.every((x) => vars.includes(x))) return null;
  }
  if (!positive.every((x) => names.includes(x)) || new Set(positive).size !== positive.length)
    return null;
  if (!truth) {
    if (
      !names.length ||
      positive.length ||
      Object.keys(witness).length !== names.length ||
      !names.every((x) => Object.hasOwn(witness, x))
    )
      return null;
    const value = evaluateRational(node, witness);
    if (strict ? value.numerator > 0n : value.numerator >= 0n) return null;
    const values = names.map((k) => {
      const [n, d = '1'] = witness[k].split('/');
      return '((' + BigInt(n) + ' : Rat) / ' + BigInt(d) + ')';
    });
    const goal = [...nonzero.map((v) => v + ' ≠ 0'), term + (strict ? ' ≤ 0' : ' < 0')].join(' ∧ ');
    return {
      statement: ': ∃ ' + variables.map((v) => v.lean).join(' ') + ' : Rat, ' + goal,
      solution: '⟨' + values.join(', ') + ', by decide +kernel⟩',
    };
  }
  if (!checkJointWitness([node], witness)) return null;
  const guards = new Map(positive.map((name, i) => [name, 'hp' + i]));
  const statement = [
    ...variables.map((v) => '(' + v.lean + ' : Rat)'),
    ...nonzero.map((v, i) => '(_hn' + i + ' : ' + v + ' ≠ 0)'),
    ...positive.map(
      (x) => '(' + guards.get(x) + ' : 0 < ' + variables[names.indexOf(x)].lean + ')'
    ),
    strict ? ': 0 <' : ': 0 ≤',
    term,
  ].join(' ');
  if (positive.length) {
    if (!strict || nonzero.length) return null;
    const solution = positiveProof(node, guards);
    return solution ? { statement, solution } : null;
  }
  if (!('rows' in extra) || !Array.isArray(extra.rows) || extra.rows.length > 24) return null;
  let sum = '(0 : Rat)',
    proof = '(Rat.le_refl (a := (0 : Rat)))';
  for (const row of extra.rows) {
    if (!row || typeof row !== 'object') throw new TypeError('Expected square');
    const weight = ratio(row.numerator, row.denominator);
    const factor = parse(source(row.polynomial));
    const rendered = toLeanTerm(factor, rat);
    if (!checkJointWitness([factor], {})) return null;
    const poly = rendered.term.replace(/\bx(\d+)\b/g, (_, i) => {
      const name = rendered.variables[Number(i)].name;
      const v = variables[names.indexOf(name)];
      if (!v) throw new Error('Unknown factor variable');
      return v.lean;
    });
    sum = '(' + sum + ' + ' + weight + ' * (' + poly + ' * ' + poly + '))';
    proof =
      '(MathTS.Cert.sum_nonneg ' +
      proof +
      ' (MathTS.Cert.weighted ' +
      weight +
      ' ' +
      poly +
      ' (by decide +kernel)))';
  }
  if (strict) {
    if (!('shift' in extra)) return null;
    const value = extra.shift;
    if (
      !value ||
      typeof value !== 'object' ||
      !('numerator' in value) ||
      !('denominator' in value) ||
      typeof value.numerator !== 'bigint' ||
      value.numerator <= 0n
    )
      return null;
    const shift = ratio(value.numerator, value.denominator);
    return {
      statement,
      solution:
        'MathTS.Cert.strict_shift ' + shift + ' (by decide +kernel) ' + proof + ' (by grind)',
    };
  }
  return {
    statement,
    solution:
      '(by\n  have he : ' + term + ' = ' + sum + ' := by grind\n  exact he.symm ▸ ' + proof + ')',
  };
}
