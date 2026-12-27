# reflectVector

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/transforms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
reflectVector(a: number[], b: number[]): number[]
reflectVector(a: VectorMatrix, b: number[] | VectorMatrix): OutputMatrix
reflectVector(a: number[], b: VectorMatrix): OutputMatrix
```

**See Also:** [`projectVector`](projectVector.md) · [`rotateVector2D`](rotateVector2D.md) · [`rotateVector3D`](rotateVector3D.md)
<!-- END GENERATED -->

Reflects a vector across a plane through the origin defined by a normal.

## Details

- `reflectVector(v, normal)` returns `v − 2·proj(v)` where `proj` is the projection onto the (normalized) normal; the result stays in the plane spanned with the normal.
- A zero normal leaves `v` unchanged (no direction to reflect across).
- The normal is normalized internally, so its length does not matter.
- In 2-D the "plane" is the line through the origin with the given normal.

## Examples

### Basic Examples

```ts
reflectVector([3, 4], [1, 0]); // => [-3, 4]
reflectVector([1, 0], [1, 0]); // => [-1, 0]
```

Reflection across the y-axis (`normal = [1, 0]`) negates the `x` component.

### Scope

```ts
reflectVector([1, 2], [0, 1]); // => [1, -2]
```

### Properties and Relations

Reflecting twice restores `v`:

```ts
reflectVector(reflectVector([3, 4], [1, 0]), [1, 0]); // => [3, 4]
```

## See Also

[`projectVector`](projectVector.md) supplies the internal projection; [`ReflectionTransform`](../../transforms/q-t/ReflectionTransform.md) (transforms) is the matrix form.
