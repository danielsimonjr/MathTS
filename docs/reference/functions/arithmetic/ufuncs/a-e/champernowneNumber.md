# champernowneNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/constants-and-symbols.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/constants-and-symbols.ts)

**Surfaces:** functions export

**Usage**

```ts
champernowneNumber(base?: number): number
```

**See Also:** [`directedInfinity`](directedInfinity.md)
<!-- END GENERATED -->

Compute the Champernowne constant in a given integer base.

## Details

- `champernowneNumber(base)` concatenates the base-`base` representations of `1, 2, 3, ...` after the radix point.
- The default base is 10; the base must be an integer of at least 2.
- The implementation accumulates digits until the contribution is below float64 precision.

## Examples

### Basic Examples

```ts
champernowneNumber(); // => 0.12345678910111214
```

### Scope

```ts
champernowneNumber(2); // => 0.8622401258680545
```

### Properties and Relations

```ts
champernowneNumber(10) === 0.12345678910111214; // => true
```

## See Also

`eulerGamma`, `glaisher`, and `khinchin`.
