# FindGeometricConjectures

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/geometric-scene.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/geometric-scene.ts)

**Surfaces:** functions export

**Usage**

```ts
FindGeometricConjectures(scene: GeometricSceneObject, options?: FindGeometricConjecturesOptions): GeometricConjecturesResult
```

**See Also:** [`GeometricScene`](../g-h/GeometricScene.md)
<!-- END GENERATED -->

Numeric conjecture discovery over a realized scene (Mathematica `FindGeometricConjectures` parity).

## Details

- Tests collinearity, midpoints, equal segment lengths, parallel/perpendicular segment pairs, and concyclic quadruples against the scene's realized coordinates, within `options.tol` (default `1e-8`).
- Returns `{ scene, conclusions }`: the discovered conjectures are sorted deterministically, so repeated calls agree.
- Requires `scene.kind === 'GeometricScene'`; other values throw `TypeError`.

## Examples

### Basic Examples

```ts
const t = GeometricScene({ a: [0, 0], b: [2, 0], c: [1, 2], d: [3, 2] });
FindGeometricConjectures(t).conclusions.length; // => 6
FindGeometricConjectures(t).conclusions[0].type; // => "EqualDistance"
```

### Scope

```ts
const sq = GeometricScene({ a: [0, 0], b: [1, 0], c: [1, 1], d: [0, 1] });
FindGeometricConjectures(sq).conclusions.length; // => 15
```

## See Also

[`GeometricScene`](../g-h/GeometricScene.md), [`geometricAssertion`](../g-h/geometricAssertion.md), and [`geometricTest`](../g-h/geometricTest.md).
