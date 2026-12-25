# ZTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-sums/sequence-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-sums/sequence-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
ZTransform(expr: string, n: string, z: string): string
```

**See Also:** [`ExponentialGeneratingFunction`](../e/ExponentialGeneratingFunction.md) · [`FourierSequenceTransform`](../f-1/FourierSequenceTransform.md) · [`GeneratingFunction`](../g-h/GeneratingFunction.md) · [`InverseZTransform`](../i-1/InverseZTransform.md) · [`iztrans`](../i-2/iztrans.md) · [`ztrans`](ztrans.md)
<!-- END GENERATED -->

The one-sided z-transform of a sequence.

## Details

- `ZTransform(f, n, z)` computes `sum for n >= 0 of f(n)*z^(-n)` as an expression in `z`.
- The rules cover sums of polynomials times exponentials, sines and cosines of the index, and step and delta factors.
- Throws NoClosedFormError when no rule applies or the sum diverges.

## Examples

### Basic Examples

```ts
ZTransform('a^n', 'n', 'z'); // => 'z/(z - a)'
ZTransform('n', 'n', 'z'); // => 'z/(z^2 - 2*z + 1)'
```

## See Also

[`InverseZTransform`](../i-1/InverseZTransform.md), [`BilateralZTransform`](../b/BilateralZTransform.md), [`FourierSequenceTransform`](../f-1/FourierSequenceTransform.md).
