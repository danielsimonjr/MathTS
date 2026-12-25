# copulastat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/copulas/copula-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/copulas/copula-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
copulastat(family: 't', param: number, nu: number, options?: CopulaRankOptions): number
copulastat(family: 't', param: readonly (readonly number[])[], nu: number, options?: CopulaRankOptions): number[][]
copulastat(family: Exclude<CopulaFamily, 't'>, param: number, options?: CopulaRankOptions): number
copulastat(family: 'Gaussian', param: readonly (readonly number[])[], options?: CopulaRankOptions): number[][]
```

**See Also:** [`copulacdf`](copulacdf.md) · [`copulaparam`](copulaparam.md) · [`copulapdf`](copulapdf.md) · [`copularnd`](copularnd.md)
<!-- END GENERATED -->
