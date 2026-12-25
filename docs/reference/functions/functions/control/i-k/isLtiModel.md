# isLtiModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/models.ts)

**Surfaces:** functions export

**Usage**

```ts
isLtiModel(value: unknown): value is LtiModel
```

**See Also:** [`dlti`](../d/dlti.md) · [`lti`](../l-m/lti.md) · [`ss`](../s-1/ss.md) · [`tf`](../t-z/tf.md) · [`zpk`](../t-z/zpk.md)
<!-- END GENERATED -->

Test whether a value is a transfer-function, state-space or zero-pole-gain model.

## Details

- Reports `true` only for an instance of one of the three model classes.
- A plain record, a matrix and a number all report `false`.
- [`tf`](../t-z/tf.md), [`ss`](../s-1/ss.md) and [`zpk`](../t-z/zpk.md) build the models.

## Examples

### Basic Examples

```ts
isLtiModel(tf([1], [1, 1])); // => true
isLtiModel(5); // => false
```

## See Also

[`lti`](../l-m/lti.md), [`dlti`](../d/dlti.md), [`tf`](../t-z/tf.md).
