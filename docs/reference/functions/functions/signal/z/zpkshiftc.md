# zpkshiftc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/zpk-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/zpk-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
zpkshiftc(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number, wo: number, wt: number): MappedZpk<Complex>
```

**See Also:** [`zpkbpc2bpc`](zpkbpc2bpc.md) · [`zpkftransf`](zpkftransf.md) · [`zpklp2bp`](zpklp2bp.md) · [`zpklp2bpc`](zpklp2bpc.md) · [`zpklp2bs`](zpklp2bs.md) · [`zpklp2bsc`](zpklp2bsc.md) · [`zpklp2hp`](zpklp2hp.md) · [`zpklp2lp`](zpklp2lp.md)
<!-- END GENERATED -->

ZPK transform by a complex frequency shift.

## Details

- `zpkshiftc(z, p, k, wo, wt)` shifts the prototype with the complex shift allpass, and the transformed roots can be `Complex` values (MATLAB `zpkshiftc`).
- The result is `{ z, p, k, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
zpkshiftc([], [1], 1, 0.25, 0.75).z.length; // => 0
```

## See Also

[`zpkshift`](zpkshift.md) is the real form.
