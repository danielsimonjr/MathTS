# differentiate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/differentiation/differentiate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/differentiation/differentiate.ts)

**Surfaces:** functions export

**Usage**

```ts
differentiate(f: (x: number) => number, x: number, opts?: DifferentiateOptions): DifferentiateResult<number>
differentiate(f: (x: number) => number, x: readonly number[] | Float64Array, opts?: DifferentiateOptions): DifferentiateResult<number[]>
differentiate(f: (x: number) => number, x: number | readonly number[] | Float64Array, opts: DifferentiateOptions = {}): DifferentiateResult<number> | DifferentiateResult<number[]>
```

**See Also:** [`differentiateHessian`](differentiateHessian.md) · [`differentiateJacobian`](differentiateJacobian.md) · [`riddersDerivative`](../r-1/riddersDerivative.md)
<!-- END GENERATED -->

Adaptive numerical differentiation of a scalar function (SciPy `differentiate`).

## Details

- `differentiate(f, x)` estimates `f'(x)` with high-order Fornberg finite-difference stencils (default accuracy `order = 8`) and Richardson step reduction, returning `{ df, error, success, status, nit, nfev, x }`.
- A vector `x` evaluates elementwise and returns an array `df`; `opts` carries `rtol`, `atol`, `tolerances`, `maxiter`, `order`, `initialStep`, `stepFactor`, `stepDirection` and the stencil width `n`.
- Invalid step, order, tolerance or iteration settings throw.

## Examples

### Basic Examples

```ts
differentiate(Math.sin, 0.5).df; // => 0.8775825618900489
```

Elementwise over an array:

```ts
differentiate(Math.exp, [0, 1]).df; // => [0.9999999999996325, 2.71828182845804]
```

## See Also

[`derivativeNumeric`](derivativeNumeric.md) is the simple classical estimate, and [`differentiateJacobian`](differentiateJacobian.md) generalizes to vector functions.
