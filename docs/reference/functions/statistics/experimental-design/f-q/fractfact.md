# fractfact

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/factorial-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/factorial-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
fractfact(nFactorsOrGen: number | string | readonly string[], numRunsOrOpts?: number | FractFactOptions, opts?: FractFactOptions): number[][]
```

**See Also:** [`doeBlock`](../a-e/doeBlock.md) · [`ff2n`](ff2n.md) · [`foldover`](foldover.md) · [`fracfact`](fracfact.md) · [`fracfactgen`](fracfactgen.md) · [`fractalias`](fractalias.md) · [`fractionalFactorialDOE`](fractionalFactorialDOE.md) · [`fractionalFactorialTypes`](fractionalFactorialTypes.md)
<!-- END GENERATED -->

2-level fractional factorial design (the Mathcad form).

## Details

- `fractfact(generators)` delegates to `fracfact`; `fractfact(numFactors, numRuns?, opts?)` picks the minimum-aberration design with that power-of-2 run count (default `fractruns(numFactors, resolution)`).

## Examples

### Basic Examples

```ts
fractfact('a b c abc').length; // => 8
```

## See Also

[`fracfact`](fracfact.md) is the MATLAB name; [`fractionalFactorialDOE`](fractionalFactorialDOE.md) labels the object.
