# dwt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/transforms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
dwt(x: number[], wavelet?: string): { approx: number[]; detail: number[]; }
dwt(x: VectorMatrix, wavelet?: string): { approx: OutputMatrix; detail: OutputMatrix; }
```

**See Also:** [`dct`](../d-1/dct.md) · [`dst`](../d-1/dst.md) · [`idct`](../i-1/idct.md) · [`idst`](../i-1/idst.md)
<!-- END GENERATED -->

Single-level discrete wavelet transform with periodization boundary.

## Details

- `x` — Signal of even length for periodization.
- `wavelet` — Family name (`'haar'`/`'db1'` has a closed form; db2-4, sym2-4, coif1-2 route through the filter bank).
- Returns `{ approx, detail }`.

## Examples

### Basic Examples

```ts
dwt([1, 2, 3, 4], 'haar'); // => { approx: [2.1213203435596424, 4.949747468305832], detail: [-0.7071067811865475, -0.7071067811865475] }
```

## See Also

[`windowFunction`](../w-z/windowFunction.md) builds the analysis windows.
