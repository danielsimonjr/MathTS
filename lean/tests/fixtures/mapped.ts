// Type review only. No Lean function bodies or proofs.
// Repository: https://github.com/danielsimonjr/MathTS
// Commit: working tree
// License: MIT
// Extraction axioms: none

import { Fraction } from '@danielsimonjr/mathts-core';
type Guard = (value: unknown, budget: { left: number }) => boolean;
function accept(g: Guard, x: unknown) {
  return g(x, { left: 4096 });
}
const missing = Symbol();
function field(x: object, k: string | number): unknown {
  const d = Object.getOwnPropertyDescriptor(x, k);
  return d && 'value' in d ? d.value : missing;
}
function tuple(gs: Guard[]): Guard {
  return (x, b) =>
    Array.isArray(x) &&
    x.length === gs.length &&
    gs.every((g, i) => --b.left >= 0 && g(field(x, i), b));
}
function sequence(g: Guard): Guard {
  return (x, b) => {
    if (!Array.isArray(x) || x.length > b.left) return false;
    for (let i = 0; i < x.length; i++) if (--b.left < 0 || !g(field(x, i), b)) return false;
    return true;
  };
}
function record(fields: Record<string, Guard>): Guard {
  return (x, b) =>
    typeof x === 'object' &&
    x !== null &&
    !Array.isArray(x) &&
    Object.keys(fields).every((k) => --b.left >= 0 && fields[k](field(x, k), b));
}
function variant(tag: string, args: Guard[]): Guard {
  return record({ tag: (x) => x === tag, args: tuple(args) });
}
function either(gs: Guard[]): Guard {
  return (x, b) => gs.some((g) => g(x, b));
}
function interval(lo: bigint, hi: bigint): Guard {
  return (x) => typeof x === 'bigint' && lo <= x && x < hi;
}
const nat: Guard = (x) => typeof x === 'bigint' && x >= 0n;
const integer: Guard = (x) => typeof x === 'bigint';
const bool: Guard = (x) => typeof x === 'boolean';
const rat: Guard = (x) =>
  x instanceof Fraction &&
  typeof field(x, 'numerator') === 'bigint' &&
  typeof field(x, 'denominator') === 'bigint' &&
  x.denominator > 0n;
const text: Guard = (x) =>
  typeof x === 'string' && x.length <= 65536 && !/[\uD800-\uDFFF]/u.test(x);
const char: Guard = (x, b) =>
  typeof x === 'string' && x.length <= 2 && text(x, b) && [...x].length === 1;

// Lean name: TypeFixture.Packet
export interface Data0 {
  readonly count: bigint;
  readonly delta: bigint;
  readonly scale: Fraction;
  readonly name: string;
  readonly symbol: string;
  readonly active: boolean;
}
const gData0: Guard = record({
  count: nat,
  delta: integer,
  scale: rat,
  name: text,
  symbol: char,
  active: bool,
});
export function isData0(x: unknown): x is Data0 {
  return accept(gData0, x);
}
// Lean name: TypeFixture.Event
export type Data1 =
  | { readonly tag: 'empty'; readonly args: readonly [] }
  | { readonly tag: 'packet'; readonly args: readonly [Data0] }
  | { readonly tag: 'update'; readonly args: readonly [bigint, bigint] };
const gData1: Guard = either([
  variant('empty', []),
  variant('packet', [gData0]),
  variant('update', [interval(0n, 17n), interval(0n, 512n)]),
]);
export function isData1(x: unknown): x is Data1 {
  return accept(gData1, x);
}
// Lean name: TypeFixture.envelope (signature only)
export type Result0 =
  readonly [] | readonly [ReadonlyArray<ReadonlyArray<readonly [Data1, bigint]>>];
const gResult0: Guard = either([
  tuple([]),
  tuple([sequence(sequence(tuple([gData1, interval(0n, 18446744073709551616n)])))]),
]);
export function isResult0(x: unknown): x is Result0 {
  return accept(gResult0, x);
}
// Lean name: TypeFixture.words (signature only)
export type Result1 = readonly [bigint, readonly [bigint, readonly [bigint, bigint]]];
const gResult1: Guard = tuple([
  interval(0n, 256n),
  tuple([
    interval(0n, 65536n),
    tuple([interval(0n, 4294967296n), interval(0n, 18446744073709551616n)]),
  ]),
]);
export function isResult1(x: unknown): x is Result1 {
  return accept(gResult1, x);
}
// Lean name: TypeFixture.signed (signature only)
export type Result2 = readonly [bigint, readonly [bigint, readonly [bigint, bigint]]];
const gResult2: Guard = tuple([
  interval(-128n, 128n),
  tuple([
    interval(-32768n, 32768n),
    tuple([
      interval(-2147483648n, 2147483648n),
      interval(-9223372036854775808n, 9223372036854775808n),
    ]),
  ]),
]);
export function isResult2(x: unknown): x is Result2 {
  return accept(gResult2, x);
}
// Lean name: TypeFixture.restricted (signature only)
export type Args3 = readonly [bigint];
const gArgs3: Guard = tuple([interval(0n, 8n)]);
export function isArgs3(x: unknown): x is Args3 {
  return accept(gArgs3, x);
}
export type Result3 = boolean;
const gResult3: Guard = bool;
export function isResult3(x: unknown): x is Result3 {
  return accept(gResult3, x);
}
// Lean name: TypeFixture.impossible (signature only)
export type Args4 = readonly [bigint];
const gArgs4: Guard = tuple([interval(0n, 0n)]);
export function isArgs4(x: unknown): x is Args4 {
  return accept(gArgs4, x);
}
export type Result4 = boolean;
const gResult4: Guard = bool;
export function isResult4(x: unknown): x is Result4 {
  return accept(gResult4, x);
}
// Lean name: TypeFixture.zero (signature only)
export type Result5 = bigint;
const gResult5: Guard = interval(0n, 1n);
export function isResult5(x: unknown): x is Result5 {
  return accept(gResult5, x);
}
// Lean name: TypeFixture.nested (signature only)
export type Result6 = readonly [] | readonly [readonly [] | readonly [boolean]];
const gResult6: Guard = either([tuple([]), tuple([either([tuple([]), tuple([bool])])])]);
export function isResult6(x: unknown): x is Result6 {
  return accept(gResult6, x);
}
