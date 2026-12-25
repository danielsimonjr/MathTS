# zpklp2bsc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/zpk-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/zpk-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
zpklp2bsc(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number, wo: number, wt: readonly number[]): MappedZpk<Complex>
```

**See Also:** [`zpkbpc2bpc`](zpkbpc2bpc.md) · [`zpkftransf`](zpkftransf.md) · [`zpklp2bp`](zpklp2bp.md) · [`zpklp2bpc`](zpklp2bpc.md) · [`zpklp2bs`](zpklp2bs.md) · [`zpklp2hp`](zpklp2hp.md) · [`zpklp2lp`](zpklp2lp.md) · [`zpklp2mb`](zpklp2mb.md)
<!-- END GENERATED -->

ZPK lowpass to complex bandstop.

## Details

- `zpklp2bsc(z, p, k, wo, wt)` maps the prototype to a complex bandstop (MATLAB `zpklp2bsc`).
- The result is `{ z, p, k, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
zpklp2bsc([], [-1], 1, 0.25, [0.2, 0.4]).p.length; // => 1
```

## See Also

[`zpklp2bpc`](zpklp2bpc.md) is the complex bandpass conversion.
