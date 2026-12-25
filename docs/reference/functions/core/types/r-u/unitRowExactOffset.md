# unitRowExactOffset

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-table.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-table.ts)

**Surfaces:** package root

**Usage**

```ts
unitRowExactOffset(name: string): ExactScale | undefined
```

**See Also:** [`getUnitPrefix`](../g-l/getUnitPrefix.md) · [`getUnitRow`](../g-l/getUnitRow.md) · [`namedExactScale`](../m-q/namedExactScale.md) · [`readUnitScale`](readUnitScale.md) · [`unitPrefixExactScale`](unitPrefixExactScale.md) · [`unitRowExactScale`](unitRowExactScale.md) · [`unitRowValue`](unitRowValue.md)
<!-- END GENERATED -->

The additive offset of a built-in affine unit, exactly, in its own degrees.

## Details

- The affine reading is `SI = (x + offset) x scale`: the offset is stated in the unit’s own degrees, `45967/100` for `degF` and `5463/20` (273.15) for `degC`.
- A unit without an affine offset returns the zero scale; an unknown name returns `undefined`.
- The exact pair `(offset, exactScaleOf(name))` is what rounding a unit value to digits uses, with no comparison tolerance involved.

## Examples

### Basic Examples

```ts
formatExactScale(unitRowExactOffset('degF')); // => "45967/100"
formatExactScale(unitRowExactOffset('degC')); // => "5463/20"
formatExactScale(unitRowExactOffset('m')); // => "0"
unitRowExactOffset('fortnight'); // => undefined
```
