# isproper

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
isproper(sys: LtiModelInput | DescriptorStateSpaceModel): boolean
```

**See Also:** [`db2mag`](../d/db2mag.md) · [`filt`](../e-h/filt.md) · [`gensig`](../e-h/gensig.md) · [`isStableSystem`](isStableSystem.md) · [`mag2db`](../l-m/mag2db.md) · [`ssdata`](../s-1/ssdata.md) · [`tfdata`](../t-z/tfdata.md) · [`zpkdata`](../t-z/zpkdata.md)
<!-- END GENERATED -->

Test whether a transfer function is proper.

## Details

- A proper transfer function has no channel with more zeros than poles.
- A descriptor model is checked through its infinite dynamics.
- An improper transfer function, such as `s`, reports `false`.
- [`ss`](../s-1/ss.md) cannot realize an improper transfer function.

## Examples

### Basic Examples

```ts
isproper(tf([1, 0], [1])); // => false
isproper(tf([1], [1, 1])); // => true
```

## See Also

[`isStableSystem`](isStableSystem.md), [`tf`](../t-z/tf.md), [`zero`](../t-z/zero.md).
