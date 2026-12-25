# polycompanion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/power-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/power-series.ts)

**Surfaces:** functions export

**Usage**

```ts
polycompanion(c: readonly number[] | Float64Array): number[][]
polycompanion(c: VectorMatrix): OutputMatrix
polycompanion(c: RealVectorInput): number[][] | OutputMatrix
```

**See Also:** [`conv`](../c-3/conv.md) · [`deconv`](../d-1/deconv.md) · [`polydiv`](polydiv.md) · [`polyint`](polyint.md) · [`polyline`](polyline.md) · [`polymulx`](polymulx.md) · [`polypow`](polypow.md) · [`polysub`](../p-3/polysub.md)
<!-- END GENERATED -->

Companion matrix of an ascending-coefficient polynomial.

## Details

- `c` — Ascending coefficient array.

## Examples

### Basic Examples

```ts
polycompanion([1, 2]); // => [[-0.5]]
```

## See Also

[[`chebcompanion`](../c-1/chebcompanion.md)](../c-1/chebcompanion.md) and friends scale for their own bases.
