# jacobian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-autograd`](https://www.npmjs.com/package/@danielsimonjr/mathts-autograd)

**Source:** [`autograd/src/grad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/autograd/src/grad.ts)

**Surfaces:** package root

**Usage**

```ts
jacobian(fn: ScalarFn, x: NumericInput): number[][]
```

**See Also:** [`derivative`](derivative.md) · [`grad`](grad.md) · [`valueAndGrad`](valueAndGrad.md)
<!-- END GENERATED -->

Jacobian matrix of a vector-valued function of a vector, one reverse pass per output row.

## Details

- `f` maps a `TapedTensor` of shape `[n]` to a result of length `m`; the returned array is
  `m × n` in row-major output order, so `rows[r][k]` is `∂y[r] / ∂x[k]`.
- One `Tape` is built and replayed per output row, seeded with a unit vector at row `r`, so
  the cost grows with the number of output components. For one scalar output, the single row
  equals the gradient, the same numbers [`grad`](grad.md) returns.
- `x` may be a number, a number array, a `Float64Array` or a rank-N `Tensor`; its data is
  flattened internally for the rows and the input is copied, so the caller's array never
  changes.
- The name `jacobian` also names a CAS function of the functions package that acts on
  symbolic vector fields; this page documents the autograd one, which numerically
  differentiates `TapedTensor` functions.

## Examples

### Basic Examples

```ts
const { jacobian } = autograd;
jacobian((t) => t.square().sum(), [1, 2, 3]); // => [[2, 4, 6]]
jacobian((t) => t.mul(t).add(t), [2, 5]); // => [[5, 0], [0, 11]]
```

### Properties & Relations

```ts
const { jacobian } = autograd;
jacobian((t) => t.square().sum(), [1, 2, 3]); // => [[2, 4, 6]]
grad((t) => t.square().sum())([1, 2, 3]); // => [2, 4, 6]
```

## See Also

[`grad`](grad.md) and [`valueAndGrad`](valueAndGrad.md) handle the scalar-output case, and
[`forwardGrad`](forwardGrad.md) computes the full Jacobian of a tensor function with
forward-mode traces.
