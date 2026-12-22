/**
 * Differential & contract tests for GitHub issue #1707 (TENSOR-1: Tensor dtypes).
 *
 * Oracle fixture: `tensor/tests/dtype-fixtures/dtype-1707-numpy-ref.json`
 * Regenerate with: `python3 tensor/tests/dtype-fixtures/dtype-1707-numpy-ref.py` (NumPy 2.5.5)
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { BigNumber, Complex, Dual, Fraction } from '@danielsimonjr/mathts-core';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  Tensor,
  allfinite,
  anynan,
  bool,
  canCast,
  cast,
  clongdouble,
  commonType,
  complex128,
  complex64,
  double,
  eps,
  finfo,
  flintmax,
  float16,
  float32,
  float64,
  idivide,
  iinfo,
  int16,
  int32,
  int64,
  int8,
  intmax,
  intmin,
  intp,
  isfloat,
  isinf,
  isinteger,
  isreal,
  isscalar,
  longdouble,
  ndim,
  promoteTypes,
  realmax,
  realmin,
  resultType,
  shape,
  single,
  slice,
  typecast,
  uint16,
  uint32,
  uint64,
  uint8,
  uintp,
  type DtypeConstructor,
  type FloatInfo,
  type TensorDtype,
} from '@danielsimonjr/mathts-tensor';

interface OracleFixture {
  readonly numpy: string;
  readonly dtypes: readonly TensorDtype[];
  readonly dtypeMeta: Record<TensorDtype, { itemsize: number; kind: string; bits: number }>;
  readonly finfo: Record<string, FloatInfo>;
  readonly iinfo: Record<
    string,
    { dtype: string; bits: number; min: string; max: string; kind: string }
  >;
  readonly promoteTypes: Record<TensorDtype, Record<TensorDtype, TensorDtype>>;
  readonly canCastSafe: Record<TensorDtype, Record<TensorDtype, boolean>>;
  readonly canCastSameKind: Record<TensorDtype, Record<TensorDtype, boolean>>;
  readonly resultTypeTriples: ReadonlyArray<{ inputs: TensorDtype[]; result: TensorDtype }>;
  readonly commonTypeSingle: Record<string, TensorDtype>;
  readonly commonTypePairs: ReadonlyArray<{ inputs: TensorDtype[]; result: TensorDtype }>;
  readonly float16: ReadonlyArray<{
    in: number | string;
    bits: number;
    out: number | string;
  }>;
  readonly spacingFloat64: ReadonlyArray<{ x: number; eps: number }>;
  readonly spacingFloat32: ReadonlyArray<{ x: number; eps: number }>;
  readonly spacingFloat16: ReadonlyArray<{ x: number; eps: number }>;
  readonly astypeWrap: {
    readonly int32_to_int8: { in: number[]; out: number[] };
    readonly int32_to_uint8: { in: number[]; out: number[] };
    readonly int64_to_uint64: { in: string[]; out: string[] };
    readonly uint64_to_int64: { in: string[]; out: string[] };
    readonly float64_to_int32: { in: number[]; out: number[] };
  };
  readonly typecast: {
    readonly f32_to_u32: { in: number[]; out: number[] };
    readonly u16_to_u8: { in: number[]; out: number[] };
    readonly u8_to_u16: { in: number[]; out: number[] };
    readonly f64_to_u32: { in: number[]; out: number[] };
    readonly f16_to_u16: { in: number[]; out: number[] };
  };
}

const here = dirname(fileURLToPath(import.meta.url));
const REF: OracleFixture = JSON.parse(
  readFileSync(join(here, 'dtype-fixtures', 'dtype-1707-numpy-ref.json'), 'utf8')
);

function decodeFloatJson(v: number | string): number {
  if (typeof v === 'number') return v;
  if (v === 'NaN') return NaN;
  if (v === 'Infinity') return Infinity;
  if (v === '-Infinity') return -Infinity;
  if (v === '-0') return -0;
  throw new Error(`Unexpected encoded float: ${v}`);
}

const CANONICAL_CONSTRUCTORS: ReadonlyArray<[TensorDtype, DtypeConstructor]> = [
  ['bool', bool],
  ['int8', int8],
  ['int16', int16],
  ['int32', int32],
  ['int64', int64],
  ['uint8', uint8],
  ['uint16', uint16],
  ['uint32', uint32],
  ['uint64', uint64],
  ['float16', float16],
  ['float32', float32],
  ['float64', float64],
  ['complex64', complex64],
  ['complex128', complex128],
];

describe('#1707 TENSOR-1 — dtype descriptors & constructors (NumPy 2.5.5 oracle)', () => {
  it('fixture was generated with NumPy 2.5.5', () => {
    expect(REF.numpy).toBe('2.5.5');
  });

  it('all 14 canonical dtype constructors expose exact itemsize, bits, kind, and dtype', () => {
    for (const [dt, ctor] of CANONICAL_CONSTRUCTORS) {
      const refMeta = REF.dtypeMeta[dt];
      expect(ctor.dtype).toBe(dt);
      expect(ctor.name).toBe(dt);
      expect(ctor.itemsize).toBe(refMeta.itemsize);
      expect(ctor.bits).toBe(refMeta.bits);
      expect(ctor.kind).toBe(refMeta.kind);

      const t = ctor([0, 1]);
      expect(t.dtype).toBe(dt);
      expect(t.shape).toEqual([2]);
      expect(t.ndim).toBe(1);
      expect(t.size).toBe(2);
      expect(t.itemsize).toBe(refMeta.itemsize);
      expect(t.nbytes).toBe(2 * refMeta.itemsize);
    }
  });

  it('platform and MATLAB aliases normalize cleanly and document IEEE-754 limits', () => {
    expect(single.dtype).toBe('float32');
    expect(double.dtype).toBe('float64');
    expect(intp.dtype).toBe('int64');
    expect(uintp.dtype).toBe('uint64');
    expect(longdouble.dtype).toBe('float64');
    expect(clongdouble.dtype).toBe('complex128');

    expect(single([1.5, 2.5]).dtype).toBe('float32');
    expect(double([1.5, 2.5]).dtype).toBe('float64');
    expect(intp([10n, -20n]).dtype).toBe('int64');
    expect(uintp([10n, 20n]).dtype).toBe('uint64');
    expect(longdouble([1.25]).dtype).toBe('float64');
    expect(clongdouble(3, 4).toArray()).toEqual(new Complex(3, 4));
    expect(complex64(1.5, -2.5).toArray()).toEqual(new Complex(1.5, -2.5));
    expect(complex128(3, 4).toArray()).toEqual(new Complex(3, 4));
  });

  it('scalar dtype construction creates rank-0 typed tensors preserving metadata', () => {
    const b = bool(1);
    expect(b.shape).toEqual([]);
    expect(b.ndim).toBe(0);
    expect(b.size).toBe(1);
    expect(b.toArray()).toBe(true);
    expect(b.item()).toBe(true);

    const i64 = int64(9007199254740993n);
    expect(i64.dtype).toBe('int64');
    expect(i64.item()).toBe(9007199254740993n);

    const u64 = uint64(18446744073709551615n);
    expect(u64.dtype).toBe('uint64');
    expect(u64.item()).toBe(18446744073709551615n);

    expect(() => Reflect.apply(int32, undefined, [null])).toThrow(TypeError);
    expect(() => Reflect.apply(float32, undefined, [undefined])).toThrow(TypeError);
    expect(() => Reflect.apply(complex128, undefined, ['bad', 1])).toThrow(TypeError);
  });
});

describe('#1707 TENSOR-1 — NumPy 2.5.5 promotion, resultType, canCast, commonType', () => {
  it('promoteTypes matches all 196 pairs of NumPy 2.5.5 promote_types', () => {
    for (const a of REF.dtypes) {
      for (const b of REF.dtypes) {
        expect(promoteTypes(a, b)).toBe(REF.promoteTypes[a][b]);
      }
    }
    // Accepts aliases and DtypeConstructors too
    expect(promoteTypes(int8, uint8)).toBe('int16');
    expect(promoteTypes('single', 'double')).toBe('float64');
    expect(promoteTypes('intp', 'uintp')).toBe('float64');
    expect(promoteTypes('longdouble', 'complex64')).toBe('complex128');
    expect(() => Reflect.apply(promoteTypes, undefined, ['bad', 'float64'])).toThrow(TypeError);
  });

  it('canCast matches all 196 safe and 196 same_kind pairs of NumPy 2.5.5', () => {
    for (const a of REF.dtypes) {
      for (const b of REF.dtypes) {
        expect(canCast(a, b, 'safe')).toBe(REF.canCastSafe[a][b]);
        expect(canCast(a, b)).toBe(REF.canCastSafe[a][b]);
        expect(canCast(a, b, 'same_kind')).toBe(REF.canCastSameKind[a][b]);
        expect(canCast(a, b, 'no')).toBe(a === b);
        expect(canCast(a, b, 'equiv')).toBe(a === b);
        expect(canCast(a, b, 'unsafe')).toBe(true);
      }
    }
    expect(canCast(int8([1, 2]), float16, 'safe')).toBe(true);
    expect(canCast(int16([1, 2]), float16, 'safe')).toBe(false);
    expect(() => Reflect.apply(canCast, undefined, ['int8', 'int16', 'bogus'])).toThrow(TypeError);
  });

  it('resultType matches NumPy 2.5.5 including non-associative triples and mixed inputs', () => {
    for (const { inputs, result } of REF.resultTypeTriples) {
      expect(resultType(...inputs)).toBe(result);
    }
    // Non-associative check: int8 + uint8 + float16 === float16
    expect(resultType(int8([1]), uint8([1]), float16([1]))).toBe('float16');
    expect(resultType(new Int16Array([1]), new Float32Array([1]))).toBe('float32');
    expect(resultType(true, 1n)).toBe('int64');
    expect(resultType(1, new Complex(0, 1))).toBe('complex128');
    expect(() => resultType()).toThrow(TypeError);
    expect(() => Reflect.apply(resultType, undefined, [null])).toThrow(TypeError);
  });

  it('commonType matches NumPy 2.5.5 across all numeric dtypes, pairs, empty, and bool error', () => {
    expect(commonType()).toBe('float16');
    for (const [dt, expected] of Object.entries(REF.commonTypeSingle)) {
      expect(commonType(dt as TensorDtype)).toBe(expected);
      expect(commonType(Tensor.zeros([1], dt as TensorDtype))).toBe(expected);
    }
    for (const { inputs, result } of REF.commonTypePairs) {
      expect(commonType(inputs[0]!, inputs[1]!)).toBe(result);
    }
    expect(() => commonType('bool')).toThrow(TypeError);
    expect(() => commonType(bool([true]))).toThrow(TypeError);
  });
});

describe('#1707 TENSOR-1 — IEEE-754 float16 bit-exact conversion', () => {
  it('matches all NumPy 2.5.5 float16 edge-case bit patterns and decoded values', () => {
    for (const row of REF.float16) {
      const inp = decodeFloatJson(row.in);
      const expectedOut = decodeFloatJson(row.out);
      const t = float16([inp]);
      expect(t.rawBuffer).toBeInstanceOf(Uint16Array);
      expect((t.rawBuffer as Uint16Array)[0]).toBe(row.bits);
      const actual = t.get(0) as number;
      if (Number.isNaN(expectedOut)) {
        expect(Number.isNaN(actual)).toBe(true);
      } else {
        expect(Object.is(actual, expectedOut)).toBe(true);
      }
    }
  });

  it('round-trips every non-NaN 16-bit binary16 pattern losslessly (all 65,536 values)', () => {
    const allBits = new Uint16Array(65536);
    for (let i = 0; i < 65536; i++) allBits[i] = i;
    const h = new Tensor([65536], allBits, undefined, { dtype: 'float16' });
    const f64 = h.astype('float64');
    const back = f64.astype('float16');
    const backBits = back.rawBuffer as Uint16Array;

    for (let i = 0; i < 65536; i++) {
      const exp = (i >>> 10) & 0x1f;
      const frac = i & 0x3ff;
      if (exp === 0x1f && frac !== 0) {
        // Any NaN canonicalizes to quiet NaN 0x7e00
        expect(backBits[i]).toBe(0x7e00);
      } else {
        expect(backBits[i]).toBe(i);
      }
    }
  });
});

describe('#1707 TENSOR-1 — finfo, iinfo, eps, realmax, realmin, flintmax, intmax, intmin', () => {
  it('finfo matches all 17 fields of NumPy 2.5.5 for float16, float32, float64, complex64, complex128', () => {
    for (const dt of ['float16', 'float32', 'float64', 'complex64', 'complex128'] as const) {
      expect(finfo(dt)).toEqual(REF.finfo[dt]);
      expect(finfo(Tensor.zeros([1], dt))).toEqual(REF.finfo[dt]);
    }
    expect(finfo('single')).toEqual(REF.finfo.float32);
    expect(finfo(single)).toEqual(REF.finfo.float32);
    expect(finfo('double')).toEqual(REF.finfo.float64);
    expect(finfo('half')).toEqual(REF.finfo.float16);
    expect(finfo(longdouble)).toEqual(REF.finfo.float64);
    expect(finfo(clongdouble)).toEqual(REF.finfo.float64);

    expect(() => finfo('int32')).toThrow(TypeError);
    expect(() => finfo('bool')).toThrow(TypeError);
    expect(() => finfo(int32([1]))).toThrow(TypeError);
    expect(() => Reflect.apply(finfo, undefined, ['invalid'])).toThrow(TypeError);
  });

  it('iinfo matches all fields of NumPy 2.5.5 for int8..uint64, intp, uintp', () => {
    for (const dt of [
      'int8',
      'int16',
      'int32',
      'int64',
      'uint8',
      'uint16',
      'uint32',
      'uint64',
      'intp',
      'uintp',
    ] as const) {
      const info = iinfo(dt);
      const ref = REF.iinfo[dt]!;
      expect(info.dtype).toBe(ref.dtype);
      expect(info.bits).toBe(ref.bits);
      expect(info.kind).toBe(ref.kind);
      expect(String(info.min)).toBe(ref.min);
      expect(String(info.max)).toBe(ref.max);
      if (info.bits === 64) {
        expect(typeof info.min).toBe('bigint');
        expect(typeof info.max).toBe('bigint');
      } else {
        expect(typeof info.min).toBe('number');
        expect(typeof info.max).toBe('number');
      }
    }
    expect(iinfo(int16([1])).max).toBe(32767);
    expect(() => iinfo('float64')).toThrow(TypeError);
    expect(() => iinfo('bool')).toThrow(TypeError);
    expect(() => iinfo('complex128')).toThrow(TypeError);
    expect(() => iinfo(float32([1]))).toThrow(TypeError);
    expect(() => Reflect.apply(iinfo, undefined, ['invalid'])).toThrow(TypeError);
  });

  it('eps matches MATLAB & NumPy bit-level spacing across float64, float32, float16, edge cases', () => {
    expect(eps()).toBe(REF.finfo.float64.eps);
    expect(eps('double')).toBe(REF.finfo.float64.eps);
    expect(eps('float64')).toBe(REF.finfo.float64.eps);
    expect(eps('single')).toBe(REF.finfo.float32.eps);
    expect(eps(single)).toBe(REF.finfo.float32.eps);
    expect(eps('float16')).toBe(REF.finfo.float16.eps);
    expect(eps('complex64')).toBe(REF.finfo.float32.eps);
    expect(eps('complex128')).toBe(REF.finfo.float64.eps);

    for (const { x, eps: expected } of REF.spacingFloat64) {
      expect(eps(x)).toBe(expected);
      expect(eps(-x)).toBe(expected); // MATLAB eps(-x) === eps(x) > 0
    }
    // Exact subnormal & realmax boundary checks
    expect(eps(-0)).toBe(Number.MIN_VALUE);
    expect(eps(2 ** -971)).toBe(2 ** -1023);
    expect(eps(2 ** -970)).toBe(realmin('float64'));
    expect(eps(realmax('float64'))).toBe(2 ** 971);
    expect(Number.isNaN(eps(Infinity))).toBe(true);
    expect(Number.isNaN(eps(-Infinity))).toBe(true);
    expect(Number.isNaN(eps(NaN))).toBe(true);

    // Complex scalar
    expect(eps(new Complex(3, 4))).toBe(eps(5));

    // Float32 and Float16 Tensor elementwise spacing pinned to NumPy
    const f32In = float32(REF.spacingFloat32.map((r) => r.x));
    const f32Out = eps(f32In);
    expect(f32Out.dtype).toBe('float32');
    for (let i = 0; i < REF.spacingFloat32.length; i++) {
      expect(f32Out.get(i)).toBe(REF.spacingFloat32[i]!.eps);
    }

    const f16In = float16(REF.spacingFloat16.map((r) => r.x));
    const f16Out = eps(f16In);
    expect(f16Out.dtype).toBe('float16');
    for (let i = 0; i < REF.spacingFloat16.length; i++) {
      expect(f16Out.get(i)).toBe(REF.spacingFloat16[i]!.eps);
    }

    // Complex Tensor spacing
    const c128Out = eps(complex128([new Complex(3, 4), new Complex(0, 1)]));
    expect(c128Out.dtype).toBe('float64');
    expect(c128Out.toArray()).toEqual([eps(5), eps(1)]);

    expect(() => eps(int32([1, 2]))).toThrow(TypeError);
    expect(() => eps('int32')).toThrow(TypeError);
  });

  it('realmax, realmin, flintmax, intmax, intmin match MATLAB and NumPy 2.5.5 limits', () => {
    expect(realmax()).toBe(REF.finfo.float64.max);
    expect(realmax('double')).toBe(REF.finfo.float64.max);
    expect(realmax('single')).toBe(REF.finfo.float32.max);
    expect(realmax('float16')).toBe(REF.finfo.float16.max);
    expect(realmax(float32([1]))).toBe(REF.finfo.float32.max);

    expect(realmin()).toBe(REF.finfo.float64.smallestNormal);
    expect(realmin('double')).toBe(REF.finfo.float64.smallestNormal);
    expect(realmin('single')).toBe(REF.finfo.float32.smallestNormal);
    expect(realmin('float16')).toBe(REF.finfo.float16.smallestNormal);

    expect(flintmax()).toBe(2 ** 53);
    expect(flintmax('double')).toBe(2 ** 53);
    expect(flintmax('single')).toBe(2 ** 24);
    expect(flintmax('float16')).toBe(2 ** 11);

    expect(intmax()).toBe(2147483647);
    expect(intmin()).toBe(-2147483648);
    expect(intmax('int8')).toBe(127);
    expect(intmin('int8')).toBe(-128);
    expect(intmax('uint8')).toBe(255);
    expect(intmin('uint8')).toBe(0);
    expect(intmax('int64')).toBe(9223372036854775807n);
    expect(intmin('int64')).toBe(-9223372036854775808n);
    expect(intmax('uint64')).toBe(18446744073709551615n);
    expect(intmin('uint64')).toBe(0n);
    expect(intmax('intp')).toBe(9223372036854775807n);
    expect(intmax('uintp')).toBe(18446744073709551615n);

    expect(() => realmax('int32')).toThrow(TypeError);
    expect(() => realmin('bool')).toThrow(TypeError);
    expect(() => flintmax('uint8')).toThrow(TypeError);
    expect(() => intmax('float64')).toThrow(TypeError);
    expect(() => intmin('bool')).toThrow(TypeError);
  });
});

describe('#1707 TENSOR-1 — astype, cast, typecast, idivide', () => {
  it('astype matches NumPy 2.5.5 integer wrap, float truncation, bool(NaN), and complex->real', () => {
    expect(int32(REF.astypeWrap.int32_to_int8.in).astype('int8').toArray()).toEqual(
      REF.astypeWrap.int32_to_int8.out
    );
    expect(int32(REF.astypeWrap.int32_to_uint8.in).astype('uint8').toArray()).toEqual(
      REF.astypeWrap.int32_to_uint8.out
    );
    expect(int64(REF.astypeWrap.int64_to_uint64.in.map(BigInt)).astype('uint64').toArray()).toEqual(
      REF.astypeWrap.int64_to_uint64.out.map(BigInt)
    );
    expect(uint64(REF.astypeWrap.uint64_to_int64.in.map(BigInt)).astype('int64').toArray()).toEqual(
      REF.astypeWrap.uint64_to_int64.out.map(BigInt)
    );
    expect(float64(REF.astypeWrap.float64_to_int32.in).astype('int32').toArray()).toEqual(
      REF.astypeWrap.float64_to_int32.out
    );

    // bool conversion semantics (NumPy: NaN is truthy, -0.0 is falsy)
    expect(float64([0, -0, 1, -2.5, NaN, Infinity]).astype('bool').toArray()).toEqual([
      false,
      false,
      true,
      true,
      true,
      true,
    ]);
    expect(
      complex128([new Complex(0, 0), new Complex(0, 1), new Complex(NaN, 0)])
        .astype('bool')
        .toArray()
    ).toEqual([false, true, true]);

    // complex -> real discards imaginary part
    expect(
      complex128([new Complex(3, 4), new Complex(-1.5, 2.5)])
        .astype('float64')
        .toArray()
    ).toEqual([3, -1.5]);

    // astype always returns an independent copy
    const a = int32([1, 2, 3]);
    const b = a.astype('int32');
    b.set([0], 99);
    expect(a.get(0)).toBe(1);
    expect(b.get(0)).toBe(99);

    // Invalid dtype throws TypeError
    expect(() => Reflect.apply(a.astype, a, ['nope'])).toThrow(TypeError);
  });

  it('cast supports target dtype, MATLAB like prototype, and saturating option', () => {
    const a = float64([1.6, -1.6, 300, -300, NaN, Infinity, -Infinity]);
    const wrapped = cast(a, 'int8');
    expect(wrapped.dtype).toBe('int8');
    expect(wrapped.toArray()).toEqual([1, -1, 44, -44, 0, 0, 0]);

    const sat = cast(a, 'int8', { saturate: true });
    expect(sat.dtype).toBe('int8');
    expect(sat.toArray()).toEqual([2, -2, 127, -128, 0, 127, -128]);

    // Ties away from zero in saturating mode
    expect(cast([0.5, 1.5, -0.5, -1.5, 2.5], 'int32', { saturate: true }).toArray()).toEqual([
      1, 2, -1, -2, 3,
    ]);

    // 64-bit saturation clamping
    expect(
      cast([Infinity, -Infinity, NaN, 1e30, -1e30], 'int64', { saturate: true }).toArray()
    ).toEqual([
      9223372036854775807n,
      -9223372036854775808n,
      0n,
      9223372036854775807n,
      -9223372036854775808n,
    ]);
    expect(cast([-5, Infinity, NaN], 'uint64', { saturate: true }).toArray()).toEqual([
      0n,
      18446744073709551615n,
      0n,
    ]);

    // MATLAB 'like' syntax
    const proto = single([1, 2]);
    const likeSingle = cast([10, 20], 'like', proto);
    expect(likeSingle.dtype).toBe('float32');
    expect(likeSingle.toArray()).toEqual([10, 20]);
    expect(cast([1, 2], 'like', 5n).dtype).toBe('int64');
    expect(cast([0, 2], 'like', true).toArray()).toEqual([false, true]);

    expect(() => Reflect.apply(cast, undefined, [[1], 'like'])).toThrow(TypeError);
    expect(() => Reflect.apply(cast, undefined, [null, 'int32'])).toThrow(TypeError);
  });

  it('typecast matches NumPy 2.5.5 little-endian byte views and handles edge cases', () => {
    expect(typecast(float32(REF.typecast.f32_to_u32.in), 'uint32').toArray()).toEqual(
      REF.typecast.f32_to_u32.out
    );
    expect(typecast(uint16(REF.typecast.u16_to_u8.in), 'uint8').toArray()).toEqual(
      REF.typecast.u16_to_u8.out
    );
    expect(typecast(uint8(REF.typecast.u8_to_u16.in), 'uint16').toArray()).toEqual(
      REF.typecast.u8_to_u16.out
    );
    expect(typecast(float64(REF.typecast.f64_to_u32.in), 'uint32').toArray()).toEqual(
      REF.typecast.f64_to_u32.out
    );
    expect(typecast(float16(REF.typecast.f16_to_u16.in), 'uint16').toArray()).toEqual(
      REF.typecast.f16_to_u16.out
    );

    // Complex reinterpretation from raw float64 pairs
    const c = typecast(float64([3, 4, -1, 2]), 'complex128');
    expect(c.dtype).toBe('complex128');
    expect(c.toArray()).toEqual([new Complex(3, 4), new Complex(-1, 2)]);

    // Non-contiguous sliced view
    const sliced = slice(uint16([0x0102, 0xffff, 0x0304]), [{ start: 0, stop: 3, step: 2 }]);
    expect(typecast(sliced, 'uint8').toArray()).toEqual([2, 1, 4, 3]);

    // Empty input
    const empty = typecast(uint32([]), 'uint8');
    expect(empty.shape).toEqual([0]);
    expect(empty.dtype).toBe('uint8');

    // Unaligned byte count throws RangeError; bad input throws TypeError
    expect(() => typecast(uint8([1, 2, 3]), 'uint16')).toThrow(RangeError);
    expect(() => Reflect.apply(typecast, undefined, ['bad', 'uint8'])).toThrow(TypeError);
  });

  it('idivide implements MATLAB fix/floor/ceil/round with saturation and 64-bit precision', () => {
    const a = int32([-5, -3, 3, 5]);
    const b = int32([2, 2, 2, 2]);
    expect(idivide(a, b).toArray()).toEqual([-2, -1, 1, 2]); // default 'fix'
    expect(idivide(a, b, 'fix').toArray()).toEqual([-2, -1, 1, 2]);
    expect(idivide(a, b, 'floor').toArray()).toEqual([-3, -2, 1, 2]);
    expect(idivide(a, b, 'ceil').toArray()).toEqual([-2, -1, 2, 3]);
    expect(idivide(a, b, 'round').toArray()).toEqual([-3, -2, 2, 3]); // ties away from zero

    // Division by zero and signed minimum / -1 saturate
    expect(idivide(int8([5, -5, 0, -128]), int8([0, 0, 0, -1])).toArray()).toEqual([
      127, -128, 0, 127,
    ]);

    // Exact 64-bit bigint division beyond 2^53
    const big = int64([9007199254740995n, -9007199254740995n]);
    expect(idivide(big, 2n, 'fix').toArray()).toEqual([4503599627370497n, -4503599627370497n]);
    expect(idivide(big, 2n, 'round').toArray()).toEqual([4503599627370498n, -4503599627370498n]);

    // Broadcasting
    const mat = int16([
      [7, 9],
      [-7, -9],
    ]);
    expect(idivide(mat, int16([2, 4]), 'floor').toArray()).toEqual([
      [3, 2],
      [-4, -3],
    ]);

    expect(() => idivide(float64([1, 2]), float64([1, 2]))).toThrow(TypeError);
    expect(() => Reflect.apply(idivide, undefined, [int32([1]), int32([1]), 'bad'])).toThrow(
      TypeError
    );
  });
});

describe('#1707 TENSOR-1 — predicates & structural helpers (isinf, allfinite, anynan, isfloat, isinteger, isreal, isscalar, shape, ndim)', () => {
  it('isinf handles scalars, all tensor dtypes, complex, TypedArrays, nested arrays, and errors', () => {
    expect(isinf(Infinity)).toBe(true);
    expect(isinf(-Infinity)).toBe(true);
    expect(isinf(NaN)).toBe(false);
    expect(isinf(42)).toBe(false);
    expect(isinf(42n)).toBe(false);
    expect(isinf(true)).toBe(false);
    expect(isinf(new Complex(Infinity, 0))).toBe(true);
    expect(isinf(new Complex(0, -Infinity))).toBe(true);
    expect(isinf(new Complex(NaN, Infinity))).toBe(true);
    expect(isinf(new Complex(1, 2))).toBe(false);

    const t = float64([1, Infinity, -Infinity, NaN, 0]);
    const mask = isinf(t);
    expect(mask.dtype).toBe('bool');
    expect(mask.shape).toEqual([5]);
    expect(mask.toArray()).toEqual([false, true, true, false, false]);

    expect(isinf(float16([1, 65520, -65520, NaN])).toArray()).toEqual([false, true, true, false]);
    expect(isinf(int32([1, 2, 3])).toArray()).toEqual([false, false, false]);
    expect(isinf(complex128([new Complex(1, Infinity), new Complex(2, 3)])).toArray()).toEqual([
      true,
      false,
    ]);
    expect(isinf([1, Infinity, NaN])).toEqual([false, true, false]);
    expect(isinf([[1, -Infinity]])).toEqual([[false, true]]);
    expect(isinf(new Float32Array([1, Infinity]))).toEqual([false, true]);
    expect(isinf(float64([])).toArray()).toEqual([]);

    expect(() => Reflect.apply(isinf, undefined, ['bad'])).toThrow(TypeError);
  });

  it('allfinite and anynan cover scalars, tensors (including empty & complex), matrices, arrays', () => {
    expect(allfinite(1)).toBe(true);
    expect(allfinite(Infinity)).toBe(false);
    expect(allfinite(NaN)).toBe(false);
    expect(allfinite(10n)).toBe(true);
    expect(allfinite(new Complex(1, 2))).toBe(true);
    expect(allfinite(new Complex(1, Infinity))).toBe(false);
    expect(allfinite(new Complex(NaN, 0))).toBe(false);

    expect(allfinite(float64([1, 2, 3]))).toBe(true);
    expect(allfinite(float64([1, Infinity, 3]))).toBe(false);
    expect(allfinite(float64([1, NaN, 3]))).toBe(false);
    expect(allfinite(float16([1, 65504]))).toBe(true);
    expect(allfinite(float16([1, 65520]))).toBe(false);
    expect(allfinite(int64([1n, 2n]))).toBe(true);
    expect(allfinite(float64([]))).toBe(true);
    expect(allfinite([])).toBe(true);
    expect(allfinite(new DenseMatrix(2, 2, new Float64Array([1, 2, 3, 4])))).toBe(true);
    expect(allfinite(new DenseMatrix(1, 2, new Float64Array([1, NaN])))).toBe(false);

    expect(anynan(NaN)).toBe(true);
    expect(anynan(Infinity)).toBe(false);
    expect(anynan(5n)).toBe(false);
    expect(anynan(new Complex(0, NaN))).toBe(true);
    expect(anynan(new Complex(Infinity, 0))).toBe(false);
    expect(anynan(float64([1, 2, NaN]))).toBe(true);
    expect(anynan(float64([1, 2, Infinity]))).toBe(false);
    expect(anynan(float16([1, NaN]))).toBe(true);
    expect(anynan(complex64([new Complex(1, NaN)]))).toBe(true);
    expect(anynan(int32([1, 2]))).toBe(false);
    expect(anynan(float64([]))).toBe(false);
    expect(anynan([])).toBe(false);

    expect(() => Reflect.apply(allfinite, undefined, [null])).toThrow(TypeError);
    expect(() => Reflect.apply(anynan, undefined, [undefined])).toThrow(TypeError);
  });

  it('isfloat, isinteger, and isreal follow MATLAB class/dtype semantics', () => {
    expect(isfloat(1.5)).toBe(true);
    expect(isfloat(5)).toBe(true);
    expect(isfloat(new Complex(1, 2))).toBe(true);
    expect(isfloat(float16([1]))).toBe(true);
    expect(isfloat(float32([1]))).toBe(true);
    expect(isfloat(float64([1]))).toBe(true);
    expect(isfloat(complex64([1]))).toBe(true);
    expect(isfloat(complex128([1]))).toBe(true);
    expect(isfloat(new Float32Array([1]))).toBe(true);
    expect(isfloat(int32([1]))).toBe(false);
    expect(isfloat(bool([true]))).toBe(false);
    expect(isfloat(5n)).toBe(false);
    expect(isfloat('1')).toBe(false);
    expect(isfloat(null)).toBe(false);

    // MATLAB isinteger tests integer CLASS, NOT integer value
    expect(isinteger(5)).toBe(false);
    expect(isinteger(float64([5]))).toBe(false);
    expect(isinteger(bool([true]))).toBe(false);
    expect(isinteger(int8([5]))).toBe(true);
    expect(isinteger(int16([5]))).toBe(true);
    expect(isinteger(int32([5]))).toBe(true);
    expect(isinteger(int64([5n]))).toBe(true);
    expect(isinteger(uint8([5]))).toBe(true);
    expect(isinteger(uint16([5]))).toBe(true);
    expect(isinteger(uint32([5]))).toBe(true);
    expect(isinteger(uint64([5n]))).toBe(true);
    expect(isinteger(new Int32Array([1]))).toBe(true);
    expect(isinteger(5n)).toBe(true);
    expect(isinteger('5')).toBe(false);

    // isreal
    expect(isreal(5)).toBe(true);
    expect(isreal(5n)).toBe(true);
    expect(isreal(true)).toBe(true);
    expect(isreal(float64([1, 2]))).toBe(true);
    expect(isreal(int32([1, 2]))).toBe(true);
    expect(isreal(complex128([new Complex(1, 2)]))).toBe(false);
    expect(isreal(complex128([new Complex(1, 0)]))).toBe(false); // MATLAB storage complexity
    expect(isreal(complex64([new Complex(1, 0)]))).toBe(false);
    expect(isreal(new Complex(1, 0))).toBe(true);
    expect(isreal(new Complex(1, 2))).toBe(false);
    expect(isreal([1, 2, new Complex(3, 0)])).toBe(true);
    expect(isreal([1, 2, new Complex(3, 1)])).toBe(false);
    expect(isreal('hi')).toBe(false);
  });

  it('isscalar, shape, and ndim match NumPy 2.5.5 conventions', () => {
    expect(isscalar(5)).toBe(true);
    expect(isscalar(5n)).toBe(true);
    expect(isscalar(true)).toBe(true);
    expect(isscalar('hello')).toBe(true);
    expect(isscalar(new Complex(1, 2))).toBe(true);
    expect(isscalar(new Fraction(1, 2))).toBe(true);
    expect(isscalar(new BigNumber('1.23'))).toBe(true);
    expect(isscalar(new Dual(2, 1))).toBe(true);

    // Rank-0 Tensor is NOT a scalar (matches np.isscalar(np.array(5)) == False)
    expect(isscalar(Tensor.fromArray(5))).toBe(false);
    expect(isscalar(int32(5))).toBe(false);
    expect(isscalar([5])).toBe(false);
    expect(isscalar(new Float64Array([5]))).toBe(false);
    expect(isscalar(new DenseMatrix(1, 1, new Float64Array([5])))).toBe(false);
    expect(isscalar(null)).toBe(false);
    expect(isscalar(undefined)).toBe(false);
    expect(isscalar({})).toBe(false);

    // shape & ndim
    expect(shape(5)).toEqual([]);
    expect(ndim(5)).toBe(0);
    expect(shape([1, 2, 3])).toEqual([3]);
    expect(ndim([1, 2, 3])).toBe(1);
    expect(
      shape([
        [1, 2],
        [3, 4],
      ])
    ).toEqual([2, 2]);
    expect(
      ndim([
        [1, 2],
        [3, 4],
      ])
    ).toBe(2);
    expect(shape([])).toEqual([0]);
    expect(shape([[], []])).toEqual([2, 0]);
    expect(shape(new Int16Array(4))).toEqual([4]);
    expect(shape(new DenseMatrix(3, 4, new Float64Array(12)))).toEqual([3, 4]);
    expect(ndim(new DenseMatrix(3, 4, new Float64Array(12)))).toBe(2);

    const t3 = Tensor.zeros([2, 3, 4], 'float32');
    expect(t3.ndim).toBe(3);
    expect(t3.size).toBe(24);
    expect(shape(t3)).toEqual([2, 3, 4]);
    expect(ndim(t3)).toBe(3);

    expect(() => shape([[1, 2], [3]])).toThrow(TypeError);
    expect(() => shape(null)).toThrow(TypeError);
    expect(() => ndim(undefined)).toThrow(TypeError);
  });
});

describe('#1707 TENSOR-1 — Tensor constructors, indexing, views, and dtype-promoting arithmetic', () => {
  it('all Tensor static factories support optional dtype and keep float64 default', () => {
    expect(Tensor.zeros(2, 3).dtype).toBe('float64');
    expect(Tensor.zeros([2, 3], 'int16').dtype).toBe('int16');
    expect(Tensor.zeros(2, 3, { dtype: 'uint8' }).dtype).toBe('uint8');

    expect(Tensor.ones([2, 2], 'bool').toArray()).toEqual([
      [true, true],
      [true, true],
    ]);
    expect(Tensor.ones(2, 2, { dtype: 'int64' }).toArray()).toEqual([
      [1n, 1n],
      [1n, 1n],
    ]);

    expect(Tensor.full([2], new Complex(1, -2), 'complex64').toArray()).toEqual([
      new Complex(1, -2),
      new Complex(1, -2),
    ]);
    expect(Tensor.empty([2, 2], 'float16').dtype).toBe('float16');

    expect(Tensor.arange(5, { dtype: 'int32' }).toArray()).toEqual([0, 1, 2, 3, 4]);
    expect(Tensor.arange(1, 5, 1, 'uint8').dtype).toBe('uint8');
    expect(Tensor.linspace(0, 1, 5, 'float32').dtype).toBe('float32');
    expect(Tensor.linspace(0, 1, 5).toArray()).toEqual([0, 0.25, 0.5, 0.75, 1]);
    expect(Tensor.linspace(0, 1, 0, 'float32').shape).toEqual([0]);
    expect(Tensor.linspace(3, 7, 1, 'int32').toArray()).toEqual([3]);

    expect(Tensor.eye(2, 3, 1, 'int8').toArray()).toEqual([
      [0, 1, 0],
      [0, 0, 1],
    ]);
    expect(Tensor.identity(2, 'bool').toArray()).toEqual([
      [true, false],
      [false, true],
    ]);
    expect(Tensor.fromNested([[1, 2]], undefined, 'int16').dtype).toBe('int16');
  });

  it('fromArray infers dtypes cleanly and preserves exact TypedArray storage', () => {
    expect(Tensor.fromArray([true, false]).dtype).toBe('bool');
    expect(Tensor.fromArray([1n, 2n]).dtype).toBe('int64');
    expect(Tensor.fromArray([new Complex(1, 2)]).dtype).toBe('complex128');
    expect(Tensor.fromArray(new Int16Array([10, -20])).dtype).toBe('int16');
    expect(Tensor.fromArray(new Uint32Array([1, 2]), { shape: [1, 2] }).shape).toEqual([1, 2]);
    expect(Tensor.fromArray([]).dtype).toBe('float64');
  });

  it('get, set, slice, transpose, reshape, contiguous, and clone preserve dtype & exact values', () => {
    const m = int64([
      [10n, 20n, 30n],
      [40n, 50n, 60n],
    ]);
    expect(m.get(0, 2)).toBe(30n);
    expect(m.get(-1, -1)).toBe(60n);
    m.set([1, 0], 9007199254740993n);
    expect(m.get(1, 0)).toBe(9007199254740993n);

    const t = m.transpose();
    expect(t.dtype).toBe('int64');
    expect(t.isContiguous()).toBe(false);
    expect(t.get(0, 1)).toBe(9007199254740993n);
    expect(t.contiguous().toArray()).toEqual([
      [10n, 9007199254740993n],
      [20n, 50n],
      [30n, 60n],
    ]);

    const rev = slice(m, [{ step: -1 }, null]);
    expect(rev.dtype).toBe('int64');
    expect(rev.toArray()).toEqual([
      [9007199254740993n, 50n, 60n],
      [10n, 20n, 30n],
    ]);

    const cloned = rev.clone();
    expect(cloned.dtype).toBe('int64');
    expect(cloned.toTypedArray()).toBeInstanceOf(BigInt64Array);

    const reshaped = m.reshape([3, 2]);
    expect(reshaped.dtype).toBe('int64');
    expect(reshaped.shape).toEqual([3, 2]);

    // Complex slicing, transpose, real(), imag()
    const cz = complex128([
      [new Complex(1, 2), new Complex(3, 4)],
      [new Complex(5, 6), new Complex(7, 8)],
    ]);
    expect(cz.transpose().toArray()).toEqual([
      [new Complex(1, 2), new Complex(5, 6)],
      [new Complex(3, 4), new Complex(7, 8)],
    ]);
    expect(cz.real().dtype).toBe('float64');
    expect(cz.real().toArray()).toEqual([
      [1, 3],
      [5, 7],
    ]);
    expect(cz.imag().toArray()).toEqual([
      [2, 4],
      [6, 8],
    ]);
    expect(() => cz.data).toThrow(TypeError);
    expect(() => cz.buffer).toThrow(TypeError);
  });

  it('arithmetic promotes dtypes via NumPy rules, broadcasts, and supports complex & bigint', () => {
    const a = int8([10, 20]);
    const b = uint8([200, 100]);
    const sum = a.add(b);
    expect(sum.dtype).toBe('int16');
    expect(sum.toArray()).toEqual([210, 120]);

    // Broadcasted int16 + float32 -> float32
    const m = int16([
      [1, 2],
      [3, 4],
    ]);
    const v = float32([0.5, 1.5]);
    const mv = m.add(v);
    expect(mv.dtype).toBe('float32');
    expect(mv.toArray()).toEqual([
      [1.5, 3.5],
      [3.5, 5.5],
    ]);

    // True division of integers produces float64
    const q = int32([5, 7]).div(int32([2, 2]));
    expect(q.dtype).toBe('float64');
    expect(q.toArray()).toEqual([2.5, 3.5]);

    // Exact 64-bit bigint arithmetic
    const bigSum = int64([9007199254740992n]).add(int64([1n]));
    expect(bigSum.dtype).toBe('int64');
    expect(bigSum.get(0)).toBe(9007199254740993n);

    // Complex arithmetic (including division)
    const c1 = complex128([new Complex(1, 2), new Complex(3, 4)]);
    const c2 = complex128([new Complex(3, -1), new Complex(1, 1)]);
    expect(c1.add(c2).toArray()).toEqual([new Complex(4, 1), new Complex(4, 5)]);
    expect(c1.mul(c2).toArray()).toEqual([new Complex(5, 5), new Complex(-1, 7)]);
    const cDiv = c1.div(c2);
    expect(cDiv.dtype).toBe('complex128');
    const cDiv0 = cDiv.get(0) as Complex;
    expect(cDiv0.re).toBeCloseTo(0.1, 12);
    expect(cDiv0.im).toBeCloseTo(0.7, 12);
    expect(c1.neg().toArray()).toEqual([new Complex(-1, -2), new Complex(-3, -4)]);

    // Bool arithmetic
    expect(
      bool([true, false])
        .add(bool([true, true]))
        .toArray()
    ).toEqual([true, true]);
    expect(
      bool([true, false])
        .mul(bool([true, true]))
        .toArray()
    ).toEqual([true, false]);
    expect(() => bool([true]).sub(bool([false]))).toThrow(TypeError);
    expect(() => bool([true]).neg()).toThrow(TypeError);
  });

  it('preserves existing Float64Array default & constructor contracts (#748, #941)', () => {
    const f32 = new Float32Array([1.1, 2, 3, 4]);
    const widened = new Tensor([2, 2], f32);
    expect(widened.dtype).toBe('float64');
    expect(widened.data).toBeInstanceOf(Float64Array);

    expect(() => Reflect.construct(Tensor, [[2], new Int32Array([1, 2])])).toThrow(
      /data must be a Float64Array/
    );

    // Explicit storage.dtype accepts native typed array directly without copy
    const i32 = new Int32Array([7, 8]);
    const direct = new Tensor([2], i32, undefined, { dtype: 'int32' });
    expect(direct.dtype).toBe('int32');
    expect(direct.rawBuffer).toBe(i32);
    expect(direct.get(0)).toBe(7);

    // Mismatched typed array with explicit dtype throws TypeError
    expect(() => new Tensor([2], i32, undefined, { dtype: 'float32' })).toThrow(TypeError);
  });
});
