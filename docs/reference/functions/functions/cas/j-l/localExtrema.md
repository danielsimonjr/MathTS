# localExtrema

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/function-properties/extrema.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/function-properties/extrema.ts)

**Surfaces:** functions export

**Usage**

```ts
localExtrema(expr: string, variable: string, interval?: readonly [IntervalEnd, IntervalEnd]): ExtremumPoint[]
```

**See Also:** [`FunctionMonotonicity`](../f-2/FunctionMonotonicity.md) · [`FunctionPeriod`](../f-2/FunctionPeriod.md) · [`functionAnalysis`](../f-2/functionAnalysis.md) · [`globalExtrema`](../g-h/globalExtrema.md) · [`globalMaxima`](../g-h/globalMaxima.md) · [`globalMinima`](../g-h/globalMinima.md) · [`localMaxima`](localMaxima.md) · [`localMinima`](localMinima.md)
<!-- END GENERATED -->

The local extreme points of a function.

## Details

- `localExtrema(expr, x, options?)` returns the local maxima and minima as records `{ kind, x, value }` with exact texts and numeric approximations; a periodic function carries its `period`.

## Examples

### Basic Examples

```ts
localExtrema('x^3 - 3*x', 'x').length; // => 2
```

## See Also

[`localMaxima`](localMaxima.md), [`localMinima`](localMinima.md), [`globalExtrema`](../g-h/globalExtrema.md).
