# FunctionPeriod

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/function-properties/extrema.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/function-properties/extrema.ts)

**Surfaces:** functions export

**Usage**

```ts
FunctionPeriod(expr: string, variable: string): string
```

**See Also:** [`FunctionMonotonicity`](FunctionMonotonicity.md) · [`functionAnalysis`](functionAnalysis.md) · [`globalExtrema`](../g-h/globalExtrema.md) · [`globalMaxima`](../g-h/globalMaxima.md) · [`globalMinima`](../g-h/globalMinima.md) · [`localExtrema`](../j-l/localExtrema.md) · [`localMaxima`](../j-l/localMaxima.md) · [`localMinima`](../j-l/localMinima.md)
<!-- END GENERATED -->

The period of a real function.

## Details

- `FunctionPeriod(expr, x)` returns the least positive period as an exact value; `0` for a constant and `null` for no period. The function may hold parameters; symbols count as positive.
- The search covers sums of exponentials with commensurable frequencies, and sines and cosines with parameters.

## Examples

### Basic Examples

```ts
FunctionPeriod('sin(2*x)', 'x'); // => 'pi'
```

## See Also

[`FunctionMonotonicity`](FunctionMonotonicity.md), [`FunctionRange`](FunctionRange.md), [`FunctionDomain`](FunctionDomain.md).
