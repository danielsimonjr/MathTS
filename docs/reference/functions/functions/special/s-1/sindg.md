# sindg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/scipy-scalar-tail.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/scipy-scalar-tail.ts)

**Surfaces:** functions export

**Usage**

```ts
sindg(x: number): number
sindg(x: number | Float64Array<ArrayBufferLike>): Float64Array
sindg(x: BroadcastArg): number[]
```

**See Also:** [`softplus`](../s-2/softplus.md) · [`tandg`](../t-v/tandg.md) · [`voigtProfile`](../t-v/voigtProfile.md) · [`zetac`](../y-z/zetac.md)
<!-- END GENERATED -->

Sine of an angle in degrees.

## Details

- `sindg(x)` is exactly `0` at the multiples of 180 and exactly `+-1` at the odd multiples of 90, the SciPy `sindg` convention; the reduction modulo 360 is exact for every double.
- It is the same function as the trigonometry `sind`, re-exported under the SciPy name.

## Examples

### Basic Examples

```ts
sindg(90); // => 1
sindg(180); // => 0
```

## See Also

[`tandg`](../t-v/tandg.md), [`cosdg`](../c/cosdg.md).
