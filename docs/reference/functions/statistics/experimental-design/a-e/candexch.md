# candexch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/optimal-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/optimal-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
candexch(fxcand: readonly (readonly number[])[], numRuns: number, opts?: CandExchOptions): CandExchResult
```

**See Also:** [`candgen`](candgen.md) · [`cordexch`](cordexch.md) · [`daugment`](daugment.md) · [`dcovary`](dcovary.md) · [`optimalDOE`](../f-q/optimalDOE.md) · [`rowexch`](../r-w/rowexch.md)
<!-- END GENERATED -->

D-optimal subset of candidate rows by the Fedorov exchange (MATLAB `candexch`).

## Details

- `candexch(fxcand, numRuns, opts?)` selects `numRuns` row indices (with replacement, `numRuns >= p`) and returns `{ rowIndices, modelMatrix, logDet, dEfficiency }`; `tries`, `maxIter`, `start` and `seed` shape the search.

## Examples

### Basic Examples

```ts
const g = candgen(2, 'linear', { levels: [3, 3] });
candexch(g.modelMatrix, 4).rowIndices.length; // => 4
```

## See Also

[`rowexch`](../r-w/rowexch.md) chains candgen and candexch.
