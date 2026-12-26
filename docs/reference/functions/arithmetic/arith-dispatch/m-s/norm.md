# norm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/rounding-modular.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/rounding-modular.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
norm(args_0: BigNumber): BigNumber
norm(args_0: Complex): number
norm(args_0: Float64Array<ArrayBufferLike>): number
norm(args_0: number): number
norm(...args: unknown[]): unknown
```

**See Also:** [`ceil`](../a-l/ceil.md) · [`fix`](../a-l/fix.md) · [`floor`](../a-l/floor.md) · [`floorDivide`](../a-l/floorDivide.md) · [`gcd`](../a-l/gcd.md) · [`lcm`](../a-l/lcm.md) · [`mod`](mod.md) · [`round`](round.md)
<!-- END GENERATED -->

Norm of a scalar, vector, or matrix.

## Details

- `norm(x)` returns the absolute value for a scalar and the 2-norm for a vector.
- Vector `p` values include `0`, positive and negative numbers, `Infinity`, and `-Infinity`; `'inf'` and `'-inf'` are aliases.
- Matrix norms include the spectral 2-norm (default), `1`, `-1`, `Infinity`, `-Infinity`, `'fro'`, and `'nuc'`.
- The options object supports `ord`, `p`, `axis`, and `keepdims`.

## Examples

### Basic Examples

```ts
norm([3, 4]); // => 5
norm(new Complex(3, -4)); // => 5
```

### Scope

```ts
norm([1, 2, -3], Infinity); // => 3
norm([1, 2, -3], -Infinity); // => 1
```

### Properties and Relations

```ts
norm(
  [
    [1, 2],
    [3, 4],
  ],
  'fro'
); // => 5.477225575051661
```

## See Also

[`abs`](../a-l/abs.md), [`dot`](../a-l/dot.md), [`hypot`](../../../trigonometry/trig-dispatch/c-s/hypot.md), and [`singularValues`](../../../functions/typed/s-2/singularValues.md).
