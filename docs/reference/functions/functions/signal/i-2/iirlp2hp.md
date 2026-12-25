# iirlp2hp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/iir-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/iir-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
iirlp2hp(b: RealVec, a: RealVec, wo: number, wt: number): TransformedFilter
```

**See Also:** [`iirbpc2bpc`](../i-1/iirbpc2bpc.md) · [`iirftransf`](iirftransf.md) · [`iirlp2bp`](iirlp2bp.md) · [`iirlp2bpc`](iirlp2bpc.md) · [`iirlp2bs`](iirlp2bs.md) · [`iirlp2bsc`](iirlp2bsc.md) · [`iirlp2lp`](iirlp2lp.md) · [`iirlp2mb`](iirlp2mb.md)
<!-- END GENERATED -->

IIR lowpass to highpass by the real allpass mapping.

## Details

- `iirlp2hp(b, a, wo, wt)` reflects the passband edge `wo` to `wt`, through the allpass mapping of `allpasslp2hp`, matching MATLAB `iirlp2hp`.
- The result is `{ b, a, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
iirlp2hp([1], [1, 0.5], 0.5, 0.75).a; // => [1, -0.10819418755438784]
```

## See Also

[`iirlp2lp`](iirlp2lp.md) is the lowpass conversion of the same family.
