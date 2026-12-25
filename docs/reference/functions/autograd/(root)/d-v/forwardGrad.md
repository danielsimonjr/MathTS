# forwardGrad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-autograd`](https://www.npmjs.com/package/@danielsimonjr/mathts-autograd)

**Source:** [`autograd/src/forward-grad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/autograd/src/forward-grad.ts)

**Surfaces:** package root

**Usage**

```ts
forwardGrad(fn: (x: Tensor) => Tensor, x: Tensor): { value: Tensor; jacobian: Tensor; }
```

**See Also:** [`forwardDiagonalGrad`](forwardDiagonalGrad.md)
<!-- END GENERATED -->

Value and full dense Jacobian of a tensor function by forward-mode (dual-number) AD.

## Details

- One dual-number trace per input flat index: a unit tangent sits at index `k`, and the
  extracted tangent of the result is the `k`-th column of the Jacobian. A n-element input
  costs n traces, so prefer [`forwardDiagonalGrad`](forwardDiagonalGrad.md) for a same-shape
  elementwise map (one trace) and [`reverseGrad`](reverseGrad.md) when many inputs feed few
  outputs.
- The Jacobian is laid out row-major as `[...value.shape, ...x.shape]`:
  `jacobian.data[kY * xSize + kX]` is `∂y[kY] / ∂x[kX]`, with `xSize` the number of input
  elements (`row-major of the output, flattened` ordering).
- `fn` must be AD-traceable: it receives a `DualTensor` and must return a `DualTensor` built
  from the argument with `add`/`sub`/`mul`/`scale`/unary ops (`exp`, `sin`, `square`, …).
  Returning a fresh `Tensor` throws — an untraced return would silently corrupt the
  Jacobian.
- The first call runs `fn` with a zero tangent to learn the output shape before the
  Jacobian is allocated.

## Examples

### Basic Examples

```ts
const x = Tensor.fromNested([2, 3, 4], [3]);
const { value, jacobian } = forwardGrad((t) => t.mul(t), x);
value.toNested(); // => [4, 9, 16]
jacobian.toNested(); // => [[4, 0, 0], [0, 6, 0], [0, 0, 8]]
```

### Properties & Relations

```ts
forwardGrad((t) => t, Tensor.fromNested([1, 2, 3], [3])).jacobian.toNested();
// => [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
```

## See Also

[`forwardDiagonalGrad`](forwardDiagonalGrad.md) returns only the diagonal of a same-shape
elementwise map in one trace, and [`reverseGrad`](reverseGrad.md) computes a
vector-Jacobian product by tape.
