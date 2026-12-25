# hasNumericValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-02.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-02.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
hasNumericValue(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
hasNumericValue(...args: unknown[]): unknown
```

**See Also:** [`divideScalar`](divideScalar.md) · [`isFinite`](../i-l/isFinite.md) · [`isZero`](../i-l/isZero.md) · [`parseNumberWithConfig`](../m-r/parseNumberWithConfig.md)
<!-- END GENERATED -->

Whether a value can act as a number.

## Details

- `true` for a primitive number, `BigNumber`, `Fraction`, a unit with a value, and a numeric string; `false` for a `Complex`, a plain `string` of text, a boolean, and `null`.
- This is the gate the parser and the typed dispatch use to accept a token as numeric.

## Examples

### Basic Examples

```ts
hasNumericValue(3); // => true
hasNumericValue('4'); // => true
hasNumericValue(complex(1, 0)); // => false
```

## See Also

[`isNumeric`](../i-l/isNumeric.md) accepts the numeric objects and not the numeric strings, and [`divideScalar`](divideScalar.md) is the arithmetic step that consumes the value.
