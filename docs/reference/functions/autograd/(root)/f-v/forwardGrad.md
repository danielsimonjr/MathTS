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

Compute a tensor value and its full Jacobian by forward differentiation.

## Details

Each input direction needs a trace through the callback. The Jacobian shape concatenates output dimensions followed by input dimensions. Use operations on the argument so derivatives propagate.

## Examples

### Basic Examples

```ts
const point = Tensor.fromNested([2, 3], [2]);
const result = forwardGrad((x) => x.mul(x), point);
result.value.toNested(); // => [4,9]
result.jacobian.toNested(); // => [[4,0],[0,6]]
```
