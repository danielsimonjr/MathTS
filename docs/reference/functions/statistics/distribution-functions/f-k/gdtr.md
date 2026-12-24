# gdtr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/scipy-special-aliases.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/scipy-special-aliases.ts)

**Surfaces:** functions export

**Usage**

```ts
gdtr(a: number, b: number, x: number): number
```

**See Also:** [`bdtr`](../a-b/bdtr.md) · [`betaincinv`](../a-b/betaincinv.md) · [`chdtri`](../c-e/chdtri.md) · [`entr`](../c-e/entr.md) · [`gammainccinv`](gammainccinv.md) · [`gammaincinv`](gammaincinv.md) · [`gdtrix`](gdtrix.md) · [`klDiv`](klDiv.md)
<!-- END GENERATED -->

Gamma CDF with rate `a` and shape `b` at `x`: `P(b, a·x)` (`scipy.special.gdtr` parity).

## Details

- Identical to [`gammaCDF`](gammaCDF.md) with the rate-scale parameterization renamed.

## Examples

### Basic Examples

```ts
gdtr(1, 2, 2); // => 0.5939941502901617
```

## See Also

[`gdtrc`](gdtrc.md) is the complement, and [`gdtrix`](gdtrix.md) inverts in `x`.
