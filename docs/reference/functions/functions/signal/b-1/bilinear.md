# bilinear

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/iir-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/iir-design.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bilinear(b: Vec | VectorMatrix, a: Vec | VectorMatrix, fs: number, fpOrOpts?: number | BilinearOptions): BaFilter
bilinear(proto: { z: readonly ComplexRootInput[]; p: readonly ComplexRootInput[]; k: number; }, fs: number, fpOrOpts?: number | BilinearOptions): ZpkFilter
bilinear(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number, fs: number, fp: number): ZpkFilter
bilinear(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number, fs: number): ZpkFilter
```

**See Also:** [`buttord`](../b-2/buttord.md) · [`cheb1ap`](../c-1/cheb1ap.md) · [`cheb1ord`](../c-1/cheb1ord.md) · [`cheb2ap`](../c-1/cheb2ap.md) · [`cheb2ord`](../c-1/cheb2ord.md) · [`cheby1`](../c-1/cheby1.md) · [`cheby2`](../c-1/cheby2.md) · [`ellip`](../e/ellip.md)
<!-- END GENERATED -->

Bilinear (Tustin) analog-to-digital transform.

## Details

- `bilinear(b, a, fs, fpOrOpts?)` substitutes `s = 2 fs (z - 1) / (z + 1)` in the transfer function; with `fp` (or `{ fp }`) it prewarps the frequency of MATLAB `bilinear`.
- `bilinear({ z, p, k }, fs, fp?)` transforms a zero-pole-gain prototype, and `bilinear(z, p, k, fs, fp?)` is the positional form.
- The result is `{ b, a }` for transfer-function input and `{ z, p, k }` for prototype input.

## Examples

### Basic Examples

```ts
const f = bilinear([1], [1, 1], 4);
f.b; // => [0.1111111111111111, 0.1111111111111111]
f.a; // => [1, -0.7777777777777778]
```

## See Also

[`bilinearZpk`](bilinearZpk.md) is the zero-pole-gain kernel.
