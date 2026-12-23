/**
 * Per-cell annotations of a mesh matching the data model of the Mathematica options
 * `MeshCellLabel`, `MeshCellMarker`, `MeshCellStyle`, `MeshCellHighlight` and
 * `MeshCellShapeFunction`.
 *
 * Each function has three forms: with rules it returns an annotated copy of the mesh,
 * with one cell it returns the resolved annotation of that cell, and with no second
 * argument it lists every annotated cell. A rule for named cells takes precedence over a
 * rule for a whole dimension, and among equally specific rules the last one wins.
 * Drawing the annotations is left to a plotting package.
 *
 * @packageDocumentation
 */

import type { DiscreteMeshRegionObject } from '../region-types.js';
import { isMeshRegion } from '../region-types.js';
import type { MeshCellSpec } from '../meshes-polyhedra.js';
import {
  meshComplex,
  resolveCells,
  type CellDimension,
  type MeshCellSelector,
} from './mesh-complex.js';
import {
  meshCellCentroid,
  meshCellMeasure,
  meshCellQuality,
  meshPrimitives,
  type MeshPrimitiveSpec,
} from './mesh-cells.js';

/** Data passed to annotation functions. */
export interface MeshCellContext {
  /** Cell name `[dimension, index]`. */
  cell: MeshCellSpec;
  /** Coordinates of the cell vertices. */
  coordinates: number[][];
}

/** Annotation rule: cells and the value (or a function that computes the value) they get. */
export interface MeshAnnotationRule<T> {
  /** Cells the rule applies to. */
  cells: MeshCellSelector;
  /** Annotation value, or a function of the cell. */
  value: T | ((context: MeshCellContext) => T);
}

/** Resolved annotation of one cell. */
export interface MeshCellAnnotation<T> {
  /** Cell name `[dimension, index]`. */
  cell: MeshCellSpec;
  /** Annotation value. */
  value: T;
}

/** Style properties of a cell (names follow SVG and CSS conventions). */
export type MeshCellStyleSpec = Readonly<Record<string, string | number | boolean>>;

/** Label of a cell: text, a number, or one of the names `'Index'`, `'Measure'`, `'Centroid'`, `'Quality'`. */
export type MeshCellLabelSpec = string | number;

/** Function that draws one cell: receives its coordinates and name. */
export type MeshCellShape<R> = (coordinates: number[][], cell: MeshCellSpec) => R;

interface StoredRule {
  cells: MeshCellSelector;
  value: unknown;
}

type AnnotationKey = 'label' | 'marker' | 'style' | 'highlight' | 'shape';

const store = new WeakMap<object, Partial<Record<AnnotationKey, StoredRule[]>>>();

function checkMesh(fn: string, mesh: unknown): DiscreteMeshRegionObject {
  if (!isMeshRegion(mesh)) throw new TypeError(`${fn}: expected a mesh region`);
  return mesh;
}

/** Validates the rules and returns a copy of the mesh that carries them. */
function withRules(
  fn: string,
  key: AnnotationKey,
  mesh: DiscreteMeshRegionObject,
  rules: readonly StoredRule[],
  checkValue: (v: unknown) => boolean,
  expected: string
): DiscreteMeshRegionObject {
  const cx = meshComplex(fn, mesh);
  for (const r of rules) {
    if (typeof r !== 'object' || r === null || !('cells' in r) || !('value' in r)) {
      throw new TypeError(`${fn}: every rule must be { cells, value }`);
    }
    resolveCells(fn, cx, r.cells);
    if (!checkValue(r.value)) throw new TypeError(`${fn}: a rule value must be ${expected}`);
  }
  const copy: DiscreteMeshRegionObject = { ...mesh };
  store.set(copy, {
    ...store.get(mesh),
    [key]: rules.map((r) => ({ cells: r.cells, value: r.value })),
  });
  return copy;
}

/** Whether a selector covers a whole dimension. */
function isBroad(sel: MeshCellSelector): boolean {
  return typeof sel === 'number' || sel[1] === 'All';
}

/** Annotation values per cell, least specific first. */
function resolveRules(
  fn: string,
  key: AnnotationKey,
  mesh: DiscreteMeshRegionObject
): Map<string, { cell: MeshCellSpec; values: unknown[] }> {
  const cx = meshComplex(fn, mesh);
  const rules = store.get(mesh)?.[key] ?? [];
  const out = new Map<string, { cell: MeshCellSpec; values: unknown[] }>();
  for (const pass of [true, false]) {
    for (const r of rules) {
      if (isBroad(r.cells) !== pass) continue;
      for (const c of resolveCells(fn, cx, r.cells)) {
        const k = `${c[0]},${c[1]}`;
        const e = out.get(k);
        if (e) e.values.push(r.value);
        else out.set(k, { cell: c, values: [r.value] });
      }
    }
  }
  return out;
}

function contextOf(mesh: DiscreteMeshRegionObject, cell: MeshCellSpec): MeshCellContext {
  return { cell, coordinates: meshPrimitives(mesh, cell).points };
}

/** Whether the second argument of an annotation function is a rule list rather than a cell. */
function isRuleList<T>(v: unknown): v is readonly MeshAnnotationRule<T>[] {
  return Array.isArray(v) && (v.length === 0 || typeof v[0] === 'object');
}

function sortCells<T>(l: MeshCellAnnotation<T>[]): MeshCellAnnotation<T>[] {
  return l.sort((a, b) => a.cell[0] - b.cell[0] || a.cell[1] - b.cell[1]);
}

function annotate<T>(
  fn: string,
  key: AnnotationKey,
  meshIn: DiscreteMeshRegionObject,
  arg: MeshCellSpec | readonly MeshAnnotationRule<T>[] | undefined,
  check: (v: unknown) => boolean,
  expected: string,
  finish: (values: unknown[], ctx: MeshCellContext) => T
): DiscreteMeshRegionObject | MeshCellAnnotation<T>[] | T | undefined {
  const mesh = checkMesh(fn, meshIn);
  if (isRuleList<T>(arg)) {
    return withRules(fn, key, mesh, arg, (v) => typeof v === 'function' || check(v), expected);
  }
  const all = resolveRules(fn, key, mesh);
  const value = (e: { cell: MeshCellSpec; values: unknown[] }): T => {
    const ctx = contextOf(mesh, e.cell);
    const vals = e.values.map((v) => {
      const r: unknown = typeof v === 'function' && key !== 'shape' ? v(ctx) : v;
      if (!check(r))
        throw new TypeError(`${fn}: the value of cell [${e.cell.join(', ')}] must be ${expected}`);
      return r;
    });
    return finish(vals, ctx);
  };
  if (arg !== undefined) {
    const [c] = resolveCells(fn, meshComplex(fn, mesh), arg);
    const e = all.get(`${c[0]},${c[1]}`);
    return e === undefined ? undefined : value(e);
  }
  return sortCells([...all.values()].map((e) => ({ cell: e.cell, value: value(e) })));
}

/**
 * Labels mesh cells, matching Mathematica `MeshCellLabel`.
 *
 * The label names `'Index'`, `'Measure'`, `'Centroid'` and `'Quality'` resolve to that
 * property of the cell; any other text or number is used as given.
 *
 * @param mesh - Mesh region
 * @param arg - Annotation rules, one cell `[dimension, index]`, or nothing
 * @returns The annotated mesh, the label of the cell (`undefined` without one), or all labels
 */
export function meshCellLabel(
  mesh: DiscreteMeshRegionObject,
  arg: readonly MeshAnnotationRule<MeshCellLabelSpec>[]
): DiscreteMeshRegionObject;
export function meshCellLabel(
  mesh: DiscreteMeshRegionObject,
  arg: MeshCellSpec
): string | number | number[] | undefined;
export function meshCellLabel(
  mesh: DiscreteMeshRegionObject
): MeshCellAnnotation<string | number | number[]>[];
export function meshCellLabel(
  mesh: DiscreteMeshRegionObject,
  arg?: MeshCellSpec | readonly MeshAnnotationRule<MeshCellLabelSpec>[]
): unknown {
  return annotate<string | number | number[]>(
    'meshCellLabel',
    'label',
    mesh,
    arg,
    (v) => typeof v === 'string' || typeof v === 'number',
    'a string or number',
    (vals, { cell }) => {
      const v = vals[vals.length - 1];
      if (v === 'Index') return [cell[0], cell[1]];
      if (v === 'Measure') return meshCellMeasure(mesh, cell);
      if (v === 'Centroid') return meshCellCentroid(mesh, cell);
      if (v === 'Quality') return meshCellQuality(mesh, cell);
      return typeof v === 'number' ? v : String(v);
    }
  );
}

/**
 * Attaches integer markers to mesh cells, matching Mathematica `MeshCellMarker`.
 *
 * @param mesh - Mesh region
 * @param arg - Annotation rules, one cell, or a dimension; every unmarked cell has marker 0
 * @returns The annotated mesh, the marker of the cell, or the markers of every cell of a
 *   dimension (default: the largest dimension)
 */
export function meshCellMarker(
  mesh: DiscreteMeshRegionObject,
  arg: readonly MeshAnnotationRule<number>[]
): DiscreteMeshRegionObject;
export function meshCellMarker(mesh: DiscreteMeshRegionObject, arg: MeshCellSpec): number;
export function meshCellMarker(mesh: DiscreteMeshRegionObject, arg?: number): number[];
export function meshCellMarker(
  mesh: DiscreteMeshRegionObject,
  arg?: number | MeshCellSpec | readonly MeshAnnotationRule<number>[]
): unknown {
  const fn = 'meshCellMarker';
  if (arg !== undefined && typeof arg !== 'number') {
    const r = annotate<number>(
      fn,
      'marker',
      mesh,
      arg,
      (v) => Number.isInteger(v),
      'an integer',
      (vals) => Number(vals[vals.length - 1])
    );
    return r ?? 0;
  }
  const cx = meshComplex(fn, checkMesh(fn, mesh));
  const d = (arg ?? Math.max(0, cx.dim)) as CellDimension;
  return resolveCells(fn, cx, d).map((c) => meshCellMarker(mesh, c));
}

/**
 * Attaches style properties to mesh cells, matching Mathematica `MeshCellStyle`. The
 * properties of a rule for named cells are merged over those of a rule for the dimension.
 *
 * @param mesh - Mesh region
 * @param arg - Annotation rules, one cell `[dimension, index]`, or nothing
 * @returns The annotated mesh, the style of the cell (`undefined` without one), or all styles
 */
export function meshCellStyle(
  mesh: DiscreteMeshRegionObject,
  arg: readonly MeshAnnotationRule<MeshCellStyleSpec>[]
): DiscreteMeshRegionObject;
export function meshCellStyle(
  mesh: DiscreteMeshRegionObject,
  arg: MeshCellSpec
): MeshCellStyleSpec | undefined;
export function meshCellStyle(
  mesh: DiscreteMeshRegionObject
): MeshCellAnnotation<MeshCellStyleSpec>[];
export function meshCellStyle(
  mesh: DiscreteMeshRegionObject,
  arg?: MeshCellSpec | readonly MeshAnnotationRule<MeshCellStyleSpec>[]
): unknown {
  return styled('meshCellStyle', 'style', mesh, arg);
}

/**
 * Marks cells as highlighted, matching Mathematica `MeshCellHighlight` (and
 * `HighlightMesh`). The rule value `true` highlights with no extra style; an object
 * gives the highlight style, which is merged over {@link meshCellStyle} when read.
 *
 * @param mesh - Mesh region
 * @param arg - Annotation rules, one cell `[dimension, index]`, or nothing
 * @returns The annotated mesh, the highlight style of the cell (`undefined` when it is not
 *   highlighted), or all highlighted cells
 */
export function meshCellHighlight(
  mesh: DiscreteMeshRegionObject,
  arg: readonly MeshAnnotationRule<MeshCellStyleSpec | true>[]
): DiscreteMeshRegionObject;
export function meshCellHighlight(
  mesh: DiscreteMeshRegionObject,
  arg: MeshCellSpec
): MeshCellStyleSpec | undefined;
export function meshCellHighlight(
  mesh: DiscreteMeshRegionObject
): MeshCellAnnotation<MeshCellStyleSpec>[];
export function meshCellHighlight(
  mesh: DiscreteMeshRegionObject,
  arg?: MeshCellSpec | readonly MeshAnnotationRule<MeshCellStyleSpec | true>[]
): unknown {
  return styled('meshCellHighlight', 'highlight', mesh, arg);
}

function styled(
  fn: string,
  key: 'style' | 'highlight',
  mesh: DiscreteMeshRegionObject,
  arg: MeshCellSpec | readonly MeshAnnotationRule<MeshCellStyleSpec | true>[] | undefined
): unknown {
  return annotate<MeshCellStyleSpec | true>(
    fn,
    key,
    mesh,
    arg,
    (v) =>
      (key === 'highlight' && v === true) ||
      (typeof v === 'object' && v !== null && !Array.isArray(v)),
    key === 'highlight' ? 'true or an object of style properties' : 'an object of style properties',
    (vals, { cell }) => {
      const under = key === 'highlight' ? (meshCellStyle(mesh, cell) ?? {}) : {};
      return Object.assign({}, under, ...vals.filter((v) => v !== true));
    }
  );
}

/**
 * Attaches drawing functions to mesh cells, matching Mathematica
 * `MeshCellShapeFunction`. Reading a cell evaluates its function; a cell without one
 * gives its {@link meshPrimitives} primitive.
 *
 * @param mesh - Mesh region
 * @param arg - Rules whose values are functions `(coordinates, cell) => shape`, one cell, or a
 *   dimension
 * @returns The annotated mesh, the shape of the cell, or the shapes of every cell of a
 *   dimension (default: the largest dimension)
 */
export function meshCellShapeFunction<R>(
  mesh: DiscreteMeshRegionObject,
  arg: readonly { cells: MeshCellSelector; value: MeshCellShape<R> }[]
): DiscreteMeshRegionObject;
export function meshCellShapeFunction(mesh: DiscreteMeshRegionObject, arg: MeshCellSpec): unknown;
export function meshCellShapeFunction(mesh: DiscreteMeshRegionObject, arg?: number): unknown[];
export function meshCellShapeFunction(
  mesh: DiscreteMeshRegionObject,
  arg?: number | MeshCellSpec | readonly StoredRule[]
): unknown {
  const fn = 'meshCellShapeFunction';
  checkMesh(fn, mesh);
  const cx = meshComplex(fn, mesh);
  if (arg === undefined || typeof arg === 'number') {
    const cells = resolveCells(fn, cx, arg ?? Math.max(0, cx.dim));
    return cells.map((c) => meshCellShapeFunction(mesh, c));
  }
  if (Array.isArray(arg) && (arg.length === 0 || typeof arg[0] === 'object')) {
    return withRules(fn, 'shape', mesh, arg, (v) => typeof v === 'function', 'a function');
  }
  const [cell] = resolveCells(fn, cx, arg as MeshCellSpec);
  const prim: MeshPrimitiveSpec = meshPrimitives(mesh, cell);
  const vals = resolveRules(fn, 'shape', mesh).get(`${cell[0]},${cell[1]}`)?.values ?? [];
  const f = vals[vals.length - 1];
  return typeof f === 'function' ? f(prim.points, cell) : prim;
}
