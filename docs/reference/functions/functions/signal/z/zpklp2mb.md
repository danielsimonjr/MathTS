# zpklp2mb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/zpk-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/zpk-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
zpklp2mb(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number, wo: number, wt: readonly number[], pass?: MappingBand): MappedZpk
```

**See Also:** [`zpkbpc2bpc`](zpkbpc2bpc.md) · [`zpkftransf`](zpkftransf.md) · [`zpklp2bp`](zpklp2bp.md) · [`zpklp2bpc`](zpklp2bpc.md) · [`zpklp2bs`](zpklp2bs.md) · [`zpklp2bsc`](zpklp2bsc.md) · [`zpklp2hp`](zpklp2hp.md) · [`zpklp2lp`](zpklp2lp.md)
<!-- END GENERATED -->

ZPK lowpass to multiband by the real allpass mapping.

## Details

- `zpklp2mb(z, p, k, wo, wt)` maps the prototype to the pairs of band edges `wt`; each pair doubles the pole count (MATLAB `zpklp2mb`).
- The result is `{ z, p, k, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
zpklp2mb([], [-1], 1, 0.5, [0.2, 0.4]).p.length; // => 2
```

## See Also

[`zpklp2mbc`](zpklp2mbc.md) is the complex form.
