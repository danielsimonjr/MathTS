# firpm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/fir-design-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/fir-design-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
firpm(n: number, f: RealVec, a: RealVec, wOrFtype?: RealVec | RemezType, ftypeArg?: RemezType): number[]
```

**See Also:** [`cfirpm`](../c-1/cfirpm.md) · [`fir1`](fir1.md) · [`fir2`](fir2.md) · [`fircls`](fircls.md) · [`fircls1`](fircls1.md) · [`firpmord`](firpmord.md) · [`firtype`](firtype.md) · [`firwin2`](firwin2.md)
<!-- END GENERATED -->

Parks-McClellan equiripple FIR design (MATLAB form).

## Details

- `firpm(n, f, a, w?, ftype?)` designs the optimal equiripple filter of `n + 1` taps: `f` holds the band-edge pairs in `[0, 1]`, `a` the amplitudes at the edges (constant or linear bands), and `w` one positive weight per band.
- `ftype` is `'bandpass'` (default), `'hilbert'` or `'differentiator'`.
- `remez` is the SciPy form of the same algorithm.

## Examples

### Basic Examples

```ts
firpm(8, [0, 0.4, 0.5, 1], [1, 1, 0, 0]).length; // => 9
```

## See Also

[`firpmord`](firpmord.md) estimates the order that `n` takes.
