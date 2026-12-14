import * as shim from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

// Both runtime factory APIs accept user-defined dependency names.
function customFactory(
  math: { factory: Function },
  name: string,
  dependencies: string[],
  create: (scope: Record<string, unknown>) => unknown,
  meta?: { lazy: boolean }
) {
  return Reflect.apply(math.factory, math, [name, dependencies, create, meta]);
}

const instances = [() => shim.create(shim.all), () => mathjs.create(mathjs.all)];
it.each(instances)(
  'resolves imported factories when a protected expression or direct call needs the binding',
  (make) => {
    const math = make();
    let calls = 0;
    math.import(
      customFactory(math, 'version', [], () => ++calls),
      { override: true }
    );
    expect(calls).toBe(0);
    expect(Object.getOwnPropertyDescriptor(math, 'version')?.get).toBeTypeOf('function');
    expect(math.compile('2').evaluate()).toBe(2);
    expect(calls).toBe(0);
    expect(math.evaluate('version')).toBe(1);
    expect(Reflect.get(math, 'version')).toBe(1);
    expect(calls).toBe(1);
  }
);

it.each(instances)(
  'preserves dependency resolution and observes replacement through an earlier compile',
  (make) => {
    const math = make();
    let calls = 0;
    math.import(
      customFactory(math, 'probeIncrement', ['probeSeed'], ({ probeSeed }) => {
        ++calls;
        return () => Number(probeSeed) + 1;
      })
    );
    expect(() => Reflect.get(math, 'probeIncrement')).toThrow(/probeSeed/);
    math.import({ probeSeed: 2 });
    expect(calls).toBe(0);
    const compiled = math.compile('probeIncrement()');
    expect(compiled.evaluate()).toBe(3);
    expect(calls).toBe(1);
    math.import(
      customFactory(math, 'probeIncrement', [], () => () => 11),
      { override: true }
    );
    expect(compiled.evaluate()).toBe(11);
  }
);

it.each(instances)('retains eager factories and preserves errors from a lazy builder', (make) => {
  const math = make();
  let eager = 0;
  math.import(customFactory(math, 'probeEager', [], () => ++eager, { lazy: false }));
  expect(eager).toBe(1);
  const original = new Error('probe');
  let attempts = 0;
  math.import(
    customFactory(math, 'probeFailure', [], () => {
      ++attempts;
      throw original;
    })
  );
  expect(attempts).toBe(0);
  expect(() => Reflect.get(math, 'probeFailure')).toThrow(original);
  expect(attempts).toBe(1);
});

const solverNames = ['zpk2tf', 'freqz', 'schur', 'sylvester', 'lyap', 'solveODE'];
it.each(solverNames)('defers the %s factory until its expression binding is read', (name) => {
  for (const make of instances) {
    const math = make();
    let builds = 0;
    math.import(
      customFactory(math, name, [], () => {
        ++builds;
        return (value: number) => value + 5;
      }),
      { override: true }
    );
    expect(builds).toBe(0);
    expect(math.compile('2').evaluate()).toBe(2);
    expect(math.evaluate('2')).toBe(2);
    expect(builds).toBe(0);

    const compiled = math.compile(`${name}(2)`);
    expect(builds).toBe(1);
    expect(compiled.evaluate()).toBe(7);
    expect(Reflect.get(math, name)(2)).toBe(7);
    expect(builds).toBe(1);

    math.import(
      customFactory(
        math,
        name,
        [],
        () => {
          ++builds;
          return (value: number) => value + 7;
        },
        { lazy: false }
      ),
      { override: true }
    );
    expect(builds).toBe(2);
    expect(compiled.evaluate()).toBe(9);
    math.import({ [name]: (value: number) => value + 9 }, { override: true });
    expect(compiled.evaluate()).toBe(11);
    expect(math.evaluate(`${name}(2)`)).toBe(11);
    expect(builds).toBe(2);
  }
});

it.each(instances)('keeps an imported format factory lazy until its first direct read', (make) => {
  const math = make();
  let builds = 0;
  math.import(
    customFactory(math, 'format', [], () => {
      ++builds;
      return (value: number) => `first ${value}`;
    }),
    { override: true }
  );
  expect(builds).toBe(0);
  math.config({ precision: 43 });
  expect(builds).toBe(0);
  expect(math.format(4)).toBe('first 4');
  expect(math.format(5)).toBe('first 5');
  expect(builds).toBe(1);
});

it.each(instances)(
  'uses a replacement format factory from an already compiled expression',
  (make) => {
    const math = make();
    const replacement = (prefix: string) =>
      customFactory(math, 'format', [], () => (value: number) => `${prefix} ${value}`);
    math.import(replacement('first'), { override: true });
    const compiled = math.compile('format(4)');
    expect(compiled.evaluate()).toBe('first 4');
    math.import(replacement('second'), { override: true });
    expect(compiled.evaluate()).toBe('second 4');
  }
);
