# iirlpnormc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/iir-optimization/lp-norm-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/iir-optimization/lp-norm-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
iirlpnormc(n: number, d: number, f: SignalInput, edges: SignalInput, a: SignalInput, w: SignalInput | undefined, radius: number, opts?: Omit<IirLpNormOptions, 'radius'>): LpNormFilter
```

**See Also:** [`firlpnorm`](../f-2/firlpnorm.md) · [`iirgrpdelay`](iirgrpdelay.md) · [`iirlpnorm`](iirlpnorm.md) · [`iirls`](iirls.md)
<!-- END GENERATED -->

IIR design in the least p-th norm with a radius bound.

## Details

- `iirlpnormc(n, d, f, edges, a, w?, radius, opts?)` is `iirlpnorm` with the pole radius held at or below the constraint `radius` in `(0, 1)`, matching MATLAB `iirlpnormc`.

## Examples

### Basic Examples

```ts
iirlpnormc(2, 2, [0, 0.4, 0.6, 1], [0.4, 0.6], [1, 1, 0, 0], undefined, 0.95).b.length; // => 3
```

## See Also

[`iirlpnorm`](../i-2/iirlpnorm.md) is the free-radius form.
