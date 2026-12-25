# daugment

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/optimal-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/optimal-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
daugment(startDesign: readonly (readonly number[])[], numRuns: number, model?: DoeModelSpec, opts?: Omit<CordExchOptions, 'initDesign'>): DAugmentResult
```

**See Also:** [`candexch`](candexch.md) · [`candgen`](candgen.md) · [`cordexch`](cordexch.md) · [`dcovary`](dcovary.md) · [`optimalDOE`](../f-q/optimalDOE.md) · [`rowexch`](../r-w/rowexch.md)
<!-- END GENERATED -->

D-optimal augmentation of an existing design with fixed original runs.

## Details

- `daugment(startDesign, numRuns, model?, opts?)` appends `numRuns` runs by coordinate exchange while the original runs stay fixed; the result carries `settings`, `addedSettings`, `modelMatrix`, `logDet` and `dEfficiency`.

## Examples

### Basic Examples

```ts
daugment(
  [
    [1, -1],
    [1, 1],
  ],
  2,
  'linear'
).addedSettings.length; // => 2
```

## See Also

{cordexch@experimental-design} starts from scratch.
