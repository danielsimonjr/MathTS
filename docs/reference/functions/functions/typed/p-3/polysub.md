# polysub

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/power-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/power-series.ts)

**Surfaces:** functions export

**Usage**

```ts
polysub(a: number[], b: number[]): number[]
polysub(a: VectorMatrix, b: number[] | VectorMatrix): OutputMatrix
polysub(a: number[], b: VectorMatrix): OutputMatrix
```

**See Also:** [`conv`](../c-3/conv.md) · [`deconv`](../d-1/deconv.md) · [`polycompanion`](../p-2/polycompanion.md) · [`polydiv`](../p-2/polydiv.md) · [`polyint`](../p-2/polyint.md) · [`polyline`](../p-2/polyline.md) · [`polymulx`](../p-2/polymulx.md) · [`polypow`](../p-2/polypow.md)
<!-- END GENERATED -->

Difference of two ascending polynomials.

## Details

- `a`, `b` — Ascending coefficient arrays.

## Examples

### Basic Examples

```ts
polysub([3, 4], [1, 2]); // => [2, 2]
```

## See Also

[[`polyadd`](../p-2/polyadd.md)](../p-2/polyadd.md) adds (from the CAS layer), [[`polymul`](../p-2/polymul.md)](../p-2/polymul.md) multiplies.
