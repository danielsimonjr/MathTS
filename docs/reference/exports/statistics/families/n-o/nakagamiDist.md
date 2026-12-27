# nakagamiDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/shape-families/nakagami.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/shape-families/nakagami.ts)

**Surfaces:** functions export

**Usage**

```ts
nakagamiDist(m: f64, omega?: f64): Distribution
```

<!-- END GENERATED -->

Nakagami distribution: the square root of a gamma variate.

## Details

- The shape `m` and spread `omega` must be finite and positive; `omega = E[X^2]`.
- It is the law of the length of a Gaussian vector; `nakagamiDist(1, omega)` is a Rayleigh law.

## Examples

### Basic Examples

```ts
nakagamiDist(1, 2).mean; // => 1.253314137315502
nakagamiDist(1, 2).variance; // => 0.42920367320509983
```

## See Also

[`gammaDist`](../g/gammaDist.md), [`rayleighDist`](../r/rayleighDist.md), [`riceDist`](../r/riceDist.md), and [`chiDist`](../c-d/chiDist.md).
