# iirshift

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/iir-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/iir-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
iirshift(b: RealVec, a: RealVec, wo: number, wt: number): TransformedFilter
```

**See Also:** [`iirbpc2bpc`](../i-1/iirbpc2bpc.md) · [`iirftransf`](iirftransf.md) · [`iirlp2bp`](iirlp2bp.md) · [`iirlp2bpc`](iirlp2bpc.md) · [`iirlp2bs`](iirlp2bs.md) · [`iirlp2bsc`](iirlp2bsc.md) · [`iirlp2hp`](iirlp2hp.md) · [`iirlp2lp`](iirlp2lp.md)
<!-- END GENERATED -->

IIR transform by a real frequency shift.

## Details

- `iirshift(b, a, wo, wt)` shifts the prototype response by substituting the real shift allpass of `allpassshift`, matching MATLAB `iirshift`.
- The result is `{ b, a, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
iirshift([1], [1, 0.5], 0.25, 0.75).b; // => [1, 0.41421356237309503, 0]
```

## See Also

[`iirshiftc`](iirshiftc.md) is the complex form.
