# VectorLessEqual

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/vector-order.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/vector-order.ts)

**Surfaces:** functions export

**Usage**

```ts
VectorLessEqual(values: readonly (PageArrayInput | Float64Array | number)[], cone?: OrderingCone): boolean
```

**See Also:** [`VectorGreater`](VectorGreater.md) · [`VectorGreaterEqual`](VectorGreaterEqual.md) · [`VectorLess`](VectorLess.md)
<!-- END GENERATED -->

Test an ordering chain `x ≼ y` under an ordering cone.

## Details

- `VectorLessEqual(values, cone?)` returns `true` when each neighboring difference `y - x` lies in the cone boundary included — for the default cone, every component of `x` is at most the matching one of `y`.

## Options

- `cone` — the ordering cone (default `'NonNegativeCone'`).

## Examples

### Basic Examples

```ts
VectorLessEqual([
  [1, 1],
  [1, 2],
]); // => true
VectorLessEqual([
  [1, 1],
  [1, 1],
]); // => true
```

## See Also

[`VectorLess`](VectorLess.md) is the strict form, and [`VectorGreaterEqual`](VectorGreaterEqual.md) the mirrored one.
