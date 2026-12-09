import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';
import { describeValue, type SweepLib } from './arithmetic-bitwise-sweep.js';
import baseline from '../../docs/baseline/mathjs-15.3.0-baseline-2026-12-08.json' with { type: 'json' };
import classification from './unwitnessed-signature-classification-1855.json' with { type: 'json' };
import { oracleSignature } from './oracle-signature.js';

/**
 * WP1 classification of the 215 signature keys with no pool witness.
 *
 * (a) `noMochaCoverage` — the mathjs 15.3.0 unit file for that function never
 * calls this operand shape. These are the only keys that can block drop-in,
 * and each one has a witness below.
 *   File check against tag v15.3.0 (`0f5c9095`):
 *   - `mapSlices.test.js` calls number dimensions only, never BigNumber.
 *   - `nthRoot.test.js` throws on `nthRoot(complex, number)` and never calls
 *     unary `nthRoot(Complex)`.
 * (b) `mochaAlreadyGreen` — expression Node/Map forms, `chain`, `set*`,
 * `add`/`multiply`/`subtract`/`help` `(any,any)`, and the collection, signal,
 * and stat keys whose unit files already pass, plus the shapes the file check
 * found (including throws): `leafCount(Node)`, `nthRoot(Complex,number)`,
 * `qr(SparseMatrix)`, `range(boolean)`, `range(number)`, `lgamma(BigNumber)`,
 * `partitionSelect` with a comparator or `'asc'`/`'desc'`, `parser()`,
 * `flatten(SparseMatrix)`, and `mapSlices` with a number dimension.
 * (c) `nonDeterministic` — `random`, `randomInt`, and `pickRandom`. Drop-in
 * is not blocked on filling `random()`.
 */

const unwitnessed = baseline.unwitnessedSignatures;

it('partitions the 215 unwitnessed signature keys into the three WP1 lists', () => {
  const buckets = [
    classification.noMochaCoverage,
    classification.mochaAlreadyGreen,
    classification.nonDeterministic,
  ];
  const flat = buckets.flat();
  expect(unwitnessed).toHaveLength(215);
  expect(flat).toHaveLength(215);
  expect([...flat].sort()).toEqual([...unwitnessed].sort());
  expect(new Set(flat).size).toBe(215);
  expect(classification.counts).toEqual({
    noMochaCoverage: classification.noMochaCoverage.length,
    mochaAlreadyGreen: classification.mochaAlreadyGreen.length,
    nonDeterministic: classification.nonDeterministic.length,
  });
  expect(classification.counts.noMochaCoverage).toBe(3);
  expect(classification.counts.mochaAlreadyGreen).toBe(174);
  expect(classification.counts.nonDeterministic).toBe(38);
  for (const key of classification.nonDeterministic) {
    expect(
      key.startsWith('random(') || key.startsWith('randomInt(') || key.startsWith('pickRandom(')
    ).toBe(true);
  }
});

type Outcome =
  | { ok: true; value: string; signature: string | undefined }
  | { ok: false; name: string; message: string; signature: string | undefined };

function call(
  surface: typeof mathjs | typeof compat | typeof compat.default,
  name: string,
  args: unknown[]
): Outcome {
  const fn: unknown = Reflect.get(surface, name);
  if (typeof fn !== 'function') throw new Error(`Missing function ${name}`);
  const signature = surface === mathjs ? oracleSignature(fn, args) : undefined;
  try {
    return {
      ok: true,
      value: describeValue(surface as unknown as SweepLib, Reflect.apply(fn, surface, args)),
      signature,
    };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { ok: false, name: error.name, message: error.message, signature };
  }
}

it('witnesses the three signature keys whose mocha files never call that form', () => {
  const surfaces = [mathjs, compat, compat.default] as const;
  const cases: Array<{
    key: string;
    name: string;
    args: (lib: SweepLib) => unknown[];
  }> = [
    {
      key: 'Array,BigNumber,function',
      name: 'mapSlices',
      args: (lib) => [
        [
          [1, 2],
          [3, 4],
        ],
        lib.bignumber(1),
        (row: readonly number[]) => row[0] + row[1],
      ],
    },
    {
      key: 'Matrix,BigNumber,function',
      name: 'mapSlices',
      args: (lib) => [
        lib.matrix([
          [1, 2],
          [3, 4],
        ]),
        lib.bignumber(0),
        (column: unknown) => column,
      ],
    },
    {
      key: 'Complex',
      name: 'nthRoot',
      args: (lib) => [lib.complex(1, 1)],
    },
  ];
  expect(cases.map((entry) => `${entry.name}(${entry.key})`).sort()).toEqual(
    [...classification.noMochaCoverage].sort()
  );
  for (const entry of cases) {
    const outcomes = surfaces.map((surface) =>
      call(surface, entry.name, entry.args(surface as unknown as SweepLib))
    );
    const reference = outcomes[0];
    expect(reference.signature, `${entry.name}(${entry.key})`).toBe(entry.key);
    expect(outcomes[1], `${entry.name}(${entry.key})`).toEqual({
      ...reference,
      signature: undefined,
    });
    expect(outcomes[2], `${entry.name}(${entry.key})`).toEqual({
      ...reference,
      signature: undefined,
    });
  }
});
