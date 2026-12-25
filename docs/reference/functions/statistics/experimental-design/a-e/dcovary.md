# dcovary

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/optimal-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/optimal-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
dcovary(numFactors: number, covariates: readonly (readonly number[])[], model?: DoeModelSpec, opts?: Omit<CordExchOptions, 'initDesign'>): DCovaryResult
```

**See Also:** [`candexch`](candexch.md) · [`candgen`](candgen.md) · [`cordexch`](cordexch.md) · [`daugment`](daugment.md) · [`optimalDOE`](../f-q/optimalDOE.md) · [`rowexch`](../r-w/rowexch.md)
<!-- END GENERATED -->

D-optimal design with fixed per-run covariates in the model.

## Details

- `dcovary(numFactors, covariates, model?, opts?)` optimizes the controllable factors over the given `covariates` (one row per run), in the combined model; the result carries `settings`, `covariates`, `fullDesign`, `modelMatrix`, `logDet` and `dEfficiency`.

## Examples

### Basic Examples

```ts
typeof dcovary; // => 'function'
```

## See Also

{cordexch@experimental-design} is the covariate-free form.
