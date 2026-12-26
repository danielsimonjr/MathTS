# distributionNames

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/by-name.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/by-name.ts)

**Surfaces:** functions export

**Usage**

```ts
distributionNames(): string[]
```

**See Also:** [`distributionByName`](distributionByName.md) · [`icdf`](../i-q/icdf.md) · [`randomFromDist`](../r-w/randomFromDist.md)
<!-- END GENERATED -->

Sorted names of every family that `cdf`, `pdf`, `icdf`, `randomFromDist` and `distributionByName` accept.

## Details

- The function takes no arguments. Use the sorted result to populate a family selector, then pass the selected name and its parameters to `distributionByName`.

## Examples

### Basic Examples

```ts
distributionNames().includes('Normal'); // => true
```

## See Also

[`distributionByName`](distributionByName.md) builds one of the families.
