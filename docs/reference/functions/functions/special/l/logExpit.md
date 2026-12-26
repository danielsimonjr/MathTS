# logExpit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/stable-scalars.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/stable-scalars.ts)

**Surfaces:** functions export

**Usage**

```ts
logExpit(x: number): number
logExpit(x: readonly number[]): number[]
logExpit(x: Float64Array): Float64Array
```

**See Also:** [`multigammaln`](../m-2/multigammaln.md) · [`ndtriExp`](../n-o/ndtriExp.md) · [`powm1`](../p/powm1.md) · [`pseudoHuber`](../p/pseudoHuber.md) · [`radian`](../q-r/radian.md) · [`relEntr`](../q-r/relEntr.md) · [`rgamma`](../q-r/rgamma.md)
<!-- END GENERATED -->

Compute the natural logarithm of the logistic function.

## Details

- The direct formula `log(1 / (1 + exp(-x)))` can lose precision or overflow in the exponential. `logExpit` evaluates the logarithm using a small exponential in each tail.

## Examples

### Basic Examples

```ts
logExpit(0); // => -0.6931471805599453
logExpit(1); // => -0.31326168751822286
logExpit(-1); // => -1.3132616875182228
```

### Possible Issues

The probability can underflow even when its logarithm fits in a number.

```ts
Math.log(1 / (1 + Math.exp(1000))); // => -Infinity
logExpit(-1000); // => -1000
```

## See Also

[`expit`](../../typed/e-2/expit.md) returns the logistic probability itself.
