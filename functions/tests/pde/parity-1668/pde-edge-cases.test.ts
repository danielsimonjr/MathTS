/**
 * Edge cases, validation (`TypeError` / `RangeError`), non-finite handling,
 * duck-typed `MeshRegion` interop, and non-collision invariants for issue #1668.
 */

import { describe, it, expect } from 'vitest';
import * as fns from '../../../src/index.js';
import * as pdeBarrel from '../../../src/pde/index.js';

/** Invoke an exported function with intentionally invalid runtime arguments without type casts. */
function callWith(fn: (...args: never[]) => unknown, ...args: unknown[]): unknown {
  return Reflect.apply(fn, undefined, args);
}

describe('PDE/FEM validation, edge cases, and NaN/±Infinity safety', () => {
  it('rejects wrong argument types with clear TypeError across core entry points', () => {
    expect(() => fns.createpde(0)).toThrow(RangeError);
    expect(() => fns.createpde(NaN)).toThrow(RangeError);
    expect(() => callWith(fns.createpde, 'bad')).toThrow(TypeError);

    expect(() => callWith(fns.decsg, [])).toThrow(TypeError);
    expect(() => callWith(fns.csgdel, [[1]])).toThrow(TypeError);
    expect(() => callWith(fns.fegeometry, 123)).toThrow(TypeError);
    expect(() => fns.importGeometry('not valid stl or obj')).toThrow(SyntaxError);
    expect(() => fns.importGeometry(new Uint8Array(10))).toThrow(RangeError);

    expect(() => callWith(fns.geometryFromEdges, [])).toThrow(TypeError);
    expect(() => callWith(fns.geometryFromMesh, [], [])).toThrow(TypeError);
    expect(() => callWith(fns.initmesh, 'bad')).toThrow(TypeError);
    expect(() => callWith(fns.generateMesh, 42)).toThrow(TypeError);
    expect(() => callWith(fns.jigglemesh, 42)).toThrow(TypeError);
    expect(() => callWith(fns.adaptmesh, 42)).toThrow(TypeError);

    expect(() => callWith(fns.assembleFEMatrices, 42)).toThrow(TypeError);
    expect(() => callWith(fns.solvepde, 42)).toThrow(TypeError);
    expect(() => callWith(fns.solvepdeeig, 42, [0, 10])).toThrow(TypeError);
    expect(() => callWith(fns.solveFEModel, 42)).toThrow(TypeError);
    expect(() => callWith(fns.reducePDEModel, 42)).toThrow(TypeError);

    expect(() => callWith(fns.interpolateSolution, 42, 0, 0)).toThrow(TypeError);
    expect(() => callWith(fns.evaluateSolution, 42, 0, 0)).toThrow(TypeError);
    expect(() => callWith(fns.evaluateGradient, 42)).toThrow(TypeError);
    expect(() => callWith(fns.evaluateCGradient, 42)).toThrow(TypeError);
    expect(() => callWith(fns.pdeInterpolant, 42, [])).toThrow(TypeError);

    expect(() =>
      callWith(
        fns.pdepe,
        3,
        () => [1, 0, 0],
        () => 0,
        () => [0, 0, 0, 0],
        [0, 0.5, 1],
        [0, 1]
      )
    ).toThrow(RangeError);
    expect(() => fns.pdeval(0, [0, 1], [0, 1, 2], 0.5)).toThrow(RangeError);
    expect(() => callWith(fns.numol, 42)).toThrow(TypeError);
    expect(() => callWith(fns.pdesolve, 42)).toThrow(TypeError);
  });

  it('handles NaN and ±Infinity cleanly in queries and rejects non-finite material/BC parameters', () => {
    const rect = fns.fegeometry({ shape: 'rectangle', x: [0, 1], y: [0, 1] });
    expect(fns.findCell(rect, [NaN, 0.5])).toBeNaN();
    expect(fns.findCell(rect, [Infinity, 0.5])).toBeNaN();

    expect(() => fns.materialProperties({ PoissonsRatio: 0.6 })).toThrow(RangeError);
    expect(() => fns.materialProperties({ YoungsModulus: -10 })).toThrow(RangeError);
    expect(() => fns.materialProperties({ ThermalConductivity: NaN })).toThrow(RangeError);
    expect(() => fns.edgeBC({ Emissivity: 1.5 })).toThrow(RangeError);
    expect(() => fns.surfaceToSurfaceSettings({ AmbientTemperature: -5 })).toThrow(RangeError);
    expect(() => fns.DirichletCondition(NaN)).toThrow(RangeError);
    expect(() => fns.NeumannValue(Infinity)).toThrow(RangeError);

    const ev = fns.pdeval(0, [0, 0.5, 1], [0, 0.5, 1], [NaN, Infinity, -Infinity, 2.0]);
    expect(ev.uout.every(Number.isNaN)).toBe(true);
    expect(ev.duoutdx.every(Number.isNaN)).toBe(true);
  });

  it('interoperates with duck-typed MeshRegion objects and preserves non-collision invariants', () => {
    const duckMeshRegion = {
      coordinates: [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
      cells: [
        [0, 1, 2],
        [0, 2, 3],
      ],
    };
    const gm = fns.fegeometry(duckMeshRegion);
    expect(fns.geometryArea(gm)).toBeCloseTo(1.0, 12);

    // Ensure ImplicitRegion and MeshRegion are NOT defined/exported by functions/src/pde/
    expect('ImplicitRegion' in pdeBarrel).toBe(false);
    expect('MeshRegion' in pdeBarrel).toBe(false);

    // Ensure existing colliding exports (`solve`, `evaluate`, `reduce`, `area`, `intersect`) remain untouched
    expect(typeof fns.solve).toBe('function');
    expect(typeof fns.evaluate).toBe('function');
    expect(typeof fns.reduce).toBe('function');
    expect(typeof fns.area).toBe('function');
    expect(typeof fns.intersect).toBe('function');
    expect(fns.evaluate('2 + 3 * 4')).toBe(14);
  });
});
