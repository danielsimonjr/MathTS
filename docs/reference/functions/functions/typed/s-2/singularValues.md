# singularValues

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/matrix-ops/svd-derived.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/matrix-ops/svd-derived.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
singularValues(...args: unknown[]): number[]
```

**See Also:** [`cond`](../c-3/cond.md) · [`lowRankApprox`](../l-4/lowRankApprox.md) · [`norm2`](../n-1/norm2.md) · [`normFro`](../n-1/normFro.md) · [`pinv`](../p-1/pinv.md)
<!-- END GENERATED -->

Singular values of a matrix, in descending order, length `min(m, n)`, all non-negative.

## Details

- `A` — Matrix input.

## Examples

### Basic Examples

```ts
singularValues([
  [3, 0],
  [0, 2],
]); // => [3, 2]
```

## See Also

[[`cond`](../c-3/cond.md)](../c-3/cond.md) and [[`norm2`](../n-1/norm2.md)](../n-1/norm2.md) build on them.
