# zpkbpc2bpc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/zpk-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/zpk-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
zpkbpc2bpc(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number, wo: readonly number[], wt: readonly number[]): MappedZpk<Complex>
```

**See Also:** [`zpkftransf`](zpkftransf.md) · [`zpklp2bp`](zpklp2bp.md) · [`zpklp2bpc`](zpklp2bpc.md) · [`zpklp2bs`](zpklp2bs.md) · [`zpklp2bsc`](zpklp2bsc.md) · [`zpklp2hp`](zpklp2hp.md) · [`zpklp2lp`](zpklp2lp.md) · [`zpklp2mb`](zpklp2mb.md)
<!-- END GENERATED -->

ZPK complex bandpass to complex bandpass.

## Details

- `zpkbpc2bpc(z, p, k, wo, wt)` remaps a complex bandpass of the paired edges `wo` to a new complex bandpass of the paired edges `wt` (MATLAB `zpkbpc2bpc`).
- The result is `{ z, p, k, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
zpkbpc2bpc([], [-1], 1, [0.25, 0.75], [0.3, 0.7]).p.length; // => 1
```

## See Also

[`zpklp2bpc`](zpklp2bpc.md) starts from a lowpass instead.
