# annotation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/scene-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/scene-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
annotation<T, M = unknown>(value: T, data: M, name?: string): AnnotationObject<T, M>
```

**See Also:** [`geometricAssertion`](../g-h/geometricAssertion.md) · [`geometricSolveValues`](../g-h/geometricSolveValues.md) · [`geometricStep`](../g-h/geometricStep.md) · [`geometricTest`](../g-h/geometricTest.md) · [`geometricTransformation`](../g-h/geometricTransformation.md) · [`inverseFunction`](../i-l/inverseFunction.md) · [`linearFractionalTransform`](../i-l/linearFractionalTransform.md)
<!-- END GENERATED -->

Attach structured metadata to a geometric object or value (Mathematica `Annotation` parity).

## Details

- `annotation(value, data)` or `annotation(value, data, name)` wraps the value in an immutable object carrying `value`, `data`, and optional tag data.
- The returned object is frozen: mutating it fails silently in sloppy mode and throws in strict mode.
- Any value works — regions, meshes, plain numbers.

## Examples

### Basic Examples

```ts
const ann = annotation(Disk(), 'note');
ann.data; // => "note"
```

### Scope

```ts
annotation(42, 'answer').value; // => 42
```

## See Also

[`geometricAssertion`](../g-h/geometricAssertion.md), [`geometricTest`](../g-h/geometricTest.md), and [`GeometricScene`](../g-h/GeometricScene.md).
