# lp2bp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/filter-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/filter-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
lp2bp(b: RealVec, a: RealVec, wo?: number, bw?: number): BaFilter
lp2bp(proto: { z: readonly ComplexRootInput[]; p: readonly ComplexRootInput[]; k: number }, wo?: number, bw?: number): ZpkFilter
lp2bp(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number, wo?: number, bw?: number): ZpkFilter
lp2bp(arg1: | RealVec | readonly ComplexRootInput[] | { z: readonly ComplexRootInput[]; p: readonly ComplexRootInput[]; k: number }, arg2?: RealVec | readonly ComplexRootInput[] | number, arg3?: number, arg4?: number, arg5?: number): BaFilter...
```

**See Also:** [`bilinearZpk`](../b-1/bilinearZpk.md) · [`cplxpair`](../c-2/cplxpair.md) · [`lp2bpZpk`](lp2bpZpk.md) · [`lp2bs`](lp2bs.md) · [`lp2bsZpk`](lp2bsZpk.md) · [`lp2hp`](lp2hp.md) · [`lp2hpZpk`](lp2hpZpk.md) · [`lp2lp`](lp2lp.md)
<!-- END GENERATED -->

Analog lowpass to bandpass.

## Details

- `lp2bp(b, a, wo?, bw?)` replaces `s` by `s³ + wo² s` over `bw s²`, matching `scipy.signal.lp2bp`; the ZPK form `lp2bp(z, p, k, wo?, bw?)` and the object form transform the prototype directly.
- `wo` is the center frequency and `bw` the bandwidth (both default 1).
- The order of the transformed filter doubles.

## Examples

### Basic Examples

```ts
lp2bp([1], [1, 1], 2, 1).a.length; // => 3
```

## See Also

[`lp2bpZpk`](lp2bpZpk.md) is the zero-pole-gain form, and [`lp2bs`](lp2bs.md) is the bandstop conversion.
