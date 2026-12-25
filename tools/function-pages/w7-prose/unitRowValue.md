The double a built-in unit's scale rounds to.

## Details

- `unitRowValue(name)` returns `exactScaleToNumber` of the row's exact scale, or `undefined` for an unknown name.
- The rounding happens once, from the exact rational, so a row's double cannot drift from its defining expression.
- `unitRowValue('inch')` is `0.0254`; a row scale that carries an irrational factor (the parsec) still rounds to one double.

## Options

- None.

## Examples

### Basic Examples

```ts
unitRowValue('inch'); // => 0.0254
unitRowValue('nope') === undefined; // => true
```

## See Also

[`unitRowExactScale`](unitRowExactScale.md) keeps the value exact, and [`getUnitRow`](getUnitRow.md) exposes the row the value comes from.
