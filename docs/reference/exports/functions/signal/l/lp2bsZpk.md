# lp2bsZpk

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/filters/filter-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/filters/filter-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
lp2bsZpk(zIn: readonly ComplexRootInput[], pIn: readonly ComplexRootInput[], kIn: number, wo?: number, bw?: number): AnalogProto
```

**See Also:** [`bilinearZpk`](../b-1/bilinearZpk.md) · [`cplxpair`](../c-2/cplxpair.md) · [`lp2bp`](lp2bp.md) · [`lp2bpZpk`](lp2bpZpk.md) · [`lp2bs`](lp2bs.md) · [`lp2hp`](lp2hp.md) · [`lp2hpZpk`](lp2hpZpk.md) · [`lp2lp`](lp2lp.md)
<!-- END GENERATED -->

Analog lowpass to bandstop in zero-pole-gain form.

## Details

- `lp2bsZpk(zIn, pIn, kIn, wo?, bw?)` transforms the prototype so the stopband of width `bw` sits at the center frequency `wo`, matching `scipy.signal.lp2bs_zpk`.
- The order doubles; the result is `{ z, p, k }`.

## Examples

### Basic Examples

```ts
lp2bsZpk([], [-1], 1, 2, 1).p.length; // => 2
```

## See Also

[`lp2bs`](lp2bs.md) is the transfer-function form, and [`lp2bpZpk`](lp2bpZpk.md) is the bandpass conversion.
