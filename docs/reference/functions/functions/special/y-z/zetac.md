# zetac

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/scipy-scalar-tail.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/scipy-scalar-tail.ts)

**Surfaces:** functions export

**Usage**

```ts
zetac(x: number): number
zetac(x: number | Float64Array<ArrayBufferLike>): Float64Array
zetac(x: BroadcastArg): number[]
```

**See Also:** [`sindg`](../s-1/sindg.md) · [`softplus`](../s-2/softplus.md) · [`tandg`](../t-v/tandg.md) · [`voigtProfile`](../t-v/voigtProfile.md)
<!-- END GENERATED -->

`zetac(x) = zeta(x) - 1` for `x` above `-2`.

## Details

- This is `scipy.special.zetac`. Subtracting the `1` first keeps full precision near `x = Infinity`, where `zeta(x) - 1` is tiny; the tail is evaluated by Euler-Maclaurin summation.
- `zetac(2)` is `pi^2/6 - 1`; `zetac(0)` is `-1.5`.

## Examples

### Basic Examples

```ts
zetac(2); // => 0.6449340668482264
zetac(0); // => -1.5
```

### Possible Issues

```ts
zetac(-0.5); // => -1.2078862249773599
```

## See Also

[`riemannXi`](../q-r/riemannXi.md).
