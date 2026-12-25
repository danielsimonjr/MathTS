# sosfiltZi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/iir-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/iir-design.ts)

**Surfaces:** functions export

**Usage**

```ts
sosfiltZi(sosInput: NativeMatrixInput<readonly (readonly number[])[]>): number[][]
```

**See Also:** [`bilinear`](../b-1/bilinear.md) · [`buttord`](../b-2/buttord.md) · [`cheb1ap`](../c-1/cheb1ap.md) · [`cheb1ord`](../c-1/cheb1ord.md) · [`cheb2ap`](../c-1/cheb2ap.md) · [`cheb2ord`](../c-1/cheb2ord.md) · [`cheby1`](../c-1/cheby1.md) · [`cheby2`](../c-1/cheby2.md)
<!-- END GENERATED -->

Steady-state initial conditions of second-order sections.

## Details

- `sosfiltZi(sos)` returns the `nSections x 2` delay states of each section at rest, so that a constant unit step enters the cascade without a transient (`scipy.signal.sosfilt_zi`).

## Examples

### Basic Examples

```ts
const s = zpk2sos([1], [-0.5, -0.6], 1);
sosfiltZi(s).length; // => 1
```

## See Also

[`sosfilt`](sosfilt.md) takes the state as its third argument.
