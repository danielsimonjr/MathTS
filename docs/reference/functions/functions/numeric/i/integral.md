# integral

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/quad-vec.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/quad-vec.ts)

**Surfaces:** functions export

**Usage**

```ts
integral(f: (x: number) => number, xmin: number, xmax: number, opts?: IntegralOptions): number
integral(f: (x: number) => readonly number[] | Float64Array, xmin: number, xmax: number, opts?: IntegralOptions): number[]
integral(f: (x: number) => QuadVecOutput, xmin: number, xmax: number, opts?: IntegralOptions): NDNumericArray
integral(f: (x: number) => QuadVecOutput, xmin: number, xmax: number, opts: IntegralOptions = {}): NDNumericArray
```

**See Also:** [`quadVec`](../q/quadVec.md) · [`quadgk`](../q/quadgk.md)
<!-- END GENERATED -->

Adaptive numerical integration, scalar or array-valued (MATLAB `integral`).

## Details

- `integral(f, xmin, xmax, opts?)` integrates the scalar or array-valued integrand over finite or infinite limits, adapting panels with interior waypoints; the auto-detection treats an array return as array-valued, or `opts.arrayValued` forces it.
- The options carry `absTol`, `relTol`, `waypoints`, `arrayValued` and `maxPanels`; a non-finite improper estimate throws.
- `definiteIntegral` is the method-selector wrapper over the same engine.

## Examples

### Basic Examples

The full-line Gaussian, whose value is `sqrt(pi)`:

```ts
integral((x) => Math.exp(-x * x), -Infinity, Infinity); // => 1.7724538509055163
Math.sqrt(Math.PI); // => 1.7724538509055159
```

## See Also

[`integral2`](integral2.md) and [`integral3`](integral3.md) go multi-dimensional, [`quadgk`](../q/quadgk.md) exposes the rule, and [`definiteIntegral`](../d/definiteIntegral.md) selects methods.
