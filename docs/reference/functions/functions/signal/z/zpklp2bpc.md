# zpklp2bpc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/zpk-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/zpk-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
zpklp2bpc(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number, wo: number, wt: readonly number[]): MappedZpk<Complex>
```

**See Also:** [`zpkbpc2bpc`](zpkbpc2bpc.md) · [`zpkftransf`](zpkftransf.md) · [`zpklp2bp`](zpklp2bp.md) · [`zpklp2bs`](zpklp2bs.md) · [`zpklp2bsc`](zpklp2bsc.md) · [`zpklp2hp`](zpklp2hp.md) · [`zpklp2lp`](zpklp2lp.md) · [`zpklp2mb`](zpklp2mb.md)
<!-- END GENERATED -->

ZPK lowpass to complex bandpass.

## Details

- `zpklp2bpc(z, p, k, wo, wt)` maps the prototype to a complex bandpass, where the transformed roots can be `Complex` values (MATLAB `zpklp2bpc`).
- The result is `{ z, p, k, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
const c = zpklp2bpc([], [-1], 1, 0.25, [0.2, 0.4]);
c.z.length; // => 1
```

## See Also

[`zpklp2bsc`](zpklp2bsc.md) is the complex bandstop conversion.
