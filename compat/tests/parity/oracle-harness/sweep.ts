import * as mathjsNamed from 'mathjs';
import * as compatNamed from '@danielsimonjr/mathts-compat';
import { create as createCompat, all as compatAll } from '@danielsimonjr/mathts-compat';
import { SWEEP_FUNCTIONS } from './arithmetic-bitwise-sweep.js';
import { pair, show, type HarnessInstance } from './oracle.js';
import { withFixedRandom } from './sweep-1788.js';

export type Lib = HarnessInstance;
export type Outcome = { value: string } | { error: string; arity?: boolean };

const ARITY_ERROR = /Too (few|many) arguments/;

export function outcome(L: Lib, run: () => unknown, onError?: (error: unknown) => void): Outcome {
  try {
    const v = run();
    if (typeof v === 'function') return { value: 'function ' + (v as { name?: string }).name };
    const formatted = show(L as never, v);
    return { value: formatted.length > 300 ? formatted.slice(0, 300) : formatted };
  } catch (e) {
    onError?.(e);
    const err = e as Error;
    return { error: err.name, arity: ARITY_ERROR.test(err.message) };
  }
}

const squarePoolMatrix = [
  [1, 2],
  [3, 4],
];

// Pool of 33 argument values mixing the mathjs types (tracker #1590 method).
const POOL: unknown[] = [
  0,
  1,
  2,
  3,
  -3,
  0.5,
  2.5,
  -0.5,
  1e-7,
  1e6,
  100,
  1 / 3,
  NaN,
  Infinity,
  -Infinity,
  true,
  false,
  '2',
  'abc',
  2n,
  -3n,
  [1, 2],
  [0, 0],
  squarePoolMatrix,
  [],
  '5 cm',
];

export function buildPool(L: Lib): unknown[] {
  return [
    ...POOL,
    (L.complex as (re: number, im: number) => unknown)(1, 2),
    (L.bignumber as (v: unknown) => unknown)(2),
    (L.bignumber as (v: unknown) => unknown)(0.5),
    (L.fraction as (n: number, d: number) => unknown)(1, 3),
    (L.unit as (v: string) => unknown)('5 cm'),
    (L.unit as (v: string) => unknown)('2 inch'),
    (L.matrix as (v: unknown) => unknown)([1, 2]),
    (L.sparse as (v: unknown) => unknown)([[0, 1]]),
  ];
}

// Class constructors: the value harness compares function calls; constructor probes
// (mathjs throws SyntaxError, compat TypeError, on a new-less call) are a separate surface.
const CLASS_NAMES = new Set([
  'BigNumber',
  'Complex',
  'Fraction',
  'Matrix',
  'DenseMatrix',
  'SparseMatrix',
  'ImmutableDenseMatrix',
  'FibonacciHeap',
  'Spa',
  'Chain',
  'ResultSet',
  'Help',
  'Parser',
  'Unit',
  'Range',
  'Index',
  'Node',
  'AccessorNode',
  'ArrayNode',
  'AssignmentNode',
  'BlockNode',
  'ConditionalNode',
  'ConstantNode',
  'FunctionAssignmentNode',
  'FunctionNode',
  'IndexNode',
  'ObjectNode',
  'OperatorNode',
  'ParenthesisNode',
  'RangeNode',
  'RelationalNode',
  'SymbolNode',
  'ArgumentsError',
  'DimensionError',
  'IndexError',
]);

// Functions that allocate an output whose size follows a numeric argument: calling them
// with a huge pool value would exhaust the heap for no parity information.
const ALLOCATING = new Set([
  'ones',
  'zeros',
  'matrix',
  'sparse',
  'identity',
  'resize',
  'reshape',
  'repmat',
  'range',
  'diag',
  'eye',
  'fft',
  'ifft',
  'combine',
  'composition',
  'stirlingS2',
  'bellNumbers',
  'eigs',
  'schur',
  'lu',
  'qr',
  'lup',
  'sla',
  'slu',
  'lusolve',
  'lsolve',
  'usolve',
  'lsolveAll',
  'usolveAll',
  'inv',
  'expm',
  'sqrtm',
  'kron',
  'cross',
  'det',
]);

// Functions whose call mutates shared state, prints, or is not a plain value function.
const SKIP_FUNCTIONS = new Set([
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
  'expression',
  'mathWithTransform',
  'help',
  'doc',
  'docs',
  'chain',
  'parser',
  'evaluate',
  'compile',
  'parse',
  'random',
  'randomInt',
  'pickRandom',
]);

/**
 * G07 factory logical fns on compat reject mathjs-typed pool values; compare with compat types.
 * The arithmetic and bitwise functions are built from the mathjs factories too (#1787), with
 * the classes of the compat instance, so each library gets the pool of its own classes: a
 * mathjs Complex or Matrix is no operand that mathjs code passes to another library.
 */
const FACTORY_TYPED_POOL_OPS = new Set([
  'compare',
  'equal',
  'complex',
  'nullish',
  'boolean',
  'not',
  'range',
  'and',
  'or',
  'diff',
  'diag',
  'row',
  'column',
  'partitionSelect',
  'xor',
  'nthRoots',
  'acos',
  'acosh',
  'acot',
  'asin',
  'asinh',
  'atan',
  'atanh',
  'cos',
  'cosh',
  'cot',
  'coth',
  'csc',
  'csch',
  'sec',
  'sech',
  'sin',
  'sinh',
  'tan',
  'tanh',
  'gamma',
  'atan2',
  'index',
  'polynomialRoot',
  'bigint',
  'number',
  'bignumber',
  'bin',
  'hex',
  'concat',
  'oct',
  'combinations',
  'composition',
  'permutations',
  'multinomial',
  'stirlingS2',
  'isBounded',
  'isInteger',
  'isNaN',
  'isNumeric',
  'isPrime',
  'isZero',
  'apply',
  'arg',
  'bellNumbers',
  'conj',
  'count',
  'erf',
  'factorial',
  'flatten',
  'fraction',
  'getMatrixDataType',
  'im',
  'lgamma',
  'mapSlices',
  're',
  'unit',
  'zeta',
  'acoth',
  'acsc',
  'acsch',
  'asec',
  'asech',
  'catalan',
  'isNegative',
  'isPositive',
  ...SWEEP_FUNCTIONS,
]);

export function sweepPool(options?: {
  only?: string[];
  named?: 'instance' | 'mathjs';
  onCompatError?: (name: string, error: unknown) => void;
  onReferenceError?: (name: string, error: unknown) => void;
}): {
  labels: Set<string>;
  arities: Map<string, Set<number>>;
} {
  const labels = new Set<string>();
  const arities = new Map<string, Set<number>>();
  // Named exports are checked with values constructed by the corresponding surface.
  const namedReference = options?.named === 'mathjs' ? mathjsNamed : compatNamed.default;
  const { mathjs: reference, compat } = options?.named
    ? { mathjs: namedReference as unknown as Lib, compat: compatNamed as unknown as Lib }
    : pair({});
  // MathJS also exports factories that take dependency objects. The direct operand
  // sweep covers names that MathJS installs as functions on a complete instance.
  const mathjsInstance =
    options?.named === 'mathjs' ? mathjsNamed.create(mathjsNamed.all) : undefined;
  const oraclePool = buildPool(reference);
  const compatPool = buildPool(compat);
  const compatRecord = compat as unknown as Record<string, unknown>;
  const oracleRecord = reference as unknown as Record<string, unknown>;
  const names = Object.keys(compatRecord).filter(
    (k) =>
      typeof compatRecord[k] === 'function' &&
      !SKIP_FUNCTIONS.has(k) &&
      !CLASS_NAMES.has(k) &&
      (mathjsInstance === undefined || Object.hasOwn(mathjsInstance, k)) &&
      (!options?.only || options.only.includes(k))
  );
  for (const name of names) {
    const fnO = oracleRecord[name] as (...args: unknown[]) => unknown;
    const fnC = compatRecord[name] as (...args: unknown[]) => unknown;
    if (typeof fnO !== 'function' || typeof fnC !== 'function') continue;
    const declared = fnO.length ?? 0;
    const widths = new Set<number>([Math.max(declared, 1)]);
    // Extra unary width only for a targeted `only` sweep (G18 F2: zeta.length is 2
    // but mathjs still accepts one argument). The full-surface pool stays on the
    // declared arity so Test stays inside the 20-minute job wall.
    if (declared > 1 && options?.only) widths.add(1);
    const seen = new Set<number>();
    arities.set(name, seen);
    const useCompatPool = !!options?.named || FACTORY_TYPED_POOL_OPS.has(name);
    const onCompatError = options?.onCompatError;
    const onReferenceError = options?.onReferenceError;
    const observeReferenceError = onReferenceError
      ? (error: unknown) => onReferenceError(name, error)
      : undefined;
    const observeCompatError = onCompatError
      ? (error: unknown) => onCompatError(name, error)
      : undefined;
    for (let a = 0; a < oraclePool.length; a++) {
      const tryCall = (poolArgs: unknown[], compatArgs: unknown[]): void => {
        if (
          ALLOCATING.has(name) &&
          poolArgs.some((x) => typeof x === 'number' && Math.abs(x) > 1000)
        ) {
          return;
        }
        seen.add(poolArgs.length);
        // At precision 0.5 inverse iteration starts from a random vector. Replay its
        // starting point on each side so the full result, including vector scale, is comparable.
        const measure = (lib: Lib, run: () => unknown, onError?: (error: unknown) => void) =>
          name === 'eigs' && poolArgs[0] === squarePoolMatrix && poolArgs[1] === 0.5
            ? outcome(lib, () => withFixedRandom(run), onError)
            : outcome(lib, run, onError);
        const o = measure(reference, () => fnO.apply(reference, poolArgs), observeReferenceError);
        const c = measure(compat, () => fnC.apply(compat, compatArgs), observeCompatError);
        if (JSON.stringify(o) !== JSON.stringify(c)) {
          // Group mismatched oracle arity rejections by function and argument count (#1587).
          if ('error' in o && o.arity) {
            labels.add(`${name}: mathjs rejects ${poolArgs.length} argument(s) on the pool`);
            return;
          }
          labels.add(`${name}: (${poolArgs.map((x) => show(reference, x)).join(', ')})`);
        }
      };
      for (const width of widths) {
        if (width <= 1) {
          const compatArgs = useCompatPool ? [compatPool[a]] : [oraclePool[a]];
          tryCall([oraclePool[a]], compatArgs);
          continue;
        }
        const maxWidth = Math.min(8, oraclePool.length);
        for (let b = 0; b < maxWidth; b++) {
          const compatArgs = useCompatPool
            ? [compatPool[a], compatPool[b]]
            : [oraclePool[a], oraclePool[b]];
          tryCall([oraclePool[a], oraclePool[b]], compatArgs);
        }
      }
    }
  }
  return { labels, arities };
}

const RANDOM_DOC_FUNCTIONS = new Set(['pickRandom', 'random', 'randomInt']);

export const DOC_CONFIGS: Record<string, unknown>[] = [
  {},
  { number: 'BigNumber' },
  { matrix: 'Array' },
];

export async function docsExamples(): Promise<{
  total: number;
  perName: Map<string, string[]>;
}> {
  // The oracle's embedded docs live inside the mathjs package; a relative import reaches
  // them without a subpath export.
  const mod =
    (await import('../../../../node_modules/mathjs/lib/esm/expression/embeddedDocs/embeddedDocs.js')) as {
      embeddedDocs: Record<string, { examples?: string[] }>;
    };
  const perName = new Map<string, string[]>();
  let total = 0;
  for (const [name, doc] of Object.entries(mod.embeddedDocs)) {
    const examples = doc.examples ?? [];
    if (examples.length) {
      perName.set(name, examples);
      total += examples.length;
    }
  }
  return { total, perName };
}

export function sweepDocs(
  perName: Map<string, string[]>,
  configs = DOC_CONFIGS
): {
  labels: Set<string>;
  total: number;
} {
  const labels = new Set<string>();
  let total = 0;
  for (const config of configs) {
    const configTag = JSON.stringify(config);
    for (const [fnName, examples] of perName) {
      // Stateful doc examples (e.g. `config({number: "Fraction"})`) mutate the instance.
      if (SKIP_FUNCTIONS.has(fnName) && !RANDOM_DOC_FUNCTIONS.has(fnName)) continue;
      for (const example of examples) {
        total++;
        const evaluationConfig = RANDOM_DOC_FUNCTIONS.has(fnName)
          ? { ...config, randomSeed: 'compat-docs-oracle' }
          : config;
        const { mathjs, compat } = pair(evaluationConfig);
        const o = outcome(mathjs, () => mathjs.evaluate(example));
        const c = outcome(compat, () => compat.evaluate(example));
        if (JSON.stringify(o) !== JSON.stringify(c)) {
          labels.add(`${configTag} ${example}`);
        }
      }
    }
  }
  return { labels, total };
}

export function compatFunctionNames(): string[] {
  const compat = createCompat(compatAll, {}) as unknown as Record<string, unknown>;
  return Object.keys(compat).filter((k) => typeof compat[k] === 'function');
}
