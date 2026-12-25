# VectorGreater

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/vector-order.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/vector-order.ts)

**Surfaces:** functions export

**Usage**

```ts
VectorGreater(values: readonly (PageArrayInput | Float64Array | number)[], cone?: OrderingCone): boolean
```

**See Also:** [`VectorGreaterEqual`](VectorGreaterEqual.md) · [`VectorLess`](VectorLess.md) · [`VectorLessEqual`](VectorLessEqual.md)
<!-- END GENERATED -->

Test an ordering chain `x ≻ y` under an ordering cone.

## Details

- `VectorGreater(values, cone?)` checks each neighboring pair of vectors (or numbers, standing for constant arrays) and returns `true` when each difference sits in the interior of the cone — for the default `'NonNegativeCone'`, every component of `x` strictly exceeds the matching one of `y`.
- Fewer than two values throw, and all array inputs must share one shape.

## Options

- `cone` — the ordering cone (default `'NonNegativeCone'`; `'NonPositiveCone'`, exponential cones, and `PowerCone`-style objects are also valid — see the source type `OrderingCone`).

## Examples

### Basic Examples

```ts
VectorGreater([
  [2, 3],
  [1, 1],
]); // => true
VectorGreater([
  [2, 3],
  [2, 3],
]); // => false
```

## See Also

[`VectorGreaterEqual`](VectorGreaterEqual.md) allows equality, and [`VectorLess`](VectorLess.md)/[`VectorLessEqual`](VectorLessEqual.md) flip the direction.
