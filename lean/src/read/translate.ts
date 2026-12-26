import { parseLeanExtraction, type LeanExpression, type LeanDeclaration } from './schema.js';

/** Provenance supplied by the caller. No repository is contacted. */
export interface LeanSource {
  repository: string;
  commit: string;
  license: string;
}

/** Generated TypeScript with its original declaration names. */
export interface LeanTranslation {
  source: string;
  /** Lean name to generated export. No input names are JavaScript identifiers. */
  exports: Map<string, string>;
}

const helpers = new Map([
  [
    'ratDiv',
    `function ratDiv(x: Fraction, y: Fraction): Fraction {
  return y.numerator === 0n ? new Fraction(0n) : x.divide(y);
}`,
  ],
  [
    'natSub',
    `function natSub(x: bigint, y: bigint): bigint {
  return x < y ? 0n : x - y;
}`,
  ],
  [
    'div',
    `function div(x: bigint, y: bigint): bigint {
  if (y === 0n) return 0n;
  const q = x / y;
  if (x % y >= 0n) return q;
  return y > 0n ? q - 1n : q + 1n;
}`,
  ],
  [
    'mod',
    `function mod(x: bigint, y: bigint): bigint {
  if (y === 0n) return x;
  const r = x % y;
  return r < 0n ? r + (y < 0n ? -y : y) : r;
}`,
  ],
]);
const arithmetic = new Map([
  ['HAdd.hAdd', '+'],
  ['HSub.hSub', '-'],
  ['HMul.hMul', '*'],
  ['HDiv.hDiv', 'div'],
  ['HMod.hMod', 'mod'],
]);

const fractionMethods = new Map([
  ['+', 'add'],
  ['-', 'subtract'],
  ['*', 'multiply'],
]);
function check(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new TypeError('Unsupported Lean translation: ' + reason);
}

function comment(value: string): string {
  check(
    typeof value === 'string' && value.length > 0 && value.length <= 65536,
    'invalid provenance'
  );
  return value
    .replace(/[^ -~]/gu, (c) => '\\u{' + c.codePointAt(0)!.toString(16) + '}')
    .replaceAll('*/', '* /');
}

type Scalar = 'Nat' | 'Int' | 'Bool' | 'Rat' | `Fin ${string}`;
function constant(e: LeanExpression | undefined, name: string): boolean {
  return e?.tag === 'const' && e.name === name;
}
function numeral(e: LeanExpression, t: 'Nat' | 'Int' | 'Rat'): string {
  check(
    e.tag === 'app' &&
      e.name === 'OfNat.ofNat' &&
      e.resultType === t &&
      e.implicit.join() === 'true,false,true' &&
      constant(e.args[0], t) &&
      e.args[1].tag === 'nat',
    'expected numeral'
  );
  const n = e.args[1].value,
    inst = e.args[2];
  const instance = t === 'Rat' ? 'Rat.instOfNat' : t === 'Nat' ? 'instOfNatNat' : 'instOfNat';
  check(
    inst.tag === 'app' &&
      inst.name === instance &&
      inst.args.length === 1 &&
      inst.args[0].tag === 'nat' &&
      inst.args[0].value === n,
    'nonstandard numeral'
  );
  return n;
}

function scalar(e: LeanExpression): Scalar {
  if (
    e.tag === 'app' &&
    e.name === 'Fin' &&
    e.resultType === 'Type' &&
    e.implicit.join() === 'false' &&
    e.argumentTypes[0] === 'Nat'
  )
    return `Fin ${numeral(e.args[0], 'Nat')}`;
  check(
    e.tag === 'const' &&
      (e.name === 'Nat' || e.name === 'Int' || e.name === 'Bool' || e.name === 'Rat'),
    'expected Nat, Int, Bool, Rat or Fin with a literal bound'
  );
  return e.name;
}

function tsType(type: Scalar): string {
  return type === 'Bool' ? 'boolean' : type === 'Rat' ? 'Fraction' : 'bigint';
}

function metadata(d: LeanDeclaration) {
  return [
    '// Lean name: ' + comment(d.name),
    '// Axioms: ' + (d.axioms.map(comment).join(', ') || 'none'),
  ];
}

function equality(e: LeanExpression, result: Scalar) {
  check(
    e.tag === 'app' &&
      e.name === 'Eq' &&
      e.resultType === 'Prop' &&
      e.implicit.join() === 'true,false,false' &&
      scalar(e.args[0]) === result &&
      e.argumentTypes[1] === result &&
      e.argumentTypes[2] === result,
    'expected equality'
  );
  return [e.args[1], e.args[2]];
}

function unaryNat(e: LeanExpression, name: string) {
  check(
    e.tag === 'app' &&
      e.name === name &&
      e.resultType === 'Nat' &&
      e.implicit.join() === 'false' &&
      e.argumentTypes[0] === 'Nat',
    'expected unary Nat head'
  );
  return e.args[0];
}

function translate(
  d: LeanDeclaration,
  exportName: string,
  used: Set<string>,
  tests: boolean
): string {
  let type = d.type;
  let predecessor: number | undefined;
  const scope = new Map<number, { name: string; type: Scalar }>();
  const params: string[] = [],
    body: string[] = [];
  let next = 0;
  function emit(expression: string): string {
    const name = 'v' + next++;
    body.push('  const ' + name + ' = ' + expression + ';');
    return name;
  }
  function term(e: LeanExpression, t: Scalar): string {
    if (e.tag === 'var') {
      const ref = scope.get(e.id);
      check(ref?.type === t, 'ill-typed variable');
      return ref.name;
    }
    if (e.tag === 'nat' && t === 'Nat') return emit(e.value + 'n');
    if (e.tag === 'const' && t === 'Bool' && (e.name === 'Bool.true' || e.name === 'Bool.false'))
      return e.name === 'Bool.true' ? 'true' : 'false';
    check(
      e.tag === 'app' && e.resultType === t,
      e.tag === 'app' || e.tag === 'const' ? e.name : e.tag
    );
    const a = e.args;
    if (predecessor !== undefined && e.name === d.name) {
      const x = unaryNat(e, d.name);
      check(
        t === 'Nat' && x.tag === 'var' && x.id === predecessor,
        'expected recursion on the predecessor'
      );
      return 'acc';
    }
    if (e.name === 'OfNat.ofNat' && (t === 'Nat' || t === 'Rat' || t === 'Int')) {
      const literal = numeral(e, t) + 'n';
      return emit(t === 'Rat' ? 'new Fraction(' + literal + ')' : literal);
    }
    if (t === 'Bool') {
      check(
        e.name === 'Bool.and' &&
          e.implicit.join() === 'false,false' &&
          e.argumentTypes.join() === 'Bool,Bool',
        e.name
      );
      return emit(term(a[0], t) + ' && ' + term(a[1], t));
    }
    const op = arithmetic.get(e.name);
    check(
      op &&
        e.implicit.join() === 'true,true,true,true,false,false' &&
        a.slice(0, 3).every((x) => scalar(x) === t) &&
        e.argumentTypes[4] === t &&
        e.argumentTypes[5] === t,
      e.name
    );
    const inst = a[3],
      suffix = e.name.slice(1, 4);
    const base =
      t === 'Int' || t === 'Rat'
        ? t + '.inst' + suffix
        : suffix === 'Div' || suffix === 'Mod'
          ? 'Nat.inst' + suffix
          : 'inst' + suffix + 'Nat';
    const bound = t.startsWith('Fin ') ? t.slice(4) : null;
    check(
      inst.tag === 'app' &&
        inst.name === 'instH' + suffix &&
        inst.args.length === 2 &&
        scalar(inst.args[0]) === t &&
        (bound === null
          ? constant(inst.args[1], base)
          : inst.args[1].tag === 'app' &&
            inst.args[1].name === 'Fin.inst' + suffix &&
            inst.args[1].implicit.join() === 'true' &&
            numeral(inst.args[1].args[0], 'Nat') === bound),
      'nonstandard instance of ' + e.name
    );
    const x = term(a[4], t),
      y = term(a[5], t);
    if (t === 'Rat') {
      if (op === 'div') {
        used.add('ratDiv');
        return emit('ratDiv(' + x + ', ' + y + ')');
      }
      const method = fractionMethods.get(op);
      check(method, e.name);
      return emit(x + '.' + method + '(' + y + ')');
    }
    if (bound !== null) {
      check(op === '+' || op === '-' || op === '*', e.name);
      used.add('mod');
      return emit('mod(' + x + ' ' + op + ' ' + y + ', ' + bound + 'n)');
    }
    const helper = t === 'Nat' && op === '-' ? 'natSub' : op;
    if (helpers.has(helper)) {
      used.add(helper);
      return emit(helper + '(' + x + ', ' + y + ')');
    }
    return emit(x + ' ' + op + ' ' + y);
  }
  function guard(e: LeanExpression): string {
    check(
      e.tag === 'app' &&
        e.name === 'LT.lt' &&
        e.resultType === 'Prop' &&
        e.implicit.join() === 'true,true,false,false' &&
        constant(e.args[0], 'Nat') &&
        constant(e.args[1], 'instLTNat') &&
        e.args[2].tag === 'var' &&
        e.args[3].tag === 'var',
      'expected Nat comparison'
    );
    return term(e.args[2], 'Nat') + ' < ' + term(e.args[3], 'Nat');
  }
  check(d.status === 'unchecked', d.name + ' needs a computable equation or an unchecked theorem');
  if (tests) {
    check(d.kind === 'theorem', 'expected a theorem');
    let n = 0;
    while (type.tag === 'forall') {
      check(!type.implicit, 'implicit theorem binder');
      if (type.hypothesis) body.push('  if (!(' + guard(type.domain) + ')) continue;');
      else {
        check(constant(type.domain, 'Nat'), 'expected Nat theorem inputs');
        const name = 'x' + n++;
        scope.set(type.id, { name, type: 'Nat' });
        body.push('  const ' + name + ' = draw();');
      }
      type = type.body;
    }
    check(n > 0, 'expected at least one input');
    const [left, right] = equality(type, 'Nat');
    const x = term(left, 'Nat'),
      y = term(right, 'Nat');
    return [
      ...metadata(d),
      'export function ' + exportName + '() {',
      '  let seed = 3046n;',
      '  let checked = 0;',
      '  function draw() {',
      '    seed = (1664525n * seed + 1013904223n) % 4294967296n;',
      '    return seed >> 12n;',
      '  }',
      '  for (let i = 0; i < 128; i++) {',
      ...body.map((line) => '  ' + line),
      '    if (' + x + ' !== ' + y + `) throw new Error('Lean equality differs at sample ' + i);`,
      '    checked++;',
      '  }',
      "  if (!checked) throw new Error('Inconclusive: all samples discarded');",
      '  return { checked, discarded: 128 - checked };',
      '}',
    ].join('\n');
  }
  check(
    d.kind === 'def' && d.computability === 'computable' && d.equations !== null,
    d.name + ' needs a computable equation'
  );
  if (d.equations.length === 2) {
    const [base, step] = d.equations;
    check(
      type.tag === 'forall' &&
        !type.implicit &&
        !type.hypothesis &&
        constant(type.domain, 'Nat') &&
        constant(type.body, 'Nat') &&
        step.tag === 'forall' &&
        !step.implicit &&
        !step.hypothesis &&
        constant(step.domain, 'Nat'),
      'expected unary Nat recursion'
    );
    const [zero, initial] = equality(base, 'Nat');
    const [succ, update] = equality(step.body, 'Nat');
    check(numeral(unaryNat(zero, d.name), 'Nat') === '0', 'expected zero case');
    const n = unaryNat(unaryNat(succ, d.name), 'Nat.succ');
    check(n.tag === 'var' && n.id === step.id, 'expected successor case');
    const start = term(initial, 'Nat');
    const setup = body.splice(0);
    predecessor = step.id;
    scope.set(step.id, { name: 'i', type: 'Nat' });
    const value = term(update, 'Nat');
    return [
      ...metadata(d),
      'export function ' + exportName + '(x0: bigint): bigint {',
      "  if (typeof x0 !== 'bigint') throw new TypeError('Expected bigint');",
      "  if (x0 < 0n) throw new RangeError('Expected Nat');",
      ...setup,
      '  let acc = ' + start + ';',
      '  for (let i = 0n; i < x0; i++) {',
      ...body.map((line) => '  ' + line),
      '    acc = ' + value + ';',
      '  }',
      '  return acc;',
      '}',
    ].join('\n');
  }
  check(d.equations.length === 1, d.name + ' needs one computable equation');
  let equation = d.equations[0];
  const ids: number[] = [];
  while (type.tag === 'forall') {
    check(
      equation.tag === 'forall' &&
        !type.implicit &&
        !equation.implicit &&
        type.hypothesis === equation.hypothesis,
      'binder mismatch'
    );
    ids.push(equation.id);
    if (type.hypothesis) {
      const condition = guard(type.domain);
      check(guard(equation.domain) === condition, 'guard mismatch');
      body.push('  if (!(' + condition + ")) throw new RangeError('Lean hypothesis failed');");
    } else {
      const t = scalar(type.domain);
      check(scalar(equation.domain) === t, 'parameter mismatch');
      const name = 'x' + params.length;
      scope.set(type.id, { name, type: t });
      scope.set(equation.id, { name, type: t });
      params.push(name + ': ' + tsType(t));
      if (t === 'Rat') {
        used.add('Fraction');
        body.push(
          '  if (!(' + name + " instanceof Fraction)) throw new TypeError('Expected Fraction');"
        );
      } else
        body.push(
          '  if (typeof ' +
            name +
            " !== '" +
            tsType(t) +
            "') throw new TypeError('Expected " +
            tsType(t) +
            "');"
        );
      if (t.startsWith('Fin '))
        body.push(
          '  if (' +
            name +
            ' < 0n || ' +
            name +
            ' >= ' +
            t.slice(4) +
            "n) throw new RangeError('Expected Fin');"
        );
      if (t === 'Nat') body.push('  if (' + name + " < 0n) throw new RangeError('Expected Nat');");
    }
    type = type.body;
    equation = equation.body;
  }
  const result = scalar(type);
  if (result === 'Rat') used.add('Fraction');
  const [lhs, rhs] = equality(equation, result);
  check(
    lhs.tag === 'app' &&
      lhs.name === d.name &&
      lhs.resultType === result &&
      lhs.args.length === ids.length &&
      lhs.args.every((x, i) => x.tag === 'var' && x.id === ids[i] && !lhs.implicit[i]),
    'noncanonical equation head'
  );
  const value = term(rhs, result);
  return [
    ...metadata(d),
    'export function ' + exportName + '(' + params.join(', ') + '): ' + tsType(result) + ' {',
    ...body,
    '  return ' + value + ';',
    '}',
  ].join('\n');
}

/** Translate scalar definitions, or generate seeded tests of Nat equality theorems.
 * The tests mode rejects definitions and never installs simplification rules.
 * This function accepts raw JSON so the schema and axiom checks cannot be skipped.
 * It never executes the generated module or embeds documentation as source.
 */
export function translateLeanDefinitions(
  json: string,
  source: LeanSource,
  mode: 'definitions' | 'tests' = 'definitions'
): LeanTranslation {
  check(mode === 'definitions' || mode === 'tests', 'unknown mode');
  const { declarations } = parseLeanExtraction(json);
  check(declarations.length > 0, 'empty input');
  const header = [
    '// Translated from Lean. Test against the original definitions before use.',
    '// Repository: ' + comment(source.repository),
    '// Commit: ' + comment(source.commit),
    '// License: ' + comment(source.license),
  ].join('\n');
  const exports = new Map<string, string>();
  const used = new Set<string>();
  const functions = declarations.map((d, i) => {
    const name = (mode === 'tests' ? 'property' : 'translated') + i;
    exports.set(d.name, name);
    return translate(d, name, used, mode === 'tests');
  });
  const imports = used.delete('Fraction')
    ? ["import { Fraction } from '@danielsimonjr/mathts-core';"]
    : [];
  return {
    source:
      [header, ...imports, ...Array.from(used, (key) => helpers.get(key)!), ...functions].join(
        '\n\n'
      ) + '\n',
    exports,
  };
}
