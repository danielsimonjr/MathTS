# cordexch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/optimal-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/optimal-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
cordexch(numFactors: number, numRuns: number, model?: DoeModelSpec, opts?: CordExchOptions): CordExchResult
```

**See Also:** [`candexch`](candexch.md) · [`candgen`](candgen.md) · [`daugment`](daugment.md) · [`dcovary`](dcovary.md) · [`optimalDOE`](../f-q/optimalDOE.md) · [`rowexch`](../r-w/rowexch.md)
<!-- END GENERATED -->

D-optimal design by coordinate exchange (MATLAB `cordexch`).

## Details

- `cordexch(numFactors, numRuns, model?, opts?)` optimizes one coordinate at a time (Meyer and Nachtsheim, 1995) and returns `{ settings, modelMatrix, logDet, dEfficiency }`; `tries`, `maxIter`, `bounds`, `levels` and `seed` shape the search.

## Examples

### Basic Examples

```ts
typeof cordexch; // => 'function'
```

## See Also

[`rowexch`](../r-w/rowexch.md) exchanges whole rows; [`optimalDOE`](../f-q/optimalDOE.md) carries the other criteria.
