import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

type StatefulMath = {
  import: (value: Record<string, unknown>) => unknown;
  on: (event: string, listener: (...args: unknown[]) => void) => unknown;
  off: (event: string, listener: (...args: unknown[]) => void) => unknown;
  once: (event: string, listener: (...args: unknown[]) => void) => unknown;
  emit: (event: string, ...args: unknown[]) => unknown;
  evaluate: (expression: string) => unknown;
  expression?: { mathWithTransform?: Record<string, unknown> };
};

const statefulEntryPoints = ['import', 'on', 'off', 'once', 'emit', 'mathWithTransform'];

function exerciseStatefulSurface(math: StatefulMath) {
  const events: string[] = [];
  const listener = (...args: unknown[]) => events.push(`on:${args.join(',')}`);
  const onceListener = (...args: unknown[]) => events.push(`once:${args.join(',')}`);

  math.on('compat-stateful', listener);
  math.once('compat-stateful', onceListener);
  math.emit('compat-stateful', 'first');
  math.emit('compat-stateful', 'second');
  math.off('compat-stateful', listener);
  math.emit('compat-stateful', 'third');

  const transformed = math.expression?.mathWithTransform;
  const sin = transformed?.sin as ((value: number) => unknown) | undefined;

  return {
    events,
    transformedSin: sin?.(0.5),
    transformKeys: [typeof transformed?.sin, typeof transformed?.add],
  };
}

it('matches named default, full instance, and MathJS stateful behavior', () => {
  const expected = exerciseStatefulSurface(mathjs.create(mathjs.all) as unknown as StatefulMath);
  const namedDefault = exerciseStatefulSurface(compat.default as unknown as StatefulMath);
  const fullInstance = exerciseStatefulSurface(
    compat.create(compat.all) as unknown as StatefulMath
  );

  expect(namedDefault).toEqual(expected);
  expect(fullInstance).toEqual(expected);
});

it('imports a function into a fresh compatibility scope like MathJS', () => {
  const compatInstance = compat.create(compat.all) as unknown as StatefulMath;
  const mathjsInstance = mathjs.create(mathjs.all) as unknown as StatefulMath;
  for (const instance of [compatInstance, mathjsInstance]) {
    instance.import({ compatStatefulTriple: (value: number) => value * 3 });
  }
  expect(compatInstance.evaluate('compatStatefulTriple(7)')).toBe(
    mathjsInstance.evaluate('compatStatefulTriple(7)')
  );
});

it('keeps stateful helpers instance-owned rather than adding false named exports', () => {
  for (const name of statefulEntryPoints) {
    expect(Reflect.get(compat, name), name).toBeUndefined();
    expect(Reflect.get(mathjs, name), name).toBeUndefined();
  }
});
