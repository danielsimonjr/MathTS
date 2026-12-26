# relEntr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/stable-scalars.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/stable-scalars.ts)

**Surfaces:** functions export

**Usage**

```ts
relEntr(x: number, y: number): number
relEntr(x: Float64Array, y: number | Float64Array): Float64Array
relEntr(x: number, y: Float64Array): Float64Array
relEntr(x: readonly number[], y: number | readonly number[]): number[]
relEntr(x: number, y: readonly number[]): number[]
```

**See Also:** [`logExpit`](../l/logExpit.md) · [`multigammaln`](../m-2/multigammaln.md) · [`ndtriExp`](../n-o/ndtriExp.md) · [`powm1`](../p/powm1.md) · [`pseudoHuber`](../p/pseudoHuber.md) · [`radian`](radian.md) · [`rgamma`](rgamma.md)
<!-- END GENERATED -->

Relative entropy `x ln(x / y)`, element by element.

## Details

- `0` at `x = 0` with `y >= 0`; `Infinity` when `x < 0`, `y < 0`, or `y = 0` with `x > 0` (`scipy.special.rel_entr`).
- The sum over probability vectors is the Kullback-Leibler divergence; the statistics `klDiv` adds the term `-x + y` to this kernel.
- Accepts numbers or flat vectors of equal shape.

## Examples

### Basic Examples

```ts
relEntr(0.5, 0.9); // => -0.29389333245105953
relEntr(0, 0.9); // => 0
```

## See Also

[`klDiv`](../../../statistics/distribution-functions/f-k/klDiv.md) adds the correction `y − x` to the relative entropy term.
