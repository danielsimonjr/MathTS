# zerophase

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/zerophase.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/zerophase.ts)

**Surfaces:** functions export

**Usage**

```ts
zerophase(first: RealVec | VectorMatrix | DigitalFilter | CtfInput | readonly (readonly number[])[], a?: RealVec | VectorMatrix, worN?: number | RealVec, opts?: DigitalResponseOptions): ZerophaseResult
```

<!-- END GENERATED -->

Zero-phase response of a digital filter.

## Details

- `zerophase(b, a, n?)` writes the response as `H(e^jw) = h(w) exp(j phi(w))` with a real `h` that may turn negative at odd-order zeros on the unit circle, and returns `{ h, w, phi }` (MATLAB `zerophase`).

## Examples

### Basic Examples

```ts
zerophase([1, 0.5], [1]).h.length; // => 512
```

## See Also

[`phasez`](../p-1/phasez.md) keeps the phase component only.
