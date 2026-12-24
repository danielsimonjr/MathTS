# inferScalarDimension

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-dimension.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-dimension.ts)

**Surfaces:** functions export

**Usage**

```ts
inferScalarDimension(node: ScalarNode, dims: Readonly<Record<string, RationalDimension>>): DimensionInference
```

**See Also:** [`solveParameterDimensions`](../p-s/solveParameterDimensions.md) · [`unitToRationalDimension`](../t-z/unitToRationalDimension.md)
<!-- END GENERATED -->

Infers the SI dimension of a scalar tree from the dimensions of its symbols.

## Details

- Walks the tree with exact `Fraction` exponents on the seven base dimensions; `dims` maps each symbol name to a `RationalDimension` (as [`unitToRationalDimension`](../t-z/../t-z/unitToRationalDimension.md) builds).
- Returns `{ ok: true, dimension }` on success, or `{ ok: false, violation, path }` with one of `'add-mismatch'`, `'transcendental-arg-not-dimensionless'`, `'non-literal-exponent-on-dimensional-base'`, `'unknown-symbol'`.
- Adding quantities of different dimensions is a mismatch; the argument of a transcendental call and a non-literal exponent must be dimensionless.

## Examples

### Basic Examples

```ts
const dims = { x: unitToRationalDimension('m'), y: unitToRationalDimension('m') };
inferScalarDimension(scalar.op('+', [scalar.symbol('x'), scalar.symbol('y')]), dims).ok; // => true
```

### Possible Issues

```ts
const dims = { x: unitToRationalDimension('m'), y: unitToRationalDimension('s') };
const d = inferScalarDimension(scalar.op('+', [scalar.symbol('x'), scalar.symbol('y')]), dims);
d.ok; // => false
d.violation; // => 'add-mismatch'
```

## See Also

[`solveParameterDimensions`](../p-s/solveParameterDimensions.md) solves unknown parameter dimensions, and [`unitToRationalDimension`](../t-z/../t-z/unitToRationalDimension.md) converts a unit name to the vector form.
