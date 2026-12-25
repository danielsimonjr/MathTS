# unitRowExactOffset

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-table.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-table.ts)

**Surfaces:** package root

**Usage**

```ts
unitRowExactOffset(name: string): ExactScale | undefined
```

**See Also:** [`getUnitPrefix`](../g-m/getUnitPrefix.md) · [`getUnitRow`](../g-m/getUnitRow.md) · [`namedExactScale`](../n-r/namedExactScale.md) · [`readUnitScale`](../n-r/readUnitScale.md) · [`unitPrefixExactScale`](unitPrefixExactScale.md) · [`unitRowExactScale`](unitRowExactScale.md) · [`unitRowValue`](unitRowValue.md)
<!-- END GENERATED -->

The exact additive offset of a built-in affine unit.

## Details

- `unitRowExactOffset(name)` returns the offset of the built-in unit `name` in its own degrees, exactly — SI = (x + offset) × scale — or `undefined` for an unknown name.
- The offset units are degrees Fahrenheit and Celsius: `degF` carries `459.67` (`109934/200`) and `degC` carries `273.15` (`5463/20`).
- A unit with no offset returns the exact scale 0, so the answer distinguishes unaffine (zero) from unknown (`undefined`).

## Options

- None.

## Examples

### Basic Examples

```ts
formatExactScale(unitRowExactOffset('degC')); // => '5463/20'
formatExactScale(unitRowExactOffset('meter')); // => '0'
```

## See Also

[`unitRowExactScale`](unitRowExactScale.md) reads the multiplicative scale, and [`getUnitRow`](../g-m/getUnitRow.md) exposes the row that holds both.
