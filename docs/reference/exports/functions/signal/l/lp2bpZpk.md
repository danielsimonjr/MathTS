# lp2bpZpk

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/filters/filter-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/filters/filter-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
lp2bpZpk(zIn: readonly ComplexRootInput[], pIn: readonly ComplexRootInput[], kIn: number, wo?: number, bw?: number): AnalogProto
```

**See Also:** [`bilinearZpk`](../b-1/bilinearZpk.md) · [`cplxpair`](../c-2/cplxpair.md) · [`lp2bp`](lp2bp.md) · [`lp2bs`](lp2bs.md) · [`lp2bsZpk`](lp2bsZpk.md) · [`lp2hp`](lp2hp.md) · [`lp2hpZpk`](lp2hpZpk.md) · [`lp2lp`](lp2lp.md)
<!-- END GENERATED -->

Analog lowpass to bandpass in zero-pole-gain form.

## Details

- `lp2bpZpk(zIn, pIn, kIn, wo?, bw?)` transforms the prototype so the passband of width `bw` sits at the center frequency `wo`, matching `scipy.signal.lp2bp_zpk`.
- The order of the polynomial doubles; the result is `{ z, p, k }`.

## Examples

### Basic Examples

```ts
lp2bpZpk([], [-1], 1, 2, 1).p.length; // => 2
```

## See Also

[`lp2bp`](lp2bp.md) is the transfer-function form.
