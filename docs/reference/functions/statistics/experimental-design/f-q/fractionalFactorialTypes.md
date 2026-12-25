# fractionalFactorialTypes

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/factorial-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/factorial-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
fractionalFactorialTypes(filter?: FractionalFactorialTypesFilter): FractionalFactorialTypeInfo[]
```

**See Also:** [`doeBlock`](../a-e/doeBlock.md) · [`ff2n`](ff2n.md) · [`foldover`](foldover.md) · [`fracfact`](fracfact.md) · [`fracfactgen`](fracfactgen.md) · [`fractalias`](fractalias.md) · [`fractfact`](fractfact.md) · [`fractionalFactorialDOE`](fractionalFactorialDOE.md)
<!-- END GENERATED -->

Catalog of standard 2-level fractional factorial designs.

## Details

- `fractionalFactorialTypes(filter?)` lists the designs with their `type` name, `generators`, resolution and defining relation; the filter reads `numFactors`, `minResolution` and / or `maxRuns`.

## Examples

### Basic Examples

```ts
const list = fractionalFactorialTypes();
list.length; // => 35
```

## See Also

[`fractionalFactorialDOE`](fractionalFactorialDOE.md) builds one of the listed designs.
