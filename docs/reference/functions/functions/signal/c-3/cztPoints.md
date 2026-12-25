# cztPoints

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/transforms/chirp-z-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/transforms/chirp-z-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
cztPoints(m: number, w?: ComplexRootInput, a?: ComplexRootInput): Complex[]
```

**See Also:** [`czt`](czt.md) · [`zoomFft`](../z/zoomFft.md)
<!-- END GENERATED -->

Points of a chirp z-transform.

## Details

- `cztPoints(m, w?, a?)` returns the `m` points `a w^-k` at which `czt` evaluates its input, matching `scipy.signal.czt_points`.
- The defaults are the m-th roots of unity, the points of the DFT.

## Examples

### Basic Examples

```ts
const p = cztPoints(4);
p[1].re; // => 0
p[1].im; // => 1
```

## See Also

[`czt`](czt.md) transforms at these points.
