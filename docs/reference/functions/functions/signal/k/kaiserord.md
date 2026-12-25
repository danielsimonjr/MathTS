# kaiserord

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/fir-design-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/fir-design-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
kaiserord(ripple: number, width: number): KaiserordSciPyResult
kaiserord(f: RealVec, a: RealVec, dev: RealVec, fs?: number): KaiserordMatlabResult
kaiserord(arg1: number | RealVec, arg2: number | RealVec, arg3?: RealVec, arg4 = 2): KaiserordSciPyResult | KaiserordMatlabResult
```

**See Also:** [`cfirpm`](../c-1/cfirpm.md) · [`fir1`](../f-2/fir1.md) · [`fir2`](../f-2/fir2.md) · [`fircls`](../f-2/fircls.md) · [`fircls1`](../f-2/fircls1.md) · [`firpm`](../f-2/firpm.md) · [`firpmord`](../f-2/firpmord.md) · [`firtype`](../f-2/firtype.md)
<!-- END GENERATED -->

Kaiser order and beta estimate.

## Details

- `kaiserord(ripple, width)` returns `{ numtaps, beta }` for the SciPy convention: the `ripple` is the stopband attenuation in dB and `width` the transition width normalized to Nyquist.
- The MATLAB form `kaiserord(f, a, dev, fs?)` reads the band-edge vector, the amplitudes and the deviations.

## Examples

### Basic Examples

```ts
kaiserord(60, 0.1).numtaps; // => 74
```

## See Also

[`kaiserBeta`](kaiserBeta.md) computes the shape alone, and [`kaiserAtten`](kaiserAtten.md) the attenuation of a given length.
