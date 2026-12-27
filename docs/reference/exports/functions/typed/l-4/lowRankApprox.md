# lowRankApprox

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/matrix-ops/svd-derived.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/matrix-ops/svd-derived.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
lowRankApprox(...args: unknown[]): number[][]
```

**See Also:** [`cond`](../c-3/cond.md) · [`norm2`](../n-1/norm2.md) · [`normFro`](../n-1/normFro.md) · [`pinv`](../p-1/pinv.md) · [`singularValues`](../s-2/singularValues.md)
<!-- END GENERATED -->

Best rank-`k` Frobenius approximation by truncated SVD.

## Details

- `A` — Matrix input.
- `k` — Kept rank.

## Examples

### Basic Examples

```ts
lowRankApprox(
  [
    [1, 2],
    [3, 4],
    [5, 6],
  ],
  1
); // => [[1.3566281871073638, 1.7184623504771428], [3.0971970714453474, 3.923268445892668], [4.83776595578333, 6.128074541308192]]
```

## See Also

[`singularValues`](../s-2/singularValues.md) shows the discarded spectrum.
