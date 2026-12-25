# iztrans

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-sums/sequence-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-sums/sequence-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
iztrans(expr: string, z = 'z', n = 'n'): string
```

**See Also:** [`ExponentialGeneratingFunction`](../e/ExponentialGeneratingFunction.md) · [`FourierSequenceTransform`](../f-1/FourierSequenceTransform.md) · [`GeneratingFunction`](../g-h/GeneratingFunction.md) · [`InverseZTransform`](../i-1/InverseZTransform.md) · [`ZTransform`](../t-z/ZTransform.md) · [`ztrans`](../t-z/ztrans.md)
<!-- END GENERATED -->

The inverse z-transform (MATLAB name).

## Details

- `iztrans(F, z?, n?)` expands the rational function of `z` back into the sequence; it pairs with `ztrans`.

## Examples

### Basic Examples

```ts
iztrans('z/(z - 1/2)', 'z', 'n'); // => '1/2^n'
```

### See Also

`[ztrans](../t-z/ztrans.md)`, `[InverseZTransform](../i-1/InverseZTransform.md)`, `[BilateralZTransform](../b/BilateralZTransform.md)`
