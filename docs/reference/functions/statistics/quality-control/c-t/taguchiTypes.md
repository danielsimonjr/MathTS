# taguchiTypes

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/quality-control/taguchi.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/quality-control/taguchi.ts)

**Surfaces:** functions export

**Usage**

```ts
taguchiTypes(filter?: TaguchiTypesFilter): TaguchiTypeInfo[]
```

**See Also:** [`mtaguchi`](mtaguchi.md) · [`taguchi`](taguchi.md) · [`taguchiDOE`](taguchiDOE.md)
<!-- END GENERATED -->

Catalog of standard Taguchi orthogonal arrays.

## Details

- `taguchiTypes(filter?)` lists the arrays with their run counts, column capacities and level structures; the filter reads `numFactors`, `levels` and / or `maxRuns`.

## Examples

### Basic Examples

```ts
taguchiTypes().length; // => 10
```

## See Also

{taguchi@quality-control} builds one of the listed arrays.
