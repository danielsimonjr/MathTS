# fractalias

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/factorial-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/factorial-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
fractalias(generatorsOrFactors: string | readonly string[] | number, numRunsOrOpts?: number | FractAliasOptions, opts?: FractAliasOptions): FractAliasResult
```

**See Also:** [`doeBlock`](../a-e/doeBlock.md) · [`ff2n`](ff2n.md) · [`foldover`](foldover.md) · [`fracfact`](fracfact.md) · [`fracfactgen`](fracfactgen.md) · [`fractfact`](fractfact.md) · [`fractionalFactorialDOE`](fractionalFactorialDOE.md) · [`fractionalFactorialTypes`](fractionalFactorialTypes.md)
<!-- END GENERATED -->

Defining relation, resolution and alias chains of a 2-level fractional factorial.

## Details

- `fractalias(generatorsOrFactors, ...)` accepts the generator string or array, or `(numFactors, numRuns)` and builds the design itself; the result carries `generators`, `definingRelations`, `resolution` and `aliases`.

## Examples

### Basic Examples

```ts
fractalias('a b c abc').resolution; // => 4
fractalias('a b c abc').definingRelations; // => ['ABCD']
```

## See Also

{fractresol@experimental-design} reads the resolution alone; {fractruns@experimental-design} sizes the design.
