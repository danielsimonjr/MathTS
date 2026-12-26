# linearFractionalTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/scene-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/scene-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
linearFractionalTransform(spec: readonly (readonly number[])[] | LinearFractionalBlocks): LinearFractionalTransformObject
```

**See Also:** [`annotation`](../a-b/annotation.md) · [`geometricAssertion`](../g-h/geometricAssertion.md) · [`geometricSolveValues`](../g-h/geometricSolveValues.md) · [`geometricStep`](../g-h/geometricStep.md) · [`geometricTest`](../g-h/geometricTest.md) · [`geometricTransformation`](../g-h/geometricTransformation.md) · [`inverseFunction`](inverseFunction.md)
<!-- END GENERATED -->

Linear fractional (projective) transform (Mathematica `LinearFractionalTransform` parity).

## Details

- Accepts a `(d + 1) x (d + 1)` homogeneous matrix or `{ a, b, c, d }` blocks; the last row must be invertible-scaled (`c, d` not both zero).
- The object exposes `apply`, `inverse`, and `compose`; `apply([x, y])` multiplies the homogeneous coordinates and divides by the projective weight.
- Blocks: `A` the linear part, `b` the translation, `c` the projective covector, `d` the scale.

## Examples

### Basic Examples

```ts
const lft = linearFractionalTransform([
  [2, 0, 1],
  [0, 2, 0],
  [0, 0, 1],
]);
lft.apply([1, 1]); // => [3, 2]
```

## See Also

[`inverseFunction`](inverseFunction.md), [`geometricTransformation`](../g-h/geometricTransformation.md), and [`transformationFunction`](../t-y/transformationFunction.md).
