# iirlp2lp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/iir-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/iir-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
iirlp2lp(b: RealVec, a: RealVec, wo: number, wt: number): TransformedFilter
```

**See Also:** [`iirbpc2bpc`](../i-1/iirbpc2bpc.md) · [`iirftransf`](iirftransf.md) · [`iirlp2bp`](iirlp2bp.md) · [`iirlp2bpc`](iirlp2bpc.md) · [`iirlp2bs`](iirlp2bs.md) · [`iirlp2bsc`](iirlp2bsc.md) · [`iirlp2hp`](iirlp2hp.md) · [`iirlp2mb`](iirlp2mb.md)
<!-- END GENERATED -->

IIR lowpass to lowpass by the real allpass mapping.

## Details

- `iirlp2lp(b, a, wo, wt)` replaces the passband edge `wo` of the prototype by `wt`, through the allpass mapping of `allpasslp2lp`, matching MATLAB `iirlp2lp`.
- The result is `{ b, a, allpassNum, allpassDen }` with `a[0] = 1`.

## Examples

### Basic Examples

```ts
const f = iirlp2lp([1], [1, 0.5], 0.5, 0.25);
f.b; // => [1.2612038749637415, -0.522407749927483]
```

## See Also

[`iirlp2hp`](iirlp2hp.md) is the highpass conversion of the same family.
