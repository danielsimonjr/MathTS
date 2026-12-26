# gegenbauerC

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/polygamma-orthopoly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/polygamma-orthopoly.ts)

**Surfaces:** functions export

**Usage**

```ts
gegenbauerC(n: number, alpha: number, x: number): number
gegenbauerC(n: number, alpha: number, x: Float64Array): Float64Array
gegenbauerC(n: number, alpha: number, x: readonly number[]): number[]
gegenbauerC(n: number, alpha: number, x: string): string
gegenbauerC(n: number, alpha: number, x: number | Float64Array | readonly number[] | string): number | Float64Array | number[] | string
```

**See Also:** [`jacobiP`](../j/jacobiP.md) · [`polygamma`](../p/polygamma.md) · [`trigamma`](../t-v/trigamma.md)
<!-- END GENERATED -->

Gegenbauer (ultraspherical) polynomial `C_n^(alpha)(x)` by the three-term recurrence.

## Details

- `alpha > -1/2` and `alpha != 0`; a string `x` returns an exact symbolic polynomial string.

## Examples

### Basic Examples

```ts
gegenbauerC(2, 0.5, 0.3); // => -0.365
```

## See Also

[`gegenbauer`](gegenbauer.md).
