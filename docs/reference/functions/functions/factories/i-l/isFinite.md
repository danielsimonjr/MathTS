# isFinite

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-02.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-02.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
isFinite(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
isFinite(...args: unknown[]): unknown
```

**See Also:** [`divideScalar`](../d-h/divideScalar.md) · [`hasNumericValue`](../d-h/hasNumericValue.md) · [`isZero`](isZero.md) · [`parseNumberWithConfig`](../m-r/parseNumberWithConfig.md)
<!-- END GENERATED -->

Whether a value is a finite number.

## Details

- Element-wise on an array or matrix: every entry is tested and the result keeps the shape with booleans.
- `false` for `Infinity`, `-Infinity` and `NaN`; the boxed numeric types (`Complex`, `BigNumber`, `Fraction`) test through their own finite rules.

## Examples

### Basic Examples

```ts
isFinite(1); // => true
isFinite(Infinity); // => false
```

## See Also

[`isBounded`](isBounded.md) is the range-aware twin, and [`isNaN`](isNaN.md) detects the not-a-number entries of a matrix.
