# chebyt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/orthopoly-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/orthopoly-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
chebyt(n: number, monic = false): Poly1d
```

**See Also:** [`chebyc`](chebyc.md) · [`chebys`](chebys.md) · [`chebyu`](chebyu.md) · [`gegenbauer`](../f-g/gegenbauer.md) · [`genlaguerre`](../f-g/genlaguerre.md)
<!-- END GENERATED -->

Chebyshev polynomial of the first kind `T_n` as a `Poly1d`.

## Details

- Power-basis `Poly1d` object (`scipy.special.chebyt`), coefficients in descending order. `n` runs from 0 to 500; `monic: true` scales the leading coefficient to 1 for `n >= 1`.
- The Gauss nodes live in the companion `rootsChebyshevT` function, not attached to the object.

## Examples

### Basic Examples

```ts
chebyt(3).coeffs; // => [4, 0, -3, 0]
```

## See Also

[`chebyu`](chebyu.md), [`evalChebys`](../e/evalChebys.md).
