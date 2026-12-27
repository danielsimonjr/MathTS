# digits

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/precision.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/precision.ts)

**Surfaces:** functions export

**Usage**

```ts
digits(n?: number): number
```

**See Also:** [`accuracy`](accuracy.md) · [`chop`](chop.md) · [`inexactNumberQ`](inexactNumberQ.md) · [`numeratorDenominator`](numeratorDenominator.md) · [`precision`](precision.md) · [`realExponent`](realExponent.md) · [`realValuedNumberQ`](realValuedNumberQ.md) · [`setAccuracy`](../s/setAccuracy.md)
<!-- END GENERATED -->

Query or update the global arbitrary-precision decimal digit count (MATLAB `digits` parity).

## Details

- `digits()` returns the current `BigNumber` working precision. The default is `64`.
- `digits(n)` sets both `BigNumber.config({ precision: n })` and the core default configuration precision, and returns the **previous** precision so a caller can restore it.
- `n` must be an integer in `[minPrecision, maxPrecision]`; anything else throws `RangeError`, and a non-number throws `TypeError`.
- The change is global and persistent: every later `BigNumber` operation using this configuration uses the new digit count.

## Examples

### Basic Examples

```ts
digits(); // => 64
```

### Scope

```ts
const previous = digits(50);
digits(); // => 50
digits(previous); // => 50
digits() === previous; // => true
```

## See Also

[`setPrecision`](../s/setPrecision.md), [`precision`](precision.md), and `machinePrecision`.
