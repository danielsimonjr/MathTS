# integralInterpolant

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/integral-interpolant.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/integral-interpolant.ts)

**Surfaces:** functions export

**Usage**

```ts
integralInterpolant(integrand: (x: number) => number, lower: number, upper: number, opts?: IntegralInterpolantOptions): IntegralInterpolant
```

<!-- END GENERATED -->

Reusable definite-integral interpolant (MATLAB `integralInterpolant`).

## Details

- `integralInterpolant(f, lower, upper, opts?)` builds the antiderivative interpolant `F(x) = integral from lower to x` of the integrand `f` over the finite interval, splitting adaptively into Chebyshev panels under `opts.relTol`, `opts.absTol`, `opts.waypoints` and `opts.maxPanels`.
- The instance evaluates with `evaluate(x)` (a point inside the bounds), integrates between any two interior points with `integrate(a, b)` and differentiates back with `derivative(x)`.

## Examples

### Basic Examples

Build once, evaluate and integrate:

```ts
const F = integralInterpolant(Math.sin, 0, Math.PI);
F.evaluate(Math.PI / 2); // => 0.9999999999999998
F.integrate(0, Math.PI); // => 2
F.derivative(Math.PI / 2); // => 1
```

## See Also

[`definiteIntegral`](../d/definiteIntegral.md) and [`integral`](integral.md) integrate once, and [`quadgk`](../q/quadgk.md) exposes the adaptive rule.
