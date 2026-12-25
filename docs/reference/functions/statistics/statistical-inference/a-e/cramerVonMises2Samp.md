# cramerVonMises2Samp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/edf-and-gof-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/edf-and-gof-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
cramerVonMises2Samp(x: Vec | VectorMatrix, y: Vec | VectorMatrix, opts?: CramerVonMises2SampOptions): { statistic: number; pValue: number; }
```

**See Also:** [`andersonKsamp`](andersonKsamp.md) · [`cramerVonMises`](cramerVonMises.md) · [`eppsSingleton2Samp`](eppsSingleton2Samp.md) · [`kuiperTest`](../f-q/kuiperTest.md) · [`watsonUSquareTest`](../r-w/watsonUSquareTest.md)
<!-- END GENERATED -->

Two-sample Cramer-von Mises test.

## Details

- `cramerVonMises2Samp(x, y, opts?)` matches `scipy.stats.cramervonmises_2samp`: the rank-based `U` statistic is scaled to `t = U / (nx * ny * N) - (4 nx ny - 1) / (6N)`.
- The p-value is exact by lattice-path dynamic programming for small samples (`auto` picks exact when `max(nx, ny) <= 20`, which `opts.method` can force to `'exact'` or `'asymptotic'`).
- Both samples need at least two observations; `NaN` inputs return `NaN` entries.

## Examples

### Basic Examples

```ts
const r = cramerVonMises2Samp([1, 2, 3, 4], [5, 6, 7, 8]);
[Math.round(r.statistic * 1e12) / 1e12, Math.round(r.pValue * 1e12) / 1e12];
// => [0.6875, 0.028571428571]
```

## See Also

[`cramerVonMises`](cramerVonMises.md) is the one-sample form.
