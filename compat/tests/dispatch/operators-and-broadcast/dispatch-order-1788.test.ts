import { members } from '../../parity/runtime.js';
import { describe, it, expect } from 'vitest';
import { create as createOracle, all as oracleAll } from 'mathjs';
import { create, all } from '../../../src/index.js';
import { createCompatKernel } from '../../../src/dispatch/kernel.js';
import {
  compatSignatureOrder,
  type DispatchRegistry,
} from '../../../src/dispatch/dispatch-order.js';
import { outcome, type SweepLib } from '../../parity/oracle-harness/sweep-1788.js';

/**
 * #1788: the conversions of `quantileSeq` follow typed-function 4.2.1, the version of
 * mathjs 15.3.0. Its comparator is not transitive, so which of two conversions of one
 * argument wins (`'a'` to a number or to a BigNumber) depends on the input order and on
 * the sort of the engine. The oracle is the real mathjs function on the same engine.
 */

interface OracleTypeRecord {
  name: string;
  conversionsTo: { from: string; index: number }[];
}
interface OracleParam {
  types: { name: string; conversion: { index: number } | null }[];
}
interface OracleTyped {
  _findType(name: string): OracleTypeRecord;
}
type Lib = SweepLib & Record<string, (...args: unknown[]) => unknown>;

/** `conversion index -> "from>to"` of every type of a registry. */
function conversionNames(
  registry: { _findType(name: string): OracleTypeRecord },
  typeNames: readonly string[]
): Map<number, string> {
  const names = new Map<number, string>();
  for (const to of typeNames) {
    for (const c of registry._findType(to).conversionsTo) names.set(c.index, `${c.from}>${to}`);
  }
  return names;
}

const TYPES = ['number', 'BigNumber', 'Array', 'Matrix', 'boolean'] as const;

const QUANTILE_SEQ_SIGNATURES = [
  'Array | Matrix, number | BigNumber',
  'Array | Matrix, number | BigNumber, number',
  'Array | Matrix, number | BigNumber, boolean',
  'Array | Matrix, number | BigNumber, boolean, number',
  'Array | Matrix, Array | Matrix',
  'Array | Matrix, Array | Matrix, number',
  'Array | Matrix, Array | Matrix, boolean',
  'Array | Matrix, Array | Matrix, boolean, number',
];

describe('#1788 the typed-function 4.2.1 dispatch order of quantileSeq', () => {
  it('is the order of the mathjs function on this engine', () => {
    const oracle = members(createOracle(oracleAll), 'typed') as {
      typed: OracleTyped;
      quantileSeq: { _typedFunctionData: { signatures: { params: OracleParam[] }[] } };
    };
    const math = create(all) as Record<string, unknown>;
    const typed = createCompatKernel({
      config: (math.config as () => never)(),
      BigNumber: math.BigNumber,
      Complex: math.Complex,
      Fraction: math.Fraction,
      DenseMatrix: math.DenseMatrix,
      SparseMatrix: math.SparseMatrix,
      Unit: math.Unit,
    })('typed') as DispatchRegistry & { _findType(name: string): OracleTypeRecord };

    const oracleNames = conversionNames(oracle.typed, TYPES);
    const ownNames = conversionNames(typed, TYPES);
    const show = (params: OracleParam[], names: Map<number, string>): string =>
      params
        .map((p) =>
          p.types
            .map((t) => (t.conversion ? (names.get(t.conversion.index) ?? '?') : t.name))
            .join('|')
        )
        .join(', ');

    const expected = oracle.quantileSeq._typedFunctionData.signatures.map((s) =>
      show(s.params, oracleNames)
    );
    const actual = compatSignatureOrder(typed, QUANTILE_SEQ_SIGNATURES).map((s) =>
      show(s.params as OracleParam[], ownNames)
    );
    expect(actual.length).toBeGreaterThan(100);
    expect(actual).toEqual(expected);
  });

  it('converts each argument as mathjs does', () => {
    const probs = (L: Lib): unknown[] => [
      '0.5',
      'a',
      true,
      false,
      null,
      1n,
      L.fraction(1, 2),
      L.bignumber(0.5),
      L.complex(0.5, 0),
      2,
      '2',
      L.unit('1 cm'),
    ];
    const data = (L: Lib): unknown[] => [
      [
        [1, 2],
        [3, 4],
      ],
      L.matrix([
        [1, 2],
        [3, 4],
      ]),
      [1, 2, 3],
      L.matrix([1, 2, 3]),
    ];
    const extras: unknown[][] = [
      [],
      [0],
      [1],
      [true],
      [false],
      [true, 0],
      [false, 1],
      ['1'],
      [true, '0'],
      [1n],
      [true, 1n],
    ];
    let compared = 0;
    const mismatches: string[] = [];
    for (const config of [{}, { number: 'BigNumber' as const }]) {
      const oracle = members(
        createOracle(oracleAll, config),
        'typeOf',
        'bignumber',
        'fraction',
        'complex',
        'unit',
        'matrix'
      ) as SweepLib;
      const compat = members(
        create(all, config),
        'typeOf',
        'bignumber',
        'fraction',
        'complex',
        'unit',
        'matrix'
      ) as SweepLib;
      for (let p = 0; p < 12; p++) {
        for (let d = 0; d < 4; d++) {
          for (const extra of extras) {
            for (const wrap of [false, true]) {
              const run = (L0: SweepLib): unknown => {
                const L = L0 as Lib;
                const prob = probs(L)[p];
                return L.quantileSeq(data(L)[d], wrap ? [prob] : prob, ...extra);
              };
              compared++;
              const expected = outcome(oracle, run);
              const actual = outcome(compat, run);
              if (actual !== expected) {
                mismatches.push(`${JSON.stringify(config)} #${p}/${d}/${String(extra)}/${wrap}`);
              }
            }
          }
        }
      }
    }
    expect(compared).toBe(2112);
    expect(mismatches).toEqual([]);
  });
});
