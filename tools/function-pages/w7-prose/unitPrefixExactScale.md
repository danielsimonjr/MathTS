The exact factor of a unit prefix.

## Details

- `unitPrefixExactScale(prefix)` turns a `UnitPrefix` (`{ radix, power }`) into its exact scale — `radix^power` — so `k` (10³) and `Ki` (1024¹) both stay exact.
- An SI prefix carries radix `10` and an IEC binary prefix radix `1024`; the power may be negative (milli) or up to 30 (quetta).
- The result composes with the unit scales: a prefixed unit's exact scale is the row scale times this one.

## Options

- None.

## Examples

### Basic Examples

```ts
exactScaleToNumber(unitPrefixExactScale({ radix: 10, power: 3, scientific: true })); // => 1000
exactScaleToNumber(unitPrefixExactScale({ radix: 10, power: -6, scientific: true })); // => 1e-6
```

## See Also

[`getUnitPrefix`](getUnitPrefix.md) resolves the prefix for a unit, and [`powerExactScale`](powerExactScale.md) is the exact power this reads through.
