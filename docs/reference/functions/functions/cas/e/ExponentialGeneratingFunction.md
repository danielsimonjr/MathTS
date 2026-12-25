# ExponentialGeneratingFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-sums/sequence-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-sums/sequence-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
ExponentialGeneratingFunction(expr: string, n: string, x: string): string
```

**See Also:** [`FourierSequenceTransform`](../f-1/FourierSequenceTransform.md) · [`GeneratingFunction`](../g-h/GeneratingFunction.md) · [`InverseZTransform`](../i-1/InverseZTransform.md) · [`ZTransform`](../t-z/ZTransform.md) · [`iztrans`](../i-2/iztrans.md) · [`ztrans`](../t-z/ztrans.md)
<!-- END GENERATED -->

The exponential generating function of a sequence.

## Details

- `ExponentialGeneratingFunction(expr, n, x)` returns the exponential generating function `sum for n >= 0 of f(n)*x^n/n!` as text.
- Throws NoClosedFormError when no rule applies or a term is singular.

## Examples

### Basic Examples

```ts
ExponentialGeneratingFunction('1', 'n', 'x'); // => 'exp(x)'
ExponentialGeneratingFunction('factorial(n)', 'n', 'x'); // => '1/(1 - x)'
```

## See Also

[`GeneratingFunction`](../g-h/GeneratingFunction.md), [`FindGeneratingFunction`](../f-1/FindGeneratingFunction.md), [`symbolicSum`](../s-3/symbolicSum.md).
