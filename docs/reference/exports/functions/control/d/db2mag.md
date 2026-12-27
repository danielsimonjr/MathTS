# db2mag

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
db2mag(db: number): number
db2mag(db: ControlVectorInput): number[]
db2mag(db: number | ControlVectorInput): number | number[]
```

**See Also:** [`filt`](../e-h/filt.md) · [`gensig`](../e-h/gensig.md) · [`isStableSystem`](../i-k/isStableSystem.md) · [`isproper`](../i-k/isproper.md) · [`mag2db`](../l-m/mag2db.md) · [`ssdata`](../s-1/ssdata.md) · [`tfdata`](../t-z/tfdata.md) · [`zpkdata`](../t-z/zpkdata.md)
<!-- END GENERATED -->

Convert decibels to magnitude: `10^(dB / 20)`.

## Details

- A single number gives a number. A flat array of numbers or a `Float64Array` gives a plain `number[]` with one entry per input.
- Twenty decibels is a magnitude of ten, so `db2mag(20)` reports `10`.
- [`mag2db`](../l-m/mag2db.md) is the inverse conversion.

## Examples

### Basic Examples

```ts
db2mag(20); // => 10
```

### Applications

Convert attenuation, unity gain and amplification in one call.

```ts
const gains = db2mag(Float64Array.of(-20, 0, 20));
gains; // => [0.1, 1, 10]
mag2db(gains); // => [-20, 0, 20]
```

## See Also

[`mag2db`](../l-m/mag2db.md), [`bode`](../a-c/bode.md), [`sigma`](../s-1/sigma.md).
