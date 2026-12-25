# czt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/transforms/chirp-z-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/transforms/chirp-z-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
czt(x: readonly ComplexRootInput[] | Float64Array, options?: ChirpZOptions, axis?: number): Complex[]
czt(x: unknown, options?: ChirpZOptions, axis?: number): unknown[]
czt(x: unknown, options?: ChirpZOptions, axis = -1): unknown[]
```

**See Also:** [`cztPoints`](cztPoints.md) · [`zoomFft`](../z/zoomFft.md)
<!-- END GENERATED -->

Chirp z-transform.

## Details

- `czt(x, options?, axis?)` evaluates the z-transform on the points `a · w^-k` of a spiral (`m` of them by default), matching `scipy.signal.czt`; the defaults give the DFT.
- A number or `Complex` in each argument; a matrix transforms along the axis (default -1).

## Examples

### Basic Examples

```ts
const c = czt([1, 2, 3, 4]);
c[1].re; // => -2
c[1].im; // => 2
```

## See Also

[`zoomFft`](../z/zoomFft.md) is the band-limited form, and [`DiscreteChirpZTransform`](../d-1/DiscreteChirpZTransform.md) the Wolfram call form.
