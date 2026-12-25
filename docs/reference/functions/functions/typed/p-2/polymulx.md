# polymulx

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/power-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/power-series.ts)

**Surfaces:** functions export

**Usage**

```ts
polymulx(c: number[]): number[]
polymulx(a: VectorMatrix): OutputMatrix
```

**See Also:** [`conv`](../c-3/conv.md) · [`deconv`](../d-1/deconv.md) · [`polycompanion`](polycompanion.md) · [`polydiv`](polydiv.md) · [`polyint`](polyint.md) · [`polyline`](polyline.md) · [`polypow`](polypow.md) · [`polysub`](../p-3/polysub.md)
<!-- END GENERATED -->

Multiply an ascending polynomial by `x`.

## Details

- `c` — Ascending coefficient array; the zero polynomial stays `[0]`.

## Examples

### Basic Examples

```ts
polymulx([0, 1, 2]); // => [0, 0, 1, 2]
```

## See Also

[[`chebmulx`](../c-2/chebmulx.md)](../c-2/chebmulx.md) and the family `mulx` are basis-specific.
