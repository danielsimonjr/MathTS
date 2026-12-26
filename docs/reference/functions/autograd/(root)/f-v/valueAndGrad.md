# valueAndGrad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-autograd`](https://www.npmjs.com/package/@danielsimonjr/mathts-autograd)

**Source:** [`autograd/src/grad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/autograd/src/grad.ts)

**Surfaces:** package root

**Usage**

```ts
valueAndGrad(fn: ScalarFn, x: NumericInput): { value: number; grad: Float64Array; }
```

**See Also:** [`grad`](grad.md)
<!-- END GENERATED -->

Evaluate a scalar expression and differentiate it in one call.

## Details

The callback builds a scalar result using taped operations. `grad` in the result contains one partial derivative per input entry, in the original storage order.

## Examples

### Basic Examples

```ts
const result = valueAndGrad((x) => x.mul(x).sum(), [3, 4]);
result.value; // => 25
Array.from(result.grad); // => [6,8]
```

### Applications

Take one gradient descent step on the sum of squares using a learning rate of `0.25`.

```ts
const loss = (x) => x.mul(x).sum();
const start = [3, 4];
const result = valueAndGrad(loss, start);
const next = start.map((x, i) => x - 0.25 * result.grad[i]);
valueAndGrad(loss, next).value; // => 6.25
```
