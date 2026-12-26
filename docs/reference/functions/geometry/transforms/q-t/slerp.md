# slerp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/geodesy.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/geodesy.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
slerp(a: number[], b: number[], t: number): number[]
slerp(a: VectorMatrix, b: readonly number[] | VectorMatrix, t: number): OutputMatrix
slerp(a: readonly number[], b: VectorMatrix, t: number): OutputMatrix
```

**See Also:** [`haversine`](../a-p/haversine.md)
<!-- END GENERATED -->

Spherical linear interpolation between two vectors treated as directions.

## Details

- `slerp(v0, v1, t)` with `t ∈ [0, 1]` interpolates the direction and linearly blends the magnitude (`|v0|` to `|v1|`).
- Nearly parallel inputs (`omega < 1e-9`) fall back to linear interpolation; both inputs are normalized internally, so their lengths only set the blended magnitude.
- Antipodal directions have no unique great-circle path: the call throws.
- A zero-length input throws.

## Examples

### Basic Examples

```ts
slerp([1, 0, 0], [0, 1, 0], 0); // => [1, 0, 0]
slerp([1, 0, 0], [0, 1, 0], 1); // => [0, 1, 0]
```

### Scope

```ts
slerp([2, 0, 0], [0, 4, 0], 0.5); // => [2.1213203435596424, 2.1213203435596424, 0]
```

At `t = 0.5` the magnitudes blend to `3` and the direction splits the 90° arc.

## See Also

[`quaternionSlerp`](quaternionSlerp.md) interpolates rotations instead of directions; [`haversine`](../a-p/haversine.md) measures the arc the interpolation follows.
