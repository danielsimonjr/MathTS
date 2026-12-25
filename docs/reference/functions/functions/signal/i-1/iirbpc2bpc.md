# iirbpc2bpc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/iir-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/iir-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
iirbpc2bpc(b: CoefficientInput, a: CoefficientInput, wo: readonly number[], wt: readonly number[]): TransformedFilter<Complex>
```

**See Also:** [`iirftransf`](../i-2/iirftransf.md) · [`iirlp2bp`](../i-2/iirlp2bp.md) · [`iirlp2bpc`](../i-2/iirlp2bpc.md) · [`iirlp2bs`](../i-2/iirlp2bs.md) · [`iirlp2bsc`](../i-2/iirlp2bsc.md) · [`iirlp2hp`](../i-2/iirlp2hp.md) · [`iirlp2lp`](../i-2/iirlp2lp.md) · [`iirlp2mb`](../i-2/iirlp2mb.md)
<!-- END GENERATED -->

IIR complex bandpass to complex bandpass.

## Details

- `iirbpc2bpc(b, a, wo, wt)` remaps a complex bandpass with the paired edges `wo` to a new complex bandpass of the paired edges `wt` (MATLAB `iirbpc2bpc`).
- The result is `{ b, a, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
iirbpc2bpc([1], [1, 0.5], [0.25, 0.75], [0.3, 0.7]).b.length; // => 2
```

## See Also

[`iirlp2bpc`](../i-2/iirlp2bpc.md) starts from a lowpass instead.
