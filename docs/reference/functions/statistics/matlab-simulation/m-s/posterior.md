# posterior

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-simulation/markov-chain-samplers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-simulation/markov-chain-samplers.ts)

**Surfaces:** functions export

**Usage**

```ts
posterior(gm: Pick<GaussianMixtureModel, 'posterior'>, X: readonly (readonly number[])[]): number[][]
```

**See Also:** [`mhsample`](mhsample.md) · [`slicesample`](slicesample.md)
<!-- END GENERATED -->

Posterior component probabilities of a Gaussian mixture (MATLAB `posterior`).

## Details

- `posterior(gm, X)` reads the `posterior` of a `fitgmdist` mixture (or of a `gmdistribution` object) and gives one row of component probabilities per point.

## Examples

### Basic Examples

```ts
const gm = gmdistribution([[0], [4]], [[1]], [0.5, 0.5]);
posterior(gm, [[0.1]]); // => [[0.9994997988929205, 0.0005002011070795641]]
```

## See Also

[`gmdistribution`](../../matlab-procedures/a-t/gmdistribution.md) builds the mixture; [`cluster`](../../matlab-procedures/a-t/cluster.md) labels with the same rule.
