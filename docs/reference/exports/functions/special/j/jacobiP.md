# jacobiP

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/polygamma-orthopoly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/polygamma-orthopoly.ts)

**Surfaces:** functions export

**Usage**

```ts
jacobiP(n: number, alpha: number, beta: number, x: number): number
jacobiP(n: number, alpha: number, beta: number, x: Float64Array): Float64Array
jacobiP(n: number, alpha: number, beta: number, x: readonly number[]): number[]
jacobiP(n: number, alpha: number, beta: number, x: string): string
jacobiP(n: number, alpha: number, beta: number, x: number | Float64Array | readonly number[] | string): number | Float64Array | number[] | string
```

**See Also:** [`gegenbauerC`](../f-g/gegenbauerC.md) · [`polygamma`](../p/polygamma.md) · [`trigamma`](../t-v/trigamma.md)
<!-- END GENERATED -->

Jacobi polynomial `P_n^(alpha, beta)(x)` by the three-term recurrence.

## Details

- `n` a non-negative integer, `alpha > -1`, `beta > -1`; numeric arrays are accepted in `x`. A string `x` (for example `"x"`) returns an exact symbolic polynomial string instead.

## Examples

### Basic Examples

```ts
jacobiP(2, 0.5, 0.5, 0.3); // => -0.4
```

## See Also

[`jacobi`](jacobi.md).
