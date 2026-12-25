# kaiserwin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filter-responses/response-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filter-responses/response-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
kaiserwin(f: SignalInput, a: SignalInput, dev: SignalInput): number[]
```

**See Also:** [`designBandpassFIR`](../d-1/designBandpassFIR.md) · [`designBandpassIIR`](../d-1/designBandpassIIR.md) · [`designBandstopFIR`](../d-1/designBandstopFIR.md) · [`designBandstopIIR`](../d-1/designBandstopIIR.md) · [`designHighpassFIR`](../d-1/designHighpassFIR.md) · [`designHighpassIIR`](../d-1/designHighpassIIR.md) · [`designLowpassFIR`](../d-1/designLowpassFIR.md) · [`designLowpassIIR`](../d-1/designLowpassIIR.md)
<!-- END GENERATED -->

FIR filter by the Kaiser window method.

## Details

- `kaiserwin(f, a, dev)` designs the FIR filter that approximates the bands `f` at the amplitudes `a` within the `dev` ripples, with the order and the Kaiser window that the specification needs (MATLAB design method `'kaiserwin'`).
- `kaiserord` estimates the order; the design raises it until the filter meets the ripples.

## Examples

### Basic Examples

```ts
kaiserwin([0.4, 0.5], [1, 0], [0.01, 0.1]).length; // => 47
```

## See Also

[`kaiserBeta`](kaiserBeta.md) sizes the window, and [`EquirippleFilterKernel`](../e/equirippleFilterKernel.md) is the true equiripple design.
