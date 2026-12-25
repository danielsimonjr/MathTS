# dawson

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/probability-laws/erfinv-erfcx-dawson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/probability-laws/erfinv-erfcx-dawson.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
dawson(x: number): number
dawson(x: Complex): Complex
```

**See Also:** [`erfcinv`](erfcinv.md) · [`erfcx`](erfcx.md) · [`erfinv`](erfinv.md)
<!-- END GENERATED -->

Dawson's integral `F(x) = exp(-x^2) * Integral_0^x exp(t^2)/dt`.

## Details

- A `number` input returns a `number`; a `Complex` input returns a `Complex`.
- Other input types throw a `TypeError`; there is no array dispatch.
- The positive power series `F(x) = exp(-x^2) * Sum x^(2n+1) / (n! * (2n+1))` runs for `|x| <= 25`, where it does not subtract nearly equal terms; beyond that a four-term asymptotic expansion takes over.
- The function is odd: `F(-x) = -F(x)`.

## Examples

### Basic Examples

```ts
dawson(0); // => 0
dawson(1); // => 0.5380795069127684
dawson(-2); // => -0.30134038892379102
```

### Large Argument

```ts
dawson(30); // => 0.0166759414009
```

## See Also

[`erfcx`](erfcx.md) carries the same scaled-function idea; [`wofz`](wofz.md) evaluates the Faddeeva function over the complex plane.
