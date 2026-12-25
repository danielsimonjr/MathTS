# string

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/conversions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
string(x: DenseMatrix | SparseMatrix | BridgeMatrix): BridgeMatrix
string(x: readonly (readonly (readonly unknown[])[])[]): string[][][]
string(x: readonly (readonly unknown[])[]): string[][]
string<T extends readonly unknown[]>(x: T): StringResult<T>
string(x?: unknown): string
string(x?: unknown): unknown
```

**See Also:** [`bigint`](../a-c/bigint.md) · [`bignumber`](../a-c/bignumber.md) · [`boolean`](../a-c/boolean.md) · [`complex`](../a-c/complex.md) · [`fraction`](../d-h/fraction.md) · [`matrix`](../m-r/matrix.md) · [`number`](../m-r/number.md) · [`sparse`](sparse.md)
<!-- END GENERATED -->

Convert a value to its text form.

## Details

- `string(x)`: a number prints with the standard formatting, `'null' | boolean | string` pass through `String`, an array or matrix converts entry-wise, and a `BigNumber` picks exponential text only when its magnitude needs it.
- A `Unit` prints as its value and unit (`string(unit(2, 'm'))` is `'2 m'`), a `Complex` as its `a + bi` form.

## Examples

### Basic Examples

```ts
string(4.5); // => "4.5"
string(unit(2, 'm')); // => "2 m"
```

## See Also

[`number`](../m-r/number.md) is the inverse conversion for numeric text, and [`parse`](../../../expression/scalar-tree/index.md) reads text back into an expression tree.
