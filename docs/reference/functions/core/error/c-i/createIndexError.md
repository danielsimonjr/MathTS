# createIndexError

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/error/IndexError.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/error/IndexError.ts)

**Surfaces:** package root

**Usage**

```ts
createIndexError(index: number, min?: number, max?: number): IndexError
```

<!-- END GENERATED -->

Create an `IndexError` without the `new` operator.

## Details

- `createIndexError(index, min, max)` returns a fresh `IndexError` whose `index`, `min` and `max` properties carry the arguments.
- With two arguments, `createIndexError(index, max)` assumes `min = 0` and reports `Index out of range (index > max - 1)`.
- The thrown class is the single canonical `IndexError` of the monorepo: an error created here is `instanceof IndexError` in every package, and its `code` is `INDEX_OUT_OF_RANGE`.
- The instance carries the `isMathError` brand, so `isMathError(e)` accepts it like every other error of the framework.
- Call sites across `concat`, `subset`, `cumsum` and `mapSlices` throw this same class.

## Options

- None.

## Examples

### Basic Examples

```ts
const e = createIndexError(5, 0, 3);
e.message; // => 'Index out of range (5 > 2)'
e.index; // => 5
```

### The Two-Argument Form

```ts
const e = createIndexError(5, 3);
e.message; // => 'Index out of range (5 > 2)'
e.max; // => 3
```

### Properties & Relations

```ts
const e = createIndexError(2, 0, 3);
e.code; // => 'INDEX_OUT_OF_RANGE'
e.isMathError; // => true
e instanceof RangeError; // => true
```

## See Also

[`formatErrorMessage`](formatErrorMessage.md) builds the same message text, and [`isMathError`](isMathError.md) tests the resulting error.
