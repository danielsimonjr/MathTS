import { requireMembers } from '../../helpers/runtime-surface.js';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

// The pinned package exports legacy factories at runtime, but its declarations omit them.
const oracleRuntime = requireMembers<typeof compat>(mathjs, 'matrix');

function diagnostic(fn: (...args: never[]) => unknown, args: unknown[]) {
  try {
    Reflect.apply(fn, undefined, args);
  } catch (error) {
    expect(error).toBeInstanceOf(TypeError);
    const typedError = error as TypeError & { data?: unknown };
    return { message: typedError.message, data: typedError.data };
  }
  throw new Error('Expected the matrix constructor to reject these arguments');
}

it.each(['identity', 'ones', 'zeros'] as const)('matches %s shape diagnostics', (name) => {
  for (const args of [
    [null],
    [undefined],
    [{}],
    [null, null],
    [1, null],
    [1, 1, null],
    [[2], null],
  ]) {
    const expected = diagnostic(mathjs[name], args);
    expect(diagnostic(compat[name], args)).toEqual(expected);
    expect(diagnostic(compat.default[name], args)).toEqual(expected);
  }
});

it.each(['identity', 'ones', 'zeros'] as const)('matches %s bigint dimensions', (name) => {
  function normalize(result: unknown): unknown {
    if (Array.isArray(result)) return result.map(normalize);
    if (compat.isBigNumber(result) || mathjs.isBigNumber(result)) {
      return { bigNumber: String(result) };
    }
    const matrix = result as { storage?: () => string; toArray?: () => unknown } | null;
    if (typeof matrix?.storage === 'function' && typeof matrix.toArray === 'function') {
      return { storage: matrix.storage(), data: normalize(matrix.toArray()) };
    }
    return result;
  }

  function run(fn: (...args: never[]) => unknown, args: unknown[]) {
    try {
      return normalize(Reflect.apply(fn, undefined, args));
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      return { name: error.name, message: error.message, data: Reflect.get(error, 'data') };
    }
  }

  const calls = [
    [2n],
    [2, 2n],
    [[2n, 2]],
    [2n, 'dense'],
    [9007199254740992n],
    [-9007199254740992n],
  ];
  for (const args of calls) {
    const expected = run(mathjs[name], args);
    expect(run(compat[name], args)).toEqual(expected);
    expect(run(compat.default[name], args)).toEqual(expected);
  }
  for (const reversed of [false, true]) {
    const inputs = (big: unknown) => (reversed ? [big, 2n] : [2n, big]);
    const expected = run(mathjs[name], inputs(mathjs.bignumber(2)));
    expect(run(compat[name], inputs(compat.bignumber(2)))).toEqual(expected);
  }
});

it.each(['ones', 'zeros'] as const)('matches %s BigNumber dimension reuse', (name) => {
  function observe(api: typeof compat) {
    const configured = api.create(api.all, { matrix: 'Array' });
    const factory = name === 'ones' ? api.createOnes : api.createZeros;
    const dependencies = name === 'ones' ? api.onesDependencies : api.zerosDependencies;
    const selected = api.create(dependencies, { matrix: 'Array' });
    const direct = factory(configured);
    const invoke = (fn: unknown, ...args: unknown[]): unknown =>
      Reflect.apply(fn as (...args: unknown[]) => unknown, undefined, args);
    const routes: ((...args: unknown[]) => unknown)[] = [
      (...args) => invoke(api[name], ...args),
      (...args) => invoke(configured[name], ...args),
      (...args) => invoke(direct, ...args),
      (...args) => invoke(Reflect.get(selected, name), ...args),
      (...args) => {
        const chain = configured.chain(args[0] as never);
        const linked = Reflect.apply(Reflect.get(chain, name), chain, args.slice(1)) as {
          done(): unknown;
        };
        return linked.done();
      },
    ];
    return routes.map((call) => {
      const trace: string[] = [];
      const dimension = (label: string, output: number, fail?: Error) => {
        const scalar = configured.bignumber(output);
        scalar.toNumber = () => {
          trace.push(label);
          if (fail) throw fail;
          return output;
        };
        return scalar;
      };
      const dims = [dimension('first', 2), dimension('second', 1)];
      const first = call(dims) as unknown[][];
      const second = call(dims) as unknown[][];
      const invalid = [-1, dimension('before validation', 2)];
      expect(() => call(invalid)).toThrow(
        `Parameters in function ${name} must be positive integers`
      );
      const rejection = new Error('dimension callback');
      const broken = [dimension('before thrown callback', 2), dimension('throws', 1, rejection)];
      expect(() => call(broken)).toThrow(rejection);
      const frozen = Object.freeze([dimension('before assignment', 2)]);
      expect(() => call(frozen)).toThrow(TypeError);
      const formatted = [dimension('original formatted array', 1)];
      const backing = [dimension('formatted backing array', 2)];
      formatted.valueOf = () => {
        trace.push('formatted valueOf');
        return backing;
      };
      const formattedResult = call(formatted, 'dense') as { toArray(): unknown[] };

      return {
        dimensions: dims,
        first: first.map((row) => row.map((value) => [typeof value, String(value)])),
        second,
        trace,
        invalid,
        partial: [broken[0], typeof broken[1]],
        formatted: [typeof formatted[0], backing[0], formattedResult.toArray().map(String)],
      };
    });
  }
  expect(observe(compat)).toEqual(observe(oracleRuntime));
});

it.each(['ones', 'zeros'] as const)('matches %s Matrix dimension conversion order', (name) => {
  function observe(api: typeof compat) {
    return [undefined, 'dense'].map((format) => {
      const configured = api.create(api.all);
      const dimension = configured.bignumber(2);
      const size = configured.matrix([dimension]);
      const backing = size.valueOf();
      const trace: string[] = [];
      const valueOf = size.valueOf;
      const storage = size.storage;
      size.valueOf = () => {
        trace.push('valueOf');
        return valueOf.call(size);
      };
      size.storage = () => {
        trace.push('storage');
        return storage.call(size);
      };
      const fn = configured[name] as (...args: unknown[]) => { toArray(): unknown[] };
      const first = (format ? fn(size, format) : fn(size)).toArray();
      const second = (format ? fn(size, format) : fn(size)).toArray();
      return {
        backing,
        first: first.map((value) => [typeof value, String(value)]),
        second,
        trace,
      };
    });
  }
  expect(observe(compat)).toEqual(observe(oracleRuntime));
});
