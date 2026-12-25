# derivative

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-autograd`](https://www.npmjs.com/package/@danielsimonjr/mathts-autograd)

**Source:** [`autograd/src/grad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/autograd/src/grad.ts)

**Surfaces:** package root

**Usage**

```ts
derivative(fn: ScalarFn, x0: number): number
```

**See Also:** [`grad`](grad.md) · [`jacobian`](jacobian.md) · [`valueAndGrad`](valueAndGrad.md)
<!-- END GENERATED -->

Derivative of a scalar function `f: ℝ → ℝ` at a point.

## Details

- `derivative(f, x0)` equals `valueAndGrad(f, x0).grad[0]`: one forward pass over the tape
  for the value, then one backward pass seeded with 1.
- `f` must be written in `TapedTensor` operations and must return a length-1 (scalar)
  result; a vector result throws from [`valueAndGrad`](valueAndGrad.md).
- `x0` is a number. The name `derivative` also names a symbolic derivative of the functions
  package with the signature `derivative(expr, v)`; the two are different exports of
  different packages, and this page documents the autograd one.

## Examples

### Basic Examples

```ts
const { derivative } = autograd;
derivative((t) => t.sin(), 1); // => 0.5403023058681398
derivative((t) => t.sin(), 0); // => 1
```

### Properties & Relations

```ts
const { derivative } = autograd;
derivative((t) => t.sin().mul(t), 2); // => 0.0770037537313969
```

## See Also

[`grad`](grad.md) differentiates a scalar-valued function of a vector, and
[`valueAndGrad`](valueAndGrad.md) returns the value beside the derivative.
