import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

const argumentsToCheck = [
  [],
  [undefined],
  [null],
  [{}],
  [true],
  ['x'],
  [[]],
  [{}, {}],
  [undefined, undefined],
  [null, null],
];

// Stateful functions and expression entry points have their own controlled oracle tests.
const outsideOperandSweep = new Set([
  'import',
  'config',
  'create',
  'typed',
  'on',
  'off',
  'once',
  'emit',
  'print',
  'replacer',
  'reviver',
  'factory',
  'help',
  'doc',
  'chain',
  'parser',
  'evaluate',
  'compile',
  'parse',
  'random',
  'randomInt',
  'pickRandom',
  'createUnit',
  'createUnitSingle',
  'simplify',
  'simplifyCore',
  'simplifyConstant',
  'rationalize',
  'derivative',
  'resolve',
  'randomSeed',
  'bind',
  'apply',
  'call',
]);
const baseErrorTypes = [Error, RangeError, TypeError, SyntaxError];
// Coverage can add these source-map fields to an error after capturing its stack.
const sourceMapFields = new Set(['originalColumn', 'originalLine']);

function diagnostic(surface: object, name: string, args: unknown[]) {
  try {
    const result = Reflect.apply(Reflect.get(surface, name), surface, args);
    if (result instanceof Promise) void result.catch(() => undefined);
    return undefined;
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return {
      constructor: error.constructor.name,
      name: error.name,
      message: error.message,
      text: String(error),
      properties: Object.getOwnPropertyNames(error)
        .filter((name) => !sourceMapFields.has(name))
        .sort(),
      data: Reflect.get(error, 'data'),
      baseTypes: baseErrorTypes.map((type) => error instanceof type),
    };
  }
}

it.each([
  ['named', compat, mathjs],
  ['instance', compat.create(compat.all), mathjs.create(mathjs.all)],
] as const)('matches observable MathJS diagnostics across %s calls', (_, actual, reference) => {
  const names = Object.entries(reference).flatMap(([name, value]) =>
    /^[a-z]/.test(name) &&
    !outsideOperandSweep.has(name) &&
    typeof value === 'function' &&
    !Reflect.get(value, 'isFactory') &&
    typeof Reflect.get(actual, name) === 'function'
      ? [name]
      : []
  );
  expect(names).toHaveLength(267);
  for (const name of names) {
    for (const [index, args] of argumentsToCheck.entries()) {
      expect(diagnostic(actual, name, args), `${name} argument case ${index}`).toEqual(
        diagnostic(reference, name, args)
      );
    }
  }
});
