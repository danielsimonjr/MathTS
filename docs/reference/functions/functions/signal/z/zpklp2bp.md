# zpklp2bp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/zpk-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/zpk-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
zpklp2bp(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number, wo: number, wt: readonly number[]): MappedZpk
```

**See Also:** [`zpkbpc2bpc`](zpkbpc2bpc.md) · [`zpkftransf`](zpkftransf.md) · [`zpklp2bpc`](zpklp2bpc.md) · [`zpklp2bs`](zpklp2bs.md) · [`zpklp2bsc`](zpklp2bsc.md) · [`zpklp2hp`](zpklp2hp.md) · [`zpklp2lp`](zpklp2lp.md) · [`zpklp2mb`](zpklp2mb.md)
<!-- END GENERATED -->

ZPK lowpass to bandpass by the real allpass mapping.

## Details

- `zpklp2bp(z, p, k, wo, wt)` maps the prototype to the band of the two `wt` edges; the poles double, and zeros from the origin reappear at the band edges (MATLAB `zpklp2bp`).
- The result is `{ z, p, k, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
zpklp2bp([], [-1], 1, 0.5, [0.2, 0.4]).p.length; // => 2
```

## See Also

[`zpklp2bs`](zpklp2bs.md) is the bandstop conversion.
