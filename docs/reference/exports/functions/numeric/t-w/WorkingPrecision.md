# WorkingPrecision

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode/ode-options.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode/ode-options.ts)

**Surfaces:** functions export

**Usage**

```ts
WorkingPrecision(precision?: WorkingPrecisionValue): WorkingPrecisionSpec
```

**See Also:** [`StepMonitor`](../s-1/StepMonitor.md)
<!-- END GENERATED -->

Working-precision option handle (Mathematica `WorkingPrecision`).

## Details

- `WorkingPrecision(value?)` packs the precision directive the numeric solvers read in their options — `'MachinePrecision'` by default, or an integer of significant digits — tagging itself `kind: 'WorkingPrecision'` so the option parser verifies the type.

## Examples

### Basic Examples

```ts
WorkingPrecision(); // => { kind: 'WorkingPrecision', precision: 'MachinePrecision' }
```

## See Also

[`solveODE`](../../factories/s-t/solveODE.md) accepts a working precision when integrating an initial value problem.
