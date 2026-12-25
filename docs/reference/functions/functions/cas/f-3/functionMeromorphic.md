# functionMeromorphic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/function-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/function-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
functionMeromorphic(expr: string, variable?: string): boolean
```

**See Also:** [`functionAnalytic`](../f-2/functionAnalytic.md) · [`functionBijective`](../f-2/functionBijective.md) · [`functionContinuous`](../f-2/functionContinuous.md) · [`functionConvexity`](../f-2/functionConvexity.md) · [`functionDiscontinuities`](../f-2/functionDiscontinuities.md) · [`functionSurjective`](functionSurjective.md)
<!-- END GENERATED -->

Whether a function is meromorphic.

## Details

- `functionMeromorphic(expr, x)` is true when the function of the complex variable is holomorphic except at poles.

## Examples

### Basic Examples

```ts
functionMeromorphic('1/(z^2 + 1)', 'z'); // => true
```

## See Also

[`functionPoles`](functionPoles.md), [`contourIntegrate`](../c-2/contourIntegrate.md), [`ResidueSum`](../r/ResidueSum.md).
