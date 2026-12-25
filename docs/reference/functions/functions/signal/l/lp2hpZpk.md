# lp2hpZpk

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/filter-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/filter-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
lp2hpZpk(zIn: readonly ComplexRootInput[], pIn: readonly ComplexRootInput[], kIn: number, wo = 1): AnalogProto
```

**See Also:** [`bilinearZpk`](../b-1/bilinearZpk.md) · [`cplxpair`](../c-2/cplxpair.md) · [`lp2bp`](lp2bp.md) · [`lp2bpZpk`](lp2bpZpk.md) · [`lp2bs`](lp2bs.md) · [`lp2bsZpk`](lp2bsZpk.md) · [`lp2hp`](lp2hp.md) · [`lp2lp`](lp2lp.md)
<!-- END GENERATED -->

Analog lowpass to highpass in zero-pole-gain form.

## Details

- `lp2hpZpk(zIn, pIn, kIn, wo?)` replaces each pole of the prototype by its reciprocal and moves the zeros at the origin, matching `scipy.signal.lp2hp_zpk`.
- `wo` is the cutoff in rad/s (default 1); the result is `{ z, p, k }`.

## Examples

### Basic Examples

```ts
const f = lp2hpZpk([], [-1], 1);
f.p[0].re; // => -1
```

## See Also

[`lp2lpZpk`](lp2lpZpk.md) keeps the lowpass form, and [`lp2bpZpk`](lp2bpZpk.md) and [`lp2bsZpk`](lp2bsZpk.md) build band filters.
