# firlpnorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/iir-optimization/lp-norm-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/iir-optimization/lp-norm-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
firlpnorm(n: number, f: SignalInput, edges: SignalInput, a: SignalInput, w?: SignalInput, opts?: FirLpNormOptions): { b: number[]; error: number }
```

**See Also:** [`iirgrpdelay`](../i-2/iirgrpdelay.md) · [`iirlpnorm`](../i-2/iirlpnorm.md) · [`iirlpnormc`](../i-2/iirlpnormc.md) · [`iirls`](../i-2/iirls.md)
<!-- END GENERATED -->

FIR design in the least p-th norm.

## Details

- `firlpnorm(n, f, edges, a, w?, opts?)` fits the magnitude of an order-`n` filter with a free phase to the magnitudes `a` at the frequencies `f` inside the `edges` bands, minimizing the least `p`-th (default 128) norm (MATLAB `firlpnorm`).
- The result is `{ b, error }`; `{ minphase: true }` restricts the roots.

## Examples

### Basic Examples

```ts
firlpnorm(4, [0, 0.4, 0.6, 1], [0.4, 0.6], [1, 1, 0, 0]).b.length; // => 5
```

## See Also

[`iirlpnorm`](../i-2/iirlpnorm.md) is the IIR form of the same fit.
