# Uniform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/sampling-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/sampling-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
Uniform(a?: number, b?: number): MonteCarloDistSpec
```

**See Also:** [`LogNormal`](../f-q/LogNormal.md) · [`Normal`](../f-q/Normal.md) · [`Weibull`](Weibull.md) · [`lhsdesign`](../f-q/lhsdesign.md) · [`lhsnorm`](../f-q/lhsnorm.md) · [`montecarlo`](../f-q/montecarlo.md)
<!-- END GENERATED -->

Distribution specifier for `montecarlo`, wrapping the uniform law.

## Details

- `Uniform(a, b)` (defaults 0 and 1) builds a specifier usable with `montecarlo`; `b` must exceed `a`.

## Examples

### Basic Examples

```ts
Uniform(0, 1) instanceof Object; // => true
```

## See Also

[`Normal`](../f-q/Normal.md) is the normal form; [`montecarlo`](../f-q/montecarlo.md) consumes the specifiers.
