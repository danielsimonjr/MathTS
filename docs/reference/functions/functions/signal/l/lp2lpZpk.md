# lp2lpZpk

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/filter-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/filter-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
lp2lpZpk(zIn: readonly ComplexRootInput[], pIn: readonly ComplexRootInput[], kIn: number, wo = 1): AnalogProto
```

**See Also:** [`bilinearZpk`](../b-1/bilinearZpk.md) · [`cplxpair`](../c-2/cplxpair.md) · [`lp2bp`](lp2bp.md) · [`lp2bpZpk`](lp2bpZpk.md) · [`lp2bs`](lp2bs.md) · [`lp2bsZpk`](lp2bsZpk.md) · [`lp2hp`](lp2hp.md) · [`lp2hpZpk`](lp2hpZpk.md)
<!-- END GENERATED -->

Analog lowpass to lowpass in zero-pole-gain form.

## Details

- `lp2lpZpk(zIn, pIn, kIn, wo?)` transforms the zero-pole-gain prototype with the substitution `s → s / wo`, matching `scipy.signal.lp2lp_zpk`.
- Zeros and poles are numbers, `Complex` values, or `{ re, im }` pairs; `wo` is the cutoff in rad/s (default 1).
- The result is `{ z, p, k }`.

## Examples

### Basic Examples

```ts
const f = lp2lpZpk([], [-1], 1, 2);
f.p[0].re; // => -2
```

## See Also

[`lp2lp`](lp2lp.md) is the transfer-function form, and [`lp2hpZpk`](lp2hpZpk.md) is the highpass conversion.
