# iirlp2mb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/iir-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/iir-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
iirlp2mb(b: RealVec, a: RealVec, wo: number, wt: readonly number[], pass?: MappingBand): TransformedFilter
```

**See Also:** [`iirbpc2bpc`](../i-1/iirbpc2bpc.md) · [`iirftransf`](iirftransf.md) · [`iirlp2bp`](iirlp2bp.md) · [`iirlp2bpc`](iirlp2bpc.md) · [`iirlp2bs`](iirlp2bs.md) · [`iirlp2bsc`](iirlp2bsc.md) · [`iirlp2hp`](iirlp2hp.md) · [`iirlp2lp`](iirlp2lp.md)
<!-- END GENERATED -->

IIR lowpass to multiband by the real allpass mapping.

## Details

- `iirlp2mb(b, a, wo, wt)` maps the prototype edge `wo` to the pairs of band edges `wt`; each pair doubles the order (MATLAB `iirlp2mb`).
- The result is `{ b, a, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
iirlp2mb([1], [1, 0.5], 0.5, [0.2, 0.4]).a.length; // => 3
```

## See Also

[`iirlp2mbc`](iirlp2mbc.md) is the complex form.
