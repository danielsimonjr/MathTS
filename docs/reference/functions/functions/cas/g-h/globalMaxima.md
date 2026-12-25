# globalMaxima

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/function-properties/extrema.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/function-properties/extrema.ts)

**Surfaces:** functions export

**Usage**

```ts
globalMaxima(expr: string, variable: string, interval?: readonly [IntervalEnd, IntervalEnd]): ExtremumPoint[]
```

**See Also:** [`FunctionMonotonicity`](../f-2/FunctionMonotonicity.md) · [`FunctionPeriod`](../f-2/FunctionPeriod.md) · [`functionAnalysis`](../f-2/functionAnalysis.md) · [`globalExtrema`](globalExtrema.md) · [`globalMinima`](globalMinima.md) · [`localExtrema`](../j-l/localExtrema.md) · [`localMaxima`](../j-l/localMaxima.md) · [`localMinima`](../j-l/localMinima.md)
<!-- END GENERATED -->

The global maxima of a function.

## Details

- `globalMaxima(expr, x, options?)` returns the global maximum points as records `{ kind, x, value }` in the form of `globalExtrema`.

## Examples

### Basic Examples

```ts
globalMaxima('sin(x)', 'x').length; // => 1
```

## See Also

[`globalExtrema`](globalExtrema.md), [`globalMinima`](globalMinima.md), [`localMaxima`](../j-l/localMaxima.md).
