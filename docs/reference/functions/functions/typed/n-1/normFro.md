# normFro

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/matrix-ops/svd-derived.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/matrix-ops/svd-derived.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
normFro(...args: unknown[]): number
```

**See Also:** [`cond`](../c-3/cond.md) · [`lowRankApprox`](../l-4/lowRankApprox.md) · [`norm2`](norm2.md) · [`pinv`](../p-1/pinv.md) · [`singularValues`](../s-2/singularValues.md)
<!-- END GENERATED -->

Frobenius norm of an array (root of the sum of squares of the entries).

## Details

- `A` — 1-D or 2-D coordinate array with plain numbers or compatible `Unit` entries.

## Examples

### Basic Examples

```ts
normFro([
  [1, 0],
  [0, 1],
]); // => 1.4142135623730951
```

## See Also

[[`norm2`](norm2.md)](norm2.md).
