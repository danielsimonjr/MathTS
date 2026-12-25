`sumSquaredDeviations` that answers `undefined` on a non-number element.

## Details

- `sumSquaredDeviationsChecked(xs)` computes the corrected, shifted two-pass sum of squared deviations when every element is a number and returns `undefined` when any element is not, without a second type pass.
- The bits equal `sumSquaredDeviations(xs)` for number input.
- Fewer than two numbers still give `0`; a length of 2 or more with one non-number element gives `undefined`.

## Options

- None.

## Examples

### Basic Examples

```ts
sumSquaredDeviationsChecked([1, 2, 3]); // => 2
sumSquaredDeviationsChecked([1, 'y', 3]); // => undefined
```

## See Also

[`sumSquaredDeviations`](sumSquaredDeviations.md) is the unchecked default, and [`pairwiseSumChecked`](pairwiseSumChecked.md) applies the same convention to the plain sum.
