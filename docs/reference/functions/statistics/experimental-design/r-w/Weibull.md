# Weibull

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/sampling-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/sampling-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
Weibull(shape: number, scale?: number): MonteCarloDistSpec
```

**See Also:** [`LogNormal`](../f-q/LogNormal.md) · [`Normal`](../f-q/Normal.md) · [`Uniform`](Uniform.md) · [`lhsdesign`](../f-q/lhsdesign.md) · [`lhsnorm`](../f-q/lhsnorm.md) · [`montecarlo`](../f-q/montecarlo.md)
<!-- END GENERATED -->

Distribution specifier for `montecarlo`, wrapping the Weibull law.

## Details

- `Weibull(shape, scale)` builds a specifier usable with `montecarlo`; the parameters are the Weibull scale and shape.

## Examples

### Basic Examples

```ts
Weibull(2, 1) instanceof Object; // => true
```

## See Also

[`LogNormal`](../f-q/LogNormal.md) and [`Normal`](../f-q/Normal.md) are the other specifiers.
