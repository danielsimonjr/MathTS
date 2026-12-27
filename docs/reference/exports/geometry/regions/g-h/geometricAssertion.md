# geometricAssertion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/scene-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/scene-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
geometricAssertion(objects: unknown, property: GeometricPropertyName | ((objects: unknown) => boolean), opts?: GeometricAssertionOptions): GeometricAssertionObject
```

**See Also:** [`annotation`](../a-b/annotation.md) · [`geometricSolveValues`](geometricSolveValues.md) · [`geometricStep`](geometricStep.md) · [`geometricTest`](geometricTest.md) · [`geometricTransformation`](geometricTransformation.md) · [`inverseFunction`](../i-l/inverseFunction.md) · [`linearFractionalTransform`](../i-l/linearFractionalTransform.md)
<!-- END GENERATED -->

Declarative geometric assertion (Mathematica `GeometricAssertion` parity).

## Details

- Wraps objects with a property test: a named property (`'Collinear'`, `'Coplanar'`, `'Concyclic'`, side/angle properties and more, case-insensitive) or a custom predicate.
- The result is a frozen assertion object `{ _type, objects, property, tolerance, check }` usable in `geometricTest`.
- Default tolerance is `1e-9`.

## Examples

### Basic Examples

```ts
const a = geometricAssertion(
  [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  'Collinear'
);
a.property; // => "Collinear"
a.check(); // => true
```

## See Also

[`geometricTest`](geometricTest.md), [`GeometricScene`](GeometricScene.md), and [`annotation`](../a-b/annotation.md).
