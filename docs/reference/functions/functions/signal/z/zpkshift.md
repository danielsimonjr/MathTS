# zpkshift

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/zpk-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/zpk-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
zpkshift(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number, wo: number, wt: number): MappedZpk
```

**See Also:** [`zpkbpc2bpc`](zpkbpc2bpc.md) · [`zpkftransf`](zpkftransf.md) · [`zpklp2bp`](zpklp2bp.md) · [`zpklp2bpc`](zpklp2bpc.md) · [`zpklp2bs`](zpklp2bs.md) · [`zpklp2bsc`](zpklp2bsc.md) · [`zpklp2hp`](zpklp2hp.md) · [`zpklp2lp`](zpklp2lp.md)
<!-- END GENERATED -->

ZPK transform by a real frequency shift.

## Details

- `zpkshift(z, p, k, wo, wt)` shifts the prototype response with the real shift allpass, matching MATLAB `zpkshift`.
- The result is `{ z, p, k, allpassNum, allpassDen }`.

## Examples

### Basic Examples

```ts
const f = zpkshift([], [1], 1, 0.25, 0.75);
f.z[0].re; // => -2.414213562373095
```

## See Also

[`zpkshiftc`](zpkshiftc.md) is the complex form.
