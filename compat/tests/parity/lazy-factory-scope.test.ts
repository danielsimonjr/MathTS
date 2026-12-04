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
