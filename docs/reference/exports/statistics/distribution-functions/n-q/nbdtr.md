# nbdtr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/scipy-special-aliases.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/scipy-special-aliases.ts)

**Surfaces:** functions export

**Usage**

```ts
nbdtr(k: number, n: number, p: number): number
```

**See Also:** [`bdtr`](../a-b/bdtr.md) · [`betaincinv`](../a-b/betaincinv.md) · [`chdtri`](../c-e/chdtri.md) · [`entr`](../c-e/entr.md) · [`gammainccinv`](../f-k/gammainccinv.md) · [`gammaincinv`](../f-k/gammaincinv.md) · [`gdtr`](../f-k/gdtr.md) · [`gdtrix`](../f-k/gdtrix.md)
<!-- END GENERATED -->

Negative binomial cumulative distribution function `P(X ≤ k)`: probability of at most `k` failures before the `n`-th success (`scipy.special.nbdtr` parity).

## Details

- `nbdtrc` is the complement tail, `nbdtri` solves the CDF for `p`, `nbdtrik` for a continuous `k`, and `nbdtrin` for a continuous `n`.
- Follows the shared cdflib NaN contract.

## Examples

### Basic Examples

```ts
nbdtr(2, 3, 0.5); // => 0.5
```

## See Also

[`nbdtrc`](nbdtrc.md).
