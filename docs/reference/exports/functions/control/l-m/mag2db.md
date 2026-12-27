# mag2db

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
mag2db(mag: number): number
mag2db(mag: ControlVectorInput): number[]
mag2db(mag: number | ControlVectorInput): number | number[]
```

**See Also:** [`db2mag`](../d/db2mag.md) · [`filt`](../e-h/filt.md) · [`gensig`](../e-h/gensig.md) · [`isStableSystem`](../i-k/isStableSystem.md) · [`isproper`](../i-k/isproper.md) · [`ssdata`](../s-1/ssdata.md) · [`tfdata`](../t-z/tfdata.md) · [`zpkdata`](../t-z/zpkdata.md)
<!-- END GENERATED -->

Convert magnitude to decibels: `20 log10(mag)`.

## Details

- A single number gives a number. A flat array of numbers or a `Float64Array` gives a plain `number[]` with one entry per input.
- A magnitude of zero gives `-Infinity`, and a negative magnitude gives `NaN`, as in MATLAB.
- [`db2mag`](../d/db2mag.md) is the inverse conversion.

## Examples

### Basic Examples

```ts
mag2db(10); // => 20
```

### Possible Issues

A zero magnitude corresponds to complete attenuation. Negative values lie outside the real logarithm’s domain.

```ts
mag2db([0, -1, 1]); // => [-Infinity, NaN, 0]
```

## See Also

[`db2mag`](../d/db2mag.md), [`bode`](../a-c/bode.md), [`gainMargins`](../e-h/gainMargins.md).
