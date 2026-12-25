# KaiserBesselWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/overlap-mls.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/overlap-mls.ts)

**Surfaces:** functions export

**Usage**

```ts
KaiserBesselWindow(x: number): number
KaiserBesselWindow(x: readonly number[] | Float64Array): number[]
KaiserBesselWindow(x: number | readonly number[] | Float64Array): number | number[]
```

**See Also:** [`checkCOLA`](../c-1/checkCOLA.md) · [`checkNOLA`](../c-1/checkNOLA.md) · [`maxLenSeq`](../m-1/maxLenSeq.md)
<!-- END GENERATED -->

Kaiser-Bessel window function of the Wolfram Language.

## Details

- `KaiserBesselWindow(x)` evaluates `(402 + 498 cos(2πx) + 99 cos(4πx) + cos(6πx)) / 1000` for `|x| <= 1/2` and 0 outside.
- It is a fixed cosine sum that approximates the Kaiser window with `alpha = 3`, a continuous function of position. The sampled Kaiser window with a free parameter is `kaiserWindow`.

## Examples

### Basic Examples

```ts
KaiserBesselWindow(0); // => 1
```

### Scope

```ts
KaiserBesselWindow(0.5); // => 0.002
```

## See Also

[`kaiserWindow`](kaiserWindow.md) builds the sampled window with a free `beta`.
