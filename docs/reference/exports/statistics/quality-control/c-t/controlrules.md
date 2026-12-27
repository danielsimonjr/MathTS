# controlrules

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/quality-control/process-capability.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/quality-control/process-capability.ts)

**Surfaces:** functions export

**Usage**

```ts
controlrules(rules: ControlRuleSpec, x: readonly number[] | Float64Array, cl: number | readonly number[] | Float64Array, se: number | readonly number[] | Float64Array): ControlRulesResult
```

**See Also:** [`capability`](capability.md) · [`gagerr`](gagerr.md)
<!-- END GENERATED -->

Western Electric and Nelson control-chart rules over a charted series.

## Details

- `controlrules(rules, x, cl, se)` evaluates `we1`..`we4` and `n1`..`n8` (or the 'we' / 'nelson' shorthands) against the centerline `cl` and standard error `se`; the result carries the per-point `violations`, `anyViolation`, the `rules` run and `violatedIndices`.
- `we1` is one point beyond 3 sigma, `n2` nine on one side, `n3` six strictly running and `n4` fourteen alternating, among the others.

## Examples

### Basic Examples

```ts
controlrules('we1', [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 0, 1).violations[0][0]; // => false
```

## See Also

[`capability`](capability.md) rates the process these rules watch.
