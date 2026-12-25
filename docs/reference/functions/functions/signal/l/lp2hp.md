# lp2hp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/filter-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/filter-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
lp2hp(b: RealVec, a: RealVec, wo?: number): BaFilter
lp2hp(proto: { z: readonly ComplexRootInput[]; p: readonly ComplexRootInput[]; k: number }, wo?: number): ZpkFilter
lp2hp(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number, wo?: number): ZpkFilter
lp2hp(arg1: | RealVec | readonly ComplexRootInput[] | { z: readonly ComplexRootInput[]; p: readonly ComplexRootInput[]; k: number }, arg2?: RealVec | readonly ComplexRootInput[] | number, arg3?: number, arg4?: number): BaFilter | ZpkFilter
```

**See Also:** [`bilinearZpk`](../b-1/bilinearZpk.md) · [`cplxpair`](../c-2/cplxpair.md) · [`lp2bp`](lp2bp.md) · [`lp2bpZpk`](lp2bpZpk.md) · [`lp2bs`](lp2bs.md) · [`lp2bsZpk`](lp2bsZpk.md) · [`lp2hpZpk`](lp2hpZpk.md) · [`lp2lp`](lp2lp.md)
<!-- END GENERATED -->

Analog lowpass to highpass.

## Details

- `lp2hp(b, a, wo?)` replaces `s` by `wo / s` in the transfer function, matching `scipy.signal.lp2hp`; the ZPK form `lp2hp(z, p, k, wo?)` and the object form transform the prototype directly.
- The transfer-function form returns `{ b, a }` and the others `{ z, p, k }`.

## Examples

### Basic Examples

```ts
lp2hp([1], [1, 1], 2).a; // => [1, 2]
```

## See Also

[`lp2lp`](lp2lp.md) keeps the lowpass character, and [`lp2bp`](lp2bp.md) and [`lp2bs`](lp2bs.md) build band filters.
