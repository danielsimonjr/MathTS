# formula

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-core.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-core.ts)

**Surfaces:** functions export

**Usage**

```ts
formula(fn: SymFunction | SymExpr | string): string
```

**See Also:** [`argnames`](../a-1/argnames.md) · [`findSymType`](findSymType.md) · [`floatDigits`](floatDigits.md) · [`has`](../g-h/has.md) · [`hasSymType`](../g-h/hasSymType.md) · [`isSymType`](../i-2/isSymType.md) · [`mapSymType`](../m/mapSymType.md) · [`sym`](../s-2/sym.md)
<!-- END GENERATED -->

The body of a symbolic function definition.

## Details

- `formula(fn)` returns the body expression of a `SymFunction`, a `'f(x, y) = ...'` definition string, or the expression itself for a `SymExpr` or string.

## Examples

### Basic Examples

```ts
formula('f(x) = x^2 + 1'); // => 'x^2 + 1'
```

## See Also

[`argnames`](../a-1/argnames.md), [`symfun`](../s-3/symfun.md), [`symCat`](../s-2/symCat.md).
