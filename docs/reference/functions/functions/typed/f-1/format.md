# format

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/string.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/string.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
format(...args: unknown[]): string
```

**See Also:** [`bin`](../b-1/bin.md) · [`hex`](../h-3/hex.md) · [`oct`](../o/oct.md) · [`print`](../p-3/print.md)
<!-- END GENERATED -->

Format any value into a string, with number, `Complex`, and `Fraction` display options.

## Details

- [`value`](../../../core/types/t-v/value.md) — Any value.
- `precisionOrOptions` — A positional number is shorthand for `{ precision: n }`; the options object carries `{ notation, precision, lowerExp, upperExp, fraction, truncate }` plus `Complex` (`complex: 'polar'`) and `imaginaryUnit` settings.

## Examples

### Basic Examples

```ts
format(3.14159, 3); // => '3.14'
format(0.0001, { precision: 2 }); // => '1e-4'
format(12400, { notation: 'engineering' }); // => '12.4e+3'
```

## See Also

[[`print`](../p-3/print.md)](../p-3/print.md) interpolates templates instead of formatting one value.
