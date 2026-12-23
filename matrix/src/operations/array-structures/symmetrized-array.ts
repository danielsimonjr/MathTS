/**
 * Arrays with a permutation symmetry (#1704): Wolfram `SymmetrizedArray`, `Symmetrize` and
 * `TensorWedge`. Axes and indices start at 0.
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  flatToNested,
  pageRowMajorStrides,
  pageShapeSize,
  readNdComplex,
  type PageArrayInput,
  type PageNdComplexBuffer,
} from '../batched-page/tensor-bridge.js';
import { requireNonNegInt } from '../special-matrices/matrix-input.js';

/** Name of a symmetry under every permutation of a set of axes. */
export type SlotSymmetryName =
  'Symmetric' | 'Antisymmetric' | 'Hermitian' | 'Antihermitian' | 'ZeroSymmetric';

/** A symmetry of the listed axes. The symmetry objects of the tensor package have this shape. */
export interface SlotSymmetry {
  /** Name of the symmetry. */
  readonly kind: SlotSymmetryName;
  /** The axes, counted from 0. */
  readonly slots: readonly number[];
}

/**
 * One generator of a symmetry group:
 * `T[i[perm[0]], i[perm[1]], …] = sign · T[i[0], i[1], …]`, conjugated when `conjugate` is true.
 */
export interface PermutationSymmetry {
  /** The permutation of the axes. */
  readonly perm: readonly number[];
  /** The sign. */
  readonly sign: 1 | -1;
  /** Whether the generator conjugates the entry. */
  readonly conjugate?: boolean;
}

/** A symmetry: a name for all axes, one symmetry, or a list whose generated group applies. */
export type ArraySymmetry =
  | SlotSymmetryName
  | SlotSymmetry
  | PermutationSymmetry
  | readonly (SlotSymmetry | PermutationSymmetry)[];

/** A rule of {@link SymmetrizedArray}: the entry at an index. */
export interface SymmetrizedRule {
  /** The index, counted from 0. */
  readonly index: readonly number[];
  /** The entry. */
  readonly value: number | Complex;
}

/** An array stored as its independent entries, made by {@link SymmetrizedArray}. */
export interface SymmetrizedArrayObject {
  /** Discriminant tag `'SymmetrizedArray'`. */
  readonly kind: 'SymmetrizedArray';
  /** The dimensions. */
  readonly dims: readonly number[];
  /** The symmetry as given. */
  readonly symmetry: ArraySymmetry;
  /** The nonzero independent entries, in lexicographic order of the index. */
  readonly rules: readonly SymmetrizedRule[];
  /** The entry at an index. */
  get: (index: readonly number[]) => number | Complex;
  /** The full nested array. */
  toArray: () => unknown;
}

interface GroupElement {
  perm: number[];
  sign: 1 | -1;
  conjugate: boolean;
}

/** Largest group that the functions enumerate: every permutation of 9 axes. */
const GROUP_LIMIT = 362_880;

function generatorsOf(
  fn: string,
  symmetry: ArraySymmetry,
  dims: readonly number[]
): { zero: boolean; generators: GroupElement[] } {
  const rank = dims.length;
  const all = dims.map((_, k) => k);
  const list: readonly (SlotSymmetry | PermutationSymmetry)[] =
    typeof symmetry === 'string'
      ? [{ kind: symmetry, slots: all }]
      : Array.isArray(symmetry)
        ? (symmetry as readonly (SlotSymmetry | PermutationSymmetry)[])
        : [symmetry as SlotSymmetry | PermutationSymmetry];
  const generators: GroupElement[] = [];
  const add = (perm: number[], sign: 1 | -1, conjugate: boolean): void => {
    perm.forEach((p, k) => {
      if (dims[p] !== dims[k]) {
        throw new RangeError(
          `${fn}: the symmetry exchanges the axes ${k} and ${p}, which have the dimensions ${dims[k]} and ${dims[p]}`
        );
      }
    });
    generators.push({ perm, sign, conjugate });
  };
  let zero = false;
  for (const item of list) {
    if (typeof item !== 'object' || item === null) {
      throw new TypeError(`${fn}: a symmetry must be a name or an object`);
    }
    if ('perm' in item) {
      const sorted = [...item.perm].sort((a, b) => a - b);
      if (item.perm.length !== rank || sorted.some((p, k) => p !== k)) {
        throw new RangeError(`${fn}: perm must be a permutation of the ${rank} axes from 0`);
      }
      if (item.sign !== 1 && item.sign !== -1) {
        throw new RangeError(`${fn}: sign must be 1 or -1`);
      }
      add([...item.perm], item.sign, item.conjugate === true);
      continue;
    }
    const { kind, slots } = item;
    for (const slot of slots) {
      if (requireNonNegInt(fn, 'slot', slot) >= rank) {
        throw new RangeError(`${fn}: slot ${slot} is out of bounds for rank ${rank}`);
      }
    }
    if (new Set(slots).size !== slots.length) {
      throw new RangeError(`${fn}: the slots must be distinct`);
    }
    if (kind === 'ZeroSymmetric') {
      zero = true;
      continue;
    }
    if (
      kind !== 'Symmetric' &&
      kind !== 'Antisymmetric' &&
      kind !== 'Hermitian' &&
      kind !== 'Antihermitian'
    ) {
      throw new RangeError(`${fn}: unknown symmetry ${String(kind)}`);
    }
    for (let k = 0; k + 1 < slots.length; k++) {
      const perm = [...all];
      perm[slots[k]] = slots[k + 1];
      perm[slots[k + 1]] = slots[k];
      add(
        perm,
        kind === 'Antisymmetric' || kind === 'Antihermitian' ? -1 : 1,
        kind === 'Hermitian' || kind === 'Antihermitian'
      );
    }
  }
  return { zero, generators };
}

/** Every element of the group that the generators give, the identity first. */
function groupOf(fn: string, rank: number, generators: readonly GroupElement[]): GroupElement[] {
  const identity: GroupElement = {
    perm: Array.from({ length: rank }, (_, k) => k),
    sign: 1,
    conjugate: false,
  };
  const key = (g: GroupElement): string => `${g.perm.join(',')};${g.sign};${g.conjugate}`;
  const seen = new Set([key(identity)]);
  const group = [identity];
  for (let head = 0; head < group.length; head++) {
    for (const g of generators) {
      const next: GroupElement = {
        perm: g.perm.map((p) => group[head].perm[p]),
        sign: (group[head].sign * g.sign) as 1 | -1,
        conjugate: group[head].conjugate !== g.conjugate,
      };
      const k = key(next);
      if (seen.has(k)) continue;
      if (group.length >= GROUP_LIMIT) {
        throw new RangeError(`${fn}: the symmetry group has more than ${GROUP_LIMIT} elements`);
      }
      seen.add(k);
      group.push(next);
    }
  }
  return group;
}

/** Position of the image of an index under a group element. */
function imageOf(index: readonly number[], g: GroupElement, strides: readonly number[]): number {
  let at = 0;
  for (let k = 0; k < index.length; k++) at += index[g.perm[k]] * strides[k];
  return at;
}

function indexAt(flat: number, dims: readonly number[], strides: readonly number[]): number[] {
  return dims.map((d, k) => Math.floor(flat / strides[k]) % d);
}

function parts(fn: string, value: unknown): [number, number] {
  if (typeof value === 'number') return [value, 0];
  if (isComplex(value)) return [value.re, value.im];
  throw new TypeError(`${fn}: an entry must be a number or a Complex`);
}

/** Wrap full data that has the symmetry. */
function symmetrizedObject(
  dims: readonly number[],
  symmetry: ArraySymmetry,
  re: Float64Array,
  im: Float64Array,
  complex: boolean,
  group: readonly GroupElement[]
): SymmetrizedArrayObject {
  const fn = 'SymmetrizedArray';
  const strides = pageRowMajorStrides(dims);
  const entry = (at: number): number | Complex => (complex ? new Complex(re[at], im[at]) : re[at]);
  const rules: SymmetrizedRule[] = [];
  const seen = new Uint8Array(re.length);
  for (let at = 0; at < re.length; at++) {
    if (seen[at] === 1 || (re[at] === 0 && im[at] === 0)) continue;
    const index = indexAt(at, dims, strides);
    for (const g of group) seen[imageOf(index, g, strides)] = 1;
    rules.push({ index, value: entry(at) });
  }
  return {
    kind: 'SymmetrizedArray',
    dims: [...dims],
    symmetry,
    rules,
    get: (index) => {
      if (index.length !== dims.length) {
        throw new RangeError(`${fn}: the index must have ${dims.length} entries`);
      }
      index.forEach((i, k) => {
        if (requireNonNegInt(fn, 'index', i) >= dims[k]) {
          throw new RangeError(`${fn}: index ${i} is out of bounds for the dimension ${dims[k]}`);
        }
      });
      return entry(index.reduce((s, i, k) => s + i * strides[k], 0));
    },
    toArray: () =>
      flatToNested(
        dims,
        Array.from(re, (_, at) => entry(at))
      ),
  };
}

/**
 * An array with a symmetry, from some of its entries (Wolfram `SymmetrizedArray[rules, dims, sym]`).
 * Each rule sets every entry that the symmetry derives from it. The other entries are zero.
 *
 * @param rules - The entries, `{ index, value }`.
 * @param dims - The dimensions.
 * @param symmetry - The symmetry. Default `'Symmetric'` in all axes.
 * @returns An object with the independent entries, `get(index)` and `toArray()`.
 * @throws RangeError when an index is out of bounds, the symmetry does not fit the dimensions, or
 *   the rules contradict the symmetry or each other.
 * @example
 * SymmetrizedArray([{ index: [0, 1], value: 3 }], [2, 2], 'Antisymmetric').toArray()
 * // [[0, 3], [-3, 0]]
 */
export function SymmetrizedArray(
  rules: readonly SymmetrizedRule[],
  dims: readonly number[],
  symmetry: ArraySymmetry = 'Symmetric'
): SymmetrizedArrayObject {
  const fn = 'SymmetrizedArray';
  if (!Array.isArray(rules)) throw new TypeError(`${fn}: rules must be an array`);
  if (!Array.isArray(dims)) throw new TypeError(`${fn}: dims must be an array`);
  dims.forEach((d) => requireNonNegInt(fn, 'dimension', d));
  const { zero, generators } = generatorsOf(fn, symmetry, dims);
  const group = groupOf(fn, dims.length, generators);
  const strides = pageRowMajorStrides(dims);
  const size = pageShapeSize(dims);
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  const set = new Uint8Array(size);
  let complex = false;
  for (const { index, value } of rules as readonly SymmetrizedRule[]) {
    const [a, b] = parts(fn, value);
    if (!Array.isArray(index) || index.length !== dims.length) {
      throw new RangeError(`${fn}: an index must have ${dims.length} entries`);
    }
    index.forEach((i: number, k: number) => {
      if (requireNonNegInt(fn, 'index', i) >= dims[k]) {
        throw new RangeError(`${fn}: index ${i} is out of bounds for the dimension ${dims[k]}`);
      }
    });
    complex ||= typeof value !== 'number';
    for (const g of group) {
      const at = imageOf(index, g, strides);
      const x = g.sign * a;
      const y = (g.conjugate ? -g.sign : g.sign) * b;
      if ((set[at] === 1 && (re[at] !== x || im[at] !== y)) || (zero && (x !== 0 || y !== 0))) {
        throw new RangeError(
          `${fn}: the value at [${index.join(', ')}] contradicts the symmetry or another rule`
        );
      }
      set[at] = 1;
      // Adding 0 keeps a negative zero out of the array.
      re[at] = x + 0;
      im[at] = y + 0;
    }
  }
  return symmetrizedObject(dims, symmetry, re, im, complex, group);
}

/** Average of an array over the group: the projection on the arrays with the symmetry. */
function project(
  fn: string,
  T: PageNdComplexBuffer,
  symmetry: ArraySymmetry,
  factor = 1
): SymmetrizedArrayObject {
  const { shape: dims } = T;
  const { zero, generators } = generatorsOf(fn, symmetry, dims);
  const group = groupOf(fn, dims.length, generators);
  const strides = pageRowMajorStrides(dims);
  const re = new Float64Array(T.re.length);
  const im = new Float64Array(T.re.length);
  if (!zero) {
    const done = new Uint8Array(T.re.length);
    for (let at = 0; at < re.length; at++) {
      if (done[at] === 1) continue;
      const index = indexAt(at, dims, strides);
      const images = group.map((g) => imageOf(index, g, strides));
      let x = 0;
      let y = 0;
      images.forEach((image, k) => {
        const { sign, conjugate } = group[k];
        x += sign * T.re[image];
        y += (conjugate ? -sign : sign) * T.im[image];
      });
      x = (x * factor) / group.length;
      y = (y * factor) / group.length;
      images.forEach((image, k) => {
        const { sign, conjugate } = group[k];
        re[image] = sign * x + 0;
        im[image] = (conjugate ? -sign : sign) * y + 0;
        done[image] = 1;
      });
    }
  }
  return symmetrizedObject(dims, symmetry, re, im, T.isComplex, group);
}

/**
 * The part of an array that has a symmetry (Wolfram `Symmetrize[tensor, sym]`): the average over the
 * symmetry group, with signs and conjugation.
 *
 * @param tensor - A nested array, `DenseMatrix` or `Tensor`, real or complex.
 * @param symmetry - The symmetry. Default `'Symmetric'` in all axes.
 * @returns A symmetrized array object.
 * @throws RangeError when the symmetry does not fit the dimensions.
 * @example
 * Symmetrize([[1, 2], [4, 3]]).toArray() // [[1, 3], [3, 3]]
 */
export function Symmetrize(
  tensor: PageArrayInput,
  symmetry: ArraySymmetry = 'Symmetric'
): SymmetrizedArrayObject {
  return project('Symmetrize', readNdComplex('Symmetrize', tensor), symmetry);
}

function factorial(n: number): number {
  let f = 1;
  for (let k = 2; k <= n; k++) f *= k;
  return f;
}

/**
 * Wedge product of arrays (Wolfram `TensorWedge[T1, T2, …]`): the antisymmetric part of the tensor
 * product, times `(r1 + r2 + …)! / (r1! r2! …)` for factors with the ranks `r1, r2, …`.
 *
 * @param tensors - Arrays whose axes all have one dimension. An argument that is not antisymmetric
 *   counts as its antisymmetric part. A number is an array of rank 0.
 * @returns A symmetrized array object with an antisymmetric symmetry.
 * @throws RangeError when there is no argument or the dimensions differ.
 * @example
 * TensorWedge([1, 0], [0, 1]).toArray() // [[0, 1], [-1, 0]]
 */
export function TensorWedge(
  ...tensors: readonly (PageArrayInput | SymmetrizedArrayObject | number)[]
): SymmetrizedArrayObject {
  const fn = 'TensorWedge';
  if (tensors.length === 0) throw new RangeError(`${fn}: at least one array is necessary`);
  let shape: number[] = [];
  let re = Float64Array.of(1);
  let im = Float64Array.of(0);
  let complex = false;
  let divisor = 1;
  for (const input of tensors) {
    if (typeof input === 'number') {
      re = re.map((x) => x * input);
      im = im.map((x) => x * input);
      continue;
    }
    const dense =
      typeof input === 'object' && 'kind' in input && input.kind === 'SymmetrizedArray'
        ? input.toArray()
        : input;
    const T = readNdComplex(fn, dense);
    divisor *= factorial(T.shape.length);
    shape = [...shape, ...T.shape];
    complex ||= T.isComplex;
    const m = T.re.length;
    const nextRe = new Float64Array(re.length * m);
    const nextIm = new Float64Array(re.length * m);
    for (let i = 0; i < re.length; i++) {
      for (let j = 0; j < m; j++) {
        nextRe[i * m + j] = re[i] * T.re[j] - im[i] * T.im[j];
        nextIm[i * m + j] = re[i] * T.im[j] + im[i] * T.re[j];
      }
    }
    re = nextRe;
    im = nextIm;
  }
  return project(
    fn,
    { shape, re, im, isComplex: complex, kind: 'array' },
    'Antisymmetric',
    factorial(shape.length) / divisor
  );
}
