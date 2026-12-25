The exact value of a named scale.

## Details

- `namedExactScale(name)` reads one name of the `NAMED_SCALES` registry — the defining values the unit-table rows share (`inch`, `foot`, `lbf`, `astronomical_unit`, …) — as an exact rational.
- The result is parsed once through `readScaleExpression` and memoized; an unknown name returns `undefined`.
- A name may itself cite other names (`foot` says `12*inch`), and the parse resolves them recursively with no hand-rounded decimal anywhere.

## Options

- None.

## Examples

### Basic Examples

```ts
formatExactScale(namedExactScale('inch')); // => '127/5000'
formatExactScale(namedExactScale('foot')); // => '381/1250'
```

### Properties & Relations

```ts
namedExactScale('nope') === undefined; // => true
```

## See Also

[`readUnitScale`](readUnitScale.md) parses a full expression over the same registry, and [`getUnitRow`](getUnitRow.md) names the registry each unit-table row cites.
