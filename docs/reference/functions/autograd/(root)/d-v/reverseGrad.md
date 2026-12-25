# reverseGrad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-autograd`](https://www.npmjs.com/package/@danielsimonjr/mathts-autograd)

**Source:** [`autograd/src/reverse-grad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/autograd/src/reverse-grad.ts)

**Surfaces:** package root

**Usage**

```ts
reverseGrad(fn: (x: Tensor) => Tensor, x: Tensor, cotangent?: Tensor): { value: Tensor; gradient: Tensor; }
```

<!-- END GENERATED -->

Value and vector-Jacobian product of a tensor function by reverse-mode (tape) AD.

## Details

- One backward pass for one seed: `gradient` is `∂(cotangent · y) / ∂x` with the shape of
  `x`. This is the mode of choice when many inputs feed few outputs — the mirror image of
  [`forwardGrad`](forwardGrad.md), which pays one trace per input element.
- The default cotangent is all ones, which computes the gradient of the sum of the output
  components. For a scalar output the default is the plain derivative; pass a cotangent of
  the value's shape for a different linear combination.
- A supplied `cotangent` must have the value's shape — a mismatch throws before any
  backward pass runs.
- `fn` must be AD-traceable: it receives a `TapedTensor` and must return a `TapedTensor`
  built from the argument with the tape ops (`add`/`sub`/`mul`/`scale`/unary ops). Returning
  a fresh `Tensor` throws — an untraced return would silently corrupt the gradient.

## Examples

### Basic Examples

```ts
const { value, gradient } = reverseGrad((t) => t.mul(t), Tensor.fromNested([2, 3, 4], [3]));
value.toNested(); // => [4, 9, 16]
gradient.toNested(); // => [4, 6, 8]
```

### Properties & Relations

```ts
const { gradient } = reverseGrad((t) => t.mul(t), Tensor.fromNested(5, []));
gradient.toNested(); // => 10
```

A supplied cotangent weights the output components:

```ts
const A = Tensor.fromNested(
  [
    [1, 2],
    [3, 4],
  ],
  [2, 2]
);
const cot = Tensor.fromNested(
  [
    [1, 0],
    [0, 1],
  ],
  [2, 2]
);
const { gradient } = reverseGrad((t) => t.scale(2), A, cot);
gradient.toNested(); // => [[2, 0], [0, 2]]
```

## See Also

[`forwardGrad`](forwardGrad.md) computes the full dense Jacobian in forward mode, and
[`grad`](grad.md) wraps the scalar tape path behind a small closure over numbers and
arrays.
