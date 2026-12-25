# rowexch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/optimal-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/optimal-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
rowexch(numFactors: number, numRuns: number, model?: DoeModelSpec, opts?: RowExchOptions): RowExchResult
```

**See Also:** [`candexch`](../a-e/candexch.md) · [`candgen`](../a-e/candgen.md) · [`cordexch`](../a-e/cordexch.md) · [`daugment`](../a-e/daugment.md) · [`dcovary`](../a-e/dcovary.md) · [`optimalDOE`](../f-q/optimalDOE.md)
<!-- END GENERATED -->

D-optimal design from candidate generation plus Fedorov exchange (MATLAB `rowexch`).

## Details

- `rowexch(numFactors, numRuns, model?, opts?)` returns `{ settings, modelMatrix, rowIndices, logDet, dEfficiency }`.

## Examples

### Basic Examples

```ts
rowexch(2, 4, 'linear').settings.length; // => 4
```

## See Also

[`cordexch`](../a-e/cordexch.md) exchanges coordinates instead of rows.
