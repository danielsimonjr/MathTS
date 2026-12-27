# inexactNumberQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/precision.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/precision.ts)

**Surfaces:** functions export

**Usage**

```ts
inexactNumberQ(x: unknown): boolean
```

**See Also:** [`accuracy`](accuracy.md) · [`chop`](chop.md) · [`digits`](digits.md) · [`numeratorDenominator`](numeratorDenominator.md) · [`precision`](precision.md) · [`realExponent`](realExponent.md) · [`realValuedNumberQ`](realValuedNumberQ.md) · [`setAccuracy`](../s/setAccuracy.md)
<!-- END GENERATED -->

Test whether a value is a finite inexact number.

## Details

- `true` for a finite JavaScript `number`, a finite `BigNumber`, and a `Complex` with finite `re` and `im` parts.
- `false` for exact types (`bigint`, `Fraction`), non-finite values (`NaN`, `±Infinity`), and every non-numeric value.
- Never throws.

## Examples

### Basic Examples

```ts
inexactNumberQ(0.1); // => true
inexactNumberQ(1n); // => false
inexactNumberQ(new Complex(1, 2)); // => true
```

### Scope

```ts
inexactNumberQ(NaN); // => false
inexactNumberQ(Infinity); // => false
inexactNumberQ('1.5'); // => false
```

## See Also

[`realValuedNumberQ`](realValuedNumberQ.md), [`precision`](precision.md), and [`isBigNumber`](../../factory-substrate/c-r/isBigNumber.md).
