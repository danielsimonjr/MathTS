# fractresol

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/factorial-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/factorial-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
fractresol(generatorsOrFactors: string | readonly string[] | number, numRuns?: number): number
```

**See Also:** [`doeBlock`](../a-e/doeBlock.md) · [`ff2n`](ff2n.md) · [`foldover`](foldover.md) · [`fracfact`](fracfact.md) · [`fracfactgen`](fracfactgen.md) · [`fractalias`](fractalias.md) · [`fractfact`](fractfact.md) · [`fractionalFactorialDOE`](fractionalFactorialDOE.md)
<!-- END GENERATED -->

Resolution of a 2-level fractional factorial design.

## Details

- `fractresol(generatorsOrFactors, ...)` reads the smallest defining-relation word length of the design built from the generator string, or from `(numFactors, numRuns)`.

## Examples

### Basic Examples

```ts
fractresol('a b c abc'); // => 4
```

## See Also

{fractalias@experimental-design} gives the full chain; {fractruns@experimental-design} sizes the run count.
