# isStableSystem

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
isStableSystem(sys: LtiModelInput | DescriptorStateSpaceModel): boolean
```

**See Also:** [`db2mag`](../d/db2mag.md) · [`filt`](../e-h/filt.md) · [`gensig`](../e-h/gensig.md) · [`isproper`](isproper.md) · [`mag2db`](../l-m/mag2db.md) · [`ssdata`](../s-1/ssdata.md) · [`tfdata`](../t-z/tfdata.md) · [`zpkdata`](../t-z/zpkdata.md)
<!-- END GENERATED -->

Test whether every pole of a model is strictly stable.

## Details

- A continuous-time pole must satisfy `Re(s) < 0` and a discrete-time pole must satisfy `|z| < 1`.
- A pole on the imaginary axis or on the unit circle is not strictly stable, so the model reports `false`.
- The name differs from MATLAB because `isstable(b, a)` already tests a digital filter.
- A descriptor model is read through its finite poles.

## Examples

### Basic Examples

```ts
isStableSystem(tf([1], [1, 1])); // => true
isStableSystem(tf([1], [1, -1])); // => false
```

## See Also

[`isproper`](isproper.md), [`pole`](../p-r/pole.md), [`stabilityMargins`](../s-1/stabilityMargins.md).
