# tandg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/scipy-scalar-tail.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/scipy-scalar-tail.ts)

**Surfaces:** functions export

**Usage**

```ts
tandg(x: number): number
tandg(x: number | Float64Array<ArrayBufferLike>): Float64Array
tandg(x: BroadcastArg): number[]
```

**See Also:** [`sindg`](../s-1/sindg.md) · [`softplus`](../s-2/softplus.md) · [`voigtProfile`](voigtProfile.md) · [`zetac`](../y-z/zetac.md)
<!-- END GENERATED -->

Tangent of an angle in degrees.

## Details

- `tandg(x)` is exactly `0` at the multiples of 180 and exactly `+-1` at the odd multiples of 45. Every odd multiple of 90 gives `+Infinity`, the SciPy convention (the trigonometry `tand` follows MATLAB instead and returns `-Infinity` at `270` and `-90`).

## Examples

### Basic Examples

```ts
tandg(45); // => 1
tandg(-90); // => Infinity
```

## See Also

[`sindg`](../s-1/sindg.md), [`cotdg`](../c/cotdg.md).
