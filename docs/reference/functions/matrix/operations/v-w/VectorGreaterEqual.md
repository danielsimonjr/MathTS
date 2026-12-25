# VectorGreaterEqual

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/vector-order.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/vector-order.ts)

**Surfaces:** functions export

**Usage**

```ts
VectorGreaterEqual(values: readonly (PageArrayInput | Float64Array | number)[], cone?: OrderingCone): boolean
```

**See Also:** [`VectorGreater`](VectorGreater.md) · [`VectorLess`](VectorLess.md) · [`VectorLessEqual`](VectorLessEqual.md)
<!-- END GENERATED -->

Test an ordering chain `x ≽ y` under an ordering cone.

## Details

- `VectorGreaterEqual(values, cone?)` returns `true` when each neighboring difference lies in the cone boundary included — for the default cone, every component of `x` is at least the matching one of `y`.

## Options

- `cone` — the ordering cone (default `'NonNegativeCone'`).

## Examples

### Basic Examples

```ts
VectorGreaterEqual([
  [2, 3],
  [2, 3],
]); // => true
VectorGreaterEqual([
  [2, 3],
  [3, 3],
]); // => false
```

## See Also

[`VectorGreater`](VectorGreater.md) is the strict form, and [`VectorLessEqual`](VectorLessEqual.md) the mirrored one.
