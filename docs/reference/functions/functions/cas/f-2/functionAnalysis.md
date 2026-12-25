# functionAnalysis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/function-properties/extrema.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/function-properties/extrema.ts)

**Surfaces:** functions export

**Usage**

```ts
functionAnalysis(expr: string, variable: string, interval?: readonly [IntervalEnd, IntervalEnd]): FunctionAnalysis
```

**See Also:** [`FunctionMonotonicity`](FunctionMonotonicity.md) · [`FunctionPeriod`](FunctionPeriod.md) · [`globalExtrema`](../g-h/globalExtrema.md) · [`globalMaxima`](../g-h/globalMaxima.md) · [`globalMinima`](../g-h/globalMinima.md) · [`localExtrema`](../j-l/localExtrema.md) · [`localMaxima`](../j-l/localMaxima.md) · [`localMinima`](../j-l/localMinima.md)
<!-- END GENERATED -->

The discontinuities, extrema and monotonicity of a function.

## Details

- `functionAnalysis(expr, x)` returns the analysis record of a real function: `continuous`, `discontinuities`, `localExtrema` and `globalExtrema` (each extremum carries `kind`, `x` and `value` as exact texts with numeric approximations), and the monotonicity.
- Each extremum of a periodic function carries its `period`.

## Examples

### Basic Examples

```ts
functionAnalysis('sin(x)', 'x').localExtrema.length; // => 2
```

## See Also

[`localExtrema`](../j-l/localExtrema.md), [`globalExtrema`](../g-h/globalExtrema.md), [`functionDiscontinuities`](functionDiscontinuities.md).
