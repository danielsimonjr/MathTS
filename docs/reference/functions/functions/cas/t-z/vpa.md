# vpa

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-core.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-core.ts)

**Surfaces:** functions export

**Usage**

```ts
vpa(expr: SymbolicMatrix | readonly (readonly SymInput[])[], digits?: number): string[][]
vpa(expr: SymInput, digits?: number): string
vpa(expr: SymInput | SymbolicMatrix | readonly (readonly SymInput[])[], digits = 32): string | string[][]
```

**See Also:** [`argnames`](../a-1/argnames.md) · [`findSymType`](../f-2/findSymType.md) · [`floatDigits`](../f-2/floatDigits.md) · [`formula`](../f-2/formula.md) · [`has`](../g-h/has.md) · [`hasSymType`](../g-h/hasSymType.md) · [`isSymType`](../i-2/isSymType.md) · [`mapSymType`](../m/mapSymType.md)
<!-- END GENERATED -->

Arbitrary-precision decimal text.

## Details

- `vpa(expr, digits?)` evaluates the expression to `digits` significant digits (default 32, at least 1) and returns the decimal string; a matrix input gives a matrix of texts.

## Examples

### Basic Examples

```ts
vpa('sqrt(2)', 10); // => '1.414213562'
vpa(Math.PI, 6); // => '3.14159'
```

### See Also

`[floatDigits](../f-2/floatDigits.md)`, `[worksheet](worksheet.md)`, `[sympref](../s-4/sympref.md)`
