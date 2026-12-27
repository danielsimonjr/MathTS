# pdtr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/scipy-special-aliases.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/scipy-special-aliases.ts)

**Surfaces:** functions export

**Usage**

```ts
pdtr(k: number, m: number): number
```

**See Also:** [`bdtr`](../a-b/bdtr.md) · [`betaincinv`](../a-b/betaincinv.md) · [`chdtri`](../c-e/chdtri.md) · [`entr`](../c-e/entr.md) · [`gammainccinv`](../f-k/gammainccinv.md) · [`gammaincinv`](../f-k/gammaincinv.md) · [`gdtr`](../f-k/gdtr.md) · [`gdtrix`](../f-k/gdtrix.md)
<!-- END GENERATED -->

Poisson cumulative distribution function `P(X ≤ k)` with mean `m` (`scipy.special.pdtr` parity).

## Details

- `pdtrc` is the complement tail `P(X > k)`, `pdtri` solves the CDF for the mean `m`, and `pdtrik` solves it for a continuous `k`.
- Follows the shared cdflib NaN contract.

## Examples

### Basic Examples

```ts
pdtr(2, 3); // => 0.4231900811268444
```

## See Also

[`pdtrc`](pdtrc.md).
