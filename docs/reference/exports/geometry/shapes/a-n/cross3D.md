# cross3D

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/products.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/products.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cross3D(a: number[], b: number[]): number[]
cross3D(a: VectorMatrix, b: number[] | VectorMatrix): OutputMatrix
cross3D(a: number[], b: VectorMatrix): OutputMatrix
```

**See Also:** [`dot3D`](dot3D.md)
<!-- END GENERATED -->

Cross product of two 3-D vectors.

## Details

- Returns `[a1·b2 − a2·b1, a2·b0 − a0·b2, a0·b1 − a1·b0]` — the right-handed cross product with `x × y = z`.
- The result is perpendicular to both inputs; its length is the parallelogram area the two vectors span.
- Parallel inputs yield `[0, 0, 0]`, not an error.

## Examples

### Basic Examples

```ts
cross3D([1, 0, 0], [0, 1, 0]); // => [0, 0, 1]
```

### Properties and Relations

```ts
const c = cross3D([1, 0, 0], [0, 1, 0]);
dot3D(c, [1, 0, 0]); // => 0
dot3D(c, [0, 1, 0]); // => 0
```

## See Also

[`dot3D`](dot3D.md) measures the angle; [`vec3Cross`](<../../(root)/l-v/vec3Cross.md>) (root category) is the out-first kernel form.
