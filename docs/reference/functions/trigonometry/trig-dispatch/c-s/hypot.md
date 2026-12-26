# hypot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trigonometry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trigonometry.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
hypot(args_0: BigNumber): BigNumber
hypot(args_0: number): number
hypot(args_0: number | BigNumber, args_1: number | BigNumber): number | BigNumber
hypot(args_0: number | BigNumber, args_1: number | BigNumber, args_2: BigNumber): number | BigNumber
hypot(...args: unknown[]): number | BigNumber
```

**See Also:** [`acos`](../a/acos.md) · [`acosh`](../a/acosh.md) · [`acot`](../a/acot.md) · [`acsc`](../a/acsc.md) · [`asec`](../a/asec.md) · [`asin`](../a/asin.md) · [`asinh`](../a/asinh.md) · [`atan`](../a/atan.md)
<!-- END GENERATED -->

Hypotenuse `sqrt(a^2 + b^2)` without intermediate overflow.

## Details

- One argument returns its absolute value; two or more return `sqrt(sum of squares)`.
- Mixed `number` and `BigNumber` arguments keep a `BigNumber` result at the configured precision.
- An `Array` or `Matrix` argument counts all of its (flattened) entries.
- Accepts `bigint` and `Fraction` entries, read as the `BigNumber` they equal.

## Examples

### Basic Examples

```ts
hypot(3, 4); // => 5
hypot(3, 4, 12); // => 13
```

### Scope

```ts
hypot([3, 4, 12]); // => 13
```

### Properties and Relations

```ts
hypot(3, 4) === Math.hypot(3, 4); // => true
```

## See Also

[`cart2pol`](cart2pol.md) and [`cart2sph`](cart2sph.md), which use the overflow-safe norm internally.
