# spacing

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/float-bits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/float-bits.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
spacing(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
spacing(args_0: number): number
spacing(...args: unknown[]): unknown
```

**See Also:** [`copysign`](../a-e/copysign.md) · [`frexp`](../f-n/frexp.md) · [`ldexp`](../f-n/ldexp.md) · [`modf`](../f-n/modf.md) · [`nextafter`](../f-n/nextafter.md) · [`signbit`](signbit.md)
<!-- END GENERATED -->

Signed distance from `x` to the adjacent float away from zero.

## Details

- `spacing(x)` returns the signed ULP spacing at `x`.
- The sign is positive for `x >= 0`, including `-0`, and negative for `x < 0`.
- `NaN` and infinities return `NaN`; zero returns `Number.MIN_VALUE`.

## Examples

### Basic Examples

```ts
spacing(1); // => 2.220446049250313e-16
spacing(-1); // => -2.220446049250313e-16
```

### Scope

```ts
spacing([1, -1]); // => [2.220446049250313e-16, -2.220446049250313e-16]
```

### Properties and Relations

```ts
spacing(0) === Number.MIN_VALUE; // => true
```

## See Also

[`nextafter`](../f-n/nextafter.md), [`frexp`](../f-n/frexp.md), and [`ldexp`](../f-n/ldexp.md).
