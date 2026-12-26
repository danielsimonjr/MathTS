# trigamma

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/polygamma-orthopoly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/polygamma-orthopoly.ts)

**Surfaces:** functions export

**Usage**

```ts
trigamma(x: number): number
```

**See Also:** [`gegenbauerC`](../f-g/gegenbauerC.md) · [`jacobiP`](../j/jacobiP.md) · [`polygamma`](../p/polygamma.md)
<!-- END GENERATED -->

Trigamma function `psi'(x)`.

## Details

- The first polygamma; equivalent to `polygamma(1, x)`. `trigamma(2) = pi^2/6 - 1` (zeta(2) minus 1).

## Examples

### Basic Examples

```ts
trigamma(2); // => 0.6449340668482265
```

## See Also

[`polygamma`](../p/polygamma.md).
