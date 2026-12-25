# lp2lp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/filter-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/filter-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
lp2lp(b: RealVec, a: RealVec, wo?: number): BaFilter
lp2lp(proto: { z: readonly ComplexRootInput[]; p: readonly ComplexRootInput[]; k: number }, wo?: number): ZpkFilter
lp2lp(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number, wo?: number): ZpkFilter
lp2lp(arg1: | RealVec | readonly ComplexRootInput[] | { z: readonly ComplexRootInput[]; p: readonly ComplexRootInput[]; k: number }, arg2?: RealVec | readonly ComplexRootInput[] | number, arg3?: number, arg4?: number): BaFilter | ZpkFilter
```

**See Also:** [`bilinearZpk`](../b-1/bilinearZpk.md) · [`cplxpair`](../c-2/cplxpair.md) · [`lp2bp`](lp2bp.md) · [`lp2bpZpk`](lp2bpZpk.md) · [`lp2bs`](lp2bs.md) · [`lp2bsZpk`](lp2bsZpk.md) · [`lp2hp`](lp2hp.md) · [`lp2hpZpk`](lp2hpZpk.md)
<!-- END GENERATED -->

Analog lowpass to lowpass.

## Details

- `lp2lp(b, a, wo?)` replaces `s` by `s / wo` in the transfer function; the ZPK form `lp2lp(z, p, k, wo?)`, or the object form `lp2lp({ z, p, k }, wo?)`, transforms the zero-pole-gain prototype instead, matching `scipy.signal.lp2lp`.
- The transfer-function form returns `{ b, a }` and the others `{ z, p, k }`; the default cutoff is 1.

## Examples

### Basic Examples

```ts
const f = lp2lp([1], [1, 1], 2);
f.b; // => [2]
f.a; // => [1, 2]
```

## See Also

[`lp2hp`](lp2hp.md), [`lp2bp`](lp2bp.md) and [`lp2bs`](lp2bs.md) are the other band conversions.
