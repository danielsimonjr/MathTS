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

[`unitRowExactScale`](unitRowExactScale.md) reads the multiplicative scale, and [`getUnitRow`](getUnitRow.md) exposes the row that holds both.
