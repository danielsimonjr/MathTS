# grad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-autograd`](https://www.npmjs.com/package/@danielsimonjr/mathts-autograd)

**Source:** [`autograd/src/grad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/autograd/src/grad.ts)

**Surfaces:** package root

**Usage**

```ts
grad(fn: ScalarFn): (x: NumericInput) => Float64Array
```

**See Also:** [`valueAndGrad`](valueAndGrad.md)
<!-- END GENERATED -->

Build a function that computes the gradient of a scalar expression.

## Details

Use operations on the taped argument to record derivatives. Reduce a vector result to one element before returning it. The gradient is a flat `Float64Array` even for scalar inputs.

## Examples

### Basic Examples

```ts
const slope = grad((x) => x.mul(x).sum());
Array.from(slope([2, -3])); // => [4,-6]
slope(5)[0]; // => 10
```

### Properties and Relations

A vector of squares needs a scalar reduction. Taking the mean divides every component of the gradient of the sum by the input length.

```ts
const slope = grad((x) => x.mul(x).mean());
Array.from(slope([2, -3])); // => [2, -3]
```
