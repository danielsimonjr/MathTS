import { describe, it, expect } from 'vitest';
import { BigNumber, Complex, Fraction } from '@danielsimonjr/mathts-core';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  allunique,
  concat,
  getVariables,
  hasVariables,
  isComplex,
  isMatrix,
  isMatlabMatrix,
  iscolumn,
  iscomplex,
  iscomplexobj,
  isempty,
  isinf,
  ismatrix,
  isneginf,
  isposinf,
  isreal,
  isrealobj,
  isrow,
  isscalar,
  isvector,
  arrayLength,
  matlabLength,
  ndims,
  num2str,
  numunique,
  parse,
  search,
  str2num,
  str2vec,
  strConcat,
  strSearch,
  strlen,
  substr,
  swapbytes,
  variables,
  vec2str,
} from '../../../src/index.js';
import { callRaw, decodeOracle, expectDeepMatch, loadOracleFixture } from './test-helpers.js';

const ref = loadOracleFixture();

describe('Issue #1608: MATLAB shape & dimension predicates', () => {
  it('enforces consistent MATLAB axioms across scalars, 1-D, 2-D, 3-D, empty, trailing singletons, and Matrix', () => {
    // Scalar: 1x1
    expect(arrayLength(5)).toBe(1);
    expect(matlabLength(5)).toBe(1);
    expect(ndims(5)).toBe(2);
    expect(isempty(5)).toBe(false);
    expect(isscalar(5)).toBe(true);
    expect(isrow(5)).toBe(true);
    expect(iscolumn(5)).toBe(true);
    expect(isvector(5)).toBe(true);
    expect(ismatrix(5)).toBe(true);
    expect(isMatlabMatrix(5)).toBe(true);

    // 1-D vector [1, 2, 3]: 1x3
    expect(arrayLength([1, 2, 3])).toBe(3);
    expect(ndims([1, 2, 3])).toBe(2);
    expect(isempty([1, 2, 3])).toBe(false);
    expect(isscalar([1, 2, 3])).toBe(false);
    expect(isrow([1, 2, 3])).toBe(true);
    expect(iscolumn([1, 2, 3])).toBe(false);
    expect(isvector([1, 2, 3])).toBe(true);
    expect(ismatrix([1, 2, 3])).toBe(true);

    // 1x1 array/matrix
    expect(isscalar([5])).toBe(true);
    expect(isscalar([[5]])).toBe(true);
    expect(isscalar(DenseMatrix.fromArray([[5]]))).toBe(true);

    // Column vector 3x1
    const col = [[1], [2], [3]];
    expect(arrayLength(col)).toBe(3);
    expect(iscolumn(col)).toBe(true);
    expect(isrow(col)).toBe(false);
    expect(isvector(col)).toBe(true);
    expect(ismatrix(col)).toBe(true);

    // Row vector 1x3
    const row = [[1, 2, 3]];
    expect(isrow(row)).toBe(true);
    expect(iscolumn(row)).toBe(false);
    expect(isvector(row)).toBe(true);

    // 2x3 matrix
    const mat = [
      [1, 2, 3],
      [4, 5, 6],
    ];
    expect(arrayLength(mat)).toBe(3);
    expect(ndims(mat)).toBe(2);
    expect(isvector(mat)).toBe(false);
    expect(isrow(mat)).toBe(false);
    expect(iscolumn(mat)).toBe(false);
    expect(ismatrix(mat)).toBe(true);
    expect(isMatlabMatrix(DenseMatrix.fromArray(mat))).toBe(true);

    // Empty arrays: [] (0x0) vs [[]] (1x0)
    expect(isempty([])).toBe(true);
    expect(arrayLength([])).toBe(0);
    expect(ndims([])).toBe(2);
    expect(isscalar([])).toBe(false);
    expect(isvector([])).toBe(false);
    expect(isrow([])).toBe(false);
    expect(iscolumn([])).toBe(false);
    expect(ismatrix([])).toBe(true);

    expect(isempty([[]])).toBe(true);
    expect(arrayLength([[]])).toBe(0);
    expect(isrow([[]])).toBe(true);
    expect(isvector([[]])).toBe(true);

    // 3-D arrays & trailing singleton stripping
    const arr3d = [
      [
        [1, 2],
        [3, 4],
      ],
      [
        [5, 6],
        [7, 8],
      ],
    ];
    expect(ndims(arr3d)).toBe(3);
    expect(arrayLength(arr3d)).toBe(2);
    expect(ismatrix(arr3d)).toBe(false);
    expect(isvector(arr3d)).toBe(false);

    // Shape [2, 2, 1] drops trailing singleton -> ndims === 2, ismatrix === true
    const trailingOne = [
      [[1], [2]],
      [[3], [4]],
    ];
    expect(ndims(trailingOne)).toBe(2);
    expect(ismatrix(trailingOne)).toBe(true);

    // Strings & TypedArrays
    expect(arrayLength('hello')).toBe(5);
    expect(arrayLength('')).toBe(0);
    expect(isempty('')).toBe(true);
    expect(isempty('a')).toBe(false);
    expect(isscalar('a')).toBe(true);
    expect(arrayLength(new BigInt64Array([1n, 2n, 3n]))).toBe(3);

    // Non-array/non-scalar inputs
    expect(isscalar(null)).toBe(false);
    expect(isrow({})).toBe(false);
    expect(iscolumn(undefined)).toBe(false);
    expect(isvector({})).toBe(false);
    expect(ismatrix(null)).toBe(false);
    expect(() => callRaw(arrayLength, null)).toThrow(TypeError);
    expect(() => callRaw(ndims, {})).toThrow(TypeError);
    expect(() => callRaw(isempty, undefined)).toThrow(TypeError);
    expect(() => ismatrix([[1, 2], [3]])).toThrow(RangeError);

    // Existing type-guard isMatrix untouched
    expect(isMatrix([[1, 2]])).toBe(false);
    expect(isMatrix(DenseMatrix.fromArray([[1, 2]]))).toBe(true);
  });
});

describe('Issue #1608: NumPy infinity & complex/real predicates', () => {
  it('matches NumPy 2.5.5 isinf, isposinf, isneginf, iscomplex, isreal, iscomplexobj, isrealobj', () => {
    const r = ref.predicates;
    const infArr = [-Infinity, -1, 0, NaN, 1, Infinity];
    expect(isinf(infArr)).toEqual(decodeOracle(r.isinf));
    expect(isposinf(infArr)).toEqual(decodeOracle(r.isposinf));
    expect(isneginf(infArr)).toEqual(decodeOracle(r.isneginf));
    expect(
      isinf([
        new Complex(Infinity, 0),
        new Complex(0, -Infinity),
        new Complex(NaN, Infinity),
        new Complex(1, 2),
      ])
    ).toEqual(decodeOracle(r.isinf_complex));

    expect(isinf(Infinity)).toBe(true);
    expect(isinf(NaN)).toBe(false);
    expect(isposinf(Infinity)).toBe(true);
    expect(isposinf(-Infinity)).toBe(false);
    expect(isneginf(-Infinity)).toBe(true);
    expect(isneginf(Infinity)).toBe(false);
    expect(() => isposinf(new Complex(1, 0))).toThrow(TypeError);
    expect(() => isneginf(new Complex(1, 0))).toThrow(TypeError);

    const cArr = [new Complex(1, 1), new Complex(1, 0), 4.5, new Complex(1, NaN)];
    expect(iscomplex(cArr)).toEqual(decodeOracle(r.iscomplex));
    expect(isreal(cArr)).toEqual(decodeOracle(r.isreal));
    expect(iscomplex(new Complex(1, 0))).toBe(false);
    expect(isreal(new Complex(1, 0))).toBe(true);
    expect(iscomplex(new BigNumber(5))).toBe(false);
    expect(isreal(new Fraction(1, 2))).toBe(true);
    expect(iscomplex([])).toEqual([]);
    expect(isreal([])).toEqual([]);

    expect(iscomplexobj([new Complex(1, 0)])).toBe(decodeOracle(r.iscomplexobj_c));
    expect(iscomplexobj([1, 2])).toBe(decodeOracle(r.iscomplexobj_r));
    expect(isrealobj([new Complex(1, 0)])).toBe(decodeOracle(r.isrealobj_c));
    expect(isrealobj([1, 2])).toBe(decodeOracle(r.isrealobj_r));
    expect(iscomplexobj(new Complex(0, 0))).toBe(true);
    expect(iscomplexobj(new Float64Array([1, 2]))).toBe(false);
    expect(iscomplexobj({ shape: [0], dtype: 'complex128', toNested: () => [] })).toBe(true);
    expect(iscomplexobj(null)).toBe(false);
    expect(isrealobj(null)).toBe(true);

    // Existing type-guard isComplex untouched
    expect(isComplex(new Complex(1, 0))).toBe(true);
    expect(isComplex(1)).toBe(false);

    expect(() => callRaw(iscomplex, 'bad')).toThrow(TypeError);
    expect(() => callRaw(isreal, {})).toThrow(TypeError);
  });
});

describe('Issue #1608: MATLAB allunique, numunique, and swapbytes', () => {
  it('implements MATLAB R2025a+ allunique() and numunique() including NaN distinctness and rows mode', () => {
    expect(allunique([1, 2, 3])).toBe(true);
    expect(allunique([9, 2, 9, 5])).toBe(false);
    expect(allunique([5, 8, NaN, NaN])).toBe(true);
    expect(numunique([5, 8, NaN, NaN])).toBe(4);
    expect(numunique([9, 2, 9, 9, 5, 2])).toBe(3);
    expect(numunique([-0, 0])).toBe(1);
    expect(allunique([-0, 0])).toBe(false);
    expect(allunique([])).toBe(true);
    expect(numunique([])).toBe(0);
    expect(allunique(['dog', 'cat', 'dog '])).toBe(true);
    expect(numunique([5, new Complex(5, 0), new Complex(5, 1), new Complex(NaN, 0)])).toBe(3);
    expect(numunique([new BigNumber(2), new BigNumber(2), new BigNumber(NaN)])).toBe(2);
    expect(numunique([new Fraction(1, 2), new Fraction(2, 4), true, 1n])).toBe(3);

    // 'rows' mode
    const rowsUnique = [
      [1, 2],
      [2, 1],
      [3, 4],
    ];
    const rowsDup = [
      [1, 2],
      [3, 4],
      [1, 2],
    ];
    expect(allunique(rowsUnique, 'rows')).toBe(true);
    expect(numunique(rowsUnique, 'rows')).toBe(3);
    expect(allunique(rowsDup, 'rows')).toBe(false);
    expect(numunique(rowsDup, 'rows')).toBe(2);
    expect(
      allunique(
        [
          [1, NaN],
          [1, NaN],
        ],
        'rows'
      )
    ).toBe(true);

    expect(() => allunique([1, 2], 'rows')).toThrow(TypeError);
    expect(() => callRaw(numunique, [1, 2], 'cols')).toThrow(RangeError);
    expect(() => callRaw(allunique, [1, 2], 123)).toThrow(TypeError);
    expect(() => callRaw(allunique, [{}])).toThrow(TypeError);
  });

  it('matches NumPy byteswap() for swapbytes() across TypedArrays, scalars, and nested arrays', () => {
    const r = ref.swapbytes;
    const u16 = new Uint16Array([0x0001, 0x1234, 0xabcd, 0xffff]);
    const i16 = new Int16Array([1, -1, 0x1234, -32768]);
    const u32 = new Uint32Array([0x00000001, 0x12345678, 0xdeadbeef]);
    const i32 = new Int32Array([1, -1, 0x12345678]);
    const f32 = new Float32Array([1.0, -2.5, 3.1415927]);
    const f64 = new Float64Array([0.0, 1.0, -3.5, 1e100]);
    const i64 = new BigInt64Array([1n, 0x0102030405060708n, -1n]);
    const u64 = new BigUint64Array([1n, 0x0102030405060708n]);

    const swU16 = swapbytes(u16);
    expect(swU16).toBeInstanceOf(Uint16Array);
    expect(Array.from(swU16)).toEqual(decodeOracle(r.uint16));
    expect(Array.from(swapbytes(swU16))).toEqual(Array.from(u16));

    expect(Array.from(swapbytes(i16))).toEqual(decodeOracle(r.int16));
    expect(Array.from(swapbytes(u32))).toEqual(decodeOracle(r.uint32));
    expect(Array.from(swapbytes(i32))).toEqual(decodeOracle(r.int32));
    expectDeepMatch(Array.from(swapbytes(f32)), decodeOracle(r.float32));
    expectDeepMatch(Array.from(swapbytes(f64)), decodeOracle(r.float64));
    expect(Array.from(swapbytes(i64)).map(String)).toEqual(r.int64);
    expect(Array.from(swapbytes(u64)).map(String)).toEqual(r.uint64);

    // 1-byte TypedArrays return equal copy
    const u8 = new Uint8Array([1, 2, 255]);
    const swU8 = swapbytes(u8);
    expect(swU8).not.toBe(u8);
    expect(Array.from(swU8)).toEqual([1, 2, 255]);

    // Scalar & nested arrays with explicit dtype
    expect(swapbytes(0x0001, 'uint16')).toBe(0x0100);
    expect(swapbytes(0x12345678, 'uint32')).toBe(0x78563412);
    expect(swapbytes(42, 'int8')).toBe(42);
    expect(swapbytes(200, 'uint8')).toBe(200);
    expect(swapbytes(1, 'int16')).toBe(256);
    expect(swapbytes(1, 'int32')).toBe(0x01000000);
    expect(swapbytes(swapbytes(1.5, 'float32'), 'float32')).toBe(1.5);
    expect(swapbytes(swapbytes(Math.PI), 'float64')).toBe(Math.PI);
    expect(swapbytes(1n, 'int64')).toBe(BigInt((r.int64 as string[])[0]));
    expect(swapbytes(1n, 'uint64')).toBe(BigInt((r.uint64 as string[])[0]));
    expect(swapbytes([1n], 'int64')).toEqual([BigInt((r.int64 as string[])[0])]);
    expect(swapbytes([[0x0001, 0x0002]], 'uint16')).toEqual([[0x0100, 0x0200]]);

    // Errors
    expect(() => callRaw(swapbytes, null)).toThrow(TypeError);
    expect(() => callRaw(swapbytes, 1, 123)).toThrow(TypeError);
    expect(() => callRaw(swapbytes, 1, 'float16')).toThrow(RangeError);
    expect(() => callRaw(swapbytes, 1n, 'uint32')).toThrow(TypeError);
    expect(() => callRaw(swapbytes, [1], 'int64')).toThrow(TypeError);
    expect(() => callRaw(swapbytes, 'abc')).toThrow(TypeError);
  });
});

describe('Issue #1608: Mathcad string utilities & variable inspection', () => {
  it('implements strConcat, num2str, str2num, strlen, substr, search/strSearch, str2vec, vec2str', () => {
    expect(strConcat('hello', ' ', 'world')).toBe('hello world');
    expect(strConcat()).toBe('');
    expect(() => callRaw(strConcat, 'a', 1)).toThrow(TypeError);
    // Existing mathjs matrix concat stays intact
    expect(concat([1, 2], [3, 4])).toEqual([1, 2, 3, 4]);

    expect(num2str(3.14159)).toBe('3.14159');
    expect(num2str(3.14159, 4)).toBe('3.142');
    expect(num2str(-0)).toBe('0');
    expect(num2str(NaN)).toBe('NaN');
    expect(num2str(Infinity)).toBe('Infinity');
    expect(num2str(42n)).toBe('42');
    expect(num2str(42n, 2)).toBe('42');
    expect(num2str(new BigNumber('123.456'), 4)).toBe('123.5');
    expect(num2str(new BigNumber(NaN))).toBe('NaN');
    expect(num2str(new BigNumber(-Infinity))).toBe('-Infinity');
    expect(num2str(new Fraction(3, 4))).toBe('0.75');
    expect(num2str(new Fraction(1, 3), 3)).toBe('0.333');
    expect(num2str(new Complex(3, 4))).toBe('3 + 4i');
    expect(num2str(new Complex(3, -4))).toBe('3 - 4i');
    expect(num2str(new Complex(3, 0))).toBe('3');
    expect(num2str(new Complex(0, 5))).toBe('5i');
    expect(num2str(new Complex(1, NaN))).toBe('1 + NaNi');
    expect(() => callRaw(num2str, '123')).toThrow(TypeError);
    expect(() => num2str(1.5, 0)).toThrow(RangeError);
    expect(() => num2str(1.5, 101)).toThrow(RangeError);

    expect(str2num('42')).toBe(42);
    expect(str2num('  -3.14e-2  ')).toBeCloseTo(-0.0314, 15);
    expect(str2num('Infinity')).toBe(Infinity);
    expect(str2num('-Inf')).toBe(-Infinity);
    expect(str2num('NaN')).toBeNaN();
    expect(() => str2num('')).toThrow(RangeError);
    expect(() => str2num('   ')).toThrow(RangeError);
    expect(() => str2num('abc')).toThrow(RangeError);
    expect(() => str2num('12px')).toThrow(RangeError);
    expect(() => callRaw(str2num, 123)).toThrow(TypeError);

    expect(strlen('MathTS')).toBe(6);
    expect(strlen('')).toBe(0);
    expect(() => callRaw(strlen, 42)).toThrow(TypeError);

    expect(substr('Hello World', 6, 5)).toBe('World');
    expect(substr('abc', 0, 0)).toBe('');
    expect(substr('abc', 10, 5)).toBe('');
    expect(() => substr('abc', -1, 2)).toThrow(RangeError);
    expect(() => substr('abc', 0, -1)).toThrow(RangeError);
    expect(() => callRaw(substr, 123, 0, 1)).toThrow(TypeError);

    expect(search('abracadabra', 'abra')).toBe(0);
    expect(search('abracadabra', 'abra', 1)).toBe(7);
    expect(search('abracadabra', 'xyz')).toBe(-1);
    expect(search('abc', 'a', 10)).toBe(-1);
    expect(strSearch('hello', 'lo')).toBe(3);
    expect(() => search('abc', 'a', -1)).toThrow(RangeError);
    expect(() => callRaw(search, 123, 'a')).toThrow(TypeError);
    expect(() => callRaw(search, 'abc', 123)).toThrow(TypeError);

    const codes = str2vec('MathTS');
    expect(codes).toEqual([77, 97, 116, 104, 84, 83]);
    expect(vec2str(codes)).toBe('MathTS');
    expect(str2vec('')).toEqual([]);
    expect(vec2str([])).toBe('');
    expect(vec2str(new Uint16Array(codes))).toBe('MathTS');
    expect(vec2str(DenseMatrix.fromArray([codes]))).toBe('MathTS');
    expect(() => callRaw(str2vec, 123)).toThrow(TypeError);
    expect(() => callRaw(vec2str, 65)).toThrow(TypeError);
    expect(() =>
      vec2str([
        [65, 66],
        [67, 68],
      ])
    ).toThrow(RangeError);
    expect(() => vec2str([65.5])).toThrow(RangeError);
    expect(() => vec2str([-1])).toThrow(RangeError);
    expect(() => vec2str([70000])).toThrow(RangeError);
    expect(() => callRaw(vec2str, ['A'])).toThrow(TypeError);
  });

  it('implements Mathcad getVariables() and hasVariables() on strings and MathNode ASTs without breaking variables()', () => {
    expect(getVariables('x^2 + 2*y + sin(z) + pi')).toEqual(['x', 'y', 'z']);
    expect(getVariables('erf(alpha) + customFn(beta, 1e-3) + tau')).toEqual(['alpha', 'beta']);
    expect(getVariables('2 + 3 * pi + cos(0)')).toEqual([]);
    expect(getVariables('')).toEqual([]);
    expect(getVariables('"hello" + x')).toEqual(['x']);
    expect(hasVariables('x + 1')).toBe(true);
    expect(hasVariables('2 * pi + sin(1)')).toBe(false);

    // MathNode AST input
    const node = parse('a * sin(b) + pi * c');
    expect(getVariables(node)).toEqual(['a', 'b', 'c']);
    expect(hasVariables(node)).toBe(true);
    expect(hasVariables(parse('2 + pi'))).toBe(false);

    expect(() => callRaw(getVariables, 123)).toThrow(TypeError);
    expect(() => callRaw(hasVariables, null)).toThrow(TypeError);

    // Existing CAS variables() stays untouched
    expect(variables('x^2 + 2*y + sin(z)')).toEqual(['x', 'y', 'z']);
  });
});
