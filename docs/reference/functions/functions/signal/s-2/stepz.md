# stepz

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
stepz(b: RealVec | VectorMatrix, a: RealVec | VectorMatrix = [1], n?: number, fs?: number): TimeResponseResult
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](../i-3/impz.md) · [`impzlength`](../i-3/impzlength.md) · [`isallpass`](../i-3/isallpass.md) · [`isfir`](../i-3/isfir.md)
<!-- END GENERATED -->

Step response of a digital filter.

## Details

- `stepz(b, a, n?, fs?)` returns `{ h, t }`: the response to the unit step, with the length chosen by `impzlength` when `n` is omitted (MATLAB `stepz`).

## Examples

### Basic Examples

```ts
stepz([1], [1, -0.5]).h; // => [1, 1.5, 1.75, 1.875, 1.9375, 1.96875, 1.984375, 1.9921875, 1.99609375, 1.998046875, 1.9990234375, 1.99951171875, 1.999755859375, 1.9998779296875, 1.99993896484375]
```

## See Also

[`impz`](../i-3/impz.md) is the impulse response.
