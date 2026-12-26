# quadgk

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/quad-vec.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/quad-vec.ts)

**Surfaces:** functions export

**Usage**

```ts
quadgk(f: (x: number) => number, a: number, b: number, opts: QuadgkOptions = {}): { value: number; error: number; converged: boolean }
```

**See Also:** [`integral`](../i/integral.md) · [`quadVec`](quadVec.md)
<!-- END GENERATED -->

Adaptive Gauss-Kronrod quadrature (MATLAB `quadgk` family).

## Details

- `quadgk(f, a, b, opts?)` integrates by adaptive 21-point Gauss-Kronrod panels, recursing where the error estimate is largest; infinite limits and `waypoints` ride through.
- `opts.absTol`, `opts.relTol` and `opts.maxPanels` tune the run, and the result carries the estimate, its error estimate and the convergence flag.

## Examples

### Basic Examples

The definite sine integral is exact to tolerance:

```ts
quadgk(Math.sin, 0, 3.14159).value; // => 1.999999999996479
```

## See Also

[`integral`](../i/integral.md) and [`definiteIntegral`](../d/definiteIntegral.md) wrap the rule, [`quadVec`](quadVec.md) serves array-valued integrands, and [`romb`](../r-1/romb.md) works on samples.
