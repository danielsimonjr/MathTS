# rats

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/rationals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/rationals.ts)

**Surfaces:** functions export

**Usage**

```ts
rats(x: number | readonly number[] | readonly (readonly number[])[], strlen = 13): string
```

**See Also:** [`fromContinuedFraction`](../f-h/fromContinuedFraction.md) · [`rat`](rat.md) · [`rationalApproximation`](rationalApproximation.md)
<!-- END GENERATED -->

Format numbers, vectors, or matrices as fixed-width rational strings.

## Details

- `rats(x, strlen)` approximates each entry with `rat` and pads it to the requested width; the default width is 13.
- An integer is shown without a denominator, infinities as `±1/0`, and `NaN` as `0/0`; an entry that cannot fit becomes `*`.
- A 2-D array is formatted with one row per line; `strlen` must be an integer at least 3.

## Examples

### Basic Examples

```ts
rats(Math.PI).trim(); // => "355/113"
rats(0.5, 6); // => "   1/2"
```

### Scope

```ts
rats([1 / 3, 2 / 5], 6); // => "   1/3   2/5"
rats(Infinity, 5).trim(); // => "1/0"
```

## See Also

[`rat`](rat.md) for the underlying approximation and [`rationalApproximation`](rationalApproximation.md) for exact rational values.
