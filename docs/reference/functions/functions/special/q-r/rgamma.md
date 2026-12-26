# rgamma

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/stable-scalars.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/stable-scalars.ts)

**Surfaces:** functions export

**Usage**

```ts
rgamma(z: number): number
rgamma(z: Complex): Complex
rgamma(z: readonly number[]): number[]
rgamma(z: Float64Array): Float64Array
rgamma(z: number | Complex | readonly number[] | Float64Array): number | Complex | number[] | Float64Array
```

**See Also:** [`logExpit`](../l/logExpit.md) · [`multigammaln`](../m-2/multigammaln.md) · [`ndtriExp`](../n-o/ndtriExp.md) · [`powm1`](../p/powm1.md) · [`pseudoHuber`](../p/pseudoHuber.md) · [`radian`](radian.md) · [`relEntr`](relEntr.md)
<!-- END GENERATED -->

Reciprocal gamma function `1 / Gamma(z)`.

## Details

- Entire as a function of `z`: the value is `0` at the poles `0, -1, -2, ...` of `Gamma` instead of `Infinity` (`scipy.special.rgamma`). Complex `z` and real vectors are supported.

## Examples

### Basic Examples

```ts
rgamma(5); // => 0.041666666666666664
rgamma(-3); // => 0
```

## See Also

[`gamma`](../../../statistics/api-bindings/b-s/gamma.md) evaluates the function whose reciprocal is taken.
