# qmcQuad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/qmc-quad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/qmc-quad.ts)

**Surfaces:** functions export

**Usage**

```ts
qmcQuad(func: (x: number[]) => number, a: number | readonly number[], b: number | readonly number[], opts: QmcQuadOptions = {}): QmcQuadResult
```

<!-- END GENERATED -->

Quasi-Monte-Carlo quadrature (SciPy `qmc_quad`).

## Details

- `qmcQuad(f, a, b, opts?)` estimates the integral over the box by low-discrepancy sequences: `opts.nEstimates` replicates of `opts.nPoints` scrambled points, each mapped from `[0, 1)^d` to `[a, b]`, averaged as `{ integral, standardError }`; reversed bounds flip the sign.
- `opts.qrng` picks the sequence (Sobol by default), and `opts.log`/`opts.seed` complete the options; bounds must be finite and matched.

## Examples

### Basic Examples

Integrate `x^2 + y^2` over the unit square, whose value is `2/3`:

```ts
qmcQuad((x) => x[0] * x[0] + x[1] * x[1], [0, 0], [1, 1], { seed: 42 }).integral; // => 0.6664380248014707
```

## See Also

[`monteCarloIntegrate`](../m/monteCarloIntegrate.md) is the pseudo-random sibling, and [`cubature`](../c-2/cubature.md) adapts deterministically.
