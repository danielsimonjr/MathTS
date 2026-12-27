# gdtrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/scipy-special-aliases.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/scipy-special-aliases.ts)

**Surfaces:** functions export

**Usage**

```ts
gdtrix(a: number, b: number, p: number): number
```

**See Also:** [`bdtr`](../a-b/bdtr.md) · [`betaincinv`](../a-b/betaincinv.md) · [`chdtri`](../c-e/chdtri.md) · [`entr`](../c-e/entr.md) · [`gammainccinv`](gammainccinv.md) · [`gammaincinv`](gammaincinv.md) · [`gdtr`](gdtr.md) · [`klDiv`](klDiv.md)
<!-- END GENERATED -->

Inverse of the gamma CDF with respect to the evaluation point: solves `P(b, a·x) = p` for `x` (`scipy.special.gdtrix` parity).

## Details

- Equivalent to the gamma quantile `p^(1/b) / a` form; a non-positive rate or shape gives NaN.

## Examples

### Basic Examples

```ts
gdtrix(1, 2, 0.5939941502901617); // => 2
```

## See Also

[`gdtr`](gdtr.md) and [`gammaQuantile`](gammaQuantile.md).
