# zero

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
zero(sys: LtiModelInput): ComplexPoint[]
```

**See Also:** [`controllabilityMatrix`](../a-c/controllabilityMatrix.md) · [`ctrb`](../a-c/ctrb.md) · [`damp`](../d/damp.md) · [`dcgain`](../d/dcgain.md) · [`h2Norm`](../e-h/h2Norm.md) · [`hinfNorm`](../e-h/hinfNorm.md) · [`ltiNorm`](../l-m/ltiNorm.md) · [`observabilityMatrix`](../n-o/observabilityMatrix.md)
<!-- END GENERATED -->

Zeros, or transmission zeros, of a model.

## Details

- Returns a sorted array of complex zeros, each a record with `re` and `im`.
- A multi-channel model reports its transmission zeros, which are the values where the transfer matrix loses rank.
- A model with no zero returns an empty array.
- The zeros of `(s + 2) / (s^2 + 3s + 2)` reduce to the one value `-2`.

## Examples

### Basic Examples

```ts
zero(tf([1, 2], [1, 3, 2])); // => [{"re":-2,"im":0}]
```

## See Also

[`pole`](../p-r/pole.md), [`isproper`](../i-k/isproper.md), [`zpk`](zpk.md).
