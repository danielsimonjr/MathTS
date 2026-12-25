# argnames

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-core.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-core.ts)

**Surfaces:** functions export

**Usage**

```ts
argnames(fn: SymFunction | SymExpr | string): string[]
```

**See Also:** [`findSymType`](../f-2/findSymType.md) · [`floatDigits`](../f-2/floatDigits.md) · [`formula`](../f-2/formula.md) · [`has`](../g-h/has.md) · [`hasSymType`](../g-h/hasSymType.md) · [`isSymType`](../i-2/isSymType.md) · [`mapSymType`](../m/mapSymType.md) · [`sym`](../s-2/sym.md)
<!-- END GENERATED -->

The formal argument names of a symbolic function.

## Details

- `argnames(fn)` returns the ordered argument names of a `SymFunction`, a `'f(x, y) = ...'` definition string, or — for a plain expression — its sorted free variables.

## Examples

### Basic Examples

```ts
argnames('f(x, y) = x^2 + y'); // => ['x', 'y']
argnames('x*a + y*b'); // => ['a', 'b', 'x', 'y']
```

### See Also

`findSymType`, `formula`, `symfun`

### See Also`[findSymType](../f-2/findSymType.md)`, `[formula](../f-2/formula.md)`, `[symfun](../s-3/symfun.md)`
