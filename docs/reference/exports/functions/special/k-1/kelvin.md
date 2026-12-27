# kelvin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/polylog-struve-kelvin-barnes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/polylog-struve-kelvin-barnes.ts)

**Surfaces:** functions export

**Usage**

```ts
kelvin(x: f64): [Complex, Complex, Complex, Complex]
```

**See Also:** [`barnesG`](../b/barnesG.md) · [`kelvinBei`](kelvinBei.md) · [`kelvinBeip`](kelvinBeip.md) · [`kelvinBer`](kelvinBer.md) · [`kelvinBerp`](kelvinBerp.md) · [`kelvinKei`](kelvinKei.md) · [`kelvinKeip`](kelvinKeip.md) · [`kelvinKer`](kelvinKer.md)
<!-- END GENERATED -->

SciPy Kelvin 4-tuple `[Be, Ke, Bep, Kep]` of order 0.

## Details

- `scipy.special.kelvin(x)`: `Be = ber(x) + i bei(x)`, `Ke = ker(x) + i kei(x)`, `Bep = ber'(x) + i bei'(x)` and `Kep = ker'(x) + i kei'(x)`, returned as four `Complex` values.

## Examples

### Basic Examples

```ts
kelvin(1)[0].re; // => 0.9843817812130878
kelvin(1)[0].im; // => 0.24956604003665994
```

### Scope

```ts
kelvin(1)[1].re; // => 0.2867062087283159
kelvin(1)[2].re; // => -0.06244575217903101
kelvin(1)[3].re; // => -0.6946038911006903
```

## See Also

[`kelvinBer`](kelvinBer.md), [`kelvinKer`](kelvinKer.md).
