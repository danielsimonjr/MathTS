# forwardDiagonalGrad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-autograd`](https://www.npmjs.com/package/@danielsimonjr/mathts-autograd)

**Source:** [`autograd/src/forward-grad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/autograd/src/forward-grad.ts)

**Surfaces:** package root

**Usage**

```ts
forwardDiagonalGrad(fn: (x: DualTensor) => DualTensor, x: Tensor): { value: Tensor; diagonal: Tensor; }
```

**See Also:** [`forwardGrad`](forwardGrad.md)
<!-- END GENERATED -->

Diagonal of the Jacobian of a same-shape elementwise map, from a single forward trace.

## Details

- One trace with an all-ones tangent: the result's tangent is `J · 1`, which for a diagonal
  Jacobian is its diagonal, returned with the input's shape. A n-element input costs one
  trace where [`forwardGrad`](forwardGrad.md) pays n.
- The output shape must equal the input shape — a mismatch throws. The output also must
  depend elementwise on the input (output `i` only on input `i`); the dependence pattern is
  a caller requirement the function cannot verify.
- `fn`'s declared type is `(x: DualTensor) => DualTensor`, and it must return a
  `DualTensor`; a plain `Tensor` return throws a `TypeError`.

## Examples

### Basic Examples

```ts
const input = Tensor.fromNested([1, 2, 3], [3]);
const { value, diagonal } = forwardDiagonalGrad((t) => t.mul(t), input);
value.toNested(); // => [1, 4, 9]
diagonal.toNested(); // => [2, 4, 6]
```

### Properties & Relations

```ts
forwardDiagonalGrad((t) => t.square(), Tensor.fromNested([1, 2, 3], [3])).diagonal.toNested();
// => [2, 4, 6]
```

## See Also

[`forwardGrad`](forwardGrad.md) for the full dense Jacobian, and
[`reverseGrad`](reverseGrad.md) for the tape-based route.
