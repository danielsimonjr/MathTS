type MustBeFalse<T extends false> = T;
import { runtimeRecord } from '../../helpers/runtime-surface.js';
import { describe, expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as mathFunctions from '@danielsimonjr/mathts-functions';
import { all, create, type MathInstance } from '../../../src/index.js';
import { COMPAT_INTERNAL_NAMES } from '../../../src/instance/internal-names.generated.js';
import { compatNames } from '../../../src/parity/parity-names.generated.js';

const INTERNAL = new Set<string>(COMPAT_INTERNAL_NAMES);

/** The ALL_CAPS internal names that the functions namespace exports today. */
const INTERNAL_CONSTANTS = [
  'ARRAY_WORKER_THRESHOLD',
  'BUILTIN_UNIT_SYSTEMS',
  'CAS_BATCH_THRESHOLD',
  'CATALAN',
  'CENTRALITY_WORKER_THRESHOLD',
  'CURRENCY_DIMENSION',
  'CURRENCY_META',
  'D',
  'DEFAULT_BINARY_OPERATORS',
  'DEFAULT_MUTATION_WEIGHTS',
  'DEFAULT_UNARY_OPERATORS',
  'DIST_WORKER_THRESHOLD',
  'DWS',
  'EVALUATE_SCOPE_OMIT',
  'GAUSS_WORKER_THRESHOLD',
  'GL4_A',
  'GL4_B',
  'GL4_C',
  'GPU_ELEMENTWISE_OPS',
  'GPU_MIN_ELEMENTS',
  'GPU_REDUCE_OPS',
  'MASS_PROPERTY_SHAPES',
  'MT19937',
  'MUTATE_CONSTANT_NEGATE_PROBABILITY',
  'PCG64',
  'PCG64DXSM',
  'SFC64',
  'SHAPE_FEATURE_COLUMNS',
  'WASM_INTERP_THRESHOLD',
];

/** Internal names that the expression scope of the functions package resolves. */
const resolvesInFunctionsEvaluate = (key: string): boolean => {
  try {
    (mathFunctions.evaluate as (expr: string) => unknown)(key);
    return true;
  } catch {
    return false;
  }
};

const forInNames = (math: Record<string, unknown>): string[] => {
  const out: string[] = [];
  for (const key in math) out.push(key);
  return out;
};

describe('compat instance hides the internal names of the functions namespace (#1216)', () => {
  it('the generated list holds the internal constants (factory_* moved to ./internal/factories)', () => {
    expect(COMPAT_INTERNAL_NAMES).toEqual(INTERNAL_CONSTANTS);
    const exported = new Set(Object.keys(mathFunctions));
    expect(exported.has('factory_compatBridge')).toBe(false);
    for (const key of COMPAT_INTERNAL_NAMES) expect(exported.has(key)).toBe(true);
  });

  it('no internal name is reachable through in, for...in, own names, keys or spread', () => {
    const math = runtimeRecord(create(all));
    const forIn = forInNames(math);
    for (const key of COMPAT_INTERNAL_NAMES) {
      expect(key in math).toBe(false);
      expect(forIn).not.toContain(key);
      expect(Object.keys({ ...math })).not.toContain(key);
      expect(Object.getOwnPropertyNames(math)).not.toContain(key);
      expect(math[key]).toBeUndefined();
    }
  });

  it('keeps EARTH_RADIUS_KM, the default radius of haversine', () => {
    const math = runtimeRecord(create(all));
    expect(math.EARTH_RADIUS_KM).toBe(mathFunctions.EARTH_RADIUS_KM);
    expect(forInNames(math)).toContain('EARTH_RADIUS_KM');
  });

  it('an internal name stays assignable as a plain own property', () => {
    const math = runtimeRecord(create(all));
    math.GPU_MIN_ELEMENTS = 1;
    expect(math.GPU_MIN_ELEMENTS).toBe(1);
  });

  it('keeps the mathjs constants in capitals', () => {
    const math = runtimeRecord(create(all));
    for (const key of ['LN2', 'LN10', 'LOG2E', 'LOG10E', 'SQRT2', 'SQRT1_2']) {
      expect(typeof math[key]).toBe('number');
    }
  });

  it('keeps every other name of the functions namespace and the parity names', () => {
    const math = runtimeRecord(create(all));
    for (const key of Object.keys(mathFunctions)) {
      if (!INTERNAL.has(key) && key !== 'default') expect(key in math).toBe(true);
    }
    const missing = [...compatNames].filter((k) => !(k in math));
    expect(missing).toEqual([]);
  });

  it('keeps only mathjs parity names on the instance itself', () => {
    const math = runtimeRecord(create(all));
    expect(Object.keys(math).sort()).toEqual([...compatNames].sort());
  });
});

// #1853: mathjs 15.3.0 `create` imports only factories. A namespace that holds a plain
// value or function (#1250 kept such names) throws there, and compat throws the same.
describe('create of user values and functions throws as in mathjs (#1250, #1853)', () => {
  const mine = (): number => 1;
  const inputs: Record<string, (bundle: Record<string, unknown>) => Record<string, unknown>> = {
    'user names with the internal shape': () => ({ MY_CONST: 5, R: 8.31, factory_mine: mine }),
    'a user name added to all': (bundle) => ({ ...bundle, X1: 7 }),
    'a parser that the caller supplies': (bundle) => ({ ...bundle, parser: mine }),
    'a user value under an internal name': (bundle) => ({ ...bundle, GL4_A: 99 }),
    'an internal name alone': () => ({ GL4_A: 99 }),
  };
  const thrown = (run: () => unknown): string => {
    try {
      run();
      return 'no error';
    } catch (error) {
      return `${(error as Error).constructor.name}: ${(error as Error).message}`;
    }
  };
  for (const [label, input] of Object.entries(inputs)) {
    it(label, () => {
      const expected = thrown(() => oracle.create(input(oracle.all) as never));
      expect(expected).toBe('TypeError: Factory, Object, or Array expected');
      expect(thrown(() => create(input(all) as never))).toBe(expected);
    });
  }
});

describe('the expression scope of a compat instance hides the internal names (#1216)', () => {
  const resolving = COMPAT_INTERNAL_NAMES.filter(resolvesInFunctionsEvaluate);

  it('the functions package evaluate still resolves them', () => {
    expect(resolving.length).toBeGreaterThan(0);
  });

  it('math.evaluate and math.compile do not resolve an internal name', () => {
    const math = create(all);
    for (const key of resolving) {
      expect(() => math.evaluate(key)).toThrow();
      expect(() => math.compile(key).evaluate()).toThrow();
    }
  });

  it('math.import can define a name of the list', () => {
    const math = create(all);
    math.import({ GL4_A: 5 });
    expect(math.evaluate('GL4_A')).toBe(5);
  });

  it('math.parser() evaluates in the scope of its instance', () => {
    const math = create(all);
    const parser = math.parser();
    for (const key of resolving) expect(() => parser.evaluate(key)).toThrow();
    expect(() => math.parserWithOptions({ unsafe: true }).evaluate('GL4_A')).toThrow();
    parser.set('x', 3);
    expect(parser.evaluate('x^2 + LN2')).toBe(9 + Math.LN2);
    math.import({ triple1216: (value: number) => 3 * value });
    expect(parser.evaluate('triple1216(x)')).toBe(9);
    expect(math.parser().evaluate('triple1216(2)')).toBe(6);
  });

  it('keeps the mathjs constants and functions', () => {
    const math = create(all);
    expect(math.evaluate('LN2')).toBe(Math.LN2);
    expect(math.evaluate('sin(0)')).toBe(0);
  });
});

describe('the MathInstance type omits the internal names (#1216)', () => {
  it('rejects internal names and keeps EARTH_RADIUS_KM', () => {
    const math = create(all);
    const gl4Internal: GL4_AIsInternal = false;
    type GL4_AIsInternal = MustBeFalse<'GL4_A' extends keyof typeof math ? true : false>;
    const factoryAbsInternal: factory_absIsInternal = false;
    type factory_absIsInternal = MustBeFalse<
      'factory_abs' extends keyof typeof math ? true : false
    >;
    const radius: number = math.EARTH_RADIUS_KM;
    const ln2 = math.LN2;
    type Hidden = Extract<keyof MathInstance, (typeof COMPAT_INTERNAL_NAMES)[number]>;
    const none: [Hidden] extends [never] ? true : false = true;
    expect([radius, ln2, none, gl4Internal, factoryAbsInternal]).toEqual([
      mathFunctions.EARTH_RADIUS_KM,
      Math.LN2,
      true,
      false,
      false,
    ]);
  });
});
