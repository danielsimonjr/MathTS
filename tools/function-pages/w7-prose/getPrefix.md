Look up one SI prefix multiplier.

## Details

- `getPrefix(name)` returns the multiplier of the short prefix `name` as a number — `k` is 1000, `µ` (also spelled `u`) is 1e-6, `Q` is 1e30.
- The table covers the full SI range q through Q plus the ASCII and Unicode micro spellings.
- An unknown name returns `undefined`, which a caller reads as not-a-prefix.

## Options

- None.

## Examples

### Basic Examples

```ts
getPrefix('k'); // => 1000
getPrefix('µ'); // => 1e-6
getPrefix('zz') === undefined; // => true
```

## See Also

[`getUnitPrefix`](getUnitPrefix.md) asks which prefixes a given unit takes, and `toBest`-style selection uses the [`getUnitRow`](getUnitRow.md) table.
