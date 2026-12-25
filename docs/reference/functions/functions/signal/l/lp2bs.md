# lp2bs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/filter-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/filter-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
lp2bs(b: RealVec, a: RealVec, wo?: number, bw?: number): BaFilter
lp2bs(proto: { z: readonly ComplexRootInput[]; p: readonly ComplexRootInput[]; k: number }, wo?: number, bw?: number): ZpkFilter
lp2bs(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number, wo?: number, bw?: number): ZpkFilter
lp2bs(arg1: | RealVec | readonly ComplexRootInput[] | { z: readonly ComplexRootInput[]; p: readonly ComplexRootInput[]; k: number }, arg2?: RealVec | readonly ComplexRootInput[] | number, arg3?: number, arg4?: number, arg5?: number): BaFilter...
```

**See Also:** [`bilinearZpk`](../b-1/bilinearZpk.md) · [`cplxpair`](../c-2/cplxpair.md) · [`lp2bp`](lp2bp.md) · [`lp2bpZpk`](lp2bpZpk.md) · [`lp2bsZpk`](lp2bsZpk.md) · [`lp2hp`](lp2hp.md) · [`lp2hpZpk`](lp2hpZpk.md) · [`lp2lp`](lp2lp.md)
<!-- END GENERATED -->

Analog lowpass to bandstop.

## Details

- `lp2bs(b, a, wo?, bw?)` replaces `s` by `s³ + wo² s` over `bw s²` with `k` adjusted to hold the stopband gain, matching `scipy.signal.lp2bs`; the ZPK and object forms transform the prototype directly.
- `wo` is the center frequency and `bw` the bandwidth (both default 1); the order doubles.

## Examples

### Basic Examples

```ts
lp2bs([1], [1, 1], 2, 1).a.length; // => 3
```

## See Also

[`lp2bsZpk`](lp2bsZpk.md) is the zero-pole-gain form, and [`lp2bp`](lp2bp.md) is the bandpass conversion.
