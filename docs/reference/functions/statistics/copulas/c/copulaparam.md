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
