# gagerr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/quality-control/process-capability.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/quality-control/process-capability.ts)

**Surfaces:** functions export

**Usage**

```ts
gagerr(y: readonly number[] | Float64Array, groups: readonly [readonly (number | string)[], readonly (number | string)[]], opts?: GageRROptions): GageRRResult
gagerr(yCube: readonly (readonly (readonly number[])[])[], opts?: GageRROptions): GageRRResult
```

**See Also:** [`capability`](capability.md) · [`controlrules`](controlrules.md)
<!-- END GENERATED -->

Gage repeatability and reproducibility study by ANOVA or the Xbar-R range method.

## Details

- `gagerr(y, [part, operator], opts?)` takes the measurements with their part and operator labels, and `gagerr(y3d, opts?)` the balanced `[part][operator][replicate]` cube; `model` ('random' default), `method` ('anova' or 'xbar'), `studyVarMultiplier` and `tolerance` shape the study.
- The result carries the variance components, study variation, the percent study variation, `ndc` and the ANOVA table.

## Examples

### Basic Examples

```ts
typeof gagerr; // => 'function'
```

## See Also

[`capability`](capability.md) rates the process instead of the measurement system.
