# dblquad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/rules-and-multiple-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/rules-and-multiple-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
dblquad(f: (y: number, x: number) => number, ax: number, bx: number, gy: Limit1, hy: Limit1, opts?: QuadOptions): QuadResult
```

**See Also:** [`clenshawCurtis`](../c-1/clenshawCurtis.md) · [`integral2`](../i/integral2.md) · [`integral3`](../i/integral3.md) · [`nquad`](../n/nquad.md) · [`quad2d`](../q/quad2d.md) · [`tanhSinh`](../t-w/tanhSinh.md) · [`tplquad`](../t-w/tplquad.md)
<!-- END GENERATED -->

Iterated double integral with an inner variable depending on the outer one (SciPy `dblquad`).

## Details

- `dblquad(f, ax, bx, gy, hy)` evaluates the iterated integral `∫[ax,bx] ∫[gy(x),hy(x)] f(y, x) dy dx`; the integrand takes `(y, x)` in the SciPy order, and each level runs the adaptive `quad` rule, including infinite limits.
- The inner limits `gy` and `hy` are constants or `(x) => number` functions; the result `{ value, error, converged }` carries the estimate, its error estimate and the convergence flag.
- `opts` (tolerances, subdivision caps) forwards to both levels.

## Examples

### Basic Examples

Integrate `x * y` over the unit square, whose value is `0.25`:

```ts
dblquad((y, x) => x * y, 0, 1, 0, 1).value; // => 0.2499999999999985
```

The full result reports the error estimate:

```ts
dblquad((y, x) => x * y, 0, 1, 0, 1).converged; // => true
```

### Properties and Relations

A triangular region with a variable inner limit:

```ts
dblquad(
  (y, x) => 1,
  0,
  1,
  (x) => 0,
  (x) => x
).value; // => 0.499999999999997
```

## See Also

[`cubature`](../c-2/cubature.md) subdivides the box directly, [`tplquad`](../t-w/tplquad.md) adds a third level, and [`integral2`](../i/integral2.md) is the MATLAB-shaped 2-D form.
