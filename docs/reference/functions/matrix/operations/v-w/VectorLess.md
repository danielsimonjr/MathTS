# VectorLess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/vector-order.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/vector-order.ts)

**Surfaces:** functions export

**Usage**

```ts
VectorLess(values: readonly (PageArrayInput | Float64Array | number)[], cone?: OrderingCone): boolean
```

**See Also:** [`VectorGreater`](VectorGreater.md) · [`VectorGreaterEqual`](VectorGreaterEqual.md) · [`VectorLessEqual`](VectorLessEqual.md)
<!-- END GENERATED -->

Test an ordering chain `x ≺ y` under an ordering cone.

## Details

- `VectorLess(values, cone?)` returns `true` when each neighboring difference `y - x` sits in the cone's interior — for the default cone, every component of `x` is strictly below the matching one of `y`.

## Options

- `cone` — the ordering cone (default `'NonNegativeCone'`).

## Examples

### Basic Examples

```ts
VectorLess([
  [1, 1],
  [2, 3],
]); // => true
```

## See Also

[`VectorLessEqual`](VectorLessEqual.md) allows equality, and [`VectorGreater`](VectorGreater.md)/[`VectorGreaterEqual`](VectorGreaterEqual.md) flip the direction.
