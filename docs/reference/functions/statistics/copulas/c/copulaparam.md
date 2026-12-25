# copulaparam

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/copulas/copula-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/copulas/copula-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
copulaparam(family: 't', r: number, nu: number, options?: CopulaRankOptions): number
copulaparam(family: 't', r: readonly (readonly number[])[], nu: number, options?: CopulaRankOptions): number[][]
copulaparam(family: Exclude<CopulaFamily, 't'>, r: number, options?: CopulaRankOptions): number
copulaparam(family: 'Gaussian', r: readonly (readonly number[])[], options?: CopulaRankOptions): number[][]
```

**See Also:** [`copulacdf`](copulacdf.md) · [`copulapdf`](copulapdf.md) · [`copularnd`](copularnd.md) · [`copulastat`](copulastat.md)
<!-- END GENERATED -->

The copula parameter with a given rank correlation (the inverse of `copulastat`).

## Details

- `copulaparam(family, r, ...)` solves for the correlation or family parameter of the rank correlation `r` (Kendall's tau by default); `r` must lie in [-1, 1], and in [0, 1] for Clayton and Gumbel.
- For the t copula `nu` comes before the options `{ type }` as in `copulastat`.

## Examples

### Basic Examples

```ts
copulaparam('Gumbel', 0.5); // => 2
```

## See Also

[`copulastat`](copulastat.md) is the forward form.
