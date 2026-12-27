# AffineTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/affine-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/affine-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
AffineTransform(matrixOrPair: readonly (readonly number[])[] | readonly [readonly (readonly number[])[], readonly number[]], vector?: readonly number[]): GeometricTransform
```

**See Also:** [`ScalingTransform`](../q-t/ScalingTransform.md) · [`TranslationTransform`](../q-t/TranslationTransform.md)
<!-- END GENERATED -->

Constructs the affine map `x -> A·x + b` in any dimension.

## Details

- `AffineTransform(matrix, vector?)` takes a square `d × d` matrix and an optional `d`-vector (default zero); the Mathematica tuple form `AffineTransform([matrix, vector])` is accepted too.
- The returned object carries `kind`, `dimension`, `matrix` (row-major 2-D), `vector`, and the methods `apply` (point or point list), `homogeneousMatrix()` (`[[A, b], [0, 1]]`), `determinant()`, `inverse()` and `compose(other)`.
- `compose(t)` composes `this` after `t` — `t` is applied first. Mixing dimensions throws.
- `inverse()` throws on a singular linear part.

## Examples

### Basic Examples

```ts
const t = AffineTransform(
  [
    [2, 0],
    [0, 2],
  ],
  [1, -1]
);
t.apply([0, 0]); // => [1, -1]
```

### Scope

```ts
AffineTransform([
  [
    [2, 0],
    [0, 2],
  ],
  [1, -1],
]).apply([0, 0]); // => [1, -1]
```

The Mathematica `[matrix, vector]` tuple form matches the two-argument call.

### Properties and Relations

```ts
const t = AffineTransform(
  [
    [2, 0],
    [0, 2],
  ],
  [1, -1]
);
t.compose(TranslationTransform([1, -1])).apply([0, 0]); // => [3, -3]
```

`t.compose(u)` applies `u` first, then `t`.

### Possible Issues

- A singular linear part makes `inverse()` throw.

## See Also

[`ScalingTransform`](../q-t/ScalingTransform.md) and [`TranslationTransform`](../q-t/TranslationTransform.md) are the specialized constructors; [`ReflectionTransform`](../q-t/ReflectionTransform.md) and [`ShearingTransform`](../q-t/ShearingTransform.md) build affine maps from geometric intent.
