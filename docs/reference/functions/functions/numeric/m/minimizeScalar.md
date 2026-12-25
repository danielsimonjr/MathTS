# minimizeScalar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimizers/minimize-scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimizers/minimize-scalar.ts)

**Surfaces:** functions export

**Usage**

```ts
minimizeScalar(f: (x: f64) => f64, opts?: { bracket?: [f64, f64]; bounds?: [f64, f64]; method?: 'bounded' | 'brent' | 'golden'; tol?: f64; maxIter?: i32; }): MinimizeScalarResult
minimizeScalar(f: (x: f64) => f64, a: f64, b: f64, opts?: Omit<MinimizeScalarOptions, 'bracket'>): MinimizeScalarResult
minimizeScalar(f: (x: UnitInstance) => NumericOrUnit, opts: { bracket: [UnitInstance, UnitInstance]; method?: 'bounded' | 'brent' | 'golden'; tol?: f64; maxIter?: i32; }): UnitMinimizeScalarResult
minimizeScalar(f: (x: UnitInstance) => NumericOrUnit, a: UnitInstance, b: UnitInstance, opts?: Omit<MinimizeScalarOptions, 'bracket'>): UnitMinimizeScalarResult
minimizeScalar(f: (x: f64) => UnitInstance, opts?: { bracket?: [f64, f64]; bounds?: [f64, f64]; method?: 'bounded' | 'brent' | 'golden'; tol?: f64; maxIter?: i32; }): UnitMinimizeScalarResult
minimizeScalar(f: (x: f64) => UnitInstance, a: f64, b: f64, opts?: Omit<MinimizeScalarOptions, 'bracket'>): UnitMinimizeScalarResult
minimizeScalar(f: (x: NumericOrUnit) => NumericOrUnit, optsOrA?: MinimizeScalarOptions | NumericOrUnit, b?: NumericOrUnit, opts?: MinimizeScalarOptions): MinimizeScalarResult | UnitMinimizeScalarResult
minimizeScalar(f: (x: never) => unknown, optsOrA?: MinimizeScalarOptions | NumericOrUnit, b?: NumericOrUnit, opts?: MinimizeScalarOptions): MinimizeScalarResult | UnitMinimizeScalarResult
```

<!-- END GENERATED -->

Scalar 1-D minimization with adaptive method selection.

## Details

- `minimizeScalar(f, opts)` minimizes a function of one variable over the given `bracket` or `bounds`, dispatching to Brent (with derivatives available) or bounded golden search; the result `{ x, fval }` reports the minimizer and its value.
- `opts.fullOutput: true` unpacks the full result fields, and `opts.tol`/`opts.maxiter` bound the search.

## Examples

### Basic Examples

```ts
minimizeScalar((x) => (x - 2) ** 2, { bracket: [0, 4] }).x; // => 2
```

## See Also

[`fminbnd`](../f-1/fminbnd.md) is the MATLAB form, `golden` the fixed rule, and `findMinimum` the elementwise batch.
