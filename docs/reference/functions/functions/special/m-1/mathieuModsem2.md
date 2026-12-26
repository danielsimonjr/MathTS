# mathieuModsem2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/mathieu-modified-and-general.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/mathieu-modified-and-general.ts)

**Surfaces:** functions export

**Usage**

```ts
mathieuModsem2(m: number, q: number, x: number): ValueAndSlope
```

**See Also:** [`mathieuCPrime`](mathieuCPrime.md) · [`mathieuCharacteristicExponent`](mathieuCharacteristicExponent.md) · [`mathieuEvenCoef`](mathieuEvenCoef.md) · [`mathieuModcem1`](mathieuModcem1.md) · [`mathieuModcem2`](mathieuModcem2.md) · [`mathieuModsem1`](mathieuModsem1.md) · [`mathieuOddCoef`](mathieuOddCoef.md) · [`mathieuSPrime`](mathieuSPrime.md)
<!-- END GENERATED -->

Odd modified Mathieu function of the second kind with its derivative.

## Details

- `scipy.special.mathieu_modsem2(m, q, x)` returns `[Ms, Ms']`.

## Examples

### Basic Examples

```ts
mathieuModsem2(1, 1, 1)[0]; // => 0.13793490114791768
```

## See Also

[`mathieuModsem1`](mathieuModsem1.md).
