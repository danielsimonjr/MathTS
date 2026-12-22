/**
 * Wolfram Language-aligned tensor symmetry descriptors and symmetrized
 * component operations for `@danielsimonjr/mathts-tensor` (#1708):
 *
 * - Symmetry descriptor classes & factories:
 *   `Symmetric` / `symmetric`, `Antisymmetric` / `antisymmetric`,
 *   `Hermitian` / `hermitian`, `Antihermitian` / `antihermitian`,
 *   `ZeroSymmetric` / `zeroSymmetric`.
 * - Operations:
 *   `tensorSymmetry`, `symmetrizedIndependentComponents`,
 *   `symmetrizedDependentComponents`, `symmetrizedArrayRules`,
 *   `symmetrizedReplacePart`.
 *
 * All slot indices follow MathTS / NumPy 0-based axis conventions
 * (Wolfram's 1-based `{1, 2}` corresponds to 0-based `[0, 1]`).
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import { Tensor } from '../../Tensor.js';
import {
  isComplexDtype,
  isFloatDtype,
  readLogicalElement,
  scalarToNumber,
  writeLogicalElement,
  type TensorScalarInput,
  type TensorScalarValue,
} from '../../dtype-core.js';

/** A single slot-permutation symmetry generator on a rank-r tensor (0-based axes). */
export interface TensorSymmetryGenerator {
  /** Permutation `perm` of `[0..rank-1]`: `T[i_{perm[0]}, ...] = sign * conj?(T[i_0, ...])`. */
  readonly perm: ReadonlyArray<number>;
  /** Sign factor under this permutation (`+1` or `-1`). */
  readonly sign: 1 | -1;
  /** Whether applying this generator takes the complex conjugate (default `false`). */
  readonly conjugate?: boolean;
}

function validateSlots(slots: ReadonlyArray<number>, name: string, allowEmpty: boolean): number[] {
  if (!Array.isArray(slots)) {
    throw new TypeError(`${name}: slots must be an array of non-negative integers`);
  }
  if (!allowEmpty && slots.length === 0) {
    throw new RangeError(`${name}: slots cannot be empty`);
  }
  const seen = new Set<number>();
  const out: number[] = [];
  for (const s of slots) {
    if (typeof s !== 'number' || !Number.isInteger(s) || s < 0) {
      throw new RangeError(`${name}: slot indices must be non-negative integers, got ${String(s)}`);
    }
    if (seen.has(s)) {
      throw new RangeError(`${name}: duplicate slot index ${s}`);
    }
    seen.add(s);
    out.push(s);
  }
  out.sort((a, b) => a - b);
  return out;
}

/**
 * Total symmetry under permutations of the specified 0-based tensor slots
 * (Wolfram `Symmetric[slots]`).
 */
export class Symmetric {
  readonly kind = 'Symmetric' as const;
  readonly slots: ReadonlyArray<number>;

  constructor(slots: ReadonlyArray<number>) {
    this.slots = validateSlots(slots, 'Symmetric', false);
  }

  /** Structural equality with another symmetry descriptor. */
  equals(other: unknown): boolean {
    return (
      other instanceof Symmetric &&
      other.slots.length === this.slots.length &&
      other.slots.every((s, i) => s === this.slots[i])
    );
  }

  toString(): string {
    return `Symmetric([${this.slots.join(', ')}])`;
  }
}

/**
 * Total antisymmetry under permutations of the specified 0-based tensor slots
 * (Wolfram `Antisymmetric[slots]`).
 */
export class Antisymmetric {
  readonly kind = 'Antisymmetric' as const;
  readonly slots: ReadonlyArray<number>;

  constructor(slots: ReadonlyArray<number>) {
    this.slots = validateSlots(slots, 'Antisymmetric', false);
  }

  /** Structural equality with another symmetry descriptor. */
  equals(other: unknown): boolean {
    return (
      other instanceof Antisymmetric &&
      other.slots.length === this.slots.length &&
      other.slots.every((s, i) => s === this.slots[i])
    );
  }

  toString(): string {
    return `Antisymmetric([${this.slots.join(', ')}])`;
  }
}

/**
 * Hermitian (conjugate-symmetric) symmetry under permutations of the specified
 * 0-based tensor slots (Wolfram `Hermitian[slots]`).
 */
export class Hermitian {
  readonly kind = 'Hermitian' as const;
  readonly slots: ReadonlyArray<number>;

  constructor(slots: ReadonlyArray<number>) {
    this.slots = validateSlots(slots, 'Hermitian', false);
  }

  /** Structural equality with another symmetry descriptor. */
  equals(other: unknown): boolean {
    return (
      other instanceof Hermitian &&
      other.slots.length === this.slots.length &&
      other.slots.every((s, i) => s === this.slots[i])
    );
  }

  toString(): string {
    return `Hermitian([${this.slots.join(', ')}])`;
  }
}

/**
 * Antihermitian (conjugate-antisymmetric) symmetry under permutations of the
 * specified 0-based tensor slots (Wolfram `Antihermitian[slots]`).
 */
export class Antihermitian {
  readonly kind = 'Antihermitian' as const;
  readonly slots: ReadonlyArray<number>;

  constructor(slots: ReadonlyArray<number>) {
    this.slots = validateSlots(slots, 'Antihermitian', false);
  }

  /** Structural equality with another symmetry descriptor. */
  equals(other: unknown): boolean {
    return (
      other instanceof Antihermitian &&
      other.slots.length === this.slots.length &&
      other.slots.every((s, i) => s === this.slots[i])
    );
  }

  toString(): string {
    return `Antihermitian([${this.slots.join(', ')}])`;
  }
}

/**
 * Zero symmetry declaring every tensor component identically zero
 * (Wolfram `ZeroSymmetric[slots]`).
 */
export class ZeroSymmetric {
  readonly kind = 'ZeroSymmetric' as const;
  readonly slots: ReadonlyArray<number>;

  constructor(slots: ReadonlyArray<number> = []) {
    this.slots = validateSlots(slots, 'ZeroSymmetric', true);
  }

  /** Structural equality with another symmetry descriptor. */
  equals(other: unknown): boolean {
    return (
      other instanceof ZeroSymmetric &&
      other.slots.length === this.slots.length &&
      other.slots.every((s, i) => s === this.slots[i])
    );
  }

  toString(): string {
    return `ZeroSymmetric([${this.slots.join(', ')}])`;
  }
}

/** Factory for {@link Symmetric}. */
export function symmetric(slots: ReadonlyArray<number>): Symmetric {
  return new Symmetric(slots);
}

/** Factory for {@link Antisymmetric}. */
export function antisymmetric(slots: ReadonlyArray<number>): Antisymmetric {
  return new Antisymmetric(slots);
}

/** Factory for {@link Hermitian}. */
export function hermitian(slots: ReadonlyArray<number>): Hermitian {
  return new Hermitian(slots);
}

/** Factory for {@link Antihermitian}. */
export function antihermitian(slots: ReadonlyArray<number>): Antihermitian {
  return new Antihermitian(slots);
}

/** Factory for {@link ZeroSymmetric}. */
export function zeroSymmetric(slots: ReadonlyArray<number> = []): ZeroSymmetric {
  return new ZeroSymmetric(slots);
}

/** Atomic tensor symmetry item (one descriptor or explicit generator). */
export type AtomicTensorSymmetry =
  Symmetric | Antisymmetric | Hermitian | Antihermitian | ZeroSymmetric | TensorSymmetryGenerator;

/** General tensor symmetry specification (single descriptor, generator, or composite list). */
export type TensorSymmetrySpec = AtomicTensorSymmetry | ReadonlyArray<AtomicTensorSymmetry>;

/** A dependent component in a symmetry orbit returned by {@link symmetrizedDependentComponents}. */
export interface SymmetrizedDependentComponent {
  /** 0-based multi-index of the dependent component. */
  readonly index: ReadonlyArray<number>;
  /** Sign multiplier (`+1` or `-1`) relative to the reference component. */
  readonly sign: 1 | -1;
  /** Whether the dependent component equals the complex conjugate of the reference. */
  readonly conjugate: boolean;
}

/** Single canonical component rule returned by {@link symmetrizedArrayRules} or accepted by {@link symmetrizedReplacePart}. */
export interface SymmetrizedArrayRule {
  /** 0-based multi-index. */
  readonly index: ReadonlyArray<number>;
  /** Logical component value. */
  readonly value: TensorScalarValue;
}

/** Replacement rule accepted by {@link symmetrizedReplacePart}. */
export interface SymmetrizedReplaceRule {
  /** 0-based multi-index (canonical or non-canonical). */
  readonly index: ReadonlyArray<number>;
  /** New logical value to assign (propagated across its symmetry orbit). */
  readonly value: TensorScalarInput;
}

/** Options for {@link tensorSymmetry} and {@link symmetrizedArrayRules}. */
export interface TensorSymmetryOptions {
  /** Absolute tolerance for floating-point/complex equality checks (default `1e-12` for floats, `0` for ints/bool). */
  readonly tolerance?: number;
}

interface InternalGenerator {
  readonly perm: number[];
  readonly sign: 1 | -1;
  readonly conjugate: boolean;
}

function isSymmetryGenerator(item: unknown): item is TensorSymmetryGenerator {
  return (
    typeof item === 'object' &&
    item !== null &&
    'perm' in item &&
    'sign' in item &&
    Array.isArray((item as { perm: unknown }).perm)
  );
}

function validateGeneratorPerm(
  perm: ReadonlyArray<number>,
  rank: number,
  opName: string
): number[] {
  if (perm.length !== rank) {
    throw new RangeError(
      `${opName}: generator permutation length ${perm.length} does not match rank ${rank}`
    );
  }
  const seen = new Array<boolean>(rank).fill(false);
  const out: number[] = [];
  for (const p of perm) {
    if (typeof p !== 'number' || !Number.isInteger(p) || p < 0 || p >= rank) {
      throw new RangeError(`${opName}: generator axis ${String(p)} out of bounds for rank ${rank}`);
    }
    if (seen[p]) {
      throw new RangeError(`${opName}: generator [${perm}] is not a valid permutation`);
    }
    seen[p] = true;
    out.push(p);
  }
  return out;
}

/**
 * Compile any {@link TensorSymmetrySpec} into a flat list of slot-permutation
 * generators for a tensor of rank `rank` (and optional `dims` for dimension compatibility checks).
 */
export function compileSymmetryGenerators(
  sym: TensorSymmetrySpec,
  rank: number,
  dims: ReadonlyArray<number> | undefined,
  opName: string
): { isZero: boolean; generators: InternalGenerator[] } {
  const items: ReadonlyArray<AtomicTensorSymmetry> = Array.isArray(sym) ? sym : [sym];
  const generators: InternalGenerator[] = [];

  for (const item of items) {
    if (item instanceof ZeroSymmetric) {
      for (const s of item.slots) {
        if (s >= rank) {
          throw new RangeError(`${opName}: ZeroSymmetric slot ${s} out of bounds for rank ${rank}`);
        }
      }
      return { isZero: true, generators: [] };
    }
    if (
      item instanceof Symmetric ||
      item instanceof Antisymmetric ||
      item instanceof Hermitian ||
      item instanceof Antihermitian
    ) {
      const slots = item.slots;
      for (const s of slots) {
        if (s >= rank) {
          throw new RangeError(`${opName}: ${item.kind} slot ${s} out of bounds for rank ${rank}`);
        }
      }
      if (dims !== undefined && slots.length >= 2) {
        const refDim = dims[slots[0]!]!;
        for (let i = 1; i < slots.length; i++) {
          if (dims[slots[i]!] !== refDim) {
            throw new RangeError(
              `${opName}: ${item.kind} slots [${slots}] have incompatible dimensions (${refDim} vs ${dims[slots[i]!]})`
            );
          }
        }
      }
      const sign: 1 | -1 = item instanceof Antisymmetric || item instanceof Antihermitian ? -1 : 1;
      const conjugate = item instanceof Hermitian || item instanceof Antihermitian;
      for (let i = 0; i + 1 < slots.length; i++) {
        const perm = Array.from({ length: rank }, (_, k) => k);
        const a = slots[i]!;
        const b = slots[i + 1]!;
        perm[a] = b;
        perm[b] = a;
        generators.push({ perm, sign, conjugate });
      }
      continue;
    }
    if (isSymmetryGenerator(item)) {
      const perm = validateGeneratorPerm(item.perm, rank, opName);
      if (item.sign !== 1 && item.sign !== -1) {
        throw new TypeError(`${opName}: generator sign must be 1 or -1, got ${String(item.sign)}`);
      }
      if (dims !== undefined) {
        for (let k = 0; k < rank; k++) {
          if (dims[k] !== dims[perm[k]!]) {
            throw new RangeError(
              `${opName}: generator maps axis ${k} (dim ${dims[k]}) to axis ${perm[k]} (dim ${dims[perm[k]!]})`
            );
          }
        }
      }
      generators.push({ perm, sign: item.sign, conjugate: Boolean(item.conjugate) });
      continue;
    }
    throw new TypeError(`${opName}: invalid symmetry specification`);
  }

  return { isZero: false, generators };
}

interface OrbitInfo {
  readonly isZero: boolean;
  readonly mustBeReal: boolean;
  readonly mustBeImaginary: boolean;
  readonly entries: SymmetrizedDependentComponent[];
  readonly canonicalKey: string;
}

function compareTuples(a: ReadonlyArray<number>, b: ReadonlyArray<number>): number {
  for (let i = 0; i < a.length; i++) {
    const diff = a[i]! - b[i]!;
    if (diff !== 0) return diff;
  }
  return 0;
}

function computeOrbit(
  start: ReadonlyArray<number>,
  generators: ReadonlyArray<InternalGenerator>
): OrbitInfo {
  const rank = start.length;
  const visited = new Map<string, { index: number[]; sign: 1 | -1; conjugate: boolean }>();
  const startCopy = [...start];
  const startKey = startCopy.join(',');
  visited.set(startKey, { index: startCopy, sign: 1, conjugate: false });
  const queue: Array<{ index: number[]; sign: 1 | -1; conjugate: boolean }> = [
    { index: startCopy, sign: 1, conjugate: false },
  ];

  let isZero = false;
  let mustBeReal = false;
  let mustBeImaginary = false;

  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head]!;
    for (const g of generators) {
      const next = new Array<number>(rank);
      for (let k = 0; k < rank; k++) next[k] = cur.index[g.perm[k]!]!;
      const nextSign: 1 | -1 = (cur.sign * g.sign) as 1 | -1;
      const nextConj = cur.conjugate !== g.conjugate;
      const key = next.join(',');
      const prev = visited.get(key);
      if (prev === undefined) {
        const rec = { index: next, sign: nextSign, conjugate: nextConj };
        visited.set(key, rec);
        queue.push(rec);
      } else if (prev.conjugate === nextConj) {
        if (prev.sign !== nextSign) {
          isZero = true;
        }
      } else {
        if (prev.sign === nextSign) mustBeReal = true;
        else mustBeImaginary = true;
      }
    }
  }

  if (mustBeReal && mustBeImaginary) isZero = true;
  if (isZero) {
    return {
      isZero: true,
      mustBeReal: false,
      mustBeImaginary: false,
      entries: [],
      canonicalKey: '',
    };
  }

  const entries: SymmetrizedDependentComponent[] = [...visited.values()]
    .sort((a, b) => compareTuples(a.index, b.index))
    .map((e) => ({ index: e.index, sign: e.sign, conjugate: e.conjugate }));
  const canonicalKey = entries[0]!.index.join(',');
  return { isZero: false, mustBeReal, mustBeImaginary, entries, canonicalKey };
}

function validateDims(dims: ReadonlyArray<number>, opName: string): number[] {
  if (!Array.isArray(dims)) {
    throw new TypeError(`${opName}: dims must be an array of non-negative integers`);
  }
  const out: number[] = [];
  for (const d of dims) {
    if (typeof d !== 'number' || !Number.isInteger(d) || d < 0) {
      throw new RangeError(`${opName}: dimensions must be non-negative integers, got ${String(d)}`);
    }
    out.push(d);
  }
  return out;
}

/**
 * Return the lexicographically sorted list of independent canonical component
 * positions for a tensor of shape `dims` with symmetry `sym`
 * (Wolfram `SymmetrizedIndependentComponents[dims, sym]`).
 */
export function symmetrizedIndependentComponents(
  dims: ReadonlyArray<number>,
  sym: TensorSymmetrySpec
): number[][] {
  const validDims = validateDims(dims, 'symmetrizedIndependentComponents');
  const rank = validDims.length;
  const { isZero, generators } = compileSymmetryGenerators(
    sym,
    rank,
    validDims,
    'symmetrizedIndependentComponents'
  );
  if (isZero) return [];
  const totalSize = Tensor.sizeOf(validDims);
  if (totalSize === 0) return [];
  if (rank === 0) return [[]];

  const seenKeys = new Set<string>();
  const independent: number[][] = [];
  const coords = new Array<number>(rank).fill(0);

  for (let n = 0; n < totalSize; n++) {
    const key = coords.join(',');
    if (!seenKeys.has(key)) {
      const orbit = computeOrbit(coords, generators);
      if (!orbit.isZero) {
        independent.push([...orbit.entries[0]!.index]);
        for (const entry of orbit.entries) {
          seenKeys.add(entry.index.join(','));
        }
      } else {
        seenKeys.add(key);
      }
    }
    for (let k = rank - 1; k >= 0; k--) {
      if (++coords[k]! < validDims[k]!) break;
      coords[k] = 0;
    }
  }

  return independent;
}

/**
 * Return all component positions related by `sym` to `pos`, together with their
 * sign (`+1` or `-1`) and conjugation flags
 * (Wolfram `SymmetrizedDependentComponents[pos, sym]`).
 *
 * Returns `[]` if `pos` is forced to be identically zero under `sym`.
 */
export function symmetrizedDependentComponents(
  pos: ReadonlyArray<number>,
  sym: TensorSymmetrySpec,
  dims?: ReadonlyArray<number>
): SymmetrizedDependentComponent[] {
  if (!Array.isArray(pos)) {
    throw new TypeError('symmetrizedDependentComponents: pos must be an array of integers');
  }
  const rank = pos.length;
  for (let k = 0; k < rank; k++) {
    const p = pos[k]!;
    if (typeof p !== 'number' || !Number.isInteger(p) || p < 0) {
      throw new RangeError(
        `symmetrizedDependentComponents: index at axis ${k} must be a non-negative integer, got ${String(p)}`
      );
    }
  }
  const validDims =
    dims !== undefined ? validateDims(dims, 'symmetrizedDependentComponents') : undefined;
  if (validDims !== undefined) {
    if (validDims.length !== rank) {
      throw new RangeError(
        `symmetrizedDependentComponents: pos length ${rank} does not match dims rank ${validDims.length}`
      );
    }
    for (let k = 0; k < rank; k++) {
      if (pos[k]! >= validDims[k]!) {
        throw new RangeError(
          `symmetrizedDependentComponents: index ${pos[k]} out of bounds for axis ${k} with size ${validDims[k]}`
        );
      }
    }
  }

  const { isZero, generators } = compileSymmetryGenerators(
    sym,
    rank,
    validDims,
    'symmetrizedDependentComponents'
  );
  if (isZero) return [];
  const orbit = computeOrbit(pos, generators);
  return orbit.isZero ? [] : orbit.entries;
}

function scalarAbs(v: TensorScalarValue): number {
  if (isComplex(v)) return Math.hypot(v.re, v.im);
  if (typeof v === 'bigint') return Number(v < 0n ? -v : v);
  if (typeof v === 'boolean') return v ? 1 : 0;
  return Math.abs(v);
}

function scalarsCloseUnderTransform(
  a: TensorScalarValue,
  b: TensorScalarValue,
  sign: 1 | -1,
  conjugate: boolean,
  tol: number
): boolean {
  if (isComplex(a) || isComplex(b)) {
    const ar = isComplex(a) ? a.re : scalarToNumber(a);
    const ai = isComplex(a) ? a.im : 0;
    const br = isComplex(b) ? b.re : scalarToNumber(b);
    const bi = isComplex(b) ? b.im : 0;
    const targetRe = sign * br;
    const targetIm = sign * (conjugate ? -bi : bi);
    return Math.hypot(ar - targetRe, ai - targetIm) <= tol;
  }
  if (typeof a === 'bigint' && typeof b === 'bigint') {
    const target = sign === -1 ? -b : b;
    const diff = a >= target ? a - target : target - a;
    return Number(diff) <= tol;
  }
  const na = scalarToNumber(a);
  const nb = scalarToNumber(b);
  if (Number.isNaN(na) || Number.isNaN(nb)) return false;
  return Math.abs(na - sign * nb) <= tol;
}

function checkTensorPermutationSymmetry(
  t: Tensor,
  perm: ReadonlyArray<number>,
  sign: 1 | -1,
  conjugate: boolean,
  tol: number
): boolean {
  const rank = t.shape.length;
  for (let k = 0; k < rank; k++) {
    if (t.shape[k] !== t.shape[perm[k]!]) return false;
  }
  const raw = t.rawData;
  const dtype = t.dtype;
  const strides = Tensor.rowMajorStrides(t.shape);
  const size = t.size;
  const coords = new Array<number>(rank).fill(0);

  for (let n = 0; n < size; n++) {
    let permFlat = 0;
    for (let k = 0; k < rank; k++) {
      permFlat += coords[perm[k]!]! * strides[k]!;
    }
    const a = readLogicalElement(dtype, raw, permFlat);
    const b = readLogicalElement(dtype, raw, n);
    if (!scalarsCloseUnderTransform(a, b, sign, conjugate, tol)) {
      return false;
    }
    for (let k = rank - 1; k >= 0; k--) {
      if (++coords[k]! < t.shape[k]!) break;
      coords[k] = 0;
    }
  }
  return true;
}

function findSlotCliques(rank: number, adj: boolean[][]): number[][] {
  const visited = new Array<boolean>(rank).fill(false);
  const groups: number[][] = [];
  for (let i = 0; i < rank; i++) {
    if (visited[i]) continue;
    const comp: number[] = [];
    const stack = [i];
    visited[i] = true;
    while (stack.length > 0) {
      const u = stack.pop()!;
      comp.push(u);
      for (let v = 0; v < rank; v++) {
        if (!visited[v] && adj[u]![v]) {
          visited[v] = true;
          stack.push(v);
        }
      }
    }
    if (comp.length >= 2) {
      comp.sort((a, b) => a - b);
      // Verify it is a full clique (guaranteed by group closure of transpositions, defensive check).
      let isClique = true;
      for (let a = 0; a < comp.length && isClique; a++) {
        for (let b = a + 1; b < comp.length; b++) {
          if (!adj[comp[a]!]![comp[b]!]) {
            isClique = false;
            break;
          }
        }
      }
      if (isClique) groups.push(comp);
    }
  }
  return groups;
}

/**
 * Detect the slot symmetry of a {@link Tensor} (or symbolic tensor expression
 * carrying a declared symmetry), matching Wolfram `TensorSymmetry`.
 *
 * Returns:
 * - `ZeroSymmetric` when all components are zero within `tolerance`.
 * - A single `Symmetric` / `Antisymmetric` / `Hermitian` / `Antihermitian` when
 *   one maximal slot group describes the symmetry.
 * - An array of symmetry descriptors / generators for composite symmetries.
 * - `[]` when no non-trivial slot symmetry exists.
 */
export function tensorSymmetry(
  input: Tensor | { readonly symmetry?: TensorSymmetrySpec; readonly kind?: string },
  opts?: TensorSymmetryOptions
): TensorSymmetrySpec {
  if (!(input instanceof Tensor)) {
    if (typeof input === 'object' && input !== null && 'kind' in input) {
      return input.symmetry ?? [];
    }
    throw new TypeError('tensorSymmetry: expected a Tensor or TensorExpr');
  }

  const tol = opts?.tolerance ?? (isFloatDtype(input.dtype) ? 1e-12 : 0);
  if (typeof tol !== 'number' || !Number.isFinite(tol) || tol < 0) {
    throw new RangeError(
      `tensorSymmetry: tolerance must be a finite non-negative number, got ${String(tol)}`
    );
  }

  const raw = input.rawData;
  const dtype = input.dtype;
  let allZero = true;
  for (let i = 0; i < input.size; i++) {
    const absVal = scalarAbs(readLogicalElement(dtype, raw, i));
    if (Number.isNaN(absVal) || absVal > tol) {
      allZero = false;
      break;
    }
  }
  if (allZero) return new ZeroSymmetric();

  const rank = input.shape.length;
  if (rank < 2) return [];

  const isComplexTensor = isComplexDtype(dtype);
  const symAdj = Array.from({ length: rank }, () => new Array<boolean>(rank).fill(false));
  const antiAdj = Array.from({ length: rank }, () => new Array<boolean>(rank).fill(false));
  const hermAdj = Array.from({ length: rank }, () => new Array<boolean>(rank).fill(false));
  const antiHermAdj = Array.from({ length: rank }, () => new Array<boolean>(rank).fill(false));

  for (let i = 0; i < rank; i++) {
    for (let j = i + 1; j < rank; j++) {
      if (input.shape[i] !== input.shape[j]) continue;
      const perm = Array.from({ length: rank }, (_, k) => k);
      perm[i] = j;
      perm[j] = i;

      const isS = checkTensorPermutationSymmetry(input, perm, 1, false, tol);
      if (isS) {
        symAdj[i]![j] = true;
        symAdj[j]![i] = true;
        continue;
      }
      const isA = checkTensorPermutationSymmetry(input, perm, -1, false, tol);
      if (isA) {
        antiAdj[i]![j] = true;
        antiAdj[j]![i] = true;
        continue;
      }
      if (isComplexTensor) {
        if (checkTensorPermutationSymmetry(input, perm, 1, true, tol)) {
          hermAdj[i]![j] = true;
          hermAdj[j]![i] = true;
        } else if (checkTensorPermutationSymmetry(input, perm, -1, true, tol)) {
          antiHermAdj[i]![j] = true;
          antiHermAdj[j]![i] = true;
        }
      }
    }
  }

  const found: AtomicTensorSymmetry[] = [];
  for (const g of findSlotCliques(rank, symAdj)) found.push(new Symmetric(g));
  for (const g of findSlotCliques(rank, antiAdj)) found.push(new Antisymmetric(g));
  for (const g of findSlotCliques(rank, hermAdj)) found.push(new Hermitian(g));
  for (const g of findSlotCliques(rank, antiHermAdj)) found.push(new Antihermitian(g));

  // Rank-4 block pair exchange (e.g., Riemann curvature tensor [2, 3, 0, 1]) when not already subsumed.
  if (rank === 4 && input.shape[0] === input.shape[2] && input.shape[1] === input.shape[3]) {
    const alreadyFull = found.some((f) => !isSymmetryGenerator(f) && f.slots.length === 4);
    if (!alreadyFull) {
      const pairSwap = [2, 3, 0, 1];
      if (checkTensorPermutationSymmetry(input, pairSwap, 1, false, tol)) {
        found.push({ perm: pairSwap, sign: 1 });
      } else if (checkTensorPermutationSymmetry(input, pairSwap, -1, false, tol)) {
        found.push({ perm: pairSwap, sign: -1 });
      }
    }
  }

  if (found.length === 0) return [];
  if (found.length === 1) return found[0]!;
  return found;
}

/**
 * Return the minimal non-zero canonical component rules `{ index, value }[]`
 * representing `tensor` under symmetry `sym` (defaults to `tensorSymmetry(tensor)`),
 * matching Wolfram `SymmetrizedArrayRules`.
 */
export function symmetrizedArrayRules(
  tensor: Tensor,
  sym?: TensorSymmetrySpec,
  opts?: TensorSymmetryOptions
): SymmetrizedArrayRule[] {
  if (!(tensor instanceof Tensor)) {
    throw new TypeError('symmetrizedArrayRules: expected a Tensor');
  }
  const tol = opts?.tolerance ?? (isFloatDtype(tensor.dtype) ? 1e-12 : 0);
  const resolvedSym = sym !== undefined ? sym : tensorSymmetry(tensor, { tolerance: tol });
  const independent = symmetrizedIndependentComponents(tensor.shape, resolvedSym);
  const rules: SymmetrizedArrayRule[] = [];
  for (const idx of independent) {
    const value = tensor.get(...idx);
    const mag = scalarAbs(value);
    if (Number.isNaN(mag) || mag > tol) {
      rules.push({ index: idx, value });
    }
  }
  return rules;
}

function applyOrbitTransform(
  val: TensorScalarInput,
  sign: 1 | -1,
  conjugate: boolean
): TensorScalarInput {
  if (isComplex(val)) {
    const re = sign * val.re;
    const im = sign * (conjugate ? -val.im : val.im);
    return new Complex(re, im);
  }
  if (typeof val === 'bigint') {
    return sign === -1 ? -val : val;
  }
  if (typeof val === 'boolean') {
    return val;
  }
  return sign === -1 ? -val : val;
}

/**
 * Return a copy of `tensor` with component replacements `rules` applied and
 * automatically propagated across every symmetry-equivalent dependent component
 * under `sym` (defaults to `tensorSymmetry(tensor)`), matching Wolfram
 * `SymmetrizedReplacePart`.
 */
export function symmetrizedReplacePart(
  tensor: Tensor,
  rules: SymmetrizedReplaceRule | ReadonlyArray<SymmetrizedReplaceRule>,
  sym?: TensorSymmetrySpec
): Tensor {
  if (!(tensor instanceof Tensor)) {
    throw new TypeError('symmetrizedReplacePart: expected a Tensor');
  }
  const ruleList: ReadonlyArray<SymmetrizedReplaceRule> = Array.isArray(rules) ? rules : [rules];
  const resolvedSym = sym !== undefined ? sym : tensorSymmetry(tensor);
  const rank = tensor.shape.length;
  const { isZero, generators } = compileSymmetryGenerators(
    resolvedSym,
    rank,
    tensor.shape,
    'symmetrizedReplacePart'
  );

  const out = tensor.clone();
  const outBuf = out.rawBuffer;
  const strides = Tensor.rowMajorStrides(out.shape);

  for (const rule of ruleList) {
    if (!rule || !Array.isArray(rule.index) || rule.index.length !== rank) {
      throw new RangeError(`symmetrizedReplacePart: rule index must have length ${rank}`);
    }
    const normIdx = rule.index.map((rawI, axis) => {
      if (typeof rawI !== 'number' || !Number.isInteger(rawI)) {
        throw new TypeError(
          `symmetrizedReplacePart: index must be an integer, got ${String(rawI)}`
        );
      }
      const dim = tensor.shape[axis]!;
      const norm = rawI < 0 ? rawI + dim : rawI;
      if (norm < 0 || norm >= dim) {
        throw new RangeError(
          `symmetrizedReplacePart: index ${rawI} out of bounds for axis ${axis} with size ${dim}`
        );
      }
      return norm;
    });

    const isValZero = isComplex(rule.value)
      ? rule.value.re === 0 && rule.value.im === 0
      : typeof rule.value === 'bigint'
        ? rule.value === 0n
        : typeof rule.value === 'boolean'
          ? !rule.value
          : rule.value === 0;

    if (isZero) {
      if (!isValZero) {
        throw new RangeError(
          'symmetrizedReplacePart: cannot assign non-zero value to a ZeroSymmetric tensor'
        );
      }
      continue;
    }

    const orbit = computeOrbit(normIdx, generators);
    if (orbit.isZero) {
      if (!isValZero) {
        throw new RangeError(
          `symmetrizedReplacePart: component [${normIdx}] is identically zero under the tensor symmetry`
        );
      }
      continue;
    }

    if (orbit.mustBeReal && isComplex(rule.value) && rule.value.im !== 0) {
      throw new RangeError(
        `symmetrizedReplacePart: component [${normIdx}] must be real under Hermitian symmetry`
      );
    }
    if (orbit.mustBeImaginary) {
      const re = isComplex(rule.value) ? rule.value.re : scalarToNumber(rule.value);
      if (re !== 0) {
        throw new RangeError(
          `symmetrizedReplacePart: component [${normIdx}] must be purely imaginary under Antihermitian symmetry`
        );
      }
    }

    for (const dep of orbit.entries) {
      let flat = 0;
      for (let k = 0; k < rank; k++) flat += dep.index[k]! * strides[k]!;
      const transformed = applyOrbitTransform(rule.value, dep.sign, dep.conjugate);
      writeLogicalElement(out.dtype, outBuf, flat, transformed);
    }
  }

  return out;
}
