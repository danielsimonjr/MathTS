# GeometricScene

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/geometric-scene.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/geometric-scene.ts)

**Surfaces:** functions export

**Usage**

```ts
GeometricScene(pointsSpec: Readonly<Record<string, readonly number[]>> | readonly string[], hypotheses?: readonly GeometricHypothesis[], options?: GeometricSceneOptions): GeometricSceneObject
```

**See Also:** [`FindGeometricConjectures`](../d-f/FindGeometricConjectures.md)
<!-- END GENERATED -->

Named 2-D point configuration satisfying geometric hypotheses (Mathematica `GeometricScene` parity).

## Details

- Points come from a coordinate map `{ name: [x, y] }` (taken as given) or a name array (realized numerically from a seeded initial guess).
- Hypotheses are typed objects: `collinear`, `midpoint`, `parallel`, `perpendicular`, `distance`, `equalDistance`, `onCircle`, or `concyclic`. Unknown point names throw `RangeError`.
- A symbolic scene (name array with hypotheses) is realized by finite-difference gradient descent with an Armijo line search from seed `options.seed` (default `1655`); the residual shrinks until it meets the tolerance or `maxIterations` (default `800`) runs out.
- The realized object carries `points`, `hypotheses` and the final residual.

## Examples

### Basic Examples

```ts
const q = GeometricScene({ a: [0, 0], b: [3, 4] });
q.points.a; // => [0, 0]
q.points.b; // => [3, 4]
q.kind; // => "GeometricScene"
```

### Scope

```ts
const s = GeometricScene(
  ['a', 'b', 'c'],
  [
    {
      type: 'equalDistance',
      segments: [
        ['a', 'b'],
        ['a', 'c'],
      ],
    },
  ]
);
Math.abs(
  Math.hypot(s.points.a[0] - s.points.b[0], s.points.a[1] - s.points.b[1]) -
    Math.hypot(s.points.a[0] - s.points.c[0], s.points.a[1] - s.points.c[1])
) < 1e-9; // => true
```

## See Also

[`FindGeometricConjectures`](../d-f/FindGeometricConjectures.md), [`geometricStep`](geometricStep.md), and [`geometricTest`](geometricTest.md).
