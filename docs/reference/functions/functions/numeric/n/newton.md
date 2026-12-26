# newton

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/root-finding/open-root-finders.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/root-finding/open-root-finders.ts)

**Surfaces:** functions export

**Usage**

```ts
newton(f: (x: f64) => f64, x0: f64, opts?: NewtonOptions<f64>): f64
newton(f: (x: UnitInstance) => NumericOrUnit, x0: UnitInstance, opts?: NewtonOptions<UnitInstance>): UnitInstance
newton(f: (x: f64) => UnitInstance, x0: f64, opts?: NewtonOptions<f64>): f64
newton(f: (x: NumericOrUnit) => NumericOrUnit, x0: NumericOrUnit, opts?: NewtonOptions<NumericOrUnit>): NumericOrUnit
newton(f: (x: never) => unknown, x0: NumericOrUnit, opts?: NewtonOptions<never>): NumericOrUnit
```

**See Also:** [`halley`](../g-h/halley.md) · [`secant`](../s-1/secant.md)
<!-- END GENERATED -->

Newton-Raphson root of a scalar function.

## Details

- `newton(f, x0, opts?)` iterates `x <- x - f/f'` against the derivative — analytic under `opts.fprime`, central-difference otherwise — until the step reaches `opts.tol` or `opts.maxIter` steps pass.
- Units run through like the other open finders; a singular or non-converging iteration throws.

## Examples

### Basic Examples

The square root of two in one shot:

```ts
newton((x) => x * x - 2, 1); // => 1.4142135623730951
```

## See Also

[`halley`](../g-h/halley.md) lifts the order to cubic, [`secant`](../s-1/secant.md) runs derivative-free, and [`rootScalar`](../r-1/rootScalar.md) dispatches.
