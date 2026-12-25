# dlti

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/models.ts)

**Surfaces:** functions export

**Usage**

```ts
dlti(...args: readonly unknown[]): DltiSystem
```

**See Also:** [`isLtiModel`](../i-k/isLtiModel.md) · [`lti`](../l-m/lti.md) · [`ss`](../s-1/ss.md) · [`tf`](../t-z/tf.md) · [`zpk`](../t-z/zpk.md)
<!-- END GENERATED -->

Discrete-time LTI factory, matching `scipy.signal.dlti`.

## Details

- `dlti(sys, dt?)` validates a discrete-time model, or attaches a positive `dt` to a record.
- `dlti(num, den, dt?)`, `dlti(zeros, poles, gain, dt?)` and `dlti(A, B, C, D, dt?)` build the matching model.
- `dt` defaults to `1` when omitted, as in SciPy.
- A call with no argument, or with more than five, throws `TypeError`.

## Examples

### Basic Examples

```ts
dlti([1], [1, -0.5]).dt; // => 1
```

## See Also

[`lti`](../l-m/lti.md), [`tf`](../t-z/tf.md), [`ss`](../s-1/ss.md).
