# klDiv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/scipy-special-aliases.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/scipy-special-aliases.ts)

**Surfaces:** functions export

**Usage**

```ts
klDiv(x: number, y: number): number
klDiv(x: readonly number[], y: readonly number[]): number[]
klDiv(x: Float64Array, y: Float64Array): Float64Array
```

**See Also:** [`bdtr`](../a-b/bdtr.md) · [`betaincinv`](../a-b/betaincinv.md) · [`chdtri`](../c-e/chdtri.md) · [`entr`](../c-e/entr.md) · [`gammainccinv`](gammainccinv.md) · [`gammaincinv`](gammaincinv.md) · [`gdtr`](gdtr.md) · [`gdtrix`](gdtrix.md)
<!-- END GENERATED -->

Elementwise Kullback-Leibler divergence `x·ln(x/y) − x + y` (`scipy.special.kl_div` parity).

## Details

- Returns `0` when `x = y`, `Infinity` when `x > 0` and `y = 0`, and the limit value `y` when `x = 0`.
- Works on scalars and on arrays of equal length.

## Examples

### Basic Examples

```ts
klDiv(1, 2); // => 0.3068528194400546
klDiv([1, 2], [2, 1]); // => [0.3068528194400546, 0.3862943611198906]
```

## See Also

[`entr`](../c-e/entr.md) is the unpaired entropy.
