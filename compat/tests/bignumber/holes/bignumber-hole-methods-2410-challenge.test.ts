import { describe, expect, it } from 'vitest';
import { all, create } from 'mathjs';
import compatDefault, { bignumber as namedBignumber } from '../../../dist/index.js';

const mathjs = create(all);

type ProbeValue = number | string;

interface HoleBigNumber {
  d: number[] | null;
  valueOf(): string;
  toFixed(places?: number, mode?: number): string;
  toExponential(places?: number, mode?: number): string;
  toPrecision(digits?: number, mode?: number): string;
  toBinary(sd?: number): string;
  toHex(sd?: number): string;
  sd(includeZeros?: boolean): number;
  precision(includeZeros?: boolean): number;
  clamp(min: number, max: number): HoleBigNumber;
  pow(n: number): HoleBigNumber;
  log(base?: number): HoleBigNumber;
  mod(n: number): HoleBigNumber;
  toNearest(n?: number, mode?: number): HoleBigNumber;
  toDP(places?: number, mode?: number): HoleBigNumber;
  cmp(other: unknown): number;
}

function isHoleBigNumber(value: unknown): value is HoleBigNumber {
  return (
    typeof value === 'object' &&
    value !== null &&
    'd' in value &&
    typeof Reflect.get(value, 'toNumber') === 'function'
  );
}

function makeHoled(factory: (value: ProbeValue) => unknown, value: ProbeValue): HoleBigNumber {
  const instance = factory(value);
  if (!isHoleBigNumber(instance)) {
    throw new Error('Expected BigNumber instance with coefficient array');
  }
  if (Array.isArray(instance.d)) {
    delete instance.d[0];
  }
  return instance;
}

function observe(fn: () => unknown): string {
  try {
    const result = fn();
    if (result === undefined) return 'undefined';
    if (result === null) return 'null';
    if (typeof result === 'number')
      return `number:${Object.is(result, -0) ? '-0' : String(result)}`;
    if (typeof result === 'boolean') return `boolean:${String(result)}`;
    if (typeof result === 'string') return `string:${result}`;
    if (Array.isArray(result)) return `array:[${result.map((item) => String(item)).join(',')}]`;
    if (typeof result === 'object' && 'valueOf' in result && typeof result.valueOf === 'function') {
      return `decimal:${String(result.valueOf())}`;
    }
    return `other:${JSON.stringify(result)}`;
  } catch (error) {
    const name = error instanceof Error ? error.constructor.name : typeof error;
    const message = error instanceof Error ? error.message : String(error);
    return `error:${name}:${message}`;
  }
}

const PROBE_VALUES: readonly ProbeValue[] = [
  2,
  -2,
  '123456789012345678901234',
  -5,
  '1e30',
  '0.123456789012345678901234',
  0,
  -0,
];

interface ChallengeProbe {
  label: string;
  values?: readonly ProbeValue[];
  run: (x: HoleBigNumber, factory: (value: ProbeValue) => unknown) => unknown;
}

const CHALLENGE_PROBES: readonly ChallengeProbe[] = [
  { label: 'F1: pow(0)', run: (x) => x.pow(0) },
  { label: 'F2: log(1)', run: (x) => x.log(1) },
  { label: 'F2: log(-2)', run: (x) => x.log(-2) },
  { label: 'F2: log(0)', run: (x) => x.log(0) },
  { label: 'F2: log(NaN)', run: (x) => x.log(NaN) },
  { label: 'F3: mod(0)', run: (x) => x.mod(0) },
  { label: 'F3: mod(NaN)', run: (x) => x.mod(NaN) },
  { label: 'F4: toNearest(0)', run: (x) => x.toNearest(0) },
  { label: 'F5: toDP(-1)', run: (x) => x.toDP(-1) },
  {
    label: 'F5: toDP(0, 0) fractional',
    values: ['0.123456789012345678901234'],
    run: (x) => x.toDP(0, 0),
  },
  {
    label: 'F5: toDP(2, 0) fractional',
    values: ['0.123456789012345678901234'],
    run: (x) => x.toDP(2, 0),
  },
  { label: 'F6: toFixed(-1)', run: (x) => x.toFixed(-1) },
  {
    label: 'F6: toFixed(0) fractional',
    values: ['0.123456789012345678901234'],
    run: (x) => x.toFixed(0),
  },
  {
    label: 'F6: toFixed(5) fractional',
    values: ['0.123456789012345678901234'],
    run: (x) => x.toFixed(5),
  },
  { label: 'F6: toExponential(-1)', run: (x) => x.toExponential(-1) },
  {
    label: 'F6: toPrecision(0)',
    values: [2, -2, -5, '1e30'],
    run: (x) => {
      const invalidDigits = 0;
      return x.toPrecision(invalidDigits);
    },
  },
  {
    label: 'F7: cmp(holed)',
    run: (x, factory) => x.cmp(makeHoled(factory, 2)),
  },
  { label: 'F8: clamp(-1, 1)', run: (x) => x.clamp(-1, 1) },
  {
    label: 'F8: sd() multi-word',
    values: ['123456789012345678901234', '0.123456789012345678901234'],
    run: (x) => x.sd(),
  },
  {
    label: 'F8: precision() multi-word',
    values: ['123456789012345678901234', '0.123456789012345678901234'],
    run: (x) => x.precision(),
  },
  { label: 'F8: toBinary()', run: (x) => x.toBinary() },
  { label: 'F8: toBinary(4)', run: (x) => x.toBinary(4) },
  { label: 'F8: toHex()', run: (x) => x.toHex() },
];

describe('BigNumber leading-hole method parity challenge (#2410)', () => {
  for (const probe of CHALLENGE_PROBES) {
    it(`matches mathjs 15.3.0 for ${probe.label}`, () => {
      const values = probe.values ?? PROBE_VALUES;
      for (const value of values) {
        const expected = observe(() =>
          probe.run(
            makeHoled((v) => mathjs.bignumber(v), value),
            (v) => mathjs.bignumber(v)
          )
        );
        const actualDefault = observe(() =>
          probe.run(
            makeHoled((v) => compatDefault.bignumber(v), value),
            (v) => compatDefault.bignumber(v)
          )
        );
        const actualNamed = observe(() =>
          probe.run(
            makeHoled((v) => namedBignumber(v), value),
            (v) => namedBignumber(v)
          )
        );
        expect(actualDefault, `default ${probe.label} on ${String(value)}`).toBe(expected);
        expect(actualNamed, `named ${probe.label} on ${String(value)}`).toBe(expected);
      }
    });
  }
});
