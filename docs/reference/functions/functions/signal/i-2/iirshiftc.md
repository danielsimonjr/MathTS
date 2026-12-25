# iirshiftc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/iir-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/iir-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
iirshiftc(b: CoefficientInput, a: CoefficientInput, wo: number, wt: number): TransformedFilter<Complex>
```

**See Also:** [`iirbpc2bpc`](../i-1/iirbpc2bpc.md) · [`iirftransf`](iirftransf.md) · [`iirlp2bp`](iirlp2bp.md) · [`iirlp2bpc`](iirlp2bpc.md) · [`iirlp2bs`](iirlp2bs.md) · [`iirlp2bsc`](iirlp2bsc.md) · [`iirlp2hp`](iirlp2hp.md) · [`iirlp2lp`](iirlp2lp.md)
<!-- END GENERATED -->

IIR transform by a complex frequency shift.

## Details

- `iirshiftc(b, a, wo, wt)` shifts the prototype with the complex shift allpass, and the coefficients can be `Complex` values (MATLAB `iirshiftc`).
- The result is `{ b, a, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
iirshiftc([1], [1, 0.5], 0.25, 0.75).b.length; // => 2
```

## See Also

[`iirshift`](iirshift.md) is the real form.
