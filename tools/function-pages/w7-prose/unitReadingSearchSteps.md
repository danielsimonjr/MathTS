How many steps the unit reading search has done.

## Details

- `unitReadingSearchSteps()` returns the count of substring tests and factor visits the reading search of `Unit.readings` and `Unit.parse` has performed since module load.
- The count only goes up; it is a diagnostic surface for the combinatorial unit-factor search, whose guard skips tokens longer than 64 characters.
- A caller that parses a unit between two calls measures the search cost of that parse.

## Options

- None.

## Examples

### Basic Examples

```ts
const before = unitReadingSearchSteps();
getUnitRow('inch');
unitReadingSearchSteps() >= before; // => true
```

## See Also

[`getUnitRow`](getUnitRow.md) reads the built-in table the search consumes, and `MAX_UNIT_STRING_LENGTH` bounds the unit text `Unit.parse` accepts.
