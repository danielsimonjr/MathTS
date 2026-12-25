# polypow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/power-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/power-series.ts)

**Surfaces:** functions export

**Usage**

```ts
polypow(c: readonly number[] | Float64Array, pow: number, maxpower?: number): number[]
polypow(c: VectorMatrix, pow: number, maxpower?: number): OutputMatrix
polypow(c: RealVectorInput, pow: number, maxpower = MAX_POLYNOMIAL_DEGREE): number[] | OutputMatrix
```

**See Also:** [`conv`](../c-3/conv.md) · [`deconv`](../d-1/deconv.md) · [`polycompanion`](polycompanion.md) · [`polydiv`](polydiv.md) · [`polyint`](polyint.md) · [`polyline`](polyline.md) · [`polymulx`](polymulx.md) · [`polysub`](../p-3/polysub.md)
<!-- END GENERATED -->

Integer power of an ascending polynomial.

## Details

- `c` — Ascending coefficient array.
- `p` — Non-negative integer exponent.

## Examples

### Basic Examples

```ts
polypow([1, 1], 2); // => [1, 2, 1]
```

## See Also

[[`polyval`](../p-3/polyval.md)](../p-3/polyval.md) evaluates, [[`polydiv`](polydiv.md)](polydiv.md) divides.
