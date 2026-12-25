# sos2ss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
sos2ss(sosInput: NativeMatrixInput<readonly (readonly number[])[]>, g = 1): StateSpace
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](../i-3/impz.md) · [`impzlength`](../i-3/impzlength.md) · [`isallpass`](../i-3/isallpass.md) · [`isfir`](../i-3/isfir.md)
<!-- END GENERATED -->

Second-order sections to a state-space realization.

## Details

- `sos2ss(sos, g?)` converts the section cascade to `{ A, B, C, D }` by a series of controllable-canonical biquads, matching MATLAB `sos2ss`.

## Examples

### Basic Examples

```ts
sos2ss([[1, 1, 0, 1, -0.5, 0]]).A.length; // => 1
```

## See Also

[`ss2sos`](../s-2/ss2sos.md) is the inverse direction.
