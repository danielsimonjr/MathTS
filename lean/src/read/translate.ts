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

type Scalar = 'Nat' | 'Int' | 'Bool';
function constant(e: LeanExpression | undefined, name: string): boolean {
  return e?.tag === 'const' && e.name === name;
}
function scalar(e: LeanExpression): Scalar {
  check(
    e.tag === 'const' && (e.name === 'Nat' || e.name === 'Int' || e.name === 'Bool'),
    'expected Nat, Int or Bool'
  );
  return e.name;
}
function tsType(type: Scalar): string {
  return type === 'Bool' ? 'boolean' : 'bigint';
}

function translate(d: LeanDeclaration, exportName: string, used: Set<string>): string {
  check(
    d.kind === 'def' &&
      d.computability === 'computable' &&
      d.status === 'unchecked' &&
      d.equations?.length === 1,
    d.name + ' needs one computable equation'
  );
  let type = d.type,
    equation = d.equations[0];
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
    if (e.name === 'OfNat.ofNat' && t !== 'Bool') {
      const inst = a[2];
      check(
        e.implicit.join() === 'true,false,true' &&
          constant(a[0], t) &&
          a[1].tag === 'nat' &&
          inst.tag === 'app' &&
          inst.name === 'instOfNat' &&
          inst.args.length === 1 &&
          inst.args[0].tag === 'nat' &&
          inst.args[0].value === a[1].value,
        e.name
      );
      return emit(a[1].value + 'n');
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
        a.slice(0, 3).every((x) => constant(x, t)) &&
        e.argumentTypes[4] === t &&
        e.argumentTypes[5] === t,
      e.name
    );
    const inst = a[3],
      suffix = e.name.slice(1, 4);
    const base =
      t === 'Int'
        ? 'Int.inst' + suffix
        : suffix === 'Div' || suffix === 'Mod'
          ? 'Nat.inst' + suffix
          : 'inst' + suffix + 'Nat';
    check(
      inst.tag === 'app' &&
        inst.name === 'instH' + suffix &&
        inst.args.length === 2 &&
        constant(inst.args[0], t) &&
        constant(inst.args[1], base),
      'nonstandard instance of ' + e.name
    );
    const x = term(a[4], t),
      y = term(a[5], t);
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
      body.push(
        '  if (typeof ' +
          name +
          " !== '" +
          tsType(t) +
          "') throw new TypeError('Expected " +
          tsType(t) +
          "');"
      );
      if (t === 'Nat') body.push('  if (' + name + " < 0n) throw new RangeError('Expected Nat');");
    }
    type = type.body;
    equation = equation.body;
  }
  const result = scalar(type);
  check(
    equation.tag === 'app' &&
      equation.name === 'Eq' &&
      equation.resultType === 'Prop' &&
      equation.implicit.join() === 'true,false,false' &&
      constant(equation.args[0], result),
    'expected equality'
  );
  const lhs = equation.args[1];
  check(
    lhs.tag === 'app' &&
      lhs.name === d.name &&
      lhs.resultType === result &&
      lhs.args.length === ids.length &&
      lhs.args.every((x, i) => x.tag === 'var' && x.id === ids[i] && !lhs.implicit[i]),
    'noncanonical equation head'
  );
  const value = term(equation.args[2], result);
  return [
    '// Lean name: ' + comment(d.name),
    '// Axioms: ' + (d.axioms.map(comment).join(', ') || 'none'),
    'export function ' + exportName + '(' + params.join(', ') + '): ' + tsType(result) + ' {',
    ...body,
    '  return ' + value + ';',
    '}',
  ].join('\n');
}

/** Translate a closed set of scalar, nonrecursive definitions to reviewable source.
 * This function accepts raw JSON so the schema and axiom checks cannot be skipped.
 * It never executes the generated module or embeds documentation as source.
 */
export function translateLeanDefinitions(json: string, source: LeanSource): LeanTranslation {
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
    const name = 'translated' + i;
    exports.set(d.name, name);
    return translate(d, name, used);
  });
  return {
    source:
      [header, ...Array.from(used, (key) => helpers.get(key)!), ...functions].join('\n\n') + '\n',
    exports,
  };
}
