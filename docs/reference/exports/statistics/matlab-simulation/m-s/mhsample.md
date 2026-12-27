# mhsample

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-simulation/markov-chain-samplers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-simulation/markov-chain-samplers.ts)

**Surfaces:** functions export

**Usage**

```ts
mhsample(start: number | ArrayLike<number>, nsamples: number, options: MhsampleOptions): MhsampleResult
```

**See Also:** [`posterior`](posterior.md) · [`slicesample`](slicesample.md)
<!-- END GENERATED -->

Metropolis-Hastings sampler of a target density (MATLAB `mhsample`).

## Details

- `mhsample(start, nsamples, options)` walks a Markov chain of `nsamples` kept points after `burnin` and `thin`; the options take the target (`pdf` or `logpdf`) and the proposal (`proprnd`, with `proppdf`/`logproppdf` unless `symmetric: true`).
- The result is `{ samples, acceptanceRate }`; `seed` or `stream` fixes the run.

## Examples

### Basic Examples

```ts
const s = mhsample(0, 100, {
  logpdf: ([x]) => (-x * x) / 2,
  proprnd: ([x], u) => [x + 4 * u() - 2],
  symmetric: true,
  seed: 1,
});
s.samples.length; // => 100
```

## See Also

[`slicesample`](slicesample.md) needs no proposal; [`hmcSampler`](../../matlab-procedures/a-t/hmcSampler.md) uses Hamiltonian dynamics.
