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

function recursionIndex(e: LeanExpression, name: string, coefficient: number | undefined) {
  if (coefficient === undefined) return unaryNat(e, name);
  check(
    e.tag === 'app' &&
      e.name === name &&
      e.resultType === 'Rat' &&
      e.implicit.join() === 'false,false' &&
      e.argumentTypes.join() === 'Rat,Nat' &&
      e.args[0].tag === 'var' &&
      e.args[0].id === coefficient,
    'recursion must keep the Rat parameter'
  );
  return e.args[1];
}

const relations = new Map([
  ['LT.lt', '<'],
  ['LE.le', '<='],
  ['Eq', '==='],
  ['Ne', '!=='],
]);

function translate(
  d: LeanDeclaration,
  exportName: string,
  used: Set<string>,
  tests: boolean
): string {
  let type = d.type;
  let recursion: { predecessor: number; coefficient?: number } | undefined;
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
    if (recursion && e.name === d.name) {
      const x = recursionIndex(e, d.name, recursion.coefficient);
      check(
        t === (recursion.coefficient === undefined ? 'Nat' : 'Rat') &&
          x.tag === 'var' &&
          x.id === recursion.predecessor,
        'expected recursion on the predecessor'
      );
      return 'acc';
    }
    if (e.name === 'ite') {
      check(
        e.implicit.join() === 'true,false,true,false,false' &&
          scalar(a[0]) === t &&
          e.argumentTypes[1] === 'Prop' &&
          e.argumentTypes[2] === (a[2].tag === 'app' ? a[2].resultType : '') &&
          e.argumentTypes[3] === t &&
          e.argumentTypes[4] === t,
        'ill-typed conditional'
      );
      const condition = guard(a[1], a[2]);
      const name = 'v' + next++;
      // Generate the operations for each arm inside its branch. An inactive division
      // or large multiplication must never run while computing the condition.
      function branch(expr: LeanExpression): string[] {
        const start = body.length;
        const value = term(expr, t);
        return [
          ...body.splice(start).map((line) => '  ' + line),
          '    ' + name + ' = ' + value + ';',
        ];
      }
      const left = branch(a[3]),
        right = branch(a[4]);
      body.push(
        '  let ' + name + ': ' + tsType(t) + ';',
        '  if (' + condition + ') {',
        ...left,
        '  } else {',
        ...right,
        '  }'
      );
      return name;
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
  function guard(e: LeanExpression, decision?: LeanExpression): string {
    check(
      e.tag === 'app' &&
        e.resultType === 'Prop' &&
        e.args[0]?.tag === 'const' &&
        (e.args[0].name === 'Nat' || e.args[0].name === 'Int'),
      'expected Nat comparison or Int comparison'
    );
    const t = e.args[0].name;
    const op = relations.get(e.name);
    check(op, 'unsupported comparison ' + e.name);
    const ordered = op === '<' || op === '<=';
    if (ordered) {
      const inst = 'inst' + e.name.slice(0, 2) + t;
      check(
        e.implicit.join() === 'true,true,false,false' &&
          constant(e.args[1], t === 'Nat' ? inst : 'Int.' + inst),
        'expected Nat comparison or Int comparison'
      );
    } else check(e.implicit.join() === 'true,false,false', 'invalid equality operands');
    check(e.argumentTypes.slice(-2).join() === t + ',' + t, 'comparison operand type');
    function operand(a: LeanExpression) {
      if (a.tag === 'var') return term(a, t);
      return numeral(a, t) + 'n';
    }
    const [left, right] = e.args.slice(-2).map(operand);
    if (decision) {
      // The printed proposition is only metadata. Verify the actual decision
      // procedure and its operands, including binder identity.
      const expected = ordered
        ? t + (op === '<' ? '.decLt' : '.decLe')
        : t === 'Nat'
          ? 'instDecidableEqNat'
          : 'Int.instDecidableEq';
      check(
        op !== '!==' &&
          decision.tag === 'app' &&
          decision.name === expected &&
          decision.implicit.join() === 'false,false' &&
          decision.argumentTypes.join() === t + ',' + t &&
          operand(decision.args[0]) === left &&
          operand(decision.args[1]) === right,
        'nonstandard comparison decision'
      );
    }
    return left + ' ' + op + ' ' + right;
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
    let [base, step] = d.equations;
    let coefficient: number | undefined, baseCoefficient: number | undefined;
    // q : Rat is fixed across a primitive Nat recursion. The two equation
    // lemmas bind it separately, so check each application against its own ID.
    if (type.tag === 'forall' && constant(type.domain, 'Rat')) {
      check(
        !type.hypothesis &&
          !type.implicit &&
          base.tag === 'forall' &&
          step.tag === 'forall' &&
          [base, step].every((b) => !b.implicit && !b.hypothesis && constant(b.domain, 'Rat')),
        'expected explicit Rat parameter'
      );
      baseCoefficient = base.id;
      coefficient = step.id;
      for (const id of [baseCoefficient, coefficient]) scope.set(id, { name: 'x0', type: 'Rat' });
      used.add('Fraction');
      params.push('x0: Fraction');
      body.push("  if (!(x0 instanceof Fraction)) throw new TypeError('Expected Fraction');");
      type = type.body;
      base = base.body;
      step = step.body;
    }
    const result = coefficient === undefined ? 'Nat' : 'Rat';
    check(
      type.tag === 'forall' &&
        !type.implicit &&
        !type.hypothesis &&
        constant(type.domain, 'Nat') &&
        constant(type.body, result) &&
        step.tag === 'forall' &&
        !step.implicit &&
        !step.hypothesis &&
        constant(step.domain, 'Nat'),
      'expected primitive Nat recursion'
    );
    const [zero, initial] = equality(base, result);
    const [succ, update] = equality(step.body, result);
    check(
      numeral(recursionIndex(zero, d.name, baseCoefficient), 'Nat') === '0',
      'expected zero case'
    );
    const n = unaryNat(recursionIndex(succ, d.name, coefficient), 'Nat.succ');
    check(n.tag === 'var' && n.id === step.id, 'expected successor case');
    const limit = 'x' + params.length;
    params.push(limit + ': bigint');
    body.push(
      '  if (typeof ' + limit + " !== 'bigint') throw new TypeError('Expected bigint');",
      '  if (' + limit + " < 0n) throw new RangeError('Expected Nat');"
    );
    const start = term(initial, result);
    const setup = body.splice(0);
    recursion = { predecessor: step.id, coefficient };
    scope.set(step.id, { name: 'i', type: 'Nat' });
    const value = term(update, result);
    return [
      ...metadata(d),
      'export function ' + exportName + '(' + params.join(', ') + '): ' + tsType(result) + ' {',
      ...setup,
      '  let acc = ' + start + ';',
      '  for (let i = 0n; i < ' + limit + '; i++) {',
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
