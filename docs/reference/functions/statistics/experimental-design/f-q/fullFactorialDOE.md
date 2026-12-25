# fullFactorialDOE

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/factorial-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/factorial-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
fullFactorialDOE(levels: readonly number[], opts?: FullFactorialDOEOptions): FullFactorialDOEResult
```

**See Also:** [`doeBlock`](../a-e/doeBlock.md) · [`ff2n`](ff2n.md) · [`foldover`](foldover.md) · [`fracfact`](fracfact.md) · [`fracfactgen`](fracfactgen.md) · [`fractalias`](fractalias.md) · [`fractfact`](fractfact.md) · [`fractionalFactorialDOE`](fractionalFactorialDOE.md)
<!-- END GENERATED -->

Labeled full factorial DOE object with level values, replicates and center points.

## Details

- `fullFactorialDOE(levels, opts?)` returns `design`, `codedDesign`, `factorNames` (defaults 'X1', 'X2', ...), `levels`, `numRuns` and `numFactors`, with `levelValues`, replicates, center points and randomization as options.

## Examples

### Basic Examples

```ts
const f = fullFactorialDOE([3, 2]);
f.numRuns; // => 6
```

## See Also

[`fullfact`](fullfact.md) is the matrix-only form; [`fractionalFactorialDOE`](fractionalFactorialDOE.md) is the fractional object.
