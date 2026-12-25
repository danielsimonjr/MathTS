# floatDigits

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-core.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-core.ts)

**Surfaces:** functions export

**Usage**

```ts
floatDigits(expr: SymInput, digits = 20): string
```

**See Also:** [`argnames`](../a-1/argnames.md) · [`findSymType`](findSymType.md) · [`formula`](formula.md) · [`has`](../g-h/has.md) · [`hasSymType`](../g-h/hasSymType.md) · [`isSymType`](../i-2/isSymType.md) · [`mapSymType`](../m/mapSymType.md) · [`sym`](../s-2/sym.md)
<!-- END GENERATED -->

Constants at a fixed number of significant digits.

## Details

- `floatDigits(expr, digits?)` evaluates the constant subexpressions of the expression to `digits` significant digits (default 20); a number input gives a number, an expression string gives a number (for a constant) or text.
- It is the low-precision counterpart of `vpa`.

## Examples

### Basic Examples

```ts
floatDigits('sqrt(2)', 5); // => '1.4142'
```

## See Also

[`vpa`](../t-z/vpa.md), [`sympref`](../s-4/sympref.md), [`sym`](../s-2/sym.md).
