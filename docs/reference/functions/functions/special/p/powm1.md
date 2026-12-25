# powm1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/stable-scalars.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/stable-scalars.ts)

**Surfaces:** functions export

**Usage**

```ts
powm1(x: number, y: number): number
powm1(x: Float64Array, y: number | Float64Array): Float64Array
powm1(x: number, y: Float64Array): Float64Array
powm1(x: readonly number[], y: number | readonly number[]): number[]
powm1(x: number, y: readonly number[]): number[]
```

**See Also:** [`logExpit`](../l/logExpit.md) · [`multigammaln`](../m-2/multigammaln.md) · [`ndtriExp`](../n-o/ndtriExp.md) · [`pseudoHuber`](pseudoHuber.md) · [`radian`](../q-r/radian.md) · [`relEntr`](../q-r/relEntr.md) · [`rgamma`](../q-r/rgamma.md)
<!-- END GENERATED -->

`x^y - 1`, accurate when the power is close to 1.

## Details

- Uses `expm1(y ln x)`-style evaluation, so `powm1(2, 1e-20)` is exactly the expansion coefficient where `2 ** 1e-20 - 1` rounds to `0` (`scipy.special.powm1`).
- A negative `x` with a non-integer `y` gives `NaN`.

## Examples

```ts
powm1(2, 1e-20); // => 6.931471805599452e-21
powm1(2, 0.5); // => 0.41421356237309503
```
