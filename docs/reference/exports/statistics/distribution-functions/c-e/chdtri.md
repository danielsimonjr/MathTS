# chdtri

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/scipy-special-aliases.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/scipy-special-aliases.ts)

**Surfaces:** functions export

**Usage**

```ts
chdtri(v: number, y: number): number
```

**See Also:** [`bdtr`](../a-b/bdtr.md) · [`betaincinv`](../a-b/betaincinv.md) · [`entr`](entr.md) · [`gammainccinv`](../f-k/gammainccinv.md) · [`gammaincinv`](../f-k/gammaincinv.md) · [`gdtr`](../f-k/gdtr.md) · [`gdtrix`](../f-k/gdtrix.md) · [`klDiv`](../f-k/klDiv.md)
<!-- END GENERATED -->

Inverse of the chi-squared survival function: solves `Q(v/2, x/2) = y` for `x` (`scipy.special.chdtri` parity).

## Details

- Equivalent to the chi-squared quantile at `1 − y `.
- A probability outside `[0, 1]` gives NaN.

## Examples

### Basic Examples

```ts
chdtri(1, 0.05); // => 3.8414588206941276
```

## See Also

[`chdtriv`](chdtriv.md) solves for the degrees of freedom.
