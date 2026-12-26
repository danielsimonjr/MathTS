# traceOffset

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
traceOffset(A: unknown, offset?: number, axis1?: number, axis2?: number): number | unknown[]
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](../m/Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`cond1`](../c-1/cond1.md)
<!-- END GENERATED -->

Sum a diagonal of a stacked array along two axes.

## Details

- `traceOffset(A, offset?, axis1?, axis2?)` sums the diagonal `offset` (positive above the main one) of the two-named axes of an N-D input, returning the reduced array over the remaining axes.

## Options

- `offset` — diagonal offset (default `0`).
- `axis1`, `axis2` — the traced axes (default `0` and `1`).

## Examples

### Basic Examples

```ts
traceOffset([
  [1, 2],
  [3, 4],
]); // => 5
```

### Scope

```ts
traceOffset(
  [
    [1, 2],
    [3, 4],
  ],
  1
); // => 2
```

## See Also

[`trace`](../../../functions/factories/s-t/trace.md) in the bridge category is the main-diagonal entry, and [`diagsvd`](../d/diagsvd.md)-style routines build the diagonals it reads.
