# padecoef

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/rational-and-barycentric.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/rational-and-barycentric.ts)

**Surfaces:** functions export

**Usage**

```ts
padecoef(T: number, N = 1): PadeCoefResult
```

**See Also:** [`barycentric_interpolate`](../b-1/barycentric_interpolate.md)
<!-- END GENERATED -->

Pade approximation of the time delay (MATLAB `padecoef`).

## Details

- `padecoef(T, N?)` returns the `[num, den]` polynomial pair of the order-`N` (default `1`) Pade approximation of `exp(-T s)`, the stable rational stand-in for a pure time delay.
- Both factors share the order `N` and the delays sit in seconds for unit-bearing input.

## Examples

### Basic Examples

The second-order approximation of a unit delay:

```ts
padecoef(1, 2); // => { num: [1, -6, 12], den: [1, 6, 12] }
```

## See Also

[`funm`](../f-2/funm.md) evaluates general matrix functions, and the control solvers consume delay approximations in state-space form.
