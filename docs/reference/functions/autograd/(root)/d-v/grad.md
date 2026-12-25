# grad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-autograd`](https://www.npmjs.com/package/@danielsimonjr/mathts-autograd)

**Source:** [`autograd/src/grad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/autograd/src/grad.ts)

**Surfaces:** package root

**Usage**

```ts
grad(fn: ScalarFn): (x: NumericInput) => Float64Array
```

**See Also:** [`derivative`](derivative.md) · [`jacobian`](jacobian.md) · [`valueAndGrad`](valueAndGrad.md)
<!-- END GENERATED -->

Gradient function of a scalar-valued function: `grad(f)(x)` returns the gradient ∇f(x).

## Details

- `f` must build its result from `TapedTensor` operations only (`add`, `mul`, `sin`, `sum`,
  `matmul` and friends), because only these record adjoints on the tape. A result built from
  the plain tensor ops of another package loses the tape and the gradient is wrong.
- The result of `f` must have length 1 — a scalar `TapedTensor`. Reduce with `.sum()` or
  `.mean()`, or use [`jacobian`](jacobian.md) for a vector result. A non-scalar result throws
  from [`valueAndGrad`](valueAndGrad.md), which `grad` calls on every evaluation.
- `x` may be a number, a number array, a `Float64Array` or a rank-N `Tensor`. The input is
  copied, so the caller's array never changes. The result is a `Float64Array` with the same
  size as `x`'s data.
- The call `grad(f)` itself validates that `f` is a function and throws a `TypeError`
  otherwise; no work runs until the returned closure is called with a point.

## Examples

### Basic Examples

```ts
grad((t) => t.square().sum())([1, 2, 3]); // => [2, 4, 6]
Array.from(grad((t) => t.sin().sum())(0.5)); // => [0.8775825618903728]
```

### Properties & Relations

```ts
Array.from(valueAndGrad((t) => t.square().sum(), [1, 2, 3]).grad); // => [2, 4, 6]
```

## See Also

[`valueAndGrad`](valueAndGrad.md) returns the value and the gradient in one pass,
[`derivative`](derivative.md) is the scalar point derivative, and
[`jacobian`](jacobian.md) handles vector-valued results.
