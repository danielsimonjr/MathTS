# localMaxima

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/function-properties/extrema.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/function-properties/extrema.ts)

**Surfaces:** functions export

**Usage**

```ts
localMaxima(expr: string, variable: string, interval?: readonly [IntervalEnd, IntervalEnd]): ExtremumPoint[]
```

**See Also:** [`FunctionMonotonicity`](../f-2/FunctionMonotonicity.md) · [`FunctionPeriod`](../f-2/FunctionPeriod.md) · [`functionAnalysis`](../f-2/functionAnalysis.md) · [`globalExtrema`](../g-h/globalExtrema.md) · [`globalMaxima`](../g-h/globalMaxima.md) · [`globalMinima`](../g-h/globalMinima.md) · [`localExtrema`](localExtrema.md) · [`localMinima`](localMinima.md)
<!-- END GENERATED -->

The local maxima of a function.

## Details

- `localMaxima(expr, x, options?)` returns the local maximum points as records `{ kind, x, value }` in the form of `localExtrema`.

## Examples

### Basic Examples

```ts
localMaxima('sin(x)', 'x').length; // => 1
```

## See Also

[`localExtrema`](localExtrema.md), [`localMinima`](localMinima.md), [`globalMaxima`](../g-h/globalMaxima.md).
