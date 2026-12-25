# zpklp2hp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/zpk-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/zpk-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
zpklp2hp(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number, wo: number, wt: number): MappedZpk
```

**See Also:** [`zpkbpc2bpc`](zpkbpc2bpc.md) · [`zpkftransf`](zpkftransf.md) · [`zpklp2bp`](zpklp2bp.md) · [`zpklp2bpc`](zpklp2bpc.md) · [`zpklp2bs`](zpklp2bs.md) · [`zpklp2bsc`](zpklp2bsc.md) · [`zpklp2lp`](zpklp2lp.md) · [`zpklp2mb`](zpklp2mb.md)
<!-- END GENERATED -->

ZPK lowpass to highpass by the real allpass mapping.

## Details

- `zpklp2hp(z, p, k, wo, wt)` reflects the prototype edge `wo` to `wt`, matching MATLAB `zpklp2hp`.
- The result is `{ z, p, k, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
zpklp2hp([], [-1], 1, 0.5, 0.75).p[0].re; // => 1
```

## See Also

[`zpklp2lp`](zpklp2lp.md) is the lowpass conversion.
