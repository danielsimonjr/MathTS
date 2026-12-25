# localMinima

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/function-properties/extrema.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/function-properties/extrema.ts)

**Surfaces:** functions export

**Usage**

```ts
localMinima(expr: string, variable: string, interval?: readonly [IntervalEnd, IntervalEnd]): ExtremumPoint[]
```

**See Also:** [`FunctionMonotonicity`](../f-2/FunctionMonotonicity.md) · [`FunctionPeriod`](../f-2/FunctionPeriod.md) · [`functionAnalysis`](../f-2/functionAnalysis.md) · [`globalExtrema`](../g-h/globalExtrema.md) · [`globalMaxima`](../g-h/globalMaxima.md) · [`globalMinima`](../g-h/globalMinima.md) · [`localExtrema`](localExtrema.md) · [`localMaxima`](localMaxima.md)
<!-- END GENERATED -->

The local minima of a function.

## Details

- `localMinima(expr, x, options?)` returns the local minimum points as records `{ kind, x, value }` in the form of `localExtrema`.

## Examples

### Basic Examples

```ts
localMinima('x^2', 'x').length; // => 1
```

## See Also

[`localExtrema`](localExtrema.md), [`localMaxima`](localMaxima.md), [`globalMinima`](../g-h/globalMinima.md).
