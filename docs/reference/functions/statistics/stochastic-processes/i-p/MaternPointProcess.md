# MaternPointProcess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/point-processes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/point-processes.ts)

**Surfaces:** functions export

**Usage**

```ts
MaternPointProcess(mu: number, lambda: number, rm: number, d?: number): MaternPointProcessSpec
```

**See Also:** [`BinomialPointProcess`](../a-d/BinomialPointProcess.md) · [`CauchyPointProcess`](../a-d/CauchyPointProcess.md) · [`DiggleGatesPointProcess`](../a-d/DiggleGatesPointProcess.md) · [`DiggleGrattonPointProcess`](../a-d/DiggleGrattonPointProcess.md) · [`EstimatedPointProcess`](../e-h/EstimatedPointProcess.md) · [`FindPointProcessParameters`](../e-h/FindPointProcessParameters.md) · [`GibbsPointProcess`](../e-h/GibbsPointProcess.md) · [`HardcorePointProcess`](../e-h/HardcorePointProcess.md)
<!-- END GENERATED -->

Spec object of a Matérn cluster point process.

## Details

- `MaternPointProcess(mu, lambda, rm, d?)` builds the Neyman-Scott process with parent density `mu`, Poisson(`lambda`) offspring per parent, and offspring displaced uniformly inside the ball of radius `rm` around the parent (dimension `d`, default `2`); all parameters must be positive.
- The spec exposes `intensity()` (`mu * lambda`), the ripley K in closed form, and the parent/offspring parameters.

## Examples

### Basic Examples

```ts
const p = MaternPointProcess(1, 4, 0.2);
[p.intensity(), p.mu]; // => [4, 1]
```

## See Also

[`ThomasPointProcess`](../t-w/ThomasPointProcess.md) uses a Gaussian displacement and [`NeymanScottPointProcess`](NeymanScottPointProcess.md) any radial law.
