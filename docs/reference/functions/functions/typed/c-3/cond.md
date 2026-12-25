# cond

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/matrix-ops/svd-derived.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/matrix-ops/svd-derived.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cond(...args: unknown[]): number
```

**See Also:** [`lowRankApprox`](../l-4/lowRankApprox.md) · [`norm2`](../n-1/norm2.md) · [`normFro`](../n-1/normFro.md) · [`pinv`](../p-1/pinv.md) · [`singularValues`](../s-2/singularValues.md)
<!-- END GENERATED -->

Condition number of a matrix (`1`-norm, or the default 2-norm).

## Details

- `A` — Square matrix; `p` selects the norm (default 2).

## Examples

### Basic Examples

```ts
cond([
  [1, 0],
  [0, 2],
]); // => 2
cond([
  [1, 2],
  [2, 4],
]); // => Infinity
```

## See Also

[`singularValues`](../s-2/singularValues.md) gives the parts of the ratio.
