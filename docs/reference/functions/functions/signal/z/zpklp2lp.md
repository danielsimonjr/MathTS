# zpklp2lp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/zpk-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/zpk-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
zpklp2lp(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number, wo: number, wt: number): MappedZpk
```

**See Also:** [`zpkbpc2bpc`](zpkbpc2bpc.md) · [`zpkftransf`](zpkftransf.md) · [`zpklp2bp`](zpklp2bp.md) · [`zpklp2bpc`](zpklp2bpc.md) · [`zpklp2bs`](zpklp2bs.md) · [`zpklp2bsc`](zpklp2bsc.md) · [`zpklp2hp`](zpklp2hp.md) · [`zpklp2mb`](zpklp2mb.md)
<!-- END GENERATED -->

ZPK lowpass to lowpass by the real allpass mapping.

## Details

- `zpklp2lp(z, p, k, wo, wt)` moves the passband edge `wo` to `wt` in the zero-pole-gain form, matching MATLAB `zpklp2lp`.
- The result is `{ z, p, k, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
const f = zpklp2lp([], [-1], 1, 0.5, 0.25);
f.allpassNum; // => [1, -0.4142135623730951]
```

## See Also

[`zpklp2hp`](zpklp2hp.md) is the highpass conversion of the same family.
