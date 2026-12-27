# impinvar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/filters/iir-advanced.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/filters/iir-advanced.ts)

**Surfaces:** functions export

**Usage**

```ts
impinvar(b: RealVec, a: RealVec, fs?: number, tol?: number): BaFilter
```

**See Also:** [`BesselFilterModel`](../b-1/BesselFilterModel.md) · [`bessel`](../b-1/bessel.md) · [`besselap`](../b-1/besselap.md) · [`besself`](../b-1/besself.md) · [`iirdesign`](../i-1/iirdesign.md) · [`iirfilter`](../i-1/iirfilter.md)
<!-- END GENERATED -->

Impulse-invariance analog-to-digital conversion.

## Details

- `impinvar(b, a, fs?, tol?)` converts the strictly proper analog filter `B(s) / A(s)` to the digital filter whose impulse response samples the scaled analog one: `h_d[n] = h_a(n / fs) / fs`, matching MATLAB `impinvar`.
- `fs` is the sampling frequency in Hz (default 1) and `tol` the relative tolerance for grouping repeated poles (default `1e-3`).
- The result `{ b, a }` is normalized to `a[0] = 1`.

## Examples

### Basic Examples

```ts
impinvar([1], [1, 1], 4).a; // => [1, -0.7788007830714049]
```

## See Also

The [`bilinear`](../b-1/bilinear.md) variant preserves the frequency response shape instead of the impulse samples.
