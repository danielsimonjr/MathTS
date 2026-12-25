# slicesample

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-simulation/markov-chain-samplers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-simulation/markov-chain-samplers.ts)

**Surfaces:** functions export

**Usage**

```ts
slicesample(initial: number | ArrayLike<number>, nsamples: number, options: SlicesampleOptions): SlicesampleResult
```

**See Also:** [`mhsample`](mhsample.md) · [`posterior`](posterior.md)
<!-- END GENERATED -->

Slice sampler after Neal (2003) (MATLAB `slicesample`).

## Details

- `slicesample(initial, nsamples, options)` draws a level under the density, steps out from an interval of the given `width` until both ends leave the slice, and shrinks to an accepted point; `burnin` and `thin` shape the chain, and `width` affects only the speed.
- The result carries the chain and the mean number of density evaluations.

## Examples

### Basic Examples

```ts
const s = slicesample(1, 50, { pdf: ([x]) => (x > 0 ? Math.exp(-x) : 0), seed: 1 });
s.samples.length; // => 50
```

## See Also

{mhsample@matlab-simulation} needs a proposal instead of the stepping rule.
