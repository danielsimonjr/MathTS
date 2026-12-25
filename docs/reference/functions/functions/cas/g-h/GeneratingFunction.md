# GeneratingFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-sums/sequence-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-sums/sequence-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
GeneratingFunction(expr: string, n: string, x: string): string
```

**See Also:** [`ExponentialGeneratingFunction`](../e/ExponentialGeneratingFunction.md) · [`FourierSequenceTransform`](../f-1/FourierSequenceTransform.md) · [`InverseZTransform`](../i-1/InverseZTransform.md) · [`ZTransform`](../t-z/ZTransform.md) · [`iztrans`](../i-2/iztrans.md) · [`ztrans`](../t-z/ztrans.md)
<!-- END GENERATED -->

The ordinary generating function of a sequence.

## Details

- `GeneratingFunction(expr, n, x)` returns `sum for n >= 0 of f(n)*x^n` as text.
- Throws NoClosedFormError when no rule applies or a term is singular.

## Examples

### Basic Examples

```ts
GeneratingFunction('n', 'n', 'x'); // => 'x/(x - 1)^2'
GeneratingFunction('1/(1 + n)', 'n', 'x'); // => '-log(1 - x)/x'
```

## See Also

[`ExponentialGeneratingFunction`](../e/ExponentialGeneratingFunction.md), [`FindGeneratingFunction`](../f-1/FindGeneratingFunction.md), [`symbolicSum`](../s-3/symbolicSum.md).
