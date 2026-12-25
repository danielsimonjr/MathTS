# FunctionMonotonicity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/function-properties/extrema.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/function-properties/extrema.ts)

**Surfaces:** functions export

**Usage**

```ts
FunctionMonotonicity(expr: string, variable: string, options: MonotonicityOptions = {}): MonotonicityResult
```

**See Also:** [`FunctionPeriod`](FunctionPeriod.md) · [`functionAnalysis`](functionAnalysis.md) · [`globalExtrema`](../g-h/globalExtrema.md) · [`globalMaxima`](../g-h/globalMaxima.md) · [`globalMinima`](../g-h/globalMinima.md) · [`localExtrema`](../j-l/localExtrema.md) · [`localMaxima`](../j-l/localMaxima.md) · [`localMinima`](../j-l/localMinima.md)
<!-- END GENERATED -->

The monotonicity of a real function.

## Details

- `FunctionMonotonicity(expr, x, options?)` gives `1` for a nondecreasing function, `-1` for a nonincreasing one, `0` for a constant and `null` when it is none of them on the whole domain. A pole inside the domain gives `null` when the function jumps back, as `1/x` does.
- `options.domain` selects an interval (default: the positive period of the slope for a periodic function, else the reals); `options.strict` asks for strict monotonicity and gives `null` for a step function such as `floor`.
- Throws a RangeError when the function is not real on the whole domain.

## Examples

### Basic Examples

```ts
FunctionMonotonicity('x^3 + x', 'x'); // => 1
FunctionMonotonicity('x^2', 'x', { domain: [-3, 0] }); // => -1
```

### Possible Issues

```ts
FunctionMonotonicity('floor(x)', 'x', { domain: [0, 4], strict: true }); // => null
```

## See Also

[`FunctionRange`](FunctionRange.md), [`globalExtrema`](../g-h/globalExtrema.md), [`isContinuous`](../i-2/isContinuous.md).
