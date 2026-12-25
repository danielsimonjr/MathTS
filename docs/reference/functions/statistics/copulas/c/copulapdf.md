# copulapdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/copulas/copula-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/copulas/copula-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
copulapdf(family: CopulaFamily, u: readonly ArrayLike<number>[], param: number | readonly (readonly number[])[], nu?: number): number[]
```

**See Also:** [`copulacdf`](copulacdf.md) · [`copulaparam`](copulaparam.md) · [`copularnd`](copularnd.md) · [`copulastat`](copulastat.md)
<!-- END GENERATED -->

Copula density at the rows of `u` (0 outside the open unit cube).

## Details

- `family`, `param` and `nu` read as in `copulacdf`; a point not inside the open unit cube gets 0.

## Examples

### Basic Examples

```ts
copulapdf('Clayton', [[0.5, 0.5]], 1); // => [1.1851851851851856]
```

## See Also

[`copulacdf`](copulacdf.md) integrates it.
