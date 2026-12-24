# bdtr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/scipy-special-aliases.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/scipy-special-aliases.ts)

**Surfaces:** functions export

**Usage**

```ts
bdtr(k: number, n: number, p: number): number
```

**See Also:** [`betaincinv`](betaincinv.md) · [`chdtri`](../c-e/chdtri.md) · [`entr`](../c-e/entr.md) · [`gammainccinv`](../f-k/gammainccinv.md) · [`gammaincinv`](../f-k/gammaincinv.md) · [`gdtr`](../f-k/gdtr.md) · [`gdtrix`](../f-k/gdtrix.md) · [`klDiv`](../f-k/klDiv.md)
<!-- END GENERATED -->

Binomial cumulative distribution function `P(X ≤ k)` for `n` trials at success probability `p` (`scipy.special.bdtr` parity).

## Details

- `bdtrc` is the complement `P(X > k)`, `bdtri` inverts the CDF in `p`, `bdtrik` solves for a continuous `k`, and `bdtrin` for a continuous `n`.
- A probability outside `[0, 1]`, a NaN argument, or an equation without a solution returns NaN; the edge of a failed search is not reported.

## Examples

### Basic Examples

```ts
bdtr(2, 5, 0.5); // => 0.5
```

## See Also

[`bdtrc`](bdtrc.md) and [`bdtri`](bdtri.md).
