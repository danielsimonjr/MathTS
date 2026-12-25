# sinc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/filter-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/filter-design.ts)

**Surfaces:** functions export

**Usage**

```ts
sinc(x: number, options?: SincOptions | number): number
sinc(x: number[], options?: SincOptions): number[]
sinc(x: VectorMatrix, options?: SincOptions): OutputMatrix
sinc(x: unknown, options?: SincOptions | number): unknown
sinc(x: unknown, options?: SincOptions | number): unknown
```

**See Also:** [`buttap`](../b-2/buttap.md) · [`butter`](../b-2/butter.md) · [`filtic`](../f-1/filtic.md) · [`firwin`](../f-2/firwin.md) · [`kaiserAtten`](../k/kaiserAtten.md) · [`kaiserBeta`](../k/kaiserBeta.md) · [`lfilter`](../l/lfilter.md) · [`lfiltic`](../l/lfiltic.md)
<!-- END GENERATED -->

Sinc function.

## Details

- `sinc(x)` computes `sin(π x) / (π x)` with `sinc(0) = 1` (`numpy.sinc`, MATLAB `sinc`).
- `{ normalized: false }` computes `sin(x) / x` instead (`Wolfram Sinc`, Mathcad `sinc`).
- A number returns a number; arrays, typed arrays and matrices map element-wise and keep their shape.
- The function works as the callback of `Array.prototype.map`: a second argument that is an index is not an option.

## Examples

### Basic Examples

```ts
sinc(0.5); // => 0.6366197723675814
```

### Scope

```ts
sinc(0.5, { normalized: false }); // => 0.958851077208406
```

## See Also

The `trigonometry` package has `sincUnnormalized` behind the `{ normalized: false }` option.
