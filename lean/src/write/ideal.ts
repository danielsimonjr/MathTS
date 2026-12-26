import { Fraction } from '@danielsimonjr/mathts-core';
import { parse } from '@danielsimonjr/mathts-functions';
import { decodeValue, readCertificate } from './certificate.js';
import { toLeanTerm } from './export.js';
import { checkJointWitness } from './witness.js';

type Order = 'lex' | 'grlex' | 'grevlex';
type Power = number[];
interface Monomial {
  exponents: Power;
  c: Fraction;
}
type Poly = Map<string, Monomial>;
interface Expression {
  term: string;
  polynomial: Poly;
}
const zero = new Fraction(0n),
  one = new Fraction(1n);
function requireCondition(value: unknown, message: string): asserts value {
  if (!value) throw new TypeError(message);
}
function list(input: unknown, max = 6): unknown[] {
  requireCondition(
    Array.isArray(input) && input.length > 0 && input.length <= max,
    'Invalid polynomial list'
  );
  return input;
}
function parseInput(input: unknown) {
  requireCondition(
    (typeof input === 'string' && input.length <= 1024) ||
      (typeof input === 'number' && Number.isSafeInteger(input)),
    'Expected polynomial expression'
  );
  return parse(String(input));
}
function variables(inputs: unknown[]): string[] {
  return [
    ...new Set(
      inputs.flatMap((x) =>
        toLeanTerm(parseInput(x), { type: 'Rat', decimals: 'reject' }).variables.map((v) => v.name)
      )
    ),
  ].sort();
}
function degree(p: Power) {
  return p.reduce((s, x) => s + x, 0);
}
function compare(a: Power, b: Power, order: Order) {
  if (order !== 'lex' && degree(a) !== degree(b)) return degree(a) - degree(b);
  for (let i = 0; i < a.length; i++) {
    const j = order === 'grevlex' ? a.length - 1 - i : i;
    if (a[j] !== b[j]) return order === 'grevlex' ? b[j] - a[j] : a[j] - b[j];
  }
  return 0;
}
function divides(a: Power, b: Power) {
  return a.every((x, i) => x <= b[i]);
}
function plus(a: Power, b: Power) {
  return a.map((x, i) => x + b[i]);
}
function minus(a: Power, b: Power) {
  return a.map((x, i) => x - b[i]);
}

function insert(p: Poly, e: Power, c: Fraction) {
  const key = e.join(',');
  const sum = (p.get(key)?.c ?? zero).add(c);
  requireCondition(
    degree(e) <= 48 &&
      sum.numerator.toString(2).length <= 1024 &&
      sum.denominator.toString(2).length <= 1024,
    'Polynomial size limit'
  );
  if (sum.isZero()) p.delete(key);
  else p.set(key, { exponents: e, c: sum });
  requireCondition(p.size <= 128, 'Polynomial term limit');
}
function mono(e: Power, c: Fraction) {
  const p: Poly = new Map();
  insert(p, e, c);
  return p;
}
function add(a: Poly, b: Poly, scale = one) {
  const p: Poly = new Map(a);
  for (const { exponents, c } of b.values()) insert(p, exponents, c.mul(scale));
  return p;
}
function mul(a: Poly, b: Poly) {
  const p: Poly = new Map();
  for (const x of a.values())
    for (const y of b.values()) insert(p, plus(x.exponents, y.exponents), x.c.mul(y.c));
  return p;
}

function text(p: Poly) {
  const terms = [...p.values()].map(({ exponents, c }) => {
    const coeff = '((' + c.numerator + ' : Rat) / ' + c.denominator + ')';
    return (
      '(' +
      [coeff, ...exponents.flatMap((k, i) => (k ? ['(x' + i + ' ^ (' + k + ' : Nat))'] : []))].join(
        ' * '
      ) +
      ')'
    );
  });
  return terms.length ? '(' + terms.join(' + ') + ')' : '(0 : Rat)';
}

class Ring {
  readonly zeros: Power;
  readonly guards = new Set<string>();
  constructor(
    readonly names: string[],
    readonly order: Order
  ) {
    this.zeros = names.map(() => 0);
  }
  read(input: unknown): Expression {
    const node = parseInput(input);
    const result = toLeanTerm(node, { type: 'Rat', decimals: 'reject' });
    requireCondition(checkJointWitness([node], {}), 'Variable or zero denominator');
    function index(name: string, names: string[]) {
      const i = names.indexOf(name);
      requireCondition(i >= 0, 'Unexpected polynomial variable');
      return i;
    }
    const rename = (s: string) =>
      s.replace(/\bx(\d+)\b/g, (_, i) => 'x' + index(result.variables[Number(i)].name, this.names));
    for (const g of result.nonzero) this.guards.add(rename(g));
    const visit = (x: unknown): Poly => {
      requireCondition(x && typeof x === 'object' && 'type' in x, 'Expected polynomial node');
      if (x.type === 'ParenthesisNode' && 'content' in x) return visit(x.content);
      if (x.type === 'SymbolNode' && 'name' in x) {
        const e = this.zeros.slice();
        e[index(String(x.name), this.names)] = 1;
        return mono(e, one);
      }
      if (
        x.type === 'ConstantNode' &&
        'value' in x &&
        (typeof x.value === 'bigint' || typeof x.value === 'number')
      )
        return mono(this.zeros, new Fraction(BigInt(x.value)));
      requireCondition(
        'args' in x && Array.isArray(x.args) && 'op' in x,
        'Expected polynomial operator'
      );
      const a = visit(x.args[0]);
      if (x.args.length === 1) return x.op === '-' ? add(new Map(), a, one.neg()) : a;
      const b = visit(x.args[1]);
      if (x.op === '+') return add(a, b);
      if (x.op === '-') return add(a, b, one.neg());
      if (x.op === '*') return mul(a, b);
      const scalar = b.get(this.zeros.join(','))?.c ?? zero;
      if (x.op === '/') return mul(a, mono(this.zeros, scalar.inverse()));
      requireCondition(
        x.op === '^' && scalar.numerator >= 0n && scalar.numerator <= 24n,
        'Expected a small nonnegative exponent'
      );
      let p = mono(this.zeros, one);
      for (let i = 0n; i < scalar.numerator; i++) p = mul(p, a);
      return p;
    };
    return { term: rename(result.term), polynomial: visit(node) };
  }

  lead(p: Poly): Monomial {
    requireCondition(p.size, 'Zero polynomial has no leading term');
    return [...p.values()].reduce((a, b) =>
      compare(a.exponents, b.exponents, this.order) > 0 ? a : b
    );
  }

  // Division with zero remainder. Each subtraction cancels the leading term.
  divide(p: Poly, gs: Poly[]) {
    const heads = gs.map((g) => this.lead(g));
    const qs = gs.map((): Poly => new Map());
    let steps = 0;
    while (p.size) {
      requireCondition(++steps <= 256, 'Polynomial division limit');
      const t = this.lead(p);
      const j = heads.findIndex((h) => divides(h.exponents, t.exponents));
      requireCondition(j >= 0, 'Nonzero remainder');
      const q = mono(minus(t.exponents, heads[j].exponents), t.c.div(heads[j].c));
      qs[j] = add(qs[j], q);
      p = add(p, mul(q, gs[j]), one.neg());
    }
    return qs;
  }

  // Bounded Gaussian elimination on monomial multiples of the generators.
  // Carry each row's explicit combination through every elimination.
  cofactors(gs: Poly[], targets: Poly[]) {
    const pivots = new Map<string, { p: Poly; qs: Poly[] }>();
    const reduce = (p: Poly, qs: Poly[]) => {
      while (p.size) {
        const head = this.lead(p);
        const row = pivots.get(head.exponents.join(','));
        if (!row) break;
        const scale = head.c.div(this.lead(row.p).c).neg();
        p = add(p, row.p, scale);
        qs = qs.map((q, i) => add(q, row.qs[i], scale));
      }
      return { p, qs };
    };
    const empty = () => gs.map((): Poly => new Map());
    let level = [this.zeros];
    for (let k = 0; k <= 5; k++) {
      const next = new Map<string, Power>();
      for (const e of level) {
        const term = mono(e, one);
        gs.forEach((g, i) => {
          const qs = empty();
          qs[i] = term;
          const row = reduce(mul(term, g), qs);
          if (row.p.size) pivots.set(this.lead(row.p).exponents.join(','), row);
        });
        requireCondition(pivots.size <= 128, 'Cofactor search limit');
        e.forEach((_, i) => {
          const f = e.slice();
          f[i]++;
          next.set(f.join(','), f);
        });
      }
      const rows = targets.map((p) => reduce(p, empty()));
      if (rows.every((r) => !r.p.size))
        return rows.map((r) => r.qs.map((q) => add(new Map(), q, one.neg())));
      level = [...next.values()];
    }
    throw new RangeError('No cofactors within search limit');
  }
}

function combination(qs: string[], gs: Expression[]) {
  requireCondition(gs.length === qs.length, 'One quotient per generator required');
  return '(' + gs.map((g, i) => '(' + qs[i] + ' * ' + g.term + ')').join(' + ') + ')';
}

/** A conjunction of identities plus the independently checked monomial conditions. */
export interface LeanIdealProof {
  statement: string;
  variables: string[];
  order: Order;
  claim: 'common divisor' | 'gcd over Q' | 'reduction' | 'Groebner basis';
  identities: number;
}

/** Validate variable order, coefficient domain, and leading terms before rendering Rat identities. */
export function toLeanIdeal(raw: unknown): LeanIdealProof {
  const { kind, call, witness, data } = readCertificate(raw);
  requireCondition(
    kind === 'polynomial-ideal' && data === undefined && !Object.keys(witness).length,
    'Expected polynomial ideal call'
  );
  const args = call.args.map(decodeValue),
    result = decodeValue(call.result);
  const basis = call.fn === 'GroebnerBasis';
  const gcd = call.fn === 'PolynomialGCD';
  const extended = call.fn === 'PolynomialExtendedGCD';
  const lower = call.fn === 'polynomialReduce';
  requireCondition(
    basis || gcd || extended || lower || call.fn === 'PolynomialReduce',
    'Unsupported polynomial call'
  );
  const arity = basis || gcd ? 2 : 3;
  requireCondition(args.length >= 2 && args.length <= arity + 1, 'Unexpected call arity');
  const options = args.length === arity + 1 ? args[arity] : {};
  requireCondition(
    options &&
      typeof options === 'object' &&
      !Array.isArray(options) &&
      Object.keys(options).every((k) => k === 'monomialOrder' && !gcd && !extended),
    'Unsupported coefficient domain or option'
  );
  const order = 'monomialOrder' in options ? options.monomialOrder : lower ? 'grevlex' : 'lex';
  requireCondition(order === 'lex' || order === 'grlex' || order === 'grevlex', 'Invalid order');
  const generators = basis
    ? list(args[0])
    : gcd || extended
      ? args.slice(0, 2)
      : lower && !Array.isArray(args[1])
        ? [args[1]]
        : list(args[1]);
  const declared = gcd ? undefined : args[arity - 1];
  if (basis) requireCondition(Array.isArray(declared), 'Expected a basis variable list');
  if (extended)
    requireCondition(
      declared === undefined || typeof declared === 'string',
      'Expected one GCD variable'
    );
  const names =
    declared === undefined
      ? variables(gcd || extended ? generators : [args[0], ...generators])
      : typeof declared === 'string'
        ? [declared]
        : list(declared, 3);
  requireCondition(
    names.length <= 3 &&
      new Set(names).size === names.length &&
      names.every(
        (x): x is string =>
          typeof x === 'string' &&
          !['pi', 'e', 'i'].includes(x) &&
          /^[A-Za-z_][A-Za-z0-9_]*$/.test(x)
      ),
    'Invalid variable order'
  );
  const ring = new Ring(names, order);
  const inputs = generators.map((x) => ring.read(x));
  const polys = inputs.map((x) => x.polynomial);
  const identities: string[] = [];
  const identity = (a: string, b: string) => identities.push('(' + a + ' = ' + b + ')');
  let claim: LeanIdealProof['claim'];
  if (gcd || extended) {
    requireCondition(!extended || names.length <= 1, 'Univariate extended GCD required');
    const pair = extended ? list(result, 2) : [result];
    const g = ring.read(pair[0]);
    const divisor = g.polynomial;
    if (extended && divisor.size)
      requireCondition(ring.lead(divisor).c.equals(one), 'Extended gcd must be monic');
    for (const input of inputs) {
      const q = divisor.size ? ring.divide(input.polynomial, [divisor])[0] : new Map();
      identity(input.term, '(' + text(q) + ' * ' + g.term + ')');
    }
    claim = 'common divisor';
    if (names.length <= 1) {
      claim = 'gcd over Q';
      const qs = extended
        ? list(pair[1], 2).map((x) => ring.read(x).term)
        : ring.cofactors(polys, [divisor])[0].map(text);
      identity(g.term, combination(qs, inputs));
    }
  } else if (basis) {
    claim = 'Groebner basis';
    requireCondition(Array.isArray(result) && result.length <= 6, 'Invalid basis');
    const outputs = result.map((x) => ring.read(x));
    const gs = outputs.map((x) => x.polynomial);
    const heads = gs.map((g) => ring.lead(g));
    heads.forEach((head, i) => {
      requireCondition(head.c.equals(one), 'Basis must be monic');
      for (const m of gs[i].values())
        requireCondition(
          !heads.some((h, j) => i !== j && divides(h.exponents, m.exponents)),
          'Basis is not reduced'
        );
    });
    for (const input of inputs) {
      if (!gs.length) identity(input.term, '(0 : Rat)');
      else identity(input.term, combination(ring.divide(input.polynomial, gs).map(text), outputs));
    }
    const reverse = ring.cofactors(polys, gs);
    outputs.forEach((output, i) =>
      identity(output.term, combination(reverse[i].map(text), inputs))
    );
    for (let i = 0; i < gs.length; i++)
      for (let j = 0; j < i; j++) {
        const bound = heads[i].exponents.map((x, k) => Math.max(x, heads[j].exponents[k]));
        const factor = (k: number) => mono(minus(bound, heads[k].exponents), heads[k].c.inverse());
        const a = factor(i),
          b = factor(j);
        const s = add(mul(a, gs[i]), mul(b, gs[j]), one.neg());
        const qs = ring.divide(s, gs);
        qs.forEach((q, k) => {
          if (q.size)
            requireCondition(
              compare(plus(ring.lead(q).exponents, heads[k].exponents), bound, order) < 0,
              'S-polynomial bound violated'
            );
        });
        identity(
          '(' + text(a) + ' * ' + outputs[i].term + ' - ' + text(b) + ' * ' + outputs[j].term + ')',
          combination(qs.map(text), outputs)
        );
      }
  } else {
    claim = 'reduction';
    const dividend = ring.read(args[0]);
    let pair: unknown[];
    if (lower) {
      requireCondition(
        result &&
          typeof result === 'object' &&
          'r' in result &&
          'q' in result &&
          Object.keys(result).length === 2,
        'Expected {r,q}'
      );
      pair = [result.q, result.r];
    } else pair = list(result, 2);
    const qs = list(pair[0]).map((x) => ring.read(x).term);
    const r = ring.read(pair[1]);
    const heads = polys.map((p) => ring.lead(p));
    for (const m of r.polynomial.values())
      requireCondition(
        !heads.some((h) => divides(h.exponents, m.exponents)),
        'Reducible remainder'
      );
    identity(dividend.term, '(' + combination(qs, inputs) + ' + ' + r.term + ')');
  }
  const statement = [
    ...names.flatMap((_, i) =>
      identities.some((s) => s.includes('x' + i)) ? ['(x' + i + ' : Rat)'] : []
    ),
    ...[...ring.guards].map((g, i) => '(_h' + i + ' : ' + g + ' ≠ 0)'),
    ':',
    identities.join(' ∧ '),
  ].join(' ');
  requireCondition(statement.length <= 65536, 'Oversized polynomial statement');
  return { statement, variables: names, order, claim, identities: identities.length };
}

// Expand along the first row. Each matrix entry remains a symbolic expression
// so Lean checks the reported value against the actual determinant expansion.
function determinant(rows: (string | null)[][]): string {
  if (!rows.length) return '(1 : Rat)';
  const terms: string[] = [];
  rows[0].forEach((entry, j) => {
    if (entry === null) return;
    const minor = rows.slice(1).map((row) => row.filter((_, k) => k !== j));
    const d = determinant(minor);
    if (d !== '(0 : Rat)') terms.push('(' + (j % 2 ? '-' : '') + entry + ' * ' + d + ')');
  });
  return terms.length ? '(' + terms.join(' + ') + ')' : '(0 : Rat)';
}

function coefficients(p: Poly) {
  const result: Poly[] = [];
  for (const { exponents, c } of p.values()) {
    const [d, ...rest] = exponents;
    while (result.length <= d) result.push(new Map());
    insert(result[d], [0, ...rest], c);
  }
  return result;
}
function sylvester(p: Poly[], q: Poly[]) {
  if (!p.length || !q.length) return '(0 : Rat)';
  const m = p.length - 1,
    n = q.length - 1;
  requireCondition(m + n <= 5, 'Sylvester matrix size limit');
  const block = (a: Poly[], count: number) =>
    Array.from({ length: count }, (_, i) =>
      Array.from({ length: m + n }, (_, j) => {
        const c = a[a.length - 1 - (j - i)];
        return c?.size ? text(c) : null;
      })
    );
  return determinant([...block(p, n), ...block(q, m)]);
}

function expansion(coeffs: Poly[], derivative: boolean) {
  const terms = coeffs.flatMap((c, d) => {
    if (!c.size || (!d && derivative)) return [];
    const coeff = derivative ? '((' + d + ' : Rat) * ' + text(c) + ')' : text(c);
    return ['(' + coeff + ' * (x0 ^ (' + (derivative ? d - 1 : d) + ' : Nat)))'];
  });
  return terms.length ? '(' + terms.join(' + ') + ')' : '(0 : Rat)';
}

/** Render a Sylvester determinant or formal polynomial derivative with coefficient reconstruction checks. */
export function polynomialOperation(fn: string, args: unknown[], result: unknown) {
  const resultant = fn === 'Resultant';
  requireCondition(resultant || fn === 'integrate', 'Expected a resultant or antiderivative');
  const arity = resultant ? 2 : 1;
  requireCondition(
    args.length === arity || args.length === arity + 1,
    'Unsupported polynomial overload'
  );
  const input = args.slice(0, arity);
  const names = variables(input);
  const x =
    args.length === arity + 1
      ? args[arity]
      : resultant
        ? names.length === 1
          ? names[0]
          : undefined
        : 'x';
  requireCondition(typeof x === 'string', 'Expected an explicit variable');
  const vars = [x, ...names.filter((v) => v !== x)];
  requireCondition(
    vars.length <= 3 &&
      vars.every((v) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(v) && !['i', 'e', 'pi'].includes(v)),
    'Unsupported polynomial variables'
  );
  const ring = new Ring(vars, 'lex');
  const left = ring.read(input[0]);
  const answer = ring.read(result);
  const equations: string[] = [];
  const extract = (a: Expression) => {
    const cs = coefficients(a.polynomial);
    equations.push('(' + a.term + ' = ' + expansion(cs, false) + ')');
    return cs;
  };
  if (resultant) {
    const p = extract(left),
      q = extract(ring.read(input[1]));
    requireCondition(
      [...answer.polynomial.values()].every((m) => m.exponents[0] === 0),
      'Result depends on the eliminated variable'
    );
    equations.push('(' + answer.term + ' = ' + sylvester(p, q) + ')');
  } else {
    const p = extract(answer);
    equations.push('(' + left.term + ' = ' + expansion(p, true) + ')');
  }
  const goal = equations.join(' ∧ ');
  requireCondition(goal.length <= 65536, 'Polynomial operation statement too large');
  return {
    goal,
    nonzero: [...ring.guards],
    variables: vars
      .map((name, i) => ({ name, lean: 'x' + i }))
      .filter((v) => goal.includes(v.lean)),
  };
}
