/**
 * Native parity, pass 2: class BEHAVIOUR (pass 1 compared member names only). Every public
 * method and static of the mathjs class is called with representative arguments on a mathjs
 * instance and, natively, on the equivalent instance: by the same name, by the alias of
 * `ALIAS` (another member or a module function that offers the capability), or it is
 * `native-missing`.
 *
 * Keys: `<Class>.prototype.<member>(<args>)`, `<Class>.static.<member>(...)`,
 * `unit.parse|<name>` (every unit of mathjs `Unit.UNITS`), `unit.prefix|<prefix><name>`
 * (every prefix the unit accepts), `node|<NodeClass>.<method>`, ...
 *
 * BigNumber: native is the core decimal, not decimal.js (#1824). The decimal.js prototype is
 * swept by capability: a member missing natively is `ok` through an alias with the same
 * result, `native-missing` without one. Parser is the other pass-2 package's (expression
 * features) and is not repeated here.
 */
import {
  attempt,
  classifyPair,
  defaultVerdict,
  defineGate,
  fnOf,
  verdictFor,
  type AuditEntry,
  type Outcome,
  type Rec,
} from './audit2.js';
import { mathjsLib, native, nativeLib, oracle, type AnyFn, type Lib } from './harness.js';
import { CLASS_PATTERNS, CLASS_VERDICTS } from './verdicts-2.js';

/** One side of a case: the library constructors plus the namespace. */
interface Side {
  readonly lib: Lib;
  readonly ns: Rec;
  readonly isNative: boolean;
}

const MJ: Side = { lib: mathjsLib, ns: oracle, isNative: false };
const NT: Side = { lib: nativeLib, ns: native, isNative: true };

/**
 * Native routes for a mathjs member that native names differently or offers as a module
 * function. `member` is another method of the native instance; `fn` a native function called
 * with the instance first.
 */
const ALIAS: Readonly<Record<string, { member?: string; fn?: string }>> = {
  'Fraction.gt': { member: 'greaterThan' },
  'Fraction.gte': { member: 'greaterThanOrEqual' },
  'Fraction.lt': { member: 'lessThan' },
  'Fraction.lte': { member: 'lessThanOrEqual' },
  'Fraction.lcm': { fn: 'lcm' },
  'BigNumber.absoluteValue': { member: 'abs' },
  'BigNumber.clampedTo': { member: 'clamp' },
  'BigNumber.dp': { member: 'decimalPlaces' },
  'BigNumber.sd': { member: 'significantDigits' },
  'BigNumber.precision': { member: 'significantDigits' },
  'BigNumber.comparedTo': { member: 'cmp' },
  'BigNumber.cosine': { member: 'cos' },
  'BigNumber.cubeRoot': { member: 'cbrt' },
  'BigNumber.greaterThanOrEqualTo': { member: 'greaterThanOrEqual' },
  'BigNumber.hyperbolicCosine': { member: 'cosh' },
  'BigNumber.hyperbolicSine': { member: 'sinh' },
  'BigNumber.hyperbolicTangent': { member: 'tanh' },
  'BigNumber.inverseCosine': { member: 'acos' },
  'BigNumber.inverseHyperbolicCosine': { member: 'acosh' },
  'BigNumber.inverseHyperbolicSine': { member: 'asinh' },
  'BigNumber.inverseHyperbolicTangent': { member: 'atanh' },
  'BigNumber.inverseSine': { member: 'asin' },
  'BigNumber.inverseTangent': { member: 'atan' },
  'BigNumber.lessThanOrEqualTo': { member: 'lessThanOrEqual' },
  'BigNumber.logarithm': { member: 'log' },
  'BigNumber.modulo': { member: 'mod' },
  'BigNumber.naturalExponential': { member: 'exp' },
  'BigNumber.naturalLogarithm': { member: 'ln' },
  'BigNumber.negated': { member: 'neg' },
  'BigNumber.sine': { member: 'sin' },
  'BigNumber.squareRoot': { member: 'sqrt' },
  'BigNumber.tangent': { member: 'tan' },
  'BigNumber.toPower': { member: 'pow' },
  'BigNumber.truncated': { member: 'trunc' },
  'BigNumber.toDP': { member: 'toDecimalPlaces' },
  'BigNumber.toSD': { member: 'toSignificantDigits' },
  'BigNumber.toHex': { member: 'toHexadecimal' },
  'BigNumber.toFraction': { fn: 'fraction' },
  'Complex.acoth': { fn: 'acoth' },
  'Complex.acsch': { fn: 'acsch' },
  'Complex.asech': { fn: 'asech' },
  'DenseMatrix.rows': { member: 'rowList' },
  'DenseMatrix.columns': { fn: 'matrixColumns' },
};

/** Call `name` on `obj` (or its native alias); a missing member throws a TypeError. */
function member(side: Side, cls: string, obj: unknown, name: string, args: unknown[]): unknown {
  const o = obj as Rec;
  if (typeof o[name] === 'function') return (o[name] as AnyFn).apply(o, args);
  if (side.isNative) {
    const alias = ALIAS[`${cls}.${name}`];
    if (alias?.member !== undefined && typeof o[alias.member] === 'function') {
      return (o[alias.member] as AnyFn).apply(o, args);
    }
    if (alias?.fn !== undefined && typeof side.ns[alias.fn] === 'function') {
      return fnOf(side.ns, alias.fn)(obj, ...args);
    }
  }
  if (name in o && args.length === 0) return o[name];
  throw new TypeError(`${cls} has no method ${name}`);
}

interface Case {
  readonly key: string;
  run(side: Side): unknown;
  readonly shapeOnly?: boolean;
  /** Compare strings as capability only: both sides produce a string. */
  readonly form?: boolean;
}

const cases: Case[] = [];
const add = (key: string, run: (side: Side) => unknown, extra: Partial<Case> = {}): void => {
  cases.push({ key, run, ...extra });
};

/** A prototype method case: build the receiver, call the member with arguments. */
function proto(
  cls: string,
  name: string,
  label: string,
  receiver: (s: Side) => unknown,
  args: (s: Side) => unknown[] = () => [],
  extra: Partial<Case> = {}
): void {
  add(
    `${cls}.prototype.${name}(${label})`,
    (s) => member(s, cls, receiver(s), name, args(s)),
    extra
  );
}

const STRINGY = new Set(['toString', 'format', 'toLatex', 'toTex', 'toHTML', 'formatUnits']);

// --- Complex --------------------------------------------------------------------------------
{
  const z = (s: Side): unknown => s.lib.complex(0.5, 0.25);
  const w = (s: Side): unknown => s.lib.complex(1, -2);
  const noArg = [
    'abs',
    'acos',
    'acosh',
    'acot',
    'acoth',
    'acsc',
    'acsch',
    'arg',
    'asec',
    'asech',
    'asin',
    'asinh',
    'atan',
    'atanh',
    'clone',
    'conjugate',
    'cos',
    'cosh',
    'cot',
    'coth',
    'csc',
    'csch',
    'exp',
    'expm1',
    'inverse',
    'isFinite',
    'isInfinite',
    'isNaN',
    'isZero',
    'log',
    'neg',
    'sec',
    'sech',
    'sign',
    'sin',
    'sinh',
    'sqrt',
    'tan',
    'tanh',
    'toPolar',
    'toVector',
    'valueOf',
    'toJSON',
    'toString',
  ];
  for (const name of noArg) proto('Complex', name, '', z, () => [], { form: STRINGY.has(name) });
  for (const name of ['add', 'sub', 'mul', 'div', 'pow', 'equals']) {
    proto('Complex', name, 'complex(1,-2)', z, (s) => [w(s)]);
    proto('Complex', name, '2', z, () => [2]);
  }
  proto('Complex', 'pow', '0.5', w, () => [0.5]);
  for (const name of ['round', 'ceil', 'floor'])
    proto(
      'Complex',
      name,
      '1',
      (s) => s.lib.complex(1.25, -2.75),
      () => [1]
    );
  proto(
    'Complex',
    'format',
    '3',
    (s) => s.lib.complex(1 / 3, 2 / 3),
    () => [3],
    { form: true }
  );
  const C = (s: Side): Rec => s.ns.Complex as Rec;
  add('Complex.static.fromPolar(1,pi/2)', (s) =>
    fnOf(C(s), 'fromPolar').call(C(s), 1, Math.PI / 2)
  );
  add('Complex.static.fromJSON', (s) => fnOf(C(s), 'fromJSON').call(C(s), { re: 1, im: 2 }));
  add('Complex.static.compare', (s) =>
    fnOf(C(s), 'compare').call(C(s), s.lib.complex(1, 2), s.lib.complex(1, 3))
  );
  for (const k of ['ZERO', 'ONE', 'I', 'PI', 'E', 'INFINITY', 'NAN', 'EPSILON']) {
    add(`Complex.static.${k}`, (s) => {
      const v = C(s)[k];
      if (v === undefined) throw new TypeError(`Complex.${k} is not defined`);
      return v;
    });
  }
}

// --- Fraction -------------------------------------------------------------------------------
{
  const f = (s: Side): unknown => s.lib.fraction(3, 4);
  const g = (s: Side): unknown => s.lib.fraction(1, 6);
  for (const name of [
    'abs',
    'clone',
    'inverse',
    'neg',
    'toContinued',
    'toFraction',
    'toLatex',
    'toString',
    'valueOf',
    'toJSON',
  ]) {
    proto('Fraction', name, '', f, () => [], { form: STRINGY.has(name) || name === 'toFraction' });
  }
  proto(
    'Fraction',
    'toFraction',
    'true',
    (s) => s.lib.fraction(7, 4),
    () => [true],
    { form: true }
  );
  proto(
    'Fraction',
    'toString',
    '3',
    (s) => s.lib.fraction(1, 3),
    () => [3],
    { form: true }
  );
  for (const name of [
    'add',
    'sub',
    'mul',
    'div',
    'mod',
    'gcd',
    'lcm',
    'compare',
    'equals',
    'gt',
    'gte',
    'lt',
    'lte',
    'divisible',
  ]) {
    proto('Fraction', name, 'fraction(1,6)', f, (s) => [g(s)]);
  }
  proto('Fraction', 'pow', '2', f, () => [2]);
  proto(
    'Fraction',
    'pow',
    'fraction(1,2)',
    (s) => s.lib.fraction(9, 4),
    (s) => [s.lib.fraction(1, 2)]
  );
  proto(
    'Fraction',
    'log',
    'fraction(1,2)',
    (s) => s.lib.fraction(1, 8),
    (s) => [s.lib.fraction(1, 2)]
  );
  for (const name of ['round', 'ceil', 'floor'])
    proto(
      'Fraction',
      name,
      '1',
      (s) => s.lib.fraction(7, 3),
      () => [1]
    );
  proto(
    'Fraction',
    'roundTo',
    'fraction(1,4)',
    (s) => s.lib.fraction(7, 10),
    (s) => [s.lib.fraction(1, 4)]
  );
  proto(
    'Fraction',
    'simplify',
    '0.01',
    (s) => s.lib.fraction(0.3333),
    () => [0.01]
  );
  const F = (s: Side): Rec => s.ns.Fraction as Rec;
  add('Fraction.static.fromJSON', (s) => fnOf(F(s), 'fromJSON').call(F(s), { n: '1', d: '3' }));
}

// --- BigNumber (decimal.js capability) -------------------------------------------------------
{
  const r = (s: Side): unknown => s.lib.bignumber('0.75');
  const o = (s: Side): unknown => s.lib.bignumber('0.3');
  const binary = [
    'cmp',
    'comparedTo',
    'div',
    'dividedBy',
    'divToInt',
    'dividedToIntegerBy',
    'eq',
    'equals',
    'gt',
    'greaterThan',
    'gte',
    'greaterThanOrEqualTo',
    'lt',
    'lessThan',
    'lte',
    'lessThanOrEqualTo',
    'sub',
    'minus',
    'mod',
    'modulo',
    'add',
    'plus',
    'mul',
    'times',
    'pow',
    'toPower',
    'log',
    'logarithm',
    'toNearest',
  ];
  const unary = [
    'abs',
    'absoluteValue',
    'ceil',
    'cos',
    'cosine',
    'cbrt',
    'cubeRoot',
    'dp',
    'decimalPlaces',
    'cosh',
    'hyperbolicCosine',
    'sinh',
    'hyperbolicSine',
    'tanh',
    'hyperbolicTangent',
    'acos',
    'inverseCosine',
    'asinh',
    'inverseHyperbolicSine',
    'atanh',
    'inverseHyperbolicTangent',
    'asin',
    'inverseSine',
    'atan',
    'inverseTangent',
    'isFinite',
    'isInt',
    'isInteger',
    'isNaN',
    'isNeg',
    'isNegative',
    'isPos',
    'isPositive',
    'isZero',
    'exp',
    'naturalExponential',
    'ln',
    'naturalLogarithm',
    'neg',
    'negated',
    'sd',
    'precision',
    'round',
    'sin',
    'sine',
    'sqrt',
    'squareRoot',
    'tan',
    'tangent',
    'toBinary',
    'toHex',
    'toHexadecimal',
    'toNumber',
    'toOctal',
    'toString',
    'trunc',
    'truncated',
    'toJSON',
    'valueOf',
    'floor',
    'toFraction',
  ];
  for (const name of binary) proto('BigNumber', name, 'bn(0.3)', r, (s) => [o(s)]);
  for (const name of unary) proto('BigNumber', name, '', r);
  proto('BigNumber', 'acosh', '', (s) => s.lib.bignumber('1.5'));
  proto('BigNumber', 'inverseHyperbolicCosine', '', (s) => s.lib.bignumber('1.5'));
  for (const name of ['clamp', 'clampedTo'])
    proto('BigNumber', name, 'bn(0),bn(0.5)', r, (s) => [
      s.lib.bignumber('0'),
      s.lib.bignumber('0.5'),
    ]);
  const x = (s: Side): unknown => s.lib.bignumber('-12.3456789');
  for (const [name, args] of [
    ['toFixed', [2]],
    ['toExponential', [3]],
    ['toPrecision', [4]],
    ['toSignificantDigits', [4]],
    ['toSD', [4]],
    ['toDecimalPlaces', [2]],
    ['toDP', [2]],
    ['toBinary', [8]],
    ['toHex', [4]],
    ['toOctal', [3]],
    ['toFraction', [100]],
  ] as const) {
    proto('BigNumber', name, args.join(','), x, () => [...args]);
  }
  // Every rounding mode of decimal.js (codes 0..8) on the values that separate them.
  for (let mode = 0; mode <= 8; mode++) {
    for (const v of ['2.5', '-2.5', '2.45', '-2.55']) {
      const dp = v.split('.')[1].length - 1;
      proto(
        'BigNumber',
        'toDecimalPlaces',
        `${v}:${dp},${mode}`,
        (s) => s.lib.bignumber(v),
        () => [dp, mode]
      );
    }
  }
  // Special values and precision control.
  for (const v of ['Infinity', '-Infinity', 'NaN']) {
    add(`BigNumber.special(${v}).toString`, (s) => String(s.lib.bignumber(v)));
    add(`BigNumber.special(${v})+1`, (s) =>
      fnOf(s.ns, 'add')(s.lib.bignumber(v), s.lib.bignumber('1'))
    );
  }
  add('BigNumber.precision(50).sqrt(2)', (s) => {
    if (!s.isNative) {
      const B = (
        fnOf(s.ns, 'bignumber')('2') as {
          constructor: { clone(c: Rec): new (v: string) => { sqrt(): unknown } };
        }
      ).constructor.clone({ precision: 50 });
      return String(new B('2').sqrt());
    }
    return String(
      fnOf(s.ns, 'runWithConfig')({ precision: 50 }, () => fnOf(s.ns, 'sqrt')(s.lib.bignumber('2')))
    );
  });
}

// --- Unit -----------------------------------------------------------------------------------
{
  const u =
    (text: string) =>
    (s: Side): unknown =>
      s.lib.unit(text);
  proto('Unit', 'to', '"cm"', u('2 m'), () => ['cm']);
  proto('Unit', 'to', 'unit("inch")', u('2 m'), (s) => [s.lib.unit('inch')]);
  proto('Unit', 'to', '"degF"', u('20 degC'), () => ['degF']);
  proto('Unit', 'to', '"K"', u('20 degC'), () => ['K']);
  proto('Unit', 'to', '"km/h"', u('10 m/s'), () => ['km/h']);
  proto('Unit', 'toSI', '', u('5 inch'));
  proto('Unit', 'toSI', 'kN', u('2 kN'));
  proto('Unit', 'toNumber', '"cm"', u('2 m'), () => ['cm']);
  proto('Unit', 'toNumeric', '"cm"', u('2 m'), () => ['cm']);
  proto('Unit', 'toNumeric', '', u('2 m'));
  proto('Unit', 'splitUnit', '["ft","inch"]', u('1.8 m'), () => [['ft', 'inch']]);
  proto('Unit', 'splitUnit', '["h","min","s"]', u('1.2345 h'), () => [['h', 'min', 's']]);
  proto('Unit', 'toBest', '1200 m', u('1200 m'));
  proto('Unit', 'toBest', '0.000000123 A', u('0.000000123 A'));
  proto('Unit', 'toBest', '["cm","mm"]', u('0.3 m'), () => [['cm', 'mm']]);
  proto('Unit', 'toBest', '[],{offset:1.5}', u('1100 m'), () => [[], { offset: 1.5 }]);
  proto('Unit', 'toBest', '["cm","km"],{offset:0}', u('1200 m'), () => [
    ['cm', 'km'],
    { offset: 0 },
  ]);
  proto('Unit', 'equalBase', 'unit(cm)', u('2 m'), (s) => [s.lib.unit('5 cm')]);
  proto('Unit', 'equalBase', 'unit(s)', u('2 m'), (s) => [s.lib.unit('5 s')]);
  proto('Unit', 'hasBase', '"LENGTH"', u('2 m'), () => ['LENGTH']);
  proto('Unit', 'hasBase', '"VELOCITY"', u('2 m/s'), () => ['VELOCITY']);
  proto('Unit', 'multiply', 'unit(3 s)', u('2 m'), (s) => [s.lib.unit('3 s')]);
  proto('Unit', 'divide', 'unit(4 s)', u('2 m'), (s) => [s.lib.unit('4 s')]);
  proto('Unit', 'divideInto', '10', u('2 m'), () => [10]);
  proto('Unit', 'pow', '2', u('3 cm'), () => [2]);
  proto('Unit', 'pow', '0.5', u('4 m^2'), () => [0.5]);
  proto('Unit', 'pow', '-1', u('2 s'), () => [-1]);
  proto('Unit', 'abs', '', u('-3 degC'));
  proto('Unit', 'clone', '', u('2 m'));
  proto('Unit', 'equals', 'unit(200 cm)', u('2 m'), (s) => [s.lib.unit('200 cm')]);
  proto('Unit', 'simplify', '', (s) =>
    fnOf(s.ns, 'multiply')(s.lib.unit('2 N'), s.lib.unit('3 m'))
  );
  proto('Unit', 'valueOf', '', u('2 m'), () => [], { form: true });
  proto('Unit', 'toJSON', '', u('2 m'));
  proto('Unit', 'formatUnits', '', u('2 kg m/s^2'), () => [], { form: true });
  proto('Unit', 'format', '{precision:3}', u('2.34567 m'), () => [{ precision: 3 }], {
    form: true,
  });
  proto('Unit', 'toString', '', u('2 m'), () => [], { form: true });
  proto('Unit', 'valueType', '', u('2 m'));
  // Arithmetic of units through the functions, incl. powers, roots and offset units.
  const fx =
    (name: string, ...texts: Array<string | number>) =>
    (s: Side): unknown =>
      fnOf(s.ns, name)(...texts.map((t) => (typeof t === 'string' ? s.lib.unit(t) : t)));
  add('unit.fn.add(20 degC, 5 K)', fx('add', '20 degC', '5 K'));
  add('unit.fn.subtract(30 degC, 20 degC)', fx('subtract', '30 degC', '20 degC'));
  add('unit.fn.multiply(2, 20 degC)', fx('multiply', 2, '20 degC'));
  add('unit.fn.sqrt(4 m^2)', fx('sqrt', '4 m^2'));
  add('unit.fn.cbrt(27 m^3)', fx('cbrt', '27 m^3'));
  add('unit.fn.nthRoot(16 m^4, 4)', fx('nthRoot', '16 m^4', 4));
  add('unit.fn.pow(2 m, 3)', fx('pow', '2 m', 3));
  add('unit.fn.divide(6 J, 2 s)', fx('divide', '6 J', '2 s'));
  add('unit.fn.abs(-5 degF)', fx('abs', '-5 degF'));
  add('unit.fn.to(100 degF, degC)', (s) =>
    fnOf(s.ns, 'to')(s.lib.unit('100 degF'), s.lib.unit('degC'))
  );
  // Units with BigNumber, Fraction and Complex values.
  add('unit.value.bignumber.to(cm)', (s) =>
    member(s, 'Unit', fnOf(s.ns, 'unit')(s.lib.bignumber('1.5'), 'm'), 'to', ['cm'])
  );
  add(
    'unit.value.bignumber.toString',
    (s) => String(fnOf(s.ns, 'unit')(s.lib.bignumber('1.5'), 'm')),
    { form: true }
  );
  add('unit.value.fraction.to(cm)', (s) =>
    member(s, 'Unit', fnOf(s.ns, 'unit')(s.lib.fraction(1, 3), 'm'), 'to', ['cm'])
  );
  add(
    'unit.value.fraction.toString',
    (s) => String(fnOf(s.ns, 'unit')(s.lib.fraction(1, 3), 'm')),
    { form: true }
  );
  add('unit.value.complex.multiply', (s) =>
    fnOf(s.ns, 'multiply')(fnOf(s.ns, 'unit')(s.lib.complex(1, 2), 'V'), 2)
  );
  add('unit.value.complex.toString', (s) => String(fnOf(s.ns, 'unit')(s.lib.complex(1, 2), 'V')), {
    form: true,
  });
  add('unit.value.complex.to(mV)', (s) =>
    member(s, 'Unit', fnOf(s.ns, 'unit')(s.lib.complex(1, 2), 'V'), 'to', ['mV'])
  );
  // Unit systems.
  add('unit.system.us.toBest', (s) => {
    const U = s.ns.Unit as Rec;
    const before = fnOf(U, 'getUnitSystem').call(U);
    fnOf(U, 'setUnitSystem').call(U, 'us');
    try {
      return String(
        member(
          s,
          'Unit',
          fnOf(s.ns, 'multiply')(s.lib.unit('2 ft'), s.lib.unit('3 ft')),
          'simplify',
          []
        )
      );
    } finally {
      fnOf(U, 'setUnitSystem').call(U, before);
    }
  });
  add('unit.system.cgs.simplify', (s) => {
    const U = s.ns.Unit as Rec;
    const before = fnOf(U, 'getUnitSystem').call(U);
    fnOf(U, 'setUnitSystem').call(U, 'cgs');
    try {
      return String(
        member(
          s,
          'Unit',
          fnOf(s.ns, 'divide')(s.lib.unit('10 N'), s.lib.unit('2 m^2')),
          'simplify',
          []
        )
      );
    } finally {
      fnOf(U, 'setUnitSystem').call(U, before);
    }
  });
  const U = (s: Side): Rec => s.ns.Unit as Rec;
  add('Unit.static.parse(5 kg m/s^2)', (s) => fnOf(U(s), 'parse').call(U(s), '5 kg m/s^2'));
  add('Unit.static.isValuelessUnit(cm)', (s) => fnOf(U(s), 'isValuelessUnit').call(U(s), 'cm'));
  add('Unit.static.fromJSON', (s) =>
    fnOf(U(s), 'fromJSON').call(U(s), { value: 2, unit: 'cm', fixPrefix: false })
  );
  add('Unit.static.isValidAlpha(a)', (s) => fnOf(U(s), 'isValidAlpha').call(U(s), 'a'));
  add('Unit.static.getUnitSystem', (s) => fnOf(U(s), 'getUnitSystem').call(U(s)));
  // createUnit with every option (each case defines its own names; mathjs instance-local,
  // native the shared registry of this test file's module graph).
  const defs: ReadonlyArray<readonly [string, (s: Side) => unknown]> = [
    ['plain', (s) => fnOf(s.ns, 'createUnit')('auditfoo')],
    ['definition-string', (s) => fnOf(s.ns, 'createUnit')('auditmph', '1 mile/hour')],
    [
      'definition-object',
      (s) =>
        fnOf(s.ns, 'createUnit')('auditknot', {
          definition: '0.514444444 m/s',
          aliases: ['auditknots'],
        }),
    ],
    [
      'prefixes',
      (s) =>
        fnOf(s.ns, 'createUnit')('auditbyte', { definition: '8 bit', prefixes: 'binary_short' }),
    ],
    ['offset', (s) => fnOf(s.ns, 'createUnit')('auditdeg', { definition: '1 K', offset: 100 })],
    ['baseName', (s) => fnOf(s.ns, 'createUnit')('auditbeat', { baseName: 'AUDITRHYTHM' })],
    [
      'multiple',
      (s) =>
        fnOf(
          s.ns,
          'createUnit'
        )({ auditfoo2: '2 m', auditbar2: { definition: '3 auditfoo2', aliases: ['auditbars2'] } }),
    ],
    ['override', (s) => fnOf(s.ns, 'createUnit')('auditmph', '1.609344 km/h', { override: true })],
  ];
  for (const [label, define] of defs)
    add(`unit.createUnit.${label}`, (s) => String(define(s)), { form: true });
  const use: ReadonlyArray<readonly [string, string, string]> = [
    ['plain', '3 auditfoo', ''],
    ['definition-object', '10 auditknots', 'm/s'],
    ['prefixes', '1 Kiauditbyte', 'bit'],
    ['offset', '0 auditdeg', 'K'],
    ['baseName', '2 auditbeat', ''],
    ['multiple', '2 auditbars2', 'm'],
    ['override', '60 auditmph', 'km/h'],
  ];
  for (const [label, text, to] of use) {
    add(`unit.createUnit.${label}.use(${text}${to ? ' to ' + to : ''})`, (s) => {
      const v = s.lib.unit(text);
      return to === '' ? v : member(s, 'Unit', v, 'to', [to]);
    });
  }
}

// --- DenseMatrix / SparseMatrix ---------------------------------------------------------------
{
  const dm = (s: Side): unknown =>
    s.lib.dense([
      [1, 2],
      [3, 4],
    ]);
  const smx = (s: Side): unknown =>
    s.lib.sparse([
      [1, 0],
      [0, 2],
    ]);
  for (const [cls, m] of [
    ['DenseMatrix', dm],
    ['SparseMatrix', smx],
  ] as const) {
    for (const name of [
      'clone',
      'datatype',
      'getDataType',
      'size',
      'storage',
      'toArray',
      'valueOf',
      'toJSON',
      'toString',
      'format',
    ]) {
      proto(cls, name, '', m, () => [], { form: STRINGY.has(name) });
    }
    proto(cls, 'diagonal', '', m);
    proto(cls, 'diagonal', '1', m, () => [1]);
    proto(cls, 'get', '[1,1]', m, () => [[1, 1]]);
    proto(cls, 'set', '[0,1],7', m, () => [[0, 1], 7]);
    proto(cls, 'set', '[2,2],5,0', m, () => [[2, 2], 5, 0]);
    proto(cls, 'resize', '[3,3]', m, () => [[3, 3]]);
    proto(cls, 'resize', '[3,3],9', m, () => [[3, 3], 9]);
    proto(cls, 'reshape', '[4,1]', m, () => [[4, 1]]);
    proto(cls, 'subset', 'index(0,[0,1])', m, (s) => [s.lib.index(0, [0, 1])]);
    proto(cls, 'subset', 'index(0,0),9', m, (s) => [s.lib.index(0, 0), 9]);
    proto(cls, 'swapRows', '0,1', m, () => [0, 1]);
    proto(cls, 'map', 'x*2', m, (s) => [(x: unknown) => fnOf(s.ns, 'multiply')(x, 2)]);
    proto(cls, 'map', 'x*2,skipZeros', m, (s) => [
      (x: unknown) => fnOf(s.ns, 'multiply')(x, 2),
      true,
    ]);
    proto(cls, 'map', '(v,i)=>i[0]', m, () => [(_v: unknown, i: number[]) => i[0]]);
    add(`${cls}.prototype.forEach(sum)`, (s) => {
      let acc: unknown = 0;
      member(s, cls, m(s), 'forEach', [(x: unknown) => (acc = fnOf(s.ns, 'add')(acc, x))]);
      return acc;
    });
    proto(cls, 'create', '[[5]]', m, () => [[[5]]]);
    proto(
      cls,
      'format',
      '{precision:2}',
      (s) => s.lib.dense([[1 / 3, 2 / 3]]),
      () => [{ precision: 2 }],
      { form: true }
    );
  }
  proto('DenseMatrix', 'rows', '', dm);
  proto('DenseMatrix', 'columns', '', dm);
  proto('SparseMatrix', 'density', '', smx);
  proto('SparseMatrix', 'isZero', '0', smx, () => [0]);
  for (const cls of ['DenseMatrix', 'SparseMatrix']) {
    const K = (s: Side): Rec => s.ns[cls] as Rec;
    add(`${cls}.static.diagonal([2,2],[1,2])`, (s) =>
      fnOf(K(s), 'diagonal').call(K(s), [2, 2], [1, 2])
    );
    add(`${cls}.static.diagonal([2,3],1,1)`, (s) =>
      fnOf(K(s), 'diagonal').call(K(s), [2, 3], 1, 1)
    );
    add(`${cls}.static.fromJSON`, (s) => {
      const json = (
        fnOf(s.ns, 'matrix')([[1, 2]], cls === 'SparseMatrix' ? 'sparse' : 'dense') as {
          toJSON(): unknown;
        }
      ).toJSON();
      return fnOf(K(s), 'fromJSON').call(K(s), json);
    });
  }
}

// --- Range, Index, ResultSet, Help, Chain ------------------------------------------------------
{
  const rg = (s: Side): unknown => s.lib.range(1, 8, 3);
  for (const name of [
    'clone',
    'max',
    'min',
    'size',
    'toArray',
    'valueOf',
    'toJSON',
    'toString',
    'format',
  ]) {
    proto('Range', name, '', rg, () => [], { form: STRINGY.has(name) });
  }
  proto('Range', 'map', 'x*x', rg, () => [(x: number) => x * x]);
  proto('Range', 'forEach', 'collect', rg, () => [() => undefined]);
  const R = (s: Side): Rec => s.ns.Range as Rec;
  add('Range.static.parse(2:5)', (s) => fnOf(R(s), 'parse').call(R(s), '2:5'));
  add('Range.static.parse(0:2:10)', (s) => fnOf(R(s), 'parse').call(R(s), '0:2:10'));
  add('Range.static.fromJSON', (s) =>
    fnOf(R(s), 'fromJSON').call(R(s), { start: 0, end: 4, step: 2 })
  );
  const ix = (s: Side): unknown => s.lib.index(s.lib.range(0, 2, 1), 1);
  for (const name of [
    'clone',
    'isScalar',
    'isObjectProperty',
    'max',
    'min',
    'size',
    'toArray',
    'valueOf',
    'toJSON',
    'toString',
  ]) {
    proto('Index', name, '', ix, () => [], { form: STRINGY.has(name) });
  }
  proto('Index', 'dimension', '0', ix, () => [0]);
  proto('Index', 'forEach', 'collect', ix, () => [() => undefined]);
  proto('Index', 'getObjectProperty', 'index(a)', (s) => s.lib.index('a'));
  proto('Index', 'isObjectProperty', 'index(a)', (s) => s.lib.index('a'));
  proto('Index', 'isScalar', 'index(1,2)', (s) => s.lib.index(1, 2));
  proto('Index', 'toArray', 'boolean', (s) => s.lib.index([true, false, true]));
  const rs = (s: Side): unknown => s.lib.resultSet([1, 2]);
  for (const name of ['toJSON', 'toString', 'valueOf'])
    proto('ResultSet', name, '', rs, () => [], { form: name === 'toString' });
  add('ResultSet.static.fromJSON', (s) =>
    fnOf(s.ns.ResultSet as Rec, 'fromJSON').call(s.ns.ResultSet, { entries: [1, 2] })
  );
  const help = (s: Side): unknown => fnOf(s.ns, 'help')('sqrt');
  proto('Help', 'toString', '', help, () => [], { form: true });
  proto('Help', 'toJSON', '', help, () => [], { form: true });
  proto('Help', 'valueOf', '', help, () => [], { form: true });
  add(
    'Help.examples(sqrt) run',
    (s) => {
      const h = fnOf(s.ns, 'help')('sqrt') as { doc?: { examples?: string[] }; toString(): string };
      return h.doc?.examples?.length ?? h.toString().includes('sqrt(');
    },
    { shapeOnly: true }
  );
  const ch = (s: Side): unknown => fnOf(s.ns, 'chain')(3);
  add('Chain.add.multiply.done', (s) =>
    member(
      s,
      'Chain',
      member(s, 'Chain', member(s, 'Chain', ch(s), 'add', [4]), 'multiply', [2]),
      'done',
      []
    )
  );
  add('Chain.valueOf', (s) => member(s, 'Chain', ch(s), 'valueOf', []));
  add('Chain.toString', (s) => member(s, 'Chain', ch(s), 'toString', []), { form: true });
  add('Chain.matrix.subset', (s) =>
    member(
      s,
      'Chain',
      member(
        s,
        'Chain',
        fnOf(
          s.ns,
          'chain'
        )([
          [1, 2],
          [3, 4],
        ]),
        'subset',
        [s.lib.index(1, 0)]
      ),
      'done',
      []
    )
  );
  add('Chain.map', (s) =>
    member(
      s,
      'Chain',
      member(s, 'Chain', fnOf(s.ns, 'chain')([1, 2]), 'map', [(x: number) => x * 3]),
      'done',
      []
    )
  );
  add('Chain.evaluate-then', (s) =>
    member(s, 'Chain', member(s, 'Chain', fnOf(s.ns, 'chain')('2 + 3'), 'evaluate', []), 'done', [])
  );
  add('Chain.unit.to', (s) =>
    member(
      s,
      'Chain',
      member(s, 'Chain', fnOf(s.ns, 'chain')(s.lib.unit('2 m')), 'to', ['cm']),
      'done',
      []
    )
  );
}

// --- AST node classes -----------------------------------------------------------------------
{
  const NODES: Readonly<Record<string, string>> = {
    ConstantNode: '2.5',
    SymbolNode: 'x',
    OperatorNode: 'x + 2 * y',
    ParenthesisNode: '(x + 1) * 2',
    FunctionNode: 'sin(x) + max(x, y)',
    AccessorNode: 'v[2]',
    IndexNode: 'v[1:2]',
    ArrayNode: '[x, 2; 3, y]',
    AssignmentNode: 'z = x + 1',
    BlockNode: 'a = 1; b = a + x',
    ConditionalNode: 'x > 1 ? x : y',
    FunctionAssignmentNode: 'g(t) = t^2 + x',
    ObjectNode: '{p: x, q: 2}',
    RangeNode: '1:x',
    RelationalNode: '1 < x < 5',
    ImplicitMult: '2x y',
  };
  const scope = (): Rec => ({ x: 2, y: 3, v: [10, 20, 30] });
  const parseOf = (s: Side, text: string): Rec => fnOf(s.ns, 'parse')(text) as Rec;
  const asText = (n: unknown): string => String((n as { toString(): string }).toString());
  for (const [cls, text] of Object.entries(NODES)) {
    const k = (m: string): string => `node|${cls}.${m}`;
    add(k('evaluate'), (s) => member(s, 'Node', parseOf(s, text), 'evaluate', [scope()]));
    add(k('compile.evaluate'), (s) =>
      member(s, 'Node', member(s, 'Node', parseOf(s, text), 'compile', []), 'evaluate', [scope()])
    );
    add(k('toString'), (s) => asText(parseOf(s, text)));
    for (const parenthesis of ['keep', 'auto', 'all']) {
      add(k(`toString({parenthesis:${parenthesis}})`), (s) =>
        member(s, 'Node', parseOf(s, text), 'toString', [{ parenthesis }])
      );
      add(
        k(`toTex({parenthesis:${parenthesis}})`),
        (s) => member(s, 'Node', parseOf(s, text), 'toTex', [{ parenthesis }]),
        { form: true }
      );
    }
    add(k('toString({implicit:show})'), (s) =>
      member(s, 'Node', parseOf(s, text), 'toString', [{ implicit: 'show' }])
    );
    add(
      k('toTex({implicit:show})'),
      (s) => member(s, 'Node', parseOf(s, text), 'toTex', [{ implicit: 'show' }]),
      { form: true }
    );
    add(k('toString({handler})'), (s) =>
      member(s, 'Node', parseOf(s, text), 'toString', [
        {
          handler: (node: Rec) =>
            node.isSymbolNode === true ? `<${String(node.name)}>` : undefined,
        },
      ])
    );
    add(
      k('toTex({handler})'),
      (s) =>
        member(s, 'Node', parseOf(s, text), 'toTex', [
          {
            handler: (node: Rec) => (node.isConstantNode === true ? 'K' : undefined),
          },
        ]),
      { form: true }
    );
    add(k('toHTML'), (s) => member(s, 'Node', parseOf(s, text), 'toHTML', []), { form: true });
    add(k('map(identity)'), (s) =>
      asText(member(s, 'Node', parseOf(s, text), 'map', [(n: unknown) => n]))
    );
    add(k('forEach(count)'), (s) => {
      let n = 0;
      member(s, 'Node', parseOf(s, text), 'forEach', [() => (n += 1)]);
      return n;
    });
    add(k('traverse(count)'), (s) => {
      let n = 0;
      member(s, 'Node', parseOf(s, text), 'traverse', [() => (n += 1)]);
      return n;
    });
    add(k('transform(x->7)'), (s) =>
      asText(
        member(s, 'Node', parseOf(s, text), 'transform', [
          (n: Rec) => (n.isSymbolNode === true && n.name === 'x' ? fnOf(s.ns, 'parse')('7') : n),
        ])
      )
    );
    add(
      k('filter(isSymbolNode)'),
      (s) =>
        (
          member(s, 'Node', parseOf(s, text), 'filter', [
            (n: Rec) => n.isSymbolNode === true,
          ]) as unknown[]
        ).length
    );
    add(k('clone'), (s) => asText(member(s, 'Node', parseOf(s, text), 'clone', [])));
    add(k('cloneDeep.equals'), (s) => {
      const n = parseOf(s, text);
      return member(s, 'Node', n, 'equals', [member(s, 'Node', n, 'cloneDeep', [])]);
    });
    add(
      k('toJSON.mathjs-key'),
      (s) => typeof (member(s, 'Node', parseOf(s, text), 'toJSON', []) as Rec) === 'object'
    );
    add(k('getContent'), (s) => asText(member(s, 'Node', parseOf(s, text), 'getContent', [])));
    add(k('getIdentifier'), (s) => member(s, 'Node', parseOf(s, text), 'getIdentifier', []), {
      form: true,
    });
  }
}

// --- Unit and prefix sweep (every unit and prefix mathjs knows) -------------------------------
interface UnitDef {
  readonly prefixes: Record<string, unknown>;
}
const MATHJS_UNITS = (oracle.Unit as { UNITS: Record<string, UnitDef> }).UNITS;

function siValue(u: unknown): number {
  const v = (u as { value: unknown }).value;
  return typeof v === 'number' ? v : Number(String(v));
}

/**
 * The SI value as real and imaginary parts: a reactive power (`VAR`) has an imaginary value in
 * both libraries, which `siValue` reads as NaN (and NaN is never equal to NaN).
 */
function siParts(u: unknown): readonly [number, number] {
  const v = (u as { value: unknown }).value;
  if (typeof v === 'object' && v !== null && 're' in v && 'im' in v) {
    return [Number((v as { re: unknown }).re), Number((v as { im: unknown }).im)];
  }
  return [siValue(u), 0];
}

function closeTo(a: number, b: number, tol = 1e-9): boolean {
  return a === b || Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b));
}

function unitSweep(): AuditEntry[] {
  const out: AuditEntry[] = [];
  const check = (key: string, text: string): void => {
    const m = attempt(() => mathjsLib.unit(text));
    const n = attempt(() => nativeLib.unit(text));
    if (!m.ok) return;
    if (!n.ok) {
      out.push({
        key,
        cls: 'native-missing',
        verdict: 'gap',
        sample: { native: String((n.error as Error).message).slice(0, 120) },
      });
      return;
    }
    const [a, ai] = siParts(m.value);
    const [b, bi] = siParts(n.value);
    if (!closeTo(a, b) || !closeTo(ai, bi)) {
      out.push({
        key,
        cls: 'value-differs',
        sample:
          ai === 0 && bi === 0
            ? { mathjs: String(a), native: String(b) }
            : { mathjs: `${a} + ${ai}i`, native: `${b} + ${bi}i` },
      });
      return;
    }
    const back = attempt(() => nativeLib.unit(String(n.value)));
    const backParts = back.ok ? siParts(back.value) : undefined;
    const backOk =
      backParts !== undefined &&
      Math.abs(backParts[0] - b) <= 1e-9 * Math.abs(b || 1) &&
      Math.abs(backParts[1] - bi) <= 1e-9 * Math.abs(bi || 1);
    out.push({
      key,
      cls: backOk ? 'ok' : 'native-format-not-parseable',
      sample: backOk ? undefined : { native: String(n.value) },
    });
  };
  for (const name of Object.keys(MATHJS_UNITS).sort()) {
    check(`unit.parse|${name}`, `1.5 ${name}`);
    for (const p of Object.keys(MATHJS_UNITS[name].prefixes).sort()) {
      if (p !== '') check(`unit.prefix|${p}${name}`, `2 ${p}${name}`);
    }
  }
  return out;
}

// --- Run ------------------------------------------------------------------------------------

/**
 * The JSON type key is `mathts` natively and `mathjs` in mathjs (#1800, by design): a
 * `toJSON()` result is compared with the key renamed to `$type`.
 */
function untag(v: unknown): unknown {
  if (v === null || typeof v !== 'object' || Array.isArray(v)) return v;
  const o = v as Rec;
  if (!('mathjs' in o) && !('mathts' in o)) return v;
  const out: Rec = {};
  for (const [k, x] of Object.entries(o)) out[k === 'mathjs' || k === 'mathts' ? '$type' : k] = x;
  return out;
}

function outcome(c: Case, side: Side): Outcome {
  return attempt(() => {
    const v = c.run(side);
    return c.form === true && typeof v === 'string' ? '<string>' : untag(v);
  });
}

function produce(): AuditEntry[] {
  const out: AuditEntry[] = [];
  for (const c of cases) {
    const r = classifyPair(outcome(c, MJ), outcome(c, NT), { shapeOnly: c.shapeOnly });
    const reviewed = verdictFor(c.key, r.cls, CLASS_VERDICTS, CLASS_PATTERNS);
    out.push({
      key: c.key,
      cls: r.cls,
      verdict: reviewed?.verdict ?? defaultVerdict(r.cls),
      note: reviewed?.note,
      sample: r.cls === 'ok' ? undefined : { mathjs: r.mathjs, native: r.native },
    });
  }
  for (const e of unitSweep()) {
    const reviewed = verdictFor(e.key, e.cls, CLASS_VERDICTS, CLASS_PATTERNS);
    out.push({ ...e, verdict: reviewed?.verdict ?? e.verdict, note: reviewed?.note });
  }
  return out;
}

defineGate(
  'class-behaviour',
  'Native parity pass 2: behaviour of the mathjs classes (Complex, Fraction, BigNumber by ' +
    'decimal.js capability, Unit incl. every unit and prefix, DenseMatrix, SparseMatrix, Range, ' +
    'Index, ResultSet, Help, Chain, AST nodes). functions/tests/native-parity/class-behaviour.test.ts.',
  produce,
  ['ok'],
  { exact: CLASS_VERDICTS, patterns: CLASS_PATTERNS }
);
