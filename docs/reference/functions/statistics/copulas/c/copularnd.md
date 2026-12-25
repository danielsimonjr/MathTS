# copularnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/copulas/copula-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/copulas/copula-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
copularnd(family: 't', param: number | readonly (readonly number[])[], nu: number, n: number, options?: StreamOptions): number[][]
copularnd(family: Exclude<CopulaFamily, 't'>, param: number | readonly (readonly number[])[], n: number, options?: CopularndOptions): number[][]
```

**See Also:** [`copulacdf`](copulacdf.md) · [`copulaparam`](copulaparam.md) · [`copulapdf`](copulapdf.md) · [`copulastat`](copulastat.md)
<!-- END GENERATED -->

Random copula points, one row per draw.

## Details

- `copularnd('Gaussian', rho, n)` and the other families draw `n` rows; for the t copula `nu` comes before `n`, and the options take `seed` or `stream` and, for the Archimedean copulas, `dimension`.

## Examples

### Basic Examples

```ts
copularnd('Clayton', 2, 3, { seed: 1 }).length; // => 3
```

## See Also

[`copulafit`](copulafit.md) fits the drawn points.
