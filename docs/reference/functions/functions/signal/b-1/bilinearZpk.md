# bilinearZpk

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/filter-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/filter-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
bilinearZpk(zIn: readonly ComplexRootInput[], pIn: readonly ComplexRootInput[], kIn: number, fs: number, fp?: number): AnalogProto
```

**See Also:** [`cplxpair`](../c-2/cplxpair.md) · [`lp2bp`](../l/lp2bp.md) · [`lp2bpZpk`](../l/lp2bpZpk.md) · [`lp2bs`](../l/lp2bs.md) · [`lp2bsZpk`](../l/lp2bsZpk.md) · [`lp2hp`](../l/lp2hp.md) · [`lp2hpZpk`](../l/lp2hpZpk.md) · [`lp2lp`](../l/lp2lp.md)
<!-- END GENERATED -->

Bilinear transform of a zero-pole-gain filter.

## Details

- `bilinearZpk(zIn, pIn, kIn, fs, fp?)` applies the Tustin bilinear transform `s → 2 fs (z - 1) / (z + 1)` to the analog zero-pole-gain filter sampled at `fs`, matching `scipy.signal.bilinear_zpk`.
- `fp` is the optional MATLAB frequency prewarping, with `0 < fp < fs / 2`.
- The result is the digital `{ z, p, k }`.

## Examples

### Basic Examples

```ts
const f = bilinearZpk([], [-1], 1, 10);
f.p[0].re; // => 0.9047619047619048
```

## See Also

[`butter`](../b-2/butter.md) designs a digital filter end to end.
