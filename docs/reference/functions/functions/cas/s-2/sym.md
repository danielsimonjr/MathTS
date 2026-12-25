# sym

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-core.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-core.ts)

**Surfaces:** functions export

**Usage**

```ts
sym(input: string, dims: readonly [number, number]): SymbolicMatrix
sym(input: readonly (readonly (string | number | SymValue)[])[] | SymbolicMatrix): SymbolicMatrix
sym(input: SymInput, flagOrRange?: SymFlag | Partial<AssumptionBounds>): SymExpr
sym(input: SymInput | readonly (readonly (string | number | SymValue)[])[] | SymbolicMatrix, flagOrDims?: SymFlag | readonly [number, number] | Partial<AssumptionBounds>): SymExpr | SymbolicMatrix
```

**See Also:** [`argnames`](../a-1/argnames.md) · [`findSymType`](../f-2/findSymType.md) · [`floatDigits`](../f-2/floatDigits.md) · [`formula`](../f-2/formula.md) · [`has`](../g-h/has.md) · [`hasSymType`](../g-h/hasSymType.md) · [`isSymType`](../i-2/isSymType.md) · [`mapSymType`](../m/mapSymType.md)
<!-- END GENERATED -->

A symbolic value, function or matrix.

## Details

- `sym(input, flagOrDims?)` builds a `SymExpr` from a variable or expression string, a number, Fraction, BigNumber, or a 2D array (which builds a `SymbolicMatrix` with `rows`, `cols` and `entries`).
- `flagOrDims` carries an assumption, a number-format flag (`'r' | 'd' | 'f'`), dimensions `[m, n]`, or a `RealRange`.

## Examples

### Basic Examples

```ts
sym([
  [1, 'x'],
  ['y', 2],
]).cols; // => 2
sym('x').expr; // => 'x'
```

## See Also

[`syms`](../s-4/syms.md), [`symMatrix`](symMatrix.md), [`vpa`](../t-z/vpa.md).
