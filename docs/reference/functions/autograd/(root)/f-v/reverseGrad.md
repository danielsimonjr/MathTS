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

Compute a tensor value and a vector–Jacobian product by reverse differentiation.

## Details

The cotangent weights the outputs and must match their shape. Here the second output carries twice the weight of the first. The returned gradient has the input shape.

## Examples

### Basic Examples

```ts
const point = Tensor.fromNested([2, 3], [2]);
const result = reverseGrad((x) => x.mul(x), point, Tensor.fromNested([1, 2], [2]));
result.value.toNested(); // => [4,9]
result.gradient.toNested(); // => [4,12]
```

## See Also

[`forwardGrad`](forwardGrad.md) · [`grad`](grad.md)
