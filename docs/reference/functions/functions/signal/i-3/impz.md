# impz

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
impz(b: RealVec | VectorMatrix, a: RealVec | VectorMatrix = [1], n?: number, fs?: number): TimeResponseResult
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impzlength`](impzlength.md) · [`isallpass`](isallpass.md) · [`isfir`](isfir.md) · [`islinphase`](islinphase.md)
<!-- END GENERATED -->

Impulse response of a digital filter.

## Details

- `impz(b, a, n?, fs?)` returns `{ h, t }`: the impulse response and its sample times, with the length chosen by `impzlength` when `n` is omitted (MATLAB `impz`).

## Examples

### Basic Examples

```ts
const r = impz([1, 2], [1]);
r.h; // => [1, 2]
r.t; // => [0, 1]
```

## See Also

[`stepz`](../s-2/stepz.md) is the step response of the same filter.
