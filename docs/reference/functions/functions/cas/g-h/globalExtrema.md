# globalExtrema

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/function-properties/extrema.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/function-properties/extrema.ts)

**Surfaces:** functions export

**Usage**

```ts
globalExtrema(expr: string, variable: string, interval?: readonly [IntervalEnd, IntervalEnd]): ExtremumPoint[]
```

**See Also:** [`FunctionMonotonicity`](../f-2/FunctionMonotonicity.md) · [`FunctionPeriod`](../f-2/FunctionPeriod.md) · [`functionAnalysis`](../f-2/functionAnalysis.md) · [`globalMaxima`](globalMaxima.md) · [`globalMinima`](globalMinima.md) · [`localExtrema`](../j-l/localExtrema.md) · [`localMaxima`](../j-l/localMaxima.md) · [`localMinima`](../j-l/localMinima.md)
<!-- END GENERATED -->

The global extreme points of a function.

## Details

- `globalExtrema(expr, x, options?)` lists every global maximum and minimum as records `{ kind, x, value }` with exact texts and numeric `xApprox`/`valueApprox`; a periodic function carries its `period`, and the domain follows the options of `FunctionMonotonicity`.

## Examples

### Basic Examples

```ts
globalExtrema('sin(x)', 'x').length; // => 2
globalMaxima('sin(x)', 'x')[0].value; // => '1'
```

## See Also

[`globalMaxima`](globalMaxima.md), [`globalMinima`](globalMinima.md), [`localExtrema`](../j-l/localExtrema.md).
