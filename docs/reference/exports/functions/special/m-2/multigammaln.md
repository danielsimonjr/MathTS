# multigammaln

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/stable-scalars.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/stable-scalars.ts)

**Surfaces:** functions export

**Usage**

```ts
multigammaln(a: number, d: number): number
multigammaln(a: readonly number[], d: number): number[]
multigammaln(a: Float64Array, d: number): Float64Array
multigammaln(a: number | readonly number[] | Float64Array, d: number): number | number[] | Float64Array
```

**See Also:** [`logExpit`](../l/logExpit.md) · [`ndtriExp`](../n-o/ndtriExp.md) · [`powm1`](../p/powm1.md) · [`pseudoHuber`](../p/pseudoHuber.md) · [`radian`](../q-r/radian.md) · [`relEntr`](../q-r/relEntr.md) · [`rgamma`](../q-r/rgamma.md)
<!-- END GENERATED -->

Logarithm of the multivariate gamma function `Gamma_d(a) = pi^(d(d-1)/4) prod_{j=1..d} Gamma(a + (1-j)/2)`.

## Details

- This is `scipy.special.multigammaln(a, d)`. `a` must be greater than `(d - 1) / 2` and `d` an integer `>= 1`; below the bound, a RangeError throws.

## Examples

### Basic Examples

```ts
multigammaln(5, 1); // => 3.1780538303479458
multigammaln(3, 2); // => 1.5501949939575645
```

## See Also

[`loggamma`](../../../statistics/probability-laws/b-w/loggamma.md) evaluates the logarithm of a single gamma function.
