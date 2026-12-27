# thiran

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/delays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/delays.ts)

**Surfaces:** functions export

**Usage**

```ts
thiran(tau: number, Ts: number): TransferFunctionModel
```

**See Also:** [`absorbDelay`](../a-c/absorbDelay.md) · [`delayss`](../d/delayss.md) · [`pade`](../p-r/pade.md) · [`smithDelayCompensator`](../s-1/smithDelayCompensator.md) · [`systemsModelDelay`](../s-1/systemsModelDelay.md) · [`systemsModelDelayApproximate`](../s-1/systemsModelDelayApproximate.md) · [`totaldelay`](totaldelay.md)
<!-- END GENERATED -->

Thiran all-pass approximation of a fractional delay.

## Details

- Returns the discrete-time filter with a maximally flat group delay of `tau`.
- A delay that is a whole multiple of `Ts` gives the exact shift `z^-k`; otherwise the order is `ceil(tau / Ts)`.
- `tau` must be finite and at least `0`; otherwise the call throws `RangeError`.
- A delay of 2.4 samples needs a third-order filter, so the denominator holds four coefficients.

## Examples

### Basic Examples

```ts
thiran(2.4, 1).den.length; // => 4
```

## See Also

[`pade`](../p-r/pade.md), [`absorbDelay`](../a-c/absorbDelay.md), [`d2d`](../d/d2d.md).
