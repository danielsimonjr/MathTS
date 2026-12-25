# to

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/unit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/unit.ts)

**Surfaces:** functions export

**Usage**

```ts
to(args_0: number, args_1: string): UnitInstance
to(...args: unknown[]): unknown
```

**See Also:** [`toBest`](toBest.md)
<!-- END GENERATED -->

Convert a value to a target unit, constructing a `Unit` from a `(value, notation)` pair when given.

## Details

- [`value`](../../../core/types/s-v/value.md) — A `Unit` instance, or a plain value paired with a notation string.
- `target` — Target unit notation; a dimension mismatch throws.
- Arrays and matrices convert element-wise.

## Examples

### Basic Examples

```ts
to(2, 'm').to('cm').toString(); // => '200 cm'
to(2, 'cm').toString(); // => '2 cm'
```

## See Also

[`toBest`](toBest.md) picks the magnitude-closest unit.
