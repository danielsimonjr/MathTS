# complex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
complex(re?: number | string | bigint | boolean | null | ScalarValue, im?: number): CoreComplex
complex(value: readonly unknown[]): unknown[]
complex(value: DenseMatrix | SparseMatrix | BridgeMatrix): BridgeMatrix
complex(value: unknown): CoreComplex | unknown[] | BridgeMatrix
```

**See Also:** [`bigint`](bigint.md) · [`bignumber`](bignumber.md) · [`boolean`](boolean.md) · [`fraction`](../d-h/fraction.md) · [`matrix`](../m-r/matrix.md) · [`number`](../m-r/number.md) · [`sparse`](../s-t/sparse.md) · [`string`](../s-t/string.md)

<!-- END GENERATED -->

Build a complex number from real and imaginary parts, text or another value.

## Details

- `complex()` is `0 + 0i`, and `complex(re, im)` builds directly from two numbers.
- A string parses as a complex number (`'2+3i'`), and so does a string real part: `complex('2+3i')` equals `complex(2, 3)`.
- An object with `re` and `im` builds from Cartesian coordinates; an object with `r` and `phi` (or `abs` and `arg`) builds from polar form, with the angle in radians. Anything else throws.
- An array or a matrix converts element by element, so `complex([1, 2])` returns the array of complexes `1 + 0i` and `2 + 0i`.

## Examples

### Basic Examples

```ts
complex().toString(); // => "0"
complex(2, 3).toString(); // => "2 + 3i"
complex('2+3i').toString(); // => "2 + 3i"
complex({ re: 1, im: 2 }).toString(); // => "1 + 2i"
complex({ r: 1, phi: Math.PI / 2 }).toString(); // => "6.123233995736766e-17 + i"
```

## See Also

[`bignumber`](bignumber.md), [`fraction`](../d-h/fraction.md) and [`number`](../m-r/number.md) are the other conversions of this folder.
