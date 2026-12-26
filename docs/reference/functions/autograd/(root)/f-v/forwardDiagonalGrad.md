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

Compute the derivatives of an elementwise tensor function in one forward pass.

## Details

Each output must depend only on the corresponding input. The trace uses an all-ones tangent, so mixing coordinates gives row sums instead of the diagonal. The input and output shapes must match.

## Examples

### Basic Examples

```ts
const point = Tensor.fromNested([2, 3], [2]);
const result = forwardDiagonalGrad((x) => x.mul(x), point);
result.value.toNested(); // => [4,9]
result.diagonal.toNested(); // => [4,6]
```
