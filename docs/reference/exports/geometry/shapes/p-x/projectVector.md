# projectVector

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/transforms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
projectVector(a: number[], b: number[]): number[]
projectVector(a: VectorMatrix, b: number[] | VectorMatrix): OutputMatrix
projectVector(a: number[], b: VectorMatrix): OutputMatrix
```

**See Also:** [`reflectVector`](reflectVector.md) · [`rotateVector2D`](rotateVector2D.md) · [`rotateVector3D`](rotateVector3D.md)
<!-- END GENERATED -->

Projects a vector onto another vector.

## Details

- `projectVector(v, onto)` returns the orthogonal projection of `v` onto the span of `onto`, as a vector parallel to `onto`.
- A zero `onto` has no direction: the projection is the zero vector.
- Internally the kernel scales to a power-of-two factor so the dot does not lose digits; the returned components carry `onto`'s length scaling.

## Examples

### Basic Examples

```ts
projectVector([3, 4], [1, 0]); // => [3, 0]
```

### Scope

```ts
projectVector([1, 1], [1, -1]); // => [0, 0]
```

Perpendicular inputs project to the zero vector.

### Properties and Relations

```ts
projectVector([3, 0], [2, 0]); // => [3, 0]
```

Projection onto a parallel vector returns `v` unchanged.

## See Also

[`reflectVector`](reflectVector.md) uses the same projections internally; [`dot3D`](../a-n/dot3D.md) gives the projected length for unit directions.
