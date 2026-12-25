# ctf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/ctf.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/ctf.ts)

**Surfaces:** functions export

**Usage**

```ts
ctf(d: DigitalFilter, opts: CtfOptions & { separateScaleValues: true }): ScaledCtfSections<number[]>
ctf(d: DigitalFilter, opts?: CtfOptions): CtfSections
ctf(d: DigitalFilter, opts: CtfOptions = {}): CtfSections | ScaledCtfSections<number[]>
```

**See Also:** [`cascade`](../c-1/cascade.md) · [`ctf2zp`](ctf2zp.md) · [`ctffilt`](../c-3/ctffilt.md) · [`sos2ctf`](../s-1/sos2ctf.md) · [`zp2ctf`](../z/zp2ctf.md)
<!-- END GENERATED -->

Cascaded transfer function of a digital filter.

## Details

- `ctf(d, sv?)` returns `{ B, A }` (and the section gains `sv`) of a `DigitalFilter`: one row per second-order section when the filter stores sections, or `[1, b…]` style rows from a polynomial filter (MATLAB `ctf`).

## Examples

### Basic Examples

```ts
const d = designLowpassIIR({ filterOrder: 6, halfPowerFrequency: 0.4 });
ctf(d).B.length; // => 3
```

## See Also

[`ctffilt`](../c-3/ctffilt.md) filters with the cascade directly.
