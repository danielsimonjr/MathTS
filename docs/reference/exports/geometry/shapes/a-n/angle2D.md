# angle2D

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/angles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/angles.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
angle2D(v1Input: ScientificVector, v2Input: ScientificVector): f64
```

**See Also:** [`angle3D`](angle3D.md)
<!-- END GENERATED -->

Angle in radians between two 2-D vectors, in `[0, π]`.

## Details

- Accepts vectors as coordinate pairs (or any scientific-vector shape the typed dispatch knows); returns the angle measured from `v1` to `v2`.
- The kernel clamps the cosine to `[-1, 1]` before `acos`, so rounding never produces NaN.
- A zero-length vector has no direction: the result is `NaN`.
- The result is unsigned — the angle between `[1, 0]` and `[0, -1]` is the same `π/2` as from `[1, 0]` to `[0, 1]`.

## Examples

### Basic Examples

```ts
angle2D([1, 0], [0, 1]); // => 1.5707963267948966
angle2D([1, 0], [1, 1]); // => 0.7853981633974484
```

### Scope

```ts
angle2D([1, 0], [2, 0]); // => 0
```

Collinear same-direction vectors give `0`; the angle never exceeds `π`.

### Possible Issues

- A zero vector gives `NaN`, not an error.

## See Also

[`angle3D`](angle3D.md) is the 3-D counterpart; [`rotateVector2D`](../p-x/rotateVector2D.md) applies a rotation of this size.
