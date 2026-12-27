# geometricTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/scene-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/scene-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
geometricTest(targetOrAssertion: unknown, property?: GeometricPropertyName | ((objects: unknown) => boolean) | GeometricAssertionObject, opts?: GeometricAssertionOptions): boolean
```

**See Also:** [`annotation`](../a-b/annotation.md) · [`geometricAssertion`](geometricAssertion.md) · [`geometricSolveValues`](geometricSolveValues.md) · [`geometricStep`](geometricStep.md) · [`geometricTransformation`](geometricTransformation.md) · [`inverseFunction`](../i-l/inverseFunction.md) · [`linearFractionalTransform`](../i-l/linearFractionalTransform.md)
<!-- END GENERATED -->

Evaluate a geometric property to a boolean verdict (Mathematica `GeometricTest` parity).

## Details

- Forms: `geometricTest(objects, property)` for named properties (`'Collinear'`, `'Coplanar'`, `'Concyclic'`, ...) or custom predicates; a frozen `geometricAssertion` can be tested on its own.
- `opts.tolerance` (default `1e-9`) scales the numeric checks.
- The result is a plain boolean.

## Examples

### Basic Examples

```ts
geometricTest(
  [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  'Collinear'
); // => true
geometricTest(
  [
    [0, 0],
    [1, 0],
    [2, 1],
  ],
  'Collinear'
); // => false
```

## See Also

[`geometricAssertion`](geometricAssertion.md), [`GeometricScene`](GeometricScene.md), and [`FindGeometricConjectures`](../d-f/FindGeometricConjectures.md).
