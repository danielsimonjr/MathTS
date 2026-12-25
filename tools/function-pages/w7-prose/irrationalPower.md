The power of one named irrational in a scale.

## Details

- `irrationalPower(s, name)` returns the integer exponent of `name` (`pi`, `ln2`) in `s`, and `0` when the name is absent.
- The exponent is nonzero only for a scale that carries the irrational — a product such as `pi/180` carries `pi` with power 1.
- Combined with `formatExactScale`, it reads back what a scale holds without rounding anything.

## Options

- None.

## Examples

### Basic Examples

```ts
irrationalPower(divideExactScales(namedIrrationalScale('pi'), ratioExactScale(180)), 'pi'); // => 1
irrationalPower(ratioExactScale(22, 7), 'pi'); // => 0
```

## See Also

[`namedIrrationalScale`](namedIrrationalScale.md) builds a single-irrational scale, and [`formatExactScale`](formatExactScale.md) prints the whole power map.
