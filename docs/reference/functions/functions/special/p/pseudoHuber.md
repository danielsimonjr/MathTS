# pseudoHuber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/stable-scalars.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/stable-scalars.ts)

**Surfaces:** functions export

**Usage**

```ts
pseudoHuber(x: number, y: number): number
pseudoHuber(x: Float64Array, y: number | Float64Array): Float64Array
pseudoHuber(x: number, y: Float64Array): Float64Array
pseudoHuber(x: readonly number[], y: number | readonly number[]): number[]
pseudoHuber(x: number, y: readonly number[]): number[]
```

**See Also:** [`logExpit`](../l/logExpit.md) · [`multigammaln`](../m-2/multigammaln.md) · [`ndtriExp`](../n-o/ndtriExp.md) · [`powm1`](powm1.md) · [`radian`](../q-r/radian.md) · [`relEntr`](../q-r/relEntr.md) · [`rgamma`](../q-r/rgamma.md)
<!-- END GENERATED -->

Pseudo-Huber loss `delta^2 (sqrt(1 + (r/delta)^2) - 1)`.

## Details

- Smooth approximation of the Huber loss: quadratic for small `r`, linear for large (`scipy.special.pseudo_huber`). A negative `delta` gives `Infinity`.

## Examples

### Basic Examples

```ts
pseudoHuber(1, 2); // => 1.2360679774997896
```

## See Also

[`huberLoss`](../../scalar/g-n/huberLoss.md) uses a piecewise quadratic and linear penalty.
