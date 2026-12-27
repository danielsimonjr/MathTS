# lti

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/models.ts)

**Surfaces:** functions export

**Usage**

```ts
lti(...args: readonly unknown[]): LtiSystem
```

**See Also:** [`dlti`](../d/dlti.md) · [`isLtiModel`](../i-k/isLtiModel.md) · [`ss`](../s-1/ss.md) · [`tf`](../t-z/tf.md) · [`zpk`](../t-z/zpk.md)
<!-- END GENERATED -->

Continuous-time LTI factory, matching `scipy.signal.lti`.

## Details

- `lti(sys)` validates a continuous-time model and returns a clone.
- `lti(num, den)` returns a transfer function, `lti(zeros, poles, gain)` a zero-pole-gain model, and `lti(A, B, C, D)` a state-space model.
- Every result carries `dt = 0`, which means continuous time.
- The arity selects the representation, so the argument count must match one of the four forms.

## Examples

### Basic Examples

```ts
const g = lti([1], [1, 1]);
g.den; // => [1,1]
g.dt; // => 0
```

## See Also

[`dlti`](../d/dlti.md), [`tf`](../t-z/tf.md), [`ss`](../s-1/ss.md), [`zpk`](../t-z/zpk.md).
