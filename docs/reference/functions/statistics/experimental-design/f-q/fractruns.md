# fractruns

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/factorial-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/factorial-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
fractruns(numFactors: number, resolution?: number): number
```

**See Also:** [`doeBlock`](../a-e/doeBlock.md) · [`ff2n`](ff2n.md) · [`foldover`](foldover.md) · [`fracfact`](fracfact.md) · [`fracfactgen`](fracfactgen.md) · [`fractalias`](fractalias.md) · [`fractfact`](fractfact.md) · [`fractionalFactorialDOE`](fractionalFactorialDOE.md)
<!-- END GENERATED -->

Minimum power-of-2 run count for a 2-level fractional factorial of a resolution.

## Details

- `fractruns(numFactors, resolution)` is the smallest run count that reaches the target resolution.

## Examples

### Basic Examples

```ts
fractruns(4, 3); // => 8
```

## See Also

{fractfact@experimental-design} generates the design at that size.
