# ss2zpk

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
ss2zpk(A: AbcdMatrixInput, B: AbcdMatrixInput, C: AbcdMatrixInput, D: AbcdMatrixInput, input = 0): ZpkRecord
```

**See Also:** [`abcdNormalize`](../a-c/abcdNormalize.md) · [`abcd_normalize`](../a-c/abcd_normalize.md) · [`zpk2ss`](../t-z/zpk2ss.md)
<!-- END GENERATED -->

Convert a state-space system to zeros, poles and gain, as `scipy.signal.ss2zpk` does.

## Details

- The poles are the eigenvalues of `A`.
- The zeros and the gain come from the single-input single-output transfer function of the selected input channel.
- `input` selects the channel for a multi-input system and defaults to `0`.
- `C` must have one row and `D` one row, because the conversion reads one output channel.

## Examples

### Basic Examples

```ts
const r = ss2zpk(
  [
    [-3, -2],
    [1, 0],
  ],
  [[1], [0]],
  [[0, 1]],
  [[0]]
);
r.z; // => []
r.p; // => [{"re":-2,"im":0},{"re":-1,"im":0}]
r.k; // => 1
```

## See Also

[`zpk2ss`](../t-z/zpk2ss.md), [`ssdata`](ssdata.md), [`zpkdata`](../t-z/zpkdata.md).
