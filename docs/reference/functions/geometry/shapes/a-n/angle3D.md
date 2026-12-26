# angle3D

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/angles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/angles.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
angle3D(v1Input: ScientificVector, v2Input: ScientificVector): f64
```

**See Also:** [`angle2D`](angle2D.md)
<!-- END GENERATED -->

Angle in radians between two 3-D vectors, in `[0, π]`.

## Details

- Same kernel as `angle2D` with three coordinates; returns the unsigned angle between the vectors.
- The cosine is clamped to `[-1, 1]` before `acos`, so rounding never produces NaN.
- A zero-length vector gives `NaN`.

## Examples

### Basic Examples

```ts
angle3D([1, 0, 0], [0, 1, 0]); // => 1.5707963267948966
```

### Scope

```ts
angle3D([1, 0, 0], [-1, 0, 0]); // => 3.141592653589793
```

Opposite vectors give exactly `π`.

### Possible Issues

- A zero vector gives `NaN`, not an error.

## See Also

[`dot3D`](dot3D.md) and [`cross3D`](cross3D.md) compose into the same angle through `acos(dot / (|a||b|))`; [`angle2D`](angle2D.md) is the 2-D counterpart.
