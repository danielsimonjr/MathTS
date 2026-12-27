# geometricSolveValues

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/scene-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/scene-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
geometricSolveValues<T>(target: (points: Record<string, number[]>) => T, scene: GeometricSolveScene, opts?: GeometricSolveOptions): T
```

**See Also:** [`annotation`](../a-b/annotation.md) · [`geometricAssertion`](geometricAssertion.md) · [`geometricStep`](geometricStep.md) · [`geometricTest`](geometricTest.md) · [`geometricTransformation`](geometricTransformation.md) · [`inverseFunction`](../i-l/inverseFunction.md) · [`linearFractionalTransform`](../i-l/linearFractionalTransform.md)
<!-- END GENERATED -->

Solve geometric constraints and evaluate a target (Mathematica `GeometricSolveValues` parity).

## Details

- Constraints are residual functions `(points) => number` over the resolved coordinates; they must return finite numbers.
- An unknown with no initial guess starts at `0`.
- The returned value is `target` evaluated on the solved point coordinates.

## Examples

### Basic Examples

```ts
const scene = {
  known: { a: [0, 0], b: [2, 0] },
  unknowns: { c: [1, 1] },
  constraints: [
    (pts) => Math.hypot(pts.c[0] - pts.a[0], pts.c[1] - pts.a[1]) - 2,
    (pts) => Math.hypot(pts.c[0] - pts.b[0], pts.c[1] - pts.b[1]) - 2,
  ],
};
const solved = geometricSolveValues((pts) => pts.c, scene);
solved[1]; // => 1.7320508075689651
```

## See Also

[`GeometricScene`](GeometricScene.md), [`geometricStep`](geometricStep.md), and [`geometricTest`](geometricTest.md).
